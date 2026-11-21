# Admin 채팅 — 관제 세션 양방향 소통

## Status: Todo

## 배경

현재 `/admin` 페이지에서 맥북에어로 보낼 수 있는 명령은 화이트리스트 execFile 뿐이다.
회사 맥북(또는 여기 Claude Code 세션)에서 맥북에어의 **관제 Claude CLI 세션**에 자유롭게 말을 걸고 응답을 받는 채팅 기능이 필요하다.

## 설계

### session ID 등록 방식 — 방법 3 (관제 세션이 연결 시 직접 등록)

관제 세션(맥북에어 Claude Code)이 SSE 연결할 때 자신의 `claude session_id`를 함께 전송.
서버 admin store에 보관 → `message` 명령 수신 시 `claude --resume <session_id> -p "<메시지>"` 실행.

```
연결 흐름:
  관제 세션 → GET /api/admin/commands/stream?sessionId=<claude_session_id>
           → 서버 store에 sessionId 저장

메시지 흐름:
  /admin 채팅 UI → tRPC admin.sendCommand({ command: 'message', payload: '안녕' })
                → SSE push → 맥북에어 admin-session
                → claude --resume <sessionId> -p '안녕' --output-format json
                → result 반환 → /admin 채팅 UI에 표시
```

### 변경 범위

**shared**
- `AdminCommandType`에 `'message'` 추가

**server**
- `admin/store.ts` — `managerSessionId` 저장/조회 추가
- SSE 연결 시 쿼리파라미터 `sessionId` 수신해서 store에 등록
- `tRPC admin.getManagerSessionId` 프로시저 (선택 — 디버그용)

**cli-worker (admin-session)**
- `WORKER_CWD` 기준으로 `claude --resume` 실행 가능한지 확인
- `message` case 추가: `claude --resume <sessionId> -p <payload> --output-format json`
- 관제 세션 ID를 SSE 연결 URL 쿼리파라미터로 전달

**client**
- `/admin` 페이지에 채팅 UI 섹션 추가
  - 메시지 입력창 + 전송
  - 응답 표시 (명령 결과와 동일한 polling 구조 재사용)
  - 관제 세션 ID 연결 여부 표시

### 관제 세션 spawn 방식

admin-session 시작 시 자동으로 관제 Claude 세션을 spawn:

```typescript
spawn('claude', [
  '--dangerously-skip-permissions',
  '--model', 'claude-opus-4-7',
  '--add-dir', MANAGER_CLAUDE_DIR,  // CLAUDE.md 자동 로드
  '-p', '관제 세션 시작. 명령 대기 중.',
  '--output-format', 'json',
])
```

- stdout에서 `session_id` 파싱 → 메모리 보관
- 이후 `message` 명령 수신 시 `claude --resume <session_id> -p <payload> --output-format json`
- SSE 연결 시 session_id를 쿼리파라미터로 서버에 등록

### 맥북에어 환경

- **프로젝트 루트**: `/Users/penfreak/Documents/studies/escapist`
- **CLAUDE.md**: 위 경로에 위치 (gitignore)
- **USER**: `penfreak`

### 추가 환경변수 (맥북에어 .env)

```
MANAGER_CLAUDE_DIR=/Users/penfreak/Documents/studies/escapist
WORKER_CWD=/Users/penfreak/Documents/studies/escapist
```

## Branch

- feat/admin-chat

## 진행 기록

- 2026-06-29 설계 확정 — 관제 세션 auto-spawn + CLAUDE.md --add-dir 로드
