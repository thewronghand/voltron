# T5 r2 실행 보고 (executor)

작업 위치: `thebooth-code/app` (브랜치 chore/code-quality, HEAD f0e0f0b 그대로, 커밋 없음). 하위 에이전트 없음.
런타임 값(IPC 채널 문자열, JSON·저장 포맷 키)은 바꾸지 않았다. 새 코드 주석은 없다.
CLAUDE.md는 건드리지 않았다.

## 1. 검증 EXIT (최종 워킹트리, app 폴더)

| 명령 | 결과 |
|---|---|
| `pnpm typecheck` | EXIT=0 |
| `pnpm lint` | EXIT=0 (`eslint . --max-warnings 0 && node scripts/lint-effect-wrappers.mjs`) |
| `pnpm test` | EXIT=0. 출력: Test Files 80 passed (80), Tests 905 passed (905). 로그에 skipped·todo 없음. r1의 79 파일·902개에서 +1 파일(sidecarParity), +3개(경계값 1, parity 2) |
| `node scripts/quality-baseline.mjs --detail` | EXIT=0. lineComments 32 (22 files), blockCommentLines 7 (6 files). r1과 같다 |
| `pnpm build` | EXIT=0 |
| `pnpm exec vitest run tests/sidecarParity.integration.test.ts` 단독 | EXIT=0, Tests 2 passed, Duration 232ms |

로그: `/private/tmp/claude-501/s/607838152618/scratchpad/r2-{typecheck,lint,test,baseline,build,parity,mut}.log`

코드 레포 `git status`: r1의 수정 파일들 + 새 파일 `app/tests/sidecarParity.integration.test.ts` 하나(untracked). 그 밖의 untracked 없음. `git diff --quiet -- src`(Python) EXIT=0.

## 2. B: projectFile.ts의 `no-control-regex` override 제거

- `app/src/main/projectFile.ts`: 정규식 `/[/\\:*?"<>|\u0000-\u001f]/g` 대신 `FORBIDDEN_NAME_CHARS = new Set('/\\:*?"<>|')`와 `LAST_CONTROL_CHAR_CODE = 0x1f`, `isForbiddenNameChar(char)`를 쓰고, `Array.from(name, …)`으로 한 글자씩 바꾼다. 남은 주석은 r1의 `// 외부 제약: Windows는 파일 이름 끝의 점·공백을 지운다.` 하나다.
- `app/eslint.config.js`: `{ files: ['src/main/projectFile.ts'], rules: { 'no-control-regex': 'off' } }`와 그 위 주석 줄을 지웠다. `grep no-control-regex eslint.config.js`는 EXIT=1(없음). 래퍼 3파일 exhaustive-deps off는 그대로 뒀다.
- `app/tests/projectFile.test.ts`: 경계값 테스트 1개를 더했다. `sanitizeFileName('a\u0000b\u001fc d\u007fe')` → `'a_b_c d\u007fe'`.
- 동등성: 옛 함수와 새 함수를 그대로 옮긴 스크립트(`scratchpad/eq.mjs`)로 `a<코드 유닛>b`를 U+0000–U+FFFF 전부, 그리고 서로게이트 쌍·외톨이 서로게이트·공백·점 샘플 10개를 비교했다. 불일치 0, EXIT=0. 외톨이 서로게이트도 `Array.from`이 한 글자로 내보내 같은 결과가 나온다.
- 변이(`tests/projectFile.test.ts`만 실행):

| 변이 | EXIT |
|---|---|
| `0x1f` → `0x1e` | 1 |
| `0x1f` → `0x20` | 1 |
| `<=` → `<` | 1 |
| Set에서 `|` 빼기 | 1 |
| 되돌린 뒤 | 0 (md5 같음) |

## 3. E: 메인·사이드카 parity 테스트

새 파일 `app/tests/sidecarParity.integration.test.ts` (2개).

- 방식: 지시서는 "vitest가 Python 소스를 읽어 비교"라고 했다. 소스 텍스트를 파싱하지 않고 `uv run python -c`로 사이드카 모듈을 실행해 실제 값을 JSON으로 받았다(`cwd: resolve('..')`). 기존 `sidecar.integration.test.ts`가 `uv run thebooth serve`를 쓰는 것과 같은 방식이다. 이렇게 한 이유는 두 가지다. `MESSAGE_WINDOWS`가 암묵적 문자열 이어 붙이기라 텍스트 파싱이 깨지기 쉽다. 로그 경로는 platformdirs가 정하므로 소스만 읽어서는 값이 나오지 않는다. 대가는 테스트 시점에 uv와 프로젝트 Python 환경이 있어야 한다는 것이다(없으면 stderr를 담은 오류로 실패한다. skip하지 않는다). UV_CACHE_DIR은 기존 integration 테스트와 달리 따로 두지 않았다.
- 테스트 1 "쓰기 차단 코드와 안내 문구가 같다": `write_access.CODE` = `WRITE_BLOCKED_CODE`, `write_access.message("win32")` = `writeBlockedMessage('win32')`, `message("darwin")` = `writeBlockedMessage('darwin')`. 그리고 없는 폴더에 `write_access.probe`를 부를 때의 ValueError 문구 = `FOLDER_MISSING`. probe는 쓰기 전에 예외를 내 폴더를 만들지 않는다.
- 테스트 2 "쓰기 실패 기록 파일 경로가 같다": `paths.log_dir() / write_access.LOG_NAME` = `writeFailureLogPath(process.platform, env, homedir())`. 비교는 두 번 한다. (a) XDG_DATA_HOME을 지운 환경. 이 맥에서는 `/Users/euihyeon/Library/Logs/thebooth/write-failures.log`. (b) XDG_DATA_HOME을 tmpdir 아래 절대 경로로 둔 환경. 값은 `<XDG>/thebooth/Logs/write-failures.log`. 경로 계산만 하고 디렉터리는 만들지 않는다(확인함).
- 범위: 문구 비교는 win32·darwin 문구를 어느 플랫폼에서나 비교한다. 경로 비교는 테스트를 돌리는 플랫폼(여기서는 darwin) 분기만 비교한다. Windows 경로 분기는 Windows에서 돌릴 때만 비교된다.
- 변이(`scratchpad/mut_parity.py`, 이 parity 테스트만 실행. 한 줄씩 바꾸고 바로 되돌림):

| 바꾼 쪽 | 변이 | EXIT |
|---|---|---|
| TS writeAccess.ts | WRITE_BLOCKED_OTHER 끝 `주세요.` → `주세요!` | 1 |
| TS writeAccess.ts | WRITE_BLOCKED_WINDOWS `허용해 주세요.` → `허용해주세요.` | 1 |
| TS writeAccess.ts | FOLDER_MISSING `폴더가 없어요.` → `폴더가 없습니다.` | 1 |
| TS writeAccess.ts | WRITE_BLOCKED_CODE `write_blocked` → `write-blocked` | 1 |
| TS dataPaths.ts | `write-failures.log` → `write-failure.log` | 1 |
| TS dataPaths.ts | writeFailureLogPath에서 `path.dirname` 제거 | 1 |
| Python write_access.py | MESSAGE_OTHER 문구 | 1 |
| Python write_access.py | MESSAGE_WINDOWS 둘째 문자열 | 1 |
| Python write_access.py | LOG_NAME `write_failures.log` | 1 |
| Python write_access.py | probe의 없는 폴더 문구 | 1 |
| Python paths.py | `log_dir`가 `.parent` 없이 `align_log_dir()` | 1 |
| Python paths.py | `align_log_dir`의 `"Logs"` → `"Log"` | 1 |
| 되돌린 뒤 | 네 파일 md5 같음, `git diff --quiet -- src` EXIT=0 | — |

- timelineLogic ↔ `subtitles._blocks`: 테스트를 만들지 않고 불변식으로만 기록했다(`why-tho/timeline-subtitle-parity.md`). `_blocks`를 부르려면 LyricUnit·Alignment 픽스처가 필요하고, TS 검사와 같은 입력을 양쪽에 넣는 구성이 이번 범위에 비해 크다. 기록한 내용은 다음과 같다.
  - show·hide 식(−1, +0.6, 0.2 간격)과 앞앞 블록 보정
  - 엄격한 `show > end`
  - 내보내기 두 번 계산(`timing._blocks` 첫 계산 = TS `firstPassRange`, overrides 계산 = TS `outputRange`)

## 4. D: 알려진 한계 → `thebooth-workflow/planning/01-알려진-한계.md` (새 파일, 커밋 안 함)

항목 7개. 각각 증상·발생 조건·관련 코드(파일·함수 이름)·원래 주석(f0e0f0b 기준 파일)을 적었다.

1. 이전 곡 옮기는 중 창을 닫으면 임시 파일이 남을 수 있다
2. 한 번도 저장하지 않은 새 프로젝트를 "저장 안 함"으로 떠나면 다시 열 수 없다
3. 다시 만들 때 원곡 불러오기 실패가 정렬 단계 실패로 분류된다
4. 실행 환경 재구성 직전 작업 확인에 틈이 있다(`/jobs` 최근 50개 포함)
5. 실행 환경 선택을 한 번 기록하면 자동 판정으로 되돌릴 수 없다
6. 설치 정지 안내는 참고용이다
7. 개발 실행의 첫 uv 동기화가 사이드카 시작 제한 시간을 넘을 수 있다

원래 주석에 없던 추정 문장(예: 7번의 "배포 앱은 영향 없음")은 넣지 않았다.

## 5. G: 설계 결정 이유 → `thebooth-workflow/why-tho/` (새 파일 29개, 커밋 안 함)

- 구성: `README.md`(목차) + 주제 파일 28개, 결정 126개. 각 결정은 "결정 / 이유 / 관련 코드(파일·함수 이름)" 형식이다.
- 주제 파일과 결정 수:
  - a11y-announcements 5, app-drop-during-gate 3, app-menu 3, app-open-flow 6, app-settings-folders 3
  - close-guard 8, editor-inputs 3, editor-playback 2, export-modal 2, external-url 1
  - folder-gate 7, folder-write-check 6, job-stream 3, leave-guards 9, legacy-migration 1
  - make-modal 1, make-modal-ruby-step 9, mixer-key 7, modal-layout 2, model-install 9
  - panel-separator-save 4, project-save 5, running-close-toast 2, runtime-variant 9, sidecar-lifecycle 3
  - taste-panel 11, timeline-edit 1, timeline-subtitle-parity 1
- 고른 기준:
  - f0e0f0b에서 지운 주석(`scratchpad/before.txt`, src 627개) 중 "왜"가 적힌 것만 옮겼다.
  - 동작만 설명하고 이유가 없는 주석(예: 시간 형식, Shift+클릭 묶음, 끌기 중 반복 처리)은 옮기지 않았다. 필요하면 f0e0f0b에서 볼 수 있다.
  - 이유를 내가 추정해 채우지 않았다. 원래 주석에 이유가 없는데 기록해야 하는 경우에는 그렇게 적었다. 해당 항목은 external-url의 사용자 정보 거부, timeline-subtitle-parity, app-menu의 Cmd/Ctrl+W다. app-menu의 Cmd/Ctrl+W는 leaveGuards.ts 주석의 관련 사실만 붙였다.
  - 마무리 대조에서 원문보다 풀어 쓴 이유 2곳을 원문에 맞췄다. folder-write-check의 "프로그램마다"는 원문 "허용 목록에 넣을 두 실행 파일"로 바꿨다. export-modal의 "두 곳에 겹쳐"는 원문 "중복 방지"로 바꿨다.
  - 이유가 지금 코드에 `외부 제약:` 주석으로 남아 있으면 "(외부 제약, 코드 주석)"이라고 표시했다.
- 이름 확인:
  - 두 문서의 백틱 식별자 207개를 `app/src`·`src/thebooth`에서 grep했다(-w).
  - 틀린 이름 1개를 고쳤다(`queuedSource` → `queuedSourceRef`, app-open-flow·app-drop-during-gate).
  - 남은 미검출은 커밋 해시 `f0e0f0b` 하나다.
  - 파일 경로 142개도 확인했다. 레포 밖 경로 2개만 없다(`runtime/variant-choice.json`은 런타임 파일, `../planning/01-알려진-한계.md`는 README의 상대 링크).

## 6. F: 지운 하네스 특성 설명과 지금 하네스 대조 (변경 없음, 보고만)

지금 코드와 맞지 않는 설명은 찾지 못했다.

- folderGate.test.tsx:62 "하네스는 부모 effect를 자식보다 먼저 돌린다": `settle()`이 아직 `await app.flush()`(App 하네스) 다음 `start.flush()`(StartScreen 하네스) 순서다. App·StartScreen이 서로 다른 하네스라서 T3a의 하네스 내부 effect 순서 수정과는 별개다.
- folderGate.test.tsx:63 재마운트, startFlow.test.tsx:60·folderSettings.test.tsx:169 "자식을 그리지 않는다": HookHarness는 여전히 루트 함수만 렌더하고 자식 컴포넌트를 펼치지 않는다.
- mainLifecycle.test.ts:338 "실제 시간을 흘려보낸다": 지금 333행 `await new Promise((resolve) => setTimeout(resolve, 20))` 그대로다.
- mainLifecycle.test.ts:16·19 임시 폴더: `createHarness`가 XDG_DATA_HOME·WIN_PD_OVERRIDE_LOCAL_APPDATA를 tmpdir 아래 userData로 돌리는 코드가 그대로다.

## 7. A·C·H

- A: 빈 catch의 `외부 제약:` 주석은 그대로다.
- C: 그대로 뒀다. 후속 후보:
  - `App.tsx` `holdClose` 폴링(`HELD_CLOSE_POLL_MS`). 이유는 why-tho/close-guard.md 마지막 항목에 옮겼다.
  - state→ref 비추기:
    - `EditorScreen.tsx` `invalidInputs`·`draftsRef`
    - `TastePanel.tsx` `draining`
    - `ModelRow.tsx`·`useModelInstalls.tsx` `pulling`
  - 각 ref의 이유는 why-tho의 editor-inputs·taste-panel·model-install에 있다.
- H: CLAUDE.md는 건드리지 않았다.

## 8. 막힌 점

없음. E는 위 3절대로 소스 파싱 대신 Python 실행 방식을 골랐다. 이 선택은 판단이 필요한 지점이라 함께 적어 둔다.
