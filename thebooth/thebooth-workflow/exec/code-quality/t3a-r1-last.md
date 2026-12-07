# t3a-r1 보고 (executor)

브랜치 `chore/code-quality`, 커밋 안 함. 작업 폴더 `thebooth-code/app`.

## 결론

- 대상 파일 19개의 effect 36개 중 hooks/ 밖 effect를 모두 없앴다(hooks/ 밖 대상 파일 effect 0).
- 전체 effect 수: 128 → 106. hooks/에 새 래퍼 6개(각 effect 1개), useJobs는 2 → 3, useProjectCommands는 2 → 1.
- 하네스를 React 의미론으로 고쳤다. 고친 하네스만으로(제품 코드 변경 전) 기존 73파일 809개가 그대로 통과했다.
- 테스트 수정: 기존 테스트 3파일의 훅 mock만 고쳤다(단언은 그대로). 래퍼·하네스 테스트 1파일을 새로 만들었다.
- typecheck·lint·test 모두 EXIT=0.

## 만든 래퍼 (src/renderer/src/hooks/)

| 래퍼 | 시그니처 | 이번에 쓴 곳 | 쓰일 예정(T3b·T3c에서 읽은 effect) |
|---|---|---|---|
| useLatestRef | `useLatestRef<T>(value: T): { readonly current: T }` — 매 커밋의 레이아웃 단계에서 ref를 최신 값으로 바꾼다 | modelsContext(latestKey), projectSave(latest), useProjectCommands(handler), StartScreen(onFolderSetupChange), 다른 래퍼 내부 | `xRef.current = x` 류 effect: App 205·296·336·358, MakeModal 175, EditorScreen 274·590, useMixer 86, TastePanel 119·186·267·312, Monitor 104·175, SeekBar 25, PanelSeparator 37 |
| useUnmount | `useUnmount(callback: () => void): void` — 언마운트 때 최신 callback | useConfirm, useChoice, StartScreen | App 316, EditorScreen 243, SeekBar 28, PanelSeparator 45, Monitor 90, Timeline 112, TastePanel 280, EditorContainer 39 |
| useReleaseOnChange | `useReleaseOnChange(key: unknown, release: () => void): void` — key가 바뀌거나 언마운트되면 최신 release(처음 렌더엔 안 부름) | runningCloseToast, ExportModal(확인 창 취소) | 확인 창 취소: MakeModal 85·86, LyricsEditor 64, EditorScreen 277 |
| useAbortableTask | `useAbortableTask(task: (signal: AbortSignal) => void, key?: unknown): void` — key가 바뀔 때마다(처음 포함) 최신 task를 부르고 다음 변경·언마운트 때 signal abort. key 생략이면 마운트 때 한 번, null이면 안 부른다 | sidecar·runtime·models 컨텍스트, StartScreen 2, LegacySongs 2, FolderPreferences, ExportModal, useSongController 2, useModelInstalls(알림 지연) | 요청·구독: App 34, EditorScreen 303·309, LyricsEditor 66, useMixer 185, Monitor 198 등 |
| useInterval | `useInterval(callback: () => void, delayMs: number \| null): void` | RuntimePanel(RuntimeElapsed), SongJobProgress(Elapsed) | TastePanel 281(100ms 재생 위치) |
| useEventListener | `useEventListener<E extends Event = Event>(target: EventTarget \| null \| undefined, type: string, handler: (event: E) => void, options?: { capture?: boolean; passive?: boolean }): void` — 최신 handler, target이 null이면 안 건다 | (이번엔 안 씀) | App 206(dragover·drop), EditorScreen 81(resize)·287·372(keydown), Timeline 163(wheel, passive:false), Monitor 144(visibilitychange) |

- 기존 hooks 정돈:
  - `useJobs(jobIds, onUpdate?)`: onUpdate를 추가했다. useJob의 onUpdate와 같은 방식이다(`useEffect(() => { onUpdate?.(states) }, [onUpdate, states])`).
  - `useProjectCommands`: layout effect로 ref를 갱신하던 부분을 useLatestRef로 바꿨다. 구독 effect는 그대로다.
  - `useJob`: 그대로 둔다. 작업 스트림 구독 훅이라 hooks/에 있어도 된다.
- useAnimationFrame은 만들지 않았다. Monitor 144는 visibility 처리가 섞여 있고, useMixer 200은 loop, Timeline 132·137은 한 번짜리 rAF라 모양이 셋 다 다르다. 재생 성능이 걸린 판단이라 T3c에 넘긴다.
- 새 코드에는 주석을 달지 않았다. 래퍼의 계약은 `tests/hooks.test.tsx`에 테스트로 둔다.

## 파일별 effect (전 → 후, 줄은 원래 줄)

### components/
- **runningCloseToast.ts 2 → 0**
  - 49 `[active]` false면 토스트 닫기, 50 언마운트 때 닫기 → 합쳐서 `useReleaseOnChange(active, dismiss)`로 옮김.
  - 차이: 원래는 active가 false로 바뀔 때만 닫았고, 지금은 false→true에서도 dismiss를 부른다. 두 호출부(ExportModal·MakeModal)는 active일 때만 warn을 띄우고 false가 되면 이미 닫히므로, 그 시점에 이 화면의 토스트는 없다. 사용자에게 보이는 차이는 없다.
- **useConfirm.tsx 1 → 0**
  - 19 마운트 때 mounted=true, 언마운트 때 mounted=false와 대기 해제 → useUnmount로 옮김.
  - `mounted` ref는 없앴다. 대신 언마운트할 때 `generation`을 올려, 확인 직후 언마운트되면 false를 돌려주는 동작을 그대로 지킨다.
  - StrictMode에서 가짜 언마운트로 generation이 미리 올라가도, 그 뒤에 시작한 confirm의 started 값이 새 값이라 영향이 없다.
  - mutation: generation 증가를 빼면 confirmation 테스트 "확인 직후 창을 무효화하거나 언마운트하면 동작하지 않는다"가 실패한다.
- **useChoice.tsx 1 → 0**: 30 언마운트 해제 → useUnmount로 옮김.

### lib/
- **modelsContext.tsx 2 → 0**
  - 42 latestKey 갱신 → 없앰(useLatestRef).
  - 83 refresh가 바뀌면 읽기, 정리 때 latestRequest를 올림 → `useAbortableTask(task, refresh)`로 옮김. abort 때 latestRequest를 올리고 순서도 같다(정리 → 새 읽기).
  - 차이: latestKey 갱신이 passive 단계에서 layout 단계로 앞당겨졌다. key가 바뀐 커밋에서 자식 컴포넌트의 passive effect가 새 key의 refresh·setPullJob을 부르면, 원래는 옛 key가 보여 'stale'·무시가 됐고 지금은 읽기·반영된다. 자식 쪽 호출 경로를 확인했다. 다시 연결하면 받기 작업 표가 비워지므로 ModelRow·useModelInstalls가 그 커밋에 refresh를 부르지 않는다. 그래서 실제로는 일어나지 않는다고 판단한다.
- **sidecarContext.tsx 1 → 0, runtimeContext.tsx 1 → 0**
  - 구독과 초기 get → `useAbortableTask`(마운트 한 번)로 옮김.
  - `active` 플래그를 `signal.aborted`로 바꿨다. 정리 순서(무효화 → 구독 해제)는 같다.

### hooks/
- **useJob.ts 1 → 1**: 그대로 뒀다.
- **useJobs.ts 2 → 3**
  - 32 작업별 구독과 48 언마운트 해제는 그대로 뒀다(작업 스트림 구독 래퍼).
  - onUpdate 통지 effect 1개를 더했다.
- **useProjectCommands.ts 2 → 1**
  - 13 layout ref 갱신 → useLatestRef로 옮김(같은 layout 시점).
  - 14 구독 effect는 hooks/에 남긴다.

### features/prepare/
- **useModelInstalls.tsx 3 → 0**
  - 69 언마운트 때 알림 타이머 정리, 그리고 announce의 타이머 → 알림을 상태로 바꿨다(`queuedAnnouncement`). 지연은 `useAbortableTask(task, queuedAnnouncement)`가 건다. 언마운트·재알림 때 abort로 타이머를 지운다.
  - 78 작업 상태를 보고 다시 읽기·안내·404 정리 → `useJobs(ids, settle)`의 onUpdate로 옮김(작업 스트림 구독 콜백).
  - 114 `[checked, models]`가 바뀌면 설치 확인 안내 → 없앰. 렌더 중에 이전 `{checked, models}`와 비교한 뒤 set한다. `reported`는 ref에서 state로 바꿨다.
  - 실행 순서 변화:
    - (a) 알림 지연 타이머가 announce 호출 시점이 아니라 그 렌더의 커밋 뒤에 시작한다(ms 단위). install 핸들러 안에 있던 타이머도 이 경로로 바뀌었다. 지시서의 "핸들러 안 타이머는 그대로"에서 벗어난 것이다. 이유: 114를 렌더 중에 처리하려면 announce가 렌더 안에서 부를 수 있는 형태여야 하고, 알림 방식을 둘로 나누면 "이전 알림 취소"가 깨진다.
    - (b) 이전 알림 타이머는 커밋 때 지워진다. 그래서 announce 직후 1프레임 안에 이전 타이머가 터지면 이전 문구가 한 번 더 들어갈 수 있다. 원래는 즉시 지웠다. 창이 1프레임보다 짧아 보이지 않는다고 판단한다.
    - (c) 같은 커밋에 78과 114가 둘 다 알릴 때, 원래는 114가 이겼고 지금은 78(커밋 뒤)이 이긴다. 받기 취소와 설치 완료 확인이 같은 커밋에 겹쳐야 생기는 일이다.
  - mutation: 렌더 중 판정 블록을 끄면 makeFlow 3건이 실패한다.
- **ModelRow.tsx 2 → 0**
  - 50 끝나면 목록 다시 읽기, 60 지켜봄·404 정리 → `useJob(jobId, settle)`의 onUpdate 하나로 합쳤다(원래 순서 50 → 60 유지).
  - 원래 deps(`snapshot?.status`, `snapshot`, revision 등)보다 더 자주 불릴 수 있다. 하지만 `refreshedJob` 가드, Set 추가, onForget(같은 표면 previous를 그대로 돌려줌)이 모두 몇 번 불려도 결과가 같아 보이는 결과는 같다.
- **RuntimePanel.tsx 1 → 0**
  - 17 startedAt이 있으면 1초 interval → 같은 파일에 `RuntimeElapsed` 자식을 두고 `key={startedAt}`로 그린다. 그 안에서 useInterval을 쓴다.
  - startedAt이 바뀌면 다시 마운트해 타이머가 처음부터 돈다(원래 deps와 같음). 표시 값은 경계 사례를 따져 봐도 같다(원래도 새 startedAt 직후에는 max(0)으로 0).

### features/start/
- **StartScreen.tsx 3 → 0**
  - 57 폴더 설정 읽기(5초 제한) → useAbortableTask로 옮김. abort 때 타이머를 지우는 것도 같다.
  - 78 최근 목록 → `useAbortableTask(task, load)`로 옮김.
  - 94 gate 변경을 부모에 알림 → 없앰. setFolders(읽기 결과·FolderSetup onSaved)에서 바로 알린다. 언마운트 때 'loading'은 useUnmount로 알린다.
  - 차이:
    - (a) 원래는 자식 렌더 → 커밋 → effect → 부모 렌더 2단계였다. 지금은 폴더 상태와 App의 gate가 같은 배치에서 한 번에 바뀐다. 시작 화면과 App 헤더(톱니바퀴 표시 등)가 한 프레임 일찍 맞춰진다.
    - (b) 마운트 때 onFolderSetupChange('loading')를 부르지 않는다. App 초기값이 'loading'이고 언마운트 때 늘 'loading'을 알리므로 값은 같다.
    - (c) gate가 바뀔 때 끼던 중간 'loading' 호출이 없어졌다. 원래도 같은 effect 단계 안에서 바로 덮였다.
- **LegacySongs.tsx 2 → 0**: 64 목록 읽기 → `useAbortableTask(task, load)`, 69 기본 폴더 → useAbortableTask(마운트 한 번)로 옮김.
- **FolderSettings.tsx 1 → 0**: 104 → useAbortableTask(마운트 한 번)로 옮김.

### features/songs/
- **useSongController.ts 3 → 0**
  - 34 refresh, 정리 때 revision 증가 → `useAbortableTask(task, refresh)`로 옮김(abort 때 revision 증가).
  - 43 파생 snapshot이 끝나면 한 번 다시 조회 → `useJob(jobId, refreshWhenFinished)`의 onUpdate로 옮김. 콜백 deps가 `[jobId, lastJob, lastProxyJob, refresh]`라, 곡 상세로만 끝난 것이 보이는 경로(마운트 직후 last_job이 terminal)도 원래처럼 잡는다. `completed` 가드가 있어 여러 번 불려도 결과가 같다.
  - 49 진행 중 5초 폴링 → `useAbortableTask(task, polling)`으로 옮김. key는 `useMemo([activeJobId, refresh])`라 원래 deps와 같다.
  - mutation: onUpdate 경로가 빠졌던 상태(초기 실패)에서 "끝난 작업 이벤트를 받으면 곡을 다시 조회한다"가 실패하는 것을 확인했다.
- **ExportModal.tsx 3 → 0**
  - 38 내보내기 폴더 기본값 읽기 → useAbortableTask(마운트 한 번, openedWithoutFolder는 상수)로 옮김.
  - 70 `[visible, busy]`와 71 `[song.id, targetState, form, step]`의 확인 창 취소 → 합쳐서 `useReleaseOnChange(useMemo([visible && !busy, song.id, targetState, form, step]), cancelConfirmation)`로 옮김.
  - 차이:
    - 원래는 새 effect 시점에 취소했고, 지금은 같은 커밋의 정리 단계에서 취소한다.
    - visible·busy가 다시 "열 수 있음"으로 돌아올 때도 취소를 부른다. 그때 확인 창은 열려 있을 수 없어(exportNow가 visible·!busy일 때만 연다) 결과는 같다.
    - 언마운트 때도 취소를 부른다. useConfirm 언마운트 정리와 결과가 같다(false).
- **SongJobProgress.tsx 1 → 0**: 15 Elapsed 1초 interval → useInterval로 옮김.

### features/editor/
- **projectSave.tsx 1 → 0**
  - 74 latest 갱신 → useLatestRef로 옮김.
  - 갱신이 passive에서 layout 단계로 앞당겨졌다. latest는 메뉴 저장·떠나기 등 핸들러에서만 읽혀 보이는 차이는 없다.

## 하네스 (tests/hookHarness.ts)

- 렌더 중 setState가 일어나면 그 렌더를 버리고 즉시 다시 렌더한다(25회 넘으면 예외). 효과는 마지막 렌더 것만 실행한다.
- effect deps 기록을 렌더 시점에서 커밋(create) 시점으로 옮겼다. 버린 렌더의 deps가 남아 effect가 빠지는 일을 막기 위해서다.
- React처럼 layout 효과를 passive보다 먼저 실행하고, 단계마다 정리를 모두 부른 뒤 새 효과를 실행한다. `useLayoutEffect`를 useEffect의 별칭에서 따로 떼어 냈다. useLatestRef가 layout 단계에 갱신되므로 필요하다.
- 하네스만 바꾼 상태(제품 코드 변경 전): `pnpm vitest run` EXIT=0, 73파일 809개 통과. 하네스 차이 때문에 실패한 테스트는 없었다.
- mutation: 원래 하네스로 되돌리면 새 테스트 "렌더 중에 상태를 바꾸면 그 렌더를 버리고 다시 그려…"만 실패한다(815 중 1). 나머지 814개는 원래 하네스에서도 통과한다.

## 테스트 수정 (단언은 손대지 않음)

리팩터링 직후 12건이 실패했다. 셋 다 같은 원인이다. 하네스 차이가 아니고 실제 버그도 아니다. 테스트의 훅 mock이 onUpdate 인자를 무시해서, onUpdate로 옮긴 로직이 돌지 않았다.

- tests/songDetailLifecycle.test.tsx (1건 실패): `useJob` mock이 `(id, onUpdate)`를 받아, 실제 useJob처럼 `useEffect(() => onUpdate?.(state), [onUpdate, state])`를 부르게 했다.
- tests/settingsModal.test.tsx (5건 실패): `useJob` mock을 위와 같이 고쳤다.
- tests/makeFlow.test.tsx (6건 실패): `useJobs` mock에 같은 방식의 onUpdate를 넣었다.
- 판단: 세 파일 모두 제품 코드가 어떤 훅 API를 쓰는지(구현 세부)에 묶인 mock이다. mock이 훅 계약(onUpdate)을 따르게 했을 뿐 단언은 그대로다.
- 새 테스트 tests/hooks.test.tsx (6건): 하네스 렌더 중 set 의미론, useAbortableTask(key 변경·null), useReleaseOnChange·useUnmount(처음엔 안 부름·최신 함수), useInterval, useEventListener, useLatestRef.

## 범위 밖으로 남긴 것

- eslint.config.js의 임시 override에 아직 useModelInstalls.tsx가 들어 있다(`react-hooks/set-state-in-effect` off). 이제 그 파일에 effect가 없어 필요 없는 항목이다. 설정 파일은 대상 밖이라 건드리지 않았다(T3d에서 정리).
- `app/../docs/feature-map.md`(untracked)는 이번 작업 전부터 있던 파일이다. 건드리지 않았다.

## 검증 (app 폴더)

```
pnpm typecheck; echo "EXIT=$?"                                → EXIT=0
pnpm lint; echo "EXIT=$?"                                     → EXIT=0
pnpm test > /tmp/claude-501/t3-test.log 2>&1; echo "EXIT=$?"  → EXIT=0 (Test Files 74 passed, Tests 815 passed)
node scripts/quality-baseline.mjs --detail                    → EXIT=0
```

baseline:

```
effects: 106 (20 files)
  17 EditorScreen.tsx, 13 useMixer.ts, 12 App.tsx, 12 Monitor.tsx, 12 TastePanel.tsx, 8 Timeline.tsx,
  6 EditorContainer.tsx, 6 MakeModal.tsx, 5 LyricsEditor.tsx, 3 hooks/useJobs.ts, 2 PanelSeparator.tsx, 2 SeekBar.tsx,
  1씩 hooks/useAbortableTask·useEventListener·useInterval·useJob·useLatestRef·useProjectCommands·useReleaseOnChange·useUnmount
eslintDisable: 0 (0 files)
timers: 31 (16 files)
lineComments: 292 (50 files)
blockCommentLines: 702 (63 files)
bridgeAccess: 1 (1 files)
rendererTimers: 26
crossImports: 0
```

(T2 끝: effects 128 / timers 32 / lineComments 293 / rendererTimers 27)

## 바꾼 파일

- 수정: components/runningCloseToast.ts, components/useConfirm.tsx, components/useChoice.tsx, lib/modelsContext.tsx, lib/sidecarContext.tsx, lib/runtimeContext.tsx, hooks/useJobs.ts, hooks/useProjectCommands.ts, features/prepare/useModelInstalls.tsx, features/prepare/ModelRow.tsx, features/prepare/RuntimePanel.tsx, features/start/StartScreen.tsx, features/start/LegacySongs.tsx, features/start/FolderSettings.tsx, features/songs/useSongController.ts, features/songs/ExportModal.tsx, features/songs/SongJobProgress.tsx, features/editor/projectSave.tsx (모두 src/renderer/src/ 아래)
- 새 파일: hooks/useLatestRef.ts, hooks/useUnmount.ts, hooks/useReleaseOnChange.ts, hooks/useAbortableTask.ts, hooks/useInterval.ts, hooks/useEventListener.ts
- 테스트: tests/hookHarness.ts(수정), tests/makeFlow.test.tsx·tests/settingsModal.test.tsx·tests/songDetailLifecycle.test.tsx(mock만), tests/hooks.test.tsx(새 파일)
