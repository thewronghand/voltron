# 4장 2차 독립 리뷰 (fec8705..b6e7cb0, 중점 52140fd..b6e7cb0)

판정: **FAIL** — blocker 0, major 1, minor 3, nit 3. reviewer 보고를 메인이 옮겨 적음 (2026-12-08).

## 직접 확인
- `bazel test //...` 37개 통과. `pnpm-lock.sh check` EXIT 0(449 패키지, 614 간선). 1차 재현(glob 13.0.6)은 이제 EXIT 1.
- dpkg status 3장과 바이트 동일. button-worker dist sha256 3장과 동일. gzip 헤더 mtime 0. kind 적재 크기 3장 수준.
- 결정성 run1 대비 run2·run3 11/11. 머신 비밀 값은 출력 어디에도 없음. `any`·한국어 주석·상위 import 없음, baseline 무변경.

## major
**M1. tools/next_app.bzl:153 no-sandbox next build가 출력 베이스에 남은 이전 소스 복사본을 읽음 (1차 minor 4 미해결·상향).** 재현: api-edge에 라우트 추가 → 빌드 → 소스 삭제 → 재빌드 시 `.next/server/app/api/zzz.json`과 manifest의 `/api/zzz.json`이 남음(로그 scratchpad/r2-stale.log). 원인: `bazel-bin/.../route.ts` 복사본이 남고 샌드박스 없는 next build가 파일 시스템 라우팅으로 다시 찾음. 영향: 지운 라우트가 이미지에 실림(parity가 못 잡음), 같은 커밋인데 출력 베이스 이력에 따라 결과가 다름(BUILD_ID는 같음). determinism.sh run 3은 새 출력 베이스라 못 잡고 주석도 실제 동작과 다름. 제안: 선언된 입력 목록 외 파일이 있으면 실패 / 액션 안에서 선언된 입력만으로 임시 디렉터리를 꾸며 빌드 / "추가 후 삭제 재빌드 = 깨끗한 빌드" 회귀 테스트 / run 3 주석·순서 정정.

## minor
- **m1. tools/determinism.sh:4** — Bazel 9 repo contents cache(3.8 GB, 외부 저장소 974개 중 832개 링크)가 남아 "cold"가 아님. determinism.result.txt의 "cold 22 s/21 s"는 계획 §7의 콜드가 아님. `--repo_contents_cache=` 또는 문구 정정, §9 빌드 시간은 contents까지 비우고 측정.
- **m2. macOS arm64 빌드 호스트 전용**(bun 바이너리, sharp DROP, shellcheck darwin.aarch64) — 막는 장치·문서 없음. `exec_compatible_with` 또는 up.sh `uname -sm` 검사 + README.
- **m3. tools/next_build_secret.bzl:27** — 비밀을 조용히 생성, 분실·HOME 변경 시 Next 이미지 다이제스트가 조용히 바뀜. 생성 시 print로 경로·백업 안내, `--repo_env`로 경로 덮어쓰기 검토.

## nit
- n1. tools/shellcheck.test.ts:14 — `tools/load/*.sh` 2개 범위 밖(직접 돌리면 통과).
- n2. tools/lockfiles.ts:12 — peer 간선 미비교(버전 둘 이상 패키지 18개).
- n3. next_app.bzl:92–106 입력 다이제스트에 next_app.bzl·rules_js 버전 미포함, next_build_secret.bzl `"$1.new"` 고정 임시 파일 이름.

## 1차 항목 해결 여부
major 1·2·3 해결(major 3의 SECURITY 등록은 문서 단계). minor 1·2·5·6·7·8·9 해결, minor 3 부분(m2), minor 4 미해결→M1. nit 4건 해결(n3 잔여).

## api-edge 콜드 스타트 11.3 s (3장 중앙값 5.62 s)
이미지 쪽 원인 못 찾음: 매니페스트는 리비전 이름·태그만 변경, `imagePullPolicy: Never` + ctr import 시 레이어 해제라 압축은 pod 시작과 무관, 이미지 설정 동일, 파일 구성·크기 비슷, 레이어 수 12 → 7. 유력 후보: 1회 측정, 태그가 측정 순간 가리킨 빌드 불명(r4 생성 12:24, gzip 커밋 13:27), CPU 경합. 제안: pod condition 타임스탬프로 구간 분해, Bazel shutdown 상태에서 3장·4장 이미지를 번갈아 5회씩.

## 머신 비밀 평가
local repository rule + `rctx.watch`로 추적, 0600/0700, 권한 넓으면 실패, 출력에 비밀 없음. 파생 키는 Next 설계상 이미지 안에 남음(로컬 전용이라 수용 가능). 재현성: 같은 머신·같은 비밀이면 11/11, 비밀이 바뀌면 Next 이미지 2개만 달라짐 → D3 "같은 머신"이 "같은 머신 비밀"을 뜻하게 됨, 결정 기록 필요.

## 문서 갱신 필요 목록 (1차 목록에 추가)
- README: C-02(lockfiles.ts 직접 비교, override 생성, pnpm 10.34.9 고정), C-16/S-05(결정성 범위 = 같은 머신 + 머신 비밀, run 3 의미, M1 한계), §9 각주(콜드 정의, gzip), 명령 절(up.sh가 bazel test로 대체, macOS arm64 전용).
- SECURITY.md: Dockerfile 문장, Next 키 HMAC과 이미지 소지자 노출, 비밀 파일 위치·권한·분실 영향, kafkajs 패치 두 벌과 바이트 대조, dpkg status만 있고 info/*.list 없음.
- docs/architecture 4장: next_build_secret, `.previewinfo` 고정, 출력 베이스 잔여 파일 위험.
- planning 결정 기록: 결정성 범위(머신 비밀), 비밀 백업 방침.
