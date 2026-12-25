# 타임라인 배치 검사 ↔ 자막 배치(Python) 불변식

T5 r2에서 테스트 대신 불변식으로만 기록한다. 사이드카의 `subtitles._blocks`를 부르려면 LyricUnit·Alignment 픽스처가 필요해, TS 검사와 같은 입력을 양쪽에 넣는 테스트를 이번 범위에서 만들지 않았다.

## 편집기 배치 검사는 subtitles._blocks와 같은 계산·같은 순서·엄격 비교를 쓴다
- 결정: 편집기의 같은 자리(앞앞 블록) 배치 검사는 사이드카 자막 배치와 같은 식을 TS로 다시 계산한다. 원래 주석: 두 계산 모두 `subtitles._blocks`와 같은 순서와 엄격한 `show > end` 비교를 쓴다.
- 이유: 원래 주석에 이유는 적혀 있지 않다. 이 불변식이 깨지면 편집기가 보이는 배치 오류·경고와 내보내기의 실제 배치(또는 배치 불가 예외)가 달라진다.
- 관련 코드: `app/src/renderer/src/features/editor/timelineLogic.ts` `sameSlotIssues`, `outputShow`, `firstPassRange`, `outputRange` ↔ `src/thebooth/subtitles/blocks.py` `place_blocks`, `src/thebooth/timing.py` `edit_rows`, `src/thebooth/timing_batch.py` `prepare_batch`.

맞아야 하는 값(블록 i, 앞앞 블록 i−2):

- show = max(start − 1, 0), hide = end + 0.6. start·end는 첫 글자 시작·마지막 글자 끝이다.
- i ≥ 2면 show = max(show, 앞앞 블록 hide).
- start − show < 0.2면 앞앞 블록 hide = min(앞앞 hide, max(앞앞 마지막 글자 끝, start − 0.2))로 줄이고 show = 그 hide.
- show > end(엄격 비교)면 배치할 수 없다(Python은 ValueError, TS는 두 블록에 `unplaceable` 오류).
- 내보내기는 두 번 계산한다. 첫 계산(`timing._blocks`)은 span 없는 기존 chars를 빼고 자동 시각을 쓴다. 두 번째 계산은 수정된 블록의 글자 시각(overrides)을 쓴다. TS의 `firstPassRange`가 첫 계산, `outputRange`가 두 번째 계산에 해당하고 두 번 모두 검사한다.
