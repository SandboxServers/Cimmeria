# factory-r4: resume card

> **Updated:** 2026-12-21 · **Companions:** [ledger](README.md), [packets](work-packets.md), [owner steps](worknotes/owner-steps.md)

**State:** the plan is on branch `factory-wiring/r4-plan`, worktree `r4-plan`. No code exists and nothing has run. On 2026-12-21 the owner approved building waves 1 to 3, switched off. Turning the lane on is decided after the probes (R4-20).

**Next action: wave 1**, seven packets in parallel: R4-01, 01b, 02, 03, 04, 05, 06.

1. `ops`: commit this folder in `r4-plan`. `merge-noff.ps1` refuses a dirty tree.
2. `ops`: one worktree for each packet with `mk-worktree.ps1 <branch> <name>`; both are in the packet's section. They start from `origin/main` and do not hold this plan.
3. Dispatch all seven `packet-coder`s. Each brief gives its worktree, and the spec by absolute path: `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\r4-plan\docs\analysis\factory-r4\work-packets.md`. Tell the coder to Grep `^## ` in it, then read only `## Contract` and its own section.
4. `packet-reviewer` for each, range `origin/main..<branch>`, same spec path. Also `network-security-auth`, read only, for R4-01b, 02 and 06.
5. When all have `ship`, `ops` merges each into `r4-plan` in number order: `merge-noff.ps1 -C <r4-plan> -Branch <branch> -ExpectBranch factory-wiring/r4-plan`.
6. Run `npm run test:factory` in `r4-plan` (exit 0 expected), then the wave review there, range `origin/main..HEAD`.
7. One pull request from `r4-plan` ships the plan and wave 1. After it merges, `ops` retires the packet worktrees with `rm-worktree.ps1 --merged-into <PR> <name>...`.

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
