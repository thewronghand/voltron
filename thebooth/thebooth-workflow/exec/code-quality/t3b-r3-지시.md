t3b-r2 이어서. 같은 역할 규칙.

r2의 래퍼 구조(deps 없는 effect가 매 커밋 돌며 수동 비교)는 되돌린다. 이유: (1) 호출부 deps를 린트가 검사하지 못하게 됐다 — 원래 useEffect 때는 exhaustive-deps가 검사했다. (2) 재생 중 매 커밋마다 passive 콜백이 수십 개 예약된다. (3) React deps 비교를 다시 구현한 것이다.

대신:
1. 래퍼는 받은 deps를 그대로 `useEffect(…, deps)`에 넘긴다. 시그니처는 콜백이 먼저, deps가 뒤: `useAbortableTask(task, deps)`, `useReleaseOnChange(release, deps)`(순서 변경). 정확성 키 useMemo는 계속 0개.
2. 래퍼 파일 안에서 나는 `react-hooks/exhaustive-deps` 경고는 eslint.config.js에서 **그 래퍼 파일들만** 파일 단위 override로 끈다(설명 한 줄: 호출부 deps를 그대로 전달하는 래퍼라는 것). 인라인 disable 금지.
3. 호출부 검사: react-hooks `exhaustive-deps`의 `additionalHooks` 옵션에 `(useAbortableTask|useReleaseOnChange)`를 넣어 호출부 deps를 린트가 검사하게 한다. 원래 useEffect의 deps가 exhaustive-deps를 통과했었으므로, 원래 effect 본문·deps를 그대로 옮긴 호출부는 통과해야 한다. 린트가 deps 추가를 요구하는 곳은 (a) 원래 코드와 deps가 달라진 곳이면 원래대로 맞추고, (b) 래퍼가 콜백을 최신 ref로 잡아서 원래보다 deps가 줄어든 경우면, 원래 deps를 유지하는 쪽(동작 동일)을 택한다. 건별 보고.
4. useReleaseOnChange의 release는 정리 단계에서 "새 렌더의" 최신 클로저로 호출된다는 현재 의미(ExportModal visible/busy 판정이 이것에 의존)를 유지한다. exportConfirmRelease 테스트가 계속 통과해야 한다.
5. 검증(typecheck/lint/test EXIT, baseline). 보고: t3b-r3-last.md
