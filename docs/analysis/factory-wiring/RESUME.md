# factory-wiring: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-20
> **Companions:** [ledger](README.md), [packets](packets.md), [wave 1 ruling](worknotes/ruling-wave1-review.md), [flag ruling](worknotes/ruling-runargs-permissions.md), [owner answers](worknotes/owner-answers-2026-12-20.md), [owner steps](worknotes/owner-steps.md)

**State (2026-12-20):** wave 1 is merged. Wave 2 packets FW-08..FW-11 are merged on `factory-wiring/fw-w2` (worktree `fw-w2`), and fix pass 1 for the wave review is done (code and docs commits from `49874197` on). The owner kept `--dangerously-skip-permissions` in `runArgs` (D-FW27, overriding the architect's ruling); FW-14 is not built. SC-01 and SC-02 are not yet adopted. D-SC1 and D-SC2 are decided (R3, [status-comments.md](worknotes/status-comments.md#decisions)). Nothing from fw-w2 is pushed. The factory is off: `FACTORY_PAUSED=1`, `FACTORY_MODE=off`, no `FACTORY_MODEL`.

**Next, in order:**

1. Wave 2 review pass 2: one fresh packet-reviewer over fw-w2.
2. Fix notes, if any, go to a fresh packet-coder; then re-check.
3. `ops` pushes fw-w2 and opens the wave 2 PR only when the user asks.
4. FW-12 only after the user says go (D-FW18). The owner does the variable flips.

**BlockedDecision (the orchestrator asks; none blocks wave 2):**

- D-FW15: the owner confirms the budget numbers. Blocks R2.
- D-FW16: setup-token revocation check. Blocks R2.
- D-FW27: the owner reconfirms the kept flag at R2, with D-FW15 and D-FW16.
- D-FW18: go-ahead for the FW-12 live run.
- D-FW21: the owner confirms the protected-paths list. Blocks R4.

**Deferred to R3:** the execution-claim writer (D-FW22, matrix R3-13); `triage` is not usable until then.

**Hazards:**

- `factory/**` and `.github/**` are LF; `docs/**` is CRLF in the checkout and LF in the index: never renormalize. Never `git worktree prune`, never `git stash`.
- `workflow-guards.test.mjs` counts exactly 30 `cimmeria-` runs-on lines: factory workflows use literal `ubuntu-latest`.
- Job `if:` text stays in the `evalExpr` subset. Do not name a file `factory.yml`.
- Never write "`main` only", "hosted only" or "dedicated runner class". Credential is `CLAUDE_CODE_OAUTH_TOKEN`.
