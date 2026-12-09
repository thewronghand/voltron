#!/usr/bin/env bash
# Chapter 5 layer cache: Chapter 4's layer-cache-ch4.sh on the ten images (eight Rust
# images under //rust, the two Next images under //services), in the usual output
# base, warm. Nothing is loaded into Docker or kind.
#   warm  no change: `bazel build //:images`
#   src   one comment line appended to rust/button/src/main.rs
#   dep   one C comment appended to the line src_rd.h.patch changes in librdkafka's
#         src/rd.h (third_party/librdkafka/), the smallest change to a C dependency
#         the Rust binaries link: every librdkafka object includes rd.h, and
#         rdkafka-sys bundles the archive into its rlib. (The Rust crates come from
#         crates.io unpatched, so there is no crate patch to touch, unlike Chapter 4's
#         kafkajs patch.)
# Per state: build time of //:images, then per image the layer list from the OCI
# layout (layers.py) and the size of oci_load's tarball (built separately, untimed).
# Every change is reverted at the end (trap), MODULE.bazel.lock included.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
repo=${CH5_REPO:?code repository}
cd "$repo"
rust_images=(ingest hierarchy settlement button counter interactions portal-leptos button-worker)
ts_images=(portal-next api-edge)
now() { perl -MTime::HiRes=time -e 'printf "%.3f", time'; }
bin=$(bazel info bazel-bin 2>/dev/null)
pkg() { case " ${ts_images[*]} " in *" $1 "*) echo "services/$1" ;; *) echo "rust/$1" ;; esac; }
record() {
  local loads=()
  for image in "${rust_images[@]}" "${ts_images[@]}"; do loads+=("//$(pkg "$image"):image_load"); done
  bazel build --output_groups=+tarball "${loads[@]}" 2>/dev/null
  for image in "${rust_images[@]}" "${ts_images[@]}"; do
    echo "save $1 $image $(wc -c <"$bin/$(pkg "$image")/image_load/tarball.tar" | tr -d ' ')"
    python3 -I "$here/layers.py" "$bin/$(pkg "$image")/image" | sed "s/^/layer $1 $image /"
  done
}
timed() {
  uptime
  local s e
  s=$(now); bazel build //:images 2>/dev/null; e=$(now)
  echo "time $1 $(echo "$e - $s" | bc)"
}
main=rust/button/src/main.rs
patch=third_party/librdkafka/src_rd.h.patch
tmp=${TMPDIR:-/tmp}/layer-cache-ch5.$$
mkdir -p "$tmp"
cp "$main" "$tmp/main.rs"; cp "$patch" "$tmp/patch"; cp MODULE.bazel.lock "$tmp/module.lock"
restore() {
  cp "$tmp/main.rs" "$main"; cp "$tmp/patch" "$patch"; cp "$tmp/module.lock" MODULE.bazel.lock
}
trap restore EXIT
bazel build //:images 2>/dev/null   # warm
timed warm; record warm
echo "// T8a layer-cache measurement" >>"$main"
timed src; record src
restore
bazel build //:images 2>/dev/null; timed warm2; record warm2
sed -i '' 's|^+#include "config.h" /\* mklove output \*/$|& /* T8a */|' "$patch"
grep -q 'T8a' "$patch"
timed dep; record dep
