# 인증 시스템 구축 (Google OAuth + JWT)

## Status: develop 검증 중

## 요구사항
- 외부 네트워크(출퇴근 등)에서 안전하게 접속하기 위한 인증
- Google OAuth로 로그인, JWT로 세션 유지
- 1인 사용자 → 허용 이메일 화이트리스트 (환경변수)
- 미인증 시 API/WS 접근 차단

## 관련 파일
- server/src/index.ts
- client/src/main.tsx
- client/src/router.tsx

## 구현 방향
- **서버**: Google OAuth 콜백 → 이메일 화이트리스트 검증 → JWT 발급 (httpOnly cookie)
- **서버**: Express 미들웨어로 API/WS 요청 인증 가드
- **클라이언트**: 미인증 시 로그인 페이지로 리다이렉트
- **클라이언트**: Google 로그인 버튼 (google-auth-library 또는 @react-oauth/google)
- 환경변수: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, JWT_SECRET, ALLOWED_EMAIL

## Branch
- feat/auth

## 진행 기록
- 2026-06-27 작업 시작

## 변경 파일
(완료 후 기록)

## Notes
