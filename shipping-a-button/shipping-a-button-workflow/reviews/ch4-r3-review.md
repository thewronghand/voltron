# 4장 3차 독립 리뷰 (fec8705..020f7d6, 중점 b6e7cb0..020f7d6)

판정: **PASS** — blocker 0, major 0, minor 1, nit 4. reviewer 보고를 메인이 옮겨 적음 (2026-12-08).

## 직접 확인
- `bazel test //...` 37개 통과. `--check_up_to_date`로 이미지·Wasm·YAML 최신, 다이제스트 11개가 결정성 실행 로그와 같음.
- next build 액션 aquery: 실행 요구사항 `no-sandbox`뿐, 입력 216줄(절대 경로 링크 0), `.next` 링크 15개 정상.
- `tools/next-stale-inputs.sh`: HEAD EXIT 0(1978항목 동일), b6e7cb0 규칙으로 되돌린 변이 EXIT 1(지운 라우트 잔존).
- `lockfiles.ts compare` EXIT 0(449 / 614 / peer 71 / 알려진 차이 4), bun.lock 쪽 peer 변이도 잡음.
- bash 3.2에서 SIGTERM 시 EXIT 트랩 동작. `any`·한국어 주석·상위 import·baseline 변경 없음.

## 2차 항목
M1 해결(선언 입력만 담은 임시 루트에서 빌드, 회귀 검사는 수동 명령이라 자동 회귀 감지는 아님) / m1 해결(문구) / m2 해결(up.sh `uname -sm`, `exec_compatible_with`) / m3 해결(생성 안내, `SAB_NEXT_BUILD_SECRET`, 원자적 생성) / n1·n2·n3 해결(n3의 rules_js 패치 포함은 불필요 → nit 4).

## minor
- **m-1. tools/determinism.sh:5–9, 84, 86** — `--disk_cache=`를 넘기지 않아 사용자 bazelrc에 디스크 캐시가 있으면 run 2·3이 전부 캐시 적중으로 "11/11"이 나올 수 있음(추론). 이 머신엔 설정 없어 지금 결과는 유효. next-stale-inputs.sh는 이미 넘김. 제안: run()에 `--disk_cache=`(필요하면 `--remote_cache=`).

## nit
1. tools/next-build.sh:27–29 — 중간 `.next`에 무작위 임시 경로가 남음(이미지에는 없음, next-app-tree.sh가 치환·검사). 문서화 또는 접두사 상수화.
2. tools/next-stale-inputs.sh:14, 24 — 빌드 실패도 EXIT 1이라 "트리 다름"과 구분 안 됨, 기본 작업 디렉터리 미정리.
3. tools/next_build_secret.bzl:23–46 — `SAB_NEXT_BUILD_SECRET` 경로가 없으면 새 비밀을 만들어 버림(용도와 반대), `ln` stderr 버려져 실패 원인 빈칸.
4. tools/next_app.bzl:143–153 — 다이제스트에 불필요한 rules_js 패치 포함, 주석 부정확.

## 문서 갱신 필요 목록 (1·2차에 없는 것)
- docs/architecture 4장·결정 기록 D4: next build가 rules_js 매크로/js_run_binary가 아니라 커스텀 규칙 `_next_build` + next-build.sh(선언 입력만의 임시 루트, APFS 클론, 링크 재생성). 2차 "M1 한계"는 "해결, next-stale-inputs.sh로 확인"으로. 중간 `.next` 임시 경로.
- README 명령 절: `tools/next-stale-inputs.sh`(무거움, 게이트 밖, 종료 코드 의미). Linux 호스트에선 `bazel test //...`가 분석 단계에서 멈춤.
- README C-02: peer 간선 비교와 알려진 차이 4건과 이유.
- README C-16/S-05 각주: Next 입력 다이제스트가 MODULE.bazel 전체에 묶임 → MODULE.bazel 변경이 Next 이미지 2개 다이제스트를 바꿈.
- README/SECURITY.md: `SAB_NEXT_BUILD_SECRET` 덮어쓰기와 생성 안내.
