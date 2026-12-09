#!/usr/bin/env bash
# Chapter 5 pod (Chapter 4 pods.sh unchanged) / container / image count, the Chapter 3 readings (pods.*.txt):
# every namespace but loadtest (Chapter 2's completed k6 job), completed pods
# included; running containers = running regular containers + running init
# containers (Istio's native sidecar); distinct pod images = the images named
# in the pods' specs (containers and init containers).
# Usage: pods.sh <label>
set -uo pipefail
out=$(cd "$(dirname "$0")" && pwd); label=$1
{
  date '+%F %T'
  kubectl get pods -A -o json | node -e '
    const j = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
    let pods = 0, running = 0, regular = 0, sidecar = 0;
    const images = new Set();
    for (const p of j.items) {
      if (p.metadata.namespace === "loadtest") continue;
      pods++;
      const rc = (p.status.containerStatuses ?? []).filter((c) => c.state.running).length;
      const ic = (p.status.initContainerStatuses ?? []).filter((c) => c.state.running).length;
      regular += rc; sidecar += ic; running += rc + ic;
      for (const c of [...(p.spec.initContainers ?? []), ...p.spec.containers]) images.add(c.image);
      const init = (p.spec.initContainers ?? []).map((c) => c.name + (c.restartPolicy === "Always" ? "(sidecar)" : "")).join(",");
      console.log(`${p.metadata.namespace}/${p.metadata.name} phase=${p.status.phase} running_containers=${rc + ic} spec=${p.spec.containers.map((c) => c.name).join(",")} init=${init}`);
    }
    console.log(`pods=${pods} running_containers=${running} (regular ${regular} + native sidecar init ${sidecar})`);
    console.log(`distinct pod images=${images.size}`);
    for (const i of [...images].sort()) console.log(i);
  '
  echo "# loadtest namespace:"
  kubectl -n loadtest get pods --no-headers 2>/dev/null
} > "$out/pods.$label.txt"
grep -E '^(pods=|distinct)' "$out/pods.$label.txt"
