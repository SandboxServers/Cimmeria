# NPC combat master: resume card

> **Type:** how-to (resume). **Updated:** 2026-12-07 after NM-L07. Ledger: [README.md](README.md), [addendum-7-ledger.md](addendum-7-ledger.md); wave table: [waves.md](waves.md); owner decisions: [owner-decisions.md](owner-decisions.md). A6 packets: [work-packets-ad6b.md](work-packets-ad6b.md); checkpoint: [checkpoints/2026-12-06.md](checkpoints/2026-12-06.md).

## Current wave

A7-A1 and A7-A2 are merged (U00, U01, U02, U04, U05, U06, U07, U09, U10, U14, U16, U18, plus U00b, U16a, O06l). A7-0 is done except the NM-L07b remainder and NM-L07c. A player UAT of `v2026-12-07.1` (`ecb15108a`) FAILED; no lab run has graded anything. Release tag `v2026-12-07.1` holds the merges; merged is not deployed. Everything merged is TEST ONLY / NOT TESTED LIVE. C17 is 0 of 239 in every stage.

Ledger: 322 rows, Done 258, Ready 14, Rolling 5, Shipped-unmerged 5, BlockedDecision 13, BlockedDependency 25, BlockedEvidence 1, Optional 1 (unchanged; the A7 packets add no rows). NM-D46a: the ScavDog trails a full-speed runner by about 7 m and gives up at its leash (leash CONFIRMED, trail cause UNRESOLVED).

## In flight

None.

## Next actions

1. NM-L07b remainder (`registry/regression-register.md`, client-patch rows, section 26 fields), then NM-L07c.
2. Wave A7-A3 fixes whose investigation is merged and that need no owner answer: NM-U08 (U07), NM-U19 (U04), NM-U22 (U06), NM-U13 (U09, architect ruling first), NM-U15 (U14, D-NM61 if the aggro route). NM-U03 waits on D-NM89; NM-U17 waits on D-NM91 and U03.
3. Wave A6-6 on idle slots (O06j, O06i, S04c, S04d, B16c, then O06k) and the NM-S04e architect ruling (finding F2, RECOMMENDED option (i)).
4. Gated A6-5: D46b, O06a, O06b, E08, D28 part (d).
5. Loose ends in [addendum-7-ledger.md § 4](addendum-7-ledger.md#4-loose-ends).
6. Lab runs only with the owner's fresh yes (OD-9) and a lease: V05-3, V06, V14, V15, then V02, V12.
7. Retire the stale `nm-a6-ledger-2` worktree with `rm-worktree` (never `git worktree prune`).

## Open owner decisions

- D-NM74 (Round Robin rotation cursor), D-NM75 (owned kill with no eligible looter), D-NM80 (mission-only loot, NM-O06g), D-NM61 (aggro presentation rollout, confirmation pending).
- D-NM89 (Jaffa hybrid policy), D-NM91 (per-body turn profiles), D-NM92 and D-NM93 (Ashrak appearance, Health), D-NM94 (ScavDog drool trigger), D-NM95 (music), [all in addendum-7-gate.md](addendum-7-gate.md).
- Chase option NM-D46b; E08; AD5-3 (SMG donor listening); OD-6 (sign and publish patches); OD-9 per lab run; AD5-2.4 (C2 key, maintainer).

## Standing rules

- Every status report leads with the C17 matrix; packet completion is not gameplay completion.
- Dispatch while a packet is Ready; ask only at a gate, on client-patch scope, a lab or deploy action, or a serious regression.
- No lab, signing, publishing or deploy authority comes from any addendum. Docs are CRLF; no hand edits in `gen:` blocks.
