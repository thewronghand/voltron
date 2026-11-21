# Step 2 리뷰 — Express → Fastify v5 전환

**커밋**: 393b229  
**날짜**: 2026-06-27  
**결과**: PASS (0건)

## 통과 항목

- **index.ts** — 플러그인 등록 순서(cookie → cors → websocket → auth → 보호 라우트), WS 인증, apiOptions 패턴 정확
- **auth/middleware.ts** — `authGuardHook` Fastify onRequest hook 시그니처 부합, `req.user` 확장 정상 (`fastify.d.ts` module augmentation)
- **auth/routes.ts** — OAuth 콜백 에러 처리 충실, 쿠키 `maxAge` 단위 **초(seconds)** 올바름, redirect URI 생성 정상
- **routes/*.ts** — 4개 Fastify plugin 변환 완전, 엔드포인트 10개 전부 보존, reply 패턴 혼용(return / reply.code().send()) 정상
- **fastify.d.ts** — `FastifyRequest.user` 타입 확장 표준 module augmentation
- **package.json** — express/ws/cookie-parser/pino-http/관련 @types 전부 제거, 잔재 0건

## 구현 중 발생한 이슈 (자체 해결)

| 이슈 | 원인 | 해결 |
|------|------|------|
| `FastifyError: logger options only accepts a configuration object` | Fastify v5는 pino 인스턴스를 `{ logger }` 직접 주입 불가 | `loggerInstance: logger`로 변경 |
| `ws` import 에러 (`handler.ts`) | server deps에서 `ws` 제거됐는데 여전히 import | `@fastify/websocket` WebSocket 타입으로 교체 |
