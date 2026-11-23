캡션 띠에 **기본·필름 중심·카메라 중심·촬영자 강조** 프리셋을 추가했습니다. 기존에는 칸 내용이 고정되어 있었고, 이제 편집기에서 프리셋을 선택하면 각 칸의 내용과 편집 라벨이 함께 바뀝니다. 기본 프리셋은 기존 출력과 같습니다.

‘띠 구성’은 [편집기 촬영 정보 입력 목록 맨 앞](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code-2/src/app/page.tsx:411)에 두었습니다. 띠 전체에 적용되는 구성을 개별 촬영 정보보다 먼저 선택할 수 있도록 한 위치입니다.

프리셋을 바꾸면 텍스트 칸 네 곳의 직접 수정은 초기화되고, 직접 선택한 로고는 유지됩니다. 같은 프리셋을 다시 선택하면 변경하지 않습니다. 필름 중심의 자동 로고는 필름 로고 → 필름 브랜드 → 카메라 로고 → 카메라 브랜드 순으로 선택합니다.

변경 파일은 다음과 같습니다.

- [caption-presets.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code-2/src/lib/caption-presets.ts:3), [slots.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code-2/src/lib/slots.ts:24): 프리셋 정의, 슬롯 계산 및 전환 처리
- [page.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code-2/src/app/page.tsx:411), [StripEditor.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code-2/src/components/StripEditor.tsx:34): 선택 상자와 프리셋별 칸 라벨
- [album.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code-2/src/lib/album.ts:92), [album-gallery.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code-2/src/lib/album-gallery.ts:81): 앨범 저장·복원, 일괄 준비 및 미저장 감지
- 테스트: [slots.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code-2/src/lib/__tests__/slots.test.ts:44), [batch-snapshot.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code-2/src/lib/__tests__/batch-snapshot.test.ts:36), [cloud-repositories.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code-2/src/lib/__tests__/cloud-repositories.test.ts:304), [accessibility.test.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code-2/src/components/__tests__/accessibility.test.tsx:17)

검증 결과는 `pnpm typecheck` **EXIT=0**, `pnpm lint` **EXIT=0**, `pnpm test` **EXIT=0**, `pnpm build` **EXIT=0**입니다. 전체 테스트는 176개가 실행됐고, `next-env.d.ts`는 바뀌지 않았습니다.

일괄 처리 테스트는 캔버스 그리기를 모킹하여 각 사진에 전달된 슬롯과 앨범 저장 행, ZIP 내용을 확인했습니다. 실제 화면과 사진의 시각 확인은 이번 태스크 1·2 범위에서 수행하지 않았습니다. 커밋은 하지 않았습니다.