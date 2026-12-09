# Chapter 5 lines of code. Chapter 4 loc.py (per-language physical lines from
# `tokei -o json`, *.test.ts(x) files split out as tests) with two additions:
#  1. A file's embedded blobs are added to its own language. tokei reports Rust
#     doc comments (/// and //!) as a Markdown blob outside the file's stats, so
#     Chapter 4's script would drop them; no file at 3112a02 has a blob, so its
#     7,811 + 2,742 do not change.
#  2. Rust tests, which live inside source files, are split out too: files under
#     a tests/ directory, every `#[cfg(test)]` item (from the attribute line to
#     the item's closing line, rustfmt layout), and files that are only declared
#     by a `#[cfg(test)] mod x;` (portal-leptos's contract.rs). Printed as a
#     second line so Chapter 4's rule (file names only) stays visible.
# Usage: python3 -I loc.py <tokei.json> <archive root>
import json, os, re, sys

data = json.load(open(sys.argv[1])); root = sys.argv[2]
def phys(s):
    n = s["code"] + s["comments"] + s["blanks"]
    return n + sum(b["code"] + b["comments"] + b["blanks"] for b in s.get("blobs", {}).values())

def rust_test_lines(path):
    lines = open(os.path.join(root, path)).read().split("\n")
    if lines and lines[-1] == "": lines.pop()
    if "/tests/" in path: return len(lines), len(lines)
    test = 0; i = 0
    while i < len(lines):
        m = re.match(r"^(\s*)#\[cfg\(test\)\]\s*$", lines[i])
        if not m: i += 1; continue
        ind = m.group(1); j = i + 1
        if lines[j].rstrip().endswith(";"):          # `mod x;` or a one-line item
            test += j - i + 1; i = j + 1; continue
        k = j
        while not (lines[k] == ind + "}" ): k += 1   # rustfmt: closing brace at the item's indentation
        test += k - i + 1; i = k + 1
    return test, len(lines)

test_only_files = set()
for dirpath, _, files in os.walk(root):
    for f in files:
        if f.endswith(".rs"):
            p = os.path.join(dirpath, f)
            for m in re.finditer(r"#\[cfg\(test\)\]\s*\n\s*mod (\w+);", open(p).read()):
                test_only_files.add(os.path.normpath(os.path.join(dirpath, m.group(1) + ".rs")))

nontest = {}; test = 0; test_files = 0; files = {}
rust_test = 0; rust_by = {}
for lang, rep in data.items():
    if lang == "Total": continue
    for r in rep.get("reports", []):
        n = phys(r["stats"]); name = r["name"]
        if re.search(r"\.test\.tsx?$", name):
            test += n; test_files += 1
        else:
            nontest[lang] = nontest.get(lang, 0) + n
            files.setdefault(lang, []).append((n, name))
        if lang == "Rust":
            if os.path.normpath(os.path.join(root, name)) in test_only_files: t = n
            else: t, _ = rust_test_lines(name)
            rust_test += t
            area = ("rust/button-worker" if name.startswith("./rust/button-worker/") else
                    "rust (server workspace)" if name.startswith("./rust/") else
                    "desktop" if name.startswith("./desktop/") else os.path.dirname(name))
            a = rust_by.setdefault(area, [0, 0, 0]); a[0] += 1; a[1] += n; a[2] += t
print(json.dumps(nontest, sort_keys=True), "nontest", sum(nontest.values()), "test", test, "testFiles", test_files)
if rust_test:
    nt = dict(nontest); nt["Rust"] -= rust_test
    print("with Rust tests split:", json.dumps(nt, sort_keys=True), "nontest", sum(nt.values()), "test", test + rust_test,
          f"(TS test files {test} + Rust test lines {rust_test})")
    for area, (k, n, t) in sorted(rust_by.items()):
        print(f"Rust area {area}: files {k}, lines {n}, of which tests {t}, non-test {n - t}")
for lang in ("Bazel", "Shell", "JavaScript", "TOML", "C"):
    for n, name in sorted(files.get(lang, []), reverse=True):
        print(lang, n, name)
