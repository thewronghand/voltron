t3c-r3 이어서. 같은 역할 규칙. 이번에도 너 혼자 워킹트리를 쓴다.

사용자 결정(2026-12-07): "구조를 다시 짜서 거의 다 없앤다." 반영 시점이 **한 커밋(1프레임 안팎) 달라지는 것은 허용**한다. 예외 0이 목표이고, 그 과정의 작은 동작 변경(예: 늦게 온 오래된 응답 버리기)도 허용한다. 단 눈에 보이는 결과(최종 표시 값, 재생 소리, 저장 내용)는 같아야 한다. 달라진 시점·동작은 전부 목록으로 보고(사용자에게 그대로 전달한다).

r3 보고의 안대로 진행:
1. useMixer 195 자동 키: keyLoading 파생 + 트랙 교체는 signal 쓰는 effect. 앞 요청 취소가 한 커밋 늦어지는 틈은 늦게 온 앞 결과를 버리는 처리(요청 키 비교 등)로 결과가 같게 한다. 이 경쟁을 고정하는 테스트를 넣는다.
2. useMixer 235·246 저장된 값 반영: 저장 큐를 작은 외부 저장소 + useSyncExternalStore, 렌더 중 반영. 렌더 수가 늘면 보고(재생 중 매 커밋 effect 수는 늘면 안 된다).
3. useMixer 215 반복 구간: (a) 엔진이 구간 이동을 이벤트로 알리고 위치 갱신은 그 구독에서(시점 동일). 구독은 signal 쓰는 effect 또는 useSyncExternalStore.
4. TastePanel 276·283: 명령 API를 내고 부모 핸들러(MakeModal, 그리고 MakeModal이 숨겨지는 EditorScreen·EditorContainer 경로)에서 직접 부른다.
5. TastePanel 183 목록 불러오기: 오래된 응답을 버리는 useAbortableEffect로(동작 변경 허용 항목, 목록에 기록).
6. LyricsEditor 98 onDirtyChange: 가사 편집 상태를 부모로 끌어올리고 App 닫기 가로채기가 dirty를 읽어 가게. 메인 프로세스에 가로채기 필요 여부를 미리 알려야 하는 구조인지 먼저 코드로 확인하고(app/src/main/closeGuard.ts, setProjectWindow 등), 미리 알려야 하면 그 IPC 반영은 useApplyEffect(외부 동기화)로 한다.
7. hooks/ 밖 원시 useEffect/useLayoutEffect가 0이 되게(앞의 T3b 9곳은 다음 라운드 T3b가 한다 — 건드리지 않음).

각 흐름은 기존 테스트로 고정됐는지 보고 없으면 먼저 테스트(되돌리면 빨간불). 테스트 단언을 바꿔야 하는 곳은 "한 커밋 시점 변화" 때문인 경우만, 건별로 이유.

검증: typecheck/test EXIT, lint는 T3b 9건 외 0건(출력 전체 보고). baseline --detail, 매 커밋 effect 수 파일별 전/후. 보고: t3c-r4-last.md
