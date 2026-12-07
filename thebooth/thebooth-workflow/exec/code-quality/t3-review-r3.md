# T3 리뷰 3회차 (r7 린트 가드, 좁은 범위) — FAIL

테스트 3묶음·guideRun은 문제없음(mutation 8종 확인). 가드 검사 범위에서 MEDIUM 4.
- M1 lint-effect-wrappers.mjs:9 `new URL().pathname` → 공백·한글 경로/Windows에서 ENOENT로 lint 실패. fileURLToPath 사용 권장.
- M2 컴파일러가 분석을 포기한 컴포넌트는 가드가 0건으로 조용히 통과. 래퍼 호출 72곳에 탐침 setState 주입 시 71곳 검출, modelsContext.tsx:84(ModelsProvider, 76줄 Invariant로 bail-out)만 놓침. 탐침 자가 점검 권장(예시 /tmp/claude-501/s/607838152618/scratchpad/rv3probe/probe.mjs). invariant·todo 규칙 켜기는 오탐(App:414 등)이라 부적합.
- M3 on* 규칙이 이름만 봄 → useLatestRef로 감싼 notify.current(v), 참조로 넘긴 콜백, 이름 바꾼 구조분해를 놓침. 실제 사례 StartScreen.tsx:72-74 마운트 notifyGate.current?.('loading').
- M4 가드가 hooks/ 전체를 건너뜀 → hooks 안 다른 훅의 래퍼 사용이 무검사. 정의 파일 3개만 제외 권장.
LOW: 동기 dispatch·prop으로 받은 setter는 상위 규칙 한계로 못 잡음. 바깥에 정의한 async 헬퍼(await 뒤 setState)를 래퍼에서 부르면 오탐(일반 useEffect도 같음).
