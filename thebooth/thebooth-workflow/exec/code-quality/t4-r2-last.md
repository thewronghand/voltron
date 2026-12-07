# T4 r2 보고

- 브랜치 `chore/code-quality`, 커밋하지 않았다. r1 워킹트리 위에서 이어서 작업했다.
- 코디네이터 결정: React 쪽 래퍼 위치는 (a) 지금대로 둔다. 바꾼 것은 메시지 안내뿐이다(3번).

## 요약

- 검증(최종 상태)

  | 항목 | 결과 |
  |---|---|
  | typecheck | EXIT=0 |
  | lint | EXIT=0, 약 9초 |
  | test | EXIT=0, 79 파일 880 테스트. 로그 `/tmp/claude-501/t4-test.log` |
  | baseline | EXIT=0 |

- 테스트가 r1보다 3개 늘었다(877 → 880): scheduler 2개, monitorFlow 1개.
- baseline 수치는 r1과 같다.
  - timers 11, rendererTimers 6(모두 `lib/scheduler.ts`), effects 12, lineComments 288.
- r2에서 바뀐 파일
  - `src/renderer/src/lib/scheduler.ts`: frameLoop
  - `eslint.config.js`
  - `tests/scheduler.test.ts`: 2개 추가
  - `tests/monitorFlow.test.tsx`: 1개 추가
- 동작 변화: 없음. 이유는 1번에 적었다.

## 1. [MEDIUM] frameLoop의 abort 확인

- 바뀐 내용
  - 시작할 때 `signal.aborted`면 바로 돌아간다. 프레임 요청도, visibilitychange 리스너 등록도 하지 않는다.
  - 다음 프레임은 `!document.hidden && !signal.aborted`일 때만 다시 요청한다.
- 회귀 테스트(`tests/scheduler.test.ts`)

  | 테스트 | 무엇을 보는가 |
  |---|---|
  | `이미 abort된 signal이면 프레임을 요청하지 않고 visibilitychange 리스너도 걸지 않는다` | tick 0회, 프레임 요청 0, 리스너 없음 |
  | `tick 안에서 abort되면 다음 프레임을 요청하지 않는다` | tick 1회, 프레임 요청 1, 리스너 제거됨 |

- 고치기 전 코드에서 확인: `pnpm vitest run tests/scheduler.test.ts` EXIT=1이었다. 두 테스트 모두 실패했다(2 failed, 6 passed).
- 고친 뒤 EXIT=0(8 passed).
- mutation(되돌린 뒤 cmp 같음)

  | 무엇을 뺐나 | 결과 |
  |---|---|
  | 시작 시 abort 확인 | EXIT=1, 첫 테스트만 실패 |
  | 재요청 조건의 `!signal.aborted` | EXIT=1, 둘째 테스트만 실패 |

- 동작 변화 판단: 지금 호출부 3곳(useMixer, Monitor 루프 A·B)은 모두 effect 시작에서 동기로 부른다. 그래서 signal이 이미 abort된 경우는 없다.
- tick 안에서 abort되는 경우도 지금은 없다고 판단했다.
  - useMixer tick의 setPosition은 rAF 콜백 안에서 동기로 다시 렌더하지 않는다.
  - Monitor tick은 sync·draw뿐이다.
  - 그러므로 현재 사용자에게 보이는 차이는 없다.

## 2. [LOW] 금지 목록 보강

- `queueMicrotask`를 금지 목록(TIMERS)에 넣었다. 전역 호출은 `no-restricted-globals`, `window.`·`globalThis.`·`self.` 접두는 `no-restricted-properties`로 걸린다.
- `self.`를 접두 객체 목록에 넣었다. 접두 형태는 이제 `window`·`globalThis`·`self` × 9개 = 27항목이다.
- 오탐: 없음.
  - 넣기 전 렌더러 grep(`\bqueueMicrotask\b|\bself\.`) 결과 0줄, grep EXIT=1.
  - 넣은 뒤 `npx eslint --max-warnings 0 src/renderer` EXIT=0.
- 한계로 둔 것: `document.defaultView.`, 별칭 변수. 구조분해 줄은 걸리지만 별칭으로 부르는 호출은 걸리지 않는다.
- fixture: `features/editor/SeekBar.tsx` 끝에 임시로 넣고 `pnpm lint`를 돌렸다. 되돌린 뒤 cmp 같음.

  | 넣은 코드 | 결과 | 걸린 규칙 |
  |---|---|---|
  | `queueMicrotask(() => {})` | EXIT=1 | no-restricted-globals |
  | `self.setTimeout(() => {}, 0)` | EXIT=1 | no-restricted-properties |
  | `window.queueMicrotask(() => {})` | EXIT=1 | no-restricted-properties |
  | r1 fixture `setTimeout(() => {}, 0)` + `window.requestAnimationFrame(() => {})` | EXIT=1 | 각각 globals·properties |

- `lib/scheduler.ts`에 `queueMicrotask`·`self.setTimeout`을 넣으면 EXIT=0이다. 래퍼 파일만 예외라는 설정대로다. 되돌린 뒤 cmp 같음.
- `eslint --print-config` 최종(전부 severity 2)

  | 파일 | imports | properties | globals | syntax |
  |---|---|---|---|---|
  | 렌더러 일반(SeekBar.tsx) | patterns 4 + react effect 3 | effect 3 + 타이머 27 | 9 | 9 |
  | hooks/useInterval.ts | patterns 4 | 타이머 27 | 9 | 9 |
  | lib/scheduler.ts | patterns 4 + react effect 3 | effect 3 | 0 | 9 |
  | lib/bridge.ts | patterns 4 + react effect 3 | effect 3 + 타이머 27 | 9 | 6 (bridge 0) |

## 3. [LOW] 린트 메시지

- 바꾼 메시지(TIMER_MESSAGE)

  > 타이머로 순서·레이스를 덮지 않는다. 렌더 후 작업은 ref 콜백·이벤트 핸들러·렌더 중 계산으로 하고, 진짜 지연·주기·프레임 작업은 effect 안이면 @/lib/scheduler 함수에 그 effect의 signal을 넘기고, 이벤트 핸들러에서 시작하면 scheduler 함수가 돌려준 stop으로 멈추고, 화면이 떠 있는 동안 도는 표시 갱신(경과 시간 등)은 @/hooks/useInterval을 쓴다.

- 상황마다 길을 하나씩 안내한다.

  | 상황 | 안내하는 길 |
  |---|---|
  | 렌더 후 작업 | ref 콜백·핸들러·렌더 중 계산 |
  | effect 안 | scheduler + signal |
  | 이벤트 핸들러 | scheduler의 stop |
  | 화면 표시 주기 갱신 | useInterval |

- useInterval을 안내에 넣은 근거는 실제 사용처다. RuntimePanel·SongJobProgress 둘 다 `useInterval(() => setNow(Date.now()), 1000)`(경과 시간 표시)다.
- TastePanel의 재생 위치 폴링은 effect 안 signal 형태 그대로 두었다. 메시지의 "effect 안" 길과 맞는다.

## 4. [LOW] Monitor 문서 숨김 경로 회귀 테스트

- 추가한 테스트(`tests/monitorFlow.test.tsx`): `재생 중 문서가 숨으면 영상을 멈추고 한 번 그리며 루프를 멈추고, 다시 보이면 시계에 맞춰 재생과 그리기를 잇는다`
- 테스트 준비
  - 이 테스트 안에서만 document를 다시 바꿔 끼웠다. visibilitychange 리스너를 모으는 Map과 바꿀 수 있는 `hidden` getter를 둔다. 파일의 공통 document 스텁은 그대로다.
  - 자막 렌더러는 SubtitleCanvas 요소의 `renderer` prop(ref)에 `{ manualRender: draw }`를 넣어 썼다. 자식 하네스는 쓰지 않았다.
- 단언하는 흐름
  1. 재생을 시작하면 play가 불리고 그려진다.
  2. 숨으면 pause가 불리고 draw는 정확히 1번이다.
  3. 숨은 채 100ms가 지나도 draw는 늘지 않는다(루프 정지).
  4. 다시 보이면 영상 위치가 시계(3초)로 맞춰지고 play가 1번 불린다. 이 시점에는 아직 그리지 않는다.
  5. 다음 프레임에 `mediaTime: 3`으로 그린다.
- 결과
  - 현재 코드: EXIT=0(16 passed).
  - Monitor의 visibility 핸들러를 `() => {}`로 바꾼 mutation: EXIT=1, 이 테스트만 실패. 되돌린 뒤 cmp 같음.
  - 37225ad Monitor: EXIT=0. 구현이 아니라 동작을 단언한다.
  - 37225ad Monitor의 visibility 핸들러를 빈 함수로 바꾸면 EXIT=1.

## 5. 손대지 않은 것

지시서 5번대로 손대지 않았다.

- `Monitor.tsx:141`의 `if (!playing || document.hidden) { drawRef.current(); return }`
  - 문서가 숨은 상태에서 재생을 시작하면 자막 그리기 루프(이미지·색 배경)가 다시 보여도 살아나지 않는다. 37225ad부터 그렇다.
  - 고치면 동작이 바뀌므로 후속 후보로만 올린다.
- Timeline 끌기 중 렌더 1 → 2(재생 중 아님): 수용.
- Monitor visibilitychange 리스너 1 → 2(재생 시작 커밋에만): 수용.

## 6. 검증 EXIT (app 폴더)

```
pnpm typecheck; echo "EXIT=$?"                                → EXIT=0
pnpm lint; echo "EXIT=$?"                                     → EXIT=0
pnpm test > /tmp/claude-501/t4-test.log 2>&1; echo "EXIT=$?"  → EXIT=0 (Test Files 79 passed, Tests 880 passed)
node scripts/quality-baseline.mjs --detail                    → EXIT=0
```

- baseline

  ```
  effects: 12 (10 files)
  eslintDisable: 0 (0 files)
  timers: 11 (5 files)   — scheduler.ts 6, main 5 (sidecar 2, processTree 1, runtimeProgress 1, writeProbe 1)
  lineComments: 288 (50 files)
  blockCommentLines: 701 (63 files)
  bridgeAccess: 1 (1 files)
  rendererTimers: 6
  crossImports: 0
  ```

- git status
  - ` M` 16개: eslint.config.js, 제품 코드 12, tests/monitorFlow·startFlow·timelineReveal
  - `??` 2개: lib/scheduler.ts, tests/scheduler.test.ts
- 임시 파일은 남지 않았다.
