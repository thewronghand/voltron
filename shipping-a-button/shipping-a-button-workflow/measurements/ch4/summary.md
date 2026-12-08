# 4장 측정 요약 (2026-12-08)

모든 항목은 `feat/chapter-4-build`의 `3112a02`(리뷰 r3 반영, 작업 트리 깨끗함)에서 쟀다. 클러스터 측정은 15:16:54–15:21:34 KST에 이 커밋의 `infra/up.sh`(EXIT 0)로 다시 배포된 `kind-shipping-a-button`에서 했다. 방법은 3장과 같고, 바뀐 점과 새로 센 것은 각 절에 적었다.

측정 내내 다른 세션이 같은 머신을 썼다. 같은 colima VM에 e2e 스택(mysql·redis·node)이 있었고, Playwright headless Chrome과 Gradle/Kotlin 데몬도 돌았다. load average는 3장 측정 때 1.3–4.2였고 이번에는 1.7–25였다. 그래서 측정마다 load를 같이 적었고, 경합이 의심되는 두 항목(CSV 지연, API cold start)은 다시 쟀다(아래 "재측정한 것과 이유").

| 항목 | 3장 | 4장 |
|---|---|---|
| 버튼까지 시간 | 1h22m55s | **2h08m54s** (10:15:50 → 12:24:43.718) |
| 코드 줄 수 (tokei) | 4,342 + 테스트 2,562 (`27d8791`, 테스트 파일 27개) | **7,811 + 테스트 2,742** (`3112a02`, 테스트 파일 31개). 이 중 Starlark 1,994 |
| 언어 | TS/Rust/Bash + CSS, JavaScript, WGSL(TS 안) + Perl | 같음 + **Starlark**. Dockerfile은 없어짐 |
| npm 의존성 (직접/락) | 6 / 464 (워크스페이스 11) | **6 / 465** (+pnpm). rules_js용 pnpm-lock.yaml 449 패키지 |
| Bazel 모듈 (직접/전이) | — | **7 / 29** (해석 36) |
| Bazel이 받는 툴체인·바이너리 | — | 툴체인 Node·bun·Rust(host, wasm32), 베이스 이미지 2, .deb 3, 보조 바이너리 13 |
| 컨테이너 이미지 | 31 (pod 29 + 2) | **31**, 같음 |
| 빌드 cold / warm | 495.6 / 3.2 s | **542.1 / 0.36 s** (cold = 다운로드 포함, 152–621 s로 흩어짐). 다운로드 없는 cold 28.3 s |
| 메모리 (api-edge 켜짐) | 4.55 GiB (anon 3.36), pod 합 3.72 | **4.57 GiB (anon 3.44)**, pod 합 3.49 |
| 메모리 (api-edge 0개) | 4.46 GiB (anon 3.25), pod 합 3.61 | 4.42 GiB (anon 3.30), pod 합 3.35 |
| Bazel 서버 메모리 (호스트, VM 밖) | — | 빌드 중 최고 RSS 392–672 MiB |
| CSV 지연 p50 / p95 | 4.42 / 5.27 ms (n=500) | **4.70 / 7.46 ms** (n=500, 3회째, load 2.9) |
| API 지연 warm p50 / p95 | 5.15 / 6.90 ms (n=200) | 5.56 / 6.89 ms (n=200) |
| API cold start | 중앙값 5.62 s (5.20–6.81, n=5) | 중앙값 **6.69 s** (5.86–7.08, n=5, load 1.7–3.3) |
| pod / 컨테이너 | 29 / 42 · 28 / 39 | **29 / 42** · 28 / 39, 같음 |
| 설정 줄 (YAML) | 18,535 (18,470), 직접 쓴 것 1,585 | 3장 방식 그대로 **18,541** (18,470), 직접 쓴 것 1,591. 4장 새 설정 2,044(Starlark 1,994 포함)는 따로 |
| 클러스터 안 1,000명 | 139 rps, 실패 40.7% | 재지 않음(이번 측정 범위 밖) |

## 1단계: 리뷰 r3 반영 커밋 `3112a02`과 게이트

- minor 1: `tools/determinism.sh` run()의 test와 build 모두에 `--disk_cache= --remote_cache=`를 붙였다.
- nit 1: `tools/next-build.sh`에 주석을 달았다. 임시 경로가 `.next`의 몇 파일에 남지만 next-app-tree.sh가 /app/services로 바꾸고, 고정 경로를 쓰면 두 output base가 동시에 빌드할 때 충돌한다는 내용이다.
- nit 2: `tools/next-stale-inputs.sh`
  - 확인할 수 없으면 EXIT 2(ERR trap)를 낸다.
  - 자신이 만든 임시 디렉터리만 지운다.
  - build()에 `--remote_cache=`를 붙였다.
- nit 3: `tools/next_build_secret.bzl`
  - SAB_NEXT_BUILD_SECRET가 없는 경로를 가리키면 fetch가 실패한다.
  - ln의 다른 실패는 메시지로 보인다.
- nit 4: `tools/next_app.bzl`의 Next 입력에서 rules_js 패치를 뺐다. `tools/BUILD.bazel`의 exports_files에서도 뺐고, MODULE.bazel은 계속 쓴다.
- 게이트 결과(모두 EXIT로 판정):

  | 게이트 | EXIT | 결과 |
  |---|---|---|
  | `bazel test //...` | 0 | 37개 타깃, node 테스트 110개 통과 (`bazel-test-final.log`) |
  | determinism | 0 | 두 비교 모두 11/11. 49 / 49 / 167 s, load 7–24 (`determinism-final.*`) |
  | next-stale-inputs | 0 | 1,978개 항목, 78 s |
  | up.sh | 0 | 280 s (`up-final.log`) |
  | parity | 0 | CASE 256, 카운터 +22 (`scratchpad/t8-parity.log` = `parity-final.log`) |

- 시크릿 경로 확인:
  - 없는 경로를 지정하면 EXIT 1과 메시지가 나온다.
  - 보관본을 지정하면 EXIT 0이고 그 파일에 링크한다.
  - 기본 경로에 파일이 없으면 0600으로 새로 만든다.
  - 끊긴 심링크가 있으면 ln 오류가 보인다.
- nit 2 변이 확인: 라우트를 깨면 첫 빌드가 실패하고 EXIT 2가 나오며, 임시 디렉터리는 남지 않는다.
- r2(`020f7d6`) 대비 digest가 바뀐 것은 portal-next와 api-edge뿐이다(nit 4로 Next 입력 digest가 바뀜). 나머지 이미지 7개, Wasm, YAML은 같다.

## 버튼까지 시간 (`time-until-button.txt`)

- 시작은 10:15:50이다(`.ch4-clock`, reflog의 브랜치 생성 시각과 같음). 근거는 Kafka CreateTime, ReplicaSet·Revision 생성 시각, 커밋 시각이다.
- 10:18:34–10:20:36의 누름 22개(offset 24575–24596)는 3장 스택에서 한 T0 parity라서 뺐다.
- 첫 4장 배포:
  - button ReplicaSet `:chapter-4`는 12:24:10, api-edge-r4는 12:24:22에 생겼다.
  - 이미지 9개 모두 Bazel로 빌드했다(T5). `ca8aed7`은 같은 트리에서 12:28:04에 커밋됐다.
  - 첫 누름은 offset 24597, **12:24:43.718** → **2h08m53.7s**. 3장과 같은 "전체 스택" 정의다.
- 그 뒤의 결정성 작업과 리뷰 r1–r3(12:46–15:09)은 넣지 않았다(3장도 첫 통합 배포 기준). 마지막 커밋까지 재면 4h53m31s다.

## 코드 줄 수 (`loc.txt`)

- 방법은 3장 그대로다: `git archive` + tokei 15.0.0, 같은 -e 목록, `*.test.ts(x)`는 따로 센다.
  - 이 방법으로 `27d8791`을 세면 4,342 + 2,562가 그대로 나온다.
  - 4장 출발점 `fec8705`(3장 머지)는 4,445 + 2,616이다. 3장 측정 뒤의 커밋이 eslint.config.js, tools, 테스트를 늘렸다.
- 4장 내역(합 **7,811**, 테스트 2,742 / 31개):
  - TypeScript 3,974 + TSX 376
  - **Starlark 1,994** (tokei의 "Bazel": BUILD.bazel 16개 1,229, MODULE.bazel 167, .bzl 4개 598)
  - Shell 1,081 (9개: up.sh 330, image-layer.sh 191, determinism.sh 144, next-stale-inputs.sh 120, next-app-tree.sh 119, pnpm-lock.sh 72, next-build.sh 67, next-build-inputs.sh 20, down.sh 18)
  - JavaScript 209, Rust 113, CSS 64, Dockerfile 0
- `fec8705` 대비 비테스트 +3,366(Starlark +1,994, Shell +750, TS +723, Dockerfile −101), 테스트 +126. Starlark를 빼면 5,817이다.
- Starlark는 코드로 세었고 설정 줄에도 따로 적었다(3장 eslint.config.js와 같은 이중 계산).

## 의존성 (`deps.txt`)

- npm(3장 방법, `deps.mjs`):
  - 직접 6개는 그대로다. 락 465개(워크스페이스 11).
  - 워크스페이스 밖 454개의 배정: runtime 77, ESLint 108, Storybook 261, 기타 dev 8.
  - 기타 dev가 1 늘어난 것은 pnpm 10.34.9를 root devDependency로 넣었기 때문이다. bun audit이 pnpm-lock.yaml을 쓰는 pnpm까지 보게 하려는 것이다.
  - 같은 스크립트로 3장 464 / 77 / 108 / 261 / 7이 재현된다.
- rules_js용 `services/pnpm-lock.yaml`(bun.lock에서 파생, `tools/pnpm-lock.sh`): importers 12, packages 449, snapshots 450. bun.lock의 워크스페이스 밖 454개는 고유 name@version으로 449개이고, pnpm-lock.yaml과 같은 449개다.
- Bazel 모듈(`bazel mod graph`):
  - 직접 7개: aspect_rules_js 3.6.1, bazel_lib 3.9.0, platforms 1.1.0, rules_nodejs 6.7.7, rules_oci 2.3.5, rules_rust 0.75.0, tar.bzl 0.10.4
  - 해석 36개 = 전이 **29개**. 이 레포가 안 쓰는 rules_kotlin, rules_swift, rules_apple, rules_android, rules_java, rules_python, protobuf, abseil-cpp, googletest가 들어 있다.
  - `MODULE.bazel.lock`(715줄)의 registry 해시 248개 = MODULE.bazel 208개(모듈 이름 44, 해석 중 본 모든 버전) + source.json 39 + bazel_registry.json 1
- 외부 repo:
  - 빌드와 테스트를 한 뒤: 903개(npm 774 = 패키지 322 + __links 452)
  - `//:images`만 cold로 빌드한 뒤: 725개(npm 536)
- Bazel이 받는 툴체인·바이너리(darwin-arm64, 풀었을 때 크기):
  - Node 24.11.1 199 MB, bun 1.3.5 58 MB
  - Rust 1.96.0 host 974 MB, wasm32 938 MB, shellcheck 0.12.0 39 MB (테스트·Wasm 전용, `//:images`는 안 받음)
  - 베이스 이미지 node:24 slim 77 MB, debian bookworm-slim 28 MB
  - .deb 3개(ca-certificates, libssl3, openssl), kafkajs 2.2.4 tarball
  - 보조 바이너리 13개: regctl, bsdtar, zstd ×2, coreutils, copy_directory, copy_to_directory, spawn_binary, jq ×2, yq, hermetic_launcher stub ×2
  - workerd는 npm 패키지로 온다.
- 이미지: 실행 중 pod 이미지 29 + 2 = 31(api-edge 0개일 때 27 + 2). 3장과 같다. 베이스 이미지는 이제 Docker가 아니라 rules_oci가 받는다.

## 빌드 (`build.sh`, `build.*.raw.txt`, `build.cold-dl.profile.txt`)

- 측정 대상은 `bazel build --disk_cache= --remote_cache= //:images`다(이미지 9개의 OCI 레이아웃, up.sh가 빌드하는 것).
  - Docker·kind 로드는 3장처럼 시간에서 뺐다.
  - Bazel 서버 시작은 시간에 들어간다.
  - 디스크 캐시와 원격 캐시는 설정에도 없고, 모든 실행에서 끈다.

| 모드 | 하는 일 | 3회(warm은 5회) | 중앙값 | load |
|---|---|---|---|---|
| warm | 바뀐 것 없이 다시 빌드 | 0.409 / 0.356 / 0.344 / 0.336 / 0.588 s | **0.356 s** | 5.3 |
| cold-dl | `clean --expunge` + repository cache 전부 비움(다운로드·압축 풀기·액션 모두 다시) | 620.762 / 542.069 / 152.032 s | **542.1 s** | 10.1 / 6.7 / 4.9 |
| cold-extract | expunge + repo contents cache만 비움(다운로드는 유지) | 34.516 / 37.431 / 37.658 s | **37.4 s** | 7.7–8.8 |
| cold | expunge만(repository cache 유지) | 28.144 / 28.329 / 32.221 s | **28.3 s** | 6.5–7.9 |

- warm은 3장 3.235 s와 바로 비교된다("바뀐 것 없음"이라는 같은 상태).
- cold-dl 해석:
  - 세 번 모두 프로세스 366개, critical path 24.6 / 20.7 / 21.5 s로 같은 일을 했다. 차이는 다운로드 시간이다.
  - 3회째 프로파일: 저장소 fetch의 합집합이 152 s 중 121 s, 액션 구간은 약 22 s였다.
  - `//:images`가 받는 양은 486 MiB다. 처리량이 0.8–4 MB/s로 흔들린 셈이다.
  - 가장 긴 fetch: Node 툴체인 67 s, node:24 slim 베이스 이미지 65 s, bun 41 s, next-swc 40 s, regctl 39 s.
  - 모듈 해석 중 "parse starlark options"에 30 s가 걸렸다. `.bazelrc`의 `common --@rules_rust//rust/settings:lto=manual` 때문에 이미지만 빌드해도 rules_rust 소스를 받아야 해서다(그 fetch가 29 s).
- 3장과의 비교:
  - 3장 cold(`docker builder prune -af` + `--no-cache`, 495.6 s)는 npm 패키지와 .deb를 다시 받았지만, 베이스 이미지는 Docker에 남아 있었다.
  - 가장 가까운 것은 cold-dl이다. 다만 4장 쪽이 베이스 이미지와 Node·bun까지 더 받는다.
  - cold-dl 값은 네트워크에 따라 4배까지 흔들렸다(3장 세 번은 475–502 s).
  - 3장 방법에는 다운로드를 남기고 다시 빌드하는 단계가 없었다. 그래서 cold 28.3 s에 대응하는 3장 값은 없다.
- up.sh는 이미지를 빌드하기 전에 `bazel test //...`도 돌린다. 그 비용은 결정성 게이트 3회째(테스트 먼저, 새 output base)로 어림할 수 있다: r2 95 s, 최종 167 s(load 7–24).

## 레이어 캐시 (`layer-cache-ch4.sh`, `layer-cache-final.*`)

- r1 측정과 같은 스크립트·상태를 기준 커밋에서 한 번 더 돌렸다(레이어는 gzip). 각 상태 1회다.

| 상태 | 4장 시간 | 4장 바뀐 이미지 / 새 레이어 | 3장 (`fec8705`, docker build) |
|---|---|---|---|
| warm | 0.214 s | — | — |
| 소스 변경 (button main.ts 주석 한 줄) | 1.408 s | 6/9, **1개 93,318 B** | 15.3 s, 8/9, 20개 43.1 MB |
| 의존성 변경 (kafkajs 패치 주석) | 18.783 s | 8/9, **4개 22,346,293 B** | 160.9 s, 8/9, 26개 56.2 MB |

- 이미지 9개 아카이브 합은 766,687,744 B다(3장 771,096,064 B).
  - up.sh는 바뀐 것과 상관없이 9개를 매번, 그것도 두 번(호스트→Docker, Docker→kind) 보낸다.
  - 그래서 레이어 캐시의 이득이 배포 전송량에는 아직 닿지 않는다.
- r1 대비 바이트는 소스 쪽은 같고 의존성 쪽이 272 B 다르다(nit 4로 Next 앱 레이어 내용이 바뀜).
- 시간은 r1(4.3 / 40.2 s)보다 짧다. 1회씩 잰 값이라 load 차이로 본다.
- 스크립트가 바꾼 파일은 모두 되돌렸다(git status 깨끗함, EXIT 0).

## 메모리 (`memory.*`, `bazel-memory.txt`)

- 3장 `memory.sh`를 그대로 썼다(revision 이름만 r4로 바꿈). docker stats = cgroup `memory.current − inactive_file`.
- api-edge 켜짐(15:25:55, load 5.6): **4.569 GiB**, anon 3.439, pod 합 3.49
- api-edge 0개(15:27:20): 4.422 GiB, anon 3.297, pod 합 3.35
- pod별:
  - 앱 pod는 비슷하다(api-edge 128 vs 124 MiB, portal-next 125 vs 118).
  - pod 합이 0.23 GiB 줄어든 것은 시스템 pod 쪽이다(istiod 57 vs 143, kube-controller-manager 104 vs 138, kube-proxy·kindnet·coredns). 이 pod들은 11월·12월 4일부터 떠 있던 것이라 재시작 때문은 아니다.
  - pod 밖 메모리(docker stats − pod 합)는 1.08 GiB로 3장 0.83 GiB보다 크다.
  - 둘 다 원인은 확인하지 못했다. 같은 VM의 다른 컨테이너(mysql 558 MiB 등) 때문에 메모리 압박이 생겼을 수 있다.
- Bazel 서버(JVM)는 호스트(colima VM 밖)에서 돌아 위 수치에 들어가지 않는다.
  - 빌드 중 최고 RSS: warm 581–672 MiB, cold 510–523, cold-extract 547–585, cold-dl 392–540
  - 쉬는 중:
    - 새 서버에서 `//:images`를 빌드한 뒤: RSS 425 MiB, heap used 201 MB, committed 297 MB, max 6,442 MB(호스트 24 GiB의 1/4)
    - 캐시된 `bazel test //...` 뒤: 638 MiB
    - macOS가 쉬는 페이지를 압축해서, 쉬는 중 RSS는 202–500 MiB 사이로 흔들린다.

## 지연 (`latency.*`, `api-warm.*`, `try1-*`, `try2-*`)

- 3장 `latency.sh`를 그대로 썼다: 30회 워밍업 + 500회 `/m/M001/2026-07.csv`, nearest rank. API는 `/api/periods.json` 200회.

| 회차 | 시각 | load | 조건 | CSV p50 / p95 (max) | API p50 / p95 |
|---|---|---|---|---|---|
| 1 | 15:25 | 6.3 | — | 5.77 / 11.78 ms (78.4) | 6.06 / 8.80 ms |
| 2 | 15:56 | 5.6 | Bazel 서버 떠 있음 | 5.63 / 8.76 ms (376.9) | 6.02 / 8.85 ms |
| 3 | 16:26 | 2.9–3.2 | Bazel 내림 | **4.70 / 7.46 ms** (83.6), 전부 200 | **5.56 / 6.89 ms** |
| 3장 | — | 3.6 | — | 4.42 / 5.27 ms | 5.15 / 6.90 ms |

- 표에는 3회째를 넣었다(3장과 load가 가장 비슷함).
- 3장 대비 CSV p50은 +6%, p95는 +42%다. API p95는 같다.
- load가 내려갈수록 3장 값에 가까워져서 이미지 차이보다는 경합으로 본다. 다만 CSV p95 차이는 남는다.

## API cold start (`api-cold.*`, `api-cold-swap.*`)

- 3장 방법에 pod 타임라인을 더했다(`api-cold.sh`). 요청마다 load, curl 시간, 요청 기준 pod 조건·init·컨테이너 시작 시각(1초 해상도), 첫 앱 로그, 이벤트를 적는다.

| 세트 | 시각 | load | 5회 | 중앙값 |
|---|---|---|---|---|
| 4장 1세트 | 15:2x–15:3x | 3.6–21.6 | 5.976 / 23.422 / 7.910 / 6.052 / 9.164 s | **7.910 s** (3장 대비 +41%) |
| chapter-3 이미지 대조 | 15:35:59 교체 후 | 25.5 → 3.3 | 24.104 / 9.066 / 5.694 / 5.917 / 5.628 s | **5.917 s** |
| 4장 2세트(되돌린 뒤) | 15:46–15:53 | 1.7–3.3 (3장 측정 때 1.3–2.7과 비슷) | 6.402 / 5.863 / 6.810 / 7.080 / 6.688 s | **6.688 s** (3장 대비 +19%) |

- 1세트가 ±30%를 넘어서 api-edge ksvc 이미지를 `:chapter-3`로 바꿔 대조했다. 표에는 2세트 값을 넣었다(범위 안).
- 분해:
  - 앱 컨테이너 시작 → Ready는 두 이미지 모두 1초, Ready → 응답은 0.5–1.4 s였다.
  - 흔들리는 곳은 pod init이다. load가 높을 때 istio-init·istio-proxy 시작이 13.8–19.6 s까지 늘었다. 1세트 2번째 표본: 생성 0.6 s → istio-init 시작 5.6 s → 끝 12.6 s → proxy 13.6 s → Initialized 19.6 s → 앱 20.6 s → Ready 21.6 s.
  - proxy CPU limit은 100m이다.
- 결론: 원인은 호스트 경합이고 이미지가 아니다. 1초 해상도라 2세트의 +19%(약 1 s)가 어디서 왔는지는 가르지 못했다.
- 교체 방법과 되돌림 확인(`api-cold-swap.txt`):
  - 바꾼 것은 실행 중 클러스터의 두 객체뿐이고 레포는 건드리지 않았다.
    - ksvc api-edge: revision 이름 api-edge-r4c3, 이미지 `:chapter-3`
    - VirtualService chapter-1: 헤더와 host를 r4c3로
  - 15:45:48에 커밋된 45·50 YAML을 다시 apply했다. Knative가 기존 api-edge-r4를 재사용했다(generation 6, latestReady r4, 이미지 `:chapter-4`). VirtualService도 r4로 돌아갔다.
  - r4c3 revision을 지웠다. revision r1–r4는 전과 같다.
  - 교체 뒤 parity(15:53:46): EXIT 0, CASE 256, +22 (`parity-after-swap.log`)

## pod / 컨테이너 (`pods.*.txt`)

- 3장 방식으로 셌다: 모든 namespace, 완료 Job과 native sidecar 포함, `loadtest` 제외.
- 켜짐 29 / 42, 0개 28 / 39로 3장과 같다. 빌드 방식만 바뀌었고 런타임 구성은 그대로다.

## 설정 줄 (`config.txt`)

- 3장 방식(2장 각주 13):
  - 직접 쓴 YAML 15개 1,520. 줄 수는 그대로이고 이미지 태그, api-edge revision 이름, `20-mesh.yaml`의 Wasm `inline_bytes`와 rebuild 주석만 바뀌었다.
  - 벤더링 Knative 16,950을 더해 YAML 18,470.
  - 비YAML 71(next.config 두 개 23 + 21, config.capnp 27)을 더해 **18,541**. 3장 18,535 대비 +6은 두 next.config.ts의 `generateBuildId`다.
  - 직접 쓴 것은 1,591.
- 3장의 비YAML 설정(3장 표에는 안 들어감): eslint.config.js 209(3장 측정 뒤 커밋으로 142 → 209), .storybook main 13, preview 8 = 230.
- 4장 새 설정 **2,044**:
  - Starlark 1,994 (MODULE.bazel 167, BUILD.bazel 16개 1,229, .bzl 4개 598)
  - `.bazelrc` 16, `.bazelversion` 1, `.bazelignore` 14
  - `services/pnpm-workspace.yaml` 19
- 직접 쓴 설정을 모두 합치면 3,865(1,591 + 230 + 2,044)다. `.bazelrc.user`(기계별, git이 무시)는 세지 않았다.
- 락파일은 줄 수만 적고 세지 않았다: bun.lock 1,056, pnpm-lock.yaml 4,364, MODULE.bazel.lock 715 = 6,135. 패치 2개 37줄(kafkajs 12, rules_js 25)도 세지 않았다.
- 최장 줄은 여전히 `20-mesh.yaml`의 28,754자다.

## 부수 측정

- 결정성 최종(`determinism-final.*`): 위 1단계 참고. digest 목록은 `scratchpad/final/det`에 있다.
- 디스크:

| 시점 | output base | repository cache | install | 합 |
|---|---|---|---|---|
| cold 측정 전(빌드+테스트 상태) | 1,804 MiB (execroot 1,679, external 16) | 4,755 MiB (content_addressable 863, contents 3,790 — 옛 항목 포함) | 177 MiB | 약 6.6 GiB |
| cold-dl 3회째 뒤(`//:images`만) | 1,051 MiB | 1,393 MiB (486 + 805) | 178 MiB | — |

## 재측정한 것과 이유

- CSV·API 지연: 1회째는 load 6.3(5분 평균 12), 2회째는 5.6이라 3장(3.6)과 조건이 달랐다. Bazel을 내리고 load 2.9에서 3회째를 쟀다. 세 번 다 남겼다.
- API cold start: 1세트가 3장 대비 +41%라 ±30% 규칙대로 chapter-3 이미지로 5회 대조하고, 되돌린 뒤 4장을 5회 다시 쟀다.
- parity:
  - 첫 시도(up.sh 종료 15:21:34 → 시작 15:21:58, 약 24 s 뒤, load 12–20)는 EXIT 1, CASE 0이었다. cold `/api/` 요청이 fetch 타임아웃 15 s에 걸렸다.
  - pod는 생성 16 s 뒤에 Ready였다. 첫 readiness probe가 500이었고 다음 probe는 10 s 뒤였다.
  - 로그는 `parity-final-attempt1-timeout.log`로 남겼다. api-edge가 떠 있는 상태에서 다시 돌려 통과했다(EXIT 0).

## 발견·주의

- 빌드와 배포:
  - warm 빌드가 3.2 → 0.36 s로 약 9배 빨라졌다.
  - 소스 한 줄 변경의 새 레이어가 20개 43 MB → 1개 93 KB로 줄었다. 하지만 up.sh가 이미지 9개 767 MB를 매번 두 번 보내서 배포 단계에는 아직 이득이 없다.
  - cold 빌드는 이제 대부분 다운로드 시간이다(액션은 약 22 s). 그래서 네트워크 상태에 따라 152–621 s로 흩어진다.
- Bazel의 부수 비용:
  - 모듈 그래프가 이 레포에 없는 언어 규칙(Kotlin, Swift, Apple, Android, Java, Python, protobuf)까지 포함해 전이 모듈 29개를 해석한다.
  - `.bazelrc`의 rules_rust 플래그 때문에 이미지만 빌드해도 rules_rust 소스를 받는다(cold-dl에서 약 30 s).
  - Bazel 캐시가 호스트 디스크를 약 6.6 GiB 쓰고, 서버가 메모리를 0.4–0.67 GiB 쓴다. 둘 다 VM 메모리 수치에는 들어가지 않는다.
- 측정 뒤 상태:
  - cold-dl이 repository cache를 비웠기 때문에 다음 `bazel test //...`나 up.sh는 Rust 툴체인, shellcheck 등을 다시 받는다.
  - up.sh가 이미지를 다시 넣으면서 예전 `acme/api-edge:chapter-4`(2e065700cec1)와 `acme/portal-next:chapter-4`(785eba1dcb5a)가 태그 없는 이미지(각 422 MB)로 남았다. 이번에 만든 것이 아니라 지우지 않았다. 태그 없는 rust 이미지(be4281196021, 1.69 GB, 2026-08-21)도 있다.
- 클러스터 안 1,000명 부하는 이번 측정 범위(8항목)에 없어 재지 않았다.
- 측정 기간(06–09Z)에 컨테이너 재시작은 없었다(lastState로 확인).
