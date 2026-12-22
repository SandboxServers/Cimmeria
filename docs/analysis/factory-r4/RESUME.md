# factory-r4: resume card

> **Updated:** 2026-12-21 · **Companions:** [ledger](README.md), [packets](work-packets.md), [owner steps](worknotes/owner-steps.md)

**State:** waves 1 to 3 (R4-01 to R4-19) are built and reviewed, switched off. Nothing has run on GitHub. On 2026-12-21 the owner approved building waves 1 to 3, switched off. Turning the lane on is decided after the probes (R4-20).

**Next action:** ship `factory-r4/wave3` as one pull request, then retire the `r4-*` worktrees. Wave 4 (live) waits for the owner: [owner steps](worknotes/owner-steps.md) 1 to 4 and the go.

**Before turn-on, asked and unanswered:** number and enforce the acceptance criteria; tighten admission and settle the chore form (all five pilot issues are chores, `lane.json` allows packet and bug); pass dropped material on; post each stage's result on the issue.

**In flight:** the wave 3 pull request.

**Watch**

- A coder that stops on context: a fresh one continues, at most three sessions for each packet. In wave 2, R4-08 and R4-11 needed two.
- R4-19 waits for R3F-05 on `main` (merged in #2414). R3F-02 must be on `main` before R4-21 (also #2414).
- After an issue-template or R3 merge, run the factory suite again on the integration branch.
- No packet edits a donor file, `paths.json` or `policy.mjs`.
- Merge only when every check except CodeRabbit has passed; the merge queue does not require all of them (#2415 merged with a failing `agent-skills` job).

**Not proven:** the CLI's token scrub (UAT A1), the first App's permissions, coder run time and token use, a continuation over newer workflow files (UAT C4).

**Owner calls:** answered: C1, C2, C3 and C6 (Environments stay open to any branch; accepted risk T10). Open: C4 and C5, needed before the lane is turned on; C7 to C11, later. [Ledger](README.md#owner-calls).
