# T4 r4 보고

브랜치 `chore/code-quality`, 커밋하지 않았다. r3 워킹트리 위에서 이어서 작업했다.

r4에서 바뀐 파일은 둘이다. `src/renderer/src/lib/scheduler.ts`는 r3 그대로다(cmp 같음). 제품 코드는 손대지 않았다.

- `tests/scheduler.test.ts`
- `eslint.config.js`

## 요약

| 검증 | 결과 |
|---|---|
| typecheck | EXIT=0 |
| lint | EXIT=0 (8초) |
| test | EXIT=0 (79 파일 901 테스트, r3와 같은 수) |
| baseline | EXIT=0 (r3와 같은 수치) |

- 변이 20종이 모두 EXIT=1로 실패했다. 리뷰가 짚은 4종과 r3의 16종이다. 변이마다 원복했고 cmp가 같았다.
- 동작 변화는 없다. 제품 코드를 바꾸지 않았다.

## 1. [MEDIUM] rAF 스텁의 id 공간 분리

### 재현

r3 테스트에서 리뷰가 짚은 변이 4종이 모두 살아남았다. 4종 모두 EXIT=0, 29 passed였다.

| 변이 | 내용 |
|---|---|
| nextFrame-clear | nextFrame stop의 `window.cancelAnimationFrame(frame)`을 `clearTimeout(frame)`으로 |
| nextFrame-setTimeout | nextFrame의 `window.requestAnimationFrame(…)`을 `setTimeout(…, 16)`으로 |
| frameLoop-visibility-clear | frameLoop visibility 핸들러의 취소를 `clearTimeout(frame)`으로 |
| frameLoop-stop-clear | frameLoop stop의 취소를 `clearTimeout(frame)`으로 |

### 수정 (`tests/scheduler.test.ts`)

window 스텁의 rAF에 전용 id 공간을 두었다.

- `requestAnimationFrame`
  - 10_000부터 id를 하나씩 매긴다.
  - id에 가짜 setTimeout(16ms) 핸들을 짝지어 `frames.pending` Map에 넣는다.
  - 프레임이 실행되면 Map에서 지운다.
- `cancelAnimationFrame(id)`: Map에서 id를 찾아 그 핸들만 clearTimeout하고 지운다. 모르는 id면 아무 일도 하지 않는다.
- `beforeEach`에서 id 시작값과 Map을 초기화한다.

결과적으로 rAF id를 `clearTimeout`에 넘겨도 프레임은 취소되지 않고, setTimeout 핸들을 `cancelAnimationFrame`에 넘겨도 취소되지 않는다. 실제 브라우저처럼 id 공간이 갈린다.

nextFrame 테스트("다음 프레임에 한 번 부르고, 부른 뒤에는 signal에서 abort 리스너를 뗀다")에는 rAF 요청 횟수 단언 2개를 더했다.

- `nextFrame` 호출 직후 `frames.requested`가 1이다.
- 끝까지 진행한 뒤에도 1이다.

기존 단언은 바꾸지 않았다.

### 변이 결과

전체 변이 결과다. 변이마다 `scheduler.ts`를 r3 원본으로 되돌렸고 cmp가 같았다.

| 변이 | EXIT | 실패 수 | 잡은 테스트 |
|---|---|---|---|
| **nextFrame-clear** | 1 | 3 | nextFrame 계약 2·3·6 (첫 호출 전 abort·stop, signal 없이 stop) |
| **nextFrame-setTimeout** | 1 | 4 | nextFrame 계약 2·3·6 + nextFrame 테스트(rAF 요청 0) |
| **frameLoop-visibility-clear** | 1 | 1 | frameLoop 보임·숨김 테스트 (숨긴 뒤 대기 중이던 프레임이 한 번 더 돈다) |
| **frameLoop-stop-clear** | 1 | 4 | frameLoop 계약 2·3·6 + 보임·숨김 테스트 |
| timeout-start | 1 | 1 | 계약 1 |
| timeout-remove | 1 | 5 | 계약 2~5 + 지연 뒤 리스너 해제 |
| timeout-fired | 1 | 1 | 지연 뒤 리스너 해제 |
| timeout-clear | 1 | 3 | 계약 2·3·6 |
| interval-start | 1 | 1 | 계약 1 |
| interval-remove | 1 | 4 | 계약 2~5 |
| interval-clear | 1 | 6 | 계약 2~6 + 주기 |
| nextFrame-start | 1 | 1 | 계약 1 |
| nextFrame-remove | 1 | 5 | 계약 2~5 + 발화 뒤 리스너 해제 |
| nextFrame-fired | 1 | 1 | 발화 뒤 리스너 해제 |
| nextFrame-cancel | 1 | 3 | 계약 2·3·6 |
| frameLoop-start | 1 | 1 | 계약 1 |
| frameLoop-remove | 1 | 4 | 계약 2~5 |
| frameLoop-stopped | 1 | 2 | 계약 4·5 |
| frameLoop-visibility | 1 | 6 | 계약 2~6 + 보임·숨김 |
| frameLoop-cancel | 1 | 4 | 계약 2·3·6 + 보임·숨김 |

계약 번호의 뜻은 다음과 같다.

1. 이미 abort된 signal
2. 첫 호출 전 abort
3. 첫 호출 전 stop
4. 콜백 안 abort
5. 콜백 안 stop
6. signal 없이 stop

## 2. [LOW] `top`·`parent`·`frames` 추가

### 변경

`TIMER_OBJECTS`를 `['window', 'globalThis', 'self', 'top', 'parent', 'frames']`로 바꿨다(한 줄). 다음 두 규칙이 이 상수에서 만들어지므로 함께 반영된다.

- `TIMER_PROPERTIES` (no-restricted-properties, 6 × 9 = 54항목)
- `TIMER_SYNTAX` 사슬 selector 2개 (no-restricted-syntax)

### 오탐

현재 코드에서 오탐은 0건이다.

- 렌더러를 grep했다. 대상은 `top|parent|frames` 바로 뒤의 타이머 접근과, 이 이름에서 구조분해하는 줄이다. 결과는 0줄이었다(grep EXIT=1).
- 바꾼 뒤 `npx eslint --max-warnings 0 src/renderer`는 EXIT=0이었다.

### fixture

SeekBar.tsx 끝에 임시로 넣고 `pnpm lint`를 돌렸다. EXIT=1이었고, 되돌린 뒤 cmp가 같았다.

| fixture | 결과 |
|---|---|
| `top.setTimeout(…)` | no-restricted-properties |
| `parent.requestAnimationFrame(…)` | no-restricted-properties |
| `frames.queueMicrotask(…)` | no-restricted-properties |
| `globalThis.top.setInterval(…)` | no-restricted-syntax |
| `window.parent?.clearTimeout(0)` | no-restricted-syntax |
| `const { requestIdleCallback: idle } = window.frames` | no-restricted-syntax |
| `const { cancelIdleCallback } = parent` | no-restricted-properties |
| `const { window: { setTimeout: nested } } = globalThis` | 잡히지 않음 (중첩 구조분해, 지시대로 한계로 둔다) |

`lib/scheduler.ts`에 `top.setTimeout`·`globalThis.parent.requestAnimationFrame`을 넣으면 EXIT=0이다(예외 파일). 되돌린 뒤 cmp가 같았다.

### `eslint --print-config` 최종

severity는 전부 2다. 사슬 selector 2개의 접두 정규식은 모두 `window|globalThis|self|top|parent|frames`다.

| 파일 | imports | properties | globals | syntax |
|---|---|---|---|---|
| 렌더러 일반(SeekBar.tsx) | patterns 4, paths 1 | 57 (타이머 54, 접두 6종) | 9 | 11 (타이머 2) |
| hooks/useInterval.ts | patterns 4, paths 0 | 54 (타이머 54) | 9 | 11 (타이머 2) |
| lib/scheduler.ts | patterns 4, paths 1 | 3 (타이머 0) | 0 | 9 (타이머 0) |
| lib/bridge.ts | patterns 4, paths 1 | 57 (타이머 54) | 9 | 8 (타이머 2) |

### 알려진 한계

- 중첩 구조분해(이번 r4에서 추가)
- 사슬 안의 계산 접근(`globalThis.window['setTimeout']`, `globalThis['window'].setTimeout`)
- `document.defaultView.`
- 별칭 변수

## 검증 EXIT (app 폴더)

로그는 `/private/tmp/claude-501/s/607838152618/scratchpad/t4r4/`에 있다.

```
pnpm typecheck  → EXIT=0
pnpm lint       → EXIT=0 (8s)
pnpm test       → EXIT=0 (Test Files 79 passed, Tests 901 passed)
node scripts/quality-baseline.mjs --detail → EXIT=0
  effects 12, eslintDisable 0, timers 11 (scheduler.ts 6, main 5), lineComments 288,
  blockCommentLines 701, bridgeAccess 1, rendererTimers 6, crossImports 0
```

git status는 ` M` 16개와 `??` 2개(`lib/scheduler.ts`, `tests/scheduler.test.ts`)로, r3와 같은 목록이다. 임시 fixture는 남지 않았다.

## 손대지 않은 것 (r2·r3와 같음)

- `Monitor.tsx:141` `|| document.hidden`: 숨은 상태에서 재생을 시작하면 자막 그리기 루프가 살아나지 않는다. 후속 후보로 둔다.
- 다음 둘은 이미 수용된 항목이다.
  - Timeline 끌기 중 렌더 1 → 2
  - Monitor visibilitychange 리스너 1 → 2
