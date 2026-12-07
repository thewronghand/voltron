# t3b-r3 보고 (executor)

브랜치 `chore/code-quality`, 커밋 안 함. r2의 수동 deps 비교 구조는 되돌렸다.

## 결론

- 래퍼는 받은 deps를 그대로 `useEffect(…, deps)`에 넘긴다. 콜백이 먼저, deps가 뒤다. 정확성 키로 쓰는 useMemo는 0개다. 남은 useMemo 4개는 api 객체 3, 컨텍스트 value 1이다.
- 호출부 deps를 exhaustive-deps가 검사한다(additionalHooks). 래퍼 두 파일만 그 규칙을 파일 단위로 끈다. 인라인 disable은 없다.
- **지시서와 다르게 한 것: 래퍼 이름을 바꿨다.**
  - `useAbortableTask` → `useAbortableEffect`, `useReleaseOnChange` → `useReleaseEffect`. 파일도 `git mv`로 옮겼다(rename이 index에 staged됨, 커밋은 안 함).
  - 이유: eslint-plugin-react-hooks 7.1.1은 훅 이름이 `/Effect($|[^a-z])/`에 맞을 때만 effect로 본다(cjs 940줄 `isEffect`). 이름이 안 맞으면 useMemo처럼 "불필요한 dependency"를 경고한다.
  - 원래 이름 그대로 additionalHooks에 넣었을 때 실제로 난 경고:
    - useReleaseOnChange: 확인 창 취소 deps(`api`, `song.id`, `drafts` …)가 전부 unnecessary로 경고됐다. 이 deps는 "바뀌면 취소"의 트리거라서 뺄 수 없다.
    - 그 밖에 `commitTick`, `waveform`, runningCloseToast의 `active`도 unnecessary로 경고됐다.
  - 이름에 Effect를 넣으면 useEffect와 똑같이 검사한다. 빠진 deps는 경고하고, 트리거 deps는 허용한다.
  - 다른 길이 필요하면(예: 원래 이름 유지 + 트리거 deps를 쓰는 호출부만 다른 형태) 알려 달라. 이름 변경은 기계적이라 되돌리기 쉽다.
- typecheck·lint·test 모두 EXIT=0. Test Files 76, Tests 826 통과.

## 래퍼 (src/renderer/src/hooks/)

- `useAbortableEffect(task, deps)`: `useEffect(() => { const c = new AbortController(); task(c.signal); return () => c.abort() }, deps)`.
  - task는 그 렌더의 클로저다. T3a 때처럼 최신 ref로 잡지 않는다. 그래서 린트가 task가 쓰는 값을 deps에 요구한다.
- `useReleaseEffect(release, deps)`: `const latest = useLatestRef(release); useEffect(() => () => latest.current(), deps)`.
  - 정리 단계에서 "새 렌더의" release를 부르는 의미를 그대로 지킨다. layout에서 갱신한 latest를 passive 정리가 읽는다.
- eslint.config.js
  - renderer 블록의 exhaustive-deps에 `additionalHooks: '(useAbortableEffect|useReleaseEffect)'`를 넣었다(수준은 recommended와 같은 warn, `--max-warnings 0`).
  - 래퍼 두 파일에 파일 단위 override로 `react-hooks/exhaustive-deps: off`를 두고 설명 주석 한 줄을 달았다.
  - 확인 1: override를 빼면 래퍼 안에서 경고 4개가 난다(non-literal deps, task·latest 누락).
  - 확인 2: 호출부 deps를 하나 빼면 경고가 난다. EditorScreen 파형 effect에서 `api`를 빼 보니 missing dependency 경고가 나와 원복했다.

## 린트가 요구한 deps 추가 (건별)

### (a) 원래 코드와 deps가 달라져 있던 곳 → 원래대로

- **App 창 상태 맞추기**: task가 렌더마다 새로 만든 `windowSync` 객체를 읽어서 그 객체를 deps에 요구했다. 원래처럼 task 안에서 deps 값으로 객체를 만든다. deps는 원래 `[windowOpen, windowPath, windowTitle, windowDirty, windowUnsaved]`다.
- **App 대기열 열기**: 원래처럼 `requestOpenRef.current(nextQueued)`를 부른다(requestOpenRef = useLatestRef). deps는 원래 `[nextQueued, setQueuedSource]` + `requestOpenRef`.
- **App 보관 음원 만들기**: 원래 createRef 패턴을 `const createRef = useLatestRef(create)`로 되살렸다. deps는 원래 `[nextSource, setQueuedSource]` + `createRef`.
- **MakeModal 끝난 만들기 알림**: 원래 deps `[doneJob, song, onFinished]`로 되돌렸다. `handled` 가드가 있어 결과는 같다.
- **ExportModal·MakeModal·EditorScreen 확인 창 취소**: release를 인라인 함수로 바꾸고 deps에 `cancelConfirmation`을 넣었다. 원래 effect deps에도 있었다. useConfirm의 cancel은 useCallback이라 고정이다.

### (b) 최신 ref로 잡던 래퍼 때문에 deps가 줄어 있던 곳 → 동작이 같은 쪽으로

- **고정 ref를 deps에 넣은 곳**: identity가 바뀌지 않아 다시 실행되지 않는다.
  - MakeModal·EditorScreen 체인 등록: `guards`(useLatestRef)
  - EditorScreen 맛보기 통로: `taste`(useLatestRef)
  - StartScreen 마운트 알림: `notifyGate`(useLatestRef)
- **useModelInstalls 알림**: `announce`를 추가했다. useCallback([])라 고정이다.
- **ExportModal 폴더 기본값**: `openedWithoutFolder`를 추가했다. useState 상수다.
- **StartScreen 폴더 읽기**: `setFolders`를 deps에 넣고, setFolders를 `useCallback(…, [notifyGate])`로 고정했다. 안에서 쓰는 것은 setter·ref뿐이라 마운트 때의 함수와 이후 함수가 같은 일을 한다.
- **StartScreen 마운트 알림**: `gateOf(folders)` 대신 `'loading'`을 알린다.
  - folders를 deps에 넣으면 폴더 결과가 올 때마다 abort('loading' 알림) 후 다시 실행돼 동작이 바뀐다.
  - 마운트 렌더(와 StrictMode 재실행 시점)의 folders는 늘 undefined라 `gateOf(undefined) === 'loading'`으로 값이 같다.

## 테스트

- tests/hooks.test.tsx: useReleaseEffect 인자 순서만 바꿨다(이름 변경 포함). 나머지 단언은 그대로 통과한다.
- tests/exportConfirmRelease.test.tsx(4건)는 그대로 통과한다.
- mutation(확인 뒤 원복)
  - useReleaseEffect가 정리 때 옛 클로저 release를 부르게 바꿈(`() => release()`) → exportConfirmRelease 4건 실패(EXIT=1)
  - ExportModal 두 취소 조건을 하나로 합침 → exportConfirmRelease 2건 실패(EXIT=1)

## 동작 차이

- r2 대비: 커밋마다 돌던 passive 콜백이 없어졌다. React가 deps를 비교해 바뀔 때만 돈다. 정리(abort·release)도 원래처럼 정리 단계에서 일어난다.
- T3a·r1 대비
  - useAbortableEffect가 최신 ref 대신 그 렌더의 task를 부른다. deps가 task가 쓰는 값을 모두 담으므로(린트 검사) 그 커밋에서 부르는 함수는 같다.
  - 위 (b)의 deps 추가는 모두 identity가 고정인 값이라 실행 횟수가 늘지 않는다.

## 검증 (app 폴더)

```
pnpm typecheck; echo "EXIT=$?"                                → EXIT=0
pnpm lint; echo "EXIT=$?"                                     → EXIT=0
pnpm test > /tmp/claude-501/t3-test.log 2>&1; echo "EXIT=$?"  → EXIT=0 (Test Files 76 passed, Tests 826 passed)
node scripts/quality-baseline.mjs --detail                    → EXIT=0
```

baseline:

```
effects: 65 (16 files)
  13 useMixer.ts, 12 Monitor.tsx, 12 TastePanel.tsx, 8 Timeline.tsx, 5 LyricsEditor.tsx, 3 hooks/useJobs.ts,
  2 PanelSeparator.tsx, 2 SeekBar.tsx,
  1씩 hooks/useAbortableEffect·useEventListener·useInterval·useJob·useLatestRef·useProjectCommands·useReleaseEffect·useUnmount
eslintDisable: 0 (0 files)
timers: 31 (16 files)
lineComments: 292 (50 files)
blockCommentLines: 702 (63 files)
bridgeAccess: 1 (1 files)
rendererTimers: 26
crossImports: 0
```

## 바꾼 파일 (r3)

- hooks: useAbortableTask.ts → useAbortableEffect.ts, useReleaseOnChange.ts → useReleaseEffect.ts(git mv)
- eslint.config.js
- 호출부(import·이름·deps): App.tsx, components/runningCloseToast.ts, features/editor/{EditorContainer,EditorScreen,MakeModal}.tsx, features/prepare/useModelInstalls.tsx, features/songs/{ExportModal.tsx,useSongController.ts}, features/start/{FolderSettings,LegacySongs,StartScreen}.tsx, lib/{modelsContext,runtimeContext,sidecarContext}.tsx
- 테스트: tests/hooks.test.tsx, tests/editorNotify.test.tsx·tests/exportConfirmRelease.test.tsx(이름 변경만 반영)
