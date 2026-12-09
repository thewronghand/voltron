// Summarises load-sample.sh output: per container (acme, acme-data, istio-system, loadtest, kube-system,
// knative-serving), the CPU rate between consecutive samples (cores), its peak and
// mean over the samples where the step was running, the CPU PSI "some" avg10 peak,
// and the peak working set. Usage: node load-analyze.mjs <samples.jsonl> [t_start t_end]
import { readFileSync } from "node:fs";
const lines = readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
const [t0, t1] = [Number(process.argv[3] ?? 0), Number(process.argv[4] ?? Infinity)];
const prev = new Map(); const agg = new Map();
for (const s of lines) {
  for (const c of s.stats.stats ?? []) {
    const l = c.attributes.labels; const ns = l["io.kubernetes.pod.namespace"];
    if (!/^(acme|acme-data|istio-system|knative-serving|loadtest|kube-system)$/.test(ns)) continue;
    const key = `${ns}/${l["io.kubernetes.pod.name"].replace(/-[a-z0-9]{8,10}-[a-z0-9]{5}$|-[a-z0-9]{5}$/, "")}/${c.attributes.metadata.name}`;
    const ts = Number(c.cpu?.timestamp ?? 0) / 1e9; const u = Number(c.cpu?.usageCoreNanoSeconds?.value ?? 0) / 1e9;
    const a = agg.get(key) ?? { peak: 0, sum: 0, n: 0, psi: 0, ws: 0 };
    const p = prev.get(key);
    if (p && ts > p.ts && s.t >= t0 && s.t <= t1) { const r = (u - p.u) / (ts - p.ts); a.peak = Math.max(a.peak, r); a.sum += r; a.n++; }
    if (s.t >= t0 && s.t <= t1) { a.psi = Math.max(a.psi, Number(c.cpu?.psi?.Some?.Avg10 ?? 0)); a.ws = Math.max(a.ws, Number(c.memory?.workingSetBytes?.value ?? 0)); }
    prev.set(key, { ts, u }); agg.set(key, a);
  }
}
const rows = [...agg].filter(([, a]) => a.n).sort((x, y) => y[1].peak - x[1].peak);
console.log("container                                            peak_cores mean_cores cpu_psi_some_avg10_peak peak_ws_MiB");
for (const [k, a] of rows) console.log(k.padEnd(52), a.peak.toFixed(3).padStart(10), (a.sum / a.n).toFixed(3).padStart(10), String(a.psi).padStart(23), (a.ws / 2 ** 20).toFixed(1).padStart(11));
console.log("host load during the window:", lines.filter((s) => s.t >= t0 && s.t <= t1).map((s) => s.load.split(" ")[0]).join(" "));
