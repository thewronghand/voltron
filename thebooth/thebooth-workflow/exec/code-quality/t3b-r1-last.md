# t3b-r1 보고 (executor)

브랜치 `chore/code-quality`, 커밋 안 함. 작업 폴더 `thebooth-code/app`. T3a 파일(hooks/ 래퍼·하네스·T3a 테스트)과 eslint.config.js는 건드리지 않았다.

## 결론

- 대상 4파일의 effect 41개를 모두 없앴다(대상 파일 안 `useEffect`·`useLayoutEffect` 0).
- 전체 effect: 106 → 65.
- hooks/에 래퍼를 새로 만들지 않았다. T3a 래퍼(useAbortableTask·useEventListener·useLatestRef·useReleaseOnChange·useUnmount)와 React의 useSyncExternalStore만 썼다.
- 기존 테스트는 고치지 않았다. 새 테스트 파일 1개(`tests/editorNotify.test.tsx`, 3건)를 더했다. 기존 테스트가 잡지 못하던 세 가지 동작을 고정한다. 셋 다 원래 코드(HEAD 버전을 잠시 복사해 실행)에서도 통과한다.
- typecheck·lint·test 모두 EXIT=0. Test Files 75, Tests 821 통과.

## 파일별 effect (전 → 후, 줄은 원래 줄)

### App.tsx 12 → 0

- **34 EngineStatus 연결 확인**: 래퍼로 옮김. `useAbortableTask(task, baseUrl && token ? JSON.stringify([baseUrl, token]) : null)`.
  - `active` 플래그를 `signal.aborted`로 바꿨다.
  - key 문자열은 원래 deps `[baseUrl, token]`가 바뀔 때만 바뀐다.
- **205 queuedOpensRef 갱신**: 없앰. ref를 지우고 requestOpen이 `queuedOpens`를 직접 읽는다.
  - requestOpen은 늘 최신 것으로 불린다. 경로는 useProjectCommands(최신 핸들러), drop(렌더 핸들러), openDialog·대기열(requestOpenRef·래퍼 task)이다.
- **206 window dragover·drop 기본 동작 막기**: 래퍼로 옮김. `useEventListener(window, 'dragover' | 'drop', ...)`를 둘 쓴다. 구독은 마운트 때 한 번이다.
- **219 leaveGuards 구독 → editorUnsaved**: 없앰. `useSyncExternalStore(leaveGuards.subscribe, leaveGuards.unsaved)`로 읽는다(외부 저장소 읽기).
  - 원래는 초기값 false에서 시작해 알림이 올 때만 갱신했다. 지금은 렌더마다 `unsaved()`를 읽는다.
  - 각 화면이 값을 바꾼 직후 바로 `changed()`를 부르므로 읽는 값은 같다.
- **226 syncProjectWindow(창 상태 맞추기)**: 래퍼로 옮김. `useAbortableTask(task, JSON.stringify(windowSync))`.
  - 메인 프로세스에 보내는 외부 동기화다.
  - key 문자열은 원래 deps 다섯 개 중 하나라도 바뀔 때만 바뀐다.
- **296 leaveBlockedRef 갱신**: 래퍼로 옮김(useLatestRef). passive 단계 갱신이 layout 단계로 앞당겨졌다. holdClose 타이머에서만 읽어서 보이는 차이는 없다.
- **316 언마운트 때 holdClose 타이머 정리**: 래퍼로 옮김(useUnmount).
- **336 requestOpenRef 갱신**: 래퍼로 옮김(useLatestRef). openDialog에서 쓴다.
- **338 대기열 맨 앞 열기**: 래퍼로 옮김. `useAbortableTask(task, nextQueued)`이고, nextQueued가 없으면 null이다.
  - task는 최신 렌더의 requestOpen을 바로 부른다. 원래 requestOpenRef가 하던 일이다.
  - 실행 조건은 원래 deps `[nextQueued, setQueuedSource]`와 같다. setQueuedSource는 고정이다.
- **351 폴더 단계 loading→setup이면 보관 안내**: 없앰. 상태를 바꾸는 그 자리(`changeFolderGate`)에서 안내한다.
  - 바뀌기 전 `gateNow()`가 'loading'이고 바뀐 뒤가 'setup'이면, 보관한 열기·음원에 맞는 문구를 띄운다.
  - folderGate가 'loading'에서 'setup'이 되는 길은 changeFolderGate('setup')뿐이다. StartScreen은 view.showSongs·api·!songId일 때만 있고, 사라지면 'loading'을 알린다.
  - previousGate ref와 queuedNotice 계산을 지웠다.
  - changeFolderGate는 useCallback을 풀었다(최신 클로저가 필요). StartScreen은 useLatestRef로 받으므로 영향이 없다.
- **358 createRef 갱신**: 없앰. 대기 음원 task가 최신 렌더의 create를 바로 부른다.
- **359 보관한 음원으로 만들기**: 래퍼로 옮김. `useAbortableTask(task, nextSource)`이고, 없으면 null이다.

### features/editor/EditorContainer.tsx 6 → 0

- **36 프로젝트 손잡이 등록(곡을 불러오면)**: 래퍼로 옮김. `useAbortableTask`의 key는 `useMemo(() => loaded && registerProject ? { registerProject, project } : null, [loaded, registerProject, project])`이다.
  - 등록 해제는 abort 때 한다.
  - registerProject가 없으면 원래도 아무것도 하지 않았다.
- **38 저장 상태 알림(onProjectStatus)**: 래퍼로 옮김. `useAbortableTask`의 key는 `useMemo([loaded, path, title, dirty, onProjectStatus])`이다.
  - 상태가 바뀌는 곳은 useSongController의 setSong이다. 대상 밖이라 핸들러로 옮길 수 없다.
- **39 언마운트 때 null 알림**: 래퍼로 옮김(useUnmount). onProjectStatus는 App의 setProjectWindow라 고정이다.
- **63 처음 만들기 표시(onFirstMake)**: 래퍼로 옮김. `useAbortableTask(task, initial ? onFirstMake ?? null : null)`.
  - 원래 deps `[initial, onFirstMake]`일 때 실제로 부르는 경우와 같다(initial일 때만, onFirstMake가 바뀔 때마다).
  - 핸들러로 옮기지 않은 이유: initial은 서버 곡 상태에서 나온다. 바뀌는 곳이 대상 밖(useSongController)이다.
- **64 처음 만들기 끝(onFirstMakeDone)**: 래퍼로 옮김. key는 `firstMakePending && !activeMake && !initial ? onFirstMakeDone ?? null : null`이고, 같은 이유로 실행 조건이 원래와 같다.
- **79 SourceEmpty 떠나기 확인 등록**: 래퍼로 옮김. `useAbortableTask(task, registerLeaveGuard ?? null)`이고, 등록 해제는 abort 때 한다.

### features/editor/MakeModal.tsx 6 → 0

- **85 `[visible, pending]` 바뀌면, 가려졌거나 요청 중일 때 확인 창 취소**: 래퍼로 옮김. `useReleaseOnChange(JSON.stringify([visible, pending]), () => { if (!visible || pending) cancelConfirmation() })`.
  - release는 최신 렌더 것이라 바뀐 뒤 값으로 판정한다.
  - ExportModal(T3a)처럼 85·86을 key 하나로 합치지 않았다. 합치면 다시 보일 때(visible false→true)도 취소된다.
  - 그 경우는 실제로 일어난다. 환경 설정이 떠 있는 동안(visible=false) 메뉴 닫기 체인이 만들기 창의 가사 확인을 띄운 뒤, 설정이 닫혀 visible이 true가 되는 경우다. 원래는 이때 확인 창이 남는다.
  - 새 테스트로 고정했다.
- **86 `[api, song.id, targetState, dirty, step]` 바뀌면 확인 창 취소**: 래퍼로 옮김. `useReleaseOnChange(useMemo([...]), cancelConfirmation)`.
- **99 끝난 만들기를 한 번 알림(onFinished)**: 래퍼로 옮김. `useAbortableTask(task, doneJob)`.
  - 원래 deps에 있던 song·onFinished가 바뀔 때도 다시 돌았지만 `handled` 가드 때문에 아무것도 하지 않았다. key를 doneJob 하나로 줄여도 결과가 같다.
- **175 떠나기 체인용 ref 4개 갱신**: 래퍼로 옮김. `useLatestRef({ ask, left, busy, flush })` 하나로 합쳤다.
- **183 체인 등록**: 래퍼로 옮김. `useAbortableTask(task, registerLeaveGuard ?? null)`이고, 등록 해제는 abort 때 한다.
- **188 dirty가 바뀌면 dirtyRef 갱신 + changed() 알림**: 없앰. dirty를 바꾸는 setter(`setDirty`, useCallback 고정)에서 dirtyRef를 바꾸고 changed()를 부른다.
  - 값이 그대로면 알리지 않는다. 원래 deps `[dirty]`와 같다.
  - 마운트 때의 changed()는 빠졌다. 등록(register)이 이미 emit하므로 구독자가 받는 값은 같다.
  - setter를 고정한 이유: LyricsEditor 98의 effect deps에 onDirtyChange가 있다. 매 렌더 새 함수를 주면 그 effect가 매번 다시 돈다.

### features/editor/EditorScreen.tsx 17 → 0

- **65 useNarrow(matchMedia, 없으면 resize)**: 없앰. 모듈 함수 `subscribeNarrow`·`narrowNow`와 `useSyncExternalStore`로 읽는다(외부 저장소 읽기).
- **81 useShortHeight(resize)**: 없앰. `subscribeResize`·`shortHeightNow`와 `useSyncExternalStore`로 읽는다.
  - 두 경우 모두 구독 수는 같다(matchMedia change 1, resize 1).
  - getSnapshot이 렌더마다 `window.matchMedia(query).matches`를 읽는다. 원래는 처음 한 번만 읽었다. 렌더 횟수는 같고 렌더당 matchMedia 호출이 하나 늘었다.
- **117 useEditingReport: editing 알림**: 래퍼로 옮김. `useAbortableTask(task, useMemo([editKey, editing, onEditing]))`.
  - editing은 text 상태와 value prop에서 나온다. value는 타임라인 끌기·되돌리기로도 바뀌므로 핸들러만으로는 다 잡지 못한다.
- **118 useEditingReport: 언마운트·key 변경 때 false 알림**: 래퍼로 옮김. `useAbortableTask`가 abort 리스너에 그 렌더의 editKey·콜백을 담아 둔다. 정리 시점에 이전 값으로 알리던 원래 의미 그대로다.
- **241 커밋 대기 풀기(commitTick)**: 래퍼로 옮김. `useAbortableTask(task, commitTick)`. "다음 커밋 뒤"라는 커밋 시점 자체가 필요한 장치라 남겼다.
- **243 mounted 표시와 언마운트 때 대기 풀기**: 래퍼로 옮김. `useAbortableTask`(마운트 한 번)이고, 해제는 abort 때 한다.
  - useUnmount를 쓰지 않은 이유: main.tsx가 StrictMode다. 가짜 언마운트 뒤 다시 마운트할 때 mounted=true로 되돌려야 원래와 같다.
- **274 맛보기 통로(onTasteBridge)를 매 커밋 건넴**: 래퍼로 옮김. 이제 매 커밋이 아니라 onTasteBridge가 바뀔 때만 건넨다(`useAbortableTask(task, onTasteBridge ?? null)`).
  - 건네는 객체는 getter다. `useLatestRef({ position, duration, playing, mixer })`의 최신 값을 읽는다.
  - 부모(EditorContent)는 이 값을 핸들러(만들기 열기·맛보기 재생 전)에서만 읽는다. 읽는 값은 원래와 같고, effect 실행 수는 줄었다. EditorContent가 콜백을 인라인으로 넘겨서, EditorContent가 렌더될 때만 다시 건넨다.
  - 새 테스트로 "건넨 통로가 지금 값을 읽는다"를 고정했다.
- **277 여러 값이 바뀌면 확인 창 취소**: 래퍼로 옮김. `useReleaseOnChange(useMemo([...원래 deps 12개]), cancelConfirmation)`.
  - 원래도 어느 값이 바뀌든 무조건 취소했으므로 MakeModal 85 같은 문제는 없다.
- **278 프록시 자동 시작**: 래퍼로 옮김. `useAbortableTask(task, useMemo([...원래 deps 10개]))`. 본문은 그대로다.
- **287 서랍 열림: 포커스 + keydown(Escape·Tab 가두기)**: 래퍼로 옮김. `useAbortableTask(task, useMemo([drawerMode, drawer, lyricsOpen]))`이고, listener 해제는 abort 때 한다.
  - lyricsOpen이 바뀔 때 다시 포커스하는 원래 동작을 지키려고 useEventListener로 나누지 않았다.
- **303 파형 불러오기**: 래퍼로 옮김. `useAbortableTask(task, useMemo([api, song.id, song.status.separation, waveKey]))`. `active`를 `signal.aborted`로 바꿨다.
- **309 타이밍 불러오기**: 래퍼로 옮김. `useAbortableTask(task, useMemo([...원래 deps]))`.
  - 일찍 return해도 sequence를 올리는 것, 요청한 경우에만 정리 때 sequence를 올리는 것은 원래와 같다(abort 리스너는 요청 경로에서만 단다).
- **321 레이아웃 측정(ResizeObserver + resize)**: 래퍼로 옮김. `useAbortableTask(task, useMemo([waveform, shortHeight]))`이고, disconnect·해제는 abort 때 한다.
  - 노드 넷이 늘 렌더되고 deps 변화 때 다시 재야 해서 ref 콜백으로 옮기지 않았다.
- **372 실행 취소 단축키(keydown, deps 없음 → 매 커밋 재구독)**: 래퍼로 옮김. `useEventListener<KeyboardEvent>(visible && !lyricsOpen && !makeOpen && !exportOpen ? window : null, 'keydown', handler)`.
  - 핸들러는 최신 것이다. 이제 매 커밋 다시 구독하지 않고, 조건이 바뀔 때만 건다.
- **590 떠나기 체인용 ref 5개 갱신**: 래퍼로 옮김. `useLatestRef({ ask, pause, flush, settle, busy })` 하나로 합쳤다.
- **604 체인 등록**: 래퍼로 옮김. `useAbortableTask(task, registerLeaveGuard ?? null)`이고, 등록 해제는 abort 때 한다.
- **609 unsaved가 바뀌면 unsavedRef 갱신 + changed()**: 래퍼로 옮김. `useAbortableTask(task, unsaved)`.
  - unsaved는 draft·가사·입력란·제목·가수·불투명도 등 여러 상태에서 나온다. setter 한 곳으로 모을 수 없다.

## 실행 순서 변화와 판단

1. **App 351 → changeFolderGate**
   - 원래 순서: StartScreen이 폴더 결과를 알림 → App 렌더 → 커밋 → effect에서 안내.
   - 지금: 알리는 그 자리에서 바로 안내한다. 안내 토스트가 한 프레임 일찍 뜬다.
   - 안내 문구는 핸들러 시점의 `queuedOpens`(마지막 렌더 값)와 `queuedSourceRef`로 고른다. 대기열이 바뀐 바로 그 배치에서 폴더 결과가 같이 오면 원래(커밋된 값)와 다를 수 있다. 끌어다 놓기와 폴더 설정 읽기 완료가 같은 틱에 겹쳐야 생긴다. 보이는 차이는 없다고 판단한다.
2. **MakeModal 188 → setDirty**: changed() 알림(App의 editorUnsaved·창 닫기 가로채기 갱신)이 커밋 뒤가 아니라 setDirty 호출 즉시 나간다. App의 상태 갱신이 같은 배치에 들어가 한 번에 그려진다. 보이는 차이는 없다.
3. **useLatestRef로 옮긴 ref들**(App 296·336, MakeModal 175, EditorScreen 590·274의 통로 값): 갱신이 passive 단계에서 layout 단계로 앞당겨졌다. 모두 핸들러·타이머·비동기에서만 읽어 보이는 차이는 없다.
4. **useReleaseOnChange로 옮긴 확인 창 취소**(MakeModal 85·86, EditorScreen 277)
   - 같은 커밋의 새 effect 단계가 아니라 정리 단계에서 취소한다. 같은 커밋이다.
   - 언마운트 때도 취소를 부른다. useConfirm의 언마운트 해제와 결과(false)가 같다.
5. **EditorScreen 372 단축키**: 원래는 매 커밋 다시 붙어 window keydown 리스너 중 늘 287(서랍 Escape·Tab) 뒤에 있었다. 지금은 서랍을 여닫으면 287이 뒤로 갈 수 있다. 두 핸들러가 보는 키(Escape·Tab 대 Ctrl/⌘+Z·Y)가 겹치지 않고 전파도 막지 않아 결과는 같다.
6. **EditorScreen 274 맛보기 통로**: 매 커밋 새 객체를 건네던 것을, 한 번 건넨 getter 객체가 최신 값을 읽는 방식으로 바꿨다. 부모가 읽는 시점(핸들러)의 값은 같다.
7. **EditorScreen 65·81**: 처음 값은 원래도 렌더 때 읽고 effect에서 한 번 더 맞췄다. 지금은 렌더마다 읽는다. 값이 바뀌는 시점(이벤트 → 다시 렌더)은 같다.

재생 관련: EditorScreen에서 구독 수가 늘어난 곳은 없다. 매 커밋 돌던 effect 둘(274 통로, 372 단축키 재구독)이 조건이 바뀔 때만 돌게 바뀌었다. useMixer·Monitor·Timeline은 T3c 범위라 손대지 않았다.

## 테스트

- 기존 테스트는 수정하지 않았다.
- 새 파일 `tests/editorNotify.test.tsx`(3건). 기존 테스트에서는 아래 셋을 빼도 통과해서 더했다.
  - MakeModal: 저장 안 한 가사 여부가 바뀔 때만 체인 구독자에게 알린다. 같은 값이면 알리지 않는다.
  - MakeModal: 가려진 채 연 확인 창은 다시 보여도 닫히지 않는다. 요청이 시작되면(pending) 닫힌다.
  - EditorScreen: 건넨 맛보기 통로가 지금의 곡 길이를 읽는다.
- 원래 코드 확인: MakeModal·EditorScreen의 HEAD 버전(T3a가 손대지 않은 파일)을 잠시 복사해 새 테스트를 돌렸다. 3건 통과(EXIT=0). 확인한 뒤 내 버전으로 되돌렸다.
- mutation(되돌리면 빨간불, 확인 뒤 원복):
  - App changeFolderGate의 `showNotice` 제거 → folderGate 3건 실패
  - App editorUnsaved를 `false`로 → startFlow 1건 실패
  - App 대기열 task의 `requestOpen` 호출 제거 → folderGate·startFlow 실패(EXIT=1)
  - MakeModal setDirty의 `changed()` 제거 → 새 테스트 실패(기존 테스트는 통과했다)
  - MakeModal setDirty의 "같은 값이면 알리지 않음" 제거 → 새 테스트 실패
  - MakeModal 85를 무조건 취소로 → 새 테스트 실패
  - MakeModal 85 제거 → 새 테스트 실패
  - EditorScreen 통로 getter를 값 복사로 → 새 테스트 실패
  - EditorScreen 609의 `changed()` 제거 → editorFlow 2건 실패
  - EditorScreen narrow uSES를 `false`로 → editorFlow·editorLayout 실패(EXIT=1)
  - EditorContainer useUnmount(null 알림) 제거 → editorContainerFlow 1건 실패

## 범위 밖으로 남긴 것

- eslint.config.js의 임시 예외(`react-hooks/set-state-in-effect` off)에 App.tsx가 아직 들어 있다. 이제 App.tsx에 effect가 없어 필요 없는 항목이다. 지시대로 건드리지 않았다(T3d).
- `useMemo([...deps])`를 key로 넘기는 형태(useAbortableTask·useReleaseOnChange)가 EditorScreen에 7곳, MakeModal·EditorContainer에 1곳씩 있다. T3a ExportModal과 같은 형태다. 모양이 effect deps와 같아서, T3d에서 린트로 잠글 때 이 형태를 허용할지 정해야 한다.

## 검증 (app 폴더)

```
pnpm typecheck; echo "EXIT=$?"                                → EXIT=0
pnpm lint; echo "EXIT=$?"                                     → EXIT=0
pnpm test > /tmp/claude-501/t3-test.log 2>&1; echo "EXIT=$?"  → EXIT=0 (Test Files 75 passed, Tests 821 passed)
node scripts/quality-baseline.mjs --detail                    → EXIT=0
```

baseline:

```
effects: 65 (16 files)
  13 useMixer.ts, 12 Monitor.tsx, 12 TastePanel.tsx, 8 Timeline.tsx, 5 LyricsEditor.tsx, 3 hooks/useJobs.ts,
  2 PanelSeparator.tsx, 2 SeekBar.tsx,
  1씩 hooks/useAbortableTask·useEventListener·useInterval·useJob·useLatestRef·useProjectCommands·useReleaseOnChange·useUnmount
eslintDisable: 0 (0 files)
timers: 31 (16 files)
lineComments: 292 (50 files)
blockCommentLines: 702 (63 files)
bridgeAccess: 1 (1 files)
rendererTimers: 26
crossImports: 0
```

(T3a 끝: effects 106 / timers 31 / lineComments 292 / rendererTimers 26)

## 바꾼 파일

- 수정: src/renderer/src/App.tsx, src/renderer/src/features/editor/EditorContainer.tsx, src/renderer/src/features/editor/EditorScreen.tsx, src/renderer/src/features/editor/MakeModal.tsx
- 새 파일: tests/editorNotify.test.tsx
