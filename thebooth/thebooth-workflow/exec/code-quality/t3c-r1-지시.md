공통 지시: 같은 폴더의 t3-지시-공통.md 를 먼저 읽고 전부 따른다. hooks/의 기존 래퍼를 재사용한다(t3a-r1-last.md 참고).

## T3c 대상 (재생 계열, 성능 민감)

- src/renderer/src/features/editor/useMixer.ts
- src/renderer/src/features/editor/Monitor.tsx
- src/renderer/src/features/editor/Timeline.tsx
- src/renderer/src/features/editor/TastePanel.tsx
- src/renderer/src/features/editor/SeekBar.tsx
- src/renderer/src/features/editor/PanelSeparator.tsx
- src/renderer/src/features/songs/LyricsEditor.tsx
- 그 밖에 아직 hooks/ 밖에 남은 effect가 있으면 전부(`node scripts/quality-baseline.mjs --detail`로 확인).

재생 루프(rAF·오디오 엔진 구독)는 구독 수·렌더 횟수가 늘지 않게 한다. 바꾼 재생 경로는 보고에 따로 모아 적는다.

보고 파일: /Users/euihyeon/dev/voltron-personal/thebooth/thebooth-workflow/exec/code-quality/t3c-r1-last.md
