# Chapter 2 — review round 1 (Claude opus, independent)

- Target: `git diff origin/main feat/chapter-2-stack-runtime` at 6a99038
- Verdict: **FAIL** — CRITICAL 0, HIGH 1, MEDIUM 3, LOW 6
- Gates re-run by reviewer: `bun run test` 63/63 EXIT=0; `bun run typecheck` EXIT=0 (also from a clean `git archive`); `bash -n infra/up.sh` EXIT=0; button-worker dist hashes match the doc.
- Orchestrator: deployed with `infra/up.sh` (EXIT=0, 134s); cluster parity `--downloads 3` → 190 cases / +22, PASS, EXIT=0 (2026-12-04).

## HIGH

1. `tools/raw-http.ts:48-74` (used by `parity.ts` `rawSocketCase`) — `parseResponses` now accepts chunked and close-delimited bodies for every response, not only HTML. Chapter 1 threw on any raw response without Content-Length, which covered CSV press cases, JSON and every 4xx/405. `download()` (`parity.ts:299-305`) does not check Content-Length either, so CSV framing is no longer enforced anywhere — exactly where the new workerd hop could change it. The doc's "parity accepts the framing for HTML only" (`docs/architecture/chapter-2.md:144`) is wrong. Fix: make framing a per-case expectation (chunked/close-delimited only for HTML routes; Content-Length required for CSV, JSON and every non-200); assert `content-length` equals the golden length in `download()` and delta>0 raw cases; add a test that rejects a chunked CSV.

## MEDIUM

2. `services/portal-next/app/request.ts:19-22` — a hole failure after the head is a clean close-delimited 200 to an HTTP/1.0 client (measured locally: 200, FIN, 2,031 bytes, no daily table, no `</html>`, nothing published). Chapter 1 answered 502. The doc's "strict clients see a truncated transfer" holds only for chunked HTTP/1.1. Behaviour through Envoy is unmeasured. Fix: measure through ingress for 1.0 and 1.1; add as parity fault case or recorded observation; register it naming the HTTP/1.0 outcome.
3. Compromises described but not registered: chunked HTML (proposed C-15), 502 → 200+reset on hole failure, beacon moved into content, `/_next/static/*` 404 (no hydration). `README.md:173` C-09 still says `wrangler dev` while the cluster runs `workerd serve`. CLAUDE.md rule 4 requires decision-log rows. Fix: add C-15 (and others), §9 rows, correct C-09.
4. No check of real Next response headers: unit tests use a fake Next; parity asserts only `content-type` for HTML/JSON. Pinning works today (reviewer verified) but a Next bump could regress silently. Fix: assert exact header-name set per route class in parity; add one request with `RSC: 1` + `Next-Router-Prefetch: 1` + `If-None-Match: *` that must still return HTML figures.

## LOW

5. `tools/parity.ts:132-170` `pageFigures` compares chosen regions only; extra visible text and content left in `<div hidden>` pass; headings/header rows are sorted so order is unchecked. Fix: keep h2 order; fail if a `<div hidden id="S:…">` has no matching `$RC`/`$RS`.
6. `pinResponseHeaders` restores methods as soon as `render()` resolves (`portal-next/src/front.ts:92`, `api-edge/src/front.ts:31`); in buffer mode an early resolve would drop buffered chunks. Fix: restore on `finish`/`close` or assert `writableEnded`.
7. `services/Dockerfile:82,87` — workerd stage uses `npm install` without lockfile/integrity (D6 says Bun); `ca-certificates` unpinned. Fix: pin by integrity and apt version.
8. `services/portal-next/src/front.ts:15` — Korean in a code comment ("2장 contract shim"). Code-repo comments must be English.
9. `infra/up.sh` — `25-authorization.yaml` (line 143) removes ingress→button before `50-ingress.yaml` (line 212) reroutes CSV: RBAC 403 window on redeploy over Chapter 1; `delete deployment/portal --wait=true` (line 206) can race the stale-proxy assertion. Fix: apply ingress first (or note the window); `--cascade=foreground`.
10. `kernel/src/front.test.ts` "edge modules use no Node built-ins" greps a fixed list and misses transitive imports (low risk: `next build` catches it).

## Confirmed OK

baseline/golden untouched; no `any`; kafkajs patch present. portal-next headers exactly Content-Type/Connection/Date/Transfer-Encoding even with RSC/Next-*/If-None-Match/x-middleware-subrequest; 301/404/405/503 framed with Content-Length and decided before Next; raw `/./`, `//`, `/_next/*`, `/favicon.ico` → 404; query dropped before Next. All 73 HTML pages equal under `pageFigures`; beacon text byte-identical; money BigInt, bp integers. Events: full GET publishes both, RST mid-stream and hole failure publish 0, publication on `finish` (not `after()`). api-edge: 110 endpoints value-equal, exact JSON Content-Type with Content-Length and `Connection: close`, `runtime = 'edge'` on all routes. Worker forwards only method/path/query, passes through Date/Content-Type/Content-Disposition/Content-Length, `globalOutbound` = button only, `retries.attempts: 0`. AuthorizationPolicy: button callable only by `sa/button-worker`; Kafka only portal-next of the new workloads. Ingress ordering correct; data-plane gate regex covered by `bootstrap.test.ts`. Parity: CSV golden-hash exact, JSON value-exact, every raw status/press delta unchanged.

## Not verified

In-cluster workerd behaviour, Host-less HTTP/1.0 CSV through the worker, worker effect on RST deltas (cluster parity later passed these cases), Envoy downstream close on upstream mid-body reset, browser behaviour of in-body meta refresh and reveal scripts.
