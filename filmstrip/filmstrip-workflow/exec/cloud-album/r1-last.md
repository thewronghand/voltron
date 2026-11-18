T1~T3를 구현했고, 요청한 다섯 게이트는 모두 **EXIT=0**입니다. 커밋은 하지 않았습니다.

변경 파일은 다음과 같습니다.

- DB: [0001_init.sql](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/supabase/migrations/0001_init.sql)
- 인증: [proxy.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/proxy.ts), [supabase 헬퍼](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/supabase), [OAuth 콜백](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/auth/callback/route.ts), [세션 API](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/api/auth/session/route.ts), [page.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/page.tsx), [Header.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/Header.tsx)
- 스토리지: [R2 서버 클라이언트](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/r2.server.ts), [검증 함수](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/r2-validation.ts), [브라우저 클라이언트](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/storage.ts), [스토리지 API 세 경로](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/api/storage)
- 테스트: [auth-callback.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/__tests__/auth-callback.test.ts), [proxy.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/__tests__/proxy.test.ts), [r2-validation.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/__tests__/r2-validation.test.ts), [storage-routes.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/__tests__/storage-routes.test.ts), [supabase-auth.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/__tests__/supabase-auth.test.ts)
- 의존성: [package.json](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/package.json), [pnpm-lock.yaml](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/pnpm-lock.yaml)

`cameras`, `films`, `logos`, `photos` 각각에 `select`, `insert`, `update`, `delete` RLS 정책을 만들었습니다. 프리셋과 로고는 기존 백업의 문자열 ID를 보존하고, 사용자별 복합 참조로 연결했습니다. 사진의 카메라·필름 참조는 프리셋 삭제 시 비워집니다.

Next.js 16의 `proxy.ts`에서 세션 쿠키를 갱신하고, 허용 이메일은 프록시·OAuth 콜백·각 API의 서버 인증에서 검사합니다. `/`은 서버 세션 확인이 성공할 때 기존 편집기를 표시하며, 로그인 전에는 Google 로그인 버튼을 표시합니다. R2 키는 서버에서 `<user_id>/<kind>/<uuid>.<ext>`로 생성하고, PUT 서명에는 MIME과 바이트 수를 포함했습니다. 삭제는 [AWS SDK의 R2 일괄 삭제 체크섬 호환 문제](https://github.com/aws/aws-sdk-js-v3/issues/6819)를 피하도록 키별 요청으로 처리합니다. 일부 요청이 실패하면 이미 삭제된 키가 있을 수 있으며 API는 오류를 반환합니다.

사용자 측에서 할 일은 다음과 같습니다.

- [마이그레이션 SQL](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/supabase/migrations/0001_init.sql) 전체를 Supabase SQL Editor에 붙여 넣어 실행합니다.
- Supabase Auth의 Redirect URLs에 `http://localhost:3417/auth/callback`과 운영 도메인의 `/auth/callback`이 허용되어 있는지 확인합니다. 클라우드 점검에서는 Google provider가 활성화된 것으로 확인됐습니다.
- 운영 도메인에서 R2 CORS의 GET·PUT과 `Content-Type` 허용 여부를 확인합니다. 현재 점검은 localhost의 PUT preflight를 확인했습니다.
- 단일 계정 운영을 위해 허용 계정 등록과 로그인 시험 후 Supabase의 신규 가입 설정 및 기존 사용자 목록을 확인합니다. 현재 RLS는 사용자별 행을 격리하지만, Supabase Auth에서 다른 계정이 생성되는 것 자체를 막지는 않습니다. [Supabase 가입 설정 안내](https://supabase.com/docs/guides/auth/general-configuration)

검증 결과:

- `typecheck`, `lint`, `test`, `build`, `check-cloud.sh`: 각각 **EXIT=0**. 단위 테스트는 49개입니다.
- 브라우저 번들 키 이름 검색: 결과 0줄, `rg` **EXIT=1**.
- 기존 3417 서버의 비로그인 `/`: HTTP 200, 응답에 로그인 버튼이 있고 편집기 컨트롤은 없었습니다. 업로드 URL POST: HTTP 401.
- 실제 DB 적용·RLS 조회, Google 계정 로그인, 발급된 URL의 실제 브라우저 PUT/GET 및 다운로드 파일명은 아직 확인하지 않았습니다. 브라우저 접근 호스트를 사용할 수 없어 화면의 시각적 확인도 하지 못했습니다.

기존에 있던 `next-env.d.ts` 변경과 `scripts/`는 보존했습니다.