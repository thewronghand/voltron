# t2-r2 보고 (executor)

브랜치 `chore/code-quality`, 커밋 안 함. 작업 폴더 `thebooth-code/app`.

## 결론

지시서 4개 항목을 모두 수행했다. typecheck·lint·test 모두 EXIT=0이다. 지시문만 넣었을 때 lint가 EXIT=1로 실패하는 것도 확인했다.

## 1. Monitor 늦게 온 렌더 오류 처리 — 원래 동작대로 되돌림

- 무엇이 달랐나: r1은 previewable이 true→false로 바뀔 때만 state를 초기화했다. 원래 effect는 previewable이 false인 동안 의존성이 하나라도 바뀌면 매번 초기화했다.
- 고친 방법: 원래 effect의 의존성 `[api, song.id, song.title, song.artist, previewable, aligned, input, reloadKey]`을 그대로 객체(`previewDeps`)로 만든다. 직전 값을 state(`seenPreviewDeps`)로 들고, 렌더 중에 키별로 `Object.is` 비교한다. 하나라도 바뀌었으면 직전 값을 갱신하고, 그때 `!previewable`이면 `ass`·`previewError`·`renderError`를 비운다.
- 결과: false인 동안 다른 값이 바뀌면 오류가 지워지는 원래 동작이 재현된다. 마운트할 때는 비교 대상이 같아 초기화하지 않는다. 원래 코드는 마운트 때 null을 null로 덮었을 뿐이라 결과가 같다.
- r1 보고서 B2에 적었던 동작 차이는 없어졌다.

## 2. 남은 6건 — 임시 override

- `eslint.config.js`의 react-hooks 설정 바로 뒤에 override 객체를 추가했다.
  - 설명 주석은 정확히 `// T3에서 제거할 임시 예외` 한 줄이다.
  - 대상은 `src/renderer/src/App.tsx`, `src/renderer/src/features/prepare/useModelInstalls.tsx`, `src/renderer/src/features/editor/useMixer.ts` 세 파일이다.
  - 끈 규칙은 `react-hooks/set-state-in-effect` 하나다.
- 6건이 있는 코드 상태:
  - App 341·361, useModelInstalls 98·122는 원래 코드 그대로이고, 인라인 disable 주석과 정당화 주석만 지운 상태다(r1과 같음).
  - useMixer 120(엔진 생성 실패 catch)과 165(`setGuideLoading(true)`)도 원래 코드 그대로다.
  - 다만 useMixer에는 r1에서 근본 수정한 91·102·152행과 113행 세션 초기화 부분이 그대로 남아 있다. r1 보고서 B4의 동작 차이도 그대로다.
- 인라인 disable 개수: `grep -rn eslint-disable src tests` → 0.

## 3. lint 스크립트

- `package.json`의 lint를 `"eslint ."`에서 `"eslint . --max-warnings 0"`으로 바꿨다.
- 바꾼 뒤 기존 경고는 0건이었다(`pnpm lint` 출력에 문제 0, EXIT=0). 그래서 따로 고친 것은 없다.

## 4. 검증 (app 폴더)

```
pnpm typecheck                                   → EXIT=0
pnpm lint                                        → EXIT=0
pnpm test > /tmp/claude-501/t2-test.log 2>&1     → EXIT=0  (Test Files 73 passed, Tests 809 passed)
node scripts/quality-baseline.mjs                → EXIT=0
```

baseline:

```
effects: 128 (30 files)
eslintDisable: 0 (0 files)
timers: 32 (17 files)
lineComments: 293 (51 files)
blockCommentLines: 702 (63 files)
bridgeAccess: 1 (1 files)
rendererTimers: 27
crossImports: 0
```

noInlineConfig 재확인. 위반 코드 없이 지시문만 넣은 경우를 봤다.
- `src/renderer/src/features/start/StartScreen.tsx` 끝에 `// eslint-disable-next-line no-console` 한 줄만 넣고 `pnpm lint`를 돌렸다.
- 출력: `128:1 warning '// eslint-disable-next-line no-console' has no effect because you have 'noInlineConfig' setting in your config`, `ESLint found too many warnings (maximum: 0).` → EXIT=1
- 파일을 되돌린 뒤 `pnpm lint` → EXIT=0

## 이번 라운드에 바꾼 파일

- app/src/renderer/src/features/editor/Monitor.tsx
- app/eslint.config.js
- app/package.json
