# Chapter 2 — implementation round 4 brief

Same repository, branch and constraints as rounds 1–3 (no push; no cluster mutation and no traffic to the cluster — the orchestrator deploys and runs parity; English one-line commits and English code comments; baseline/golden frozen; no `any`). Review to address: `ch2-r3-review.md` in this folder.

## Fix now

1. **L1 `infra/up.sh` transition cleanup.** Every exit path after `35-transition.yaml` is applied must remove `chapter-2-transition-button` — including the explicit `exit 1` on the route-wait timeout and SIGINT/SIGTERM. Use an `EXIT` (and INT/TERM) trap that checks `transition_applied`, or `false` instead of `exit 1` plus signal traps. On failure, delete the policy BEFORE printing diagnostics. Make the final absence gate fail closed: run `present=$(k … get … -o name --ignore-not-found)` as its own statement so a `kubectl get` failure trips errexit, then `[[ -z $present ]] || false`. Avoid running `failed()` twice when a command substitution fails, if cheap. Prove it with a stubbed-kubectl bash test (timeout path, signal path, get-failure path) — no cluster.
2. **L2 parity visible text.** `withoutHidden` matches only the boolean `hidden` attribute (not `aria-hidden`, not class names containing "hidden"). `visibleWords` reads the body up to `</html>` (or end of page) with the `</body>` tag removed, so text after `</body>` is compared. Unit tests for the three reproduced cases: `<div aria-hidden="true">Maintenance tonight</div>`, `<div class="sr-hidden">Maintenance tonight</div>`, `</body><p>Maintenance tonight</p>` — each must fail; `<p hidden>` / React hidden segments still excluded correctly.
3. **Accept-Encoding pin.** Add one HTML parity request (in the `wire` block) with `Accept-Encoding: gzip, br` that must return 200, uncompressed (no `content-encoding`), exactly the HTML header-name set, complete page, equal figures and visible text.
4. **L3 doc.** `docs/architecture/chapter-2.md`: status must record round 3 as deployed (08855fc, `up.sh` EXIT=0, 77 s; cluster parity 190 cases / +22, EXIT=0, including the new complete-page / header-name / visible-text checks) and round 4 as the current round; rewrite open item 2 (the Envoy fault-probe measurement is done — results already in the doc; the decoded `payloadBytes` re-probe is still outstanding); split the fused probe paragraph (~line 150).

## Hold (do NOT do)

- Pre-header hole-failure behaviour (review-r2 M2), C-15 and no-hydration registration — pending the user's answer.

## Gates and report

Same as round 3. Report commits (sha + title), exit codes, deviations.
