루비·곡 정보 카드·카운트다운을 연결하고 지정된 게이트를 실행했습니다. 다만 **macOS 실제 렌더에서 일부 루비가 해당 한자의 가운데에서 오른쪽으로 치우치는 현상이 남아 있습니다.** 요청에 명시된 진행폭 계산식은 유지했습니다.

**1. 변경 파일**

- 사이드카: [lyrics.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/lyrics.py), [fonts.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/fonts.py), [subtitles.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/subtitles.py), [video_options.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/video_options.py), [pipeline.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/pipeline.py), [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py), [server.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/server.py), [cli.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/cli.py)
- 앱: [EditorScreen.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/EditorScreen.tsx), [Monitor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/Monitor.tsx), [monitorSettings.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/monitorSettings.ts), [ExportForm.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportForm.tsx), [api.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/lib/api.ts)
- 테스트: [test_subtitle_extras.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_subtitle_extras.py), [test_screen_settings_flow.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_screen_settings_flow.py), [editorFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorFlow.test.tsx), [monitorFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/monitorFlow.test.tsx), [exportForm.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/exportForm.test.tsx)

**2. 판단 사항**

- 루비는 줄에 실제로 적용된 JP 크기의 45%로 만들고, 외곽선과 그림자는 JP 값의 45%로 정했습니다. 한자 묶음의 시간 전체를 가나 글자 수에 맞춰 균등하게 `\kf`에 배분합니다. JP·발음·번역의 위치는 유지하고 루비만 위에 놓으며, 박스가 있으면 루비까지 넓힙니다. 글꼴 면의 진행폭은 프로세스 내 캐시하고, 글꼴이나 글자가 없으면 기존 폭 계수로 추정합니다.
- 카드는 **2~15초**를 허용합니다. 표시 중인 가사 블록이나 첫 카운트다운보다 먼저 끝나도록 줄이고, 결과가 1초 미만이면 생략합니다. 720p 기준 제목 64px·가수 36px, 200ms 페이드이며 박스는 사용하지 않습니다. 한글 제목은 한글 글꼴을 고릅니다.
- 카운트다운 앞 공백은 **3~60초**를 허용합니다. 첫 글자 시작 3초 전부터 해당 블록의 표시 시작 전까지 `●●● → ●● → ●`를 같은 위·아래 칸에 표시합니다. 카드나 다른 블록이 보이는 시간은 잘라 내며, 남은 구간이 0.3초 미만이면 생략합니다. 별도 박스는 쓰지 않습니다.
- CLI 카드 제목은 `--title`을 사용하고, 없으면 원곡 파일 이름을 사용합니다. 가사 없는 영상에서 카드를 켜면 카드 전용 ASS를 생성합니다. 카드가 꺼진 가사 없는 영상은 기존 자막 없는 경로를 유지합니다.
- 곡 상세의 `has_ruby`는 로드한 가사 단위에 읽기가 있는지 계산한 불리언입니다. 가수 이름 상한은 **200자**이며, 공백만 입력하면 지웁니다.
- `configure_edited_ass`는 박스를 새로 만드는 경우 루비 이벤트를 가까운 JP 블록에 묶어 박스 범위에 포함합니다. 카드와 카운트다운은 박스 생성 대상에서 제외합니다.

**3. 사용자에게 보이는 동작 변화**

- 새 곡 추가 시: 이전에는 세 설정이 없었고, 이제 루비·5초 카드·앞 공백 5초 카운트다운이 기본으로 켜집니다. 기존 곡과 옵션 없는 CLI는 기본적으로 꺼진 상태입니다.
- 편집기에서: 제목 옆 가수를 편집하고 화면 탭에서 세 설정을 저장할 수 있습니다. 루비 데이터가 없으면 루비 체크가 비활성화되고 안내가 표시됩니다.
- 영상 내보내기에서: 켜진 기능이 요약에 표시됩니다. 가사를 포함하지 않으면 카드만 적용할 수 있습니다.

**4. 빈틈과 확인하지 못한 것**

- macOS 720p 합성 프레임에서 한 루비의 지정 중심은 272px이고 대응 한자의 잉크 중심은 약 219px이었습니다. 글꼴 진행폭 계산과 libass의 실제 크기 환산 차이로 보이며, 가운데 정렬 보정이 남아 있습니다.
- 기능을 끈 합성 입력은 기준 커밋과 ASS 4조합, MP4 1조합에서 바이트가 같았습니다. 세 기능을 켠 미리보기 ASS와 내보내기 ASS도 같았습니다.
- macOS에서 720p·1080p, 박스 켬·끔의 16프레임을 JASSUB와 ffmpeg yuv444로 비교했습니다. 글자 경계 차이는 최대 1px, 화면 전체에서 색 차이 48 초과 픽셀은 0%였습니다.
- Windows 글꼴 면과 렌더 결과, 실제 반주기 USB 재생은 확인하지 못했습니다.

**5. 게이트**

| 게이트 | 최종 EXIT | 테스트 수 |
|---|---:|---|
| `uv run pytest -q` | 0 | 610개 실행, 11개 건너뜀 |
| `uv run ruff check .` | 0 | — |
| `uv run ruff format --check .` | 0 | — |
| `uv run mypy` | 0 | — |
| `pnpm test` | 0 | 332개 실행 |
| `pnpm typecheck` | 0 | — |
| `pnpm lint` | 0 | — |
| `pnpm build` | 0 | — |

`pnpm test`의 샌드박스 실행은 Electron이 `SIGABRT`로 종료되어 `EXIT=1`이었고, 실행 환경을 확장해 재실행한 결과가 위의 `EXIT=0`입니다. 임시 프레임 비교 도구가 존재하던 중 `pnpm lint`도 한 차례 `EXIT=1`이었으며, 도구를 정리한 뒤 `EXIT=0`을 확인했습니다. 커밋과 패키지 변경은 하지 않았습니다.