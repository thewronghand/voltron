# r1b 보고 — r1 리뷰 지적(MAJOR 2, MINOR 4) 수정

같은 브랜치 `feat/loading-fx`에서 작업했다. 커밋·dev 서버 실행·마이그레이션은 하지 않았다.

## 게이트 (EXIT 코드)
- `pnpm typecheck` → EXIT=0
- `pnpm lint` → EXIT=0
- `pnpm test` → EXIT=0 (51 files / 481 tests). `TZ=UTC pnpm test`도 EXIT=0.
- `pnpm build` → EXIT=0 (`/`는 `ƒ Dynamic`). `next-env.d.ts`는 바뀌지 않았다.
- 중간에 한 번 typecheck EXIT=2, build EXIT=1이 나왔다. 원인은 새 테스트의 mock 타입(`home-initial.test.ts`)이었고, 고친 뒤 위 결과를 다시 확인했다.

## 1. [MAJOR] 높이 상한 블록이 좁은 폭에서 격자 밖으로 넘침 — 수정
- **원인**:
  - 상한 블록의 폭은 `0.45·W·비율 + 간격계수·간격`이다. 이 폭이 W 이하라는 조건이 곧 "상한에 걸린다"는 조건이다.
  - r1은 이 판정을 기준 폭(1147)에서 한 번만 했다. 그래서 기준 폭보다 좁은 폭에서는 블록이 W를 넘을 수 있었다.
  - 재현하다 보니 경우가 하나 더 있었다. 세로 분할에서는 간격계수가 **음수**가 될 수 있는데, 이때는 반대로 **넓은 폭**에서 넘친다. 예: 2:1,2:1,21:9,3:1을 가장 좁은 폭에서만 판정하면 1000px에서 8px 넘쳤다.
- **수정** (`src/lib/layouts/collage.ts`):
  - 상한 여부를 그 모드에서 가능한 격자 폭 구간의 **양 끝**에서 판정한다. 두 끝 모두에서 걸릴 때만 상한 블록으로 둔다.
  - 위 조건은 W에 대한 1차 부등식이다. 그래서 구간 양 끝에서 성립하면 구간 전체에서 성립한다. 즉 이 구간 안에서는 넘침이 원리적으로 불가능하다.
  - 상한이 아닌 블록은 항상 폭을 꽉 채우므로 넘치지 않는다.
  - 구간 값은 `COLLAGE_WIDTH_RANGE = { desktop: [688, 1613], mobile: [280, 688] }`이며, 근거는 주석에 적었다.
    - 데스크톱 최소: 창 768에서 여백 5.2%씩을 뺀 688
    - 데스크톱 최대: `.app-shell` 최대 1800에서 여백을 뺀 1613
    - 폰 최소: 창 320에서 20px씩을 뺀 280
    - 폰 최대: 창 767에서 여백 5.2%씩을 뺀 688
- **같이 바꾼 것**: 배치를 한 번만 고르고 두 폭에 놓도록 정리했다(`choosePages`/`placePages`). 계수 계산 비용이 절반이 된다. `collageLayout`·`collageLayoutPages`는 그대로라 같은 폭에서는 결과가 이전과 같다.
- **테스트** (`collage.test.ts`):
  - 사진 1~4장 블록의 전 조합 검사를 추가했다. 비율 13종(리뷰 스크립트와 같은 목록), 새로 만들기 칸 있음/없음을 모두 돌린다.
  - 검사 폭: 데스크톱 688·760·880·1000·1613, 폰 280·320·390·500·620·727
  - 검사 내용: 넘침 < 1e-6px, 크기 > 0
  - 리뷰 사례(880px, 5:4,5:4,4:5,3:4)도 별도로 넣었다.
- **되돌림 확인**:
  - 판정을 기준 폭만으로 되돌리면 2개 실패했다.
  - 최소 폭만으로 바꾸면 1개 실패했다(데스크톱 넓은 폭 쪽).
  - 원래대로 돌리면 통과한다.
- **동작 변경**: 기준 폭에서 상한에 걸렸지만 구간 끝 한쪽에서는 걸리지 않는 짧은 블록(앨범이 몇 장뿐이거나 페이지 끝)이 이제 폭을 꽉 채운다.
  - 높이는 폭의 약 1/비율이다. 상한 0.45를 살짝 넘는 정도로, 데스크톱은 0.48 이하이고 폰은 그만큼 수렴한다.
  - before: 왼쪽에 줄여 둔 블록이 좁은 창에서 오른쪽 격자 밖으로 최대 수 px 넘쳤다.
  - after: 해당 블록은 꽉 채운 폭으로, 넘침이 없다.

## 2. [MAJOR] 저장일이 실행 환경 시간대에 의존 — 수정
- **수정**: `src/lib/album-list.ts`의 `savedOnText`를 `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' })`의 formatToParts로 바꿨다. 표기는 `YYYY.MM.DD`로 이전과 같다.
- **테스트**: `T20:00:00Z`는 다음 날로, `T14:59:59Z`는 그날로, 연말 경계는 다음 해로 나오는지 확인한다.
  - TZ=UTC, Asia/Seoul, America/Los_Angeles 세 시간대에서 모두 통과했다.
  - `timeZone`을 빼고 TZ=UTC로 돌리면 실패한다. 서버 HTML 하이드레이션 테스트(목록 보기)도 실패한다.
- **서버 렌더 경로의 다른 날짜·로캘 포맷 점검**:
  - `takenOnText`·`albumPhotoLabel`·`publicPhotoLabel`: 문자열 치환·slice라 환경에 의존하지 않는다(변경 없음).
  - 편집기의 오늘 날짜(`localToday`): 이미 `useSyncExternalStore`의 서버 스냅숏이 ''이다.
  - `sizeLabel`의 `toLocaleString`, `zipFilename`/`instaZipFilename`: 사진을 연 뒤나 내보낼 때만 실행되고 서버 렌더 경로가 아니다.
  - 그 밖에 서버 렌더 경로에서 시간대·로캘에 의존하는 포맷은 찾지 못했다.
- **동작 변경**: 브라우저가 한국 시간이 아닌 환경(해외 등)에서 목록 보기를 볼 때 저장일이 바뀐다. before는 그 환경의 날짜, after는 한국 날짜다. 한국에서는 차이가 없다.

## 3. [MINOR] 목록 썸네일 하이드레이션 전 load/error — 수정
- `src/components/AlbumList.tsx`의 `ListThumbnail`에 `imageLoadHandlers`를 적용했다. 기존의 CORS 실패 → 표시 전용 이미지 재시도 흐름은 그대로다.
- 별도 테스트는 없다. 목록 썸네일에는 대기 상태가 없어 jsdom에서 관찰할 결과가 없다. 같은 헬퍼의 동작은 격자 하이드레이션 테스트로 확인돼 있다.

## 4. [MINOR] 서버에서 모듈 전역 칸 플래그 공유 — 수정
- `src/lib/album-query.ts`:
  - 서버 전용 `queryAlbumPageForRequest`를 추가했다. 요청마다 `{ isPublic: true, placeholder: true }`로 새로 시작하고, 없는 칸 처리 순서는 브라우저와 같다(placeholder → is_public).
  - 전역 `columnAvailable` 플래그는 읽지도 끄지도 않는다.
  - 브라우저 `queryAlbumPage`(`readAlbumPage`)는 기존대로 전역 플래그와 `retryWithoutMissingColumns`를 쓴다.
- `home-initial.server.ts`는 새 함수를 쓴다.
- **테스트**:
  - placeholder 없음 → is_public 없음 → 성공 순서로 칸을 줄여 가는지 확인한다.
  - 전역 플래그가 true로 남는지, 다음 요청이 다시 모든 칸으로 시도하는지 확인한다.
  - 서버 경로를 기존 `queryAlbumPage`로 되돌리면 실패한다.
- **남는 점**: 클라이언트 컴포넌트 `Editor`가 렌더 중 `publicColumnAvailable()`을 읽는다. 서버에서는 이 값을 끄는 곳이 없어졌으므로 항상 초기값 true이고, 프로세스 상태 공유 문제는 없다.

## 5. [MINOR] 첫 HTML이 Supabase·R2를 무기한 대기 — 수정
- `home-initial.server.ts`:
  - 앨범(조회+서명)에 `INITIAL_ALBUM_TIMEOUT_MS = 1500` 제한을 뒀다. 넘으면 `album: null`이 되고 브라우저가 지금처럼 받는다.
  - 타이머는 끝나면 정리한다. 진 쪽 요청은 계속 돌지만 결과는 버린다.
- **테스트**(가짜 타이머):
  - 게스트 RPC가 끝나지 않을 때 1.5초 뒤 `album: null`이 되는지 확인한다.
  - 소유자 서명이 끝나지 않을 때도 1.5초 뒤 `album: null`이 되는지 확인한다.
  - 제한을 없애면 실패한다.
- **범위 밖으로 둔 것**: 로그인 판정(`getUser`)에는 제한을 두지 않았다. 판정 없이는 화면 종류를 정할 수 없고, proxy도 같은 요청에서 같은 호출을 이미 기다린다.

## 6. [MINOR] 서버 HTML을 jsdom에서 생성 — 수정
- **node 환경 렌더**: `src/components/__tests__/ServerRender.test.tsx`(신규, `// @vitest-environment node`)
  - `window`·`document`가 없는지 먼저 확인한다.
  - 게스트 격자, 소유자 격자, 소유자 목록을 `renderToString`한다.
  - 첫 HTML 내용을 단언한다: CSS 좌표 변수, 썸네일 src, 새로 만들기 칸, 목록의 한국 날짜.
  - 결과를 `__server_html__/*.html` 파일 스냅숏으로 남긴다.
- **jsdom 하이드레이션**: `GuestAlbum.test.tsx`와 `AlbumGridServerRender.test.tsx`는 이제 jsdom에서 HTML을 만들지 않는다. node가 만든 스냅숏 파일을 읽어 하이드레이션만 확인한다.
  - 불일치 없음(recoverable error와 console.error를 모두 모음)
  - 재조회 없음
  - 하이드레이션 전에 받아진 썸네일이 보임
  - 예전 localStorage 이주
- **공용 트리**: `server-render-fixtures.tsx`(신규)에 두 환경이 같은 트리를 쓰도록 모았다.
- **운영상 주의**: 컴포넌트 출력이 바뀌면 node 테스트의 파일 스냅숏이 어긋나 실패한다. 의도한 변경이면 `pnpm exec vitest run -u src/components/__tests__/ServerRender.test.tsx`로 갱신한다.
- **새 파일**:
  - `src/components/__tests__/__server_html__/guest-grid.html`
  - `src/components/__tests__/__server_html__/owner-grid.html`
  - `src/components/__tests__/__server_html__/owner-list.html`

## 바꾼 파일 (r1b)
- `src/lib/layouts/collage.ts`, `src/lib/__tests__/collage.test.ts`
- `src/lib/album-list.ts`, `src/lib/__tests__/album-list.test.ts`
- `src/components/AlbumList.tsx`
- `src/lib/album-query.ts`, `src/lib/home-initial.server.ts`, `src/lib/__tests__/home-initial.test.ts`
- `src/components/__tests__/ServerRender.test.tsx`(신규), `server-render-fixtures.tsx`(신규), `__server_html__/*.html`(신규 3개)
- `src/components/__tests__/GuestAlbum.test.tsx`, `src/components/__tests__/AlbumGridServerRender.test.tsx`

## 남은 위험
- 격자 폭이 구간 밖이면 넘침 보장이 없다. 폰 창이 320px보다 좁은 경우(격자 280 미만)가 해당한다. 데스크톱은 `.app-shell` 최대 폭 때문에 1613을 넘지 않는다.
- 실제 브라우저 확인(`cqw` 렌더, 767px 경계, 응답 헤더)은 여전히 하지 못했다. dev 서버 금지 때문이다.
- 1–4장 전 조합 테스트는 약 2.6초가 걸린다(제한 60초).
