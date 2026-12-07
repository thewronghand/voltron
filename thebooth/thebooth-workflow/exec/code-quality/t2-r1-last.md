# t2-r1 보고 — 인라인 eslint-disable 제거 (executor)

브랜치 `chore/code-quality`, 커밋 안 함. 작업 폴더 `thebooth-code/app`.

## 결론

- 인라인 `eslint-disable` 17개는 모두 지웠다(`grep -rn eslint-disable src tests` → 0건). `noInlineConfig`·`reportUnusedDisableDirectives: 'error'`도 켰다.
- **그중 12곳은 근본 원인을 고쳤고, 5곳(App 2, useModelInstalls 2, useMixer 1)은 고치지 못했다.** 이 5곳과, disable에 가려져 있다 드러난 useMixer 1곳(setGuideLoading)까지 **lint 오류 6건이 남아 `pnpm lint` EXIT=1**이다. 금지된 우회(ref로 감추기, 미루기, 다른 disable)는 쓰지 않았다. 남은 6건은 구조를 바꿔야 해서 판단이 필요하다. 선택지는 아래에 정리했다.
- 참고: React Compiler 린트는 effect 하나에서 **첫 위반만** 보고한다. 그래서 disable 하나를 지우면 같은 effect에 가려져 있던 다음 위반이 드러날 수 있다(useMixer 165행이 그런 경우).

## 위반별 표 (파일:줄은 원본 disable 위치)

| # | 파일:줄 | 원인 분류 | 고친 방법 | 동작 영향 |
|---|---|---|---|---|
| 1 | App.tsx:341 | 조건(api·busy·folderGate)이 풀리면 열기 대기열 맨 앞을 꺼내 여는 effect. 꺼내기(setQueuedOpens)가 동기 set | **미해결** | — |
| 2 | App.tsx:362 | 같은 구조. 보관한 음원을 꺼내 만들기(setQueuedSource(null)) | **미해결** | — |
| 3 | songs/useSongController.ts:37 | 비동기 결과 반영(실제 동기 set 없음). 분석기는 async 함수 안의 setState를 await 뒤인지 구분하지 못한다 | `refresh`를 async/await에서 `getSong().then(...).catch(...)` 체인으로 바꿈. try/catch와 같게 then 안의 예외도 catch가 받도록 `.then().catch()` 순서 | 없음(set은 원래대로 응답 뒤) |
| 4 | songs/ExportModal.tsx:46 (exhaustive-deps) | 마운트 시점의 `form.output_dir`만 보는 1회 effect | 마운트 시점 값을 `const [openedWithoutFolder] = useState(() => !form.output_dir)`로 고정하고 deps를 `[openedWithoutFolder]`로 정직하게 채움 | 없음 |
| 5 | start/StartScreen.tsx:84 | 3과 같음(비동기) | `load`를 promise 체인으로 바꿈 | 없음 |
| 6 | prepare/useModelInstalls.tsx:98 | 외부 작업 스트림(useJobs) 종료 전이에 반응해 setError·announce | **미해결** | — |
| 7 | prepare/useModelInstalls.tsx:123 | 목록을 다시 읽은 결과(checked·models)에 반응해 setError·announce | **미해결** | — |
| 8 | editor/EditorScreen.tsx:278 | prop 토큰(focusLyricsToken)이 바뀌면 탭·서랍 상태를 바꿈 | "이전 값 state로 렌더 중 비교" 패턴. `seenFocusLyrics` ref를 state로 바꾸고 effect를 지움 | 아래 B1 |
| 9 | editor/TastePanel.tsx:189 | 3과 같음(비동기) | `refresh`를 promise 체인으로 바꿈 | 없음 |
| 10 | start/LegacySongs.tsx:70 | 3과 같음(비동기) | `load`를 promise 체인으로 바꿈 | 없음 |
| 11 | editor/Monitor.tsx:60 | prop에서 파생된 `previewable`이 false가 되면 ass·오류 state를 초기화 | 렌더 중 비교(`wasPreviewable`). 타이머·ref 정리는 effect에 남김 | 아래 B2 |
| 12 | editor/MakeModal.tsx:96 | prop `snapshot`의 종료 상태를 모달 단계 state에 반영 | 실패·취소 분기는 렌더 중 파생 조건(`finishedJob`)으로 set. set하면 `running`이 false가 돼 반복되지 않는다. `priorJob`은 렌더에서 읽으려고 ref에서 state로 바꿈(`start()`에서 set). 완료 분기(부모 콜백 `onFinished`)는 `doneJob` 기준 effect로 남김 | 아래 B3 |
| 13 | editor/useMixer.ts:91 | prop에서 파생되는 readyRevision·readyGuideRevision 동기화(make 작업 중에는 보류) | 렌더 중 비교로 바꾸고 effect를 지움 | 없음(effect 한 바퀴가 줄었다) |
| 14 | editor/useMixer.ts:102 | `visible` prop이 false가 되면 모드·컨트롤·미리듣기·mixerSave 오류를 초기화 | state 초기화는 렌더 중 비교(`wasVisible`)로 옮김. ref·DOM(audio pause)·부모 setter 호출은 effect에 남김. 쓸 곳이 없어진 `songRef`를 지움 | 없음(숨은 편집기라 보이지 않음) |
| 15 | editor/useMixer.ts:113 | 엔진 세션 시작 시 load·오류·재생 키를 초기화하는 부분, 그리고 `new MixerEngine()` 생성 실패 catch의 set | 세션 시작 초기화는 렌더 중 비교(`loadSession`: api·song.id·visible·method·readyRevision·loadAttempt)로 옮김. 그래서 cleanup의 `setLoad('idle')`도 렌더 쪽으로 옮겼다(남겨 두면 렌더에서 넣은 '1/2'를 cleanup이 덮는다). load 초기값은 `visible && separation ready ? '1/2' : 'idle'`. **생성 실패 catch의 `setLoad('error')`·`setError('load')`는 미해결** | 아래 B4 |
| 16 | editor/useMixer.ts:152 | readyGuideRevision이 null이 되면 켜져 있던 가이드를 끔 | 렌더 중 파생 set(`load === 'ready' && readyGuideRevision === null && controls.guide.enabled`). effect에는 removeTrack·ref 정리만 남김 | 없음(한 프레임 빨라짐, 가이드 버튼 상태만 해당) |
| 17 | main/projectFile.ts:8 (no-control-regex) | 정규식이 Windows 파일 이름 금지 문자인 제어 문자 U+0000–U+001F를 직접 다룬다(진짜 필요) | `eslint.config.js`에서 그 파일만 `no-control-regex: off`로 override하고 옆에 한 줄 설명 | 없음 |

disable과 함께 정당화 주석도 지웠다("외부 API 조회이며…", "작업 스트림의 종료 상태를…", "작업 완료 알림이 외부 작업 스트림에서…", "컨텍스트 생성 오류와 로딩 단계는…", "처음 열 때 한 번만 채운다."). 원래 있던 설명 주석은 옮긴 코드와 같이 옮겼다. 새로 쓴 코드에는 주석을 달지 않았다.

## 동작 영향 (건별)

effect 뒤에 한 번 더 렌더하던 것을 같은 렌더에서 처리하게 됐다. 그래서 **이전 상태가 한 커밋(최대 한 프레임) 보이던 틈**이 없어진다.

- **B1 EditorScreen**: 만들기가 끝나 가사 주의가 필요할 때(focusLyricsToken 증가, 또는 첫 만들기 직후 토큰이 1인 상태로 마운트될 때)
  - 이전: '블록' 탭으로 한 번 그린 뒤 '가사' 탭(좁은 화면이면 서랍도 열림)으로 바뀌었다.
  - 이후: 처음부터 '가사' 탭이다.
- **B2 Monitor**: 이전에는 previewable이 false인 동안 input 등 deps가 바뀔 때마다 세 state를 다시 비웠다. 이제는 true→false로 바뀔 때만 비운다.
  - 차이가 나는 경우: previewable이 false로 바뀐 직후 이미 떠 있던 manualRender가 늦게 실패해 renderError가 들어오고, 그 뒤 deps가 바뀐 때다. 이때 이전에는 그 오류가 지워졌고, 이후에는 남아 있다가 previewable이 다시 true가 되면 보인다(onReady가 오면 지워진다).
  - deps가 바뀌지 않은 경우는 원래 코드도 똑같이 남았다. false인 동안은 `previewable &&` 조건 때문에 화면에 보이지 않는다.
- **B3 MakeModal**: 만들기 작업이 실패·취소로 끝났을 때
  - 이전: 진행 단계를 한 번 그린 뒤 설정 단계(오류 문구)나 정렬 실패 화면으로 바뀌었다.
  - 이후: 같은 렌더에서 바로 바뀐다.
  - 완료(done) 처리 시점은 그대로다(effect).
- **B4 useMixer**:
  - 편집기가 보이고 분리가 끝난 곡을 처음 마운트하면 "믹서 준비 중 1/2"가 첫 렌더부터 보인다. 이전에는 첫 렌더 뒤 effect에서 '1/2'로 바뀌었다.
  - 세션이 바뀔 때(곡·재시도·revision 변경)도 이전 load 값('ready' 등)이 한 커밋 보이던 틈 없이 바로 '1/2'가 된다.
  - 편집기가 숨겨질 때도 바로 'idle'이 된다.

## 테스트 수정 (1건)

- `tests/mixer.test.tsx` "가이드가 꺼져 있으면 음표가 바뀌어도 켤 때까지 새 가이드를 요청하지 않는다"
  - 바꾼 것: mount 직후 `for (let i = 0; i < 8 && mixer.load !== 'ready'; i += 1) await flush()` 대기 한 줄을 넣었다.
  - 이유: 테스트용 `hookHarness`의 flush는 state가 바뀌지 않으면 마이크로태스크 2틱만 돌고 멈춘다. 원래는 effect의 `setLoad('1/2')`가 flush 루프를 한 바퀴 더 돌려서, 트랙 두 개를 비동기로 읽는 시간이 우연히 확보됐다. 이제 그 set이 렌더 중으로 옮겨져 루프가 일찍 끝난다. 그래서 `toggleGuide`가 `load !== 'ready'`인 상태에서 불려 아무것도 하지 않았다. 구현 세부(틱 수)에 기댄 테스트라 준비될 때까지 기다리게만 바꿨고, 단언은 그대로다. 같은 파일의 다른 테스트들도 이미 같은 대기 루프를 쓴다.
- 관찰: `hookHarness`는 렌더 중 setState가 있어도 그 렌더의 effect를 그대로 실행한다. React는 그 렌더를 버리고 effect를 실행하지 않는다. "렌더 중 비교" 패턴에서는 하네스와 React의 동작이 다르다. 지금 테스트는 모두 통과하지만, 다음 태스크에서 이 패턴을 늘린다면 하네스의 이 차이를 알고 있어야 한다.

## 미해결 6건과 선택지

1. **App.tsx 대기열 꺼내기 2건(341·362행)**
   - 구조: 조건(api 준비, busy 해제, 폴더 판정, 시작 화면 표시) 여러 개가 함께 풀리는 순간 "꺼내고 여는" effect다. 꺼내기와 열기가 한 덩어리라 렌더 중으로 옮길 수 없다(열기는 IPC 부수효과).
   - 대기열을 외부 저장소(useSyncExternalStore)로 옮기는 안은 검토했지만 쓸 수 없다. 저장소 갱신은 SyncLane, effect 안 setState는 DefaultLane이라, busy가 반영되기 전 렌더가 끼어 둘째 항목까지 꺼내 동시에 여는 동작 변경이 생긴다.
   - (a) 조건이 풀리는 지점마다(열기·만들기 완료, 떠나기 종료, 옮기기 종료, 폴더 판정 콜백, 시작 화면 복귀 등) 꺼내기를 직접 부르도록 이벤트·비동기 콜백으로 옮긴다. 근본 해결이지만 지점이 8곳 이상이고 sidecar·runtime 컨텍스트 변화는 이벤트가 아니어서 위험이 크다.
   - (b) "대기열은 effect로 꺼낸다"를 예외로 인정하고 이 두 줄만 파일 단위 config override로 끈다(외부 제약 설명 한 줄).
   - (c) 다음 태스크(effect 전면 정리)로 넘긴다.
2. **useModelInstalls 2건(98·123행)**
   - 구조: 작업 스트림 종료 전이 처리에 ref(watched·handled·reported)를 바꾸는 일, 부모 콜백(onForget), refresh, 안내 타이머가 섞여 있다.
   - (a) watched·handled·reported를 state로 바꿔 렌더 중에 전이를 계산하고, 부수효과(onForget·refresh·안내 타이머)는 파생 값 기준 effect로 나눈다. 안내도 `''`로 비우기와 타이머 set을 분리해야 한다. 이때 기존 동작 하나가 바뀐다. 같은 작업 id로 다시 받으면 지금은 checked/models가 다음에 바뀔 때 옛 확인 결과를 다시 알리는데, 그 알림이 즉시로 바뀐다.
   - (b) 작업 스트림을 직접 구독해 리스너 콜백에서 set한다. 다만 구독 시점에 이미 끝난 작업을 처리하려면 effect 본문에서 한 번 확인해야 해서 여전히 동기 set이 생긴다.
   - (c) 다음 태스크로 넘긴다.
3. **useMixer 2건**
   - 120행 `new MixerEngine()` 생성 실패 catch: 외부 생성자가 동기로 실패한 것을 화면에 반영하는 것이라 동기 set이 필요하다.
     - (a) MixerEngine이 AudioContext를 처음 쓸 때 만들게 해서, 실패가 loadTrack의 reject(비동기)로 오게 한다. 이 경우 오류 표시 전에 '1/2'가 잠깐 보일 수 있고, 메시지는 고정 문구를 유지하도록 따로 처리해야 한다.
     - (b) 예외로 인정한다.
   - 165행 `setGuideLoading(true)`: 원래 152행 disable이 가리던 같은 effect의 다음 위반이다.
     - (a) "요청 키 / 끝난 키"를 state로 두고 guideLoading을 파생한다. loadedGuideRevision ref를 state로 바꿔야 하고 toggleGuide·applyKey까지 닿는다(중간 규모).
     - (b) 다음 태스크로 넘긴다.

## noInlineConfig 확인

renderer 파일(StartScreen.tsx) 끝에 `// eslint-disable-next-line @typescript-eslint/no-explicit-any` + `export const probe: any = 1`을 임시로 넣고 `npx eslint`를 돌렸다:
- 128:1 warning `'// eslint-disable-next-line …' has no effect because you have 'noInlineConfig' setting`
- 129:21 error `Unexpected any` → EXIT=1 (disable이 무시되고 원래 규칙이 그대로 걸림)

확인 후 되돌렸다. 주의: 무시된 지시문 자체는 **warning**이다. 지시문만 있고 위반이 없으면 lint는 EXIT=0으로 통과한다. 지시문 자체도 실패로 만들려면 `eslint . --max-warnings 0`이 필요하다(이번에는 바꾸지 않음).

## 검증 (app 폴더)

```
pnpm typecheck                                   → EXIT=0
pnpm lint                                        → EXIT=1  (6 errors: App.tsx 341:5·361:5, useMixer.ts 120:49·165:5, useModelInstalls.tsx 98:24·122:22 — 모두 react-hooks/set-state-in-effect)
pnpm test > /tmp/claude-501/t2-test.log 2>&1     → EXIT=0  (Test Files 73 passed, Tests 809 passed)
```

baseline (`node scripts/quality-baseline.mjs`, EXIT=0):

```
effects: 128 (30 files)        ← t1 130
eslintDisable: 0 (0 files)     ← t1 17 (12 files)
timers: 32 (17 files)
lineComments: 293 (51 files)   ← t1 318
blockCommentLines: 702 (63 files)
bridgeAccess: 1 (1 files)
rendererTimers: 27
crossImports: 0
```

## 바꾼 파일

- app/eslint.config.js (linterOptions, projectFile.ts override)
- app/src/main/projectFile.ts
- app/src/renderer/src/App.tsx (disable만 제거, 미해결)
- app/src/renderer/src/features/editor/{EditorScreen.tsx, MakeModal.tsx, Monitor.tsx, TastePanel.tsx, useMixer.ts}
- app/src/renderer/src/features/prepare/useModelInstalls.tsx (disable·정당화 주석만 제거, 미해결)
- app/src/renderer/src/features/songs/{ExportModal.tsx, useSongController.ts}
- app/src/renderer/src/features/start/{LegacySongs.tsx, StartScreen.tsx}
- app/tests/mixer.test.tsx
