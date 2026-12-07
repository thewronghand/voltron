# 만들기 모달

## 분리·음표가 끝난 뒤의 실패는 정렬 단계 실패로 본다
- 결정: 만들기 작업이 실패했는데 분리·음표가 ready이고 (실패 detail이 alignment이거나 가사가 있으면) 정렬 단계 실패로 처리한다.
- 이유: 정렬기의 일반 예외는 detail이 없다. 이 판정의 오분류 사례는 `planning/01-알려진-한계.md` 3번.
- 관련 코드: `app/src/renderer/src/features/editor/MakeModal.tsx` `MakeModal`(`finishedJob` → `setAlignmentFailure`).
