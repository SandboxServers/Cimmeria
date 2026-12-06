# NM-O03f worknote (final)

## Done
- Owned quest-credit hooks in `kill_credit.rs` (single target, AoE secondaries, ground) and `pulse.rs` (DoT, gated by `owned_credit_pays_owner` in `kill_credit_owned.rs`), plus mission-only entity death (`fire_entity_death_mission_only`, in `lifecycle/entity_death.rs`).
- Tests: `owned_quest_credit.rs` (6 tests), `owned_quest_credit_paths.rs` (ground and AoE), `registered_pet_dot_kill_of_an_owned_npc_credits_the_holder` (DoT hook through `effect_pulse_tick`), and `fire_entity_death_mission_only_skips_world_chains` in `cell-content/src/cell/content/mod.rs`.
- Catalog: `npc.ownership` row in `docs/architecture/observability-target-catalog.md`, lines 154-157, next to the other three.

## Revert proofs
- `fire_entity_death_mission_only` switched to the world resolver: `fire_entity_death_mission_only_skips_world_chains` fails (pass-1 fix report).
- `Owned` arm owner credit disabled in `kill_credit_owned.rs`: the `owned_quest_credit` filter and `registered_pet_dot_kill_of_an_owned_npc_credits_the_holder` fail (pass-1 fix report).
- The per-hook ground, AoE and DoT reverts follow from the assigned ATTACKER and OWNER ids and were not run.

## Deviations
- `owner_credit` visibility widened to `pub(in crate::cell::abilities)` (death/mod.rs), needed by the use_ability hooks. OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.
- Owned quest-credit test contributors use 200 m for the out-of-range case (ownership range is 150 m).
- Added `owned_credit_pays_owner` gate in the DoT hook: an NPC-held DoT kill keeps the legacy rules (silent for NPC-only, WARN for a pet whose owner left). OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.

## Next step
- None; committed as one commit.

last check: nextest (cell-combat, cell-content, content-engine, cell-world) status=ok exit=0, 3970 passed (pass-1 fix report)
