# 탐색 바·모니터

## 탐색 바의 놓기는 창에서 받는다
- 결정: 탐색 바를 끄는 동안 놓기(포인터·키 떼기)를 입력 요소가 아니라 창에서 받고, 창이 포커스를 잃어도 끌기를 끝낸다. 앞선 끌기의 놓기를 받지 못했으면 다음 끌기 전에 먼저 끝낸다.
- 이유: 네이티브 범위 입력은 창 밖에서 놓아도 끝나야 한다.
- 관련 코드: `app/src/renderer/src/features/editor/SeekBar.tsx` `SeekBar`.

## 모니터 맞추기: 재생 중엔 rAF, 멈춘 상태의 탐색·트랙 교체만 effect에서
- 결정: 재생 중에는 rAF 루프가 프레임마다 영상·자막을 맞추고 그린다. 멈춘 상태의 탐색·트랙 교체만 effect에서 처리하고, 탐색이 끝날 때 한 번 더 맞춘다.
- 이유: 재생 중에는 rAF 루프가 이미 맞춘다. 멈춘 상태에서 탐색이 이어지면 앞선 탐색 중에는 맞추기를 건너뛰므로 끝날 때 한 번 더 맞춘다.
- 관련 코드: `app/src/renderer/src/features/editor/Monitor.tsx` `Monitor`.

## 재생 단축키: 창에서 받고, Space는 포커스된 버튼보다 재생이 먼저다
- 결정: Space(재생/일시 정지)와 ←/→(5초 이동)를 편집기 창(`window` keydown)에서 받는다. 포커스가 버튼에 있어도 Space는 재생을 토글하고 그 버튼은 누르지 않는다(keydown에서 막는다). 버튼은 Enter로 누른다. 글자 입력 칸(텍스트·숫자·체크박스 등 input, textarea, select, contenteditable)과 선택 위젯(switch·option·combobox 등)에서는 Space를, 화살표를 스스로 쓰는 위젯(탭·슬라이더·경계·라디오 그룹 등)에서는 ←/→를 그대로 둔다. 탐색 바(range)에서는 Space만 받는다. 대화 상자(Modal·「키 전환」 모달·확인 창·토스트·서랍 모드의 인스펙터)는 dialog라 그 안에서는 둘 다 받지 않는다 — 그래서 좁은 창(서랍 모드)에서는 인스펙터 버튼에서 Space가 버튼을 누르고, 넓은 창에서는 재생을 토글한다.
- 이유: 사용자가 "버튼에 포커스 안된상태로도" Space로 재생·일시 정지하길 원했다. 버튼을 누른 뒤 포커스가 남은 채 Space를 누르면 그 버튼이 한 번 더 눌리는 게 흔한 사고라(예: 초기화·블록 반복), 미디어 앱처럼 Space를 재생 전용으로 둔다. 이미 화살표를 처리하는 곳(탐색 바, 블록·글자 경계)은 먼저 `preventDefault`하므로 `defaultPrevented`로 겹치지 않는다. 블록 버튼은 저장 중(`editable` 아님)에도 화살표를 막아, 이전처럼 아무 일도 일어나지 않게 한다.
- 블록 반복 중 Space: 반복을 멈추고 일시 정지한다(재생 버튼은 같은 상태에서 곡 전체 재생으로 바꾸므로, 반복 중 재생 중에는 버튼의 `aria-keyshortcuts`를 뗀다).
- ←/→는 탐색 바 키보드와 같은 방식(시작 시 한 번 멈춤 → 이동 → 키를 떼거나 창이 포커스를 잃으면 끝내고 재생 중이었으면 이어 재생)으로 처리해 누르고 있는 동안 엔진을 매번 다시 시작하지 않는다.
- 핸들러는 편집기의 최신 값 ref(`latest`)로 넘긴다: 재생 중 위치만 바뀌는 커밋마다 도는 effect 수를 늘리지 않기 위해서다(`tests/editorCommitCost.test.tsx`).
- 관련 코드: `app/src/renderer/src/features/editor/playbackKeys.ts` `playbackKey`·`usePlaybackKeys`, `EditorScreen.tsx` `playback`.

## 탐색 바 툴팁에는 위치만 보인다
- 결정: 탐색 바의 값 텍스트를 「위치 / 전체」에서 「위치」로 줄인다. 툴팁과 스크린 리더가 같은 텍스트를 쓴다.
- 이유: 사용자 요청(2026-12-10, "재생 슬라이더는 툴팁으로 위치값"). 전체 길이는 바로 왼쪽에 늘 보이고, @thewrong/ui Slider는 `formatValue` 하나로 툴팁과 `aria-valuetext`를 함께 만든다.
- 관련 코드: `SeekBar.tsx`.
