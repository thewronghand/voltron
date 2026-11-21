# Phase 5 — 서버 재설계 + 배포

## Status: 완료 (2026-06-28)

**배포 URL**: https://escapist.onrender.com

## 목표

로컬 전용 앱을 **외부에서 접속 가능한 서비스**로 전환한다.
출퇴근 중 폰/브라우저에서 escapist를 쓸 수 있게 만드는 것이 최종 목표.

```
[폰/브라우저] → [클라우드 서버]
                  ├── Fastify + tRPC (API)
                  ├── Vite 빌드 정적 파일
                  └── DB (Turso)
                        ↕ WebSocket
                [맥북 에어 (홈)]
                  └── cli-worker
                        └── Claude CLI (child_process)
```

## Branch

- feat/phase5

## 현재 상태 (변경 전)

```
escapist-code/
  package.json          ← 루트 (concurrently로 3패키지 동시 실행)
  client/               ← React + Vite + TanStack Router (:5180)
  server/               ← Express + WS + SQLite (:8888)
  cli-worker/           ← Express, Claude CLI spawn (:8889)
```

- server ↔ cli-worker: HTTP (Bearer 토큰 인증)
- client → server: REST + WebSocket (Vite proxy)
- DB: better-sqlite3, 파일 `server/data/escapist.db`
- 인증: Google OAuth + JWT (httpOnly cookie)
- 로깅: pino (server/cli-worker) + sentry (client)

## 단계별 계획

> 한 브랜치(`feat/phase5`)에서 순차 진행. 단계마다 커밋을 끊는다.

### Step 1: 모노레포 재구성 (pnpm workspace)

**목표**: npm → pnpm workspace. shared 패키지 추출.

**작업**:
- `pnpm-workspace.yaml` 생성
- npm → pnpm 전환 (루트 + 각 패키지 lock 파일 정리)
- `packages/shared/` 생성 — 공유 타입 추출
  - 현재 client `types/index.ts`에 있는 `Question`, `Session` 등 타입
  - server의 `MessageEntry`, `HintEntry`, `Session` 인터페이스
  - WS 메시지 프로토콜 타입 (현재 양쪽에서 문자열로 하드코딩)
- 각 패키지에서 `@escapist/shared` import
- `client/`, `server/`, `cli-worker/` → `packages/` 하위로 이동

**결과 구조**:
```
escapist-code/
  pnpm-workspace.yaml
  package.json              ← 루트 (workspace scripts)
  packages/
    shared/                 ← 공유 타입, 상수
      src/types.ts
      src/constants.ts
      package.json
    client/                 ← 기존 client
    server/                 ← 기존 server
    cli-worker/             ← 기존 cli-worker
```

**위험 요소**: 경로 변경에 따른 import 대량 수정. DB 파일 경로도 변경 필요.

---

### Step 2: Express → Fastify 전환

**목표**: 서버 프레임워크를 Fastify v5로 교체. pino가 네이티브.

**작업**:
- `express` → `fastify` + `@fastify/cookie` + `@fastify/cors` + `@fastify/websocket`
- `pino-http` 제거 (Fastify에 내장)
- REST 라우트 이관:
  - `routes/questions.ts` — CRUD 4개 엔드포인트
  - `routes/sessions.ts` — GET (목록) + DELETE
  - `routes/stats.ts` — GET
  - `routes/profile.ts` — GET + PUT
- Auth 라우트 이관:
  - `auth/routes.ts` — login, callback, logout, me
  - `auth/middleware.ts` → Fastify hook (`onRequest`)
  - `cookie-parser` → `@fastify/cookie`
- WebSocket 이관:
  - `ws` 라이브러리 → `@fastify/websocket`
  - handler.ts 로직은 거의 동일, 연결 방식만 변경
- health 엔드포인트 이관
- cli-worker는 Express 유지 (단순 프록시, 전환 불필요)

**리스크**: WS 핸들러가 가장 큰 파일(529줄). 로직 변경 없이 어댑터만 교체해야 함.

---

### Step 3: tRPC 도입

**목표**: REST API → tRPC 프로시저. 타입 안전한 클라이언트-서버 통신.

**작업**:
- `@trpc/server` + `@trpc/client` + `@trpc/react-query` + `@trpc/fastify-adapter` 설치 (v11)
- tRPC 라우터 정의 (`packages/server/src/trpc/`):
  - `questions` — list, get, create, update, delete
  - `sessions` — list, delete
  - `stats` — get
  - `profile` — get, update
  - `auth` — me, logout (login/callback은 OAuth 리다이렉트라 REST 유지)
- 클라이언트 이관:
  - `lib/api.ts` (fetch 래퍼) → tRPC 클라이언트
  - `stores/queries.ts` (TanStack Query) → `@trpc/react-query`
  - 각 hooks (useQuestions, useStats, useProfile 등) 수정
- WS 통신은 이 단계에서는 tRPC subscription으로 안 바꿈 (Step 5에서 검토)
  - 현재 WS 프로토콜이 복잡하고 양방향이라 tRPC subscription보다 직접 WS가 나을 수 있음

**결정 필요**: WS를 tRPC subscription으로 바꿀지, 현행 유지할지는 Step 3 완료 후 판단.

---

### Step 4: SQLite → Turso

**목표**: 로컬 파일 DB → 클라우드 호환 DB. 배포 환경에서도 데이터 유지.

**작업**:
- `better-sqlite3` → `@libsql/client` (Turso SDK)
- `store.ts` 전면 재작성 — 동기 API → 비동기 API
  - `db.prepare().all()` → `client.execute()`
  - better-sqlite3의 동기 호출 → libsql의 `await` 기반
- `db.ts` 재작성 — Turso 연결 설정
  - 환경변수: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`
  - 로컬 개발: embedded replica (로컬 파일 + Turso 동기화)
- 스키마 마이그레이션: 현재 테이블 구조 그대로 유지
- `handler.ts`의 직접 DB 쿼리(`db.prepare(...)`)를 store 함수로 교체
  - `sessions.ts`의 `db.prepare` 직접 호출
  - `handler.ts`의 `db.prepare('SELECT question FROM questions')` 등

**리스크**: 동기 → 비동기 전환이 호출 체인 전체에 영향. store 의존하는 모든 파일 수정.

---

### Step 5: cli-worker 통신 변경 (HTTP → WebSocket)

**목표**: 서버↔cli-worker 간 HTTP 폴링 → WS 상시 연결. 오프라인 감지 가능.

**작업**:
- cli-worker: WS 클라이언트로 서버에 연결
  - 연결 유지 + 자동 재연결 (heartbeat)
  - 서버에서 Claude 호출 요청 수신 → 실행 → 결과 반환
- 서버: cli-worker WS 연결 수락
  - `server/src/claude/cli.ts` 재작성 — HTTP fetch → WS 메시지 교환
  - cli-worker 연결 상태 관리 (online/offline)
  - `/api/status` 또는 tRPC `status.get()` — cli-worker 연결 상태 포함
- 클라이언트: 헤더에 cli-worker 연결 상태 표시 (온라인/오프라인)
- cli-worker 다운 시: 앱은 동작하되 Claude 기능만 "오프라인" 표시

**cli-worker 인증**: 기존 Bearer 토큰 방식을 WS 핸드셰이크 시점에 적용.

---

### Step 6: 배포

**목표**: 클라우드에 서버 올리고, 맥북에서 cli-worker 상시 실행.

**작업**:
- **클라우드 서버** (Railway 또는 Fly.io):
  - Fastify API 서버 + Vite 빌드 정적 파일 서빙
  - Turso DB 연결
  - 환경변수 설정 (Google OAuth, JWT, Turso, ALLOWED_EMAIL)
  - HTTPS + 커스텀 도메인 (선택)
- **맥북 cli-worker**:
  - PM2로 상시 실행 (`pm2 start cli-worker`)
  - Amphetamine 또는 caffeinate으로 잠자기 방지
  - WS로 클라우드 서버에 연결
  - 부팅 시 자동 시작 설정
- **CI/CD** (선택):
  - GitHub Actions → Railway/Fly 자동 배포
  - main 머지 시 트리거

**순서**: Turso 프로젝트 생성 → 클라우드 서버 배포 → 맥북 cli-worker 연결 → 동작 검증.

---

## 의존 관계

```
Step 1 (모노레포) → Step 2 (Fastify) → Step 3 (tRPC) → Step 4 (Turso) → Step 5 (WS 통신) → Step 6 (배포)
```

각 단계는 이전 단계 완료 후 진행. Step 2~3은 서버 내부 변경이라 독립적이지만, tRPC가 Fastify 어댑터를 쓰므로 순서 유지.

## 진행 기록

- 2026-06-27 계획서 작성

## Notes

- PLAN.md의 원래 Phase 5 계획과 달라진 점: cli-worker는 이미 별도 패키지로 분리됨, SQLite도 이미 도입됨, 인증/로깅도 완료
- cli-worker는 Express 유지 (단순 서비스라 Fastify 전환 가치 낮음)
- WS→tRPC subscription 전환 여부는 Step 3 완료 후 판단
