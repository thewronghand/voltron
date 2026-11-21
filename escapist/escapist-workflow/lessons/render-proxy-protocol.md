# Render 프록시: req.protocol이 http로 잡혀 OAuth mismatch

## 증상
`redirect_uri_mismatch` 에러. 요청 세부정보에 `redirect_uri=http://...` (https가 아닌 http).

## 원인
Render는 HTTPS 요청을 받아 내부적으로 HTTP로 서버에 전달함.
`req.protocol`이 `http`로 찍혀서 redirect URI가 `http://`로 생성됨.
Google OAuth는 등록된 `https://` URI와 불일치로 거부.

## 해결
`x-forwarded-proto` 헤더를 우선 참조.

```ts
const proto = (req.headers['x-forwarded-proto'] as string | undefined) ?? req.protocol
const redirectUri = `${proto}://${req.hostname}/api/auth/callback`
```

## 교훈
Render, Railway, Fly.io 등 PaaS 프록시 환경에서는 항상 `x-forwarded-proto` 헤더를 확인할 것.
