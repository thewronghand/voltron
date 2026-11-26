루비 x 위치를 libass의 글꼴 높이 환산에 맞췄습니다. macOS 실측에서 중심 차이는 **−2.5~+3.0px**이었고, 24개 측정 중 3개가 ±2px을 넘었습니다.

이번 회차 변경 파일은 다음 세 개입니다. 1회차 변경도 같은 워킹트리에 남아 있으며, 브랜치는 유지했고 커밋하지 않았습니다.

- [fonts.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/fonts.py): libass 높이 선택과 OS/2 없는 글꼴 면 선택
- [subtitles.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/subtitles.py): 환산된 진행폭과 마지막 글자의 Spacing을 반영한 루비 위치
- [test_subtitle_extras.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_subtitle_extras.py): 합성 글꼴, 대체 경로, 축소 크기 검증

libass 0.17.5는 Win ascent·descent를 부호 있는 16비트 값으로 읽고, 합이 0이 아니면 이를 글꼴 높이로 선택합니다. 글자 크기는 FreeType의 `REAL_DIM`으로 설정하므로 정상 양수 높이에서는 진행폭이 `ASS 크기 × hmtx 진행폭 / 선택된 높이`가 됩니다. Win 값이 없거나 합이 0이면 FreeType의 hhea 값 또는 `USE_TYPO_METRICS` 설정에 따른 typo 값을 사용합니다. 구현은 비정상적인 음수 높이도 대체 경로로 처리합니다. [libass 글꼴 높이](https://github.com/libass/libass/blob/0.17.5/libass/ass_font.c#L267-L299), [크기 설정](https://github.com/libass/libass/blob/0.17.5/libass/ass_font.c#L480-L489), [FreeType 높이 선택](https://github.com/freetype/freetype/blob/VER-2-13-3/src/sfnt/sfobjs.c#L1265-L1305)

libass는 문자열 앵커를 계산할 때 마지막 글자의 진행폭에도 Spacing을 더합니다. 이를 오른쪽 정렬과 묶음 중심에 반영했습니다. [libass Spacing 적용](https://github.com/libass/libass/blob/0.17.5/libass/ass_render.c#L2020-L2044), [문자열 경계 계산](https://github.com/libass/libass/blob/0.17.5/libass/ass_render.c#L820-L834)

**실측 결과:** 지정된 macOS ffmpeg로 yuv444 렌더를 만들고, 외곽선·그림자를 제외한 잉크 경계의 가로 중심을 측정했습니다. 값은 `루비 중심 − 한자 묶음 중심`이며 단위는 px입니다. 축소 줄은 720p 기준 글자 크기 54에서 39로 줄어든 경우입니다.

| 해상도 | 칸 | 줄 | 앞 | 가운데 | 끝 |
|---|---|---|---:|---:|---:|
| 720p | 상단 | 일반 | −0.5 | −1.5 | +1.0 |
| 720p | 하단 | 일반 | 0.0 | −0.5 | +1.5 |
| 720p | 상단 | 축소 | −0.5 | −1.5 | −1.0 |
| 720p | 하단 | 축소 | +2.0 | −0.5 | +1.0 |
| 1080p | 상단 | 일반 | 0.0 | −1.5 | +1.0 |
| 1080p | 하단 | 일반 | +1.0 | −1.5 | +2.5 |
| 1080p | 상단 | 축소 | +0.5 | −2.5 | −1.0 |
| 1080p | 하단 | 축소 | +3.0 | +1.0 | +1.5 |

±2px을 넘은 잔차는 진행폭 중심과 실제 글리프 잉크 중심의 차이가 한 원인으로 관측됐습니다. 예를 들어 1080p 상단 축소 줄 가운데의 루비 지정 위치는 731px이지만 루비 잉크 중심은 729.0px, 원문 잉크 중심은 731.5px이었습니다. 글리프 모양·베어링과 픽셀 반올림도 잔차에 기여하는 것으로 추정됩니다. 측정 도구를 둔 임시 폴더는 삭제했습니다.

합성 글꼴의 `unitsPerEm`은 1000, Win 높이는 1400으로 설정했습니다. 기존 em 기준 기대 위치는 상단 `157→136`, 하단 `1134→1152`로 수정했습니다. 글꼴 없는 대체 경로의 `165→166` 변경은 마지막 Spacing 반영에 따른 것입니다. 기능을 끈 ASS 네 조합과 MP4 한 조합은 기존 바이트와 같았습니다.

| 게이트 | EXIT | 관측 |
|---|---:|---|
| `uv run pytest -q` | 0 | 613개 실행, 11개 건너뜀, 경고 1개 |
| `uv run ruff check .` | 0 | |
| `uv run ruff format --check .` | 0 | |
| `uv run mypy` | 0 | |
| `pnpm test` | 0 | 54개 파일, 332개 테스트 실행 |
| `pnpm typecheck` | 0 | |
| `pnpm lint` | 0 | |
| `pnpm build` | 0 | |

`uv` 게이트는 캐시 권한 때문에 `UV_CACHE_DIR=/private/tmp/thebooth-2b-uv-cache`를 사용했습니다. 실측은 macOS의 히라기노 W7에 한정됐으며 Windows 글꼴과 반주기는 확인하지 않았습니다.