#!/usr/bin/env python3
# Groups a Bazel 9 profile's "Fetching repository" events: count, wall-clock union and
# longest per group (crate_universe crates, npm, Rust toolchains, zig, librdkafka, ...).
# Usage: python3 -I profile-groups.py <profile.gz>
import gzip, json, re, sys
ev = json.load(gzip.open(sys.argv[1], "rt"))
ev = ev["traceEvents"] if isinstance(ev, dict) else ev
t0 = min(e["ts"] for e in ev if "ts" in e and e.get("ph") != "M")
fetch = [e for e in ev if e.get("ph") == "X" and e.get("cat") == "Fetching repository"]
def group(n):
    for g, p in (("crate (crate_universe crate repos)", r"\+crate\+\w+__"), ("crate_universe hubs/splicing", r"\+crate\+|cargo_bazel|rrc__|\+i2\+|rules_rust_tinyjson"),
                 ("npm", r"npm__|\+npm\+npm$"), ("Rust toolchains (rustc+std)", r"rust\+rust_|rustfmt|rust_host_tools"),
                 ("zig", r"zig_"), ("librdkafka", r"librdkafka"), ("python", r"python"), ("oci base images/regctl", r"\+oci\+"),
                 ("node/bun", r"nodejs|bun_"), ("modules (rule sets)", r"^@@[a-z_.]+\+$")):
        if re.search(p, n): return g
    return "other"
def union(sp):
    tot = 0; cur = None
    for s, e in sorted(sp):
        if cur is None or s > cur[1]:
            if cur: tot += cur[1] - cur[0]
            cur = [s, e]
        else: cur[1] = max(cur[1], e)
    return tot + (cur[1] - cur[0] if cur else 0)
gs = {}
for e in fetch: gs.setdefault(group(e["name"]), []).append(e)
for g, es in sorted(gs.items(), key=lambda kv: -union([(e["ts"], e["ts"] + e["dur"]) for e in kv[1]])):
    sp = [(e["ts"], e["ts"] + e["dur"]) for e in es]; top = max(es, key=lambda e: e["dur"])
    print(f"{g:38s} {len(es):5d} fetches, union {union(sp)/1e6:6.1f} s ({(min(s for s,_ in sp)-t0)/1e6:.0f}-{(max(x for _,x in sp)-t0)/1e6:.0f} s), longest {top['dur']/1e6:.1f} s {top['name']}")
