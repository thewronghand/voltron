영상 모니터와 사이드카 API를 구현했습니다. 전체 게이트 중 **Ruff 검사와 서식 검사만 EXIT=1**입니다. 두 검사 모두 선행 변경에 있던 `tests/test_video_options.py`의 두 줄 때문에 실패했으며, 해당 파일은 지시대로 수정하지 않았습니다.

**1. 변경 파일**

이번 작업에서 변경하거나 추가한 파일입니다.

- [fonts.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/fonts.py) **새 파일** — 시스템 글꼴의 family·굵기를 확인해 단일 면을 추출하고 캐시합니다.
- [preview_video.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/preview_video.py) **새 파일** — 영상 사본의 생성·최신 상태·원자적 교체를 처리합니다.
- [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py) — 내보내기와 미리보기의 타이밍 계산을 공유하고 만들기에 사본 단계를 붙였습니다.
- [server.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/server.py) — 글꼴·ASS·영상·배경 API와 proxy 작업 처리를 추가했습니다.
- [test_editor_monitor.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_monitor.py) **새 파일** — 합성 글꼴, ASS 대조, 사본 작업과 실제 ffmpeg 사본을 검증합니다.
- [index.html](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/index.html) — 요청한 CSP 두 항목을 추가했습니다.
- [EditorScreen.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/EditorScreen.tsx) — 모니터, 화면 탭, 사본 자동 요청을 연결했습니다.
- [Monitor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/Monitor.tsx) **새 파일** — 배경·자막 표시와 오디오 기준 재생 동기화를 담당합니다.
- [monitorSettings.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/monitorSettings.ts) **새 파일** — 배경과 화면 설정의 초기값을 계산합니다.
- [subtitleRenderer.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/subtitleRenderer.ts) **새 파일** — JASSUB 생성, 글꼴 전달과 초기화 중 종료를 처리합니다.
- [SongDetail.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongDetail.tsx) — proxy 작업의 진행·재시도와 편집 가능 상태를 연결했습니다.
- [SongJobProgress.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongJobProgress.tsx) — 사본 진행 단계와 만들기 경고를 표시합니다.
- [ExportForm.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportForm.tsx) — proxy 작업 중 배경 편집과 내보내기 실행의 상태를 구분합니다.
- [ExportModal.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportModal.tsx) — 같은 구분을 기존 내보내기 화면에 전달합니다.
- [api.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/lib/api.ts) — 미리보기 API, 인증된 글꼴 조회와 작업 타입을 추가했습니다.
- [monitorApi.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/monitorApi.test.ts) **새 파일** — 글꼴 인증과 미리보기 오류 응답을 확인합니다.
- [monitorFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/monitorFlow.test.tsx) **새 파일** — draft, 트랙 교체, 재생 시계와 사본 자동 요청을 확인합니다.
- [monitorSettings.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/monitorSettings.test.ts) **새 파일** — 배경 기본값과 CSP를 확인합니다.
- [subtitleRenderer.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/subtitleRenderer.test.tsx) **새 파일** — JASSUB 옵션, 글꼴 재사용과 초기화 중 종료를 확인합니다.

작업 시작 전에 이미 변경되어 있었으며 그대로 둔 파일입니다.

- [app/package.json](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/package.json) — JASSUB 버전 고정.
- [pnpm-lock.yaml](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/pnpm-lock.yaml) — JASSUB 의존성 잠금.
- [pyproject.toml](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/pyproject.toml) — fontTools 의존성.
- [uv.lock](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/uv.lock) — Python 의존성 잠금.
- [subtitles.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/subtitles.py) — 세 글꼴 이름 반환.
- [test_subtitles.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_subtitles.py) — 글꼴 이름 테스트 갱신.
- [test_video_options.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_video_options.py) — 글꼴 이름 관련 테스트 갱신.

**2. 판단 사항**

- 글꼴 캐시는 곡 보관함과 같은 앱 데이터 루트의 `font-cache/`에 둡니다. 원본 경로·크기·mtime·family·굵기로 키를 만들고 임시 파일을 교체합니다.
- proxy 작업 중 타이밍·가사·배경 편집은 허용합니다. 같은 곡의 만들기·내보내기·삭제는 기존 단일 작업 추적과 열린 파일 안전을 위해 **409**로 막습니다.
- 글꼴은 편집기 세션 동안 Blob으로 보관해 재생성 시 재요청하지 않습니다. JASSUB 생성에 사용한 `Uint8Array` 참조는 생성 후 놓습니다.
- 모니터를 접거나 편집기를 숨기면 JASSUB 인스턴스를 파괴하고 영상 재생을 멈춥니다. 세션의 글꼴 Blob은 편집기를 떠날 때까지 유지합니다.
- 끌기 중에는 최신 draft를 약 150ms 간격으로 요청합니다. 겹친 응답 중 최신 요청만 반영하며, 배치 오류에는 마지막 성공 ASS를 유지합니다.
- 영상과 자막의 기준 시계는 기존 오디오이고, 영상이 80ms 넘게 어긋나면 다시 맞춥니다.

**3. 사용자에게 보이는 변화**

편집기를 열면 기존의 빈 16:9 자리 대신 영상·이미지·단색 배경과 자막 모니터가 표시됩니다. 영상 사본이 없거나 오래된 영상 곡은 사본을 자동으로 만들고, 실패하면 재시도할 수 있습니다. 타이밍을 끌면 저장 전 수정값도 모니터에 반영됩니다.

인스펙터의 **화면** 탭에서 해상도·배경·박스·불투명도를 바꿀 수 있습니다. 이 값은 편집기에서만 유지됩니다. 기존 곡 상세와 내보내기 화면에서는 proxy 진행이 표시되며, 사본 생성 중에도 가사와 배경 편집은 할 수 있습니다.

**4. 확인 범위와 남은 점**

- 실제 Electron 앱을 직접 열어 JASSUB와 내보내기 프레임을 픽셀 단위로 비교하지는 않았습니다. Electron 기반 기존 화면 테스트는 격리된 테스트 프로필에서 실행했습니다.
- Windows 글꼴 파일 경로와 family 이름은 코드에 후보로 넣었으나 실측하지 못했습니다.
- 합성 비정방 픽셀 영상과 실제 ffmpeg·ffprobe로 사본의 표시 비율, 540p, 30fps, 프레임 수와 1초 키프레임 간격을 확인했습니다.
- 제공한 일본어·한글 글꼴 모두에 없는 문자의 대체 표시는 확인하지 못했습니다.
- 커밋하지 않았습니다.

**5. 검증 게이트**

| 게이트 | EXIT | 관측 결과 |
|---|---:|---|
| `uv run pytest -q` | 0 | 577개 통과, 11개 건너뜀, 경고 1개 |
| `uv run ruff check .` | 1 | 선행 변경의 `test_video_options.py` 43·983행 길이 초과 |
| `uv run ruff format --check .` | 1 | 같은 선행 변경 파일의 두 줄 서식 |
| `uv run mypy` | 0 | 69개 소스 파일 검사 |
| `pnpm test` | 0 | 340개 통과 |
| `pnpm typecheck` | 0 | |
| `pnpm lint` | 0 | |
| `pnpm build` | 0 | |

샌드박스 안에서는 Electron 실행이 코드 134로 중단되어 `pnpm test`가 EXIT=1이었습니다. 격리된 테스트 프로필로 샌드박스 밖에서 최종 재실행한 결과는 위 EXIT=0입니다.

최종 빌드의 워커·WASM 산출물은 다음과 같습니다.

- `worker-CzVeLTAQ.js` — 195,022 bytes
- `jassub-worker-BPhm1RQR.js` — 74,616 bytes
- `jassub-worker-DPXfgwJZ.wasm` — 2,112,242 bytes
- `jassub-worker-modern-BvByyWR2.wasm` — 2,192,146 bytes