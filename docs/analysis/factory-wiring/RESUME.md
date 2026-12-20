# factory-wiring: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-20
> **Companions:** [ledger](README.md), [packets](packets.md), [wave 1 ruling](worknotes/ruling-wave1-review.md), [flag ruling](worknotes/ruling-runargs-permissions.md), [status comments](worknotes/status-comments.md), [owner answers](worknotes/owner-answers-2026-12-20.md), [owner steps](worknotes/owner-steps.md)

**State (2026-12-20):** wave 1 is merged. FW-08..FW-11 are merged on `factory-wiring/fw-w2` (worktree `fw-w2`), and wave review fix pass 1 is done. The owner kept `--dangerously-skip-permissions` (D-FW27); FW-14 is not built. SC-01 and SC-02 are adopted into wave 2 as SC-01a, SC-01b, SC-02a and SC-02b (D-SC6, D-SC7); none has started. Nothing from fw-w2 is pushed. The factory is off: `FACTORY_PAUSED=1`, `FACTORY_MODE=off`, no `FACTORY_MODEL`.

**Next, in order:**

1. `ops` makes worktrees `sc-01a` and `sc-02b` from the fw-w2 tip; dispatch SC-01a and SC-02b together, each with its packet review loop.
2. SC-01a `ship`: `ops` merges it into fw-w2 (no-ff); worktree `sc-01b` from the new tip; SC-01b.
3. SC-01b merged: worktree `sc-02a`; SC-02a. Then merge SC-02a, then SC-02b.
4. Wave 2 review pass 2: one fresh packet-reviewer over the full fw-w2 tip (FW-08..FW-11 and the SC packets).
5. Fix notes, if any, go to a fresh packet-coder in fw-w2; then re-check.
6. `ops` pushes fw-w2 and opens the wave 2 PR only when the user asks.
7. FW-12 only after the user says go (D-FW18). The owner does the variable flips.

**Owner may veto (decided by the architect, nothing waits on them):** D-SC6's admission preview; D-SC7 (no preview after a failed `run`).

**BlockedDecision (the orchestrator asks; none blocks wave 2):**

- D-FW15: the owner confirms the budget numbers. Blocks R2.
- D-FW16: setup-token revocation check. Blocks R2.
- D-FW27: the owner reconfirms the kept flag at R2, with D-FW15 and D-FW16.
- D-FW18: go-ahead for the FW-12 live run.
- D-FW21: the owner confirms the protected-paths list. Blocks R4.

**Deferred to R3:** the execution-claim writer (D-FW22); D-SC1 commands, D-SC2 pause comments and the status writer (SC-03 onward).

**Hazards:**

- `factory/**` and `.github/**` are LF; `docs/**` is CRLF in the checkout and LF in the index: never renormalize. Never `git worktree prune`, never `git stash`.
- `workflow-guards.test.mjs` counts exactly 30 `cimmeria-` runs-on lines: factory workflows use literal `ubuntu-latest`.
- Job `if:` text stays in the `evalExpr` subset; no step-level `if:`. Do not name a file `factory.yml`.
- `factory-admission.yml` non-comment text must not contain `write` (a wiring test), so no step name may use it.
- Never write "`main` only", "hosted only" or "dedicated runner class". Credential is `CLAUDE_CODE_OAUTH_TOKEN`.
