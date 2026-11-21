# Render에서 pnpm workspace 배포 패턴

pnpm이 Render 기본 환경에 없어서 npm으로 로컬 설치 후 경유하는 패턴.

## Build Command
```
npm install --no-save pnpm@10.12.4 && ./node_modules/.bin/pnpm install --frozen-lockfile && ./node_modules/.bin/pnpm build
```

## Start Command
```
npx pnpm@10.12.4 --filter @escapist/server exec tsx src/index.ts
```

## 주의사항
- `npm install -g pnpm`: 전역 설치는 Render에서 read-only 에러 (`EROFS`)
- `npm install pnpm` (--no-save 없이): 루트 package.json devDeps에 추가되어 lockfile mismatch
- `npm install --no-save pnpm@버전`: 정확한 버전 고정 필수 (lockfile 생성 당시 버전과 일치)
- Start Command에서도 pnpm 경로 맞춰야 함 (`npx pnpm@버전` 또는 `./node_modules/.bin/pnpm`)

## PORT 환경변수
Render가 자동으로 `PORT` 환경변수를 주입함. 서버에서 반드시 참조:
```ts
const PORT = Number(process.env.PORT ?? 8888)
```
