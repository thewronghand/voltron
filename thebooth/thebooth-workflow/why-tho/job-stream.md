# 작업 진행 연결

## 구독할 작업 목록이 바뀌면 차이만 걸고 놓는다
- 결정: 여러 작업을 한꺼번에 구독할 때 id 목록이 바뀌면 더해진 작업만 구독하고 빠진 작업만 놓는다. 같은 작업을 다른 화면이 구독해도 스트림은 하나다.
- 이유: 그대로 남은 작업의 연결·상태는 유지된다.
- 관련 코드: `app/src/renderer/src/hooks/useJobs.ts` `useJobs`, `app/src/renderer/src/lib/jobStream.ts` `subscribeJobStream`.

## 구독 직후 한 번 확인시킨다
- 결정: 외부 저장소 구독을 건 직후 상태를 한 번 확인시킨다.
- 이유: 렌더와 구독 사이에 바뀐 상태를 놓치지 않게.
- 관련 코드: `useJobs.ts` `useJobs`(subscribe).

## HTTP 오류로 닫힌 연결만 직접 다시 연다
- 결정: 작업 스트림은 네트워크 단절에는 손대지 않고 CLOSED(HTTP 오류)만 직접 복구한다. 오류로 끝난 연결은 같은 작업을 다시 지켜볼 때 상태를 비우고 처음부터 다시 연다. 정상 연결은 건드리지 않는다.
- 이유: 네트워크 단절은 EventSource가 스스로 다시 연결한다(외부 제약, 코드 주석).
- 관련 코드: `jobStream.ts` `JobStream`, `restartJobStream`, `useJobs.ts` `useJobRestart`.
