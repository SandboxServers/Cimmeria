# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-19
> **Companions:** [ledger](README.md), [wave 8 packets](packets-w8.md), [review-6 ruling](worknotes/astra-review-6.md), [activation matrix](worknotes/activation-matrix.md), [owner answers 2026-12-19](worknotes/owner-answers-2026-12-19.md), [PR body draft](pr-body.md)

**State (2026-12-19): wave 8 is Ready; PR #2356 is open and holds for it.** Review 6 read `9acf85d48` (the `fr-main` tip) and found two merge blockers plus one unbuilt decision. F01: a direct `cmdRun` or `pushBundle` call spawns the model or pushes with no mode or pause check. F02: the run gate passes a non-issue subject or any role in shadow and triage. D-FR37: a missing pause variable still runs. Wave 8 (FR-67 to FR-72) fixes them and corrects the docs. Nothing is activated. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`.

**Wave 8 (one wave, ships in #2356, no per-packet PRs):**

- Now, in parallel: FR-70 (pause) and FR-67 (model executor, L12). Merge FR-70 first.
- Then FR-68 (push gate, L13) after FR-67; FR-69 (run gate) after FR-67 and FR-70.
- Then FR-71 (factory.md) and FR-72 (PR body, last; pass it the CI status).
- One packet loop each, one wave review on the integrated tip, then `ops` pushes `fr-main` and runs `gh pr edit 2356 --body-file docs/analysis/factory-replacement/pr-body.md`.
- CI at `9acf85d48`: one client-telemetry timing check failed in a crate this PR does not touch; rerun pending.

**Who does what:**

- **Orchestrator:** dispatch `ops` for worktrees `fr-70` and `fr-67`, then the coders. Coders never push.
- **Owner, now:** nothing until wave 8 ships; then merge #2356 once CI is green.
- **Owner actions:** close #2351 with [the note](worknotes/issue-2351-note.md); check the ruleset still requires only `ci gate`; create the App without `workflows` or bypass; register runners; create the `factory-inference` secret and a spend-limited Console workspace; create `FACTORY_MODE` (`off`) and `FACTORY_PAUSED`: `1` pauses, `0` runs, and after FR-70 a missing variable is paused.
- **Re-asks (BlockedDecision; the orchestrator asks, wording in [§ Re-asks](worknotes/activation-matrix.md#re-asks)):** RA-1 the colo pool, RA-2 MCP per role, RA-3 a dedicated runner class, RA-4 the D-FR35 budgets (blocks every paid turn), RA-5 a pilot module scope. None blocks wave 8.

**After the merge:** R1.5 (a real event, a fake model, zero writes), then R2, R3 and R4 as separate campaigns. The [activation matrix](worknotes/activation-matrix.md) is the one list of entry conditions; it wins over the `E-R*` text in earlier rulings.

**Hazards:**

- R3-g is lifted by FR-70 only. `policy.json`, `paths.json`, the goldens, `MEASURED` and `CODES` (18) stay unchanged; no new CLI command; the skip count stays 92.
- New donor edits use the new ids L12 and L13 only.
- D-FR21c: a self-hosted runner may hold the key, the game install and the lab token together; the bounds rest on reviewed code.
- `factory/**` is LF; `docs/**` is CRLF. Never `git worktree prune`. No real login, token or IP.
