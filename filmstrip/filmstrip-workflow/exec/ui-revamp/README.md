# UI 개편 (2026-11-23, 브랜치 feat/ui-revamp)

허브 세션이 전달한 사용자 합의 3건: U1 편집기 모달, U2 '저장' 버튼+팝오버, U3 여러 장 일괄. 분해안·결정은 `../../planning/03-UI-개편.md`.

| 라운드 | 내용 | 결과 |
|---|---|---|
| r1 | Codex U1·U2 | 게이트 EXIT=0. 메인 화면 확인(데스크톱·375px), '새로 만들기' 칸이 폰에서 67px라 라벨 넘침 → container query로 작은 칸은 + 아이콘만(메인) |
| r2 | Codex U3 (fflate 0.8.3 MIT) | 게이트 EXIT=0, 3장 ZIP 화면 확인 |
| 리뷰1 | reviewer | PASS (MEDIUM 4, LOW 6) → r3 |
| r3 | 실패 원인 표시, 1장 대체는 JPG, 그리드 반영 1건씩, ZIP 지연 생성·워커 | 게이트 EXIT=0 |
| 리뷰2 | reviewer (fresh) | PASS (MEDIUM 4, LOW 7) → r4 |
| r4 | 업로드 후 albumId·저장 스냅숏 기록, 파일만+공유 취소 시 팝오버 유지, 앨범만 모드 prepared 즉시 해제, 워커 분리 | 게이트 EXIT=0, build EXIT=0(Codex), 2장 ZIP 화면 확인 |
| 리뷰3 | reviewer (fresh) | PASS (MEDIUM 1, LOW 3) → 사용자 '고치고 커밋' |
| r5 | 앨범만 모드: 팝오버 열 때 렌더 안 함, '완료' 후 한 장씩 렌더→업로드→해제 | 게이트 EXIT=0(154), 화면 확인: 앨범만=3장 '대기'·완료 활성, 파일 켜면 3/3 미리 렌더 |
| 리뷰4 | reviewer (fresh) | PASS (MEDIUM 3, LOW 5). MEDIUM 2(업로드 실패 시 진행 바 잔류)는 메인이 catch에서 지움 — 게이트·build EXIT=0 |

## 남은 것 (반영 안 함)
- MEDIUM: 파일 내보내기 모드는 동기 share 때문에 N장을 전부 들고 있고, ZIP(폰 10장 초과·데스크톱)은 복사본+결과까지 최대 약 3배. 36장을 폰에서 ZIP으로 받으면 iOS 탭 종료 위험 — 후속 후보: fflate `Zip` 스트리밍(한 장씩 push 후 해제) 또는 폰 장수 경고.
- MEDIUM: 미리 렌더 중에는 팝오버 닫기·체크 변경 불가(취소 없음) — 후속 후보: 렌더 큐 취소.
- LOW: 새 묶음 교체 시 확인 없음(기존 한 장 동작과 같음) / 교체 확인창 문구가 '사진 열기' 재사용 / 중첩 대화상자 Esc 미검증 / 장마다 로고 재디코드·미해제 / savePhotos 렌더마다 직렬화.
- 이전 LOW: 저장 안 된 장만 빼면 거짓 미저장 확인 / 같은 id 로고 이미지만 바꾸면 재저장 건너뜀 / `.next/static/media`에 zip.worker TS 원본 복사.

## 미확인
- 실제 앨범 업로드(테스트 데이터가 남아 안 함 — Codex는 모의 저장소로 확인), 실기기 폰 공유 시트·iOS 다운로드.
