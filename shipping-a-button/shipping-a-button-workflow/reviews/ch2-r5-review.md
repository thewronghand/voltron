# Chapter 2 — round 5 review

Scope: `git diff b781bcd..d0ea259` in `shipping-a-button-code` (3 commits on `feat/chapter-2-stack-runtime`):

- `afce6ba` Serve the build's exact client assets and answer a hole failure before the head with 502 in portal-next
- `6d4cadf` Count fault-probe outcomes and cover client assets in parity
- `d0ea259` Register C-15 and record round 5 in the Chapter 2 doc

Brief: `reviews/ch2-r5-brief.md`. Read-only review. No cluster access and no traffic to 127.0.0.1:8098.

## Gates run by the reviewer

- `bun run test` (services): **EXIT=0**, 82 tests, 82 pass.
- `bun run typecheck`: **EXIT=0**.
- No `any` and no `../` imports outside the folder in the diff. Comments are in English. `baseline/` and `golden/` are untouched.
- `git grep _next b781bcd -- tools baseline infra services/kernel` returns nothing, so no existing parity or contract case requests a `/_next/` path. The changes to `tools/parity.ts` add checks only; no existing case changes status, delta or header class.
- CSV hot path: unchanged. The diff does not touch button, button-worker or the kernel. The ingress `statements` regex route still sends CSV to button-worker before the portal catch-all.

## Findings

### MEDIUM-1 — after a pre-head 502, a late `statusCode = 200` makes the front publish PageViewed/PeriodSelected

`services/portal-next/src/front.ts:127` (`return await outcome && response.statusCode === 200;`). Related: `silence()` at `front.ts:133-141`.

After the pre-head branch answers 502, `silence()` turns the methods Next calls into no-ops. Next can still assign the `statusCode` property, because `silence()` only replaces methods. `stream()` then treats the request as a success when `outcome` is true (the 502 reached `finish`) and `statusCode === 200`. The `answered` flag is checked in the `catch` block but not on the success path.

Failure scenario: a hole fails before the head, and Next then assigns `res.statusCode = 200`. The compiled handler contains such an assignment: `if(!y.status||…||(s.statusCode=y.status))`. The client receives `502 Bad Gateway`, but `portalFront` publishes `interaction.page-viewed.v1` and, on a period page, `interaction.period-selected.v1`. Chapter 1 publishes nothing on a 502. The doc's "Nothing is published" (chapter-2.md, round 5 bullet) does not hold in this case.

Reproduced with a scratch harness that runs the real `portalFront` and the kernel's `httpServers`, whose render calls `abort()` and 10 ms later sets `response.statusCode = 200`:

```
HTTP/1.1 502 Bad Gateway published: ["interaction.page-viewed.v1","interaction.period-selected.v1"]
```

The doc says this branch is not reached on the current build, so the impact is limited. Even so, the guarantee this round adds should not depend on Next leaving `statusCode` alone.

Fix: `return !answered && await outcome && response.statusCode === 200;`, or check `if (answered) return false;` after `render()` resolves. To pin it, have the existing pre-head test also assign `response.statusCode = 200` after `abort()`; its `f.sent.length === 0` assertion then catches a regression.

### LOW-1 — `headersSent` marks "head committed", not "a byte of the head was sent"

`services/portal-next/src/front.ts:90-96`; `docs/architecture/chapter-2.md` ("The boundary is Node's `headersSent` …"); README C-15 ("fails before any byte of the head").

In Node, `headersSent` becomes true once `writeHead()` has stored the head (`_header`). The head goes onto the socket only with the first write, `flushHeaders()` or `end()`. If a hole fails after a `writeHead()` but before any flush, the after-head branch runs `destroy()` and the client gets zero bytes and FIN. Through Envoy that is a gateway 5xx ("reset before headers"), neither the 502 nor a truncated 200.

Next 16.5.0's page path does not open this window: it flushes with `flushHeaders()` on the first chunk (`pipe-readable.js:73`), and the pin's `writeHead` passes straight through. So this is wording, not a live bug.

Recommend: describe the boundary as "the head was committed (`headersSent`)" in C-15 and the doc, or test `response.socket?.bytesWritten`/`_headerSent` if the literal wording is meant.

### LOW-2 — the pre-head 502 branch cannot be provoked; the real-Next evidence is not committed

`docs/architecture/chapter-2.md` "How often is the pre-head branch reached?"

The brief asked how to provoke the pre-head case through Envoy. The doc instead says honestly that no downstream fault reaches it, and that `fault-probe --repeat` can only confirm its absence. The only evidence that the branch works with the real Next build is a local manual experiment ("calling `abort()` before Next ran … handler finished within 22 ms"). No test or script in the repo reproduces it. The unit test uses a fake render. This deviation from the brief is acceptable, but the orchestrator should know that this behaviour is pinned only by the synthetic test. Recommend committing the experiment as a test against the built app, or recording it as a known limit.

### LOW-3 — parity's asset block checks less than C-15 and the brief state

`tools/parity.ts:461-489`.

- **File size.** The brief asks for "Content-Length equal to the file size". By default parity checks only that Content-Length equals the bytes received; file equality needs the optional `--static-dir`. A local build's static directory may not match the image's (the build ID differs, and chunk hashes are only assumed stable across macOS and the linux/arm64 build). Recommend running `--static-dir` on the static directory copied out of the deployed image (`docker cp` from the built image).
- **Coverage.** Only page-referenced assets are fetched through the ingress (6 of 9). The three build-ID manifests are in the allow-list and served with 200, but no ingress check covers them. Requests are HTTP/1.1 only.
- **Case.** `sample.toUpperCase()` upper-cases the whole path (`/_NEXT/STATIC/…`), so through the ingress it shows only that the prefix is case-sensitive, not the file name. The unit test does cover `0ABC_X-1.js`.
- **Press delta.** C-15 says "All of these have press delta 0", but the asset block runs before the counter baseline is read, so parity does not measure it. It holds by construction, since assets never reach button, but the README states it as if measured.

## Checked, no finding

- **Pre-head 502 bytes.** `restore()` hands back the original methods. `writeResponse` runs `writeHead`/`end` synchronously inside its promise executor, before `silence()` is installed, so the 502 is written in full. `writeHead`'s header object overrides the pinned `text/html` Content-Type. Content-Length is the only pass-through header. A second `abort()` is a no-op (`answered`). The `close` handler no longer restores once `answered`.
- **Next after the abort.** Next's writer resolves its `close` through `res.writableFinished`, or through `finish`/`close` events that still fire. `write` returns true, so it never waits for drain. A late `res.destroy()` from the writer's `abort` (not silenced) was measured with a sync/microtask/nextTick destroy right after `end()`: the full 142-byte 502 still arrived each time, because the bytes were already handed to the OS.
- **Asset routing.** `infra/istio.yaml` keeps `pathNormalization: NONE`, so `./`, `../`, `%2F`, `%5F` and `%2E` reach the front server raw and miss the exact-key Map. The catch-all `portal` route sends `/_next/*` to portal-next. The method check comes first (HEAD/POST/PUT → 405), then readiness (kernel), then the asset lookup on `requestPath` with the query stripped. Next is never called and nothing is published (unit test: `renders === 0`, `sent.length === 0`).
- **Assets at start.** Synchronous read, about 573 KB of Buffers outside the 192 MB heap cap. Start fails fast on an unknown extension or an empty directory. The Dockerfile copies `.next/static` to `/app/services/${APP}/.next/static`, which matches `new URL("../.next/static", import.meta.url)` from `src/server.ts`. api-edge gets an unused copy, and the comment says so.
- **Header classes.** The `asset` class in `raw-http.ts` matches what `writeResponse` emits plus Envoy's `server` and `x-envoy-upstream-service-time`. A unit test rejects a missing `cache-control`.
- **fault-probe.** `outcome`/`tally` classify 502 by status and framing, and a 200 as complete only with `</html>` and a terminating chunk (for 1.1). `--repeat` validates a positive integer. The probe still sends GETs only.
- **C-15 and doc vs code.** The C-15 text and the doc's "Not satisfied literally" items 1, 2, 4, 5 and 9 match the code, apart from LOW-1 and LOW-3. The beacon byte positions cited (1,903 / 10,984) match the doc.

## Summary

CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 3

**Verdict: PASS** (0 CRITICAL / 0 HIGH). MEDIUM-1 is a one-line fix and is recommended before deployment.

## Re-review (round 6)

Scope: `git diff d0ea259..ff49171` (70a1ae5, a5e7c32, ff49171). Read-only. Gates: `bun run test` EXIT=0 (84/84, real-Next test ran), typecheck EXIT=0. Mutations: dropping `!answered` fails the synthetic pre-head test (the real-Next test does not catch it — Next never assigns statusCode on that path; documented); re-inserting the old `flushHeaders()` fails `next-render.test.ts`; removing `.next` skips it.

Round 5 findings: MEDIUM-1, LOW-1, LOW-2, LOW-3 all resolved.

Findings:
- **LOW-A** `tools/parity.ts:474-476`, README C-15: parity fetches referenced assets ∪ 3 manifests but never asserts that set equals the full build allow-list, so "all nine files" can silently go stale if a build emits an unreferenced chunk. Fix: with `--static-dir`, assert set equality; otherwise word it as "every referenced file plus the three manifests".
- **LOW-B** `tools/parity.ts:19`: the usage example `--static-dir services/portal-next/.next/static` now fails with ENOENT (local build id ≠ image build id). False fail only. Fix: point to the `docker cp` recipe in chapter-2.md.
- **LOW-C** `services/portal-next/src/next-render.test.ts:48-100`: `downstream` listens before the `try`, so a setup failure leaves it open and `bun run test` (and `up.sh`) can hang; the 5 s race timer is never cleared. Fix: `try/finally` right after listen or a test timeout; clear the timer.

Verdict: **PASS** (0 CRITICAL / 0 HIGH / 0 MEDIUM / 3 LOW).
