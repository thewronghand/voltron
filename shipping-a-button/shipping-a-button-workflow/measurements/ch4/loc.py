# Per-language physical lines (code+comments+blanks) from tokei -o json, *.test.ts(x) split.
import json, sys, re
data = json.load(open(sys.argv[1]))
nontest = {}; test = 0; test_files = 0; files = {}
for lang, rep in data.items():
    if lang == "Total": continue
    for r in rep.get("reports", []):
        s = r["stats"]; n = s["code"] + s["comments"] + s["blanks"]
        # embedded blobs (e.g. TSX in markdown) are not in these reports' top-level stats
        name = r["name"]
        if re.search(r"\.test\.tsx?$", name):
            test += n; test_files += 1
        else:
            nontest[lang] = nontest.get(lang, 0) + n
            files.setdefault(lang, []).append((n, name))
print(json.dumps(nontest, sort_keys=True), "nontest", sum(nontest.values()), "test", test, "testFiles", test_files)
for lang in ("Bazel", "Shell", "JavaScript"):
    for n, name in sorted(files.get(lang, []), reverse=True):
        print(lang, n, name)
