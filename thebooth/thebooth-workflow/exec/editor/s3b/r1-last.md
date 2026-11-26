# editor/s3b r1 — 실행 보고 (executor)

브랜치 `feat/editor-seek-resize`, 커밋 안 함. 모든 경로는 `thebooth-code/app/` 기준.

## 1. 변경 파일
- 수정: `src/renderer/src/features/editor/EditorScreen.tsx`. 탐색 바를 붙이고, 경계 두 개를 넣고, 인스펙터 폭·타임라인 높이 상태와 저장, `monitorFits` 측정에서 타임라인 최대도 함께 계산.
- 수정: `src/renderer/src/features/editor/Timeline.tsx`. `detailHeight`(px)·`reveal` prop 추가, 탐색 바로 옮긴 위치를 따라가는 effect 추가.
- 수정: `src/renderer/src/features/editor/useMixer.ts`. 호출 세션이 넣은 `beginScrub`/`scrubTo`/`endScrub`을 그대로 쓰고, 끄는 중에는 `audioTime`·`audioEnd`를 무시하게 고침(아래 "이어받은 코드에서 고친 것").
- 새 파일: `src/renderer/src/features/editor/SeekBar.tsx`. 호출 세션이 시작한 파일. 콜백을 최신 참조로 부르게 고치고, 렌더 중 ref 접근을 없애고(lint 오류), 최소 폭을 `min-w-32`로 바꿈.
- 새 파일: `src/renderer/src/features/editor/PanelSeparator.tsx`. 경계 컴포넌트(포인터 캡처, rAF 미리보기, 키보드, 더블클릭).
- 새 파일: `src/renderer/src/features/editor/panelLayout.ts`. 순수 함수(clamp, 최대·기본 계산, localStorage 읽기·쓰기).
- 테스트: `tests/mixer.test.tsx`(끌기 6개 추가), 새 파일 `tests/seekBar.test.tsx`, `tests/panelLayout.test.ts`, `tests/panelSeparator.test.tsx`, `tests/timelineReveal.test.tsx`, `tests/editorLayout.test.tsx`.
- 기존 테스트 기대값은 하나도 바꾸지 않음. `package.json`·lock·사이드카·main·preload도 손대지 않음.

### 이어받은 코드에서 고친 것
1. **useMixer `audioTime`/`audioEnd`**
   - 원곡 모드에서 블록 반복 중 반복 구간 밖으로 끌면, `<audio>`의 timeupdate 때문에 `audioTime`이 `currentTime`을 블록 시작으로 되돌렸음(끄는 도중 위치가 튐).
   - 끄는 중이면 두 함수가 아무것도 하지 않게 함. 위치는 탐색 바가 정함.
   - 이 가드를 되돌리면 원곡 모드 테스트가 실패하는 것을 확인함.
2. **SeekBar 창 리스너**
   - 창 `pointerup` 리스너는 누른 순간의 렌더에서 만든 `onEnd`를 붙잡고 있었음. 그래서 놓을 때 오래된 `endScrub`(오래된 `load`·`reduction`·`repeating`)이 불릴 수 있었음.
   - 이제 `handlers` ref로 항상 최신 콜백을 부름.
3. **SeekBar 렌더 중 ref 쓰기**
   - `if (!active.current) latest.current = position`가 `react-hooks/refs` lint 오류였음.
   - 시작 위치를 `begin()`에서 잡도록 옮김.

## 2. 판단 사항

**`Slider` 사용 여부**
- `@thewrong/ui` `Slider`(네이티브 range)를 씀.
- `aria-label="재생 위치"`, `formatValue`로 읽기 값 `m:ss.cc / m:ss.cc`, `step=0.01`.
- 포인터 시작·끝은 `onPointerDown`과 창의 `pointerup`/`pointercancel`로 받음. 네이티브 range라 포인터 캡처를 직접 걸지 않고, 창 리스너가 창 밖에서 놓는 경우를 처리함.

**탐색 바 최소 폭: 128px(`min-w-32 flex-1`)**
- 이유: 720px 폭 서랍 모드에서 버튼 3개와 시각 표시를 놓고도 한 줄에 들어가는 값으로 추정했음. 실측은 안 함.
- 예외: 모니터를 펼칠 수 없을 때 "공간이 부족해 펼칠 수 없습니다." 문구가 붙으면 줄이 넘칠 수 있고, 그러면 탐색 바가 다음 줄로 내려감(가로 넘침은 아님).
- 이 경우 컨트롤 줄이 높아져 `monitorFits` 판단에 조금 이력(hysteresis)이 생길 수 있음. 문구는 이미 접힌 상태에서만 보이므로 접힘·펼침이 번갈아 바뀌지는 않음. 실측 안 함.

**키 값: 권장값 그대로**
- ←/→(↑/↓도) 5초, Shift 1초, Home/End는 처음·끝.
- PageUp/PageDown은 네이티브 동작을 그대로 두어 즉시 `seek`가 됨.

**키를 누르고 있을 때 처리(지시서 "즉시 `mixer.seek`"와 다름)**
- keydown에서 끌기와 같이 `beginScrub`(소리 멈춤), 자동 반복 keydown마다 `scrubTo`(시계·위치만 이동), keyup 또는 blur에서 `endScrub`(재생 중이었으면 이어 재생, 반복 범위 규칙도 적용).
- 이유: 매 자동 반복(약 30Hz)마다 `seek`하면 소스를 매번 멈췄다 다시 시작해 소리가 지직거림.
- 한 번 눌렀다 떼면 결과는 `seek`와 같음(그 위치에서 이어 재생).

**보는 구간 이동: 권장 규칙 그대로**
- 재생 중 따라가기와 같은 `windowAt(position - span*0.1, span, duration)`.
- 탐색 바가 위치를 옮길 때마다(`onMove`·`onEnd`) `reveal` 값을 하나 올리고, Timeline은 그 값이 바뀌었는데 재생 헤드가 보는 구간 밖이면 rAF에서 보는 구간을 옮김.
- 탐색 바가 아닌 위치 변화(멈춘 상태에서 다른 수단으로 옮긴 경우)는 지금처럼 따라가지 않음.
- 미니맵 동작은 바꾸지 않음.

**인스펙터 폭**
- 기본 320, 최소 260, 최대 `min(560, 창 폭 - 480)`(왼쪽 열 최소 480).
- 세로 경계는 창 폭 1100 이상에서만 보이므로 실제 최대는 항상 560.

**타임라인 상세 높이**
- 최소: 112, 높이 640 미만이면 80.
- 최대: `창 높이 - (상단 바 + 재생 컨트롤 + 믹서 + 타임라인 중 상세 트랙을 뺀 나머지) - 176`(모니터 160 + 여백 16).
- `monitorFits` 측정과 같은 effect에서 같은 "나머지 높이"로 계산함. `monitorFits`는 지금처럼 최소값으로 판단(`나머지 + 최소 + 176 <= 창 높이`).
- 사용자가 키운 높이는 항상 최대 안으로 잘리므로, 타임라인을 키워서 모니터가 자동으로 접히지 않음.
- 측정 전(첫 렌더)에는 `창 높이 - 176`을 임시 최대로 씀.

**저장**
- 키 하나: `localStorage` `thebooth.editor.layout.v1` = `{ inspectorWidth?, timelineHeight? }`.
- 놓을 때·키보드 조작 뒤·더블클릭(그 항목 삭제)에만 씀. 끄는 동안에는 쓰지 않음.
- 읽을 때 걸러내는 값: 깨진 JSON, 객체가 아닌 값, 범위 밖 값(인스펙터는 260~560 밖, 타임라인은 80~4000 밖). 두 항목이 다 비면 키를 지움. `localStorage` 예외는 무시함.
- 창이 줄면 화면 값만 최대 안으로 줄이고 저장값은 그대로 둠.

**경계 조작**
- 경계는 레이아웃 자리를 차지하지 않는 절대 위치 띠임(세로 8px, 가로 8px). 그래서 경계를 숨기거나 보여도 `monitorFits` 측정이 흔들리지 않음.
- 키 방향: 세로 경계는 ←가 인스펙터 넓히기·→가 좁히기, 가로 경계는 ↑가 타임라인 키우기·↓가 줄이기. 16px, Shift 64px.
- 끄는 동안: `document.body`에 `col-resize`/`row-resize` 커서와 `user-select: none`을 걸고, 놓으면 풂.
- 갱신 빈도: 미리보기 갱신은 rAF당 한 번.
- 접근성: `role="separator"`, `aria-orientation`·`aria-label`·`aria-valuenow`/`min`/`max`(px), `tabIndex=0`.
- 포커스 표시: 경계 선이 `focus-visible`에서 보임(hover면 반투명).

**JASSUB resize: 바꾸지 않음**
- 지금 `ResizeObserver`가 매 프레임 `resize`함.
- 재 보고 판단하라는 항목인데 실제 앱에서 재지 못해 그대로 둠. 실측은 호출 세션 몫.

**상세 파형 요청**
- 인스펙터 폭을 바꿔도 타임라인은 전체 폭이라 track 폭이 그대로이고, 타임라인 높이를 바꿔도 폭은 그대로임.
- 따라서 `getWaveformRange` effect 의존값(`view`, `width`)이 바뀌지 않아 요청이 늘지 않음. 코드로만 확인했고, 네트워크 실측은 안 함.

## 3. 사용자에게 보이는 동작 변화

**탐색 바(새로 생김)**
- 재생 컨트롤 줄
  - before: 시각 표시만 있었음.
  - after: 시각 표시 오른쪽에 곡 전체 탐색 바가 남는 폭을 채움.
- 파형이 아직 없을 때(길이 0)
  - after: 탐색 바가 꺼져 있음.
- 믹서 준비 중
  - after: 위치는 옮길 수 있고, 재생 버튼은 지금처럼 꺼져 있음.
- 재생 중 탐색 바를 누르거나 끌 때
  - before: 해당 없음(조작 수단이 없었음).
  - after: 누르는 순간 소리가 멈추고, 끄는 동안 영상·자막·재생 헤드만 따라옴. 놓으면 그 위치에서 이어 재생함.
- 멈춘 상태에서 끌 때
  - after: 위치만 옮김.
- 블록 반복 중 반복 구간 밖에서 놓을 때
  - after: 블록 시작에서 반복을 이어감. 끄는 동안에는 구간 밖도 보여 줌.
- 키 미리듣기 중 끌 때
  - after: 미리듣기가 끝나고, 놓아도 재생하지 않음(지금 `seek`와 같음).
- 탐색 바에 포커스하고 방향키를 누르고 있을 때
  - after: 누르는 동안 소리가 멈추고 위치만 움직임. 키를 떼면 이어 재생함.
- 탐색 바로 옮긴 위치가 상세 타임라인 보는 구간 밖일 때
  - after: 보는 구간이 그 위치로 이동함(폭은 유지, 위치가 왼쪽 10% 지점).

**패널 크기**
- 창 폭 1100 이상이고 모니터가 펼쳐져 있을 때
  - before: 인스펙터 폭이 320px로 고정.
  - after: 왼쪽 열과 인스펙터 사이 경계를 끌어 260~560px로 바꿀 수 있음.
- 모니터가 펼쳐져 있을 때(폭 무관)
  - before: 상세 타임라인 높이가 고정(`clamp(112px,20vh,220px)`, 높이 640 미만이면 80px).
  - after: 위 영역과 타임라인 사이 경계를 끌어 최소~"모니터 160px이 남는 높이"까지 바꿀 수 있음.
- 서랍 모드(폭 1100 미만 또는 모니터 접힘)
  - after: 세로 경계가 숨겨짐. 서랍 폭은 지금 그대로.
- 모니터 접힘
  - after: 가로 경계가 숨겨지고, 타임라인은 지금처럼 남는 높이를 채움.
- 경계를 두 번 누를 때
  - after: 그 경계가 기본 크기로 돌아가고 저장값이 지워짐.
- 앱을 다시 켤 때
  - after: 마지막으로 놓은 크기로 열림. 곡과 관계없는 앱 설정임.
- 저장값이 없을 때
  - after: 지금과 같은 크기(CSS 기본 그대로)로 열림.

## 4. 빈틈·TODO·확인 못 한 것
- **실제 앱에서 확인 못 한 것(호출 세션 몫)**
  - 실제 앱 화면은 보지 않았음. 시험 음원·사용자 데이터도 쓰지 않았음.
  - 720×520·900×700·1100×600·1100×760·1440×900에서 가로 넘침·겹침이 없는지 화면 확인을 못 함. Windows도 확인 못 함.
  - 성능(JASSUB `resize` 비용, 끄는 동안 프레임) 실측을 못 함.
  - 네이티브 range에서 pointerdown → input → pointerup 순서가 실제 Electron에서 기대대로인지 확인 못 함. 특히 창 밖에서 놓을 때 창 `pointerup`이 오는지(Windows 포함).
  - 경계 포인터 캡처로 창 밖에서 놓기도 실제로 확인 못 함. `pointerup`·`pointercancel`·`lostpointercapture` 세 가지로 끝내도록 해 둠.
- **단위 테스트의 한계**
  - DOM 없는 HookHarness 방식이라 실제 이벤트 순서·CSS 배치는 검증하지 않음.
  - `monitorFits`·타임라인 최대 측정은 가짜 `getBoundingClientRect`로 계산식만 확인함.
- **알려진 가능성**
  - 앞의 "상단 바가 두 줄로 늘면 서랍이 됨"(s1 README)처럼, 좁은 창에서 컨트롤 줄이 줄바꿈되면 `monitorFits` 판단이 그 높이만큼 보수적으로 됨.
- **인스펙터 최대 계산**
  - 렌더 중 `window.innerWidth`를 읽음(창 크기 변경 이벤트로 다시 그리지 않음).
  - 세로 경계가 보이는 폭(1100 이상)에서는 최대가 항상 560이라 지금은 영향이 없음.

## 5. 게이트 (레포 루트, 파이프 없이)
- `uv run pytest -q`: EXIT=0 (684 passed, 11 skipped)
- `uv run ruff check .`: EXIT=0
- `uv run ruff format --check .`: EXIT=0
- `uv run mypy`: EXIT=0
- `cd app && pnpm test`: EXIT=0 (Test Files 60 passed, Tests 403 passed; 시작 전 55파일·368개, 새로 35개)
- `cd app && pnpm typecheck`: EXIT=0
- `cd app && pnpm lint`: EXIT=0
- `cd app && pnpm build`: EXIT=0

수정을 되돌렸을 때 해당 테스트가 실패하는지도 확인함:
- `audioTime`/`audioEnd`의 끄는 중 가드
- `setTimelineRoom` 측정
- 탐색 바 `reveal` 증가
