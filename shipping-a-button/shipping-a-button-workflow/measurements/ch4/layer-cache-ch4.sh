#!/usr/bin/env bash
# Chapter 4 T6 (D1): the same three states as layer-cache-ch3.sh on the Bazel images
# (working tree at the T6 commit, the usual output base, warm). Nothing is loaded
# into Docker or kind.
#   warm  no change: `bazel build //:images`
#   src   one comment line appended to services/button/src/main.ts
#   dep   one comment appended to the changed line of the kafkajs patch
#         (services/patches/kafkajs@2.2.4.patch), the smallest change to a package
#         in the node_modules layers. pnpm records the patch's sha256, so the lockfile's
#         patch_hash and the rules_js store label in tools/defs.bzl move with it.
# Per state: build time of //:images (what Chapter 3's docker builds compare to),
# then per image the layer list from the OCI layout (layers.py) and the size of
# oci_load's tarball (built separately, untimed): `bazel run :image_load` sends
# that tarball to Docker, and infra/up.sh's `docker save | ctr import` sends the
# same layers again to kind. Every change is reverted at the end.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
repo=${CH4_REPO:?code repository}
cd "$repo"
images=(ingest hierarchy settlement button counter interactions portal-next api-edge button-worker)
now() { perl -MTime::HiRes=time -e 'printf "%.3f", time'; }
bin=$(bazel info bazel-bin 2>/dev/null)
record() {
  local loads=()
  for image in "${images[@]}"; do loads+=("//services/$image:image_load"); done
  bazel build --output_groups=+tarball "${loads[@]}" 2>/dev/null
  for image in "${images[@]}"; do
    echo "save $1 $image $(wc -c <"$bin/services/$image/image_load/tarball.tar" | tr -d ' ')"
    python3 -I "$here/layers.py" "$bin/services/$image/image" | sed "s/^/layer $1 $image /"
  done
}
timed() {
  uptime
  local s e
  s=$(now); bazel build //:images 2>/dev/null; e=$(now)
  echo "time $1 $(echo "$e - $s" | bc)"
}
main=services/button/src/main.ts
patch=services/patches/kafkajs@2.2.4.patch
tmp=${TMPDIR:-/tmp}/layer-cache-ch4.$$
mkdir -p "$tmp"
cp "$main" "$tmp/main.ts"; cp "$patch" "$tmp/patch"; cp services/pnpm-lock.yaml "$tmp/lock"; cp tools/defs.bzl "$tmp/defs.bzl"; cp MODULE.bazel.lock "$tmp/module.lock"
restore() {
  cp "$tmp/main.ts" "$main"; cp "$tmp/patch" "$patch"; cp "$tmp/lock" services/pnpm-lock.yaml; cp "$tmp/defs.bzl" tools/defs.bzl; cp "$tmp/module.lock" MODULE.bazel.lock
}
trap restore EXIT
bazel build //:images 2>/dev/null   # warm
timed warm; record warm
echo "// T6 layer-cache measurement" >>"$main"
timed src; record src
restore
bazel build //:images 2>/dev/null; timed warm2; record warm2
old=$(shasum -a 256 "$patch" | cut -d' ' -f1)
sed -i '' 's/^+    let scheduleAt = Math.max(0, this.throttledUntil - Date.now())$/& \/\/ T6/' "$patch"
grep -q '// T6$' "$patch"
new=$(shasum -a 256 "$patch" | cut -d' ' -f1)
sed -i '' "s/$old/$new/g" services/pnpm-lock.yaml
# rules_js names the patched package's store directory kafkajs@2.2.4_<hash>, and
# Bazel needs the new label before it can build: read it from the regenerated
# repository. The timing includes that step (it is where the lockfile is re-read).
uptime
s=$(now)
label=$(bazel query '//services:all' 2>/dev/null | grep -o 'kafkajs@2\.2\.4_[0-9]*/dir' | sort -u | head -1)
sed -i '' "s|kafkajs@2\.2\.4_[0-9]*/dir|$label|" tools/defs.bzl
bazel build //:images 2>/dev/null
e=$(now)
echo "dep kafkajs store: $label"
echo "time dep $(echo "$e - $s" | bc)"
record dep
