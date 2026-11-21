r4 변경을 `feat/editor-timeline`에 반영했습니다. 일곱 게이트의 최종 종료 코드는 모두 `EXIT=0`입니다. 커밋은 만들지 않았습니다.

### 1. 변경 파일

r1부터 이어진 현재 작업 트리 전체입니다. **신규**는 추적되지 않은 파일입니다.

- [timing.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/timing.py) — 일괄 저장을 내보내기 경로로 검증하고 수정본 변화를 검사합니다.
- [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py) — 타이밍 조회·저장과 편집기용 조회를 연결합니다.
- [server.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/server.py) — strict 조회와 편집기 전용 조회를 분리합니다.
- [api.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/lib/api.ts) — 편집기 전용 타이밍 조회와 관련 타입을 제공합니다.
- [SongDetail.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongDetail.tsx) — 편집기 진입 시 이전 작업 오류를 지웁니다.
- [ExportModal.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportModal.tsx) — 옛 화면의 편집기 이동 콜백을 전달합니다.
- [LyricsEditor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/LyricsEditor.tsx) — 편집기에서 가사 편집 단계를 재사용합니다.
- [TimingEditor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/TimingEditor.tsx) — 옛 타이밍 화면의 편집기 진입을 연결합니다.
- [SongJobProgress.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongJobProgress.tsx) — 편집기 상단의 작업 진행을 표시합니다.
- [EditorScreen.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/EditorScreen.tsx) — **신규:** 편집기 셸, 상태 영역과 입력을 담당합니다.
- [Timeline.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/Timeline.tsx) — **신규:** 파형, 블록과 문제 색을 표시합니다.
- [timelineLogic.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/timelineLogic.ts) — **신규:** 내보내기 기준 판정과 블록 편집 로직입니다.
- [timeFormat.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/timeFormat.ts) — **신규:** 시각 표시와 입력 변환입니다.
- [test_editor_batch.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_batch.py) — **신규:** 저장·내보내기·조회 회귀 테스트입니다.
- [editorApi.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorApi.test.ts) — **신규:** API 요청·오류 테스트입니다.
- [editorDom.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorDom.test.ts) — **신규:** Electron 배치·포커스·포인터 테스트입니다.
- [editorFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorFlow.test.tsx) — **신규:** 화면 흐름과 오류 표시 테스트입니다.
- [editorLogic.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorLogic.test.ts) — **신규:** 시각과 타임라인 판정 테스트입니다.
- [editorPointer.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorPointer.test.tsx) — **신규:** 포인터·키보드 조작 테스트입니다.
- [editorDom.html](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.html) — **신규:** Electron 테스트 진입점입니다.
- [editorDom.mjs](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.mjs) — **신규:** 창 크기와 마우스 이벤트를 제어합니다.
- [editorDom.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.tsx) — **신규:** Electron 화면 테스트 데이터입니다.
- [sameSlotCases.json](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/sameSlotCases.json) — **신규:** 서버·클라이언트 공유 판정 사례입니다.
- [autoOpenCases.json](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/autoOpenCases.json) — **신규:** 자동 배치의 초기 색 사례입니다.

### 2. 항목별 변경과 회귀 테스트

| 항목 | 변경 | 회귀 테스트 |
|---|---|---|
| H-1 | 일괄 저장의 최종 검사를 strict `_blocks`와 출력 overrides 순서로 수행합니다. 클라이언트도 span 없는 옛 수정본을 제외하는 첫 계산을 검사합니다. | `test_legacy_chars_http_rejection_preserves_file_and_valid_save_exports`, `span 없는 옛 글자 수정본이 있어도 내보내기 첫 계산의 역전을 빨갛게 표시한다` |
| M-1 | 요청하지 않은 블록의 수정 여부나 출력 글자 구간이 바뀌면 거부합니다. 표시 창만 바뀌는 경우는 허용합니다. | `test_reviving_legacy_override_returns_400_without_writing`, `test_batch_allows_unrequested_display_window_change_without_output_change` |
| M-2 | 기존 `GET /timing`은 strict로 유지하고 편집기는 `?inspect=1`을 사용합니다. | `test_get_timing_exposes_unplaceable_alignment_and_batch_can_fix_it`, `옛 타이밍 화면은 strict 조회 오류를 그대로 표시한다`, `옛 타이밍 조회와 편집기 전용 조회를 분리한다` |
| M-3 | 상단 상태 영역의 높이를 항상 확보해 오류·문제 문구가 생겨도 높이가 바뀌지 않게 했습니다. | `Electron에서 좁은 창의 배치와 실제 포인터 끌기를 확인한다` — 경계 높이에서 입력 노드와 포커스 확인 |
| L-1 | 문제가 유효한 블록을 가리키지 않으면 번호와 이동 버튼을 숨깁니다. | `유효한 블록이 없는 오류 %s에는 번호와 이동 버튼을 표시하지 않는다` |
| L-2 | 편집기 진입 시 이전 곡 작업 오류를 지웁니다. | `이전 곡 작업 오류는 편집기를 새로 열 때 지운다` |
| L-3 | 파형을 사용할 수 없으면 시각 입력을 비활성화하고 이유를 표시합니다. 형식 오류와 범위 오류도 구분합니다. | `파형 조회 실패는 타이밍 조회 성공에 지워지지 않는다`, `시각 입력은 잘못된 형식과 곡 범위 오류를 구분한다` |

일괄 저장 테스트에서 오류 없이 반환된 사례마다 임시 파일을 만들고, 실제 내보내기와 같은 `timing.blocks` → overrides 경로로 ASS를 생성했습니다.

### 3. 사용자에게 보이는 변화와 판단 사항

- span 없는 옛 수정본이 섞여 내보내기 첫 계산을 배치할 수 없는 경우, 이전에는 일괄 저장 후 내보내기가 실패할 수 있었습니다. 이제 저장을 거부하고 관련 블록을 표시합니다.
- 손대지 않은 옛 수정본이 다른 줄의 이동으로 다시 적용될 상황은 저장 전에 오류로 표시합니다. 글자 구간은 그대로이고 표시 창만 바뀌면 저장할 수 있습니다.
- 배치 불가 곡을 열 때 옛 타이밍 화면은 기존 오류를 표시합니다. 새 편집기는 전용 조회로 블록을 열어 수정할 수 있습니다.
- 넓은 창에서 오류 문구가 나타나도 인스펙터가 갑자기 사라지지 않도록 상태 줄을 32px로 확보했습니다. **현재 서랍 조건은 그대로**입니다: 폭이 좁거나 모니터가 접혀 있으면 서랍을 사용합니다.
- 저장된 블록의 되돌리기는 자동값 복원을 예약하고, 저장 전에는 이전 위치를 점선으로 표시합니다. 글자 경계는 이웃 글자·곡 범위·20ms를 기준으로 합니다.
- Ctrl/⌘+휠은 확대, 일반 휠은 구간 이동입니다. 구간 파형의 끝이 곡 길이를 넘으면 곡 끝으로 자르고, 음수·역전·곡 밖 시작은 400입니다.
- 시각은 1/100초로 반올림합니다. `1:02.35`, `62.35`, `62`, `1:2.3`을 입력할 수 있으며 잘못된 형식은 거부합니다.

### 4. 확인 범위와 한계

Electron 실행 파일에서 가짜 API와 임시 데이터로 창 크기, 경계 높이의 포커스, 포인터 조작을 측정했습니다. **실제 패키지 앱에서 실제 곡을 수동 재생하거나 MP4로 내보내지는 않았습니다.**

옛 타이밍 화면에서 같은 자리 순서가 역전된 곡의 허용 범위가 뒤집힐 수 있는 알려진 한계는 남아 있습니다. 사용자 곡 보관함에 쓰지 않았고, `subtitles.py` 출력과 `char_timing.json` v2 형식은 변경하지 않았습니다.

### 5. 게이트

| 명령 | 종료 코드 | 관측 결과 |
|---|---:|---|
| `uv run pytest -q` | `EXIT=0` | 568개 성공, 11개 건너뜀, 경고 1개 |
| `uv run ruff check .` | `EXIT=0` | 검사 종료 |
| `uv run ruff format --check .` | `EXIT=0` | 71개 파일 검사 |
| `uv run mypy` | `EXIT=0` | 66개 소스 파일 검사 |
| `cd app && pnpm test` | `EXIT=0` | 45개 파일, 324개 테스트 성공 |
| `cd app && pnpm typecheck` | `EXIT=0` | 검사 종료 |
| `cd app && pnpm lint` | `EXIT=0` | 검사 종료 |