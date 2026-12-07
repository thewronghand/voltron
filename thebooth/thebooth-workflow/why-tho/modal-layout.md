# 모달 배치

## 가사 단계의 이동 버튼은 모달 푸터에 둔다
- 결정: 만들기 모달·가사 편집 창의 가사 단계 이동 버튼(다음·이전·저장하고 정렬 등)은 본문이 아니라 모달 푸터에 둔다.
- 이유: 블록이 많아도 스크롤하지 않고 넘어가게.
- 관련 코드: `app/src/renderer/src/features/editor/MakeModal.tsx`, `EditorScreen.tsx`(가사 편집 창), `app/src/renderer/src/features/songs/LyricsEditor.tsx`(푸터 대상).

## 가사 편집 창 본문 아래에 여백을 둔다
- 결정: 본문 맨 아래에 여백을 두고, 푸터 구분선은 다른 모달처럼 slate-200을 쓴다.
- 이유: 맨 아래로 스크롤해도 마지막 카드 테두리가 푸터 선에 붙어 두 줄로 보이지 않게.
- 관련 코드: `app/src/renderer/src/features/editor/EditorScreen.tsx`, `app/tests/editorFlow.test.tsx`.
