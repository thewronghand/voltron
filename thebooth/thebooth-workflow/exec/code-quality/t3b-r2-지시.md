t3b-r1 이어서. 같은 역할 규칙. T3a는 커밋됐다(2cb0349). 이제 hooks/ 래퍼와 T3a 파일도 수정해도 된다.

1. 래퍼가 deps 배열을 받게 바꾼다: `useAbortableTask(task, deps)`, `useReleaseOnChange(deps, release)` (형태는 판단하되 useMemo로 만든 객체·배열 identity를 정확성 키로 쓰는 곳이 0이 되게). "생략하면 마운트 1회, null이면 건너뜀" 같은 암묵 규칙은 명시적 형태로 바꾼다(예: 마운트 1회는 `[]`, 건너뜀은 task 안의 조건 또는 enabled 인자). 내부 effect deps는 `[...deps]` 스프레드 대신 react-hooks 린트가 이해하는 형태가 어렵다면 그 래퍼 파일만 해당 규칙 예외를 config에 두지 말고 다른 구조를 찾는다; 정말 불가능하면 멈추고 보고.
2. 모든 호출부(T3a·T3b 파일 전부: ExportModal, useSongController, EditorScreen 7, MakeModal 1, EditorContainer 1 등)를 새 시그니처로 옮기고, 정확성 키용 useMemo를 없앤다. 동작 동일.
3. 회귀 테스트: ExportModal에서 확인창이 열린 상태로 visible/busy가 닫힘이 되면 취소되고, 닫힘→열림으로 돌아오면 확인창이 남는지. 수정을 되돌리면(두 조건을 하나로 합치면) 실패하는지 확인.
4. eslint.config.js 임시 예외에서 이제 필요 없는 파일(App.tsx, useModelInstalls.tsx)을 뺀다. useMixer.ts만 남는다.
5. 검증(typecheck/lint/test EXIT, baseline). 보고: t3b-r2-last.md
