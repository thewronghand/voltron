# 3장 측정 요약 (2026-12-05)

모든 항목은 `feat/chapter-3-maintenance`의 `27d8791`에서 쟀다(작업 트리 깨끗함). 클러스터 측정은 03:36 KST에 이 커밋으로 다시 배포된 `kind-shipping-a-button`에서 했다(배포·매니페스트·코드는 건드리지 않음). 방법은 2장과 같고, 바뀐 점은 각 절에 적었다.

| 항목 | 2장 | 3장 |
|---|---|---|
| 버튼까지 시간 | 1h21m51s | **1h22m55s** (범위 51m33s ~ 1h22m55s, 아래) |
| 코드 줄 수 (tokei) | 3,622 + 테스트 2,082 (`4772343`) | **4,342 + 테스트 2,562** (`27d8791`, 테스트 파일 27개) |
| 언어 | TS/Rust/Bash + Perl | TS/Rust/Bash + **CSS, JavaScript, WGSL(TS 안에 문자열로)** + Perl |
| npm 의존성 (직접/락) | 5 / 98 | **6 / 464** (워크스페이스 11개 포함) |
| 컨테이너 이미지 | 24 | **31** (pod 이미지 29 + kindest/node + grafana/k6) |
| 빌드 cold / warm | 513.8 / 3.6 s | **495.6 / 3.2 s** |
| 메모리 (api-edge 켜짐) | docker stats 3.89 GiB (anon 2.89) | **4.55 GiB (anon 3.36)**, pod 합 3.72 |
| 메모리 (api-edge 0개) | — | 4.46 GiB (anon 3.25), pod 합 3.61 |
| CSV 지연 p50 / p95 | 4.54 / 5.94 ms | **4.42 / 5.27 ms** (n=500) |
| API 지연 warm p50 / p95 | — | 5.15 / 6.90 ms (n=200) |
| API cold start | — | 중앙값 **5.62 s** (5.20–6.81, n=5) |
| pod / 컨테이너 | 23 / 33 | **29 / 42** (api-edge 켜짐) · 28 / 39 (0개) |
| 설정 줄 (YAML) | 1,252 (1,187) | 2장 방식 그대로 18,535 (18,470) = 직접 쓴 것 1,585 (1,520) + 벤더링 Knative 16,950. 새 비YAML 설정 160 포함 시 직접 쓴 것 1,745 |
| 클러스터 안 1,000명 | 137 rps, 실패 52.2%, p50 5.2 s / p95 10.9 s, CSV 4,907 = +4,907, 재시작 0 | **139 rps, 실패 40.7%, p50 4.9 s / p95 11.1 s, CSV 6,451 = +6,451, 재시작 0** |

## 코드 줄 수 (`loc.txt`)
- 방법은 2장 각주 ⁷ 그대로다(`git archive` + tokei 15.0.0, 같은 -e 목록). 2장 `4772343`을 다시 세도 3,622 + 2,082가 그대로 나온다.
- 3장: TypeScript 3,591 (ts 3,215 + tsx 376), Rust 113, Shell 331, Dockerfile 101, CSS 64(design-system 스타일 3개), JavaScript 142(`services/eslint.config.js`) = 4,342. 테스트 2,562.
- WGSL: `.wgsl` 파일은 없다. `design-system/components/gpu.ts` 6–26행에 문자열로 들어 있어(약 19줄) TypeScript로 세었다.
- 제외 규칙은 여전히 맞는다. `storybook-static/`은 `design-system/.gitignore`에 있어 archive에 없고, `bun.lock`은 -e로 빠진다. Knative YAML과 `kustomization.yaml`은 `*.yaml`로 빠진다. `eslint.config.js`·`.storybook/*.ts`는 설정 줄에도 들어간다(2장 `next.config.ts`와 같은 이중 계산).

## 의존성 (`deps.txt`)
- 직접 6: kafkajs, neo4j-driver, next, react, react-dom, random-auth-package.
- 락 464(워크스페이스 11). 워크스페이스 밖 453개를 의존 closure로 배타 배정: runtime 77(2장 76, +random-auth-package), ESLint 108, Storybook 261, 기타 dev 7. 늘어난 366개 중 365개가 개발 도구 몫이다.
- 이미지: 실행 중 pod 이미지 29 = 2장 22 + Knative 7(controller, webhook, autoscaler, activator, queue, net-istio controller·webhook). +2 = 31. api-edge 0개일 땐 27(+2 = 29).

## 빌드 (`build.sh`, `build.raw.txt`)
- 2장 `build.sh` 그대로(주석만 바꿈). cold 495.6 / 474.9 / 501.7 s → 495.6. warm 3.549 / 3.284 / 3.228 / 3.235 / 3.218 s → 3.235. load 1.8–4.2.
- 빌드 컨텍스트에 `storybook-static/`(8.5 MB)이 있었다(up.sh도 이미지 빌드 전에 Storybook을 빌드하므로 같은 조건).
- Storybook 정적 빌드(각주용, 3회): 1.318 / 0.784 / 0.766 s → 0.78 s. 캐시가 있었을 수 있다.

## 메모리 (`memory.*`)
- docker stats = cgroup `memory.current − inactive_file`(2장 3.887 GiB도 이 식으로 재현됨).
- 켜짐(04:14): 4.554 GiB, anon 3.36, pod 합 3.72. 0개(04:16): 4.457, anon 3.25, pod 합 3.61.
- scale to zero로 아끼는 메모리는 약 0.1 GiB(api-edge 124 MiB)다. Knative 제어부 pod 6개가 늘 164 MiB를 쓴다.

## 지연 (`latency.*`, `api-warm.*`, `api-cold.*`)
- 2장 CSV URL은 기록이 없었는데, Kafka에서 2장 측정 시각(12:40)의 누름 530개가 모두 `M001 2026-07`이었다 → `/m/M001/2026-07.csv`로 확정. 30회 워밍업 후 500회, nearest rank. p50 4.42 / p95 5.27 ms, max 46.2, 전부 200.
- API warm `/api/periods.json` 200회: p50 5.15 / p95 6.90 ms.
- API cold: pod가 0개가 될 때까지(매번 90–95 s) 기다린 뒤 첫 요청. 5.62 / 6.42 / 5.52 / 6.81 / 5.20 s → 중앙값 5.62 s. 바로 뒤 요청은 21–74 ms.

## pod / 컨테이너 (`pods.*.txt`)
- 모든 namespace, 완료 Job 포함. 사이드카와 native sidecar init(istio-proxy)도 센다. 2장 33개도 이 방식으로 재현된다.
- 켜짐 29 / 42, 0개 28 / 39. 표에는 켜짐 값을 넣었다(2장 api-edge는 상시 Deployment). `loadtest` namespace는 뺐다.

## 설정 줄 (`config.txt`)
- 직접 쓴 YAML 15개 1,520(kustomization 149, 45-api-edge 68 포함) + next.config 2개·config.capnp 65 = 1,585. 새 비YAML: eslint.config.js 142, .storybook main 10·preview 8.
- 벤더링 Knative YAML 16,950(crds 6,719, core 9,564, net-istio 667).
- 최장 줄은 여전히 `20-mesh.yaml` 28,754자다. 벤더링 YAML 최장은 505자.

## 클러스터 안 1,000명 (`load-in/`)
- 2장 각주 ¹⁴와 같다(`tools/load/in-cluster.sh u1000`, 같은 단계·스크립트). load 2.7 → 1.9.
- 14,940 요청, 138.8 rps, 실패 40.7%, p50 4.90 s / p95 11.15 s. CSV 6,451 = 카운터 18,080 → 24,531.
- 컨테이너 재시작은 0이다. 스크립트 EXIT=1은 따로 생긴 것이다. 카운터 읽기(`/api/counter.json`)가 Knative를 지나며 api-edge pod를 새로 띄웠고, pod 이름이 바뀌어 restarts diff가 달라졌으며, pipefail이 그 diff를 종료 코드로 냈다. k6 Job은 Completed. 2장 `loadtest/u1000` Job은 스크립트가 지우고 다시 만들었다(2장 결과 파일은 그대로).

## 버튼까지 시간 (`time-until-button.txt`)
- 시작 15:51:58(reflog상 브랜치 생성 시각과 같음). 근거: Kafka CreateTime, ReplicaSet·Revision 생성 시각, 이미지 빌드 시각, reflog.
- 15:55 배포 + 누름 22개: 3장 커밋 전(main) → 제외.
- 16:22:48 누름: Knative만 손으로 적용했고(CRD 16:18:33, api-edge-r1 `:chapter-2` 16:21:44) 앱은 2장 코드 → 제외(30m51s).
- 16:35–16:38: `:chapter-2` 태그로 재빌드. serverless 브랜치(random-auth-package + Knative)로 추정한다. 16:39:34·16:42:48에 롤아웃 → 첫 누름 **16:43:30.564** = **51m32.6s** (하한).
- 17:10:51 첫 `:chapter-3` 통합 배포 → 첫 누름 **17:14:52.509** = **1h22m54.5s** (상한, 권장. 2장과 같은 "전체 스택" 정의).
- 16:35 빌드의 출처는 시각으로 추정한 것이고 빌드 로그는 없다.

## 발견·주의
- 배포 이미지에 `design-system/storybook-static/`(6.9 MB)이 들어간다. `COPY services`가 가져가고 `.dockerignore`가 막지 않는다. 서빙하지 않는 파일이다. 서비스 이미지는 377 MB(2장 button 367 MB).
- 3장에서는 약 90 s 동안 요청이 없으면 첫 `/api/` 요청이 약 5 ms 대신 약 5.6 s 걸린다(api-edge가 0개로 줄어 있어서). 부하 스크립트의 카운터 읽기도 마찬가지다.
- 시간 측정 중 load average는 1.3–4.2였다. 경합으로 다시 잰 측정은 없다.
