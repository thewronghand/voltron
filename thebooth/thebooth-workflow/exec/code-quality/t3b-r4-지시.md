t3b-r3 이어서. 같은 역할 규칙. T3c(useMixer·Monitor·Timeline·TastePanel·SeekBar·PanelSeparator·LyricsEditor)가 동시에 작업 중이니 그 파일들은 건드리지 마라.

리뷰 FAIL 지적과 그에 따른 원칙 정리:

원칙: 래퍼는 이름만 바꾼 useEffect가 되면 안 된다. `useAbortableEffect`는 **signal을 실제로 쓰는** 작업(비동기 요청 버리기, 구독·리스너 해제)에만 쓴다. 부모에 알리기·내부 커밋에 반응하기 같은 것은 React 문서 기준대로 없앤다(상태를 바꾸는 그 핸들러에서 알림, 상태 끌어올리기, 렌더 중 계산). 이것을 코드로 강제한다:
- eslint `no-restricted-syntax`로 `useAbortableEffect`의 첫 인자가 매개변수 없는 함수면 에러(selector 예: `CallExpression[callee.name='useAbortableEffect'] > :function.arguments:first-child[params.length=0]` — 실제로 잡히는지 확인). 메시지에 이유와 대안. T3c 파일에서 이 규칙에 걸리는 곳이 생기면 그 목록만 보고하고 고치지는 마라(T3c 몫).

1. [HIGH] App.tsx 대기열 두 effect(nextQueued의 setQueuedOpens, nextSource의 setQueuedSource(null)): 래퍼로 감싸 set-state-in-effect를 피한 상태다. effect를 없애는 구조로 바꾼다(조건이 풀리는 지점에서 꺼내기, 또는 대기열·열기 상태를 하나의 reducer/외부 저장소로 모아 꺼내기와 열기를 한 전이로). 원래 동작(한 번에 하나씩 꺼내 열기, 열기 IPC 순서, 둘째 항목이 동시에 열리지 않음)을 테스트로 고정한 뒤 바꾼다. 동작 동일하게 못 하면 멈추고 선택지와 함께 보고.
2. [HIGH] EditorScreen 재생 중 매 커밋 도는 effect가 3→4로 늘었다. HEAD 이하로 줄인다(예: cancelConfirmation은 안정 참조이니 abort 리스너 방식, taste·guards latest ref 합치기 등). 매 커밋 도는 effect 수를 전/후로 세어 보고.
3. [MEDIUM] EditorScreen useNarrow·useShortHeight의 getSnapshot이 렌더마다 matchMedia 생성·innerHeight 읽기를 한다. 모듈 수준 지연 생성 MediaQueryList의 `.matches`, 또는 subscribe가 갱신하는 캐시 값을 읽게 한다.
4. [MEDIUM] signal을 안 쓰는 useAbortableEffect 호출 전부(EditorContainer onProjectStatus·onFirstMake·onFirstMakeDone, EditorScreen useEditingReport 첫 effect·commitTick waiter·onTasteBridge·proxy 시작·unsaved→changed, MakeModal doneJob→onFinished, useModelInstalls:116 등, `grep`으로 전수): 위 원칙대로 없앤다. IPC로 외부(main 프로세스) 상태를 맞추는 것처럼 진짜 외부 동기화면 그 목적의 이름을 가진 범용 래퍼(예: 값이 바뀔 때 외부에 반영하는 훅)를 만들 수 있지만, 같은 패턴 3곳 이상일 때만이고 부모 콜백 호출은 외부 동기화가 아니다. 건별 처리와 순서 변화 보고.
5. [LOW] runtimeContext.tsx:22, sidecarContext.tsx:23 들여쓰기.
6. 검증(typecheck/lint/test EXIT, baseline). 바꾼 흐름마다 회귀 테스트가 있는지, 되돌리면 빨간불인지. 보고: t3b-r4-last.md
