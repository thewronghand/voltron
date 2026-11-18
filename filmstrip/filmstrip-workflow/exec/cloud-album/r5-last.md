실제 앨범과 `?mosaicDemo=N`을 공통 콜라주 배치로 연결했습니다. 사진 위치는 썸네일 크기로 이미지 로딩 전에 계산하고, 컨테이너 폭이 바뀌면 다시 계산합니다.

- 30장 조회 단위를 독립된 콜라주 묶음으로 유지합니다. 다음 페이지를 붙여도 앞 페이지의 좌표는 그대로이며, 장수가 적은 마지막 블록도 다시 나누지 않습니다.
- 간격은 데스크톱 **16px**, 768px 미만 **8px**입니다. 칸과 블록 사이 간격, 비율 유지, 페이지 추가 전후 좌표를 테스트했습니다.
- 벤토 계산·CSS·테스트와 방식 전환 UI, justified 계산 및 `justified-layout`·타입 의존성을 제거했습니다. 데모 전용 전역 CSS도 제거했습니다.

주요 변경 파일은 [AlbumGrid.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/AlbumGrid.tsx), [CollageGrid.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/CollageGrid.tsx), [MosaicDemo.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/MosaicDemo.tsx), [collage.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/layouts/collage.ts), [types.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/layouts/types.ts), [globals.css](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/globals.css), [collage.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/__tests__/collage.test.ts)입니다.

검증 결과:

- `pnpm typecheck`: EXIT=0
- `pnpm lint`: EXIT=0
- `pnpm test`: EXIT=0, 20개 파일·94개 테스트
- `pnpm build`: EXIT=0
- `bash scripts/check-cloud.sh`: EXIT=0
- `rg -n "mosaicDemo|justified-layout|mosaic-demo" .next/static`: 일치 없음, EXIT=1
- `git diff --check`: EXIT=0

3417 서버의 데모 URL은 HTTP 200을 반환했습니다. 브라우저 화면과 실제 로그인 앨범은 직접 관찰하지 못했습니다. 실제 앨범 확인 전에는 r3의 [0002_photo_filename.sql](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/supabase/migrations/0002_photo_filename.sql)이 적용되어 있어야 합니다. 커밋하지 않았습니다.