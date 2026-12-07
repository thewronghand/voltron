# t1-r1 보고 — 프로세스 경계 잠그기

브랜치 chore/code-quality, 커밋하지 않음. `scripts/quality-baseline.mjs`는 수정하지 않음(untracked 상태 그대로).

## 변경 파일

- `app/eslint.config.js` — 디렉터리별 `no-restricted-imports`(regex 패턴) 4블록 + renderer `no-restricted-syntax` 1블록, 메시지 상수 6개.
- `app/src/renderer/src/lib/bridge.ts` (신규) — `export const bridge = (): TheboothApi => window.thebooth`
- renderer 18개 파일: `window.thebooth` → `bridge()` 순수 치환 + `import { bridge } from '@/lib/bridge'` 한 줄 추가(마지막 import 뒤).
  App.tsx, features/editor/{EditorContainer,EditorScreen}.tsx, features/prepare/{ModelRow,RuntimePanel,RuntimeSetting}.tsx, features/songs/{AlignmentNotice,ExportForm,ExportModal,SongJobProgress}.tsx, features/start/{FolderSettings,StartScreen,useProjectOpen}.tsx, hooks/useProjectCommands.ts, lib/{folderCheck,projectFile}.ts, lib/{runtimeContext,sidecarContext}.tsx
- 테스트 수정: 없음.

## 판단 사항

1. **브리지 형태 = 호출 시점에 읽는 함수** `bridge()`. 모듈 로드 시 값을 잡으면 import 후 `vi.stubGlobal`/`Object.assign(window, …)`로 갈아끼우는 테스트가 깨진다. Proxy 객체(`bridge.openFolder()`)도 가능하지만 KISS 쪽으로 함수를 택함. `bridge().platform` 같은 값 필드도 호출 시점에 읽혀 기존 의미와 같다. `RuntimePanel`의 `cancelAndRetryRuntime(window.thebooth, …)`(멤버 접근 없이 객체 전달)도 `bridge()`로 치환.
2. **import 경로는 전부 `@/lib/bridge`** — lib 폴더 안 파일도 기존 관례(folderCheck.ts가 `@/lib/api` 사용)에 맞춤.
3. **`env.d.ts`의 `Window.thebooth` 전역 선언은 유지** — bridge.ts와 테스트 stub이 타입으로 쓴다.
4. **Node 내장 목록은 `node:module`의 `builtinModules`로 생성**(밑줄 시작 내부 모듈 제외). 맨 이름과 하위 경로(`fs/promises`)를 함께 막는다. 손으로 쓴 목록보다 빠짐이 없음.
5. **패턴은 `regex` 사용** — 별칭과 상대경로를 한 식으로 잡기 위함.
   - main: `^(@main/|(\.\./)+main(/|$))`, preload: `^(\.\./)+preload(/|$)`, renderer: `^(@/|(\.\./)+renderer(/|$))`
   - `@/`는 tsconfig상 renderer(`src/renderer/src/*`) 별칭이라 main·preload·shared에서는 renderer import로 간주해 막는다.
   - 상대경로는 `../`로 시작해 `main`/`preload`/`renderer` 디렉터리에 닿는 경우만 잡는다. 같은 폴더 `./main`(존재하지 않음)은 대상 아님.
6. **`window.thebooth` 금지 셀렉터** `MemberExpression[object.name='window'][property.name='thebooth']`, `ignores: ['src/renderer/src/lib/bridge.ts']`. `globalThis.thebooth`·구조분해(`const { thebooth } = window`)는 이번 범위에서 막지 않음(현재 코드에 사용처 없음).
7. **renderer 메시지의 근거** — main/index.ts의 BrowserWindow가 `sandbox: true`, `nodeIntegration: false`, `contextIsolation: true`인 것을 확인하고 문구에 반영.
8. 규칙 대상 glob은 `src/renderer/**/*.{ts,tsx}`, `src/main/**/*.ts`, `src/preload/**/*.ts`, `src/shared/**/*.ts`. `tests/`는 대상 아님.

## 규칙 확인 결과 (에러 메시지 원문)

(A) 기존 파일에 임시 삽입 후 `npx eslint …` → EXIT=1, 5 errors. 이후 백업본으로 복원.
- renderer `lib/projectFile.ts`에 `import 'node:fs'`, `export const probePlatform = window.thebooth.platform`
- main `appSettings.ts`에 `import '../renderer/src/lib/api'`, `import '@/lib/projectFile'`
- shared `ipc.ts`에 `import 'electron'`

```
src/main/appSettings.ts
  42:1  error  '../renderer/src/lib/api' import is restricted from being used by a pattern. main·preload가 renderer 코드를 끌어오면 React·DOM 의존이 Node 프로세스에 섞인다. 양쪽이 쓰는 타입·로직은 @shared/로 옮겨 쓴다  no-restricted-imports
  43:1  error  '@/lib/projectFile' import is restricted from being used by a pattern. main·preload가 renderer 코드를 끌어오면 React·DOM 의존이 Node 프로세스에 섞인다. 양쪽이 쓰는 타입·로직은 @shared/로 옮겨 쓴다        no-restricted-imports
src/renderer/src/lib/projectFile.ts
  76:1   error  'node:fs' import is restricted from being used by a pattern. renderer는 sandbox·nodeIntegration off라 Node·Electron 모듈이 없어 번들이 깨지거나 실행 시 실패한다. 프로세스 기능은 @/lib/bridge의 bridge()로 IPC를 거쳐 쓴다  no-restricted-imports
  77:30  error  window.thebooth를 직접 읽으면 브리지 교체(테스트 stub)·검사 지점이 흩어진다. @/lib/bridge의 bridge()로 접근한다  no-restricted-syntax
src/shared/ipc.ts
  161:1  error  'electron' import is restricted from being used by a pattern. shared는 main·preload·renderer가 함께 쓰므로 특정 프로세스 의존이 섞이면 다른 쪽 번들이 깨진다. 순수 타입·로직만 두고, 프로세스 전용 코드는 해당 프로세스 폴더에 둔다  no-restricted-imports
```
(ESLint 출력이 메시지 끝 마침표를 떼고 표시함. config 문자열에는 마침표 있음.)

(B) 각 디렉터리에 임시 프로브 파일(zzLintProbe.ts)로 나머지 조합도 확인 → EXIT=1, 22 errors, 전부 기대한 규칙에 걸림. 이후 삭제.
- renderer: `node:fs`, `fs/promises`, `path`, `electron`, `@main/runtime`, `../../../main/runtime`, `../../../preload/index`, `window.thebooth.platform` — 8건 모두 에러.
- main: `@/lib/api`, `../renderer/src/lib/api`, `../preload/index` — 에러. (`node:fs`는 허용되어 에러 없음, 의도대로)
- preload: `@main/runtime`, `../main/runtime`, `@/lib/api` — 에러. 메시지: "main과 preload는 다른 프로세스·번들이라 서로 import하면 한쪽 코드가 다른 쪽에 복제되어 실행된다. 공용 타입·IPC 정의는 @shared/로 옮겨 쓴다"
- shared: `node:path`, `os`, `electron`, `@main/runtime`, `../main/runtime`, `../preload/index`, `@/lib/api`, `../renderer/src/lib/api` — 8건 모두 에러.

복원 후 `git status --short`: 변경은 eslint.config.js + renderer 18개 파일(M), 신규 bridge.ts, 기존 untracked `scripts/quality-baseline.mjs`뿐. 프로브 흔적 없음. projectFile.ts diff는 bridge 치환 줄만.

## 검증 EXIT (app 폴더)

- `pnpm typecheck` → EXIT=0
- `pnpm lint` → EXIT=0
- `pnpm test > /tmp/claude-501/t1-test.log 2>&1` → EXIT=0 (Test Files 73 passed, Tests 809 passed)
- `node scripts/quality-baseline.mjs` → EXIT=0

## baseline 출력

```
effects: 130 (30 files)
eslintDisable: 17 (12 files)
timers: 32 (17 files)
lineComments: 318 (51 files)
blockComments: 340 (63 files)
bridgeAccess: 1 (1 files)
rendererTimers: 27
crossImports: 0
```
bridgeAccess 1건은 `lib/bridge.ts` 자체.
