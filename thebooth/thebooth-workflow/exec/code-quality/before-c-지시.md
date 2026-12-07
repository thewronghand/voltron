역할: 측정 실행자. 하위 에이전트를 띄우지 않는다. 코드·테스트·캡처 스크립트(e2e/)를 고치지 않는다. 커밋하지 않는다. 관측 사실과 EXIT만 보고한다.

## 목적
after 캡처(d569bfe)와 before 캡처(4eaace9, 며칠 전 촬영) 사이에 threshold=10 차이 17건이 났다(`before-vs-after-t10.md`, `after-last.md`).
- (A) 모니터 배경 사진 미세 차이 14건(05-editor, 05b-monitor, 07-seek-*-monitor, 07-seek-*s 전체, 12-separator-before 등, 상자 [4,9,503,277]/[232,102,731,370]). before와 before-b(같은 날 두 번 촬영)는 0건이었다. 원인이 코드인지 환경(촬영 날짜 사이 OS·GPU·캐시 등)인지 모른다.
- (B) 07-seek-45s 타임라인 구간 차이: before는 0:28~0:48(재생 위치가 오른쪽 끝 근처), after는 0:43~1:03(재생 위치가 10% 지점).
- 기타 08-make·11-export-*·12-separator-after의 작은 차이(3~219픽셀).

지금 환경에서 4eaace9를 다시 찍어(before-c) 어느 쪽인지 가른다.

## 금지
- 메인 체크아웃(`/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code`)의 브랜치 전환·checkout·reset·stash 금지. `git worktree add` 금지. 그 체크아웃에서 실행 중인 Electron(PID 45103)은 건드리지 않는다.
- 네트워크 설치·다운로드 금지(pnpm install 온라인, playwright install, uv의 온라인 받기). 오프라인으로 안 되면 멈추고 보고한다.
- 실제 `~/Documents/thebooth`, `~/Library/Application Support/thebooth`에 새 파일이 생기면 안 된다. 실행 전후 `ls -la` 목록을 비교해 보고한다.
- 다른 앱·창은 건드리지 않는다. Electron 창이 화면에 잠깐 뜨는 것은 괜찮다.

## 1. 4eaace9 별도 복제 준비
스크래치: `S=/private/tmp/claude-501/s/607838152618/scratchpad`
```
git clone --no-checkout /Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code $S/before-c-repo; echo "EXIT=$?"
git -C $S/before-c-repo checkout --detach 4eaace9; echo "EXIT=$?"
ln -s /Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/node_modules $S/before-c-repo/app/node_modules
(cd $S/before-c-repo && UV_CACHE_DIR=$HOME/.cache/uv uv sync --frozen --offline; echo "EXIT=$?")
```
- 4eaace9와 HEAD의 차이는 app/ 안뿐이다(Python src·tests·pyproject·uv.lock 동일, app/package.json은 lint 스크립트 1줄만 다름). 그래서 node_modules 심볼릭 링크로 충분해야 한다.
- 개발 모드 사이드카는 `uv run thebooth serve`를 레포 루트(cwd = app/..)에서 띄운다. 그래서 복제본 루트에 .venv가 필요하다(위 uv sync). 오프라인 sync가 실패하면 멈추고 보고한다.
- `cd $S/before-c-repo/app && pnpm build; echo "EXIT=$?"`로 빌드가 되는지 먼저 확인한다. 심볼릭 링크 때문에 실패하면 `pnpm install --offline --frozen-lockfile`(복제본 app에서, 링크 지운 뒤)을 한 번 시도하고, 그것도 안 되면 멈추고 보고한다.

## 2. before-c 캡처
e2e/README.md를 먼저 읽는다.
```
cd /Users/euihyeon/dev/voltron-personal/thebooth/thebooth-workflow/exec/code-quality/e2e
export PW_CORE=/private/tmp/claude-501/s/081014270797/scratchpad/pw/node_modules/playwright-core/index.mjs
export APP=$S/before-c-repo/app
OUT=../before-c node capture.mjs; echo "EXIT=$?"
node compare.mjs ../before ../before-c --threshold=10 > ../before-vs-before-c-t10.md; echo "EXIT=$?"
node compare.mjs ../before-c ../after --threshold=10 > ../before-c-vs-after-t10.md; echo "EXIT=$?"
```
- run.json의 commit이 4eaace9, dirty=false, missing=[], errors=[]인지 확인한다.
- EXIT=2(빠진 단계)면 missing을 보고하고 한 번만 다시 시도한다.

## 3. 판정 (A)
- before-c vs after에서 (A)의 14건이 사라지면 → 환경 차이. before vs before-c에 같은 14건이 나타나는지도 함께 적는다.
- before-c vs after에도 남으면 → 코드 차이. 이 경우 before-c(복제본)와 after(메인 체크아웃 app, 이미 빌드됨 — BUILD 하지 말고 그대로 띄운다)를 각각 launch.mjs로 띄워 같은 곡을 연 편집기 상태에서 모니터 배경 이미지 요소의 렌더 정보(요소 종류, getBoundingClientRect, naturalWidth/Height 또는 캔버스 크기, 계산된 CSS: object-fit·image-rendering·transform·filter·background-size, devicePixelRatio)를 비교한다. 이를 위한 작은 탐침 스크립트는 스크래치에 새로 쓴다(e2e/ 파일 수정 금지, launch.mjs는 import해서 쓴다).

## 4. 판정 (B) — 45초 탐색
- before-c의 07-seek-45s-timeline이 before와 같은지(0:28~0:48) 본다.
- 탐침: before-c 코드와 after 코드 각각에서, 정지 상태로 Home 뒤 →(5초)를 9번 누르되 **키 사이에 300ms 기다리는** 경우와 **기다리지 않는** 경우(capture.mjs와 같은 방식)의 타임라인 구간 텍스트(눈금 처음·끝)와 재생 위치 표시를 기록한다. 탐색 방법(슬라이더 포커스·키)은 capture.mjs의 07-seek 단계를 그대로 따른다.
- 표로: 코드(before-c/after) × 키 간격(0/300ms) → 구간·재생 위치.

## 5. 기타 작은 차이
before-c vs after에 남은 그 밖의 차이(08-make, 11-export-*, 12-separator-after 등)가 있으면 이미지를 직접 열어 무엇이 다른지 적는다.

## 보고
- 결과: `/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-workflow/exec/code-quality/before-c-last.md`
- 마지막 답변에 요약: 각 단계 EXIT, (A) 판정과 근거, (B) 표, 남은 차이 설명, 실제 사용자 폴더 변화 여부, 스크래치에 만든 것 목록.
