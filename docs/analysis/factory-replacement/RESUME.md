# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign · **Updated:** 2026-12-19
> **Companions:** [ledger](README.md), [wave 7 packets](packets-w7.md), [wave 7 extension](packets-w7-borrow.md), [owner answers 2026-12-19](worknotes/owner-answers-2026-12-19.md), [wave 7b ruling](worknotes/wave7b-ruling.md), [gh-aw borrow ruling](worknotes/gh-aw-borrow-ruling.md), [sign-off](worknotes/signoff.md), [PR body draft](pr-body.md)

**State (2026-12-19): wave 7c review next.** `fr-main` is at `9a86841ed`. FR-53 to FR-58 and FR-60 to FR-66 are merged; FR-59 (the last docs packet) is in review on `factory-replacement/FR-59-docs`. The owner answered three rounds of decisions and round 3b (D-FR21c); the [owner-answers note](worknotes/owner-answers-2026-12-19.md) records them and adds R2, R3 and R4 entry conditions, none in wave 7. No re-ask remains. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`.

**Start here:**

1. Run the wave 7c review of FR-59 (the docs packet) and the campaign review of wave 7.
2. FR-59's brief is the [round 3 addendum](worknotes/owner-answers-2026-12-19.md#fr-59-brief-addendum-round-3) as updated for round 3b (not round 1 or 2): owner items as decided (D-FR21c and D-FR24 included), five Gaps bullets, the round 3 and 3b entry conditions in § Activation, `factory/upstream/NOTICE.md` as a sixth file.
3. After the campaign review ships, `ops` opens the campaign PR from `fr-main`; the owner checks the ruleset (D-FR23) and merges (D-FR15).

**Agents:** FR-59 reviewer and the campaign reviewer. All merges go no-ff into `fr-main` through `ops`. Coders never push. Retire each packet worktree once merged.

**Decided by the owner (2026-12-19):** D-FR15, D-FR16, D-FR18, D-FR19, D-FR21 (with D-FR21a, D-FR21b and D-FR21c), D-FR22 to D-FR29 (D-FR27 with D-FR27a), D-FR24 (an attribution-only notice, not a licence block), D-FR37, D-FR39, D-FR40, D-FR40a, D-FR41, D-FR47 (amended by D-FR47a), D-FR48, D-FR49. D-FR50 (an MCP rule) declined. D-FR35 (budgets) is deferred: no paid turn in R2, R3 or R4 until it is set.

**Owner actions:** close PR #2351 now with the [drafted note](worknotes/issue-2351-note.md); check the `main` ruleset at the campaign PR; create the App without `workflows` permission or a ruleset bypass.

**Open:** no BlockedDecision; D-FR35 is deferred by the owner.

**Hazards:**

- D-FR39 plus D-FR40 put an API key and file reads in one process: no paid turn before E-R2-1, E-R2-2, E-R2-8 and E-R2-9.
- D-FR21c: a self-hosted runner may hold the key, the game install and the lab token together; any process there can read the key, and the bounds (pause, D-FR35, E-R4-7, E-R4-9, credential scan, no untrusted events self-hosted) rest on reviewed code. A queued factory PR runs on the colo (D-FR21a): a person reviews before queueing.
- D-FR26 handoffs only with E-R3-14; the denylist from the first run (D-FR27, D-FR27a) only with E-R4-7 and E-R4-9.
- No new CLI command, no `policy.json` change, no golden or `MEASURED` change, `CODES` 18.
- Nothing is copied from gh-aw or newer Skid. `factory/**` is LF; `docs/**` is CRLF.
- Never `git worktree prune`. No real login, token or IP.

**Next ledger update:** at the wave 7c boundary.
