# Step 5 리뷰 — cli-worker HTTP → WebSocket 통신 전환

**커밋**: 1112f36 (초안), d71e65a (수정)  
**날짜**: 2026-06-27  
**결과**: 1차 PASS (MEDIUM 4건 지적) → 수정 후 재커밋

## 1차 리뷰 — PASS (MEDIUM 4건)

| 수준 | 항목 | 수정 여부 |
|------|------|-----------|
| MEDIUM | PING/PONG 죽은 코드 — 서버가 PING 안 보내고 worker의 PONG을 버림, `WorkerEvent.PING`은 정의만 되고 미사용 | shared에서 PING/PONG 제거, cli-worker에서 주기적 PONG 전송 코드 제거 |
| MEDIUM | close 핸들러 소켓 가드 누락 — 연결 교체 시 옛 소켓 close가 늦게 와서 새 연결을 null로 덮을 수 있음 | `if (workerSocket !== socket) return` 가드 추가 |
| MEDIUM (미수정) | prod에서 secret 미설정 가드 회귀 — HTTP 버전의 `process.exit(1)` 제거됨 | 개인 도구 맥락 + warn 존재로 허용 |
| MEDIUM (미수정) | 인증 실패(4001) 시 무한 재연결 — close 코드 구분 없이 항상 scheduleReconnect() | 개인 도구 맥락 + backoff으로 허용 |

## 통과 항목

- **requestId Promise 패턴** — uuid 기반 충돌 없음, 타임아웃 시 pending.delete + reject, clearTimeout 양쪽 처리
- **기존 연결 교체** — `workerSocket.close()` 후 새 소켓으로 교체, close 가드 추가(수정)
- **연결 끊김 pending 처리** — 모든 pending을 'CLI worker disconnected'로 reject 후 clear
- **재연결 backoff** — 1s→2s→4s...→30s cap, 연결 성공 시 base로 리셋
- **/worker 인증 흐름** — Bearer 토큰 비교, 불일치 시 4001 close
- **any 타입** — 0건

## 설계

```
[cli-worker] --WS--> [server /worker]
                         ↓ (WorkerEvent.START/RESUME)
                     [worker-bridge.ts]
                         ↓ requestId 기반 Promise 대기
                     [ws/handler.ts startSession/resumeSession]
```

- 환경변수: `WS_SERVER_URL` (cli-worker가 연결할 서버 URL, 기본 ws://localhost:8888/worker)
- 환경변수: `CLI_WORKER_SECRET` (Bearer 토큰, 미설정 시 인증 없음)
- `/api/health`의 `cliWorker` 필드가 WS 연결 상태를 반영
- Header 컴포넌트에서 15초 폴링으로 오프라인 상태 표시
