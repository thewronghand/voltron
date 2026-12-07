# 게스트 공개 앨범 (2026-11-24, 브랜치 feat/public-album)

허브 전달 합의 → 분해안 `../../planning/05-게스트-공개-앨범.md`(사용자 '제안대로 진행'). Codex 사용 불가로 executor는 Opus 서브에이전트.

| 라운드 | 내용 | 결과 |
|---|---|---|
| r1 | T1~T4 (0004 SQL, /api/public/*, 소유자 공개 체크·스위치·자물쇠, GuestAlbum) | 게이트 EXIT=0(233) |
| 리뷰1 | reviewer | PASS (MEDIUM 4, LOW 3) → r2 |
| r2 | 칸 없으면 체크 숨김, 공개만 바뀐 기존 사진은 is_public만 update, RPC 키 노출 주석, 0004_verify | 게이트 EXIT=0(237). verify는 메인이 `supabase/checks/`로 이동(db push 오실행 방지) |
| 리뷰2 | reviewer (fresh) | FAIL — HIGH: 같은 팝오버에서 저장 끝난 장의 공개 전환 무시 |
| r3 | 행별 savedId·savedPublic, openedAlbumPublic, verify (f)(g), 서명 URL 철회 불가 제약 명시, 인덱스 | 게이트 EXIT=0(239) |
| 화면 | 게스트(Playwright 비로그인): 격자 12장·상세 이미지만·로그인 버튼. 소유자: 스위치 끔→게스트 11장·같은 빈 응답·자물쇠·순서 유지→원복 | 확인 |
| 리뷰3 | reviewer (fresh) | FAIL — HIGH: 여러 장 묶음 재오픈 시 savedPublic을 기억값으로 초기화 |
| r4 | 장별 albumPublic을 page 상태에, 기억값은 새 사진 저장 성공 시만, GuestAlbum 렌더 테스트, verify (h) | 게이트 EXIT=0(244) |
| 리뷰4 | reviewer (fresh) | PASS (MEDIUM 4, LOW 4) |
| r5 | 공개 갱신 실패 시 savedPublic '모름', 트리거 단순화, verify (g) 확장·(i)(j) | 게이트 EXIT=0(246) |

## 남은 것 (반영 안 함)
- 테스트 공백: AlbumDetail 공개 스위치·자물쇠 배지 렌더(화면에서 확인), 컴포넌트 래퍼 catch 경로.
- LOW: 0004 미적용 DB에서 칸 없음 발견 전 체크박스 노출(그 DB엔 공개 함수 없어 노출 없음) / 앨범 끈 상태의 비활성 체크 표시 / 게스트 타일 재서명 실패 시 빈 칸 / 게스트 로그인 버튼 아이콘 없음 / 공개 라우트 요청 제한 없음.
- 받아들인 제약: 서명 URL 60분 철회 불가, anon RPC로 공개 사진 키 문자열 노출.
