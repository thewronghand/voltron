# T3b r4 보고

브랜치 `chore/code-quality`, 커밋 없음. T3c 파일(useMixer·Monitor·Timeline·TastePanel·SeekBar·PanelSeparator·LyricsEditor)은 고치지 않았다.

## 요약

- 규칙(eslint `no-restricted-syntax`)은 추가했고 실제로 잡히는 것을 확인했다. **lint는 EXIT=1이다.** 아래 "멈춘 항목"의 9곳이 이 규칙에 걸려 있다.
- [HIGH 1] App 대기열은 원래 동작을 테스트로 고정했다. effect 없이 같은 동작을 만들 수 없는 경우가 있어서 **바꾸지 않고 멈췄다.** 선택지는 아래에 있다.
- [HIGH 2] 재생 중 매 커밋 도는 effect 수를 실측했다. HEAD 4, r3 5, r4 2이다. 회귀 테스트를 추가했다.
- [MEDIUM 3] 완료. matchMedia는 창마다 한 번만 만들고, 높이는 resize가 갱신하는 캐시 값을 읽는다.
- [MEDIUM 4] 13곳 중 4곳은 처리했다. 나머지 9곳은 동작 동일성을 지킬 수 없어서 멈추고 선택지를 적었다.
- [LOW 5] 완료.
- typecheck EXIT=0, test EXIT=0(77 파일, 833 테스트), lint EXIT=1(규칙 위반 9건, 경고 0).

## 동시 작업 충돌(사실 기록)

- 작업 도중 T3c가 `eslint.config.js`를 다시 써서 내가 넣은 규칙이 사라졌다. T3c의 변경 내용은 다음과 같다.
  - `useApplyEffect` 추가
  - additionalHooks·파일 예외에 `useApplyEffect` 추가
  - useMixer의 set-state-in-effect 임시 예외 제거
- 나는 T3c가 바꾼 파일 위에 규칙 한 줄과 메시지 상수 하나만 다시 넣었다(Edit 도구 사용).
- T3c가 새로 만든 `src/renderer/src/hooks/useApplyEffect.ts`는 고치지 않았고, 두 곳에서 가져다 썼다(아래 MEDIUM 4).
  - 이 훅은 아직 커밋되지 않은 T3c 작업물이다. 그래서 T3c가 이름이나 시그니처를 바꾸면 App.tsx와 EditorScreen.tsx도 함께 바꿔야 한다.

## 규칙: `useAbortableEffect` 첫 인자가 매개변수 없는 함수면 에러

- 위치: `eslint.config.js`의 renderer `no-restricted-syntax` 블록. 기존 bridge 규칙과 같은 블록이다(flat config는 같은 규칙을 뒤 블록이 덮어쓰기 때문).
- selector: `CallExpression[callee.name='useAbortableEffect'] > :function.arguments:first-child[params.length=0]`
- 메시지(`EFFECT_SIGNAL_MESSAGE`)는 이유와 대안을 함께 말한다.
  - signal을 실제로 쓰는 작업에만 쓴다.
  - 매개변수 없는 콜백은 이름만 바꾼 useEffect다.
  - 부모 알림은 상태를 바꾸는 핸들러에서 하고, 값에서 나오는 것은 렌더 중에 계산하거나 상태를 끌어올린다.
- 잡히는지 확인했다.
  - 추가 직후 13건이 잡혔다(App 3, EditorContainer 3, EditorScreen 5, MakeModal 1, useModelInstalls 1).
  - 현재는 9건이다.
- T3c 파일에서 걸리는 곳은 없다(확인 시점 기준).
  - LyricsEditor:97은 생 `useEffect`라서 이 규칙의 대상이 아니다. 목록으로만 남긴다: `useEffect(() => { onDirtyChange?.(...) }, [...])`. 부모 알림 패턴이다.

## [HIGH 1] App 대기열: 테스트로 고정한 뒤 멈춤

### 추가한 고정 테스트(`tests/startFlow.test.tsx`의 "열기 요청 대기열·실패 안내")

- `대기열은 한 번에 하나만 꺼내 연다: 앞 열기가 끝나기 전에는 다음 열기 IPC를 보내지 않는다`
  - 열기 3건의 IPC가 a, a·b, a·b·c 순으로 하나씩 나가는지 확인한다.
- `편집기가 열린 채 처리 엔진이 다시 시작되는 동안 온 열기 요청은 엔진이 돌아오면 연다`
- 기존 테스트도 같은 흐름을 고정하고 있다(순서·중복 제거, 엔진 준비 전 보관, 폴더 정하기 뒤 열기, 옮기기 끝난 뒤 열기, 보관 음원 버림·생성).
- mutation 확인 결과:
  - nextQueued에 `!songId`를 붙이면("시작 화면 핸들러에서만 꺼낸다"를 흉내 냄) 두 번째 테스트가 빨간불이다.
  - nextQueued에서 `!busy`를 빼면 첫 번째 테스트가 빨간불이다.

### 멈춘 이유

막힘이 풀리는 지점을 전수로 따져 봤다.

- **App 핸들러에서 잡을 수 있는 지점**
  - StartScreen의 `onFolderSetupChange`. 시작 화면은 마운트될 때마다 'loading'을 알린 뒤 판정을 알린다. 그래서 api·실행 환경이 준비되는 경로도 시작 화면이 보이는 동안에는 이 핸들러를 지난다.
  - create finally, leaveThen finally, changeMigrating(false), openProject를 await한 직후.
- **핸들러가 없는 지점**
  - **편집기가 열린 채 처리 엔진이 다시 시작되는 경우**다. 이때는 api가 null이었다가 SidecarProvider의 상태로 돌아온다. App 안에서는 렌더로만 관측된다.
  - 이 경우를 놓치면 위 두 번째 고정 테스트가 빨간불이 된다. 보관한 열기가 다음 사건이 올 때까지 열리지 않는다.
- **덤으로 생기는 차이**: 핸들러에서 꺼내면 열기가 커밋 전(핸들러 안)으로 앞당겨진다. 이때 `requestOpen`이 클로저의 `busy`·`api` 상태 대신 ref를 읽도록 바꿔야 한다. 판정 시점이 커밋된 상태에서 즉시 값으로 바뀐다.

### 선택지

- **A. 핸들러에서 꺼내기 + 엔진 복귀만 따로 처리**
  - 엔진 복귀는 SidecarProvider가 상태 변경을 구독자에게 알리는 외부 저장소가 되어야 한다(`useSyncExternalStore` + `subscribe`).
  - App은 그 구독 콜백에서 꺼낸다(signal로 해제).
  - 열기 쪽(`useProjectOpen`)도 api를 ref나 저장소에서 읽어야 한다.
  - 바뀌는 파일: sidecarContext, App, useProjectOpen. 판정 시점이 커밋 전으로 바뀐다.
- **B. 대기열·막힘 플래그·열기를 외부 저장소 하나로 모으기**
  - create, open, leave, migrate가 저장소 메서드로 막힘을 올리고 내린다.
  - 막힘이 0이 되는 전이에서 저장소가 직접 꺼내고 연다. 엔진 준비도 저장소가 bridge `onSidecar`를 직접 구독한다.
  - 가장 깨끗하지만 App 대기열 전체를 다시 쓰는 일이다. 커밋 기준이던 판정이 저장소 기준으로 바뀐다.
- **C. 지금 구조 유지 + 이 파일만 규칙 예외로 문서화**
  - 대기열은 "막힘이 풀린 커밋 뒤에 하나 꺼낸다"는 반응형 스케줄링이다. 이를 effect로 두는 것을 명시적 예외로 남긴다.
  - noInlineConfig라서 파일 단위 예외가 된다.

## [HIGH 2] EditorScreen 재생 중 매 커밋 도는 effect 수

### 측정 방법

- `tests/editorCommitCost.test.tsx`에서 hookHarness의 useEffect·useLayoutEffect를 감싸 실행 횟수를 센다.
- useMixer는 mock으로 빼고 setPosition 통로만 잡는다. 위치만 바꾼 커밋을 3번 일으킨다.
- 부모 콜백은 실제처럼 안정 참조로 넘긴다.
  - 인라인 `onStartProxy`로 넘기면 하네스에서 proxy effect가 매번 돈다. 이것은 실제와 다른 측정 오염이라서 뺐다.

### 결과(커밋 1회당, 3회 모두 같음)

| 판 | 수 | 내역 |
|---|---|---|
| HEAD | 4 | taste 통로 useEffect, 단축키 useEffect, guards useEffect, useConfirm 안 useUnmount의 latest ref |
| r3 | 5 | taste latest ref, useReleaseEffect 안 latest ref, useEventListener 안 latest ref, guards latest ref, useConfirm latest ref |
| r4 | 2 | 합친 `latest` 하나, useConfirm latest ref |

EditorScreen 본문만 세면 HEAD 3 → r3 4 → r4 1이다. useConfirm 몫(1)은 세 판 모두 같다.

### 바꾼 것

- taste·guards latest ref를 `latest` 하나로 합쳤다. 단축키 핸들러도 여기에 넣었다.
- cancelConfirmation은 안정 참조(`useCallback`)라서 `useReleaseEffect`(안에 latest ref) 대신 abort 리스너로 바꿨다: `signal.addEventListener('abort', () => cancelConfirmation())`. deps는 그대로다.
- 실행 취소 단축키는 `useEventListener`(안에 latest ref) 대신 `useAbortableEffect`가 signal로 해제하는 구독으로 바꿨다. deps는 `[historyEnabled, latest]`이고, 핸들러는 `latest.current.historyKeydown`을 읽는다.

### 회귀 테스트

- `재생 중 위치만 바뀌는 커밋에서는 최신 값 갱신(편집기 1·확인 창 1)만 다시 돌고 matchMedia를 새로 만들지 않는다`
  - r3 EditorScreen으로 되돌리면 빨간불이다.

## [MEDIUM 3] narrow·shortHeight 스냅샷

- narrow:
  - `narrowLists: WeakMap<window, MediaQueryList | null>`에 창마다 한 번만 matchMedia를 만들고, 스냅샷은 `.matches`를 읽는다.
  - 구독도 같은 MediaQueryList를 쓴다. matchMedia가 없으면 이전처럼 resize와 innerWidth를 쓴다.
- shortHeight:
  - `shortHeights: WeakMap<window, boolean>` 캐시를 읽는다. 구독할 때와 resize 때 다시 잰다.
  - 구독할 때 다시 재는 이유: 렌더와 구독 사이의 변화를 useSyncExternalStore가 구독 직후 다시 읽기 때문이다.
- 창 객체를 열쇠로 둔 이유: 테스트처럼 창이 바뀌면 새로 만들게 하기 위해서다.
- 테스트:
  - 위 commitCost 테스트(렌더 중 matchMedia 0회).
  - `창 높이가 640 아래로 줄면 resize 때 다시 재서 낮은 화면 배치로 바꾼다`. resize 때 다시 재는 부분을 빼면 빨간불이다.

## [MEDIUM 4] signal을 안 쓰는 useAbortableEffect: 건별 처리

### 처리한 4곳

1. **EditorScreen `useEditingReport` 첫 effect** (입력란 편집 중 알림): **상태 끌어올리기 + 렌더 중 계산**
   - 하위 입력란(TimeInput·SecondsInput)은 이제 초안 문자열을 `onInputDraft(key, draft | null)`로 알린다. 알리는 곳은 글자를 바꾸는 onChange와 커밋 성공 핸들러다.
   - 편집기는 `inputDrafts`를 들고, 렌더 중에 화면의 원래 값(`inputValues`: `formatTime(range[0/1])`, `String(screen.titleCard?.seconds ?? 5)`, `String(screen.countdown?.min_gap ?? 5)`)과 비교해 `typing`을 정한다.
     - 그래서 값이 바깥에서 바뀌어 초안과 같아지는 경우도 그대로 반영된다.
   - 언마운트 정리(초안 지우기, 실패 표시 내리기)는 signal abort로 유지했다.
   - prop 이름: `onEditing` → `onInputDraft`.
     - 처음에 `onDraft`로 지었는데 BoxOpacityInput의 같은 이름 prop과 겹쳐 테스트가 엉뚱한 요소를 잡았다. 그래서 바꿨다.
   - 테스트 두 개를 새 계약으로 바꿨다.
     - 핸들러 안에서 바로 알린다(flush 전 확인).
     - 원래 값과 같아지거나 지워지면 unsaved가 아니다.
   - mutation 확인 결과:
     - 비교를 빼면 빨간불이다.
     - 핸들러에서 알리지 않으면 빨간불 2건이다.
2. **EditorScreen `onTasteBridge`** (부모에 통로 건네기): **등록·해제 계약으로 변경**
   - 이름은 `registerTasteBridge(bridge) => unregister`다. registerLeaveGuard·registerProject와 같은 형태다.
   - signal abort로 등록을 푼다. deps는 `[registerTasteBridge, latest]`이다.
   - EditorContainer는 `useCallback`으로 등록·해제 함수를 넘긴다.
   - 테스트를 추가했다: 언마운트하면 통로가 풀린다. 해제를 빼면 빨간불이다.
3. **App 창 상태 맞추기** (main 프로세스 IPC): T3c의 **`useApplyEffect`(값이 바뀔 때 외부에 반영)**로 옮겼다.
   - 진짜 외부(main) 동기화이고, 같은 패턴이 useMixer 2곳·Monitor 2곳까지 해서 3곳을 넘는다. deps는 같다.
   - 반영을 끄면 startFlow 3건이 빨간불이다.
4. **EditorScreen 미리보기 영상(proxy) 자동 시작** (처리 엔진에 작업이 있도록 맞춤): `useApplyEffect`로 옮겼다. 본문과 deps는 같다.
   - 시작을 막으면 monitorFlow 6건이 빨간불이다.
   - 판단 여지가 있다. 보이는 편집기·만들기 창 같은 화면 조건이 섞인 "외부 작업 보장"이다. 리뷰에서 외부 동기화가 아니라고 보면 아래 멈춘 항목에 들어간다.

### 멈춘 9곳(현재 lint 에러). 동작을 같게 못 하는 이유와 선택지

- **App:339·352 대기열**: 위 HIGH 1을 본다.
- **EditorContainer:44 `onProjectStatus`** (부모 알림)
  - 상태를 바꾸는 핸들러는 useSongController의 `setSong`·`refresh` 응답 처리다. 거기서 알리면 "곡을 불러오기 전 마운트 때 null로 알림"이 없어진다.
  - `tests/startScreen.test.tsx:176`이 이 동작을 고정하고 있다.
  - 선택지:
    - (a) useSongController에 곡 변경 콜백을 두고 핸들러에서 알린다. 마운트 때 null 알림은 버리고 테스트를 바꾼다(App 창 상태는 이전 편집기의 언마운트 null로 지워진다).
    - (b) App이 등록된 project 손잡이(registerProject)를 subscribe 가능한 외부 저장소로 만들어 useSyncExternalStore로 읽는다. 상태 끌어올리기다.
- **EditorContainer:73·74 `onFirstMake`·`onFirstMakeDone`** (부모 알림)
  - 핸들러(곡 불러오기 응답)에서 알리면 EditorContent가 마운트되기 전에 App의 `firstMakePending`이 false가 된다.
  - 그러면 `focusLyrics` 초기값이 1에서 0으로 바뀐다(첫 만들기 직후 정렬 실패 곡을 다시 열 때 가사 탭으로 가지 않음).
  - 선택지:
    - (a) EditorContainer가 불러올 때의 pending 값을 자기 상태로 잡아 EditorContent에 넘기고, 핸들러에서 알린다.
    - (b) "첫 만들기 중인 곡" 기억을 App 상태가 아니라 곡 id 기준 외부 저장소로 옮긴다.
- **EditorScreen:271 commitTick 대기** (내부 커밋에 반응)
  - settle이 "쓰기 응답이 반영된 다음 커밋"을 기다리는 장치다.
  - `tests/editorFlow.test.tsx`(`.booth 저장 직전 … blur해 그 저장(제목)이 끝날 때까지 기다리고`)가 "마이크로태스크 20번 뒤에도 안 끝나고 다음 커밋 뒤에 끝난다"를 고정하고 있다.
  - 선택지:
    - (a) 커밋을 기다리지 않는다. useSongController가 setSong·refresh 때 동기 ref를 갱신하고, projectSave의 `status()`가 그것을 읽는다. 대기가 사라지고 테스트를 바꿔야 한다(타이밍이 한 커밋 빨라짐).
    - (b) hooks/에 "다음 커밋 기다리기" 전용 범용 훅을 둔다(외부 Promise 코드와 React 커밋을 잇는 도구). 1곳뿐이라 3곳 기준에 못 미친다.
- **EditorScreen:661 unsaved → `registration.changed()`** (부모 저장소 알림)
  - unsaved는 drafts(setDrafts·record·step), lyricsOpen, lyricsDirty, 입력란 초안, 제목·가수 편집, 불투명도 초안, screen, 그리고 song prop(부모가 바꿈)에서 나온다.
  - song prop은 EditorScreen에 핸들러가 없다.
  - 선택지:
    - (a) setter들을 한 통로로 모아 바뀔 때 알리고, song prop 변화는 부모(EditorContainer)의 song 갱신 핸들러에서 알린다.
    - (b) leaveGuards를 외부 저장소로 보고 `useApplyEffect`로 반영한다. 다만 App 소유라서 "부모 콜백은 외부 동기화가 아니다"에 걸린다고 판단해 하지 않았다.
- **MakeModal:110 doneJob → onFinished** (부모 알림)
  - 완료 판정은 snapshot·song prop과 MakeModal 내부 상태(running·priorJob)에서 나온다. MakeModal에는 이를 받는 핸들러가 없다.
  - 렌더 중에 부르면 다른 컴포넌트를 렌더 중에 갱신하게 된다.
  - 선택지:
    - (a) EditorContent가 작업 갱신 핸들러(useSongController의 `refreshWhenFinished`)에서 완료를 판정한다. running·priorJob을 끌어올려야 한다.
    - (b) 완료 판정과 닫기를 EditorContent 상태로 끌어올려 렌더 중에 계산한다.
- **useModelInstalls:116 judgedAnnouncement → announce**
  - 판정은 렌더 중(다시 읽은 models 기준)에 이미 하고 있다.
  - announce는 live region을 비우고 타이머로 다시 넣는다. 그래서 렌더 중에 부를 수 없다(타이머 부수효과).
  - 선택지:
    - (a) modelsContext `refresh()`가 읽은 목록을 돌려주게 하고, 판정과 알림을 settle의 `.then` 핸들러로 옮긴다. RefreshResult 형태가 바뀐다.
    - (b) 알림 대기 상태를 두고 범용 타이머 래퍼(useInterval류)로 내보낸다.

## [LOW 5]

`runtimeContext.tsx:22`, `sidecarContext.tsx:23`의 `}, [])` 들여쓰기를 2칸으로 맞췄다.

## 순서·동작 변화(발생 조건 먼저)

- **입력란에 글자를 바꾸거나 커밋할 때**: 편집기가 반영 전 편집을 아는 시점이 "다음 커밋 뒤 effect"에서 "그 핸들러와 같은 렌더"로 앞당겨졌다. App에 알리는 시점은 그대로다(unsaved → changed effect가 남아 있음).
- **편집기가 언마운트될 때**: 맛보기 통로가 풀린다(EditorContent의 ref가 null). 전에는 마지막 통로가 남았다. EditorContent와 EditorScreen은 함께 마운트·언마운트된다.
- **EditorScreen의 effect 실행 순서**: 떠나기 확인 등록, 맛보기 통로 등록, 단축키 구독이 컴포넌트 아래쪽(합친 `latest` 선언 뒤)으로 옮겨졌다. 같은 커밋 안에서 실행 순서가 뒤로 간다.
- **창 높이**: 렌더마다 재지 않고 구독할 때와 resize 때 잰다. resize 이벤트 없이 innerHeight만 바뀌는 경우는 반영하지 않는다(브라우저는 창 크기가 바뀌면 resize를 보낸다).
- **narrow**: MediaQueryList를 창마다 하나 만들어 계속 쓴다. 전에는 렌더와 구독 때마다 새로 만들었다.
- 그 밖에(대기열, 창 상태 IPC, proxy 시작, cancelConfirmation 해제 시점)는 바뀌지 않았다. cancelConfirmation은 deps가 같고 정리 시점에 부르는 것도 같다.

## 검증

- `pnpm typecheck` EXIT=0
- `pnpm lint` **EXIT=1**: `no-restricted-syntax` 9건(위 멈춘 항목), 경고 0
- `pnpm test > /tmp/claude-501/t3-test.log` EXIT=0: 77 파일, 833 테스트
- `node scripts/quality-baseline.mjs --detail`:
  - effects: 22 (13 files). useMixer 6, TastePanel 3, useJobs 3, LyricsEditor 1, 나머지 hooks/ 래퍼 9.
  - eslintDisable 0, timers 31, rendererTimers 26, bridgeAccess 1, crossImports 0.
- 작업 트리에 T3c의 변경이 섞여 있다. 그래서 위 EXIT 값은 이 시점 트리 전체에 대한 것이다.

## mutation(되돌리면 빨간불) 결과

| 바꾼 흐름 | 변형 | 결과 |
|---|---|---|
| 매 커밋 effect·matchMedia | r3 EditorScreen으로 교체 | commitCost 1 실패 |
| shortHeight 캐시 | resize 때 다시 재지 않음 | commitCost 1 실패 |
| 입력란 초안 비교 | 원래 값과 비교 안 함 | editorFlow 1 실패 |
| 입력란 초안 알림 | 핸들러에서 안 알림 | editorFlow 2 실패 |
| 맛보기 통로 해제 | 해제 안 함 | editorNotify 1 실패 |
| cancelConfirmation 해제 | abort 리스너 제거 | editorFlow·editorLayout·confirmationModal 중 1 실패 |
| 실행 취소 단축키 | 구독 안 함 | editorFlow·editorLayout 중 1 실패 |
| 창 상태 IPC | 보내지 않음 | startFlow 3 실패 |
| proxy 자동 시작 | 시작 안 함 | monitorFlow 6 실패 |
| 대기열 고정(엔진 재시작) | 시작 화면일 때만 꺼냄 | startFlow 해당 1 실패 |
| 대기열 고정(하나씩) | busy 무시 | startFlow 해당 1 실패 |

모든 변형은 원복한 뒤 `cmp`로 r4 백업과 같음을 확인했다.

## 바꾼 파일(이번 라운드)

- `eslint.config.js`: 규칙과 메시지 상수 추가
- `src/renderer/src/App.tsx`: 창 상태 → useApplyEffect
- `src/renderer/src/features/editor/EditorScreen.tsx`: MEDIUM 3, HIGH 2, MEDIUM 4의 1·2·4
- `src/renderer/src/features/editor/EditorContainer.tsx`: registerTasteBridge
- `src/renderer/src/lib/runtimeContext.tsx`, `src/renderer/src/lib/sidecarContext.tsx`: 들여쓰기
- 테스트:
  - `tests/editorCommitCost.test.tsx`(신규 2)
  - `tests/startFlow.test.tsx`(대기열 고정 2)
  - `tests/editorFlow.test.tsx`(입력란 초안 계약 2 교체)
  - `tests/editorNotify.test.tsx`(통로 등록·해제)
  - `tests/editorContainerFlow.test.tsx`(prop 이름)
