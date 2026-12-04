# 3장 2라운드 독립 리뷰 (2026-12-05)

- 범위: `git diff 74e12cd..HEAD` (27d8791) — 1라운드 수정 + C-13 half-close fixture
- 판정: **PASS** — CRITICAL 0 / HIGH 0 / MEDIUM 2 / LOW 3. 1라운드 HIGH(인라인 주석 우회) 해소 확인.

## MEDIUM
- M-1 린트 게이트: 지적된 형태는 막혔지만 `import { default as R }`, 대입 별칭, `Reflect.get`, `require("react")[...]`, 동적 import, `globalThis["con"+"sole"]`, `node:console` import 등은 여전히 통과. 문서(CONTRIBUTING)는 "모든 방법을 막는다"고 과장.
- M-2 C-13: "응답 0바이트 / +0"은 FIN 시점에 달림. 즉시 FIN은 0바이트, 200ms 이후 FIN은 정상 200. 중간(수십 ms)에선 요청이 이미 업스트림에 전달된 뒤 0바이트로 끝나 CSV는 "0바이트 / +1"이 될 수 있음(추론, CSV는 미프로브). docs/api.md에 C-13 예외 누락.

## LOW
- parity 미참조 파일이 `_global-error` chunk인지 식별하지 않음 / lint-gate 테스트가 경고 문구에 의존 / `elapsed < closeWithinMs` 검사가 사실상 죽은 코드

## 처리
- 수정 라운드 2: M-1은 값싼 구멍(default-as import, console 모듈 import, globalThis 계산 접근)만 막고 문서를 "흔한 표기 억제, 적대적 우회 차단 아님"으로 낮춤 — 린트로 "useEffect 전부 제거"를 완전히 강제할 수 없다는 것 자체가 기록할 결과. M-2는 C-13 문구를 FIN 시점 의존으로 고치고 지연 FIN은 1장 RST 경합 NOTE처럼 기록. LOW 3건 수정.
