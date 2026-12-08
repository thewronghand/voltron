#!/usr/bin/env bash
# Chapter 4 T6 (D3): the deterministic build gate at the T6 commit, as committed.
# Two cold builds in new, empty output bases (repository cache kept), digests of the
# nine images, the Wasm and the generated 20-mesh.yaml compared.
set -euo pipefail
cd /Users/euihyeon/dev/voltron-personal/shipping-a-button/shipping-a-button-code
git rev-parse --short HEAD
git status --short
tools/determinism.sh "${1:?work directory}"
