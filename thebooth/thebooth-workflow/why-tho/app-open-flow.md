# 열기·새로 만들기·편집기 열기

## 열거나 만들 때마다 편집기를 다시 마운트한다
- 결정: 열기·새로 만들기마다 `nonce`를 올려 EditorContainer를 항상 다시 마운트한다.
- 이유: 같은 곡 id를 다시 열어(use_file 등) 작업 공간이 파일 내용으로 바뀌었어도 옛 화면 상태가 남아 저장·PATCH로 되돌린 내용을 덮어쓰지 않게.
- 관련 코드: `app/src/renderer/src/features/shell/useEditorSession.ts` `nonce`·`editorKey`, `app/src/renderer/src/features/shell/useProjectOpening.ts` `openEditor`.

## 열기 대화상자는 파일을 고른 뒤에 떠나기를 묻는다
- 결정: 편집기에서 열기를 누르면 대화상자를 먼저 띄우고, 파일을 고른 뒤 떠나기 확인을 거친다. 고른 파일은 최신 `requestOpen`(대기열 규칙)으로 넘긴다.
- 이유: 대화상자를 취소하면 편집기를 그대로 둔다. 대화상자가 떠 있는 동안 다른 열기가 시작됐을 수 있다.
- 관련 코드: `app/src/renderer/src/features/shell/useProjectOpening.ts` `openDialog`, `latest`(`requestOpen`).

## 끌어다 놓은 음원의 새 프로젝트는 시작 화면에서만 만든다
- 결정: 편집기가 열려 있으면 시작 화면으로 돌아올 때까지 둔다.
- 이유: 떠나기 확인 없이 편집기를 바꾸지 않도록.
- 관련 코드: `app/src/renderer/src/features/shell/useFileDrop.ts` `useFileDrop`, `app/src/renderer/src/features/shell/waitingFiles.ts` `WaitingFiles`(`source`).

## 처리 엔진이 없으면 떠나기 확인 전에 안내하고 멈춘다
- 결정: 새로 만들기에서 처리 엔진이 없으면 떠나기 확인을 거치기 전에 안내한다.
- 이유: 확인하고 나서 만들지 못하는 일이 없게.
- 관련 코드: `app/src/renderer/src/features/shell/useMenuCommands.ts` `startNew`.

## 환경 설정 모달이 떠 있는 동안 편집기를 숨긴다
- 결정: 환경 설정 모달이 열리면 편집기(전체 화면)를 숨기고, 닫으면 그대로 돌아온다.
- 이유: 만들기·내보내기 모달 위에 겹치지 않게.
- 관련 코드: `App.tsx`의 편집기 렌더링(`settingsOpen`).

## 렌더러는 구독을 건 뒤에 준비 신호를 보낸다
- 결정: 메인은 렌더러가 준비되기 전에 들어온 열기 요청(시작 인자·macOS open-file)을 보관한다. 렌더러는 파일 메뉴·닫기 요청·외부 열기 요청 구독을 건 뒤 준비 신호를 보내 보관된 요청을 받는다. 렌더러가 다시 읽히는 중이면 메인은 준비 신호를 다시 기다린다.
- 이유: 그 전에 들어온 열기 요청(시작 인자·Finder)을 받는다.
- 관련 코드: `app/src/main/projectFile.ts` `OpenRequestQueue`, `app/src/renderer/src/hooks/useProjectCommands.ts` `useProjectCommands`.
