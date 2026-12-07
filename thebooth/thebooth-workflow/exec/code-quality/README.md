# code-quality 진행 기록

브랜치 thebooth-code chore/code-quality (main 4eaace9에서 분기). 측정: `node app/scripts/quality-baseline.mjs`. 캡처 폴더(before*/, after/)와 비교 표(*-vs-*.md)는 실제 곡 가사·배경 사진이 들어 있어 .gitignore로 추적 제외(공개 레포).

| 시점 | effects | eslintDisable | timers(전체/renderer) | lineComments | blockCommentLines | bridgeAccess | crossImports | 커밋 |
|---|---|---|---|---|---|---|---|---|
| 기준선 | 130 (30파일) | 17 | 32 / 27 | 318 | 702 | 46 (18파일) | 0 | 4eaace9 |
| 최종 | 12 (10파일, 전부 hooks/ 래퍼 정의) | 0 | 11 / 6 (렌더러는 scheduler.ts만) | 30 | 7 | 1 | 0 | d569bfe |

## 태스크 기록
- T0: 측정 스크립트(2b107d4, reviewer PASS, MEDIUM 2·LOW 2 반영), before 캡처 34장(e2e/, before/, before-b/; 재현성 --threshold=10에서 차이 0). 캡처에 실제 곡 가사·배경 사진이 들어 있으니 공개 금지.
  - 사건: 첫 탐색 실행에서 앱이 실제 ~/Documents/thebooth/내보내기 빈 폴더 2개를 만들었고 즉시 rmdir. 이후 스크립트가 임시 HOME 밖 제안값이면 멈추게 함.
- T1: 88d4117. eslint import 경계(renderer/main/preload/shared) + lib/bridge.ts 단일 진입점, window.thebooth 직접 접근 금지(멤버·계산 멤버·구조분해). reviewer PASS(MEDIUM 1 반영, LOW: 동적 import·baseUrl 형태 미검사, import 순서). bridgeAccess 46→1.
- T2: (커밋 아래) 인라인 disable 17→0, noInlineConfig·reportUnusedDisableDirectives·--max-warnings 0, projectFile no-control-regex는 config override. App·useModelInstalls·useMixer 6건은 임시 override(T3에서 제거 필수). reviewer PASS.
  - 사라진 중간 프레임(사용자 보고 대상): EditorScreen 가사 탭 포커스, MakeModal 실패·취소 시 진행 화면 1프레임, Monitor 미리보기 해제 시 이전 자막 1프레임, useMixer idle/이전 ready 1~2프레임, 음표 없는 ready 가이드 스위치.
  - MEDIUM: tests/hookHarness.ts가 렌더 중 setState를 React처럼 처리하지 않음 → T3a에서 다룸. 앱 확인 필요 흐름: 가사 정렬 완료 알림, 만들기 실패·취소, 미리보기 해제, 다시 만든 뒤 믹서 재로딩, 음표 제거 후 가이드.
- T6: 497fe5e docs/feature-map.md, reviewer PASS(곡 길이 값 일반화).
- T3a: 2cb0349. 래퍼(useAbortableTask·useEventListener·useInterval·useLatestRef·useReleaseOnChange·useUnmount, useJobs onUpdate), 하네스 React 의미론화. 리뷰 3회(FAIL: StartScreen 언마운트 뒤 알림 / FAIL: ExportModal 확인창 취소 조건 → 메인 수정 / PASS). effect 128→106.
  - 표시 차이 목록: StartScreen 폴더 단계 알림 1커밋 빠름(중간 loading 생략), useModelInstalls 확인 오류 1커밋 빠름, RuntimePanel 경과 시간 낡은 표시(최대 1초) 제거, useLatestRef 갱신 layout으로 앞당김.
  - 단독 커밋 검증(git archive 스크래치): typecheck·lint 0, test 1 실패는 sidecar.integration(스크래치에 Python 코어 없음, 환경 문제).
- 2026-12-07 사용자 결정: useEffect는 구조를 다시 짜서 거의 다 없앤다. 한 커밋 시점 변화 허용, 예외 0 목표(작은 동작 변경 포함), 너무 빡세면(예: 그것만으로 리뷰 5라운드 초과) 거기까지.
- T3b·T3c 리뷰 2회차(t3-review-r2.md): 화면·재생 두 리뷰어 모두 동작 결함 없음, 공통 MEDIUM 1(래퍼가 set-state-in-effect 우회 통로) → r7: scripts/lint-effect-wrappers.mjs(래퍼→useEffect 치환 사본에 규칙 실행, pnpm lint에 연결) + 래퍼 콜백 동기 on* 호출 금지 selector, guideRun useMemo, 테스트 새 주석 제거, 테스트 3개 추가. 언마운트 정리의 useUnmount 전환은 위치 커밋마다 layout effect가 1개씩 늘어 적용 안 함(메인 결정: 현행 유지).
- 리뷰 3회차(t3-review-r3.md, 가드 좁은 범위) FAIL MEDIUM 4(경로 인코딩, 컴파일러 bail-out 무검사, on* 이름 기반 누락, hooks/ 전체 제외) → r8: fileURLToPath, 정의 파일 3개만 제외, 탐침 자가 점검(검사 불가면 실패, 예외 목록 없음), ModelsProvider bail-out 원인(catch error를 setState 갱신 함수에서 읽음) 제거, StartScreen 마운트 'loading' 알림(무효 호출) 삭제. ref 함수 직접 호출 금지는 Monitor drawRef.current() 오탐 2곳이라 넣지 않음 — on* 규칙은 이름 기반 휴리스틱, 참조 전달·이름 바꾼 구조분해·ref 함수 호출은 알려진 한계로 수용(메인 결정). lint 전체 약 7초→10초.
- 리뷰 4회차 PASS(LOW 5: onX!() 누락, 멤버 접근 예외 과다, 동기 중첩 함수 안 호출(상위 규칙도 동일 한계), 래퍼 별칭·네임스페이스 import 우회, modelsContext revision 미고정 → T3d에서 반영).
- T3b·T3c 커밋 181b23c. effects 106→12(전부 hooks/ 래퍼 정의 안), 재생 위치 커밋당 EditorScreen effect 4→2. 통합 리뷰 4회(옵션 3 기준 상한 5 이내).
- T3d: (커밋 아래) hooks/ 밖 useEffect·useLayoutEffect·useInsertionEffect 금지(named·별칭·React.x·구조분해), 래퍼 별칭·네임스페이스 import 금지, onX!() 포함·.then/.catch/.finally만 예외, modelsContext revision 단언. reviewer PASS. LOW: .js 확장자·이름 바꾼 re-export·변수 별칭 우회, react 타입 전용 네임스페이스 import도 걸림(사용처 0), 같은 규칙을 뒤 블록이 통째로 덮는 flat config 함정(RENDERER_IMPORTS 재주입에 의존), 래퍼 selector가 bridge.ts ignores를 상속 → T4에서 규칙 블록 정리 시 함께.
- 2026-12-07 사용자 추가 지시(코디네이터 경유): 주석 금지 린트 규칙을 T5에 함께. "기본 금지, 표시한 주석만 허용" + "주석이 '왜 규칙을 안 지켰냐'를 설명하는 수단이 되면 안 된다". → 접두어 `외부 제약:` 주석만 허용, 범위 app 전체 JS/TS(테스트 포함), CLAUDE.md 주석 정책 한 줄(reviewer 기준).
- T4 r1: 렌더러 타이머 26→6(전부 lib/scheduler.ts: timeout·interval·nextFrame·frameLoop), Timeline 땜질 3곳(rAF 2·setTimeout 0)은 렌더 중 계산으로. 렌더러 블록을 일반·hooks/·scheduler·bridge 4묶음으로 나눠 공유 상수로 규칙 재주입(bridge.ts 래퍼 selector 미적용 해소). 리뷰 1회차 FAIL MEDIUM 1(frameLoop가 abort된 signal 미확인) → r2. 수용: Timeline 끌기 중 렌더 1→2(재생 중 아님), Monitor visibilitychange 리스너 1→2(재생 시작 커밋만). 후속 후보(기존 동작): Monitor.tsx:141 숨김 상태에서 재생 시작 시 영상 아닌 배경의 자막 루프가 다시 보여도 안 살아남.
- T4 리뷰 2회차 FAIL(API 계약 불일치·interval 테스트 공백) → r3 네 함수 `(…, signal?) => stop` 통일. 3회차 FAIL(rAF 스텁 id 공간 공유로 취소 함수 혼동 변이 생존) → r4 스텁 분리·top/parent/frames 추가. 4회차 FAIL(숨김 시작 재개 테스트 공백 K1, TS !/as/satisfies 감싼 우회) → r5 테스트만 보강. 메인 결정: TS 단언·할당식 사슬 구조분해 우회는 별칭과 같은 "일부러 피하는" 부류로 알려진 한계 수용. 린트는 습관적 패턴을 막는 것이지 적대적 우회를 막는 게 목표가 아님.
- T4 커밋 f0e0f0b. 리뷰 5회차 PASS(LOW "숨긴 뒤 다시 보이면 재개" 테스트 3줄 반영, M10 변이 검출 확인). 렌더러 타이머 26→6(scheduler.ts만), 전체 32→11(나머지 main). 동작 변화: Timeline 구간 이동이 rAF·setTimeout 0 대신 같은 렌더(옛 구간 1프레임 사라짐), 곡 길이 넘은 위치 재생 시 프레임마다 다시 그리던 것 멈춤, Monitor 숨김 중 프레임에서 sync+그리기 1회(안 보임).
- T5 r1: 주석 841→50(src 39·tests 6·scripts·설정 5, 전부 `외부 제약:` 접두), eslint 로컬 규칙 policy/external-constraint-only(파일 예외 없음), 이름·상수로 옮김(MONITOR_RESERVE 등), RubyHowTo 애니메이션 길이 불변식을 테스트로. 메인 결정: 빈 catch 외부 제약 주석 유지(에러 삼키기 강제 장치), projectFile no-control-regex override 제거, holdClose 폴링·state→ref 비추기는 후속 후보, 알려진 한계→planning/01-알려진-한계.md, 설계 이유→why-tho/, 교차 언어 불변식 2건 parity 테스트. CLAUDE.md 규칙 6(주석은 외부 제약만) 추가.
- T5 리뷰 1회차 FAIL(MEDIUM: 셰뱅 오탐, tasteEngine 설계 이유에 접두어만) → r3. 메인 결정: promise `.catch(() => {})` 에러 삼키기 일괄 규칙은 넣지 않고 후속 후보(기존부터 있던 패턴, 빈 catch 블록만 no-empty+외부 제약 주석으로 강제). parity 테스트(uv로 사이드카 실행) 방식 수용.
- T5 커밋 d569bfe. 리뷰 3회 PASS. 주석 841→47(외부 제약만, 셰뱅은 `#!/usr/bin/env node`만, triple-slash 예외 없음, .jsx 포함), lineComments 288→30·blockCommentLines 701→7. projectFile no-control-regex override 제거(문자 코드 검사, 전수 비교 불일치 0). parity 통합 테스트(sidecarParity) 추가. 하네스 문서: planning/01-알려진-한계.md, why-tho/ 30개 파일(커밋은 voltron-personal에서).
- 전후 캡처(after-last.md, before-c-last.md): after(d569bfe) vs before(4eaace9) 기준 10에서 17건 → 4eaace9를 오늘 다시 찍어(before-c, 별도 clone) 가름.
  - 모니터 배경 사진 14건(+작은 차이 5건): 코드 무관. 같은 커밋·같은 흐름에서도 실행마다 두 렌더 결과(P/Q) 중 하나가 나옴(d569bfe에서 before와 바이트 같은 P, 4eaace9에서 after와 바이트 같은 Q 확인). UI 차이 없음. before/before-b가 같았던 건 둘 다 P였기 때문 — 모니터 사진은 실행 간 재현성 기준선이 없다.
  - 07-seek-45s 타임라인 구간: 정지 상태에서 한 프레임 안에 키를 여러 번 누르면 4eaace9는 실행마다 0:43~1:03 / 0:33~0:53 / 0:28~0:48로 갈렸고(탐침 13회 8/3/2), 키 간격 300ms면 10회 모두 0:43~1:03. d569bfe는 간격과 상관없이 26회 모두 0:43~1:03(T4 "구간 이동을 같은 렌더에서" 변경의 결과, 느리게 누른 결과와 같아짐).
  - 재생 rAF 통계: 같은 날 찍은 4eaace9와 d569bfe가 같음(p95 17.6, 최대 17.8/17.7, 33ms 넘는 프레임 0). 처음 보인 개선은 촬영일 차이였음.
  - 실제 사용자 폴더 변화 없음.
