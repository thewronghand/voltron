# 모델 받기(환경 설정·만들기 드롭다운)

## 받기 작업 표를 환경 설정과 만들기 드롭다운이 같이 쓴다
- 결정: 모델 id → 마지막 받기 작업 id 표를 모델 목록 컨텍스트가 가진다. 환경 설정 모델 목록과 만들기 창 드롭다운이 이 표를 같이 쓰고, 처리 엔진에 다시 연결하면 비운다.
- 이유: 한쪽에서 시작한 받기를 다른 쪽도 이어 보인다. 모달을 닫았다 열어도 진행 상태를 이어 보인다.
- 관련 코드: `app/src/renderer/src/lib/modelsContext.tsx` `ModelsProvider`(`setPullJob`, `forgetPullJob`), `app/src/renderer/src/features/prepare/ModelSettings.tsx`, `app/src/renderer/src/features/prepare/useModelInstalls.tsx` `useModelInstalls`.

## 지켜본 작업은 화면마다 따로 센다(404 정리 기준)
- 결정: 이 화면에서 진행 중인 모습을 봤거나 이 화면에서 시작한 작업만 "지켜본 작업"이다. 본 적 없는 작업의 기록이 없으면(404) 처리 엔진이 기록을 잃은 옛 작업으로 보고, "작업 기록을 찾을 수 없습니다." 줄을 남기지 않고 표에서 지운다. 만들기 창에서 지켜본 작업이 404가 되면 만들기 창은 오류를 한 번 보이고, 환경 설정 줄은 본 적이 없으니 표에서 지운다. 열기 전에 이미 끝난 작업의 결과는 다시 알리지 않는다.
- 이유: 표에서 빠져도 만들기 창의 안내·+ 상태는 그대로라 공유하지 않는다.
- 관련 코드: `app/src/renderer/src/features/prepare/ModelRow.tsx` `ModelRow`(`watched`), `useModelInstalls.tsx`(`watched`), `app/src/renderer/src/lib/jobStream.ts` `JOB_NOT_FOUND_MESSAGE`.

## 실패·취소로 끝나도 설치 상태를 다시 읽는다
- 결정: 받기·재설치·삭제가 실패·취소·연결 오류로 끝나도 모델 목록(설치 상태)을 다시 읽는다.
- 이유: 재설치는 받기 전에 파일을 지우고, 받기는 일부만 받았을 수 있고, 삭제는 일부 파일만 지운 채 실패했을 수 있다.
- 관련 코드: `ModelRow.tsx` `ModelRow`, `useModelInstalls.tsx` `settle`.

## 빠른 두 번 클릭은 ref로 막는다
- 결정: 받기 요청을 보냈는지를 ref로 들고 두 번째 클릭을 막는다.
- 이유: 상태(requesting)는 다음 렌더에야 보인다.
- 관련 코드: `ModelRow.tsx`(`pulling`), `useModelInstalls.tsx`(`pulling`).

## 진행 연결이 끊긴 뒤 다시 누르면 같은 작업을 처음부터 지켜본다
- 결정: 진행 연결이 오류로 끝난 뒤 다시 받기를 누르면 받은 작업 id의 연결을 다시 연다.
- 이유: 서버는 아직 받는 중인 모델이면 같은 작업을 돌려준다.
- 관련 코드: `ModelRow.tsx`, `useModelInstalls.tsx`(`useJobRestart`).

## 끝난 작업들의 목록 다시 읽기
- 결정: 같은 렌더에 끝난 것으로 보인 작업들(창을 열 때 등)은 목록을 한 번만 다시 읽는다. 다른 렌더에 끝난 작업은 따로 읽는다. 완료 뒤 다시 읽은 목록에서 실제로 설치됐는지 보고 알리고, 목록을 못 읽었거나 여전히 미설치면 실패로 안내한다.
- 이유: 앞선 읽기가 뒤 읽기에 밀리면 뒤 읽기 결과를 따르므로(`refresh`) 따로 읽어도 확인 결과가 어긋나지 않는다.
- 관련 코드: `useModelInstalls.tsx` `settle`, `modelsContext.tsx` `refresh`.

## 다시 연결 전에 만든 옛 콜백은 목록을 읽지 않는다
- 결정: 처리 엔진에 다시 연결(key 바뀜)하기 전에 만든 `refresh` 콜백이 늦게 불리면 읽지 않고 'stale'로 끝낸다. 표 갱신도 갱신 시점의 key와 비교한다.
- 이유: 읽으면 번호를 올려 새 연결의 진행 중 읽기를 밀어내고, 그 결과는 옛 key라 버려져 새 목록이 비게 된다. key 비교는 늦게 불린 옛 콜백이 새 연결의 표를 옛 key로 덮지 않게.
- 관련 코드: `modelsContext.tsx` `ModelsProvider`(`refresh`, `latestRead`), `RefreshResult`.

## 미지원 표시는 미설치보다 먼저, 못 쓰는 모델에는 설치 액션이 없다
- 결정: 만들기 드롭다운 항목은 미지원을 미설치보다 먼저 표시하고, 플랫폼에서 못 쓰는 모델에는 + 설치 액션을 주지 않는다.
- 이유: 미지원은 받아도 쓸 수 없고, 서버가 받기를 거절한다.
- 관련 코드: `app/src/renderer/src/features/prepare/modelDisplay.ts` `modelOption`, `useModelInstalls.tsx`(항목 액션).

## FCPE 크기는 기획 결정 기록 값을 쓴다
- 결정: FCPE의 크기는 manifest가 아니라 고정값(43MB, `FCPE_SIZE`)으로 보인다. RMVPE는 목록을 받기 전이면 확인 중으로 끈다.
- 이유: FCPE는 torchfcpe 패키지에 들어 있어 manifest에 없다. 크기는 기획 결정 기록(동봉 가중치 43MB) 기준이다.
- 관련 코드: `modelDisplay.ts` `FCPE_SIZE`, `app/src/renderer/src/features/editor/useMakeSetup.ts`.
