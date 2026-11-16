neutral 테마에 요청한 세 가지 오버라이드를 적용했습니다. Pretendard와 나머지 neutral 스타일은 유지했습니다.

변경 파일:

- [globals.css](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/globals.css:5): 배경과 반경 토큰, 팝오버 버튼 정렬
- [page.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/page.tsx:186): 편집기 필드와 내보내기 선택기 크기
- [PresetsDialog.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/PresetsDialog.tsx:144): 프리셋 입력 필드 크기
- [StripEditor.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/StripEditor.tsx:51): 팝오버 입력과 되돌리기 버튼 크기

Astryx 문서와 `theme targets`를 확인해 기존 neutral CSS에 토큰만 덮어썼습니다. `--radius-none`, `--radius-inner`, `--radius-element`, `--radius-container`, `--radius-page`, `--radius-chat`, `--radius-full`은 모두 `0px`, `--color-background-body`는 `#fcfcfc`입니다. 필드는 문서화된 `size="lg"`를 사용했습니다.

실제 dev 화면에서 TextInput·NumberInput·DateInput·Selector는 **32px → 36px**로 측정됐습니다. 내보내기 선택기와 저장 버튼, 팝오버 입력과 되돌리기 버튼도 각각 36px로 맞췄습니다. 모달·선택 메뉴·달력·팝오버에서 표시된 요소의 모서리 반경은 0px이었고, 배경은 `rgb(252, 252, 252)`였습니다.

검증 결과:

- `pnpm typecheck` — EXIT=0
- `pnpm lint` — EXIT=0
- `pnpm test` — EXIT=0, 9개 파일의 테스트 22개 실행
- `pnpm build` — EXIT=0

스크린샷을 `/private/tmp`에 쓰려는 시도는 브라우저 도구의 경로 제한으로 `File access denied`가 나와, 레포 임시 경로에서 확인한 뒤 삭제했습니다. 브랜치는 `feat/mvp`를 유지했고 커밋하지 않았습니다.