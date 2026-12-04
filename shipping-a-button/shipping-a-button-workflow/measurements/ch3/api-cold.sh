#!/usr/bin/env bash
# FR-5 API cold start: wait until revision api-edge-r3 has no Pods, then time the
# first GET /api/periods.json through the ingress (curl time_total). 5 samples.
set -uo pipefail
out=$(cd "$(dirname "$0")" && pwd)
base=http://127.0.0.1:8098
pods() { kubectl -n acme get pods -l serving.knative.dev/revision=api-edge-r3 --no-headers 2>/dev/null | wc -l | tr -d ' '; }
: > "$out/api-cold.raw.txt"
for i in 1 2 3 4 5; do
  waited=0
  until [ "$(pods)" = 0 ]; do sleep 5; waited=$((waited + 5)); [ $waited -lt 900 ] || { echo "sample $i: pod never went to zero" >> "$out/api-cold.raw.txt"; exit 1; }; done
  sleep 3
  load=$(uptime | sed 's/.*load averages: //')
  r=$(curl -s -o /dev/null -m 60 -w '%{http_code} %{time_total}' "$base/api/periods.json")
  echo "sample $i $(date '+%T') pods_before=0 waited_for_zero=${waited}s result=$r load=[$load]" | tee -a "$out/api-cold.raw.txt"
  # a second, warm request right after, for contrast
  echo "  warm-follow $(curl -s -o /dev/null -w '%{http_code} %{time_total}' "$base/api/periods.json")" >> "$out/api-cold.raw.txt"
done
grep -o 'result=[0-9]* [0-9.]*' "$out/api-cold.raw.txt" | awk '{print $2}' | sort -n | awk '{a[NR]=$1} END {printf "n=%d median=%.3f s min=%.3f max=%.3f\n", NR, a[int((NR+1)/2)], a[1], a[NR]}' | tee "$out/api-cold.result.txt"
