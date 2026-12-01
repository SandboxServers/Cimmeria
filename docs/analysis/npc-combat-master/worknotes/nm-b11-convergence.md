# NM-B11: several melee NPCs converging on one player

Status: Current Cimmeria runtime observed, TEST ONLY / NOT TESTED LIVE. Evidence class: CURRENT CIMMERIA IMPLEMENTATION. Test file: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/convergence_investigation.rs` (live DB, ran on `sgw_nm_b11`; the DB ran, it was not skipped).

Setup (as NM-B05): a still player on the flat pit floor (250, -725), NPCs Fighting the player, ten movement ticks per AI tick, run until every NPC has launched or 20 AI ticks. All launched by AI tick 4, so the positions below are at that tick.

Separation code: `rg 'separation|crowd|avoid|slot|spread'` under `crates/cell-combat/src/cell/service/npc_ai/` finds only cover-slot code (`fight_cover.rs`, `chase/cover_slot.rs`) and unrelated "avoids" in comments. There is no NPC-to-NPC separation (CURRENT CIMMERIA IMPLEMENTATION).

## Case A: templates 82, 71, 73 at 0, 120, 240 degrees, 15 m

| NPC | Template | Final distance to player (m) | First launch (AI tick, distance m, ability) | Inside another body |
| --- | --- | --- | --- | --- |
| 0 | 82 Bull Jaffa | 3.00 | 3, 3.00, 733 | UNRESOLVED (82 has no row in re/appearance-proxy-size.md) |
| 1 | 71 Carnosaur | 1.00 | 4, 1.00, 983 | Inside NPC 2: radius 1.42 m + 0.45 m = 1.87 m against 1.73 m apart (STRONGLY INFERRED, re/appearance-proxy-size.md) |
| 2 | 73 Lenny | 1.00 | 4, 1.00, 1433 | Inside NPC 1: same sum, 1.87 m against 1.73 m apart (STRONGLY INFERRED, radius 0.45 m) |

Pairwise NPC distances: 0-1 3.61 m, 0-2 3.61 m, 1-2 1.73 m. Smallest pair distance at any movement tick: 1.73 m. Whether any pair ends closer than its combined radii: YES for pair 1-2 on the STRONGLY INFERRED radii of re/appearance-proxy-size.md (71 1.42 m, 73 0.45 m, sum 1.87 m against 1.73 m); pairs 0-1 and 0-2 are UNRESOLVED because 82 has no radius row. No original-client radius is verified (re/body-dimensions.md).

## Case B: three Bull Jaffa (82) on one bearing at 15, 17, 19 m

| NPC | Start (m) | Final distance to player (m) | First launch (AI tick, distance m, ability) | Inside another body |
| --- | --- | --- | --- | --- |
| 0 | 15 | 3.00 | 3, 3.00, 733 | UNRESOLVED (82 has no row in re/appearance-proxy-size.md) |
| 1 | 17 | 1.00 | 4, 1.00, 733 | Inside NPC 2 at 0.00 m (CURRENT CIMMERIA IMPLEMENTATION); radius UNRESOLVED (82 has no row in re/appearance-proxy-size.md) |
| 2 | 19 | 1.00 | 4, 1.00, 733 | Inside NPC 1 at 0.00 m (CURRENT CIMMERIA IMPLEMENTATION); radius UNRESOLVED (82 has no row in re/appearance-proxy-size.md) |

Pairwise: 0-1 2.00 m, 0-2 2.00 m, 1-2 0.00 m. NPCs 1 and 2 end on the same point; smallest pair distance 0.00 m. Whether any pair ends closer than its combined radii: NPCs 1 and 2 are 0.00 m apart, so they are inside each other for any radius above 0 (CURRENT CIMMERIA IMPLEMENTATION); the radius itself is UNRESOLVED (re/body-dimensions.md).

## Reading

- NPC 0 (82) stops on its 3 m reach and strikes at tick 3. NPCs 1 and 2 in both cases first launch a tick later (tick 4) from 1.00 m, the combined radii of chase/policy.rs. In Case A they are behind nobody, and NM-B05 measured 3.00 m for 71 and 73 placed alone at bearing 0, so the closer stop is not shown to come from the other NPCs. Cause: UNRESOLVED (this packet has no lone-NPC control at these bearings). Status: Current Cimmeria runtime observed, TEST ONLY / NOT TESTED LIVE.
- Nothing keeps two bodies apart: in the queue two NPCs stand on one point. The "inside another body" column needs the per-body radius (NM-B03 / NM-B10) and uses the STRONGLY INFERRED radii of re/appearance-proxy-size.md where a row exists (71 1.42 m, 73 0.45 m); 82 has none, so UNRESOLVED.
- Case A NPCs from three sides are 1.7 m to 3.6 m apart; Carnosaur and Lenny, both at 1.00 m from the player, are 1.73 m apart.

## Proposed NM-B12 shape (no code)

A separation step for melee chasers in `npc_ai/chase`: before closing, an NPC whose planned stop point lies inside another NPC's body radius (sum of NM-B03 radii) picks a stop point on the ring of its reach offset along its own bearing, and a follower that finds the ring full waits at its own radius instead of walking in. It reads positions of NPCs already Fighting the same target in the same space. This changes where NPCs stand in a fight the original server decided, so it needs D-NM31 unless the pawn-pawn blocking verified as a script default (NM-B10: Default__Pawn bBlockActors 1) is also the runtime behaviour. NM-B09 (re/appearance-proxy-size.md row (c)) found no native code clearing it in the scanned range, but the whole-client question is UNRESOLVED, so the NM-B12 gate raises D-NM31 as a BlockedDecision unless it is settled (OD-3). No code is proposed here.