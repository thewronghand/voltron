`feat/editor-timeline`에서 r2 변경을 반영했습니다. 지정된 일곱 게이트의 최종 종료 코드는 모두 `EXIT=0`입니다. 커밋은 만들지 않았습니다.

### 1. 변경 파일

아래는 r1부터 이어진 현재 작업 트리 전체입니다. **신규** 표시는 추적되지 않은 새 파일입니다.

- [timing.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/timing.py) — 일괄 저장의 원자적 검사·경고와 구간 파형을 구현했습니다.
- [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py) — 잠금 안에서 일괄 타이밍을 저장하고 응답을 구성합니다.
- [server.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/server.py) — 일괄 저장과 구간 파형 엔드포인트를 추가했습니다.
- [api.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/lib/api.ts) — 새 API와 타이밍 오류 타입을 추가했습니다.
- [SongDetail.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongDetail.tsx) — 곡 상세에서 편집기 모드로 진입합니다.
- [ExportModal.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportModal.tsx) — 옛 타이밍 화면의 편집기 이동 콜백을 전달합니다.
- [LyricsEditor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/LyricsEditor.tsx) — 가사 편집 단계를 재사용하고 타이밍 단계 숨김을 지원합니다.
- [TimingEditor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/TimingEditor.tsx) — 선택 블록을 편집기에 넘기는 진입을 추가했습니다.
- [SongJobProgress.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongJobProgress.tsx) — 편집기 상단에 축약 작업 진행을 표시합니다.
- [EditorScreen.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/EditorScreen.tsx) — **신규:** 편집기 셸, 인스펙터, 재생, 저장 및 가사 편집을 담당합니다.
- [Timeline.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/Timeline.tsx) — **신규:** 파형, 블록과 포인터·키보드 조작을 표시합니다.
- [timelineLogic.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/timelineLogic.ts) — **신규:** 블록 이동·늘이기·문제 계산과 저장 요청을 만듭니다.
- [timeFormat.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/timeFormat.ts) — **신규:** 시각 표시와 입력을 변환합니다.
- [test_editor_batch.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_batch.py) — **신규:** 서버 저장·경고·파형 회귀 테스트입니다.
- [editorApi.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorApi.test.ts) — **신규:** API 요청과 오류 응답 테스트입니다.
- [editorDom.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorDom.test.ts) — **신규:** Electron 창 배치와 실제 포인터 조작 테스트입니다.
- [editorFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorFlow.test.tsx) — **신규:** 편집기 진입·저장·가사·서랍 흐름 테스트입니다.
- [editorLogic.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorLogic.test.ts) — **신규:** 시각과 타임라인 순수 로직 테스트입니다.
- [editorPointer.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorPointer.test.tsx) — **신규:** 포인터 캡처·끌기·키보드 회귀 테스트입니다.
- [editorDom.html](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.html) — **신규:** Electron 화면 테스트 진입점입니다.
- [editorDom.mjs](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.mjs) — **신규:** Electron 창 크기와 실제 마우스 이벤트를 제어합니다.
- [editorDom.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.tsx) — **신규:** 가짜 API를 사용하는 화면 테스트 데이터입니다.
- [sameSlotCases.json](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/sameSlotCases.json) — **신규:** 서버와 클라이언트가 공유하는 같은 자리 판정 사례입니다.

### 2. 판단 사항

- **편집기 구조:** `SongEditor`의 편집기 모드로 두어 기존 작업 추적과 곡 갱신을 공유했습니다. 옛 화면과 블록별 API는 유지했습니다.
- **되돌리기:** 미저장 수정은 버리고, 저장된 수정본은 `null` draft로 자동값 복원을 예약합니다. 저장 전에는 이전 위치를 점선과 옅은 색으로 보여 줍니다.
- **블록과 경계:** 블록 상자·시작/끝 입력·늘이기는 첫 글자 시작부터 마지막 글자 끝까지입니다. 글자 경계는 기존 `moveBoundary`를 재사용해 이웃 글자, 0초와 곡 끝, 글자당 최소 20ms를 지킵니다.
- **문제 색:** 같은 자리 앞 줄의 끝이 뒤 줄의 끝보다 늦으면 빨강, 숨김이 당겨지거나 표시가 늦어지면 노랑입니다. 경고는 이번 요청과 관계된 블록에 한정했습니다. 앞 블록만 옮겨 순서가 역전되면 해당 요청 블록에 경고를 붙입니다.
- **포인터와 휠:** 3px 이하의 흔들림은 클릭으로 처리합니다. Ctrl/⌘+휠은 포인터 위치를 중심으로 확대하고 일반 휠은 보는 구간을 이동합니다. 미니맵 양끝의 키보드 이동은 0.5초, Shift를 누르면 0.1초입니다.
- **구간 파형:** 끝이 곡 길이를 넘으면 곡 끝으로 자릅니다. 음수, 역전된 범위, 시작이 곡 밖인 범위는 400입니다. 전체 피크는 파일 식별자를 키로 최대 8개를 메모리에 보관하며, 구간 조회는 기존 파형 캐시 파일을 바꾸지 않습니다.
- **시각 형식:** `formatTime`은 가장 가까운 1/100초로 반올림하고 시간이 한 시간을 넘어도 분을 늘립니다. `parseTime`은 `1:02.35`, `62.35`, `62`, `1:2.3`을 허용하며 분 뒤 초가 60 이상이거나 음수·잘못된 형식이면 거부합니다.
- **좁은 창:** 폭은 `matchMedia`로 감지하고, 사용할 수 없으면 창 크기 변경으로 감지합니다. 높이 640px 미만에서는 상세 타임라인을 줄입니다. `ResizeObserver`로 모니터에 필요한 160px과 여백을 확보할 수 없으면 자동으로 접고, 사용자는 다시 펼칠 수 있습니다.
- **응답 순서:** 타이밍 조회와 저장에 순번을 두어 오래된 조회가 저장 결과를 덮지 않게 했습니다.
- r1에서 작성한 이동·늘이기 테스트의 표시 창 기준 기대값은 이번 요구에 맞춰 **글자 구간 기준**으로 변경했습니다.

### 3. 사용자에게 보이는 변화와 회귀 테스트

곡 상세에서 보컬 분리가 끝난 곡은 편집기를 열 수 있고, 옛 타이밍 화면에서도 미저장 확인 후 선택 블록을 넘길 수 있습니다. 편집기에서는 여러 줄을 조정해 한 번에 저장하고, 저장 오류는 수정 상태를 유지한 채 표시합니다. 가사 편집은 타이밍 단계가 없는 기존 가사 편집 창을 사용합니다.

| 항목 | 변경 | 회귀 테스트 |
|---|---|---|
| A-1 | 요청하지 않은 기존 수정본이 사라질 상황을 `override_dropped`로 거부하고 파일을 유지합니다. | `test_unrequested_legacy_override_drop_is_rejected_atomically` |
| A-2 | 표시 여유의 겹침 대신 글자 구간으로 빨강·노랑을 계산합니다. | `test_shared_same_slot_cases_match_output_rules`, `서버와 같은 글자 구간 판정: $name` 7개 사례 |
| A-3 | 입력과 블록 양끝을 글자 시각으로 맞춰 저장 후에도 같은 값이 보입니다. | `시작 입력은 첫 글자 시각을 바꾸며 저장 후 같은 값으로 표시한다` |
| A-4 | 좁은 창에서 끌기와 방향키 이동은 서랍을 열지 않고, 클릭과 키보드 선택은 엽니다. | `좁은 창에서 끌기는 서랍을 열지 않고 클릭은 연다`, `3px 이하 흔들림은 수정하지 않고 놓을 때 선택한다` |
| A-5 | 몸통·양끝 끌기와 포인터 캡처, 바로 앞뒤 줄 겹침을 검사합니다. | `몸통/시작/끝 끌기는 포인터를 캡처하고 글자 구간을 수정한다`, `test_adjacent_overlap_does_not_cause_batch_warning` |
| A-6-1 | 배치 불가 블록과 요청에 포함된 원인 후보 앞 블록에 오류를 붙입니다. | `test_shared_same_slot_cases_match_output_rules` |
| A-6-2 | 늦은 이전 조회가 저장 결과를 덮지 않습니다. | `늦은 이전 타이밍 조회는 일괄 저장 응답을 덮어쓰지 않는다` |
| A-6-3 | 가사 없음·정렬 필요·조회 중·실패를 구분하고 작업 중 가사 편집을 막습니다. | `가사 없음·정렬 필요·조회 중·조회 실패를 서로 구분한다`, `파형 조회 실패는 타이밍 조회 성공에 지워지지 않는다` |
| A-6-4 | 미니맵과 블록 양끝의 키보드 조작과 문구가 포함된 접근성 이름을 추가했습니다. | `블록 양끝과 미니맵 양끝을 키보드로 조절한다`, `접근성 이름은 문구와 글자 구간을 담고 키보드 선택을 지원한다` |
| A-6-5 | 자동값 복원 대기 블록을 점선과 설명으로 표시합니다. | `저장된 블록 되돌리기는 타임라인에 복원 예정 표시를 남긴다` |
| A-6-6 | 먼 블록의 경고를 제외하고 순서 경고도 요청과 관련된 블록에 붙입니다. | `test_warnings_exclude_distant_untouched_pairs`, `test_order_warning_for_moved_previous_block_stays_on_requested_index`, `요청과 관계없는 먼 같은 자리 줄은 노랗게 표시하지 않는다` |
| B-1 | 공간이 부족하면 모니터를 접고 컨트롤과 미니맵을 남깁니다. | `Electron에서 좁은 창의 배치와 실제 포인터 끌기를 확인한다` |
| B-2 | 같은 자리 앞 줄 때문에 첫 글자보다 늦게 나타나면 `late_show`와 지연 초를 표시합니다. | `test_late_show_warning_reports_actual_delay`, `저장 뒤 늦게 나타나는 다음 줄은 노랗게 표시하고 지연 초를 설명한다` |

### 4. 확인 범위와 남은 한계

- Electron 실행 파일에서 가짜 API와 임시 데이터를 사용해 1100×760, 720×520, 720×488 콘텐츠 영역의 배치와 포인터 조작을 측정했습니다. **실제 패키지 앱에서 실제 곡으로 수동 재생·내보내기는 확인하지 않았습니다.**
- 일괄 저장으로 같은 자리 순서가 역전된 곡은 옛 타이밍 화면에서 허용 범위가 뒤집힐 수 있습니다. 옛 화면과 블록별 API는 이번에 변경하지 않았습니다.
- 자동값 복원 대기 중에는 이전 저장 위치를 점선으로 표시합니다. 실제 자동 시각은 저장 후 서버 응답으로 표시됩니다.
- 사용자 곡 보관함에 쓰지 않았습니다. `subtitles.py` 출력과 `char_timing.json` v2 형식은 변경하지 않았습니다.

### 5. 게이트

| 명령 | 종료 코드 | 관측 결과 |
|---|---:|---|
| `uv run pytest -q` | `EXIT=0` | 560개 성공, 11개 건너뜀, 경고 1개 |
| `uv run ruff check .` | `EXIT=0` | 검사 종료 |
| `uv run ruff format --check .` | `EXIT=0` | 71개 파일 검사 |
| `uv run mypy` | `EXIT=0` | 66개 소스 파일 검사 |
| `cd app && pnpm test` | `EXIT=0` | 45개 파일, 307개 테스트 성공 |
| `cd app && pnpm typecheck` | `EXIT=0` | 검사 종료 |
| `cd app && pnpm lint` | `EXIT=0` | 검사 종료 |