구현했습니다. 데스크톱 여러 장, 모바일 10장 초과 또는 공유 미지원 상태에서는 저장 팝오버를 열 때 이미지를 만들지 않고, **완료**를 누르면 한 장씩 렌더링해 ZIP에 넣습니다. 실패한 장은 제외하고 계속 처리하며, 재시도하면 실패분만 새 ZIP으로 받습니다. 원래 한 장을 내보내는 경우에는 JPG로 받습니다.

공유 함수가 있는 모바일에서 10장 이하는 기존처럼 미리 렌더링하고 완료 클릭 안에서 공유를 호출합니다. 실제 `canShare`가 거절하면 다운로드로 대체합니다. 관련 분기는 [SavePopover.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/SavePopover.tsx:216), 스트리밍 조립과 폴백은 [batch-export.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/batch-export.ts:44)와 [zip.worker.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/zip.worker.ts:12)에 있습니다.

앨범 그리드는 사진 비율에 맞는 회색 자리를 먼저 잡고 썸네일을 표시합니다. 상세보기와 앨범에서 연 편집기는 흐린 썸네일을 먼저 보여주고, 선명한 이미지가 준비되면 교체합니다. 원본이 준비되기 전에는 편집과 저장을 막으며, 동작 줄이기 설정을 반영했습니다. 표시는 [AlbumGrid.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/AlbumGrid.tsx:49), [AlbumDetail.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/AlbumDetail.tsx:23), [page.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/page.tsx:269)에 있습니다. 내보내기는 원본을 사용합니다.

ZIP 경로에서는 현재 장의 렌더 결과를 ZIP 추가와 선택한 앨범 업로드가 끝난 뒤 놓습니다. 완성된 ZIP 청크는 마지막 `Blob` 생성까지 메인 메모리에 남습니다. 공유 경로에서는 동기 공유를 위해 최대 10장의 결과를 미리 보관하고, 앨범 업로드가 끝난 장의 `prepared`를 해제합니다.

검증 결과는 다음과 같습니다.

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`: 각각 **EXIT=0**. 테스트 161개 실행.
- 정적 파일 문자열 검색: 일치 없음(`rg` EXIT=1).
- `next-env.d.ts` 변경 없음. 실제 앨범에 테스트 사진을 올리지 않았고 커밋하지 않았습니다.
- 실제 브라우저 화면 전환과 iOS 공유 시트·다운로드는 확인하지 못했습니다.

로컬 화면을 확인하기 위해 현재 Chrome 창에 연결해도 될까요?

내장 브라우저 연결은 사용할 수 없었고, 기존 Chrome 연결은 관련 없는 비공개 탭이나 로그인 정보가 노출될 수 있다는 이유로 자동 승인 검토에서 거절됐습니다.