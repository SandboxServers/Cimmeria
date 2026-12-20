# factory-wiring: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-20
> **Companions:** [ledger](README.md), [packets](packets.md), [wave 1 ruling](worknotes/ruling-wave1-review.md), [owner answers](worknotes/owner-answers-2026-12-20.md), [owner steps](worknotes/owner-steps.md)

**State (2026-12-20): wave 1 PR 2358 is open on `factory-wiring/fw-main` (worktree `fw-main`).** Fix pass 1 is done (`ee5bd136d` code, `f1c82d0d2` docs) and the ruling check returned `ship`. CodeRabbit reviewed `9965d42a7`; the ruling is [ruling-coderabbit-2358.md](worknotes/ruling-coderabbit-2358.md). Its fixes are item 1 (`57c2bf6f8`), item 2 (`7a10e4580`) and the docs commit that carries this card. Nothing new is pushed yet. The owner also decided D-SC1 and D-SC2 (R3, in [status-comments.md](worknotes/status-comments.md#decisions)); the pause-detection mechanism is open for R3. The factory is off: `FACTORY_MODE=off`, `FACTORY_PAUSED=1`, no `FACTORY_MODEL`.

**Next, in order:**

1. One fresh packet-reviewer checks `9965d42a7..<this commit>` against the ruling; report `.claude/reports/factory-wiring/pr2358-fix-check.md`. Anything but `ship` goes back to the architect.
2. Run `actionlint` on the four factory workflows where it is installed.
3. `ops` pushes fw-main. CI must pass, then merge per the ship-pr skill.
4. After the merge: rebuild fw-main on `origin/main`, then wave 2 (FW-08..FW-10 in parallel, then FW-11). SC-01 and SC-02 join it if adopted, with their scope notes. FW-08 and FW-09 remove the interim notes the fix pass adds.
5. FW-12 only after the user says go (D-FW18). The owner does the variable flips.

**BlockedDecision (the orchestrator asks; none blocks wave 1 or wave 2):**

- D-FW13: optional override of the pause snapshot (recommended: keep the snapshot).
- D-FW15: the owner confirms the proposed budget numbers. Blocks R2.
- D-FW16: setup-token revocation check. Blocks R2.
- D-FW18: go-ahead for the FW-12 live run.
- D-FW21: the owner confirms the protected-paths list. Blocks R4.

**Deferred to R3 (no owner call now):** the execution-claim writer (D-FW22, matrix R3-13). `triage` is not usable until then. If R3 puts a write App token outside `apply`, R3-3's text needs the owner then.

**Hazards:**

- `factory/**` and `.github/**` are LF; `docs/**` is CRLF in the checkout and LF in the index (`core.autocrlf`): never renormalize them. Never `git worktree prune`, never `git stash`.
- `workflow-guards.test.mjs` counts exactly 30 `cimmeria-` runs-on lines: factory workflows use literal `ubuntu-latest`.
- Job `if:` text stays in the `evalExpr` subset. No workflow-level `concurrency:` in the dispatcher.
- Do not name a file `factory.yml`; the donor manifest reserves it.
- Never write "`main` only", "hosted only" or "dedicated runner class". Credential is `CLAUDE_CODE_OAUTH_TOKEN`.
