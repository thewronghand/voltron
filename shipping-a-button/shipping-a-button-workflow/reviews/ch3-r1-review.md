# 3장 1라운드 독립 리뷰 (2026-12-04)

- 범위: `git diff bc7224c..HEAD` (74e12cd), 벤더 Knative 매니페스트·bun.lock은 고정·신뢰 설정만 확인
- 판정: **FAIL** — CRITICAL 0 / HIGH 1 / MEDIUM 5 / LOW 7

## HIGH
- lint 게이트를 인라인 `eslint-disable` 주석 한 줄로 끌 수 있음 (`noInlineConfig` 없음). S-03·S-04 게이트 무력화.

## MEDIUM
- lint 구멍: 템플릿 리터럴·문자열 연결 계산 접근, `useInsertionEffect` 누락, `.js/.jsx/.mts` 등 미검사, `const { error } = console`·`globalThis.console.error()` 통과
- SECURITY.md: esbuild(Storybook 경유)도 Bun 기본 신뢰 목록이라 postinstall이 실행되는데 문서가 "나머지는 전부 막힘"이라고 씀
- docs/api.md: activator 경유 경로와 C-14 400(chunked) 미반영
- parity 커버리지 공백: 경로 변형(`//`, `/./`, `%2f` …)이 `/api/`에 걸려 있지 않음. 새 Go 홉 두 개(activator, queue-proxy)를 지나는데 미검증
- WebGPU 차트: 정리 뒤에도 진행 중인 drawBars가 canvas를 다시 configure·destroy할 수 있는 경합

## LOW
- target-burst-capacity 미고정(max-scale 올리면 activator가 빠져 /api 전체 403), controller SA 권한 과다, parity 정적 자산 최종 비교가 항상 참, glob override 범위 밖인데 Storybook 빌드가 게이트에 없음, canvas 접근성 이름 없음·리사이즈 시 늘어남, 160 중복 정의, 쓰지 않는 kernel `style`, CONTRIBUTING 서술 불일치

## 처리
- 수정 라운드 1: HIGH·MEDIUM 전부, LOW 중 target-burst-capacity·controller 권한·parity 비교·Storybook 게이트·canvas 접근성·CONTRIBUTING. 남김(기록만): canvas 리사이즈, 160 중복, kernel `style`.
