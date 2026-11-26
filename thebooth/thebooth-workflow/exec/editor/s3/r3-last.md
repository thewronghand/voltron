키 미리듣기에 해당 키의 곡 전체 피크 감소량을 적용하고, 나머지 지적 사항과 회귀 테스트를 반영했습니다. 최종 게이트 8개의 EXIT는 모두 `0`입니다.

**변경 파일**

이번 라운드에서 수정한 구현 파일:

- [playback.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/playback.py), [server.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/server.py)
- [mixerEngine.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/mixerEngine.ts), [useMixer.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/useMixer.ts), [Mixer.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/Mixer.tsx), [EditorScreen.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/EditorScreen.tsx), [api.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/lib/api.ts)

이번 라운드에서 추가·수정한 테스트:

- [test_editor_mixer_round3.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_mixer_round3.py), [test_editor_mixer_round2.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_mixer_round2.py), [test_editor_mixer.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_mixer.py)
- [mixer.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/mixer.test.tsx), [editorApi.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorApi.test.ts)

이전 라운드의 다른 변경 파일도 작업 트리에 남아 있습니다.

**항목별 처리와 판단**

- **결정 6:** 같은 키의 곡 전체를 내보내기 식으로 처리해 감소량을 계산하고 키별로 캐시합니다. `X-Thebooth-Reduction` 헤더를 CORS에 노출하고, 렌더러의 미리듣기 전용 GainNode가 이를 적용합니다. 상태줄은 계속 키 0 기준입니다. 합성 음원에서 키 0과 +2 각각의 구간 RMS가 곡 전체 `fit_peak` 결과와 **0.25dB 이내**인지 테스트했습니다.
- **M1:** 만들기 종료 후 실제 재생 결과 키가 바뀌면 성공·실패·취소와 관계없이 다시 올립니다. 일부 결과가 바뀐 실패 작업 뒤에도 실제 결과와 재생 버퍼를 맞추기 위한 처리입니다. 분리가 준비되지 않았다면 버퍼를 놓고 안내합니다.
- **M2:** MR 트랙과 키 미리듣기의 복구·해시·디코드·계산을 전역 잠금 밖으로 옮겼습니다. 잠금 안에서 결과를 확인하고 복사한 뒤, 계산 후 지문을 다시 확인합니다. 정상적인 `stems` 방식은 원곡을 디코드하지 않습니다. 영상 추출 파일이 없거나 변경된 경우에는 기존 복구 규칙을 따릅니다. 캐시 적중 시에는 추출 파일의 크기와 수정 시각을 확인해 전체 해시를 반복하지 않습니다.
- **M3:** 멈춘 원곡에서 9초로 탐색한 뒤 믹스로 전환하는 테스트를 추가했습니다.
- **L1:** subtract MR과 키 미리듣기 모두 복구 결과가 달라지면 거부하는 테스트를 추가했습니다.
- **L3:** 스트리밍 제너레이터의 `try/finally`에서 파일 핸들을 닫고, 중단 시 닫히는지 테스트했습니다.
- **L4·L5:** 블록 선택이 풀리면 두 모드 모두 반복을 끝내고 현재 위치에서 계속 재생합니다. 반복 끝점은 곡 길이로 자릅니다.
- **L7:** 종료 이벤트가 없어도 마지막 `onChange` 후 600ms에 가이드 음량을 저장합니다.
- **L8:** 오디오·시계 ref를 믹서 상태와 따로 반환하도록 바꿨고, `EditorScreen.tsx`의 refs 규칙 줄 억제를 모두 제거했습니다.
- **L6·L9:** 요청대로 변경하지 않았습니다.

**사용자에게 보이는 변화**

- 피크가 큰 곡에서 키를 바꿔 미리 들을 때 → 키 0 감소량 대신 그 키의 내보내기 감소량으로 재생됩니다. 가이드가 켜져 있으나 뮤트되었다면 미리듣기 소리에는 빠지고, 감소량 계산에는 포함됩니다.
- 만들기가 일부 결과를 만든 뒤 실패하거나 취소될 때 → 결과가 바뀌었다면 이전 스템을 계속 재생하지 않고 다시 올립니다.
- 반복 중 블록 선택을 해제하거나 블록 끝이 곡 끝을 넘을 때 → 각각 일반 재생으로 이어지거나 곡 끝에서 반복 구간 시작으로 돌아갑니다.
- 가이드 슬라이더의 종료 이벤트가 오지 않을 때 → 마지막 조작 후 저장이 완료됩니다.

**측정과 확인하지 못한 것**

이번 작업이 새 임시 폴더에 만든 **6분 합성 WAV**, 합성 음표 720개, `stems`, 가이드 −6dB, 키 +2로 감소량 함수를 직접 측정했습니다.

| 조건 | 소요 | 잠금 유지 시간 합계 |
|---|---:|---:|
| 최초 곡 전체 감소량 계산 | 4.688초 | 0.026초 |
| 같은 조건의 캐시 재요청 | 0.0004초 | 0.0004초 |

20초 구간 WAV 렌더 시간은 위 최초 감소량 측정에 포함되지 않습니다. 실제 앱에서 새 헤더와 내보내기 MP3의 청취 비교, 메모리, Windows 동작은 이번 라운드에서 확인하지 못했습니다. 캐시 적중 시 크기와 수정 시각이 모두 유지된 외부 파일 변조는 감지하지 못할 수 있습니다. 미리듣기를 취소하면 일반 재생은 계속할 수 있지만, 이미 시작된 사이드카 계산은 끝날 때까지 이어질 수 있습니다.

**검증 게이트**

| 게이트 | EXIT | 관측 |
|---|---:|---|
| `uv run pytest -q` | 0 | 671개 실행, 11개 건너뜀, 경고 1건 |
| `uv run ruff check .` | 0 | |
| `uv run ruff format --check .` | 0 | |
| `uv run mypy` | 0 | 76개 소스 파일 검사 |
| `pnpm test` | 0 | 55개 파일, 362개 테스트 |
| `pnpm typecheck` | 0 | |
| `pnpm lint` | 0 | |
| `pnpm build` | 0 | |

브랜치는 `feat/editor-mixer`를 유지했고 커밋하지 않았습니다.