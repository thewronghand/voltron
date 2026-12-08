// npm dependency counts from services/bun.lock, Chapter 3 method (README note 16):
// direct = dependencies of every workspace package.json minus @acme/*; lockfile =
// package entries (workspace entries included); non-workspace entries assigned
// exclusively by dependency closure (dependencies + optional + peer, Node lookup
// over bun.lock's node_modules-path keys) in the order runtime > eslint > storybook > other dev.
// Usage: node deps.mjs <bun.lock>
import { readFileSync } from "node:fs";
const text = readFileSync(process.argv[2], "utf8").replace(/,(\s*[}\]])/g, "$1");
const lock = JSON.parse(text);
const pkgs = lock.packages;
const keys = Object.keys(pkgs);
const isWs = (k) => String(pkgs[k][0]).includes("@workspace:");
const ws = keys.filter(isWs);
const direct = new Set(), devRoots = new Set();
for (const w of Object.values(lock.workspaces)) {
  for (const d of Object.keys(w.dependencies ?? {})) if (!d.startsWith("@acme/")) direct.add(d);
  for (const d of Object.keys(w.devDependencies ?? {})) if (!d.startsWith("@acme/")) devRoots.add(d);
}
// resolve dependency name d from package key k (Node lookup: k/d, parent/d, ..., d)
const resolve = (k, d) => {
  let base = k;
  for (;;) {
    const cand = base ? `${base}/${d}` : d;
    if (pkgs[cand]) return cand;
    if (!base) return null;
    // strip last package name (scoped names have two segments)
    const parts = base.split("/");
    const last = parts[parts.length - 2]?.startsWith("@") ? 2 : 1;
    base = parts.slice(0, parts.length - last).join("/");
  }
};
const depsOf = (k) => {
  const meta = pkgs[k][2] ?? {};
  return [...Object.keys(meta.dependencies ?? {}), ...Object.keys(meta.optionalDependencies ?? {}), ...Object.keys(meta.peerDependencies ?? {})];
};
const closure = (roots) => {
  const seen = new Set(); const stack = [...roots].map((r) => resolve("", r)).filter(Boolean);
  while (stack.length) {
    const k = stack.pop(); if (seen.has(k)) continue; seen.add(k);
    for (const d of depsOf(k)) { const r = resolve(k, d); if (r && !seen.has(r)) stack.push(r); }
  }
  return seen;
};
const groups = [
  ["runtime", [...direct]],
  ["eslint", [...devRoots].filter((d) => /eslint/.test(d))],
  ["storybook", [...devRoots].filter((d) => /storybook/.test(d))],
  ["other-dev", [...devRoots].filter((d) => !/eslint|storybook/.test(d))],
];
const assigned = new Set(ws);
console.log("direct runtime deps:", [...direct].sort().join(" "), `(${direct.size})`);
console.log("workspaces section keys:", Object.keys(lock.workspaces).length);
console.log("packages entries:", keys.length, "of which workspace:", ws.length);
for (const [name, roots] of groups) {
  let n = 0;
  for (const k of closure(roots)) if (!assigned.has(k)) { assigned.add(k); n++; }
  console.log(`group ${name} (roots ${roots.sort().join(",")}): ${n}`);
}
const un = keys.filter((k) => !assigned.has(k));
console.log("unassigned", un.length ? un.join(" ") : "none");
