# Crates per Cargo workspace, Chapter 5.
#  - Cargo.lock: [[package]] entries; members = entries without a `source` (path packages);
#    external = the rest (every platform, every kind: normal, build, dev).
#  - direct: the members' declared dependencies on external crates, from Cargo.lock's
#    member entries (`dependencies` lists every kind and platform).
#  - crate_universe: the repositories its crate extension generated (MODULE.bazel.lock,
#    generatedRepoSpecs of the hub), and for each target triple the crates whose
#    generated library is compatible with it (target_compatible_with select key -> []).
# Usage: python3 -I crates.py <repo root>
import json, os, re, sys, tomllib
root = sys.argv[1]
ws = {"crates": "rust/Cargo.lock", "worker_crates": "rust/button-worker/Cargo.lock",
      "crates_desktop": "desktop/Cargo.lock", "wasm_bindgen_cli": "rust/button-worker/wasm-bindgen-cli/Cargo.lock"}
lock = json.load(open(os.path.join(root, "MODULE.bazel.lock")))
specs = lock["moduleExtensions"]["@@rules_rust+//crate_universe:extensions.bzl%crate"]["general"]["generatedRepoSpecs"]
for hub, lf in ws.items():
    pk = tomllib.load(open(os.path.join(root, lf), "rb"))["package"]
    members = [p for p in pk if "source" not in p]
    ext = [p for p in pk if "source" in p]
    mnames = {p["name"] for p in members}
    direct = set()
    for m in members:
        for d in m.get("dependencies", []):
            n = d.split()[0]
            if n not in mnames: direct.add(d)
    repos = {k: v for k, v in specs.items() if k.startswith(hub + "__")}
    compat = {}
    for k, v in repos.items():
        b = v["attributes"].get("build_file_content", "")
        for blk in re.findall(r"target_compatible_with = select\(\{(.*?)\}\)", b, re.S):
            for key, val in re.findall(r'"([^"]+)": (\[[^\]]*\])', blk):
                if val == "[]" and key != "//conditions:default":
                    compat.setdefault(key.split(":")[-1], set()).add(k)
    print(f"== {hub} ({lf})")
    print(f"  Cargo.lock packages {len(pk)}: members {len(members)} ({', '.join(sorted(mnames))}), external {len(ext)}")
    print(f"  direct external deps of the members (all kinds) {len(direct)}: {' '.join(sorted(direct))}")
    print(f"  crate_universe generated crate repositories {len(repos)}")
    for t, s in sorted(compat.items()):
        print(f"    compatible with {t}: {len(s)}")
    if len(compat) > 1:
        allc = set().union(*compat.values())
        print(f"    with any supported triple: {len(allc)}; never compatible: {len(set(repos) - allc)}")
    else:
        allc = set().union(*compat.values()) if compat else set()
        print(f"    never compatible: {len(set(repos) - allc)}")
