#!/usr/bin/env bash
# Chapter 5 desktop footnote: the -c opt dashboard binary run headless (no window).
#   dump   `dashboard --dump-html /m/M001/2026-07.html` x N: wall time and max RSS (/usr/bin/time -l)
#   press  the same with --press and ACME_DESKTOP_SAVE_PATH (the test seam: the statement is
#          saved to that path instead of through the save dialog) x N: wall time, max RSS, and
#          the saved file's mtime after the process start. press - dump wall time ~ the press
#          (click -> request -> file) plus the second dump.
# Each press counts once on the cluster (M001 2026-07). Usage: desktop-headless.sh <binary> <out dir> [N]
set -uo pipefail
bin=$1; out=$2; n=${3:-5}; mkdir -p "$out"
route=/m/M001/2026-07.html
now() { perl -MTime::HiRes=time -e 'printf "%.3f", time'; }
uptime
# api-edge (the JSON API the client reads) scales to zero: wake it so run 1 is not a cold start
curl -s -o /dev/null -m 60 -w 'api-edge wake %{http_code} %{time_total}\n' http://127.0.0.1:8098/api/periods.json
for i in $(seq "$n"); do
  s=$(now); /usr/bin/time -l "$bin" --dump-html "$route" >"$out/dump.$i.html" 2>"$out/dump.$i.time"; rc=$?; e=$(now)
  echo "dump $i wall=$(echo "$e - $s" | bc) EXIT=$rc maxrss=$(awk '/maximum resident set size/ {print $1}' "$out/dump.$i.time") bytes=$(wc -c <"$out/dump.$i.html" | tr -d ' ')"
done
curl -s -o /dev/null -m 60 -w 'api-edge wake %{http_code} %{time_total}\n' http://127.0.0.1:8098/api/periods.json
for i in $(seq "$n"); do
  f=$out/press.$i.csv; rm -f "$f"
  s=$(now); ACME_DESKTOP_SAVE_PATH=$f /usr/bin/time -l "$bin" --dump-html "$route" --press >"$out/press.$i.html" 2>"$out/press.$i.time"; rc=$?; e=$(now)
  m=$(stat -f %Fm "$f" 2>/dev/null || echo nan)
  echo "press $i wall=$(echo "$e - $s" | bc) EXIT=$rc maxrss=$(awk '/maximum resident set size/ {print $1}' "$out/press.$i.time") file_after_start=$(echo "$m - $s" | bc 2>/dev/null) file_bytes=$(wc -c <"$f" 2>/dev/null | tr -d ' ') same_as_1=$(cmp -s "$f" "$out/press.1.csv" && echo yes || echo no)"
done
uptime
