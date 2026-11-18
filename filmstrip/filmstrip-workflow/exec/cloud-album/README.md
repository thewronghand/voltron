# 클라우드 앨범 실행 기록

| 라운드 | 범위 | tokens used | 리뷰 |
|---|---|---|---|
| r1 (새 Codex 세션 `01a1ed29-…`) | T1 스키마·RLS, T2 Google 로그인(proxy.ts), T3 R2 presign API | 189,150 | PASS (MEDIUM 2·LOW 7) |
| 메인 | 로그인 전 화면(가운데 워드마크+버튼, 세션 확인 전 깜빡임 제거) | — | |
| 메인 | 리뷰 반영: 허용 판정을 `isAllowedUser`(Google provider + 이메일 확인 + ALLOWED_EMAIL)로 강화 + 회귀 테스트(mutation 빨간불 확인), SIGNED_OUT 빈 화면, `auth_error` 쿼리 제거, 403 'Forbidden' 구분, presign 실패 JSON 500 | — | |

## 실기 확인 (2026-11-18)
- 마이그레이션은 사용자가 SQL Editor에서 실행(인앱 브라우저 붙여넣기 불가 → 메인이 Monaco에 값 주입, 길이 6,447자 일치 확인). REST로 4테이블 존재·비로그인 insert 401 확인.
- Google 로그인 성공. 로그인 탭에서 upload-url → R2 PUT(CORS) → download-url → GET(바이트 일치) → delete 모두 200, 다른 사용자 접두사 download-url 403.

## 남은 것
- MEDIUM(리뷰): DB 단계엔 '허용 계정 1개' 제약이 없다 → Supabase **Allow new users to sign up 끄기**(사용자 보류 중) + **Email provider 끄기** 권장, check-cloud.sh에 `disable_signup`·`external.email` 확인 추가.
- LOW: `*_key`가 `user_id/`로 시작하는 check 제약(다음 마이그레이션), check-cloud.sh의 `curl --user` 인자 노출, Header 인라인 스타일.
- 로그인 전 화면의 실제 모습은 로그아웃 때 확인.
