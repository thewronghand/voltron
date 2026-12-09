#!/usr/bin/env bash
# T8a run order after the //:images cold-dl runs (one background sequence):
#  1. desktop footnote: the server's repository cache (downloads + contents) is moved
#     aside, not deleted, so the desktop's cold-dl starts from an empty cache like the
#     server's; then desktop cold-dl x1, cold x1, warm x5 (time box) (-c opt //desktop/dashboard),
#     binary sizes (opt, then fastbuild, timed once), headless dump/press runs
#  2. the desktop's cache is deleted and the server's moved back (no second download)
#  3. //:images cold x3 (expunge only, the server's downloads kept)
#  4. layer cache (layer-cache-ch5.sh) on the warm output base
set -uo pipefail
M=$(cd "$(dirname "$0")" && pwd)
repo=/Users/euihyeon/dev/voltron-personal/shipping-a-button/shipping-a-button-code
D=/private/tmp/claude-501/s/412317647065/scratchpad/t8a-desktop
cd "$repo"
cache=$(bazel info repository_cache 2>/dev/null); keep=${cache}-server-keep
echo "== $(date +%T) move the server repository cache aside: $cache -> $keep"; du -sh "$cache/content_addressable" "$cache/contents"
mkdir -p "$keep" && mv "$cache/content_addressable" "$cache/contents" "$keep/" || exit 1
"$M/build.sh" cold-dl 1 desktop-cold-dl -c opt //desktop/dashboard
echo "== $(date +%T) desktop downloads in the repository cache:"; du -sh "$cache/content_addressable" "$cache/contents"
"$M/build.sh" cold 1 desktop-cold -c opt //desktop/dashboard
"$M/build.sh" warm 5 desktop-warm -c opt //desktop/dashboard
opt=$(bazel cquery -c opt --output=files //desktop/dashboard 2>/dev/null)
mkdir -p "$D"; cp "$opt" "$D/dashboard-opt"
echo "== binary opt: $opt $(stat -f %z "$opt") B"
s=$(perl -MTime::HiRes=time -e 'printf "%.3f", time'); bazel build --disk_cache= --remote_cache= //desktop/dashboard > "$M/build.desktop-fastbuild.log" 2>&1; rc=$?; e=$(perl -MTime::HiRes=time -e 'printf "%.3f", time')
fb=$(bazel cquery --output=files //desktop/dashboard 2>/dev/null)
echo "== binary fastbuild: $fb $(stat -f %z "$fb") B (build after the opt one, same output base: $(echo "$e - $s" | bc) s EXIT=$rc $(grep -o '[0-9]* processes' "$M/build.desktop-fastbuild.log"))"
echo "== $(date +%T) headless runs"; "$M/desktop-headless.sh" "$D/dashboard-opt" "$D/headless" 5
echo "== $(date +%T) restore the server repository cache"
rm -rf "${cache:?}/content_addressable" "${cache:?}/contents" && mv "$keep/content_addressable" "$keep/contents" "$cache/" && rmdir "$keep" || exit 1
du -sh "$cache/content_addressable" "$cache/contents"
"$M/build.sh" cold 3 cold
echo "== $(date +%T) layer cache"
CH5_REPO=$repo "$M/layer-cache-ch5.sh" > "$M/layer-cache-ch5.raw.txt" 2>&1; echo "layer-cache EXIT=$?"
git status --short; echo "git status EXIT=$?"
echo "== $(date +%T) done"
