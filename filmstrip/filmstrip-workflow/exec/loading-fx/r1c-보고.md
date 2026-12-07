# r1c 보고 — 재리뷰(PASS) MINOR 정리

같은 브랜치 `feat/loading-fx`에서 작업했다. 커밋·dev 서버 실행·마이그레이션은 하지 않았다.

## 게이트 (EXIT 코드)
- `pnpm typecheck` → EXIT=0
- `pnpm lint` → EXIT=0
- `pnpm test` → EXIT=0 (51 files / 485 tests)
- (참고) `pnpm build` → EXIT=0, `next-env.d.ts` 변경 없음

## 처리
1. **시간 제한 주석** (`src/lib/home-initial.server.ts`, `INITIAL_ALBUM_TIMEOUT_MS`)
   - 1.5초 제한은 앨범 조회와 서명에만 걸린다고 적었다.
   - 로그인 판정(`getAuthorizedUser` → `auth.getUser`)은 제한 밖이라고 적고, 이유 두 가지를 남겼다.
     - 판정 없이는 소유자·게스트 중 어느 화면을 그릴지 정할 수 없다.
     - proxy가 같은 요청에서 같은 getUser를 이미 기다린 뒤라, 따로 끊어도 얻는 게 적다.

2. **격자 폭 구간** (`src/lib/layouts/collage.ts`, `COLLAGE_WIDTH_RANGE`)
   - 주석에 전제를 적었다. 구간 밖 폭에서는 넘치지 않는다는 보장이 없다.
   - 클래식 스크롤바 문제를 설명했다. `scrollbar-gutter: stable` 때문에 Windows 등에서는 스크롤바 자리만큼 내용 폭이 준다. 그런데 미디어쿼리는 스크롤바를 포함한 창 폭으로 폰/데스크톱을 가른다. 그래서 창 768에서 격자가 약 673px까지 내려간다.
   - 최소값을 스크롤바 폭(약 17px)만큼 낮췄다.
     - 데스크톱: 688 → 671
     - 폰: 280 → 263
   - 최대값은 그대로 두었다. 스크롤바는 폭을 줄이기만 하기 때문이다.
   - 넘침 불변식 테스트 폭에 671(데스크톱)과 263(폰)을 추가했고, 사진 1~4장 전 조합으로 통과한다.
   - 동작 변경: 최소 폭에서도 상한에 걸려야 상한 블록이 되므로, 상한 조건 경계 근처의 짧은 블록 일부가 이제 폭을 꽉 채운다.

3. **점수 동점 처리** (`collage.ts`)
   - `SCORE_EPSILON = 1e-9`을 추가했다.
   - 후보 점수가 현재 최선보다 이 값 넘게 작을 때만 교체한다. 허용 오차 안에서 같으면 먼저 나온 후보를 유지한다. 후보 순서는 트리 탐색 순서로 결정적이다.
   - 목적: `Math.log` 등의 마지막 자리 차이 때문에 서버(V8)와 브라우저(JSC)의 배치가 갈리지 않게 한다.
   - 기존 배치 테스트는 모두 그대로 통과한다.

4. **HomeClient 서버 렌더 테스트** (`ServerRender.test.tsx`, node 환경)
   - `Providers`로 감싼 `HomeClient`를 `renderToString`하는 경우 4개를 추가했다.
     - 소유자 격자 + 첫 페이지
     - 소유자 목록 + 서버 폴백(album: null)
     - 게스트 + 첫 페이지 + 안내 문구
     - 게스트 + 서버 폴백
   - 확인하는 것: 예외가 없는지, 헤더가 있는지, 로그인/로그아웃 버튼이 맞는지, 안내 문구·격자·목록이 HTML에 있는지.

- **server.ts**: `setAll` try/catch에는 이미 서버 컴포넌트 때문이라는 주석이 있어 그대로 두었다.

## 바꾼 파일 (r1c)
- `src/lib/home-initial.server.ts`
- `src/lib/layouts/collage.ts`
- `src/lib/__tests__/collage.test.ts`
- `src/components/__tests__/ServerRender.test.tsx`
