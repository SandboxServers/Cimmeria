# factory-r4: resume card

> **Updated:** 2026-12-21 · **Companions:** [ledger](README.md), [wave 5 and dispatch rules](work-packets-w5.md), [stage contract](work-packets-w6.md#stage-contract), [owner steps](worknotes/owner-steps.md)

**State:** waves 1 to 3 (R4-01 to R4-19) are on `main` (#2421), switched off. Nothing has run on GitHub. On 2026-12-21 the owner approved turn-on, "stages first": numbered criteria, research, criteria and plan posted on the issue, and a person who approves the plan. Waves 5 to 8 (R4-24 to R4-49) are designed. Waves 5 (#2424) and 6 (#2425) are on `main`; wave 7 (R4-36 to R4-41) is built (on `main` once its pull request merges); wave 8 is not started.

**Next action:** ship wave 7 (`factory-r4/wave7`), then start wave 8 in the order at the top of [wave 8](work-packets-w8.md). One wave at a time, one pull request each. Then the live wave (wave 9): probes R4-20, turn-on R4-21, pilot R4-22, close-out R4-23.

**In flight:** nothing.

**Watch**

- A coder that stops on context: a fresh one continues, at most three sessions for each packet. The biggest are R4-31, R4-40, R4-42 and R4-44.
- Security review by `network-security-auth`: every packet with "security" in the ledger's packet table.
- Packets that share a file are in order inside each wave. Do not start one early.
- After an issue-template or R3 merge, run the factory suite again on the integration branch. R4-30 depends on `formGate`.
- No packet edits a donor file, `paths.json`, `policy.mjs` or an issue-template file.
- Merge only when every check except CodeRabbit has passed; the merge queue does not require all of them (#2415 merged with a failing `agent-skills` job).

**Not proven:** the CLI's token scrub (UAT A1); structured output from a model with only read tools, and whether it can read its own token (UAT A5, T21); the first App's permissions; run times and token use; a continuation over newer workflow files (UAT C4).

**Owner calls:** answered: C1 to C6. Open, built to the recommendation: C13 to C16 (planning; cheapest to change before wave 7) and C7 to C11. C12 is best answered before R4-21. The owner also adds the label `factory:plan` (step 4). [Ledger](README.md#owner-calls).
