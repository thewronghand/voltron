#!/usr/bin/env bash
# Chapter 5 layer cache, third state: a Cargo dependency change with no download.
# layer-cache-ch5.sh's `dep` (a C comment in librdkafka's rd.h patch) left every binary
# byte-identical, so this adds one tokio feature ("fs", no new crate, Cargo.lock
# unchanged) to the server workspace's tokio dependency in rust/Cargo.toml.
# crate_universe re-splices, tokio and everything above it recompile.
#   warm3  no change (after layer-cache-ch5.sh)    cargo  the feature added
# Same record/timed as layer-cache-ch5.sh. Everything is reverted (trap), then rebuilt untimed.
# Run 1 (STATE=cargo): tokio "fs" turned out to be on already (another crate enables tokio's
# "full"), so nothing was rebuilt. Run 2 (STATE=cargo2): serde_json "float_roundtrip", which
# no crate enables (resolved features: alloc default indexmap preserve_order raw_value std).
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
  s=$(now); bazel build //:images 2>"$here/layer-cache-cargo.$1.log"; e=$(now)
  echo "time $1 $(echo "$e - $s" | bc)"
}
toml=rust/Cargo.toml
tmp=${TMPDIR:-/tmp}/layer-cache-cargo.$$
mkdir -p "$tmp"
cp "$toml" "$tmp/Cargo.toml"; cp MODULE.bazel.lock "$tmp/module.lock"; cp rust/Cargo.lock "$tmp/Cargo.lock"
restore() { cp "$tmp/Cargo.toml" "$toml"; cp "$tmp/module.lock" MODULE.bazel.lock; cp "$tmp/Cargo.lock" rust/Cargo.lock; }
trap restore EXIT
bazel build //:images 2>/dev/null
[ "${STATE:-cargo}" = cargo ] && { timed warm3; record warm3; }
state=${STATE:-cargo}
if [ "$state" = cargo ]; then
  sed -i '' 's|features = \["io-util", "macros", "net", "rt-multi-thread", "signal", "sync", "time"\]|features = ["fs", "io-util", "macros", "net", "rt-multi-thread", "signal", "sync", "time"]|' "$toml"
  grep -q '"fs", "io-util"' "$toml"
else
  sed -i '' 's|features = \["preserve_order", "raw_value"\]|features = ["float_roundtrip", "preserve_order", "raw_value"]|' "$toml"
  grep -q '"float_roundtrip", "preserve_order"' "$toml"
fi
timed "$state"; record "$state"
echo "Cargo.lock changed: $(cmp -s rust/Cargo.lock "$tmp/Cargo.lock" && echo no || echo yes); MODULE.bazel.lock changed: $(cmp -s MODULE.bazel.lock "$tmp/module.lock" && echo no || echo yes)"
restore
s=$(now); bazel build //:images 2>/dev/null; e=$(now); echo "rebuild after revert (untimed state) $(echo "$e - $s" | bc) s"
