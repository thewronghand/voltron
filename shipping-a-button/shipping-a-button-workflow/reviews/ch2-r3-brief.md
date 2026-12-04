# Chapter 2 — implementation round 3 brief

Same repository, branch and constraints as rounds 1–2 (no push, no cluster mutation and no traffic against the cluster this time — the orchestrator deploys and runs parity; English one-line commits and English code comments; baseline/golden frozen; no `any`). Review to address: `ch2-r2-review.md` in this folder.

## Fix now

1. **M1 truncation.** Every streamed HTML response must end with `</html>` (after trimming trailing whitespace) to pass parity, and a chunked one must also have its terminating chunk. Apply this everywhere parity accepts a streamed page (raw cases, HTTP/1.0 exchanges, sweeps). Unit tests: a truncated close-delimited page fails; a chunked page without the terminating chunk fails; a complete page passes.
2. **pageFigures PARTIAL.** After applying React reveals, compare the full visible text sequence of the page (all visible text in document order, scripts/styles/hidden content excluded, whitespace normalised) against the baseline page, with only the already-agreed exclusions (footer; counter values and clock compared by shape; the Chapter 1 caption wording change). Extra visible text anywhere must fail. Unit test: inserting a stray paragraph fails.
3. **LOW 1** — portal-next test for late header restore (a `setHeader`/`write` after `render()` resolves must not leak Next headers); it must fail against the round-1 early-restore behaviour.
4. **LOW 2** — parity log wording must match what is actually checked; prefer checking the CSV header-name set in `download()` too, and the class sets in the page and JSON fetch sweeps where the transport exposes raw names (otherwise word the log precisely).
5. **LOW 3** — fault-probe: report the decoded payload length for chunked responses, and `htmlEnd` = trimmed body ends with `</html>`.
6. **LOW 4** — `infra/up.sh`: if the script fails after applying `35-transition.yaml`, the ERR trap deletes `chapter-2-transition-button`; the final gate asserts it is absent.
7. **LOW 5** — refresh `docs/architecture/chapter-2.md` status and outstanding list. Orchestrator data to record: round 2 deployed at f55a58d (`up.sh` EXIT=0, 83 s), cluster parity 190 cases / +22 EXIT=0; fault probe through ingress with settlement `/internal/m/M001/2026-07/daily` aborted 500 (Istio fault injection, removed afterwards): HTTP/1.0 → 200, close-delimited, 12,342 raw body bytes, no `</html>`, FIN; HTTP/1.1 → 200, chunked, 1,925 raw body bytes, no terminating chunk, no `</html>`, FIN; healthy → both 200 with `</html>`. Also state review-r2 M2 honestly: when a hole fails before Next flushed anything, round 1 closed the socket with no bytes and round 2 sends a 200 head first — a visible change whose direction is pending the user's decision. Split the paragraph at the old line 178.

## Hold (do NOT do)

- Do not change the pre-header hole-failure behaviour (review-r2 M2) — pending the user's C-15 answer.
- No C-15 / no-hydration registration in README or planning.

## Gates and report

Same as round 2. Report commits (sha + title), exit codes, and deviations.
