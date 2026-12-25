# 앱 설정 파일과 기본 폴더

## 설정은 임시 파일에 쓴 뒤 바꿔 끼운다
- 결정: 앱 설정(userData/settings.json)은 임시 파일에 쓰고 rename으로 교체한다.
- 이유: 쓰다 끊겨도 이전 설정이 남게.
- 관련 코드: `app/src/main/appSettings.ts` `writeFolderSettings`.

## 설정 읽기-합치기-쓰기를 한 줄로 세운다
- 결정: 폴더 설정 변경은 직렬로 처리한다.
- 이유: 동시에 바꿔도 서로 덮어쓰지 않게.
- 관련 코드: `app/src/main/projectFolders.ts` `ProjectFolders.update`.

## 내보내기 기본 폴더는 문서/thebooth/내보내기다
- 결정: 프로젝트 폴더 제안값은 문서/thebooth, 내보내기 폴더 제안값은 그 하위 폴더 문서/thebooth/내보내기다.
- 이유: 내보낸 파일이 .booth와 섞이지 않게.
- 관련 코드: `app/src/main/projectFolders.ts` `ProjectFolders.projectHome`, `ProjectFolders.exportHome`.
