영상 파일을 곡 원본으로 추가하고, MP4 배경을 원본 영상·배경 이미지·단색에서 선택하도록 구현했습니다. 커밋은 하지 않았습니다.

- **판정과 보관:** `.mp4`, `.m4v`, `.mov`, `.mkv`, `.webm`에서 ffmpeg의 `V` 지정자로 앨범 아트를 제외한 영상 트랙을 확인하고, 영상과 소리의 첫 프레임을 디코딩합니다. 영상은 `source.<확장자>`, 추출 음원은 `source-audio.wav`로 보관합니다. 기존 곡의 `source.video` 기본값은 `false`이며 재판정하지 않습니다. ffmpeg가 없으면 mp4·webm은 기존 오디오 흐름을 따르고, mov·m4v·mkv는 준비 안내와 함께 거부합니다.
- **신선도와 캐시:** 결과 키에는 원본 영상의 SHA-256을 사용하고, 영상에서 추출한 음원의 모델 키에는 `-ffmpeg-audio-v1`을 붙입니다. 추출 WAV의 크기와 별도 SHA-256을 저장해 손상이나 누락 시 읽을 수 없는 곡으로 처리합니다. 이 확인을 위해 영상 곡을 읽을 때 WAV 전체를 해시하므로 큰 보관함에서는 목록 조회 비용이 늘 수 있습니다.
- **배경과 박스:** API의 `background: null`은 영상 원본이면 `source`, 그 외에는 이미지가 있으면 `image`, 없으면 `solid`입니다. CLI에서는 `--background`를 지정하면 이미지가 자동 선택됩니다. 자막 박스 자동값은 선택한 배경이 단색이 아닐 때 켜집니다. 기존 이미지·단색 렌더 명령은 유지했습니다.
- **API·CLI:** `source.video`와 내보내기 `background`를 추가하고 `export_defaults`에 저장합니다. CLI에 `make --video-background source|image|solid`, `video --source-video PATH`를 추가했습니다.
- **화면:** 영상 원본 곡에 `원본 영상 / 배경 이미지 / 단색(검은 화면)` 라디오를 표시합니다. 이미지가 없으면 “배경 이미지를 먼저 선택해 주세요.”를 표시하고 내보내기를 막습니다. 원본 영상 선택 시 “원본 영상에 가사·자막이 들어 있으면 겹쳐 보입니다.”를 표시합니다. 파일 선택과 끌어놓기는 같은 확장자 목록을 사용합니다.

실제 소리 추출 명령의 주요 인자는 다음과 같습니다.

```text
ffmpeg -nostdin -hide_banner -loglevel error -xerror -y -protocol_whitelist file,pipe -i <원본> -map 0:a:0 -vn -ac 2 -ar 44100 -af aresample=async=1:first_pts=0 -c:a pcm_f32le <wav>
```

영상 배경 렌더에 사용한 필터는 아래와 같습니다. `W`, `H`는 선택 해상도이고 `N`은 `ceil(nextafter(오디오 길이 × 30, -inf))`입니다. 필터그래프에서 `[0:V:0]`을 그대로 사용할 수 있었습니다.

```text
[0:V:0]fps=30:start_time=0,scale=W:H:force_original_aspect_ratio=increase:out_range=tv,crop=W:H,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop=-1,trim=end_frame=N,ass=subtitle.ass[v]
```

변경 파일은 다음과 같습니다.

- 처리 코어: [video_options.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/video_options.py), [video.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/video.py), [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py), [pipeline.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/pipeline.py), [server.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/server.py), [cli.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/cli.py)
- 앱: [App.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/App.tsx), [ExportForm.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportForm.tsx), [SongSetupModal.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongSetupModal.tsx), [songLogic.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/songLogic.ts), [songSetup.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/songSetup.ts), [api.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/lib/api.ts)
- 테스트·문서: [test_video_source.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_video_source.py), [videoSourceExport.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/videoSourceExport.test.tsx), [README.md](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/README.md)

합성 영상으로 판정, 지연된 소리 추출, 720p·1080p 프레임 수, 짧은 영상의 프레임 채움, 반복 렌더 바이트 일치와 영상·소리 시각을 확인했습니다. 기존 테스트 파일의 기대값은 수정하지 않았습니다.

| 게이트 | 최종 EXIT |
|---|---:|
| `uv run ruff check .` | 0 |
| `uv run ruff format --check .` | 0 |
| `uv run mypy` | 0 |
| `uv run pytest -q` | 0 |
| `pnpm typecheck` | 0 |
| `pnpm lint` | 0 |
| `pnpm test` | 0 |
| `pnpm build` | 0 |

Python 테스트는 467개 실행, 11개 건너뜀, PyTorch 경고 1건이었습니다. 앱 테스트는 226개 실행됐습니다. 첫 Python 전체 실행에서는 기존 검사 순서 변경으로 4건이 실패해 순서를 복원한 뒤 다시 실행했습니다. 첫 앱 테스트는 샌드박스에서 Electron이 `SIGABRT`로 종료되어 EXIT 1이었고, 임시 데이터 폴더를 사용하는 동일 테스트를 샌드박스 밖에서 다시 실행했습니다.

남은 확인은 Windows와 실제 반주기 재생입니다. 가변 프레임률·HEVC·AV1 조합을 위한 별도 자동 회귀 테스트는 추가하지 않았습니다.