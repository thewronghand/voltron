<!-- AUTO-GENERATED — CLAUDE.md + .codex/agents-appendix.md 에서 생성. 직접 수정 금지 (scripts/gen-agents-md.sh) -->
# voltron-personal — 개인 프로젝트 공통 하네스

> 이 레포는 [@thewronghand](https://github.com/thewronghand)의 **개인 프로젝트 하네스 모노레포**다.
> 각 개인 프로젝트(thewrong-ui, synapse, escapist, tarot 등)의 작업 규칙·에이전트·훅·실패기록을 한 곳에서 관리한다.
> 전역 규칙(`~/.claude/CLAUDE.md`)도 그대로 적용됨.

---

## Critical Rules

- **import 절대경로 `@/` 강제** — 폴더 밖 참조 한정. 같은 폴더 형제(`./types`)는 허용.
- **`any` 타입 금지** — `unknown` 또는 구체 타입.
- **보호 브랜치(`main`/`develop`) 직접 작업 금지** — git 전략은 [`guides/git-workflow.md`](guides/git-workflow.md).

## 코딩 원칙 (디폴트 잣대, 위쪽이 우선)

- **KISS** — 가장 단순한 방법으로. 영리한 코드보다 명료한 코드.
- **YAGNI** — 지금 필요 없는 추상화·옵션을 미리 만들지 않는다.
- **Rule of Three** — 같은 패턴이 세 번 등장할 때 추상화. 두 번까진 중복이 낫다.
- **DRY** — Rule of Three 충족 후 적용.
- **Boy Scout Rule** — 만진 코드만 살짝 깨끗하게. 안 만진 코드는 손대지 않는다(스코프 폭주 방지).

## 커밋

- **제목 한 줄만** — body, Co-Authored-By 트레일러 금지.
- 브랜치 전략: [`guides/git-workflow.md`](guides/git-workflow.md) (`main` + `develop` + `feat/*` 3종, 공통).

## 오케스트레이션

복잡한 작업은 전문 에이전트에 위임. 메인 컨텍스트를 깨끗하게 유지.

- **`/ralph`** — 큰 작업 태스크 분해(사용자 승인) → 구현(executor 또는 메인) → `reviewer` 독립 리뷰 루프.
- **executor = Codex CLI (`codex exec`, gpt-6.1-terra max)** — 5개 이상 파일 수정, 탐색·시행착오 예상, 구현이 길어질 때 위임한다. 1~4파일·리뷰 minor·스파이크는 메인이 직접. 실행 명령·지시서 계약·샌드박스 경로는 [`guides/codex-executor.md`](guides/codex-executor.md)가 정본이다 (시험 운용 2026-11-12~, 회사 voltron 방식 이식).
- **`reviewer`** — 구현 후 diff 기반 독립 리뷰. 구현 의도 미전달(자가평가 편향 방지). executor가 코드를 바꿨으면 완료 보고 전 필수, PASS까지 반복(상한 없음, 반복 정체·충돌·사용자 판단 필요 시 에스컬레이션).

## inter-session — 세션 간 작업 관리 (`/voltron-bus`)

개인 프로젝트 세션들을 한 곳에서 총괄하기 위해 inter-session 버스를 쓰되, **직접 쓰지 않고 `/voltron-bus` 와치 레이어를 경유한다** (회사판 voltron-bus의 정제 사본. inter-session 플러그인은 무수정). 스크립트: [`scripts/voltron-bus.py`](scripts/voltron-bus.py).

**채널 격리** — 개인 작업은 **personal 채널(port 9474)** 단일 버스를 쓴다. 회사 작업(voltron 채널 9473)과 물리적으로 분리돼 broadcast가 넘나들지 않는다. 회사판과 로직은 동일하고 상단 설정(채널·sessions 경로·registry)만 personal로 교체돼 있다.

**허브-스포크** — 개인 허브 세션 하나가 관제하고, 각 작업 세션이 personal 버스에 붙는다. 허브에서 list/send로 상태를 묻는다.

- **허브도 버스에 연결한다 (`personal-main`)** — 회사판 `voltron-main`과 대칭. 버스는 연결된 세션끼리만 메시지가 오가므로, 허브가 붙어 있지 않으면 작업 세션이 `send`로 **보고할 대상이 없다**. 허브를 `voltron-bus connect personal-main --label "관제 허브"` 로 연결하고 출력된 모니터 커맨드를 Monitor(persistent)로 띄워 보고를 수신한다. 작업 세션은 `send personal-main "status: ..."` 로 허브에 보고한다. 단 허브는 **작업이 아니므로 sessions/ongoing 일지를 만들지 않고**(registry+라이브로만 존재), `revive-ongoing` 자동부활 대상도 아니다. 재부팅 후 허브는 수동으로 다시 connect 한다.
- **auto-start off** — 관리 대상 세션만 버스에 남긴다.
- **작업 세션 연결 규칙**: 작업 내용이 확정되면 사용자에게 "이 세션을 연결할까요?"라고 **명시적으로 묻는다**. 임의 연결 금지.
- **연결 이름 = `프로젝트-작업명`** (소문자/하이픈, 40자 이내). **개인 프로젝트는 redmine 티켓이 없으므로 티켓 번호를 넣지 않는다** (회사판과의 핵심 차이). 접두사: `ui`(thewrong-ui)/`escapist`/`synapse`/`circuit`/`tarot`/`tc`(tactics-crawler)/`button`(shipping-a-button)/`booth`(thebooth)/`filmstrip`. chore는 `프로젝트-chore-작업명`. 예: `synapse-rag-pipeline`, `ui-chore-deps-bump`.
- **연결은 `voltron-bus connect <연결명>` 경유** — registry-personal.json에 연결명↔cmux세션을 기록해야 `revive`/`reconnect`로 자동 복구된다. 출력된 모니터 커맨드를 Monitor로 띄운다.
- **새 개인 프로젝트를 들일 때** — voltron-bus 설정 불필요(personal 채널 단일, cwd가 `~/dev/voltron-personal/` 하위면 자동). 접두사만 위 목록에 추가.
- **워크트리를 늘릴 때** — 설정 불필요. 연결명에 워크트리 번호를 넣지 않는다(점유 워크트리는 cwd에서 `wt2`로 자동 표시). 전제: 워크트리 디렉토리는 `<코드디렉토리>-N` 패턴.
- **재부팅 후 복구**: cmux `restore-session` → 허브에서 `voltron-bus revive-ongoing`. ongoing만 `claude --resume`으로 부활, completed는 제외돼 RAM을 아낀다. cmux 세션을 여는 것 자체는 수동이며, wrapper가 없애는 건 "연결명·채널을 다시 치는" 수고다.

### 세션 총괄 일지 (`sessions/`)

허브가 [`sessions/`](sessions/)로 작업 이력을 총괄한다. `ongoing/`(진행중)·`completed/`(마무리)가 곧 **voltron-bus의 status 단일 진실 소스**이고, ongoing↔completed 위치가 재부팅 후 자동부활 정책을 결정한다. 운영 방식은 [`sessions/README.md`](sessions/README.md) 참조.

## 하네스 진화

하네스(CLAUDE.md, 훅, 에이전트, 가이드)를 손볼 때는 [`bootstrap/`](bootstrap/)을 먼저 본다.

> **하네스는 실패에서 자란다.** 가상의 미래 요구가 아니라 실제 발생한 실수·혼동·낭비에 대응해서만 규칙·훅·에이전트를 추가한다.

## 구조

각 프로젝트는 **컨테이너 폴더** 안에 정본 `CLAUDE.md` + 워크플로 + 코드 레포를 묶는다.
컨테이너에 물리적으로 중첩되므로 상위 `CLAUDE.md`가 **자동 상속**된다 (코드 레포에 별도 복사 불필요).

```
voltron-personal/
  CLAUDE.md              ← 이 파일 (개인 공통 원칙)
  bootstrap/             ← 하네스 진화 메타원칙
  guides/
    git-workflow.md      ← 공통 git 전략 (main/develop/feat)
  .claude/
    agents/reviewer.md   ← 공통 에이전트
    commands/ralph.md    ← 공통 커맨드
  <project>/             ← 컨테이너 (예: thewrong-ui/, escapist/, synapse/)
    CLAUDE.md            ← 정본 (프로젝트 정체성·정책) ★상위 자동 상속
    <project>-workflow/  ← 하네스 (voltron-personal git이 추적)
      hooks/             ← 프로젝트 전용 훅
      lessons/           ← 실패 기록 (증상→원인→교훈)
      why-tho/           ← 설계 결정 이유
      cookbook/          ← 재사용 패턴·체크리스트
      settings.json      ← 훅 등록 (코드 레포로 sync)
      sync-claude.sh     ← .claude/ 만 코드 레포로 동기화 (자동 실행 — 아래 참조)
    <project>-code/      ← 코드 레포 (.gitignore — 각자 독립 git)
```

> **CLAUDE.md vs .claude/**: 상위 `CLAUDE.md`는 디렉토리 중첩으로 자동 상속되지만, `.claude/`(agents·commands·skills·hooks·settings)는 git 레포 루트 것만 적용돼 상속 안 됨. 그래서 `.claude/`만 코드 레포에 복사한다.
>
> **스킬 sync — 허브/스포크 분리**: 작업 세션(코드 레포)이 버스에 붙으려면 `voltron-bus-spoke` 미니 스킬(connect·reconnect·send만)이 코드 레포 `.claude/skills/`에 있어야 한다(스킬은 상속 안 됨). sync-claude.sh가 정본(`.claude/skills/voltron-bus-spoke/`)을 복사한다. **허브 관제 스킬 `voltron-bus`(list·revive·done)는 복사하지 않는다** — 허브 세션 전용. 미니 스킬을 고치면 sync로 재배포해야 코드 레포에 반영된다.
>
> **정본·공개·자동 sync**:
> - 정본은 voltron-personal(비공개 하네스 레포)이 추적한다. 코드 레포의 `CLAUDE.md`·`.claude/`는 코드 레포 `.gitignore`로 빠져 **공개되지 않는다**.
> - `CLAUDE.md`는 자동 상속이라 코드 레포에 사본조차 두지 않는다 (복사 안 함).
> - `.claude/`는 voltron-personal의 정본 자산(`.claude/agents·commands·skills/voltron-bus-spoke`, `<project>-workflow/{hooks,settings.json}`)을 **편집하면 자동으로** 코드 레포에 sync된다 (`.claude/hooks/auto-sync-claude.sh`). 수동 실행도 가능: `bash <project>/<project>-workflow/sync-claude.sh`.

## 하위 프로젝트

| 컨테이너 | 설명 | 코드 레포 |
|----------|------|-----------|
| `thewrong-ui/` | 개인용 React UI 컴포넌트 라이브러리 (@thewrong/ui) | thewronghand/thewrong-ui |
| `escapist/` | Claude CLI 기반 면접 준비 앱 | thewronghand/escapist |
| `synapse/` | 마크다운 PKM 데스크탑 앱 (Electron+Next, AI 챗봇/RAG) | thewronghand/synapse |
| `circuit/` | UI 플레이그라운드 — UI 자체가 콘텐츠인 실험 갤러리 (Vite+React SPA) | thewronghand/circuit |
| `shipping-a-button/` | 영상 "Shipping a button in 2026…"의 훈수를 전부 수용해 대시보드를 만드는 과설계 실험. 결과물은 측정표 | thewronghand/shipping-a-button |
| `thebooth/` | 노래방 연습용 로컬 앱 — 보컬 제거·키 변경·멜로디 가이드·가사 자막을 입혀 반주기 USB 재생용 파일 생성 | thewronghand/thebooth |
| `filmstrip/` | 필름 스캔본에 촬영 정보 캡션 띠(설정·로고·기종)를 붙여 원본 해상도로 내보내는 개인용 웹앱 (Next.js+Astryx, IndexedDB) | (미생성) |

---

# Codex 세션 부록

> 여기서부터는 Codex 전용 안내다. 위 본문은 CLAUDE.md(정본)와 동일하며, 본문 속 "CLAUDE.md 참조"는 해당 경로의 CLAUDE.md를 그대로 읽으라는 뜻이다 (규칙은 도구 중립).

## 용어·도구 매핑

| 본문 표현 (Claude Code) | Codex에서 |
|---|---|
| reviewer 에이전트 | `.codex/agents/reviewer.toml` 커스텀 에이전트 (동일 정의) |
| `/ralph`, `/new-task`, `/finish-task` 커맨드 | 사용 안 함 |
| TaskCreate / TaskUpdate | Codex plan 도구 |
| inter-session / voltron-bus 연결 | **하지 않는다.** Codex 세션 관제는 Codex 앱 UI(스레드·워크트리)로 한다 |
| Monitor 도구 | 해당 없음 (버스 미사용) |

## 세션 일지 (`sessions/`)

버스 대신 앱으로 관제하더라도 **작업일지 규칙은 동일하게 유지한다**:
작업 내용이 확정되면 `sessions/ongoing/<이름>.md`(이름 규칙은 본문과 동일: `프로젝트-작업명`, 티켓 번호 없음)를 만들고 진행 상황을 갱신한다. 마무리되면 `completed/`로 옮기고 README 보드를 갱신한다.

Claude 세션은 버스 보고를 받은 허브가 일지를 대신 갱신하지만, **Codex 세션은 버스 보고가 없으므로 일지를 스스로 갱신한다.**

## 오케스트레이션

Codex 메인 세션은 본문의 위임 기준대로 구현하고, 구현 완료 후 reviewer 커스텀 에이전트로 diff 기반 독립 리뷰를 돌린다(구현 의도 미전달 — 자가평가 편향 방지).

### 위임받은 executor (`codex exec`로 실행된 세션)

Claude Code 메인이 `codex exec`로 띄운 executor는 역할 에이전트가 아니라 일반 세션이라 이 부록을 그대로 읽는다. 지시서 첫머리에 `역할: executor`가 있으면 그 세션은 **위임받은 실행자**다(절차 정본: `guides/codex-executor.md`).

- 위 오케스트레이션(리뷰 호출·판정)을 적용하지 않는다. 독립 리뷰는 호출한 세션의 몫이다.
- 하위 에이전트(`spawn_agent` 등)를 띄우지 않는다.
- 하는 일은 지시서 범위의 구현, 지시된 게이트 실행, 지시된 보고까지다. 커밋하지 않는다.
- 판정 형식(`Verdict:`·PASS/FAIL)의 파일을 쓰지 않고, 보고에 "PASS"·"독립 리뷰" 같은 판정 표현을 쓰지 않는다. 게이트 EXIT와 관측 사실만 쓴다.

## 하네스 sync

- 정본(CLAUDE.md, `.claude/{agents,commands}`, `*-workflow/{hooks,settings.json}`)을 고치면 Stop 훅(`scripts/auto-sync-codex.sh`)이 턴 종료 시 변경을 감지해 sync를 일괄 실행하고 AGENTS.md를 재생성한다.
- Codex 훅은 실험 기능(`[features] codex_hooks = true` 필요)이다. 훅이 안 돌면 수동 실행:
  `bash scripts/gen-agents-md.sh && for s in */*-workflow/sync-claude.sh; do bash "$s"; done`
- **AGENTS.md는 생성물이다 — 직접 수정 금지.** 규칙 수정은 CLAUDE.md(정본)에, Codex 전용 내용은 `.codex/agents-appendix.md`에 한다.

## 앱 사용 권장

프로젝트는 `~/dev/voltron-personal` 루트로 연다 (루트 + 컨테이너 AGENTS.md 체인이 함께 로드됨). 코드 레포 폴더만 단독으로 열면 상위 체인이 git 경계에서 끊길 수 있다.
