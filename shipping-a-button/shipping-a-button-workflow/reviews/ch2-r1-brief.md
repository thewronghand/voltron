# Chapter 2 — implementation round 1 brief (S-02 stack & runtime)

Repository: `/Users/euihyeon/dev/voltron-personal/shipping-a-button/shipping-a-button-code`, branch `feat/chapter-2-stack-runtime` (already checked out, based on `origin/main` 2e983d7). Work in place; do not create worktrees or other branches.

## Read first

1. `../CLAUDE.md` (project rules) — especially: function is fixed, only architecture changes; **`baseline/` and `golden/` are frozen, never edit them**; no `any`; TypeScript imports outside the folder use the workspace alias convention already in use (`@acme/kernel`, etc.).
2. `../shipping-a-button-workflow/planning/00-기획.md` §9 decision log, last four rows dated 2026-12-04 (D1, D2, D6, contract shim). They are binding.
3. `../shipping-a-button-workflow/lessons/2026-12-04-2장-T1-기본값-스파이크.md` — measured Next.js 16.5.0 / workerd defaults that differ from the Chapter 0 contract. Every row in its table must end up matching Chapter 0 (or the already-registered Chapter 1 C-12/C-13/C-14 behaviour at ingress).
4. `docs/architecture/chapter-1.md` and `README.md` (Compromise Register C-11..C-14) — the current contract as Chapter 1 delivers it.
5. `baseline/button.pl` comments — the authoritative figure/HTTP contract.

## Pinned versions (from T1)

next 16.5.0, react 19.3.1, react-dom 19.3.1, wrangler 4.171.0 (only if needed for bundling), workerd 1.20261202.1 (`@cloudflare/workerd-linux-arm64` in the image), Node 24.11.1, bun 1.3.5. Pin exact versions, no ranges.

## Tasks

### T2 — Bun tooling (D6)
- `services/`: replace `package-lock.json` with `bun.lock` (`bun install`). Keep the kafkajs postinstall patch working (it runs via `node`; verify the patched line exists after install).
- `bun run test` must run the existing `node --test` suite unchanged (do NOT port to `bun:test`). `bun run typecheck` for tsc.
- Update `services/Dockerfile` and `infra/up.sh` to use bun for install/scripts (up.sh currently runs `npm ci && npm test && npx tsc --noEmit`). Add `bun` to up.sh's required-tool check. Runtime of every service stays Node 24.

### T3 — `portal-next` (Next.js App Router, Node runtime, `output: 'standalone'`, `cacheComponents: true`)
- New workspace (e.g. `services/portal-next`) replacing the Chapter 1 `portal` service for HTML routes: `/`, `/index.html`, `/m/Mnnn` (301), `/m/Mnnn/` and `/m/Mnnn/index.html` (redirect page), `/m/Mnnn/YYYY-MM.html`. Same downstream reads as `services/portal/src/handler.ts` (hierarchy, settlement, counter internal APIs) and the same readiness gating per route (`routes.ts` `dependencies`).
- Contract shims (binding):
  - `poweredByHeader: false`, `skipTrailingSlashRedirect: true`; also set `partialPrefetching` explicitly (T1 build warning).
  - A thin custom Node server in front of the Next request handler. It inspects the **raw `req.url`** before Next normalizes anything and applies the Chapter 1 allow-list exactly (reuse `routes.ts` `route()` / kernel `requireGet`, `requestPath`): method check first → 405; then exact path → 404; then existence (merchant known, period in periods) → 404; `/m/Mnnn` → 301 with `Location: /m/Mnnn/`. Only fully admitted requests reach Next. Reuse kernel `serve()` behaviour (8 KiB head, one request per connection, health on separate port, shutdown) — do not reimplement the HTTP envelope Chapter 1 already verified.
  - 404/301/405/503 are decided before any streaming starts. Never call `notFound()` inside Suspense.
  - Response headers must match Chapter 1 portal output (Content-Type `text/html; charset=utf-8`; strip Next additions: `Vary: rsc...`, `x-nextjs-*`, `ETag`, Next `Cache-Control` — compare with what the Chapter 1 portal sends and match it).
  - Keep the Chapter 1 inline hover-beacon script exactly as-is (`pages.ts`).
  - Publish `PageViewed` / `PeriodSelected` only after the response finished successfully. Choose `after()` or the Node response `'finish'` event, and write one paragraph in the chapter-2 doc on which and why (what happens on client abort mid-stream).
### T4 — streaming SSR + PPR holes
- The period page renders the static shell (layout, nav) and streams three holes in Suspense: summary, daily table, counter panel. Figures must equal Chapter 0 (BigInt money, bp integers — use kernel figure code, no floats).
- Body bytes may differ per request in boundary order (D1); visible text and figures must not.

### T5 — `api-edge` (D2)
- Separate Next.js app (`services/api-edge`), `cacheComponents` OFF, `export const runtime = 'edge'` on every route. Serves all FR-5 JSON: `/api/merchants.json`, `/api/periods.json`, `/api/counter.json`, `/api/m/Mnnn/YYYY-MM/{summary,daily}.json` (110 value-exact endpoints + counter by shape).
- Content-Type exactly `application/json; charset=utf-8`; body serialized with the kernel BigInt JSON serializer, byte-identical to Chapter 1 output. Same raw allow-list / method / 404 behaviour as T3. If the edge runtime cannot import the kernel serializer, port the minimal pure function and add a test proving byte-equality against `baseline/out/api`.
- Edge runtime cannot use Node `http`: the same custom Node front server pattern as T3 must still front it (the front server is Node; the route handlers run in Next's edge sandbox). Record exactly what "edge" means in self-hosted Next 16.5 in the doc.

### T6 — `button-worker` + manifests (D3/D4)
- A workerd Worker (`workerd serve`, socket `*:8080`) that forwards the CSV route to `button.acme.svc.cluster.local:8080`. Image: Debian slim + `ca-certificates` (T1: slim without CA bundle crashes at start) + `@cloudflare/workerd-linux-arm64@1.20261202.1`. Bundle the worker deterministically.
- Ingress: only `^/m/M[0-9]{3}/[0-9]{4}-[0-9]{2}\.csv$` goes to `button-worker`; `/api/` → `api-edge`; `/i/` → interactions (unchanged); everything else → `portal-next`. Remove the old `portal` deployment from manifests (keep its code only if `portal-next` imports from it; prefer moving shared code into kernel).
- New ServiceAccounts/identities; `button` AuthorizationPolicy allows only the `button-worker` identity; `portal-next`/`api-edge` get the same downstream access the old portal had. Sidecar injection + STRICT mTLS as in Chapter 1. Update the data-plane gate in `up.sh` (`assert_istio_version proxies` expects specific proxies) for the new set of workloads.
- The press is still counted in `button` (FR-4). Keep every aborted-download / RST parity case; if the worker changes a press delta, do not edit the expectation to pass — report the observed delta in the doc as a finding.
- Worker must not add upstream headers that change button's behaviour (T1: wrangler dev adds `CF-Worker` and `Accept-Encoding`; `workerd serve` does not). Response headers to the client must match Chapter 1 CSV responses (status, Content-Type, Content-Disposition, Content-Length, Connection) — header order may differ.

### T7 — parity.ts (D1)
- Change only `tools/parity.ts` (and its test if any). HTML pages: compare figures and visible text extracted from the rendered HTML (summary, daily table, counter panel shape, nav links) against `baseline/out`; CSV stays byte-exact; JSON stays value-exact; all raw contract cases and press-delta accounting stay as they are. Status codes for every HTML case must still equal the expected ones.

## Constraints

- Do not modify `baseline/` or `golden/`. Do not touch chapter 1 services other than what T2/T3/T6 require.
- English one-line commit titles, no body, no trailers. Commit locally on `feat/chapter-2-stack-runtime` in logical steps. **Never push.**
- Do not run `infra/up.sh` or `kubectl apply` against the cluster — the orchestrator deploys. You may build images locally with docker and run unit tests.
- Gates before reporting: `cd services && bun install && bun run test` (all pass, report count), `bun run typecheck` EXIT 0, `next build` for both apps EXIT 0, worker bundle builds, `bash -n infra/up.sh`. Report exit codes, not summaries.
- Write `docs/architecture/chapter-2.md` (English): architecture, the shims and why (cite T1 measurements), the after()/finish choice, edge-runtime meaning, anything that could not be satisfied literally.

## Report

List commits (sha + title), gate results with exit codes, files changed, known gaps, and anything you deviated from in this brief and why.
