요청한 출력 형식 우선 흐름과 가사 정렬 부분 실패 처리를 구현했습니다. 최종 게이트 8개는 모두 `EXIT=0`이며, 커밋은 하지 않았습니다.

- **A — 정렬 분석·부분 결과:** 단어의 절반 이상이 길이 0인 입력 줄을 실패로 판정하고 편집기 블록 번호로 변환합니다. 실패 블록이 절반 이하이면 앱은 성공한 줄과 임시 배치한 실패 줄을 저장합니다. CLI는 같은 경우 실패합니다. 5초 이상 무음 주변의 확인 권장 줄은 표시만 하고 자동 보정하지 않습니다. 실측된 13~16번째 줄 실패와 6번째 줄의 45초 무음 늘어남을 가짜 결과로 검사했습니다.
- **B — 안내·로그·작업 전달:** 실패 구간, 기준 시각, 건수와 해결 방법을 공용 문구로 만들고 정렬 실행마다 기록합니다. 기록에는 가사 단어·제목·원본 파일 이름을 쓰지 않습니다. 실패 작업은 한 줄 `error`와 구조화된 `detail`을 함께 전달합니다. 기록 쓰기 실패는 정렬 결과에 영향을 주지 않도록 조용히 넘깁니다.
- **C — 타이밍 편집:** 실패와 확인 권장을 색과 문구로 표시하고 다음 문제 줄로 이동할 수 있습니다. 시작·끝을 숫자 또는 현재 재생 위치로 지정하며, 서버가 앞뒤 블록과 글자당 최소 길이를 검사합니다. 위치나 글자 수정 저장 시 해결로 표시하고 되돌리면 해제합니다.
- **D — 가사 없는 영상:** `lyrics: false`인 MP4는 자막 없이 렌더하고 ASS를 만들지 않습니다. `null`과 `true`는 가사·정렬을 요구합니다. 기존 자막 영상의 ffmpeg 인자와 ASS 기대값은 수정하지 않았습니다.
- **E — 화면:** 곡 상세의 탭을 제거하고 상태·가사 요약·내보내기 버튼·작업 진행을 배치했습니다. 모달은 **형식 → 가사(영상만) → 설정** 순서입니다. 음성은 가사 단계를 건너뛰고, 영상에서는 가사 없이 만들기와 같은 키의 MP3 추가를 선택할 수 있습니다. 모달을 닫아도 상세에 진행 상태가 남습니다.

실제 저장·전달 형식의 주요 필드는 다음과 같습니다.

```json
// alignment.json의 report 발췌
{
  "kind": "alignment",
  "reason": "partial",
  "result": "partial",
  "failed_blocks": [5, 6],
  "failed_lines": [4, 5],
  "groups": [{
    "blocks": [5, 6],
    "after": 7.0,
    "tail": true,
    "line_indices": [4, 5],
    "line_numbers": [5, 6]
  }],
  "suspects": [],
  "cramped_blocks": [],
  "log_path": "<정렬 기록 경로>"
}
```

`alignment.json`은 기존 `key`·`lines`를 유지하고 `report`를 추가합니다. 블록 번호와 가사 파일 줄 번호는 1부터, 정렬 입력 인덱스는 0부터입니다. 예전 파일에 `report`가 없으면 전부 성공으로 읽습니다.

```json
// char_timing.json v2 발췌
{
  "version": 2,
  "blocks": {
    "<블록 텍스트 SHA>": [{
      "occurrence": 0,
      "span": [12.3, 14.1],
      "chars": [[12.3, 13.0], [13.0, 14.1]]
    }]
  },
  "counts": {"<블록 텍스트 SHA>": 1}
}
```

`span`과 `chars`는 선택적이며 버전 1도 읽습니다. 실패 작업 스냅샷의 `detail`은 위 `report` 형태이고, 곡 상세의 `alignment_issues`에는 같은 정보와 `resolved_blocks`가 들어갑니다. 마지막 기록 경로는 곡 폴더의 `last_alignment_log.json`에도 보관합니다.

`ExportSettings.lyrics`는 `null`·`true`면 가사 포함, `false`면 가사 없는 영상입니다. MP3에는 영향을 주지 않으며 내보내기 기본값에 저장합니다. 성공 정렬의 표현은 바뀌지 않아 캐시 버전은 **2를 유지**했습니다. 이전 공유 캐시는 재사용 전 새 실패 기준으로 검사하고, 실패 줄이 발견되면 다시 정렬합니다.

문구의 실제 생성 예시는 다음과 같습니다.

```text
가사 정렬이 끝까지 되지 않았습니다. 전체 6줄 중 5~6번째 줄(2줄)을 곡의 0분 07초 이후로 맞추지 못했습니다.
부르지 않는 줄(반복 표시·설명·크레딧)을 지워 보세요.
해당 줄부터 가사 순서와 빠진 내용이 없는지 확인하세요.
보컬이 작거나 묻힌 구간이면 만들기 설정에서 분리 모델을 바꿔 다시 만들어 보세요.
타이밍 단계에서 해당 줄의 위치를 직접 정하세요.
```

```text
실패: 가사 정렬 실패: 20ms 미만 단어 1/5개. 짧게 잡힌 줄: 1번째 줄. 가사 파일이 노래와 맞는지 확인하세요. 가사 파일 1번째 줄.
부르지 않는 줄(반복 표시·설명·크레딧)을 지워 보세요.
해당 줄부터 가사 순서와 빠진 내용이 없는지 확인하세요.
보컬이 작거나 묻힌 구간이면 만들기 설정에서 분리 모델을 바꿔 다시 만들어 보세요.
정렬 기록: <정렬 기록 경로>
```

과반 실패의 기본 문구는 `가사가 노래와 맞지 않는 것 같습니다. 전체 6줄 중 6줄을 맞추지 못했습니다.`이며 CLI에는 실제 가사 파일 줄 번호를 덧붙입니다.

가짜 데이터로 만든 기록 파일의 예시는 아래와 같습니다. 실제 위치는 macOS의 `~/Library/Logs/thebooth/align`, Windows의 `%LOCALAPPDATA%\thebooth\Logs\align`이며, 새 기록 작성 시 30일이 지난 파일과 최신 50개를 넘는 파일을 정리합니다.

```text
시각: 2026-11-18T16:47:44.750348+09:00
출처: 20261118-abcdef
언어: ko
모델: whisper-large-v3
기기: cpu
보컬 길이: 10.000초 / 자른 뒤 9.000초
블록: 6 / 정렬 줄: 6
경고 건수: {'aborted': 0, 'last': 1, 'segments': 1, 'empty': 0, 'other': 1}
결과: 부분 성공
가사 정렬이 끝까지 되지 않았습니다. 전체 6줄 중 5~6번째 줄(2줄)을 곡의 0분 07초 이후로 맞추지 못했습니다.
부르지 않는 줄(반복 표시·설명·크레딧)을 지워 보세요.
해당 줄부터 가사 순서와 빠진 내용이 없는지 확인하세요.
보컬이 작거나 묻힌 구간이면 만들기 설정에서 분리 모델을 바꿔 다시 만들어 보세요.
타이밍 단계에서 해당 줄의 위치를 직접 정하세요.
실패 블록: [5, 6], 기준 시각: 7.000초
블록 | 시작(초) | 끝(초) | 상태
1 | 0.000 | 1.000 | 성공
2 | 2.000 | 3.000 | 성공
3 | 4.000 | 5.000 | 성공
4 | 6.000 | 7.000 | 성공
5 | 9.000 | 9.000 | 실패
6 | 9.000 | 9.000 | 실패
```

기존 테스트에서 바뀐 정책을 검사하던 부분은 다음과 같이 교체했습니다.

| 기존 검사 | 대체·유지한 검사 |
|---|---|
| `align.run`이 실패 경고만으로 예외를 내야 함 | 결과가 있으면 반환하고 경고 종류만 세며 원문을 노출하지 않는지 검사. 결과 없음은 실패로 유지 |
| `align.run`이 직접 20ms 예외를 내야 함 | 공용 분석에서 실패 줄을 제외한 20ms 기준과 줄 번호를 검사 |
| 곡 상세 탭 전환·탭 입력 유지 | 내보내기 모달 단계 이동, 입력 유지, 닫기 확인과 작업 상태 갱신 검사 |
| MP4 체크박스 비활성·형식 자동 제거 | 형식 단계의 ffmpeg 비활성, 가사 없는 영상 허용, 음성 설정의 영상 항목 비노출 검사 |

변경 파일은 다음과 같습니다.

- Python: [align.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/align.py), [alignment_report.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/alignment_report.py), [align_log.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/align_log.py), [cache.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/cache.py), [cli.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/cli.py), [jobs.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/jobs.py), [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py), [paths.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/paths.py), [pipeline.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/pipeline.py), [server.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/server.py), [timing.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/timing.py), [video.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/video.py).
- Electron·렌더러: [dataPaths.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/main/dataPaths.ts), [main/index.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/main/index.ts), [preload/index.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/preload/index.ts), [ipc.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/shared/ipc.ts), [api.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/lib/api.ts), [AlignmentNotice.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/AlignmentNotice.tsx), [ExportModal.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportModal.tsx), [ExportForm.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportForm.tsx), [LyricsEditor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/LyricsEditor.tsx), [TimingEditor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/TimingEditor.tsx), [SongDetail.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongDetail.tsx), [SongJobProgress.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongJobProgress.tsx), [SongSetupModal.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongSetupModal.tsx), [songLogic.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/songLogic.ts).
- 테스트·문서: [test_align.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_align.py), [test_alignment_flow.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_alignment_flow.py), [conftest.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/conftest.py), [exportFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/exportFlow.test.tsx), [exportSettingsFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/exportSettingsFlow.test.tsx), [timingFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/timingFlow.test.tsx), [api.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/api.test.ts), [confirmationScreens.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/confirmationScreens.test.tsx), [dataPaths.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/dataPaths.test.ts), [exportForm.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/exportForm.test.tsx), [uiRender.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/uiRender.tsx), [hookHarness.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/hookHarness.ts), [songDetailLifecycle.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/songDetailLifecycle.test.tsx), [songs.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/songs.test.ts), [uiLinkProps.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/uiLinkProps.test.tsx), [uiRender.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/uiRender.test.ts), [videoSourceExport.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/videoSourceExport.test.tsx), [README.md](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/README.md).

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

Python 테스트는 **518개 실행, 11개 건너뜀**, 기존 PyTorch 경고 1건이 나왔습니다. 앱 테스트는 **238개 실행**됐습니다. 일반 샌드박스에서 Electron이 즉시 종료되어 앱 전체 테스트는 임시 홈을 사용하는 화면 실행 권한으로 실행했습니다. 설치된 manifest ffmpeg로 가사 없는 1초 MP4를 렌더해 **30프레임·1280×720**을 확인했습니다.

실제 Whisper 모델 정렬은 지시대로 실행하지 않았습니다. 무음 판정 상수의 실제 곡 조정과 Windows·반주기 실기 확인은 남아 있습니다.