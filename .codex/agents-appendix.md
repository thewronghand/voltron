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
