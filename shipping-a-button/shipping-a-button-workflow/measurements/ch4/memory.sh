#!/usr/bin/env bash
# Chapter 4 memory, Chapter 3 memory.sh with the api-edge revision renamed (r3 -> r4); ch2 readings: docker stats on the kind node container,
# the node cgroup (memory.current, anon/file/inactive_file), free -m, and
# per-pod container working sets (crictl stats). Usage: memory.sh <label>
set -uo pipefail
out=$(cd "$(dirname "$0")" && pwd); label=$1; node=shipping-a-button-control-plane
{
  date '+%F %T'; uptime
  echo "api-edge-r4 pods: $(kubectl -n acme get pods -l serving.knative.dev/revision=api-edge-r4 --no-headers 2>/dev/null | wc -l | tr -d ' ')"
  docker stats --no-stream --format '{{.Name}} {{.MemUsage}} {{.MemPerc}}' "$node"
  docker exec "$node" sh -c 'cat /sys/fs/cgroup/memory.current; grep -E "^(anon|file|inactive_file) " /sys/fs/cgroup/memory.stat; free -m'
} > "$out/memory.$label.docker-stats.txt"
docker exec "$node" crictl stats -o json > "$out/memory.$label.crictl.json"
docker exec "$node" crictl pods -o json > "$out/memory.$label.pods.json"
node --input-type=module -e '
  import { readFileSync } from "node:fs";
  const [stats, pods] = process.argv.slice(1).map((f) => JSON.parse(readFileSync(f, "utf8")));
  const names = new Map(pods.items.map((p) => [p.id, `${p.metadata.namespace}/${p.metadata.name}`]));
  const sum = new Map();
  for (const s of stats.stats) {
    const l = s.attributes.labels; const pod = `${l["io.kubernetes.pod.namespace"]}/${l["io.kubernetes.pod.name"]}`;
    sum.set(pod, (sum.get(pod) ?? 0) + Number(s.memory?.workingSetBytes?.value ?? 0));
  }
  let total = 0;
  for (const [pod, b] of [...sum].sort((a, b) => b[1] - a[1])) { total += b; console.log(String(Math.round(b / 2 ** 20)).padStart(6), "MiB", pod); }
  console.log("TOTAL container working set", (total / 2 ** 30).toFixed(2), "GiB");
' "$out/memory.$label.crictl.json" "$out/memory.$label.pods.json" > "$out/memory.$label.per-pod.txt"
cat "$out/memory.$label.docker-stats.txt"; tail -1 "$out/memory.$label.per-pod.txt"
