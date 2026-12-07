t3c-r1 이어서. 같은 역할 규칙. T3b(App·EditorContainer·EditorScreen·MakeModal 등)는 아직 작업 중이니 그 파일은 이번에도 건드리지 마라. 남은 15개 결정:

A. 외부 객체에 값만 밀어 넣는 effect(useMixer 146·171, Monitor 154): React 상태를 외부 시스템(오디오 엔진·video·canvas)에 맞추는 것은 effect의 정당한 용도다. hooks/에 이 목적의 범용 래퍼를 하나 만든다(이름 예: `useSyncExternal(apply, deps)` — 이름 끝이 Effect여야 exhaustive-deps additionalHooks가 이해하므로 예: `useApplyEffect`). 조건: 3곳 이상(지금 3곳), 정리 없음, 콜백 안 동기 setState 금지. 래퍼 파일은 기존 래퍼 override 목록에, 이름은 additionalHooks 정규식에 추가(eslint.config.js의 그 두 곳만 수정 허용). 매 커밋 도는 effect 수가 늘지 않게(래퍼 안에 latest ref 두지 말 것).
B. 동기 setState effect(useMixer 115 엔진 생성 실패, 152 가이드 로딩 시작): 근본 수정.
   - 152: 가이드 로딩 여부를 state에서 파생한다(요청한 가이드 키 ≠ 로드된 가이드 키 등). toggleGuide·applyKey 경로까지 필요하면 바꾼다.
   - 115: 엔진 생성(AudioContext)과 실패를 effect 안 setState 없이 반영한다. 예: 엔진 보유를 작은 외부 저장소로 두고 useSyncExternalStore로 상태(ready/error)를 읽기, 또는 생성 실패를 subscribe 단계에서 저장소에 기록. 동작(실패 시 'error' 표시, 문구)이 같아야 한다.
   - 둘 다 풀리면 eslint.config.js의 useMixer.ts 임시 예외를 지운다(그 override 객체째로).
C. prop 변화 반응 effect(useMixer 107·195·215·235·246, Monitor 61): 하나씩 다시 본다. 렌더 중 "이전 값 비교 후 set"으로 옮길 수 있는 것은 옮기되, 외부 호출(audio.pause, 엔진 메서드)이 필요한 것은 A의 래퍼로 가는 것이 맞는지 판단한다(외부 시스템을 React 상태에 맞추는 것이면 A, React 상태를 바꾸는 것이면 렌더 중 처리). ref→state 재설계가 필요하면 하되 매 커밋 effect 수·렌더 수가 늘지 않게. 재생 경로 바뀐 것은 따로 모아 보고.
D·E(TastePanel 276·283·183, LyricsEditor 98): 부모(T3b 파일) 수정이 필요하니 이번에는 하지 말고, 부모에서 무엇을 어떻게 바꾸면 되는지 구체적으로(파일·함수·흐름) 보고만 한다.

LyricsEditor의 onStepChange 이동에 회귀 테스트가 없다: 단계 이동 시 onStepChange가 불리는 테스트를 추가하고, 이동을 되돌리면 실패하는지 확인.

검증(typecheck/lint/test EXIT, baseline --detail). 매 커밋 effect 수 파일별 전/후. 보고: t3c-r2-last.md
