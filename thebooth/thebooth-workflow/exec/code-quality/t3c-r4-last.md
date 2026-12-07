# t3c-r4 보고 (executor)

r3에 이어서 했다. 커밋하지 않았고, T3b 9곳은 건드리지 않았다. 작업 전 워킹트리는 `/private/tmp/claude-501/s/607838152618/scratchpad/r4-before/`에 백업했다.

## 결론

- **1~5번과 7번은 했다.** hooks/ 밖 원시 useEffect·useLayoutEffect는 0개다. baseline effects는 20에서 12로 줄었고, 남은 12개는 모두 hooks/ 안에 있다.
- **6번은 지시와 다른 방식으로 했다.** 부모로 끌어올린 것은 가사 편집 상태 전체가 아니라 "편집됨·비었음" 두 값이다. 이유는 6번 항목에 적었다.
- **4번의 "모달이 숨겨질 때" 경로는 effect로 남겼다.** 판단이 필요하다. 이유는 4번 항목에 적었다.
- 검증 결과:
  - typecheck EXIT=0
  - test EXIT=0 (Test Files 77, Tests 842)
  - lint EXIT=1, 오류는 T3b 9건뿐이다. 줄 번호만 바뀌었다(EditorScreen 271→272, 661→662 / MakeModal 110→114).
  - baseline EXIT=0
- 새 코드에는 주석을 넣지 않았다. 기존 주석 중 사실이 바뀐 2줄만 고쳤다. lineComments는 302→300, blockCommentLines는 704→701이다.

## 사용자에게 보이는 시점·동작 변화 (전달용)

각 항목은 "언제 → 전 → 후" 순서로 적었다.

1. **저장된 키로 자동 전환 (편집기를 열었을 때, 저장된 키가 이미 만들어져 있으면)**
   - 전: 조건이 갖춰진 렌더가 커밋된 뒤 "키 바꾸는 중" 표시가 다음 렌더에 나왔다.
   - 후: 조건이 갖춰진 그 렌더에 바로 나온다. 한 커밋 빠르다.
   - 트랙 교체 요청을 시작하는 시점은 같다(커밋 뒤).
2. **"곡 전체 이 키로"·만든 키 고르기·키 오류 다시 시도를 누를 때**
   - 전: 누르는 즉시 트랙 교체 요청이 시작됐다.
   - 후: 다음 커밋 뒤에 시작한다. 한 커밋 늦다.
   - 앞선 키 요청은 전과 같이 누르는 즉시 버린다. 그래서 늦게 온 앞 키의 결과는 적용되지 않는다. 이 경쟁을 고정하는 테스트를 넣었다.
   - "키 바꾸는 중" 표시 시점은 같다.
3. **키 오류 "다시 시도"가 다시 시도하는 키 (자동 전환이 미리듣기·가이드 로딩 때문에 미뤄졌을 때)**
   - 전: 미뤄진 순간에도 "마지막 요청 키"가 저장된 키로 기록됐다.
   - 후: 실제로 자동 전환을 시작할 때 기록된다.
   - 키 오류가 떠 있으면서 자동 전환이 미뤄진 경우에만 다르다.
4. **다른 화면에서 저장된 가이드 음량·켜기·키가 들어올 때 (편집기가 열려 있을 때)**
   - 전: 커밋 뒤 다음 렌더에 화면에 반영됐다.
   - 후: 그 렌더에 바로 반영된다. 한 커밋 빠르다.
   - 반영 조건은 전과 같다. 음량을 고치는 중이거나 내 저장이 끝나기 전이면 덮지 않는다. 다만 이 조건을 커밋 뒤가 아니라 렌더 시점에 본다.
5. **반복 중 구간이 없어질 때 (재생 중 블록 선택이 사라지는 등)**
   - 전: 커밋 뒤에 반복이 꺼졌다.
   - 후: 그 렌더에서 바로 꺼진다. 한 커밋 빠르다.
   - 엔진의 반복 해제는 전과 같이 커밋 뒤에 한다.
6. **반복 중 다른 블록을 고를 때 (믹스 모드, 재생 위치가 새 구간 밖이면)**
   - 위치 표시가 새 구간 시작으로 바뀌는 시점은 같다(커밋 뒤, 엔진이 구간 이동을 알릴 때).
   - 재생 위치가 새 구간 안이라 옮기지 않는 경우:
     - 전: 커밋 뒤에 위치를 현재 시각으로 한 번 더 썼다.
     - 후: 쓰지 않는다. 다음 재생 프레임(약 16ms 안)이 쓴다.
7. **반복 중 다른 블록을 고를 때 (원곡 모드, 재생 위치가 새 구간 밖이면)**
   - 원곡을 구간 시작으로 옮기는 시점은 같다(커밋 뒤).
   - 위치 표시:
     - 전: 같은 커밋 뒤에 바로 바뀌었다.
     - 후: 다음 재생 프레임이나 원곡의 timeupdate가 바꾼다. 1프레임 안팎 늦다.
8. **만들기 모달의 맛보기에서 모델 바꾸기·"다음"·만들기 시작을 누를 때**
   - 전: 결과 플레이어를 모델에 맞추거나 두 플레이어를 멈추는 일이 커밋 뒤에 일어났다.
   - 후: 누른 핸들러 안에서 바로 일어난다. 한 커밋 빠르다.
9. **만들기 모달이 숨겨질 때 (환경 설정 열기, 실행 환경이 준비 상태에서 벗어남)**
   - 멈추는 시점은 같다(커밋 뒤). 처리 방식은 4번 항목에 적었다.
10. **맛보기 결과 목록을 받는 중에 곡이 바뀌거나 맛보기가 닫힐 때**
    - 전: 늦게 온 이전 곡의 목록·오류도 반영했다.
    - 후: 버린다. 동작 변경 허용 항목이다.
11. **가사 편집 내용이 바뀔 때 (편집기의 가사 편집, 만들기 모달의 가사 단계)**
    - 전: 부모가 "저장하지 않은 가사"를 커밋 뒤 다음 렌더에 반영했다(저장 버튼, 닫기 확인, 떠나기 체인).
    - 후: 바뀐 그 렌더에 반영한다. 한 커밋 빠르다.
    - 만들기 모달의 App 닫기 가로채기 알림도 커밋 뒤가 아니라 그 핸들러나 응답 안에서 한다.
12. **만들기 모달에서 입력을 비운 편집 상태로 곡의 "저장된 가사 있음"만 바뀔 때**
    - 전: 그 즉시 App 닫기 가로채기에 알렸다.
    - 후: 다음 가사 편집 상태 변화 때 알린다.
    - 모달이 떠 있는 동안 다른 곳에서 가사 유무가 바뀌는 경로는 찾지 못했다. 가사 지우기와 저장은 편집 상태도 함께 바뀌어 바로 알린다.
13. **렌더 수**
    - 가이드 음량·켜기·키 저장이 끝날 때 렌더가 1회 늘 수 있다(최대 1회).
    - 이유: 저장 대기 상태를 외부 저장소로 옮겼다. 그 알림은 동기 우선순위라서 같은 응답의 setGuideSaving과 한 렌더로 묶이지 않을 수 있다.
    - 하네스로는 잴 수 없어 측정하지 않았다. 재생 중 매 커밋 effect 수에는 영향이 없다.

## 항목별 변경

### 1. useMixer 자동 키 (원래 195)

- `keyLoading` state를 없앴다. 대신 `keyJob`(지금 바꾸는 키 요청)에서 파생한다.
  - applyKey(핸들러): 가드를 검사하고, 앞 요청을 즉시 abort한 뒤 `setKeyJob({ total })`만 한다. 반환값은 없어졌다. 쓰던 곳은 자동 키 effect뿐이었다.
  - 트랙 교체: `useAbortableEffect((signal) => …, [api, song.id, method, keyJob, …])`가 replaceTracks를 시작한다. effect 안에서 만든 AbortController를 `keyRequest`에 두어 핸들러가 즉시 abort할 수 있게 했다. 성공·실패 처리는 비동기 then·catch·finally에서 한다.
- 자동 적용은 렌더 중에 한다. 조건은 "이 로드 세션에서 아직 안 했음 && 조건 충족 && 시작 가능"이고, 이때 `setAutoKeySession(loadSession)`과 `setKeyJob`을 한다.
  - autoKey·applyKeyRef ref는 없앴다. lastKeyRequest는 state가 됐다.
- 경쟁 테스트를 추가했다(mixer "키를 바꾸는 중 다른 키를 고르면 앞 키의 늦은 결과는 버리고 마지막 키만 쓴다").
  - 앞 키의 응답을 다음 키를 누른 뒤, 커밋 전에 풀어 준다.
  - 핸들러의 즉시 abort를 지우면 `expected 1 to be +0`으로 실패한다.
  - HEAD useMixer로도 통과한다.

### 2. useMixer 저장된 값 반영 (원래 235·246)

- 저장 큐의 `guideDirty`·`mixerPending`을 작은 외부 저장소(`createSaveStore`)로 옮겼다. 렌더는 `useSyncExternalStore`로 `{ guideDirty, mixerBusy }`를 읽는다.
- 반영은 렌더 중에 한다. 이전 song 값과 비교해 바뀌었고 막을 조건이 없으면 setControls·setKeyState·setGenderState를 부른다.
- 235가 하던 guideSaved·guideDraft ref 갱신은 `useApplyEffect([adoptedGuideDb])`로 커밋 뒤에 한다. 원래와 같은 시점이고 setState는 없다.
- 테스트:
  - 기존 고정 테스트: 235 반영 끄기 → 1건 실패, 편집 중 보호 끄기 → 2건 실패, 246 반영·보호 끄기 → 각 1건 실패.
  - ref 갱신을 고정하는 테스트가 없어 추가했다(mixer "다른 곳에서 저장된 가이드 음량으로 슬라이더를 옮기면 이미 저장된 값이라 다시 저장하지 않는다").
    - ref 갱신을 지우면 실패한다.
    - HEAD로도 통과한다.

### 3. useMixer 반복 구간 (원래 215, 방안 a)

- MixerEngine에 `onLoopMoved` 이벤트를 더했다. setLoop가 구간 시작으로 옮길 때만 알린다.
  - 구독은 엔진을 만드는 useAbortableEffect에서 onEnd와 함께 건다. 엔진을 닫으면 풀린다.
- 엔진·원곡 구간 맞추기는 useApplyEffect가 한다.
  - 믹스 모드의 위치 갱신은 엔진 알림이 한다. 엔진 알림은 apply 안에서 동기로 오므로 r3에 적은 "엔진 콜백 안 동기 setState"다. 사용자 결정(a)대로 했다.
  - 원곡 모드는 위치를 직접 쓰지 않고 재생 시계에 맡긴다(위 7번 변화).
- 구간이 없어질 때의 setRepeating(false)는 렌더 중에 한다. 엔진 해제는 `loopDropped` 카운터에 걸린 useApplyEffect가 한다.
- 테스트:
  - 기존 고정 테스트: 엔진 알림 끄기·setLoop 끄기 → 각 1건, 반복 끄기 → 2건, 엔진 해제 끄기 → 1건 실패.
  - 원곡 모드 구간 이동은 고정 테스트가 없어 추가했다(mixer "원곡 모드 반복 중 다른 블록을 고르면 원곡을 새 구간 시작으로 옮기고 위치도 따라간다").
    - 끄면 실패하고, HEAD로도 통과한다.
    - 위치 확인 전에 16ms를 진행한다. 새 방식에서 위치가 다음 재생 프레임에 바뀌기 때문이다.

### 4. TastePanel 모델 변경·정지 (원래 276·283)

- TastePanel이 `ref`로 `TasteCommands { selectModel, stop }`를 낸다(React 19 ref prop + useImperativeHandle, deps는 안정 참조라 매 커밋 돌지 않는다).
- `active`·`stopToken` prop은 없앴다.
- MakeModal이 핸들러에서 직접 부른다:
  - 모델 Select onChange에서 `selectModel`을 부른다.
  - "다음"(가사 단계로)에서 `stop`을 부른다.
  - 만들기 시작(start, 원래 stopToken 증가 자리)에서 `stop`을 부른다.
- **숨겨질 때(visible=false) 경로 — 판단 필요**
  - visible은 App의 `editorVisible`에서 온다. 바뀌는 원인은 둘이다.
    - App의 환경 설정 열기. 만들기 모달이 떠 있을 때 눌리는 곳은 모달 안 "환경 설정" 링크뿐이다.
    - 실행 환경 상태가 준비에서 벗어남. 외부 이벤트라 핸들러가 없다.
  - EditorScreen·EditorContainer에는 이 경로가 없다.
  - Modal은 닫힐 때 AnimatePresence로 약 200ms 뒤에야 맛보기를 언마운트한다. 언마운트의 close에만 맡기면 그동안 소리가 난다.
  - 그래서 MakeModal의 기존 `useReleaseEffect(…, [visible, pending, cancelConfirmation])`에 `if (!visible) taste.current?.stop()`를 더했다.
    - 새 effect를 추가하지 않았다.
    - stop은 TastePanel 상태 기계의 dispatch(setPlayer)를 부른다. 그래서 "effect가 자식 상태를 바꾸는" 형태다.
  - 대안:
    - (가) 숨김은 언마운트 close에 맡긴다. 숨김 뒤 최대 200ms 동안 맛보기 소리가 계속 난다.
    - (나) App의 환경 설정 열기 핸들러와 실행 환경 구독에서 편집기 쪽으로 명령을 내리는 통로를 만든다. App이 T3b 대상이라 하지 않았다.
- 테스트:
  - tastePanel 테스트를 prop 변경 대신 명령 호출로 바꿨다. 단언은 그대로다.
    - `stopToken: 1`, `active: false` → `commands.current!.stop()`
    - `selectedModel` 변경 → prop과 `selectModel`을 함께 바꾸는 chooseModel 도우미
  - 고정 확인:
    - selectModel의 결과 갱신 끄기 → 2건, stop의 dispatch 끄기 → 2건, stop의 원곡 멈춤 끄기 → 1건 실패.
    - `preferredModel` dispatch는 끄기 전후 결과가 같다. validFor가 이미 모델로 거르므로 관찰할 수 없다. HEAD에서도 고정되지 않았다.
  - makeFlow:
    - "맛보기는 접지 않고 설정 단계에 바로 보인다"는 없어진 `active` prop을 보던 단언이었다. 감싼 div가 숨겨지지 않았는지로 바꿨다(구현 세부).
    - 연결 테스트를 추가했다(makeFlow "모델을 바꾸거나 다음·만들기로 넘어가거나 모달이 숨겨지면 맛보기에 바로 알린다"). 네 연결을 하나씩 지우면 모두 실패한다.
  - hookHarness에 `useImperativeHandle`(layout effect로 ref에 넣고 정리 때 비움)을 더했다.

### 5. TastePanel 목록 불러오기 (원래 183)

- `useAbortableEffect((signal) => { void latestRef.current.refresh(signal) }, [api, song.id, latestRef])`로 바꿨다. refresh는 signal이 abort됐으면 응답·오류를 버린다.
- 결과·생성 뒤 다시 받기 등 다른 refresh 호출은 signal 없이 원래대로다.
- 테스트를 추가했다(tastePanel "곡이 바뀐 뒤 늦게 온 이전 곡의 목록 응답은 버린다", 오류 쪽). 오류 버림을 지우면 실패한다.
- 성공 쪽 버림은 관찰할 수 없어 고정하지 않았다. 생성 전에는 구간이 없어 목록이 재생기에 들어가지 않고, 생성 뒤에는 목록을 다시 받는다.

### 6. LyricsEditor onDirtyChange (원래 98) — 지시와 다르게 함

- 먼저 확인한 것:
  - 메인 프로세스(src/main/closeGuard.ts)는 close 이벤트에서 dirty를 동기로 판정한다. 그래서 렌더러가 미리 알려야 한다.
  - 그 IPC는 이미 App의 `useApplyEffect(syncProjectWindow, [... windowUnsaved])`가 한다(외부 동기화).
  - App은 `useSyncExternalStore(leaveGuards.subscribe, leaveGuards.unsaved)`로 읽는다. 그래서 가드 쪽 값이 바뀔 때 누군가 `changed()`를 불러야 한다.
- 편집 상태 전체를 부모로 올리지 않은 이유:
  - 올려도 부모가 dirty를 렌더 중에 계산하면, `changed()` 알림을 다시 effect로 해야 한다. EditorScreen 662가 바로 그 형태(T3b 9곳 중 하나)다.
  - 로드·나누기 비동기 작업과 다시 열 때의 초기화까지 MakeModal·EditorScreen 두 곳으로 옮겨야 한다.
- 대신 한 방식 (React 문서의 "상태를 바꾸는 그 이벤트에서 부모에 알리기"):
  - LyricsEditor의 입력·저장 상태(text·language·format·ruby·loaded·parsed·choices·savedSignature·savedInput)를 한 state(`draft`)로 묶었다.
  - 모든 변경은 `update()`를 거친다. update는 다음 상태로 "편집됨·비었음"을 계산해, 바뀌었을 때만 `onDraftChange({ edited, empty })`를 그 자리(핸들러·응답)에서 부른다.
  - 부모는 그 두 값을 state로 들고, 렌더 중에 `lyricsUnsaved(draft, song.has_lyrics)`로 결합한다. has_lyrics는 부모가 최신 값으로 본다.
  - MakeModal의 `changed()`는 onDraftChange 핸들러 안에서 부른다. 가드의 `unsaved()`는 최근 두 값과 최신 has_lyrics(guards latest)로 계산한다.
- 매 커밋 effect를 늘리지 않으려고 한 조정:
  - 확인 창 정리를 `useReleaseEffect`에서 `useAbortableEffect((signal) => signal.addEventListener('abort', cancelConfirmation), …)`로 바꿨다(cancelConfirmation은 안정 참조).
  - 대신 `useLatestRef({ onDraftChange, reuseSavedForMake })` 하나를 쓴다.
- 테스트:
  - 부모 테스트(makeFlow·editorNotify·editorFlow)에서 `onDirtyChange(true/false)` 호출을 `onDraftChange({ edited, empty: false })`로 바꿨다(구현 세부, 단언은 그대로).
  - lyricsEditorLifecycle은 `onDraftChange`를 `lyricsUnsaved(…, currentSong.has_lyrics)`로 바꿔 기존 onDirty 단언을 그대로 쓴다.
  - 고정 확인: 알림 끄기 → 7건, MakeModal changed() 끄기 → 1건, 가드 unsaved 끄기 → 2건 실패.
  - 추가 3건(지우면 각각 실패):
    - lyricsEditorLifecycle "저장된 가사가 있는 곡에서 입력을 모두 지우면 저장하지 않은 편집으로 알린다" — has_lyrics 결합
    - lyricsEditorLifecycle "루비 확인 단계에서 루비를 고치면 저장하지 않은 편집으로 알린다" — 루비 고치기 알림
    - editorFlow "가사 편집에서 입력을 비운 것은 곡에 저장된 가사가 있을 때만 반영 안 된 편집이다" — EditorScreen 결합
  - 이 셋은 prop 이름이 바뀌어 HEAD로 돌려 보지 못했다. 결합식은 원래 `loaded && dirty && (text.trim() || has_lyrics)`와 같다.

### 7. hooks/ 밖 원시 effect

`grep -rnE "\buse(Layout)?Effect\(" src/renderer/src | grep -v hooks/` 결과가 없다(grep EXIT=1).

## 테스트 단언을 바꾼 곳 (시점 변화 때문)

- mixer "키 변환이 실패하면 알리고 다시 시도할 수 있다":
  - 전: `await mixer.applyKey(1); await flush()` 뒤에 오류를 확인했다.
  - 후: `mixer.applyKey(1)` 뒤 오류가 생길 때까지 flush를 반복한다.
  - 이유: applyKey가 더 이상 교체 작업 전체를 기다리는 promise가 아니다. 교체는 다음 커밋 뒤 effect가 시작한다(위 2번 변화).
- 그 밖에 바꾼 곳은 모두 prop·호출 방식 변경(구현 세부)이고, 단언 값은 그대로다(4·6번 항목에 적음).

## 매 커밋 도는 effect 수 (재생 중, HEAD → r3 → r4)

- useMixer 1 → 1 → 1 (latest useLatestRef)
  - useSyncExternalStore 두 개(엔진 실패, 저장 상태)는 값이 바뀔 때만 effect가 돈다.
  - 새 useAbortableEffect·useApplyEffect는 모두 deps 기반이다.
- TastePanel 2 → 1 → 1 (latestRef). useImperativeHandle은 deps가 안정 참조라 매 커밋 돌지 않는다.
- LyricsEditor 0 → 1 → 1. useReleaseEffect의 latest를 빼고 notify latest를 넣었다.
- MakeModal: r4 전과 같다. 기존 useReleaseEffect에 줄만 더했다.
- EditorScreen: r4 전과 같다. effect는 바꾸지 않았다.
- mixerEngine: effect 없음.
- Monitor 2→2, SubtitleCanvas 1→1, Timeline 2→2, SeekBar 1→1, PanelSeparator 1→1: r4에서 바꾸지 않았다.
- editorCommitCost 테스트(재생 중 위치만 바뀌는 커밋에서 effect 2)는 통과한다.

## 검증 (app 폴더)

```
pnpm typecheck; echo "EXIT=$?"                     → EXIT=0
pnpm test > …/test.log 2>&1; echo "EXIT=$?"         → EXIT=0 (Test Files 77 passed, Tests 842 passed)
pnpm lint > …/lint.txt 2>&1; echo "EXIT=$?"         → EXIT=1 (9 errors, 모두 T3b 9곳)
node scripts/quality-baseline.mjs --detail          → EXIT=0
```

pnpm lint 출력 전체 (경로 앞부분 `/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/`만 줄임):

```
> thebooth@0.1.0 lint /Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app
> eslint . --max-warnings 0


src/renderer/src/App.tsx
  339:22  error  useAbortableEffect는 signal을 실제로 쓰는 작업(비동기 응답 버리기, 구독·리스너 해제)에만 쓴다. 매개변수 없는 콜백은 이름만 바꾼 useEffect다. 부모에 알리기는 상태를 바꾸는 그 핸들러에서 호출하고, 값에서 나오는 것은 렌더 중에 계산하거나 상태를 끌어올린다  no-restricted-syntax
  352:22  error  useAbortableEffect는 signal을 실제로 쓰는 작업(비동기 응답 버리기, 구독·리스너 해제)에만 쓴다. 매개변수 없는 콜백은 이름만 바꾼 useEffect다. 부모에 알리기는 상태를 바꾸는 그 핸들러에서 호출하고, 값에서 나오는 것은 렌더 중에 계산하거나 상태를 끌어올린다  no-restricted-syntax

src/renderer/src/features/editor/EditorContainer.tsx
  44:22  error  useAbortableEffect는 signal을 실제로 쓰는 작업(비동기 응답 버리기, 구독·리스너 해제)에만 쓴다. 매개변수 없는 콜백은 이름만 바꾼 useEffect다. 부모에 알리기는 상태를 바꾸는 그 핸들러에서 호출하고, 값에서 나오는 것은 렌더 중에 계산하거나 상태를 끌어올린다  no-restricted-syntax
  73:22  error  useAbortableEffect는 signal을 실제로 쓰는 작업(비동기 응답 버리기, 구독·리스너 해제)에만 쓴다. 매개변수 없는 콜백은 이름만 바꾼 useEffect다. 부모에 알리기는 상태를 바꾸는 그 핸들러에서 호출하고, 값에서 나오는 것은 렌더 중에 계산하거나 상태를 끌어올린다  no-restricted-syntax
  74:22  error  useAbortableEffect는 signal을 실제로 쓰는 작업(비동기 응답 버리기, 구독·리스너 해제)에만 쓴다. 매개변수 없는 콜백은 이름만 바꾼 useEffect다. 부모에 알리기는 상태를 바꾸는 그 핸들러에서 호출하고, 값에서 나오는 것은 렌더 중에 계산하거나 상태를 끌어올린다  no-restricted-syntax

src/renderer/src/features/editor/EditorScreen.tsx
  272:22  error  useAbortableEffect는 signal을 실제로 쓰는 작업(비동기 응답 버리기, 구독·리스너 해제)에만 쓴다. 매개변수 없는 콜백은 이름만 바꾼 useEffect다. 부모에 알리기는 상태를 바꾸는 그 핸들러에서 호출하고, 값에서 나오는 것은 렌더 중에 계산하거나 상태를 끌어올린다  no-restricted-syntax
  662:22  error  useAbortableEffect는 signal을 실제로 쓰는 작업(비동기 응답 버리기, 구독·리스너 해제)에만 쓴다. 매개변수 없는 콜백은 이름만 바꾼 useEffect다. 부모에 알리기는 상태를 바꾸는 그 핸들러에서 호출하고, 값에서 나오는 것은 렌더 중에 계산하거나 상태를 끌어올린다  no-restricted-syntax

src/renderer/src/features/editor/MakeModal.tsx
  114:22  error  useAbortableEffect는 signal을 실제로 쓰는 작업(비동기 응답 버리기, 구독·리스너 해제)에만 쓴다. 매개변수 없는 콜백은 이름만 바꾼 useEffect다. 부모에 알리기는 상태를 바꾸는 그 핸들러에서 호출하고, 값에서 나오는 것은 렌더 중에 계산하거나 상태를 끌어올린다  no-restricted-syntax

src/renderer/src/features/prepare/useModelInstalls.tsx
  116:22  error  useAbortableEffect는 signal을 실제로 쓰는 작업(비동기 응답 버리기, 구독·리스너 해제)에만 쓴다. 매개변수 없는 콜백은 이름만 바꾼 useEffect다. 부모에 알리기는 상태를 바꾸는 그 핸들러에서 호출하고, 값에서 나오는 것은 렌더 중에 계산하거나 상태를 끌어올린다  no-restricted-syntax

✖ 9 problems (9 errors, 0 warnings)

 ELIFECYCLE  Command failed with exit code 1.
```

baseline (요약):

```
effects: 12 (10 files)   ← 모두 hooks/ (useJobs 3, useAbortableEffect·useApplyEffect·useEventListener·useInterval·useJob·useLatestRef·useProjectCommands·useReleaseEffect·useUnmount 각 1)
eslintDisable: 0 (0 files)
timers: 31 (16 files)
lineComments: 300 (50 files)
blockCommentLines: 701 (63 files)
bridgeAccess: 1 (1 files)
rendererTimers: 26
crossImports: 0
```

## 바꾼 파일 (r4, app/ 기준)

- src/renderer/src/features/editor/useMixer.ts (1·2·3)
- src/renderer/src/features/editor/mixerEngine.ts (onLoopMoved)
- src/renderer/src/features/editor/TastePanel.tsx (4·5)
- src/renderer/src/features/editor/MakeModal.tsx (4 연결, 6 부모)
- src/renderer/src/features/editor/EditorScreen.tsx (6 부모. T3b lint 두 곳은 손대지 않음)
- src/renderer/src/features/songs/LyricsEditor.tsx (6)
- tests/mixer.test.tsx (+3건, 단언 1곳 대기 방식)
- tests/tastePanel.test.tsx (명령 호출로 구동, +1건)
- tests/makeFlow.test.tsx (+1건, 단언 1곳 구현 세부, 호출 형태)
- tests/editorNotify.test.tsx, tests/editorFlow.test.tsx (호출 형태, editorFlow +1건)
- tests/lyricsEditorLifecycle.test.tsx (콜백 형태, +2건)
- tests/hookHarness.ts (useImperativeHandle)
