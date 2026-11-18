# 클라우드 앨범 실행 기록

| 라운드 | 범위 | tokens used | 리뷰 |
|---|---|---|---|
| r1 (새 Codex 세션 `01a1ed29-…`) | T1 스키마·RLS, T2 Google 로그인(proxy.ts), T3 R2 presign API | 189,150 | PASS (MEDIUM 2·LOW 7) |
| 메인 | 로그인 전 화면(가운데 워드마크+버튼, 세션 확인 전 깜빡임 제거) | — | |
| 메인 | 리뷰 반영: 허용 판정을 `isAllowedUser`(Google provider + 이메일 확인 + ALLOWED_EMAIL)로 강화 + 회귀 테스트(mutation 빨간불 확인), SIGNED_OUT 빈 화면, `auth_error` 쿼리 제거, 403 'Forbidden' 구분, presign 실패 JSON 500 | — | |

| r2 (resume) | T4 프리셋·로고 Supabase+R2(가져오기만, 내보내기 제거, IndexedDB 제거), T5 앨범에 저장(원본·완성본 JPEG 0.92·썸네일 1200px, 덮어쓰기, loadAlbumPhoto) | 443,309 | PASS (MEDIUM 4·LOW 6) |
| 메인 | r2 리뷰 반영: 오류 문구 한국어 고정(`describeError`, 영어 라이브러리 메시지 숨김), 완성본 업로드 상한 20→60MB, 썸네일 축소 `imageSmoothingQuality='high'`, 앨범 저장 중 프리셋 버튼 비활성 | — | |

## 실기 확인 (2026-11-18)
- 마이그레이션은 사용자가 SQL Editor에서 실행(인앱 브라우저 붙여넣기 불가 → 메인이 Monaco에 값 주입, 길이 6,447자 일치 확인). REST로 4테이블 존재·비로그인 insert 401 확인.
- Google 로그인 성공. 로그인 탭에서 upload-url → R2 PUT(CORS) → download-url → GET(바이트 일치) → delete 모두 200, 다른 사용자 접두사 download-url 403.

## 남은 것
- MEDIUM(리뷰): DB 단계엔 '허용 계정 1개' 제약이 없다 → Supabase **Allow new users to sign up 끄기**(사용자 보류 중) + **Email provider 끄기** 권장, check-cloud.sh에 `disable_signup`·`external.email` 확인 추가.
- LOW: `*_key`가 `user_id/`로 시작하는 check 제약(다음 마이그레이션), check-cloud.sh의 `curl --user` 인자 노출, Header 인라인 스타일.
- 로그인 전 화면의 실제 모습은 로그아웃 때 확인.

## r2 실기 (2026-11-18)
- 사용자: 백업 가져오기 → 로고 7개 R2 업로드 확인. 앨범 저장 1건(원본·완성본·썸네일 R2 생성 확인).
- 메인: 새 탭에서 1200×800 시험 사진 '앨범에 저장' → 토스트 "앨범에 저장했습니다." 우상단 표시, 버튼 '앨범에 덮어쓰기'로 전환, R2에 3종 생성. **시험 사진 1건이 앨범에 남아 있음**(T6 삭제 기능으로 정리).

## 사용자 지적 → 후속 (2026-11-18, "후속작업으로 가자")
1. 프리셋 모달이 비어 있으면 높이가 납작해진다 → 최소 높이/빈 상태 레이아웃.
2. 가져오기 덮어쓰기 확인이 모달 본문 자체를 확인 화면으로 바꾼다 → 모달은 그대로 두고 별도 확인(AlertDialog 등).
3. 불러오는 중 로딩 UI가 없어 멈춘 것처럼 보인다 → 프리셋 첫 로드·가져오기·앨범 저장 중 로딩 표시.
4. 앨범 저장 때 토스트가 안 보였다(사용자). 메인 재현에서는 우상단에 떴음 — 사용자 화면 조건(큰 파일 업로드 지연, 사이드패널 폭, 다른 버튼) 확인 필요.

## r2 리뷰 남은 것 → T6 라운드에 포함
- MEDIUM: `readPresets`가 로고 하나 실패에 전체 실패 → 로고별 실패 허용.
- MEDIUM: `replacePresets` 도중 실패 시 덮어쓴 로고의 이전 R2 객체가 고아로 남음 → catch에서도 미참조 이전 키 정리.
- LOW: 애매한 실패 후 재시도 때 고아(설계상 감수, orphan sweep 후속 후보) / GC 실패를 저장 실패로 보고 → 별도 경고 / 탭 간 GC 경합(1인용이라 감수) / 로그아웃 시 logoCache 비우기 / 백업 교체 확인 문구에 '앨범 사진의 카메라·필름 연결이 끊길 수 있음' 한 줄.
