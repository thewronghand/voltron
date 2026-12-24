# Claude 프로젝트 초기설정 (개인 프로젝트 공통)

> claude.ai의 **Claude 프로젝트**(코디네이터 + 스레드)로 voltron-personal 아래 개인 프로젝트를 돌릴 때의 첫 세팅 참고서.
> thebooth(2026-12-05, 세팅 없이 시작했다가 절차가 망가짐)와 filmstrip(2026-12-07, 세팅부터 시작)에서 겪은 것을 일반화했다.
> `<project>`는 컨테이너 폴더 이름(예: `filmstrip`, `thebooth`).

## 1. 스레드는 맥 폴더에서 Remote Control로 돌린다 (가장 중요)

- **모든 작업 스레드를 맥의 `~/dev/voltron-personal/<project>` 폴더에서 Remote Control로 실행한다.** 프로젝트의 기본 장치·폴더를 이 경로로 잡아 둔다.
- **클라우드 컨테이너 금지 이유**: 클라우드는 코드 레포만 클론한다. 그런데
  - `CLAUDE.md`·`.claude/`(reviewer 에이전트, `/ralph`, 훅)는 코드 레포 `.gitignore`로 빠져 있고,
  - `<project>-workflow/`(기획·실행 기록·규칙)는 다른 레포(voltron-personal)에 있고,
  - 아직 커밋하지 않은 기획·실행 기록은 맥에만 있다.
  그래서 클라우드 스레드는 하네스 없이 일한다. thebooth에서 실제로 workflow 문서를 안 읽고, 리뷰 루프를 건너뛰고, PR 방식이 아닌데 PR을 만들어 리뷰 안 된 코드가 main에 들어갔다.
- 맥 폴더에서 돌리면 상위 `CLAUDE.md`(전역 → voltron-personal → 컨테이너)가 자동 상속되고 `voltron-personal/.claude/settings.local.json` 권한도 그대로 걸린다.
- 스레드가 자기가 클라우드에서 돌고 있다고 판단되면(워크플로 폴더가 없음) 작업하지 말고 멈춰서 보고한다.
- **예외 — thewrong-ui** (2026-12-24 사용자 결정): 클라우드 스레드로 돌린다. 하네스 레포를 프로젝트에 붙이고, 프로젝트 지침에서 하네스의 `CLAUDE.md`와 `thewrong-ui/`를 읽게 한다(2절의 "지침은 비운다"도 예외).

## 2. 프로젝트 지침은 비우고, 규칙은 프로젝트 메모리에

- claude.ai 프로젝트 지침(Instructions)은 비워 둔다. 규칙의 정본은 로컬 `CLAUDE.md`·`<project>-workflow/`이고, 지침에 사본을 두면 둘이 어긋난다.
- 대신 **프로젝트 메모리**에 다음을 적어 둔다: 맥 폴더 경로, 아래 3~5절의 워크플로 규칙, 필독 파일 목록, 알려진 문제.
- 코디네이터는 다른 Claude 프로젝트의 채팅·스레드를 읽지 못한다. 이전 프로젝트에서 배운 게 있으면 이 문서를 가리키거나 내용을 붙여 준다.

## 3. 권한 설정 — `voltron-personal/.claude/settings.local.json`

- auto 모드인데 허용 규칙이 없으면 push·스크린샷까지 매번 승인을 묻는다(thebooth 초기). voltron-personal 전체에 걸리므로 새 프로젝트도 이 아래에 두면 이미 적용된다.
- 현재 allow (2026-12-07):
  - `Edit`·`Write`: `//Users/euihyeon/dev/voltron-personal/**`
  - `mkdir`·`mv`: voltron-personal 하위
  - git: `git add/commit/push *`, `git -C /Users/euihyeon/dev/voltron-personal/* add/commit/push *`
  - **force push 전부 허용**: `git push --force`·`-f`·`--force-with-lease` 와 각각의 `git -C * push ...` 형태 (2026-12-07 사용자 결정 "생각보다 자주 씀"). deny는 비어 있다.
  - gh 래퍼: `bash /Users/euihyeon/dev/voltron-personal/scripts/gh-personal.sh pr *` (절대경로 그대로 써야 매칭된다)
  - `screencapture *`
- **이 파일은 auto 모드에서 Claude가 직접 쓸 수 없다.** Claude는 `jq` 명령이나 `cp` 명령을 뽑아 주고, 사용자가 터미널에서 실행한다.
- 허용 규칙이 있어도 auto 모드의 자체 안전 판단으로 막힐 수 있다. 그때는 우회하지 말고 사용자에게 명령을 건네 직접 실행하게 한다.

## 4. gh는 개인 래퍼로

- 맥의 gh 활성 계정은 회사 계정이다. 개인 레포는 `bash /Users/euihyeon/dev/voltron-personal/scripts/gh-personal.sh <args>`로 실행한다(개인 토큰을 주입, 활성 계정은 안 바꿈).
- `GH_TOKEN=$(...) gh ...` 형태는 allow 규칙에 매칭되지 않아 매번 승인을 묻는다.

## 5. 워크플로 규칙

- **필독**: 작업 전에 `~/.claude/CLAUDE.md`, `voltron-personal/CLAUDE.md`, `<project>/CLAUDE.md`, `<project>-workflow/planning/`의 기획 정본과 해당 주제 문서, 이어서 하는 작업이면 `<project>-workflow/exec/<작업명>/README.md`를 먼저 읽는다. 공통 절차는 [`git-workflow.md`](git-workflow.md), [`codex-executor.md`](codex-executor.md), `.claude/commands/ralph.md`.
- **브랜치**: `origin/main`에서 `feat/*`·`chore/*`를 딴다. `main` 직접 작업 금지(develop 유무는 프로젝트 CLAUDE.md를 따른다).
- **리뷰 루프**: 큰 작업은 `/ralph` Phase 0(태스크 분해) 사용자 승인 → 구현(5개+ 파일은 서브에이전트에 지시서로 위임 — Codex는 2026-11-24부터 사용 불가) → 메인이 게이트(lint·typecheck·test·build)를 직접 돌려 EXIT 확인 → `reviewer` 에이전트를 구현 의도 없이 무히스토리로 → CRITICAL·HIGH 0개(PASS)까지 반복. 루프가 막히면 미봉책으로 진행하지 말고 멈춰서 상황과 선택지를 보고한다.
- **머지 방식은 프로젝트 CLAUDE.md에 둘 중 하나로 정해 적는다.** 어느 쪽이든 사용자 승인은 머지 한 번이고, push·운영 DB 변경 등 되돌리기 어려운 단계는 승인 후.
  - **로컬 머지** (지금 쓰는 프로젝트 없음 — thebooth는 2026-12-09 PR 머지로 옮김): PR은 만들지 않는다. reviewer PASS → 사용자에게 머지 승인 요청 → 로컬 `git merge --no-ff` → push. **"머지해"는 머지와 push를 함께 허락한 것**이라 push를 따로 묻지 않는다.
  - **PR 머지** (filmstrip·thebooth 2026-12-09~, thewrong-ui): reviewer PASS → 브랜치 push → gh 래퍼로 PR 생성 → 사용자에게 "머지할까요?"만 묻기 → 승인 시 Claude가 `gh pr merge <번호> --merge --subject "<한국어 제목>" --body ""`(merge commit, squash·rebase 금지. 빈 `--body`가 없으면 머지 커밋에 GitHub 기본 본문이 들어간다)로 직접 머지 → 배포가 있으면 배포 확인. **사용자에게 GitHub에서 확인·리뷰·머지하라고 넘기지 않는다** — 이 문장 없이 PR로 바꾸면 스레드가 "확인하고 머지해 주세요"에서 멈춘다. 예: `filmstrip/CLAUDE.md`의 "머지 절차", `thebooth/CLAUDE.md`의 "git·PR 절차".
- **커밋**: 한국어 제목 한 줄. body·Co-Authored-By·Claude 서명·세션 링크 금지. PR을 쓰는 프로젝트는 PR 제목·본문·머지 커밋에도 Claude/Anthropic 표기("Generated with Claude Code", `claude-projects-attribution` 주석, 프로젝트 스레드 링크)를 넣지 않는다.
- **실행 기록**: `<project>-workflow/exec/<작업명>/`에 `rN-지시.md`·`rN-보고.md`, README 표에 라운드·리뷰 결과. 하네스 레포(voltron-personal)는 `main`에 직접 커밋·push해도 된다.

## 6. 알려진 문제

- **RC 세션에서 `screencapture`가 실패한다**("could not create image from display"). 화면 기록 권한이 다른 claude.app 경로에 걸려 있는 것으로 추정. 사용자는 권한을 이미 켜 두었으니 다시 켜 달라고 하지 않는다. 스크린샷은 computer-use `app_screenshot`(앱 창 캡처)으로 찍는다.
- 새 워크트리는 의존성 설치부터(예: thebooth는 `uv sync`, Node 프로젝트는 `pnpm install`).

## 7. 공개 레포 주의 (filmstrip에서 배운 것)

- **CLAUDE.md의 공개 여부 표기를 실제와 대조한다.** filmstrip은 CLAUDE.md에 "비공개"라고 적혀 있었지만 코드 레포 `thewronghand/<project>`와 하네스 레포 `thewronghand/voltron`이 **둘 다 PUBLIC**이었다(의도한 것). 점검: `bash scripts/gh-personal.sh repo view thewronghand/<repo> --json visibility`.
- **하네스 레포도 공개다.** `exec/`에 남기는 스크린샷·로그가 그대로 공개된다. 커밋 전에 이미지를 열어 본다.
  - 남의 사진(핀터레스트 등 시험용 이미지), 식별 가능한 인물 얼굴, 개인 사진이 찍힌 스크린샷은 커밋하지 않는다. 화면 확인은 색 블록·자체 제작 이미지로 하거나, 스크린샷을 레포 밖에 둔다.
  - 비밀 키·토큰·`.env` 값도 같은 이유로 확인한다(`grep -rE 'eyJ|sk_|SECRET|BEGIN .*KEY|AKIA'`).
  - 이미 push했다면: 파일 삭제 커밋만으로는 이력에 남는다. 직후라면 커밋을 다시 써서 `git push --force-with-lease=main:<이전 해시> origin main`. GitHub는 지운 커밋을 해시 주소로 한동안 보여 줄 수 있다.

## 8. reviewer를 프로젝트에 맞게 덮어쓰기

- 공통 `voltron-personal/.claude/agents/reviewer.md`는 thewrong-ui(라이브러리) 기준이라 앱 프로젝트에는 맞지 않는다. 공통 파일은 다른 프로젝트도 쓰므로 고치지 않는다.
- 대신 `<project>-workflow/agents/reviewer.md`에 프로젝트 전용 reviewer를 두고, `sync-claude.sh`가 공통 에이전트를 복사한 **뒤에** 덮어쓰게 한다:
  ```bash
  # 프로젝트 전용 에이전트 — 같은 이름의 공통 에이전트를 덮어쓴다
  if [ -d "$WORKFLOW_DIR/agents" ]; then
    cp "$WORKFLOW_DIR/agents/"*.md "$CODE_REPO/.claude/agents/"
  fi
  ```
- `.claude/hooks/auto-sync-claude.sh`는 `*-workflow/agents/*` 편집도 감지해 해당 프로젝트만 sync한다(2026-12-07 추가). 공통 에이전트를 고치면 전체 sync가 돌고, 각 프로젝트 sync가 다시 전용 reviewer로 덮어쓴다.
- 전용 reviewer의 Criteria는 프로젝트 CLAUDE.md의 절대 규칙(보안·데이터·디자인·성능 규칙)에서 뽑는다. 예: `filmstrip/filmstrip-workflow/agents/reviewer.md`.

## 9. 새 프로젝트 첫 세팅 체크리스트

1. [ ] 컨테이너 `voltron-personal/<project>/`에 `CLAUDE.md`·`<project>-workflow/`·`<project>-code/`가 있는지(구조는 루트 `CLAUDE.md`).
2. [ ] Claude 프로젝트의 기본 장치·폴더를 맥 `~/dev/voltron-personal/<project>`로. 프로젝트 지침은 비움.
3. [ ] 프로젝트 메모리에 2절 내용(폴더 경로, 워크플로 규칙, 필독 파일, 알려진 문제) 저장.
4. [ ] 코드 레포·하네스 레포 원격과 공개 여부 확인 → CLAUDE.md 표기와 일치시킴.
5. [ ] 코드 레포 `.gitignore`에 `.claude/`·`CLAUDE.md`·`AGENTS.md`가 있는지.
6. [ ] `bash <project>-workflow/sync-claude.sh`로 `.claude/` 동기화. reviewer가 thewrong-ui 기준이면 8절대로 전용 reviewer 추가.
7. [ ] 프로젝트 CLAUDE.md에 머지 방식(로컬 `--no-ff` 또는 PR 머지 — 5절)과 브랜치(develop 유무) 명시.
8. [ ] 하네스 레포의 미커밋 기록(planning·exec) 커밋 — 7절대로 이미지·비밀 확인 후.
9. [ ] 운영 DB 등 대기 중인 운영 변경의 실제 상태 확인(예: 마이그레이션은 `migration list --remote`로 이미 적용됐는지).
10. [ ] 오래된 사본(예: 컨테이너의 `AGENTS.md`)이 CLAUDE.md와 어긋나면 표시해 두거나 정리.
