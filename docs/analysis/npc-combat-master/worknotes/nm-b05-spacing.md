# NM-B05 melee spacing per roster body (investigation)

TEST ONLY / NOT TESTED LIVE. Findings: NF-06. Test: `live_db_investigation_melee_stop_per_roster_body` in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/melee_spacing_investigation.rs`.

Evidence class: CURRENT CIMMERIA IMPLEMENTATION (headless live-DB sim on the Ihpet pit mesh, worktree database `sgw_nm_b05`). Status label: Current Cimmeria runtime observed, in the test harness only. Not a live client run.

Method (same setup as NY-54e, `spacing_investigation.rs`, not edited): still player on the flat pit floor at (250, -725), NPC placed 15 m east, Fighting, ten movement ticks per AI tick, up to 40 steps, stop three steps after the first launch.

## Rows

| Template | Name | Reach m (`npc_melee_reach`, else `NPC_MELEE_RANGE`) | Stop m (centre to centre) | First launch (ability, distance m) | `stop_distance` (raw def min/max, reference) | NM-B03 radius |
|---|---|---|---|---|---|---|
| 82 | Bull Jaffa (unarmed) | 3.00 (no row, fallback) | 3.00 | 733 at 3.00 | 1.00 (min 0, max 0) | 0.34 m script default, effective UNRESOLVED (re/collision-radii.md) |
| 71 | Carnosaur | 3.00 (no row, fallback) | 3.00 | 983 at 3.00 | 1.00 (min 0, max 0) | 0.34 m script default, effective UNRESOLVED (re/collision-radii.md) |
| 73 | Lenny | 3.00 (no row, fallback) | 3.00 | 1433 at 3.00 | 1.00 (min 0, max 0) | 0.34 m script default, effective UNRESOLVED (re/collision-radii.md) |
| 74 | AMBRat | 3.00 (no row, fallback) | 3.00 | 983 at 3.00 | 1.00 (min 0, max 0) | 0.34 m script default, effective UNRESOLVED (re/collision-radii.md) |
| 75 | Rhinolion | 3.00 (no row, fallback) | 3.00 | 1433 at 3.00 | 1.00 (min 0, max 0) | 0.34 m script default, effective UNRESOLVED (re/collision-radii.md) |
| 1395 | Firearm human | 3.00 (no row, fallback) | 0.00 (never chases) | 559 at 15.00 (in place) | 1.00 (min 0, max 0) | 0.34 m script default, effective UNRESOLVED (re/collision-radii.md) |
| 34 | SGC Jaffa (staff) | 3.00 (no row, fallback) | 0.00 (never chases) | 584 at 15.00 (in place) | 1.00 (min 0, max 0) | 0.34 m script default, effective UNRESOLVED (re/collision-radii.md) |

The "Stop m" column reads 0.00 where the NPC never had a route, so no stop was recorded.

## Reading the rows

- Melee bodies 82, 71, 73, 74 and 75 walk to 3.00 m and launch their melee ability there. The stop is the melee reach, not `COMBINED_RADII` (1.0 m). This matches NY-54e for 71, 73 and 75.
- The `stop_distance` column is a reference only. It is `chase/policy.rs` `stop_distance(min, max)` applied to the raw def values, which are min 0 and max 0 for these abilities, so it gives 1.00. The live input is the effective max range (`effective_max_range`, `ability_select.rs`, private to cell-combat), which resolves to the melee reach. The observed stop (3.00) is therefore not explained by the raw-def column. Which code halts the walk at 3.00 was not traced in this packet (STRONGLY INFERRED: the walk ends when the target is inside the melee reach). UNRESOLVED as to the exact halt call. Candidate (not traced, STRONGLY INFERRED): `fight.rs` `in_range = dist_to_target <= max_range` with `max_range` from `ability_ranges`.
- Firearm human 1395 and SGC Jaffa 34 never chase from 15 m. `choose_npc_ability_within_reach` returns an off-cooldown ability that already reaches 15 m (559 for 1395, 584 for 34), so the NPC fires in place and no route is ever planned.

## Bull Jaffa (row 8) and the spacing

(a) Bull Jaffa (row 8) is template 82, not 34. It walks from 15 m to 3.00 m centre to centre and strikes there with 733. 3.00 m is `NPC_MELEE_RANGE` (`threat/aggro.rs:112`): `npc_melee_reach` has no row for 82 (the seed holds only template 79, 7.2 m), and ability 733 is `is_ranged = false` with min 0 and max 0, so `effective_max_range` returns the melee reach. No body radius enters it; `COMBINED_RADII` (1.0 m) is only the floor in `stop_distance`. Whether 3.00 m centre to centre is sensible for the Bull Jaffa mesh depends on the body radius, which NM-B03 left UNRESOLVED for every body ([collision-radii.md](../re/collision-radii.md)). CURRENT CIMMERIA IMPLEMENTATION, Current Cimmeria runtime observed, TEST ONLY / NOT TESTED LIVE.

(b) Template 34 (SGC Jaffa, staff set 4: 584, 710) never chases from 15 m. 584 is `is_ranged = true` with `max_range` 0, so `effective_max_range` resolves it to NPC_ATTACK_RANGE (30 m); 584 is in reach at 15 m and `choose_npc_ability_within_reach` returns it, so no route is planned. 1395 (set 3, ability 559, same 0 sentinel) behaves the same. Whether 584 should hold at 15 m is a content or seed question, UNRESOLVED.

## Pins

The test asserts: the five melee bodies stop at 3.00 m and strike at 3.00 m with 733, 983, 1433, 983, 1433; the Firearm human and the Jaffa never chase and fire 559 and 584 at 15.00 m. Changing any of these fails by name. No runtime code changed.

## Not in this packet

- A verified body radius: UNRESOLVED after NM-B03 (NM-B09 follows up).
- Whether 584 should be ranged at 15 m (a content or seed question): UNRESOLVED.
- No damage, Health, cooldown, level or difficulty change. No seed change.
