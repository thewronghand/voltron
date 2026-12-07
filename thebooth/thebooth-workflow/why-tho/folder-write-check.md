# 폴더 쓰기 확인 (메인·사이드카)

## 폴더를 고를 때마다 메인과 사이드카 양쪽으로 시험 파일을 쓴다
- 결정: 프로젝트·내보내기·저장 폴더를 고를 때마다 메인 프로세스(앱 실행 파일)와 사이드카(python) 양쪽으로 시험 파일을 쓰고 지운다. 하나라도 안 되면 그 자리에 안내를 보이고 값을 바꾸지 않는다. Windows 권한 차단이면 허용할 실행 파일 두 개를 안내한다.
- 이유: Windows 랜섬웨어 방지(제어된 폴더 액세스)는 허용 안 된 프로그램이 문서 같은 보호 폴더에 쓰는 것을 막는다. 메인(앱 실행 파일)과 사이드카(python)는 허용 목록에 넣을 두 실행 파일이다.
- 관련 코드: `app/src/renderer/src/lib/folderCheck.ts`, `app/src/main/writeProbe.ts` `probeFolder`, 사이드카 `/fs/probe`(`src/thebooth/write_access.py` `probe`).

## 폴더 만들기는 제안한 기본 폴더에만 한다
- 결정: 쓰기 확인·옮기기 직전 폴더 준비에서 없으면 만드는 것은 제안한 기본 폴더(문서/thebooth 등)뿐이다. 사용자가 고른 폴더는 있는지만 확인한다.
- 이유: 렌더러가 넘긴 임의 경로에 폴더를 만들지 않게.
- 관련 코드: `app/src/main/index.ts` `registerIpc`(폴더 확인·옮기기 폴더 준비 IPC), `writeProbe.ts` `probeFolder`.

## 실패는 예외 대신 분류한 결과로 돌려준다
- 결정: 폴더 없음·만들기 실패(쓰기 차단 포함)는 `{ ok: false, kind, message }`로 돌려준다. 절대 경로가 아닌 값만 예외로 거부한다.
- 이유: ipcMain.handle 오류는 메시지 문자열만 건너가 렌더러가 코드를 알 수 없다.
- 관련 코드: `app/src/shared/writeAccess.ts` `PrepareFolderResult`·`FolderCheck`, `app/src/main/index.ts`.

## 폴더 만들기 실패는 가장 가까운 있는 상위 폴더로 판정한다
- 결정: mkdir(recursive) 실패는 만들려던 폴더가 아니라 가장 가까운 있는 상위 폴더를 기준으로 분류한다.
- 이유: Windows 랜섬웨어 방지가 문서\thebooth 만들기를 ENOENT로 막는 경우를 폴더 없음(missing)이 아닌 차단으로 보기 위해서다.
- 관련 코드: `app/src/main/writeProbe.ts` `nearestExistingFolder`, `classifyCreateFailure`.

## 시험 파일 지우기만 실패하면 통과시킨다
- 결정: 시험 파일 쓰기가 됐으면 지우기 실패는 몇 번 다시 지워 보고, 끝내 실패하면 기록만 남기고 통과시킨다. 사이드카도 같은 판정이다.
- 이유: 쓰기는 됐으니 폴더는 쓸 수 있다. 백신·색인이 파일을 잠깐 붙잡는 경우가 있다.
- 관련 코드: `app/src/main/writeProbe.ts` `removeProbeFile`, `src/thebooth/write_access.py` `probe`.

## 메인과 사이드카는 같은 차단 코드·문구·기록 파일을 쓴다
- 결정: 차단 코드(`write_blocked`), 안내 문구, 폴더 없음 문구, 쓰기 실패 기록 파일(Logs/write-failures.log)을 메인과 사이드카가 같게 둔다.
- 이유: 쓰기 실패 안내는 기록 파일 위치를 하나만 보인다(메인·사이드카가 같이 쓴다). 차단 안내도 어느 쪽에서 막혔는지와 상관없이 같은 분류·문구를 쓴다.
- 관련 코드: `app/src/shared/writeAccess.ts`, `app/src/main/dataPaths.ts` `writeFailureLogPath`, `src/thebooth/write_access.py`, `src/thebooth/paths.py` `log_dir`. 일치는 `app/tests/sidecarParity.integration.test.ts`가 지킨다.
