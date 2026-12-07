# T3 r7 보고

브랜치 `chore/code-quality`, 커밋 없음. 작업 전 사본: `/private/tmp/claude-501/s/607838152618/scratchpad/r7-before/`(src·tests·eslint.config.js·package.json). hooks/ 파일은 고치지 않았다.

## 요약

- typecheck EXIT=0, lint EXIT=0(`eslint . --max-warnings 0 && node scripts/lint-effect-wrappers.mjs`), test EXIT=0(78 파일, 869 테스트. r6는 866, 이번에 3개 추가). 로그 `/tmp/claude-501/t3-test.log`.
- baseline(`node scripts/quality-baseline.mjs --detail`, EXIT=0): effects 12곳(10 파일), 모두 `src/renderer/src/hooks/`. eslintDisable 0. timers 31, lineComments 289. r7에서 src는 `useMixer.ts`만 바뀌었고 주석은 더하지 않았다.
- hooks/ 밖 원시 `useEffect`·`useLayoutEffect`·`useInsertionEffect`: grep 0줄(grep EXIT=1).
- hooks/ 밖 래퍼 사용 수(r7 전과 같음): `useAbortableEffect` 59, `useReleaseEffect` 3, `useApplyEffect` 11, `useLatestRef` 17, `useUnmount` 5.
- 재생 중 위치만 바뀌는 커밋 한 번에 도는 effect 수(editorCommitCost): 2. r7 전과 같다(테스트가 `counter.effects`가 2인지 확인).
- Timeline 위치 커밋당 AbortController 수: r7 전 2, r7 후 2(HEAD는 0). 이유는 3번 항목.
- mutation은 매번 원래대로 되돌린 뒤 `cmp`로 같은지 확인했다(모두 restored).
- 동작 변화: 없음. src에서 바뀐 것은 `guideRun` 메모화뿐이고, 값이 같고 커밋 수도 같다(3번).

## 1. [MEDIUM] 래퍼로 set-state-in-effect를 피하는 통로 막기

### 고른 방법: setState는 (b), 부모 알림은 (a)

- **동기 setState → (b)** `scripts/lint-effect-wrappers.mjs`(새 파일)를 만들고 `pnpm lint`에 붙였다(`eslint . --max-warnings 0 && node scripts/lint-effect-wrappers.mjs`).
  - 하는 일:
    - `src/renderer/src`의 .ts·.tsx(hooks/ 제외)를 읽는다.
    - `useAbortableEffect(`·`useApplyEffect(`·`useReleaseEffect(`를 `useEffect(`로 바꾼 사본을 만든다. 사본은 메모리에만 있고 파일로 쓰지 않는다.
    - 그 사본에 `react-hooks/set-state-in-effect` 하나만 켠 ESLint를 돌린다(`lintText`).
  - 걸리면 파일:줄과 안내를 찍고 EXIT=1로 끝난다. 실행 시간은 약 2.4초다.
  - (a)를 쓰지 않은 이유: no-restricted-syntax에는 "이 이름이 useState setter인가"를 알 방법이 없어 이름 규칙(`/^set[A-Z]/`)으로 짐작해야 한다. 시험해 보니 현재 코드에서 오탐이 났다(`useModelInstalls.tsx:71`의 `setTimeout`).
  - (b)는 플러그인의 React Compiler 분석을 그대로 쓴다. 그래서 다음을 정확히 가른다.
    - 진짜 setter인지
    - setter를 부르는 지역 함수를 거친 호출인지
    - 중첩 함수 안의 호출인지(then·리스너·타이머)
  - (c) 로컬 규칙은 같은 분석을 다시 짜야 해서 고르지 않았다.
  - async 콜백(`useAbortableEffect(async (signal) => …)`)은 치환하지 않는다.
    - 컴파일러 규칙은 await 뒤도 동기로 보아, 치환하면 정당한 "await 뒤 반영"을 잡는다.
    - async 콜백은 이미 `react-hooks/exhaustive-deps`(additionalHooks에 세 래퍼가 있다)가 "Effect callbacks are synchronous" 경고를 낸다. `--max-warnings 0`이라 lint가 실패한다. 세 래퍼 모두 확인했다.
  - 스크립트 맨 위의 주석 2줄은 도구 제약 설명이다. 플러그인이 내장 useEffect류만 본다는 것, async를 치환하지 않는 이유를 적었다.
- **useApplyEffect의 동기 부모 알림 → 막았다, (a)** `eslint.config.js` 렌더러 `no-restricted-syntax`에 selector 하나를 더했다.
  - 대상:
    - `useApplyEffect`·`useAbortableEffect` 콜백 본문의 `onX(...)` 또는 `props.onX(...)` 호출
    - 단, 콜백 안 중첩 함수 안의 호출은 빼고(`:not(W > :function :function X)`)
    - 결과를 이어 받는 호출(`onX().then(…)`, `:not(MemberExpression > X)`)도 뺀다.
  - 현재 사용처 11곳(App:254, EditorScreen:310·639, MakeModal:194, Monitor:63·150, useMixer:127·165·194·263·264)을 봤다.
    - 모두 IPC·오디오 엔진·등록 갱신(`registration.changed`) 같은 외부 동기화다.
    - on* prop 호출은 EditorScreen:310의 `void onStartProxy().then(…)` 하나다. 외부 작업을 시작하고 결과를 이어 받는 형태라 허용 예외에 들어간다.
    - 그래서 막아도 현재 코드에 걸리는 곳이 없다(오탐 0).
  - useAbortableEffect도 같은 이유로 넣었다. 둘 다 "이름만 바꾼 useEffect"가 될 수 있다.
  - useReleaseEffect는 넣지 않았다. 바뀌기 전·언마운트 때 부르는 정리 콜백이라 알림 형태가 정리일 수 있다.
  - 이름 규칙(`on[A-Z]`) 기반이라 오탐 가능성은 있다. 다만 on*으로 시작하는 지역 함수는 현재 코드에 없다.
  - member 호출 전반(`obj.onX()`)으로 넓히면 `bridge().onRuntime`·`bridge().onSidecar` 구독이 걸린다. 그래서 `props.onX`만 잡는다.
- 그 밖의 변경: `package.json` lint 스크립트 한 줄, `eslint.config.js` 상수 3개(`NOTIFY_WRAPPER`·`NOTIFY_CALL`·`EFFECT_NOTIFY_MESSAGE`)와 selector 1개.

### 검증(임시 파일 `src/renderer/src/features/zzLintCase.tsx`에 한 경우씩 넣고 `pnpm lint` 전체 실행 → 삭제)

| 경우 | 내용 | pnpm lint EXIT | 잡은 규칙 | 스크립트 단독 EXIT |
|---|---|---|---|---|
| s1 | useApplyEffect 안 동기 setState | 1 | set-state-in-effect | 1 |
| s2 | if 블록 안 동기 setState | 1 | set-state-in-effect | 1 |
| s3 | 화살표 식 본문 `() => setX(v)` | 1 | set-state-in-effect | 1 |
| s4 | useReleaseEffect 안 동기 setState | 1 | set-state-in-effect | 1 |
| s5 | setState를 부르는 지역 함수(매 렌더 새로 만듦)를 콜백에서 호출 | 1 | exhaustive-deps(불안정 함수) | 1 |
| s6 | async 콜백, await 뒤 setState | 1 | exhaustive-deps(async 콜백) | 0 |
| ok1 | `load().then((v) => setX(v))` | 0 | — | 0 |
| ok2 | `void (async () => { await …; setX() })()` | 0 | — | 0 |
| ok3 | setTimeout 콜백·abort 리스너 안 setState | 0 | — | 0 |
| n1 | useApplyEffect 안 `onChange(v)` | 1 | no-restricted-syntax | — |
| n2 | if 안 `onChange?.(v)` | 1 | no-restricted-syntax | — |
| n3 | 화살표 식 본문 `() => onChange(v)` | 1 | no-restricted-syntax | — |
| n4 | useAbortableEffect 안 `onChange(v)` | 1 | no-restricted-syntax | — |
| n5 | `props.onChange(v)` | 1 | no-restricted-syntax | — |
| nok1 | `void onStart().then(…)` | 0 | — | — |
| nok2 | 리스너 안 `onChange` + useReleaseEffect 안 `onChange` | 0 | — | — |
| b2 | `const apply = useCallback(() => { setX(v) }, [v]); useApplyEffect(apply, [apply])` | 1 | set-state-in-effect | 1 |
| bypass-alias | `import { useApplyEffect as useSync }` 후 동기 setState | 0 | 못 잡음(보고만) | — |
| b3 | `const notify = useCallback(() => { onChange(v) }, …); useApplyEffect(notify, [notify])` | 0 | 못 잡음(보고만) | — |

- 임시 파일이 없는 상태의 `pnpm lint`는 EXIT=0이다(현재 코드 오탐 0). 임시 파일이 지워진 것도 확인했다(`ls` EXIT=1).

### 이름을 바꿔 피하는 형태(보고만)

- 별칭 import(`useApplyEffect as useSync`)
- 네임스페이스 import(`hooks.useApplyEffect`)나 다른 이름으로 다시 내보내기
  - 스크립트 정규식과 selector가 모두 호출 이름 그대로를 본다.
- 부모 알림을 이름 있는 함수로 만들어 넘기기(b3)
  - selector는 인라인 콜백만 본다.
  - 같은 형태라도 setState는 스크립트가 잡는다(b2).
- `props` 아닌 객체의 on* 메서드 호출(`obj.onX()`)

## 2. [LOW] SeekBar·Timeline·PanelSeparator 언마운트 정리 → useUnmount: 적용하지 않음(재생 비용 증가)

- 세 곳을 `useUnmount`로 바꿔 재 보고 되돌렸다(r7 전 사본과 `cmp` 같음).
- `useUnmount`는 `useLatestRef`(커밋마다 도는 layout effect)와 정리용 useEffect로 이루어져 있다. 그래서 재생 중 다시 그려지는 이 세 컴포넌트에서 위치 커밋마다 effect가 하나씩 는다.
- 측정(임시 테스트, 위치만 바뀌는 커밋 한 번당, 현재 → useUnmount 적용 시):
  - Timeline(재생 중): effect 2 → 3, AbortController 2 → 2
  - SeekBar: effect 1 → 2
  - PanelSeparator: effect 1 → 2
- 공통 원칙의 "재생 관련 코드는 렌더·구독이 늘지 않게"와 부딪쳐 멈추고 보고한다. 선택지:
  - (A) 지금대로 둔다(`useAbortableEffect((signal) => { signal.addEventListener('abort', …) }, [])`). 마운트 때 한 번만 돌아 위치 커밋 비용이 0이다.
  - (B) hooks/에 최신 ref 없이 마운트 때 받은 정리 함수를 언마운트 때 한 번 부르는 래퍼를 더한다. 세 곳 모두 ref를 거쳐 최신 값을 읽으므로 최신 ref가 필요 없다. 사용처가 셋이라 Rule of Three는 맞는다.
  - (C) 비용을 받아들이고 useUnmount로 바꾼다.

## 3. [LOW] 재생 중 커밋 비용

### Timeline.tsx:132·137 — 그대로 둠(정리가 필요)

- 두 effect 모두 위치가 바뀔 때마다 `requestAnimationFrame(() => setView(…))`를 예약한다. 다음 실행이나 언마운트 때 그 프레임을 취소한다(HEAD는 원시 useEffect의 `return () => cancelAnimationFrame(frame)`).
- 정리 없는 `useApplyEffect`로 바꾸면, 예약된 옛 프레임이 다음 위치 커밋 뒤에 실행돼 옛 위치로 화면을 옮기거나 언마운트 뒤에 setState를 부를 수 있다. 그래서 바꾸지 않았다.
- 커밋당 AbortController: r7 전 2 → r7 후 2(HEAD 0).
- 줄이려면 deps를 "따라갈 대상" 같은 파생 값으로 바꿔 화면 안 커밋에서는 다시 돌지 않게 하는 구조 변경이 필요하다. 동작 시점에 닿을 수 있어 이번에는 하지 않았다.

### useMixer.ts:172 `guideRun` — useMemo로 바꿈

- `JSON.stringify([...8개 값])`를 같은 8개 deps의 `useMemo`로 감쌌다(`useMemo` import 추가).
- 측정(임시 테스트, 위치만 바뀌는 커밋 3번): stringify 호출 r7 전 1·1·1 → r7 후 0·0·0. 값과 커밋 수는 같다. 믹서·editorFlow 테스트 127개 통과, 전체 테스트 통과.

## 4. [LOW] 테스트 파일에 새로 단 설명 주석 삭제

- HEAD에 없던 주석 줄(새 파일은 전부)을 스크립트로 뽑아 모두 지웠다. 다시 뽑으면 0줄이다.
  - editorContainerFlow 3
  - editorFlow 10
  - makeFlow 1
  - songDetailLifecycle 2
  - startScreen 2
  - tastePanel 1(JSDoc)
  - editorCommitCost 3
  - editorNotify 1
  - sidecarContext 1
  - sidecarMock 4(JSDoc 블록)
- 지운 주석의 뜻이 테스트 이름에 없던 곳은 이름에 넣었다.
  - editorContainerFlow: "…닫을 수 없게 바꾸고, 내려가면 다시 열 때 만들기 창을 강제하도록 적어 둔다"
  - editorFlow:
    - ".booth 저장 직전 …기다리되 다시 그리기는 기다리지 않고, 실패하면 안내한다"
    - "반영 안 된 편집(제목·박스 불투명도·하위 입력란·타이밍·실행 취소·모두 되돌리기·가사 편집 창)이 바뀌는 그 핸들러에서…"
  - makeFlow: "…완료까지 진행을 유지하며, 완료돼도 모달이 스스로 끝내지 않는다"
  - songDetailLifecycle: "…onSong으로 알리고 다시 그리기 전에도 current로 읽히며, 언마운트 뒤 늦게 온 응답·setSong은 알리지 않는다"
  - startScreen: "…편집기로 바뀌며, 첫 만들기 전에 내려가면 다시 열 때 만들기 창을 강제한다"
  - editorNotify: "건넨 통로는 지금의 곡 길이를 읽고, 편집기가 내려가면 등록을 푼다"
- 단언은 바꾸지 않았다. eslint.config.js의 도구 제약 주석은 그대로 두었다.

## 5. [LOW] 테스트 보강

| 테스트 | 위치 | mutation | 결과 |
|---|---|---|---|
| `useApplyEffect: deps가 바뀔 때만 그 렌더의 apply를 부르고, 반환값을 정리로 쓰지 않는다` | tests/hooks.test.tsx | `useEffect(() => apply() …, deps)`(반환값을 정리로) | EXIT=1, 이 테스트만 실패, restored |
| 같은 테스트 | tests/hooks.test.tsx | deps 제거 `useEffect(() => { apply() })` | EXIT=1, 이 테스트만 실패, restored |
| `열기를 시작한 직후(다시 그리기 전) 온 새로 만들기는 무시하고 그 열기만 연다` | tests/startFlow.test.tsx(대기열 describe) | App `create()`의 `opener.busy()` 제거 | EXIT=1, 이 테스트만 실패(86개 중 1), restored |
| `편집기 컨테이너에서 입력란 쓰기 응답이 곡 상세(setSong)에 들어간 그 자리에서, 다시 그리기 전에 묻는 떠나기 마지막 단계가 .booth 저장 손잡이로 새 dirty를 본다` | tests/editorFlow.test.tsx | projectSave `song: current ?? (() => song)` → `song: () => song` | EXIT=1, 이 테스트만 실패(받은 값 dirty false·제목 "곡"), restored |
| 같은 테스트 | tests/editorFlow.test.tsx | EditorContainer가 `useProjectSave`에 `session.current`를 넘기지 않음 | EXIT=1, 이 테스트만 실패, restored |

- App 테스트 흐름:
  - `open-path` 명령 직후, 다시 그리기 전에 `new` 명령을 보낸다.
  - 이때 렌더 값 `busy`는 아직 false라 `leaveThen(create)`까지 간다. `create()`의 `opener.busy()`가 막는다.
  - `createProject`가 불리지 않았고, 연 파일만 열렸는지 단언한다.
  - 참고로 `busyNow()`의 `opener.busy()`를 지우는 mutation은 기존 테스트 6개가 이미 잡는다(EXIT=1). `create()` 쪽은 이번 테스트 전에는 잡는 테스트가 없었다.
- EditorScreen 통합 테스트: 기존 하네스로 됐다.
  - 하네스를 세 겹 쌓는다.
    - 실제 `EditorContainer`: 실제 `useSongController`·`useProjectSave`, `getSong`은 목
    - `EditorContent`
    - `EditorScreen`
  - 제목 입력란에 쓰고 `guards.confirm(last)`를 시작한다(blur → `updateSong`).
  - 쓰기 응답을 돌려준 뒤 컨테이너를 다시 그리지 않는다. 그 상태에서 마지막 단계가 `registerProject`로 받은 손잡이의 `status()`를 읽는다. App의 `confirmProjectLeave`가 읽는 값이 이것이다.
  - 그 값이 `{ path, title: '새 제목', dirty: true }`인지 단언한다.
  - App의 `confirmProjectLeave` 본문(그 값으로 저장 질문을 띄움)은 거치지 않는다. 그 부분은 startFlow T3 테스트가 다룬다.
- 새 테스트에는 주석이 없다.

## 6. 손대지 않은 것

- 기존 주석 불일치(T5), StartScreen 마운트 `notifyGate('loading')`, useModelInstalls settle 경로, 엔진 실패 저장소는 그대로 두었다.
- 범위 밖 수정이 필요한 곳은 없었다. 2번은 지시대로 바꾸면 재생 비용이 늘어 적용하지 않고 선택지를 적었다.

## 바뀐 파일(r7 전 사본 대비)

- src: `src/renderer/src/features/editor/useMixer.ts`
- 설정·스크립트: `eslint.config.js`, `package.json`, `scripts/lint-effect-wrappers.mjs`(새 파일)
- tests: editorCommitCost, editorContainerFlow, editorFlow, editorNotify, hooks, makeFlow, sidecarContext, sidecarMock, songDetailLifecycle, startFlow, startScreen, tastePanel
- 임시 파일(`tests/zzCost.test.tsx`, `tests/zzGuideRun.test.tsx`, `src/renderer/src/features/zzLintCase.tsx`)은 모두 지웠다.

## 동작 변화

없음.
