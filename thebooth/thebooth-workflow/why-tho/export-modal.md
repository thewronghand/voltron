# 내보내기 모달

## 저장 폴더를 다시 고르면 모달의 이전 안내를 지운다
- 결정: 저장 폴더를 다시 고르는 순간 모달의 이전 쓰기 실패 안내를 지운다. 새 폴더도 막히면 ExportForm이 폴더 줄 아래에 안내를 띄운다.
- 이유: 중복 방지(원래 주석 표현). 모달 안내와 ExportForm의 폴더 줄 안내가 함께 남지 않게 한다.
- 관련 코드: `app/src/renderer/src/features/songs/ExportModal.tsx`, `ExportForm.tsx`.

## 내보내는 중에는 아이콘으로 진행 표시를 다시 연다
- 결정: 내보내기가 도는 중이면 아이콘으로 진행 표시를 다시 열 수 있다.
- 이유: 사용자 결정 4(원래 주석 표기).
- 관련 코드: `app/src/renderer/src/features/songs/songLogic.ts`.
