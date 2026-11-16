r4 변경을 마쳤습니다. 프리셋 목록에서 브랜드와 모델·필름 이름을 분리하고, 항목 앞에 로고를 원본 색으로 표시합니다. 브랜치는 `feat/mvp`이며 커밋하지 않았습니다.

변경 파일은 [PresetsDialog.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/PresetsDialog.tsx), [LogoThumbnail.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/LogoThumbnail.tsx), [StripEditor.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/StripEditor.tsx), [page.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/page.tsx), [globals.css](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/globals.css)입니다.

Astryx `Thumbnail`의 기본 이미지 맞춤은 잘림 방식이어서 `object-fit: contain`을 적용했습니다. 목록 로고 칸은 48px이며, 로고가 없는 항목에는 같은 크기의 기본 아이콘을 표시합니다. 로고 변경과 모달 닫기 시 Object URL 해제도 확인했습니다.

미리보기 래퍼는 Astryx `VStack`, 띠의 투명 클릭 영역은 ghost `Button`으로 교체했습니다. 소스에 직접 남은 네이티브 요소는 그리기용 `<canvas>`, 문서 구조용 `<html>`·`<body>`·`<header>`, 다운로드를 위해 생성하는 `<a>`입니다. Astryx 컴포넌트 내부에서는 네이티브 이미지와 버튼 등을 렌더링합니다.

| 검증 명령 | 결과 |
|---|---:|
| `pnpm typecheck` | `EXIT=0` |
| `pnpm lint` | `EXIT=0` |
| `pnpm test` | `EXIT=0` — 9개 파일, 22개 테스트 |
| `pnpm build` | `EXIT=0` |

브라우저에서 색상 로고와 빈 로고 칸, 검색 후보 선택, 미리보기 팝오버 편집·되돌리기, 모바일 모달을 확인했습니다. 생성한 테스트 Object URL 9개는 모두 해제됐습니다.