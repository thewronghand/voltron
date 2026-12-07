# T5 r4 실행 보고 (executor)

작업 위치: `thebooth-code/app` (브랜치 chore/code-quality, HEAD f0e0f0b 그대로, 커밋 없음). 하위 에이전트 없음.
런타임 값(IPC 채널 문자열, JSON·저장 포맷 키, uv 환경 값·인자)은 바꾸지 않았다. 새 코드 주석은 없고, 있던 주석 한 줄(runtimeConfig.ts `syncArgs`)의 문구만 고쳤다. CLAUDE.md는 건드리지 않았다.

## 1. 검증 EXIT (최종 워킹트리, app 폴더)

| 명령 | 결과 |
|---|---|
| `pnpm typecheck` | EXIT=0 |
| `pnpm lint` | EXIT=0 |
| `pnpm test` | EXIT=0. Test Files 80 passed (80), Tests 905 passed (905) |
| `node scripts/quality-baseline.mjs --detail` | EXIT=0. lineComments 30 (21 files), blockCommentLines 7 (6 files). r3과 같다 |
| `pnpm build` | EXIT=0 |

- 로그: `/private/tmp/claude-501/s/607838152618/scratchpad/t5r4-{typecheck,lint,test,baseline,build}.log`
- 코드 레포 `git status`: untracked는 `app/tests/sidecarParity.integration.test.ts` 하나다. fixture는 모두 지웠다. `git diff --quiet -- src tests pyproject.toml uv.lock`(Python 쪽) EXIT=0.
- `외부 제약:` 주석: `app/src app/scripts app/tests app/electron.vite.config.ts app/eslint.config.js`에서 `외부 제약:` grep 49줄. 이 중 2줄은 eslint.config.js의 상수 정의(`COMMENT_MESSAGE`, `EXTERNAL_CONSTRAINT`)라서 주석은 47개다. 리뷰 2회차가 센 47개와 같다. r4에서 이 주석을 더하거나 지우지 않았다. r3 보고의 "48개"는 상수 한 줄을 함께 센 것으로 보인다(이번에 다시 센 결과만 확실하다).

## 2. 항목별 결과

### 1·2. 주석 규칙: triple-slash 예외 삭제, 셰뱅 예외 좁히기 (`app/eslint.config.js`)

- `TRIPLE_SLASH_DIRECTIVE` 상수와 `tripleSlash` 분기를 지웠다. 이제 triple-slash 주석도 다른 주석처럼 `외부 제약:`로 시작하지 않으면 걸린다.
- 셰뱅 건너뛰기 조건을 `comment.type === 'Shebang' && ENV_SHEBANG.test(comment.value)`로 좁혔다. `ENV_SHEBANG = /^\/usr\/bin\/env [\w.-]+$/`. 셰뱅 주석의 `value`는 `#!` 뒤 문자열이다.
- 루프 본문:
  ```js
  if (comment.type === 'Shebang' && ENV_SHEBANG.test(comment.value)) continue
  if (!comment.value.trim().startsWith(EXTERNAL_CONSTRAINT)) context.report({ loc: comment.loc, messageId: 'comment' })
  ```
- app 소스(node_modules·out·dist·build 제외)에서 셰뱅(`^#!`)과 `<reference`를 grep했다. 둘 다 EXIT=1(0건)이다. 지금 코드에는 이 변경에 걸리는 파일이 없다.

fixture: `app/scripts/fx-r4/`에 임시 파일을 만들고 `pnpm exec eslint --format json <파일>`로 하나씩 돌렸다. 확인한 뒤 폴더를 지웠다.

| fixture | 내용 | 결과 |
|---|---|---|
| shebang-ok.mjs | `#!/usr/bin/env node` + 코드 | EXIT=0 |
| shebang-words.mjs | `#!/usr/bin/env node 이유 설명` + 코드 | EXIT=1 (1행 policy/external-constraint-only) |
| shebang-then-plain.mjs | `#!/usr/bin/env node` + `// 일반` | EXIT=1 (2행 policy) |
| shebang-flag.mjs | `#!/usr/bin/env -S node --flag` | EXIT=1 (1행 policy) |
| shebang-sh.mjs | `#!/bin/sh` | EXIT=1 (1행 policy) |
| shebang-ok.ts | `#!/usr/bin/env node` + 코드 (.ts) | EXIT=0 |
| shebang-words.ts | `#!/usr/bin/env node 이유 설명` (.ts) | EXIT=1 (1행 policy) |
| ref-types.ts | `/// <reference types="node" />` | EXIT=1 (1행 policy). r3에서는 EXIT=0이었다 |
| ref-junk.ts | `/// <reference types="node" /> 아무 말` | EXIT=1 (1행 policy) |
| ext.mjs | `// 외부 제약: 테스트` | EXIT=0 |
| plain.mjs | `// 일반 주석` | EXIT=1 (1행 policy) |

린트 규칙 동작 변화 (before → after):
- `#!/usr/bin/env` 뒤에 실행기 이름 하나가 아닌 셰뱅은 r3에서 통과했고 이제 걸린다. 예: `#!/bin/sh`, `#!/usr/bin/env -S node --flag`, `#!/usr/bin/env node 이유 설명`.
- 정상 형식의 triple-slash 지시문(`/// <reference types="node" />`)도 r3에서 통과했고 이제 걸린다.
- 지금 레포에는 둘 다 0건이라 린트 결과는 바뀌지 않는다.

### 3. runtimeConfig.ts `syncArgs` uv 주석 사실 정정

주석 한 줄만 바꿨다.

before:
```ts
// 외부 제약: uv는 버전이 같은 로컬 패키지를 소스가 바뀌어도 다시 빌드하지 않는다.
```

after:
```ts
// 외부 제약: uv는 로컬 패키지를 버전이 아니라 cache-keys(기본값에 pyproject.toml 포함) 변경으로 다시 빌드하므로, 소스(.py)만 바뀌면 다시 빌드하지 않는다.
```

근거는 아래에 관측한 것만 적는다.

**실험.**
- 조건:
  - scratch 프로젝트 `/private/tmp/claude-501/s/607838152618/scratchpad/uvexp/pkg2`를 썼다(hatchling 백엔드, `version = "0.1.0"`, `[tool.uv] cache-keys` 설정 없음).
  - 플래그는 `--no-editable --offline --no-build-isolation --inexact`, uv 캐시는 기본 `~/.cache/uv`다. 앱 캐시 `~/Library/Caches/thebooth/uv`는 쓰지 않았다.
  - 각 단계 뒤 설치된 `site-packages/demo/__init__.py`를 읽었다.
- 결과:

  | 단계 | 동봉 uv 0.13.7 (`app/build/uv/macos-arm64/uv`, "uv 0.13.7 (316c827e0 2026-11-03 aarch64-apple-darwin)") | 시스템 uv 0.9.28 (Homebrew, 같은 절차, `uvexp/pkg`) |
  |---|---|---|
  | 1. 처음 sync | EXIT=0, Built demo, 설치값 `VALUE = 1` | 설치값 1 |
  | 2. `src/demo/__init__.py`만 `VALUE = 2`로 바꾸고 sync | EXIT=0, "Checked 1 package", 설치값 **1**(다시 빌드 안 함) | "Audited 1 package", 설치값 **1** |
  | 3. `--reinstall-package demo`로 sync | EXIT=0, "~ demo==0.1.0", 설치값 2 | 설치값 2 |
  | 4. src를 `VALUE = 3`으로 바꾸고 pyproject.toml 끝에 주석 한 줄을 붙여 sync(버전 0.1.0 그대로) | EXIT=0, "~ demo==0.1.0", 설치값 **3**(다시 빌드) | "~ demo==0.1.0", 설치값 **3** |

  - 로그: `/private/tmp/claude-501/s/607838152618/scratchpad/uvexp/`의 `t1.log`~`t4.log`(0.13.7)와 `s1.log`~`s4.log`(0.9.28).

**도움말·바이너리.**
- `uv help sync`(0.13.7)에서 `--reinstall-package`의 설명은 "Reinstall a specific package, regardless of whether it's already installed. Implies `--refresh-package`"다.
- 0.13.7 바이너리 문자열에는 다음이 있다:
  - 설정 이름 `cache-keys`
  - `uv init` 템플릿의 `cache-keys = [{ file = "pyproject.toml" }, ...]`
  - 오류 문구 "Failed to parse glob patterns for `cache-keys`"
- 기본 cache-keys 목록 자체는 도움말에서 찾지 못했다. setup.py·setup.cfg가 기본에 들어가는지는 확인하지 못했다. 그래서 주석에는 단계 4로 확인한 pyproject.toml만 적었다.

**thebooth 설정.**
- `thebooth-code/pyproject.toml`의 `[tool.uv]`에는 `cache-keys`가 없다(grep). 기본값이 적용된다.

**관측 범위.**
- 확인한 것: 소스 .py만 바뀌면 다시 빌드하지 않는다. 같은 버전이어도 pyproject.toml이 바뀌면 다시 빌드한다. `--reinstall-package`는 다시 빌드한다. 동봉 0.13.7과 0.9.28이 같은 결과를 냈다.
- 확인하지 못한 것: 기본 cache-keys의 나머지 항목. 버전만 동적으로 바뀌는 경우(예: hatch 동적 버전).

### 4. uv 실행 환경 문서 (why-tho)

- 새 파일 `thebooth-workflow/why-tho/uv-runtime-env.md`를 만들었다. 항목은 두 개다.
  - "상위 환경의 HTTP_TIMEOUT도 거른다"
  - "UV_HTTP 값 세 개를 고정한다"
- 원래 주석(`f0e0f0b` runtimeConfig.ts)을 따옴표로 그대로 옮겼다.
  - "이 환경은 사이드카 Python에도 전달되므로 HTTP_TIMEOUT도 함께 차단된다."
  - "동봉 uv 0.13.7의 기본값을 고정한다. 정지 자체의 재발을 막는 별도 설정은 아니다."
- 결정 줄에는 코드에 보이는 사실만 적었다: 거르는 변수 목록, 세 값. 두 번째 항목에는 "고정하는 이유는 적혀 있지 않았다"를 덧붙였다.
- 관련 코드:
  - `runtimeConfig.ts` `runtimeEnv`, `BUNDLED_UV_HTTP_DEFAULTS`
  - `runtime.ts` `RuntimeManager` 생성자(`this.env`). 식별자가 있는지 grep으로 확인했다.
- `why-tho/README.md` 표의 sidecar-lifecycle 다음 줄에 `uv-runtime-env.md`를 넣었다.
- README 링크 목록과 실제 파일 목록(README 제외 30개)을 diff했다. EXIT=0이다.
- `f0e0f0b` syncArgs의 원래 주석("앱 소스만 바뀐 경우에도 같은 버전의 로컬 wheel을 반드시 다시 만든다.")은 옮기지 않았다. 지시 범위가 두 가지였고, 같은 내용이 코드의 `--reinstall-package`와 항목 3의 `외부 제약:` 주석에 남아 있다.

### 5. panelLayout.ts 저장 실패 (why-tho)

- 주제 문서 `why-tho/panel-separator-save.md` 끝에 "저장소를 쓸 수 없으면 이번 실행에서만 유지한다" 항목을 넣었다.
  - 결정: 저장소(localStorage)에 쓰다 예외가 나면 저장하지 않고 넘어간다.
  - 이유: 원래 주석은 결정만 적었다고 쓰고, 원문을 인용했다. 예외가 나는 조건은 코드의 `외부 제약:` 주석(`localStorage는 차단·용량 초과면 예외를 던진다.`)에 있다고 적었다.
  - 관련 코드: `panelLayout.ts` `writeLayout`.
- failure-handling.md는 건드리지 않았다. 그 문서의 범위는 "주석 달린 try/catch를 .catch·작은 함수로 바꾸며 지운 주석"이고, writeLayout의 try/catch는 그대로 남아 있다.

## 3. 바뀐 파일 (r4)

- 코드 레포:
  - `app/eslint.config.js`
  - `app/src/main/runtimeConfig.ts` (주석 한 줄)
- 하네스:
  - `thebooth-workflow/why-tho/uv-runtime-env.md` (새 파일)
  - `thebooth-workflow/why-tho/README.md`
  - `thebooth-workflow/why-tho/panel-separator-save.md`
  - 이 보고서

---

## 4. 리뷰 3회차 후속 (LOW 마무리)

### 검증 EXIT (app 폴더, 최종 워킹트리)

| 명령 | 결과 |
|---|---|
| `pnpm typecheck` | EXIT=0 |
| `pnpm lint` | EXIT=0 |
| `pnpm test` | EXIT=0. Test Files 80 passed (80), Tests 905 passed (905) |

- 로그: `/private/tmp/claude-501/s/607838152618/scratchpad/t5r4b-{typecheck,lint,test}.log`
- `git status`의 untracked는 여전히 `app/tests/sidecarParity.integration.test.ts` 하나다.
- 비교용 임시 설정 `app/eslint.zzold.config.js`는 지웠다.

### 1. 셰뱅은 `#!/usr/bin/env node`만 허용 (`app/eslint.config.js`)

- 상수 이름과 값을 `NODE_SHEBANG = /^\/usr\/bin\/env node$/`로 바꿨다(이전 `ENV_SHEBANG`).
- 루프 본문은 이렇다:
  ```js
  const allowed = comment.type === 'Shebang' ? NODE_SHEBANG.test(comment.value) : comment.value.trim().startsWith(EXTERNAL_CONSTRAINT)
  if (!allowed) context.report({ loc: comment.loc, messageId: 'comment' })
  ```
- 셰뱅은 `NODE_SHEBANG`으로만 판정한다. `외부 제약:` 검사로 넘어가지 않는다.

stdin fixture(`printf … | pnpm exec eslint --stdin --stdin-filename <이름>`). "이전" 열은 r4 첫 회 설정을 임시 파일로 되살려 `-c`로 돌린 결과다.

| 입력 | 이름 | 이전(r4 첫 회) | 지금 |
|---|---|---|---|
| `#!/usr/bin/env node` | scripts/fx.mjs | — | EXIT=0 |
| `#!/usr/bin/env python3` | scripts/fx.mjs | EXIT=0 | EXIT=1 (1행 policy) |
| `#!/usr/bin/env -i` | scripts/fx.mjs | — | EXIT=1 (1행 policy) |
| `#!외부 제약: x` | scripts/fx.mjs | EXIT=0 | EXIT=1 (1행 policy) |
| `#! 외부 제약: x` | scripts/fx.mjs | EXIT=0 | EXIT=1 (1행 policy) |
| `#!/usr/bin/env node 이유` | scripts/fx.mjs | — | EXIT=1 (1행 policy) |
| `#!/usr/bin/env node` + `// 일반` | scripts/fx.mjs | — | EXIT=1 (2행 policy) |
| `#!/usr/bin/env node` | src/main/fx.ts | — | EXIT=0 |
| `#!외부 제약: x` | src/main/fx.ts | — | EXIT=1 (1행 policy) |
| `// 외부 제약: x` | scripts/fx.mjs | — | EXIT=0 |
| `// 일반` | scripts/fx.mjs | — | EXIT=1 (1행 policy) |

린트 동작 변화 (before → after):
- `#!/usr/bin/env node`가 아닌 셰뱅은 모두 걸린다. `#!/usr/bin/env python3` 같은 다른 실행기 이름은 r4 첫 회에서 통과했다. `외부 제약:`으로 시작하는 셰뱅 내용은 r4 첫 회 전에도 통과했다.
- 지금 app 소스의 셰뱅은 0건이다.

### 2. `.jsx`를 린트 대상에 넣음

- `files: ['**/*.{ts,tsx,js,mjs}']`(전역 globals 묶음)를 `['**/*.{ts,tsx,js,jsx,mjs}']`로 바꿨다.
- 이전 설정에서는 `.jsx`가 어떤 `files` 패턴에도 없었다. `--stdin-filename src/renderer/src/fx.jsx`가 "File ignored because no matching configuration"으로 무시됐다(EXIT=0, 검사 없음).
- 지금은 검사된다:
  - `// 일반` + JSX → EXIT=1 (1행 policy)
  - `// 외부 제약: x` + JSX → EXIT=0, 파싱 오류 없음
- 레포의 `.jsx` 파일은 0개이고(`find`, node_modules 제외), `pnpm lint`는 EXIT=0이다.
- 렌더러 전용 규칙 묶음(`RENDERER_FILES` 등)은 `{ts,tsx}`만 대상이다. 그대로 뒀다.

### 3. panel-separator-save.md 저장 실패 항목

- 원문 인용은 두고, 다음 한 줄을 덧붙였다: "실제 동작: 편집기 화면이 열려 있는 동안만 유지된다. 다른 곡을 열면 편집기가 다시 마운트되어 저장소의 예전 값을 읽는다."
- 코드로 확인한 근거:
  - `EditorScreen.tsx`는 `readLayout`을 `useState` 초기값에서만 부른다.
  - `App.tsx`의 `EditorContainer` `key`는 `${songId}:${editorNonce}`다.

### 4. uv-runtime-env.md 관련 코드

- 첫 항목 관련 코드에 다음을 더했다:
  - `runtimeConfig.ts` `packagedSidecarLaunch`
  - `app/src/main/index.ts` `startRuntime`(`packagedSidecarLaunch(manager.paths, manager.env)`)
- 호출 위치는 grep으로 확인했다. `index.ts`에서 `packagedSidecarLaunch`를 부르는 곳은 이 한 곳이다.
