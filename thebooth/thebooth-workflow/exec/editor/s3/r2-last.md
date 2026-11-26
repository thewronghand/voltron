14개 수정과 회귀 테스트를 반영했습니다. 최종 검증 게이트 8개의 EXIT는 모두 `0`입니다. 실제 4분 MP3 원곡은 작업 자료에서 찾지 못해, 211초 기존 MP3와 4분 합성 MP3로 대체 측정했습니다.

**변경 파일**

- 사이드카: [audio.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/audio.py), [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py), [server.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/server.py), [playback.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/playback.py)
- 렌더러: [EditorScreen.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/EditorScreen.tsx), [Monitor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/Monitor.tsx), [Mixer.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/Mixer.tsx), [mixerEngine.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/mixerEngine.ts), [useMixer.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/useMixer.ts), [api.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/lib/api.ts)
- 파이썬 테스트: [test_editor_mixer.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_mixer.py), [test_editor_mixer_round2.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_mixer_round2.py), [test_screen_settings_flow.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_screen_settings_flow.py), [test_song_library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_song_library.py)
- 앱 테스트: [mixer.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/mixer.test.tsx), [editorApi.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorApi.test.ts), [editorDom.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorDom.test.ts), [editorFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorFlow.test.tsx), [monitorFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/monitorFlow.test.tsx), [fixtures/editorDom.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.tsx)

**항목별 처리와 판단**

1. 반복 중 블록 경계가 바뀌면 소스의 반복 경계와 엔진 시계를 갱신합니다. 현재 위치가 새 구간 밖이면 새 시작점에서 다시 시작합니다.
2. 분리·음표 결과 키와 파일 상태로 재생용 변경값을 만들었습니다. 내보내기와 만들기 시작 시에는 유지하고, 만들기 성공 후 결과가 바뀐 경우에 다시 로드합니다. 실패·취소 결과는 교체를 보류합니다.
3. 키 미리듣기 대기 중 일반 재생을 누르면 진행 중인 요청을 취소하고 늦은 응답의 재생을 무효화합니다.
4. 원곡 A/B 전환 시 반복 상태와 구간을 유지하며, 멈춘 상태에서도 위치를 유지합니다.
5. 가이드가 꺼져 있으면 감소량 요청에서 가이드 dB를 생략합니다. 결과는 프로세스 메모리에 최근 64개까지 보관합니다. 스템·음표는 잠금 안에서 읽고 계산은 밖에서 수행한 뒤, 결과 키를 잠금 안에서 다시 확인합니다. `stems` 방식은 원곡을 디코드하지 않습니다.
6. 로딩·감소량·미리듣기 등의 오류를 분리했습니다. 다시 시도는 해당 원인만 처리하며, 미리듣기 오류는 메시지만 지웁니다.
7. 키 미리듣기는 가이드가 켜져 있고 뮤트나 다른 트랙 솔로에 가려지지 않을 때 가이드를 넣습니다. 감소량은 내보내기 기준이므로 가이드의 켬·끔을 따르고 뮤트·솔로는 반영하지 않습니다.
8. 트랙 종류를 `Literal`로 제한하고 보컬 캐시 키에서 MR 방식을 뺐습니다. 응답 파일은 잠금 안에서 열어 스트리밍합니다. Windows에서 열린 이전 파일을 삭제할 수 없으면 다음 정리 때 다시 시도합니다.
9. 서버가 가이드 저장 버전을 공개 메서드로 조회합니다.
10. `note_count`는 곡 상세에서만 계산합니다. 목록은 음표 파일을 파싱하지 않고 결과 키와 파일 존재 여부를 확인합니다.
11. 편집기 파일 전체의 refs 규칙 억제를 제거하고 필요한 줄에만 남겼습니다.
12. 감소량이 소수 첫째 자리에서 `0.0`으로 표시되는 경우 “음량 감소 없음”으로 표시합니다.
13. 분리되지 않은 곡에는 만들기 안내를 표시하고 A/B로 원곡을 재생할 수 있게 했습니다.
14. 영상 곡의 subtract MR·감소량·키 미리듣기가 기존 내보내기의 추출 음원 복구 경로를 사용합니다. 복구한 음원의 해시가 달라지면 기존 분리 결과를 거부합니다.

**사용자에게 보이는 변화**

- 반복 중 블록을 바꾸거나 경계를 조정하면 이전 구간에 고정되던 소리와 재생 시계가 새 구간을 따릅니다. 반복 중 원곡과 믹스를 전환해도 반복이 유지됩니다.
- 키 렌더링을 기다리다가 곡 전체 재생을 누르면 일반 재생이 이어지고, 늦게 도착한 키 미리듣기가 이를 가로채지 않습니다.
- 오류별 다시 시도가 다른 오류를 지우거나 성공한 요청을 다시 수행하지 않습니다. 분리 전에는 재생 버튼이 꺼진 이유와 원곡 재생 방법이 표시됩니다.

**측정과 확인하지 못한 것**

감소량 함수를 직접 호출해 측정했습니다. 스템은 원곡에서 비례 생성하고 음표는 합성했으며, 시간은 요청 한 번에서 잠금을 잡은 시간의 합계입니다.

| 입력 | 최초 stems·가이드 | 최초 subtract·가이드 | 잠금 시간 합계 | 캐시 재요청 |
|---|---:|---:|---:|---:|
| 기존 MP3 211.1초 | 0.134초 | 0.251초 | 약 0.012초 | 0.0003~0.0004초 |
| 합성 MP3 240.0초 | 0.136초 | 0.313초 | 약 0.013초 | 0.0003~0.0004초 |

실제 4분 MP3 원곡, 이번 수정 후 실제 앱 화면·메모리, Windows 동작은 확인하지 못했습니다. 곡 목록은 음표 파일을 파싱하지 않으므로 파일 내부 손상은 상세 조회 시 확인됩니다.

**검증 게이트**

| 게이트 | EXIT | 관측 |
|---|---:|---|
| `uv run pytest -q` | 0 | 657개 실행, 11개 건너뜀, 경고 1건 |
| `uv run ruff check .` | 0 | |
| `uv run ruff format --check .` | 0 | |
| `uv run mypy` | 0 | 75개 소스 파일 검사 |
| `pnpm test` | 0 | 55개 파일, 355개 테스트 |
| `pnpm typecheck` | 0 | |
| `pnpm lint` | 0 | |
| `pnpm build` | 0 | |

중간 `mypy` 실행은 새 스트리밍 테스트의 청크 타입 때문에 `EXIT=1`이었고, 타입 처리를 보완한 최종 실행은 위와 같습니다. 브랜치는 `feat/editor-mixer`를 유지했으며 커밋하지 않았습니다.