# t3c-r3 보고 (executor)

r2에 이어서 했다. 커밋하지 않았고, lint 9곳(App·EditorContainer·EditorScreen·MakeModal·useModelInstalls)은 건드리지 않았다. 작업 전 워킹트리를 scratchpad에 백업했다(`/private/tmp/claude-501/s/607838152618/scratchpad/r3-before/`).

## 결론

- **4번만 했다.** useMixer에 남은 원시 useEffect 중 115(엔진 로드)와 152(가이드 트랙 로드)를 useAbortableEffect(signal 사용)로 옮겼다. 반영 시점은 같다.
- **1·2·3·5·6번은 멈췄다.** 모두 effect를 없애면 반영 시점이 한 커밋 달라진다(대부분 한 커밋 **빨라짐**). 지시대로 하지 않았다. 아래에 건별 차이와 적용 방법을 적었다. 승인하면 바로 할 수 있게 구체적으로 썼다.
- TastePanel 183은 원래 동작(오래된 응답을 버리지 않음)을 지키면서 래퍼로 옮길 방법이 없어 그대로 뒀다.
- 테스트를 확인했다. 남은 effect를 하나씩 꺼 보니 235만 고정하는 테스트가 없었다. 원래 동작을 고정하는 테스트 1건을 추가했고, 되돌리면 빨간불이 나는 것을 확인했다.
- typecheck EXIT=0, test EXIT=0(Test Files 77, Tests 834). lint EXIT=1, 위 9건 외 0건(전체 출력은 아래).

## 4. useMixer 115·152 → useAbortableEffect

- 115 엔진 생성·mr/vocals 로드
  - `return () => {…}`를 `signal.addEventListener('abort', () => {…})`로 옮겼다.
  - 안쪽 AbortController(`abort`)는 그대로 두고, 정리의 첫 줄에서 abort한다. 원래와 같은 순서다(트랙 로드의 abort listener → 나머지 정리).
  - effect 본문에 동기 setState는 없다(r2에서 실패는 저장소 기록으로 바꿈). 정리의 setPlaying·setRepeating·setPreview는 원래 정리에 있던 것이다.
- 152 가이드 트랙 로드: `return () => abort.abort()`를 abort listener로 옮겼다. setState는 비동기 then·catch·finally에서만 한다.
- 래퍼 정리 단계에서 `controller.abort()`가 listener를 동기로 부른다. 그래서 정리 시점·순서가 원래와 같다.

## 남은 effect별 테스트 고정 여부 (effect를 꺼서 확인, 확인 뒤 원복)

- useMixer 195 자동 키: mixer "저장된 키가 이미 만들어져 있으면…", "…미리듣기가 끝난 뒤 다시 시도한다" 2건 실패 → 고정됨
- useMixer 215 반복 구간: mixer 3건 실패 → 고정됨
- useMixer 246 저장된 켜기·키 반영: mixer "다른 곳에서 저장된 값은 반영하되…" 1건 실패 → 고정됨
- useMixer 235 저장된 가이드 음량 반영: **실패 0건 → 고정 안 됨**
  - 테스트를 추가했다: mixer "다른 곳에서 저장된 가이드 음량을 반영하되, 음량을 고치는 중에는 덮지 않는다".
  - effect를 끄면 이 테스트가 실패한다.
  - `guideDirty` 게이트를 끄면 이 테스트와 기존 "앞선 저장 응답이 다음 드래그 값을 덮지 않는다"가 실패한다.
- TastePanel 276 모델 변경: tastePanel 2건 실패 → 고정됨
- TastePanel 283 정지: tastePanel 2건 실패 → 고정됨
- TastePanel 183 목록: tastePanel 1건 실패 → 고정됨
- LyricsEditor 98 onDirtyChange: lyricsEditorLifecycle 등 7건 실패 → 고정됨

## 멈춘 항목: 반영 시점 차이와 적용 방법

공통 사정: 아래 effect는 모두 "커밋 뒤에 state를 바꿔 한 번 더 렌더"하는 구조다. 핸들러나 렌더 중 처리로 옮기면 그 state가 **같은 렌더에** 반영된다(한 커밋 빨라짐, 재렌더 1회 감소). 늦어지는 경우는 없다. 외부 호출(엔진·audio)도 커밋 뒤에서 핸들러 안(커밋 전)으로 당겨지는 것이 있어 함께 적었다.

### 1. useMixer 195 자동 키 적용
- 지금 흐름:
  - 렌더 N에 readyKeys·load·preview·guideLoading이 조건을 채운다.
  - 커밋 뒤 effect가 applyKey를 부르고, 그 안에서 `setKeyLoading(total)`이 동기로 돈다(렌더 N+1에 "키 바꾸는 중" 표시).
  - 같은 시점에 replaceTracks 요청이 시작된다.
- 방안:
  - `wantedKey` state를 두고 `keyLoading = wantedKey !== playKey && !keyFailed`로 파생한다.
  - applyKey는 가드 검사 후 `setWantedKey(total)`만 한다(반환값 유지).
  - 실제 트랙 교체는 `useAbortableEffect((signal) => replaceTracks(…signal), [wantedKey, …])`로 한다.
  - 자동 적용은 렌더 중 "조건 충족 && !autoKeyDone"이면 `setWantedKey(savedTotal)`과 `setAutoKeyDone(true)`로 한다(autoKey ref → state).
- 차이:
  - "키 바꾸는 중" 표시가 렌더 N(한 커밋 빠름)에 나온다.
  - replaceTracks 시작은 렌더 N 커밋 뒤라 원래와 같다.
  - 수동 applyKey(핸들러)는 원래도 핸들러 안 setState라 표시 시점이 같다.
  - keyRequest abort가 핸들러가 아니라 다음 커밋 뒤 정리에서 일어난다. 이건 한 커밋 **늦어짐**이다. 앞선 요청이 그 사이 끝나면 결과가 한 번 반영될 수 있다.

### 2. useMixer 235·246 저장된 가이드 음량·켜기·키 반영
- 지금 흐름: song prop(저장된 값)이 바뀐 렌더 N의 커밋 뒤, `guideDirty`·`mixerPending` ref를 보고 setControls·setKeyState·setGenderState를 부른다(렌더 N+1 반영).
- 방안:
  - 저장 큐(saveMixer·commitGuide의 pending·dirty·saved·draft)를 useMixer 안 작은 외부 저장소로 옮긴다. 비동기 쪽은 저장소 메서드만 부른다.
  - 렌더는 useSyncExternalStore로 `{ mixerPending, guideDirty }`를 읽는다.
  - 반영은 렌더 중 "이전 song 값 비교 후 set"으로 한다. guideSaved·guideDraft 기록은 저장소 메서드로 한다.
  - 값 출처는 저장소 하나다.
- 차이:
  - 다른 곳에서 저장된 값이 렌더 N에 바로 보인다(한 커밋 빠름).
  - pending 판단 시점도 "커밋 뒤"에서 "렌더 시점"으로 바뀐다. 내 저장 응답(onSaved)과 pending 감소(finally)는 같은 마이크로태스크 묶음이라, 렌더 시점에도 pending은 0이다. 결과는 같다고 판단한다.
  - 저장소 알림으로 렌더가 늘지 않게 하려면 pending 변화를 기존 setGuideSaving 등과 같은 배치에서 알려야 한다. 겹친 저장의 중간 감소에서는 +1 렌더가 생길 수 있다(구현 시 측정 필요).

### 3. useMixer 215 반복 구간 맞추기
- 지금 흐름: block(구간) prop이 바뀐 렌더 N의 커밋 뒤, `engine.setLoop(loop)` 반환값으로 setPosition을 한다(렌더 N+1에 위치 8). 테스트 'expected 2 to be 8'이 이 결과를 고정한다.
- 방안 a(시점 같음): 엔진 API에 구간 이동 이벤트(`onLoopMoved(time)`)를 더하고, setPosition은 그 구독에서 한다. 엔진 동기화는 useApplyEffect가 맡는다.
  - 시점은 원래와 완전히 같다.
  - 다만 setPosition이 apply 콜백 안에서 동기로 불리는 엔진 이벤트 안에서 일어난다. 사실상 "effect 안 동기 setState"를 엔진 콜백으로 감싼 것이라 원칙 위반 소지가 있다. 결정이 필요하다.
- 방안 b(핸들러): 구간을 바꾸는 쪽에서 엔진 호출과 위치 갱신을 함께 한다.
  - block은 EditorScreen이 rows·drafts·selected에서 파생한다. 구간을 바꾸는 핸들러는 블록 선택(Timeline onSelect·키보드·목록), 타이밍 편집(onChange·실행 취소/다시 실행), 가사 저장 후 rows 교체, 선택 해제 등 여럿이다.
  - 각 핸들러에서 "다음 block"을 계산해 `mixer.moveLoop(nextBlock)`을 불러야 한다.
  - 차이: 엔진 점프와 위치 반영이 커밋 뒤가 아니라 핸들러 안(렌더 N 전)에 일어나 한 커밋 빨라진다. 핸들러 누락 위험이 크다.

### 5. TastePanel 276·283 (모델 변경·정지)
- 방안(r2 보고안):
  - TastePanel이 `ref`로 `selectModel(id)`·`stop()`을 제공한다(React 19 ref prop + useImperativeHandle).
  - MakeModal은 모델 Select onChange(`setForm`과 함께), 만들기 시작(지금 `setTasteStop` 자리), 설정 단계를 벗어나는 `setStep`, 모달 닫기에서 직접 부른다.
- 차이:
  - dispatch(상태 기계)와 그 effects(엔진 stop·release, 원곡 audio pause)가 "부모 렌더 N 커밋 뒤"에서 "핸들러 안"으로 당겨진다. 한 커밋 빠르다.
  - 재생기 상태(setPlayer)가 setForm·setStep과 같은 렌더에 반영된다(재렌더 1회 감소).
  - visible false(부모 EditorScreen·EditorContainer가 MakeModal을 숨김)는 MakeModal 밖 핸들러라 경로를 하나 더 이어야 한다. 아니면 MakeModal이 visible 변화를 렌더 중에 감지해야 하는데, 렌더 중에는 dispatch(외부 호출)를 할 수 없다.
- TastePanel 183(목록 불러오기): 그대로 뒀다.
  - 원래 동작은 api·song.id가 바뀌면 다시 받고, 오래된 응답도 반영한다.
  - useAbortableEffect로 옮기면 signal을 써야 하고(오래된 응답 버림 = 동작 변경), 안 쓰면 린트 위반이다.
  - 부모가 `key={song.id}`로 다시 마운트하게 해도 마운트 시 요청은 effect로 남는다.

### 6. LyricsEditor 98 onDirtyChange (dirty 끌어올리기)
- 지금 흐름: LyricsEditor 렌더 N에서 dirty가 바뀌고, 커밋 뒤 effect가 부모 setDirty(MakeModal)·setLyricsDirty(EditorScreen)를 부른다. 부모는 렌더 N+1에 반영한다. MakeModal의 `registration.changed()`(App 닫기 가로채기 체인 알림)도 그 시점이다.
- 방안: LyricsEditor의 입력·저장 상태(text·language·format·ruby·choices·savedSignature·savedInput·loaded)를 부모 소유 reducer로 올리고, 부모가 렌더 중에 dirty를 계산한다.
  - App 체인은 `changed()` 알림 대신 등록된 getter로 dirty를 가져가게 바꾼다(닫기 요청 시점에 pull).
- 차이:
  - 부모의 dirty 반영(저장 버튼·닫기 확인 문구)이 한 커밋 빠르다.
  - App 체인은 알림(push)이 없어지고, 창 닫기·종료 가로채기 시점에 읽기(pull)로 바뀐다.
  - 메인 프로세스에 "닫기 가로채기 필요" 여부를 미리 알려 두는 구조라면 pull로 바꿀 수 없다. 그 경우 알림 시점이 달라지거나 effect가 남는다. 확인이 필요해 여기서 멈췄다.

## 매 커밋 도는 effect 수 (HEAD → r3)

- useMixer 1→1, Monitor 2→2, SubtitleCanvas 1→1, Timeline 2→2, SeekBar 1→1, PanelSeparator 1→1, TastePanel 2→1, LyricsEditor 0→1(재생 무관).
- r3 변경(115·152 래퍼 교체)은 deps 기반이라 매 커밋 수에 영향이 없다.

## 검증 (app 폴더)

```
pnpm typecheck; echo "EXIT=$?"                                → EXIT=0
pnpm test > /tmp/claude-501/t3-test.log 2>&1; echo "EXIT=$?"  → EXIT=0 (Test Files 77 passed, Tests 834 passed)
pnpm lint; echo "EXIT=$?"                                     → EXIT=1 (9 errors, 모두 지정된 9곳)
node scripts/quality-baseline.mjs --detail                    → EXIT=0
```

pnpm lint 출력 전체(경로 앞부분과 긴 규칙 메시지만 줄임. 9건 모두 같은 메시지: "useAbortableEffect는 signal을 실제로 쓰는 작업…에만 쓴다…"):

```
> thebooth@0.1.0 lint /Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app
> eslint . --max-warnings 0

src/renderer/src/App.tsx
  339:22  error  (useAbortableEffect 매개변수 없는 콜백)  no-restricted-syntax
  352:22  error  (useAbortableEffect 매개변수 없는 콜백)  no-restricted-syntax

src/renderer/src/features/editor/EditorContainer.tsx
  44:22  error  (useAbortableEffect 매개변수 없는 콜백)  no-restricted-syntax
  73:22  error  (useAbortableEffect 매개변수 없는 콜백)  no-restricted-syntax
  74:22  error  (useAbortableEffect 매개변수 없는 콜백)  no-restricted-syntax

src/renderer/src/features/editor/EditorScreen.tsx
  271:22  error  (useAbortableEffect 매개변수 없는 콜백)  no-restricted-syntax
  661:22  error  (useAbortableEffect 매개변수 없는 콜백)  no-restricted-syntax

src/renderer/src/features/editor/MakeModal.tsx
  110:22  error  (useAbortableEffect 매개변수 없는 콜백)  no-restricted-syntax

src/renderer/src/features/prepare/useModelInstalls.tsx
  116:22  error  (useAbortableEffect 매개변수 없는 콜백)  no-restricted-syntax

✖ 9 problems (9 errors, 0 warnings)
 ELIFECYCLE  Command failed with exit code 1.
```

baseline:

```
effects: 20 (13 files)
  4 useMixer.ts(195·215·235·246), 3 TastePanel.tsx(183·276·283), 3 hooks/useJobs.ts, 1 LyricsEditor.tsx(98),
  1씩 hooks/useAbortableEffect·useApplyEffect·useEventListener·useInterval·useJob·useLatestRef·useProjectCommands·useReleaseEffect·useUnmount
eslintDisable: 0 (0 files)
timers: 31 (16 files)
lineComments: 302 (50 files)
blockCommentLines: 704 (63 files)
bridgeAccess: 1 (1 files)
rendererTimers: 26
crossImports: 0
```

lineComments 300 → 302는 이번에 바꾼 파일과 무관하다. useMixer는 주석을 늘리지 않았다. 차이는 백업 대비 다른 파일의 변화로 보이며 확인하지 않았다.

## 바꾼 파일 (r3)

- src/renderer/src/features/editor/useMixer.ts (115·152 래퍼 교체)
- tests/mixer.test.tsx (+1건: 저장된 가이드 음량 반영·편집 중 보호)
