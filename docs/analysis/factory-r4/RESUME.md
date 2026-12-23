# factory-r4: resume card

> **Updated:** 2026-12-23 · **Companions:** [ledger](README.md), [pilot record](worknotes/r4-22-pilot.md), [wave 9](work-packets-w9.md), [dispatch rules](work-packets-w5.md), [stage contract](work-packets-w6.md#stage-contract), [owner steps](worknotes/owner-steps.md)

**State:** waves 1 to 3 and 5 to 8 and R4-50 to R4-70 are on `main`. The lane is on. The pilot (R4-22) built all five issues: #2466, #2474, #2476 and #2478 are merged; #2480 is open. R4-C17 is done.

**Next action:** the owner reviews #2480. Then update the NPC combat ledger rows ([follow-up](worknotes/r4-22-pilot.md#follow-up-the-npc-combat-ledger)), decide B17 and B1, answer R4-C7, and close out (R4-23).

**Watch**

- Security review by `network-security-auth`: every packet with "security" in the ledger's packet table.
- After an issue-template or R3 merge, run the factory suite again on the integration branch.
- No packet edits a donor file, `paths.json`, `policy.mjs` or an issue-template file.
- Merge only when every check except CodeRabbit has passed; the merge queue does not require all of them (#2415 merged with a failing `agent-skills` job).
- Do not trust a factory pull request's test or revert claims, or its doc-update-map rows: check them.

**Not proven:** whether a planning model can read its own token (the A5 pass shows only that no token variable name appeared in its output, T21); R4-66 against a real GitHub rate limit; R4-70 against a live duplicate CI pair.

**Owner calls:** answered: C1 to C6, C12, C17. Open: R4-C7 (file and line caps are suspended meanwhile; a pure move exceeds any single line cap), C13 to C16 and C8 to C11. [Ledger](README.md#owner-calls).
