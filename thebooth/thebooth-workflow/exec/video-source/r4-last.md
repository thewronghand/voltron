r4 지적을 반영했습니다.

- 원본 영상 렌더에서 `-xerror`를 제거하고, 첫 프레임 검사와 소리 추출에서는 유지했습니다. 복구 가능한 중간 손상이 있는 합성 영상에서 렌더가 완료되고 출력이 90프레임인 것을 확인했습니다. 실제 렌더 실패 시에는 기존 `ffmpeg 렌더 실패:` 문구를 유지합니다.
- 내보내기 준비에서 곡 상태, 스템·가사·배경 및 파일 확인을 잠금 안으로 되돌렸습니다. `validate_video`는 잠금 밖에서 실행하고, 검사 후 원본 크기·수정 시각을 다시 확인합니다.
- 원곡·가사·배경 파일이 사라진 경우 한국어 오류를 반환하도록 했습니다. 추출 음원 복구 중 교체가 실패하면 한국어로 안내하고 임시 파일을 정리하며, 복구 시작 시 남은 임시 파일도 정리합니다.
- CLI의 ffmpeg 없음 안내에 플랫폼별 `thebooth models pull <id>` 명령을 넣었습니다. 앱의 준비 화면 안내는 유지했습니다.
- MP4·WebM 영상 입력의 추출 방식과 MR 바이트·캐시·기본 배경이 이전과 달라질 수 있다는 내용을 README에 명시했습니다.

영상 분리 캐시의 `-ffmpeg-audio-v1` 접미사는 유지했습니다. manifest 설치본과 사용자 지정 실행 파일을 일관되게 식별하려면 저장 메타데이터와 캐시 무효화 규칙도 함께 바뀌므로 이번에는 추가하지 않았습니다. 따라서 ffmpeg 실행 파일이 바뀌어도 기존 영상 분리 캐시가 재사용될 가능성이 남습니다.

이번 라운드에서 수정한 파일은 [README.md](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/README.md), [cli.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/cli.py), [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py), [pipeline.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/pipeline.py), [tools.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/tools.py), [video.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/video.py), [video_options.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/video_options.py), [test_video_source_r2.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_video_source_r2.py), [test_video_source_r3.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_video_source_r3.py), [test_video_source_r4.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_video_source_r4.py)입니다. 이전 라운드의 서버·앱·테스트 변경도 작업 트리에 남아 있습니다.

최종 게이트는 지시된 순서대로 실행했습니다.

| 게이트 | EXIT |
|---|---:|
| `uv run ruff check .` | 0 |
| `uv run ruff format --check .` | 0 |
| `uv run mypy` | 0 |
| `uv run pytest -q` | 0 |
| `pnpm typecheck` | 0 |
| `pnpm lint` | 0 |
| `pnpm test` | 0 |
| `pnpm build` | 0 |

Python 테스트는 488개가 완료되고 11개가 건너뛰어졌으며 PyTorch 경고가 1개 있었습니다. 앱 테스트는 227개가 완료됐습니다. 영상 곡의 실제 앱 WAV 재생 확인은 메인 측에서 수행할 항목으로 남아 있습니다. 커밋은 하지 않았습니다.