#!/usr/bin/env bash
# Chapter 4 build timing: `bazel build //:images` (the nine OCI images, as
# infra/up.sh builds them; loading them into Docker and kind is not timed,
# as Chapter 3's docker builds wrote into Docker without a kind load).
# No disk or remote cache on any run. The clock includes Bazel's server start.
#   cold-dl      bazel clean --expunge, and the repository cache emptied, both
#                the downloads and Bazel 9's repo contents cache under it:
#                every download and extraction again (3 runs)
#   cold-extract bazel clean --expunge, repo contents cache emptied, downloads
#                kept: extraction again, no network (3 runs)
#   cold         bazel clean --expunge only, the repository cache (downloads and
#                contents) kept: every action again (3 runs)
#   warm         no change, the build again (5 runs)
# Usage: build.sh <mode> <runs>
set -uo pipefail
mode=$1; runs=$2
out=$(cd "$(dirname "$0")" && pwd)
cd /Users/euihyeon/dev/voltron-personal/shipping-a-button/shipping-a-button-code
cache=$(bazel info repository_cache 2>/dev/null)
now() { perl -MTime::HiRes=time -e 'printf "%.3f", time'; }
# The Bazel server's resident memory, sampled every second while a run lasts.
sample() { while :; do ps -Ao rss,command | awk '$2 ~ /^bazel\(shipping-a-button-code\)/ { print $1 }'; sleep 1; done; }
for i in $(seq 1 "$runs"); do
  case $mode in
    cold-dl) bazel clean --expunge 2>/dev/null; rm -rf "${cache:?}/content_addressable" "${cache:?}/contents" ;;
    cold-extract) bazel clean --expunge 2>/dev/null; rm -rf "${cache:?}/contents" ;;
    cold) bazel clean --expunge 2>/dev/null ;;
    warm) bazel build --disk_cache= --remote_cache= //:images 2>/dev/null ;;
  esac
  echo "$mode $i $(date '+%T') load=[$(uptime | sed 's/.*load averages: //')] disk_free=$(df -g /System/Volumes/Data | awk 'NR==2 {print $4}')GiB"
  sample > "$out/build.$mode.$i.rss" & sampler=$!
  s=$(now); bazel build --disk_cache= --remote_cache= //:images > "$out/build.$mode.$i.log" 2>&1; rc=$?; e=$(now)
  kill "$sampler" 2>/dev/null; wait "$sampler" 2>/dev/null
  peak=$(sort -n "$out/build.$mode.$i.rss" | tail -1)
  echo "$mode $i $(echo "$e - $s" | bc) s EXIT=$rc server_rss_peak=$((${peak:-0} / 1024))MiB"
done
