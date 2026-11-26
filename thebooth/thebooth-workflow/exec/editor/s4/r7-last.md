# editor/s4 r7 보고 — 상태 기계 안 보완

브랜치 `feat/editor-taste` 그대로, 커밋하지 않음. 패키지·lock·manifest 변경 없음, 사용자 폴더는 읽지 않음. 사이드카(Python)는 바꾸지 않음.

## 1. 변경 파일 (r6 대비)

- `app/src/renderer/src/features/editor/tastePlayer.ts`
  - `choose`를 축별 이벤트(`listen` 또는 `tasteId`, 둘 다도 가능)로 바꿈.
  - `startFailed` 이벤트 추가.
  - `pending(state)` 추가(`isLoading` 대체).
  - 멈춘 상태에서 다른 소리를 고르면 오류를 지움.
- `app/src/renderer/src/features/editor/tasteEngine.ts`
  - `start`가 resume 뒤 최신 `looping`을 씀.
  - resume 대기 중에는 `position`이 예약된 시작 위치(`scheduled`).
  - resume이 실패하면 예약을 지움.
- `app/src/renderer/src/features/editor/TastePanel.tsx`
  - 축별 `chooseListen`·`chooseModel`.
  - 불러오는 중 표시와 ▶/⏸ 판단을 `pending`·단계 기준으로 바꾸고, 상태 줄에 기다리는 소리를 보임.
  - 모델 라디오를 `player.valid`로 그림.
  - `resultsChanged`를 목록 받는 콜백과 구간 변경 effect에서 보냄.
  - `start` 실패 → `startFailed`.
- 테스트
  - `app/tests/tastePlayer.test.ts`: +4. 기존 테스트의 `choose`는 새 이벤트 모양(두 축 함께)으로만 바꿈. 무작위 테스트도 화면처럼 한 축씩 보내게 바꿈.
  - `app/tests/tasteEngine.test.ts`: +3.
  - `app/tests/tastePanel.test.tsx`: +3. 기존 "겹친 음원 받기…" 테스트는 상태 문구가 바뀌어 찾는 조건만 "…불러오는 중…"으로 끝나는 문구로 바꿈(검사 내용은 같음).

## 2. 판단 사항

- **[MEDIUM 1] resume 대기 중 반복**
  - `start`는 호출 때 `looping`을 그 값으로 저장하고, resume 뒤에는 그 사이 `setLoop`로 바뀌었을 수 있는 최신 `this.looping`으로 새 소스를 시작함.
  - 대기 중 `setLoop`는 기준 재설정을 건너뜀(위치는 예약 위치를 쓰므로).
- **[MEDIUM 2] 아무도 기다리지 않는 받기**
  - "불러오는 중" 표시는 `pending(state)`일 때만 보임: loading 단계의 기다리는 소리, 또는 재생 중 전환 대기(`next`).
  - ▶는 idle에서만 보이고, 받기 때문에 꺼지지 않음.
  - loading 단계에서는 ⏸가 보이고, 누르면 `pause`로 idle이 됨. 늦게 온 loaded는 시작하지 않음.
  - 받기 Promise는 그대로 두고 캐시로 씀: 같은 소리를 다시 ▶하면 새 받기 없이 그 결과로 시작함.
  - 받기 목록 `loading`은 중복 요청을 막는 데만 쓰임.
- **[MEDIUM 3] 축별 선택**
  - 모델 라디오는 `{tasteId}`만, 듣기 라디오는 `{listen}`만 보냄.
  - 리듀서는 대기 중인 소리를 기준으로 합침: loading이면 그 소리, playing이면 `next` 또는 지금 소리, idle이면 보이는 선택.
  - 화면 라디오는 지금처럼 실제로 나는 소리 기준(r6 요구 1 그대로).
  - 받는 동안 누른 것은 상태 줄에 보임: "MR · <모델> 불러오는 중…" / "보컬 · <모델> 불러오는 중…" / "원곡 불러오는 중…". 이 문구가 r6의 "음원을 불러오는 중…"을 대신함.
- **[LOW 1] 목록과 재생기 맞추기**
  - 목록을 받는 콜백에서 `setResults`와 `resultsChanged`를 함께 보냄(한 렌더로 묶임).
  - 구간이 바뀌면 같은 effect에서 `changeStart` 다음 그 구간의 `resultsChanged`를 보냄.
  - 모델 라디오는 `results`가 아니라 `player.valid`로 그려서, 재생기 상태와 어긋날 수 없게 함(구조로 보장).
- **[LOW 2] 시작 실패**
  - 엔진 `start`가 거부되면(컨텍스트 resume·오디오 실패) `startFailed`를 보냄.
  - 리듀서는 그 소리를 재생 중일 때만 idle + 오류("맛보기를 재생하지 못했습니다.")로 바꾸고, 다른 소리에 대한 늦은 실패는 무시함.
- **[LOW 3] 대기 중 위치**: resume을 기다리는 동안 `position`은 예약된 시작 위치를 돌려줌. 그 사이 전환·멈춤이 그 위치를 씀. 시작되면 그 위치부터 셈.
- **[LOW 4] 오류 지우기**: 멈춘 상태에서 다른 소리를 고르면 이전 오류를 지움. 같은 선택이면 남김.

## 3. 사용자에게 보이는 동작 변화 (r6 대비)

- ▶를 누르고 받는 중이면 → before: ▶가 꺼진 채 "음원을 불러오는 중…", 취소할 방법 없음 / after: ⏸가 보이고 "원곡 불러오는 중…"처럼 기다리는 소리를 표시함. ⏸로 취소할 수 있음.
- ⏸·구간 변경·단계 이탈 뒤에도 받기가 남아 있으면 → before: ▶가 막히고 "불러오는 중"이 계속 보임 / after: 바로 ▶ 가능. 받아 둔 음원은 다시 ▶할 때 씀.
- MR(A) 재생 중 모델 B를 누르고 받기 전에 [보컬]을 누르면 → before: A의 보컬로 바뀜 / after: B의 보컬로 바뀜. 받는 동안 "보컬 · B 불러오는 중…".
- 재생 시작 실패(오디오 장치 등) → before: ⏸로 보이는데 소리 없음 / after: "맛보기를 재생하지 못했습니다." 오류와 ▶.
- 오류가 남은 상태에서 다른 듣기·모델을 고르면 → 오류가 사라짐.

## 4. 빈틈·확인 못 한 것

- LOW 1에는 되돌리면 실패하는 테스트가 없음. 테스트 하네스는 렌더와 effect를 한 번에 돌려서 "한 렌더 동안만 어긋남"을 관찰할 수 없음.
  - 대신 라디오를 `player.valid`로 그리게 바꿔, 라디오와 재생기 상태가 같은 값에서 나오도록 구조로 보장함.
  - 기존 테스트(목록에서 빠지면 멈춤, 원곡이 가리키는 결과 교체 등)는 새 경로로 그대로 통과함.
- 실제 앱·실제 소리·Windows·실제 모델 실측은 호출 세션 몫으로 남김.
- 가짜 AudioContext 기준이라 실제 resume 실패 모양(오류 종류)은 확인하지 못함.
- LOW 5(곡 목록 삭제 409)는 이전처럼 고치지 않음.

## 5. 게이트와 되돌림 확인

게이트 (레포 루트, 파이프 없이):

```
uv run pytest -q             EXIT=0  (709 passed, 11 skipped)
uv run ruff check .          EXIT=0
uv run ruff format --check . EXIT=0
uv run mypy                  EXIT=0
cd app && pnpm test          EXIT=0  (481 passed — r6 471 + 10)
cd app && pnpm typecheck     EXIT=0
cd app && pnpm lint          EXIT=0
cd app && pnpm build         EXIT=0
```

각각 되돌려 `tastePlayer.test.ts`·`tasteEngine.test.ts`·`tastePanel.test.tsx`(68개)를 실행한 뒤 원복:

| 항목 | 되돌린 내용 | 결과 |
|---|---|---|
| MEDIUM 1 | resume 뒤 최신 `looping` 대신 호출 때 값 | EXIT=1, 1 failed(엔진 "resume을 기다리는 중 켠 반복이 새 소스에 적용된다") |
| MEDIUM 2 | 표시·▶ 비활성을 받기 목록 기준으로, ⏸를 playing에서만 | EXIT=1, 1 failed(패널 "받는 중에는 ⏸로 취소할 수 있고…") |
| MEDIUM 3 | 합칠 기준을 지금 소리(`phase.sel`)로 | EXIT=1, 2 failed(리듀서 "전환 대기 중 다른 축을 누르면…", 패널 "재생 중 모델을 바꾸고 받기 전에 보컬을…") |
| LOW 2 리듀서 | `startFailed` 무시 | EXIT=1, 2 failed(리듀서·패널) |
| LOW 2 패널 | `start` 실패를 삼킴 | EXIT=1, 1 failed(패널 "재생을 시작하지 못하면…") |
| LOW 3 | 대기 중 예약 위치 반환 제거 | EXIT=1, 1 failed(엔진 "resume을 기다리는 동안 위치는…") |
| LOW 3 | resume 실패 때 예약 지우기 제거 | EXIT=1, 1 failed(엔진 "resume이 실패하면…") |
| LOW 4 | 오류를 지우지 않음 | EXIT=1, 1 failed(리듀서 "멈춘 상태에서 다른 소리를 고르면…") |
| LOW 4 | 같은 선택에도 오류를 지움 | EXIT=1, 같은 테스트 1 failed |

원복 뒤 68 passed.
