# t3a-r2 보고 (executor)

브랜치 `chore/code-quality`, 커밋 안 함. git stash·checkout을 쓰지 않았고, 기존 래퍼의 시그니처도 바꾸지 않았다.

## 결론

- 리뷰 지적 4건을 모두 반영했다. 바꾼 파일: StartScreen.tsx, useModelInstalls.tsx, tests/hookHarness.ts, tests/hooks.test.tsx, tests/folderSettings.test.tsx(테스트 1건 추가).
- 전체 typecheck·lint·test는 EXIT≠0이다. 실패는 모두 T3b가 수정 중인 `features/editor/EditorScreen.tsx` 한 파일에서 나온다. 그 파일을 빼고 돌린 테스트와, 내가 만진 범위의 lint는 EXIT=0이다(아래 검증).

## 1. [HIGH] StartScreen 폴더 단계 알림

- 마운트할 때 한 번 도는 `useAbortableTask`를 생명주기로 쓴다.
  - 마운트: 지금 단계를 알린다. 마운트 직후에는 folders가 undefined라 'loading'이다.
  - abort(언마운트): 'loading'을 알린다.
  - 그 signal을 `lifetime` ref에 넣는다. setFolders는 `lifetime.current`가 abort되지 않았을 때만 알린다. 그래서 언마운트 뒤 늦게 온 FolderSetup 저장은 App에 알리지 않는다.
- StrictMode 안전성: 가짜 언마운트에서 'loading'을 알리고 signal이 abort된다. 다시 마운트하면 새 signal로 바뀌고 지금 단계를 다시 알린다. 상태가 보존되므로 원래 effect가 다시 돌 때 알리던 값과 같다. 단순한 unmounted 불리언이 아니라 마운트마다 새로 생기는 signal이라, 다시 마운트한 뒤에도 알림이 막히지 않는다.
- 원래와의 차이 하나: onFolderSetupChange의 identity가 바뀌어도 다시 알리지 않는다. 콜백은 최신 것(useLatestRef)을 쓴다.
  - 원래 effect는 identity가 바뀌면 'loading' 다음 gate를 다시 알렸다.
  - 처음에는 key를 onFolderSetupChange로 두었다. 그런데 T3b가 App의 changeFolderGate를 매 렌더 새 함수로 바꿔, 렌더마다 loading→setup이 반복됐다. 그 결과 folderGate.test 3건에서 안내가 7번 떴다.
  - 원래 StartScreen 코드에 T3b의 App을 붙여도 같은 문제가 난다. T3b에 알려야 할 사항이다.
  - App이 콜백을 안정적으로 넘기던 동안에는 두 방식의 결과가 같았다.
- 테스트 추가 (folderSettings.test.tsx): "시작 화면은 마운트할 때마다 폴더 단계를 먼저 loading으로 알리고, 사라지면 loading을 알린 뒤 늦게 온 저장으로는 알리지 않는다". 마운트하면 `[loading, setup]`, 언마운트하면 마지막이 'loading', 언마운트 뒤 onSaved는 호출 없음, 다시 마운트하면 `[loading, setup]`을 확인한다.
- mutation (일부러 되돌려 실패 확인):
  - setFolders의 lifetime 검사를 빼면 이 테스트가 실패한다.
  - 마운트 알림을 빼면 이 테스트가 실패한다.
- 하네스에는 StrictMode 이중 마운트가 없어 그 경로는 테스트하지 못했다(위 설계 근거로만 판단).

## 2. [MEDIUM] useModelInstalls 알림

- `announce`를 원래 구현으로 되돌렸다: `announceTimer` ref, clearTimeout, 그리고 호출 즉시 setTimeout. useCallback([])로 안정화만 했다.
  - 핸들러(install)와 onUpdate 콜백(settle)에서 부르면 원래처럼 그 자리에서 이전 타이머를 지우고 새 타이머를 시작한다.
  - 언마운트 정리는 `useUnmount(() => clearTimeout(announceTimer.current))`이다(원래 effect 69와 같음).
- 렌더 중 판정 블록의 "설치를 마쳤어요" 알림만 다른 경로다.
  - `setJudgedAnnouncement({ text })`로 남겨 두면, `useAbortableTask(() => announce(text), judgedAnnouncement)`가 커밋 뒤 같은 announce를 부른다.
  - 그래서 이전 알림 취소(단일 타이머)는 원래와 같다.
  - 시점도 원래 effect 114와 같다: 커밋 뒤 passive 단계이고, useJobs onUpdate(원래 78) 다음 순서다.
- r1 보고서에서 적은 차이 (a)(b)(c)는 이제 없다.

## 3. [LOW] StartScreen 조건 중복

`setupNeeded`를 없앴다. `const gate = gateOf(folders)`를 쓰고, `if (folders && gate === 'setup')`로 분기한다.

## 4. [LOW] 하네스 언마운트 순서

- 슬롯에 layout 여부를 기록한다. `unmount()`는 layout 정리를 모두 부른 뒤 passive 정리를 부른다.
- hooks.test.tsx에 테스트 2건을 추가했다.
  - "React처럼 언마운트 때 layout 정리를 passive 정리보다 먼저 부른다": passive를 먼저 선언해도 `['layout', 'passive']` 순서여야 한다.
  - "앞에 선언한 passive effect도 같은 커밋에 layout에서 갱신된 useLatestRef 값을 본다": 결과가 `[1, 2]`여야 한다.
- mutation:
  - 언마운트 순서를 `[false, true]`로 바꾸면 앞 테스트가 실패한다.
  - useLatestRef를 useEffect로 바꾸면 뒤 테스트가 실패한다.
  - 둘 다 원래대로 되돌렸다.

## 검증 (app 폴더)

전체:

```
pnpm typecheck  → EXIT=2   (22개 오류 모두 src/renderer/src/features/editor/EditorScreen.tsx)
pnpm lint       → EXIT=1   (7개 오류 모두 EditorScreen.tsx: 안 쓰는 import·함수)
pnpm test > /tmp/claude-501/t3-test.log 2>&1 → EXIT=1
  실패 83건: editorFlow 64, editorLayout 9, monitorFlow 9, editorDom 1
  모두 EditorScreen을 그리는 테스트
```

T3b가 수정 중인 EditorScreen.tsx 때문이며, 이번 변경과는 관계없다고 판단한다. 근거:
- 오류·실패가 모두 그 파일 또는 그 파일을 그리는 테스트에서만 난다.
- 이번 라운드에 그 파일을 만지지 않았다.

내 범위로 좁혀 돌린 결과:

```
pnpm vitest run (위 4개 테스트 파일 제외)                     → EXIT=0 (Test Files 70 passed, Tests 727 passed)
npx eslint features/start features/prepare hooks components lib features/songs tests --max-warnings 0 → EXIT=0
```

baseline (`node scripts/quality-baseline.mjs` → EXIT=0, T3b 진행 중인 작업 트리 기준):

```
effects: 78 (17 files)
eslintDisable: 0 (0 files)
timers: 31 (16 files)
lineComments: 292 (50 files)
blockCommentLines: 702 (63 files)
bridgeAccess: 1 (1 files)
rendererTimers: 26
crossImports: 0
```

T3a 대상 파일의 hooks/ 밖 effect는 계속 0이다. effects 106→78은 T3b 작업이 섞인 값이다.
