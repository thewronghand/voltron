T4·T5 구현을 마쳤고, 지정된 다섯 게이트는 모두 **EXIT=0**입니다. 커밋은 하지 않았습니다.

변경 파일은 [편집기](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/page.tsx), [화면 스타일](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/globals.css), [프리셋 모달](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/PresetsDialog.tsx), [앨범 저장·불러오기](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/album.ts), [프리셋 저장소](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/presets-repo.ts), [컬럼 매핑](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/preset-mapping.ts), [스토리지 객체 처리](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/storage-objects.ts), 모델·테스트와 패키지 파일입니다. 사용하지 않는 `db.ts`, IndexedDB 테스트, `idb`와 `fake-indexeddb`는 제거했습니다.

프리셋 API는 기존 `readPresets`·`savePreset`·`deletePreset`·`replacePresets` 형태를 유지했습니다. 로고는 서명 URL을 최대 100개씩 요청해 Blob으로 읽고 R2 키 기준으로 메모리에 캐시합니다. 참조가 끊긴 로고는 R2 객체와 행을 정리하며, 실패 원인을 정리 오류로 덮어쓰지 않습니다. 백업 복원 시 동일 ID의 프리셋은 갱신해 사진 참조를 보존합니다.

앨범 저장은 선택한 원본 File을 그대로 보관하고, 완성본 JPEG와 띠가 포함된 썸네일 JPEG를 별도로 만듭니다. 덮어쓰기에서는 원본을 재업로드하지 않고 새 완성본·썸네일 업로드 → 행 갱신 → 이전 파일 삭제 순서로 처리합니다. `loadAlbumPhoto(id)`는 원본과 입력값·덮어쓰기를 복원하도록 구현했고 단위 테스트를 추가했습니다. 화면에서 앨범 사진을 여는 진입점은 T6 범위로 남겨뒀습니다.

메인에서 실기 확인할 순서는 다음과 같습니다.

1. Google 로그인 후 프리셋이 비어 있는지 확인하고, 기존 JSON 백업을 가져와 교체합니다. 새로고침 후 프리셋과 로고가 유지되는지 확인합니다.
2. 사진을 선택하고 촬영 정보와 띠를 수정해 **앨범에 저장**합니다. 성공 토스트와 버튼의 **앨범에 덮어쓰기** 전환을 확인합니다.
3. Supabase `photos` 행과 R2 객체에서 원본·완성본·썸네일을 확인합니다. 내용을 바꿔 덮어쓴 뒤 같은 행과 원본 키가 유지되고 완성본·썸네일 키가 바뀌는지 확인합니다.
4. 다른 사진을 선택했을 때 버튼이 **앨범에 저장**으로 돌아가는지 확인합니다. 앨범에서 다시 열기는 T6 진입점 연결 후 확인할 수 있습니다.

DB와 R2 사이에는 단일 트랜잭션이 없어 백업 복원 중 실패하면 일부 행이 반영될 수 있습니다. DB 응답이 유실돼 반영 여부를 확정할 수 없을 때는 참조 중인 파일의 손상을 피하기 위해 업로드 파일을 남깁니다. 여러 기기에서 프리셋을 동시에 변경할 때의 로고 정리 경쟁도 남아 있습니다.

검증 결과는 다음과 같습니다.

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `bash scripts/check-cloud.sh`: 각각 **EXIT=0**. 테스트 72개.
- `.next/static` 비밀 환경변수 이름 검색: 결과 없음, `rg` **EXIT=1**.
- 기존 3417 서버에서 `/`는 HTTP 200, 비로그인 세션 API는 HTTP 401. 브라우저 접근 호스트가 응답하지 않아 로그인 화면의 시각적 확인은 하지 못했습니다.
- 실제 계정으로 프리셋 이전과 앨범 저장을 수행하는 검증은 메인에 남겼습니다.