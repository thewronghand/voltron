프리셋 추가·수정 화면을 Astryx Drawer로 바꾸고, 백업 버튼을 프리셋 모달 헤더로 옮겼습니다.

변경 파일:

- [PresetsDialog.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/PresetsDialog.tsx) — Drawer와 헤더 버튼 연결
- [PresetForm.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/PresetForm.tsx) — 기존 입력과 로고 검색을 Drawer 폼으로 이동
- [globals.css](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/globals.css) — Drawer 스크림, 목록 높이, 3열 로고 결과와 모바일 헤더 조정

Drawer는 오른쪽 끝에서 420px 폭으로 열립니다. 수정 전에는 `purpose="info"`, 수정 후에는 `purpose="form"`을 사용합니다. Drawer에만 `--color-overlay`를 적용해 스크림 불투명도를 기본 약 50%에서 약 25%로 낮췄습니다. 가져오기·내보내기는 `DialogHeader.endContent`에 배치했습니다.

새 브라우저 탭에서 Wikimedia 검색어를 `Minolta`로 바꿔 재검색하고 후보를 선택해 저장 토스트를 확인했습니다. 수정 후 스크림 클릭은 무시됐고, Esc는 Drawer만 닫았으며 포커스는 연 버튼으로 돌아갔습니다. 헤더의 내보내기와 가져오기·교체 확인도 동작했습니다. 카메라와 필름을 각각 22개 추가해 독립 스크롤을 확인한 뒤 임시 데이터를 삭제했습니다.

검증 결과:

- `pnpm typecheck`: **EXIT=0**
- `pnpm lint`: **EXIT=0**
- `pnpm test`: **EXIT=0** — 11개 파일, 30개 테스트
- `pnpm build`: **EXIT=0**

브라우저 확인은 Chromium에서 진행했으며 Firefox는 별도로 확인하지 않았습니다. 브랜치는 `feat/mvp`로 유지했고 커밋하지 않았습니다.