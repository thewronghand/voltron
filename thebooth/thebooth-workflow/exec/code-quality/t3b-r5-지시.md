t3b-r4 이어서. 같은 역할 규칙. T3c r4가 끝난 워킹트리 위에서 너 혼자 쓴다(t3c-r4-last.md 먼저 읽기).

사용자 결정(2026-12-07): "구조를 다시 짜서 거의 다 없앤다." 반영 시점이 **한 커밋(1프레임 안팎) 달라지는 것은 허용**, 예외 0 목표, 그 과정의 작은 동작 변경도 허용. 눈에 보이는 최종 결과는 같아야 하고, 달라진 시점·동작은 전부 목록으로 보고.

r4에서 멈춘 9곳(no-restricted-syntax)을 없앤다:
1. App 열기 대기열 2곳: 선택지 B — 대기열·막힘 조건·열기를 외부 저장소(또는 reducer) 하나로 모아, 막힘이 풀리는 전이(사이드카 상태 변화 포함)에서 꺼내기와 열기를 한 번에. 사이드카 상태 변화는 sidecarContext 쪽 구독/저장소에서 전이를 받는다. startFlow에 넣은 두 테스트(한 번에 하나씩·IPC 순서, 엔진 재시작 후 열기)가 그대로 통과해야 한다.
2. EditorContainer onProjectStatus·onFirstMake·onFirstMakeDone: 핸들러/상태 끌어올리기로. 마운트 시 null 알림을 고정한 startScreen 테스트, focusLyrics 초기값 1 동작은 결과가 같아야 한다(시점만 한 커밋 달라지는 건 허용).
3. EditorScreen commitTick 대기: "다음 커밋 뒤 끝남"을 다른 구조로(예: 저장소 갱신 시 대기자 해소, flushSync 등). 테스트가 시점을 고정했다면 한 커밋 차이 허용 범위에서 단언 조정 가능, 이유 보고.
4. EditorScreen unsaved→changed, MakeModal doneJob→onFinished, useModelInstalls announce: 핸들러로, 외부 저장소 구독 콜백으로, 또는 진짜 외부 부수효과(타이머 알림)면 해당 범용 래퍼로.
5. 최종: hooks/ 밖 원시 useEffect/useLayoutEffect 0, signal 없는 useAbortableEffect 0, lint EXIT=0.

각 흐름은 테스트로 고정(되돌리면 빨간불). 검증: typecheck/lint/test EXIT, baseline --detail, 매 커밋 effect 수. 보고: t3b-r5-last.md
