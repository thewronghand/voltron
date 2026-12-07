# before-c 캡처 결과 (4eaace9를 지금 환경에서 다시 촬영)

측정 실행자 보고. 코드·테스트·e2e 스크립트 수정 없음, 커밋 없음, 하위 에이전트 없음, 네트워크 설치·다운로드 없음. 메인 체크아웃 브랜치 전환·worktree 생성 없음, PID 45103 건드리지 않음.

## 요약

- (A) 모니터 배경 사진 차이: **코드 차이도, 촬영 날짜 차이도 아니다.** 같은 환경, 같은 날 실행에서도 두 렌더 결과(아래 P·Q) 중 하나가 나온다. 두 커밋 모두 P와 Q를 다 냈고, 결과는 상대 커밋 캡처와 바이트까지 같았다. 렌더 정보(요소·크기·CSS·DPR·크기 변화 이력·합성 레이어)는 모든 실행에서 같았다. 어떤 조건이 P나 Q를 고르는지는 찾지 못했다.
  - 지시서 판정 규칙을 그대로 적용하면 "before-c vs after에도 남음 → 코드 차이"다. 그런데 이어서 돌린 탐침이 이 판정을 뒤집었다(아래 3절).
- (B) 45초 탐색: before 코드(4eaace9)는 키 간격 0ms에서 결과가 실행마다 다르다(43~63 / 33~53 / 28~48). 300ms 간격이면 10번 모두 43~63이다. after 코드(d569bfe)는 간격과 관계없이 23번 모두 43~63이다. before-c 캡처 자체도 43~63이 나와 after와 같은 바이트였다.
- 그 밖의 작은 차이(08-make·11-export-*·12-separator-*): 모두 (A)의 사진 픽셀이다. 모달 옆이나 뒤로 보이는 모니터 사진, 드래그로 작아진 모니터 사진이다. UI 차이는 없다.
- 실제 사용자 폴더: 변화 없음.

## EXIT

| 명령 | EXIT | 비고 |
|---|---|---|
| `git clone --no-checkout … $S/before-c-repo` | 0 | |
| `git -C $S/before-c-repo checkout --detach 4eaace9` | 0 | 4eaace9 ↔ d569bfe의 app 밖 차이는 docs/feature-map.md뿐. app/package.json은 lint 스크립트 1줄만 다름(확인함) |
| `ln -s …/thebooth-code/app/node_modules …/app/node_modules` | 0 | |
| `uv sync --frozen --offline` (복제본 루트) | 0 | 캐시에서 94개 설치, 네트워크 없음 |
| `pnpm build` (복제본 app) | 0 | 심볼릭 링크로 충분해서 `pnpm install --offline`은 시도하지 않음 |
| `OUT=../before-c node capture.mjs` | 0 | 캡처 34장, 빠진 단계 0. 재시도 안 함 |
| `node compare.mjs ../before ../before-c --threshold=10` | 1 | 차이 3개 → `before-vs-before-c-t10.md` |
| `node compare.mjs ../before-c ../after --threshold=10` | 1 | 차이 15개 → `before-c-vs-after-t10.md` |
| (추가) 탐침 `probe.mjs` 6회 | 각 0 | 3절. 스크래치 |
| (추가) `BUILD=0 OUT=<스크래치>/after-recap node capture.mjs` (메인 체크아웃 app, 빌드 안 함) | 0 | 캡처 34장, 빠진 단계 0, 에러 0. out/renderer 수정 시각은 15:52:39 그대로 |
| (추가) `compare.mjs ../after <after-recap> --threshold=10` | 1 | 차이 1개(4절 끝) |
| (추가) `compare.mjs ../before-c <after-recap> --threshold=10` | 1 | 차이 15개. before-c vs after와 같은 목록 |

before-c `run.json`: commit `4eaace9`, `dirty: false`, `missing: []`, `errors: []`. 복제본 git status는 `?? app/node_modules`(심볼릭 링크)뿐이고, src는 깨끗하다.

불안정 캡처(stable=false):
- before-c: 05b-monitor(마지막 두 장 차이 3,220px, [0,0,280,279]), 07-seek-17s/20s/45s-monitor(92·92·62px, [281,162,503,242]).
- 05b-monitor 불안정은 before·before-b·after에는 없던 것이다. 최종 캡처는 before와 기준 10 이하 차이만 있다.

## 1. before vs before-c (같은 코드, 다른 날): 차이 3개

| 항목 | 결과 |
|---|---|
| 05-editor, 05b-monitor, 07-seek-*-monitor, 07-seek-05/17/20s, 08-make, 11-export-*, 12-separator-* | 같은 바이트이거나 기준(10) 이하. (A)의 14건이 **하나도 나타나지 않음** |
| 07-seek-45s-timeline | 다름 114,010px: before는 0:28~0:48, before-c는 0:43~1:03 |
| 07-seek-45s | 다름 114,010px, 상자 [13,541,1266,790](타임라인 자리만) |
| texts 07-seek-45s/timeline | 다름(눈금 0:28/0:38/0:48 → 0:43/0:53/1:03) |

## 2. before-c vs after (다른 코드, 같은 날): 차이 15개

- (A)의 14건이 **그대로 남았다**. 다른 픽셀 수와 상자가 before vs after와 같다(05b-monitor 491px [4,9,503,277], 05-editor 490px [232,102,731,370], 12-separator-after 219px, 11-export-format 35px, 08-make·11-export-settings 3px 등).
- 15번째는 07-seek-45s 전체(432px, [232,102,731,370])다. 타임라인 차이가 사라지고 모니터 자리만 남았다.
- 07-seek-45s-timeline은 같은 바이트이고, 텍스트 차이는 0이다.
- 재생 rAF: before-c는 p95 17.6, p99 17.7, max 17.8ms이고 after는 17.6, 17.7, 17.7ms다. before(어제)의 18.4, 18.6, 18.8ms보다 낮다. after-last.md에서 "after가 0.8~1.1ms 낮다"고 본 차이는 오늘 찍은 4eaace9에도 똑같이 있다. 코드가 아니라 촬영일 쪽 차이다.

## 3. 판정 (A): 코드 탐침

지시서 3절에 따라 "남음"이므로 두 코드를 launch.mjs로 각각 띄웠다. before-c는 복제본이고, after는 메인 체크아웃 app을 빌드 없이 그대로 띄웠다. 같은 곡을 연 편집기에서 모니터 배경 요소를 비교했다. 탐침은 `probe.mjs`(스크래치)로, launch.mjs·png.mjs만 import했다.

### 3-1. 렌더 정보: 6회 실행 모두 같음

| 항목 | 값(모든 실행 동일) |
|---|---|
| 요소 | `<img>` (absolute inset-0 h-full w-full object-cover object-center), src `/songs/20261118-a19294/preview/background` |
| getBoundingClientRect | x 228.4375, y 93, w 503.109375, h 283 (stage와 같음) |
| naturalWidth/Height | 1200 × 696, complete=true, decoding=auto, loading=auto |
| 계산된 CSS | object-fit cover, object-position 50% 50%, image-rendering auto, transform none, filter none, background-size auto, will-change auto, opacity 1, translate/scale/rotate none, contain none, backdrop-filter none |
| devicePixelRatio | 1 (inner 1280×860, visualViewport.scale 1) |
| 자막 캔버스 | `<canvas>` 속성 300×150, rect는 img와 같음 |
| 조상 요소 | rect·transform·filter·opacity·contain·overflow 모두 같음 |
| 크기 변화 이력(ResizeObserver) | 944×591 → 609.765625×343 → 503.109375×283. img load는 마지막 크기가 확정된 뒤(편집기 마운트 후 231~259ms) |
| 모니터와 겹치는 합성 레이어(CDP LayerTree) | 같음. img는 자기 레이어가 없고, 모니터 자리에는 자막 Canvas 레이어(504×283 @228,93) 하나. 실행 사이에 다른 점은 모니터 밖 8px 레이어(x 956, 인스펙터 구분선)의 drawsContent 플래그 하나 |

### 3-2. 그런데 모니터 픽셀은 코드와 관계없이 두 가지로 갈린다

두 변형을 P와 Q로 부른다.
- P = before형(before·before-b·before-c 캡처의 05b-monitor)
- Q = after형(after 캡처의 05b-monitor)

P와 Q의 차이는 491px(t10)이다. 각 실행의 모니터 캡처를 기준 캡처와 비교해 분류했다.

| 실행 | 코드 | 흐름 | 변형 | 근거 |
|---|---|---|---|---|
| before 캡처 (12-06) | 4eaace9 | capture.mjs | P | 기준 |
| before-b 캡처 (12-06) | 4eaace9 | capture.mjs | P | before와 같은 바이트 |
| before-c 캡처 (12-07 16:04) | 4eaace9 | capture.mjs | P | before와 t10 0 |
| after 캡처 (12-07 15:52) | d569bfe | capture.mjs | Q | 기준 |
| after-recap 캡처 (12-07 16:12, 추가) | d569bfe | capture.mjs(BUILD=0) | Q | after와 모니터 캡처 전부 t10 0 |
| 탐침 before-c | 4eaace9 | 짧은 흐름 + 계측 | P | before t10 0, after 491 |
| 탐침 after | d569bfe | 짧은 흐름 + 계측 | **P** | before t10 0, after 491 |
| 탐침 after-flow | d569bfe | 캡처 흐름 + 계측 | Q | after와 **같은 바이트**(t0 0) |
| 탐침 before-c-flow | 4eaace9 | 캡처 흐름 + 계측 | **Q** | after와 **같은 바이트**(t0 0) |
| 탐침 before-c-flow-noinstr | 4eaace9 | 캡처 흐름, 계측 없음 | **Q** | after와 **같은 바이트**(t0 0) |
| 탐침 after-flow-noinstr | d569bfe | 캡처 흐름, 계측 없음 | **P** | before와 **같은 바이트**(t0 0) |

- 흐름의 뜻:
  - 짧은 흐름: 폴더 정하기 → 나중에 → 열기, 1.5초 뒤 모니터 캡처.
  - 캡처 흐름: capture.mjs처럼 02·03 캡처, 환경 설정 모달과 영역 캡처 3장, 05-editor·05a-timeline 캡처를 거친 뒤 모니터 캡처. 찍은 이미지는 버렸다.
  - 계측: MutationObserver·ResizeObserver 관찰만 하고 강제 레이아웃은 없다.
- 4eaace9가 Q를 냈고(2회), d569bfe가 P를 냈다(2회). 같은 커밋, 같은 흐름(after-flow와 after-flow-noinstr)에서도 결과가 갈렸다.
- 지금까지 capture.mjs 실행만 놓고 보면 결과가 코드를 따랐다(4eaace9 P 3/3, d569bfe Q 2/2). 그러나 탐침에서는 그 대응이 깨졌다. 무엇이 P와 Q를 고르는지는 찾지 못했다.
- P와 Q 차이의 생김새(05b-monitor, before-c vs after):
  - 사진 전체에 퍼져 있다.
  - 채널별 평균 절대 차이는 R 0.620, G 0.329, B 0.715다. 10을 넘는 픽셀 수는 R 165, G 2, B 334로, R·B에 몰리고 G에는 거의 없다.
  - 부호 있는 평균은 약 0이다.
  - 같은 이미지를 디코드·축소하는 경로가 둘이라는 쪽과 맞는 모양이다. 검증은 안 했다.

판정: (A)는 **같은 코드·같은 환경에서도 실행마다 갈리는 렌더 비결정성**이다. 코드 차이도 촬영 날짜 차이도 아니다. before와 before-b가 같았던 것은 둘 다 P가 나왔기 때문이다. 모니터 사진에 대해서는 실행 간 재현성 기준선이 아직 없다.

## 4. 판정 (B): 45초 탐색

방법은 capture.mjs seekTo와 같다. 슬라이더 `재생 위치`에 포커스를 주고 Home과 →×9를 누른 뒤 blur하고 800ms 기다린다. 각 시도 전에 Home을 누르고 800ms 기다려서 구간이 0:00~0:20인 상태에서 시작했다. 300ms 조건은 Home 뒤와 → 사이마다 300ms를 기다렸다. 판정은 정지 상태에서 했다.
- "capture 순서": seekTo 5→17→20→45 그대로.
- 0ms·300ms 시도는 번갈아 반복했다(짧은 흐름 5회, 캡처 흐름 3회, 계측 없는 캡처 흐름 2회).

| 코드 | 키 간격 | 결과 구간(눈금 처음~끝) | 재생 헤드(상세 타임라인 left) | 재생 위치 표시 |
|---|---|---|---|---|
| before-c (4eaace9) | 0ms | 탐침 13회: **0:43~1:03 8회, 0:33~0:53 3회, 0:28~0:48 2회**. 캡처 3회: 0:28~0:48 2회(before·before-b), 0:43~1:03 1회(before-c) | 10% / 60% / 85% | 모두 0:45.00 / 2:41.66, 슬라이더 45 |
| before-c (4eaace9) | 300ms | 탐침 10회 모두 0:43~1:03 | 10% | 0:45.00 / 2:41.66 |
| after (d569bfe) | 0ms | 탐침 13회 모두 0:43~1:03. 캡처 2회(after·after-recap) 모두 0:43~1:03 | 10% | 0:45.00 / 2:41.66 |
| after (d569bfe) | 300ms | 탐침 10회 모두 0:43~1:03 | 10% | 0:45.00 / 2:41.66 |

탐침 13회의 세부(4eaace9, 0ms):
- capture 순서 3회: 33~53, 43~63, 33~53
- 짧은 흐름 5회: 33~53, 43~63, 43~63, 43~63, 28~48
- 캡처 흐름 3회: 43~63 ×3
- 계측 없는 캡처 흐름 2회: 28~48, 43~63

키 입력 시간(노드 쪽 실측):
- 0ms 조건: 10번 누르는 데 모두 19.5~46ms가 걸렸다(한 번은 87.7ms). 한 번에 1.4~13.6ms다. 한 프레임(16.7ms) 안에 여러 번 눌린다.
- 300ms 조건: 모두 2,757~2,807ms.

관측:
- before 코드는 구간 이동을 rAF로 미루고, 다음 프레임 전에 위치가 바뀌면 취소한다. 그래서 키가 한 프레임 안에 몰리면 마지막으로 처리된 프레임의 위치에 따라 결과가 달라진다(30초 → 28~48, 35초 → 33~53, 25초나 45초 → 43~63).
- 300ms 간격이면 before도 after와 같다(43~63).
- before 캡처의 0:28~0:48은 그런 결과 가운데 하나였다. 오늘 찍은 before-c는 0:43~1:03이 나와 after와 같은 바이트가 됐다.

## 5. 기타 작은 차이 (before-c vs after)

이미지를 열어 확인했다. 차이 픽셀은 전부 모니터 배경 사진 안에 있고, 버튼·글자·레이아웃 차이는 없다.

| 캡처 | 다른 픽셀(t10) | 상자 | 무엇이 다른가 |
|---|---:|---|---|
| 08-make | 3 | [271,158,291,222] | 다시 만들기 모달(x 300~980) 왼쪽에 보이는 모니터 사진 조각. 최대 채널 차이 12, 1~10 차이 11,005px |
| 11-export-settings | 3 | [271,158,291,222] | 08-make와 같은 자리, 같은 값 |
| 11-export-format | 35 | [271,119,721,238] | 내보내기 모달 위쪽과 옆으로 보이는 모니터 사진. 최대 21 |
| 12-separator-after | 219 | [259,99,580,270] | 드래그로 작아진 모니터의 사진 전체. 최대 25 |
| 12-separator-before | 490 | [232,102,731,370] | 05-editor와 같은 모니터 사진 |

- 다섯 건 모두 (A)의 P/Q 차이다. 변형이 같은 실행끼리 비교하면 0이다(before vs before-c 모두 P: 0, after vs after-recap 모두 Q: 0).
- 기준 0에서만 잡히는 04-settings·05c-mixer·09-make-lyrics·10-lyrics-editor(채널 차이 1의 안티에일리어싱)는 before vs after와 같은 양상이다.

추가 캡처(after-recap)에서 하나 더 보였다. after vs after-recap 07-seek-45s가 3,537px 달랐다([110,384,218,419]).
- 그 자리는 [▶ 곡 전체 재생] 버튼이다.
- 모든 실행의 07-seek-05/17/20s와 after의 07-seek-45s에서는 이 버튼이 어두운 색(67,56,202)이다. 재생 측정 때 마우스로 일시 정지를 누른 뒤 남은 호버로 보인다.
- after-recap의 07-seek-45s에서만 평소 색(79,70,229)이다.
- 같은 코드에서 실행마다 갈린 것이고, 지시서 범위 밖이라 원인은 보지 않았다.

## 실제 사용자 폴더 변화: 없음

- `~/Documents/thebooth`: 실행 전후 모두 없음.
- `~/Library/Application Support/thebooth`: `ls -la` 전후 같음(diff EXIT=0). 하위 29,488개 항목의 수정 시각·크기·경로 목록도 같음(diff EXIT=0).
- `~/Documents` 목록: 바뀐 줄은 상위 `..`(홈 폴더)의 수정 시각 하나뿐이다.
- 남은 프로세스:
  - 이번 실행의 `thebooth serve`·Electron·포트 47321은 없다.
  - PID 45103(와 하위 45110·45111·45157)은 그대로 떠 있다.
- 메인 체크아웃: d569bfe, chore/code-quality, status 깨끗함, worktree 7개 그대로, out/renderer 15:52:39 그대로.

## 산출물

워크플로 폴더:
- `before-c/`: 캡처 34장, texts.json, frames.json, run.json
- `before-vs-before-c-t10.md`, `before-c-vs-after-t10.md`: compare 출력
- `before-c-last.md`: 이 문서

스크래치(`/private/tmp/claude-501/s/607838152618/scratchpad`, 레포 밖, 일회용):
- `before-c-repo/`: 4eaace9 detached 복제본. .venv, app/node_modules 심볼릭 링크, app/out 빌드 포함. 1.1GB이고, 지워도 된다.
- `before-c-build.log`, `before-c-capture.log`
- `before-c-pre/`, `before-c-post/`: 사용자 폴더 전후 목록
- `before-c-probe/`:
  - `probe.mjs`(탐침), `diffviz.mjs`(차이 통계·확대 크롭)
  - 탐침 결과 `{before-c,after,after-flow,before-c-flow,before-c-flow-noinstr,after-flow-noinstr}.json`·`.log`·`-monitor.png`
  - `after-recap/`(추가 캡처), `after-vs-after-recap-t10.md`, `before-c-vs-after-recap-t10.md`, `viz/`(차이 크롭)
- 그 밖에 launch.mjs가 쓰는 임시 HOME `$TMPDIR/booth-quality-home`은 실행마다 새로 만든다. 마지막 탐침이 남긴 상태로 있다.

캡처와 크롭에는 실제 곡 가사와 배경 사진이 들어 있다. 공개하면 안 된다.
