# 타임라인 글자 시각 편집

## 크기 조절 뒤 첫 글자가 0보다 조금 앞이면 0에 맞춘다
- 결정: 블록 크기 조절 결과 첫 글자 시작이 0보다 작으면 0으로 맞춘다.
- 이유: 부동소수 오차로 곡 처음(0)보다 아주 조금 앞이 되면 저장 검증(span[0] >= 0)에 걸린다.
- 관련 코드: `app/src/renderer/src/features/editor/timelineLogic.ts` `resizeBlock`, 사이드카 `src/thebooth/timing.py` `_blocks`(span 검증).
