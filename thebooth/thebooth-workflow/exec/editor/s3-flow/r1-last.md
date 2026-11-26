요청한 목록 ↔ 편집기 흐름을 구현했습니다. 브랜치는 `feat/editor-first-flow`이고, 커밋과 패키지 변경은 하지 않았습니다.

### 1. 변경 파일

추가:

- [편집기](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor): `EditorContainer.tsx`, `MakeModal.tsx`
- [곡 기능](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs): `ExportSession.tsx`, `useSongController.ts`
- [앱 테스트](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests): `addEditorFlow.test.tsx`, `editorContainerFlow.test.tsx`, `listEditorFlow.test.tsx`, `makeFlow.test.tsx`
- [사이드카 테스트](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests): `test_screen_settings_flow.py`

수정:

- [앱 진입점](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/App.tsx), [API 클라이언트](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/lib/api.ts)
- [편집기](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor): `EditorScreen.tsx`, `Monitor.tsx`, `Timeline.tsx`, `timelineLogic.ts`
- [곡 기능](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs): `ExportForm.tsx`, `ExportModal.tsx`, `IconAction.tsx`, `LyricsEditor.tsx`, `SongList.tsx`, `lyricsEditorLogic.ts`, `songLogic.ts`, `songSetup.ts`
- [사이드카](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth): `library.py`, `server.py`, `timing.py`
- [앱 테스트](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests): `api.test.ts`, `confirmation.test.tsx`, `confirmationModal.test.tsx`, `confirmationScreens.test.tsx`, `editorApi.test.ts`, `editorFlow.test.tsx`, `exportFlow.test.tsx`, `exportForm.test.tsx`, `exportSettingsFlow.test.tsx`, `lyricsEditor.test.ts`, `lyricsEditorLifecycle.test.tsx`, `songDetailLifecycle.test.tsx`, `songSetup.test.ts`, `uiLinkProps.test.tsx`, `uiRender.test.ts`, `videoSourceExport.test.tsx`, `fixtures/uiRender.mjs`, `fixtures/uiRender.tsx`
- [사이드카 테스트](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests): `test_alignment_flow.py`, `test_editor_batch.py`, `test_timing_editor.py`
- [README.md](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/README.md), [Windows 인계](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/docs/windows-handover.md), [Windows 확인 기록](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/docs/windows-results.md)

삭제: `SongDetail.tsx`, `SongSetupModal.tsx`, `TimingEditor.tsx`, `timingConfirmation.test.tsx`, `timingFlow.test.tsx`.

### 2. 판단 사항

- 컨테이너는 **`EditorContainer`**, 목록과 편집기의 공통 곡 조회·작업 추적은 **`useSongController`**로 분리했습니다.
- **다시 만들기**는 기존 `needsWork` 기준으로 필요한 단계가 있을 때 활성화합니다. 따라서 모든 단계가 준비된 곡에서는 이 버튼으로 모델 설정을 바꿀 수 없습니다.
- 저장하지 않은 타이밍이 있을 때 편집기 내보내기를 누르면, 저장된 타이밍만 반영된다는 확인을 받습니다. 편집 중인 타이밍은 유지합니다.
- 화면 값은 `song.json`의 **`export_defaults`**에 저장합니다. `PATCH /songs/{id}`가 화면 필드만 병합하며, 내보내기 이력이 없는 곡은 화면 필드만 저장하고 나머지는 기존 기본값을 사용합니다.
- “방금 끝난 내보내기”는 앱 실행 중 해당 곡의 `last_job`이 내보내기인 경우입니다. 이후 만들기가 시작되면 마지막 작업이 바뀝니다. proxy 작업은 별도 기록이라 마지막 내보내기 결과를 유지합니다.
- `GET /timing`은 편집기용 조회만 남겨 배치 불가능한 타이밍도 읽습니다. 내보내기와 일괄 저장이 사용하는 strict 검증 함수는 유지했습니다.
- 첫 만들기 여부는 앱 세션 동안 기억해, 작업 중 목록을 나갔다가 분리가 완료된 뒤 다시 들어와도 모달을 강제합니다.

### 3. 사용자에게 보이는 변화

- 곡을 누르거나 추가하면 곡 상세를 거치지 않고 편집기로 이동합니다. 처음에는 설정 → 선택 가사 → 만들기 모달이 열립니다.
- 목록 행과 편집기 상단의 아이콘에서 내보내기를 엽니다. 내보내기는 형식 → 설정 두 단계이며, 진행 중 창을 닫아도 작업이 계속됩니다.
- 제목은 편집기 상단에서 수정하고, 가사는 만들기 창 또는 편집기 **가사** 탭에서 편집합니다. 화면 설정과 배경 이미지 관리도 편집기 **화면** 탭으로 옮겼습니다.
- 분리 전에는 파형 API를 호출하지 않습니다. 정렬 부분 실패는 목록 상태와 편집기 가사 탭에 표시합니다.

기존 테스트는 삭제된 상세·블록별 타이밍 화면과 내보내기 가사 단계에 맞춰진 기대값을 새 흐름으로 바꿨습니다. 일괄 저장, strict 내보내기 검증과 옛 타이밍 수정본 관련 테스트는 유지했습니다.

### 4. 남은 확인

- Windows 실기와 반주기 재생은 확인하지 못했습니다. 실제 모델을 사용하는 네 가지 전체 앱 흐름도 이번 실행에서는 확인하지 못했습니다.
- 기준 `6fd83fa`와 현재 코드를 합성 음원·스텁 분리/정렬로 비교한 결과, MR MP3·보컬 MP3·MP4·ASS의 SHA-256은 각각 같았습니다. 실제 모델 출력 비교는 아닙니다.
- 편집기 진입 시 파형 캐시는 새로 쓰지 않도록 했습니다. 다만 영상 곡의 미리보기 사본이 없으면 기존 proxy 규칙에 따라 사본 파일이 생성될 수 있습니다.
- 배경 이미지 삭제는 이미지 삭제 후 화면 설정을 저장하는 두 요청입니다. 두 번째 요청이 실패하면 탭에 오류가 표시되며, 화면 배경을 다시 선택해야 할 수 있습니다.

### 5. 검증 게이트

| 게이트 | 결과 |
|---|---:|
| `uv run pytest -q` | `EXIT=0` — 585개 통과, 11개 건너뜀 |
| `uv run ruff check .` | `EXIT=0` |
| `uv run ruff format --check .` | `EXIT=0` |
| `uv run mypy` | `EXIT=0` |
| `pnpm test` | `EXIT=0` — 284개 통과 |
| `pnpm typecheck` | `EXIT=0` |
| `pnpm lint` | `EXIT=0` |
| `pnpm build` | `EXIT=0` |

앱 테스트에는 macOS Electron에서의 720px 목록 배치, 아이콘 클릭 분리, 첫 만들기 모달의 Esc·바깥 클릭 방지와 준비 화면 복귀 확인이 포함됐습니다.