r3 변경을 반영했습니다. 내보내기 영상 검사는 전역 잠금 밖에서 실행하고, 검사 후 원본 크기·수정 시각을 다시 확인합니다. 준비한 배경 선택과 이미지 경로는 `PreparedJob`에 저장해 실행 중 다시 선택하지 않습니다.

- 추출 WAV의 크기·수정 시각이 달라지거나 파일이 없으면 곡을 읽을 수 없는 상태로 표시하지 않고 처리 결과를 오래된 상태로 표시합니다. 작업 시작 시 해시가 같으면 시각을 갱신하고, 내용이 다르거나 파일이 없으면 원본 영상의 해시를 확인한 뒤 임시 파일에 다시 추출해 원자적으로 교체합니다. 원본도 변경된 경우 작업을 거부합니다.
- 사전 검사는 디코딩 비용 때문에 첫 프레임만 확인합니다. 원본 영상 렌더에 `-xerror`를 추가해 이후 손상이 디코딩 오류로 발견되면 실패 문구를 표시합니다. 기존 테스트에서 렌더 실패 전 저장된 MP3·ASS가 부분 결과에 남는 흐름을 확인했습니다.
- 영상 판정·추출·렌더 입력에 `-format_whitelist mov,mp4,m4a,3gp,3g2,mj2,matroska,webm`을 추가했습니다. 동봉 ffmpeg 9.0.2에서 옵션 동작을 확인했습니다.
- 오디오 곡에 저장된 `background: 'source'`는 화면에서 자동 배경으로 되돌리고, `exportProblem`에서도 거릅니다. CLI는 `--video`가 없는 배경 옵션 조합을 안내 후 무시하며, `image`에 `--background`가 없으면 요청된 전용 문구를 표시합니다.
- 합성 테스트로 원본 영상이 오디오보다 길 때의 프레임 수, 회전 메타데이터에 따른 채워 자르기, 검사 중 동시 요청과 배경 선택 고정을 확인했습니다.

이번 라운드 변경 파일은 [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py), [server.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/server.py), [video_options.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/video_options.py), [video.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/video.py), [cli.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/cli.py), [songLogic.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/songLogic.ts), [ExportForm.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportForm.tsx), [README.md](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/README.md)와 영상 관련 [Python 테스트](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_video_source_r3.py), [앱 테스트](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/videoSourceExport.test.tsx)입니다. r1·r2 영상 테스트도 새 복구·CLI 규칙에 맞게 수정했습니다.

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

Python 테스트는 483개 실행, 11개 건너뜀, PyTorch 경고 1건이었습니다. 앱 테스트는 227개 실행됐습니다. uv에는 임시 캐시를 지정했고, 앱 테스트는 이전에 확인된 Electron의 샌드박스 `SIGABRT` 때문에 임시 사용자 데이터 폴더를 사용해 샌드박스 밖에서 실행했습니다. 커밋은 하지 않았습니다.