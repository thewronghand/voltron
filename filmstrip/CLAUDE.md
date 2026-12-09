# filmstrip

필름카메라 스캔본에 **촬영 정보 캡션 띠**를 붙이는 개인용 웹앱. 스캔본에는 EXIF가 없어서,
디지털 사진 공유 앱이 사진 아래에 붙이는 띠(왼쪽 `ISO100 F5.6 1/500s / Shot by ©이름`, 가운데 브랜드 로고, 오른쪽 `기종 / 렌즈`)를
직접 입력해 만든다. 카메라·필름 프리셋으로 반복 입력을 줄이고, 원본 해상도로 내보낸다(앨범 보관은 후속).

> 기획 정본: [`filmstrip-workflow/planning/00-기획.md`](filmstrip-workflow/planning/00-기획.md) — 배경·기능·단계·결정 기록. **작업 전 필독.**

## Critical Rules (절대 규칙)

1. **TS: `any` 금지, 폴더 밖 import는 `@/`** — voltron-personal 공통 규칙.
2. **로고 파일은 레포에 커밋하지 않는다** — 브랜드 로고는 상표라서, Wikimedia Commons에서 쓸 때 가져와 브라우저 저장소에만 둔다. 시드 데이터에도 로고 이미지를 넣지 않는다(브랜드명·검색어만).
3. **사용자 사진은 내 비공개 저장소에만 둔다** — 사진·로고는 Cloudflare R2 비공개 버킷(공개 URL 없음, 서명 URL로만 접근), 메타데이터는 Supabase Postgres(RLS로 내 계정만). 로그인은 Supabase Auth(Google), 허용 계정은 나 하나. 그 밖의 외부 요청은 Wikimedia Commons 로고 검색·다운로드뿐이다(구글 이미지 검색은 새 탭 링크만 — 앱이 요청하지 않음. 로고는 직접 올리기·붙여넣기도 가능, 2026-11-19). R2 비밀 키는 서버(Vercel 환경 변수)에만 두고 브라우저에 노출하지 않는다. (1차 MVP는 아직 브라우저 IndexedDB — 클라우드 앨범 단계에서 전환, 2026-11-16 결정)
4. **내보내기는 원본 해상도** — 업로드한 사진의 원본 픽셀을 축소하지 않고 그 위에 띠를 붙인다. 미리보기용 축소본으로 내보내지 않는다.
5. **디자인: Astryx `neutral` 테마 + 최소 오버라이드 + Pretendard** — 색·컴포넌트 룩은 neutral 기본값을 쓰되, 오버라이드는 다음만 둔다: radius 전부 0, 입력 필드(Selector·TextInput 등) 높이를 기본보다 높게, 페이지 바탕을 흰색에 가까운 밝은 색으로. 글꼴은 Pretendard(레포에 포함해 직접 서빙, 외부 CDN 금지). 이전 규칙(블랙앤화이트·액센트 #ff7259 스트로크 전용)은 2026-11-16 폐기.
6. **장식 카피·섹션 제목을 넣지 않는다** — 화면 문구는 기능에 필요한 짧은 한국어만. 단 **커버**(`src/covers/`, 홈 맨 위 작품)는 작품 내용이라 예외 — 문구 언어(영어·일본어 등)·커버별 글꼴·색이 자유([`planning/13`](filmstrip-workflow/planning/13-커버-랜딩.md), 2026-12-07).
7. **페이지는 하나** — 앨범 그리드 한 화면(맨 위에 커버가 붙고 한 번 스크롤로 격자로 넘어간다, 2026-12-07). 편집기는 그리드 첫 칸 '새로 만들기'(또는 상세보기 '편집')로 여는 모달, 프리셋 관리도 모달(페이지 분기 없음, 2026-11-23 UI 개편).
8. **Astryx 컴포넌트·props는 추측하지 않는다** — `pnpm exec astryx component <Name> --dense`·`pnpm exec astryx search <query>`·`pnpm exec astryx docs <topic>`로 확인한다.

## 정체성

- **성격**: 개인용 웹앱(나 혼자 사용). 흐름은 PC에서 띠 작업 → 폰에서 완성본을 받아 인스타그램 업로드. 배포는 Vercel.
- **스택**: Next.js(App Router, TS) + Astryx(`@astryxdesign/core`, React 19 + StyleX peer dep, beta, MIT — https://github.com/facebook/astryx, https://astryx.atmeta.com). 이미지 합성·내보내기는 canvas. 저장은 1차 MVP는 브라우저 IndexedDB, 클라우드 앨범 단계부터 Supabase(Auth·Postgres) + Cloudflare R2(사진·로고) + Vercel 배포.
- **보유 카메라(시드)**: 교세라 사무라이, 미놀타 AF-E, 펜탁스 280-p, 미놀타 카피오스 140 — 모두 자동 노출 똑딱이라 조리개·셔터는 선택 입력.
- **git**: 개인 계정 `thewronghand` (local config). GitHub `thewronghand/filmstrip`(공개 — 의도한 것, 2026-12-07 확인. 커밋에 비밀 키·개인 사진을 넣지 않는다). **브랜치는 `main`만** — `develop` 없이 `feat/*` → `main` 머지(2026-11-16 사용자 결정 "굳이 개발계 분기가 필요 없음", 공통 git-workflow의 develop 단계 예외). `main` 직접 작업 금지는 유지. 머지는 **PR로, Claude가 직접 한다** — 아래 [머지 절차](#머지-절차--pr-2026-12-09).

## 머지 절차 — PR (2026-12-09~)

2026-12-09 사용자 결정으로 로컬 `git merge --no-ff`에서 PR 방식으로 바꿨다. 사용자 승인은 전과 같이 머지 한 번이고, 기록이 PR로 남는 것만 다르다. **PR을 만들고 머지하는 것까지 Claude가 한다. 사용자에게 GitHub에서 확인·리뷰·머지하라고 넘기지 않는다.** 이 절차는 코드 레포 `thewronghand/filmstrip`에만 쓴다. 하네스 레포(voltron)는 지금처럼 PR 없이 `main`에 직접 커밋·push한다(승인 후).

1. `origin/main`에서 `feat/*`·`chore/*` 브랜치를 딴다.
2. 게이트 `pnpm typecheck`·`pnpm lint`·`pnpm test`·`pnpm build`를 직접 돌려 EXIT=0을 확인하고, `reviewer` 루프를 PASS(CRITICAL·HIGH 0)까지 돌린다.
3. 브랜치 push: `git push git@github-personal:thewronghand/filmstrip.git <브랜치>` 후 `git fetch origin` (gh 활성 계정이 회사라 https push는 403).
4. PR 생성: `bash /Users/euihyeon/dev/voltron-personal/scripts/gh-personal.sh pr create --repo thewronghand/filmstrip --base main --head <브랜치> --title "<한국어 요약>" --body "<본문>"`. 본문은 한국어로 변경 요약, 사용자에게 보이는 동작 변화, 확인 결과(게이트·리뷰·실제 화면)만 쓴다.
5. 사용자에게는 PR 링크와 함께 **"머지할까요?"만** 묻는다. 리뷰 요청·assignee 지정 같은 GitHub 쪽 절차를 사용자에게 요구하지 않는다.
6. 승인("머지해", "머지 승인" 등)을 받으면 Claude가 직접 머지한다: `bash /Users/euihyeon/dev/voltron-personal/scripts/gh-personal.sh pr merge <번호> --repo thewronghand/filmstrip --merge --subject "<요약> 머지" --body ""`. **merge commit만 쓴다 — squash·rebase 금지**(작업 커밋을 그대로 남기는, 이전 `--no-ff`와 같은 이력). 머지 커밋도 한국어 제목 한 줄이라 `--subject`·빈 `--body`를 준다. 머지 승인은 머지와 배포를 함께 허락한 것이라 다시 묻지 않는다.
7. 머지 후 `git fetch origin`, merge 커밋의 Vercel 배포가 성공했는지 확인해 보고한다.

**Claude 표기 금지** — 커밋 메시지, PR 제목·본문, 머지 커밋 어디에도 Claude/Anthropic 관련 문구를 넣지 않는다. "Generated with Claude Code", `Co-Authored-By: Claude`, `claude-projects-attribution` 주석, "Requested by … · project thread" 줄, claude.ai 세션·스레드 링크 모두 해당한다(Claude Code 자체 표기는 `~/.claude/settings.json`의 `attribution`을 빈 값으로 꺼 두었다). 커밋은 한국어 제목 한 줄(body 금지).

## 구조

```
filmstrip/
  CLAUDE.md               ← 이 파일
  filmstrip-workflow/     ← 하네스 (voltron-personal git이 추적)
    planning/             ← 기획 정본
    why-tho/              ← 설계 결정 이유
    lessons/              ← 막힌 지점·시행착오
    exec/                 ← Codex executor 지시서·보고·로그
    hooks/ settings.json sync-claude.sh
  filmstrip-code/         ← 코드 레포 (독립 git, Next.js 앱 루트)
```

## 작업 하네스

- **큰 작업**: `/ralph` — 태스크 분해(사용자 승인) → 구현(5개+ 파일은 Codex executor `codex exec` gpt-6.1-terra max, 작으면 메인) → `reviewer` 독립 리뷰 루프. 정본 [`../guides/codex-executor.md`](../guides/codex-executor.md).
- **구현 후 리뷰**: 5개 파일 이상/탐색 필요한 변경은 `reviewer` 에이전트로 diff 기반 리뷰.
- **화면 확인**: `filmstrip-code/.claude/launch.json`의 dev 서버를 built-in browser로 띄워 실제 화면에서 판정한다.
- **DB 마이그레이션**: Supabase CLI(`pnpm exec supabase`, devDependency, 운영 프로젝트에 link됨). 새 SQL은 `supabase/migrations/000N_이름.sql`로 쓰고 `pnpm exec supabase db push --remote --dry-run`으로 확인 → 사용자에게 무엇이 바뀌는지 알리고 동의를 받은 뒤 `--yes`로 적용(운영 변경이라 CLI가 에이전트 실행에 동의를 요구한다). 0001~0005는 SQL Editor로 적용 후 2026-11-25 이력만 repair. 검증 쿼리는 `supabase/checks/`(push 대상 아님).
- **훅**: 보호 브랜치 가드 + 컨벤션 경고 (`filmstrip-workflow/hooks/`).
