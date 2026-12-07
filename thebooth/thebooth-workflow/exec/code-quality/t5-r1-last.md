# T5 r1 — 주석 정리 + 주석 금지 린트 (executor 보고)

작업 위치: `thebooth-code/app`, 브랜치 `chore/code-quality`, 기준 커밋 `f0e0f0b`. 커밋하지 않음. 변경은 `app/` 아래 115개 파일(+140 / −1281), `app/` 밖 변경 없음, 추적 안 되는 새 파일 없음(`git status`에 ` M`만).

## 1. 검증 EXIT (최종 상태에서 다시 돌림)

| 명령 | 결과 |
|---|---|
| `pnpm typecheck; echo "EXIT=$?"` | EXIT=0 |
| `pnpm lint; echo "EXIT=$?"` (eslint `--max-warnings 0` + lint-effect-wrappers) | EXIT=0 |
| `pnpm test > /tmp/claude-501/t5-test.log 2>&1; echo "EXIT=$?"` | EXIT=0 — Test Files 79 passed (79), Tests 902 passed (902), 로그에 skipped 없음 |
| `node scripts/quality-baseline.mjs --detail` | EXIT=0 — lineComments 32 (22 files), blockCommentLines 7 (6 files) |
| `pnpm build; echo "EXIT=$?"` | EXIT=0 |

`scripts/quality-baseline.mjs`는 바꾸지 않았다(`git diff --quiet` EXIT=0).

## 2. 주석 수 전/후

AST 인벤토리(typescript-eslint 파서 `comment: true`, eslint가 검사하는 197개 파일 전부):

| 영역 | 전 | 후 |
|---|---|---|
| src (줄 / 블록 / 블록 줄 수) | 288 / 339 / 701 | 32 / 7 / 7 |
| tests | 201 / 5 / 5 | 5 / 1 / 1 |
| 그 밖(scripts·설정 파일) | 8 / 0 / 0 | 5 / 0 / 0 |
| **합계(주석 개수)** | **841** | **50** |

quality-baseline(src만, `*.test` 제외):

| 지표 | 전 | 후 |
|---|---|---|
| lineComments | 288 (50 files) | 32 (22 files) |
| blockCommentLines | 701 (63 files) | 7 (6 files) |

정리 후 baseline 수(32 + 7 = 39)는 src에 남긴 외부 제약 주석 39개와 같다. 블록 7개는 모두 한 줄짜리다. JSX 주석 3개 + catch 블록 안 `/* */` 4개.

## 3. 주석 금지 린트 규칙

구현은 `app/eslint.config.js` 안의 로컬 플러그인이다. 플러그인 `policy`, 규칙 `external-constraint-only`.
- `context.sourceCode.getAllComments()`로 주석을 모두 돈다.
- 허용하는 것은 두 가지다. `comment.value.trim()`이 `외부 제약:`으로 시작하는 주석, 그리고 Line 주석 중 값이 `/^\/\s*<reference\s/`에 맞는 triple-slash 지시문.
- 나머지는 모두 `error`로 보고한다.
- 설정 객체는 `files` 없이 `{ plugins: { policy: commentPolicy }, rules: { 'policy/external-constraint-only': 'error' } }`로 넣었다. 위치는 `linterOptions` 바로 다음이다. 그래서 eslint가 검사하는 모든 파일(src·tests·scripts·설정 파일)에 적용된다. 이 규칙을 끄거나 바꾸는 override는 없다.
- 메시지 `COMMENT_MESSAGE`: "주석은 강제되지 않고 금방 낡으며, 규칙을 안 지킨 이유를 적는 통로가 된다. 코드·이름·타입·테스트로 말한다. 외부 제약(라이브러리·Electron/Chromium·OS·파일 포맷·프로토콜·라이선스)만 `// 외부 제약:`으로 남긴다. 규칙 우회의 이유를 주석으로 쓰지 않는다."
- 인라인 설정은 기존 `noInlineConfig: true` 그대로다. `// eslint-disable` 주석을 써도 규칙이 꺼지지 않는다.

### fixture 결과

임시 파일을 `src/renderer/src/__comment_fixture/`, `tests/__comment_fixture/`, `scripts/__comment_fixture/`에 만들고 파일마다 `pnpm exec eslint <파일>`을 돌렸다.

| fixture | 내용 | EXIT | 보고 규칙 |
|---|---|---|---|
| src line.ts | `// 일반 주석` | 1 | policy/external-constraint-only |
| src block.ts | `/* 일반 */` | 1 | 〃 |
| src jsdoc.ts | `/** 설명 */` | 1 | 〃 |
| src jsx.tsx | `{/* 일반 */}` | 1 | 〃 |
| src trailing.ts | 코드 뒤 `// 일반` | 1 | 〃 |
| src jsdoc-prefixed.ts | `/** 외부 제약: … */` | 1 | 〃 (내용이 `*`로 시작해 거부됨) |
| src disable.ts | `// eslint-disable-next-line …` | 1 | noInlineConfig 경고 + policy 에러 |
| tests line.test.ts | `// 일반` | 1 | 〃 |
| scripts line.mjs | `// 일반` | 1 | 〃 |
| src ok-line.ts | `// 외부 제약: …` | 0 | — |
| src ok-block.ts | `/* 외부 제약: … */` | 0 | — |
| src ok-jsx.tsx | `{/* 외부 제약: … */}` | 0 | — |
| src ok-reference.ts | `/// <reference types="node" />` | 0 | — |
| tests ok-line.test.ts | `// 외부 제약: …` | 0 | — |
| scripts ok-line.mjs | `// 외부 제약: …` | 0 | — |

fixture가 있는 상태에서 `eslint .`는 EXIT=1, 지운 뒤에는 EXIT=0이었다. 지운 뒤 `git status`에 추적 안 되는 파일은 없었다.

## 4. 남긴 주석 전부 (50개)

모든 주석은 원래 있던 주석을 한 줄로 줄이거나 외부 제약 부분만 남겨 다시 쓴 것이다. 새로 생긴 주석은 없다. 줄 번호는 최종 상태 기준이다.

분류 기호:
- OS: Windows·macOS 동작
- EL: Electron
- WEB: Chromium·웹 플랫폼 API·Node
- LIB: 외부 라이브러리·도구 계약
- A11Y: 접근성 표준·보조기술 동작

| # | 파일:줄 | 원문 | 분류 |
|---|---|---|---|
| 1 | electron.vite.config.ts:9 | 외부 제약: React Fast Refresh는 개발용 preamble을 인라인 스크립트로 넣는다. | LIB |
| 2 | eslint.config.js:85 | 외부 제약: flat config는 같은 규칙을 뒤 설정 객체가 통째로 덮는다. | LIB |
| 3 | eslint.config.js:107 | 외부 제약: react-hooks/exhaustive-deps는 배열 리터럴이 아닌 deps를 검사하지 못한다. | LIB |
| 4 | eslint.config.js:123 | 외부 제약: Windows 파일 이름에는 제어 문자(U+0000–U+001F)를 쓸 수 없다. | OS |
| 5 | scripts/lint-effect-wrappers.mjs:8 | 외부 제약: react-hooks/set-state-in-effect는 내장 useEffect류만 검사하고, 컴파일러가 분석을 포기한 함수는 조용히 0건이 되며, effect 하나에 첫 setState만 알린다. | LIB |
| 6 | src/main/appMenu.ts:4 | 외부 제약: Electron role 메뉴 항목의 기본 라벨은 영어다. | EL |
| 7 | src/main/appMenu.ts:23 | 외부 제약: macOS는 첫 메뉴를 이름과 상관없이 앱 메뉴로 보이고, role 'appMenu'는 submenu를 영어 기본값으로 채운다. | OS·EL |
| 8 | src/main/appMenu.ts:69 | 외부 제약: Electron 기본 windowMenu는 Windows에서 Ctrl+W 창 닫기(role close)를 넣어 파일 > 닫기와 겹친다. | EL |
| 9 | src/main/index.ts:274 | 외부 제약: 운영체제 열기 대화상자는 필터 밖 파일(모든 파일 보기)도 고를 수 있다. | OS |
| 10 | src/main/index.ts:319 | 외부 제약: ipcMain.handle에서 던진 오류는 메시지 문자열만 렌더러로 건너간다. | EL |
| 11 | src/main/index.ts:440 | 외부 제약: Electron은 창 제목을 문서 \<title\>로 바꾼다. | EL |
| 12 | src/main/index.ts:487 | 외부 제약: macOS open-file은 app ready 전에도 온다. | OS·EL |
| 13 | src/main/projectFile.ts:10 | 외부 제약: Windows는 파일 이름 끝의 점·공백을 지운다. | OS |
| 14 | src/main/rendererProtocol.ts:5 | 외부 제약: URL 파서는 점 경로(..)를 정규화한다. | WEB |
| 15 | src/main/runtime.ts:13 | 외부 제약: Windows는 프로세스 종료 직후에도 파일 핸들·백신 검사로 잠시 EBUSY·EPERM을 낸다. | OS |
| 16 | src/main/runtimeConfig.ts:40 | 외부 제약: nvidia-smi는 드라이버 621부터 머리글을 "CUDA Version" 대신 "CUDA UMD Version"으로 표기한다. | LIB |
| 17 | src/main/runtimeConfig.ts:77 | 외부 제약: 아래 세 값은 동봉 uv 0.13.7의 기본값이다. | LIB |
| 18 | src/main/runtimeConfig.ts:87 | 외부 제약: uv는 버전이 같은 로컬 패키지를 소스가 바뀌어도 다시 빌드하지 않는다. | LIB |
| 19 | src/main/runtimeProgress.ts:40 | 외부 제약: 일부 Windows 파일시스템은 장치 번호를 0으로 반환한다. | OS |
| 20 | src/main/sidecarUtils.ts:21 | 외부 제약: Node URL은 사용자 정의 스킴의 origin을 null로 계산한다. | WEB |
| 21 | src/main/writeProbe.ts:29 | 외부 제약: Windows 랜섬웨어 방지(제어된 폴더 액세스)는 막은 폴더 만들기를 ENOENT로 돌려준다. | OS |
| 22 | src/shared/writeAccess.ts:18 | 외부 제약: Windows 랜섬웨어 방지(제어된 폴더 액세스)는 막은 파일 만들기를 ENOENT로 돌려준다. | OS |
| 23 | src/renderer/src/components/checkboxStyles.ts:1 | 외부 제약: @thewrong/ui Checkbox에는 비활성 모양(흐림)이 없다. | LIB |
| 24 | src/renderer/src/features/editor/MakeModal.tsx:210 (JSX) | 외부 제약: 스크린 리더는 새로 생긴 live region을 읽지 않을 수 있다. | A11Y |
| 25 | src/renderer/src/features/editor/TastePanel.tsx:178 | 외부 제약: Chromium은 재생 중 연결이 깨지면 pause 없이 paused=false인 채 error만 낸다. | WEB |
| 26 | src/renderer/src/features/editor/TastePanel.tsx:274 | 외부 제약: 오류로 멈춘 미디어 요소는 load()로 다시 읽어야 재생된다. | WEB |
| 27 | src/renderer/src/features/editor/TastePanel.tsx:379 (JSX) | 외부 제약: 스크린 리더는 새로 생긴 live region을 읽지 않을 수 있다. | A11Y |
| 28 | src/renderer/src/features/editor/Timeline.tsx:190 | 외부 제약: 브라우저가 포인터 캡처를 놓기 전에 해제할 수 있다. | WEB |
| 29 | src/renderer/src/features/editor/mixerEngine.ts:113 (catch 안) | 외부 제약: AudioBufferSourceNode.stop()은 시작하지 않은 소스에 InvalidStateError를 던진다. | WEB |
| 30 | src/renderer/src/features/editor/mixerEngine.ts:132 (catch 안) | 〃 | WEB |
| 31 | src/renderer/src/features/editor/panelLayout.ts:67 (catch 안) | 외부 제약: localStorage는 차단·용량 초과면 예외를 던진다. | WEB |
| 32 | src/renderer/src/features/editor/tasteEngine.ts:5 | 외부 제약: Web Audio 램프는 새 소스가 시작된 뒤에도 덜 내려가 있어 첫 샘플이 클리핑된다. | WEB |
| 33 | src/renderer/src/features/editor/tasteEngine.ts:67 (catch 안) | 외부 제약: AudioBufferSourceNode.stop()은 시작하지 않은 소스에 InvalidStateError를 던진다. | WEB |
| 34 | src/renderer/src/features/prepare/ModelRow.tsx:116 | 외부 제약: 스크린 리더는 문구와 함께 새로 마운트된 live region을 읽지 않을 수 있다. | A11Y |
| 35 | src/renderer/src/features/prepare/modelDisplay.ts:31 | 외부 제약: FCPE 가중치는 torchfcpe pip 패키지에 동봉돼 manifest에 없다(43MB). | LIB |
| 36 | src/renderer/src/features/prepare/useModelInstalls.tsx:59 | 외부 제약: 스크린 리더는 live region에 같은 문구를 다시 넣으면 읽지 않는다. | A11Y |
| 37 | src/renderer/src/features/songs/ExportForm.tsx:13 | 외부 제약: @thewrong/ui Select는 빈 값을 '선택 안 함'으로 다룬다. | LIB |
| 38 | src/renderer/src/features/songs/LyricsEditor.tsx:15 | 외부 제약: @thewrong/ui Tooltip은 ReactNode 내용을 여러 줄(최대 20rem)로 그린다. | LIB |
| 39 | src/renderer/src/features/songs/LyricsEditor.tsx:177 (JSX) | 외부 제약: @thewrong/ui Tooltip의 aria-describedby는 바깥 wrapper에 붙어 포커스 요소에서 읽히지 않는다. | LIB·A11Y |
| 40 | src/renderer/src/features/songs/RubyHowTo.tsx:8 | 외부 제약: WCAG 2.2.2는 5초 넘게 움직이는 콘텐츠에 멈춤 수단을 요구한다. | A11Y |
| 41 | src/renderer/src/features/songs/RubyHowTo.tsx:15 | 외부 제약: Tailwind는 소스에 통째로 적힌 클래스 이름만 찾는다. | LIB |
| 42 | src/renderer/src/features/songs/RubyHowTo.tsx:25 | 외부 제약: CSS 애니메이션은 display:none을 거쳐 다시 보이면 처음부터 다시 돈다. | WEB |
| 43 | src/renderer/src/hooks/useJobs.ts:42 | 외부 제약: useSyncExternalStore는 getSnapshot이 같은 객체를 돌려줘야 다시 그리기를 멈춘다. | LIB |
| 44 | src/renderer/src/lib/jobStream.ts:65 | 외부 제약: EventSource는 네트워크 단절이면 스스로 다시 연결하고, HTTP 오류면 CLOSED로 멈춘다. | WEB |
| 45 | tests/lyricsEditorLifecycle.test.tsx:312 | 외부 제약: 스크린 리더는 마침표 없는 목록 항목을 붙여 읽는다. | A11Y |
| 46 | tests/lyricsEditorLifecycle.test.tsx:463 | 외부 제약: WCAG 2.5.8은 조작 대상 최소 24×24px를 요구한다. | A11Y |
| 47 | tests/mixer.test.tsx:666 | 외부 제약: HTMLMediaElement.play() 약속은 끝나기 전에 pause하면 AbortError로 거부된다. | WEB |
| 48 | tests/runtime.integration.test.ts:62 (catch 안) | 외부 제약: process.kill은 이미 끝난 프로세스에 ESRCH를 던진다. | WEB(Node) |
| 49 | tests/tastePanel.test.tsx:476 | 외부 제약: Chromium은 재생 중 연결이 깨지면 pause 이벤트 없이 paused=false인 채 error(code 2)만 낸다. | WEB |
| 50 | tests/uiRender.test.ts:118 | 외부 제약: React StrictMode는 개발 모드 첫 마운트에서 effect를 마운트→정리→마운트로 두 번 돈다. | LIB |

### 원래 주석에서 문구가 크게 바뀐 것 (사실관계 확인용)

- **#29·#30·#33** 원래 문구는 `already stopped` / `이미 멈춤`이었다. 지금은 Web Audio 명세의 조건(start 전 stop → InvalidStateError)으로 적었다.
  - 코드를 보면 소스를 목록·필드에 먼저 등록한 뒤 `start()`를 부른다. `mixerEngine.ts:96–97·185·204`, `tasteEngine.ts:101–102`.
  - 그래서 `start()`가 던지면 시작하지 않은 소스가 남는 경로가 있다.
  - 두 번째 `stop()`이 현재 Chromium에서 던지는지는 재지 않았다.
- **#48** 원래 문구는 `이미 종료됐다.`였다. Node `process.kill`의 ESRCH 계약으로 바꿔 적었다.
- **#3** 원래 문구는 "호출부가 넘긴 deps를 그대로 useEffect에 전달하는 래퍼라 래퍼 안에서는 정적 검사를 하지 않는다(…)"였다. 그 override가 필요한 도구 제약으로 바꿔 적었다.
- **#23** 원래 문구는 "0.5.0 Checkbox는 …"이었다. 버전 표기를 뺐다. 현재 설치된 @thewrong/ui 0.7.0 dist에서 비활성 모양이 없는 것을 확인했다.

## 5. 코드로 옮긴 것 (이전 주석 → 새 이름·상수·테스트)

런타임 값(IPC 채널 문자열, JSON·저장 포맷 키)은 바꾸지 않았다. 아래 이름은 모두 메모리 안 상태, prop, 지역 변수, 테스트 식별자다.

| 이전 주석 (원래 위치) | 코드로 옮긴 결과 |
|---|---|
| runningCloseToast.ts:14 "지금 떠 있는 경고 토스트의 주인. 다른 호출부의 토스트를 닫지 않게 구분한다." | 모듈 변수 `current` → `activeToastOwner` |
| RubyPreview.tsx:5-9 "사용자가 한 번 고친 묶음(edited)은 긋지 않는다" | prop `edited` → `editedGroups`. LyricsEditor 상태 `edited`/`setEdited` → `editedGroups`/`setEditedGroups`. 테스트 uiMigration.test.tsx·lyricsEditorLifecycle.test.tsx(`item.props.editedGroups`)도 함께 바꿈 |
| tastePlayer.ts:30 "받은 버퍼의 배율(key별)…" | 상태 필드 `loaded` → `loadedGains`. 이벤트 타입 문자열 `'loaded'`는 그대로 둠 |
| tastePlayer.ts:34 "마지막으로 시작한 key와 그때 쓴 감쇠…" | 상태 필드 `last` → `lastStart`. tests/tastePlayer.test.ts도 함께 바꿈 |
| panelLayout.ts:13 "모니터 최소 높이 160px + 모니터 칸 위아래 여백(p-2) 16px." | `MONITOR_MIN_HEIGHT = 160`, `MONITOR_CELL_PADDING = 16`, `MONITOR_RESERVE = MONITOR_MIN_HEIGHT + MONITOR_CELL_PADDING` (값 176 그대로) |
| panelLayout.ts:37 "`monitorFits`와 같은 기준(나머지 높이 + 176)" | EditorScreen.tsx `+ 176` 리터럴 → `+ MONITOR_RESERVE` (import 추가) |
| PanelSeparator.tsx:65 "손떨림(3px 미만)은 끌기로 보지 않는다." | `const DRAG_THRESHOLD_PX = 3`, `>= 3` → `>= DRAG_THRESHOLD_PX` |
| tests/uiRender.test.ts:15 "실제 Electron 창을 띄우므로 … 있을 때만 돌린다" | `supported` → `electronWindowAvailable` |
| tests/runtimeConfig.test.ts:15 "드라이버 621.24(Windows 실기)의 머리글 형식" | `umd` → `driver621Header` |
| tests/tastePanel.test.tsx:26 "Web Audio AudioParam처럼 예약된 이벤트를 시각별로 계산한다…" | `FakeParam` → `FakeAudioParam` |
| RubyHowTo.tsx:47 "세 애니메이션(MOTION)의 길이(4.8s)·반복 횟수(3)가 같아야 한다" | 길이 불변식을 지키는 테스트가 없었다. 반복 횟수는 기존 테스트가 이미 본다. tests/uiMigration.test.tsx의 기존 `it`에 단언 한 줄을 더했다: `expect(new Set(animated.map(([, classes]) => /animate-\[[a-z-]+_([\d.]+m?s)_/.exec(classes)?.[1])).size).toBe(1)`. 변이 확인: after만 `5s`로 바꾸면 EXIT=1("expected 2 to be 1", 89행), 되돌리면 EXIT=0 |

### 빈 catch 구조 변환 (동작 동일)

js recommended의 `no-empty`는 주석이 든 빈 블록을 허용한다. 정당화 주석을 지우면 `no-empty`가 걸려서 구조를 바꿨다.

- `src/main/index.ts` `assertRenderer`
  - 바꾼 것: 빈 try/catch를 지우고 `sameOrigin(url, expected)` 함수를 새로 만들었다. 함수 본문은 `try { return … === … } catch { return false }`다.
  - 기존 가드 조건 끝에 `|| !sameOrigin(frame.url, rendererUrl)`를 붙였다.
  - 오류 문구 `'허용되지 않은 화면의 요청입니다.'`는 그대로다.
- `src/main/runtime.ts` `cleanupProjectTemps`
  - 바꾼 것: `readdir(root).catch((): string[] => [])` + `Promise.allSettled(… rm(…))`.
  - 이전에는 항목마다 try/catch로 감싼 `Promise.all`이었고 바깥에도 try/catch가 있었다.
- `src/main/runtimeProgress.ts`: `let progressed: boolean; try { progressed = await this.sample() } catch { progressed = false } finally { … }`.
- `src/main/writeProbe.ts`
  - 바꾼 것: `stat(...).then((stats) => stats.size, () => 0)` + `rename(...).catch(() => undefined)`.
  - `MAX_LOG_BYTES`는 1 MiB > 0이다. 그래서 stat 실패 시 rename을 부르지 않는 것은 이전과 같다.
- `src/main/sidecar.ts`: 종료 요청 `fetch(...)`와 `killTree(...)`(async 함수)에 `.catch(() => undefined)`.
- `src/renderer/src/lib/api.ts`: `const body: unknown = await response.json().catch(() => null)`. 뒤의 타입 가드 if 두 개는 예외를 던지지 않는 형태라 그대로 밖으로 꺼냈다.
- `src/renderer/src/features/editor/TastePanel.tsx`: `await api.cancelJob(current.jobId).catch(() => undefined)`. `request`는 async 함수다.

## 6. 판단이 필요한 지점 (동작은 바꾸지 않음, 선택지)

### A. 남긴 외부 제약 주석이 `no-empty`를 통과시키는 역할도 함

해당 위치: #29·#30·#33(`source.stop()`), #31(`localStorage`), #48(`process.kill`). catch 블록 안의 주석이라 지우면 `no-empty`가 걸린다.
- (1) 그대로 둔다. 내용은 외부 API 계약이다.
- (2) 소스를 `start()` 성공 뒤에 등록하도록 순서를 바꾸고 try/catch를 없앤다. `start()`가 던질 때 남는 노드의 정리 경로가 바뀌므로 동작 검토가 필요하다.
- (3) `stop()` 세 곳을 helper 하나로 모은다(Rule of Three 충족). 다만 catch 본문 문제는 그대로 남는다.

### B. eslint.config.js의 규칙 끄기 override 옆 주석 (#3, #4)

- 지시서는 "override 옆 설명은 외부 제약이면 남긴다"이다. 그래서 도구·OS 제약 문장으로 남겼다.
- 다만 두 주석 모두 기능상 "왜 이 파일에서 규칙을 껐나"를 설명한다.
  - `react-hooks/exhaustive-deps` off: 래퍼 3개 파일.
  - `no-control-regex` off: projectFile.ts.
- 선택지:
  - (1) 그대로 둔다.
  - (2) 래퍼의 deps 전달 구조나 제어 문자 정규식을 `\p{Cc}` 같은 다른 표현으로 바꿔 override 자체를 없앨 수 있는지 따로 검토한다. no-control-regex가 `\p{Cc}`를 잡는지는 재지 않았다.

### C. 우회·구조를 정당화하던 주석을 지운 곳 (코드는 그대로)

1. `App.tsx` holdClose 폴링(`HELD_CLOSE_POLL_MS = 250`). 원래 주석은 "막힘 원인이 여러 화면의 ref에 흩어져 있어, 끝나는 지점마다 알리는 대신 대기를 남긴 동안에만 짧게 확인한다."였다.
   - (1) 그대로 둔다.
   - (2) leaveGuards의 busy 상태를 subscribe 가능한 저장소로 만들고 폴링을 구독으로 바꾼다.
2. state를 ref로 비춰 읽는 곳들. "렌더 전 최신 값을 읽으려고 ref로 둔다" 류의 주석이었다.
   - `EditorScreen.tsx` invalidInputs ref(원래 215행): settle이 blur 직후 읽는다.
   - `EditorScreen.tsx` draftsRef(원래 569행): .booth 저장 직전 blur 커밋.
   - `TastePanel.tsx` draining ref(원래 101행).
   - `ModelRow.tsx` pulling ref(원래 33행) — 빠른 두 번 클릭 막기.
   - `useModelInstalls.tsx` pulling ref(원래 66행) — 빠른 두 번 클릭 막기.
   - 선택지:
     - (1) 그대로 둔다.
     - (2) 동기 진실 소스(외부 store·reducer + 디스패치 시점 가드)로 구조를 바꾼다.

### D. 알려진 한계를 적어 두던 주석을 지운 곳

이 정보는 지금 git 이력에만 있다.
- `src/main/index.ts`(원래 84–89행): 이전 곡 옮기는 중에 "닫기"를 고르면 임시 파일(.booth-*, tmp*.tmp)·원곡 사본, 드물게 .booth가 남을 수 있다.
- `App.tsx`(원래 283–284행): 한 번도 저장하지 않은 새 프로젝트에서 "저장 안 함"을 고르면 다시 열 수 없다. "정리·복구는 4단계"라고 적혀 있었다.
- `MakeModal.tsx`(원래 108행): 다시 만들 때 앞 단계가 ready면 원곡 불러오기 실패도 정렬 단계 실패로 분류된다.
- `sidecarJobs.ts`(원래 3–8행): `/jobs`는 최근 50개만 돌려줘서 오래된 대기·실행 작업을 놓칠 수 있다. 확인과 엔진 멈춤 사이 틈도 남는다.
- `runtime.ts`(원래 138–142행)·`shared/ipc.ts`(원래 94–97행): 실행 환경 선택을 한 번 기록하면 앱 안에서 자동 판정으로 되돌릴 수 없다.
- `runtimeProgress.ts`(원래 56행): 다른 프로세스가 같은 볼륨에 쓰면 정지를 놓칠 수 있고, 안내는 참고용이다.
- 선택지:
  - (1) 하네스 문서(planning 결정 기록 / why-tho)로 옮긴다.
  - (2) 구조로 고친다.
  - (3) 기록 없이 둔다.

### E. 테스트 없는 교차 언어 불변식 (주석 삭제로 사라짐)

- `shared/writeAccess.ts` 문구 ↔ Python `src/thebooth/write_access.py` 문구 일치.
- `main/dataPaths.ts` 쓰기 실패 기록 경로 ↔ 사이드카 `paths.log_dir()`.
- `timelineLogic.ts` 계산 ↔ Python `subtitles._blocks`의 순서와 엄격한 `show > end` 비교.
- app/tests에 이 일치를 보는 테스트는 없다(grep 확인).
- 선택지:
  - (1) parity 테스트를 추가한다. 예: vitest가 Python 소스나 공용 fixture를 읽어 비교.
  - (2) 단일 소스(공용 JSON 등)로 만든다.
  - (3) 그대로 둔다.

### F. 테스트 하네스 특성을 적어 두던 주석을 지운 곳 (테스트 코드는 그대로)

- `folderGate.test.tsx:62`: 하네스가 부모 effect를 자식보다 먼저 돌린다(실제 React와 반대).
- `startFlow.test.tsx:60`: 하네스가 자식을 그리지 않는다.
- `folderSettings.test.tsx:169`: 같은 이유로 자식 컴포넌트를 펼치지 않는다.
- `mainLifecycle.test.ts:338`: 실제 시간(`setTimeout 20`)을 흘려보낸다. "마이크로태스크 몇 틱으로는 대기 누락 회귀를 잡지 못한다(변이로 확인)"고 적혀 있었다.
- 선택지:
  - (1) 그대로 둔다.
  - (2) 하네스를 실제 React 순서에 맞게 고친다(범위 밖).

### G. 제품·설계 결정의 이유를 적어 두던 주석을 지운 곳 (예시)

- `MakeModal.tsx` 루비 확인 단계 footer: 이전 버튼을 숨기는 이유. "루비 확인 건너뛰기"처럼 읽히지만 실제로는 가사 없이 만들기가 된다.
- `PanelSeparator.tsx`(원래 80·90행): 값이 그대로면 저장하지 않는다. 창에 맞춰 줄인 값이 저장값을 덮지 않게 하려는 것이다.
- `App.tsx`(원래 197–201행): 판정 중 끌어다 놓은 음원의 처리 정책.
- 필요하면 why-tho로 옮긴다. 목록 전체는 `git diff`의 삭제 줄로 확인할 수 있다.

### H. 하지 않은 것

- `태스크-분해.md:54` "`thebooth/CLAUDE.md`에 주석 정책 한 줄 추가 + reviewer 지시에 넣기"는 이번 지시서에 없다. 실행자는 CLAUDE.md를 바꾸지 않으므로 손대지 않았다.
- JSDoc 형태 `/** 외부 제약: … */`는 이 규칙에서 거부된다(내용이 `*`로 시작). 허용하려면 검사 전에 앞쪽 `*`를 벗기도록 규칙을 고쳐야 한다. 지금은 남긴 주석에 JSDoc이 없다.

## 7. 그 밖의 관측

- 주석 자동 제거 도구가 `.tsx`의 `catch { /* */ }`를 JSX 주석으로 오인해 TastePanel.tsx가 깨진 적이 있다(파싱 오류). 손으로 위 5절 형태로 고쳤다.
- 인라인 JSX 주석을 지우다 `}{` 사이에 공백이 들어간 적도 있다(MakeModal footer). JSX 공백 텍스트 노드가 생길 수 있어 `}{lyricsStep`로 되돌렸다.
- 최종 diff에 두 문제가 남지 않은 것을 확인했다.
- 임시 도구·인벤토리는 레포 밖 scratchpad에만 있다. `/private/tmp/claude-501/s/607838152618/scratchpad/before.txt`·`/private/tmp/claude-501/s/607838152618/scratchpad/after.txt`가 주석 전/후 전체 목록이다(재부팅 시 사라질 수 있음).
