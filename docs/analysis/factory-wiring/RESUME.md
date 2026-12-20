# factory-wiring: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-20
> **Companions:** [ledger](README.md), [packets](packets.md), [owner answers](worknotes/owner-answers-2026-12-20.md), [contradictions](worknotes/contradictions.md), [owner steps](worknotes/owner-steps.md)

**State (2026-12-20): designed, owner answers folded in. Nothing is dispatched or merged.** The integration branch is `factory-wiring/fw-main` (worktree `fw-main`, base `966b8f9c0`); it holds only design commits. The factory is off: `FACTORY_MODE=off`, `FACTORY_PAUSED=1`, no `FACTORY_MODEL`.

**Next, in order:**

1. `ops` creates the worktrees `fw-01`..`fw-06` and `fw-13` from the fw-main tip, one dispatch each.
2. Dispatch packet-coders FW-01..FW-06 and documentation-writer FW-13 in parallel. Run a packet review as each returns `done`.
3. `ops` merges them into fw-main with no-ff: FW-01..FW-06, FW-13. Then the worktree `fw-07`, and documentation-writer runs FW-07.
4. Wave 1 review over the integrated tip. Check that the FW-06 cross-file tests do not skip.
5. `ops` pushes fw-main and opens the wave 1 PR. It must pass `ci gate`. No factory job runs on it.
6. After the merge: rebuild fw-main on `origin/main`, then wave 2 (FW-08..FW-10 in parallel, then FW-11), then a second PR.
7. FW-12 only after the user says go (D-FW18). The owner does the variable flips.

**Answered 2026-12-20:** no branch limit (D-FW2), RA-1 (colo pool allowed), RA-2 (MCP per runner class), RA-3 (no dedicated class), RA-4 (method of D-FW15), RA-5 (denylist only), D-FW20 (writers approve; follows from A1).

**BlockedDecision (the orchestrator asks; none blocks wave 1):**

- D-FW13: optional override of the pause snapshot (recommended: keep the snapshot).
- D-FW15: the owner confirms the proposed budget numbers. Blocks R2.
- D-FW16: setup-token revocation check. Blocks R2.
- D-FW18: go-ahead for the FW-12 live run.
- D-FW21: the owner confirms the protected-paths list. Blocks R4.

**Hazards:**

- `factory/**` and `.github/**` are LF; `docs/**` is CRLF. Never `git worktree prune`, never `git stash`.
- `workflow-guards.test.mjs` counts exactly 30 `cimmeria-` runs-on lines: factory workflows use literal `ubuntu-latest` (a placement, not a token rule).
- Job `if:` text stays in the `evalExpr` subset. No workflow-level `concurrency:` in the dispatcher.
- Do not name a file `factory.yml`; the donor manifest reserves it.
- Never write "`main` only", "hosted only" or "dedicated runner class". Credential is `CLAUDE_CODE_OAUTH_TOKEN`.
