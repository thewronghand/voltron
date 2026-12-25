# 시작 화면 폴더 정하기 단계 판정 (FolderGate)

프로젝트·내보내기 폴더를 아직 정하지 않았으면(첫 실행·기존 사용자 한 번) 시작 화면 대신 폴더 정하기 단계(FolderSetup)를 보인다.

## 시작 화면이 알리기 전은 'loading'으로 본다
- 결정: 시작 화면이 폴더 단계를 알리기 전(처음 마운트·다시 돌아옴)과 설정을 읽는 중은 'loading'이다. 'loading' 동안 열기 요청·열기 대화상자 결과·끌어다 놓은 파일은 보관했다가 판정이 끝나면 처리한다.
- 이유: 첫 실행을 .booth 더블클릭으로 하면 보관된 열기 요청이 판정 전에 풀려 폴더 정하기를 건너뛰고 열린다. 부모·자식 effect 순서와 상관없이 판정 전에 풀리지 않게 한다.
- 관련 코드: `app/src/renderer/src/features/shell/useFolderGate.ts` `folderGateOf`, `app/src/renderer/src/features/shell/useProjectOpening.ts` `changeFolderGate`, `app/src/renderer/src/features/start/StartScreen.tsx` `gateOf`.

## 설정을 읽지 못하면(시간 초과 포함) 막지 않는다
- 결정: 폴더 설정 읽기에 시간 제한을 두고, 넘기거나 읽지 못하면(null) 막지 않고 시작 화면을 보인다.
- 이유: 판정 중 막힘이 끝나지 않는 일이 없게.
- 관련 코드: `StartScreen.tsx` `FOLDER_SETTINGS_TIMEOUT_MS`, `gateOf`.

## 처리 엔진은 있는데 시작 화면이 안 보이면 'loading'이다
- 결정: 편집기가 열려 있거나 처리 엔진이 없으면 막지 않는다(처리 엔진이 없을 때는 기존 열기 대기열이 보관한다). 처리 엔진은 있는데 시작 화면이 안 보이면(실행 환경이 아직 ready가 아닌 틈 등) 'loading'이다.
- 이유: 열기·새로 만들기를 숨은 편집기로 실행하지 않게. 시작 화면이 보이면 StartScreen이 마운트되며 다시 읽으므로 'loading'에 계속 갇히지 않는다(끝내 안 보이면 열 화면도 없다).
- 관련 코드: `app/src/renderer/src/features/shell/useFolderGate.ts` `folderGateOf`, `StartScreen` 언마운트 시 'loading' 알림.

## 'loading' 안내는 기다릴 시간에 따라 나눈다
- 결정: 시작 화면에서 설정을 읽는 중이면 안내 없이 기다리고, 실행 환경 준비 전이면 한 줄로 알린다(`RUNTIME_PENDING_OPEN`·`RUNTIME_PENDING_NEW`). 같은 파일을 다시 보관할 때는 다시 알리지 않는다.
- 이유: 설정 읽기는 보통 아주 짧고, 실행 환경 준비는 오래 걸릴 수 있다.
- 관련 코드: `app/src/renderer/src/features/shell/useProjectOpening.ts` `requestOpen`, `app/src/renderer/src/features/shell/useMenuCommands.ts` `startNew`.

## 'loading' 중 메뉴 새로 만들기는 보관하지 않는다
- 결정: 'loading'이면 새로 만들기를 하지 않고 보관하지도 않는다.
- 이유: 잃을 입력이 없다.
- 관련 코드: `app/src/renderer/src/features/shell/useMenuCommands.ts` `startNew`.

## 'setup' 동안 환경 설정은 막는다
- 결정: FolderSetup이 보이는 동안 톱니바퀴를 숨기고 새로 만들기·열기·끌어다 놓기·환경 설정은 안내만 한다. 열기 요청은 보관하고 폴더를 정한 뒤 연다.
- 이유: 환경 설정에서 폴더를 바꿔도 FolderSetup의 제안값이 남아 [이 위치로 시작]이 덮어쓰는 일을 막는다.
- 관련 코드: `App.tsx`, `app/src/renderer/src/features/start/FolderSettings.tsx` `FolderSetup`.

## 판정 결과가 폴더 정하기면 보관한 것이 있을 때 한 번 알린다
- 결정: 판정 중에 보관한 열기·음원이 있고 결과가 'setup'이면 한 번 알린다.
- 이유: 판정 중에는 조용히 보관만 했다.
- 관련 코드: `app/src/renderer/src/features/shell/useProjectOpening.ts` `changeFolderGate`.
