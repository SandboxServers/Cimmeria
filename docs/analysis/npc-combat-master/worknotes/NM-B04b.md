# NM-B04b worknote

Status: part 1 committed (67dd9ab12, body-radius seed rows and pins). Checks read green in this session.

## Done
- 22 rows in db/resources/Entities/Seed/npc_melee_reach.sql with the body radius column.
- roster/body_radius.rs added and registered in roster/mod.rs.
- Re-pins in spacing_investigation.rs and convergence_investigation.rs.
- Loads in melee_spacing_investigation.rs.
- Formula finding: shipped body_stop_distance is max(stop_distance(min,max), body+0.25), so the ability min range 3.0 m overrides the body stop for 71/73. ScavDog 76 effective reach is 4.07 m. Titan 79 is 4.2 m per the cut, with the 9.25 contradiction left for NM-V02.
- fight.rs revert proof: the_fight_tick_routes_to_the_body_chase_stop fails on revert.

## Left
- The melee_spacing mirror and formula edit is NOT done. It waits on the architect ruling on the stop-distance formula.

## Next step
- When the ruling lands, apply the melee_spacing mirror and formula edit in roster/melee_spacing_investigation.rs, then rerun the checks listed in the packet.

## Last check
- lane cargo test -p cimmeria-server target_scan: status=ok exit=0 (8 passed).
- live-db-test.ps1 -E package(cimmeria-cell): status=ok exit=0 (967 passed, 1 skipped).
