# factory-r4: resume card

> **Updated:** 2026-12-21 · **Companions:** [ledger](README.md), [packets](work-packets.md), [owner steps](worknotes/owner-steps.md)

**State:** wave 1 (R4-01, 01b, 02 to 06) is merged into `factory-wiring/r4-plan`, worktree `r4-plan`, switched off. Nothing has run. On 2026-12-21 the owner approved building waves 1 to 3, switched off. Turning the lane on is decided after the probes (R4-20).

**Next action:** finish the wave 1 review, then open one pull request from `r4-plan` with the plan and wave 1. After it merges, `ops` retires the packet worktrees with `rm-worktree.ps1 --merged-into <PR> <name>...`.

**After that:** wave 2 = R4-07 to 14, wave 3 = R4-15 to 19 (with 16b), wave 4 = live. How each is run: [dispatch rules](work-packets.md#dispatch-rules).

**In flight:** nothing.

**Watch**

- A coder that stops on context: a fresh one continues, at most three sessions for each packet. R4-04 is the longest to write.
- R4-01b and R3F-02 each add a row at the end of `reference-allowlist.json`. If they meet, keep both.
- R4-19 waits for R3F-05 on `main`. R3F-02 should be on `main` before R4-21.
- After an issue-template or R3 merge, run the factory suite again on the integration branch.
- No packet edits a donor file, `paths.json` or `policy.mjs`.

**Not proven:** the CLI's token scrub (UAT A1), the first App's permissions, coder run time and token use, a continuation over newer workflow files (UAT C4).

**Owner calls:** answered: C1, C2, C3 and C6 (Environments stay open to any branch; accepted risk T10). Open: C4 and C5, needed before the lane is turned on; C7 to C11, later. [Ledger](README.md#owner-calls).
