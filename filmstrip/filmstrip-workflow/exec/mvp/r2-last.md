r2 구현을 마쳤습니다. 브랜치는 `feat/mvp`이며 커밋하지 않았습니다. 빈 레포에서 시작해 현재 파일은 Git에 미추적 상태입니다.

### 1. 변경 파일

- 화면과 스타일: [편집기](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/page.tsx), [프리셋](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/presets/page.tsx), [공통 스타일](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/globals.css), 레이아웃·한국어 공급자
- 컴포넌트: [스트립 인라인 편집기](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/StripEditor.tsx), 헤더, 접근 가능한 이름을 명시한 버튼 래퍼
- 로직과 테스트: `src/lib/`의 슬롯, Commons, IndexedDB, 백업, 렌더러, 드래그 처리 및 `src/lib/__tests__/`, `src/components/__tests__/`
- 테마와 설정: [filmstripTheme.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/theme/filmstripTheme.ts), 생성된 테마 CSS·JS, `package.json`, `pnpm-lock.yaml`
- 빈 화면 이미지: `public/film-empty.png`를 [film-empty.webp](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/public/film-empty.webp)로 교체

### 2. 컴포넌트 대응

| 기존 용도 | 적용한 Astryx 컴포넌트 |
|---|---|
| 텍스트·숫자·날짜 입력 | `TextInput`, `NumberInput`, `DateInput` |
| 프리셋·로고 선택 | `Selector` |
| JPG/PNG 선택 | `SegmentedControl` |
| 파일 선택 | `FileInput`과 파일 선택 버튼 |
| 탐색·제목·배치 | `TopNav`, `Link`, `Heading`, `Text`, `Grid`, `HStack`, `VStack`, `FormLayout` |
| 확인·상태·되돌리기 | `AlertDialog`, `Banner`, `IconButton` |

스트립도 `TextInput`을 사용합니다. 확인한 API에 테두리 없는 변형이 없어 `controlClassName`으로 평상시 테두리를 없애고 호버·포커스에만 밑줄을 표시했습니다. Astryx `Button`의 `label`이 접근성 트리에서 빈 이름으로 관측된 경우를 해결하기 위해 래퍼에서 `aria-label`을 명시했습니다.

소스에 직접 작성한 `<input>`, `<select>`, `<textarea>`는 없습니다. 남은 네이티브 요소는 미리보기 그리기에 필요한 `<canvas>`, 가변 크기의 로고를 표시하는 `<img>`, Next.js 문서 루트의 `<html>`과 `<body>`입니다. Astryx 컴포넌트 내부에서는 브라우저 네이티브 컨트롤을 렌더링합니다.

### 3. 지적별 처리

- **M1:** 카메라·필름 로고 선택은 현재 선택된 프리셋을 따라갑니다. 해당 로고가 없으면 칸을 비웁니다. 자동 선택에서는 브랜드 텍스트로 대체합니다.
- **M2:** 선택한 로고는 약 2,000px 썸네일을 요청합니다. SVG는 PNG 썸네일을, 더 작은 래스터는 원본을 사용합니다.
- **M3:** 보조 텍스트를 `#696963`으로 변경했습니다. 페이지 배경과 대비는 5.38:1입니다.
- **M4:** 슬롯 파생값을 메모화했습니다. 브라우저에서 형식 변경 시 미리보기가 다시 그려지지 않는 것을 확인했습니다.
- **L1:** Commons 결과를 `page.index` 순서로 정렬합니다.
- **L2:** 선택한 로고는 프리셋 저장 전까지 임시 상태에 두고, 저장·교체·삭제 시 참조 없는 Blob을 정리합니다.
- **L3:** 복원 시 알려진 필드만 새 객체에 담습니다.
- **L4:** JPG 내보내기 전에 연한 회색으로 투명부를 채웁니다. PNG는 투명도를 유지합니다.
- **L5–L8:** 파일 드롭의 기본 탐색을 차단하고, canvas 역할·상시 상태 영역·칸별 되돌리기 이름·현재 메뉴 표시를 추가했습니다.
- **L9:** 카드·팝오버·반전 표면과 전경 등 Astryx 기본 색상 토큰을 회색으로 덮었습니다.
- **L10:** 빈 화면 이미지를 2,510,971바이트에서 89,840바이트로 줄였습니다. 필름 선택을 해제해도 ISO는 유지합니다.

시드 렌즈는 `25-75mm F3.5-4.3`으로 수정했습니다. 요청대로 이미 생성된 DB에는 마이그레이션하지 않았습니다.

### 4. 테마 오버라이드

페이지 `#fcfcfb`, 표면 `#fefefd`, 패널 `#f5f5f3`을 사용합니다. Astryx의 면 색상은 회색으로, `#ff7259`는 테두리·밑줄·포커스 링에 사용했습니다. radius 토큰과 버튼 radius는 모두 0입니다. 생성된 테마 CSS에도 순수 흑백 표기가 없습니다.

테마 에디터 대신 실제 브라우저에서 확인했습니다. 선택된 내비게이션은 회색 배경, 선택된 로고 옵션은 투명 배경으로 관측됐습니다. 글꼴은 Arial과 시스템 한글 글꼴 대체 목록을 사용합니다.

### 5. 검증 결과

| 게이트 | 결과 |
|---|---:|
| `pnpm typecheck` | `EXIT=0` |
| `pnpm lint` | `EXIT=0` |
| `pnpm test` | `EXIT=0` — 9개 파일, 19개 테스트 |
| `pnpm build` | `EXIT=0` |

- 순수 흑백 표기 검색과 네이티브 입력 태그 검색은 모두 일치 항목이 없었습니다. 두 `grep` 종료 코드는 일치 항목 없음에 따른 `1`입니다.
- 별도 임시 복사본에서 `pnpm dev`를 실행해 `/`와 Astryx·StyleX CSS 응답이 모두 HTTP 200인 것을 확인하고, 해당 서버를 종료했습니다.
- 브라우저에서 6,000×4,000 생성 이미지를 JPG와 PNG로 내보내 각각 6,000×4,680 픽셀임을 확인했습니다. 프리셋 저장·삭제, 스트립 수정·되돌리기, Commons 로고 선택 취소도 확인했습니다.
- 개발 브라우저에서 `/favicon.ico` 요청은 404로 관측됐습니다.
- pnpm 저장소는 `/Users/euihyeon/Library/pnpm/store/v10`을 사용했고 레포 안 `.pnpm-store/`는 없습니다. 쓰기 경로 거부는 관측되지 않았습니다. 프로세스 조회용 `ps`는 샌드박스에서 `zsh:1: operation not permitted: ps`로 거부됐습니다.