# 4장 1차 독립 리뷰 (fec8705..52140fd)

판정: **FAIL** — blocker 0, major 3, minor 9, nit 4. reviewer가 읽기 전용이라 메인이 보고 내용을 옮겨 적음 (2026-12-08).

## 직접 확인
- `bazel test //...` 33개 통과 EXIT 0. 결정성 다이제스트 9/9가 게이트 원자료와 같음. `tools/pnpm-lock.sh check`는 integrity 한 글자 변조를 EXIT 1로 잡음. rules_js 링크 저장소에서 lifecycle 빌드 타깃 0건(C-06 유지). 툴체인·bun·deb·베이스 이미지 해시 고정 확인. `any`·한국어 주석·`../` import 없음.

## major
1. **tools/pnpm-lock.sh + services/pnpm-workspace.yaml** — 대조 게이트가 "재생성 결과 = 커밋본"만 보므로 Bun 쪽 설정(package.json overrides, patch-kafkajs.ts)과 pnpm 쪽 설정(pnpm-workspace overrides, patchedDependencies)이 어긋나도 통과. 재현: pnpm-workspace override를 `glob: 13.0.6`으로 바꾸고 write → check EXIT 0(bun.lock은 14.0.7). 제안: bun.lock과 pnpm-lock의 이름@버전+integrity 집합 직접 비교 / overrides를 package.json에서 생성 / 두 패치 결과 바이트 비교.
2. **infra/up.sh** — up.sh는 Bun 그래프만 검사하고 Bazel 그래프를 배포. `//:http1_guard_yaml_test`, next_build 기반 typecheck, 실제 빌드를 렌더하는 next-render가 up.sh에서 안 돔. 제안: `bazel build //:images` 앞에 `bazel test //...`.
3. **tools/next-build-pins.ts + services/kernel/src/front.ts** — previewModeId가 공개 입력에서 유도돼 누구나 `__prerender_bypass` 계산 가능. front 서버는 Cookie를 지우지 않아 외부 클라이언트가 프리렌더 페이지를 매 요청 동적 렌더시킬 수 있음. 서버 액션 키도 계산 가능. 제안: 쿠키 제거 + parity 케이스 / 머신 로컬 비밀 혼합 / 최소한 SECURITY.md 등록.

## minor
1. tools/image.bzl, image-layer.sh — 4장 레이어 무압축(button 81.2 → 93.1 MB, workerd 레이어 159 MB). 결정적 gzip 또는 각주.
2. services/button-worker/BUILD.bazel — dpkg DB에 openssl·libssl3 없음(`dpkg-query` no packages found). status 항목 생성 또는 SECURITY 등록.
3. 빌드 호스트 macOS arm64 전용(`@bun_darwin_aarch64`, `stat -f %Lp`, darwin sharp DROP). README에 제약 명시, stat 이식.
4. tools/next_app.bzl — no-sandbox next build가 선언 안 된 출력을 볼 수 있음. 결정성 게이트에 "다른 타깃 먼저 빌드한 웜 상태" run 추가.
5. tools/defs.bzl, services/BUILD.bazel — `.DS_Store` 제외 누락(3장 .dockerignore에 있었음).
6. services/button-worker/BUILD.bazel — dist genrule 입력 수동 나열, 선언 안 된 `$(RULEDIR)/dist.src`에 씀. glob + mktemp.
7. tools/pnpm-lock.sh:151 — `bun x pnpm@10.33.0` integrity 고정 없이 매번 다운로드·실행.
8. tools/determinism.sh — 작업 디렉터리 비었는지 미확인, 실패 시 trap 없음.
9. 새 셸 스크립트 약 470줄에 린트·테스트 없음. shellcheck 타깃 제안.

## nit
- 이미지 9개 목록 3곳 중복(BUILD.bazel, up.sh, determinism.sh).
- next_app.bzl 입력 다이제스트에 Node 툴체인 버전·next-build-inputs.sh 미포함.
- up.sh가 bazel 존재만 확인, 버전 미확인.
- image-layer.sh `-NAME` vs image.bzl doc `-PATH` 용어 불일치.

## 3장 대비 변화 (실측, 런타임 문제 없음)
- Node 서비스: 내용 동일. Dockerfile 빠짐, node_modules 2,948개 0666 → 0644, mtime 2000-01-01.
- ingest /app/data md5 동일. api-edge: 쓰이지 않는 server.js, sharp LICENSE/README 4개.
- portal-next: BUILD_ID·청크 이름 변경, 청크 이름에 `.aspect_rules_js`. 정적 자산 11개 동일.
- button-worker: 인증서·passwd·group md5 동일, workerd 0777 → 0755, dpkg DB·로그 없음.
- 20-mesh.yaml Wasm: 패닉 위치 경로 문자열 차이만. api-edge 리비전 r3 → r4.

## 문서 갱신 필요 목록
- README: S-05 행, 로드맵 4장, C-02(pnpm-lock·대조 게이트), C-06(rules_js도 설치 스크립트 미실행), C-16 신규, 명령 절(bazel, pnpm-lock.sh, determinism.sh, http1_guard_yaml), 508행 chapter-3 예시, §9 각주(빌드 시간 정의, 무압축 레이어).
- SECURITY.md 2.2(Dockerfile 문장, esbuild·workerd 설치 스크립트, kafkajs 패치 두 벌), 2.3(glob override 중복), 2.4(rules_js 아래 random-auth-package), 신규(계산 가능한 Next 키, dpkg 밖 openssl, bun x pnpm 다운로드).
- docs/api.md:19 api-edge-r3 → r4. docs/architecture 4장 기록 신규(disableProjectJson, BUILD_ID 유도, no-sandbox, macOS 전용).
