r3 지적 11개 항목을 반영했고, 요청한 게이트 8개는 모두 `EXIT=0`으로 끝났습니다. 커밋은 하지 않았습니다.

**항목별 처리**

| 항목 | 처리 내용 |
|---|---|
| 1 | 끝 실패 판정을 자른 보컬 길이의 ±0.05초 기준으로 변경했습니다. 오디오 끝보다 앞의 마지막 줄에서 길이 0 단어가 절반 이상이면 `unstable`로 표시합니다. 실측 픽스처의 보컬 길이도 88.5초로 맞췄습니다. |
| 2 | 결과 없음과 줄 수 불일치만 구조화된 정렬 실패로 처리합니다. 다른 정렬기 예외와 취소는 그대로 전파하며, 가사 관련 제안을 붙이지 않습니다. |
| 3 | 공용 분석 결과가 `success`일 때만 공유 캐시에 저장합니다. `unstable`이 있는 성공 결과도 저장하고, CLI와 곡 보관함에서 캐시를 읽을 때 다시 분석합니다. |
| 4 | 마지막 정렬 결과와 당시 입력 키를 보관합니다. 현재 입력에서 실제 실패한 경우에만 “정렬 실패”, 정렬 전이거나 입력 변경으로 낡은 경우에는 “정렬 필요”로 표시합니다. |
| 5 | 정렬 실패의 구조 정보가 있으면 진행 화면의 중복 `error` 줄을 숨깁니다. |
| 6 | 곡 상세와 내보내기 모달이 미해결 실패 줄 수를 함께 계산합니다. 모두 해결되면 부분 실패 안내를 숨깁니다. |
| 7 | 짧은 단어와 다수 실패의 CLI 문구에 가사 파일 줄 번호를 문장 안에 넣었습니다. 짧은 줄은 10개까지 표시하고 나머지는 `외 N줄`로 표시합니다. |
| 8 | 저장하지 않은 글자 수정이 있으면 줄 위치 저장 전에 확인합니다. 허용 범위와 앞뒤 줄을 먼저 옮기라는 안내를 표시합니다. 보컬 길이를 읽지 못하면 마지막 블록의 현재 끝과 표시 범위를 이용합니다. |
| 9 | 기본 정렬기 경로에서 16kHz 모노 변환을 한 번만 수행하고 정렬과 분석에 공유합니다. 주입 정렬기의 호출 시그니처는 유지했습니다. |
| 10 | 사용하지 않는 `align.validate_alignment`를 제거했습니다. 20ms 검사는 공용 분석에서 수행합니다. |
| 11 | 곡 객체만 새로 생성된 갱신은 확인 창을 유지합니다. 곡 ID, 가사 변경 감지 값, 정렬 상태 또는 미해결 줄 등이 바뀌면 취소합니다. |

**저장 형식과 화면**

- `alignment.json`은 기존 `key`와 단어별 `lines`에 `report`를 추가합니다. 보고에는 실패 블록, 실패 구간과 기준 시각, 경고 건수, 확인 권장 이유와 결과가 들어갑니다. 무음 의심은 `reason: "silence"`와 무음 시각, 길이 0 단어 의심은 `reason: "unstable"`을 사용합니다. 이전 파일도 읽습니다.
- `char_timing.json` v2는 `blocks`의 텍스트 해시와 반복 순번에 선택적 `span: [시작, 끝]`, 글자별 `chars`를 저장합니다. v1도 읽으며 되돌리기는 `span`을 포함한 수정을 제거합니다.
- 실패 작업의 `detail`은 `kind: "alignment"`와 `reason`, 문구, 제안, 실패 구간, 시각, 로그 경로 등을 담습니다. 곡 상세의 `alignment_issues`에는 해결된 블록 목록도 포함됩니다. `last_alignment_result`와 `lyrics_revision`을 추가해 현재 입력의 실패와 가사 변경을 구분합니다.
- `ExportSettings.lyrics`는 `false`면 자막 없는 MP4, `true` 또는 `null`이면 기존처럼 가사와 정렬이 필요한 MP4입니다. 음성 출력에는 영향을 주지 않습니다.
- 곡 상세에서 **내보내기…**를 누르면 형식 → 영상의 경우 가사 → 설정 순서로 진행합니다. 음성은 가사 단계를 건너뜁니다. 설정에는 기존 키·가이드·고급·배경·해상도·저장 폴더와 영상의 MP3 동시 출력 선택이 있습니다.

**안내 문구 예시**

- 앱 부분 실패: “가사 정렬이 끝까지 되지 않았습니다. 전체 16줄 중 13~16번째 줄(4줄)을 곡의 1분 27초 이후로 맞추지 못했습니다.”
- CLI 부분 실패: “가사 정렬이 끝까지 되지 않았습니다. 전체 16줄 중 13~16번째 줄(4줄, 가사 파일 13~16번째 줄)을 곡의 1분 27초 이후로 맞추지 못했습니다.”
- CLI 다수 실패: “가사가 노래와 맞지 않는 것 같습니다. 전체 6줄 중 4줄(가사 파일 2~5번째 줄)을 맞추지 못했습니다.”
- CLI 짧은 단어: “가사 정렬 실패: 20ms 미만 단어 12/12개. 짧게 잡힌 줄: 1~10번째 줄 외 2줄(가사 파일 1~12번째 줄). 가사 파일이 노래와 맞는지 확인하세요.”
- 정렬기 예외: “가사 강제 정렬에 실패했습니다 (RuntimeError).”
- 글자 수정 확인: “저장하지 않은 글자 타이밍이 있습니다. 줄 위치를 저장하면 사라집니다. 계속할까요?”
- 줄 위치 안내: “범위를 넓히려면 앞뒤 줄을 먼저 옮기세요.”

정렬 실패에 따른 제안은 다음과 같습니다. 마지막 문장은 앱의 부분 성공에서 미해결 줄이 있을 때 표시합니다.

> 부르지 않는 줄(반복 표시·설명·크레딧)을 지워 보세요.  
> 해당 줄부터 가사 순서와 빠진 내용이 없는지 확인하세요.  
> 보컬이 작거나 묻힌 구간이면 만들기 설정에서 분리 모델을 바꿔 다시 만들어 보세요.  
> 타이밍 단계에서 해당 줄의 위치를 직접 정하세요.

가짜 데이터로 임시 폴더에 작성한 정렬 기록 예시는 다음과 같습니다.

```text
align-20261118-173253-20261118-abcdef.log
시각: 2026-11-18T17:32:53.190513+09:00
출처: 20261118-abcdef
언어: ko
모델: whisper-large-v3
기기: fake
보컬 길이: 2.000초 / 자른 뒤 2.000초
블록: 4 / 정렬 줄: 4
경고 건수: {'aborted': 0, 'last': 1, 'segments': 1, 'empty': 0, 'other': 0}
결과: 부분 성공
가사 정렬이 끝까지 되지 않았습니다. 전체 4줄 중 3~4번째 줄(2줄)을 곡의 0분 00초 이후로 맞추지 못했습니다.
부르지 않는 줄(반복 표시·설명·크레딧)을 지워 보세요.
해당 줄부터 가사 순서와 빠진 내용이 없는지 확인하세요.
보컬이 작거나 묻힌 구간이면 만들기 설정에서 분리 모델을 바꿔 다시 만들어 보세요.
타이밍 단계에서 해당 줄의 위치를 직접 정하세요.
실패 블록: [3, 4], 기준 시각: 0.600초
블록 | 시작(초) | 끝(초) | 상태
1 | 0.100 | 0.300 | 성공
2 | 0.400 | 0.600 | 성공
3 | 2.000 | 2.000 | 실패
4 | 2.000 | 2.000 | 실패
```

정렬기 자체의 예외는 원래 오류를 보존하기 위해 별도 정렬 기록을 생략합니다. 기록 쓰기 실패도 정렬 결과를 실패시키지 않습니다. 캐시 버전은 기존 `2`를 유지했습니다. 성공 결과의 표현은 바뀌지 않았고 캐시 적중 시 새 기준으로 재분석합니다.

**테스트 변경**

| 기존 검사 또는 화면 | 대체·추가한 검사 |
|---|---|
| 경고가 있으면 `align.run`이 실패 | 결과가 있으면 경고 종류만 세고, 경고 원문과 가사 단어가 노출되지 않는지 검사 |
| `align.run`의 직접 20ms 실패 | 공용 정책에서 실패 줄을 제외한 20ms 기준을 검사 |
| 예외를 결과 없음으로 취급한 가짜 | 실제 `None` 결과와 별도로 정렬기 예외 보존·취소 전파를 검사 |
| 상세의 모든 미정렬 상태를 실패로 기대 | 정렬 전, 낡은 상태, 실제 마지막 실패를 각각 검사 |
| 곡 상세 탭 전환 및 유지 | 내보내기 모달 단계, 가사 입력 유지, 숨김과 확인 창 취소를 검사 |

추가로 보컬 끝 ±0.05초, 마지막 줄의 `unstable`, CLI 성공과 공유 캐시 재사용, 곡 보관함의 캐시 재분석, 같은 줄 수의 가사 변경, 미해결 수 변경, 글자 수정 확인, 보컬 길이 읽기 실패를 검사했습니다. 기존 ffmpeg 인자, ASS 골든, CLI 성공 출력 및 곡 보관함 호환 기대값은 수정하지 않았습니다.

변경 파일은 다음 범위입니다.

- Python: [align.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/align.py), [alignment_report.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/alignment_report.py), [align_log.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/align_log.py), `cache.py`, `cli.py`, `jobs.py`, [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py), `paths.py`, `pipeline.py`, `server.py`, `timing.py`, `video.py`.
- 앱: `main/dataPaths.ts`, `main/index.ts`, `preload/index.ts`, `shared/ipc.ts`, 렌더러의 `ExportForm`, `LyricsEditor`, `SongDetail`, `SongJobProgress`, `SongSetupModal`, `TimingEditor`, `songLogic`, [ExportModal](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportModal.tsx), `AlignmentNotice`, `lib/api.ts`.
- 테스트: [test_align.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_align.py), [test_alignment_flow.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_alignment_flow.py), `tests/conftest.py`와 앱의 API·확인 창·경로·내보내기·타이밍·상세·화면 테스트 및 해당 픽스처.
- 문서: [README.md](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/README.md).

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

Python 테스트는 531개 실행, 11개 건너뜀, PyTorch 경고 1건이었고 앱 테스트는 245개 실행됐습니다. 실제 Whisper 정렬과 패키징은 요청 범위에 따라 수행하지 않았습니다. 무음 의심 기준의 추가 실측 조정은 메인에서 진행할 항목으로 남습니다.