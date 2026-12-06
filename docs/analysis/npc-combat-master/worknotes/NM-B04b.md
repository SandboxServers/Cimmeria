# NM-B04b worknote

Status: done. Seed rows and pins in 67dd9ab12, comment edits per nm-b04b-ruling-1.md in bbdf082a7. Results are TEST ONLY / NOT TESTED LIVE.

## Done
- The 22 rows in db/resources/Entities/Seed/npc_melee_reach.sql (79 = 3.0 + 4.2, the 9.25 m cylinder left UNRESOLVED for NM-V02; 76 effective reach 4.07 m).
- roster/body_radius.rs (4 tests) registered in roster/mod.rs.
- Re-pins in spacing_investigation.rs and convergence_investigation.rs (71 and 73 stop at 3.00 m, pair 5.20 m, facing-away window 1.62..=6.11; measured 5.40 m).
- `load_npc_body_radius` added to the three investigation arenas.
- Formula: `body_stop_distance(min, max, body, reach) = max(stop_distance(min, max), min(body + 0.25, reach))`, capped at max when max >= COMBINED_RADII. No ability here has a min range, so the route goal is the body stop; the measured 3.00 m is the step-3 tick sample inside the reach (NM-B11 FU-1).
- fight.rs L362 revert: the_fight_tick_routes_to_the_body_chase_stop fails ("chase goal 1.0000002 m from the player, want 1.67"); the 50 investigation tests still pass, because they measure the launch point, not the route goal.

## Withdrawn
The cut's reach / row.reach substitutions and the melee_spacing body_stop_distance mirror (nm-b04b-ruling-1.md).

## Open items
- NM-B12: pin the routed goal per body (leash.chase_route.goal), see nm-b04b-ruling-1.md.
