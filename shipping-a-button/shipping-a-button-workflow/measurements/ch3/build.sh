#!/usr/bin/env bash
# Chapter 3 build timing (ch2 build.sh unchanged apart from this comment): the same nine docker builds as infra/up.sh (no kind load).
# cold = build cache pruned + --no-cache (3 runs), warm = cache kept (5 runs).
set -euo pipefail
cd /Users/euihyeon/dev/voltron-personal/shipping-a-button/shipping-a-button-code
build_all() {
  local extra=("$@")
  for service in ingest hierarchy settlement button counter interactions; do
    target=service; [[ "$service" != ingest ]] || target=ingest
    docker build -q "${extra[@]}" --build-arg "SERVICE=$service" --target "$target" -f services/Dockerfile -t "acme/$service:measure" . >/dev/null
  done
  for app in portal-next api-edge; do
    docker build -q "${extra[@]}" --build-arg "APP=$app" --target next-app -f services/Dockerfile -t "acme/$app:measure" . >/dev/null
  done
  docker build -q "${extra[@]}" --target button-worker -f services/Dockerfile -t acme/button-worker:measure . >/dev/null
}
for i in 1 2 3; do
  docker builder prune -af >/dev/null
  uptime
  s=$(perl -MTime::HiRes=time -e 'printf "%.3f", time'); build_all --no-cache; e=$(perl -MTime::HiRes=time -e 'printf "%.3f", time')
  echo "cold $i $(echo "$e - $s" | bc)"
done
for i in 1 2 3 4 5; do
  uptime
  s=$(perl -MTime::HiRes=time -e 'printf "%.3f", time'); build_all; e=$(perl -MTime::HiRes=time -e 'printf "%.3f", time')
  echo "warm $i $(echo "$e - $s" | bc)"
done
for img in ingest hierarchy settlement button counter interactions portal-next api-edge button-worker; do docker rmi "acme/$img:measure" >/dev/null 2>&1 || true; done
