#!/usr/bin/env bash
# Chapter 5 API cold start (Chapter 4 api-cold.sh, default revision r4 -> r5): Chapter 3 api-cold.sh (wait until the revision has
# no Pods, then time the first GET /api/periods.json through the ingress, curl
# time_total, 5 samples), plus, per sample, the new Pod's timeline from the API
# server: creation, PodScheduled, the init containers (istio-init, the
# istio-proxy native sidecar), Initialized, the app and queue-proxy starts,
# ContainersReady, Ready (1 s resolution), and the app's first log lines.
# Usage: api-cold.sh <label> [revision]   (revision default api-edge-r5)
set -uo pipefail
out=$(cd "$(dirname "$0")" && pwd)
label=$1; rev=${2:-api-edge-r5}
base=http://127.0.0.1:8098
raw="$out/api-cold.$label.raw.txt"; tl="$out/api-cold.$label.timeline.txt"
now() { perl -MTime::HiRes=time -e 'printf "%.3f", time'; }
pods() { kubectl -n acme get pods -l "serving.knative.dev/revision=$rev" --no-headers 2>/dev/null | wc -l | tr -d ' '; }
: > "$raw"; : > "$tl"
echo "# revision $rev, image $(kubectl -n acme get rev "$rev" -o jsonpath='{.spec.containers[0].image}')" | tee -a "$raw"
for i in 1 2 3 4 5; do
  waited=0
  until [ "$(pods)" = 0 ]; do sleep 5; waited=$((waited + 5)); [ $waited -lt 900 ] || { echo "sample $i: pod never went to zero" >> "$raw"; exit 1; }; done
  sleep 3
  load=$(uptime | sed 's/.*load averages: //')
  t0=$(now)
  r=$(curl -s -o /dev/null -m 60 -w '%{http_code} %{time_total}' "$base/api/periods.json")
  t1=$(now)
  echo "sample $i $(date '+%T') pods_before=0 waited_for_zero=${waited}s result=$r load=[$load]" | tee -a "$raw"
  echo "  warm-follow $(curl -s -o /dev/null -w '%{http_code} %{time_total}' "$base/api/periods.json")" >> "$raw"
  pod=$(kubectl -n acme get pods -l "serving.knative.dev/revision=$rev" -o jsonpath='{.items[0].metadata.name}')
  {
    echo "== sample $i pod $pod request_sent=$t0 response_done=$t1"
    kubectl -n acme get pod "$pod" -o json | T0="$t0" node -e '
      const p = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
      const t0 = Number(process.env.T0);
      const at = (s) => (s ? ((Date.parse(s) / 1000 - t0).toFixed(1) + " s") : "-");
      const rows = [["created", p.metadata.creationTimestamp]];
      for (const c of p.status.conditions ?? []) rows.push([`cond ${c.type}`, c.lastTransitionTime]);
      for (const c of p.status.initContainerStatuses ?? []) {
        const s = c.state.terminated ?? c.state.running ?? {};
        rows.push([`init ${c.name} started`, s.startedAt]);
        if (c.state.terminated) rows.push([`init ${c.name} finished`, s.finishedAt]);
      }
      for (const c of p.status.containerStatuses ?? []) rows.push([`container ${c.name} started`, c.state.running?.startedAt]);
      rows.sort((a, b) => Date.parse(a[1]) - Date.parse(b[1]));
      for (const [k, v] of rows) console.log(`  ${at(v).padStart(8)}  ${v}  ${k}`);
    '
    echo "  -- first log lines (api-edge)"
    kubectl -n acme logs "$pod" -c api-edge --timestamps 2>/dev/null | head -5 | sed 's/^/  /'
    echo "  -- events"
    kubectl -n acme get events --field-selector "involvedObject.name=$pod" -o custom-columns='T:.firstTimestamp,R:.reason,M:.message' --no-headers 2>/dev/null | sed 's/^/  /'
  } >> "$tl"
done
grep -o 'result=[0-9]* [0-9.]*' "$raw" | awk '{print $2}' | sort -n | awk '{a[NR]=$1} END {printf "n=%d median=%.3f s min=%.3f max=%.3f\n", NR, a[int((NR+1)/2)], a[1], a[NR]}' | tee "$out/api-cold.$label.result.txt"
