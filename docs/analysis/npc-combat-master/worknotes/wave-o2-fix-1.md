# Wave O2 review fixes, pass 1: worknote (done)

Commit cae9fca14 on top of 3c17bc7b9.

- N1 done: owner, squad mates and contributors resolve by player_id through the space's player list, so a relogged owner is paid on its new entity id.
- N2 done: a plain NPC's killing blow on an owned NPC fires quest credit through `owned_plain_npc_kill` from `npc_ai_fight`.
- N3 done.
- N4 done: `in_range_of` lives in `ownership/sweep.rs` and `squad_mate_ids` in `ownership/mod.rs`.
- N5 done: catalog and doc updates.

Pulse test `a_lethal_pulse_raises_the_death_then_drains_health_below` is fixed by `mgr.connect_entity(1)` in `pulsing/tests.rs::make_mgr` (the owner is now resolved by player_id through the space's player list).

Revert proofs run:

- N1: `a_relogged_owner_is_paid_on_its_new_entity_id` and `a_relogged_owner_gets_entity_death_on_its_new_entity_id` fail with the fix reverted.
- N2: `an_owned_npc_killed_by_a_plain_npc_fires_quest_credit` fails with the fix reverted.

Deviation: no fight-path test for N2, because no fixture drives `npc_ai_fight`.
