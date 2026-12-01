# NM-B11: several melee NPCs converging on one player

Status: Current Cimmeria runtime observed, TEST ONLY / NOT TESTED LIVE. Evidence class: CURRENT CIMMERIA IMPLEMENTATION. Test file: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/convergence_investigation.rs` (live DB, ran on `sgw_nm_b11`; the DB ran, it was not skipped).

Setup (as NM-B05): a still player on the flat pit floor (250, -725), NPCs Fighting the player, ten movement ticks per AI tick, run until every NPC has launched or 20 AI ticks. All launched by AI tick 4, so the positions below are at that tick.

Separation code: `rg 'separation|crowd|avoid|slot|spread'` under `crates/cell-combat/src/cell/service/npc_ai/` finds only cover-slot code (`fight_cover.rs`, `chase/cover_slot.rs`) and unrelated "avoids" in comments. There is no NPC-to-NPC separation (CURRENT CIMMERIA IMPLEMENTATION).

## Case A: templates 82, 71, 73 at 0, 120, 240 degrees, 15 m

| NPC | Template | Final distance to player (m) | First launch (AI tick, distance m, ability) | Inside another body |
| --- | --- | --- | --- | --- |
| 0 | 82 Bull Jaffa | 3.00 | 3, 3.00, 733 | pending NM-B10 |
| 1 | 71 Carnosaur | 1.00 | 4, 1.00, 983 | pending NM-B10 |
| 2 | 73 Lenny | 1.00 | 4, 1.00, 1433 | pending NM-B10 |

Pairwise NPC distances: 0-1 3.61 m, 0-2 3.61 m, 1-2 1.73 m. Smallest pair distance at any movement tick: 1.73 m.

## Case B: three Bull Jaffa (82) on one bearing at 15, 17, 19 m

| NPC | Start (m) | Final distance to player (m) | First launch (AI tick, distance m, ability) | Inside another body |
| --- | --- | --- | --- | --- |
| 0 | 15 | 3.00 | 3, 3.00, 733 | pending NM-B10 |
| 1 | 17 | 1.00 | 4, 1.00, 733 | pending NM-B10 |
| 2 | 19 | 1.00 | 4, 1.00, 733 | pending NM-B10 |

Pairwise: 0-1 2.00 m, 0-2 2.00 m, 1-2 0.00 m. NPCs 1 and 2 end on the same point; smallest pair distance 0.00 m.

## Reading

- The first NPC to arrive stops on its 3 m reach and strikes; the ones behind keep walking to 1 m (the combined radii of `chase/policy.rs`) and strike from there, because their first AI tick after arrival comes a tick later. NM-B05's 3.00 m stop for each body held for a lone NPC. Why the followers go closer is not isolated here (STRONGLY INFERRED: the first strike tick differs, not a rule that depends on the other NPC; UNRESOLVED).
- Nothing keeps two bodies apart: in the queue two NPCs stand on one point. The "inside another body" column needs the per-body radius (NM-B03 / NM-B10) and stays `pending NM-B10`.
- Case A NPCs from three sides are 1.7 m to 3.6 m apart; Carnosaur and Lenny, both at 1.00 m from the player, are 1.73 m apart.

## Proposed NM-B12 shape (no code)

A separation step for melee chasers in `npc_ai/chase`: before closing, an NPC whose planned stop point lies inside another NPC's body radius (sum of NM-B03 radii) picks a stop point on the ring of its reach offset along its own bearing, and a follower that finds the ring full waits at its own radius instead of walking in. It reads positions of NPCs already Fighting the same target in the same space. This changes where NPCs stand in a fight the original server decided, so it needs D-NM31 unless NM-B10 finds pawn-pawn blocking in the original client (then it only restores original behaviour). No code is proposed here.