프리셋 추가·수정과 삭제 확인을 팝오버로 옮기고, 직접 입력한 로고 검색어로 재검색하도록 바꿨습니다. 저장소 스키마와 백업 형식은 유지했습니다.

변경 파일:

- [PresetsDialog.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/PresetsDialog.tsx), [PresetForm.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/PresetForm.tsx)
- [commons.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/commons.ts)
- [globals.css](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/globals.css), [providers.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/providers.tsx), [page.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/page.tsx)
- [commons.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/__tests__/commons.test.ts), [PresetForm.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/__tests__/PresetForm.test.ts)

팝오버는 Astryx의 수동 닫힘 모드를 사용합니다. 수정 전 바깥 클릭은 폼을 닫고, 수정 후에는 무시하며 저장·취소·Esc로 닫습니다. 수정 중에는 모달 백드롭도 닫힘을 막습니다. 백업 복원은 기존 모달 내 확인 단계를 유지했습니다.

카메라·필름 목록과 로고 결과에는 Astryx `ScrollableArea`를 사용했습니다. 성공 알림은 앱의 `LayerProvider`가 관리하는 토스트로 표시하고, 실패는 오류 Banner로 표시합니다. Chromium에서는 8px의 각진 스크롤바를 확인했습니다. Firefox는 표준 `scrollbar-width`와 `scrollbar-color`를 사용하며, 이 표준에는 썸 반경을 지정하는 속성이 없어 각진 모서리를 보장할 수 없습니다. Firefox 화면은 확인하지 않았습니다.

별도 브라우저에서 실제 `Minolta` 검색 결과 24개 중 후보를 선택해 저장했고, 로고·프리셋 저장 토스트를 확인했습니다. 카메라와 필름을 각각 22개 추가했을 때 두 목록이 독립적으로 스크롤됐으며, 임시 데이터와 테스트 로고는 삭제했습니다. 선택한 카메라 삭제 후 편집기가 ‘선택 안 함’으로 돌아가는 것과 백업 내보내기·복원 토스트도 확인했습니다.

- `pnpm typecheck` — EXIT=0
- `pnpm lint` — EXIT=0
- `pnpm test` — EXIT=0, 테스트 30개 실행
- `pnpm build` — EXIT=0

`feat/mvp`를 유지했고 커밋하지 않았습니다.