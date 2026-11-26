# editor/s4 r2 보고 — 맛보기 리뷰 반영

브랜치 `feat/editor-taste` 그대로, 커밋하지 않음. 패키지·lock·manifest 변경 없음. 사용자 폴더는 읽지 않음. 되돌림 확인용 백업은 세션 스크래치패드에만 둠.

## 1. 변경 파일 (r1 대비)

- `src/thebooth/taste.py` — `plan`을 잠금 밖에서 부르는 전제로 바꾸고 `unchanged()` 추가. `track`은 무효 결과를 내주지 않음. 목록 항목에 `gains` 추가.
- `src/thebooth/server.py` — `POST /songs/{id}/taste` 순서를 "잠금 안 곡 읽기·작업 검사 → 잠금 밖 `plan` → 잠금 안 다시 읽기·작업 검사·`unchanged`"로 바꿈.
- `app/src/renderer/src/features/editor/TastePanel.tsx`
  - 재생 중 화면 선택을 실제 소리(`sound`) 기준으로 보여 줌.
  - 재생 중에는 새 결과를 자동으로 고르지 않음.
  - 멈출 때 듣던 선택을 화면 선택으로 남김.
  - 받기 스트림 오류를 정리함.
  - 응답 전에 누른 취소를 응답이 오면 바로 실행함.
  - 취소로 끝나도 목록을 다시 받아 결과가 있으면 완료로 표시함.
- `app/src/renderer/src/features/editor/tasteEngine.ts` — 마스터 GainNode에 공통 감쇠(`1/최대 배율`), `setKnownGains`.
- `app/src/renderer/src/lib/api.ts` — `TasteResult.gains`.
- 테스트
  - `tests/test_taste.py`: +3, 기존 1개 기대값에 `gains` 추가. 이번 단계에서 새로 만든 테스트임.
  - `app/tests/tastePanel.test.tsx`: +6, 기존 결과 픽스처에 `gains` 추가.

## 2. 판단 사항

- **[HIGH] 화면 선택 = 소리**
  - 권장안대로 재생 중에는 새 결과가 와도 선택을 옮기지 않음(`preferResult`가 재생 중이면 무시). 재사용 경로와 작업 완료 경로 모두 해당.
  - 재생 중 모델·듣기 라디오의 체크는 상태값이 아니라 지금 엔진이 내는 소리(`sound` = 마지막으로 실제 재생·전환한 결과 id와 듣기)로 그림. 그래서 다른 경로로 선택이 바뀌더라도 재생 중에는 어긋나지 않음(이중 방어).
  - 멈출 때(⏸, 끝까지 재생, 설정 단계 이탈·만들기)는 듣던 선택을 화면 선택으로 넘겨, 멈춘 뒤에도 같은 것이 체크돼 있음.
  - 원곡 재생 중 첫 결과가 오면 MR/보컬 라디오가 켜지지만 체크는 원곡에 남음. MR을 누르면 같은 위치에서 MR로 바뀜.
- **[MEDIUM] 클리핑**
  - 권장안대로 마스터 GainNode(컨텍스트에 하나)에 공통 감쇠 `1/max(1, 지금 구간 결과들의 mr·vocals·mix 배율, 불러온 버퍼 배율)`를 검.
  - 구간 결과들의 배율은 목록 API에서 받으므로(`gains`) 버퍼를 불러오기 전에도 알고, 그 구간 안에서는 모델·MR/보컬/원곡을 바꿔도 감쇠가 같음. 결과가 없을 때는 원곡 구간 버퍼의 배율로 정함.
  - **이 음량은 내보내기 음량과 같지 않다.** 내보내기는 곡 전체 피크 기준 감소, 맛보기는 그 20초 구간 안의 모든 음원 중 최대 피크 기준이라 맛보기마다 절대 음량이 다를 수 있음. 비교 대상은 같은 구간 안의 모델·종류 사이 상대 음량.
  - 재생 중에 배율이 더 큰 새 결과가 같은 구간에 도착하면 그 순간 감쇠가 한 번 바뀜(램프 없음). 그 결과로 바꿨을 때 클리핑이 나지 않게 하려면 감쇠를 바꿀 수밖에 없다고 판단함.
- **[MEDIUM] 받기 스트림 오류**: `onPull`이 `state.error`를 받으면 오류를 표시하고 `pull`을 비움. 해당 [받기]와 다른 모델의 [받기]가 다시 켜짐.
- **[LOW 1] 응답 전 취소**: 요청 중(`requesting`)에 [맛보기 취소]를 누르면 표시를 남기고, 응답으로 작업 id가 오면 바로 `cancelJob`을 부름. 남은 대기도 취소됨. 재사용 응답(`job_id: null`)이면 이미 끝난 결과라 그대로 완료.
- **[LOW 2] plan을 잠금 밖으로**
  - 원곡 헤더 길이 측정(`_frames`)과 `source_audio_path`·stat은 잠금 밖에서 함.
  - 잠금 안에서는 곡을 다시 읽고 make·export 작업을 다시 확인한 뒤 `unchanged`(input_sha·원곡 stat·모델 키·MR 방식)를 봄.
  - 그 사이 곡이 바뀌었으면 409 "원곡이나 설정이 바뀌었습니다. 다시 눌러 주세요.", 지워졌으면 404.
- **[LOW 3] 무효 결과 재생**: `track`이 `_valid`(지금 원곡·모델·방식·원곡 stat·파일 존재)를 확인함. 맞지 않으면 404 "맛보기 결과를 찾을 수 없습니다."
- **[LOW 4] 게시 직후 취소**: 렌더러에서만 처리함. 취소로 끝난 작업도 목록을 다시 받고, 그 작업의 `taste_id`(POST 응답에서 받아 둔 값)가 유효 결과로 있으면 줄을 "완료"로 바꾸고, 멈춘 상태면 그 결과를 고름. 사이드카 작업 상태는 그대로 `cancelled`(jobs.py는 손대지 않음).
- **[LOW 5] 곡 목록 삭제 버튼 409 (고치지 않음)**
  - 맛보기 작업 중인 곡을 목록에서 지우면 사이드카가 409 "맛보기 작업이 끝난 뒤 다시 시도하세요."를 돌려줌.
  - 목록은 맛보기 작업을 모르므로(곡 `job`에 넣지 않음) 삭제 버튼이 미리 꺼지지 않고, 누른 뒤 오류로 알게 됨.

## 3. 사용자에게 보이는 동작 변화 (r1 대비)

- 맛보기 재생 중 다른 모델의 맛보기가 끝나면 → before: 모델 라디오만 새 결과로 옮겨 가고 소리는 이전 결과 / after: 라디오도 소리도 이전 결과 그대로. 새 결과는 라디오로 직접 고르면 같은 위치에서 바뀜.
- 결과 없이 원곡 재생 중 첫 결과가 오면 → before: 듣기 라디오가 MR로 바뀌는데 소리는 원곡 / after: 원곡 체크 그대로, MR·보컬 라디오만 켜짐.
- 멈춘 상태에서 맛보기가 끝나면 → (r1과 같음) 새 결과가 선택됨.
- 배율이 1을 넘는 구간(피크가 큰 곡·보컬 배율 3 등)을 재생하면 → before: 출력에서 클리핑 / after: 구간 안 최대 배율로 전체를 낮춰 클리핑 없음. 모델·종류를 바꿔도 공통 감쇠는 같음. 대신 맛보기 전체가 r1보다 작게 들릴 수 있고, 내보내기 음량과는 다름.
- 모델 받기 중 작업 스트림이 끊기면 → before: "받기 대기 중"에 멈추고 모든 [받기]가 꺼짐 / after: 오류 문구와 함께 [받기]가 다시 켜짐.
- 맛보기 요청 응답이 오기 전에 [맛보기 취소]를 누르면 → before: 응답으로 시작된 작업이 끝까지 돌았음 / after: 응답이 오면 바로 취소 요청됨.
- 결과 저장 직후 취소가 겹치면 → before: "취소됨" 표시, 목록 갱신 없음 / after: 목록을 다시 받아 저장된 결과가 있으면 "완료"로 보이고 들을 수 있음.
- 지금 원곡·모델·MR 방식에 맞지 않는 옛 결과의 오디오 요청 → before: 200(옛 결과 재생) / after: 404.
- 맛보기를 누른 사이 원곡·MR 방식이 바뀌면 → after: 409 "원곡이나 설정이 바뀌었습니다. 다시 눌러 주세요."(드문 경우).

## 4. 빈틈·TODO·확인 못 한 것

- 실제 모델 실측과 실제 앱 화면·실제 소리(감쇠 뒤 음량감, 전환 순간 약 20ms 틈)·Windows는 호출 세션 몫으로 남김(r1과 같음).
- 공통 감쇠는 구간이 바뀌거나 재생 중 새 결과가 오면 바뀜. 램프가 없어 그 순간 음량이 한 번 바뀜.
- [HIGH] 수정은 두 겹(자동 선택 안 함 + 재생 중 표시는 소리 기준)임. 한 겹만 되돌리면 다른 겹이 막아서 테스트가 통과함. 두 겹을 함께 되돌렸을 때 빨간불을 확인함.
- LOW 4는 렌더러에서만 처리해서, 작업 목록(`/jobs`)이나 다른 화면에서는 여전히 `cancelled`로 보임.
- LOW 5는 고치지 않음(위 2절).
- `plan_reads_source_outside_library_lock` 테스트는 `Library.__init__`을 감싸 서버의 라이브러리 잠금을 잡고, 다른 스레드에서 비차단 획득으로 잠금 여부를 잼(CPython `RLock` 동작에 기댐).

## 5. 게이트와 회귀 확인

게이트 (레포 루트, 파이프 없이):

```
uv run pytest -q             EXIT=0  (709 passed, 11 skipped — r1 706 + 3)
uv run ruff check .          EXIT=0
uv run ruff format --check . EXIT=0
uv run mypy                  EXIT=0
cd app && pnpm test          EXIT=0  (429 passed — r1 423 + 6)
cd app && pnpm typecheck     EXIT=0
cd app && pnpm lint          EXIT=0
cd app && pnpm build         EXIT=0
```

수정을 되돌리면 실패하는지 확인 (각각 되돌려 해당 테스트 파일 실행 → 원복):

| 항목 | 되돌린 내용 | 결과 |
|---|---|---|
| HIGH | 재생 중 표시 = 소리, 재생 중 자동 선택 안 함 | `tastePanel.test.tsx` EXIT=1, 2 failed(재현 1, 재현 2) |
| MEDIUM 감쇠 | 마스터를 건너 destination 직결 + 감쇠 1 | EXIT=1, 1 failed(공통 감쇠) |
| MEDIUM 받기 | `onPull`의 `state.error` 분기 | EXIT=1, 1 failed(받기 스트림 끊김) |
| LOW 1 | 응답 뒤 `cancelJob` | EXIT=1, 1 failed(응답 전 취소) |
| LOW 4 | 취소 뒤 목록 확인 | EXIT=1, 1 failed(게시 직후 취소) |
| LOW 3 | `track`의 `_valid` 검사 | `test_taste.py` EXIT=1, 1 failed(`test_invalid_result_audio_is_not_served`) |
| LOW 2 | `_frames`를 잠금 안으로 | EXIT=1, 1 failed(`test_plan_reads_source_outside_library_lock`) |
| LOW 2 | 잠금 안 `unchanged` 검사 | EXIT=1, 1 failed(`test_source_change_between_plan_and_submit_is_rejected`) |

원복 뒤 `tastePanel.test.tsx` 16 passed, `test_taste.py` 25 passed.

참고: mypy를 단일 파일로 한 번 돌린 뒤 프로젝트 mypy가 캐시 때문에 엉뚱한 attr 오류를 냄. `.mypy_cache`(빌드 캐시)를 지우고 다시 돌려 EXIT=0. 코드 문제 아님.
