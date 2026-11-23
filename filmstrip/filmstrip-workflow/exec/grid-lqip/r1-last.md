그리드에 초소형 흐린 미리보기를 추가했습니다. 이전에는 썸네일을 받기 전 회색 칸이 보였고, 이제 저장된 미리보기가 있으면 목록 응답만으로 흐린 사진을 먼저 보여준 뒤 썸네일을 0.2초 페이드합니다. 미리보기가 없는 기존 사진은 썸네일을 처음 불러온 뒤 순차적으로 백필되어 다음 조회부터 표시됩니다.

- 생성·저장: [album.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/album.ts:67), [album-placeholder.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/album-placeholder.ts:19)
- 조회·열 누락 폴백: [album-gallery.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/album-gallery.ts:24)
- 그리드 표시·CORS 복구: [AlbumGrid.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/AlbumGrid.tsx:50), [globals.css](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/globals.css:139)

백필은 이미 받은 썸네일을 사용하며 사진 ID당 세션에서 한 번만 시도합니다. 캔버스에서 이미지를 읽을 수 있도록 `crossOrigin="anonymous"`를 사용했고, CORS 요청이 실패하면 일반 이미지로 다시 표시합니다. 이 복구 요청은 브라우저 캐시 상태에 따라 네트워크 요청을 추가할 수 있습니다. 캔버스가 오염되면 백필은 건너뜁니다.

**마이그레이션은 사용자가 직접 적용해야 합니다.** 기존 `0001`, `0002` 적용 후 [0003_photo_placeholder.sql](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/supabase/migrations/0003_photo_placeholder.sql:1) 전체를 Supabase SQL Editor에서 실행하고 코드를 배포하면 됩니다. 코드가 먼저 배포된 경우에는 기존 칼럼으로 동작하며, SQL 적용 후 페이지를 새로고침하면 됩니다. 기존 사진 RLS 정책을 유지했고, 백필만으로 앨범 정렬 시각이 바뀌지 않도록 트리거도 조정했습니다.

검증 결과는 `typecheck`, `lint`, `test`, `build` 모두 `EXIT=0`이며 테스트는 212개를 실행했습니다. 지정한 `.next/static` 검색은 결과가 없었고 `next-env.d.ts`는 변경되지 않았습니다. 실제 DB에는 쓰지 않았고 커밋하지 않았습니다. 브랜치 HEAD는 `2013859`이며 요청에 적힌 `f8f97b5`는 그 조상입니다.

브라우저 연결을 사용할 수 없었고 Chrome 제어도 승인되지 않아 실제 브라우저의 비-CORS 캐시 동작은 확인하지 못했습니다. 해당 복구와 URL 갱신 흐름은 DOM 이벤트를 모의한 테스트로 확인했습니다.