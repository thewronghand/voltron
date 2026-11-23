# 앨범 그리드 초소형 흐린 미리보기 (2026-11-23, 브랜치 feat/grid-lqip)

사용자 요청: 메인 그리드에도 저해상도 먼저 보여주기. DB 칸 추가(마이그레이션) 승인 "응, 진행하자".

| 라운드 | 내용 | 결과 |
|---|---|---|
| r1 | Codex: photos.placeholder(24px JPEG data URL ≤2KB) 저장·조회, 그리드 흐린 배경→썸네일 페이드, 기존 사진 지연 백필(썸네일 img에서 생성, crossOrigin=anonymous + CORS 실패 시 일반 img 1회), 칸 없음 폴백(42703/PGRST204) | 게이트·build EXIT=0(212). jsdom devDep 추가(테스트용, MIT) |
| 화면 | 마이그레이션 미적용 실DB | placeholder 포함 조회 실패 → 기존 칼럼 재조회, 11장 정상 표시, 백필 쓰기 없음, crossOrigin 썸네일 정상 |
| 리뷰 | reviewer | PASS (MEDIUM 1: R2 CORS 허용 도메인 — 실측 운영·localhost:3417 GET 허용 확인으로 해소, LOW 4) |
| 메인 | 0003에 형식 check 제약(JPEG data URL·4096자 이하)·0001 재실행 안내, next-env 원복 | — |

## 적용 순서
1. 사용자가 Supabase SQL Editor에서 `supabase/migrations/0003_photo_placeholder.sql` 실행.
2. 배포(먼저 배포돼도 폴백으로 동작, SQL 후 새로고침).
3. 기존 사진은 그리드에서 썸네일이 한 번 로드되면 채워짐 → 다음 방문부터 흐린 미리보기.

## 남은 것 (LOW)
- CORS와 무관한 실패(만료 URL)에도 일반 요청 1회가 더 나간 뒤 재시도.
- 다른 포트의 dev 서버(워크트리)는 R2 CORS 미허용이면 썸네일 요청 2배·백필 안 됨.
