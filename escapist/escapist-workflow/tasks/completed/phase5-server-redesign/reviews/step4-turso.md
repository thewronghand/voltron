# Step 4 리뷰 — SQLite → Turso(@libsql/client) 전환

**커밋**: 7dc058a (초안), da03744 (수정)  
**날짜**: 2026-06-27  
**결과**: 1차 FAIL → 2차 PASS

## 1차 리뷰 — FAIL (HIGH 1, LOW 1)

| 수준 | 항목 | 수정 |
|------|------|------|
| HIGH | `handler.ts:155,196` — `updateQuestionScore`를 async로 바꿨는데 호출부에 await 미추가 → fire-and-forget으로 점수 갱신이 조용히 유실될 수 있음 | 두 곳 모두 `await updateQuestionScore(...)` 추가 |
| LOW | `@types/better-sqlite3` devDep 잔재 | 제거 |

## 2차 리뷰 — PASS

## 통과 항목

- **db.ts createClient** — `TURSO_DATABASE_URL ?? file:...` 폴백 순서 정확, `authToken` undefined 허용
- **db.ts executeMultiple + PRAGMA** — Turso file: 로컬 환경에서 안전. top-level await는 ESM 환경 전제로 이전과 동일
- **store.ts 비동기 전환** — readAll/readOne/writeOne/deleteOne 모두 async, InValue 캐스팅 올바름
- **Row 캐스팅** — `as unknown as Record<string, unknown>` 이중 캐스팅(any 미사용), JSON 필드 파싱 방어적 처리
- **호출부 await 전수** — routes/trpc 라우터 모두 완료
- **any 타입** — 0건

## 구현 중 발생한 이슈 (자체 해결)

| 이슈 | 원인 | 해결 |
|------|------|------|
| `db.ts` 빌드 시 `BetterSqlite3.Database` 타입 노출 에러 | d.ts 생성 시 외부 모듈 타입 참조 불가 | `const db: DatabaseType = new Database(...)` 명시 → Turso 전환으로 문제 자체 소멸 |
| `routes/questions.ts` await 누락 | 기존 동기 패턴 그대로 이식 | `readOne/writeOne/deleteOne` 호출부 await 추가 |
| `handler.ts`에서 db import 불필요 | `db.prepare` 직접 호출을 store 함수로 교체 후 | import 제거 |

## 환경변수 (배포 시 필요)

- `TURSO_DATABASE_URL` — Turso 클라우드 DB URL (libsql://<db>.turso.io)
- `TURSO_AUTH_TOKEN` — Turso 인증 토큰
- 미설정 시 `file:./data/escapist.db` 로컬 SQLite 사용 (개발 환경)
