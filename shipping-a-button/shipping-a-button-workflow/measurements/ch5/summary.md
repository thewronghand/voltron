# 5장 측정 요약 (2026-12-09)

모든 항목은 `feat/chapter-5-rust`의 `5cc7cb2`(작업 트리 깨끗함, push 안 됨)에서 쟀다. 클러스터는 07:03 KST에 T7 게이트 3의 `infra/up.sh`(이 커밋의 이미지)로 배포된 `kind-shipping-a-button`을 그대로 썼다. 측정 시작 07:41:42의 상태는 `initial-state.txt`에 있다: 모든 pod Ready, api-edge 최신 revision r5, 남은 부하 Job은 3장의 완료된 `loadtest/u1000` 하나. 방법은 4장과 같고, 바뀐 점과 새로 센 것은 각 절에 적었다.

측정 내내 같은 머신에서 Chrome, macOS 색인(mds·fseventsd·mediaanalysisd), colima VM이 돌았다. load average는 클러스터 측정(07:45–08:03) 때 1.5–3.9였다. Bazel 빌드 때는 서버 시작·expunge 직후에 17–28까지, Rust 컴파일 중에는 빌드 자신 때문에 50–100까지 올랐다. 측정마다 load를 같이 적었다.

| 항목 | 4장 | 5장 |
|---|---|---|
| 버튼까지 시간 | 2h08m54s | **5h03m23.5s** (23:25:25 → 04:28:48.545, 버튼 경로 서비스가 모두 5장 이미지). Rust button을 거친 첫 누름은 3h10m48.4s, 마지막 커밋까지 8h11m53s |
| 코드 줄 수 (tokei) | 7,811 + 테스트 2,742 (테스트 파일 31개) | **20,340 + 테스트 2,786** (TS 테스트 파일 28개). Rust 11,689(이 중 파일 안 테스트 4,256), TS 3,820 + TSX 373, Starlark 2,498, Shell 1,213, TOML 338. Rust 테스트를 떼면 16,084 + 7,042 |
| 언어 | TS/Rust/Bash + CSS, JavaScript, WGSL(TS 안) + Perl, Starlark | 같음 + **TOML**(Cargo.toml), C 2줄(testdata). Rust가 가장 큰 언어 |
| npm 의존성 (직접/락) | 6 / 465 (워크스페이스 11) | **5 / 449** (워크스페이스 4). neo4j-driver 빠짐 |
| crate (직접/전이) | — | 서버 **12 / 274**, Worker 3 / 81, wasm-bindgen CLI 1 / 187, 데스크톱 10 / 571 |
| Bazel 모듈 (직접/전이) | 7 / 29 (해석 36) | **12 / 33** (해석 45) |
| Bazel이 받는 툴체인·바이너리 | Node·bun·Rust(host, wasm32), 베이스 이미지 2, .deb 3, 보조 13 | 위 + Rust linux arm64 std, rust_host_tools, rustfmt nightly, **zig 0.15.2**, CPython 3.11(데스크톱), librdkafka 2.16.0 소스, crate 저장소 |
| 컨테이너 이미지 | 31 (pod 29 + 2) | **32** (pod 30 + 2). portal-leptos 추가 |
| 빌드 cold / warm | 542.1 / 0.36 s (cold = 다운로드 포함). 다운로드 없는 cold 28.3 s | **1,011.8 / 0.362 s** (cold = 다운로드 포함, 990–1,448 s). 다운로드 없는 cold **347.0 s** |
| 메모리 (api-edge 켜짐) | 4.57 GiB (anon 3.44), pod 합 3.49 | **4.32 GiB (anon 3.26)**, pod 합 3.13 |
| 메모리 (api-edge 0개) | 4.42 GiB (anon 3.30), pod 합 3.35 | **4.21 GiB (anon 3.16)**, pod 합 3.03 |
| 앱 컨테이너 (사이드카 제외) | TS 서비스 5개 273.3 MiB, Worker 21.9 MiB | **Rust 서비스 5개 27.8 MiB**, portal-leptos 1.1 MiB, Worker 27.8 MiB (부하 중 최고 99.4 / limit 128 Mi) |
| Bazel 서버 메모리 (호스트) | 빌드 중 최고 RSS 392–672 MiB | 빌드 중 최고 RSS 543–1,031 MiB |
| CSV 지연 p50 / p95 | 4.70 / 7.46 ms (n=500) | **4.02 / 5.00 ms** (n=500, 재측정, load 2.1) |
| API 지연 warm p50 / p95 | 5.56 / 6.89 ms (n=200) | 5.28 / 6.30 ms (n=200) |
| API cold start | 중앙값 6.69 s (5.86–7.08, n=5) | 중앙값 **5.58 s** (4.71–6.25, n=5, load 1.5–2.4) |
| pod / 컨테이너 | 29 / 42 · 28 / 39 | **30 / 44** · 29 / 41 |
| 설정 줄 (YAML, §9 그림) | 18,541 (YAML 18,470), 직접 쓴 것 1,591 | **18,658** (YAML 18,571), 직접 쓴 것 1,708 |
| 그림 밖 설정 | Starlark 등 2,044 | Starlark 등 2,540 + **Cargo.toml 14개 338**. 직접 쓴 설정 전부 4,817 (4장 3,865) |
| 락파일 (세지 않음) | 6,135 | **31,889** (MODULE.bazel.lock 715 → 15,413, Cargo.lock 4개 11,239) |
| 클러스터 안 1,000명 | 재지 않음 (3장: 139 rps, 실패 40.7%, p50 4.9 s / p95 11.1 s) | **150 rps, 실패 46.1%, p50 4.75 s / p95 10.30 s**, CSV 6,040 = +6,040, 재시작 0 |
| 이미지 아카이브 합 | 9개 766,687,744 B | 10개 **490,408,960 B** (Rust 이미지 29–31.5 MB, 4장 TS 81–82 MB) |
| 레이어 캐시: 소스 주석 / 의존성 | 1.4 s, 새 레이어 93 KB / 18.8 s, 22.3 MB | 4.0 s, **0 B** / Cargo 기능 하나 194 s(crate_universe 재해석 약 160 s), 7개 이미지 14.1 MB |
| 결정성 | 11/11 | **13/13** (T7 게이트 2, `determinism-t7.log`) |
| 마무리 parity | EXIT 0, CASE 256, +22 | **EXIT 1**: `/m/M001/2026-07.html` 502 (hierarchy의 neo4rs 연결 풀 오류, 빌드 중 호스트 경합 뒤부터) |
| 데스크톱 (각주) | — | `-c opt` cold-dl 385.4 s / cold 234.8 s / warm 0.267 s (각 1회, warm 5회), 바이너리 opt 22,976,384 B · fastbuild 73,597,736 B, crate 10 / 571(빌드 364), headless dump 약 0.07 s · RSS 약 26 MB, press 0.062 s(테스트 seam) |

## 버튼까지 시간 (`time-until-button.txt`)

- 시작은 2026-12-08 23:25:25다(`.ch5-clock`, reflog의 브랜치 생성 시각과 같음). 근거는 Kafka CreateTime, 레코드 배치의 producer id(button pod마다 새 id, `kafka-dump-log`), ReplicaSet·Revision 생성 시각, 커밋 시각이다.
- 23:26:18–23:28:24의 누름 22개(offset 26343–26364, producer 6050)는 4장 스택에서 한 T0 parity라서 뺐다.
- 단계별 첫 누름:
  - T3 배포(Rust 서비스 6개, 이미지 9개 `:chapter-5`, api-edge-r5): ReplicaSet 02:35:08. button-worker는 아직 TS Worker였고 portal-leptos는 없었다. 첫 누름 offset 26365, 02:36:13.421 → **3h10m48.4s** (Rust button을 거친 첫 누름)
  - T4 배포(portal-leptos, 열 번째 이미지): 03:29:37. 첫 누름 03:30:26.857 → 4h05m01.9s
  - T5 배포(button-worker에 Rust Worker): 04:27:57. 이때부터 ingress → button-worker(workers-rs) → button(Rust) → settlement(Rust)가 모두 5장이다. 첫 누름 offset 26453, **04:28:48.545** → **5h03m23.5s**. 2–4장과 같은 "버튼 경로 전체" 정의라 표에는 이 값을 넣었다.
- 그 뒤의 T6/T7 수정·게이트와 리뷰(05:42, 07:03 배포)는 넣지 않았다. 마지막 커밋 `5cc7cb2`(07:37:18)까지 재면 8h11m53s다.
- 05:19, 05:47, 07:10, 07:39의 M002·M008·M016·M005 누름 묶음은 데스크톱의 headless `--press` 확인이다(T6/T7, 실행마다 4번).

## 코드 줄 수 (`loc.txt`, `loc.py`)

- 방법은 4장 그대로다: `git archive` + tokei 15.0.0, 같은 -e 목록, `*.test.ts(x)`는 따로 센다. 이 스크립트로 4장 `3112a02`와 5장 출발점 `2b9bb18`을 세면 둘 다 7,811 + 2,742가 그대로 나온다.
- `loc.py`를 두 군데 고쳤다:
  - 4장 loc.py는 tokei가 Rust의 `///`·`//!` 문서 주석을 Markdown 덩어리로 따로 내놓는 것을 버렸다. 4장에는 Rust가 113줄뿐이라 차이가 없었지만 5장에서는 690줄이다. 이제 그 줄을 Rust에 더한다. 4장 방식 그대로면 19,650 + 2,786이다.
  - Rust는 테스트가 같은 파일 안(`#[cfg(test)]`)에 있다. 그래서 Rust 테스트(`tests/` 디렉터리, `#[cfg(test)]` 항목, `#[cfg(test)] mod x;`로 선언된 파일)를 따로 센 값도 낸다. rustfmt의 닫는 괄호 기준이라 ±20줄 오차가 있다.
- 5장 내역(비테스트 합 **20,340**, TS 테스트 2,786 / 28개):
  - **Rust 11,689**: 서버 워크스페이스 `rust/` 9,251(테스트 3,479), `rust/button-worker` 208(테스트 68), `desktop/` 2,117(테스트 709), `infra/envoy` 113(4장 그대로). Leptos `view!`·Dioxus `rsx!` 매크로 안 마크업도 Rust로 센다.
  - TypeScript 3,820 + TSX 373, Starlark 2,498, Shell 1,213, JavaScript 343(Rust Worker의 JS shim 133 포함), TOML 338, CSS 64, C 2
- 4장 대비:
  - TS는 비테스트 −154, 테스트 +44다. 서비스 쪽은 TS 서비스 6개를 지우고 kernel을 줄여 비테스트 −747, 테스트 −456이다. 대신 tools가 +584 / +469 늘었다(계약·마크업 골든, 데스크톱 확인, Worker·전환 테스트).
  - Rust는 113 → 11,689로 +11,576이다. 테스트를 떼면 113 → 7,433(+7,320)이다.
  - Starlark +504, Shell +132, JavaScript +134, TOML +338

## 의존성 (`deps.txt`, `crates.py`, `modgraph.json`)

- npm(3·4장 방법, `deps.mjs`):
  - 직접 runtime 5개(kafkajs, next, random-auth-package, react, react-dom). hierarchy가 쓰던 neo4j-driver가 빠졌다.
  - 락 449개(워크스페이스 4; 4장 465 / 11). 배정: runtime 68(4장 77, neo4j-driver와 그 의존 8개), ESLint 108, Storybook 261, 기타 dev 8로 나머지는 같다. 같은 스크립트로 4장 465 / 77 / 108 / 261 / 8이 재현된다.
  - rules_js용 pnpm-lock.yaml: importers 5, packages 440, snapshots 441(4장 12 / 449 / 450)
- crate(Cargo.lock과 `MODULE.bazel.lock`의 crate_universe 저장소):

  | 워크스페이스 (crate_universe 허브) | 직접 | 락의 외부 crate | 이미지(또는 데스크톱) 빌드가 실제로 쓰는 것 |
  |---|---|---|---|
  | 서버 `rust/` (crates) | 12 | 274 | 248 (linux arm64 191, macOS exec 130: 빌드 스크립트·proc macro). 테스트까지 253 |
  | Worker `rust/button-worker` (worker_crates) | 3 | 81 | 81 (wasm32 60, exec 44) |
  | wasm-bindgen CLI (wasm_bindgen_cli) | 1 | 187 | 151 (exec, 도구) |
  | 데스크톱 `desktop/` (crates_desktop) | 10 | 571 | 364 (`-c opt //desktop/dashboard`: macOS arm64 312, exec 123) |

  - "실제로 쓰는 것"은 `bazel cquery deps(...)`에서 설정된 타깃이 있는 crate 저장소 수다. crate_universe의 `target_compatible_with`는 플랫폼으로 걸러지지 않아(지원 triple 전부와 호환) cquery로 셌다.
  - 서버 락에서 이미지가 안 쓰는 26개는 windows-*, wasi, hermit-abi, redox_syscall, r-efi, schannel, security-framework, core-foundation(다른 플랫폼·TLS), pkg-config(rdkafka-sys 빌드 스크립트를 끔), toml*(dev) 등이다. 데스크톱 락의 207개는 다른 플랫폼(windows, linux/wayland/x11, android, wasm)과 쓰지 않는 기능이다.
- Bazel 모듈(`bazel mod graph`):
  - 직접 **12개**: 4장 7개 + hermetic_cc_toolchain 4.3.0, librdkafka(archive_override, 2.16.0 소스 + 2.15.0.bcr.1 빌드 파일), rules_rust_wasm_bindgen 0.75.0, rules_cc 0.2.17, rules_python 1.7.0(뒤 둘은 4장에서 전이였음)
  - 해석 45개 = 전이 **33개**. 새로 들어온 9개 중 boringssl, curl, lz4, mbedtls, openssl, zstd는 librdkafka 모듈의 의존이다. 빌드에서 TLS·HTTP를 껐는데도 해석된다.
  - `MODULE.bazel.lock` 715 → **15,413줄**. registry 해시 248 → 268(MODULE.bazel 219, 모듈 이름 53, source.json 48). 늘어난 줄은 거의 crate_universe다: 확장 항목 하나가 생성 저장소 1,117개(허브 4 + crate마다 하나, 각자 생성된 BUILD 파일 포함)를 3.54 MB로 담는다.
- Bazel이 받는 툴체인·바이너리(darwin-arm64, 풀었을 때 크기, `du -sL`, cold 측정 전 08:12):
  - Rust 1.96.0 stable host(aarch64-apple-darwin) 974 MB, **aarch64-unknown-linux-gnu 1,000 MB**(새로, 리눅스 이미지 8개), wasm32 938 MB(이제 Worker도), **rust_host_tools 619 MB**(crate_universe의 cargo·rustc, 새로), rustfmt nightly-2026-10-15 286 MB(새로, rules_rust가 기본 등록하는 rustfmt 툴체인. 이 레포에 rustfmt 타깃은 없다)
  - **zig 0.15.2 SDK 406 MB**(hermetic_cc_toolchain, 리눅스 arm64 C 컴파일·링크, 새로)
  - CPython 3.11 57 MB(rules_python, 데스크톱의 stylo 빌드 스크립트용, 새로), librdkafka 2.16.0 소스 18 MB(새로)
  - 4장과 같은 것: Node 24.11.1 199 MB, bun 1.3.5 58 MB, shellcheck 39 MB, node:24 slim 77 MB, debian bookworm-slim 28 MB, regctl 10 MB, .deb 3개, kafkajs tarball, 보조 바이너리
  - crate 소스 저장소: 서버 253 + Worker 81 + wasm-bindgen CLI 151 + 데스크톱 364. npm 저장소 902개.
- 컨테이너 이미지: pod 이미지 30(4장 29 + acme/portal-leptos) + kind 노드 + k6 = 32. api-edge 0개일 때 28 + 2 = 30. debian bookworm-slim이 이제 Rust 이미지 8개의 베이스다(4장은 Worker만).

## 빌드 (`build.sh`, `build.*.raw.txt`, `build.*.profile.txt`, `profile.py`, `profile-groups.py`)

- 측정 대상은 4장과 같은 `bazel build --disk_cache= --remote_cache= //:images`다. 이제 이미지 10개다(Rust 8개 `//rust/*:image` + Next 2개). Docker·kind 로드는 시간에서 뺐고, Bazel 서버 시작은 시간에 들어간다.
- 4장 build.sh에서 바뀐 점: 빌드 대상을 인자로 받는다(데스크톱 각주용). 모든 실행이 자기 JSON 프로파일을 남긴다(4장은 expunge가 지워 마지막 것만 남았다). Bazel 9에는 `analyze-profile`이 없어서 `profile.py`·`profile-groups.py`로 fetch·액션 구간을 직접 합쳤다.

| 모드 | 하는 일 | 3회(warm은 5회) | 중앙값 | load(시작 때) |
|---|---|---|---|---|
| warm | 바뀐 것 없이 다시 빌드 | 0.375 / 0.350 / 0.362 / 0.341 / 0.366 s | **0.362 s** | 4.4 |
| cold-dl | `clean --expunge` + repository cache 전부 비움 | 989.977 / 1,011.785 / 1,448.194 s | **1,011.8 s** | 23 / 28 / 23 (직전 빌드의 잔여) |
| cold | expunge만(repository cache 유지) | 344.643 / 346.969 / 413.293 s | **347.0 s** | 25 / 56 / 93 (직전 빌드의 잔여) |

- warm은 08:04에 먼저 5회 쟀는데(0.780 / 0.392 / 0.413 / 0.342 / 0.362 s, 중앙값 0.392 s) 2회째부터 load가 18로 뛰었다(새 Bazel 서버 + fseventsd). load 4.4에서 다시 잰 값을 표에 넣었다. 4장 0.356 s와 같다.
- cold-dl 해석:
  - 세 번 모두 프로세스 3,414개로 같은 일을 했다(4장 366개). critical path는 282.8 / 259.1 / 229.0 s다(4장 21–25 s). 이제 액션만으로 4–5분이 걸린다.
  - 프로파일: 저장소 fetch 합집합 536 / 592 / 1,115 s, 액션 구간 합집합 430 / 398 / 310 s. fetch와 액션이 겹쳐서 합이 전체보다 크다.
  - `//:images`가 받는 양은 798 MiB다(3회째 뒤 content_addressable; 푼 contents는 4.3 GiB). 4장 486 MiB의 1.6배다. 처리량이 1.5 → 0.7 MB/s로 떨어져 3회째가 길어졌다.
  - 가장 긴 fetch(3회): node:24 slim 베이스 322 / 420 / 512 s, Node 툴체인 343 / 367 / 456 s, workerd 134 / 351 / 473 s, next 253 / 265 / 153 s, Rust linux arm64 std 157 / 151 / 185 s, Rust host 150 / 116 / 186 s, debian slim 147 / 159 / 495 s, **zig 55 / 79 / 490 s**
  - 종류별 합집합(1회째): crate 저장소 142 s(325–501 s 구간, 가장 긴 것 rdkafka-sys 30 s), Rust 툴체인 235 s, zig 62 s, librdkafka 7 s(소스 18 MB, 맨 처음 모듈 해석 때), CPython 4 s
  - 모듈 해석의 "parse starlark options"는 39–42 s로 4장(30 s)과 같은 원인이다(rules_rust 소스 fetch).
- cold(다운로드 없음) 해석:
  - 세 번 모두 프로세스 3,414개, critical path 196.0 / 245.8 / 339.2 s. 저장소는 repo contents cache를 가리키는 링크라 fetch 합집합은 18–32 s이고, 나머지는 액션(합집합 306 / 325 / 390 s)이다.
  - 4장 28.3 s의 12배다. 4장은 Node 앱을 묶기만 했다. 5장은 Rust crate를 리눅스 arm64 대상과 macOS exec(빌드 스크립트·proc macro)로 두 번, librdkafka C를 zig로, Worker를 wasm32로 컴파일한다.
  - load가 높을수록 길어졌다(3회째는 load 93에서 시작). 세 번 다 앞 빌드가 남긴 load 위에서 시작했다. 이 머신에서 빌드가 코어를 다 쓰기 때문에 연달아 잴 때 피할 수 없었다.
- Bazel 서버 최고 RSS: warm 543–1,031 MiB, cold-dl 789–1,011 MiB, cold 854–957 MiB(4장 392–672 MiB). 쉬는 중 값은 재지 않았다.
- T7 결정성 게이트(`determinism-t7.log`, 새 output base, repository cache 유지)의 빌드 3회도 참고로 적는다: 283.5 / 300.3 s(이미지만), 473.5 s(`bazel test //...` 먼저, 테스트 48개), critical path 239 / 194 / 260 s. 13개 산출물(이미지 10 + Wasm 2 + YAML 1)의 digest가 세 번 모두 같았다(13/13, 4장 11/11).

## 레이어 캐시와 이미지 크기 (`layer-cache-ch5.sh`, `layer-cache-cargo.sh`, `layer-cache-*.raw.txt`, `layer-cache-*.result.txt`)

- 4장 스크립트를 이미지 10개로 바꿔 같은 output base(warm)에서 돌렸다. 레이어는 gzip, 각 상태 1회다. 서버 cold 빌드 직후라 load가 28–35였다.

| 상태 | 5장 시간 | 바뀐 이미지 / 새 레이어 | 4장 |
|---|---|---|---|
| warm | 0.435 s | — | 0.214 s |
| 소스 변경 (`rust/button/src/main.rs` 끝에 주석 한 줄) | 3.996 s | **0/10, 0 B** | 1.408 s, 6/9, 1개 93,318 B |
| C 의존성 변경 (librdkafka `src_rd.h.patch`가 바꾸는 줄에 C 주석) | 24.412 s | **0/10, 0 B** | — |
| Cargo 의존성 변경 1 (서버 tokio에 `fs` 기능) | 229.227 s | 0/10, 0 B | (kafkajs 패치 주석) 18.783 s, 8/9, 4개 22,346,293 B |
| Cargo 의존성 변경 2 (서버 serde_json에 `float_roundtrip` 기능) | 194.294 s | **7/10, 7개 14,081,330 B** | 〃 |

- 소스 주석: button이 다시 컴파일됐지만(4.0 s) 바이너리가 바이트 단위로 같아 레이어가 바뀌지 않았다. 4장은 TS 소스를 그대로 실어서 주석도 레이어를 바꿨다.
- C 주석: librdkafka 저장소를 다시 패치하고 C와 rdkafka-sys, 그 위 바이너리를 다시 빌드했지만(24 s) 결과가 같았다.
- Cargo 변경 1은 바뀐 것이 없었다. tokio의 `fs`는 다른 crate가 켜는 `full`로 이미 켜져 있었다. 그런데도 Cargo.toml이 바뀌어 crate_universe 확장이 다시 돌았고(Cargo.lock은 그대로, MODULE.bazel.lock은 바뀜), 액션 0개에 229 s가 걸렸다(load 29에서 시작).
- 그래서 어떤 crate도 켜지 않은 serde_json `float_roundtrip`으로 한 번 더 했다(load 2.3). 194 s 중 액션은 critical path 31 s, 프로세스 39개였고 나머지는 crate_universe 재해석이다. Rust 이미지 7개(Worker 제외)의 앱 레이어가 바뀌었다. 바뀐 이미지 아카이브 합은 212,389,376 B다.
- 바꾼 파일은 모두 되돌렸고(trap), 되돌린 뒤 다시 빌드했다. git status는 깨끗했다(EXIT 0).
- 이미지 크기(`oci_load` tarball, warm 상태):
  - 10개 합 **490,408,960 B**(4장 9개 766,687,744 B, −36%)
  - Rust 서비스 7개: 29.0–31.5 MB(ingest 31,123,456, hierarchy 31,535,616, settlement 30,140,928, button 30,226,944, counter 30,121,472, interactions 30,063,616, portal-leptos 29,017,088 B). 4장 TS 서비스는 하나에 81–82 MB였다.
  - 그중 debian bookworm-slim 베이스 레이어가 28.1 MB이고, 앱 레이어(정적 링크·strip된 바이너리)는 0.87(portal-leptos)–3.39 MB(hierarchy)다. ingest는 레이어가 하나 더(1.7 MB) 있다.
  - button-worker 80,801,792 B(베이스 28.1 MB, 가장 큰 레이어 49.8 MB는 workerd로 보임, 마지막 레이어 40 KB), portal-next 98,671,104 B, api-edge 98,706,944 B. 이 셋은 4장과 거의 같다.
  - up.sh는 여전히 바뀐 것과 상관없이 10개를 매번 두 번 보낸다. 다만 보내는 양이 767 MB → 490 MB로 줄었다.

## 메모리 (`memory.*`, `memory.sh`, `per-container.mjs`)

- 4장 `memory.sh`를 그대로 썼다(revision 이름만 r5로 바꿈). docker stats = cgroup `memory.current − inactive_file`.
- api-edge 켜짐(07:45:17, load 1.5): **4.315 GiB**, anon 3.257, pod 합 3.13
- api-edge 0개(07:46:49, load 2.4): **4.213 GiB**, anon 3.161, pod 합 3.03
- 4장 대비 pod 합이 0.36 GiB 줄었다. 나눠 보면:
  - Rust로 바뀐 앱 pod 5개(button, counter, hierarchy, interactions, settlement): 441 → 208 MiB(−233). 사이드카를 빼고 앱 컨테이너만 보면 273.3 → **27.8 MiB**(button 66.3 → 2.5, counter 45.0 → 9.3, hierarchy 70.2 → 4.5, interactions 44.7 → 2.5, settlement 47.1 → 9.0). 이제 pod 메모리는 istio-proxy(각 35–38 MiB)가 대부분이다.
  - 새 portal-leptos pod +36 MiB(앱 1.1 MiB + proxy 35.3)
  - button-worker 55 → 63 MiB. 앱 컨테이너 21.9 → 27.8 MiB(TS Worker → workers-rs Wasm, 같은 workerd). limit 128 Mi 대비 22%이고, 1,000명 부하 중 최고 working set은 99.4 MiB(78%)였다.
  - 5장과 관계없는 쪽도 줄었다: kafka 711 → 632, neo4j 672 → 630, dgraph 242 → 228 MiB(JVM·Go 힙의 흔들림), api-edge 128 → 111 MiB(같은 Next 이미지 계열).
- pod 밖 메모리(docker stats − pod 합)는 1.19 GiB로 4장 1.08 GiB와 비슷하다.
- Bazel 서버(JVM)는 호스트에서 돌아 위 수치에 들어가지 않는다. 빌드 중 최고 RSS는 warm 543–1,031 MiB, cold 854–957, cold-dl 789–1,011, 데스크톱 761–924 MiB였다(4장 392–672).

## 지연 (`latency.*`, `api-warm.*`, `try1-*`)

- 4장 `latency.sh`를 그대로 썼다: 30회 워밍업 + 500회 `/m/M001/2026-07.csv`, nearest rank. API는 `/api/periods.json` 200회. CSV 경로는 ingress → button-worker → button → settlement라 5장에서는 버튼 경로 전체가 Rust다.

| 회차 | 시각 | load | CSV p50 / p95 (max) | API p50 / p95 (max) |
|---|---|---|---|---|
| 1 | 07:46:58 | 2.5 | 3.97 / 4.74 ms (7.77) | 5.24 / 6.11 ms (8.53) |
| 2 | 07:47:36 | 2.1 | **4.02 / 5.00 ms** (50.30), 전부 200 | **5.28 / 6.30 ms** (13.94) |
| 4장 3회째 | — | 2.9–3.2 | 4.70 / 7.46 ms | 5.56 / 6.89 ms |

- 1회째 CSV p95가 4장 대비 −36%로 ±30% 밖이라 비슷한 load에서 다시 쟀다. 2회째도 −33%로 같은 쪽이다. 표에는 2회째를 넣었다. 둘 다 Bazel 서버를 내린 상태였다.
- 3장(4.42 / 5.27 ms)과 비교해도 p95가 낮다. 4장 p95가 경합 탓이었는지는 이 측정으로 가를 수 없다.
- API(`/api/periods.json`)는 Next의 api-edge라 5장에서 바뀌지 않았고, 값도 4장과 비슷하다.

## API cold start (`api-cold.ch5.*`, `api-cold.sh`)

- 4장 방법(pod 타임라인 포함), revision api-edge-r5. 07:49–07:56, load 1.5–2.4.
- 5회 5.375 / 5.783 / 5.580 / 4.714 / 6.247 s → 중앙값 **5.580 s** (4장 6.688 s 대비 −17%, ±30% 안이라 재측정 안 함)
- 분해(1번째 표본): 생성 −0.4 s → istio-init 시작·끝 0.6 s → proxy 시작 0.6 s → Initialized 3.6 s → 앱 시작 3.6 s → Ready 4.6 s → 응답 5.4 s. 4장과 같은 Next 이미지라 차이는 load(4장 1.7–3.3)와 1초 해상도 안에 있다.

## pod / 컨테이너 (`pods.*.txt`)

- 4장 방식: 모든 namespace, 완료 Job과 native sidecar 포함, `loadtest` 제외.
- 켜짐 **30 / 44**, 0개 29 / 41. 4장 대비 portal-leptos pod 하나(앱 + istio-proxy native sidecar)가 늘었다.

## 클러스터 안 1,000명 (D9, `load-in/`, `d9.sh`, `load-sample.sh`, `load-analyze.mjs`)

- 2·3장과 같은 스크립트·단계다(`tools/load/in-cluster.sh u1000`, 30 s에 1,000명까지, 60 s 유지, 10 s 감소, k6 2.3.0). 07:56:34 시작, load 1.5 → 3.9.
- `d9.sh`가 앞뒤로 load, ButtonPressed 끝 offset을 적고, 5초마다 crictl stats로 컨테이너별 CPU·PSI·working set을 모았다(`u1000.samples.jsonl.gz`, 요약 `u1000.cpu.txt`). api-edge는 미리 깨웠다.
- 결과: 15,274 요청, **150.1 rps, 실패 46.1%, p50 4.75 s / p95 10.30 s**. CSV 200 6,040 = 카운터 27,670 → 33,710 = Kafka 끝 offset 차이. 컨테이너 재시작 0.
- 3장(138.8 rps, 실패 40.7%, p50 4.90 s / p95 11.15 s, CSV 6,451)과 비슷하다. 앱이 Rust로 바뀌었는데도 처리량이 거의 같다.
- 병목은 사이드카다(`u1000.cpu.txt`):
  - button, button-worker, portal-next, settlement, portal-leptos의 istio-proxy가 CPU limit 100m에 붙었다(최고 0.100–0.102 코어, CPU PSI some avg10 최고 38–58%).
  - ingress gateway는 0.133 코어(limit 0.2), portal-next 앱은 0.252 코어였다.
  - Rust 앱 컨테이너는 button 0.047, settlement 0.013, portal-leptos 0.011 코어로 작다. button-worker 앱 0.041 코어, working set 최고 99.4 MiB.
  - kafka·neo4j·dgraph·kube-apiserver 등 몇 컨테이너는 CPU가 0으로 읽혔다(PSI·메모리는 읽힘, 원인은 확인하지 못함). 이들의 CPU는 판단에서 뺐다.
- 문제 두 가지:
  - kubectl v1.37.1의 `wait --for=condition=complete --for=condition=failed`는 두 조건을 모두 기다린다. 그래서 k6 Job이 22:58:21Z에 Complete가 된 뒤에도 `in-cluster.sh`가 멈춰 있었다. Job이 Complete인 것을 확인하고 08:02:51에 그 wait 프로세스만 죽였다. 결과에는 영향이 없다(CPU 분석은 k6 창 약 100 s만 쓴다). 스크립트를 고치지는 않았다.
  - 스크립트 EXIT=1은 3장과 같은 이유다. 카운터 읽기가 api-edge pod를 새로 띄워 pod 이름이 바뀌었고, restarts diff가 그 차이를 종료 코드로 냈다. 재시작은 없었다.
- 3장의 `loadtest/u1000` Job은 스크립트가 지우고 다시 만들었다. 지금 남은 Job은 이번 실행의 것이다(완료).

## 설정 줄 (`config.txt`)

- 3·4장 방식(§9 그림, 2장 각주 13):
  - 직접 쓴 YAML 16개 **1,621**(4장 15개 1,520). 늘어난 101줄: 05-identities +5, 24-transition-counter +19(새 파일), 25-authorization +27, 40-services +50. portal-leptos의 identity·deployment·service·policy와 counter의 전환 정책이다.
  - 벤더링 Knative 16,950을 더해 YAML 18,571
  - 비YAML: next.config 두 개 23 + 21, config.capnp 43(Rust Worker로 옮기며 27 → 43). 합 **18,658**(4장 18,541, +117). 직접 쓴 것 1,708.
- 3장의 비YAML 설정(그림 밖): eslint.config.js 210, .storybook 13 + 8 = 231
- 4장부터의 그림 밖 설정, 지금: Starlark **2,498**(MODULE.bazel 167 → 319, BUILD.bazel 16개 1,229 → 28개 1,438, .bzl 4개 598 → 5개 741), .bazelrc 22, .bazelversion 1, .bazelignore 7, pnpm-workspace.yaml 12 = 2,540(4장 2,044)
  - 새 BUILD.bazel: rust/ 아래 12개, desktop 2개, testdata 4개, third_party/librdkafka. 지운 것은 services/ 아래 TS 서비스 7개(button-worker 246줄 포함).
  - 가장 긴 BUILD는 `rust/button-worker/BUILD.bazel` 303줄이다(wasm-bindgen과 workerd 번들).
- 5장 새 종류: **Cargo.toml 14개 338줄**. Info.plist, entitlements, rust-toolchain, rustfmt.toml, .cargo/config, Dioxus.toml, build.rs는 트리에 없다(데스크톱은 `bazel run`으로 실행하는 맨 바이너리).
- 직접 쓴 설정 전부: 1,708 + 231 + 2,540 + 338 = **4,817**(4장 3,865, +952)
- 락파일은 줄 수만 적고 세지 않았다: bun.lock 975, pnpm-lock.yaml 4,262, MODULE.bazel.lock **15,413**, Cargo.lock 4개 11,239(desktop 5,924, rust 2,819, button-worker 799, wasm-bindgen-cli 1,697) = **31,889**(4장 6,135)
- 패치(세지 않음): 4장 2개 37줄 + librdkafka 5개 428줄(overlay 384) = 465
- 최장 줄은 여전히 `20-mesh.yaml`의 28,754자다.

## 데스크톱 각주 (D6, `build.desktop-*`, `desktop-headless.sh`, `seq-desktop-cold-layer.raw.txt`)

- 대상은 `bazel build -c opt //desktop/dashboard`(Dioxus Native, macOS arm64 전용)다. 창 앱은 열지 않았다.
- **D6 ③ (측정 뒤, 2026-12-09)**: 메인 세션이 fastbuild 바이너리(sha256 `99ddd248…`)를 로컬 `.app` 번들로 감싸 띄우고 `/m/M001/2026-07.html`에서 "Download settlement statement (CSV)"를 눌렀다. 실제 macOS 저장 패널이 열렸다(Save As `acme-statement-M001-2026-07`, `.csv`는 Finder 기본 설정으로 숨김, 위치 Documents). Cancel로 닫혔고 파일은 생기지 않았으며, 카운터는 전후 모두 전체 33,805 / M001 33,782. 스크린샷 `d6/save-dialog.jpg`(공개 레포에는 넣지 않음).
- 시간이 모자라 cold는 3회가 아니라 각 1회만 쟀다:

| 모드 | 시간 | critical path | 프로세스 | load(시작 때) |
|---|---|---|---|---|
| cold-dl (서버 repository cache를 옆으로 옮겨 빈 캐시에서) | 385.4 s | 123.8 s | 1,431 | 47 (직전 서버 빌드의 잔여) |
| cold (expunge만) | 234.8 s | 184.1 s | 1,431 | 46 |
| warm ×5 | 0.374 / 0.295 / 0.267 / 0.247 / 0.226 s, 중앙값 **0.267 s** | — | — | 46 |

  - cold-dl이 받은 양은 386 MiB(contents 1.6 GiB)다. 가장 긴 fetch는 zig 115 s(데스크톱은 쓰지 않지만 등록된 cc 툴체인이라 해석 때 받는다), Rust host 53 s, CPython 3.11 14 s. crate 저장소 1,092 fetch는 합집합 16 s였다.
  - cold-dl의 critical path가 cold보다 짧은 것은 load 차이로 본다(1회씩이라 가르지 못함).
  - 서버 캐시는 지우지 않고 옮겨 두었다가 데스크톱 측정 뒤 되돌렸다(다시 받지 않으려고). 데스크톱이 받은 것은 지웠다.
- 바이너리 크기: opt **22,976,384 B**(21.9 MiB), fastbuild 73,597,736 B(70.2 MiB). fastbuild 빌드는 opt 뒤 같은 output base에서 62.0 s, 프로세스 769개.
- crate: 직접 10 / 락 571, macOS arm64 opt 빌드가 쓰는 것 364(대상 312, exec 123). 의존성 절 참고.
- headless(`desktop-headless.sh`, opt 바이너리, `/m/M001/2026-07.html`, `desktop-headless.raw.txt`). 시작 전에 api-edge를 깨웠다(데스크톱이 읽는 JSON API가 api-edge다).
  - 2회째 시도(10:51, load 4.6–4.8, Bazel 내림):
    - `--dump-html` 5회: 1회째 EXIT 1(`GET /api/merchants.json: 502`), 나머지 0.049 / 0.109 / 0.096 / 0.046 s(중앙값 약 0.07 s). 최고 RSS 23.8–26.5 MB(`/usr/bin/time -l`).
    - `--press` 5회: 전부 EXIT 0. 실행 전체 0.079 / 0.060 / 0.060 / 0.063 / 0.062 s(중앙값 **0.062 s**), 저장 파일은 시작 뒤 0.064 / 0.049 / 0.048 / 0.051 / 0.050 s에 써졌다. 최고 RSS 26.8–26.9 MB. 파일 5개는 1,639 B로 서로 같고 `baseline/out/m/M001/2026-07.csv`와 바이트 단위로 같다.
    - 누름 → 파일 시간은 따로 떼어 낼 수 없을 만큼 짧다. 화면을 그리기만 하는 실행(0.05–0.11 s)과 누름까지 하는 실행(0.06–0.08 s)이 겹친다.
    - 이 누름은 **테스트 seam**(`ACME_DESKTOP_SAVE_PATH`)으로 저장했다. 창 앱의 저장 대화 상자를 거친 시간이 아니다. 대화 상자 경로는 재지 않았다.
  - 1회째 시도(10:18, 서버 cold 빌드 직전 load 35)는 `headless-try1`로 남겼다: 깨우기 19.0 s, dump 1.525 / 0.172 / 0.297 / 0.240 s(2회째 502), press는 1회째만 성공(0.849 s, 파일 0.824 s)하고 2–5회는 `GET /api/merchants.json: 503`이었다.
  - 두 시도의 502·503은 api-edge 자체가 아니라 hierarchy 오류다(아래 "마무리 상태"). 이 누름들로 M001 2026-07 카운터가 6 늘었다.

## 부수 측정

- 결정성: T7 게이트 2의 로그를 그대로 가져왔다(`determinism-t7.log`, EXIT 0, 1,104 s). 새 output base 세 번의 빌드에서 13개 산출물(이미지 10, Wasm 2, YAML 1)이 모두 같은 digest였다(run 1 vs 2, run 1 vs 3 모두 13/13).
- 디스크(데이터 볼륨 여유, `disk-watch.txt` 15초 간격, `disk.txt`):
  - 시작: 08:03에 16 GiB, 첫 cold-dl 직전(09:08:50) 14.3 GiB. 이때 output base 5.6 GiB, repository cache 6.9 GiB(예전 항목 포함)
  - 가장 낮을 때: 14.3 GiB(시작 값). 빌드 중 가장 낮은 값은 17.7 GiB였다(첫 expunge가 예전 캐시를 비워서). 6 GiB 기준에 한 번도 가깝지 않았다.
  - 끝(10:55): 21.0 GiB. output base 3.1 GiB, repository cache 5.6 GiB(다운로드 927 MiB + contents), install 177 MiB
  - repository cache는 서버 다운로드가 채워진 채로 두었다(데스크톱 다운로드는 지움). 다음 up.sh는 다시 받지 않는다. output base는 `//:images`가 빌드된 상태다. Bazel 서버는 내렸다.

## 마무리 상태 (`final-state.txt`, `parity-final.log`, `hierarchy-errors.*`)

- 클러스터(10:52:50):
  - 모든 pod Ready이고 재시작 수는 시작 때와 같다(시작 전부터 있던 dgraph 11, kafka 6, neo4j 6, 시스템 pod 7–17 그대로; 앱 pod 0).
  - api-edge 최신 revision은 r5 그대로이고 r1–r5 다섯 개 그대로다.
  - `loadtest`에는 이번 D9의 완료된 `u1000` Job만 있다(3장의 것은 스크립트가 바꿔 넣음).
  - VirtualService에 fault/abort/delay가 없다. EnvoyFilter 3개와 AuthorizationPolicy는 시작 때와 같다.
  - git 작업 트리 깨끗함, HEAD `5cc7cb2`
- **parity는 실패했다**(10:53, EXIT 1). FR-5 JSON 110개와 내부 명세서 54개는 통과했고, `/m/M001/2026-07.html`이 502였다.
  - portal-next 로그: hierarchy의 `/internal/m/M001`이 500을 줬다.
  - hierarchy 로그: `This record has no field with key 'merchant_id'`, 준비 검사는 `Graph readiness unavailable This record has no field with key 'nodes'`. 처음 생긴 것은 09:24:48(`unexpected response for RUN: Ok(Record(...))`)이다. 이때 첫 cold-dl 빌드가 Rust를 컴파일하며 load가 70 가까이였다. 07:45–08:03의 클러스터 측정과 1,000명 부하 때는 이 오류가 없었다.
  - 그 뒤로 hierarchy를 거치는 요청이 가끔 실패한다. 준비 검사가 실패하면 hierarchy가 잠시 "replaying or unavailable"이 되고, 그동안 페이지가 모두 503이다. 10:54:26의 90회(`/m/M001/`, `/m/M001/2026-07.html`, `/` 각 30회)는 200 17, 502 1, 503 72였고, 20초 뒤 10회는 200 9, 502 1이었다(`hierarchy-errors.probe.txt`).
  - 추정 원인(재현으로 확인하지는 않음): `rust/hierarchy/src/graphs.rs`의 `execute_query`가 neo4rs 쿼리를 `tokio::time::timeout`(10 s)으로 감싼다. 호스트가 굶어 쿼리가 시간을 넘기면 future가 스트림 중간에 버려지고, 그 연결이 남은 응답을 안은 채 풀(최대 5개)로 돌아간다. 그 연결을 받는 다음 쿼리가 다른 쿼리의 레코드를 읽는다.
  - 데스크톱 headless의 502·503(10:19, 10:51)도 같은 시각의 이 오류다.
  - 측정만 하라는 지시대로 코드·매니페스트를 고치지 않았고, pod도 재시작하지 않았다(상태를 그대로 남김). hierarchy pod를 지우면(재시작) 풀이 새로 생겨 사라질 것으로 보이지만 하지 않았다.

## 재측정한 것과 이유

- CSV 지연: 1회째 p95가 4장 대비 −36%로 ±30% 밖이라 비슷한 load에서 한 번 더 쟀다(−33%, 같은 쪽).
- warm 빌드: 첫 세트 중 load가 18로 뛰어서 load 4.4에서 다시 쟀다. 두 세트 모두 남겼다.
- 레이어 캐시의 의존성 변경: librdkafka C 주석과 tokio `fs`가 둘 다 결과를 바꾸지 않아서, 실제로 crate 빌드를 바꾸는 serde_json 기능으로 한 번 더 했다.
- 데스크톱 headless: 1회째(load 35)에 실패가 섞여서 Bazel을 내리고 load 4.6에서 다시 했다. 2회째도 dump 1회가 hierarchy 오류로 실패했다.
- 데스크톱 cold-dl·cold는 시간 상한(약 4시간) 때문에 3회가 아니라 1회씩만 쟀다.

## 발견·주의

- 빌드:
  - cold가 4장 28 s → 347 s, cold-dl이 542 s → 1,012 s로 늘었다. 4장 cold-dl은 거의 다운로드였지만, 5장은 다운로드(798 MiB, 4장의 1.6배)에 Rust·C 컴파일 4–6분(critical path 196–339 s)이 더해진다.
  - warm은 0.36 s로 같다.
  - 빌드 중 load가 50–100까지 올라 같은 VM의 클러스터가 굶었다. Rust 서비스 전부의 liveness·readiness probe가 시간 초과됐고(재시작까지는 안 감), hierarchy의 연결 풀이 망가졌다(위).
- 레이어 캐시:
  - Rust에서는 주석이 이미지에 닿지 않는다. 소스·C 주석 모두 바뀐 레이어 0이었다.
  - Cargo.toml을 건드리면 결과와 상관없이 crate_universe 재해석에 3–4분이 든다. 4장 kafkajs 패치(18.8 s)보다 비싸다.
  - 실제 crate 변경 하나가 Rust 이미지 7개를 바꿨다(새 레이어 14 MB).
- 의존성:
  - MODULE.bazel.lock이 715줄에서 15,413줄로 늘었다(crate_universe가 생성 BUILD를 담음). Cargo.lock 4개 11,239줄도 새로 생겼다.
  - librdkafka 모듈 때문에 쓰지 않는 boringssl·curl·openssl·mbedtls 등 모듈 6개가 해석된다.
  - zig SDK(406 MB)는 데스크톱만 빌드해도 받는다.
- 런타임:
  - 앱 컨테이너 메모리가 TS 273 MiB → Rust 28 MiB로 줄었다. 하지만 pod는 istio-proxy가 대부분이라 클러스터 전체는 4.57 → 4.32 GiB(−5%)다.
  - 1,000명 부하는 3장과 거의 같다. 병목이 앱이 아니라 사이드카 CPU limit(100m)이기 때문이다.
- `tools/load/in-cluster.sh`의 `kubectl wait --for=condition=complete --for=condition=failed`는 kubectl 1.37에서 두 조건을 모두 기다려 끝나지 않는다(수동으로 wait만 끊음).

## 측정 뒤 수정 (`038dcda`–`78bfc96`, T8f·T8g, 위 수치는 그대로 둠)

위 수치는 전부 `5cc7cb2`에서 잰 것이고 다시 재지 않았다. 아래는 마무리 parity 실패(위 "마무리 상태") 뒤의 수정이 바꾼 것만 적는다. 근거: 스크래치패드 `exec/t8f-보고.md`, `exec/t8g-보고.md`(휘발성), 커밋 로그.

- **원인 확정**(T8f, 추정 원인을 재현으로 확인): 응답을 다 읽지 않은 neo4rs 연결이 풀로 돌아가고, 재사용할 때 RESET 검사가 남아 있던 SUCCESS를 자기 응답으로 읽고 통과한다. 다음 쿼리는 앞 쿼리의 레코드를 읽는다. 트리거는 둘이다. ① 10 s 타임아웃. ② readiness probe(timeout 기본 1 s)가 연결을 끊으면 hyper가 Neo4j를 바로 읽던 probe 핸들러 future를 버린다. 운영의 첫 오류에는 `exceeded 10s` 로그가 한 줄도 없었으므로 ②였다. 클러스터 Neo4j에서 응답 전에 쿼리를 버리는 재현: 두 번 버리면 `unexpected response for RUN: Record(...)` 뒤 12개 연속 오답. 서비스 코드 그대로(`5cc7cb2`) 20개 중 5개 오답, 수정본 0개.
- **수정**: `038dcda`(연결 1개짜리 클라이언트 5슬롯, 끝까지 읽었을 때만 반납, 오류·버림이면 닫음), `6707a41`(오류 경로 테스트·문서). 가짜 Bolt 서버 테스트 둘, 각각 변이로 빨간불 확인.
- **parity**: `78bfc96` 재배포(up.sh EXIT 0, 83 s) 뒤 **256건 / 카운터 +22 / EXIT 0**. 메인이 따로 다시 돌려 같은 결과. 라이브 확인(T8f): Neo4j 12 s 정지 뒤 50/50, CPU 부하(load 79) + 끊기는 probe 2,000회 중 342/342, cold 빌드(load 77) 중 288/288, 게이트웨이 3경로 × 100 모두 200. 한계: 이 부하에선 kubelet probe 타임아웃이 재현되지 않아 원래 실패 조건과 똑같지는 않다.
- **determinism**: `7923c4f`에서 `tools/determinism.sh` 한 번 실행(빌드 3회, 1 대 2·1 대 3) 13 / 13, T7 대비 hierarchy 이미지만 바뀜(`05c17085…` → `c237e5c1…`). `6707a41`의 비테스트 문서 주석 4줄이 panic 위치의 줄 번호를 밀어 hierarchy 이미지가 다시 바뀜(`351ac0f…`, 31바이트 차이, 그 4줄만 뺀 변형은 `c237e5c1…` 그대로). 나머지 12개 산출물은 그대로. `78bfc96`에서는 determinism을 다시 돌리지 않았다(재배포·parity만).
- **LOC** (`loc.py` 같은 방법):
  - `5cc7cb2` → `7923c4f`: Rust 11,689 → 11,874(+185: 비테스트 +34, 테스트 +151).
  - `7923c4f` → `78bfc96`: Rust 11,874 → 11,913(+39: 비테스트 +4, 테스트 +35).
  - 합계: README 본 수치 20,340 + 2,786 → **20,564 + 2,786**(Rust는 같은 파일 안 테스트를 본 수치에 셈), 테스트 분리 기준 16,084 + 7,042 → **16,122 + 7,228**. README ³³에 적음.
  - `tools/load/in-cluster.sh`는 `tools/load`가 LOC 측정 범위 밖이라 집계 안 됨.
  - 그 뒤: `2f6b1c1`이 `infra/up.sh` 주석 +1줄(shell 1,214, 20,565), `4ffe914`가 데스크톱 Rust +34줄(테스트 30). `4ffe914`에서 loc.py로 다시 세면 20,599 + 2,786, Rust 11,947, 테스트 분리 16,127 + 7,258. `88bb9b6`가 데스크톱 Rust +73줄(테스트 70): 20,672 + 2,786, Rust 12,020, 테스트 분리 16,130 + 7,328. README ³³에 적음.
- **설정 줄**: 변화 0 (매니페스트·BUILD·Cargo.toml 안 건드림).
- **in-cluster.sh**: `7923c4f`(Job 조건 폴링, kubectl 1.37 `wait` 문제), `78bfc96`(생성 실패 3, 읽기 실패 4, `activeDeadlineSeconds: 900`), `223ccad`(읽기 재시도, 모든 kubectl 10 s, 2·4로 끝날 때 Job·pod 삭제), `73f30e7`(223ccad 리뷰 PASS의 minor 3·nit 5 반영: 두 삭제를 매번 둘 다 실행하고 한 번 재시도, 대기 뒤 읽기 3회 재시도, 완료인데 SUMMARY가 없으면 exit 4, 인자 오류 64, 실행 중 INT·TERM이면 Job을 지우고 130·143, apply 실패 exit 3, 최악 약 38분), `2f6b1c1`(73f30e7 리뷰 PASS의 minor 3·nit 5 반영: 완료인데 SUMMARY 유실은 exit 5로 분리, 스크립트가 지운 뒤엔 신호 trap 해제, HUP이면 Job을 지우고 129, 라벨이 DNS-1123이 아니면 요청 전에 64, 생성 시간 초과 뒤 Job이 늦게 생길 수 있다는 안내와 확인 명령, k6 종료 사유는 한 번만 읽기), `baf4058`(2f6b1c1 리뷰 FAIL의 major 1·minor 1·nit 3 반영: 처음부터 INT·TERM·HUP을 trap해 사전 삭제 중 인터럽트면 Job을 만들지 않고 바로 종료, 생성 중 인터럽트에도 늦은 Job 안내, 인터럽트로 삭제를 다시 하면 최악 약 48분), `b4c5f4d`(12번째 리뷰 PASS의 minor 3·nit 중 스크립트 문구: 스크립트 PID에만 보낸 TERM·HUP은 실행 중 kubectl이 끝나야 듣는다(삭제 대기 중 최대 약 130 s, Ctrl-C는 즉시), 사전 삭제 중 인터럽트는 stderr 없이 이전 Job을 남길 수 있다, 인터럽트마다 삭제를 다시 해 최대 약 9분씩 늘고 API가 닿지 않으면 SIGKILL만 빨리 끝낸다, exit 3과 삭제 실패 메시지 문구). 측정한 D9 결과(15,274 요청 등)는 수정 전 스크립트로 잰 것이고, 결과에는 영향이 없다(Job은 완료됐고 대기만 손으로 끊음).
- **정정 (수치는 고치지 않음)**: 위 "Bazel이 받는 툴체인·바이너리"의 "4장과 같은 것"에 든 bun 1.3.5 58 MB는 `5cc7cb2`의 `MODULE.bazel`에 없다(`577f75e`에서 TS Worker 번들과 함께 제거). 08:12에 `du`로 잰 external 디렉터리에 이전 커밋 때 받은 저장소가 남아 있었던 것으로 보인다. README ³⁴에는 "4장 목록에서 Bun을 뺀 것"으로 적었다. rustfmt nightly(286 MB)는 `//:images` 빌드가 실제로 받는다: `build.cold-dl.1.profile.gz`에 `fetching: repository @@rules_rust++rust+rustfmt_nightly-2026-10-15__aarch64-apple-darwin_tools`가 있다(문서 리뷰가 찾음). rules_rust가 기본 등록하고, 이 레포에 rustfmt 타깃은 없다. 같은 프로파일에 bun 저장소 fetch는 0건이라 위 bun 정정과도 맞는다.
