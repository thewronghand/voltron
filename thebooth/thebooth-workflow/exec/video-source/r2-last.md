r2 지적 사항을 반영했습니다. 영상 곡의 목록·상세·재생에서는 추출 WAV의 크기와 수정 시각만 확인하며, 만들기·내보내기에서 음원을 읽기 직전에 전체 해시를 확인합니다. 크기·시각이 유지된 채 내용만 바뀐 경우에도 작업이 거부되는 것을 테스트했습니다.

- 원본 영상 배경에만 메타데이터·챕터 제외, 입력 프로토콜 제한, 비정방 픽셀 보정을 추가했습니다. 합성 아나모픽 영상의 사각형 비율과 제목·챕터 제거를 확인했습니다.
- 내보내기 준비의 영상 검사는 선택된 배경이 `source`일 때만 실행합니다. CLI `make`에서 `--video-background source|solid`와 `--background`를 함께 지정하면 한국어 오류로 거부합니다.
- `video --source-video`의 소리 트랙 요구사항을 README에 명시하고, 렌더러 호환 주석과 import 정리, `boxEnabled` 인자 이름 변경을 반영했습니다. 기존 단색·이미지 렌더 명령과 기존 테스트 기대값은 유지했습니다.

원본 영상 분기의 실제 렌더 필터는 다음과 같습니다. `W`, `H`는 선택 해상도이며 `N`은 `ceil(nextafter(오디오 길이 × 30, -inf))`입니다.

```text
[0:V:0]fps=30:start_time=0,scale=iw*sar:ih,setsar=1,scale=W:H:force_original_aspect_ratio=increase:out_range=tv,crop=W:H,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop=-1,trim=end_frame=N,ass=subtitle.ass[v]
```

렌더 명령은 다음과 같습니다.

```text
ffmpeg -nostdin -hide_banner -loglevel error -y -protocol_whitelist file,pipe -i <원본영상> -i <MR오디오> -filter_complex '<위 필터>' -map '[v]' -map 1:a:0 -map_metadata -1 -map_chapters -1 -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -color_range tv -profile:v high -level 4.0 -c:a aac -b:a 256k -ar 44100 -movflags +faststart -progress pipe:1 <임시출력.mp4>
```

이번 라운드의 변경 파일은 [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py), [video.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/video.py), [cli.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/cli.py), [pipeline.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/pipeline.py), [songLogic.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/songLogic.ts), [README.md](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/README.md), [test_video_source.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_video_source.py), [test_video_source_r2.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_video_source_r2.py)입니다.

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

Python 테스트는 473개 실행, 11개 건너뜀, PyTorch 경고 1건이었습니다. 앱 테스트는 226개 실행됐습니다. uv에는 임시 캐시를 지정했고, 앱 테스트는 이전에 확인된 Electron의 샌드박스 `SIGABRT` 때문에 임시 사용자 데이터 폴더를 사용해 샌드박스 밖에서 실행했습니다. 커밋은 하지 않았습니다.