# T4 r1 보고

브랜치 `chore/code-quality`, 커밋 없음. 시작점은 커밋 37225ad 위의 깨끗한 워킹트리다(시작 시 test EXIT=0, 78 파일·870 테스트, 로그 `/tmp/claude-501/t4-before-test.log`). 작업 전 eslint 설정 사본: `/private/tmp/claude-501/s/607838152618/scratchpad/t4/before/eslint.config.js`.

## 요약

- 검증 EXIT
  - typecheck EXIT=0
  - lint EXIT=0 (약 9초)
  - test EXIT=0 (79 파일, 877 테스트). 로그 `/tmp/claude-501/t4-test.log`
  - baseline EXIT=0
- baseline 변화
  - timers 31 → 11, rendererTimers 26 → 6. 남은 렌더러 6곳은 모두 `src/renderer/src/lib/scheduler.ts`다.
  - lineComments 289 → 288(Timeline의 rAF 정당화 주석 1줄 삭제).
  - effects 12, eslintDisable 0, blockCommentLines 701, bridgeAccess 1, crossImports 0은 그대로다.
- 렌더러에서 타이머 이름 grep(`setTimeout|setInterval|requestAnimationFrame|requestIdleCallback|clear…|cancel…`): `lib/scheduler.ts` 10줄 말고는 없다.
- 바뀐 파일
  - 새 파일: `src/renderer/src/lib/scheduler.ts`, `tests/scheduler.test.ts`
  - 제품 코드: `App.tsx`, `features/editor/{Monitor,PanelSeparator,TastePanel,Timeline}.tsx`, `features/editor/useMixer.ts`, `features/prepare/useModelInstalls.tsx`, `features/songs/{LyricsEditor.tsx,useSongController.ts}`, `features/start/StartScreen.tsx`, `hooks/useInterval.ts`, `lib/jobStream.ts`
  - 설정: `eslint.config.js`
  - 테스트: `tests/startFlow.test.tsx`(수정), `tests/timelineReveal.test.tsx`(테스트 1개 추가)
- 땜질 3곳(모두 Timeline)은 렌더 중 이전 값 비교로 바꿨다. 나머지 16곳은 진짜 스케줄링이라 `lib/scheduler.ts`로 옮겼다.
- 재생 위치만 바뀌는 커밋의 effect 수
  - EditorScreen: 2 그대로(`tests/editorCommitCost` 통과)
  - Timeline: 2 → 0
  - Monitor: 2 → 2
- rAF 루프 수·주기는 그대로다. 프레임 요청 수(160ms 동안) 전/후 측정값: Monitor(영상 배경) 10/10, Monitor(이미지 배경) 10/10, useMixer 재생 10/10.

## 1. 타이머별 표

- 줄 번호는 37225ad 기준이다. 짝이 되는 clear·cancel 줄은 괄호 안에 적었다.
- 분류: 진짜 = 진짜 스케줄링, 땜질 = 순서를 타이머로 덮던 것.

| # | 위치 | 분류 | 처리 | 순서·시점 변화 |
|---|---|---|---|---|
| 1 | App.tsx:345 `window.setInterval(check, 250)` (342, 348) | 진짜: 막힌 닫기 대기 폴링 | `interval(check, HELD_CLOSE_POLL_MS)`. 돌려받은 stop을 ref에 두고 check·useUnmount에서 호출 | 없음 |
| 2 | songs/useSongController.ts:71-72 `window.setTimeout(poll, 5000)` 연쇄 (73) | 진짜: 작업 중 곡 상태 5초 폴링 | `const poll = () => timeout(() => void refresh().then(poll), 5000, signal)` | 없음. `await refresh(); if (!aborted) 예약`이 `refresh().then(poll)`로 바뀌고, abort 확인은 timeout 안에서 한다(둘 다 마이크로태스크 1개 뒤) |
| 3 | songs/LyricsEditor.tsx:108 `window.setTimeout(parse, 180)` (124) | 진짜: 입력 디바운스 | `timeout(…, 180, signal)` | 없음 |
| 4 | prepare/useModelInstalls.tsx:71 `setTimeout(announce, 100)` (72) | 진짜: live region을 비운 뒤 다시 넣어 스크린리더가 다시 읽게 하는 지연 | `timeout(…, ANNOUNCE_DELAY_MS, signal)` | 없음 |
| 5 | start/StartScreen.tsx:79 `setTimeout(reject, 5000)` (77 타입, 81, 89) | 진짜: 폴더 설정 IPC 응답 시간 제한 | `stopDeadline = timeout(…, FOLDER_SETTINGS_TIMEOUT_MS, signal)`, finally에서 `stopDeadline()`. 지역 변수 `timeout`은 `deadline`으로 이름을 바꿨다 | 없음 |
| 6 | editor/useMixer.ts:200 `window.setTimeout(previewPeak, 250)` (205) | 진짜: 음량 계산 디바운스 | `timeout(…, 250, signal)`. abort 리스너에는 `abort.abort()`만 남김 | 없음(abort 때 타이머 정리 → 요청 중단 순서 유지) |
| 7 | editor/useMixer.ts:251·253·254 rAF 루프 (253, 256) | 진짜: 재생 위치 갱신 rAF | `frameLoop(tick, signal)` | 없음. frameLoop가 이 루프를 그대로 옮긴 것이다(아래 3장) |
| 8 | editor/useMixer.ts:349 `window.setTimeout(commitGuide, 600)` (347, 354) | 진짜: 가이드 음량 저장 디바운스 | `guideTimer.current = timeout(…, 600)`. ref에는 stop 함수를 둔다 | 없음. 언마운트 정리가 없던 것도 그대로다 |
| 9 | editor/PanelSeparator.tsx:68 rAF (44, 49) | 진짜: 끌기 미리보기를 프레임당 한 번으로 묶음 | `frame.current = nextFrame(…)`. 취소는 `frame.current?.()` | 없음 |
| 10 | editor/TastePanel.tsx:276 `globalThis.setInterval(…, 100)` (277) | 진짜: 맛보기 재생 위치 폴링 | `interval(…, 100, signal)` | 없음 |
| 11 | editor/Monitor.tsx:72 `window.setTimeout(preview, 150)` (59, 65) | 진짜: 자막 미리보기 요청 묶기 | `timer.current = timeout(…, PREVIEW_DELAY_MS)`. ref에는 stop 함수를 둔다 | 없음 |
| 12 | editor/Monitor.tsx:134-136 rAF 루프 A, 영상 맞추기+그리기 (136, 138) | 진짜: 재생 rAF | `if (playing) frameLoop(() => { sync(); draw() }, signal)` + 별도 visibilitychange 리스너 `sync(); if (!playing \|\| hidden) draw()` | 숨은 상태에서 프레임이 불릴 때만 다르다(3장) |
| 13 | editor/Monitor.tsx:144-146 rAF 루프 B, 그리기 (146, 148) | 진짜: 재생 rAF | `frameLoop(() => draw(), signal)` | 숨은 상태에서 프레임이 불릴 때만 다르다(3장) |
| 14 | editor/Timeline.tsx:125 `window.setTimeout(getWaveformRange, 150)` (130) | 진짜: 상세 파형 디바운스 | `timeout(…, 150, signal)` | 15~17이 중간 view 커밋을 없애서 디바운스 재시작이 줄어든다. 마지막 view 기준 150ms 뒤 요청이라는 결과는 같다 |
| 15 | editor/Timeline.tsx:134 rAF로 `setView` (135) | 땜질: 재생 따라가기 setState를 한 프레임 미룸 | 렌더 중 처리(4장) | 4장 |
| 16 | editor/Timeline.tsx:141 rAF로 reveal 처리 (142) | 땜질: 탐색 바 따라가기를 한 프레임 미룸 | 렌더 중 이전 값 비교(`handledReveal`를 ref → state로) | 4장 |
| 17 | editor/Timeline.tsx:151 `setTimeout(…, 0)` (152) | 땜질: setTimeout 0 | 렌더 중 이전 값 비교(`handledSelection`을 ref → state로) | 4장 |
| 18 | hooks/useInterval.ts:8 `setInterval` (9) | 래퍼 자체 | `return interval(() => latest.current(), delayMs)` | 없음 |
| 19 | lib/jobStream.ts:136 `setTimeout(reconnect, 1000)` (36 타입, 80, 93) | 진짜: 재연결 지연(비-React) | `this.stopReconnect = timeout(…, RECONNECT_DELAY_MS)`. restart·dispose에서 `this.stopReconnect?.()` | 없음 |

### 호출 대상 변화

- 원래 `window.setTimeout`·`window.setInterval`·`globalThis.setInterval`을 부르던 곳이 이제 scheduler 안의 전역 `setTimeout`·`setInterval`을 부른다.
- rAF는 scheduler 안에서 `window.requestAnimationFrame`·`window.cancelAnimationFrame`을 부른다.
- 렌더러(브라우저)에서는 `window === globalThis`라 같은 함수다.
- 테스트 환경에서는 차이가 난다. 테스트 대부분은 `window`를 `{ setTimeout, clearTimeout, … }`(가짜 타이머 그 자체)로 갈아끼운다. 영향받은 것은 startFlow 하나다(6장).

## 2. 래퍼 목록

### `src/renderer/src/lib/scheduler.ts` (새 파일, 29줄)

eslint에서 타이머 금지 예외는 이 파일 하나다.

- `timeout(callback, ms, signal?) => stop`
  - setTimeout을 건다. signal이 abort되거나 stop을 부르면 해제한다.
  - 이미 abort된 signal이면 예약하지 않는다.
  - 불린 뒤에는 signal에서 abort 리스너를 뗀다. 연쇄 폴링(#2)에서 리스너가 쌓이지 않게 하려는 것이다.
  - 사용처 9곳: #2~#6, #8, #11, #14, #19
- `interval(callback, ms, signal?) => stop`
  - signal·stop 처리는 timeout과 같다.
  - 사용처 3곳: #1, #10, #18
- `nextFrame(callback) => cancel`
  - rAF 한 번.
  - 사용처 1곳(#9). Rule of Three에 못 미치지만, 직접 호출을 린트가 막으므로 둘 곳이 필요했다.
- `frameLoop(tick, signal)`
  - 문서가 보이는 동안 프레임마다 tick을 부른다. tick 뒤 `document.hidden`이면 다음 프레임을 요청하지 않는다.
  - visibilitychange 때 프레임을 취소하고, 보이면 다시 시작한다.
  - abort 때 프레임 취소와 리스너 제거를 한다.
  - 사용처 3곳: #7, #12, #13

### `src/renderer/src/hooks/useInterval.ts`

- 기존 훅을 유지하고 내부만 `interval`로 바꿨다.
- 사용처는 RuntimePanel·SongJobProgress로 그대로다.

### React 쪽에 새 훅을 만들지 않은 이유

지시서 예시(`useTimeout`·`useAnimationFrame` 훅)와 다른 선택이라 따로 적는다.

- 렌더러 타이머 대부분(#2~#7, #10, #12~#14)은 이미 `useAbortableEffect` 콜백 안에서 그 effect의 signal에 묶여 있다. 그래서 signal을 받는 함수로 바꾸는 것이 effect 수·순서를 그대로 둔다.
- 기존 래퍼 패턴(`useLatestRef`)으로 훅을 만들면 렌더마다 layout effect가 1개 는다. Monitor(재생 위치마다 렌더)와 TastePanel(100ms마다 playhead 렌더)에서는 위치 커밋당 effect가 늘어난다.
- 핸들러에서 시작하는 타이머(#1, #8, #9, #11)는 상태로 바꾸면 렌더가 늘거나(App), 언마운트 정리가 새로 생겨 동작이 바뀐다(#8은 언마운트 뒤에도 저장되던 흐름).
- 판단: hooks/에 새 훅이 Rule of Three를 채우는 곳이 없다. 선택지는 9장에 적었다.

## 3. 재생 경로 변경 모음

- **useMixer 재생 위치 rAF(#7)**
  - 원래 tick·visibility·시작·abort 코드를 그대로 frameLoop로 옮겼다. 순서 차이는 없다.
  - 측정: 재생 중 160ms마다 프레임 요청 전/후 10,10,10 / 10,10,10.
- **Monitor 루프 A, 영상 배경(#12)**
  - 루프 수: 재생 중 1개 그대로. 프레임 요청 160ms 동안 10 → 10.
  - visibilitychange 리스너: 재생 중 1개 → 2개(frameLoop의 것 + 맞추기·그리기용). 멈춤 상태에서는 1개 그대로.
  - visibilitychange 순서
    - 원래: 취소 → sync → (재생 중이고 보이면) 재시작, 아니면 draw
    - 지금: 취소·재시작(frameLoop 리스너) → sync → (멈춤이거나 숨음이면) draw
    - rAF는 이벤트 안에서 동기로 불리지 않으므로 결과는 같다고 판단했다.
  - 발생 조건: 문서가 숨은 상태에서 rAF가 불렸을 때.
    - 전: 플레이어를 pause하고 루프를 멈춘다.
    - 후: sync()를 부른다(숨음이면 pause, 영상이 어긋났으면 위치 맞춤). draw를 부르고 루프를 멈춘다.
    - 플레이어가 멈추고 루프가 서는 최종 결과는 같다.
    - Chromium은 숨은 문서에서 rAF를 보통 부르지 않고 visibilitychange가 먼저 취소하므로 드문 경로라고 판단했다(앱에서 재현해 보지는 않았다).
- **Monitor 루프 B, 이미지·색 배경(#13)**
  - 루프 수: 1개 그대로. 프레임 요청 160ms 동안 10 → 10.
  - visibilitychange 리스너 1개 그대로.
  - 발생 조건: 숨은 상태에서 rAF가 불렸을 때.
    - 전: 그리지 않고 멈춘다.
    - 후: 한 번 그리고 멈춘다(문서가 숨은 상태라 보이지 않는다).
- **Monitor 미리보기 요청 묶기(#11)**: 시점 변화 없음.
- **Monitor 위치 커밋 effect**: 2 → 2.
- **TastePanel playhead 100ms 폴링(#10)**
  - 주기·정지 조건(playing false 또는 언마운트) 그대로.
  - playhead 커밋당 effect 수 변화 없음(effect deps `[playing]` 그대로).
- **Timeline 재생 따라가기·탐색 바 따라가기·선택 블록 보이기(#15~#17)**: 4장.
  - Timeline 위치 커밋당 effect 2 → 0. 따라가기 두 effect의 deps에 position이 있어 재생 중 매 프레임 돌던 것이 없어졌다.
  - 측정: 재생 중, 위치가 구간 안일 때 커밋 3번 각각 전 2,2,2 / 후 0,0,0.
- **SeekBar**: 바꾸지 않았다.
- **측정 방법**
  - 임시 테스트 파일(`tests/zzT4Measure.test.tsx`, mixer.test 복제본 `tests/zzMixerMeasure.test.tsx`)로 effect와 rAF 요청을 셌다.
  - 37225ad의 Timeline·Monitor·useMixer를 잠시 넣어 전 값을 재고 되돌렸다(cmp 같음).
  - 임시 파일은 지웠다. 사본은 scratchpad `t4/`에 있다.

## 4. 땜질 → 구조 (Timeline)

`Timeline.tsx` 렌더 중, view 계산 직후에 한 묶음으로 처리한다.

1. 선택 블록 처리 표시 키 `${index}:${selectionVersion}`가 처리되지 않았고 글자 범위가 있으면
   - 처리 표시를 한다.
   - 범위가 현재 view 밖이면 목표 view를 선택 범위 가운데로 정한다.
2. reveal이 처리 값과 다르면 처리 표시를 한다.
3. (재생 중이거나 reveal 처리 중)이고 위치가 목표 view 밖이면, 목표를 `windowAt(position - span*0.1, span, duration)`로 정한다.
4. 목표가 현재 view와 값으로 다르면(`Object.is` 비교) `setView`한다.

구간 안 판정식은 원래 식(`a >= view[0] && b <= view[1]`)의 부정을 그대로 썼다. 원래 effect 세 개와 정당화 주석 1줄은 지웠다.

건별 before/after와 발생 조건:

- **재생 따라가기(#15)**
  - 발생 조건: 재생 중 위치가 보는 구간 밖으로 나갈 때.
  - 전: 위치 커밋(구간 밖이라 재생 헤드 막대가 그려지지 않음) → 다음 프레임에 view 이동 커밋. 2커밋, 1프레임 동안 재생 헤드가 없다.
  - 후: 같은 렌더에서 view가 이동한다. 1커밋, 재생 헤드가 끊기지 않는다.
  - 최종 view 값은 같은 식이라 같다.
- **곡 길이를 넘는 위치(#15의 경계)**
  - 발생 조건: 재생 중 위치가 어떤 view로도 담을 수 없는 값일 때(예: duration보다 큼).
  - 전: 같은 값의 새 배열로 매 프레임 setView → 매 프레임 재렌더.
  - 후: 값이 같으면 setView하지 않는다.
  - 화면은 같다(끝 구간에 머문다).
- **탐색 바 따라가기(#16)**
  - 발생 조건: 탐색 바로 구간 밖 위치로 옮길 때(reveal 증가).
  - 전: 위치 커밋 → 다음 프레임에 view 이동. 그 사이 위치가 또 바뀌면 다시 계산했다.
  - 후: 같은 렌더에서 그때 위치로 이동한다.
  - 최종 view는 같다.
- **선택 블록 보이기(#17)**
  - 발생 조건: 선택 블록(또는 selectionVersion)이 바뀌었고 그 범위가 구간 밖일 때. 선택이 있는 채로 마운트할 때 포함.
  - 전: 선택 커밋 → setTimeout 0 뒤 view 이동 커밋. 그 사이 화면에 옛 구간이 그려질 수 있다.
  - 후: 같은 렌더에서 이동한다(마운트면 첫 화면부터 선택 구간).
  - 최종 view는 같다.
- **둘이 겹칠 때**
  - 발생 조건: 재생 중 구간 밖 선택이 같은 렌더에 겹칠 때.
  - 전: 선택 이동(setTimeout 0) → 재렌더 → 따라가기(rAF)가 다시 평가되어 재생 헤드 쪽으로 이동.
  - 후: 선택 목표를 먼저 계산하고 따라가기가 그 목표 기준으로 덮는다. 최종 view는 재생 헤드 쪽으로 같다.

## 5. eslint

### 규칙

- `no-restricted-globals`: setTimeout·clearTimeout·setInterval·clearInterval·requestAnimationFrame·cancelAnimationFrame·requestIdleCallback·cancelIdleCallback.
- `no-restricted-properties`: `window.`·`globalThis.` + 위 8개(16항목). `const { setTimeout: later } = window` 구조분해도 걸린다.
- 메시지(TIMER_MESSAGE):
  - 이유: "타이머로 순서·레이스를 덮지 않는다."
  - 대안: "렌더 후 작업은 ref 콜백·이벤트 핸들러·렌더 중 계산으로 하고, 진짜 지연·주기·프레임 작업은 @/lib/scheduler(timeout·interval·nextFrame·frameLoop)나 @/hooks/useInterval로 쓴다."
- 범위: `src/renderer/**`만. main·preload·shared는 그대로다(main 타이머 5곳은 범위 밖).

### 블록 정리(flat config 덮어쓰기 대응)

- 렌더러 import 경계·effect 금지·bridge 금지·래퍼 syntax 규칙을 담던 세 블록을 없앴다.
  - 원래 세 블록: renderer 전체 imports, hooks 밖 imports+properties, bridge 밖 syntax.
- 겹치지 않는 네 파일 묶음으로 나눴다.
  - 렌더러 일반(hooks/·scheduler·bridge 제외)
  - hooks/
  - scheduler.ts
  - bridge.ts
- 묶음마다 `rendererRules(owns)`가 같은 규칙 이름 4개의 목록 전체를 공유 상수로 만든다.
  - 공유 상수: RENDERER_IMPORTS, EFFECT_IMPORT, EFFECT_PROPERTIES, TIMER_GLOBALS, TIMER_PROPERTIES, BRIDGE_SYNTAX, WRAPPER_SYNTAX
  - 한 파일에 같은 규칙을 두 객체가 주는 일이 없다.
  - 도구 제약 주석 1줄: "flat config는 같은 규칙을 뒤 설정 객체가 통째로 덮으므로, 렌더러 파일을 겹치지 않는 묶음으로 나눠 묶음마다 규칙 목록 전체를 넣는다."
- T3d LOW 해결: bridge.ts는 전에 `no-restricted-syntax`가 아예 없었다. 지금은 래퍼 selector 6개를 받는다(bridge 3개만 빠짐).

### `eslint --print-config` 최종 규칙 (전부 severity 2)

| 파일 | imports | properties | globals | syntax |
|---|---|---|---|---|
| 렌더러 일반(`features/editor/SeekBar.tsx`, `lib/jobStream.ts`) | patterns 4 + react effect 3개 | effect 3 + 타이머 16 | 타이머 8 | 9 (bridge 3, signal 1, 알림 1, 별칭 3, 네임스페이스 1) |
| hooks/(`hooks/useInterval.ts`) | patterns 4, paths 없음 | 타이머 16 | 타이머 8 | 9 |
| `lib/scheduler.ts` | patterns 4 + react effect 3개 | effect 3 | 없음(빈 목록) | 9 |
| `lib/bridge.ts` | patterns 4 + react effect 3개 | effect 3 + 타이머 16 | 타이머 8 | 6 (bridge 0) |

작업 전 설정으로 같은 명령을 돌린 결과:

- SeekBar: imports(paths react, patterns 4), properties 3, globals 없음, syntax 9
- hooks/useInterval: imports(patterns 4), properties 없음, globals 없음, syntax 9
- bridge.ts: imports(paths react, patterns 4), properties 3, globals 없음, syntax 없음

설정 파일을 임시로 앱 폴더에 복사해 돌리고 지웠다. 결과 JSON은 scratchpad `t4/pc-*.json`(후)·`t4/pcb-*.json`(전)에 있다.

### 규칙 확인(임시 코드, 끝나고 cp 원복·cmp 같음)

- `features/editor/SeekBar.tsx` 끝에 `setTimeout(() => {}, 0)`·`window.requestAnimationFrame(() => {})` → `pnpm lint` EXIT=1, 두 줄 모두 걸림. 메시지는 아래와 같다.
  - `96:1 error Unexpected use of 'setTimeout'. 타이머로 순서·레이스를 덮지 않는다. 렌더 후 작업은 … @/hooks/useInterval로 쓴다  no-restricted-globals`
  - `97:1 error 'window.requestAnimationFrame' is restricted from being used. 타이머로 순서·레이스를 덮지 않는다. … no-restricted-properties`
- 추가 확인(`npx eslint --max-warnings 0 <파일>`)

| 경우 | EXIT | 걸린 규칙 |
|---|---|---|
| 일반 파일: `globalThis.setInterval`, `const { setTimeout: later } = window`, `requestIdleCallback`, `clearTimeout`, `import { useEffect }`, `R.useEffect` | 1 | properties(globalThis·window 구조분해·R.useEffect), globals(requestIdleCallback·clearTimeout), imports(useEffect) |
| hooks/useInterval.ts: `setTimeout`, `window.cancelAnimationFrame`, `useEffect` | 1 | globals·properties(타이머만). useEffect는 effect 규칙에 걸리지 않음(임시 함수 이름 때문에 rules-of-hooks만 걸림) |
| lib/scheduler.ts: `setTimeout`, `window.requestIdleCallback`, `globalThis.clearInterval`, `import { useEffect }` | 1 | 타이머 3개는 안 걸림. useEffect import만 imports에 걸림 |
| lib/bridge.ts: `import { useApplyEffect as useSync }`, `window.thebooth`, `setTimeout`, `window.setTimeout` | 1 | syntax(래퍼 별칭), globals, properties. `window.thebooth`는 안 걸림 |
| src/main/writeProbe.ts: `setTimeout` | 0 | — |

- 막지 않은 우회(알려진 한계):
  - `self.setTimeout`, `document.defaultView.setTimeout`
  - 구조분해 뒤 별칭 호출 자체(구조분해 줄만 걸림)
  - `queueMicrotask`·`Promise.resolve().then`으로 미루기(타이머가 아니라 범위 밖)

## 6. 테스트 수정·추가

- **`tests/startFlow.test.tsx` (수정)**
  - 바꾼 것: 막힌 닫기 대기 폴링을 손으로 돌리던 `window.setInterval`·`window.clearInterval` 스텁을 `vi.stubGlobal('setInterval'/'clearInterval', …)`로 옮겼다. 설명 주석의 "window." 세 글자를 지웠다. 단언은 바꾸지 않았다.
  - 이유: App(#1)이 scheduler의 `interval`을 거쳐 전역 setInterval을 부르게 되어 window 스텁을 지나지 않는다. 렌더러에서는 같은 함수다.
  - 바꾸기 전 실패: 4개. close-request 막힘, 떠나기 확인 중 close-request, 저장 대화상자 중 닫기, busy 막힘 대기.
  - mutation: check에서 `heldClose.current?.()`를 빼면 이 파일 4개 실패 EXIT=1 → 원복 cmp 같음.
  - 이 파일은 App만 얕게 그리므로 다른 interval(RuntimePanel 등)은 이 스텁에 들어오지 않는다.
- **`tests/timelineReveal.test.tsx` (테스트 1개 추가)**
  - 추가: `재생 중 위치가 보는 구간 밖으로 나가면 따라가고, 곡 길이를 넘은 위치에서는 끝 구간에 머문다`. `playing` 변수를 더했다.
  - 이유: 재생 따라가기(#15)는 전에도 테스트가 없었다. 37225ad Timeline에서 따라가기 effect를 꺼도 전체 870개가 그대로 통과했다(EXIT=0).
  - 37225ad Timeline으로도 통과한다(EXIT=0). 구현이 아니라 동작을 단언한다.
  - mutation(되돌린 뒤 cmp 같음):
    - 따라가기 끔: EXIT=1, 이 테스트만 실패
    - 같은 값 비교를 참조 비교(`target !== view`)로: EXIT=1, "렌더 중 상태 변경이 멈추지 않습니다"
- **`tests/scheduler.test.ts` (새 파일, 6개)**
  - 다루는 것: timeout(지연·리스너 제거·abort·stop·이미 abort), interval(signal·stop), nextFrame(한 번·취소), frameLoop(프레임마다·숨김 정지·다시 보임·abort 리스너 제거·숨은 채 시작·프레임 중 숨음).
  - mutation 8개 모두 EXIT=1, 각각 원복 cmp 같음:
    - S1 frameLoop 재요청 안 함
    - S2 timeout이 signal 무시
    - S3 interval이 signal 무시
    - S4 불린 뒤 리스너 안 뗌
    - S5 이미 abort 확인 없음
    - S6 visibility 재시작 안 함
    - S7 nextFrame 취소 무효
    - S8 숨은 채 시작해도 요청
  - S3는 이 파일 없이는 전체 테스트가 잡지 못했다. 37225ad TastePanel의 clearInterval을 빼도 전체 통과였으니 원래부터 있던 공백이다.
- 고치지 않은 것
  - `tests/folderGate.test.tsx`의 window 스텁 `setInterval: () => 0, clearInterval: () => {}`: 이제 쓰이지 않지만 실패하지 않아 그대로 뒀다.
  - `tests/editorFlow.test.tsx:198`·`:823` `await vi.advanceTimersByTimeAsync(1)`: 선택 블록 setTimeout 0을 기다리던 줄로 보이며 이제 필요 없지만 무해해 그대로 뒀다.
- 기존 테스트 단언을 약하게 만든 곳은 없다.

## 7. 검증 EXIT (app 폴더, 최종 상태)

```
pnpm typecheck; echo "EXIT=$?"                                → EXIT=0
pnpm lint; echo "EXIT=$?"                                     → EXIT=0
pnpm test > /tmp/claude-501/t4-test.log 2>&1; echo "EXIT=$?"  → EXIT=0 (Test Files 79 passed, Tests 877 passed)
node scripts/quality-baseline.mjs --detail                    → EXIT=0
```

- 최종 git status
  - ` M` 15개: eslint.config.js, 제품 코드 12, startFlow.test.tsx, timelineReveal.test.tsx
  - `??` 2개: lib/scheduler.ts, tests/scheduler.test.ts
- 임시 측정·fixture 파일은 남지 않았다.

## 8. baseline

```
effects: 12 (10 files)          (변화 없음, 모두 hooks/)
eslintDisable: 0 (0 files)
timers: 11 (5 files)
  6	src/renderer/src/lib/scheduler.ts
  2	src/main/sidecar.ts
  1	src/main/processTree.ts
  1	src/main/runtimeProgress.ts
  1	src/main/writeProbe.ts
lineComments: 288 (50 files)    (289 → 288, Timeline 3 → 2)
blockCommentLines: 701 (63 files)
bridgeAccess: 1 (1 files)
rendererTimers: 6               (26 → 6)
crossImports: 0
```

전후 timers(렌더러):

- 전: Monitor 7, useMixer 5, Timeline 4, useSongController 2, App 1, PanelSeparator 1, TastePanel 1, useModelInstalls 1, LyricsEditor 1, StartScreen 1, useInterval 1, jobStream 1
- 후: scheduler 6

## 9. 결정이 필요한 점·하지 않은 것

1. **React 쪽 래퍼 위치(지시서 예시와 다름)**
   - React 컴포넌트도 hooks/ 훅이 아니라 `@/lib/scheduler` 함수를 effect signal이나 핸들러 stop과 함께 직접 부른다. 이유는 2장 끝에 적었다.
   - 선택지:
     - (a) 지금대로 둔다.
     - (b) 재생과 무관한 곳(#1 App, #4 useModelInstalls 등)만 훅으로 감싼다. 렌더나 effect가 조금 늘어난다.
     - (c) 린트 메시지·hooks/ 위치 규칙에 "effect 안의 지연은 scheduler(signal)"를 명시한다.
2. **`nextFrame`은 사용처 1곳이다.** 직접 호출 금지 때문에 둔 얇은 함수다.
3. **Monitor 루프 A의 visibilitychange 리스너가 재생 중 1 → 2개다**(3장). 줄이려면 frameLoop에 "가시성 바뀜 콜백" 인자를 더해야 한다. 사용처 1곳이라 넣지 않았다.
4. **앱 실제 실행·after 캡처(Playwright)는 하지 않았다.**
   - 지시서 검증 항목이 아니었다.
   - 재생 중 타임라인 따라가기, 탐색 바 따라가기, 문제 블록 이동, 모니터 재생, 창 숨김·복귀는 앱에서 확인할 흐름이다.
5. 새 코드 주석은 eslint 도구 제약 1줄뿐이다. Timeline의 rAF 정당화 주석 1줄은 지웠다.
