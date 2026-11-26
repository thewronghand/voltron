3회차 수정과 회귀 테스트를 반영했습니다. 메인이 복원한 **내보내기 진행 중 아이콘 재진입**은 유지했습니다. 브랜치는 `feat/editor-first-flow`이며 커밋과 패키지 변경은 하지 않았습니다.

### 변경 파일

이번 회차 기준입니다. 기존 워킹트리의 1·2회차 변경과 메인 변경도 유지했습니다.

- 추가: [exportSession.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/exportSession.test.tsx)
- 수정:
  - 편집기: [EditorContainer.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/EditorContainer.tsx), [EditorScreen.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/EditorScreen.tsx), [MakeModal.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/MakeModal.tsx)
  - 곡 기능: [ExportForm.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportForm.tsx), [ExportSession.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportSession.tsx), [IconAction.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/IconAction.tsx), [LyricsEditor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/LyricsEditor.tsx), [useSongController.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/useSongController.ts)
  - 사이드카: [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py)
  - 테스트: `editorContainerFlow.test.tsx`, `editorFlow.test.tsx`, `exportFlow.test.tsx`, `exportForm.test.tsx`, `iconAction.test.tsx`, `makeFlow.test.tsx`, `monitorFlow.test.tsx`, `songDetailLifecycle.test.tsx`, `fixtures/uiRender.tsx`, `tests/test_alignment_flow.py`
- 이번 회차에서 삭제한 파일은 없습니다.

### 항목별 처리

- **P1** 영상 곡의 분리 전·만들기 모달 표시 중·작업 중에는 proxy를 자동 시작하지 않습니다. 작업이 끝나도 사본이 없으면 작업 단위로 한 번 재시도합니다. 준비된 사본은 이전 proxy 취소 기록보다 우선합니다.
- **P2** 가사가 없거나 정렬 전인 곡을 내보낼 때 → 실제 요청의 `lyrics: false`는 유지하고, 저장 기본값은 이전 가사 포함 선택을 보존합니다. 이전 선택이 없었다면 `null`로 두어 정렬 후 기본 체크가 켜집니다. 저장 부분에서 처리했으며 출력 옵션은 변경하지 않습니다.
- **P3** 내보내기 작업 중 편집기 아이콘이 활성화되고 진행 창을 다시 여는 테스트를 추가했습니다.
- **P4** 저장된 가사를 고치지 않고 다시 만들 때 → **저장된 가사로 만들기**를 표시하고 가사 저장 없이 설정 저장과 만들기만 수행합니다. 루비 결정을 복원하지 못한 옛 곡도 확인 없이 이 경로를 쓸 수 있으며, 루비를 확인해 수정하는 경로도 유지했습니다.
- **P5** 다시 만들기 실패 후 분리와 음표가 모두 `none`이면 열린 모달이 닫을 수 없는 상태로 바뀝니다.
- **P6** 비활성 아이콘의 포커스 가능한 요소 한 곳에 이름·`aria-disabled`·설명을 연결했습니다.
- **P7** 목록에서 내보내기를 연 뒤 곡 조회 중이거나 조회가 실패하면 모달 안에 상태를 표시합니다.
- **P8** 가사를 포함하지 않는 영상 요약에서는 박스 설정을 생략합니다. 작업 시작 함수는 판별된 인자 타입으로 묶어 `form!` 단언을 제거했습니다.
- **P9** 만들기 요청이 진행되는 동안 목록 버튼을 비활성으로 표시하고, 요청이 끝나면 다시 활성화하는 방식을 선택했습니다.

기존 테스트에서는 가사 없는 내보내기의 저장 기본값 기대치를 `false`에서 `null`로, 다시 만들기 버튼 문구를 새 문구로 바꿨습니다. Electron 화면 테스트는 조회 중 모달이 먼저 나타나는 흐름에 맞춰 실제 내보내기 설정이 뜰 때까지 기다립니다.

### 빈틈

Windows에서는 실행하지 않았고, CLI의 MP3·MP4·ASS를 별도 기준 산출물과 바이트 단위로 비교하지 않았습니다. 2회차에 확인한 정렬 중 일반 예외의 `detail` 누락 경로는 이번 범위에서 변경하지 않았습니다.

### 게이트

| 게이트 | 종료값 | 관측 |
|---|---:|---|
| `uv run pytest -q` | `EXIT=0` | 602개 실행, 11개 건너뜀, 경고 1개 |
| `uv run ruff check .` | `EXIT=0` | |
| `uv run ruff format --check .` | `EXIT=0` | |
| `uv run mypy` | `EXIT=0` | |
| `pnpm test` | `EXIT=0` | 54개 파일, 325개 테스트 |
| `pnpm typecheck` | `EXIT=0` | |
| `pnpm lint` | `EXIT=0` | 첫 실행은 빌드 임시 파일 삭제와 겹쳐 `EXIT=2`; 단독 재실행은 `EXIT=0` |
| `pnpm build` | `EXIT=0` | |