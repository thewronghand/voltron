#!/bin/bash
# Stop 훅(Codex) — 정본 변경 감지 시 sync + AGENTS.md 재생성. (voltron-personal판)
#
# Codex 훅은 현재 Edit/Write를 인터셉트하지 못한다(PostToolUse는 Bash만).
# 그래서 Claude의 PostToolUse(Edit|Write) 방식 대신, 턴 종료(Stop)마다
# stamp 파일보다 새로운 정본 파일이 있으면 sync를 돌린다.
#
# 위치가 .claude/hooks/ 가 아니라 scripts/ 인 이유: Codex 전용 훅이라
# Claude 하네스 자산(.claude/)과 분리해 두는 편이 sync 대상 혼동을 막는다.
#
# Stop 훅 규약: stdout에 플레인 텍스트를 내면 안 된다. 로그는 .codex/sync.log 로.
set -u

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STAMP="$ROOT/.codex/.sync-stamp"
LOG="$ROOT/.codex/sync.log"
mkdir -p "$ROOT/.codex"

# 정본 감시 대상 (.claude/hooks/auto-sync-claude.sh 의 감시 범위 + AGENTS.md 원료)
watch_newer() {
  find \
    "$ROOT/CLAUDE.md" \
    "$ROOT/.codex/agents-appendix.md" \
    "$ROOT/.claude/agents" \
    "$ROOT/.claude/commands" \
    "$ROOT/.claude/skills/voltron-bus-spoke" \
    "$ROOT"/*/CLAUDE.md \
    "$ROOT"/*/*-workflow/hooks \
    "$ROOT"/*/*-workflow/settings.json \
    -type f -newer "$STAMP" 2>/dev/null | head -n 1
}

if [ -f "$STAMP" ]; then
  changed="$(watch_newer)"
else
  changed="first-run"
fi

[ -z "$changed" ] && exit 0

{
  echo "── $(date '+%F %T') 변경 감지: ${changed}"
  bash "$ROOT/scripts/gen-agents-md.sh" "$ROOT"
  for s in "$ROOT"/*/*-workflow/sync-claude.sh; do
    [ -f "$s" ] && bash "$s"
  done
} >> "$LOG" 2>&1

touch "$STAMP"
exit 0
