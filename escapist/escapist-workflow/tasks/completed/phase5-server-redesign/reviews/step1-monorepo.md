# Step 1 리뷰 — pnpm workspace 모노레포 재구성

**커밋**: ffaaaf6, 8842914  
**날짜**: 2026-06-27  
**결과**: PASS (1차 PASS → LOW 2건 즉시 수정)

## 수정 이력

### 1차 리뷰 — PASS (LOW 2건)

| 수준 | 항목 | 수정 여부 |
|------|------|-----------|
| LOW | 루트 `build`에 죽은 `shared build` 호출 (`@escapist/shared`에 build 스크립트 없음) | 즉시 수정 |
| LOW | `ProfileData` ≡ `UserProfile` 필드 중복 (`server/src/claude/prompts.ts`) | `type ProfileData = import('@escapist/shared').UserProfile`로 alias |

## 통과 항목

- `pnpm-workspace.yaml` 패턴 올바름
- 루트 `package.json` packageManager, onlyBuiltDependencies, scripts 정상
- `@escapist/shared` package.json — exports, type:module, 의존성 최소화
- `shared/tsconfig.json` — moduleResolution, declaration 설정 적합
- `shared/src/types.ts` — any 0건, 타입 누락/중복 없음
- `shared/src/constants.ts` — ClientEvent 9종 / ServerEvent 18종, 누락 없음
- `shared/src/index.ts` — `.js` 확장자 ESM 방식 올바름
- `client/src/types/index.ts` — shared에서 전체 re-export, 로컬 잔존 0건
- `server` import 교체 — 로컬 인터페이스 5종 제거 완료
