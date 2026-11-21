#!/bin/bash
# gen-agents-md.sh — AGENTS.md(Codex용 사본) 생성.
#
# 정본 두 개를 합친다:
#   CLAUDE.md              (도구 중립 규칙 정본)
#   .codex/agents-appendix.md  (Codex 전용 부록)
# → AGENTS.md 는 생성물이므로 직접 수정하지 않는다.
#
# 사용: bash scripts/gen-agents-md.sh [repo-root]
# (Stop 훅 .claude/hooks/auto-sync-codex.sh 가 자동 호출)
set -euo pipefail

ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"

{
  echo "<!-- AUTO-GENERATED — CLAUDE.md + .codex/agents-appendix.md 에서 생성. 직접 수정 금지 (scripts/gen-agents-md.sh) -->"
  cat "$ROOT/CLAUDE.md"
  echo
  echo "---"
  echo
  cat "$ROOT/.codex/agents-appendix.md"
} > "$ROOT/AGENTS.md"

echo "✓ AGENTS.md 재생성: $ROOT/AGENTS.md"
