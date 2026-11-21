r3 변경을 `feat/editor-timeline`에 반영했습니다. 지정된 일곱 게이트의 최종 종료 코드는 모두 `EXIT=0`입니다. 커밋은 만들지 않았습니다.

### 1. 변경 파일

r1부터 이어진 현재 작업 트리 전체입니다. **신규**는 추적되지 않은 새 파일입니다.

- [timing.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/timing.py) — 출력·자동 시각과 일괄 저장 검사, 파형을 처리합니다.
- [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py) — 타이밍 조회·저장과 편집기용 조회를 연결합니다.
- [server.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/server.py) — 타이밍과 파형 API를 제공합니다.
- [api.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/lib/api.ts) — 타이밍 시각·문제 타입과 API 호출을 정의합니다.
- [SongDetail.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongDetail.tsx) — 편집기 진입과 작업 오류 전달을 담당합니다.
- [ExportModal.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportModal.tsx) — 옛 화면의 편집기 이동 콜백을 전달합니다.
- [LyricsEditor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/LyricsEditor.tsx) — 가사 편집 단계를 재사용하도록 연결합니다.
- [TimingEditor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/TimingEditor.tsx) — 옛 타이밍 화면에서 편집기로 이동합니다.
- [SongJobProgress.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongJobProgress.tsx) — 편집기 상단의 축약 작업 진행을 표시합니다.
- [EditorScreen.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/EditorScreen.tsx) — **신규:** 편집기 셸, 문제 요약, 인스펙터와 재생을 담당합니다.
- [Timeline.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/Timeline.tsx) — **신규:** 파형, 블록, 문제 색과 조작을 표시합니다.
- [timelineLogic.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/timelineLogic.ts) — **신규:** 출력 기준 판정과 블록 편집 순수 로직입니다.
- [timeFormat.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/timeFormat.ts) — **신규:** 시각 표시·입력 변환입니다.
- [test_editor_batch.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_batch.py) — **신규:** 서버 저장·출력 시각·파형 회귀 테스트입니다.
- [editorApi.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorApi.test.ts) — **신규:** API 요청·오류 테스트입니다.
- [editorDom.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorDom.test.ts) — **신규:** Electron 배치·포인터 테스트입니다.
- [editorFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorFlow.test.tsx) — **신규:** 편집기 흐름·문제 탐색·작업 오류 테스트입니다.
- [editorLogic.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorLogic.test.ts) — **신규:** 시각과 판정 로직 테스트입니다.
- [editorPointer.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorPointer.test.tsx) — **신규:** 포인터와 키보드 조작 테스트입니다.
- [editorDom.html](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.html) — **신규:** Electron 테스트 진입점입니다.
- [editorDom.mjs](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.mjs) — **신규:** 창 크기와 마우스 이벤트를 제어합니다.
- [editorDom.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.tsx) — **신규:** Electron 화면 테스트 데이터입니다.
- [sameSlotCases.json](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/sameSlotCases.json) — **신규:** 서버·클라이언트 공유 판정 사례입니다.
- [autoOpenCases.json](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/autoOpenCases.json) — **신규:** 자동 배치 상태의 초기 색 사례입니다.

### 2. 항목별 변경과 회귀 테스트

| 항목 | 변경 | 회귀 테스트 |
|---|---|---|
| M-1 | 응답에 `output_*`·`auto_*`를 추가하고, draft·복원 대기·미수정 블록에 해당 시각을 사용합니다. 배치 불가는 출력과 같은 엄격 비교를 사용합니다. | `test_shared_same_slot_cases_match_output_rules`, `서버와 같은 글자 구간 판정: $name` — 공유 사례 10개 |
| M-2 | 저장 문제의 개수·첫 문구와 이동 버튼을 표시하고 미니맵 색과 블록 접근성 이름에 문제를 반영합니다. | `화면 밖 저장 오류는 요약·미니맵·문제 블록 이동과 접근성 문구로 찾는다`, `test_unrequested_legacy_override_drop_is_rejected_atomically` |
| M-3 | 곡 작업 오류를 편집기 상단과 열린 가사 창에 전달합니다. | `가사 정렬 시작 실패는 편집기 상단과 열린 가사 창에 보인다`, `편집기 작업 취소 실패가 곡 작업 오류로 전달된다` |
| O-1 | 모니터가 접히면 상세 타임라인이 남는 높이를 사용합니다. 공간이 부족하면 펼치기를 비활성화하고 이유를 표시합니다. | `Electron에서 좁은 창의 배치와 실제 포인터 끌기를 확인한다` |
| O-2 | 편집기를 열 때도 출력 기준으로 늦게 나타남과 배치 불가를 계산합니다. 배치 불가 자동 정렬은 편집기에서 조회해 수정할 수 있습니다. | `편집기를 다시 열면 저장된 늦게 나타남이 미니맵과 인스펙터에 표시된다`, `출력에 배치할 수 없는 자동 줄도 열 때 미니맵과 상세에 빨갛게 보인다`, `test_get_timing_exposes_unplaceable_alignment_and_batch_can_fix_it` |

자동 배치 공유 사례에서 **숨김 당김만 있는 다섯 줄은 열 때 노란 블록 0개**, 실제로 늦게 나타나는 사례는 **1개**였습니다. 서버 출력과 클라이언트 결과를 `test_automatic_open_fixture_counts_match_output_late_show`와 `자동 배치 열기 색 개수: $name`으로 확인했습니다.

### 3. 판단 사항과 사용자 동작

- 편집기 색 판정은 미수정 블록의 `output_*`, 복원 대기의 `auto_*`, 수정 draft의 글자 시각을 사용합니다. 이전에는 편집용으로 늘어난 자동 글자를 기준으로 빨강이 나타날 수 있었습니다.
- 저장 실패나 경고가 화면 밖 블록에 붙으면, 이전에는 해당 블록을 찾아야 문구를 볼 수 있었습니다. 이제 상단 요약의 **문제 블록으로 이동**을 누르면 선택하고 보는 구간을 옮깁니다.
- 모니터와 80px 이상의 상세 보기, 컨트롤이 함께 들어가지 않으면 모니터 펼치기를 막습니다. 넓은 창에서 모니터를 접은 경우에도 빈 공간을 상세 보기에 돌리기 위해 인스펙터를 설정 서랍으로 전환합니다.
- 되돌리기는 저장된 수정본에 `null` draft를 두고 저장 시 자동값으로 복원합니다. 저장 전에는 이전 위치를 점선으로 표시하되 판정은 자동값으로 합니다.
- 글자 경계는 이웃 글자·0초·곡 끝과 글자당 20ms를 기준으로 합니다. 블록 클릭 임계값은 3px이며, Ctrl/⌘+휠은 확대, 일반 휠은 구간 이동입니다.
- 구간 파형의 끝이 곡 길이를 넘으면 곡 끝으로 자르고, 음수·역전·곡 밖 시작은 400입니다. 전체 피크는 파일 식별자를 키로 메모리에 보관합니다.
- 시각 표시는 1/100초로 반올림합니다. 입력은 `1:02.35`, `62.35`, `62`, `1:2.3`을 허용하고, 분 뒤 초가 60 이상이거나 음수·잘못된 형식은 거부합니다.
- 서랍은 폭 1100px 미만 또는 모니터 접힘 상태에서 사용합니다. 폭 감지는 `matchMedia`, 높이 측정은 `ResizeObserver`를 사용합니다.
- r2의 Electron 테스트에서 좁은 창의 강제 펼침 기대값은, r3에서 공간 부족 시 펼침을 막도록 허용한 요구에 맞춰 변경했습니다.

### 4. 확인 범위와 한계

Electron 실행 파일에서 가짜 API와 임시 데이터로 여러 창 높이의 영역과 포인터 조작을 측정했습니다. **실제 패키지 앱에서 실제 곡을 수동 재생하거나 내보내지는 않았습니다.**

옛 타이밍 화면의 같은 자리 역전 시 허용 범위가 뒤집힐 수 있는 알려진 한계는 남아 있습니다. 선택 사항인 LOW-1·LOW-4는 이번에 별도로 수정하지 않았습니다. 사용자 곡 보관함에 쓰지 않았고, `subtitles.py` 출력과 `char_timing.json` v2 형식은 변경하지 않았습니다.

### 5. 게이트

| 명령 | 종료 코드 | 관측 결과 |
|---|---:|---|
| `uv run pytest -q` | `EXIT=0` | 563개 성공, 11개 건너뜀, 경고 1개 |
| `uv run ruff check .` | `EXIT=0` | 검사 종료 |
| `uv run ruff format --check .` | `EXIT=0` | 71개 파일 검사 |
| `uv run mypy` | `EXIT=0` | 66개 소스 파일 검사 |
| `cd app && pnpm test` | `EXIT=0` | 45개 파일, 317개 테스트 성공 |
| `cd app && pnpm typecheck` | `EXIT=0` | 검사 종료 |
| `cd app && pnpm lint` | `EXIT=0` | 검사 종료 |