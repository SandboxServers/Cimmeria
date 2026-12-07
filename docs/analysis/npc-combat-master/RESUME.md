# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction. Ledger: [README.md](README.md). Latest amendment: [addendum-6-disposition.md](addendum-6-disposition.md) (2026-12-06), packets [work-packets-ad6.md](work-packets-ad6.md). Owner decisions: [owner-decisions.md](owner-decisions.md). Earlier: [addendum-5-disposition.md](addendum-5-disposition.md), [directive-final-disposition.md](directive-final-disposition.md). Checkpoint: [checkpoints/2026-12-06.md](checkpoints/2026-12-06.md).

## State (2026-12-06, origin/main 152707c15)

- Latest release `v2026-12-01.2`; no campaign work after 2026-12-01 is released. Merged is not deployed.
- Ledger reconciled against git by NM-L06a..c (one PR, `npc-combat-master/a6-ledger`): 313 rows, Done 237, Ready 28, Rolling 5, Shipped-unmerged 5, BlockedDecision 11, BlockedDependency 25, BlockedEvidence 1, Optional 1.
- C17: all ten stage counts stay 0 of 239. No packet merge completes an NPC.
- Ownership (O1, O2), ScavDog speed (#2271), B12 separation, S03 aggro cue: TEST ONLY / NOT TESTED LIVE.
- Lab session 2 (results files outside git): patch 020 drew a placeholder cube (L6 FAIL as drawn; cause STRONGLY INFERRED; stays unsigned), Beacon 08a UNRESOLVED, aggro G3-1..4 NOT TESTED and G3-5 UNRESOLVED, turn rows invalid, NPC click selection failed, tap carries no NPC yaw.

## Next actions (dispatch order)

1. A6-1: this ledger PR (review, then merge) before any other A6 PR touches README rows.
2. A6-2 (RE and records): NM-O07, D47, D48, D49, H12 now; D24b after L06b.
3. A6-3: NM-O06h, then O06c, O06d, O06e, O06f; NM-D46a any time (the ScavDog chase mechanism comes first).
4. A6-4: NM-S04a, B16a then B16b, E25.
5. A6-5 gated: D46b (after D46a), O06a and O06b (owner answers), O06g, D28 and E08 re-specs.
6. Lab (ask the user first, one run each, lease, C19 headers): V05-3, V06 (agreed as separate later runs), V14, V15, then V02, V12.

## Owner batch

Answered 2026-12-06: OD-8 (ten dispositions), AD5-2.1..2.6, D-NM62 ((d) now, (a) and (b) conditional, (c) declined), V05-3 and V06 as separate later runs. Open, in order: OD-9 go per run; C2 key (maintainer); D-NM75; D-NM74; D-NM61; D-NM80; AD5-3 after listening; OD-6 for 019 and 020. Ranked table: [README § Owner decisions](README.md#owner-decisions-ranked-by-packets-unblocked).

## Standing rules

- Every status report leads with the C17 matrix; packet completion is not gameplay completion.
- Dispatch while a packet is Ready; ask only at a gate, on client-patch scope, a lab or deploy action, or a serious regression.
- No lab, signing, publishing or deploy authority comes from any addendum. Docs are CRLF; no hand edits in `gen:` blocks.