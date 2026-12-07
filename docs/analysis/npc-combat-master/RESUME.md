# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction. Ledger: [README.md](README.md); wave table: [waves.md](waves.md). Latest amendment: [addendum-6-disposition.md](addendum-6-disposition.md) (2026-12-06), packets [work-packets-ad6.md](work-packets-ad6.md). Owner decisions: [owner-decisions.md](owner-decisions.md). Earlier: [addendum-5-disposition.md](addendum-5-disposition.md), [directive-final-disposition.md](directive-final-disposition.md). Checkpoint: [checkpoints/2026-12-06.md](checkpoints/2026-12-06.md).

## State (2026-12-07, origin/main 82b3eb180)

- Latest release `v2026-12-01.2`; no campaign work after 2026-12-01 is released. Merged is not deployed.
- Ledger: 315 rows, Done 252, Ready 15, Rolling 5, Shipped-unmerged 5, BlockedDecision 12, BlockedDependency 24, BlockedEvidence 1, Optional 1.
- Merged since 152707c15: A6-1 #2274; A6-2 #2275-#2280 (D24b, D48, D49, D47, O07, H12); O06h #2281, D46a #2282, B16a #2283, S04a #2284, E25 #2285, O06c #2287.
- C17: all ten stage counts stay 0 of 239. No packet merge completes an NPC.
- Ownership (O1, O2, O06h, O06c), ScavDog speed (#2271), B12 separation, S03 and S04a aggro cue: TEST ONLY / NOT TESTED LIVE.
- Lab session 2 (results files outside git): patch 020 drew a placeholder cube (L6 FAIL as drawn; cause STRONGLY INFERRED; stays unsigned), Beacon 08a UNRESOLVED, aggro G3-1..4 NOT TESTED and G3-5 UNRESOLVED, turn rows invalid, NPC click selection failed, tap carries no NPC yaw.

## In flight

- NM-O06d: worktree `nm-o06d`, branch `npc-combat-master/a6-o06d`.
- NM-S04b (ruling NM-S04a-R1, corpse gets no AI turn): worktree `nm-s04b`, branch `npc-combat-master/a6-s04b`.
- NM-B16b: worktree `nm-b16b`, branch `npc-combat-master/a6-b16b`.

## Next actions (dispatch order)

1. Finish the three in-flight packets (review loop, then one PR each); then O06e, then O06f.
2. NM-L06d (A6-2 record sweep; ruling in [worknotes/wave-a6-2.md](worknotes/wave-a6-2.md)): Ready now; ops cuts `nm-l06d`.
3. Wave A6-4 review once S04b and B16b have `ship` (five packets).
4. A6-5: the architect re-specs D46b from D46a's verdict and D28 part (d) after D47; E08 waits for the owner's yes on template 260 set 3.
5. Lab (ask the user first, one run each, lease, C19 headers): V05-3, V06 (agreed as separate later runs), V14, V15, then V02, V12.

## Owner batch

Answered 2026-12-06: OD-8 (ten dispositions), AD5-2.1..2.6, D-NM62 ((d) now, (a) and (b) conditional, (c) declined), V05-3 and V06 as separate later runs. Open, in order: OD-9 go per run; template 260 set 3 removal (NM-E08); C2 key (maintainer); D-NM75; D-NM74; D-NM61; D-NM80; AD5-3 after listening; OD-6 for 019 and 020. Ranked table: [README § Owner decisions](README.md#owner-decisions-ranked-by-packets-unblocked).

## Standing rules

- Every status report leads with the C17 matrix; packet completion is not gameplay completion.
- Dispatch while a packet is Ready; ask only at a gate, on client-patch scope, a lab or deploy action, or a serious regression.
- No lab, signing, publishing or deploy authority comes from any addendum. Docs are CRLF; no hand edits in `gen:` blocks.
