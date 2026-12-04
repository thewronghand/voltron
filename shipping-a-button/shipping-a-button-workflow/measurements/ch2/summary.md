# 2장 측정 요약 (2026-12-04)

코드 줄 수는 최종 커밋 `4772343` 기준으로 다시 셌다. 빌드·메모리·지연·부하·pod 수는 `b781bcd` 배포본에서 잰 값이다(아래 "재측정하지 않은 이유").

| 항목 | 1장 | 2장 |
|---|---|---|
| 버튼까지 시간 | 51m29s | 1h21m51s (.ch2-clock) |
| 코드 줄 수 (tokei) | 2,337 + 테스트 1,176 | 3,622 + 테스트 2,082 (`4772343`) |
| 언어 | TS/Rust/Bash + Perl | 동일 |
| 의존성 (직접/락) | 2 / 22 | 5 / 98 |
| 컨테이너 이미지 | 22 | 24 (방법은 아래) |
| 빌드 cold / warm | 72.1 / 5.8 s | 513.8 / 3.6 s (build.result.txt) |
| 메모리 | 2.9 GiB | docker stats 3.89 GiB (anon 2.89 GiB) |
| 지연 p50 / p95 | 3.62 / 4.78 ms | 4.54 / 5.94 ms (n=500) |
| pod / 컨테이너 | 21 / 29 | 23 / 33 |
| 설정 줄 (YAML) | 1,015 (1,015) | 1,252 (1,187) |
| 클러스터 내 1,000명 | 157 rps, 실패 52.7%, p50 4.5 s / p95 10.1 s, CSV 5,516 = 카운터 +5,516 | 137 rps, 실패 52.2%, p50 5.2 s / p95 10.9 s, CSV 4,907 = 카운터 +4,907, 재시작 0 |

## 코드 줄 수 재측정 (`4772343`)

- 방법(1·2장 동일): `git archive <커밋>`을 풀고 `tokei -o json -e baseline -e golden -e docs -e tools/load -e '*.md' -e '*.json' -e '*.yaml' -e 'bun.lock' .` (tokei 15.0.0). 물리 줄(code+comments+blanks)을 더하고, `*.test.ts(x)`는 테스트 줄로 따로 센다. TSX는 TypeScript에 합친다.
- 1장 `origin/main`(2e983d7): TypeScript 1,979, Rust 113, Shell 215, Dockerfile 30 = **2,337**, 테스트 **1,176** (16개 파일). 공개 수치가 그대로 재현됨.
- 2장 `4772343`: TypeScript 3,132 (ts 2,991 + tsx 141), Rust 113, Shell 277, Dockerfile 100 = **3,622**, 테스트 **2,082** (24개 파일).
- 이전 값(5라운드 전): 3,435 + 1,806. 차이는 5·6라운드의 자산 서빙·pre-head 502·parity 자산 블록·실제 Next 빌드 테스트.

## 이미지 수 — 방법 하나로 통일

- 방법: 배포된 클러스터의 pod가 실제로 돌리는 고유 이미지(컨테이너·init 컨테이너, Istio 프록시, kind 시스템 pod, ingest Job 포함) + kind 노드 이미지(`kindest/node`) + 클러스터 안 부하 생성기(`grafana/k6`).
- 2장: pod 이미지 22개(실행 중 클러스터) + 2 = **24**.
- 1장: `origin/main` 매니페스트의 이미지 12개(acme 7개 + kafka·dgraph·pilot·proxyv2·neo4j) + 같은 kind 버전의 시스템 이미지 8개 = 20개, + 2 = **22**. 1장 공개 수치와 일치한다. 1장 당시 방법은 기록이 없어 "이 방법이면 재현된다"까지만 확인했다.
- pod 이미지만 세면 1장 20 / 2장 22. 두 읽기 모두 README §9 각주 ⁸에 남겼다.
- 빌드 단계 베이스 이미지(node:24.11.1-slim, 2장의 oven/bun·debian:bookworm-slim)는 양쪽 모두 세지 않는다.

## 방법 주의

- 메모리: 1장 2.9 GiB의 측정 방식을 재현하지 못함. docker stats(3.89 GiB, 페이지 캐시 포함), cgroup anon(2.89 GiB), pod별 working set 합(3.29 GiB)을 함께 기록. README에는 두 읽기를 모두 적고 1장과 비교하지 않는다고 밝혔다.
- 부하 단계(30s↑1000, 60s 유지, 10s↓)는 1장과 같다고 가정. 1장 단계 정의 원본 미확인.
- 지연 측정 도구가 1장과 같은지 확인 불가(curl time_total 기준).

## 재측정하지 않은 이유

- `git diff b781bcd 4772343`에서 button·button-worker·kernel·infra는 바뀌지 않았고 `services/Dockerfile`만 3줄(Next 이미지에 `.next/static` 복사) 늘었다. CSV 경로(ingress → button-worker → button)는 portal-next를 지나지 않으므로 지연·부하는 다시 재지 않았다.
- 빌드 시간은 이 3줄 추가 뒤 다시 재지 않았다. api-edge 이미지에도 쓰지 않는 `.next/static`(약 0.6 MB)이 들어간다(두 Next 앱이 같은 Dockerfile 단계를 씀).
