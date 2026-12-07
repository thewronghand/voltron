# T4 r3 보고

- 브랜치 `chore/code-quality`, 커밋하지 않았다. r2 워킹트리 위에서 이어서 작업했다.
- r3에서 바뀐 파일은 3개다.
  - `src/renderer/src/lib/scheduler.ts`
  - `tests/scheduler.test.ts`
  - `eslint.config.js`
- 제품 호출부는 손대지 않았다.

## 요약

- 검증(최종 상태)

  | 항목 | 결과 |
  |---|---|
  | typecheck | EXIT=0 |
  | lint | EXIT=0, 8초 |
  | test | EXIT=0, 79 파일 901 테스트 (r2 880에서 +21. scheduler.test가 8개에서 29개로 늘었다) |
  | baseline | EXIT=0 |

- baseline 수치는 r1·r2와 같다.
  - effects 12, eslintDisable 0, lineComments 288, blockCommentLines 701, bridgeAccess 1, crossImports 0
  - timers 11 (scheduler.ts 6, main 5), rendererTimers 6
- 타이머 수도 r1 결과 그대로다. 렌더러는 26에서 6이 됐고 6개 모두 `lib/scheduler.ts`에 있다. 전체는 31에서 11이 됐다.
- 동작 변화: 없음. 근거는 1번에 적었다.

## 1. [MEDIUM] 네 함수 계약 통일: `(…, signal?: AbortSignal) => stop`

- 바뀐 시그니처

  | 함수 | r2 | r3 |
  |---|---|---|
  | `timeout(callback, ms, signal?)` | `=> stop` | 그대로 |
  | `interval(callback, ms, signal?)` | `=> stop` | 그대로 |
  | `nextFrame(callback)` | `=> cancel`, signal 없음 | `nextFrame(callback, signal?) => stop` |
  | `frameLoop(tick, signal)` | `=> void`, signal 필수 | `frameLoop(tick, signal?) => stop` |

- 네 함수가 같은 규칙을 따른다.
  - 이미 abort된 signal이면 아무것도 예약하지 않는다. 리스너도 걸지 않고, 아무 일도 하지 않는 stop을 돌려준다.
  - stop은 예약을 취소하고, signal에 건 abort 리스너를 뗀다. frameLoop는 visibilitychange 리스너도 뗀다.
  - signal의 abort 리스너가 곧 그 stop이라, abort된 뒤에도 남는 리스너·예약이 없다.
  - 한 번 부르고 끝나는 timeout·nextFrame은 부르기 직전에 stop을 실행해 abort 리스너를 뗀다.
- frameLoop
  - r2는 다음 프레임을 요청하기 전에 `!signal.aborted`를 확인했다. r3는 `stopped` 플래그를 확인한다.
  - 그래서 tick 안에서 abort해도, tick 안에서 돌려받은 stop을 불러도 다음 프레임을 요청하지 않는다.
  - r2의 abort 리스너는 익명 함수라 abort 뒤에도 signal에 남아 있었다. r3에서는 stop이 자기 자신을 뗀다.
- 기존 호출부 동작: 바뀌지 않는다고 판단했다.

  | 호출부 | 쓰는 방식 | 판단 근거 |
  |---|---|---|
  | useMixer, Monitor 루프 A·B | `frameLoop(…, signal)`, 반환값 안 씀 | abort 때 멈추는 시점이 r2와 같다(abort 리스너가 동기로 stop → 프레임 취소·리스너 해제) |
  | PanelSeparator | `frame.current = nextFrame(…)` | 프레임 안에서 부르는 stop은 이미 실행된 프레임 번호를 취소할 뿐이고, signal이 없어 떼는 리스너도 없다 |

- 회귀 테스트(`tests/scheduler.test.ts`): `describe.each`로 네 함수에 같은 6항목을 돌린다(`<함수> 공통 계약`, 24개).
  1. 이미 abort된 signal → 예약 0, abort 리스너 0, visibility 리스너 없음, 돌려준 stop을 불러도 콜백 0회
  2. 첫 호출 전에 signal abort → 콜백 0회, 남은 예약·리스너 0
  3. 첫 호출 전에 돌려준 stop → 콜백 0회, 남은 예약·리스너 0
  4. 콜백 안에서 signal abort → 콜백 1회, 남은 예약·리스너 0
  5. 콜백 안에서 돌려준 stop → 콜백 1회, 남은 예약·리스너 0
  6. signal 없이 시작하고 stop → 콜백 0회, 예약 0, visibility 리스너 없음
- 관측 방법
  - 예약: `vi.getTimerCount()`. rAF 스텁도 가짜 setTimeout이라 같이 잡힌다.
  - abort 리스너: `node:events`의 `getEventListeners(signal, 'abort').length`. 실제로 남은 리스너를 센다.
  - visibility 리스너: 기존 document 스텁의 `visibility`.
- 고치기 전 코드(r2 scheduler.ts)에서 새 테스트 파일: EXIT=1, 8 failed / 21 passed.
  - 실패: nextFrame 2개(이미 abort, 첫 호출 전 abort), frameLoop 6개 전부.
  - timeout·interval은 r2에서 이미 이 계약을 지켜 통과했다.
- 고친 뒤 EXIT=0 (29 passed).
- 변이 16개는 전부 EXIT=1이었다. 변이마다 `scheduler.ts`를 원본으로 되돌리고 cmp로 같음을 확인했다.

  | 변이 | 실패 수 | 실패한 테스트 |
  |---|---|---|
  | timeout 시작 시 aborted 확인 삭제 | 1 | 계약 1 |
  | timeout stop의 removeEventListener 삭제 | 5 | 계약 2~5 + 지연 뒤 리스너 해제 |
  | timeout 발화 시 stop() 삭제 | 1 | 지연 뒤 리스너 해제 |
  | timeout stop의 clearTimeout 삭제 | 3 | 계약 2, 3, 6 |
  | **interval 시작 시 aborted 확인 삭제** | 1 | 계약 1 |
  | **interval stop의 removeEventListener 삭제** | 4 | 계약 2~5 |
  | interval stop의 clearInterval 삭제 | 6 | 계약 2~6 + 주기 테스트 |
  | nextFrame 시작 시 aborted 확인 삭제 | 1 | 계약 1 |
  | nextFrame stop의 removeEventListener 삭제 | 5 | 계약 2~5 + 발화 뒤 리스너 해제 |
  | nextFrame 발화 시 stop() 삭제 | 1 | 발화 뒤 리스너 해제 |
  | nextFrame stop의 cancelAnimationFrame 삭제 | 3 | 계약 2, 3, 6 |
  | frameLoop 시작 시 aborted 확인 삭제 | 1 | 계약 1 |
  | frameLoop stop의 removeEventListener(abort) 삭제 | 4 | 계약 2~5 |
  | frameLoop 재요청 조건의 `!stopped` 삭제 | 2 | 계약 4, 5 |
  | frameLoop stop의 visibilitychange 해제 삭제 | 6 | 계약 2~6 + 보임·숨김 테스트 |
  | frameLoop stop의 cancelAnimationFrame 삭제 | 4 | 계약 2, 3, 6 + 보임·숨김 테스트 |

## 2. [MEDIUM] interval의 두 변이

- r2 테스트 파일은 두 변이를 잡지 못했다(재확인). 원복 cmp 같음.
  - 시작 시 aborted 확인 삭제: EXIT=0 (8 passed)
  - stop의 removeEventListener 삭제: EXIT=0 (8 passed)
- r3 테스트 파일은 둘 다 잡는다(위 표의 굵은 두 줄).
  - 시작 시 aborted 확인 삭제: EXIT=1. 계약 1에서 예약 수가 0이 아니다.
  - stop의 removeEventListener 삭제: EXIT=1. 계약 2~5에서 abort 리스너가 1개 남는다.

## 3. [LOW] 린트 메시지

- 리뷰 예시를 따라 상황마다 대안을 하나씩 두고, 이유에 "정리 보장·한 통로"를 넣었다.

  > 타이머는 정리(abort·stop)가 보장되는 @/lib/scheduler 한 통로로만 쓴다. 렌더 뒤 작업은 렌더 중 계산으로, effect 안 예약은 scheduler에 그 effect의 signal을 넘겨서, 핸들러에서 시작한 예약은 scheduler가 돌려준 stop으로 멈추고, 화면 주기 갱신(경과 시간 등)은 @/hooks/useInterval을 쓴다.

- r2 메시지에서 뺀 것은 둘이다.
  - "순서·레이스를 덮지 않는다"
  - "렌더 후 작업"의 대안 중 ref 콜백·이벤트 핸들러. 상황마다 하나만 남겼다.
- 1번 계약 통일로 네 함수 모두 "effect 안이면 signal"과 "핸들러면 stop"에 그대로 쓸 수 있다.

## 4. [LOW] 사슬 접두 금지

- 공유 상수 `TIMER_OBJECTS`(`window`·`globalThis`·`self`)와 `TIMER_SYNTAX` 2개를 넣었다.
  - `TIMER_PROPERTIES`도 `TIMER_OBJECTS`를 쓰도록 바꿨다.
  - `rendererRules`의 no-restricted-syntax에 `...(owns.timers ? [] : TIMER_SYNTAX)`로 넣었다. scheduler만 예외이고, 다른 묶음에는 같은 목록이 들어간다.
- 두 selector
  - 멤버 접근: `MemberExpression[object.type='MemberExpression'][object.property.name=/^(window|globalThis|self)$/][property.name=/^(타이머 9개)$/]`
  - 구조분해: `VariableDeclarator[init.type='MemberExpression'][init.property.name=…] > ObjectPattern > Property[key.name=…]`
- 오탐: 0건.
  - 렌더러 grep 결과 0줄, grep EXIT=1.
  - 넣은 뒤 `npx eslint --max-warnings 0 src/renderer`는 EXIT=0이다.
- fixture(SeekBar.tsx 끝에 임시로 넣고, 되돌린 뒤 cmp 같음)
  - r3 사슬 5줄은 단독 eslint EXIT=1이고, 5줄 모두 no-restricted-syntax로 잡혔다.
    - `globalThis.window.setTimeout(…)`
    - `window.self.requestAnimationFrame(…)`
    - `window.window.queueMicrotask(…)`
    - `globalThis.self?.clearInterval(0)`
    - `const { setInterval: chained } = globalThis.window`
  - r1·r2·r3 fixture를 합쳐 `pnpm lint`로 돌렸을 때 EXIT=1이고, 6줄 모두 잡혔다.

    | fixture | 걸린 규칙 |
    |---|---|
    | `setTimeout` | globals |
    | `window.requestAnimationFrame` | properties |
    | `queueMicrotask` | globals |
    | `self.setTimeout` | properties |
    | `window.queueMicrotask` | properties |
    | `globalThis.window.setTimeout` | syntax |

  - `lib/scheduler.ts`에 사슬 2줄과 `queueMicrotask`·`self.setTimeout`을 넣으면 EXIT=0이다(예외). 되돌린 뒤 cmp 같음.
- `eslint --print-config` 최종(전부 severity 2)

  | 파일 | imports | properties | globals | syntax |
  |---|---|---|---|---|
  | 렌더러 일반(SeekBar.tsx) | patterns 4, paths 1 | 30 (타이머 27) | 9 | 11 (타이머 2, bridge 3, 래퍼 6) |
  | hooks/useInterval.ts | patterns 4, paths 0 | 27 (타이머 27) | 9 | 11 (타이머 2, bridge 3) |
  | lib/scheduler.ts | patterns 4, paths 1 | 3 (타이머 0) | 0 | 9 (타이머 0, bridge 3) |
  | lib/bridge.ts | patterns 4, paths 1 | 30 (타이머 27) | 9 | 8 (타이머 2, bridge 0) |

- 알려진 한계. fixture로 확인했고, 되돌린 뒤 cmp 같음.
  - `window['setTimeout']`(직접 계산 접근)은 no-restricted-properties가 잡는다.
  - 다음 셋은 잡히지 않는다.
    - `globalThis.window['setTimeout']`(사슬 + 계산 접근)
    - `globalThis['window'].setTimeout`(계산 접근 루트)
    - `document.defaultView?.setTimeout`
  - 별칭 변수(`const w = window; w.setTimeout`)도 r2와 같이 잡지 않는다.
- selector는 사슬의 맨 앞(루트)을 보지 않는다. 그래서 아무 객체의 `.window.setTimeout`·`.self.setTimeout`도 걸린다. 지금 코드에는 그런 사용이 없다.

## 테스트 수정 (tests/scheduler.test.ts, 이 브랜치에서 새로 만든 파일)

| 테스트 | 처리 | 이유 |
|---|---|---|
| timeout "abort·stop·이미 abort면 부르지 않는다" | 삭제 | 공통 계약 1·2·3·6으로 옮겼다. 콜백 0회·예약 0 단언은 같고, abort 리스너 0 단언이 더해졌다 |
| timeout "지연 뒤 한 번 부르고 리스너를 뗀다" | 단언 형태 변경 | `removeEventListener` 호출 여부 spy 대신, 실제로 남은 abort 리스너 수(`getEventListeners`)가 0인지 본다. 발화 시 stop() 삭제 변이에서 실패한다 |
| nextFrame "다음 프레임에 한 번, 돌려준 함수로 취소" | 교체 | signal을 넘기고 16ms 경계에서 한 번 부르는지, 부른 뒤 abort 리스너를 떼는지 본다. 돌려준 함수로 취소하는 부분은 공통 계약 3·6이 맡는다 |
| frameLoop "이미 abort면 요청·리스너 없음" (r2) | 삭제 | frameLoop 공통 계약 1과 같다. 시작 확인 삭제 변이에서 실패한다 |
| frameLoop "tick 안에서 abort면 다음 프레임 요청 없음" (r2) | 삭제 | frameLoop 공통 계약 4와 같다. `!stopped` 삭제 변이에서 실패한다 |

- 그대로 둔 테스트: interval 주기 테스트, frameLoop 보임·숨김 테스트, frameLoop 숨은 채 시작 테스트.
- 다른 테스트 파일은 손대지 않았다.

## 손대지 않은 것 (r2와 같음)

- `Monitor.tsx:141`의 `|| document.hidden`: 문서가 숨은 상태에서 재생을 시작하면 자막 그리기 루프가 다시 보여도 살아나지 않는다. 37225ad부터 그렇고, 후속 후보로만 둔다.
- Timeline 끌기 렌더 1 → 2, Monitor visibilitychange 리스너 1 → 2: 수용된 항목이다.

## 검증 EXIT (app 폴더, 로그는 /private/tmp/claude-501/s/607838152618/scratchpad/t4r3/)

```
pnpm typecheck  → EXIT=0
pnpm lint       → EXIT=0 (8s)
pnpm test       → EXIT=0 (Test Files 79 passed, Tests 901 passed)
node scripts/quality-baseline.mjs --detail → EXIT=0
```

- baseline

  ```
  effects: 12 (10 files)
  eslintDisable: 0 (0 files)
  timers: 11 (5 files)   — scheduler.ts 6, main 5
  lineComments: 288 (50 files)
  blockCommentLines: 701 (63 files)
  bridgeAccess: 1 (1 files)
  rendererTimers: 6
  crossImports: 0
  ```

- git status
  - ` M` 16개: r2와 같은 목록
  - `??` 2개: `lib/scheduler.ts`, `tests/scheduler.test.ts`
- 임시 fixture는 남지 않았고, `tests/`에 zz 파일도 없다.
