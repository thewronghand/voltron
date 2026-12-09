#!/usr/bin/env bash
# Chapter 5 D9 (not in Chapters 2/3): while the 1,000-user step runs, sample every
# container's cumulative CPU time and working set from the kind node every 5 s
# (crictl stats), and the host's load average, so that the container that gave
# way can be named. Usage: load-sample.sh <out.jsonl>   (stop with kill)
set -uo pipefail
out=$1; : > "$out"
while :; do
  ts=$(perl -MTime::HiRes=time -e 'printf "%.3f", time')
  printf '{"t":%s,"load":"%s","stats":' "$ts" "$(uptime | sed 's/.*load averages: //')" >> "$out"
  docker exec shipping-a-button-control-plane crictl stats -o json 2>/dev/null | tr -d '\n' >> "$out"
  printf '}\n' >> "$out"
  sleep 5
done
