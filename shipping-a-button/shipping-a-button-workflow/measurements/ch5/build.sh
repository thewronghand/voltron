#!/usr/bin/env bash
# Chapter 5 build timing: Chapter 4's build.sh (`bazel build //:images`, now the ten
# OCI images, as infra/up.sh builds them; loading them into Docker and kind is not
# timed). No disk or remote cache on any run. The clock includes Bazel's server start.
#   cold-dl      bazel clean --expunge, and the repository cache emptied, both
#                the downloads and Bazel 9's repo contents cache under it:
#                every download and extraction again
#   cold-extract bazel clean --expunge, repo contents cache emptied, downloads
#                kept: extraction again, no network
#   cold         bazel clean --expunge only, the repository cache (downloads and
#                contents) kept: every action again
#   warm         no change, the build again
# Changes from Chapter 4: the target can be given (default //:images; the desktop
# footnote uses `-c opt //desktop/dashboard`), and every timed run writes its own
# JSON trace profile next to its log (Chapter 4 kept only the last run's, because
# clean --expunge removed the others).
# Usage: build.sh <mode> <runs> [label] [bazel build arguments...]
set -uo pipefail
mode=$1; runs=$2; label=${3:-$mode}; shift 3 2>/dev/null || shift $#
args=("$@"); [ ${#args[@]} -gt 0 ] || args=(//:images)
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
    warm) bazel build --disk_cache= --remote_cache= "${args[@]}" 2>/dev/null ;;
  esac
  echo "$label $i $(date '+%T') load=[$(uptime | sed 's/.*load averages: //')] disk_free=$(df -g /System/Volumes/Data | awk 'NR==2 {print $4}')GiB top=[$(ps -Ao %cpu,comm -r | sed -n '2,4p' | awk '{n=split($2,a,"/"); printf "%s %s; ", $1, a[n]}')]"
  sample > "$out/build.$label.$i.rss" & sampler=$!
  s=$(now); bazel build --disk_cache= --remote_cache= --profile="$out/build.$label.$i.profile.gz" "${args[@]}" > "$out/build.$label.$i.log" 2>&1; rc=$?; e=$(now)
  kill "$sampler" 2>/dev/null; wait "$sampler" 2>/dev/null
  peak=$(sort -n "$out/build.$label.$i.rss" | tail -1)
  echo "$label $i $(echo "$e - $s" | bc) s EXIT=$rc server_rss_peak=$((${peak:-0} / 1024))MiB $(grep -o 'Critical Path: [0-9.]*s' "$out/build.$label.$i.log") $(grep -o '[0-9]* processes' "$out/build.$label.$i.log") disk_free_after=$(df -g /System/Volumes/Data | awk 'NR==2 {print $4}')GiB"
done
