# Chapter 2 — implementation round 5 brief

User decision (2026-12-04 13:01 KST, relayed): **"C-15 등록, 나머지는 고치기"** — register C-15; fix the rest.

Same repository, branch and constraints as before (no push; no cluster mutation and no traffic to the cluster at 127.0.0.1:8098 — the orchestrator deploys and runs parity; English one-line commits and English code comments; baseline/golden frozen; no `any`). Current HEAD b781bcd.

## 1. Register C-15 (README §6 Compromise Register)

Ground: P-2 (1) — S-02's streaming SSR with Next.js and S-07's framing/HTTP contract cannot both be satisfied literally. Follow the style of C-11..C-14 exactly. C-15 covers exactly:
- Streamed HTML pages are framed chunked (HTTP/1.1) or close-delimited (HTTP/1.0) instead of `Content-Length`. JSON, CSV, redirects and errors keep `Content-Length`.
- A hole failure **after** the 200 head was flushed yields a truncated 200 instead of Chapter 1's 502: HTTP/1.1 clients can detect it (no terminating chunk), HTTP/1.0 clients cannot (clean close). Cite the orchestrator's Envoy measurement (HTTP/1.0: 200, close-delimited, no `</html>`, FIN; HTTP/1.1: 200, chunked, no terminating chunk, FIN).
- The hover beacon sits at the end of the page content instead of just before `</body>`, because of stream order — cite the byte-position evidence already in `docs/architecture/chapter-2.md`.
- The Next.js static asset paths added by item 3 below (Chapter 0 answers 404 for them), listed as the exact pattern/allow-list, with the reason (S-02's Next.js requires its client runtime for hydration).
Update the chapter-2 doc's "Not satisfied literally" list to point at C-15 instead of "pending the user's decision". (The orchestrator adds the Korean planning §9 row; do not edit planning.)

## 2. M2 fix — pre-head hole failure returns 502

If a hole fails **before any byte of the response head was sent**, the client must get Chapter 1's 502 (kernel error path, Content-Length framed, error header set), not a 200 head. After the head was flushed, behaviour stays as registered in C-15. Unit tests for both sides of the boundary (mutation: forcing the old always-200 path must fail). Extend `tools/fault-probe.ts` if needed so the orchestrator can observe the pre-head case through Envoy; document how to provoke it (e.g. which downstream/path to fail so that the failure happens before Next flushes), without mutating the cluster yourself.

## 3. Hydration — serve Next's static assets

Pages reference `/_next/static/*` assets that currently 404, so the client runtime never loads. Serve exactly the files produced by the build (exact allow-list generated from the build output at build/start time — not a prefix pass-through), GET only (other methods follow the existing method-first rule → 405), with a pinned header set including an immutable cache header (`Cache-Control: public, max-age=31536000, immutable`) and `Content-Length`. Everything not in the allow-list stays 404 exactly as now (including `/_next/data`, `/_next/image`, unknown hashes, dot segments, encoded variants, query on assets?) — decide and test.
- Add parity coverage: every asset referenced by the 73 pages returns 200 with the pinned header class and Content-Length equal to the file size; a non-listed `/_next/static/...` path stays 404; POST to an asset → 405.
- **Before registering anything, check that serving these paths breaks no existing contract/parity case.** If any existing case would change (status or press delta), stop, do not register, and report exactly which case.
- Verify hydration in a real browser (Playwright with the preinstalled Chromium is fine) against a **local** portal-next with fixture downstreams: page hydrates (e.g. React root attached / no hydration mismatch), **no console errors**, the hover beacon fires exactly once on hover. Report the evidence. The orchestrator will repeat the browser check against the cluster.

## Gates and report

Same gates as round 4, plus the browser check. Report commits (sha + title), exit codes, the C-15 text, the asset allow-list size, and deviations. State explicitly whether the request hot path for CSV downloads changed (it should not).
