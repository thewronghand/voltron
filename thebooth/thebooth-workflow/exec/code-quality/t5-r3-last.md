# T5 r3 실행 보고 (executor)

작업 위치: `thebooth-code/app` (브랜치 chore/code-quality, HEAD f0e0f0b 그대로, 커밋 없음). 하위 에이전트 없음.
런타임 값(IPC 채널 문자열, JSON·저장 포맷 키, uv 환경 값)은 바꾸지 않았다. 새로 생긴 코드 주석은 없다. lyricsEditorLifecycle.test.tsx의 주석은 있던 것의 문구만 고쳤다. CLAUDE.md는 건드리지 않았다.
parity 테스트(uv로 사이드카 모듈 실행)는 그대로 뒀다.

## 1. 검증 EXIT (최종 워킹트리, app 폴더)

| 명령 | 결과 |
|---|---|
| `pnpm typecheck` | EXIT=0 |
| `pnpm lint` | EXIT=0 |
| `pnpm test` | EXIT=0. Test Files 80 passed (80), Tests 905 passed (905). skipped·todo 없음 |
| `node scripts/quality-baseline.mjs --detail` | EXIT=0. lineComments 30 (21 files), blockCommentLines 7 (6 files). r2의 32에서 −2(tasteEngine.ts, runtimeConfig.ts 주석 삭제) |
| `pnpm build` | EXIT=0 |

- 로그: `/private/tmp/claude-501/s/607838152618/scratchpad/r3-{typecheck,lint,test,baseline,build,focus}.log`
- 코드 레포 `git status`: untracked는 r2의 `app/tests/sidecarParity.integration.test.ts` 하나다. fixture는 모두 지웠다. `git diff --quiet -- src`(Python) EXIT=0.
- `외부 제약:` 주석은 r1의 50개에서 48개가 됐다.

## 2. 항목별 결과

### 1·3. 주석 규칙: 셰뱅 건너뛰기, triple-slash 예외 좁히기 (`app/eslint.config.js`)

- `getAllComments()` 루프 첫 줄에 `if (comment.type === 'Shebang') continue`를 넣었다.
- triple-slash 예외 정규식을 상수 `TRIPLE_SLASH_DIRECTIVE = /^\/\s*<reference\s+(path|types|lib|no-default-lib)=/`로 좁혔다. 이전은 `/^\/\s*<reference\s/`였다.
- 지금 레포에 `/// <reference` 사용처는 없다(grep EXIT=1).

fixture: `scripts/__comment_fixture/`, `src/renderer/src/__comment_fixture/`에 임시 파일을 만들고 `pnpm exec eslint --format json <파일>`로 돌렸다.

| fixture | 내용 | 고치기 전 | 고친 뒤 |
|---|---|---|---|
| shebang.mjs | `#!/usr/bin/env node` + 코드 | EXIT=1 (1행 policy) | EXIT=0 |
| shebang-comment.mjs | 셰뱅 + `// 일반 주석` | EXIT=1 (1행 policy) | EXIT=1 (2행 policy만) |
| shebang-ok.mjs | 셰뱅 + `// 외부 제약: 샘플` | — | EXIT=0 |
| shebang-ts.ts | 셰뱅 + 코드 (.ts, typescript-eslint 파서) | — | EXIT=0 |
| shebang-ts-comment.ts | 셰뱅 + `// 일반 주석` (.ts) | — | EXIT=1 (2행 policy) |
| ref-junk.ts | `/// <reference 아무 말` | EXIT=0 | EXIT=1 (1행 policy) |
| ref-types.ts | `/// <reference types="node" />` | EXIT=0 | EXIT=0 |
| ref-lib.ts | `/// <reference lib="dom" />` | EXIT=0 | EXIT=0 |
| ref-nodefault.ts | `/// <reference no-default-lib="true" />` | EXIT=0 | EXIT=0 |
| ref-path.ts | `/// <reference path="./x.d.ts" />` | EXIT=1 (`@typescript-eslint/triple-slash-reference`) | EXIT=1 (같은 규칙. policy는 보고 안 함) |
| triple-plain.ts | `/// 일반 세 줄 주석` | EXIT=1 (policy) | EXIT=1 (policy) |
| line.ts / jsdoc.ts | `// 일반 주석` / `/** 설명 */` | — | EXIT=1 (policy) |
| ok-line.ts / ok-block.ts | `// 외부 제약:` / `/* 외부 제약: */` | — | EXIT=0 |

fixture가 있는 상태에서 `eslint .`는 EXIT=1이었다. fixture를 지운 뒤 `pnpm lint`는 EXIT=0이다.

### 2. tasteEngine.ts 램프 주석

- `app/src/renderer/src/features/editor/tasteEngine.ts`의 `// 외부 제약: Web Audio 램프는 …` 줄을 지웠다.
- `why-tho/taste-panel.md`의 "감쇠는 옛 소스를 멈춘 뒤 새 소스 시작 전에 확정한다" 항목의 이유를 고쳤다. "(외부 제약, 코드 주석)" 표기를 빼고 설계 이유로 다시 썼다. 램프 길이와 무음 틈은 앱이 정하는 값이고, 그래서 램프 대신 `setValueAtTime`을 골랐다는 내용이다.

### 4. runtimeConfig.ts uv 기본값 주석

- 주석을 지우고 세 값을 상수 `BUNDLED_UV_HTTP_DEFAULTS = { UV_HTTP_TIMEOUT: '30', UV_HTTP_CONNECT_TIMEOUT: '10', UV_HTTP_RETRIES: '3' } as const`로 뺐다. `runtimeEnv`의 반환 객체에서는 같은 자리(맨 끝)에 spread했다.
- 값과 키 순서는 그대로다. 사용처는 `runtimeEnv` 한 곳이다. 테스트는 값만 검사한다(`tests/runtimeConfig.test.ts` toEqual).
- uv 버전(0.13.7)은 이름에 넣지 않았다. 버전 정본은 `app/scripts/fetch-uv.mjs`의 `version`이고, README 288행이 "uv 0.13.7의 기본값으로 고정"이라고 이미 적고 있다.

### 5. lyricsEditorLifecycle.test.tsx 주석

- `// 외부 제약: 스크린 리더는 마침표 없는 목록 항목을 붙여 읽는다.`를 `// 외부 제약: aria-describedby 설명은 참조한 요소의 텍스트를 한 문자열로 이어 붙인다.`로 바꿨다.

### 6. uiMigration.test.tsx 길이 단언

- 바꾸기 전 단언: `expect(new Set(animated.map(…?.[1])).size).toBe(1)`.
- 바꾼 뒤 단언: `const durations = animated.map(…?.[1])` + `expect(durations).toEqual([expect.stringMatching(/^[\d.]+m?s$/), durations[0], durations[0]])`. 캡처한 값이 3개이고, 첫 값이 길이 형식이며, 셋이 같은지를 본다.
- 변이는 RubyHowTo.tsx `MOTION`에 적용하고 해당 `it`만 돌렸다(`scratchpad/mut_r3.py`, `mut_r3_old.py`).

| 변이 | 옛 단언 | 새 단언 |
|---|---|---|
| before·after `4.8s`→`var(--a)`, cursor→`var(--b)` | EXIT=0 (놓침 확인) | EXIT=1 |
| after `4.8s`→`5s` | — | EXIT=1 |
| cursor `4.8s`→`4.9s` | — | EXIT=1 |
| 되돌린 뒤 | — | EXIT=0, 두 파일 md5 같음 |

### 7. try/catch → promise `.catch` 등으로 바꾼 곳의 원래 이유

새 파일 `why-tho/failure-handling.md`("실패를 삼키거나 거부로 처리하는 곳")에 모았다. README 목차에 한 줄 더했다. 코드는 그대로다.

| 위치 | 원래 주석 | why-tho |
|---|---|---|
| sidecar.ts `SidecarManager.stopRun` /shutdown 요청 | "응답이 없어도 종료 대기 후 프로세스 트리를 정리한다" | 새 항목 |
| sidecar.ts `stopRun` killTree | "강제 종료에도 실패하면 실패 상태를 남기고 다음 재시작은 허용한다" | 이미 `sidecar-lifecycle.md`에 있음. 새 파일에서는 참조만 |
| runtime.ts `cleanupProjectTemps` | "정리에 실패해도 동기화한다" | 새 항목 |
| writeProbe.ts `logWriteFailure` | "기록 실패는 무시한다", "없으면 새로 만든다" | 새 항목 |
| TastePanel.tsx `cancel`(cancelJob) | "이미 끝난 작업이면 종료 이벤트가 온다" | 새 항목 |
| api.ts `createApi`(`responseFor`) | "형식이 다른 오류 응답은 기본 안내로 표시한다" | 새 항목 |
| index.ts `assertRenderer`/`sameOrigin` (지시서 목록 밖) | "출처를 확인할 수 없으면 요청을 거부한다" | 새 항목. promise가 아니라 함수로 뺀 try/catch지만 같은 부류라 넣었다 |
| runtimeProgress.ts `RuntimeStallDetector` (지시서 목록 밖) | "관찰 실패는 설치 실패가 아니다" | 이미 `sidecar-lifecycle.md`에 있음. 참조만 |

- 원래 주석에 결정만 있고 이유가 없는 항목은 그렇다고 적었다. 해당 항목은 /shutdown, .project-* 정리, 기록 실패, 오류 응답, 출처 확인이다.
- `api.ts`는 r1 전후 모두 본문 기본값이 null이라(`let body: unknown = null` → `.catch(() => null)`) 동작이 같은 것을 다시 확인했다.

### 8. 문서 정정

- `planning/01-알려진-한계.md` 6번 증상의 따옴표 문구를 실제 UI 문구로 바꿨다: 실행 환경 준비 화면의 "몇 분째 진행 신호가 없습니다…". 관련 코드에 `RuntimePanel.tsx`(안내 문구)를 더했다.
- `why-tho/mixer-key.md` "디코드 직전에 전달 객체의 원본 참조를 비운다"의 결정 문장을 제목과 맞췄다: "`decodeAudioData` 호출 전에 전달 객체(PlaybackData)의 data를 빈 버퍼로 바꾼다. 원본을 잡은 지역 참조는 호출이 끝나면 비운다." 코드(`MixerEngine.decode`)와 대조했다.

## 3. 문서 이름 확인

- planning/01과 why-tho 전체에서 백틱 식별자 219개를 `app/src`·`src/thebooth`에서 grep했다(-w). 미검출은 커밋 해시 `f0e0f0b` 하나다.
- 파일 경로 147개는 모두 있다.
- why-tho README 목차와 실제 파일 29개가 일치한다.

## 4. 바뀐 파일 (r3)

- 코드 레포:
  - `app/eslint.config.js`
  - `app/src/renderer/src/features/editor/tasteEngine.ts`
  - `app/src/main/runtimeConfig.ts`
  - `app/tests/lyricsEditorLifecycle.test.tsx`
  - `app/tests/uiMigration.test.tsx`
- 하네스(커밋 안 함):
  - `thebooth-workflow/why-tho/taste-panel.md`
  - `thebooth-workflow/why-tho/mixer-key.md`
  - `thebooth-workflow/why-tho/failure-handling.md`(새 파일)
  - `thebooth-workflow/why-tho/README.md`
  - `thebooth-workflow/planning/01-알려진-한계.md`

## 5. 막힌 점

없음.
