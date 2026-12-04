# Chapter 2 — review round 3 (Claude opus, independent)

- Target: `git diff f55a58d 08855fc` (9 files, +237/−45); whole chapter `origin/main..08855fc` for context
- Verdict: **PASS** — CRITICAL 0, HIGH 0, MEDIUM 0, LOW 3
- Gates re-run by reviewer (scratch copy at 08855fc): `bun run test` 72/72 EXIT=0; `bun run typecheck` EXIT=0; `bash -n infra/up.sh` EXIT=0; baseline/golden diff empty. Cluster read-only: no `chapter-2-transition-button`, no `portal`, no VirtualService with `fault:`. No traffic sent.
- Orchestrator: deployed 08855fc (`up.sh` EXIT=0, 77 s); cluster parity 190 cases / +22, all PASS lines (incl. complete pages, exact header names, equal visible text in order), EXIT=0.

## Round-2 finding status

| # | Status | Evidence |
|---|---|---|
| M1 truncation | RESOLVED | `raw-http.ts:117` streamed 200 HTML without Content-Length must end with `</html>`; missing terminating chunk never parses (`:72,104,160`); covers sweeps, raw cases, HTTP/1.0 exchanges, `wire`, bodyPath refs. Mutations fail tests. |
| M2 doc | RESOLVED (behaviour HELD) | `chapter-2.md:116-122` condition/before/after/consequence, direction pending. |
| L1 late restore test | RESOLVED | `front.test.ts:117-138`; round-1 early restore fails it. |
| L2 log/header sets | RESOLVED | `fetchedHeaderClass` in `download()` and `publicJson`; log lines match code. |
| L3 fault-probe | RESOLVED | decoded `payloadBytes`, trimmed `htmlEnd`; `dechunk` edge cases exercised. |
| L4 up.sh cleanup | PARTIAL (→ new L1) | trap + final gate added, but explicit `exit 1` in the window skips the ERR trap. |
| L5 doc | PARTIAL (→ new L3) | status/open item 2 stale after deploy. |
| r1-L5 pageFigures | RESOLVED, residual gaps (→ new L2) | `visibleWords` compares every body word in order; mutations fail. |
| Hold (C-15/no-hydration registration, pre-header hole failure) | HELD | untouched as briefed. |

## LOW

1. `infra/up.sh:227` — `[[ "$attempt" != 60 ]] || { …; exit 1; }` runs with `transition_applied=true`; an explicit `exit` does not fire the ERR trap (reproduced, bash 5.3.9, `set -Eeuo pipefail`), so the policy (gateway→button 8080) survives and the final gate never runs. Also: the final gate fails open if `kubectl get` itself fails (empty substitution inside `if`); `failed()` runs diagnostics before deleting the policy, and SIGINT/SIGTERM skip ERR; a failure inside `routes=$(istioctl …)` runs `failed()` twice. Fix: replace `exit 1` with `false` or use an `EXIT` trap checking `transition_applied`; delete before diagnostics; make the gate fail closed (`present=$(…)` as its own statement, then `[[ -z $present ]] || false`).
2. `tools/parity.ts:187-189, 208` — `withoutHidden` regex drops any div whose tag merely contains "hidden" (`aria-hidden="true"`, `class="sr-hidden"`), and `visibleWords` ignores content between `</body>` and `</html>` (browsers move it into body). Injected `<div aria-hidden="true">Maintenance tonight</div>`, `<div class="sr-hidden">…`, `</body><p>Maintenance tonight</p>` into a baseline page: all pass undetected (`<p hidden>` is caught). Fix: match only the boolean `hidden` attribute; take body up to `</html>`/end with `</body>` removed; add both shapes to the unit test.
3. `docs/architecture/chapter-2.md:9, 238, ~150` — status says round 3 not deployed; open item 2 says Envoy behaviour "to be measured" though `:130-138` reports it; a probe sentence is fused into a bullet.

## Answers to review questions

- No parity check is weaker: CSV byte-exact + strict Content-Length + CSV header set; JSON value-exact + Content-Length + header set; raw statuses/press deltas/one-response checks unchanged; HTML strictly stronger.
- Page sweeps over raw sockets send only `Host` (fetch sent Accept-Encoding etc.); no HTML request with `Accept-Encoding` remains in parity (today `compress: false`, no Envoy compressor). Optional: one `wire` case with `Accept-Encoding: gzip, br`. Not a finding.
- Full visible text comparison correct apart from L2; exclusions limited to footer, counter panel by shape, caption wording (in counter regex), non-rendered elements.
- fault-probe numbers correct for chunked and close-delimited.
- No `any`; comments ASCII English.

## Not verified

Cluster parity (orchestrator data used); `payloadBytes` through Envoy (re-probe outstanding); a live `up.sh` failure inside the transition window; browser rendering of text after `</body>`/inside `aria-hidden`; rebuild after apt pins superseded; `wire` block against a non-Envoy front.
