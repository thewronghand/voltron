// Per-container working set (MiB) of the acme and acme-data pods from memory.sh's crictl stats JSON.
// Usage: node per-container.mjs <memory.<label>.crictl.json>
import { readFileSync } from "node:fs";
const stats = JSON.parse(readFileSync(process.argv[2], "utf8"));
const rows = [];
for (const s of stats.stats) {
  const l = s.attributes.labels;
  const ns = l["io.kubernetes.pod.namespace"];
  if (!/^acme/.test(ns)) continue;
  const pod = l["io.kubernetes.pod.name"].replace(/-[a-z0-9]{8,10}-[a-z0-9]{5}$|-[a-z0-9]{5}$/, "");
  rows.push([`${ns}/${pod}`, s.attributes.metadata.name, Number(s.memory?.workingSetBytes?.value ?? 0) / 2 ** 20]);
}
rows.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
for (const [p, c, m] of rows) console.log(m.toFixed(1).padStart(7), "MiB", p, c);
