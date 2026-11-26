# editor/s4 r5 보고 — 맛보기 4차 리뷰(FAIL) 반영

브랜치 `feat/editor-taste` 그대로, 커밋하지 않음. 패키지·lock·manifest 변경 없음, 사용자 폴더는 읽지 않음. 사이드카(Python)는 바꾸지 않음.

## 1. 변경 파일 (r4 대비)

- `app/src/renderer/src/features/editor/tasteEngine.ts`
  - 다른 소리로 전환할 때 감쇠를 `cancelScheduledValues(now)` + `setValueAtTime(값, now)`로 새 소스 시작 전에 확정(r4의 `setTargetAtTime` 램프를 되돌림). 정책 JSDoc 갱신.
  - 반복 토글은 지금 소스의 `loop`·`loopStart`·`loopEnd`만 바꿈(다시 시작하지 않음).
- `app/src/renderer/src/features/editor/TastePanel.tsx`
  - ▶ 처리를 `startPlayback`으로 정리: 요청하는 순간 선택을 고정하고(`setSound`·`setListen`·`setChosen`), 받는 중에도 기다리는 소리를 화면 선택 기준으로 씀.
  - 받는 중 고른 결과가 목록에서 빠지면 시작하지 않음.
  - 받는 중 `choose`는 앞 요청을 버리고 마지막 선택으로 이어 재생.
  - 정지 effect는 기다리는 소리도 정리(`keepShown`).
  - `activeRef` 재검사 제거(아래 2절).
  - 메타데이터로 곡 길이를 알게 되면, 재생 위치가 있어도 기본값에 상한을 적용.
- `app/tests/tastePanel.test.tsx`
  - 가짜 AudioParam을 예약 이벤트(`setValueAtTime`·`setTargetAtTime`·`cancelScheduledValues`)를 시각별로 계산하는 것으로 바꿈.
  - r4 감쇠 테스트를 "새 소스 start 시각의 master×node ≤ 1"과 "램프 없음"으로 바꿈.
  - 반복 토글 테스트에 "소스 수 그대로"를 추가하고, LOW 2 단언을 추가함.
  - 새 테스트 6개.

## 2. 판단 사항

- **[HIGH 1] 전환 시 클리핑**
  - 다른 소리로 전환하면 옛 소스를 멈추고 약 20ms 무음 뒤 새 소스가 시작된다. 그 무음 틈(`now`)에서 예약된 변화를 지우고 새 감쇠를 즉시 확정하므로 새 소스의 첫 샘플부터 master×node ≤ 1이다.
  - 같은 소리를 다시 시작할 때 감쇠를 유지하는 규칙(r4 MEDIUM 1)은 그대로다.
  - 멈춘 상태에서도 같은 방식(`cancelScheduledValues` + `setValueAtTime`)으로 바꾼다.
  - JSDoc에 정책과 "램프를 쓰지 않는 이유"(시작 뒤에도 덜 내려가 클리핑되고, 옛 소리는 이미 끊겨 들리는 효과가 없음)를 적었다.
- **[HIGH 2] 받는 중 화면 선택** — 두 가지를 함께 했다.
  - `startPlayback` 시작 때 선택을 고정한다: `setChosen(tasteId)`, `setListen`, 그리고 기다리는 소리를 `sound`로 둔다.
  - 화면 표시 기준을 `playing && sound`에서 `sound`(재생 중이거나 기다리는 중)로 바꿨다.
  - 받는 중 고른 결과(MR·보컬)가 목록에서 빠지면 기존 감지 effect(`soundGone`)가 받는 중에도 동작해서, `wanted`를 비우고 엔진을 멈춘다. 응답이 와도 시작하지 않고 오류도 띄우지 않는다.
- **[MEDIUM 1] 받는 중 전환**
  - `choose` 때 엔진이 재생 중이 아니고 요청이 기다리는 중이면 `engine.pause()`로 세대를 올린다(앞 요청은 받기 뒤 `wanted` 검사에서, 또는 resume 뒤 세대 검사에서 멈춤).
  - 그다음 마지막 선택으로 `startPlayback`을 다시 부른다.
- **[MEDIUM 2] 받는 중·resume 대기 중 정지**
  - 받는 단계에서는 `wanted`로 막는다. 정지 effect가 `active=false`와 `stopToken` 두 경우 모두 `wanted`를 비운다.
  - `context.resume()` 대기 단계에서는 엔진 세대 검사(`TasteEngine.play`의 `requested !== generation`)로 막는다. 정지 effect가 항상 `engine.pause()`로 세대를 올린다.
  - r4에 있던 패널 쪽 `activeRef` 재검사 두 곳은 위 두 장치와 완전히 겹쳐(정지는 항상 `wanted` 비움과 세대 올림을 함께 한다) 지웠다. 리뷰 지적대로 지워도 통과하던 코드라서다. 대신 각 장치를 지우면 빨간불이 나는 테스트를 넣었다(5절).
- **[LOW 1] 반복 토글**
  - 소스를 다시 시작하지 않고 `loop`만 바꾼다. 끊김이 없고 위치·감쇠도 그대로다.
  - 반복을 끌 때 이미 한 바퀴 돌았으면 위치 계산이 틀어지지 않도록 기준(`offset`·`startedAt`)을 지금 위치로 다시 잡는다.
- **[LOW 2]** 원곡 재생 중 결과가 빠지면 모델 라디오 체크가 남은 유효 결과로 바뀌는 것을 단언하는 테스트를 넣었다.
- **[LOW 3]** 지적 위치는 `MakeModal.tsx:150`이지만 기본값은 `TastePanel`의 메타데이터 콜백이 정하므로 그쪽을 고쳤다. 사용자가 고치지 않았으면 재생 위치가 있어도 `initialTasteStart(위치, 메타데이터 길이)`로 다시 잡는다(길이−20 상한 적용). `MakeModal`은 그대로다.

## 3. 사용자에게 보이는 동작 변화 (r4 대비)

- 재생 중 감쇠가 달라지는 전환(예: 원곡 배율 1.5 → 배율 3인 보컬) → before: 새 소리 시작 순간 실효 피크 1.67(지수 램프라 1 근처까지 천천히 내려감, 클리핑) / after: 시작부터 피크 ≤ 1. 램프가 없어지지만 원래 20ms 무음 틈 뒤에 시작하므로 들리는 차이는 없는 것으로 봄(실제 청취 미확인).
- [반복]을 켜고 끄면 → before: 약 20ms 끊김 / after: 끊김 없음.
- 모델을 고르지 않은 채 ▶ 뒤 받는 중에 Modal 선택 모델의 결과가 오면 → before: 화면이 새 결과로 바뀌었다가 재생 시작 때 원래대로 돌아옴 / after: 받는 중에도 고른 결과 그대로.
- ▶ 뒤 받는 중 그 결과가 목록에서 빠지면 → after: 재생이 시작되지 않고 ▶로 돌아옴(오류 문구 없음).
- ▶ 뒤 받는 중에 듣기·모델을 바꾸면 → before: 아무 소리도 안 나고 ▶로 돌아감 / after: 마지막 선택으로 재생됨.
- 편집기 재생 위치가 있고 곡 길이를 원곡 메타데이터로 알게 될 때(분리 전 곡에서 재생 위치가 있는 드문 경우) → before: 기본값이 그 위치 그대로 / after: `내림(길이 − 20)` 상한 적용(사용자가 고치지 않았을 때만).

## 4. 빈틈·확인 못 한 것

- 실제 앱·실제 소리(전환 틈, 반복 토글, 감쇠 확정)·Windows·실제 모델 실측은 호출 세션 몫으로 남김.
- 가짜 AudioParam은 Web Audio 계산을 흉내 낸 것이다. 실제 브라우저의 `setValueAtTime` 적용 시점(렌더 퀀텀 경계)은 확인하지 못함. 새 소스가 `now + 0.02`에 시작하므로 약 20ms 여유가 있다.
- HIGH 2는 두 겹(시작 때 선택 고정 + 기다리는 소리 기준 표시)이다. 표시 기준만 되돌리면 빨간불, 선택 고정만 되돌리면 표시 기준이 막아 통과, 둘을 함께 되돌리면 빨간불(5절).
- "받는 중 결과가 빠짐"은 `soundGone` 외에도, 우연히 엔진 버퍼 정리 때문에 "음원이 아직 준비되지 않았습니다" 오류로 끝나는 경로가 있다. 그래서 테스트에 "오류 없음"을 넣어 `soundGone`이 막는지를 고정했다.
- LOW 5(곡 목록 삭제 409)는 이전처럼 고치지 않음.

## 5. 게이트와 회귀 확인

게이트 (레포 루트, 파이프 없이):

```
uv run pytest -q             EXIT=0  (709 passed, 11 skipped)
uv run ruff check .          EXIT=0
uv run ruff format --check . EXIT=0
uv run mypy                  EXIT=0
cd app && pnpm test          EXIT=0  (447 passed — r4 441 + 6)
cd app && pnpm typecheck     EXIT=0
cd app && pnpm lint          EXIT=0
cd app && pnpm build         EXIT=0
```

수정을 되돌리면 실패하는지 확인 (각각 되돌려 `tastePanel.test.tsx` 실행 → 원복):

| 항목 | 되돌린 내용 | 결과 |
|---|---|---|
| HIGH 1 | 전환 때 `setTargetAtTime(…, 0.05)` 램프로 되돌림 | EXIT=1, 2 failed(감쇠 테스트 둘: 시작 시각 master×node ≤ 1) |
| HIGH 2(표시+고정) | 표시 기준 `playing && sound` + 시작 때 `setChosen`·`setListen` 제거 | EXIT=1, 1 failed("모델을 고른 적 없이 받는 중…") |
| HIGH 2(빠짐) | `soundGone`을 재생 중에만 | EXIT=1, 1 failed("받는 중 고른 결과가 목록에서 빠지면…") |
| MEDIUM 1 | 받는 중 `choose` 이어받기 제거 | EXIT=1, 1 failed("받는 중에 듣기를 바꾸면…") |
| MEDIUM 2(받는 중) | 정지 effect의 `wanted.current = null` 제거 | EXIT=1, 2 failed(`active=false` 경로, `stopToken` 경로) |
| MEDIUM 2(resume 대기) | `TasteEngine.play`의 세대 검사 제거 | EXIT=1, 1 failed("컨텍스트 resume을 기다리는 중에 숨겨지면…") |
| LOW 1 | 반복 토글 때 소스 다시 시작 | EXIT=1, 1 failed(반복 토글 테스트) |
| LOW 2 | 원곡 재생 중 `sound.tasteId` 교체 effect 제거 | EXIT=1, 1 failed(라디오 체크 단언) |
| LOW 3 | 메타데이터 상한을 재생 위치 0일 때만 | EXIT=1, 1 failed("재생 위치가 있고 곡 길이를 메타데이터로…") |

참고: HIGH 2의 "시작 때 선택 고정"만 되돌리면 EXIT=0(표시 기준이 막음). 두 겹을 함께 되돌리면 위 표처럼 빨간불.

원복 뒤 `tastePanel.test.tsx` 34 passed.
