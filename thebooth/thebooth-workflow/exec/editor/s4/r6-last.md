# editor/s4 r6 보고 — 맛보기 재생기를 상태 기계로 정리

브랜치 `feat/editor-taste` 그대로, 커밋하지 않음. 패키지·lock·manifest 변경 없음, 사용자 폴더는 읽지 않음. 사이드카(Python)는 바꾸지 않음.

## 1. 변경 파일 (r5 대비)

- `app/src/renderer/src/features/editor/tastePlayer.ts` (새 파일) — 순수 상태 기계 `reduce(state, event) → { state, effects }`, `visible(state)`, `keyOf`, `initialPlayer`, `isLoading`.
- `app/src/renderer/src/features/editor/tasteEngine.ts` — 다시 씀. 상태 기계의 effects만 실행함(`load`·`start`·`stop`·`setLoop`·`release`·`close`, 읽기는 `position`·`playing`·`has`).
  - 지운 공개 API: `seek`·`select`·`reset`·`play`·`pause`·`setKnownGains`·`attenuation`·`duration`·`size`·`current`.
  - 감쇠를 계산하던 코드는 상태 기계로 옮김.
- `app/src/renderer/src/features/editor/TastePanel.tsx` — 재생 관련 상태(`wanted`·`sound`·`chosen`/`listen`·`loop`·`loadingCount`·`playError`·`keepShown`·`listenable`·각종 보정 effect)를 모두 지움. `player` 상태 하나 + `dispatch`(리듀서 실행 → effects 실행기)로 바꿈.
  - 외부 변화는 이벤트로 넘김: 구간 → `changeStart`, 결과 목록 → `resultsChanged`, Modal 모델 → `preferredModel`, 단계 이탈·숨김·만들기 → `stop`, 언마운트 → `close`, 작업 완료 → `prefer`.
  - 작업 대기열·받기·상태 줄 부분은 그대로.
- 테스트
  - `app/tests/tastePlayer.test.ts` (새 파일, 14개): 불변식 단위 테스트 9개 + 무작위 순서 테스트 5개(시드 1~5, 각 400단계).
  - `app/tests/tasteEngine.test.ts` (새 파일, 5개).
  - `app/tests/tastePanel.test.tsx`: 기존 34개를 고치지 않고 모두 유지 + 새 테스트 5개(리뷰 지적 재현).

## 2. 상태 기계

### 상태 (`PlayerState`)

| 필드 | 뜻 |
|---|---|
| `phase` | `idle` / `loading(sel, startAt)` 기다리는 소리와 시작 위치 / `playing(sel, next)` 지금 소리, 받는 중인 다음 소리(전환 대기, 없으면 null) |
| `selected` | 사용자가 고른 선택(`{listen: mr\|vocals\|source, tasteId}`). idle일 때 보이는 선택. 멈추면 듣던 소리로 바뀜 |
| `segment` | 지금 구간 시작(초) 또는 null |
| `valid` | 지금 구간의 유효 결과(id·모델·배율 mr/vocals/mix) |
| `preferredModel` | Modal에서 고른 모델(선택이 비었거나 무효일 때 기본값) |
| `prefer` | 멈춘 상태에서 고를 새 결과(작업 완료). 재생·받는 중에는 버림 |
| `loop` | 반복 켬/끔 |
| `position` | 멈춘 위치 = 다음 ▶ 시작 위치 |
| `loaded` | 받은 버퍼의 배율(key별). 엔진 버퍼 집합과 같음 |
| `loading` | 받는 중인 key 목록(겹친 받기를 셈 → "불러오는 중") |
| `last` | 마지막으로 시작한 key와 그때 쓴 감쇠 |
| `error` | 지금 기다리던 소리의 받기 실패 문구 |

### 이벤트 → 동작

| 이벤트 | idle | loading | playing |
|---|---|---|---|
| `play` | 보이는 선택을 고정. 받았으면 `start`, 아니면 `load` → loading. `beforePlay`(편집기 믹서 정지) | 무시 | 무시 |
| `pause`/`stop`(위치) | 무시 | 버리고 idle(늦은 응답은 시작 안 함) | `stop` → idle, 듣던 소리를 `selected`로 |
| `choose(sel)` | `selected`만 바꿈, **effects 없음** | 기다리는 소리를 바꿈(받았으면 바로 `start`, 아니면 `load`) | 같은 key면 표시만, 받았으면 `start`(같은 위치), 아니면 `load`하고 `next`로 대기(지금 소리 유지) |
| `loaded(key)` | 버퍼만 기록 | 기다리던 key면 `start(startAt)` → playing | `next` key면 `start(현재 위치)` |
| `loadFailed(key)` | 기록만(오류 없음) | 기다리던 key면 idle + 오류 | `next` key면 `next` 버리고 오류 |
| `resultsChanged(valid)` | 무효 선택은 유효 기본값으로 | MR/보컬이 빠지면 버리고 idle, 원곡은 가리키는 결과만 바꿈 | MR/보컬이 빠지면 `stop` → idle, 원곡은 유지하고 가리키는 결과만 바꿈. `next`가 빠지면 버림 |
| `prefer(id)` | 유효하면 고름(아직 목록에 없으면 다음 `resultsChanged`까지 기다림) | 버림 | 버림 |
| `toggleLoop` | `loop` 반전 | `loop` 반전(시작 때 적용) | `loop` 반전 + `setLoop`(지금 소스의 loop만) |
| `changeStart(다른 구간)` | idle, 위치 0, 결과·`last` 비움, `release` | 같음 | `stop` + 같음 |
| `ended` | — | — | idle, 위치 0 |
| `close` | 기록 비움 + `close` | 같음 | 같음 |
| `preferredModel` | 기본값 모델만 바꿈 | 같음 | 같음 |

- **effects**: `beforePlay` · `load(key)` · `start(key, 위치, loop, 감쇠)` · `stop` · `setLoop` · `release(keep)` · `close`.
- **감쇠 정책**
  - `start`의 감쇠는 `last.key === key`면 그때 값 그대로.
  - 아니면 `1/max(1, 유효 결과 배율, 받은 버퍼 배율)`.
  - 엔진은 옛 소스를 멈춘 뒤 새 소스 시작 전에 `cancelScheduledValues` + `setValueAtTime`으로 확정함(r5 방식, 램프 없음).
- **엔진의 resume 대기 중 stop**: `start`가 세대를 올리고 resume 뒤 세대를 비교하므로 시작하지 않음.

## 3. 불변식과 지키는 테스트

| 불변식 | 단위·무작위 테스트 (`tastePlayer.test.ts`) | 화면·엔진 테스트 |
|---|---|---|
| 1 보이는 선택 = playing·loading·idle 규칙, 늘 유효 목록 안 | "idle은 고른 선택, loading은 기다리는 소리…", "목록에서 빠지면: idle은 다른 유효 선택…", 무작위 5개 | 패널: 재현 1·2, "모델을 고른 적 없이 받는 중…", "받는 중 고른 결과가 목록에서 빠지면…", "원곡을 듣는 중 가리키던 결과가 빠지면…", "재생 중인 결과가 목록에서 빠지면 멈춘다" |
| 2 idle에서 choose는 재생 시작 안 함 / loading은 이어받기 / playing은 전환 | "idle에서는 재생을 시작하지 않는다", "loading 중에는 마지막 선택으로…", "playing 중에는 같은 위치에서 전환…", 무작위 | 패널: **"멈춘 상태에서 듣기·모델을 바꾸면 재생을 시작하지 않는다(받던 음원이 늦게 와도)"**(리뷰 HIGH), "받는 중에 듣기를 바꾸면…", "모델·MR/보컬·원곡을 바꿔도 같은 위치에서…" |
| 3 stop 뒤 늦은 loaded는 시작 안 함, 늦은 loadFailed는 기다리던 key만 오류 | "stop 뒤 loaded는 시작하지 않고…", 무작위 | 패널: "음원을 받는 중 설정 단계를 벗어나면…", "받는 중 만들기를 누르면…", **"멈춘 뒤 늦게 실패한 받기는 오류를 띄우지 않는다"**(리뷰 LOW). 엔진: "resume을 기다리는 중 stop이 오면 시작하지 않는다". 패널: "컨텍스트 resume을 기다리는 중에 숨겨지면…" |
| 4 loop는 시작·전환 때 최신 값, 재생 중 토글은 loop만 | "받는 중 켠 반복이 시작 때 적용되고…" | 패널: **"받는 중 켠 반복이 재생 시작 때 적용된다"**(리뷰 MEDIUM), "반복 토글은 소스를 다시 시작하지 않고…". 엔진: "반복 중 위치는 한 바퀴마다 0부터이고…"(modulo, `setLoop` 기준 재설정) |
| 5 같은 key 재시작은 마지막 감쇠, 다른 key는 최대 배율로 시작 전에 확정 | "같은 key 재시작은 마지막 감쇠…", 무작위(재사용 감쇠 동일 + 감쇠×배율 ≤ 1) | 패널: **"멈췄다 같은 원곡을 다시 틀면 그 사이 새 결과가 와도 음량이 같다"**(리뷰 MEDIUM −9.5dB), "재생 중 새 결과가 와도 감쇠를 바꾸지 않고…", "배율이 1을 넘는 결과는…". 엔진: "감쇠는 새 소스 시작 전에 확정되어…" |
| 6 다른 구간은 엔진을 멈추고 idle | "다른 구간은 멈추고 idle…" | 패널: **"다른 구간으로 바꾸면 재생 중인 소스가 실제로 멈춘다"**(리뷰 MEDIUM, `stop` 호출과 위치 0 단언) |
| 7 close는 버퍼를 비우고 컨텍스트를 닫음 | 같은 테스트(기록 비움 + `close` effect) | 엔진: "release는 재생 중인 버퍼를 남기고, close는 버퍼를 비우고…"(`has` false). 패널: "…닫으면 놓는다"(컨텍스트 closed) |

- 무작위 테스트는 시드 고정 mulberry32로 이벤트 열 가지를 섞음: play·choose·loaded·loadFailed(받는 중 key를 무작위 순서로)·resultsChanged(결과 셋 중 무작위 부분집합)·pause·stop·ended·toggleLoop·prefer·changeStart.
  - 매 단계 1·2·3·5와 "playing이면 그 key의 버퍼가 받은 목록에 있음"을 확인함.
  - 각 시드에서 시작 10회 초과, 같은 key 재시작·전환·멈춘 뒤 늦은 loaded가 한 번 이상 지나갔는지도 단언해, 의미 있는 경우를 실제로 거쳤는지 고정함.
- 리뷰가 짚은 생존 변이
  - `keepShown`·`listenable` 검사·`soundGone` 같은 보정 effect는 새 구조에서 사라짐. `visible()`과 리듀서 규칙이 대신함.
  - `setLoop` 기준 재설정, 반복 위치 modulo, `onended` 세대 검사, `release`의 재생 중 버퍼 보존은 엔진 테스트로 고정함(5절 E1~E4).
  - 엔진의 안 쓰는 공개 API는 지웠음. 남은 `has`는 엔진 테스트에서 씀.

## 4. 판단 사항·사용자에게 보이는 동작 변화

- 기존 패널 테스트 34개는 하나도 고치지 않고 그대로 통과함(동작 유지).
- 리뷰 지적에 따른 변화 (r5 대비)
  - ▶ 뒤 받는 중 멈춤(단계 이탈·만들기 등)이 된 뒤 듣기·모델을 바꾸면 → before: 늦게 온 음원으로 재생이 시작될 수 있었음 / after: 표시만 바뀌고 재생하지 않음.
  - 받는 중 [반복]을 켜면 → before: 재생 시작 때 꺼진 값으로 덮일 수 있었음 / after: 켠 채로 시작함.
  - ⏸ 뒤 같은 원곡을 다시 ▶하면 → before: 그 사이 배율이 큰 결과가 왔으면 −9.5dB로 작아짐 / after: 같은 음량. 다른 소리로 바꿀 때만 새 감쇠를 씀.
  - 멈춘 뒤 늦게 실패한 받기 → before: 오류 문구가 뜰 수 있었음 / after: 기다리던 소리일 때만 오류.
- 그 밖의 정리
  - `loaded` 시점에 이미 다른 구간이거나 목록에서 빠진 결과면 버퍼를 바로 놓음.
  - 재생 중 MR/보컬을 바꿀 때는 받는 동안 지금 소리를 유지하다가 받으면 같은 위치에서 바꿈(r4와 같음).
  - 그 사이 표시는 지금 소리(불변식 1)라서, 라디오가 받기가 끝난 뒤에 옮겨 감. 전에는 라디오가 먼저 옮겨 갔음.

## 5. 게이트와 되돌림(변이) 확인

게이트 (레포 루트, 파이프 없이):

```
uv run pytest -q             EXIT=0  (709 passed, 11 skipped)
uv run ruff check .          EXIT=0
uv run ruff format --check . EXIT=0
uv run mypy                  EXIT=0
cd app && pnpm test          EXIT=0  (471 passed — r5 447 + 24: tastePlayer 14, tasteEngine 5, tastePanel 5)
cd app && pnpm typecheck     EXIT=0
cd app && pnpm lint          EXIT=0
cd app && pnpm build         EXIT=0
```

각각 되돌려 `tastePlayer.test.ts`·`tasteEngine.test.ts`·`tastePanel.test.tsx`(58개)를 실행한 뒤 원복:

| 변이 | 결과 |
|---|---|
| M1 idle에서 choose가 재생 시작 | EXIT=1, 8 failed(단위 "idle에서는…", 무작위 시드 5개, 패널 2) |
| M2 loading 중 choose가 받기를 버림 | EXIT=1, 4 failed |
| M3 멈춘 뒤 늦은 loaded가 보이는 선택으로 시작 | EXIT=1, 7 failed(단위·무작위) |
| M4 늦은 loadFailed도 오류 표시 | EXIT=1, 7 failed(단위·무작위) |
| M5 시작 때 loop를 최신 값 대신 false | EXIT=1, 2 failed(단위·패널) |
| M6 같은 key 재시작에도 감쇠 다시 계산 | EXIT=1, 7 failed(단위·무작위·패널) |
| M7 loading 중 빠진 결과를 버리지 않음 | EXIT=1, 5 failed |
| M8 원곡이 가리키는 결과를 맞추지 않음 | EXIT=1, 7 failed |
| M9 다른 구간으로 바꿀 때 엔진 stop 없음 | EXIT=1, 2 failed(단위·패널) |
| E1 `setLoop` 기준 재설정 제거 | EXIT=1, 1 failed(엔진) |
| E2 반복 위치 modulo 제거 | EXIT=1, 1 failed(엔진) |
| E3 `onended` 세대 검사 제거 | EXIT=1, 1 failed(엔진) |
| E4 `release`의 재생 중 버퍼 보존 제거 | EXIT=1, 1 failed(엔진) |
| E5 `start`의 resume 뒤 세대 검사 제거 | EXIT=1, 2 failed(엔진·패널) |
| E6 반복 토글이 소스를 다시 시작 | EXIT=1, 2 failed |
| E7 감쇠를 `setTargetAtTime` 램프로 | EXIT=1, 8 failed |
| E8 close가 버퍼를 비우지 않음 | EXIT=1, 1 failed(엔진) |

- 처음 돌렸을 때 `keepKeys`에 "재생 중 key를 추가로 넣는 줄"은 지워도 통과했음(재생 중 소리는 불변식 1로 늘 유효 목록 안). 중복이라 지웠고, 무작위 테스트가 "playing이면 그 버퍼가 남아 있음"을 매 단계 단언함.
- 원복 뒤 58 passed.

## 6. 빈틈·확인 못 한 것

- 실제 앱·실제 소리(전환 틈·반복·감쇠)·Windows·실제 모델 실측은 호출 세션 몫으로 남김.
- 테스트의 가짜 AudioParam·AudioContext는 Web Audio를 흉내 낸 것이다. 렌더 퀀텀 경계 같은 실제 타이밍은 확인하지 못함.
- 무작위 테스트는 리듀서 수준이다. 엔진의 비동기 순서(받기 완료와 resume이 겹치는 경우)는 개별 테스트로만 다룸.
- LOW 5(곡 목록 삭제 409)는 이전처럼 고치지 않음.
