계산 중 곡을 삭제해도 곡 폴더가 다시 생기지 않도록 수정했고, 키 미리듣기의 스템 사본이 동시에 두 벌 유지되지 않도록 바꿨습니다. 최종 게이트 8개의 EXIT는 모두 `0`입니다.

**변경 파일**

이번 라운드에서 수정하거나 추가한 파일입니다. 이전 라운드의 미커밋 변경도 그대로 남아 있습니다.

- 사이드카: [playback.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/playback.py), [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py), [server.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/server.py)
- 렌더러: [mixerEngine.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/mixerEngine.ts), [useMixer.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/useMixer.ts), [api.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/lib/api.ts)
- 테스트: [test_editor_mixer_round4.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_mixer_round4.py), [test_editor_mixer_round2.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_mixer_round2.py), [test_editor_mixer.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_mixer.py), [mixer.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/mixer.test.tsx)

**항목별 처리와 판단**

- **유령 폴더:** 임시 WAV를 곡 폴더 밖에 만든 뒤, 마지막 라이브러리 잠금 안에서 곡 존재와 지문을 확인하고 게시합니다. 곡이 삭제됐으면 임시 파일을 정리하고 404를 반환합니다. 가이드, subtract MR, 키 미리듣기, 감소량 계산 중 삭제하는 테스트에서 곡 폴더와 목록에 유령이 남지 않는 것을 확인했습니다.
- **스템 사본:** 곡 전체 감소량 계산을 먼저 끝내고 사본을 놓은 뒤 구간용 스템을 읽습니다. 테스트에서 두 스템 사본의 수명이 겹치지 않는 것도 확인했습니다.
- **최종 지문 확인:** 키 구간 렌더 중 스템이나 음표가 바뀌면 이전 결과를 게시하지 않는 테스트를 추가했습니다.
- **만들기 중 변경:** 분리가 준비 상태인 채 결과 키가 바뀌어도 만들기 중에는 다시 올리지 않고, 종료 후 한 번 올리는 테스트를 추가했습니다.
- **가이드 결과 분리:** MR·보컬과 가이드의 재생 결과 키를 분리했습니다. 음표만 바뀌면 MR·보컬은 계속 재생하고 가이드만 현재 시각에 맞춰 교체합니다.
- **영상·stems:** 감소량과 키 미리듣기는 `stems` 방식일 때 추출 음원을 확인하거나 복구하지 않습니다. 따라서 `source-audio.wav`가 없어도 미리듣기는 가능합니다. 내보내기는 계속 `load_source_audio`를 사용해 복구를 시도합니다.
- **409 처리:** 자동 재시도 대신 “앞선 키 미리듣기 계산이 끝나는 중입니다. 잠시 뒤 다시 눌러 주세요.”라는 문구를 표시하도록 했습니다.

**메모리 측정**

이번 작업에서 만든 6분 합성 곡으로, 같은 조건의 첫 키 미리듣기를 각각 별도 Python 프로세스에서 실행해 `ru_maxrss`를 측정했습니다. 조건은 `stems`, 가이드 −6dB, 키 +2, 20초 구간입니다.

| | 변경 전 | 변경 후 |
|---|---:|---:|
| 프로세스 최고 메모리 | 1,069.47 MiB | 823.52 MiB |
| 처리 시간 | 5.138초 | 5.175초 |

최고 메모리는 **245.95 MiB 감소**했습니다. 측정은 사이드카 처리 함수를 직접 호출한 프로세스에서 이루어졌으며 HTTP 서버의 추가 메모리는 포함하지 않습니다. 합성 파일은 측정 후 정리했습니다.

**사용자에게 보이는 변화와 빈틈**

- 계산 중 곡을 삭제하면 → 읽을 수 없는 곡이 목록에 다시 나타나던 대신 삭제 상태가 유지됩니다.
- 음표만 바뀌면 → MR·보컬이 멈추던 대신 계속 재생되고 가이드만 교체됩니다.
- 키 미리듣기를 취소한 직후 새 키를 요청하면 → 이전 계산이 아직 끝나는 중일 때 기다렸다가 다시 누르라는 안내가 표시됩니다.

실제 앱에서 가이드 교체 시 청취 동기와 Windows 파일 삭제 동작은 이번 라운드에서 확인하지 못했습니다.

**검증 게이트**

| 게이트 | EXIT | 관측 |
|---|---:|---|
| `uv run pytest -q` | 0 | 682개 실행, 11개 건너뜀, 경고 1건 |
| `uv run ruff check .` | 0 | |
| `uv run ruff format --check .` | 0 | |
| `uv run mypy` | 0 | 77개 소스 파일 검사 |
| `pnpm test` | 0 | 55개 파일, 368개 테스트 |
| `pnpm typecheck` | 0 | |
| `pnpm lint` | 0 | |
| `pnpm build` | 0 | |

브랜치는 `feat/editor-mixer`를 유지했고 커밋하지 않았습니다.