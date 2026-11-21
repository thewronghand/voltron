편집기 셸과 타임라인을 구현했습니다. 브랜치는 `feat/editor-timeline`으로 유지했고 커밋하지 않았습니다.

### 1. 변경 파일

- [timing.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/timing.py) — 일괄 저장 사전 검증, 경고 계산, 구간 파형을 추가했습니다.
- [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py) — 일괄 저장을 잠금 안에서 검증하고 원자적으로 기록합니다.
- [server.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/server.py) — 일괄 저장 및 구간 파형 API를 추가했습니다.
- [test_editor_batch.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_batch.py) **새 파일** — 저장, 오류, 경고, ASS 반영과 파형을 검증합니다.
- [api.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/lib/api.ts) — 새 API와 블록별 문제 타입을 추가했습니다.
- [SongDetail.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongDetail.tsx) — 곡 상세의 편집기 진입과 편집기 모드를 연결했습니다.
- [SongJobProgress.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongJobProgress.tsx) — 편집기 상단용 축약 진행 표시를 추가했습니다.
- [TimingEditor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/TimingEditor.tsx) — 미저장 확인 후 새 편집기로 이동합니다.
- [LyricsEditor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/LyricsEditor.tsx) — 편집기용 타이밍 단계 숨김과 이동 콜백을 추가했습니다.
- [ExportModal.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportModal.tsx) — 옛 타이밍 화면의 편집기 이동 콜백을 전달합니다.
- [EditorScreen.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/EditorScreen.tsx) **새 파일** — 편집기 화면, 재생, 인스펙터와 가사 Modal을 구성합니다.
- [Timeline.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/Timeline.tsx) **새 파일** — 파형, 미니맵, 블록과 글자 경계 조작을 제공합니다.
- [timelineLogic.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/timelineLogic.ts) **새 파일** — 이동·늘이기·겹침·저장 요청 계산을 분리했습니다.
- [timeFormat.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/timeFormat.ts) **새 파일** — 시각 표시와 입력 해석을 담당합니다.
- [editorLogic.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorLogic.test.ts) **새 파일** — 시간과 타임라인 순수 로직을 검증합니다.
- [editorApi.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorApi.test.ts) **새 파일** — 새 API 요청과 오류 전달을 검증합니다.
- [editorFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorFlow.test.tsx) **새 파일** — 편집·저장·확인·진입 흐름을 검증합니다.
- [editorDom.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorDom.test.ts) **새 파일** — Electron에서 화면 크기와 조작을 검증합니다.
- [editorDom.html](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.html) **새 파일** — Electron 화면 테스트 진입 페이지입니다.
- [editorDom.mjs](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.mjs) **새 파일** — 임시 Electron 창에서 두 크기의 테스트를 실행합니다.
- [editorDom.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.tsx) **새 파일** — 가짜 API와 임시 편집기 데이터를 제공합니다.

### 2. 판단 사항

- **편집기 구조:** `SongEditor`의 모드로 열어 기존 작업 구독과 곡 상태 갱신을 사용합니다.
- **되돌리기:** 미저장 수정이 있으면 먼저 그 수정을 버립니다. 저장된 수정본에서 다시 누르면 자동값 복원을 일괄 저장에 넣습니다. 저장 전에는 저장된 값을 표시하고 복원 예정이라고 알립니다.
- **글자 경계:** 기존 `moveBoundary`를 사용하며 이웃 글자, 0초, 곡 길이와 글자당 최소 20ms로 제한합니다.
- **휠:** Ctrl/⌘+휠은 확대·축소하고 일반 휠은 시간축을 이동합니다.
- **구간 파형:** 음수 시작, 끝이 시작 이하, 시작이 곡 끝 이상이면 400입니다. 끝이 곡을 넘으면 곡 끝으로 자릅니다. 전체 피크는 스템 변경 키를 기준으로 메모리에 최대 8개 보관합니다.
- **시간 입력:** `1:02.35`, `62.35`, `62`, `1:2.3`과 앞뒤 공백을 허용합니다. 분 뒤 초는 60 미만이어야 합니다. 표시는 센티초로 반올림하고 1시간 이상도 분을 늘립니다.
- **서랍:** `matchMedia`로 1100px 미만을 감지하고, 열 때 포커스를 옮기며 Esc로 닫은 뒤 설정 버튼으로 돌려줍니다. 모니터는 최소 높이 160px과 16:9 비율을 유지합니다.

### 3. 사용자에게 보이는 변화

- 보컬 분리가 완료된 곡은 상세에서 **편집기 열기**를 사용할 수 있습니다. 완료되지 않은 곡은 버튼이 비활성화되고 이유가 표시됩니다.
- 옛 타이밍 화면의 **편집기에서 고치기**는 미저장 타이밍이 있으면 확인한 뒤 해당 블록을 선택해 엽니다.
- 여러 블록과 글자 경계를 조정해 한 번에 저장할 수 있습니다. 저장을 막는 문제는 해당 블록에 표시하고, 순서 역전과 숨김 당김은 저장 후 경고합니다.
- 편집기의 가사 탭에서 기존 붙여넣기·루비 확인을 사용해 가사를 저장하고 정렬할 수 있습니다. 전체 재생과 블록 반복은 별도로 제어합니다.
- 1100px 미만에서는 인스펙터가 서랍으로 바뀝니다. 기존 곡 상세, 내보내기 Modal, 옛 타이밍 화면과 블록별 API는 유지했습니다.

### 4. 확인하지 못한 범위

Electron 창에서 가짜 API와 임시 데이터로 넓은 창과 720×520 배치, 16:9 모니터, 서랍, 키보드 저장과 가사 Modal을 확인했습니다. 패키지된 실제 앱에서 사용자 곡을 재생하거나 실제 MP4를 내보내고 반주기에서 재생하는 확인은 하지 않았습니다.

Electron은 샌드박스 안에서 `SIGABRT`로 종료됐고, 같은 현상을 `main`의 기존 화면 테스트에서도 확인했습니다. 최종 프런트엔드 게이트는 샌드박스 밖에서 실행했습니다.

### 5. 검증 게이트

| 게이트 | EXIT | 관측 결과 |
|---|---:|---|
| `uv run pytest -q` | 0 | 554개 성공, 11개 건너뜀, 경고 1건 |
| `uv run ruff check .` | 0 | |
| `uv run ruff format --check .` | 0 | |
| `uv run mypy` | 0 | 66개 소스 파일 검사 |
| `pnpm test` | 0 | 44개 테스트 파일, 280개 테스트 성공 |
| `pnpm typecheck` | 0 | |
| `pnpm lint` | 0 | |