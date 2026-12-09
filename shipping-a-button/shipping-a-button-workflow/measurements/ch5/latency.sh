#!/usr/bin/env bash
# Chapter 5 latency, Chapter 4 (= Chapter 3) latency.sh unchanged (ch2 method): 30 warm-up + 500 sequential CSV downloads
# through the ingress (the same URL ch2 used, found from its 530 ButtonPressed
# events at 12:40 KST: M001 2026-07), curl time_total. Percentiles: nearest rank.
# Then the FR-5 API: 200 warm requests to /api/periods.json (after 30 warm-ups).
set -uo pipefail
out=$(cd "$(dirname "$0")" && pwd)
base=http://127.0.0.1:8098
pct() { sort -n | awk '{a[NR]=$1} END {n=NR; i50=int(n*0.50+0.999999); i95=int(n*0.95+0.999999); printf "n=%d p50=%.2f ms p95=%.2f ms min=%.2f max=%.2f\n", n, a[i50]*1000, a[i95]*1000, a[1]*1000, a[n]*1000}'; }
loadcheck() { date '+%F %T'; uptime; ps -Ao %cpu,comm -r | head -6; }

loadcheck > "$out/latency.loadcheck.txt"
for i in $(seq 1 30); do curl -s -o /dev/null "$base/m/M001/2026-07.csv"; done
for i in $(seq 1 500); do curl -s -o /dev/null -w '%{http_code} %{time_total}\n' "$base/m/M001/2026-07.csv"; done > "$out/latency.raw.txt"
loadcheck >> "$out/latency.loadcheck.txt"
{ echo "codes: $(awk '{print $1}' "$out/latency.raw.txt" | sort | uniq -c | tr '\n' ' ')"; awk '{print $2}' "$out/latency.raw.txt" | pct; } > "$out/latency.result.txt"

loadcheck > "$out/api-warm.loadcheck.txt"
for i in $(seq 1 30); do curl -s -o /dev/null "$base/api/periods.json"; done
for i in $(seq 1 200); do curl -s -o /dev/null -w '%{http_code} %{time_total}\n' "$base/api/periods.json"; done > "$out/api-warm.raw.txt"
loadcheck >> "$out/api-warm.loadcheck.txt"
{ echo "codes: $(awk '{print $1}' "$out/api-warm.raw.txt" | sort | uniq -c | tr '\n' ' ')"; awk '{print $2}' "$out/api-warm.raw.txt" | pct; } > "$out/api-warm.result.txt"
cat "$out/latency.result.txt" "$out/api-warm.result.txt"
