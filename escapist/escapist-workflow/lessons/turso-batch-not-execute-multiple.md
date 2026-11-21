# Turso 클라우드: executeMultiple 미지원 → batch 사용

## 증상
서버 기동 시 `LibsqlError: SERVER_ERROR: Server returned HTTP status 400` 에러.

## 원인
`db.executeMultiple()`은 세미콜론으로 구분된 여러 SQL 구문을 한 번에 실행하는 API인데,
Turso 클라우드(HTTP/hrana 프로토콜)는 이를 지원하지 않음.
로컬 `file:` 모드에서는 동작해서 개발 중 발견 못 함.

## 해결
`db.batch([...], 'write')` 사용. 각 구문을 배열 요소로 분리.

```ts
// ❌ 클라우드에서 400
await db.executeMultiple(`
  CREATE TABLE IF NOT EXISTS ...;
  CREATE INDEX IF NOT EXISTS ...;
`)

// ✅
await db.batch([
  `CREATE TABLE IF NOT EXISTS ...`,
  `CREATE INDEX IF NOT EXISTS ...`,
], 'write')
```

## 교훈
Turso를 쓸 때 스키마 초기화는 무조건 `batch()`로 작성할 것.
로컬 개발(`file:`)에서 통과해도 클라우드에서 터질 수 있음.
