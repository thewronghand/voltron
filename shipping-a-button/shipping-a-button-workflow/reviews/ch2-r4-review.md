# Chapter 2 — review round 4 (Claude opus, independent)

- Target: `git diff 08855fc f1ba4b2` (5 files, +174/−29; 5173a95, 6ca2dff, b2f8537, f1ba4b2); whole chapter for context
- Verdict: **PASS** — CRITICAL 0, HIGH 0, MEDIUM 0, LOW 4
- Gates re-run by reviewer (scratch copy): `bun run test` 78/78 EXIT=0; `bun run typecheck` EXIT=0; `bash -n infra/up.sh` EXIT=0; baseline/golden diff empty. Cluster read-only: AuthorizationPolicies button-callers, counter-callers, default-deny, hierarchy-callers, public-callers, settlement-callers; no transition policy. No traffic sent.
- Orchestrator: deployed f1ba4b2 (`up.sh` EXIT=0, 75 s, transition policy deleted); cluster parity 190 cases / +22 / EXIT=0, all PASS lines incl. Accept-Encoding. (`wire` cases print no CASE lines, so 190 is expected.)

## Round-3 finding status

| # | Status | Evidence |
|---|---|---|
| L1 up.sh cleanup | RESOLVED (residual SIGHUP → new L1) | `false` on timeout (`:239`); EXIT trap → `remove_transition` (`:46`); INT/TERM → 130/143 (`:47-48`); delete before diagnostics (`:40-41`); subshell guard (`:38`); gate assignment on its own line (`:255-256`). Nine mutations each fail `up-transition.test.ts`. |
| L2 hidden / after-`</body>` | RESOLVED (residual → new L2) | attribute tokeniser `parity.ts:188-194`; any element + void (`:197-216`); `<body>` to end of page (`:227`); tests `parity.test.ts:91-106`; four mutations fail. |
| L3 doc | RESOLVED; stale again after deploy (→ new L3) | status, open item 2, split paragraph. |
| Accept-Encoding pin | RESOLVED | `parity.ts:432-434` via `wire(…,"html")`: exact header set, streamed framing (gzip cannot pass), explicit no `content-encoding`, figures + visible words. |
| Hold | HELD | untouched. |

## LOW

1. `infra/up.sh:47-48` — SIGHUP not trapped: closing the terminal during a command substitution (e.g. the 60× `istioctl proxy-config routes` wait, `:236-241`) leaves the transition policy (exit 129, no delete, 3/3 runs; INT/TERM always delete). Fix: `trap 'exit 129' HUP` (measured 2/2 deletes); add HUP to the test signal loop (`up-transition.test.ts:51-57`), comment `:25-26` and doc `:214`.
2. `tools/parity.ts:227-228` — visible text still hides in two shapes (undetected on index.html and m/M007/2026-08.html): (a) text before `<body>` (`Maintenance tonight<body…>`, `</title>Maintenance tonight`) — parsers move it into body; (b) comments stripped after `withoutHidden`, so `<!--<p hidden>-->Maintenance tonight</p>` hides visible text. (Implied end tag `<p hidden>x<div>…</div></p>` also undetected — contrived.) Fix: compare the whole page instead of slicing at `<body`; strip comments before `withoutHidden`; tests for both shapes.
3. `docs/architecture/chapter-2.md:10, 257` — round 4 still "not deployed"; outstanding item 10 lists deploying round 4. Record f1ba4b2 deployment and parity.
4. `tools/up-transition.test.ts:21` — test prepends its own `set -Eeuo pipefail` instead of reading `up.sh:2`; `transition_applied=true` before `k apply -f 35-transition.yaml` (`up.sh:224-225`) is outside every marked block, so its order is untested. Fix: assert line 2 equals the header; wrap or textually assert lines 224-225.

## Confirmed OK

Trap interplay (success no-op EXIT trap, single delete, retry when switch delete fails, guarded delete in EXIT trap, original status kept); command-substitution guard swallows no failure the parent would have stopped on; gate fails closed (tested); the test extracts up.sh's own marked blocks byte-for-byte, stubbing only `k`/`istioctl`/`diagnostics`/`sleep`; hidden parser has no false positives for `aria-hidden`, `sr-hidden`, `a hidden b`, unquoted `class=hidden`, `data-hidden`, `title = "hidden"`, and correctly excludes `<p hidden/>`, nested, `HIDDEN`, `hidden="until-found"`, `<input hidden>`; unterminated hidden element throws. No parity check weaker; no `any`; comments ASCII English.

## Not verified

Live `up.sh` failure/signal on the cluster; SIGTERM deferral during a 600 s foreground rollout wait; second Ctrl-C during the EXIT-trap delete; browser rendering of pre-`<body>` text; decoded `payloadBytes` re-probe.
