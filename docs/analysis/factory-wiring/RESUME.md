# factory-wiring: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-20
> **Companions:** [ledger](README.md), [packets](packets.md), [contradictions](worknotes/contradictions.md), [owner steps](worknotes/owner-steps.md)

**State (2026-12-20): designed. Nothing is dispatched or merged.** The integration branch is `factory-wiring/fw-main` (worktree `fw-main`, base `966b8f9c0`), and it holds only this design commit. The factory is off: `FACTORY_MODE=off`, `FACTORY_PAUSED=1`, no `FACTORY_MODEL`. No workflow runs the factory yet.

**Next, in order:**

1. `ops` creates the worktrees `fw-01`..`fw-06` from the fw-main tip, one dispatch each.
2. Dispatch packet-coders FW-01..FW-06 in parallel. Run a packet review as each one returns `done`.
3. `ops` merges them into fw-main with no-ff, in the order FW-01..FW-06. Then the worktree `fw-07`, and documentation-writer runs FW-07.
4. Wave 1 review over the integrated tip. Check that the FW-06 cross-file tests do not skip.
5. `ops` pushes fw-main and opens the wave 1 PR. It must pass `ci gate`. No factory job runs on it (the dispatcher triggers on `issues` only).
6. After the merge: rebuild fw-main on `origin/main`, then wave 2 (FW-08..FW-10 in parallel, then FW-11), then a second PR.
7. FW-12 only after the user says go (D-FW18). The owner does the variable flips.

**BlockedDecision (the orchestrator asks; none blocks wave 1):**

- D-FW13: an optional override of the pause snapshot (recommended: keep the snapshot).
- D-FW15: turn and rate budgets for a subscription token. Blocks R2.
- D-FW16: setup-token revocation check. Blocks R2.
- D-FW18: go-ahead for the FW-12 live run.
- D-FW20: approver roles versus "anyone with write access". Blocks R3.
- RA-1..RA-5 from the factory-replacement matrix gate R2 to R4.

**Hazards:**

- `factory/**` and `.github/**` are LF; `docs/**` is CRLF. Never `git worktree prune`, never `git stash`.
- `workflow-guards.test.mjs` counts exactly 30 `cimmeria-` runs-on lines: factory workflows use literal `ubuntu-latest`.
- Job `if:` text must stay in the `evalExpr` subset (no `always()`, no `fromJSON`).
- Do not name a file `factory.yml`; the donor manifest reserves it.
- Packets change no GitHub setting; the owner steps are in [owner-steps.md](worknotes/owner-steps.md).
- Credential name is `CLAUDE_CODE_OAUTH_TOKEN` (subscription), never `ANTHROPIC_API_KEY`.
