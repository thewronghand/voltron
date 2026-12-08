#!/usr/bin/env bash
# Chapter 4 T6 (D1): Chapter 3's Docker layer cache, measured on `git archive fec8705`
# (baseline/data copied from the working tree) with the same nine docker builds as
# measurements/ch3/build.sh, tagged acme/<image>:measure-ch3. Not deployed.
# States: warm (no change, cache full), src (one comment line appended to
# services/button/src/main.ts), dep (one comment appended to the kafkajs patch line
# in services/kernel/src/patch-kafkajs.ts, which changes node_modules). Each change
# is reverted and the warm state rebuilt before the next.
# Per state: build time, then per image the layer list (docker save -> layers.py)
# and the docker save byte count (what infra/up.sh pipes into kind's ctr import).
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
src=${CH3_SRC:?git archive fec8705 tree}
tmp=${TMPDIR:-/tmp}/layer-cache-ch3.$$
mkdir -p "$tmp"
cd "$src"
images=(ingest hierarchy settlement button counter interactions portal-next api-edge button-worker)
build_all() {
  for service in ingest hierarchy settlement button counter interactions; do
    target=service; [[ "$service" != ingest ]] || target=ingest
    docker build -q --build-arg "SERVICE=$service" --target "$target" -f services/Dockerfile -t "acme/$service:measure-ch3" . >/dev/null
  done
  for app in portal-next api-edge; do
    docker build -q --build-arg "APP=$app" --target next-app -f services/Dockerfile -t "acme/$app:measure-ch3" . >/dev/null
  done
  docker build -q --target button-worker -f services/Dockerfile -t acme/button-worker:measure-ch3 . >/dev/null
}
now() { perl -MTime::HiRes=time -e 'printf "%.3f", time'; }
record() {
  for image in "${images[@]}"; do
    docker save "acme/$image:measure-ch3" >"$tmp/i.tar"
    echo "save $1 $image $(wc -c <"$tmp/i.tar" | tr -d ' ')"
    python3 -I "$here/layers.py" "$tmp/i.tar" | sed "s/^/layer $1 $image /"
    rm "$tmp/i.tar"
  done
}
timed() {
  uptime
  local s e
  s=$(now); build_all; e=$(now)
  echo "time $1 $(echo "$e - $s" | bc)"
}
main=services/button/src/main.ts
patch=services/kernel/src/patch-kafkajs.ts
cp "$main" "$tmp/main.ts"; cp "$patch" "$tmp/patch.ts"
build_all                      # fill the cache
timed warm; record warm
echo "// T6 layer-cache measurement" >>"$main"
timed src; record src
cp "$tmp/main.ts" "$main"
build_all; timed warm2; record warm2
sed -i '' 's/Math.max(0, this.throttledUntil - Date.now())";/Math.max(0, this.throttledUntil - Date.now()) \/\/ T6";/' "$patch"
grep -q '// T6";' "$patch"
timed dep; record dep
cp "$tmp/patch.ts" "$patch"
rmdir "$tmp"
