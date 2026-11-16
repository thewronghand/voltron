r3 구현을 마쳤습니다. `feat/mvp`에서 작업했으며 커밋하지 않았습니다.

### 변경 파일

- [편집기](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/page.tsx), [프리셋 모달](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/PresetsDialog.tsx), [미리보기 띠 편집](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/StripEditor.tsx)
- [테마·배치 스타일](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/globals.css), `layout.tsx`, `providers.tsx`, `Header.tsx`
- [띠 치수](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/layout.ts), [canvas 렌더러](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/frame.ts), 글꼴 로딩·로고·슬롯 로직과 관련 테스트
- `package.json`, `pnpm-lock.yaml`: neutral 테마와 Pretendard 추가
- `/presets` 페이지와 기존 커스텀 테마 파일 삭제

### 판단 사항

- Astryx의 `docs use-a-theme --full`에서 `Theme`에 테마 객체가 필수임을 확인했습니다. 기본 제공 `neutral`의 빌드 객체와 CSS를 직접 불러왔습니다. `neutral`의 외부 Figtree CSS는 불러오지 않고, 문서에 나온 글꼴 토큰 두 개만 Pretendard로 지정했습니다. 페이지 배경은 neutral의 기본 body 색상 `#f1f1f1`입니다.
- Pretendard는 npm 패키지의 가변 dynamic-subset을 앱에서 직접 서빙합니다. 미리보기와 내보내기 전에 실제 문자열에 필요한 400·600·700 굵기를 `document.fonts.load`로 기다립니다. 브라우저에서 글꼴이 로드됐고 요청 출처가 로컬 서버임을 확인했습니다.
- Astryx `Dialog` 문서는 중첩을 피하도록 안내하므로, 삭제·복원 확인을 같은 프리셋 모달 안의 단계로 구성했습니다. 띠 편집은 `Popover`와 `TextInput`을 사용하며 Enter·Esc 닫기와 칸별 되돌리기를 확인했습니다.
- 6,000×4,000 기준 띠 높이는 420px, 위 글자는 약 101px, 좌우 여백은 189px입니다. 로고 높이는 최대 약 181px, 구분선은 210px입니다. 오른쪽 글자의 실제 폭을 측정해 로고와 구분선을 배치하고, 긴 글자는 최대 폭 안에 맞춥니다.

### 남은 네이티브 요소와 빈틈

미리보기의 `<canvas>`와 로고 표시용 `<img>`가 남습니다. 투명한 띠 클릭 영역은 Astryx `Popover`의 렌더 함수에 연결한 네이티브 `<button>`입니다. 페이지 루트와 문서 구조에도 시맨틱 HTML을 사용합니다.

neutral 기본 body 배경은 위에서 확인한 `#f1f1f1`이며, 색상 오버라이드는 추가하지 않았습니다.

### 검증 결과

| 명령 | 결과 |
|---|---:|
| `pnpm typecheck` | `EXIT=0` |
| `pnpm lint` | `EXIT=0` |
| `pnpm test` | `EXIT=0` — 9개 파일, 22개 테스트 |
| `pnpm build` | `EXIT=0` |

지정한 `rg` 검색은 일치 항목이 없었습니다(`RG_EXIT=1`). 브라우저에서 프리셋 추가·삭제·복원, 삭제된 선택의 해제, 빈 띠 칸 편집, 로고 선택지 비활성화와 모바일 모달 스크롤을 확인했습니다.

6,000×4,000 합성 사진을 실제 앱에서 PNG로 내보낸 결과는 **6,000×4,420**이었고, 생성한 빨간 로고의 색이 유지됐습니다. [띠 렌더 PNG](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-workflow/exec/mvp/screens/r3-strip-render.png)를 요청 경로에 저장했습니다. 해당 경로는 기본 샌드박스에서 `Operation not permitted`가 발생해 승격된 쓰기로 저장했습니다.