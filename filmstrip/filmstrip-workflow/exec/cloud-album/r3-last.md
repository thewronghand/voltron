T6·T7과 프리셋·로딩 후속 작업을 구현했습니다. **실기 확인 전에** [0002_photo_filename.sql](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/supabase/migrations/0002_photo_filename.sql)을 Supabase SQL Editor에서 실행해야 합니다. 다른 기기에서도 원본 파일명 기반으로 내보내기 위해 nullable 컬럼을 추가했습니다. 기존 사진은 파일명이 없어 사진 ID 기반 이름을 사용합니다.

**구현 판단**

- 모자이크는 12열이며 썸네일 비율에 따라 `<0.9 → 3칸`, `0.9~<1.25 → 4칸`, `1.25~<1.9 → 5칸`, `≥1.9 → 8칸`입니다. 사진 ID의 FNV-1a 해시를 7로 나눈 값이 0이면 2칸을 더하되 최대 8칸입니다. 768px 미만에서는 세로 3칸, 나머지 6칸입니다.
- 실제 컨테이너 폭에서 칸 너비를 구하고, `행 span = ceil((칸 너비 × 이미지 높이/너비 + 4px) / 4px)`로 계산합니다. 세로 간격은 4px 이상이며 행 단위 올림으로 4px 미만의 여유가 생길 수 있습니다.
- 앨범은 수정 시각 최신순으로 30장씩 **더 보기**로 불러옵니다. 썸네일 주소는 배치 발급하고 55분마다 갱신하며 이미지 오류 시 재요청합니다. 터치 화면에서는 동작 버튼을 항상 표시하고, 마우스 화면에서는 호버·포커스 시 표시합니다.
- 삭제는 재시도할 키를 남기기 위해 R2 객체를 먼저 삭제하고, 성공하면 키가 여전히 같은 DB 행을 삭제합니다. 모바일에서 파일 공유가 가능하면 공유 시트를 열고, 데스크톱 Chrome과 공유 미지원 기기에서는 다운로드합니다.
- 프리셋과 앨범 목록에는 스켈레톤, 앨범 저장에는 단계별 ProgressBar, 앨범 사진 열기에는 Spinner를 사용했습니다. 저장 완료는 토스트와 5초간 유지되는 고정 완료 표시로 알립니다. 백업 교체 확인은 별도 AlertDialog입니다.
- 로고 하나의 다운로드가 실패해도 나머지 프리셋은 반환합니다. 백업 교체 실패 시 현재 행이 참조하지 않는 이전 로고 키를 정리하고, 프리셋 저장 후 로고 정리만 실패하면 별도 경고를 표시합니다. 로그아웃 시 로고 캐시를 비웁니다.

**변경 파일**

- 화면: [page.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/page.tsx), [globals.css](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/globals.css), [AlbumGrid.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/AlbumGrid.tsx), [MosaicGrid.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/MosaicGrid.tsx), [MosaicDemo.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/MosaicDemo.tsx), [PresetsDialog.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/PresetsDialog.tsx)
- 데이터 처리: [mosaic.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/mosaic.ts), [album-gallery.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/album-gallery.ts), [album.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/album.ts), [presets-repo.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/presets-repo.ts), [storage-objects.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/storage-objects.ts), [storage.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/storage.ts)
- 테스트: [mosaic.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/__tests__/mosaic.test.ts), [storage-upload.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/__tests__/storage-upload.test.ts), [cloud-repositories.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/__tests__/cloud-repositories.test.ts), [cloud-test-db.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/__tests__/cloud-test-db.ts)

**메인 실기 확인 순서**

1. SQL을 적용한 뒤 로그인하고, `/?mosaicDemo=30`을 데스크톱과 375px 폭에서 확인합니다. 새로고침 후 배치와 가로 스크롤 여부도 확인합니다.
2. 프리셋 목록이 비었을 때 높이와 가져오기 확인창을 확인하고, 백업 가져오기 진행 단계와 로고 표시를 확인합니다.
3. 테스트 사진을 앨범에 저장해 진행 단계·완료 표시를 확인합니다. 격자에서 열어 수정한 뒤 덮어쓰기하고 맨 앞에 갱신되는지 확인합니다.
4. 데스크톱 다운로드의 파일명과 폰의 공유 시트·사진 앱 저장을 확인합니다. 테스트 사진을 삭제하고 편집기가 새 사진 상태로 바뀌는지도 확인합니다.
5. 30장을 넘는 앨범에서 더 보기와 추가 로딩 표시를 확인합니다.

**빈틈**

브라우저 화면 제어 호스트가 연결되지 않아 로그인 화면, 375px 배치와 공유 시트는 직접 관찰하지 못했습니다. 로그인 실기와 폰 공유는 메인 확인이 필요합니다. R2와 DB 삭제는 한 트랜잭션이 아니므로 삭제가 중간에 실패하면 재시도 전까지 행이 삭제된 객체를 가리킬 수 있습니다. 다른 기기에서 같은 사진을 동시에 덮어쓰며 삭제하는 경우에도 원본 삭제 경합이 가능합니다.

**검증 결과**

- `pnpm typecheck`: EXIT=0
- `pnpm lint`: EXIT=0
- `pnpm test`: EXIT=0, 20개 파일·90개 테스트
- `pnpm build`: EXIT=0
- `bash scripts/check-cloud.sh`: EXIT=0
- 비밀 환경변수명 검색: 일치 없음, `rg` EXIT=1
- `mosaicDemo` 프로덕션 번들 검색: 일치 없음, `rg` EXIT=1. 데모 컴포넌트 표식도 JS 번들에서 일치하지 않았습니다.
- 기존 3417 서버: `/` HTTP 200, 비로그인 세션 API HTTP 401, 데모 URL HTTP 200. 화면 렌더링 자체는 미관찰.
- `git diff --check`: EXIT=0. 커밋하지 않았습니다.