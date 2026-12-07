역할: executor (위임받은 실행자)
- 하위 에이전트를 띄우지 않는다. 커밋하지 않는다. PASS·독립 리뷰 표현을 쓰지 않는다. 관측 사실과 EXIT만 보고한다.
- 공통 원칙 t3-지시-공통.md. 직전 커밋 181b23c(T3b·T3c). 리뷰 4회차 PASS, LOW만 남음(아래 2번).

## 할 일 (린트·테스트만, 제품 동작 변경 없음)
1. **useEffect 금지 린트**: `src/renderer/src/hooks/` 밖 렌더러 코드에서 `useEffect`·`useLayoutEffect`·`useInsertionEffect`를 쓸 수 없게 한다.
   - 막을 형태: `import { useEffect } from 'react'`(별칭 포함), `React.useEffect(...)`·`React.useLayoutEffect(...)`(기본·네임스페이스 import 경유).
   - 메시지(한국어, 짧게): 왜 막는지(에이전트가 베끼는 코드베이스라 판단이 필요한 API를 래퍼 한 곳에 가둔다) + 대안(렌더 중 계산·useMemo, 이벤트 핸들러, key/렌더 중 이전 값 비교, useSyncExternalStore, ref 콜백, 진짜 외부 동기화는 hooks/ 래퍼).
   - hooks/ 안은 허용. 현재 코드 오탐 0.
   - T2에서 남긴 임시 override(App·useModelInstalls·useMixer 등)가 config에 하나도 남지 않았는지 확인하고 결과 보고.
2. **리뷰 4회차 LOW 반영**:
   - 래퍼(useAbortableEffect·useApplyEffect·useReleaseEffect)를 별칭(`as`)이나 네임스페이스 import로 쓰는 것을 막는다(가드·exhaustive-deps·알림 규칙 우회 차단).
   - 부모 알림 규칙: `onX!()`·`props.onX!()`(TS non-null)도 잡는다. 결과 멤버 접근 예외를 `.then`/`.catch`/`.finally`만으로 좁힌다(메시지와 일치).
   - tests/modelsContext.test.tsx 실패 경로 테스트에 revision 유지 단언을 더한다(실패 시 revision을 +1로 바꾸는 mutation에서 실패해야 함).
3. 새 설명 주석 금지(린트 예외 이유 같은 도구 제약 설명만, 짧게).

## 검증 (app 폴더, EXIT)
```
pnpm typecheck; echo "EXIT=$?"
pnpm lint; echo "EXIT=$?"
pnpm test > /tmp/claude-501/t3-test.log 2>&1; echo "EXIT=$?"
node scripts/quality-baseline.mjs --detail
```
- fixture(임시 파일, 끝나면 삭제·git status 확인): hooks/ 밖 named/별칭 import, `React.useEffect`(기본·네임스페이스), useLayoutEffect·useInsertionEffect → EXIT=1. hooks/ 안 useEffect → EXIT=0. 래퍼 별칭·네임스페이스 import → EXIT=1. `onX!()` → EXIT=1, `onX().then(…)` → EXIT=0, `onX()?.toString()` → EXIT=1.
- 새 테스트 mutation 확인 후 원복(cmp).

## 보고
t3d-r1-last.md. 마지막 답변에 요약.
