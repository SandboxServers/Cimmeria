# NM-B02 worknote: route the facing writes through turn_toward

Status: done (continuation 2 of 3 completed the packet). Branch npc-combat-master/b02-turn-rate-callers.

## Done
- fight.rs face_target calls super::turn_rate::turn_toward (one line, the only fight.rs change).
- ticks/npc_movement.rs arrival and step branches call crate::cell::service::npc_ai::turn_toward.
- settle_facing added before facing assertions: npc_ai/stationary_facing.rs, state_machine.rs, melee_reach.rs, no_route.rs, ticks/npc_movement_tests.rs, cell-combat npc_quiescence.rs.
- tests/npc_ai/tick_row.rs: NPC preset to face the target (-PI/2) so its row still checks byte 192; the assertion value is unchanged.
- New tests/npc_ai/turn_rate.rs (stationary_npc_turns_at_the_capped_rate and a second test), mod line in tests/npc_ai/mod.rs.
- Doc paragraph Turn rate (NY-53d) in docs/gameplay/npc-ai.md, CRLF.

## Checks
- fmt -p cimmeria-cell-combat -p cimmeria-cell: status=ok exit=0
- clippy --all-targets both crates: status=ok exit=0
- nextest -p cimmeria-cell npc_ai npc_movement: status=ok exit=0 (499 passed)
- nextest -p cimmeria-cell-combat npc_ai: status=ok exit=0 (187 passed)
- revert proof: snap restored, stationary_npc_turns_at_the_capped_rate fails; routed call restored.

## Next step
- None for NM-B02. NM-A10 and NM-A15 add their own fight.rs lines later.
