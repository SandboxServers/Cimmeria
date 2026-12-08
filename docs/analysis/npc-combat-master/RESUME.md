# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction. Ledger: [README.md](README.md); wave table: [waves.md](waves.md). Latest packets: [work-packets-ad6b.md](work-packets-ad6b.md) (wave A6-6, review follow-ups); addendum 6: [addendum-6-disposition.md](addendum-6-disposition.md), [work-packets-ad6.md](work-packets-ad6.md). Owner decisions: [owner-decisions.md](owner-decisions.md). Checkpoint: [checkpoints/2026-12-06.md](checkpoints/2026-12-06.md) (§ 10 notes 2026-12-07).

## State (2026-12-07, origin/main ecb15108a)

- Release tag `v2026-12-07.1` at `ecb15108a` (16:54Z) holds the A6 merges; deployment is not verified from git. Merged is not deployed.
- Ledger: 322 rows, Done 258, Ready 14, Rolling 5, Shipped-unmerged 5, BlockedDecision 13, BlockedDependency 25, BlockedEvidence 1, Optional 1.
- Waves A6-1..A6-4 all merged (#2274-#2285, #2287, #2289, #2290, #2292-#2295); wave A6-3 and A6-4 reviews done, fixes #2296.
- C17: all ten stage counts stay 0 of 239. No packet merge completes an NPC.
- Everything A6 is TEST ONLY / NOT TESTED LIVE or a document read. Nothing since `v2026-12-01.2` has been tried in a client except lab session 1.
- NM-D46a: the ScavDog trails a full-speed runner by about 7 m and gives up at its leash (leash CONFIRMED, trail cause UNRESOLVED). Options for the owner: [design/scavdog-chase-intended-behaviour.md](design/scavdog-chase-intended-behaviour.md).

## In flight

- Nothing. No A6-6 worktree is cut yet.

## Next actions (dispatch order)

1. Wave A6-6, one PR per packet: ops cuts `nm-o06j`, `nm-o06i`, `nm-s04c`, `nm-s04d`, `nm-b16c` (`tools/build-lane/mk-worktree.ps1 npc-combat-master/a6-<id> nm-<id>`); packet-coder each; review loop each; one wave review over these five; NM-O06k gets its own review after NM-O06j merges.
2. NM-O06k after NM-O06j merges (both edit `death/mod.rs`).
3. Architect rules NM-S04e (finding F2, addendum to NM-S04a-R1; RECOMMENDED option (i), a dead-state guard in `set_ai_state_on`).
4. Gated A6-5: D46b after the owner's chase answer; O06a, O06b after D-NM74, D-NM75; E08 after the owner's yes; D28 part (d) re-spec.
5. Lab (ask the user first, one run each, lease, C19 headers): V05-3, V06, V14, V15, then V02, V12.

## Owner batch (askable now, ranked)

OD-9 go per lab run (V05-3; V06 now that O06c..f merged; V14; V15); template 260 set 3 removal (NM-E08; E25 merged); D-NM75 (reached); D-NM74 (reached); D-NM61; D-NM80; ownership parameters: confirm or tune (O06f proposes keeping all six); NM-D46b chase behaviour (NOT DECIDED; architect suggests the larger-arena proof first); AD5-3 after listening; OD-6 for 019 and 020. Maintainer: AD5-2.4 C2 key. Table: [README § Owner decisions](README.md#owner-decisions-ranked-by-packets-unblocked).

## Standing rules

- Every status report leads with the C17 matrix; packet completion is not gameplay completion.
- Dispatch while a packet is Ready; ask only at a gate, on client-patch scope, a lab or deploy action, or a serious regression.
- No lab, signing, publishing or deploy authority comes from any addendum. Docs are CRLF; no hand edits in `gen:` blocks.