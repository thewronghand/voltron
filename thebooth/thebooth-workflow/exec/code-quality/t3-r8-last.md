# T3 r8 보고

브랜치 `chore/code-quality`, 커밋 없음. 작업 전 사본: `/private/tmp/claude-501/s/607838152618/scratchpad/r8-before/`(src·tests·scripts·eslint.config.js·package.json). hooks/ 파일은 고치지 않았다. 2번(useUnmount 전환)은 메인 결정대로 (A) 현행 유지다. 이번 라운드에는 손대지 않았다.

## 요약

- typecheck EXIT=0, lint EXIT=0, test EXIT=0(78 파일, 870 테스트. r7은 869, 이번에 1개 추가). 로그 `/tmp/claude-501/t3-test.log`.
- baseline(`node scripts/quality-baseline.mjs --detail`, EXIT=0): r7 결과와 한 줄도 다르지 않다(diff 없음). effects 12곳 모두 hooks/ 안, eslintDisable 0, timers 31, lineComments 289.
- hooks/ 밖 원시 effect grep 0줄(grep EXIT=1).
- 가드 검사 범위: 21개 파일의 래퍼 호출 73곳. 탐침 73곳이 모두 걸린다(r7 가드는 hooks/를 통째로 건너뛰었고, ModelsProvider 1곳을 조용히 놓쳤다).
- `pnpm lint` 전체 시간(3회): 전 7.48·6.99·6.53초 → 후 9.76·10.45·9.24초. 가드 스크립트만 보면 전 2.33·2.40·2.40초 → 후 5.06·5.23·4.64초.
- 바뀐 파일(r8 전 사본 대비):
  - `scripts/lint-effect-wrappers.mjs`
  - `src/renderer/src/lib/modelsContext.tsx`
  - `src/renderer/src/features/start/StartScreen.tsx`
  - `tests/folderSettings.test.tsx`
  - `tests/startFlow.test.tsx`
  - `tests/modelsContext.test.tsx`
  - eslint.config.js·package.json은 r8 전과 같다(cmp).
- 임시 파일(fixture·`scripts/zzOld.mjs`·카운트용 사본)은 모두 지웠다. git status에서 r8 전에 없던 파일이 남지 않은 것을 확인했다.
- 동작 변화: 맨 아래 "동작 변화"에 적었다(StartScreen 마운트 알림 1건, 사용자에게 보이는 변화는 없음).

## 1. [M1] root 경로

- `const root = fileURLToPath(new URL('..', import.meta.url))`로 바꿨다.
- 확인 방법: `/private/tmp/claude-501/s/607838152618/scratchpad/r8 공백 경로/app`에 src·scripts·package.json을 복사하고 node_modules는 원본에 심볼릭 링크로 붙였다.
- 결과:
  - 새 가드 EXIT=0
  - r8 전 가드 EXIT=1(`ENOENT … scandir '…/r8%20%EA%B3%B5%EB%B0%B1%20%EA%B2%BD%EB%A1%9C/app/src/renderer/src'`)

## 2. [M4] 검사 제외 범위

- 건너뛰는 파일은 래퍼 정의 3개(`hooks/useAbortableEffect.ts`·`useApplyEffect.ts`·`useReleaseEffect.ts`)뿐이다. hooks/ 안 다른 파일도 검사한다.
- 지금 hooks/ 안 다른 파일에는 래퍼 사용이 없다.
- fixture: `hooks/zzLintHook.ts`에 래퍼 안 동기 setState를 넣었다. 새 가드는 EXIT=1이고, r7 가드는 EXIT=0이다.

## 3. [M2] 자가 점검과 ModelsProvider

### 자가 점검

- 래퍼를 부르는 파일마다 lint를 2번 돌린다.
  - ① 실제 검사: 래퍼 호출만 useEffect로 바꾼 사본.
  - ② 탐침 검사: 아래처럼 탐침을 모두 넣은 사본 하나.
    - 래퍼를 부르는 함수(컴포넌트·훅) 본문 첫머리에 `const [__probeValue, __probeSet] = __useProbeState(0);`를 넣는다. 함수마다 한 번이다.
    - 각 래퍼 콜백 본문 첫머리에 `__probeSet(1);`을 넣는다.
- ②에서 콜백 줄마다 set-state-in-effect가 났는지 줄로 대조한다. 안 난 호출은 `파일:줄 검사 불가(컴파일러 분석 중단) 래퍼이름`으로 찍고 실패한다.
  - 넣는 글은 줄바꿈이 없어 줄 번호가 원본과 같다.
  - 예외 목록은 두지 않았다.
- 콜백 형태별 탐침 위치:
  - 블록 본문: `{` 바로 뒤.
  - 화살표 식 본문(`() => x`, `() => ({…})`): `=>` 뒤를 `{ __probeSet(1); return … }`로 감싼다.
  - 참조로 넘긴 콜백(`useApplyEffect(notifyUnsaved, …)`, 지금 EditorScreen:639 한 곳): `() => { __probeSet(1); (notifyUnsaved)() }`로 감싼다. 이 경우 탐침은 호출 위치가 분석되는지만 확인하고, 참조된 함수 본문 안은 확인하지 않는다.
- 왜 두 번 돌리나:
  - 시험해 보니 규칙은 effect 하나에서 첫 setState만 알린다(한 effect에 setState 3개 → 1건).
  - 그래서 탐침을 넣은 사본 하나로 실제 위반까지 같이 보면, 탐침이 실제 위반을 가린다.
  - 그래서 파일당 2회가 최소다. lint 시간은 요약의 수치만큼 늘었다(가드 약 +2.5초).
  - 시간을 줄이는 방법도 있다. 탐침을 콜백 안이 아니라 래퍼 호출 옆의 별도 `useEffect(() => { __probeSet(1) }, [])`로 넣으면 1회로 된다. 다만 지시(콜백 본문 첫 줄)와 달라 쓰지 않았다.
- 스크립트 맨 위 주석 4줄: r7의 2줄에 새 2줄을 더했다. 새 2줄은 도구 제약 설명이다(분석 포기 시 0건, 규칙이 첫 setState만 알림).

### ModelsProvider(modelsContext.tsx)가 분석되게 고침

- 원인: 모든 react-hooks 규칙을 켜고 돌린 메시지는 다음과 같다.
  - `Identifier <unknown> error$282 is referenced as a context variable, but was previously referenced as a local variable`
  - 위치는 76:173이다. catch 매개변수 `error`를 setState 갱신 함수(중첩 화살표) 안에서 읽는다.
- 고친 것: `const message = errorMessage(error, '모델 목록을 불러올 수 없습니다.')`를 setState 앞으로 빼고, 갱신 함수에서는 `error: message`를 쓴다.
  - `errorMessage`는 `error instanceof ApiError || error instanceof NetworkError ? error.message : fallback`인 순수 함수다. 계산 시점만 갱신 함수 안에서 바로 앞으로 옮겨졌고 값은 같다.
- 고친 뒤:
  - 모든 react-hooks 규칙에서 이 파일의 메시지가 0건이다.
  - 가드 탐침 73/73이 걸린다.
  - 기존 테스트가 통과한다.
- 이 실패 경로를 보는 테스트가 없어서 하나 더했다. `tests/modelsContext.test.tsx`의 `목록 읽기가 실패하면 이전 목록은 남기고 오류 문구를 둔다(처리 엔진 오류는 그 메시지, 그 밖은 기본 문구)`다.
  - r8 전 modelsContext.tsx로 돌려도 통과한다(7/7). 고친 전후 동작이 같다.
  - mutation `error: 'x'`이면 이 테스트만 실패한다(EXIT=1, restored).
  - 고치기 전 상태로 가드를 돌리면 `src/renderer/src/lib/modelsContext.tsx:84 검사 불가(컴파일러 분석 중단) useAbortableEffect`, EXIT=1이다.

## 4. [M3]

### StartScreen 마운트 `notifyGate.current?.('loading')` — 지웠다

App 쪽을 따라가 확인했다.

- **StartScreen이 마운트될 때 App의 `reportedGateRef`는 언제나 이미 'loading'이다.**
  - 초기값이 'loading'이다.
  - StartScreen이 사라질 때 abort 리스너가 'loading'을 알린다.
  - `onFolderSetupChange`를 부르는 곳은 StartScreen뿐이고, 마운트 전 판정 결과 알림은 `lifetime`으로 막힌다.
- **그래서 `changeFolderGate('loading')`은 아무것도 바꾸지 않는다.**
  1. `reportedGateRef`에 같은 값을 넣는다.
  2. `setReportedGate('loading')`도 같은 값이다. 상태와 ref는 이 함수에서만 같이 바뀐다.
  3. 안내 분기는 `gateNow() === 'setup'`이어야 하는데 보고값이 'loading'이라 닿지 않는다.
  4. `drain()`은 `gateNow()`가 'loading'이라 바로 돌아온다. 그 순간 apiRef가 비었으면 `!target`으로 돌아온다.
- **편집기가 열린 경우도 같다.** StartScreen 커밋과 그 effect 사이에 열기가 끝나 편집기가 열린 경우(gate false)에는 drain이 진행될 수 있다. 하지만 그 열기·만들기의 `finally`에서 같은 상태로 drain이 이미 불린다. 그래서 큐가 달리 꺼내지지 않는다.
- **테스트로도 확인했다.** 호출을 지우고 전체 테스트를 돌렸다.
  - App+실제 StartScreen(folderGate)과 startFlow는 모두 통과했다.
  - 실패한 것은 StartScreen의 알림 순서 자체를 단언하는 HEAD 테스트 1개뿐이었다(868/869).
  - startFlow의 가짜 StartScreen에서 마운트 'loading'을 빼도 startFlow·folderGate 101개가 통과했다.
- **바꾼 것:**
  - StartScreen.tsx: 마운트 effect에서 그 한 줄만 지웠다. 언마운트 abort 리스너의 'loading' 알림은 그대로 두었다.
  - `tests/folderSettings.test.tsx`(HEAD 테스트):
    - 이름: `시작 화면은 마운트 때는 알리지 않고 읽은 폴더 단계만 알리며, 사라지면 loading을 알린 뒤 늦게 온 저장으로는 알리지 않는다`
    - 단언 두 곳: `[['loading'], ['setup']]` → `[['setup']]`
    - mutation으로 호출을 되살리면 이 테스트만 실패한다(EXIT=1, restored).
  - `tests/startFlow.test.tsx`: 가짜 StartScreen이 실제처럼 마운트 'loading'을 보내지 않게 했다. 그 설명 주석(HEAD)에서 "마운트 직후 'loading'(설정 읽는 중) →"를 지워 코드와 맞췄다. 새 주석은 아니다.

### ref에 담은 함수 직접 호출(`x.current(…)`·`x.current?.(…)`) — 넣지 않았다(현재 코드 오탐 2곳)

- `NOTIFY_CALL`에 `[callee.property.name='current']`를 더해 돌려 보니 `npx eslint .`가 EXIT=1이었다. 걸린 곳은 둘 다 자막 프레임을 그리는 외부 동기화로, 부모 알림이 아니다.
  - `src/renderer/src/features/editor/Monitor.tsx:142`: useAbortableEffect. 멈춘 상태에서 `drawRef.current()`로 한 번 그린다.
  - `src/renderer/src/features/editor/Monitor.tsx:155`: useApplyEffect. 멈춘 상태의 탐색·트랙 교체 뒤 `drawRef.current()`로 그린다.
- 지시대로 규칙에 넣지 않았다. eslint.config.js는 r8 전과 같다(cmp).
- fixture `useApplyEffect(() => { notify.current(value) }, …)`는 그래서 pnpm lint EXIT=0이다(아래 표 g5).
- `x.current.method()`·`x.current?.method()` 형태는 원래 대상이 아니다(ok5 EXIT=0).
- 보고만 하는 한계(이름 기반 규칙): 참조로 넘긴 콜백(`useApplyEffect(notify, [notify])`), 이름 바꾼 구조분해(`{ onChange: report }` 뒤 `report(v)`), ref에 담은 함수 호출. 별칭·네임스페이스 import도 r7 보고와 같다.

## 가드 fixture (각각 임시 파일로 넣고 `pnpm lint` 전체 실행 → 삭제)

임시 파일 위치: `src/renderer/src/features/zzLintCase.tsx`, hooks 경우는 `src/renderer/src/hooks/zzLintHook.ts`. "r7 가드"는 r8 전 스크립트를 같은 폴더에 임시로 두고 돌린 값이다.

| 경우 | 내용 | pnpm lint EXIT | 잡은 것 | 새 가드 단독 | r7 가드 |
|---|---|---|---|---|---|
| g1 | useApplyEffect 안 동기 setState | 1 | set-state-in-effect | 1 | 1 |
| g2 | if 블록 안 동기 setState | 1 | set-state-in-effect | 1 | 1 |
| g3 | useReleaseEffect 화살표 식 본문 `() => setCount(0)` | 1 | set-state-in-effect | 1 | 1 |
| hook-g4 | hooks/ 안 다른 훅의 useApplyEffect 동기 setState | 1 | set-state-in-effect | 1 | 0 |
| g5 | `notify.current(value)`(ref 함수 직접 호출) | 0 | 규칙에 넣지 않음(위 오탐 2곳) | 0 | 0 |
| ok1 | `load().then((v) => setCount(v))` | 0 | — | 0 | 0 |
| ok2 | `void (async () => { await load(); setCount() })()` | 0 | — | 0 | 0 |
| ok3 | resize 리스너·abort 리스너 안 setState | 0 | — | 0 | 0 |
| ok4 | setTimeout 콜백 안 setState | 0 | — | 0 | 0 |
| ok5 | `player.current?.stop()` | 0 | — | 0 | 0 |
| bail1 | catch 매개변수를 setState 갱신 함수 안에서 읽어 분석 중단 + 래퍼 안 동기 setState | 1 | 검사 불가(12줄) | 1 | 0 |

- bail1에서 r7 가드는 실제 동기 setState를 놓치고 EXIT=0이다. 새 가드는 `zzLintCase.tsx:12 검사 불가(컴파일러 분석 중단) useApplyEffect`로 실패한다.
- 끝난 뒤 임시 파일 3개가 없는지 `ls`로, r8 전에 없던 파일이 없는지 git status로 확인했다.

## mutation (모두 되돌린 뒤 cmp 같음)

- StartScreen 마운트 알림을 되살림 → folderSettings 새 이름 테스트만 실패, EXIT=1.
- modelsContext `error: message` → `'x'` → modelsContext 새 테스트만 실패, EXIT=1.
- startFlow 가짜에서 마운트 'loading'을 뺌(바꾸기 전 확인용) → EXIT=0, 101 통과.

## 동작 변화

- **StartScreen이 마운트될 때 `onFolderSetupChange('loading')`을 부르지 않는다.**
  - 전: 마운트 때 'loading' → 읽은 뒤 판정 결과.
  - 후: 읽은 뒤 판정 결과만.
  - 언마운트 때 'loading'은 그대로다.
  - App에서는 위 4번 분석대로 상태·안내·대기열 처리가 바뀌지 않는다. 사용자에게 보이는 변화는 없다.
  - 같은 값 setState로 생기던 App 렌더가 없어질 수는 있다. 같은 값이라 커밋되는 변화는 없다.
  - StartScreen 단독 알림 순서를 단언하던 HEAD 테스트(folderSettings)의 기대값을 바꿨다.
- modelsContext: 실패 오류 문구를 만드는 시점이 갱신 함수 안에서 바로 앞으로 옮겨졌다. 값은 같다(새 테스트가 r8 전·후 모두 통과).
- 그 밖: 없음(lint 가드만 바뀜).
