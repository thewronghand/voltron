# t3c-r2 보고 (executor)

r1에 이어서 했다. 커밋하지 않았고, T3b 대상 파일(App·EditorContainer·EditorScreen·MakeModal 등)은 수정하지 않았다.

## 결론

- hooks/ 밖 effect: r1 15개 → 10개. 전체 effects 26 → 22. Monitor는 0이 됐다.
- A: hooks/에 `useApplyEffect(apply, deps)`를 추가하고 5곳에 썼다.
- B: useMixer 115·152를 근본 수정했다. eslint.config.js의 useMixer.ts 임시 예외는 override 객체째로 지웠다.
- C: 6개 중 2개는 옮겼고(107 분리, Monitor 61), 4개(195·215·235·246)는 남겼다. 215는 옮겨 봤다가 기존 테스트가 빨간불이 나서 되돌렸다.
- D·E: 부모 수정안만 아래에 적었다.
- 테스트 3건을 추가했다. 회귀 테스트는 모두 mutation으로 빨간불을 확인했다.
- typecheck·lint·test 모두 EXIT=0. Test Files 77, Tests 832 통과. 테스트 파일 수는 다른 세션이 만든 editorCommitCost.test.tsx를 포함한다.

## A. useApplyEffect (hooks/useApplyEffect.ts)

```ts
export function useApplyEffect(apply: () => void, deps: DependencyList): void {
  useEffect(() => { apply() }, deps)
}
```

- 정리가 없고 latest ref도 두지 않는다. 그래서 매 커밋 도는 effect가 늘지 않는다.
- eslint.config.js는 두 곳만 고쳤다. additionalHooks 정규식에 `useApplyEffect`를 넣었고, 기존 래퍼 override 파일 목록에 이 파일을 넣었다. 이어서 B가 풀려 useMixer 임시 예외 override 객체를 지웠다.
- 쓴 곳(5곳):
  - useMixer 146 `engine.setControls(controls)`
  - useMixer 171 `engine.setReduction`
  - useMixer 107의 외부 부분(audio.pause, 핸들 ref 초기화)
  - Monitor 61 미리보기 요청 예약(스로틀 타이머·sequence·epoch). setState는 비동기 응답에서만 한다.
  - Monitor 154 멈춤 상태 video 시간 맞추기·그리기
- 모든 콜백 안에 동기 setState가 없다.

## B. 동기 setState effect 근본 수정 (useMixer)

### 152 가이드 로딩 시작
- 로딩 여부를 state에서 파생한다.
  - `guideLoading = guideRequesting || guideAutoLoading`
  - `guideAutoLoading = load==='ready' && guideTrackKey!==null && keyLoading===null && controls.guide.enabled && loadedGuideKey!==guideTrackKey && guideFailure!==guideRun`
  - guideRequesting은 toggleGuide가 핸들러에서 세우는 기존 state다.
- `loadedGuideRevision` ref를 `loadedGuideKey` state로 바꿨다. 쓰는 곳:
  - toggleGuide 완료, applyKey 완료: 비동기에서 다른 setState와 함께 배치된다.
  - 로드 세션이 바뀔 때: 렌더 중. 원래 115 setup에서 null로 하던 것이다.
  - 가이드 effect가 트랙을 떼는 조건: 렌더 중 "이전 값 비교 후 set"으로 null(같은 조건식).
- `guideRun` = effect 한 번 실행의 입력(곡·방식·load·음표 리비전·트랙 키·keyLoading·켜짐·attempt)을 JSON으로 묶은 값이다.
  - 로드 실패 시 `guideFailure = guideRun`을 남긴다. effect는 같은 실행을 다시 하지 않는다.
  - 입력이 하나라도 바뀌면 렌더 중에 지운다. 그래서 원래처럼 deps가 바뀌면 다시 받는다.
- 가정: `load==='ready'`이면 엔진에 mr·vocals 트랙이 있다(115가 두 트랙을 받은 뒤에만 'ready'로 둔다). 원래 effect의 hasTrack 검사는 그대로 남겼다. 이 가정이 깨지면 표시는 로딩인데 effect는 받지 않는다.

### 115 엔진(AudioContext) 생성 실패
- useMixer 안에 작은 외부 저장소(`createFailureStore`: get/mark/subscribe)를 두었다.
- 생성이 실패하면 effect는 setState 대신 `engineFailure.mark(loadSession)`만 한다.
- 렌더는 `useSyncExternalStore`로 "실패한 세션 === 지금 세션"을 읽고, 그때 `load='error'`, `errors.load='믹서를 준비하지 못했습니다.'`로 보인다. 문구는 원래와 같다.
- 다시 시도(loadAttempt)하면 세션 객체가 바뀌어 실패 표시가 풀린다.
- 내부 state 이름을 `loadState`·`errorState`로 바꿨고, `load`·`errors`는 파생 값이다.

### 결과
- useMixer.ts의 set-state-in-effect 임시 예외를 지운 뒤에도 lint EXIT=0이다.

## C. prop 변화 반응 effect

- **107 visible이 꺼지면 정지 → 분리.**
  - React 상태 `setPlaying(false)·setRepeating(false)`는 렌더 중 처리로 옮겼다. 기존 `wasVisible` 블록이다. 같은 컴포넌트(EditorScreen)의 setter라 렌더 중 갱신이 허용된다.
  - 외부 부분(audio.pause, scrubbing·modeRef·failedMixer·playingRef 초기화)은 useApplyEffect로 옮겼다.
- **Monitor 61 → useApplyEffect.**
  - 미리보기 입력을 사이드카 요청에 맞추는 외부 동기화다. 스로틀이라 변경마다 abort하는 useAbortableEffect와는 맞지 않는다.
- **215 반복 구간 맞추기 → 남김(원래 코드 그대로).**
  - 분리해 봤다(setRepeating은 렌더 중, 엔진·audio는 useApplyEffect, setPosition 제거). 그러자 `mixer.test` "반복 중 경계를 바꾸거나 다른 블록을 고르면…"이 `expected 2 to be 8`로 실패했다.
  - 이 테스트는 구간이 옮겨진 즉시 position이 새 구간 시작이어야 한다고 단언한다. 즉 엔진 `setLoop`의 반환값을 같은 커밋에 setPosition해야 하는 명세다.
  - 렌더 중에는 엔진 시간을 읽을 수 없다. useApplyEffect는 콜백 안 setState가 금지다. 그래서 되돌렸다.
  - 선택지 1: 엔진이 구간 이동을 이벤트로 알리게 바꾸고(onSeek 콜백), 위치 갱신을 그 구독으로 처리한다(엔진 변경 필요).
  - 선택지 2: rAF 루프가 다음 프레임에 맞추게 두고 테스트 명세를 바꾼다(동작 변경).
- **195 자동 키 적용 → 남김.**
  - applyKey가 시작하면서 `setKeyLoading·setError`를 동기로 부른다. 그래서 A 래퍼(동기 setState 금지)로 옮길 수 없다.
  - 렌더 중 처리도 안 된다(비동기 작업 시작).
  - 선택지: keyLoading을 "요청한 키 ≠ 재생 키"로 파생하는 152와 같은 재설계를 한다. 그러면 시작 setState가 없어져 A로 옮길 수 있다.
- **235 저장된 가이드 음량 반영, 246 저장된 가이드 켜기·키 반영 → 남김.**
  - 렌더 중으로 옮기려면 게이트인 `guideDirty`·`mixerPending` ref를 렌더에서 읽어야 한다. 그러려면 state가 필요하다.
  - 이 둘은 비동기 저장 큐(then·finally)가 최신 값으로 읽고 쓰므로 ref를 없앨 수 없다. state 사본을 두면 같은 값의 출처가 둘이 된다.
  - 게다가 여러 저장이 겹칠 때 finally의 감소 setState가 다른 변경과 묶이지 않아 렌더가 1회 늘 수 있다.
  - 선택지: 저장 큐를 reducer(state)로 옮기고, 비동기 쪽은 dispatch만 하게 재설계한다(별도 태스크 권장).

## D·E. 부모(T3b 파일) 수정안

- **TastePanel 276 (selectedModel 변경 → preferredModel·resultsChanged dispatch)**
  - MakeModal 모델 Select의 `onChange`(223줄 근처 `setForm(... modelId ...)`)에서 TastePanel에 직접 알리면 된다.
  - 안: TastePanel이 ref(React 19 ref prop + useImperativeHandle)로 `selectModel(id)`를 제공한다. 그 안에서 modelRef 갱신과 두 dispatch(preferredModel, resultsChanged)를 한다. MakeModal은 Select onChange에서 `setForm`과 함께 `tasteRef.current?.selectModel(value)`를 부른다.
  - `key={form.modelId}`로 다시 마운트하는 방법은 맛보기 결과·대기열 상태가 초기화되므로 맞지 않는다.
- **TastePanel 283 (active·stopToken → 정지)**
  - `stopToken`은 MakeModal의 `setTasteStop` 두 곳(139줄 만들기 시작, 그리고 단계 이동)에서 올린다. `active`는 `visible && step==='settings'`다.
  - 부모 핸들러가 `setTasteStop` 대신 `tasteRef.current?.stop()`을 부르면 effect가 없어진다.
  - 단계를 바꾸는 핸들러(`setStep('lyrics'|'progress')`, 모달 닫기)에서도 같은 stop을 부른다. visible false는 MakeModal을 숨기는 쪽(EditorScreen·EditorContainer의 makeOpen 변경 핸들러)에서 부르거나, MakeModal 자체의 닫기 경로에서 부른다.
  - 283과 276은 같은 imperative handle(`selectModel`·`stop`)로 함께 정리된다.
- **TastePanel 183 (api·song.id가 바뀌면 목록 다시 받기)**
  - 부모가 곡이 바뀔 때 `key={song.id}`로 TastePanel을 다시 마운트하면, 마운트 시 1회 요청이 된다.
  - 마운트 1회 요청도 effect이므로, 오래된 응답을 버리는 useAbortableEffect(signal)로 두는 것이 맞다. 원래는 버리지 않으므로 동작 변경 승인이 필요하다.
- **LyricsEditor 98 (onDirtyChange)**
  - 부모 두 곳이 dirty를 state로 받는다: MakeModal `setDirty`(55~62줄, 체인 등록 `registration.changed()` 포함), EditorScreen `setLyricsDirty`(227줄).
  - 끌어올리기 안: LyricsEditor가 dirty 계산에 쓰는 입력(text·language·format·ruby·choices·savedSignature·savedInput·loaded)을 부모가 소유하는 reducer로 옮긴다. 부모는 렌더 중에 `dirty`를 계산한다. 그러면 MakeModal의 `registration.changed()`는 dirty가 바뀌는 렌더 뒤 알림이 필요해 그 자리가 다시 effect가 된다.
  - 그래서 현실적으로는 "알림 받는 쪽" 재설계(App의 체인이 dirty를 pull)가 같이 필요하다. 범위가 커서 별도 태스크를 권장한다.

## 테스트 추가 (모두 mutation 확인, 확인 뒤 원복)

- lyricsEditorLifecycle.test.tsx: "다음·이전으로 단계를 옮기면 그때마다 onStepChange로 알린다"
  - goToStep에서 onStepChange 호출을 빼면 이 테스트가 실패한다.
- mixer.test.tsx: "오디오 엔진을 만들지 못하면 믹서를 오류로 보이고, 다시 시도하면 새로 만든다"
  - `engineFailure.mark` 호출을 빼면 실패한다.
- mixer.test.tsx: "저장된 가이드 켜기로 가이드를 받는 동안 로딩 중으로 보이고, 실패하면 같은 조건에서 다시 받지 않는다"
  - 파생 로딩을 빼면(`guideLoading = guideRequesting`) 실패한다.
  - effect의 `guideFailure === guideRun` 검사를 빼면 실패한다(무한 재시도).
- 새 mixer 테스트 2건은 HEAD의 useMixer.ts로 바꿔 끼워도 통과한다(54/54). 원래 동작의 명세라는 뜻이다. 확인 뒤 원복했다.

## 매 커밋 도는 effect 수 (HEAD → r1 → r2)

- useMixer: 1 → 1 → 1 (useLatestRef 1)
  - useSyncExternalStore는 subscribe·getSnapshot이 고정이고 스냅샷이 그대로면 커밋마다 effect를 넣지 않는다.
  - useApplyEffect는 deps 기반이다.
- Monitor: 2 → 2 → 2 (drawRef useLatestRef 1, 멈춤 맞추기 useApplyEffect 1. deps에 position)
- SubtitleCanvas 1 → 1 → 1, Timeline 2 → 2 → 2, SeekBar 1 → 1 → 1, PanelSeparator 1 → 1 → 1
- TastePanel 2 → 1 → 1, LyricsEditor 0 → 1 → 1(재생과 무관)

## 렌더 수·실행 순서 변화 (r2분)

- **[visible 끄기]** setPlaying(false)·setRepeating(false)가 커밋 뒤 effect가 아니라 같은 렌더 안에서 반영된다. 재렌더가 1회 줄어든다.
  - audio.pause는 원래처럼 커밋 뒤다. "멈춤" 표시가 1프레임 빨라질 수 있다.
- **[가이드 자동 로딩]** 로딩 표시가 effect 뒤 재렌더가 아니라, 조건이 갖춰진 그 렌더에서 바로 켜진다(1렌더 빠름, 재렌더 1회 감소).
  - 실행이 취소되고 다시 받지 않는 경우(예: 가이드 끔), 원래는 abort 거부의 finally까지 로딩이 켜져 있었다. 지금은 그 렌더에서 바로 꺼진다.
- **[가이드 로드 완료]** 원래는 ref 기록이라 렌더가 없었고, finally의 setGuideLoading(false)가 렌더 1회를 냈다. 지금은 loadedGuideKey 기록이 렌더 1회를 내고, setGuideLoading(false)는 값이 같아 렌더를 내지 않는다. 합계는 같다.
- **[엔진 생성 실패]** 원래는 effect 안 setState 2회(한 렌더로 묶임), 지금은 저장소 알림 1회 → 렌더 1회. 같다.
- 재생 경로에서 바뀐 것(r2): useMixer 107(정지 반영 시점), 146·171(엔진 동기화, 래퍼만 교체), Monitor 61·154(래퍼만 교체). 구독 수는 그대로다.

## 검증 (app 폴더)

```
pnpm typecheck; echo "EXIT=$?"                                → EXIT=0
pnpm lint; echo "EXIT=$?"                                     → EXIT=0
pnpm test > /tmp/claude-501/t3-test.log 2>&1; echo "EXIT=$?"  → EXIT=0 (Test Files 77 passed, Tests 832 passed)
node scripts/quality-baseline.mjs --detail                    → EXIT=0
```

- 중간에 두 번 다른 세션의 작업 흔적이 보였다.
  - typecheck: EditorContainer의 `onTasteBridge` 오류.
  - test: editorFlow 3건 실패, 그리고 사라진 tests/zzCount.test.tsx.
  - 내 파일과 무관했고, 다시 돌리자 사라졌다. 위 EXIT는 마지막 실행 값이다.

baseline:

```
effects: 22 (13 files)
  6 useMixer.ts(115·152·195·215·235·246), 3 TastePanel.tsx(183·276·283), 3 hooks/useJobs.ts, 1 LyricsEditor.tsx(98),
  1씩 hooks/useAbortableEffect·useApplyEffect·useEventListener·useInterval·useJob·useLatestRef·useProjectCommands·useReleaseEffect·useUnmount
eslintDisable: 0 (0 files)
timers: 31 (16 files)
lineComments: 300 (50 files)
blockCommentLines: 704 (63 files)
bridgeAccess: 1 (1 files)
rendererTimers: 26
crossImports: 0
```

- useMixer 115·152는 effect로 남아 있다(외부 엔진 생성·가이드 트랙 로드와 그 정리). 다만 그 안에 동기 setState는 없다.
- lineComments +8은 useMixer에 넣은 설명 주석 3개(저장소 목적, 트랙 떼기 조건, guideRun 의미)와 r1 대비 변동분이다.

## 바꾼 파일 (r2)

- 새 파일: src/renderer/src/hooks/useApplyEffect.ts
- src/renderer/src/features/editor/useMixer.ts, Monitor.tsx
- eslint.config.js: additionalHooks 정규식, 래퍼 override 목록, useMixer 임시 예외 override 삭제
- tests/lyricsEditorLifecycle.test.tsx(+1건), tests/mixer.test.tsx(+2건)
