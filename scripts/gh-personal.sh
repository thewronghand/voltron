#!/usr/bin/env bash
# 개인 계정(thewronghand)으로 gh 실행 — 활성 계정(회사)을 바꾸지 않는다.
# `GH_TOKEN=$(...) gh ...` 형태는 권한 allow 규칙에 매칭되지 않아 매번 승인을 묻기 때문에 래퍼로 감싼다.
set -euo pipefail
GH_TOKEN="$(gh auth token --user thewronghand)"
export GH_TOKEN
exec gh "$@"
