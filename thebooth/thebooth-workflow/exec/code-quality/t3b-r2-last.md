# t3b-r2 보고 (executor)

브랜치 `chore/code-quality`, 커밋 안 함. T3a(2cb0349) 위에서 작업했다. t3b-r1 변경도 아직 커밋되지 않은 채 같이 있다.

## 결론

- `useAbortableTask(task, deps)`·`useReleaseOnChange(deps, release)`가 이제 deps 배열을 받는다. 정확성 키로 쓰던 useMemo(객체·배열 identity)는 0개다.
  - 남은 useMemo 4개는 모두 값 자체다: api 객체 3(App·SettingsModal·modelsContext), 컨텍스트 value 1.
- 암묵 규칙을 없앴다.
  - "key 생략 = 마운트 1회"는 `[]`로 쓴다.
  - "key null = 건너뜀"은 task 안의 조건으로 옮겼다.
- 래퍼 안에서 `useEffect(fn, deps)`처럼 변수 deps를 넘기지 않는다. 그렇게 넘기면 react-hooks 린트가 경고한다(non-literal·spread). 린트 예외 없이 다른 구조로 풀었다(아래).
- eslint 임시 예외에서 App.tsx·useModelInstalls.tsx를 뺐다. useMixer.ts만 남는다.
- ExportModal 회귀 테스트를 새 파일로 더했다(4건). 두 취소 조건을 하나로 합치면 실패하는 것을 확인했다.
- typecheck·lint·test 모두 EXIT=0. Test Files 76, Tests 826 통과.

## 래퍼 구조 (src/renderer/src/hooks/)

### useAbortableTask(task, deps: DependencyList)

- deps 없는 useEffect가 커밋마다 돈다. 지난번 deps와 Object.is로 하나씩 비교해 같으면 아무것도 하지 않는다.
- 다르면(처음 포함) 이전 controller를 abort하고 그 렌더의 task를 새 signal로 부른다.
- 빈 deps의 useEffect 하나를 더 둔다. 언마운트 정리에서 abort하고 저장한 deps를 비운다. StrictMode의 가짜 언마운트·재마운트 때 task를 다시 부르게 하려는 것이다(일반 effect와 같은 의미).
- 이제 task를 그 렌더의 클로저에서 바로 부르므로 useLatestRef가 필요 없어 뺐다. effect 2개가 됐다(baseline의 useAbortableTask 2).

### useReleaseOnChange(deps, release)

- `useLatestRef(release)`와 `useAbortableTask(signal => signal에 abort 리스너, deps)`로 만들었다.
- 처음에는 부르지 않고, deps가 바뀔 때와 언마운트 때 최신 release를 부른다. T3a 계약과 같다.
- 자기 effect는 없다(baseline에서 빠짐).

### 다른 구조 후보와 제외 이유

- **렌더 중 deps 비교 후 state set**: deps가 바뀔 때마다 그 컴포넌트를 한 번 더 렌더한다. EditorScreen은 drafts·selected 변화마다 두 번 렌더하게 돼서 쓰지 않았다.
- **render에서 ref에 쓰기**: 린트(refs) 위반이다.
- **useEffect 별칭 import로 린트 피하기**: 회피라서 쓰지 않았다.

### 동작·성능 차이 (판단 필요)

- **실행 시점**
  - 원래는 deps가 바뀌면 정리 단계에서 abort했다. React는 트리 전체의 passive 정리를 모든 생성보다 먼저 돌린다.
  - 지금은 abort와 새 task가 둘 다 그 effect의 생성 순서에서 일어난다. 그래서 같은 커밋에서 다른 컴포넌트의 생성 effect보다 abort가 늦을 수 있다.
  - 정리 쪽 작업은 요청 버리기·등록 해제·리스너 해제·확인 창 취소다. 해당하는 경우: 등록 쪽은 registerLeaveGuard·registerProject가 바뀔 때(둘 다 고정)뿐이고, 확인 창 취소는 같은 컴포넌트 안의 일이다. 보이는 차이는 없다고 판단한다.
  - 언마운트 때는 원래처럼 정리 단계에서 abort한다.
- **비용**
  - 이 래퍼를 쓰는 컴포넌트는 커밋마다 래퍼 수만큼 effect 콜백이 돌고, deps를 얕게 비교한다.
  - EditorScreen은 래퍼 호출이 약 13개다. 재생 중 위치 갱신으로 커밋될 때마다 그만큼 콜백이 돈다.
  - 원래도 React가 커밋마다 deps를 비교했으니, 늘어난 것은 콜백 호출과 passive effect 예약이다. 렌더 횟수와 구독 수는 늘지 않았다.
  - 재생 성능이 걱정되면 실기 측정이 필요하다. 측정하지 않았다.
- **null key의 의미**: 원래는 key가 null이면 task를 부르지 않았다. 지금은 부르고 task 안에서 바로 return한다. abort 시점과 결과는 같다.

## 호출부 이전 (동작 동일)

### T3a 파일

- StartScreen 2곳, LegacySongs, FolderSettings, ExportModal(폴더 기본값), sidecarContext, runtimeContext: key 생략 → `[]`
- StartScreen·LegacySongs `load`, modelsContext·useSongController `refresh`: `[load]`·`[refresh]`
- useSongController 폴링
  - 전: `useMemo(() => activeJobId ? {activeJobId, refresh} : null)`를 key로 썼다.
  - 후: deps `[activeJobId, refresh]`, task 안에서 `if (!activeJobId) return`.
- useModelInstalls: `judgedAnnouncement`(state 객체, identity가 곧 값) → `[judgedAnnouncement]`
- ExportModal 확인 창 취소: `useMemo([song.id, targetState, form, step])` → 배열을 그대로 넘긴다. `` `${visible}:${busy}` `` → `[visible, busy]`
- runningCloseToast: `active` → `[active]`

### T3b 파일

- App: EngineStatus `[baseUrl, token]`, 창 상태 맞추기 `[windowOpen, windowPath, windowTitle, windowDirty, windowUnsaved]`(JSON 문자열 key 대신), 대기열 `[nextQueued]`, 보관 음원 `[nextSource]`
- EditorContainer
  - 등록: useMemo 객체 key → `[loaded, registerProject, project]`, task 안에서 조건 확인
  - 저장 상태: useMemo → `[loaded, path, title, dirty, onProjectStatus]`
  - onFirstMake: `[initial, onFirstMake]`
  - onFirstMakeDone: `[firstMakePending, activeMake, initial, onFirstMakeDone]`
  - 이 둘은 이제 원래 effect의 deps·조건과 글자 그대로 같다.
  - SourceEmpty: `[registerLeaveGuard]`
- MakeModal: `[visible, pending]`, `[api, song.id, targetState, dirty, step]`, `[doneJob]`, `[registerLeaveGuard]`
- EditorScreen
  - useMemo 키 8곳을 배열로 바꿨다: useEditingReport 2, 확인 창 취소, 프록시, 서랍, 파형, 타이밍, 측정.
  - `[commitTick]`, mounted `[]`, `[onTasteBridge]`, `[registerLeaveGuard]`, `[unsaved]`

참고: 래퍼 호출부의 deps는 린트(exhaustive-deps)가 검사하지 않는다. `additionalHooks`로 켜면 task가 쓰는 함수(requestOpen·create 등, 매 렌더 새 함수)를 deps에 넣으라고 요구해서 의미가 바뀐다. 켜지 않았다.

## 테스트

- **tests/hooks.test.tsx**(T3a, 래퍼 계약 테스트)를 새 시그니처로 고쳤다. 래퍼 API가 바뀌어서다.
  - useAbortableTask: deps가 바뀔 때만 최신 task를 부르고, 언마운트 때 abort하는지 보는 1건을 고쳤다.
  - useAbortableTask: 빈 deps는 마운트 1회만 부르는지 보는 1건을 새로 넣었다.
  - "null이면 부르지 않는다" 단언은 그 규칙을 없앴으므로 뺐다.
  - useReleaseOnChange·하네스 테스트는 인자 형태만 바꿨다.
- **tests/exportConfirmRelease.test.tsx**(새 파일, 4건). visible·busy 각각에 대해 확인한다.
  - (a) 확인 창이 열린 채 내보낼 수 없게 되면 닫힌다.
  - (b) 내보낼 수 없는 동안 뜬 확인 창은, 다시 내보낼 수 있게 돼도 남는다.
  - (b)가 생기는 실제 경로: 폴더 쓰기 확인(checkFolder)을 기다리는 동안 visible이나 busy가 바뀌고, 그 뒤에 확인 창이 뜬다. 테스트에서는 checkFolder를 mock해 이 순서를 재현했다.
- mutation(확인 뒤 원복)
  - ExportModal 두 조건을 `[visible && !busy, song.id, targetState, form, step]` 하나로 합침 → (b) 2건 실패(EXIT=1)
  - ExportModal visible·busy 취소 제거 → (a) 2건 실패
  - useAbortableTask의 deps 같으면 건너뛰기 제거 → 131건 실패
  - useAbortableTask의 언마운트 abort 제거 → 11건 실패(StartScreen loading 알림, 폴링 중단, 래퍼 계약 등)
- r1에서 더한 tests/editorNotify.test.tsx(3건)는 그대로 통과한다.

## eslint.config.js

- 임시 예외(`react-hooks/set-state-in-effect` off)의 files를 `['src/renderer/src/features/editor/useMixer.ts']`만 남겼다.
- 처음 sed로 고치려던 것은 권한 분류기가 막았다. Edit 도구로 같은 한 줄만 고쳤다.

## 검증 (app 폴더)

```
pnpm typecheck; echo "EXIT=$?"                                → EXIT=0
pnpm lint; echo "EXIT=$?"                                     → EXIT=0
pnpm test > /tmp/claude-501/t3-test.log 2>&1; echo "EXIT=$?"  → EXIT=0 (Test Files 76 passed, Tests 826 passed)
node scripts/quality-baseline.mjs --detail                    → EXIT=0
```

baseline:

```
effects: 65 (15 files)
  13 useMixer.ts, 12 Monitor.tsx, 12 TastePanel.tsx, 8 Timeline.tsx, 5 LyricsEditor.tsx, 3 hooks/useJobs.ts,
  2 PanelSeparator.tsx, 2 SeekBar.tsx, 2 hooks/useAbortableTask.ts,
  1씩 hooks/useEventListener·useInterval·useJob·useLatestRef·useProjectCommands·useUnmount
eslintDisable: 0 (0 files)
timers: 31 (16 files)
lineComments: 292 (50 files)
blockCommentLines: 702 (63 files)
bridgeAccess: 1 (1 files)
rendererTimers: 26
crossImports: 0
```

(r1 끝: effects 65 / 16 files. useAbortableTask는 1 → 2, useReleaseOnChange는 1 → 0)

## 바꾼 파일 (r2)

- hooks: useAbortableTask.ts, useReleaseOnChange.ts
- 호출부: App.tsx, components/runningCloseToast.ts, features/editor/{EditorContainer,EditorScreen,MakeModal}.tsx, features/prepare/useModelInstalls.tsx, features/songs/{ExportModal.tsx,useSongController.ts}, features/start/{FolderSettings,LegacySongs,StartScreen}.tsx, lib/{modelsContext,runtimeContext,sidecarContext}.tsx
- eslint.config.js
- 테스트: tests/hooks.test.tsx(수정), tests/exportConfirmRelease.test.tsx(새 파일)
