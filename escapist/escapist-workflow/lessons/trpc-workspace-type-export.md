# tRPC AppRouter 타입: workspace 패키지 .ts 직접 export → 빌드 실패

## 증상
client typecheck/build 시 `FastifyRequest.user` 등 server 측 augmentation을 못 찾아 에러.

## 원인
server `package.json`의 exports가 `.ts` 소스를 직접 가리키면,
client가 AppRouter 타입을 위해 server 소스를 끌어올 때 server의 타입 환경
(`fastify.d.ts`, `@fastify/cookie` augmentation)을 보지 못함.

```json
// ❌ .ts 직접 노출
"exports": { "./trpc": "./src/trpc/router.ts" }
```

## 해결
`tsc --emitDeclarationOnly`로 `.d.ts` 먼저 생성 후 exports를 d.ts로 설정.

```json
// ✅
"exports": {
  "./trpc": { "types": "./dist/trpc/router.d.ts" }
}
```

server `build` 스크립트: `tsc --emitDeclarationOnly --outDir dist`
루트 `build` 순서: **server build 먼저** → client build.

## 교훈
workspace 내부 패키지를 타입 소스로 노출할 때는 반드시 d.ts를 먼저 빌드하고 exports를 d.ts로 가리킬 것.
