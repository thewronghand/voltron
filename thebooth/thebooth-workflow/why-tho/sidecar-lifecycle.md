# 사이드카 종료·정리, 설치 관찰

## 강제 종료에도 실패하면 실패 상태를 남기되 다음 재시작은 허용한다
- 결정: 사이드카 프로세스 트리 강제 종료까지 실패하면 실패 상태를 남기고, 다음 재시작은 막지 않는다.
- 이유: 정리가 실패한 이전 프로세스도 앱 종료로 stdin이 닫히면 EOF 감시가 종료를 요청한다.
- 관련 코드: `app/src/main/sidecar.ts` `SidecarManager`(stop·restart), 사이드카의 stdin EOF 감시.

## 설치 진행 관찰 실패는 설치 실패로 보지 않는다
- 결정: 실행 환경 구성 중 볼륨 표본 관찰이 실패하면 진행이 없던 것으로 치고 설치는 그대로 둔다.
- 이유: 관찰 실패는 설치 실패가 아니다. 정지 안내는 참고용이다(`planning/01-알려진-한계.md` 6번).
- 관련 코드: `app/src/main/runtimeProgress.ts` `RuntimeStallDetector`.

## 프로세스 트리 종료는 macOS·Windows만 다룬다
- 결정: 사이드카 프로세스 트리 종료 명령은 macOS와 Windows만 만든다.
- 이유: 지원 대상 운영체제가 macOS·Windows다.
- 관련 코드: `app/src/main/sidecarUtils.ts` `treeKillCommand`, `app/src/main/processTree.ts`.
