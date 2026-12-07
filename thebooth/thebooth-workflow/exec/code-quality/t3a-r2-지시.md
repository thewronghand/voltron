t3a-r1 이어서. 같은 역할 규칙. 다른 작업(T3b)이 App.tsx·features/editor/* 를 동시에 수정 중이고 hooks/의 래퍼를 쓰고 있을 수 있다: **기존 래퍼의 시그니처는 바꾸지 마라**(useAbortableTask deps 배열화는 T3b가 끝난 뒤 별도로 한다). git stash·checkout 금지.

리뷰 지적 반영:
1. [HIGH] StartScreen.tsx: 언마운트 뒤 setFolders가 App에 폴더 단계를 알리는 문제, 다시 마운트될 때 'loading' 알림이 빠진 문제. 원래 동작(마운트마다 'loading' 먼저 알림, 언마운트 뒤 알림 없음)을 정확히 재현한다. StrictMode 가짜 언마운트에도 안전해야 한다(단순 unmounted ref 금지, 생명주기 signal 등). 이 흐름을 잡는 테스트를 추가하고, 수정을 되돌리면 실패하는지 확인.
2. [MEDIUM] useModelInstalls.tsx 알림: 핸들러에서 부른 announce는 원래처럼 호출 즉시 타이머를 시작하게 되돌린다(상태→effect 경유 금지). 렌더 중 판정 블록에서 나온 알림만 다른 경로로 처리하되, "이전 알림 취소" 동작이 원래와 같아야 한다.
3. [LOW] StartScreen.tsx setupNeeded가 gateOf와 같은 조건을 중복 계산 → 하나로.
4. [LOW] tests/hookHarness.ts unmount 정리 순서를 React처럼 layout 먼저, passive 나중으로. hooks.test.tsx에 "passive effect가 layout에서 갱신된 useLatestRef 값을 본다" 순서 테스트 추가.

검증(typecheck/lint/test EXIT, baseline). 보고: t3a-r2-last.md
