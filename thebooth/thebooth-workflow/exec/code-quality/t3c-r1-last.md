# t3c-r1 보고 (executor)

브랜치 `chore/code-quality`, 커밋 안 함. T3b 대상 파일·기존 hooks/ 래퍼·eslint.config.js는 손대지 않았다. 새 래퍼는 만들지 않았다.

## 결론

- 대상 7파일의 hooks/ 밖 effect: 54개 → 15개. 전체 effects 65 → 26.
- 작업 중 받은 추가 원칙을 적용했다.
  - useAbortableEffect는 signal을 실제로 쓰는 곳(비동기 결과 버리기, 리스너·타이머·rAF·observer 해제)에만 썼다. 첫 인자에 매개변수 없는 호출은 0개다.
  - 원칙상 래퍼로 감쌀 수 없고, 범위 안에서 없앨 수도 없는 effect 15개는 **plain useEffect로 남겼다**. 래퍼로 감싸 set-state-in-effect 린트를 피한 곳은 없다. 목록과 선택지는 아래 "남긴 effect"에 있다.
- **useMixer.ts의 set-state-in-effect 임시 예외는 지우지 않았다.**
  - 원래 이 규칙에 걸린 곳은 HEAD 기준 119줄(엔진 생성 실패 시 `setLoad('error')`)과 164줄(`setGuideLoading(true)`)이다. HEAD 파일 사본을 lint해서 확인했다.
  - 두 effect를 useAbortableEffect로 옮기면 린트가 통과한다. 하지만 그건 래퍼로 규칙을 피하는 것이라 plain useEffect로 되돌렸다. 예외를 지우려면 아래 B의 결정이 먼저 필요하다.
- typecheck·lint·test 모두 EXIT=0. Test Files 76, Tests 826 통과. 테스트는 수정하지 않았다.

## 재생 중 매 커밋마다 도는 effect 수 (HEAD → 지금)

layout(useLatestRef 포함)과 passive를 합쳐 센다. 재생 중 매 프레임 다시 그리는 것: EditorScreen(useMixer 포함)·Timeline·Monitor(+SubtitleCanvas)·SeekBar·PanelSeparator. TastePanel은 맛보기 재생 중 100ms마다 다시 그린다.

- useMixer: 1 → 1 (passive ref 동기화 1 → useLatestRef 1)
- Timeline: 2 → 2 (따라가기 rAF, reveal rAF. 둘 다 deps에 position이 있다)
- Monitor: 2 → 2 (drawRef 1 → useLatestRef 1, 멈춤 동기화 effect 1은 그대로)
- SubtitleCanvas: 1 → 1
- SeekBar: 1 → 1
- PanelSeparator: 1 → 1
- TastePanel: 2 → 1 (currentRef·runRef 두 동기화 effect를 useLatestRef 하나로 합침)
- LyricsEditor(재생과 무관한 가사 모달): 0 → 1. useReleaseEffect 안의 useLatestRef가 매 커밋 돈다.

언마운트 정리를 useUnmount로 옮기면 그 안의 useLatestRef 때문에 매 커밋 1개가 늘어난다. 그래서 재생 경로의 언마운트 정리는 `useAbortableEffect((signal) => { signal.addEventListener('abort', …) }, [])`로 했다. Monitor 확인 창 epoch 정리도 같은 이유로 useReleaseEffect 대신 이 형태로 했다.

## 파일별 (원래 줄 기준)

변환 방식 "abort 정리": `return () => X`를 `signal.addEventListener('abort', () => X)`로 옮긴 것. 래퍼가 정리 단계에서 `controller.abort()`를 부르면 listener가 동기로 돈다. 그래서 정리 시점·순서가 같다. `active` 플래그는 `signal.aborted`로 바꿨다.

### SeekBar.tsx 2 → 0
- 25 handlers ref 갱신 → useLatestRef. 갱신 시점이 passive에서 layout으로 당겨진다. 읽는 곳은 핸들러·창 리스너뿐이라 보이는 차이는 없다.
- 28 언마운트 시 창 리스너 해제 → useAbortableEffect + abort 정리, deps [].

### PanelSeparator.tsx 2 → 0
- 37 handlers ref 갱신 → useLatestRef. 시점 변화는 SeekBar와 같다.
- 45 언마운트 시 rAF 취소·커서 복구 → useAbortableEffect + abort 정리, deps [].

### Timeline.tsx 8 → 0
- 49 WaveCanvas: 그리기 + ResizeObserver → abort 정리, deps 그대로.
  - ref 콜백도 검토했다. 하지만 wave·height가 바뀔 때마다 다시 그려야 해서 ref 콜백 identity를 deps로 바꾸게 된다. 그리기도 커밋 중(그리기 전)으로 당겨진다. 그래서 하지 않았다.
- 112 언마운트 끌기 리스너 해제 → useAbortableEffect + abort 정리, deps [].
- 114 폭 측정 + ResizeObserver → abort 정리, deps [].
  - ref 콜백은 쓰지 않았다. 하네스 테스트(editorPointer·editorLayout)가 객체 ref의 `.current`에 가짜 요소를 넣는다.
- 123 상세 파형 지연 요청 → signal로 결과 버리기, 타이머는 abort 정리.
- 132 재생 중 구간 따라가기, 137 reveal 따라가기 → rAF 취소를 abort 정리로. deps 그대로라 실행 횟수가 같다.
- 144 선택 블록 보이기(setTimeout 0) → abort 정리.
- 163 wheel 리스너 → abort 정리, deps 그대로.
  - 최신 핸들러 ref로 한 번만 거는 방법도 있었다. 하지만 매 커밋 layout effect가 1개 늘어서 하지 않았다.

### Monitor.tsx 12 → 2
- 53 epoch 증가(시작·정리)
  - useAbortableEffect + abort 정리(정리 때 epoch++와 타이머 해제)로 옮겼다.
  - 시작 때의 epoch++는 지웠다. 같은 커밋에서 정리 직후 동기로 이어지고, 그 사이에 비동기 콜백이 끼지 않는다. 그래서 정리 때의 ++만으로 오래된 응답이 똑같이 버려진다.
- 90 언마운트 epoch++·타이머 해제 → **없앰**. 53의 정리가 언마운트 때 같은 일을 한다(중복).
- 104 drawRef 갱신 → useLatestRef.
- 105 stage ResizeObserver → abort 정리, deps [drawRef](고정).
- 118 video src 설정·해제 → abort 정리, deps 그대로.
  - ref 콜백은 검토했지만 하지 않았다. monitorFlow 테스트가 `ref.current`에 가짜 video를 넣는다.
- 123 video 맞추기 rAF·seeked·visibility → abort 정리.
- 144 자막 그리기 rAF 루프 → abort 정리.
- SubtitleCanvas 175 onError·onReady ref → useLatestRef 하나(`callbacks`).
- SubtitleCanvas 176 JASSUB 생성
  - 자체 AbortController 대신 래퍼 signal을 createSubtitleRenderer에 넘긴다. 정리는 abort 정리로 옮겼다.
  - 순서가 같다: 내부 abort listener가 먼저 등록돼 먼저 돌고, 그 뒤 renderer=null·destroy·remove가 돈다.
- SubtitleCanvas 198 트랙 교체 → signal.aborted로 결과 버리기.
- **남김**: 61(미리보기 요청 예약), 154(멈춤 상태 맞추기·그리기). 아래 C 참고.

### TastePanel.tsx 12 → 3
- 112 currentRef, 184 refreshRef, 222 runRef(매 커밋 재할당), 271 resultsRef, 334 next(runNext) → useLatestRef 하나 `latestRef = { current, results, run, runNext, refresh }`.
  - `run`·`runNext`·`refresh`는 함수 선언(hoisting)으로 바꿨다. 그래서 dispatch(useCallback)보다 앞에서 latestRef를 만들 수 있다.
  - runNext는 원래 useCallback이었지만 identity에 기대던 곳(334 effect)이 없어졌다.
  - 이름을 `latest`로 두면 React Compiler가 ref로 보지 못한다(preserve-manual-memoization 오류). 그래서 `latestRef`로 했다.
- 251 구간(segmentKey) 변경 → 상태 기계 dispatch → **없앰. 핸들러로 옮김.**
  - resultStart를 바꾸는 곳은 `generate()` 하나다. 거기서 centis 구간이 달라질 때만 segmentRef 갱신, changeStart, resultsChanged를 dispatch한다. 원래 effect와 같은 값(`centis(at)/100`, modelRef)을 쓴다.
  - 마운트 때의 dispatch(changeStart null은 변화 없음, resultsChanged는 빈 목록)는 사라졌다. 같은 마운트에 모델 effect가 resultsChanged를 다시 보내므로 상태는 같다.
  - mutation: generate의 changeStart dispatch를 빼면 tastePanel 테스트 4건이 실패한다. 확인 뒤 원복했다.
- 186 원곡 Audio 요소 → abort 정리.
- 289 언마운트 close dispatch → useAbortableEffect + abort 정리, deps [dispatch].
- 290 재생 위치 100ms interval → abort 정리, deps [playing].
  - useInterval은 매 커밋 layout effect 1개가 늘어 쓰지 않았다.
- **남김**: 183(목록 불러오기), 276(모델 변경 → dispatch), 283(active·stopToken → 정지). 아래 D 참고.

### LyricsEditor.tsx 5 → 1
- 64 확인 창 취소 → `useReleaseEffect(() => cancelConfirmation(), deps)`. T3b ExportModal과 같은 형태다.
  - 원래는 마운트 때도 cancel을 불렀다(열린 창이 없어 할 일 없음). 지금은 언마운트 때도 부른다(useConfirm 자신도 언마운트 때 정리함).
- 66 가사 불러오기 → signal로 결과 버리기.
- 74 지연 나누기 → signal로 결과 버리기, 타이머는 abort 정리.
- 99 onStepChange → **없앰. 핸들러로 옮김.**
  - step은 핸들러 세 곳(파일 불러오기, 다음, 이전)에서만 바뀐다. `goToStep(n)`에서 setStep과 onStepChange를 함께 부른다.
  - 마운트 때의 'paste' 알림은 사라졌다. 부모 MakeModal의 lyricsStep 초기값이 'paste'이고, LyricsEditor는 MakeModal 안에서 다시 마운트되지 않는다(lyricsMounted가 false로 돌아가지 않음).
  - mutation: 알림을 빼도 실패하는 테스트가 없다. **onStepChange를 덮는 테스트가 없다.**
- **남김**: 98 onDirtyChange. 아래 E 참고.

### useMixer.ts 13 → 9
- 86 position·playing·onSaved·controls ref 동기화
  - position·onSaved·controls → useLatestRef 하나(`latest`).
  - playingRef는 핸들러도 직접 쓰는 ref라 useLatestRef(읽기 전용)로 옮길 수 없다. 그래서 동기화 effect를 없앴다. 대신 ref를 쓰지 않고 setPlaying(false)만 하던 세 곳(107 effect, 115 정리, start()의 catch)에서 `playingRef.current = false`를 함께 쓴다.
  - playing state를 바꾸는 곳은 useMixer뿐이다(EditorScreen은 선언과 전달만 함). 그래서 ref는 "마지막으로 요청한 값"이 되고, 커밋 뒤에는 늘 state와 같다.
- 174 peak 지연 요청 → abort 정리(타이머 해제 + 자체 abort).
- 185 재생 키 목록 → signal을 playbackKeys에 넘기고 signal.aborted로 결과 버리기.
- 200 재생 위치 rAF 루프 → abort 정리, deps 그대로.
- **남김(9)**: 107, 115, 146, 152, 171, 195, 215, 235, 246. 아래 A·B 참고.

## 남긴 effect (plain useEffect 15개)와 선택지

원칙(signal을 실제로 쓰는 것만 래퍼, 알림·내부 커밋 반응·동기 setState는 없앤다)으로 보면, 아래는 래퍼로 감쌀 수 없다. 그렇다고 이번 범위(T3b 파일 수정 금지, 동작 변경 금지) 안에서 없앨 길도 찾지 못했다.

- **A. 외부 객체에 상태 밀어 넣기(정리 없음)**: useMixer 146 `engine.setControls(controls)`, 171 `engine.setReduction`, Monitor 154(멈춤 상태에서 video.currentTime 맞추기·그리기).
  - React 문서의 정석 예(map.setZoomLevel)와 같은 "외부 시스템 동기화"인데, 해제할 것이 없어 signal을 쓸 일이 없다.
  - 선택지 1: "정리 없는 외부 동기화" 전용 래퍼를 hooks/에 둔다. 이름만 바꾼 useEffect가 될 위험이 있다.
  - 선택지 2: 상태를 바꾸는 모든 지점(setTrack·로딩 완료·렌더 중 조정 등)에서 엔진을 직접 부른다. controls는 렌더 중 조정(useMixer 98·149)에서도 바뀌므로 그 경로를 다시 짜야 한다.
- **B. 동기 setState가 있는 effect**: useMixer 115(엔진 생성 실패 시 setLoad·setError), 152(가이드 로딩 시작 setGuideLoading(true)).
  - 그 밖의 부분은 signal로 옮길 수 있는 비동기 로딩이다.
  - 선택지 1: 115는 엔진 생성 실패를 렌더에서 알 수 있는 형태로 바꾼다(예: 생성 시도를 상태로 둠). 152는 guideLoading을 "로딩 중인 가이드 키" 같은 파생 값으로 바꾼다.
  - 선택지 2: 시작 setState만 microtask로 미룬다. 타이밍이 바뀐다.
  - 이 둘이 풀려야 eslint 임시 예외를 지울 수 있다.
- **C. prop 변화에 반응하는 일**: useMixer 107(visible이 꺼지면 audio 정지·ref 초기화·setPlaying(false)), 195(자동 키 적용), 215(반복 구간 맞추기), 235(저장된 가이드 음량 반영), 246(저장된 가이드 켜기·키 반영), Monitor 61(미리보기 요청 예약. 스로틀이라 abort-per-change로 바꾸면 동작이 달라짐).
  - 렌더 중 "이전 값 비교 후 set"으로 옮기려면 ref 읽기·쓰기(mixerPending·guideDirty·modeRef 등)와 DOM 호출(audio.pause)이 렌더 안에 들어간다. 그래서 그대로는 안 된다.
  - 선택지: 해당 ref들을 state로 바꾸는 재설계가 필요하다(재생 경로라 별도 태스크 권장).
- **D. 부모 prop에 반응해 상태 기계 dispatch**: TastePanel 276(selectedModel), 283(active·stopToken), 183(api·song.id가 바뀌면 목록 불러오기. 원래 오래된 결과를 버리지 않는다).
  - 선택지: 부모(MakeModal, T3b 대상)가 모델 선택·정지 시점에 핸들러로 알리게 바꾼다. 183은 signal로 결과 버리기를 넣으면 래퍼로 옮길 수 있지만 동작이 바뀐다(오래된 응답을 버림).
- **E. 부모 알림**: LyricsEditor 98 onDirtyChange.
  - dirty는 비동기 결과(나누기 응답)로도 바뀌어서 핸들러로만 옮길 수 없다.
  - 선택지: 부모(MakeModal·EditorScreen, T3b 대상)가 dirty를 LyricsEditor 밖에서 계산하도록 끌어올린다.

## 실행 순서가 바뀐 곳 (보일 수 있는지 판단)

- **[ref 갱신 시점]** passive에서 layout으로 당겨졌다: SeekBar·PanelSeparator handlers, Monitor drawRef·SubtitleCanvas 콜백, TastePanel 5개 ref, useMixer position·onSaved·controls.
  - 읽는 곳은 핸들러·rAF·비동기 콜백뿐이다. 오히려 커밋과 passive 사이의 낡은 값 구간이 없어진다. 보이지 않는다고 판단한다.
- **[playingRef]** setPlaying(false)를 요청한 직후부터 ref가 false다. 원래는 다음 커밋의 passive까지 true로 남았다.
  - 그 사이에 beginScrub·selectMode가 불리면 원래는 "재생 중"으로 봤고 지금은 "멈춤"으로 본다. 창이 한 커밋보다 짧아 사람이 만들기 어렵다고 판단한다.
- **[TastePanel 생성]** 구간이 바뀌면 changeStart(엔진 정지·해제)가 커밋 뒤 effect가 아니라 [생성] 클릭 핸들러 안에서 즉시 돈다. 렌더도 한 번 줄어든다(effect의 setPlayer 재렌더가 없어짐).
  - 소리가 멈추는 시점이 1프레임 정도 빨라진다. 보이지 않는다고 판단한다.
- **[LyricsEditor 단계 알림]** 부모 lyricsStep이 커밋 뒤 effect가 아니라 같은 렌더에 바뀐다(재렌더 1회 감소). 그래서 푸터의 이전·건너뛰기 버튼이 1프레임 빨리 바뀐다.
- **[Monitor epoch]** 시작 시 epoch++를 지운 것은 위에 쓴 대로 결과가 같다.

## 바꾼 재생 경로 모음

- useMixer: 재생 위치 rAF 루프(200), playingRef 쓰기(107·115 정리·start catch), position·controls·onSaved ref(useLatestRef), peak·키 목록 요청(174·185).
- Monitor: video 맞추기 rAF 루프(123), 자막 그리기 rAF 루프(144), stage ResizeObserver(105), video src(118), epoch 정리(53·90), JASSUB 생성·트랙 교체(176·198).
- Timeline: 재생 따라가기 rAF(132), reveal rAF(137), wheel(163), 폭 측정(114), 상세 파형 요청(123).
- SeekBar·PanelSeparator: 핸들러 ref, 언마운트 정리.
- TastePanel: 재생 위치 interval(290), 상태 기계 effects 실행기(run), 구간 변경 dispatch(generate로 이동).
- 구독 수: 리스너·rAF·observer·interval은 걸고 푸는 deps가 HEAD와 같다. 구독 수와 재구독 빈도는 그대로다.
- 렌더 수: TastePanel 생성·LyricsEditor 단계 변경에서 각각 1회 줄었다. 그 밖에는 같다.
- 추가 비용: useAbortableEffect는 실행마다 AbortController 하나를 만든다. Timeline 132·137은 재생 중 매 프레임 다시 실행되므로(HEAD도 매 프레임 정리·재설정) 프레임당 AbortController 2개가 더 생긴다.

## 테스트

- 기존 테스트는 수정하지 않았다.
- mutation(확인 뒤 원복)
  - TastePanel generate의 changeStart dispatch 제거 → tastePanel.test 4건 실패
  - LyricsEditor goToStep의 onStepChange 제거 → 실패 0건(덮는 테스트 없음)

## 검증 (app 폴더)

```
pnpm typecheck; echo "EXIT=$?"                                → EXIT=0
pnpm lint; echo "EXIT=$?"                                     → EXIT=0
pnpm test > /tmp/claude-501/t3-test.log 2>&1; echo "EXIT=$?"  → EXIT=0 (Test Files 76 passed, Tests 826 passed)
node scripts/quality-baseline.mjs --detail                    → EXIT=0
```

baseline:

```
effects: 26 (13 files)
  9 useMixer.ts, 3 TastePanel.tsx, 3 hooks/useJobs.ts, 2 Monitor.tsx, 1 LyricsEditor.tsx,
  1씩 hooks/useAbortableEffect·useEventListener·useInterval·useJob·useLatestRef·useProjectCommands·useReleaseEffect·useUnmount
eslintDisable: 0 (0 files)
timers: 31 (16 files)
lineComments: 292 (50 files)
blockCommentLines: 702 (63 files)
bridgeAccess: 1 (1 files)
rendererTimers: 26
crossImports: 0
```

## 바꾼 파일

- src/renderer/src/features/editor/{useMixer.ts, Monitor.tsx, Timeline.tsx, TastePanel.tsx, SeekBar.tsx, PanelSeparator.tsx}
- src/renderer/src/features/songs/LyricsEditor.tsx
- eslint.config.js: 변경 없음(T3b 변경 그대로. useMixer 임시 예외 유지)
