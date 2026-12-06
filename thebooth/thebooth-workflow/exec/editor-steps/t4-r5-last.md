# T4 r5 보고 — 점선 높이 흔들림 수정

작업 위치: thebooth-code-8 (feat/editor-steps, HEAD 3c44a6c 그대로, 커밋 안 함)

## 변경 파일
- app/src/renderer/src/features/songs/RubyPreview.tsx
  - 모든 가나 버튼에 `KANA_BORDER_CLASS_NAME`('border-b border-dashed')를 항상 둔다. 불확실하면 `UNCERTAIN_CLASS_NAME`('border-slate-400'), 아니면 'border-transparent'로 색만 바꾼다.
  - JSDoc에 두 가지를 적었다: 참고 표시라 대비를 일부러 낮췄다(slate-400, 흰 배경에서 약 2.4:1), 높이를 고정하려고 색만 바꾼다.
- app/tests/uiMigration.test.tsx — 상수 단언 갱신. 확실한 묶음을 포함한 모든 가나가 border-b·border-dashed를 갖고, 색만 slate-400/transparent로 갈리는지 확인

## 동작 변경 (before → after)
- 불확실 묶음의 가나를 처음 고칠 때: 전에는 점선 테두리가 빠지면서 가나 버튼 높이가 1px 줄어 줄이 흔들렸다 → 이제 테두리는 그대로 두고 색만 투명해져 높이가 같다.
- 확실한 묶음의 가나: 보이지 않는 1px 테두리가 생겨, 불확실 묶음과 높이가 같아졌다(눈에 보이는 변화는 없음).
- 점선 색·조건(불확실이면 긋고, 고치면 뗌)은 r4와 같다.

## 변이
되돌리고 관련 테스트를 돌린 뒤 복원했다(diff 확인). 3개 모두 EXIT=1.
- 붙였다 떼는 방식으로 되돌림
- 확실한 묶음 색을 slate-400으로
- 고쳐도 점선 유지

## 게이트 (thebooth-code-8)
- npm run typecheck — EXIT=0
- npm run lint — EXIT=0
- npm test — EXIT=0 (71 files, 780 tests)
- uv run pytest -q — EXIT=0 (812 passed, 11 skipped)
- uv run ruff check — EXIT=0
- uv run mypy src — EXIT=0
- 게이트 뒤: align 9개 그대로, write-failures.log 없음, 브랜치 feat/editor-steps, HEAD 3c44a6c
