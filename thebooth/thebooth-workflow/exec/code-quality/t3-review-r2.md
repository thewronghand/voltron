# T3b·T3c 통합 리뷰 2회차 (r6 반영 후)

두 리뷰어 모두 FAIL, 같은 MEDIUM 1건. HIGH 없음. 허용 범위를 넘는 동작 변경 없음.

## MEDIUM (공통)
- 래퍼(useAbortableEffect·useApplyEffect·useReleaseEffect) 콜백 안 동기 setState를 react-hooks/set-state-in-effect가 보지 못한다(플러그인은 내장 useEffect류만 검사). 기존 가드는 매개변수 없는 useAbortableEffect만 막음. useApplyEffect(() => { onChange(y) }) 같은 "이름만 바꾼 useEffect"도 통과. 현재 실제 위반 0건(래퍼→useEffect 치환 사본에서 0건, 대조 1건 검출).

## LOW (요지)
- 재생: Timeline.tsx:132·137 위치마다 도는 effect 2개가 커밋마다 AbortController 생성(HEAD 0). useMixer.ts:172 guideRun 렌더마다 JSON.stringify.
- 재생: SeekBar·Timeline·PanelSeparator의 언마운트 정리를 useAbortableEffect(abort 리스너, [])로 씀 — useUnmount 있음.
- 테스트에 새 설명 주석(editorFlow·editorCommitCost·editorNotify·tastePanel·makeFlow·startScreen·sidecarMock).
- useApplyEffect 단위 테스트 없음. create()의 opener.busy() 차단 새 동작에 회귀 테스트 없음. EditorScreen onSaved→session.setSong→useProjectSave current 통합 테스트 없음.
- StartScreen.tsx:72-76 마운트 notifyGate('loading')는 상태를 못 바꾸는 호출(기존).
- 기존 주석 불일치: useMixer:513, EditorScreen:127·131-134·469-471, leaveGuards:12, App:170·199, EditorContainer:29 → T5.
- 기존 결함 고정: 같은 틈 연달아 열기에서 뒤 요청 무안내 폐기(HEAD와 같음) → 사용자 보고.
- 참고(기존): useModelInstalls settle이 useJobs onUpdate effect 안에서 setState. 엔진 실패 저장소 mark()(앞서 수용).

## 허용 범위 내 변경 (최종 보고용, 리뷰어 집계)
재생: 반복 중 구간 이동 화면 위치 1rAF 늦음 / 키 트랙 요청 1커밋 늦음(표시는 즉시) / 숨길 때 playing·repeating 해제 1커밋 빠름 / 저장된 가이드 로딩 표시 1커밋 빠름 / 떠나기 settle·flush가 커밋을 기다리지 않음(동기 getter) / 저장 안 된 변경 알림 1커밋 빠름 / 맛보기 모델·정지 즉시 / 곡 바뀐 뒤 늦은 맛보기 목록 응답 버림 / 확인창 자동 닫기 시점(열린 창 없는 시점) / LyricsEditor 마운트 시 무의미한 알림 제거.
화면: 대기열 꺼내기 계기 즉시(1커밋 빠름) / 다른 곡 열면 창 상태 즉시 null / 엔진 복귀 직후 열기는 새 api로 / 떠나기 승인 직후 닫기 요청이 이전 확인 재질문 안 함 / 열기 시작 직후 새로 만들기 무시 / 같은 저장 상태 재알림 중복 제거 / 첫 만들기 완료 창 1커밋 빨리 닫힘 / 곡 불러오기 전 null 알림은 App이 / 떠나기 settle 즉시 / 입력란 마운트 false 알림 없음 / 설치 완료 안내 1커밋 빠름 / 모달 마운트 시 무의미한 취소 제거 / 언마운트 뒤 늦은 응답 무시.
