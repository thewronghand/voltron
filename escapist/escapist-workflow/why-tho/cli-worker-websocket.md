# cli-worker: HTTP 폴링 → WebSocket 상시 연결

## 상황
server가 cli-worker에게 Claude 호출을 위임하는 구조.
기존: server → cli-worker HTTP POST (요청마다 연결)
변경: cli-worker → server WS 상시 연결

## 판단 근거

### WebSocket 상시 연결을 선택한 이유
1. **오프라인 감지**: cli-worker가 연결돼 있지 않으면 즉시 감지 가능 (`isWorkerConnected()`).
   HTTP 폴링은 타임아웃까지 오프라인 판단 불가.
2. **half-open 연결 방지**: WS close 이벤트로 끊김을 즉각 감지.
   HTTP는 맥북이 잠들면 서버가 모르고 요청을 보냈다가 타임아웃 후 에러.
3. **헤더 상태 표시**: `cliWorker: true/false`를 `/api/health`에서 실시간 반영 가능.
4. **방향 역전**: cli-worker(맥북)가 서버에 연결 → 서버가 공개 인터넷에 있어도 NAT 뒤 맥북이 먼저 연결하면 됨. HTTP의 경우 서버가 맥북 IP를 알아야 함.

### cli-worker에서 재연결 backoff 구현한 이유
서버 재배포 등으로 WS가 끊겼을 때 자동 복구를 위해.
1s → 2s → 4s ... → 30s cap. 연결 성공 시 base로 리셋.

## 결과 구조
```
[cli-worker] --WS--> [server /worker]
                         ↓ requestId 기반 Promise 대기 (120s timeout)
                     [worker-bridge.ts]
```
