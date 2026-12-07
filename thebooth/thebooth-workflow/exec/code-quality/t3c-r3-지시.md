t3c-r2 이어서. 같은 역할 규칙. 이번 라운드는 너 혼자 워킹트리를 쓴다(T3b는 멈춤). T3b r4 결과(t3b-r4-last.md)가 워킹트리에 있고 lint가 `no-restricted-syntax` 9건으로 EXIT=1인 상태다 — 그 9곳(App 대기열 2, EditorContainer 3, EditorScreen 2, MakeModal doneJob, useModelInstalls announce)은 이번 범위가 아니니 건드리지 마라(사용자 결정 대기).

동작 동일을 지키며 아래 effect를 없앤다. 반영 시점이 한 커밋 이상 달라지면 그 지점에서 멈추고 건별로 보고(하지 말고).
1. useMixer 195 자동 키 적용: keyLoading을 파생 값으로(요청 키 vs 적용 키 등) 바꿔 applyKey 시작의 동기 setState를 없애고 effect를 제거하거나 useApplyEffect/useAbortableEffect(signal 사용)로.
2. useMixer 235·246 저장된 가이드 음량·켜기·키 반영: 비동기 저장 큐를 reducer(또는 작은 외부 저장소 + useSyncExternalStore)로 옮겨 값 출처를 하나로.
3. useMixer 215 반복 구간 맞추기: 엔진 setLoop 반환값으로 위치를 즉시 갱신하는 명세(mixer 테스트 'expected 2 to be 8')를 지키는 구조로. 예: 구간을 바꾸는 핸들러에서 엔진 호출과 위치 갱신을 함께 하기. 엔진 API 변경이 필요하면 해도 된다.
4. 그 밖에 useMixer에 남은 원시 useEffect 전부 같은 기준으로.
5. TastePanel 276·283(모델 변경·정지 신호): 보고한 수정안대로 TastePanel이 명령 API(ref/핸들 또는 콜백 등록)를 내고 부모 MakeModal이 모델 Select onChange·만들기·단계 이동·닫기 핸들러에서 직접 부른다. TastePanel 183(목록 불러오기)은 원래 동작(오래된 응답 버리지 않음)을 유지하는 방법이 있으면 하고, 없으면 그대로 두고 보고.
6. LyricsEditor 98 onDirtyChange: dirty를 부모로 끌어올린다. App 쪽이 dirty를 가져가는 구조까지 바꿔야 하면 바꾸되(App.tsx·MakeModal·EditorScreen 수정 허용, 단 위 9곳 자체는 그대로), 알림 시점이 달라지면 멈추고 보고.

각 흐름은 기존 테스트로 고정돼 있는지 확인하고, 없으면 먼저 원래 동작을 고정하는 테스트를 넣은 뒤 바꾼다(되돌리면 빨간불 확인). 매 커밋 effect 수 파일별 전/후 보고.

검증: typecheck/test EXIT, lint는 위 9건 외 0건이어야 한다(`pnpm lint` 출력 전체를 보고에). baseline --detail. 보고: t3c-r3-last.md
