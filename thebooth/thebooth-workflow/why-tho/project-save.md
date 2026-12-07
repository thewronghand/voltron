# .booth 저장·저장 상태·창 제목

## 음원도 없는 빈 새 프로젝트는 저장 안 됨으로 보지 않는다
- 결정: 저장한 적 없는 프로젝트는 백엔드가 dirty로 주지만, 경로·음원이 모두 없는 빈 새 프로젝트는 dirty가 아닌 것으로 본다(떠날 때 묻지 않고 창에 •도 없다). project_state가 없는 응답(이전 사이드카·테스트 데이터)은 상태를 모르므로 묻지 않는다.
- 이유: 빈 새 프로젝트는 잃을 것이 없다.
- 관련 코드: `app/src/renderer/src/features/editor/projectSave.tsx` `projectStatus`.

## 메인이 .booth를 덧붙인 이름이 이미 있으면 다시 덮어쓰기를 묻는다
- 결정: 저장 대화상자가 고른 이름에 메인이 확장자를 덧붙였고 그 파일이 이미 있으면 덮어쓰기 확인을 받는다. 고른 이름에 이미 .booth가 있었으면 다시 묻지 않는다.
- 이유: 대화상자의 덮어쓰기 확인은 원래 이름에만 걸렸다.
- 관련 코드: `app/src/main/projectFile.ts` `needsOverwriteConfirm`, `ensureBoothExtension`.

## 곡을 불러오기 전·실패·언마운트 때 저장 상태는 null이다
- 결정: 편집기가 곡을 불러오기 전, 불러오지 못했을 때, 언마운트 때는 프로젝트 창 상태를 null로 알린다.
- 이유: 이전 프로젝트 상태(제목·•·닫기 가로채기)가 창에 남지 않게.
- 관련 코드: `app/src/renderer/src/features/editor/EditorContainer.tsx`.

## 저장 경로의 폴더를 알 수 없으면 빈 문자열을 돌려준다
- 결정: 경로에서 폴더를 자를 때 루트에 있으면 루트 자체(/, C:\)를, 구분자가 없으면 ''를 돌려준다.
- 이유: 잘라 낸 ''·'C:'는 상대 경로라 쓰기 확인이 거부한다. 저장 대화상자는 항상 절대 경로를 준다.
- 관련 코드: `projectSave.tsx` `projectFolderOf`.

## 창 제목은 메인이 프로젝트 상태로 정한다
- 결정: 창 제목은 "<파일 이름> • - thebooth"(저장 안 됨이면 •), 열린 프로젝트가 없으면 "thebooth"이고 메인이 정한다. 문서 `<title>` 변경은 막는다.
- 이유: index.html의 `<title>`이 덮어쓰지 않게.
- 관련 코드: `app/src/main/projectFile.ts` `windowTitle`, `app/src/main/index.ts` `createWindow`(page-title-updated).
