# r2c 보고 — 재리뷰 MINOR 5건 정리

커밋·dev 서버·마이그레이션 적용 없음. 코디네이터가 뺀 0007의 `begin;/commit;`은 다시 넣지 않았다(파일에 없음 확인).

## 게이트 (EXIT 코드)
- `pnpm typecheck` → EXIT=0
- `pnpm lint` → EXIT=0
- `pnpm test` → EXIT=0 (56 파일, 537 테스트)

## 처리
1. **동작 줄이기에서 번짐이 제자리를 잃음** — `.photo-glow-blob`에 정적 기본값 `transform: translate(-50%, -50%) rotate(var(--ang)) scale(var(--s0));`를 넣었다. drift 키프레임 100% 지점과 같다.
   - 결과: `animation: none`이어도 번짐이 중심 정렬·기울기·크기를 유지한다.
   - 다른 효과 요소 점검:
     - 그레인: 키프레임 0%·100%가 `translate(0,0)`이라 기본값과 같다(문제 없음).
     - `.photo-glow-fx`, `.photo-glow`: 애니메이션이 없다.
   - 테스트: AlbumGridPlaceholder CSS 검사에 정적 transform을 추가했다.
2. **0007 머리말을 사실대로**
   - 0001·0003을 다시 실행했다면 0007도 다시 실행한다.
   - 0004를 다시 실행하려면 0007 적용 뒤엔 반환 타입이 달라 42P13으로 실패한다. 먼저 `drop function public.public_album_page(integer, integer);`를 실행한 뒤 0004, 이어서 0007을 다시 실행한다.
3. **README** — 마이그레이션 범위를 `(0001 → 0006)`에서 `(0001 → 0007)`로 고쳤다.
4. **백필 계산을 `whenIdle` 뒤로**
   - `album-glow.ts`에서 계산(캔버스 읽기·k-평균)을 백필 큐 차례가 온 뒤 `whenIdle`을 기다려 하도록 옮겼다. 순차·사진당 1회·칸 없음 중단·실패 무시는 기존 큐 방식 그대로다.
   - 그 사이 이미지가 비었으면(`!complete || !naturalWidth`) 건너뛴다.
   - `whenIdle`이 `window` 없이도 동작하게 했다: `globalThis.requestIdleCallback` → rAF+setTimeout → setTimeout 순.
   - 테스트: 유휴 전엔 계산하지 않고, 빈 이미지는 건너뛴다. 큐 지연을 없애는 변이로 실패하는 것을 확인했다.
   - 앞 테스트의 큐가 남긴 다음 틱 작업이 다음 테스트의 `document` 스텁을 부르는 누수가 있어, `afterEach`에서 한 틱 비운 뒤 전역을 되돌린다.
5. **게스트 `failedIds`** — 썸네일 load 시 그 id를 지운다(소유자 `clearFailed`와 같다). 이 항목은 단위 테스트를 추가하지 않았다(소유자 쪽과 같은 패턴, 타입·전체 테스트만 확인).

## 바뀐 파일
- `src/app/globals.css`
- `supabase/migrations/0007_photo_glow.sql`
- `README.md`
- `src/lib/album-glow.ts`, `src/lib/glow-image.ts`(`whenIdle`)
- `src/components/GuestAlbum.tsx`
- 테스트: `src/lib/__tests__/album-glow-backfill.test.ts`, `src/components/__tests__/AlbumGridPlaceholder.test.tsx`

## 동작 변경
- **동작 줄이기를 켰을 때**: before 번짐이 왼쪽 위로 치우치고 기울기가 없음 → after 시안 위치·기울기에 정지한 채 보임.
- **glow 없는 내 사진의 백필**: before 썸네일 load 즉시 계산 → after 큐 차례 + 브라우저가 한가할 때 계산. 저장 시점이 조금 늦어질 수 있지만 화면에는 영향이 없다(다음 로딩부터 쓰임).
- **게스트 칸이 한 번 영구 실패로 표시된 뒤 나중에 로드되면**: 실패 표시가 지워진다. 효과는 load로 이미 걷히므로 눈에 보이는 차이는 없다.
