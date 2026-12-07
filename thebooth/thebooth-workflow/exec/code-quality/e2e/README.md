# 동작 동일성 캡처 (code-quality T0)

리팩터링 전(before)과 후(after)의 화면·영역 텍스트·재생 프레임 간격을 같은 스크립트로 떠서 비교한다.

## 파일

- `launch.mjs` — 임시 HOME 준비(곡·모델 APFS 복제) + 빌드 렌더러 로컬 서빙 + 개발 모드 Electron 실행
- `capture.mjs` — 캡처 순서 전체. 결과: `*.png`, `texts.json`(영역별 innerText), `frames.json`(재생 중 rAF 간격), `run.json`(커밋·src 변경 여부·캡처 안정성·빠진 단계·콘솔 에러)
- `compare.mjs` — 두 결과 폴더 비교 표(이미지 바이트/픽셀 차이, 텍스트 차이, 프레임 통계)
- `png.mjs` — 의존성 없는 PNG 디코더·픽셀 비교(zlib만 사용, 새 패키지 설치 없음)

## 실행

```sh
cd /Users/euihyeon/dev/voltron-personal/thebooth/thebooth-workflow/exec/code-quality/e2e
export PW_CORE=<playwright-core 1.60의 index.mjs>   # 예: 스크래치에 설치해 둔 .../pw/node_modules/playwright-core/index.mjs
export APP=/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app
OUT=../after node capture.mjs; echo "EXIT=$?"        # pnpm build 후 캡처(BUILD=0이면 빌드 생략), 약 3분
node compare.mjs ../before ../after; echo "EXIT=$?"  # 0 = 차이 없음, 1 = 차이 있음
node compare.mjs ../before ../after --threshold=10    # 채널 차이 10 이하는 같은 픽셀로 봄(아래 알려진 흔들림)
```

- `capture.mjs` 종료 코드: 0 = 모든 단계 캡처, 2 = 빠진 단계 있음(`run.json`의 `missing`).
- 옵션: `PLAY_SECONDS`(프레임 측정 재생 시간, 기본 10), `SONG_ID`(기본 `20261118-a19294`), `RENDERER_PORT`(기본 47321).
- 창은 화면에 뜬다(백그라운드 창은 캡처가 갱신되지 않는다 — 기획 문서). 소리는 `--mute-audio`로 끈다.

## 캡처 목록 (순서 고정)

| 파일 | 화면 |
|---|---|
| 01-folder-setup | 첫 실행 저장 폴더 정하기 |
| 02-start | 시작 화면(이전 곡 옮기기 안내) |
| 03-start-legacy-list | [나중에] 뒤 이전 곡 목록 |
| 04-settings, 04a-runtime, 04b-folders, 04c-models | 환경 설정 모달 전체·실행 환경·폴더·모델 섹션 |
| 05-editor, 05a-timeline, 05b-monitor, 05c-mixer, 05d-inspector | 곡을 연 편집기 전체·타임라인·모니터·믹서·인스펙터(블록 탭) |
| (frames.json) | 처음부터 10초 재생 중 rAF 간격, 일시 정지 뒤 위치 |
| 07-seek-{05,17,20,45}s (+ -monitor, -timeline) | 정지 상태에서 재생 위치 슬라이더로 탐색(Home, →=5초, Shift+→=1초). 17·20초는 자막이 보이는 위치 |
| 08-make, 08a-taste | 다시 만들기(음원 처리) 모달, 맛보기 패널 |
| 09-make-lyrics | 다시 만들기 [다음] → 가사 넣기 단계 |
| 10a-inspector-lyrics-tab, 10-lyrics-editor, 10b-inspector-screen-tab | 인스펙터 가사 탭, 가사 편집 모달(LyricsEditor), 화면 탭 |
| 11-export-format, 11-export-settings | 내보내기 모달 형식·설정 단계 |
| 12-separator-before, 12-separator-after | 인스펙터 폭(−120px)·타임라인 높이(위로 100px) 드래그 전후. 값은 `texts.json`의 `12-separator-after.separators` |

`texts.json` 영역: 편집기 단계는 header·monitor·controls·mixer·inspector·timeline, 모달 단계는 dialog.

## 결정성 처리 (가린 곳·고정한 것)

- **가린(mask) 영역 없음.** 대신 아래로 고정했다.
- 매 캡처는 Playwright `animations: 'disabled'`(CSS 애니메이션·트랜지션 정지)·`caret: 'hide'`로 찍고, **연속 두 장이 같은 바이트가 될 때까지 최대 12번(400ms 간격) 다시 찍는다**. 12번 안에 안 맞으면 `run.json` `shots.<이름>.stable=false`와 마지막 두 장 차이(`lastDiff`)를 남긴다.
  - 알려진 불안정 1: `07-seek-17s/20s/45s-monitor` — 정지 상태에서도 모니터 자막 영역이 프레임마다 60~1200픽셀 미세하게 바뀐다(자막 렌더러가 계속 다시 그림). 실행 간 최종 캡처 차이는 채널 차이 8 이하였다.
  - 알려진 흔들림 2: `07-seek-17s/20s` 전체 화면 — 재생 위치 슬라이더 손잡이 가장자리 20픽셀(안티에일리어싱, 채널 차이 ≤10). 위치 텍스트는 같다.
  - 그래서 판정은 `--threshold=10`으로 본다(before-a/before-b 재현성 확인: 기준 0에서 4건, 기준 10에서 0건).
- 재생 위치는 재생 후 멈춘 위치를 쓰지 않고, 정지 상태에서 키보드로 정확한 초로 탐색한다. 재생 측정 뒤 위치(`positionAfterPause`)는 참고값(재생 시간에 따라 수십 ms 흔들릴 수 있다).
- 창 크기 1280×860 콘텐츠, `--force-device-scale-factor=1`, `--force-color-profile=srgb`, `TZ=Asia/Seoul`, 렌더러 포트 고정(출처별 저장소가 갈리지 않게), 마우스는 캡처 전 (5,5)로 치운다(호버 표시 방지).
- 임시 HOME 경로를 `$TMPDIR/booth-quality-home`로 고정(화면에 보이는 폴더 경로가 같게). 실행마다 지우고 새로 만든다.

## 데이터 준비

- 곡: `~/Library/Application Support/thebooth/songs/20261118-a19294`(분리·음표·정렬·배경 이미지·재생 캐시 있음)를 `cp -cR`(APFS 복제, 원본과 블록만 공유하고 쓰기는 분리)로 임시 HOME에 넣는다. 원본은 수정하지 않는다. 시작 화면의 "이전 곡"으로 열린다(프로젝트 파일 없는 작업 공간).
- 모델: 같은 방식으로 `models/` 전체를 복제한다(만들기 모달의 [다음]이 모델 설치 상태를 요구, 환경 설정 모델 섹션 표시). 모델을 받거나 지우는 조작은 하지 않는다.
- Electron 데이터·설정·최근 목록은 비어 있는 첫 실행 상태로 시작한다. 사이드카는 개발 모드(`uv run thebooth serve`, 레포 `.venv`)로 뜬다.
- macOS `app.getPath('documents')`는 HOME 환경변수를 따르지 않아 실제 `~/Documents`를 가리킨다. 실행 직후 main에서 임시 HOME의 `Documents`로 바꾸고 렌더러를 다시 읽는다. 폴더 제안값이 임시 HOME 밖이면 [이 위치로 시작]을 누르지 않고 중단한다.
- 종료: 저장 안 한 작업 공간이라 닫기 확인이 창 닫기를 막으므로 창을 destroy 후 종료하고, 남은 사이드카(이 HOME으로 띄운 `thebooth serve`)는 정리한다.
- 캡처에는 이 곡의 가사·배경 사진이 들어간다(사용자 데이터). 결과 폴더를 공개 레포에 올리지 않는다.
