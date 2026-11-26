# editor/s4 r4 보고 — 맛보기 3차 리뷰 반영

브랜치 `feat/editor-taste` 그대로, 커밋하지 않음. 패키지·lock·manifest 변경 없음, 사용자 폴더는 읽지 않음. 사이드카(Python)는 바꾸지 않음.

## 1. 변경 파일 (r3 대비)

- `app/src/renderer/src/features/editor/tasteEngine.ts` — 감쇠 정책(`set`/`hold`/`ramp`)과 JSDoc 추가, 같은 key로 다시 시작할 때는 감쇠 유지, 다른 소리로 전환할 때는 `setTargetAtTime`(시간 상수 50ms).
- `app/src/renderer/src/features/editor/TastePanel.tsx`
  - `listenable`이 유효한 결과만 가리킴.
  - 원곡 재생 중 가리키던 결과가 빠지면 `sound.tasteId`를 유효한 선택으로 교체.
  - 받기 카운터 `loadingCount`.
  - 대기열 판단을 ref(`draining`)로.
  - 재생 요청을 기다리는 중에는 자동 선택하지 않음(`wanted` 확인, 끝까지 재생되면 `wanted` 비움).
- `app/tests/tastePanel.test.tsx`
  - 새 테스트 6개.
  - 가짜 `GainNode.gain`을 `setTargetAtTime`이 있는 가짜 AudioParam으로 바꿈(램프 호출을 기록하고 값은 목표로 바로 옮김).

## 2. 판단 사항

- **[MEDIUM 1] 감쇠**
  - 정책은 엔진 `applyAttenuation`의 JSDoc에 적음.
    - 멈춰 있을 때: 바로 바꿈.
    - 재생 중 같은 소리를 다시 시작할 때(반복 토글·위치 이동, `retune=false`): 바꾸지 않음.
    - 재생 중 다른 소리로 전환할 때(모델·MR/보컬/원곡, `select`): `setTargetAtTime(값, 지금, 0.05)` 램프로 바꿈.
  - 이유: 새 소리(예: 배율 3인 보컬)는 옛 감쇠로는 클리핑됨.
  - 버린 대안: "재생 중 끝까지 고정"은 새 소리가 클리핑되고, "도착 즉시 반영"은 같은 소리가 도중에 작아짐.
  - 남는 대가: 재생 중 새 결과가 온 뒤 첫 전환에서 음량이 한 번 바뀌어(램프), 원곡→보컬→원곡 왕복 뒤 원곡이 처음보다 작을 수 있음. 정책으로 남기라는 지시대로 둠.
- **[MEDIUM 2] 지워진 결과를 가리키는 MR/보컬**
  - `listenable`은 `shownTaste`가 지금 구간의 유효 목록에 있을 때만 그 값이고, 아니면 `selected?.taste_id`.
  - 원곡 재생 중 `sound.tasteId`가 목록에서 빠지면 `sound.tasteId`를 `selected?.taste_id ?? null`로 바꿈. 원곡 소리는 그대로 이어짐.
- **[LOW 1]** 받기 상태를 boolean에서 카운터로 바꿈. 겹친 받기가 다 끝나야 "음원을 불러오는 중…"이 사라짐.
- **[LOW 2]** 대기열이 도는 중인지를 `draining` ref로 봄. 마지막 항목이 끝나 대기열이 빈 순간 `false`가 되므로, 다시 그리기 전 버튼으로 누른 요청도 바로 시작됨.
- **[LOW 3]** 새 결과 자동 선택(`preferResult`)은 재생 중이 아니고 재생 요청을 기다리는 중도 아닐 때(`wanted === null`)만 함. 끝까지 재생돼 멈추면 `wanted`를 비워 이후 자동 선택이 다시 됨.
- **[LOW 4]** 테스트 두 개 추가: 작업 스트림 끊김(그 줄 "실패" + 다음 대기 항목 시작), 빠른 연속 전환(마지막 선택만 남음, `wanted` 확인).

## 3. 사용자에게 보이는 동작 변화 (r3 대비)

- 재생 중 배율이 더 큰 새 결과가 온 뒤 [반복]을 켜고 끄면 → before: 듣던 원곡이 그 순간 −6dB(1→0.5) / after: 음량 그대로.
- 재생 중 다른 모델·MR/보컬/원곡으로 바꿔 감쇠가 달라질 때 → before: 한 번에 바뀜 / after: 약 50ms 시간 상수로 부드럽게 바뀜. 원곡→보컬→원곡 왕복 뒤 음량이 달라지는 것은 남음(정책).
- 원곡을 듣는 중 가리키던 결과가 목록 정리로 빠지면 → before: MR/보컬 라디오가 지워진 결과를 가리켜 누르면 404 / after: 남은 유효 결과를 가리킴(없으면 꺼짐).
- 음원 받기가 겹치면 → before: 먼저 끝난 쪽에서 "불러오는 중"이 사라짐 / after: 다 끝날 때 사라짐.
- 마지막 맛보기가 끝나는 바로 그 순간 [맛보기]를 누르면 → before: 대기열에만 들어가고 시작 안 될 수 있음 / after: 바로 시작됨.
- ▶를 누르고 음원을 받는 중 새 결과가 오면 → before: 모델 라디오가 새 결과로 갔다가 재생 시작 때 원래대로 돌아오는 깜빡임 / after: 그대로.

## 4. 빈틈·확인 못 한 것

- 실제 앱·실제 소리(램프의 체감, 전환 순간 틈)·Windows·실제 모델 실측은 호출 세션 몫으로 남김.
- 테스트의 가짜 AudioParam은 램프를 목표값으로 바로 옮긴 것으로 처리함. 실제 곡선(50ms 시간 상수)은 확인하지 못함.
- 램프 도중 다시 전환하면 `setTargetAtTime`이 겹쳐 쌓임(`cancelScheduledValues` 안 함). 나중 이벤트가 이기는 Web Audio 규칙상 최종값은 맞지만 곡선은 확인하지 못함.
- MEDIUM 2 회귀 확인은 `listenable` 수정과 `sound.tasteId` 교체를 함께 되돌린 것이다. 한쪽만 되돌렸을 때는 따로 확인하지 않음.
- LOW 5(곡 목록 삭제 409)는 이전처럼 고치지 않음.

## 5. 게이트와 회귀 확인

게이트 (레포 루트, 파이프 없이):

```
uv run pytest -q             EXIT=0  (709 passed, 11 skipped)
uv run ruff check .          EXIT=0
uv run ruff format --check . EXIT=0
uv run mypy                  EXIT=0
cd app && pnpm test          EXIT=0  (441 passed — r3 435 + 6)
cd app && pnpm typecheck     EXIT=0
cd app && pnpm lint          EXIT=0
cd app && pnpm build         EXIT=0
```

수정을 되돌리면 실패하는지 확인 (각각 되돌려 `tastePanel.test.tsx` 실행 → 원복):

| 항목 | 되돌린 내용 | 결과 |
|---|---|---|
| MEDIUM 1 유지 | 같은 key 재시작에도 감쇠 다시 맞춤 | EXIT=1, 1 failed("반복 토글처럼 같은 소리를…") |
| MEDIUM 1 램프 | `setTargetAtTime` 대신 값 직접 대입 | EXIT=1, 같은 테스트 1 failed |
| MEDIUM 2 | `listenable`·`sound.tasteId` 교체 둘 다 | EXIT=1, 1 failed("원곡을 듣는 중 가리키던 결과가 빠지면…") |
| LOW 1 | 카운터 대신 1/0 | EXIT=1, 1 failed("겹친 음원 받기가…") |
| LOW 2 | 렌더 시점 `working`으로 판단 | EXIT=1, 1 failed("마지막 작업이 끝난 직후…") |
| LOW 3 | `wanted` 확인 제거 | EXIT=1, 1 failed("음원을 받는 중 새 결과가 와도…") |
| LOW 4 (`wanted` 확인) | `choose`의 `wanted` 확인 제거 | EXIT=1, 1 failed("…빠르게 바꾸면 마지막 선택만 남는다") |
| LOW 4 (스트림 끊김) | 끊긴 뒤 다음 항목으로 넘어가기 제거 | EXIT=1, 1 failed("맛보기 작업 스트림이 끊기면…") |

원복 뒤 `tastePanel.test.tsx` 28 passed.
