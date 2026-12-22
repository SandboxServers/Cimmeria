# factory-r4: resume card

> **Updated:** 2026-12-22 · **Companions:** [ledger](README.md), [wave 9](work-packets-w9.md), [dispatch rules](work-packets-w5.md), [stage contract](work-packets-w6.md#stage-contract), [owner steps](worknotes/owner-steps.md)

**State:** waves 1 to 3 and 5 to 8 (R4-01 to R4-49) and R4-50 (#2428) are on `main`, switched off. The live wave has started. Probe `isolation` (A1) failed twice on 2026-12-22: first in the lockdown (fixed by R4-50), then in the model step. The CLI refused the coder's tools; nothing shows that the token was visible ([results](worknotes/r4-20-probes.md)).

**Next action:** build R4-52 ([packet](work-packets-w9.md#r4-52-let-the-coders-model-use-its-tools-and-say-why-a-probe-failed)): one packet-coder, then a `packet-reviewer` and a `network-security-auth` pass, then one pull request to `main`. After it merges, `ops` runs R4-20 again from `isolation`. The `build` probe waits for R4-51. Then turn-on R4-21, pilot R4-22, close-out R4-23.

**In flight:** R4-51 (worktree `r4-51`), the build probe. It shares no file with R4-52.

**Watch**

- The R4-51 design has a second packet that is also called R4-52. Rename it (R4-53) before it enters the ledger, and build it after this R4-52: both change `code-run.mjs`. The scrub removes a `DATABASE_URL` with a password, so its live-DB step needs an address without one.
- If `isolation` fails again, its `why` line names the reason, and the packet's last table says what to do. Do not weaken a check.
- Security review by `network-security-auth`: every packet with "security" in the ledger's packet table.
- After an issue-template or R3 merge, run the factory suite again on the integration branch. R4-30 depends on `formGate`.
- No packet edits a donor file, `paths.json`, `policy.mjs` or an issue-template file.
- Merge only when every check except CodeRabbit has passed; the merge queue does not require all of them (#2415 merged with a failing `agent-skills` job).

**Not proven:** that bubblewrap starts for the `coder` user on a hosted runner, so the CLI's token scrub works there (UAT A1); the live login; structured output from a model with only read tools, and whether it can read its own token (UAT A5, T21); the first App's permissions; run times and token use; a continuation over newer workflow files (UAT C4).

**Owner calls:** answered: C1 to C6. Open, built to the recommendation: C13 to C16 (planning; cheapest to change before wave 7) and C7 to C11. C12 is best answered before R4-21. The owner also adds the label `factory:plan` (step 4). [Ledger](README.md#owner-calls).
