r3 지적을 반영했습니다. r1·r2의 미커밋 변경과 생성 칸의 container query를 유지했고, 커밋하지 않았습니다.

- **실패 원인:** ‘실패’만 표시하던 행에 오류 문구를 추가하고, 첫 오류를 편집기 Banner에도 표시합니다. 401은 로그인 만료로 안내합니다. [SavePopover.tsx:39](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/SavePopover.tsx:39) · [SavePopover.tsx:111](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/SavePopover.tsx:111)
- **단일 파일 대체:** 폰 공유 실패나 미지원 시 한 장은 ZIP 대신 JPG로 내려받습니다. [batch-export.ts:87](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/batch-export.ts:87)
- **앨범 반영:** 저장 완료 장마다 알림을 한 건만 보내고, 같은 묶음의 이웃을 기준으로 재시도 후에도 선택 순서를 유지합니다. 모의 저장소 시험에서 완료된 세 장을 각각 한 번씩 조회했습니다. [page.tsx:351](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/page.tsx:351) · [AlbumGrid.tsx:24](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/AlbumGrid.tsx:24)
- **ZIP:** 미리 만들지 않고 실제 ZIP 다운로드가 필요할 때 생성합니다. ‘압축 중...’을 표시하며, fflate의 콜백 `zip`을 워커에서 실행합니다. 개발·프로덕션 빌드에서 워커 응답을 확인했습니다. [batch-export.ts:38](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/batch-export.ts:38) · [save-targets.ts:31](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/save-targets.ts:31)
- **기타:** 사용하지 않는 단일 저장 유틸과 해당 테스트를 정리했습니다. 썸네일 줄에는 `role="group"`을 적용하고 진행 한 줄만 live 영역으로 남겼습니다. 앨범 저장과 함께 공유를 취소하면 편집기를 유지해 다시 공유할 수 있습니다. [page.tsx:397](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/page.tsx:397) · [SavePopover.tsx:56](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/SavePopover.tsx:56)

검증 결과는 다음과 같습니다.

- `pnpm typecheck`: **EXIT=0**
- `pnpm lint`: **EXIT=0**
- `pnpm test`: **EXIT=0** — 27개 파일, 146개 테스트
- `pnpm build`: **EXIT=0**
- 지정한 `.next/static` 검색: **EXIT=1**, 일치 항목 없음. `next-env.d.ts` 변경 없음.

브라우저의 모의 폰 공유와 모의 저장소로 동작을 확인했습니다. 실제 iOS 공유 시트는 확인하지 못했습니다. 또 워커를 사용할 수 없는 환경에서는 ZIP 대체 처리가 메인 스레드에서 실행되므로 큰 묶음에서 화면이 잠시 멈출 수 있습니다.