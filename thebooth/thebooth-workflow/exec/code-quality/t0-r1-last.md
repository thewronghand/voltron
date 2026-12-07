# T0 r1 보고: 동작 동일성 캡처 스크립트 + before 캡처

대상: `thebooth-code/app` (chore/code-quality, HEAD 4eaace9, `src/` 변경 없음 — run.json `dirty:false`). 앱 소스는 바꾸지 않았다(`git status`: 기존 `app/scripts/quality-baseline.mjs` 미추적 1개만, 내가 만든 것 아님). 커밋하지 않았다.

## 만든 파일 (전부 `exec/code-quality/` 아래)

- `e2e/launch.mjs` — 임시 HOME(`$TMPDIR/booth-quality-home`, 고정 경로) 준비, 곡·모델 APFS 복제(`cp -cR`), 빌드 렌더러 로컬 서빙(포트 47321 고정), 개발 모드 Electron 실행(1280×860, DPR 1, sRGB, `--mute-audio`)
- `e2e/capture.mjs` — `pnpm build` 후 캡처 34장 + `texts.json` + `frames.json` + `run.json`
- `e2e/compare.mjs` — 두 폴더 비교 표(이미지 바이트/픽셀·텍스트·프레임·실행 정보), 차이 있으면 EXIT 1
- `e2e/png.mjs` — 의존성 없는 PNG 디코더·픽셀 비교(node zlib만. 새 패키지 설치 없음)
- `e2e/README.md` — 실행 명령, 캡처 목록, 결정성 처리, 데이터 준비
- 결과: `before/`(before-a), `before-b/`, 로그 `before.log`·`before-b.log`, 비교 `before-vs-before-b.md`(기준 0), `before-vs-before-b-t10.md`(기준 10)

## 캡처 목록 (34장, 빠진 단계 0)

01-folder-setup / 02-start / 03-start-legacy-list / 04-settings, 04a-runtime, 04b-folders, 04c-models / 05-editor, 05a-timeline, 05b-monitor, 05c-mixer, 05d-inspector / 07-seek-{05,17,20,45}s(+ -monitor, -timeline) / 08-make, 08a-taste / 09-make-lyrics(가사 넣기 단계) / 10a-inspector-lyrics-tab, 10-lyrics-editor(가사 편집 모달), 10b-inspector-screen-tab / 11-export-format, 11-export-settings / 12-separator-before, 12-separator-after(인스펙터 폭 −120px·타임라인 높이 +100px 드래그, 값 inspector 440·timeline 272).

빠진 것·한계:
- 맛보기는 패널 화면만(생성은 모델 실행이라 하지 않음). 만들기·내보내기는 모달 화면까지만, 실제 실행 없음.
- 재생 위치 캡처는 재생 후 멈춘 위치가 아니라 정지 상태에서 키보드 탐색(Home, →5초, Shift+→1초)으로 정확한 초에 맞춘 것. 재생→일시정지 위치는 `frames.json.positionAfterPause`로만 남김.
- 폴더 정하기의 [위치 바꾸기]·환경 설정의 실행 환경 [적용]·모델 받기/삭제 등 상태를 바꾸는 조작은 하지 않음.

## 데이터

- 곡 `~/Library/Application Support/thebooth/songs/20261118-a19294`(알아야겠어: 분리·음표·정렬·배경 이미지·재생 캐시 있음)와 `models/`를 `cp -cR`로 임시 HOME에 복제. 원본 미수정. 시작 화면 "이전 곡 → 열기"로 편집기 진입(프로젝트 파일 없는 작업 공간).
- 모델 실행이 필요한 단계는 없었다.
- 캡처에 이 곡의 가사·사용자 배경 사진이 들어 있다. `before*/`를 공개 레포에 올리면 안 된다.

## 관측된 문제와 대응 (사실)

- **실제 문서 폴더에 빈 폴더가 생겼다가 지웠다**: 첫 탐색 실행에서 macOS `app.getPath('documents')`가 HOME 환경변수를 따르지 않아 폴더 제안값이 `/Users/euihyeon/Documents/thebooth`였고, [이 위치로 시작]을 눌러 `~/Documents/thebooth/내보내기`(빈 폴더 2개, 21:35 생성)가 만들어졌다. 바로 `rmdir`로 지웠다(현재 없음 확인). 이후 launch.mjs는 실행 직후 main에서 `app.setPath('documents', <임시HOME>/Documents)` 후 렌더러를 다시 읽고, capture.mjs는 제안값이 임시 HOME 밖이면 누르기 전에 중단한다. (`NODE_OPTIONS=--require`로 미리 바꾸기는 먹지 않았다. 첫 로드 중 reload는 main loadURL이 ERR_ABORTED로 끊겨 창이 닫혔다 — load 뒤 reload로 해결.)
- 종료: 저장 안 한 작업 공간이라 `app.close()`가 닫기 확인에 걸려 멈췄다. 창 destroy → 15초 대기 → SIGKILL → 이 HOME으로 뜬 `thebooth serve` 남은 것 SIGTERM. 최종 실행 뒤 남은 사이드카 0개 확인.
- 정지 상태에서도 모니터 자막 영역이 프레임마다 미세하게 바뀐다(아래).

## 재현성 비교 (before vs before-b, 같은 코드 두 번)

- `node compare.mjs ../before ../before-b` (기준 0): 차이 4건 — EXIT=1
  - 07-seek-17s-monitor 170px, 07-seek-45s-monitor 62px: 모니터 자막 영역. 캡처 중에도 연속 두 장이 같아지지 않음(run.json `stable:false`, 12번 시도). 채널 차이 ≤8.
  - 07-seek-17s / 07-seek-20s 전체 화면 각 20px: 재생 위치 슬라이더 손잡이 가장자리 안티에일리어싱, 채널 차이 ≤10. 위치 텍스트는 같다.
  - 텍스트(texts.json) 차이 0, 나머지 30장 같은 바이트.
- `node compare.mjs ../before ../before-b --threshold=10`: 차이 0건 — EXIT=0
- 마스크는 쓰지 않았다. 비교는 `--threshold=10`으로 보고, 모니터 3장은 불안정 캡처로 README에 적었다.

## 프레임 통계 (처음부터 10초 재생, rAF 간격 ms)

| 항목 | before | before-b |
|---|---:|---:|
| frames | 600 | 600 |
| mean | 16.67 | 16.67 |
| p50 | 16.7 | 16.7 |
| p95 | 18.4 | 18.4 |
| p99 | 18.6 | 18.6 |
| max | 18.8 | 18.7 |
| >33ms | 0 | 0 |
| >50ms | 0 | 0 |
| 일시정지 후 위치 | 0:10.55 | 0:10.55 |

## 실행 명령과 EXIT

```sh
cd /Users/euihyeon/dev/voltron-personal/thebooth/thebooth-workflow/exec/code-quality/e2e
export PW_CORE=/private/tmp/claude-501/s/081014270797/scratchpad/pw/node_modules/playwright-core/index.mjs   # 1.60.0, 스크래치(재부팅 시 사라질 수 있음)
export APP=/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app
OUT=../before node capture.mjs        # EXIT=0 (pnpm build 포함, 약 1분 20초)
OUT=../before-b node capture.mjs      # EXIT=0
node compare.mjs ../before ../before-b                  # EXIT=1 (위 4건)
node compare.mjs ../before ../before-b --threshold=10   # EXIT=0
```

- 별도 `pnpm build`(app, 탐색 전): EXIT=0
- 탐색·시험 실행(스크래치 try1: 모달 닫기 버튼 중복 매칭으로 3단계 실패 → `.last()`로 수정, try2: EXIT=0, 빠진 단계 0)
- 임시 HOME 삭제: EXIT=0

after 캡처는 같은 명령에 `OUT=../after`, 비교는 `node compare.mjs ../before ../after --threshold=10`.
