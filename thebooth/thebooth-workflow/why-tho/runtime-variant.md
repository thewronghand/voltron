# 실행 환경 선택·재구성

## [다시 시도]에서도 실행 환경을 바꿀 수 있다
- 결정: 실행 환경 구성이 실패·취소되면 실행 환경 준비 화면의 [다시 시도]에서 실행 환경(Windows: NVIDIA GPU·CPU)을 다시 고를 수 있다. 고르면 그 값으로 기록하고 구성한다. 선택지가 둘 이상일 때만 보인다.
- 이유: 환경 설정에서 고른 값이 실패해도 같은 선택만 반복하며 갇히지 않게.
- 관련 코드: `app/src/main/engine.ts` `Engine.retry`(runtime 다시 시도), `app/src/renderer/src/features/prepare/RuntimePanel.tsx`.

## 고르기 전 안내는 중립 문구로 둔다
- 결정: [다시 시도]의 실행 환경을 사용자가 고르기 전에는 특정 값을 가리키지 않는다.
- 이유: 기록된 선택이 있으면 그 값을, 없으면 자동 판정을 쓴다.
- 관련 코드: `RuntimePanel.tsx`.

## 이미 준비됐으면 지금 상태를 다시 보낸다
- 결정: 다시 시도 요청이 왔는데 이미 ready면 구성하지 않고 지금 상태만 다시 보낸다.
- 이유: 렌더러가 상태 읽기(runtime:get)에 실패해 'failed'로 멈춰 있어도 회복하게.
- 관련 코드: `app/src/main/engine.ts` `Engine.retry`.

## 재구성 요청은 동기로 잠근다
- 결정: 재구성 요청을 받으면 작업 확인(최대 5초) 전에 동기로 잠근다. 이미 진행 중이면 'in-progress'로 거부한다.
- 이유: 작업 확인 동안 두 번째 요청이 들어와 이전 처리 엔진이 멈추기 전에 재구성을 시작하지 않도록.
- 관련 코드: `app/src/main/engine.ts` `Engine.reconfigure`(runtime:reconfigure).

## 선택은 처리 엔진을 멈춘 뒤에만 넘긴다
- 결정: 고른 실행 환경은 처리 엔진 멈추기에 성공한 뒤 구성 직전에만 RuntimeManager에 넘긴다. 멈추기에 실패하면 이전 처리 엔진을 되돌리고 오류를 낸다.
- 이유: 멈추기에 실패하면 고른 값이 다음 구성에 남지 않는다.
- 관련 코드: `app/src/main/engine.ts` `rebuildWithSidecarStopped`(beforeStart), `RuntimeManager.chooseVariant`.

## 거부 이유는 구조화해서 돌려준다
- 결정: 재구성 거부는 'busy'(작업 있음)·'jobs-unknown'(작업을 확인하지 못함)·'in-progress'로 돌려준다. 작업 확인 자체가 실패하면 'jobs-unknown'으로 거부한다.
- 이유: 렌더러가 오류 문구를 문자열로 비교하지 않도록. 확인하지 못했으면 안전한 쪽(거부)으로.
- 관련 코드: `app/src/shared/ipc.ts` `RuntimeReconfigureRefusal`, `app/src/main/sidecarJobs.ts` `activeJobsRefusal`, `app/src/renderer/src/features/prepare/RuntimeSetting.tsx` `RUNTIME_REFUSALS`.

## 앱이 종료 중이면 재구성 요청에 ok:true로 답한다
- 결정: 종료 중에 온 재구성 요청은 아무것도 하지 않고 ok:true(거부하지 않음)로 돌려준다.
- 이유: 창이 닫히는 중이라 렌더러가 보일 안내가 없다.
- 관련 코드: `app/src/main/engine.ts` `Engine.reconfigure`, `app/src/shared/ipc.ts` `RuntimeReconfigureResult`.

## 편집기에 프로젝트가 열려 있으면 [적용]을 막는다
- 결정: 열린 프로젝트가 있으면 환경 설정의 실행 환경 [적용]을 막고 안내만 보인다.
- 이유: 처리 엔진이 다시 시작되면 편집 중인 상태가 끊긴다.
- 관련 코드: `app/src/renderer/src/features/prepare/SettingsModal.tsx`, `RuntimeSetting.tsx`.

## 실행 환경이 준비되지 않았으면 준비 화면만 보인다
- 결정: 첫 실행 구성·재구성·실패 동안은 실행 환경 준비 화면만 보이고, 준비되면 시작 화면(또는 편집기)과 모달 환경 설정을 쓴다. 환경 설정 모달은 실행 환경이 준비 상태를 벗어나면 닫힌다.
- 이유: 처리 엔진이 없어 모달로 대신할 수 없는 필수 흐름이다.
- 관련 코드: `app/src/renderer/src/features/prepare/appView.ts` `appView`, `app/src/renderer/src/App.tsx`.
