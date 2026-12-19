# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign · **Updated:** 2026-12-19
> **Companions:** [ledger](README.md), [wave 7 packets](packets-w7.md), [wave 7 extension](packets-w7-borrow.md), [owner answers 2026-12-19](worknotes/owner-answers-2026-12-19.md), [wave 7b ruling](worknotes/wave7b-ruling.md), [gh-aw borrow ruling](worknotes/gh-aw-borrow-ruling.md), [sign-off](worknotes/signoff.md), [PR body draft](pr-body.md)

**State (2026-12-19): wave 7c in progress.** `fr-main` is at `be6833442`. FR-57, FR-63, FR-65 and FR-66 are merged. FR-61 is coding (alone); FR-58 and FR-59 wait. The owner answered two rounds of decisions; the [owner-answers note](worknotes/owner-answers-2026-12-19.md) records both and adds R2, R3 and R4 entry conditions, none in wave 7. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`.

**Start here:**

1. Finish FR-61's loop and merge it; then FR-58, then FR-59.
2. Give FR-59's coder the [round 2 addendum](worknotes/owner-answers-2026-12-19.md#fr-59-brief-addendum-round-2), not the round 1 one: owner items as decided, four Gaps bullets, `factory/upstream/NOTICE.md` as a sixth file.
3. Wave 7c review, then the campaign review of wave 7.
4. After the campaign review ships, `ops` opens the campaign PR from `fr-main`; the owner checks the ruleset (D-FR23) and merges (D-FR15).
5. Ask the owner the three [round 3 re-asks](worknotes/owner-answers-2026-12-19.md#round-3-brief-the-questions-to-re-ask). None blocks wave 7.

**Agents:** packet coder and reviewer for FR-61, then FR-58, then FR-59 (documentation-writer). All merges go no-ff into `fr-main` through `ops`. Coders never push. Retire each packet worktree once merged.

**Decided by the owner (2026-12-19):** D-FR15, D-FR16, D-FR18, D-FR19, D-FR21 to D-FR29, D-FR37, D-FR39, D-FR40, D-FR40a, D-FR41, D-FR47 (amended by D-FR47a: both status pages), D-FR48, D-FR49. D-FR35 (budgets) is deferred: no paid turn in R2 or R3 until it is set.

**Owner actions:** close PR #2351 now with the [drafted note](worknotes/issue-2351-note.md) (the orchestrator may not close PRs); check the `main` ruleset at the campaign PR.

**Open (BlockedDecision; none blocks wave 7):** D-FR21a factory PRs in the colo merge queue (R4); D-FR21b inference hosted or owner runner (R2 workflow); D-FR27a docs-only first pilot under the denylist (R4).

**Hazards:**

- D-FR39 plus D-FR40 put an API key and file reads in one process: no paid turn before E-R2-1, E-R2-2, E-R2-8 and E-R2-9.
- D-FR26 handoffs only with E-R3-14; D-FR27 denylist only with E-R4-7; the lab runner only under E-R4-6.
- No new CLI command, no `policy.json` change, no golden or `MEASURED` change, `CODES` 18. FR-61 stays serial.
- Nothing is copied from gh-aw or newer Skid. `factory/**` is LF; `docs/**` is CRLF.
- Never `git worktree prune`. No real login, token or IP.

**Next ledger update:** at the wave 7c boundary.
