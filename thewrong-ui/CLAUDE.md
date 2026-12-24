# thewrong-ui (@thewrong/ui)

개인 React UI 컴포넌트 라이브러리. 사이드프로젝트에서 `npm install @thewrong/ui` 후 슥슥 꺼내쓰는 게 목적.

> 컴포넌트를 만들고 고치는 규칙(필수 파일, 이름표, 토큰, 예제, 생성 문서)의 정본은 코드 레포의 `AGENTS.md`다. 작업 전에 함께 읽는다. 이 문서는 그 밖의 정책과 작업 절차를 정한다.

## Critical Rules (절대 규칙)

> 위반 시 빌드는 통과해도 publish 후 소비자가 깨진다.

1. **`any` 금지** — `unknown` 또는 구체 타입. (table/select의 forwardRef 제네릭 우회용 `<T = any>`만 알려진 예외)
2. **폴더 밖 import는 절대경로 `@/`** — 같은 폴더 형제(`./types`)만 상대경로 허용. `../` 상위 참조 금지. (내부 서브폴더가 있는 table·select가 자기 모듈 안에서 쓰는 `../`만 예외)
3. **번들 의존성 정책** — 무거운 의존(motion·@floating-ui·react-hot-toast·@dnd-kit·@tanstack/react-virtual·date-fns)은 **optional peer + vite external**. 가벼운 필수(lucide-react·clsx·tailwind-merge)만 **dependency(번들 포함)**. 셋(peer 선언 / external 배열 / dependency)이 항상 정합해야 함.
4. **dedupe 동기화** — 싱글톤성 peer를 추가하면 `vite.config.ts` dedupe + `.storybook/main.ts` viteFinal dedupe **양쪽 모두**에 등록하고, 소개 사이트가 쓰는 패키지면 `site/vite.config.ts`에도 등록. 빠지면 인스턴스가 갈라져 런타임 버그(toast 큐/floating 컨텍스트 분리). → `thewrong-ui-workflow/lessons/2026-06-13-floating-ui-dedupe-gap.md`
5. **빌드 성공 ≠ 노출** — 새 컴포넌트는 `src/index.ts`의 `export * from`까지 확인. 누락해도 빌드는 통과한다.

## 작업 하네스

- **세션 연결**: 작업 내용이 확정되면 `/voltron-bus-spoke`로 이 세션을 personal 버스에 연결할지 사용자에게 **제안한다** (연결명 `ui-작업명`, 티켓 없음). 작업 세션은 `voltron-bus-spoke`(connect·reconnect·send만), 허브 관제 스킬 `voltron-bus`는 허브 세션 전용. 규칙 상세는 상위 `voltron-personal/CLAUDE.md`.
- **큰 작업**: `/ralph` — 태스크 분해(사용자 승인) → 메인 구현 → `reviewer` 독립 리뷰 루프. executor 없음.
- **구현 후 리뷰**: 모든 PR은 아래 [리뷰 루프](#리뷰-루프)를 거친다. `/ralph`의 리뷰 단계도 이 절차로 한다.
- **클라우드 스레드**: 이 레포(`thewronghand/voltron`)를 프로젝트에 붙여 두고 루트 `CLAUDE.md`, 이 문서, `thewrong-ui-workflow/`를 직접 열어 읽는다(2026-12-24 사용자 결정). 훅은 돌지 않으므로 `npm run check`로 대신한다. 브라우저를 찾지 못해 실패하면 [`cookbook/클라우드-브라우저-연결.md`](thewrong-ui-workflow/cookbook/클라우드-브라우저-연결.md)대로 연결한다. 세션 연결(버스)과 `github-personal` SSH 별칭은 맥 전용이라 클라우드에서는 건너뛴다.
- **훅**: 편집 시 prettier + 컨벤션 체크(any/상대경로) + typecheck 자동 실행 (`thewrong-ui-workflow/hooks/`).
- **지식 축적**:
  - 같은 실수 반복 → `thewrong-ui-workflow/lessons/`에 "증상 → 원인 → 교훈"
  - 복잡한 설계 결정 → `thewrong-ui-workflow/why-tho/`에 상황·판단·근거
  - 반복되는 컴포넌트 패턴·체크리스트 → `thewrong-ui-workflow/cookbook/`
  - 하네스는 실패에서 자란다 — 가상의 미래가 아니라 실제 발생한 것에만 규칙·훅 추가. (메타 원칙: `voltron-personal/bootstrap/`)

## 리뷰 루프

PR을 머지할 준비가 됐다고 알리기 전에 돌린다. 코드 레포 `AGENTS.md`의 리뷰 문단과 다르면 이 절을 따른다. 리뷰어의 기준과 판정 형식은 [`thewrong-ui-workflow/agents/reviewer.md`](thewrong-ui-workflow/agents/reviewer.md)가 정본이다.

1. 변경을 커밋하고 `npm run check`를 통과시킨다. 화면이 바뀌었으면 전과 후를 찍어 비교하고 의도하지 않은 변화부터 없앤다.
2. **라운드마다 새 에이전트**에게 맡긴다. 지금 대화를 이어받는 에이전트나 앞 라운드의 리뷰어를 다시 쓰지 않는다. 어떤 에이전트를 쓰든 위 정본 파일의 절대 경로를 주고 그 기준과 형식을 따르라고 한다. 이름이 `reviewer`여도 환경에 따라 공통 reviewer(CRITICAL/HIGH 기준)가 잡히므로, blocker/major/minor 형식이 아닌 판정은 무효로 보고 다시 맡긴다. Codex의 `reviewer`는 읽기 전용이라 임시 폴더에서 검사를 돌리지 못하므로 쓰지 않는다.
   - 넘긴다: 코드 레포와 하네스 레포의 절대 경로, 기준 커밋(대상 브랜치에서 갈라진 곳)과 대상 커밋의 전체 해시, 바뀐 파일 수, 요구사항과 완료 조건, 돌린 검사와 돌리지 못한 검사(클라우드면 브라우저 연결 방법도). 두 번째 라운드부터는 앞 라운드의 판정 원문과 받아들이지 않은 지적의 근거도 넘긴다.
   - 넘기지 않는다: 왜 그렇게 구현했는지, 어떤 대안을 버렸는지.
3. FAIL이면 지적이 사실인지 확인하고 고친다. 코드의 결함을 고쳤으면 회귀 테스트를 함께 넣고, 수정을 되돌리면 그 테스트가 실패하는지 확인한다. 사실이 아닌 지적은 고치지 않고 근거를 적어 둔다.
4. 전체 변경분을 다시 2번부터 맡긴다. PASS(blocker·major 0건)까지 반복하고 상한은 없다. PR의 CI가 실패한 채로는 머지할 준비가 됐다고 알리지 않는다. 남은 minor는 고치지 않아도 되지만, PASS 뒤에 변경분을 바꿨으면 다시 리뷰를 받는다.
5. 판정에 "화면에서 확인할 것"이 있으면 화면을 찍어 확인한다.
6. PR 본문에 라운드 수, 무엇이 나와 고쳤는지, 남긴 minor와 이유를 적는다.

같은 원인의 blocker나 major가 두 번째 나오면(`[미이행]` 포함) 고치던 방향부터 다시 따진다. 다음은 멈추고 근거와 함께 사용자에게 묻는다: 같은 원인이 세 번째 나옴, 두 리뷰어의 요구가 서로 반대라 함께 지킬 수 없음, 요구사항을 바꾸거나 새 권한이 필요함.

**화면 비교** — 기준 커밋과 대상 커밋에서 각각 Storybook을 띄우고(`npm run dev -- -p <포트> --ci`) 찍은 뒤 비교한다. 옵션이 없으면 기본 테마만 찍히므로, 테마 CSS나 여러 테마에 걸친 스타일을 바꿨으면 `--theme <이름>,<이름>`이나 `--theme all`을 붙인다. 다른 테마는 `<폴더>/<테마>/` 아래에 저장되고, 비교는 폴더째로 한다.

```bash
node scripts/qa/snap-stories.mjs --port <포트> --out <폴더> --mode both --filter <스토리 id나 title의 일부> [--theme all]
node scripts/qa/diff-snaps.mjs <전 폴더> <후 폴더>
```

## 정체성

- **소비자**: 의현 개인 사이드프로젝트들 (synapse, escapist, tarot 등)
- **배포**: npm publish (`@thewrong/ui`)
- **git**: 개인 계정 `thewronghand` / `penfreak77@gmail.com` (local config로 설정됨, remote는 `github-personal` SSH host alias 사용)

## 기술 스택

- **Vite (lib mode)** — ES + CJS 듀얼 번들, `vite-plugin-dts`로 `.d.ts` 생성
- **React 19** — peerDependency (`>=18`), 번들에서 external
- **Tailwind CSS v4** — `@tailwindcss/vite`, `@theme`로 토큰 등록
- **Storybook 10** — 컴포넌트 개발/문서/시각 테스트 (`npm run dev` → :6006)
- **Vitest** — `unit` 프로젝트(node 환경, Playwright로 브라우저를 여는 QA 테스트 포함)를 `npm run check`와 CI가 돌린다. 스토리 기반 `storybook` 프로젝트는 필요할 때 따로 돌린다

## 스타일링 & 테마

- **CSS 자체포함**: 빌드 시 모든 스타일을 단일 CSS로 번들 (`cssCodeSplit: false`).
  소비자는 `import "@thewrong/ui/styles.css"` 한 줄이면 됨 — Tailwind 설치 불필요.
- **토큰 2계층** (avocado 방식, 결정: `thewrong-ui-workflow/why-tho/2026-11-13-토큰-체계를-avocado-방식으로-재설계.md`):
  - 프리미티브 `src/styles/primitives.css` — `--p-*` (색 스케일·radius·글자·그림자·모션 원료). 유틸을 만들지 않는다.
  - 시맨틱 `src/styles/semantic.css` — 변수명이 곧 유틸(`--color-bg-surface` → `bg-bg-surface`, `rounded-control-medium`, `h-control-*`, `shadow-overlay`, `z-floating` 등). `.dark`에서 시맨틱만 재정의.
  - 컴포넌트는 **시맨틱만** 쓴다. `dark:` variant·프리미티브·Tailwind 기본 팔레트·hex 금지 — `npm run check:tokens`가 막는다(기준선 래칫).
  - 다크: `.dark` 클래스 하나(포털 컴포넌트까지 덮으려면 `<html>`에). 소비자는 시맨틱 변수를 `styles.css` 뒤에서 오버라이드한다.
  - 배포: `./styles.css`(자체포함 컴파일본) + `./tokens.css`(소비자 Tailwind용 `@theme` 소스).
  - 커스텀 유틸을 새로 쓰면 `src/lib/utils.ts`의 `cn` 그룹에도 등록한다(안 하면 className 병합이 무음 실패).

## 컴포넌트 구조 (컨벤션)

각 컴포넌트는 `src/components/<name>/` 폴더에 다음 패턴으로 작성:

```
components/<name>/
  types.ts          # Props 타입 (discriminated union 등). 길어질 때 나눈다
  utils.ts          # Tailwind 클래스 매핑 함수 (variant/size/appearance). 필요할 때만
  <Name>.tsx        # 컴포넌트 본체 (forwardRef 권장)
  <Name>.stories.tsx
  guide.md          # 문서 생성에 쓰는 설명
  examples/basic.tsx  # 대표 예제 (스토리와 소개 사이트가 함께 쓴다)
  index.ts          # public export
```

- `src/index.ts`에서 `export * from "./components/<name>"`로 노출
- 빠진 필수 항목은 `npm run check:components`가 알려 준다. 절차는 코드 레포 `AGENTS.md`
- **기존 Button** 컴포넌트가 레퍼런스 구현 (variant×appearance×size 매핑, forwardRef, button/anchor 분기)

## 컴포넌트 이관 원칙

- 검증된 기존 구현을 **거의 그대로 복사**하는 방향 (재작성 X, 빠른 이전 우선)
- 내부 의존(`overlay-stack`, `portal`, click-outside 훅 등)은 라이브러리 내부로 함께 가져옴
- 의존성 낮은 것부터 이관 (Tier 0 → Tier 3).

## 정책의 명시화 (암묵지 → 명시지)

**기술적 한계나 의도적 디자인 결정으로 "정책으로 우회한" 제약**들이 있다
(예: 모달 너비는 고정 — 동적 너비가 중앙정렬 transform과 충돌 / 서브뷰 콘텐츠 높이 ≤ 부모 높이).
1인 개발 때는 머릿속 암묵지였지만, 라이브러리는 남(미래의 나 포함)이 쓰므로 **명시지로 만든다.**

- 강도: **문서화 중심** (타입 강제·런타임 차단보다 유연성 우선). 위반 여지는 남기되 납득시킨다.
- 형식: **제약 + 이유 + 대안**을 담백하게. "실패/한계" 같은 변명조 단어 없이 중립적 설계 제약으로.
  - 예: "너비는 고정한다 — 동적 너비는 중앙정렬 transform과 충돌해 모션이 부자연스럽다. 폭이
    변하면 `widthPx`로 고정할 것."
- 위치: 컴포넌트/prop **JSDoc** + Storybook **story description**(권장/안티패턴을 나란히).

## 코딩 스타일 (전역 규칙 상속)

- import 경로: 절대경로 `@/` (예외는 위 Critical Rules 2번)
- `any` 금지 — `unknown` 또는 구체 타입
- 주석/커밋 한국어, 커밋은 제목 한 줄만
- Prettier

## 명령어

```bash
npm run dev          # Storybook 개발 서버 (:6006)
npm run build        # 라이브러리 빌드 (dist/)
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run docs         # 문서 생성 (llms.txt, docs/)
npm run check        # 위 검사 + 토큰·컴포넌트·문서 검사 + 단위 테스트. PR과 publish에서도 돈다
```

## Git 전략

**브랜치는 `main`만** — `develop`은 0.16.1을 끝으로 폐기했다(2026-12-24 사용자 결정, 개발계가 없어 의미가 없음. 공통 `git-workflow.md`의 develop 단계 예외). `origin/main`에서 작업 브랜치를 따고 `main` 대상 PR을 연다. `main` 직접 작업 금지.

- 리뷰 루프 PASS 뒤 PR 링크와 함께 머지 승인을 묻고, 승인받으면 Claude가 merge commit으로 머지한다. 머지 커밋도 제목 한 줄이다(맥: `bash /Users/euihyeon/dev/voltron-personal/scripts/gh-personal.sh pr merge <번호> --repo thewronghand/thewrong-ui --merge --subject "<한국어 제목> 머지 (#<번호>)" --body ""`. 클라우드: `gh api`로 `PUT /repos/thewronghand/thewrong-ui/pulls/<번호>/merge`에 `merge_method=merge`, `commit_title`, 빈 `commit_message`를 준다).
- 커밋과 PR 제목·본문, 머지 커밋에 Claude/Anthropic 표기와 세션·스레드 링크를 넣지 않는다(루트 `CLAUDE.md`의 "커밋"). 도구 안내가 붙이라고 해도 이 규칙이 우선한다.
- **main 보호**: GitHub 규칙 "main 보호"가 걸려 있다. PR로만 바뀌고 `check`, `browsers (firefox)`, `browsers (webkit)`가 통과해야 머지되며, 관리자 계정도 예외가 없다. CI 작업 이름을 바꾸면 규칙의 이름도 함께 바꾼다. 안 바꾸면 모든 PR이 머지되지 않는다.
- **릴리즈 태그**: npm 배포가 확인되면 묻지 않고 태그를 단다(2026-12-24 사용자 결정). `npm view @thewrong/ui@<버전> gitHead`가 가리키는 커밋에 `v<버전>`을 단다. 그 커밋이 `origin/main` 이력에 없거나, 그 커밋의 `package.json` 버전이 다르거나, 같은 이름의 태그가 이미 있으면 달지 않고 묻는다. 클라우드에서는 태그를 올릴 수 없으므로 맥에서 단다: `bash /Users/euihyeon/dev/voltron-personal/scripts/gh-personal.sh api repos/thewronghand/thewrong-ui/git/refs -f ref=refs/tags/v<버전> -f sha=<커밋 전체 해시>`
- 변경은 `CHANGELOG.md`의 "다음 버전" 아래에 적는다. 앱이 고쳐야 할 것은 "앱에서 바꿀 것"에 적는다.

remote는 `github-personal` SSH host alias 사용 (`thewronghand` / `penfreak77@gmail.com`).

## 주의

- `.envrc` (GH_TOKEN 등)는 절대 커밋 금지 — `.gitignore`에 포함됨
- `package.json`의 `repository.url`은 `thewronghand` 계정으로 맞춰져 있음
- `exports["./styles.css"]` 경로(`dist/ui.css`)가 vite 산출물명과 일치하는지 빌드 후 확인
