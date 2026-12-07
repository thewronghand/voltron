# T4 r5 보고 (테스트만)

- 브랜치 `chore/code-quality`. 커밋하지 않았다.
- 바꾼 파일은 `tests/scheduler.test.ts` 하나다.
- `src/renderer/src/lib/scheduler.ts`와 `eslint.config.js`는 r4 그대로다.
  - `scheduler.ts`는 r4 사본과 cmp가 같다.
  - `eslint.config.js`는 r4에서 바꾼 상태 그대로이고, 이번에 손대지 않았다.
- 제품 코드에 변화가 없으므로 동작도 바뀌지 않았다.

## 요약

| 검증 | 결과 |
|---|---|
| typecheck | EXIT=0 |
| lint | EXIT=0 (9초) |
| test | EXIT=0, 79 파일 902 테스트 (r4보다 1개 많음: 1개 삭제·2개 추가) |
| baseline | EXIT=0, r4와 같은 수치 |

- K1 변이는 r4 테스트에서 EXIT=0으로 살아남았고, r5 테스트에서는 EXIT=1로 실패한다.
- 기존 변이 20종도 r5 테스트로 다시 돌렸다. 20종 모두 EXIT=1이고, 실패 수는 r4와 같다.
- 변이마다 원래 코드로 되돌린 뒤 cmp로 같은지 확인했다.

## 1. [MEDIUM] frameLoop 숨김 테스트 고정

### K1 변이

frameLoop가 시작할 때 `document.hidden`을 한 번만 읽어 두고, 다음 프레임을 요청할지 정하는 조건(run 안)에 그 값을 쓰게 바꾼 변이다.

```diff
-  const run = () => { tick(); if (!stopped && !document.hidden) frame = window.requestAnimationFrame(run) }
+  const hiddenAtStart = document.hidden
+  const run = () => { tick(); if (!stopped && !hiddenAtStart) frame = window.requestAnimationFrame(run) }
```

- 재현: r4 테스트 파일로 돌리면 EXIT=0, 29 passed. K1이 살아남는 것을 확인했다.

### 테스트 변경 (`describe('frameLoop')`)

**삭제한 테스트**: "숨은 채 시작하면 프레임을 요청하지 않고, 프레임 중에 숨으면 그 프레임까지 부른 뒤 다음을 요청하지 않는다"

- 삭제 이유:
  - tick이 호출될 때마다 `hidden = true`를 켠다.
  - 그래서 "보이게 된 뒤 루프가 첫 프레임만 돌고 죽는 경우"와 "프레임 중에 숨어서 멈춘 경우"를 구별하지 못한다.
  - 이 테스트가 확인하던 두 가지는 아래 (a)와 (b)가 각각 맡는다. 남겨 두면 중복이다.

**(a) 추가**: "숨은 채 시작하면 프레임을 요청하지 않고, 보이게 되면 프레임마다 이어 부른다"

1. 숨은 채로 시작하고 100ms 진행한다. tick 0회, rAF 요청 0회.
2. `hidden = false`로 바꾸고 visibilitychange를 발생시킨 뒤 48ms 진행한다. tick 3회.

**(b) 추가**: "보이는 채 시작해 프레임 중에 숨으면 그 프레임까지 부른 뒤 다음을 요청하지 않는다"

1. 보이는 채로 시작한다. 두 번째 tick 안에서 `hidden = true`로 바꾸되 visibilitychange는 발생시키지 않는다.
2. 100ms 진행한다. tick 2회, rAF 요청 2회.

### 결과

| 대상 | EXIT | 결과 |
|---|---|---|
| 원래 코드 + r5 테스트 | 0 | 30 passed |
| K1 + r5 테스트 | 1 | 2 failed / 28 passed. 되돌린 뒤 cmp 같음 |

K1에서 실패한 두 테스트:

- (a): 3회를 기대했는데 1회였다. 보이게 된 뒤 첫 프레임만 돌고 루프가 멈췄다.
- (b): 2회를 기대했는데 6회였다. 숨긴 뒤에도 루프가 계속 돌았다.

기존 변이 20종 재실행. 모두 EXIT=1이고, 실패 수는 r4 표와 같다.

| 묶음 | 변이 (실패 수) |
|---|---|
| r4에서 추가한 4종 | nextFrame-clear 3, nextFrame-setTimeout 4, frameLoop-visibility-clear 1, frameLoop-stop-clear 4 |
| timeout | start 1, remove 5, fired 1, clear 3 |
| interval | start 1, remove 4, clear 6 |
| nextFrame | start 1, remove 5, fired 1, cancel 3 |
| frameLoop | start 1, remove 4, stopped 2, visibility 6, cancel 4 |

## 2. 손대지 않은 것 (지시서대로 알려진 한계로 받아들임)

- 형태상 잡히지 않는 것:
  - TS `!`·`as`·`satisfies`로 감싼 접두·사슬 형태
  - 할당식이나 매개변수 기본값 안의 사슬 구조분해
- tick이 throw하면 리스너가 남는다. 계약 밖이다.
- 테스트가 `window.` 접두에 기대는 부분. 규약이다.
- `Monitor.tsx:141` `|| document.hidden`: 후속 후보로 남겨 두었다(r2~r4와 같음).

## 검증 EXIT (app 폴더)

로그는 `/private/tmp/claude-501/s/607838152618/scratchpad/t4r5/`에 있다.

```
pnpm typecheck  → EXIT=0
pnpm lint       → EXIT=0 (9s)
pnpm test       → EXIT=0 (Test Files 79 passed, Tests 902 passed)
node scripts/quality-baseline.mjs --detail → EXIT=0
```

baseline 수치:

| 항목 | 값 |
|---|---|
| effects | 12 |
| eslintDisable | 0 |
| timers | 11 (scheduler.ts 6, main 5) |
| lineComments | 288 |
| blockCommentLines | 701 |
| bridgeAccess | 1 |
| rendererTimers | 6 |
| crossImports | 0 |

git status: ` M` 16개, `??` 2개(`lib/scheduler.ts`, `tests/scheduler.test.ts`). r4와 같은 목록이다. 임시 파일은 남지 않았다.

## 추가 (리뷰 5회차 LOW 1건 반영)

### 왜 바꿨나

리뷰 의도는 "어느 경로로 숨든 다시 보이면 재개"를 테스트가 보장하는 것이다.

### 바꾼 것

`tests/scheduler.test.ts`의 "보이는 채 시작해 프레임 중에 숨으면 그 프레임까지 부른 뒤 다음을 요청하지 않는다" 테스트에 3줄을 더했다. 위치는 `frames.requested` 단언 바로 뒤다.

```ts
hidden = false; visibility?.()
vi.advanceTimersByTime(32)
expect(tick).toHaveBeenCalledTimes(4)
```

- 테스트 제목은 그대로 두었다. 지시가 3줄 추가뿐이었다.
- 다른 테스트와 제품 코드는 손대지 않았다. `scheduler.ts`는 r4 사본과 cmp가 같다.

### M10 변이

run이 숨김을 보면 `stop()`으로 루프를 영구 종료하게 바꾼 변이다.

```diff
-  const run = () => { tick(); if (!stopped && !document.hidden) frame = window.requestAnimationFrame(run) }
+  const run = () => { tick(); if (document.hidden) { stop(); return } if (!stopped) frame = window.requestAnimationFrame(run) }
```

| 실행 | 결과 |
|---|---|
| 원본 코드 + 추가한 테스트 | EXIT=0, 30 passed |
| M10 + 추가한 테스트 | EXIT=1, 1 failed / 29 passed |
| M10 + 추가 전 테스트 | EXIT=0, 30 passed |

- M10에서 실패한 테스트는 위 테스트 하나다. tick이 4회 불려야 하는데 2회에 그쳤다.
- 추가 전 테스트로는 M10을 잡지 못했다. 이번 3줄이 그 틈을 메운다.
- 확인 뒤 `scheduler.ts`와 테스트 파일을 모두 원래대로 되돌렸고, cmp가 같았다.

### 검증 EXIT (app 폴더)

```
pnpm typecheck → EXIT=0
pnpm lint      → EXIT=0
pnpm test      → EXIT=0 (Test Files 79 passed, Tests 902 passed)
```

git status는 ` M` 16개와 `??` 2개로, 앞 라운드와 같은 목록이다.
