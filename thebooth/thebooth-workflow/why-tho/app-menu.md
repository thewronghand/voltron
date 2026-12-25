# 앱 메뉴

## Cmd/Ctrl+W는 창 닫기가 아니라 '프로젝트 닫기'다
- 결정: 파일 메뉴의 닫기(Cmd/Ctrl+W)는 렌더러에 'close' 명령을 보낸다. 열린 프로젝트가 있으면 (떠나기 확인 후) 시작 화면으로, 없으면 렌더러가 창을 닫는다.
- 이유: appMenu.ts 주석에는 이 결정의 이유가 직접 적혀 있지 않다(열린 프로젝트가 없을 때 창을 닫을지는 렌더러가 정한다는 설명만 있다). 관련 사실로 leaveGuards.ts 주석에 "창이 하나라 앱이 끝나고 작업도 중단된다"가 있었다.
- 관련 코드: `app/src/main/appMenu.ts` `appMenuTemplate`, `app/src/shared/ipc.ts` `ProjectMenuCommand`, `app/src/renderer/src/features/shell/useMenuCommands.ts`의 'close' 명령 처리.

## role 메뉴는 한국어 라벨을 직접 붙이고, appMenu·windowMenu는 직접 구성한다
- 결정: 편집·보기·창 메뉴는 Electron role을 쓰되 label을 한국어로 붙인다(동작·단축키는 role 그대로). macOS 앱 메뉴와 창 메뉴는 role('appMenu'·'windowMenu')을 쓰지 않고 직접 구성한다.
- 이유: role 기본 라벨과 appMenu의 submenu는 영어다. 기본 windowMenu는 Windows에서 Ctrl+W 창 닫기를 넣어 파일 > 닫기와 겹친다.
- 관련 코드: `app/src/main/appMenu.ts` `appMenuTemplate`, `app/tests/projectFile.test.ts` 메뉴 테스트.

## 배포 빌드의 보기 메뉴에는 새로고침이 없다
- 결정: 배포 빌드(packaged)는 확대·축소·전체 화면만 둔다. 새로고침은 개발 빌드에만 둔다.
- 이유: 새로고침은 저장 안 된 편집 상태를 경고 없이 날린다.
- 관련 코드: `app/src/main/appMenu.ts` `appMenuTemplate`.
