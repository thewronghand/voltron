공통 지시: 같은 폴더의 t3-지시-공통.md 를 먼저 읽고 전부 따른다.

## T3a 대상

- 래퍼 훅: `src/renderer/src/hooks/` 에 필요한 범용 래퍼를 만든다. 이후 T3b(App·EditorContainer·EditorScreen·MakeModal)와 T3c(useMixer·Monitor·Timeline·TastePanel·SeekBar·PanelSeparator·LyricsEditor)에서도 쓰일 것이니, 그 파일들의 effect도 **읽기만 해서** 어떤 래퍼가 반복적으로 필요한지 보고 정한다(그 파일들은 수정하지 않는다).
- 수정 대상 파일(이 밖의 effect는 다음 태스크):
  - src/renderer/src/components/ (runningCloseToast.ts, useConfirm.tsx, useChoice.tsx)
  - src/renderer/src/lib/ (modelsContext.tsx, sidecarContext.tsx, runtimeContext.tsx)
  - src/renderer/src/hooks/ (useJob.ts, useJobs.ts, useProjectCommands.ts — 래퍼로 정돈하거나 그대로 두는 판단)
  - src/renderer/src/features/prepare/ (useModelInstalls.tsx, ModelRow.tsx, RuntimePanel.tsx)
  - src/renderer/src/features/start/ (StartScreen.tsx, LegacySongs.tsx, FolderSettings.tsx)
  - src/renderer/src/features/songs/ (useSongController.ts, ExportModal.tsx, SongJobProgress.tsx)
  - src/renderer/src/features/editor/projectSave.tsx

보고 파일: /Users/euihyeon/dev/voltron-personal/thebooth/thebooth-workflow/exec/code-quality/t3a-r1-last.md (만든 래퍼 목록과 각각의 시그니처·쓰임 예정 위치 포함)

## 추가: 테스트 하네스

`tests/hookHarness.ts`는 렌더 중 setState를 실제 React처럼 처리하지 않는다(렌더를 다시 시작하지 않고 이전 값으로 렌더를 끝낸 뒤 그 렌더의 effect까지 실행). 이번 리팩터링은 "렌더 중 이전 값 비교 후 set" 패턴을 쓰므로, 하네스를 React 의미론(렌더 중 set이면 그 렌더를 버리고 즉시 다시 렌더, effect는 최종 렌더 것만)에 맞게 고치거나, 하네스를 react-dom/test 렌더러 기반으로 바꾼다. 어느 쪽이든 기존 테스트 단언은 약화하지 않는다. 바꾼 뒤 전체 테스트가 통과하는지, 실패하면 그것이 하네스 차이 때문인지 실제 버그인지 건별로 보고.
