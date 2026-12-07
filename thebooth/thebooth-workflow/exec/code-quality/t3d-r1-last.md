# T3d r1 보고

브랜치 `chore/code-quality`, 커밋 없음. 시작점은 커밋 181b23c 위의 깨끗한 워킹트리다. 작업 전 사본: `/private/tmp/claude-501/s/607838152618/scratchpad/t3d/before/`(eslint.config.js·tests/modelsContext.test.tsx). 제품 코드(src)는 고치지 않았다.

## 요약

- typecheck EXIT=0, lint EXIT=0, test EXIT=0(78 파일, 870 테스트). 로그 `/tmp/claude-501/t3-test.log`.
- baseline(`node scripts/quality-baseline.mjs --detail`, EXIT=0): r8 결과와 diff가 없다.
  - effects 12곳(10 파일), 모두 `src/renderer/src/hooks/` 안이다.
  - 그 밖의 수치: eslintDisable 0, timers 31, lineComments 289, blockCommentLines 701, bridgeAccess 1, rendererTimers 26, crossImports 0.
- hooks/ 밖 렌더러 코드에서 `useEffect`·`useLayoutEffect`·`useInsertionEffect` 이름 grep: 0줄(grep EXIT=1).
- 바뀐 파일:
  - `eslint.config.js`
  - `tests/modelsContext.test.tsx`
- 새 규칙을 켠 상태에서 현재 코드 오탐은 0이다(`npx eslint . --max-warnings 0` EXIT=0, `pnpm lint` EXIT=0).
- `pnpm lint` 시간: 전 9.17·9.08초 → 후 9.72·8.39초.
- 동작 변화: 없음(린트 규칙과 테스트 단언만 바뀜).

## 1. hooks/ 밖 effect API 금지

`src/renderer/**/*.{ts,tsx}` 중 `src/renderer/src/hooks/**`를 뺀 파일에 설정 객체 하나를 더했다.

- **`no-restricted-imports`의 `paths`**
  - `react`의 `useEffect`·`useLayoutEffect`·`useInsertionEffect` import를 막는다.
  - 별칭(`import { useEffect as useSync }`)도 원래 이름으로 걸린다.
  - `import * as React from 'react'`(네임스페이스)도 "제한된 이름을 포함한 * import"로 걸린다. 지금 렌더러에 기본·네임스페이스 react import는 없다.
- **`no-restricted-properties`(객체 이름 없이 속성만)**
  - `React.useEffect(…)`·`React.useLayoutEffect(…)`처럼 어떤 객체를 거친 접근이든 막는다.
  - 구조분해(`const { useEffect: useSync } = React`)도 걸린다(fixture e7).
- 메시지(EFFECT_MESSAGE)에는 이유와 대안을 담았다.
  - 이유: 에이전트가 베끼는 코드베이스라 판단이 필요한 effect API는 hooks/ 래퍼에만 둔다.
  - 대안: 렌더 중 계산·useMemo, 이벤트 핸들러, key·렌더 중 이전 값 비교, useSyncExternalStore, ref 콜백, 진짜 외부 동기화는 hooks/ 래퍼.
- 기존 렌더러 import 경계 패턴(Node·Electron·main·preload)은 `RENDERER_IMPORTS` 배열로 묶었다.
  - 렌더러 전체 객체와 hooks/ 밖 객체가 같은 배열을 쓴다.
  - hooks/ 밖 객체는 같은 규칙의 옵션을 덮어쓰므로 `patterns`와 `paths`를 함께 넣었다. 그래서 경계 규칙은 그대로 유지된다.

### T2 임시 override 확인

- 현재 config에서 파일을 지정해 규칙을 끄는 곳은 둘뿐이다. 둘 다 T2 임시 override가 아니다.
  - 래퍼 정의 3개의 `react-hooks/exhaustive-deps` off: 호출부 deps를 그대로 넘기는 래퍼라는 도구 제약 때문이다.
  - `src/main/projectFile.ts`의 `no-control-regex` off: 이전부터 있던 것이다.
- T2가 남긴 `App.tsx`·`useModelInstalls.tsx`·`useMixer.ts`의 `react-hooks/set-state-in-effect` off는 2cb0349·b01e679에는 있었고, 181b23c에서 이미 지워졌다.
- 지금 config에 `set-state-in-effect`를 끄는 곳은 없다(`grep -n "'off'"` 결과 위 두 줄뿐).

## 2. 리뷰 4회차 LOW

### 래퍼 별칭·네임스페이스 import 금지

- 렌더러 전체(hooks/ 포함) `no-restricted-syntax`에 둘을 더했다.
  - `ImportSpecifier[imported.name='<래퍼>'][local.name!='<래퍼>']`: 래퍼 3개 각각.
  - `ImportDeclaration[source.value=/(useAbortableEffect|useApplyEffect|useReleaseEffect)$/] > ImportNamespaceSpecifier`
- 메시지(WRAPPER_IMPORT_MESSAGE): 이름 그대로 import하라는 것과, 별칭·네임스페이스로 부르면 lint-effect-wrappers·exhaustive-deps·부모 알림 규칙이 그 호출을 보지 못한다는 이유를 적었다.
- 막지 않은 우회(보고만):
  - `const useSync = useApplyEffect` 같은 변수 별칭
  - 다른 모듈에서 이름을 바꿔 다시 내보낸 것을 import하는 경우(`export { useApplyEffect as useSync }`)

### 부모 알림 규칙

- `NOTIFY_CALL`에 TS non-null 호출을 더했다.
  - `onX!()`: `[callee.expression.name=/^on[A-Z]/]`
  - `props.onX!()`: `[callee.expression.object.name='props'][callee.expression.property.name=/^on[A-Z]/]`
- 결과 멤버 접근 예외를 `MemberExpression > …`(아무 멤버)에서 `MemberExpression[property.name=/^(then|catch|finally)$/] > …`로 좁혔다.
- 메시지도 "onX().then·catch·finally(…)는 허용"으로 맞췄다.

### tests/modelsContext.test.tsx 실패 경로 revision 단언

- 테스트 이름을 `목록 읽기가 실패하면 이전 목록·revision은 남기고 오류 문구를 둔다(처리 엔진 오류는 그 메시지, 그 밖은 기본 문구)`로 바꿨다.
- 첫 성공 뒤 `revision`이 1이고, ApiError 실패 뒤와 일반 Error 실패 뒤에도 1인지 단언한다. 테스트의 `Value` 타입에 `revision: number`를 더했다.
- mutation(되돌린 뒤 cmp 같음):
  - 실패 시 `previous.revision + 1`: 이 테스트만 실패, EXIT=1, restored
  - 실패 시 `revision: 0`: 이 테스트만 실패, EXIT=1, restored

## fixture

각 경우를 임시 파일로 넣고 `pnpm lint` 전체를 돌린 뒤 지웠다. 임시 파일 위치는 hooks/ 밖이 `src/renderer/src/features/zzLintCase.tsx`, hooks/ 안이 `src/renderer/src/hooks/zzLintHook.ts`다.

| 경우 | 내용 | pnpm lint EXIT | 걸린 규칙 |
|---|---|---|---|
| e1 | hooks/ 밖 `import { useEffect } from 'react'` | 1 | no-restricted-imports |
| e2 | hooks/ 밖 `import { useEffect as useSync } from 'react'` | 1 | no-restricted-imports |
| e3 | `import React from 'react'` + `React.useEffect(…)` | 1 | no-restricted-properties |
| e4 | `import * as React from 'react'` + `React.useLayoutEffect(…)` | 1 | no-restricted-imports, no-restricted-properties |
| e5 | `import { useLayoutEffect } from 'react'` | 1 | no-restricted-imports |
| e6 | `import { useInsertionEffect } from 'react'` | 1 | no-restricted-imports |
| e7 | `const { useEffect: useSync } = React`(네임스페이스 import) | 1 | no-restricted-imports, no-restricted-properties |
| hook-e8 | hooks/ 안 `useEffect`·`useLayoutEffect` | 0 | — |
| w1 | `import { useApplyEffect as useSync } from '@/hooks/useApplyEffect'` | 1 | no-restricted-syntax |
| w2 | `import * as effects from '@/hooks/useAbortableEffect'` | 1 | no-restricted-syntax |
| w3 | 래퍼를 이름 그대로 import(대조) | 0 | — |
| n1 | `useApplyEffect(() => { onChange!(value) }, …)` | 1 | no-restricted-syntax |
| n2 | `props.onChange!(value)` | 1 | no-restricted-syntax |
| n3 | `void onStart().then(…)` | 0 | — |
| n4 | `void onStart().catch(…)`, `void onStop().finally(…)` | 0 | — |
| n5 | `onStart()?.toString()` | 1 | no-restricted-syntax |

- 끝난 뒤 두 임시 경로에 파일이 없는 것을 확인했다. git status는 ` M eslint.config.js`, ` M tests/modelsContext.test.tsx` 두 줄뿐이다.

## 새 주석

- 없음. 이유·대안은 규칙 메시지 상수에 넣었다.

## 동작 변화

- 없음.
