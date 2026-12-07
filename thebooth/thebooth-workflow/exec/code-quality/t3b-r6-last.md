# T3b r6 보고

브랜치 `chore/code-quality`, 커밋 없음. T3c r5가 끝난 워킹트리 위에서 혼자 작업했다(작업 전 사본: `/private/tmp/claude-501/s/607838152618/scratchpad/r6-before/`). hooks/ 파일은 고치지 않았다.

## 요약

- typecheck EXIT=0, lint EXIT=0(`--max-warnings 0`), test EXIT=0(78 파일, 866 테스트. T3c r5 보고는 861).
- baseline(`node scripts/quality-baseline.mjs --detail`, EXIT=0): effects 12곳, 모두 `src/renderer/src/hooks/`. eslintDisable 0.
- hooks/ 밖 원시 `useEffect`·`useLayoutEffect`·`useInsertionEffect`: grep 결과 0줄(grep EXIT=1).
- 재생 중 위치만 바뀌는 커밋 한 번에 도는 effect 수: 2(`tests/editorCommitCost.test.tsx` 통과, 테스트 안에서 `counter.effects`가 2인지 확인한다).
- hooks/ 밖 래퍼 사용 수(r6 전 → 후): `useAbortableEffect` 57 → 59, `useReleaseEffect` 5 → 3, `useApplyEffect` 11 → 11, `useLatestRef` 17 → 17, `useUnmount` 5 → 5.
- mutation 확인은 매번 파일을 원래대로 되돌린 뒤 `cmp`로 같은지 확인했다(모두 restored).
- 동작·시점 변경은 맨 아래 "동작·시점 변경 목록"에 모두 적었다.

## 1. [HIGH] 열린 곡이 바뀐 직후의 drain — 이전 편집기 등록 해제 뒤로

### 고친 것

- `leaveGuards`에 `registered()`(지금 등록된 확인 목록의 복사본)를 더했다.
- App
  - `setSongId`가 열린 곡을 바꿀 때 지금 등록된 확인 목록과 저장 손잡이(`project.current`)를 `releasing` ref에 적는다.
  - `released()`: 적어 둔 저장 손잡이가 아직 `project.current`이거나, 적어 둔 확인 중 하나라도 아직 등록돼 있으면 false. 모두 풀렸으면 `releasing`을 비우고 true.
  - `busyNow()`에 `!released()`를 더했다. drain이 이 값으로 막힌다.
  - 해제 알림에서 drain한다(리뷰 권장 b).
    - `registerProject`가 돌려주는 해제 함수: 손잡이를 비운 뒤 `releasing`이 있으면 `drainRef.current()`.
    - 편집기에 넘기는 확인 등록 함수를 `leaveGuards.register` 대신 `registerLeaveGuard`(App의 `useCallback`)로 바꿨다. 등록은 그대로 `leaveGuards.register`에 맡기고, 돌려주는 해제 함수가 해제 뒤 `releasing`이 있으면 `drainRef.current()`를 부른다. `changed`는 그대로 넘긴다.
    - 구독 effect를 새로 두지 않았다. 두 함수 모두 `drainRef` 선언 아래로 옮겼다(앞에 두면 React Compiler lint가 걸린다).

### 회귀 테스트(`tests/startFlow.test.tsx`, T3 describe)

- `it.each` 2개: "dirty 편집기에서 다른 파일을 여는 중 온 열기 요청은 이전 편집기의 등록 해제가 모두 끝난 뒤 열고, 이전 편집기의 확인·저장 질문을 다시 묻지 않는다(확인 먼저 해제 / 저장 손잡이 먼저 해제)".
- 하네스가 자식 마운트·언마운트를 흉내 내지 못해서, 테스트가 편집기 A의 확인과 저장 손잡이를 App이 넘긴 등록 함수로 직접 등록하고 해제한다.
- 흐름
  1. dirty 저장 상태인 편집기 A에 확인(`ask`)을 등록한다.
  2. open-path B를 보내고 "저장 안 함"을 고른다. B 열기는 끝나지 않은 채로 둔다.
  3. 그 사이 open-path C가 온다.
  4. B 열기를 끝낸다.
  5. 확인한다: 편집기는 b, `ask` 1번, 저장 확인 창 없음, 열기 호출은 B만.
  6. A의 등록을 하나 해제한다. 아직 열기 호출은 B만이다.
  7. 나머지 하나를 해제한다. 열기 호출이 B, C가 되고, 편집기는 c, `ask`는 여전히 1번, 저장 확인 창은 없다.
- mutation(모두 EXIT=1, 빨간불)

| 되돌린 것 | 결과 |
|---|---|
| `busyNow`에서 `!released()` 제거 | 2개 실패 |
| `released()`의 확인 목록 검사 제거 | 1개 실패(저장 손잡이 먼저) |
| `released()`의 저장 손잡이 검사 제거 | 1개 실패(확인 먼저) |
| 확인 해제 함수의 drain 제거 | 1개 실패(저장 손잡이 먼저) |
| 저장 손잡이 해제 함수의 drain 제거 | 1개 실패(확인 먼저) |

## 2. 같은 틈에 연달아 온 열기 요청 — HEAD 결과로

### 고친 것

- `requestOpen`의 대기열 조건을 `busyNow()`에서 `busy && busyNow()`로 바꿨다. `busy`는 마지막으로 그린 값이고, HEAD도 이 값으로 판정했다.
  - 같은 틈에 앞 요청이 막 시작된 경우(그린 busy는 false)는 대기열에 넣지 않고 HEAD처럼 `leaveThen`으로 넘긴다.
    - 편집기가 없으면 열기 훅이 여는 중이라 그냥 돌아간다(버려짐).
    - 편집기가 열려 있으면 떠나기 확인 중이라 `'blocked'`로 버려진다.
  - 그린 busy가 true인데 지금은 풀린 경우(작업이 끝났지만 아직 다시 그리기 전)는 바로 연다. 그린 값만 쓰면 대기열에 넣은 뒤 꺼낼 전이가 다시 오지 않아 남는다(HEAD는 다시 그린 뒤 effect가 꺼냈다). 마지막에 열리는 파일은 HEAD와 같다.
- `requestOpen`이 대기열을 건너뛰고 바로 열 때, 판정에 쓴 `apiRef.current`를 `openProject(path, target)`로 넘긴다. 처리 엔진이 돌아온 직후 다시 그리기 전에 요청이 오면, 넘기지 않을 경우 열기 훅의 옛 api(null)로 불려 아무 일 없이 버려졌다(r5 코드의 틈).

### 테스트(`tests/startFlow.test.tsx`)

- 기존 "같은 틈에 연달아 온 열기 요청도 버리지 않고 앞 열기가 끝난 뒤 연다"를 "같은 틈에 연달아 온 열기 요청은 앞 열기가 진행 중이면 뒤 요청을 버린다"로 바꿨다. 편집기가 없을 때: 열기 호출은 a만, 편집기는 opened.
- 새 테스트 "편집기가 열린 채 같은 틈에 연달아 온 열기 요청은 앞 요청이 떠나기 확인 중이라 뒤 요청이 막혀 버려진다": 열기 호출은 a만, 편집기는 a.
- 새 테스트 "편집기가 열린 채 처리 엔진이 돌아온 직후 다시 그리기 전에 온 열기 요청도 돌아온 엔진으로 연다".
  - `tests/sidecarMock.ts`에 `emitSidecar`를 더했다. 실제 Provider처럼 다시 그리기 전에 구독자에게 알린다.
- mutation
  - `(busy && busyNow())` → `busyNow()`: EXIT=1, 같은 틈 테스트 2개 실패.
  - `openProject(path, target)` → `openProject(path)`: EXIT=1, 엔진 복귀 테스트 1개 실패.

## 3. [MEDIUM] 새로 넣은 설명 주석 제거

방법: 수정 파일마다 HEAD와 지금의 주석 줄 집합을 비교했다(`/private/tmp/claude-501/s/607838152618/scratchpad/cmt.py`).

- src 기준 "HEAD에 없는 주석 줄"은 0줄이다.
- "HEAD에 있었는데 지금 없는 주석 줄"은 4줄 남았다. 모두 설명하던 코드가 없어진 것이다.
  - EditorScreen: `nextCommit` 관련 3줄. `nextCommit`·`commitWaiters`·`commitTick`은 grep으로 0건이다.
  - TastePanel: "아래 effect들은…" 1줄. 그 effect들이 없어졌다.

| 파일 | 지운 것 | HEAD 문구로 되돌린 것 |
|---|---|---|
| App | createApiCache·folderGateOf JSDoc; songIdRef·firstMakes·changeMigrating·apiRef 주석; 창 상태 3곳("창 제목·문서 편집 표시…", "편집기가 알린 저장 상태…", "새 편집기가 곡을…"); busyNow JSDoc; queuedOpensRef 둘째 줄; "메인 프로세스의 창 상태…"; "열기가 끝나면…"; "떠나기 확인이 끝나…"; drain JSDoc; 사이드카 구독 주석 | queuedSourceRef JSDoc의 "(drain)" → "(nextSource)"; drain 안에 "대기열 맨 앞 하나를 꺼내 연다…" |
| EditorContainer | makePriorOf JSDoc; firstMakes prop JSDoc; "저장 상태는 다시 그리기 전에도…"; firstMake 주석 2줄; 완료 판정 JSDoc; "창이 열리는 이 렌더에서도…"; handledDone 주석 | onProjectStatus JSDoc(HEAD 2줄); "저장 상태는 곡 상세…project_state를 따른다…"(`useSongController` 줄 위) |
| EditorScreen | matchMedia·shortHeight 주석 3줄; InvalidReporter JSDoc; useNotifiedState JSDoc; registration 주석; inputDrafts 새 2줄; cancelConfirmation 주석; "처리 엔진(외부)에 미리보기…"; "입력란마다 화면에 보이는 원래 값…"; latest JSDoc | tasteBridge prop 문서; DraftReporter 자리에 HEAD EditingReporter 문서; useEditingReport JSDoc(HEAD 5줄); "반영 전 값을 들고 있는 하위 입력란…"; settleWrites JSDoc(HEAD 3줄); unsavedNow 위 `//` 3줄(HEAD) |
| useMixer | — | "그 조건이 풀릴 때(preview·guideLoading 변화) 다시 시도한다"; applyKey JSDoc(HEAD 2줄); mixerPending 위 "가이드 켜기·키 저장…"(지워져 있던 원래 주석) |
| TastePanel | — | `stop` 위 "설정 단계를 벗어나거나 숨겨지거나 만들기를 누르면 멈춘다…"(effect가 imperative `stop`으로 옮겨지며 빠졌던 원래 주석. `selectModel`은 원래 주석을 달고 옮겨져 있어 같은 방식) |
| useSongController | JSDoc의 onSong 줄; songRef 주석 | 한 줄 `//` 주석 |
| useProjectOpen | busy() JSDoc 줄; target 주석 | — |
| sidecarContext | 3곳 | — |
| useModelInstalls | "알릴 문구…" | — |

HEAD 문구로 되돌렸는데 지금 코드와 맞지 않는 주석(다음 주석 정리 태스크 대상):

- App `queuedSourceRef` JSDoc의 "(nextSource)": `nextSource`는 없다(drain이 한다).
- EditorContainer `onProjectStatus` JSDoc의 "곡을 불러오기 전 … null": 불러오기 전 null은 App `openEditor`가 비운다. "project_state를 따른다" 주석은 알리는 effect가 없어져 `useSongController` 줄 위로 옮겼다.
- EditorScreen
  - DraftReporter 위 문서("들고 있는지 알린다. 언마운트하면 false"): 지금은 초안 문자열 또는 null을 알린다.
  - useEditingReport JSDoc의 "editing: …(렌더 후 effect로 알림 → unsaved)": 지금은 핸들러에서 알리고 인자 이름도 `onDraft`다.
  - settleWrites JSDoc의 "응답이 반영될 때까지 기다린다": 지금은 쓰기 promise만 기다린다.
- useMixer
  - "그 조건이 풀릴 때(preview·guideLoading 변화)": 지금은 렌더 중 판정이다.
  - applyKey JSDoc의 "false를 돌려준다": 지금은 `void`다.
- TastePanel `stop` 위 주석: 언제 멈출지는 지금 부르는 쪽(MakeModal)이 정한다.

손대지 않은 주석:

- `eslint.config.js`의 "호출부가 넘긴 deps를 그대로 useEffect에 전달하는 래퍼라…" 주석. src가 아니고 지시서 목록에 없다. HEAD의 "T3에서 제거할 임시 예외"를 바꾼 것이다.
- 테스트 파일의 주석.

## 4. [LOW] cancelConfirmation 해제 패턴

- 규칙: 조건 없는 해제는 EditorScreen과 같은 abort 패턴, 새 값을 보고 판단하는 조건부 해제는 `useReleaseEffect`로 둔다.
  - abort 패턴: `useAbortableEffect((signal) => { signal.addEventListener('abort', () => cancelConfirmation()) }, deps)`. `cancelConfirmation`이 안정 참조라 latest ref가 필요 없다.
- 바꾼 곳
  - ExportModal `[song.id, targetState, form, step, cancelConfirmation]` 해제: `useReleaseEffect` → abort 패턴.
  - MakeModal `[api, song.id, targetState, dirty, step, cancelConfirmation]` 해제: `useReleaseEffect` → abort 패턴.
  - 둘 다 deps가 바뀔 때와 언마운트 때 passive cleanup에서 부르는 것은 전과 같다.
- 그대로 둔 곳
  - ExportModal `if (!visible || busy)`와 MakeModal `if (!visible || pending)`(+ `taste.stop`).
  - 이유: abort 패턴은 cleanup 시점에 옛 렌더의 값만 볼 수 있다. 그래서 "가려진 상태에서 가려진 채로 pending이 바뀌는" 전이에서 닫지 못한다.
  - 실측: MakeModal 조건부 해제를 `if (visible && !pending) signal.addEventListener(...)` 형태로 바꾸면, 가려진 채 연 확인 창(떠나기 체인이 가려진 MakeModal에 묻는 경우)이 가려진 채 요청이 시작돼도 열린 채로 남았다(`expected true to be false`). 지금 코드(r5·HEAD와 같은 동작)는 닫는다.
  - 이 동작을 고정하는 테스트를 더했다: `tests/editorNotify.test.tsx` "가려진 채 연 확인 창은 가려진 채 요청이 시작되어도 닫는다". abort 형태로 바꾸면 EXIT=1, 이 테스트 1개 실패.
  - ExportModal은 확인 창을 visible && !busy일 때만 열어서 abort 형태로 바꿔도 결과가 같을 것으로 보이지만, MakeModal과 같은 규칙으로 맞추려고 그대로 뒀다.
- EditorScreen은 이미 abort 패턴이다(latest ref를 더하지 않았다).
- 매 커밋 비용: ExportModal·MakeModal이 마운트된 동안 매 커밋 도는 layout effect(`useReleaseEffect` 안의 `useLatestRef`)가 각각 1개씩 줄었다. 편집기 재생 커밋 effect 수는 2 그대로다.
- mutation
  - ExportModal abort 해제의 deps를 `[cancelConfirmation]`으로 줄이면: EXIT=1, "미해결 임시 타이밍은 가사 포함 시 확인하며 대상이 바뀌면 취소한다" 실패.
  - MakeModal abort 해제의 deps를 `[cancelConfirmation]`으로 줄이면: 전체 테스트 EXIT=0. 이 해제를 잡는 테스트가 없다(r6 전 `useReleaseEffect` 때도 같은 deps였다).

## 바꾼 파일

- src
  - `src/renderer/src/App.tsx`
  - `src/renderer/src/features/editor/leaveGuards.ts`
  - `src/renderer/src/features/editor/EditorContainer.tsx`(주석)
  - `src/renderer/src/features/editor/EditorScreen.tsx`(주석)
  - `src/renderer/src/features/editor/MakeModal.tsx`
  - `src/renderer/src/features/editor/TastePanel.tsx`(주석)
  - `src/renderer/src/features/editor/useMixer.ts`(주석)
  - `src/renderer/src/features/prepare/useModelInstalls.tsx`(주석)
  - `src/renderer/src/features/songs/ExportModal.tsx`
  - `src/renderer/src/features/songs/useSongController.ts`(주석)
  - `src/renderer/src/features/start/useProjectOpen.tsx`(주석)
  - `src/renderer/src/lib/sidecarContext.tsx`(주석)
- tests: `startFlow.test.tsx`, `editorNotify.test.tsx`, `sidecarMock.ts`

## 동작·시점 변경 목록(r5 워킹트리 대비)

1. 편집기 A가 열린 채 열린 곡이 바뀌는 직후(B 열기 성공·새로 만들기 성공·시작 화면 돌아가기 등 `setSongId`), A가 아직 내려가기 전에 보관한 열기·보관한 음원이 있으면:
   - r5: B를 그리기 전에 drain이 꺼내, A의 확인 체인(A 확인 창, A의 "저장하지 않은 변경")을 다시 묻는다.
   - 지금: A의 확인·저장 손잡이 등록이 모두 해제된 뒤(A가 내려가는 커밋의 정리 단계) 해제 알림에서 꺼낸다. A를 대상으로 묻지 않는다.
   - HEAD: B 커밋 뒤 effect에서 꺼냈다. 새 편집기 B의 확인은 B가 곡을 불러온 뒤 등록되므로, HEAD와 지금 모두 그 시점에는 B의 확인이 없다.
2. 같은 틈(다시 그리기 전)에 열기 요청이 연달아 오고 첫 요청이 바로 시작됐을 때:
   - r5: 두 번째를 대기열에 넣어 첫 열기가 끝난 뒤 연다(마지막에 열린 파일 = 두 번째).
   - 지금(HEAD와 같음): 편집기가 없으면 두 번째는 열기 훅이 여는 중이라 버려진다. 편집기가 열려 있으면 떠나기 확인 중이라 `'blocked'`로 버려진다. 마지막에 열린 파일 = 첫 번째. 안내는 없다(HEAD와 같다).
3. 같은 틈에 새로 만들기·옮기기·떠나기 확인 등이 막 시작되고(그린 busy는 아직 false) 열기 요청이 올 때:
   - r5: 대기열에 넣었다가 끝난 뒤 연다. 옮기는 중이면 "이전 곡을 옮기는 중이에요…" 안내.
   - 지금(HEAD와 같음): 대기열에 넣지 않고 `leaveThen`으로 넘긴다. 편집기가 없고 열기 훅이 비어 있으면 그 작업과 함께 열기를 시작하고, 옮기기 안내는 없다. 편집기가 있고 떠나기 확인 중이면 `'blocked'`로 버려진다.
4. 작업(열기·만들기·떠나기 확인·옮기기)이 끝났지만 아직 다시 그리기 전(그린 busy는 true)에 열기 요청이 올 때:
   - r5: 바로 연다.
   - 지금: 바로 연다(같음). 단 이전 편집기가 아직 내려가지 않았으면 1번처럼 대기열에 넣었다가 해제 뒤 연다.
   - HEAD: 대기열에 넣고 다시 그린 뒤 effect에서 열었다(마지막 결과는 같고, 지금이 한 렌더 빠르다).
5. 편집기가 열린 채 처리 엔진이 다시 준비된 직후, App이 다시 그리기 전에 열기 요청이 올 때:
   - r5: 대기열을 건너뛰고 옛 api(null)로 열기를 불러 아무 일 없이 버려진다.
   - 지금: 돌아온 엔진 api로 바로 연다.
   - HEAD: 대기열에 넣고 다시 그린 뒤 열었다(결과 같고, 지금이 한 렌더 빠르다).
6. ExportModal·MakeModal 조건 없는 확인 창 해제: 시점(deps 변경·언마운트 때 passive cleanup)과 결과 모두 바뀌지 않았다. 매 커밋 layout effect가 모달마다 1개 줄었다.
7. 주석만 바꾼 파일: 동작 변경 없음.
