# 판정 중 끌어다 놓은 음원 처리

## 판정이 끝나 시작 화면이 풀리면 보관한 음원으로 새 프로젝트를 만든다
- 결정: 폴더 단계 판정 중(또는 폴더 정하기 중) 끌어다 놓은 음원은 보관했다가, 판정이 끝나(폴더를 정한 뒤 포함) 시작 화면이 풀리면 그 음원으로 새 프로젝트를 만든다. 안내 문구는 열 파일과 나눈다.
- 이유: 열 파일이 아니라 새 프로젝트를 만들 음원이다.
- 관련 코드: `app/src/renderer/src/features/shell/waitingFiles.ts` `WaitingFiles`(`source`), `app/src/renderer/src/features/shell/useFileDrop.ts` `useFileDrop`, `app/src/renderer/src/features/shell/notices.ts` `droppedSourceNotice`.

## 편집기가 열리면 보관한 음원은 버리고 한 줄로 알린다
- 결정: 어떤 경로로든(보관한 .booth 열기 포함) 편집기가 열리면 보관한 음원을 버리고 알린다. 보관한 음원으로 만들 때(nextSource)는 편집기를 열기 전에 비우므로 알리지 않는다.
- 이유: 나중에 시작 화면으로 돌아왔을 때 예고 없이 만들어지지 않게.
- 관련 코드: `waitingFiles.ts` `WaitingFiles`(`source`), `useProjectOpening.ts` `openEditor`.

## 열 파일과 함께 보관했으면 열기를 꺼내는 순간 음원을 버린다
- 결정: 열기 대기열에서 열기를 꺼내는 지금 함께 보관한 음원을 버린다(안내 문구대로).
- 이유: 열기가 실패·취소돼도 그 음원으로 몰래 만들지 않고, 열기 실패 오류도 지우지 않게.
- 관련 코드: `app/src/renderer/src/features/shell/useProjectOpening.ts` `drain`.
