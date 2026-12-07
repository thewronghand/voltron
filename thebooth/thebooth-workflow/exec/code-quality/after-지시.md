역할: 측정 실행자. 하위 에이전트를 띄우지 않는다. 코드·테스트를 고치지 않는다. 커밋하지 않는다. 관측 사실과 EXIT만 보고한다.

## 목적
code-quality 브랜치(thebooth-code chore/code-quality, HEAD d569bfe)의 화면·재생 프레임이 리팩터링 전(before, main 4eaace9 기준 캡처)과 같은지 확인한다.

## 실행
e2e/README.md를 먼저 읽는다. 그대로 실행한다:
```
cd /Users/euihyeon/dev/voltron-personal/thebooth/thebooth-workflow/exec/code-quality/e2e
export PW_CORE=/private/tmp/claude-501/s/081014270797/scratchpad/pw/node_modules/playwright-core/index.mjs
export APP=/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app
OUT=../after node capture.mjs; echo "EXIT=$?"
node compare.mjs ../before ../after --threshold=10 > ../before-vs-after-t10.md; echo "EXIT=$?"
node compare.mjs ../before ../after > ../before-vs-after.md; echo "EXIT=$?"
```
- PW_CORE 경로가 없으면 멈추고 보고한다(새로 설치·다운로드하지 않는다).
- 캡처는 임시 HOME을 쓴다. 실제 `~/Documents/thebooth`나 `~/Library/Application Support/thebooth`에 새 폴더·파일이 생기면 안 된다. 실행 전후로 두 위치의 목록(ls -la)을 떠서 비교해 보고한다.
- Electron 창이 화면에 잠깐 뜬다(약 3분). 다른 앱·창은 건드리지 않는다.
- 캡처가 EXIT=2(빠진 단계)면 run.json의 missing을 보고하고 한 번만 다시 시도한다.

## 분석
- threshold=10 비교에서 차이가 난 캡처마다: 어느 영역·몇 픽셀인지, before/after 이미지를 직접 열어 무엇이 달라 보이는지, texts.json 차이, 그리고 아래 "알려진 의도적 변화" 중 어느 것으로 설명되는지(설명 안 되면 "설명 안 됨"으로).
- frames.json: 재생 중 rAF 간격 통계(평균·p95·최대·긴 프레임 수) before/after 표. positionAfterPause는 참고값.
- 알려진 의도적 변화(최종 결과는 같다고 판단된 것):
  - 타임라인: 재생 따라가기·탐색 바 이동·블록 선택 시 구간 이동이 다음 프레임/setTimeout 0이 아니라 같은 렌더에서 일어남(옛 구간이 한 프레임 보이던 것 사라짐). 선택 블록이 있는 채 열면 첫 렌더부터 그 구간.
  - 그 밖의 effect 제거로 인한 1커밋(약 1프레임) 시점 이동들 — 정지 화면 캡처에는 보통 드러나지 않음.
  - 주석 삭제·이름 변경은 화면 영향 없음.
- 결과 보고: /Users/euihyeon/dev/voltron-personal/thebooth/thebooth-workflow/exec/code-quality/after-last.md. 마지막 답변에 요약(EXIT들, 차이 건수와 설명, 프레임 표, 실제 사용자 폴더 변화 여부).
