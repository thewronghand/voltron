지적된 9개 항목을 반영했습니다. 기능을 끈 ASS 4조합과 MP4 1조합의 바이트는 기준 출력과 같았고, 요청한 8개 게이트의 EXIT는 모두 0입니다.

이번 회차 변경 파일:

- [subtitles.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/subtitles.py), [fonts.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/fonts.py), [cli.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/cli.py), [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py)
- [EditorScreen.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/EditorScreen.tsx)
- [test_subtitle_extras.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_subtitle_extras.py), [editorFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorFlow.test.tsx)

조건별 동작과 판단은 다음과 같습니다.

1. **카드와 첫 카운트다운이 겹칠 때:** 카운트다운이 빠지던 것을 카운트다운 우선으로 변경했습니다. 첫 글자가 3.5초면 카드를 생략하고, 4.2초면 카드를 1.2초에서 끝냅니다.
2. **카운트다운 종료:** 첫 글자보다 1초 먼저 사라지던 점을 첫 글자 시작 시각까지 표시합니다. `●●● → ●● → ●`를 각 1초씩 표시하며, 점은 해당 블록의 박스 아래 바깥에 둡니다. 아래에 공간이 없으면 위쪽을 사용합니다.
3. **긴 제목·가수:** 카드 글자 크기의 60% 하한을 없애고 화면 폭에 맞춰 축소합니다. 60% 크기에서 넘칠 것으로 추정되는 카드 줄도 `overflow_count`에 포함하고, 화면 경계 클립을 적용했습니다. 제목 50자와 가수 80자를 테스트했습니다.
4. **화면 가장자리 루비:** 실제 해상도에서 루비 폭과 외곽선 여유를 계산해 중심을 화면 안으로 묶습니다. 루비 자체가 화면보다 넓은 경우에는 화면 가운데에 두고 화면 경계에서 자릅니다.
5. **글꼴 읽기 실패:** 실패 결과를 캐시하던 것을 다음 요청에서 다시 읽도록 변경했습니다. 성공한 결과는 계속 캐시합니다.
6. **CLI 카드 옵션:** `--video`와 `--artist` 또는 `--title`을 지정했지만 `--title-card`가 없으면 stderr에 안내 한 줄을 표시합니다. 옵션 없는 호출에서는 안내가 추가되지 않습니다.
7. **정렬 전 미리보기:** 카드가 없는 기존 요청에서 가사는 있고 정렬이 준비되지 않았다면 기존 오류 문구를 다시 표시합니다. 카드가 있는 요청의 카드 미리보기는 유지합니다.
8. **화면 탭:** 루비 데이터가 없는 곡은 저장값이 켜져 있어도 체크를 꺼진 채 비활성으로 표시하며 저장값은 바꾸지 않습니다. 초 입력은 다른 설정 저장 중 비활성화하고, 저장이 시작되기 직전 입력된 값은 유지해 저장 후 다시 확정할 수 있게 했습니다.
9. **다른 블록 회피:** 다른 블록이 보이는 시간은 카운트다운에서 제외하고 완전한 1초 구간만 표시합니다. 마지막 1초를 안전하게 표시할 수 없으면 해당 카운트다운을 생략합니다. 카드 종료와 카운트다운 시작 경계도 테스트했습니다.

기능을 끈 출력은 `git show HEAD`의 기존 자막 생성기와 현재 생성기를 같은 가상 가사·정렬 데이터로 비교했습니다. 720p·1080p × 박스 켜기·끄기의 ASS 4개가 같았고, 같은 ASS를 지정된 ffmpeg로 렌더한 720p MP4 한 쌍도 같았습니다. 긴 카드와 마지막 점은 지정된 ffmpeg의 yuv444 렌더로도 화면 내 위치를 확인했습니다. 특이한 글꼴에서 폭 추정이 실제보다 작으면 카드의 화면 밖 부분은 클립될 수 있습니다. Windows 글꼴과 반주기는 확인하지 않았습니다.

| 게이트 | EXIT | 테스트 수 |
|---|---:|---|
| `uv run pytest -q` | 0 | 624개 실행, 11개 건너뜀, 경고 1개 |
| `uv run ruff check .` | 0 | |
| `uv run ruff format --check .` | 0 | |
| `uv run mypy` | 0 | |
| `pnpm test` | 0 | 54개 파일, 334개 테스트 |
| `pnpm typecheck` | 0 | |
| `pnpm lint` | 0 | |
| `pnpm build` | 0 | |

`uv` 게이트에는 임시 캐시 경로를 사용했습니다. 브랜치는 유지했고 커밋하지 않았습니다.