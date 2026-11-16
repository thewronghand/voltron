# mvp — Codex executor 기록 (1차: 사진 업로드 → 프리셋·정보 입력 → 띠 직접 수정 → 원본 해상도 내보내기)

| 라운드 | 내용 | 모델·effort | 소요 | 토큰 | 게이트 | 리뷰 |
|--------|------|-------------|------|------|--------|------|
| r1 | 전체 MVP(Next.js+StyleX+Astryx 설정, 테마, IndexedDB·시드, 편집기·렌더러·내보내기, 프리셋·로고 검색, 백업·복원) | gpt-6.1-terra max (priority) | 14.5분 | 248,846 | 4종 EXIT=0, test 12 | PASS (MEDIUM 4·LOW 10) |
| 메인 직접 | 사용자 지적: 장식 카피 제거, 배경 흰색 쪽으로(#fafaf9 등, 테마 재빌드) | — | — | — | — | — |
| r2 (resume) | 사용자 지적: Astryx를 Button만 씀 → 폼·내비 전면 Astryx 교체, 문구·배경 정리, 스트립 인라인 편집 + 아이콘 되돌리기, r1 리뷰 MEDIUM·LOW | 〃 | 26.5분 | 1,035,762 | 4종 EXIT=0, test 19 | PASS (MEDIUM 2·LOW 10) |
| 메인 직접 | 사용자 요청: 프리셋 목록 수정·삭제 → `IconButton`(PencilSquare·Trash, label `수정: 브랜드 기종`) | — | — | — | 4종 EXIT=0 | — |
| 메인 직접 | r2 리뷰 MEDIUM: 현재 카메라·필름에 로고가 없으면 가운데 Selector의 해당 옵션 `disabled`(화면에서 aria-disabled 확인), 남은 설명 문구 2개·'JPG / PNG' 제거. 이용 조건 안내·개수·성공 배너는 사용자 판단으로 남김 | — | — | — | 4종 EXIT=0 | — |

## 사용자 결정 (2026-11-16, 착수 전)
- 앨범은 1차에서 뺀다. 사진 넣기 → 필름스트립 띠 → 내보내기까지.
- 저장소 IndexedDB 확정. 시드 렌즈 값은 웹 조사(기획 문서 "시드 카메라").
- 띠에 채운 뒤 직접 수정 가능. 촬영자 이름 기본값 `thewronghand`.

- session id: `01a1e1f9-447a-7f43-bdaa-b88c36b3c224`

## 메인이 실측한 것
- 샌드박스 쓰기 경로: pnpm 전역 store를 `writable_roots`에 넣지 않으면 에러 없이 작업 폴더에 `.pnpm-store/`가 생긴다 → `~/Library/pnpm`·`~/Library/Caches/pnpm` 추가(가이드 반영).
- r1 게이트 4종 메인 재실행 EXIT=0. 실제 화면(built-in browser, 6000×4000 합성 사진): 업로드 → 원본 크기 표시 → 카메라 선택·ISO 입력 → 띠 미리보기, 칸 직접 수정 후 카메라 변경 시 수정 칸 유지·나머지 갱신 확인. 내보내기 확인은 사용자가 창을 쓰는 중이라 r2 뒤로.
- 빌트인 브라우저 `preview_start`는 코드 레포가 아니라 voltron-personal 루트 `.claude/launch.json`을 읽는다 → 루트에 `filmstrip-dev`(3417) 추가.
- Next 16 Turbopack dev는 이 환경에서 `unable to start FSEvent stream`로 종료(Codex 보고) → dev는 webpack+polling.
- r1 결정(Codex): 띠 로고는 회색조로 변환해 그림(`loadMonochromeLogo`) — 사용자에게 알림.
- r2 후 실제 화면(새 탭, 6000×4000 합성 사진): 필름 프리셋 추가 + Commons에서 Kodak 로고 검색·선택·저장 → 편집기에서 Minolta AF-E·Kodak Gold 200 선택(ISO 200 자동) → 스트립 왼쪽 위 인라인 수정(되돌리기 아이콘 표시) → 가운데를 필름 로고로 전환 → JPG 내보내기 결과 6000×4680(띠 680px), 사진 픽셀·띠 바탕 #f2f2f0 확인. 스크린샷 `screens/r2-*`.
- 관찰: 띠(출력물) 바탕은 #f2f2f0 그대로라 앱 배경(#fcfcfb)보다 어둡다. 스트립 편집기의 로고는 실제 띠 비율보다 크게 보인다. 개발 DB의 Samurai 렌즈에는 이전 시드의 `(하프 프레임)`이 남아 있다(코드 시드는 수정됨).
- r2 리뷰 LOW 10건은 후속 후보(파일 형식 거부 무반응, 연속 업로드 경합, 미리보기 축소 비트맵, 오류 Banner status, 삭제 확인 destructive, 중복 aria-label, 모바일 scaleX 편법, '자동' 옵션 중복 등).

## r3~r8 (2026-11-16, 같은 Codex 세션 resume — 토큰은 누적 맥락 포함이라 라운드마다 커짐)

| 라운드 | 내용 | tokens used | 비고 |
|---|---|---|---|
| r3 | Astryx neutral + Pretendard, 단일 페이지, 프리셋 모달, 미리보기 띠 팝오버 편집, 참고 이미지 띠 배치, 로고 원본 색 | 1,369,666 | |
| r4 | 프리셋 브랜드/모델 분리·로고 썸네일 앞칸, 네이티브 요소 → Astryx | 1,766,661 | r3 도중 사용자 정정 |
| r5 | neutral 위 최소 오버라이드(radius 0, 필드 lg, 바탕 #fcfcfc) | 1,864,554 | |
| r6 | 미리보기 등장 모션, 플로팅 라벨(FloatingField) | 1,959,884 | |
| 메인 | 셀렉트 '선택 안 함' 라벨 내려앉음, 저장 형식 팝오버, 저장 버튼 입력 영역 우하단 | — | |
| r7 | 프리셋 추가/수정 팝오버, 로고 검색어 직접 입력, 칸별 스크롤(ScrollableArea), 커스텀 스크롤바, 토스트 | 2,126,341 | |
| r8 | 추가/수정 팝오버 → Astryx Drawer(스크림 25%), 백업 버튼 모달 헤더로 | 2,601,260 | 사용자 결정 |
| 리뷰 | reviewer: BLOCKER 0·MAJOR 0·MEDIUM 1·LOW 7 → **PASS** | — | 화면 승인 후 1회 |
| 메인 | MEDIUM(로고 텍스트가 Pretendard에 없는 글자뿐이면 글꼴 로드 실패) 수정 + 회귀 테스트(mutation 빨간불 확인), LOW: 폐기 테마 흔적 제거·StyleX 런타임 버전 고정 | — | |

남은 LOW(후속): 미리보기 오류 배너 미해제, Commons TIFF/PDF 원본 선택 실패, 비활성 로고 선택 잔류, 저장 후 refresh 실패 시 중복 저장 가능, JPG 재압축(0.95).
관찰: resume 누적으로 토큰이 라운드마다 ~10~20%씩 늘었다. 다음 단계(클라우드 앨범)는 새 Codex 세션으로 시작하는 편이 낫다.
