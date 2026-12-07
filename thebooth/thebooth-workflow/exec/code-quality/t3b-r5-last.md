# T3b r5 보고

브랜치 `chore/code-quality`, 커밋 없음. T3c r4가 끝난 워킹트리 위에서 혼자 작업했다. hooks/ 파일은 고치지 않았다.

## 요약

- r4에서 멈춘 9곳(`no-restricted-syntax`)을 모두 없앴다. **lint EXIT=0**(에러 0, 경고 0).
- hooks/ 밖 원시 `useEffect`·`useLayoutEffect`: 0곳. signal 없는 `useAbortableEffect`: 0곳(lint 규칙과 grep 둘 다 0).
- typecheck EXIT=0. test EXIT=0(78 파일, 857 테스트. r4는 77 파일, 833 테스트).
- 재생 중 위치만 바뀌는 커밋 한 번에 도는 effect 수: 2(r4와 같다. `tests/editorCommitCost.test.tsx` EXIT=0).
- 흐름마다 테스트로 고정했고, 고친 코드를 되돌리면 테스트가 빨간불이 되는지(mutation) 확인했다. 되돌린 파일은 매번 `cmp`로 원래대로 돌아온 것을 확인했다.
- 동작·시점이 바뀐 것은 맨 아래 "동작·시점 변경 목록"에 모두 적었다.

## 1. App 열기 대기열(2곳) — 선택지 B

### 구조

- 대기열·막힘 조건·열기를 `drain()` 하나로 모았다.
  - 대기열 `queuedOpensRef`와 보관 음원 `queuedSourceRef`는 화면에 그리지 않는 값이라 state를 없애고 ref만 둔다.
  - 막힘은 다시 그리기 전 값으로 판정한다: `busyNow()`(`createRequest`·`opener.busy()`·`leaveRequest`·`migratingRef`), `gateNow()`(`apiRef`·`songIdRef`·`showSongsRef`·`reportedGateRef`).
- `drain()`은 막힘이 풀리는 전이마다 부른다. 부르는 곳은 다음과 같다.
  - 처리 엔진 상태 변화(구독)
  - 폴더 단계 알림(`changeFolderGate`). 시작 화면이 사라지거나 다시 보일 때도 알림이 온다.
  - 만들기 `finally`
  - 열기 끝(`openProject`의 `finally`)
  - 떠나기 확인 끝(`leaveThen`)
  - 옮기기 끝(`changeMigrating(false)`)
- 열기를 먼저, 맨 앞 하나만 꺼낸다. 열기가 없고 시작 화면이면 보관한 음원으로 만든다. 꺼낼 때 보관 음원을 버리고 알리는 규칙은 전과 같다.
- 사이드카 상태 변화 구독
  - `sidecarContext`에 `useSidecarSubscribe()`를 더했다(두 번째 context).
  - Provider는 상태를 바꾸는 그 자리에서(`onSidecar`, `getSidecar` 응답) `setState`와 구독자 알림을 함께 한다.
  - App은 `useAbortableEffect(signal)`로 구독하고 해제한다. 알림을 받으면 `apiRef`를 바꾸고 `drain()`을 부른다.
- api 캐시
  - 렌더와 구독(렌더 전)이 같은 api를 쓰도록, `useMemo` 대신 주소·토큰별로 api를 하나만 만드는 캐시(`createApiCache`, `useState`에 둠)를 쓴다.
- `useProjectOpen`
  - `open(path, target?)`: 렌더 전이라 api가 옛 값일 때 쓸 api를 받는다.
  - `busy()`: 다시 그리기 전에도 맞는 지금의 여는 중 여부를 노출한다.
- `songIdRef`는 `setSongId`가 함께 적는다. `leaveThen`은 열린 곡을 이 ref로 판정한다(만들기 `finally`처럼 커밋 전에 부르는 곳이 있기 때문). 떠나기 확인 본체는 `confirmLeave`로 나눴다.
- `changeMigrating`과 `openProject`는 `useCallback`에서 일반 함수로 바꿨다. 둘 다 memo가 필요한 곳(effect deps)에 쓰이지 않는다. `drainRef`를 deps에 넣으면 React Compiler lint(`preserve-manual-memoization`)가 걸려서다.

### 테스트

- startFlow 기존 두 테스트(한 번에 하나씩·IPC 순서, 엔진 재시작 후 열기)는 본문 그대로 통과한다.
- 새로 넣은 테스트는 아래 표와 같다. `tests/sidecarMock.ts`는 새 파일이다. 테스트 안에서 useSidecar가 바뀐 값을 처음 볼 때 Provider처럼 구독자에게 마이크로태스크로 알린다. startFlow와 folderGate가 이 파일을 쓰도록 바꿨다.

| 테스트 | 어디 |
|---|---|
| 같은 틈에 연달아 온 열기 요청도 버리지 않고 앞 열기가 끝난 뒤 연다 | startFlow (동작 변경, 아래 목록 1) |
| 시작 화면에서 연 파일을 여는 동안 온 열기 요청은 그 열기가 실패해 시작 화면에 남아도 끝나면 연다 | startFlow |
| 시작 화면에서 새로 만드는 동안 온 열기 요청은 만들기가 실패해 시작 화면에 남아도 끝나면 연다 | startFlow |
| 떠나기 확인 중에 온 열기 요청은 확인을 취소하면 꺼내 다시 묻는다 | startFlow |
| 처리 엔진 상태가 바뀌면 다시 그리기 전에 구독자에게 바뀐 상태를 알린다 / 해제·언마운트 | `tests/sidecarContext.test.tsx`(새 파일) |

### mutation(되돌리면 빨간불)

| 되돌린 것 | 결과 |
|---|---|
| 구독의 `drain` 호출 | EXIT=1, 엔진 재시작 후 열기 |
| 열기 `finally`의 `drain` | EXIT=1, 시작 화면 열기 실패 후 |
| 폴더 단계 알림의 `drain` | EXIT=1, folderGate 8건 |
| 옮기기 끝의 `drain` | EXIT=1, 옮기는 중 열기 |
| 떠나기 확인 끝의 `drain` | EXIT=1, 확인 취소 후 다시 묻기 |
| 만들기 `finally`의 `drain` | EXIT=1, 만들기 실패 후 |
| `requestOpen`의 `busyNow()`를 렌더 값 `busy`로 | EXIT=1, 같은 틈 연달아 |
| Provider의 구독자 알림 / 해제 | 각각 EXIT=1 |

- 바꾸기 전 App.tsx로 새 테스트를 돌리면 "같은 틈에 연달아" 1건만 실패하고 나머지는 통과한다(EXIT=1, 79/80).

## 2. EditorContainer onProjectStatus·onFirstMake·onFirstMakeDone

### onProjectStatus

- `useSongController(api, id, onSong?)`는 곡 상세를 바꾸는 그 자리에서 `onSong`을 부른다.
  - 바꾸는 자리: `setSong`, `refresh` 응답, 404·400이면 `null`.
  - 언마운트 뒤에는 부르지 않는다(`live` ref. refresh effect의 signal이 끈다).
- EditorContainer는 `onSong`을 `onProjectStatus(projectStatus(song) | null)`로 넘긴다. 언마운트 때 `null`을 보내는 `useUnmount`는 그대로 둔다.
- App은 다음 두 가지를 맡는다.
  - `changeProjectWindow`: 경로·제목·dirty가 같으면 이전 값을 그대로 둔다. 다시 그리지 않고 창 상태도 다시 보내지 않는다.
  - `openEditor`에서 창 상태를 `null`로 비운다. 마운트 때 `null` 알림을 대신한다.
- 테스트
  - songDetailLifecycle: 불러오기·setSong·404에서 알리고, 언마운트 뒤 늦은 응답·setSong은 알리지 않는다.
  - startFlow
    - 다른 프로젝트로 넘어가면 이전 상태를 비운다. 원래 테스트에서 직접 부르던 `null`을 빼고 App이 비우는지 확인하도록 바꿨다.
    - 같은 상태를 다시 알리면 App 렌더 수와 창 상태 전송 수가 늘지 않는다.
  - startScreen: mock 컨트롤러가 곡이 바뀌면 `onSong`을 마이크로태스크로 부르도록 바꿨다.
    - 마운트 시 null 테스트는 이름을 "곡을 찾지 못하면 null로, 불러오면 그 상태를, 언마운트 때는 null을"로 바꿨다. 본문은 그대로다.
- mutation(모두 빨간불 확인)
  - `live` 확인 제거: EXIT=1
  - 404에서 알림 제거: EXIT=1
  - EditorContainer의 `onSong` 전달 제거: EXIT=1, startScreen 2건
  - App `openEditor`의 `null` 비우기 제거: EXIT=1
  - 같은 값 무시 제거: EXIT=1

### onFirstMake·onFirstMakeDone

- App의 `firstMakeSongs` state와 두 콜백을 없앴다.
- 대신 App이 `firstMakes`(`Set`, `useState`로 한 번 만듦)를 들고 EditorContainer에 넘긴다. App `create(sourcePath)`는 여기에 `add`한다.
- EditorContent가 하는 일
  - 열 때 `firstMakePending = firstMakes.has(id)`를 읽는다(`useState` 초기값). 만들기 창 강제와 `focusLyrics` 초기값 1의 계산식은 전과 같다.
  - 자기 상태 `firstMake`를 렌더 중에 바꾼다.
    - `initial`이면 true.
    - 만들기 작업 없이 분리·음표가 있으면 false.
    - 완료(`finished`)면 false.
  - 내려갈 때(`useUnmount`) `firstMakes`에 `add`하거나 `delete`한다.
- 테스트
  - editorContainerFlow: 기존 3개 테스트의 단언을 "콜백 호출"에서 "언마운트 후 표에 있음/없음"으로 바꿨다. 계산 결과(강제·focusLyrics 1)는 같다.
  - "다시 만들기 실패로 분리·음표가 없어지면"에 "표에 적힘" 단언을 더했다.
  - startFlow 2곳은 `props.firstMakePending` 대신 `firstMakes.has(...)`를 본다.
  - startScreen 빈 프로젝트 테스트도 같은 방식으로 바꿨다.
- mutation(모두 빨간불 확인)
  - initial→true 제거: EXIT=1
  - 끝남→false 제거: EXIT=1, 3건
  - `useUnmount` 기록 제거: EXIT=1, 5건
  - 강제 초기값에서 `pending&&active` 제거: EXIT=1

## 3. EditorScreen commitTick 대기

- `commitTick`·`commitWaiters`·`mounted` effect·`nextCommit()`을 없앴다. `settleWrites`는 쓰기 응답만 기다린다.
- 기다릴 필요가 없어진 이유
  - 쓰기(제목·가수·화면 설정)는 응답을 `onSaved`(= `session.setSong`)에 넘긴 뒤 끝난다.
  - `useSongController`는 `setSong` 하는 그 자리에서 `songRef`를 적고 `current()`로 노출한다.
  - `useProjectSave(api, song, setSong, current?)`의 `status()`·`save()`는 `current()`를 읽는다.
  - 그래서 떠나기 체인의 저장 확인이 다시 그리기 전에도 바뀐 dirty를 본다.
- 테스트 단언 조정(허용 범위 안)
  - editorFlow ".booth 저장 직전 … 제목 저장이 끝날 때까지 기다리고"는 쓰기 응답 뒤 마이크로태스크 20번 동안 끝나지 않는다(`settled=false`)고 고정하고 있었다.
  - 이제는 끝난다(`settled=true`)로 바꿨다. 이유는 위의 "기다릴 필요가 없어진 이유"와 같다(저장 상태를 커밋이 아니라 컨트롤러의 지금 값으로 읽는다).
  - "언마운트된 뒤의 settle은 커밋을 기다리지 않고 끝난다"는 이름을 "언마운트된 뒤의 settle도 쓰기 응답이 오면 끝난다"로 바꿨다. 본문은 그대로다.
- 새 테스트
  - songDetailLifecycle: `setSong` 직후 다시 그리기 전에 `current()`가 새 값이다.
  - startScreen: 저장 손잡이의 `status()`가 다시 그리기 전에도 컨트롤러의 지금 곡 상세를 읽는다.
- mutation: `current` 전달 제거 EXIT=1, `songRef` 적기 제거 EXIT=1.

## 4. 알림·완료 3곳

### EditorScreen unsaved → changed

- effect를 없앴다. 반영 안 된 편집을 이루는 상태를 바꾸는 그 핸들러에서 `registration.changed()`를 부른다.
- 로컬 헬퍼 `useNotifiedState(initial, notify)`를 만들었다.
  - 상태와 지금 값 ref를 함께 둔다. setter는 ref를 먼저 적고 `notify()`를 부른다. 값이 같으면 부르지 않는다.
  - 적용한 상태: `screen`, `opacityDraft`, `titleEditing`, `title`, `artistEditing`, `artist`, `lyricsOpen`, `lyricsDraft`.
  - 타이밍 편집본은 기존 `draftsRef`를 바꾸는 `setDrafts`·`record`·`step`에서 알린다.
  - 하위 입력란 초안(`inputDrafts`)은 화면에 그리지 않는 값이라 state를 없애고 ref로 두었다. `markDraft`에서 알린다.
- 체인의 `unsaved` 게터는 `latest.current.unsaved()`(= `unsavedNow()`)다.
  - 상태는 지금 값(ref)으로 읽는다.
  - `song`과 선택 블록 구간 `range`는 마지막으로 그린 값으로 읽는다. 이 차이는 아래 동작 변경 목록 9에 적었다.
- `registration` ref는 컴포넌트 앞쪽으로 옮겼다.
- 새 테스트(editorFlow)
  - 이름: "반영 안 된 편집이 바뀌는 그 핸들러에서 체인에 알리고, 알림을 받는 순간(다시 그리기 전) 읽어도 바뀐 값이다".
  - 구독자 안에서 `guards.unsaved()`를 기록하는 방식이다.
  - 다루는 것: 제목 타이핑, 불투명도 초안, 하위 입력란 초안, 타이밍 기록, 실행 취소·다시 실행, 모두 되돌리기, 가사 초안.
- mutation(모두 빨간불 확인)
  - `notify`를 ref 적기보다 먼저: EXIT=1
  - `notify` 제거: EXIT=1
  - `record`·`markDraft`·`setDrafts`·`step`의 알림 제거: 각각 EXIT=1

### MakeModal doneJob → onFinished

- MakeModal의 done effect와 `handled` ref를 없앴다. 실패·취소 처리(렌더 중 자기 상태)는 MakeModal에 그대로 있다. `onFinished`는 "편집기로"(정렬만 실패)에만 쓴다.
- 완료 판정은 EditorContent가 렌더 중에 하고 자기 상태만 바꾼다(`finished` = `setMakeOpen`·`setMandatory`·`setFirstMake`·`setFocusLyrics`).
  - 판정 조건: 창이 떠 있음 && `snapshot`이 make·done && `id !== makePrior` && `song.last_job.id === snapshot.id`.
  - `makePrior`는 창이 열리는 렌더에서 MakeModal의 `priorJob` 초기값과 같은 규칙(`makePriorOf`)으로 정한다. 그 렌더 안에서도 새 값으로 판정한다.
  - `handledDone`으로 같은 작업은 한 번만 끝낸다.
- makeFlow 첫 테스트의 마지막 단언을 `onFinished(false)` 호출에서 "호출하지 않음"으로 바꿨다. 완료 처리는 editorContainerFlow로 옮겼다.
- 새 테스트(editorContainerFlow)
  - done으로 끝나고 곡 상세가 결과를 받으면 창을 닫고 첫 만들기를 끝낸다. 가사 확인 필요 없음 / 정렬 못 한 블록 남음(focus 1) 두 경우다. 스트림만 done이고 곡 상세가 아직이면 끝내지 않는 것도 확인한다.
  - 창을 열 때 이미 끝나 있던 작업(편집기에서 다시 만든 뒤 여는 경우 포함)은 새 완료로 보지 않는다.
  - 곡 상세가 분리·음표가 없다고 와서 창이 남아도 같은 작업으로는 한 번만 끝낸다.
- mutation(모두 빨간불 확인)
  - prior 비교 제거: EXIT=1
  - 판정 블록 제거: EXIT=1, 2건
  - `last_job` 일치 조건 제거: EXIT=1
  - 열 때 prior 갱신 제거·그 렌더의 값 사용 제거: 각각 EXIT=1
  - `handledDone` 제거: EXIT=1
- 처음 구현에서 "열 때 prior를 정하는 렌더에서 옛 prior로 판정하는" 버그가 있었다. 이 테스트가 잡았고 고쳤다.

### useModelInstalls announce

- 렌더 판정에서 `announce(text)`를 부른다. `announce`는 자기 상태(`announcement=''`, `pendingAnnouncement`)만 바꾼다.
- 타이머는 `pendingAnnouncement`가 바뀌면 `useAbortableEffect(signal)`로 건다. abort 때 `clearTimeout`한다. 진짜 외부 부수효과(타이머)라 범용 래퍼를 썼다.
- makeFlow에 "알리기 전에 새 문구가 오면 앞 문구는 내보내지 않고 새 문구만 정해진 시간 뒤에 넣는다"를 추가했다.
  - abort의 `clearTimeout`을 지우면 EXIT=1이다.
  - 바꾸기 전 코드에서도 통과한다(동작 같음).

## 검증(앱 폴더, 마지막 상태)

- `pnpm typecheck; echo "EXIT=$?"`: EXIT=0
- `pnpm lint; echo "EXIT=$?"`: EXIT=0
- `pnpm test > /tmp/claude-501/t3-test.log 2>&1; echo "EXIT=$?"`: EXIT=0(78 파일, 857 테스트)
- `node scripts/quality-baseline.mjs --detail`: EXIT=0
  - effects: 12(10 파일). 모두 `src/renderer/src/hooks/` 안이다.
    - useJobs 3
    - useAbortableEffect·useApplyEffect·useEventListener·useInterval·useJob·useLatestRef·useProjectCommands·useReleaseEffect·useUnmount 각 1
  - eslintDisable 0
  - timers 31(16 파일)
  - lineComments 314(51 파일)
- hooks/ 밖 원시 effect: grep 0. 매개변수 없는 `useAbortableEffect((`: grep 0.
- 래퍼 호출 수(renderer, r5 전 → 후). 정의 줄 포함이다.

| 래퍼 | r5 전 | r5 후 |
|---|---|---|
| useAbortableEffect | 66 | 58 |
| useApplyEffect | 11 | 11 |
| useReleaseEffect | 6 | 6 |
| useUnmount | 6 | 6 |
| useLatestRef | 20 | 22 |

- 재생 중 위치만 바뀌는 커밋의 effect 수: 2(editorCommitCost EXIT=0). r5에서 없앤 effect(commitTick·unsaved)는 위치 커밋마다 돌던 것이 아니어서 숫자는 그대로다.

## 동작·시점 변경 목록

1. **같은 이벤트 처리 안에서 열기 요청이 연달아 오면**(예: Finder에서 두 파일을 한 번에 연다)
   - 전: 두 번째 요청은 렌더 값 `busy`가 아직 false라 바로 열기를 시도했고, 열기 훅이 이미 여는 중이라 조용히 버렸다.
   - 후: 대기열에 넣고 앞 열기가 끝나면 연다.
2. **막힘이 풀릴 때 대기열을 꺼내는 시점**(열기·만들기·떠나기 확인·옮기기 끝, 폴더 단계 알림)
   - 전: 풀린 상태가 커밋된 뒤 effect에서 꺼냈다.
   - 후: 풀리는 그 핸들러 안에서 꺼낸다(한 커밋 이르게).
3. **처리 엔진이 ready로 돌아오면**
   - 전: App이 다시 그려진 뒤 effect가 새 api로 열었다.
   - 후: 사이드카 Provider가 상태를 바꾸는 그 자리에서 구독자에게 알리고, App이 같은 주소·토큰의 api(캐시)로 바로 연다(한 커밋 이르게).
   - api 객체는 주소·토큰이 같으면 전처럼 같은 것을 쓴다.
4. **편집기 저장 상태(창 제목·•·대표 파일) 알림**
   - 전: 커밋 뒤 effect에서 경로·제목·dirty가 바뀔 때 알렸다.
   - 후: 곡 상세를 바꾸는 그 자리에서 알린다(한 커밋 이르게). 같은 값이면 App이 무시한다.
   - 새 편집기를 열 때 이전 프로젝트 상태를 지우는 것: 전에는 새 편집기 마운트 effect의 `null` 알림이 했고, 후에는 App `openEditor`가 같은 핸들러 안에서 한다.
   - 곡을 불러오지 못했는데 404·400이 아닌 경우(네트워크 오류 등): 전·후 모두 창 상태는 `null`이다. 후에는 `openEditor`가 비운 값이 그대로 남는다.
5. **첫 만들기 표 기록 시점**
   - 전: EditorContent 마운트·완료 effect가 App state를 고쳤다(App 다시 그리기).
   - 후: 편집기가 내려갈 때 App이 들고 있는 `Set`에 적는다(App 다시 그리기 없음). 읽는 쪽(다음에 같은 곡 편집기를 열 때)이 보는 값은 같다.
   - 이론상 차이: 같은 곡의 새 EditorContent가 옛 EditorContent가 내려가기 전에 렌더되면 옛 값을 읽는다. EditorContent는 곡 조회(비동기)가 끝난 뒤에야 렌더되므로 실제 흐름에서는 생기지 않는다.
6. **만들기 완료(done) 처리 시점**
   - 전: MakeModal이 done 상태로 한 번 커밋된 뒤 effect가 `onFinished`를 불렀다.
   - 후: EditorContent가 done을 받은 렌더에서 바로 창을 닫는다(한 커밋 이르게). done 상태의 만들기 창 프레임은 커밋되지 않는다.
7. **만들기 창이 설정·가사 단계인데 새 make 작업이 done으로 끝나면**(정상 흐름에는 없다. 작업은 창의 시작에서만 시작하고, 열 때 진행 중이면 진행 단계로 연다)
   - 전: MakeModal의 `step`이 'progress'가 아니라 끝내지 않았다.
   - 후: 창이 떠 있으면 끝낸다(창이 열릴 때 이미 끝나 있던 작업은 제외).
8. **.booth 저장 직전·떠나기 체인 시작(settle)에서 입력란 쓰기를 기다리는 범위**
   - 전: 쓰기 응답 뒤 다음 커밋까지 기다렸다.
   - 후: 쓰기 응답(`onSaved`)까지만 기다린다. 저장 상태는 컨트롤러의 지금 값으로 읽어서 결과는 같다.
   - 프로젝트 저장(`save`)이 쓰는 곡도 커밋 값이 아니라 지금 값이다.
9. **반영 안 된 편집(unsaved) 알림**
   - 전: 커밋 뒤 effect에서 값이 바뀔 때만 `changed()`를 불렀다.
   - 후: 관련 상태를 바꾸는 그 핸들러에서 매번 부른다. 값이 같으면 App의 `useSyncExternalStore`가 다시 그리지 않는다.
   - 차이: 곡 상세(`song.title`·`artist`·`has_lyrics`)나 선택 블록 구간(`range`)만 바뀌어 unsaved가 바뀌는 경우, 다음 알림까지 App에 반영되지 않는다. 다음 알림은 관련 핸들러, 등록·해제 때 온다.
   - 예: 제목 입력란에 '새 제목'을 친 채(blur 전) 다른 경로로 곡 제목이 '새 제목'이 되면, 전에는 false로 알렸고 후에는 다음 알림까지 true가 남는다. 그 사이 창을 닫으면 닫기 가로채기가 한 번 더 묻는다.
   - 하위 입력란 초안 보고는 이제 EditorScreen을 다시 그리지 않는다(ref).
10. **useModelInstalls 설치 완료 안내**: 동작 같음. 새 테스트가 바꾸기 전 코드에서도 통과한다.

## 바꾼 파일(r5)

- src
  - `App.tsx`
  - `lib/sidecarContext.tsx`
  - `features/start/useProjectOpen.tsx`
  - `features/songs/useSongController.ts`
  - `features/editor/projectSave.tsx`
  - `features/editor/EditorContainer.tsx`
  - `features/editor/EditorScreen.tsx`
  - `features/editor/MakeModal.tsx`
  - `features/prepare/useModelInstalls.tsx`
- tests
  - `startFlow`
  - `folderGate`
  - `startScreen`
  - `songDetailLifecycle`
  - `editorContainerFlow`
  - `editorFlow`
  - `makeFlow`
- 새 파일
  - `tests/sidecarMock.ts`
  - `tests/sidecarContext.test.tsx`
- r5 전 트리 백업: `/private/tmp/claude-501/s/607838152618/scratchpad/r5-before/`
