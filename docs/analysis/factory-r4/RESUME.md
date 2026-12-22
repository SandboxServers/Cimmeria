# factory-r4: resume card

> **Updated:** 2026-12-22 · **Companions:** [ledger](README.md), [wave 9](work-packets-w9.md), [dispatch rules](work-packets-w5.md), [stage contract](work-packets-w6.md#stage-contract), [owner steps](worknotes/owner-steps.md)

**State:** waves 1 to 3 and 5 to 8 and R4-50 to R4-58 are on `main`. The live probes (R4-20) passed on 2026-12-22 ([results](worknotes/r4-20-probes.md)). R4-21 switched planning and coding on in `lane.json`; `FACTORY_CODE` stays with the owner.

**Next action:** merge R4-21, then the owner does [step 5](worknotes/owner-steps.md#5-turn-the-lane-on), then the pilot R4-22 and close-out R4-23.

**Watch**

- Security review by `network-security-auth`: every packet with "security" in the ledger's packet table.
- After an issue-template or R3 merge, run the factory suite again on the integration branch. R4-30 depends on `formGate`.
- No packet edits a donor file, `paths.json`, `policy.mjs` or an issue-template file.
- Merge only when every check except CodeRabbit has passed; the merge queue does not require all of them (#2415 merged with a failing `agent-skills` job).

**Not proven:** that bubblewrap starts for the `coder` user on a hosted runner, so the CLI's token scrub works there (UAT A1); the live login; structured output from a model with only read tools, and whether it can read its own token (UAT A5, T21); the first App's permissions; run times and token use; a continuation over newer workflow files (UAT C4).

**Owner calls:** answered: C1 to C6. Open, built to the recommendation: C13 to C16 (planning; cheapest to change before wave 7) and C7 to C11. C12 was answered on 2026-12-22 (R4-58). The owner also adds the label `factory:plan` (step 4). [Ledger](README.md#owner-calls).
