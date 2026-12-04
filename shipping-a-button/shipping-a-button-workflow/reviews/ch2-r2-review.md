# Chapter 2 — review round 2 (Claude opus, independent)

- Target: `git diff 6a99038 f55a58d` (round-2 delta), whole chapter `origin/main..f55a58d` for context
- Verdict: **PASS** — CRITICAL 0, HIGH 0, MEDIUM 2, LOW 5
- Gates re-run by reviewer: `bun run test` 69/69 EXIT=0; `bun run typecheck` EXIT=0; `bash -n infra/up.sh` EXIT=0; baseline/golden diff empty. Mutation checks in a `git archive` scratch copy.
- Orchestrator: deployed f55a58d (`up.sh` EXIT=0, 83s); cluster parity 190 cases / +22, all PASS lines, EXIT=0. Fault probe through ingress with settlement `/internal/m/M001/2026-07/daily` aborted 500: HTTP/1.0 → 200, close-delimited, 12,342 body bytes, no `</html>`, FIN; HTTP/1.1 → 200, chunked, 1,925 bytes, no terminating chunk, no `</html>`, FIN. Healthy: both 200 with `</html>`.

## Round-1 finding status

| # | Status | Evidence |
|---|---|---|
| H1 framing | RESOLVED (HTML part → new M1) | `raw-http.ts:94-95` admits non-Content-Length bodies only for `streamed` + 200 + `text/html; charset=utf-8`; `bytes()`, `download()`, delta>0 raw cases check Content-Length; tests reject chunked CSV/JSON and close-delimited JSON. Mutation of the guard fails 2 tests. |
| M2 hole failure determinism | RESOLVED as briefed (→ new M2) | app-socket bytes pinned for HTTP/1.1 and 1.0, before/after shell flush; `tools/fault-probe.ts` GET-only. Mutation removing `flushHeaders()` fails the "before" test. Registration held. |
| M3 registration / C-09 | C-09 RESOLVED; rest HELD | only the C-09 row changed. |
| M4 header pinning | RESOLVED | per-class header-name sets `raw-http.ts:37-57`, duplicates fail, dedicated block `parity.ts:337-364` incl. RSC/Prefetch/If-None-Match. Mutation fails a test. |
| L5 pageFigures | PARTIAL (brief scope done) | order kept; `revealed()` fails on unrevealed segment / empty placeholder. Extra visible text outside extracted regions still passes. |
| L6 pin restore | RESOLVED (test gap → new L1) | restore on `close`; api-edge late-end test. |
| L7 Dockerfile | RESOLVED | workerd via `bun.lock` sha512; apt pins for ca-certificates/openssl/libssl3 (rebuild fails loudly when superseded — documented). |
| L8 comments | RESOLVED | non-ASCII only in rendered content strings. |
| L9 up.sh | RESOLVED for button; portal window documented | `35-transition.yaml` + route-table wait + foreground delete. |
| L10 edge imports | RESOLVED | transitive walker; mutations fail it. |

## MEDIUM

1. `tools/raw-http.ts:107-111`, `tools/parity.ts:401-404` — a truncated close-delimited page passes parity: for `streamed` cases EOF counts as complete regardless of length; HTTP/1.0 page exchanges and raw HTML cases without `bodyPath` check status only; `pageFigures` catches truncation only if it removes a placeholder's content. The fault probe measured exactly this shape via Envoy (HTTP/1.0 200, no `</html>`, FIN). Fix: require streamed bodies to end with `</html>` (trimmed); unit test for a close-delimited page without `</html>`.
2. `services/portal-next/src/front.ts:77-84`, `docs/architecture/chapter-2.md:108` — visible behaviour change described as none. Condition: hole fails before Next flushed anything. Before (r1): socket closed with no bytes (through Envoy, retries 0, a gateway 5xx — not measured). After (r2): pinned 200 head first, so always 200 with empty/short body; kernel 502 path unreachable for hole failures. Window is small in practice. Fix: state before/after + condition in the doc and leave direction to the user; or when `!response.headersSent` skip `flushHeaders()` and let the kernel write Chapter 1's 502.

## LOW

1. `portal-next/src/front.ts:95-99` — late restore untested in portal-next (mutation to round-1 behaviour still passes 4/4). Add a late setHeader/write test.
2. `tools/parity.ts:364, 381-388` — log claims "CSV 200 is checked on every press below", but `fetch` downloads check values not the header-name set; 73-page and 110-JSON fetch sweeps check no header sets. Check keys in `download()` or fix the log.
3. `tools/fault-probe.ts:62-64` — `bodyBytes` counts raw chunked bytes (chunk-size lines included); `htmlEnd` uses `includes`. Report decoded length; use `trimEnd().endsWith("</html>")`.
4. `infra/up.sh:206-222` — a failed run between applying and deleting `35-transition.yaml` leaves `chapter-2-transition-button` (gateway→button 8080). Delete in the ERR trap or gate its absence. Cluster currently clean.
5. `docs/architecture/chapter-2.md:5, 178, 211` — status still says round 2 not deployed; outstanding list stale; portal-window note runs into the ingress paragraph.

## Confirmed OK

CSV byte-exact with strict Content-Length on every channel; JSON value-exact with Content-Length; raw statuses/press deltas unchanged; one-response-per-connection checks kept. Header allow-lists neither too loose nor too tight; `transfer-encoding` only for HTML on HTTP/1.1. `revealed()` handles `$RC`/`$RS` and nesting. `abort()` ends with FIN, publishes nothing. Transition policy scoped to `app: button`, port 8080, gateway principal only. Dockerfile pinning as described. fault-probe GET-only. No `any`; comments English. Beacon placement explained with byte offsets. Cluster (read-only): `button-callers` present, no transition policy, old portal gone, no VirtualService with `fault`.

## Not verified

Envoy outcome for a failure before any head; browser behaviour of truncated close-delimited page; redeploy over Chapter 1 with this `up.sh`; rebuild after apt pins are superseded; parity `wire` block against a non-Envoy front.
