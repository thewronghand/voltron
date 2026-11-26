믹서를 구현했고, 최종 게이트 8개의 EXIT는 모두 0입니다. 브랜치는 `feat/editor-mixer`를 유지했으며 커밋하지 않았습니다.

**1. 변경 파일**

- 사이드카: [audio.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/audio.py), [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py), [server.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/server.py), [playback.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/playback.py)
- 렌더러: [EditorScreen.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/EditorScreen.tsx), [Monitor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/Monitor.tsx), [Mixer.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/Mixer.tsx), [mixerEngine.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/mixerEngine.ts), [useMixer.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/useMixer.ts), [api.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/lib/api.ts)
- Python 테스트: [test_editor_mixer.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_mixer.py), [test_screen_settings_flow.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_screen_settings_flow.py)
- 앱 테스트: [mixer.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/mixer.test.tsx), [editorApi.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorApi.test.ts), [editorDom.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorDom.test.ts), [editorFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorFlow.test.tsx), [editorDom.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.tsx), [monitorFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/monitorFlow.test.tsx)

**2. 판단 사항**

- 재생 트랙과 키 미리듣기는 **16비트 WAV + `X-Thebooth-Gain` 복원 배율**을 사용합니다. 배율은 `max(1, 절대 피크)`이며, 양자화 오차는 대략 배율/32767 이내입니다. 기존 보컬 API 동작은 유지하고 믹서 요청에만 배율 방식을 적용했습니다. 격리된 Electron의 `app://thebooth`에서 헤더 읽기와 44.1kHz WAV 디코딩을 확인했습니다.
- 4분 합성 곡·음표 960개에서 잠금 시간은 최초 MR 0.133초, 보컬 0.093초, 가이드 0.204초, 가이드 포함 피크 계산 0.190초, 키 미리듣기 최초 0.510초·캐시 재사용 0.006초였습니다.
- 작업 중에는 `guide_level_db`만 포함한 화면 설정 저장을 허용합니다. 진행 중 내보내기는 시작 요청의 값을 사용하고, 이후 저장한 페이더 값은 곡 설정에 남습니다.
- 키 미리듣기 캐시는 곡당 최근 6개입니다. 앞뒤 1초 여유를 두고 렌더합니다. **키 +3의 4분 합성 곡 비교에서 구간 렌더와 전체 렌더의 차이 RMS는 0.104022, 기준 RMS는 0.080434로 상대 +2.23dB, 최대 절대 차이는 0.318577**이었습니다. 구간 렌더의 샘플 차이가 상당하므로 실제 청취 확인이 필요합니다.
- 곡 끝에 걸린 미리듣기는 남은 길이까지만 재생하고, 끝난 위치에서 정지해 키 0 믹스로 돌아갑니다. 재생 위치가 이미 곡 끝이면 위치 이동을 안내하고 버튼을 비활성화합니다. 최종 키가 0인 경우에도 버튼을 비활성화합니다.
- MR·보컬 페이더는 −30~+6dB, 0.5dB 간격이며 뮤트 버튼으로 무음을 만듭니다. 가이드는 내보내기와 같은 범위와 값을 사용합니다. 감소량은 가이드 **켬/끔**을 따르고, 가이드 뮤트·솔로는 계산에 포함하지 않습니다. 감소가 0이면 “음량 감소 없음 (키 0 기준)”으로 표시합니다.

**3. 사용자에게 보이는 동작 변화**

- 편집기를 열면 기존 “재생 음원” 선택 대신 MR·보컬 믹서가 표시됩니다. 두 트랙은 0dB로 시작하고, 원곡 A/B와 보컬 솔로를 사용할 수 있습니다. 믹서가 준비되기 전에도 원곡을 선택할 수 있습니다.
- 가이드는 기본적으로 꺼져 있고 켤 때 로드됩니다. 음표가 없으면 켜기 버튼이 비활성화되고 이유가 표시됩니다. 페이더는 조작 중 소리에 반영되고 놓으면 내보내기 설정에 저장됩니다.
- 현재 위치에서 선택한 키를 최대 20초 미리 듣는 동안 영상·자막·재생 헤드가 같은 시계를 따릅니다.
- 높이가 640px 미만이면 트랙 슬라이더가 작은 한 줄로 표시됩니다. 기존 배치 테스트는 믹서 영역을 포함한 겹침·가로 넘침 검사로 바꿨고, “재생 음원” 선택이 없는지와 시계 전환 후 자막 시각 검사도 추가했습니다.

합성 음원과 가짜 모델을 사용한 CLI 비교에서는 `main`과 MR·보컬 MP3 6개의 해시가 같았습니다. 믹서 기준 음량과 내보낸 MP3의 RMS 차이는 테스트 기준 0.1dB 미만이었습니다.

**4. 확인하지 못한 것**

설치된 실제 앱 화면과 실제 곡의 렌더러 메모리는 측정하지 않았습니다. Windows 동작도 확인하지 않았습니다. 키 구간 렌더의 위상과 파형 차이는 위 합성 음원 실측값으로 남겨 둡니다.

**5. 게이트**

| 게이트 | 최종 결과 |
|---|---:|
| `uv run pytest -q` | EXIT=0 — 639개 통과, 11개 건너뜀, 경고 1개 |
| `uv run ruff check .` | EXIT=0 |
| `uv run ruff format --check .` | EXIT=0 |
| `uv run mypy` | EXIT=0 |
| `pnpm test` | EXIT=0 — 344개 통과 |
| `pnpm typecheck` | EXIT=0 |
| `pnpm lint` | EXIT=0 |
| `pnpm build` | EXIT=0 |

기본 샌드박스에서는 Electron이 `SIGABRT`로 종료돼 앱 테스트를 샌드박스 밖에서 실행했습니다. 한 차례 병렬 실행에서는 빌드 임시 파일과 lint가 겹쳐 lint가 EXIT=2였고, 빌드 종료 후 재실행한 결과는 위와 같이 EXIT=0입니다.