# factory-r4: resume card

> **Updated:** 2026-12-21 · **Companions:** [ledger](README.md), [owner steps](worknotes/owner-steps.md)

**State:** design written, not reviewed, not committed. Branch `factory-wiring/r4-plan`, worktree `r4-plan`. No code exists. Nothing has run.

**What it is:** an approver's `factory:build` label makes the factory write a change on GitHub Actions, push it with a second App, open a pull request, review it and wait for CI. A person merges.

**Next action**

1. Ask the owner R4-C1 (go for building waves 1 to 3?). C2 to C5 are needed before the lane is turned on; C6 before the Environment is made.
2. Ship this folder as a docs pull request.
3. `ops`: integration branch `factory-r4/w1` and worktrees `r4-01` to `r4-06`. Dispatch all six.

**Waves:** 1 = R4-01 to 06, 2 = R4-07 to 14, 3 = R4-15 to 19 (with 16b), 4 = live. One pull request for each of waves 1 to 3, in order, all switched off.

**In flight:** nothing.

**Watch**

- R4-01's row in `reference-allowlist.json` goes after R3F-02's.
- R4-19 waits for R3F-05 on `main`.
- R3F-02 (retry GitHub reads) should be on `main` before R4-21.
- After any issue-template merge, run `npm run test:factory` on the integration branch.
- Security read-only pass (`network-security-auth`): R4-02, 06, 08, 11, 16.
- No packet edits a donor file, `paths.json` or `policy.mjs`.

**Not proven:** the CLI's token scrub (UAT A1), the first App's permissions, coder run time and token use, a continuation over newer workflow files (UAT C4).

**Open owner calls:** R4-C1 to C11, each with a recommendation, in the [ledger](README.md#owner-calls).
