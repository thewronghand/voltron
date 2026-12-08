# 4장 문서 리뷰 (2026-12-08)

대상: 코드 레포 `3112a02..a5be08c`(문서 8개), 하네스 why-tho·lessons 2편·기획 결정 기록 5행.
판정: **PASS** (major 0 / minor 8 / nit 10)

측정 수치는 모두 summary.md·원자료와 맞음. 커밋 해시·시각·버전·경로·타깃 이름·명령도 실제 코드와 맞음. Wasm은 직접 디코드해 대조(21,527 B, `579e517a…` → `78e1b166…`, 다른 바이트 223개). r1~r3 "문서 갱신 필요 목록" 30개 항목 모두 반영. 공개 레포 위생 문제 없음.

## minor

1. `docs/architecture/chapter-4.md:237` — "It sees only its declared inputs in the output tree, not the rest of the host's file system."가 "호스트 나머지를 못 본다"로 읽힘. 같은 문서 94행, PDR §6.4·§7.5, 실제 no-sandbox 동작과 반대. → "Within the output tree it sees only its declared inputs; it can still read the rest of the host's file system."
2. `README.md:190`, `docs/chapters/04-build.md:103` — parity 첫 시도가 "about 15 s after up.sh"라고 적힘. up-final.log 끝 15:21:34, attempt1 시작 15:21:58 → 약 24 s. summary.md:241에서 온 오류. → 둘 다 정정.
3. `README.md:454` 각주 ³¹ — 직접 쓴 YAML 변경을 "only image tags and api-edge's revision name"이라 적음. 실제로는 20-mesh.yaml의 Wasm `inline_bytes`와 rebuild 주석도 바뀜(같은 README C-14 문단·chapter-1.md 노트와 어긋남).
4. `docs/architecture/chapter-4.md:156–160` — 표 머리는 "(gzip)"인데 Next 앱·.deb·system·app 레이어 값이 무압축 크기. gzip 값: Next 앱 400,972 / 436,911 B, .deb 2,606,899 B, system 164,079 B, app 1,255 B(layer-cache-final.raw.txt).
5. `README.md:607`, `docs/architecture/chapter-4.md:173` — determinism.sh 종료 코드를 "1 when any differs, 2 when it cannot start"로 배타적으로 적음. 스크립트에 ERR trap이 없어 빌드 실패는 Bazel 종료 코드(빌드 오류 1, 테스트 실패 3)가 그대로 나옴.
6. `docs/architecture/chapter-4.md:123` "standalone has the same 14 packages" vs lessons T1 스파이크:39 "3장과 같은 13개". 세는 기준 불명.
7. `docs/chapters/04-build.md:55` "each by a reviewer that had not seen the others" — 2·3차 리뷰어는 이전 지적을 받아 검증함. 77행 "fresh one"은 맞음.
8. 동작 변경 before 누락:
   - (a) up.sh 이미지 전송: 3장은 Docker 안에서 빌드하고 Docker→kind 한 번(fec8705 up.sh:183–191). 4장은 host→Docker + Docker→kind 두 번. 문서의 "still … twice"는 3장도 같았던 것처럼 읽힘(README.md:180, 249, 04-build.md:130).
   - (b) macOS arm64 전용: 3장 before(Docker가 있는 arm64 호스트면 빌드 가능, 호스트 검사 없음)가 없음(README.md:571, 04-build.md:154).

## nit

1. 시크릿 권한 "group or others may read"(SECURITY.md:82, README.md:580, chapter-4.md:112) — 실제 검사는 `& 077`이라 쓰기 권한만 있어도 실패.
2. README.md:447 "33 s after" — 33.7 s, 반올림하면 34 s.
3. chapter-4.md:7 "six steps"(나열은 다섯 묶음), 120행 "(T3)"는 공개 독자에게 정의 안 됨.
4. 04-build.md:109 "owner 0:0" — /etc/shadow·gshadow는 0:42(button-worker/BUILD.bazel:191–194). 3장도 root 소유였으므로 "timestamps and owners" 제목이 소유자도 바뀐 것처럼 읽힘.
5. README.md:576–578 `.bazelrc.user` 줄이 ```sh 블록.
6. `@webgpu/types` "until it was declared"(04-build.md:89, chapter-4.md:88) — package.json엔 이미 있었고 새로 생긴 건 BUILD.bazel deps.
7. 04-build.md:92 "the sandbox's real path" — Bun이 적은 건 심볼릭 링크를 따라간 체크아웃 실제 경로.
8. SECURITY.md:23 "pinned by hash in MODULE.bazel and MODULE.bazel.lock" — Node·Rust 툴체인 해시는 규칙 세트 버전 표에 있음 → "transitively".
9. README.md:194 C-14 문단 — 두 next.config.ts의 `generateBuildId`도 바뀜(런타임 계약 무관).
10. 하네스: 기획 210행 4장 결정 행에 상태("push·main 머지 전")가 들어가 머지 뒤 낡음. why-tho "gzip으로 되돌림" → "gzip으로 바꿈". (선택) docs/architecture/chapter-3.md에 "Chapter 4:" 포인터 없음.

## 확인하지 못한 것

- 이미지 내부 수치(Next 이미지 모드 수 1,411/60/48, 3장 dpkg info 18개·path-exclude 306개, sharp LICENSE/README 4개, server.js cpus 값).
- 스크래치패드에만 있던 근거(pnpm 권고 18건 내역, 동작 테스트 5/5, 키 테스트 변이 EXIT 3, 이미지 ID c3ddb409, parity 첫 시도 load 12–20).
- 실제 실행(bazel·스크립트는 돌리지 않고 소스로 판단).
- rules_rust 0.75.0에 Rust 1.96.0 해시가 있는지(r1 리뷰 확인에 기댐).
