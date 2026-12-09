#!/usr/bin/env python3
# Summarises a Bazel 9 JSON trace profile (build.sh --profile): phase markers,
# the wall-clock union and count of repository fetch events, the longest fetches,
# and the module-processing union. `bazel analyze-profile` is gone in Bazel 9,
# so this sums the events itself (Chapter 4 did the same by hand).
# Usage: python3 -I profile.py <profile.gz> [top]
import gzip, json, sys

path = sys.argv[1]; top = int(sys.argv[2]) if len(sys.argv) > 2 else 12
with gzip.open(path, "rt") as f:
    data = json.load(f)
ev = data["traceEvents"] if isinstance(data, dict) else data
t0 = min(e["ts"] for e in ev if "ts" in e and e.get("ph") != "M")

def union(spans):
    tot = 0; cur = None
    for s, e in sorted(spans):
        if cur is None or s > cur[1]:
            if cur: tot += cur[1] - cur[0]
            cur = [s, e]
        else:
            cur[1] = max(cur[1], e)
    if cur: tot += cur[1] - cur[0]
    return tot

phases = [(e["ts"], e["name"]) for e in ev if e.get("cat") == "build phase marker"]
print("phase markers:", " -> ".join(f"{n} {(t - t0) / 1e6:.1f} s" for t, n in sorted(phases)))
cats = {}
for e in ev:
    if e.get("ph") == "X": cats.setdefault(e.get("cat", "?"), []).append(e)
fetch = [e for e in ev if e.get("ph") == "X" and (e.get("cat") == "Fetching repository" or str(e.get("name", "")).startswith("Fetching repository"))]
if not fetch:
    fetch = [e for e in ev if e.get("ph") == "X" and "fetch" in str(e.get("cat", "")).lower()]
spans = [(e["ts"], e["ts"] + e.get("dur", 0)) for e in fetch]
if spans:
    print(f"fetch events: {len(fetch)}, wall-clock union {union(spans) / 1e6:.1f} s "
          f"({(min(s for s, _ in spans) - t0) / 1e6:.1f}-{(max(e for _, e in spans) - t0) / 1e6:.1f} s)")
    for e in sorted(fetch, key=lambda e: -e.get("dur", 0))[:top]:
        print(f"  {e.get('dur', 0) / 1e6:7.1f} s  {e.get('name')}")
mod = [e for e in ev if e.get("ph") == "X" and e.get("cat") == "bazel module processing"]
if mod:
    print(f"bazel module processing: {len(mod)} events, union {union([(e['ts'], e['ts'] + e.get('dur', 0)) for e in mod]) / 1e6:.1f} s; "
          f"longest {max(mod, key=lambda e: e.get('dur', 0)).get('name')} {max(e.get('dur', 0) for e in mod) / 1e6:.1f} s")
acts = [e for e in ev if e.get("ph") == "X" and e.get("cat") == "action processing"]
if acts:
    sp = [(e["ts"], e["ts"] + e.get("dur", 0)) for e in acts]
    print(f"action processing: {len(acts)} events, union {union(sp) / 1e6:.1f} s ({(min(s for s, _ in sp) - t0) / 1e6:.1f}-{(max(e for _, e in sp) - t0) / 1e6:.1f} s)")
print("event categories (count):", ", ".join(f"{k} {len(v)}" for k, v in sorted(cats.items(), key=lambda kv: -len(kv[1]))[:12]))
