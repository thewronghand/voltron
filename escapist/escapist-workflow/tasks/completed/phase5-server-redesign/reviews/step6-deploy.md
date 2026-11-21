# Step 6 리뷰 — 배포 설정 (Dockerfile, Railway, PM2)

**커밋**: e8613e7 (초안), 후속 fix  
**날짜**: 2026-06-27  
**결과**: 1차 PASS (LOW 2건) → LOW 1건 수정

## 수정 이력

| 수준 | 항목 | 수정 |
|------|------|------|
| LOW | `railway.toml`에 startCommand와 Dockerfile CMD가 동일 커맨드로 중복 정의 | `startCommand` 제거 (Dockerfile CMD로 통일) |
| LOW (미수정) | `/api/xxx` 미존재 경로가 JSON 404 대신 index.html 반환 | 개인 도구 맥락에서 허용, 추후 `/api` prefix 분기 시 정리 |

## 통과 항목

- **Dockerfile 멀티스테이지** — builder에서 `pnpm build`, runner에서 src/dist/client dist 복사, CMD `node --import tsx/esm` 올바름
- **runner의 tsx + devDeps** — `--prod` 미사용 + `ENV NODE_ENV=production`이 install 이후에 위치 → devDeps(tsx) 정상 설치됨
- **shared 런타임 소스 접근** — runner가 `packages/shared` 전체 복사, tsx가 ts 소스 직접 트랜스파일
- **.dockerignore** — `**/node_modules`, `**/dist`(호스트), `cli-worker`, `.env*` 적절히 제외, builder 빌드물은 `--from=builder`로 별도 복사
- **SPA fallback** — `wildcard: false` + `setNotFoundHandler`(하단) 순서 올바름, API 라우트와 충돌 없음
- **PM2 설정** — `node --import tsx/esm`, `interpreter: 'none'`, 로그 경로 적절
- **.env.example** — 플레이스홀더만, 실제 시크릿 노출 없음

## 주요 설계 결정

- server의 dist는 tRPC 타입 export(`./dist/trpc/router.d.ts`)용이라 runner에 포함 필요
- Railway에서 `PORT` 환경변수 자동 주입 → `Number(process.env.PORT ?? 8888)` 대응 완료
- tsx를 devDep으로 유지 (ts 소스 직접 실행) — js 빌드 스텝 불필요
