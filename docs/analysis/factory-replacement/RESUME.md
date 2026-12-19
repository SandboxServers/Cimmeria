# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign · **Updated:** 2026-12-19
> **Companions:** [ledger](README.md), [wave 7 packets](packets-w7.md), [wave 7 extension](packets-w7-borrow.md), [owner answers 2026-12-19](worknotes/owner-answers-2026-12-19.md), [wave 7b ruling](worknotes/wave7b-ruling.md), [gh-aw borrow ruling](worknotes/gh-aw-borrow-ruling.md), [sign-off](worknotes/signoff.md), [PR body draft](pr-body.md)

**State (2026-12-19): wave 7c in progress.** `fr-main` is at `59906fc81`. FR-57, FR-63, FR-65, FR-66 and FR-61 are merged; FR-58 is ready, FR-59 waits on it. The owner answered three rounds of decisions; the [owner-answers note](worknotes/owner-answers-2026-12-19.md) records them and adds R2, R3 and R4 entry conditions, none in wave 7. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`.

**Start here:**

1. Dispatch FR-58 from `59906fc81`, run its loop and merge it; then FR-59.
2. Give FR-59's coder the [round 3 addendum](worknotes/owner-answers-2026-12-19.md#fr-59-brief-addendum-round-3) only (not round 1 or 2): owner items as decided, five Gaps bullets, round 3 entry conditions in § Activation, `factory/upstream/NOTICE.md` as a sixth file.
3. Wave 7c review, then the campaign review of wave 7.
4. After the campaign review ships, `ops` opens the campaign PR from `fr-main`; the owner checks the ruleset (D-FR23) and merges (D-FR15).
5. Ask the owner [D-FR21c](worknotes/owner-answers-2026-12-19.md#d-fr21b-inference-wherever-it-is-needed) (the credential at the lab). It blocks lab inference in R4 only, not wave 7.

**Agents:** packet coder and reviewer for FR-58, then FR-59 (documentation-writer). All merges go no-ff into `fr-main` through `ops`. Coders never push. Retire each packet worktree once merged.

**Decided by the owner (2026-12-19):** D-FR15, D-FR16, D-FR18, D-FR19, D-FR21 (with D-FR21a and D-FR21b), D-FR22 to D-FR29 (D-FR27 with D-FR27a), D-FR37, D-FR39, D-FR40, D-FR40a, D-FR41, D-FR47 (amended by D-FR47a), D-FR48, D-FR49. D-FR50 (an MCP rule) declined. D-FR35 (budgets) is deferred: no paid turn in R2 or R3 until it is set.

**Owner actions:** close PR #2351 now with the [drafted note](worknotes/issue-2351-note.md); check the `main` ruleset at the campaign PR; create the App without `workflows` permission or a ruleset bypass.

**Open (BlockedDecision; none blocks wave 7):** D-FR21c, a short-lived credential or proxy only at the lab, and no inference on the colo CI pool (R4 lab inference).

**Hazards:**

- D-FR39 plus D-FR40 put an API key and file reads in one process: no paid turn before E-R2-1, E-R2-2, E-R2-8 and E-R2-9.
- Lab inference (D-FR21b) only under E-R4-8; the lab runner only under E-R4-6. A queued factory PR runs on the colo (D-FR21a): a person reviews before queueing.
- D-FR26 handoffs only with E-R3-14; the denylist from the first run (D-FR27, D-FR27a) only with E-R4-7 and E-R4-9.
- No new CLI command, no `policy.json` change, no golden or `MEASURED` change, `CODES` 18.
- Nothing is copied from gh-aw or newer Skid. `factory/**` is LF; `docs/**` is CRLF.
- Never `git worktree prune`. No real login, token or IP.

**Next ledger update:** at the wave 7c boundary.
