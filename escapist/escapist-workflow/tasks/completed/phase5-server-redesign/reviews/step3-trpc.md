# Step 3 리뷰 — tRPC v11 도입

**커밋**: eae8e9d (초안), 28bf410 (1차 수정), f281e6b (2차 수정)  
**날짜**: 2026-06-27  
**결과**: 1차 FAIL → 2차 FAIL → 3차 PASS

## 1차 리뷰 — FAIL (HIGH 3, MEDIUM 1)

| 수준 | 항목 | 수정 |
|------|------|------|
| HIGH | `DashboardPage.tsx`의 `onClick={reload}`에 `RefetchOptions` 타입 충돌 → client build 실패 | hooks의 `reload`/`refresh`를 `() => { void refetch() }` 무인자 래퍼로 통일 |
| HIGH | `@escapist/server/trpc` exports가 `.ts` 소스 직접 노출 → fastify augmentation 누락으로 client build 실패 | server `build:types` → `dist/trpc/router.d.ts` 생성, exports를 d.ts로 변경 |
| HIGH | `LearnPageWrapper`의 `queryClient.invalidateQueries({ queryKey: ['sessions'] })`가 tRPC queryKey 구조(`[['sessions','list'],...]`)와 불일치 → 세션 목록 미갱신 | `trpc.useUtils()` + `utils.sessions.list.invalidate()`로 교체 |
| MEDIUM | tRPC 라우터에서 `throw new Error()`로 일반 에러 → 모두 500으로 직렬화 | `TRPCError({ code: 'NOT_FOUND' })`으로 교체 |

## 2차 리뷰 — FAIL (HIGH 1)

| 수준 | 항목 | 수정 |
|------|------|------|
| HIGH | `exports["./trpc"].import`가 존재하지 않는 `./dist/trpc/router.js`를 가리킴 + server에 `build` 스크립트 없어 루트 `pnpm build` 실패 | `import` 필드 제거(타입 전용), `"build": "tsc --emitDeclarationOnly --outDir dist"` 추가, 루트 build 순서 server → client로 정렬 |

## 3차 리뷰 — PASS

## 구현 중 발생한 이슈 (자체 해결)

| 이슈 | 원인 | 해결 |
|------|------|------|
| `@trpc/fastify-adapter` 패키지 없음 | v11에서 Fastify 어댑터가 `@trpc/server/adapters/fastify`에 내장됨 | 올바른 경로로 import |
| `zod v4`에서 `z.record(z.unknown())` 에러 | v4는 `z.record(keySchema, valueSchema)` 인자 2개 필수 | `z.record(z.string(), z.unknown())`으로 수정 |
| `db.ts` d.ts 생성 시 `BetterSqlite3.Database` 타입 export 불가 | 외부 모듈 타입이 declaration에 노출됨 | `const db: DatabaseType = new Database(...)` 명시적 타입 선언 |

## 최종 구조

- `server/src/trpc/context.ts` — FastifyRequest에서 JWT 쿠키 파싱
- `server/src/trpc/init.ts` — `publicProcedure` / `protectedProcedure` (GOOGLE_CLIENT_ID 조건부)
- `server/src/trpc/router.ts` — `appRouter` + `AppRouter` 타입 export
- `server/src/trpc/routers/` — questions(5), sessions(2), stats(1), profile(2) 프로시저
- `client/src/lib/trpc.ts` — `createTRPCReact<AppRouter>` + `httpBatchLink`
- `client/src/main.tsx` — `trpc.Provider` 래핑 (server → client build 의존 순서 중요)
