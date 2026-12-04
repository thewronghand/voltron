# Chapter 2 — implementation round 2 brief

Same repository, branch and constraints as `ch2-r1-brief.md` (no push, no cluster changes, English one-line commits AND English code comments, baseline/golden frozen, no `any`). Review to address: `ch2-r1-review.md` in this folder (read it in full).

## Fix now

1. **HIGH-1 framing.** The raw parser accepts a body without Content-Length (chunked or close-delimited) ONLY for streamed HTML page responses (200 on an HTML page route). CSV, JSON, redirects (301) and every 4xx/5xx must keep strict Content-Length framing, as in Chapter 1. Make framing a per-case expectation. Also assert `content-length` equals the golden statement length in `download()` and in every raw case with press delta > 0. Add tests proving a CSV response without Content-Length and a JSON response without Content-Length both fail parity. Fix the doc sentence accordingly.
2. **MEDIUM-2 determinism only.** Do not change the user-visible behaviour of a hole failure after the head yet (its registration wording is pending the user's decision). Only make it deterministic and testable: document precisely what the app emits for HTTP/1.1 (chunked, no terminating chunk, reset?) and HTTP/1.0 (close-delimited; FIN or RST?) at the app socket, and add a unit test pinning that app-level behaviour. The orchestrator will measure through Envoy after deploy — provide a small script `tools/fault-probe.ts` (no cluster mutation inside it) that, given a base URL and a page path, sends raw HTTP/1.0 and HTTP/1.1 requests and prints status, framing headers, byte count, whether `</html>` arrived, and whether the connection ended with FIN or error/RST.
3. **MEDIUM-4 header allow-list.** In parity, pin the exact public response header-name set per route class: HTML page 200, JSON 200, CSV 200, 301 redirect, 404, 405 (and 400/503 where parity already produces them). Any extra header (e.g. a future Next default) must fail parity. Add one HTML request with `RSC: 1`, `Next-Router-Prefetch: 1`, `If-None-Match: *` that must still return 200 HTML with equal figures and the HTML header set.
4. **Hover beacon position.** Move the beacon back to just before `</body>` as in Chapter 1 if streaming allows it while still working (it must run after `.button` exists — e.g. the shell's closing `</body>` is sent after all boundaries resolve in React's stream; measure where React puts trailing body content). If not possible, explain exactly why in the doc with the measured evidence.
5. **README C-09 text**: change "Local `wrangler dev`" to what is actually used (`workerd serve` in a pod, version-pinned). Touch only that row's wording — do not add C-15 or any new register entry (pending user).
6. **LOW items** from the review: 5 (keep h2 order; fail if a `<div hidden id="S:…">` has no matching `$RC`/`$RS`), 6 (restore pinned methods on finish/close, or assert `writableEnded`), 7 (workerd install from a Bun lockfile with integrity; pin `ca-certificates` apt version), 8 (English comment at `services/portal-next/src/front.ts:15`, and grep the whole diff for any other non-ASCII in comments), 9 (`up.sh`: apply ingress before tightening the button AuthorizationPolicy so a redeploy over Chapter 1 has no 403 window; `--cascade=foreground` for the portal deletion), 10 (edge-module test follows transitive imports).

## Hold (do NOT do)

- No README/기획 registration of C-15 (chunked HTML, 502 → truncated 200) or of the no-hydration (`/_next/static` 404) entry.

## Gates and report

Same as round 1: `bun install --frozen-lockfile`, `bun run test` (counts), `bun run typecheck`, both `next build`, worker bundle hashes, docker builds of changed images, `bash -n infra/up.sh`, `git diff origin/main -- baseline golden` empty. Report commits (sha + title), exit codes, and anything deviating from this brief.
