# factory-wiring: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-20
> **Companions:** [ledger](README.md), [packets](packets.md), [wave 1 ruling](worknotes/ruling-wave1-review.md), [owner answers](worknotes/owner-answers-2026-12-20.md), [owner steps](worknotes/owner-steps.md)

**State (2026-12-20): wave 1 integrated on fw-main (FW-01..FW-06, FW-13, FW-07), wave 1 review in progress. Nothing is pushed; no PR is open.** Integration branch `factory-wiring/fw-main` (worktree `fw-main`, base `966b8f9c0`). Review pass 1 (`4d8996ea7`) gave fix and decision; the architect ruled in [ruling-wave1-review.md](worknotes/ruling-wave1-review.md) (D-FW22..D-FW24). The factory is off: `FACTORY_MODE=off`, `FACTORY_PAUSED=1`, no `FACTORY_MODEL`.

**Next, in order:**

1. Wave 1 fix pass in `fw-main`: packet-coder applies the ruling's W1 (code), then documentation-writer applies W2 (docs). Two commits.
2. One fresh packet-reviewer runs the wave 1 ruling check (`wave1-ruling-check.md`). Not `ship` means BlockedDecision.
3. Run `actionlint` on the four factory workflows where it is installed, before the PR merges.
4. `ops` pushes fw-main and opens the wave 1 PR. It must pass `ci gate`. No factory job runs on it.
5. After the merge: rebuild fw-main on `origin/main`, then wave 2 (FW-08..FW-10 in parallel, then FW-11), then a second PR. FW-08 and FW-09 remove the interim notes the fix pass adds.
6. FW-12 only after the user says go (D-FW18). The owner does the variable flips.

**BlockedDecision (the orchestrator asks; none blocks wave 1 or wave 2):**

- D-FW13: optional override of the pause snapshot (recommended: keep the snapshot).
- D-FW15: the owner confirms the proposed budget numbers. Blocks R2.
- D-FW16: setup-token revocation check. Blocks R2.
- D-FW18: go-ahead for the FW-12 live run.
- D-FW21: the owner confirms the protected-paths list. Blocks R4.

**Deferred to R3 (no owner call now):** the execution-claim writer (D-FW22, matrix R3-13). `triage` is not usable until then. If R3 puts a write App token outside `apply`, R3-3's text needs the owner then.

**Hazards:**

- `factory/**` and `.github/**` are LF; `docs/**` is CRLF. Never `git worktree prune`, never `git stash`.
- `workflow-guards.test.mjs` counts exactly 30 `cimmeria-` runs-on lines: factory workflows use literal `ubuntu-latest`.
- Job `if:` text stays in the `evalExpr` subset. No workflow-level `concurrency:` in the dispatcher.
- Do not name a file `factory.yml`; the donor manifest reserves it.
- Never write "`main` only", "hosted only" or "dedicated runner class". Credential is `CLAUDE_CODE_OAUTH_TOKEN`.
