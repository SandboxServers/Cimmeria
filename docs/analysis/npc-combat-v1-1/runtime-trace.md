# NX-09 Server runtime trace: Horden (72) and the Straegis Titan (79)

Read-only trace from code and seeds. No server was started and no lab was driven. Evidence class labels follow [README § Evidence classes](README.md). Every row below is CURRENT CIMMERIA IMPLEMENTATION unless it says otherwise; a seed row alone is never ORIGINAL.

Path roots: `npc_ai/` is `crates/cell-combat/src/cell/service/npc_ai/` (leash policy is the exception, under `crates/cell-world/src/cell/service/npc_ai/leash/`); `combat_profile/`, `aggression.rs` and `faction_reaction.rs` are under `crates/cell-world/src/cell/combat/`; `occlusion.rs` is `crates/cell-world/src/cell/space_manager/occlusion.rs`; `abilities/` is `crates/cell-combat/src/cell/abilities/`.

## Correction to the packet wording

The "scale" values 1.68 (Horden) and 35.15 (Titan) in `db/resources/Visuals/Seed/body_sets.sql` (lines 25 and 61) are the `eye_height` column, not a body scale. CURRENT CIMMERIA IMPLEMENTATION. The server consumes `eye_height` only for line of sight (see item 2). A search of the server crates found no consumer of a mesh or body scale; scale is probably client-only, but that absence was not confirmed beyond the grep (STRONGLY INFERRED).

## Templates as seeded

| Field | 72 Horden | 79 Straegis Titan |
|---|---|---|
| Seed row | `entity_templates.sql:120` | `entity_templates.sql:167` |
| Body set | `MOB_Horden.BS_MOB_Horden` | `MOB_StraegisTitan.BS_MOB_StraegisTitan` |
| Components | `MOB_Horden.MOB_Horden00` | `MOB_StraegisTitan.MOB_StraegisTitan00` |
| Faction | 10 | 10 |
| Level | 1 | 1 |
| `ability_set_id` | NULL | NULL |
| `name_id` | NULL | 7135 |
| `move_speed` | NULL (default 0.6) | NULL (default 0.6) |
| `eye_height` | 1.68 | 35.15 |

Faction 10 is `HOSTILE_FACTION` in `crates/cell-world/src/cell/combat/faction_reaction.rs`. Row 3 (the faction players react as) column 10 is 1 (hostile), so both templates are hostile to players by default. Row 10 is hostile toward factions 2, 3, 11-15, 20, 33 and 34, so both also scan for NPC targets.

## 1. Spawn, C1 profile, aggro, chase, leash

1. **Spawn.** `crates/cell-world/src/cell/space_manager/spawn.rs:302-312` copies the seed overrides onto the entity (`leash.distance_override`, `aggro.override_level` from `aggression_override`, `aggro.radius_override`, `assist_radius_override`). Lines 336-346 set HP to 200 + level x 50 (250 at level 1) and focus 200.
2. **C1 profile.** `spawn.rs:314-335` calls `resolve_npc_combat_profile(&record.ability_ids, record.components, PLACEHOLDER_POLICY)` (`combat_profile/mod.rs:93-127`). `PLACEHOLDER_POLICY` is `RequireWeaponEvidence` (`mod.rs:33`). With no ability set, 592 is granted only for a component starting with one of `HUMAN_FIREARM_PREFIXES` (`mod.rs:41-49`). Neither template has a `WP-*` component, so both resolve `Unresolved` with an empty ability list. `report_profile` logs `combat_profile_unresolved` once per template (`combat_profile/report.rs:38`, `first_report` at `mod.rs:145`).
3. **Idle scan.** `npc_ai/dispatch.rs:244-278`: an Idle NPC scans when `is_hostile_to_players || seeks_npc_targets`. Both hold for faction 10. `idle_aggro.rs` (`npc_ai_idle_auto_aggro`) runs the player scan and then the NPC scan. Candidate gates (`aggro_gates.rs`, in order): not_player, dead, same_faction, not_hostile, gm_ignored, out_of_vertical_band (4 m), out_of_radius (18 m default, `aggression.rs`), no_los. None of them reads the ability list, so an `Unresolved` NPC still acquires aggro.
4. **Acquire.** `idle_aggro.rs` seeds 1.0 threat through `generate_threat(..., AggroCause::Proximity)` (`crates/cell-combat/src/cell/combat/threat/aggro.rs:183-299`). That sets the state Fighting (`set_ai_state_on`, `aggro.rs:~262`), adds the threat entry, logs `npc_ai.aggro event=acquired`, calls `enter_player_combat` and recruits same-room assisters. The log line for the unannounced entry is `enter_combat_unannounced reason=proximity_carveout`.
5. **Fight tick.** `npc_ai/fight.rs` runs, in order: `sync_combat_stance`, `select_target`, the movement-lock check, the hard leash, the casting check, then `choose_npc_ability_within_reach(npc_id, space_mgr, dist, NPC_ATTACK_RANGE)`. With no abilities it returns None and `ability_ranges` falls back to the global 30 m `NPC_ATTACK_RANGE`.
6. **Chase.** The NPC chases while the distance exceeds 30 m or it has no line of sight. The stop point is `chase/policy.rs:58` `stop_distance(min_range, max_range)`: at least `COMBINED_RADII` (1.0 m, `policy.rs:15`). A soft leash applies at chase time. With no ability the goal is 1.0 m from the target (`stop_distance(0.0, 30.0)`), but the chase runs only while `!in_range || !has_los` (`fight.rs:284`), so with line of sight the NPC stops at 30 m and without it keeps routing to 1 m.
7. **Hold fire.** Inside reach with `chosen_ability` None, the tick logs the decision `no_ability` ("holding fire") and returns. There is no `attack_not_fired` warning. Before that return, `fight.rs:370-393` runs the ranged step-back (NA32): an NPC with no abilities counts as ranged-only (`ability_select.rs:229-237`), so a target inside 2.0 u (`step_back.rs:53`) makes it walk back to 2.0 u plus the margin, rate-limited by the step-back cooldown, and hold if cornered. CURRENT CIMMERIA IMPLEMENTATION.
8. **Leash.** `LEASH_DISTANCE = 50.0` (`crates/cell-world/src/cell/service/npc_ai/leash/policy.rs:32`), overridable per spawn through `leash.distance_override`. `leash_trigger` serves both the hard and the soft leash. A Leashing NPC evades: `generate_threat` returns early and takes no threat (`aggro.rs:237-246`).

**Answer.** An `Unresolved` NPC still acquires aggro, still chases to 30 m (not to melee range) and then stands silent facing the target, stepping back whenever the target comes inside 2 u. It leashes by the normal rules. It deals no damage; `BSF_IN_COMBAT` is still set on the NPC (item 3).

## 2. Movement, scale and reach

- **Nav agent parameters** (`agent_height`, `agent_radius`) are stored in the `.nav` file and are global per mesh, not per NPC (`crates/entity/src/navigation/mod.rs:136-137`; loaders `nav_tiled.rs`, `load.rs`). Containment uses `agent_radius * 2.0` horizontally; vertical tolerance is `JUMP_HEIGHT_TOLERANCE` 4.0 above and `agent_radius * 2` below. Test fixtures use 1.8 / 0.6 (castle_cellblock). The values baked into shipped meshes were not confirmed. UNRESOLVED.
- **Scale.** Neither the 1.68 nor the 35.15 `eye_height` affects pathing or reach. `eye_height` is read by `crates/cell-world/src/cell/space_manager/occlusion.rs` (`eye_height_of`, `eye_height_for`, `DEFAULT_EYE_HEIGHT` 1.5, lines 54-115) and by `crates/cell-catalog/src/cell/spawner/eye_heights.rs` and `crates/cell/src/cell/service/startup.rs:383`. Both ends of a line-of-sight segment are raised by it, so a 35 m eye height sits 35 m above the Titan's feet in every sight test. That can break the Titan's own line of sight indoors (`docs/content/debug-area.md:797-798` records the lineup Titan clipping the ruin walls around its E2 court; the gallery is an open terrace, `debug-area.md:323`). Whether it does is not traced. UNRESOLVED.
- **Reach is global.** `NPC_MELEE_RANGE = 3.0` (`crates/cell-combat/src/cell/combat/threat/aggro.rs:112`) and `NPC_ATTACK_RANGE = 30.0` (`aggro.rs:73`). `ability_select.rs` `effective_max_range` uses 3.0 for a melee ability (`!is_ranged`), the ability's `max_range` for a ranged one with `max_range > 0`, else 30. There is no per-template reach or melee distance. A 35 m Titan would melee at 3 m from its origin. Adding per-template reach is a schema change, as the advisor notes for leash. A melee ability set would turn the step-back off (`npc_is_ranged_only` false), so NX-16 should expect the Titan to stop retreating once it gets one.

## 3. Flags and messages the client uses for stance and presentation

- **`BSF_IN_COMBAT`.** `npc_ai/combat_stance.rs` `sync_combat_stance` is the only writer on NPCs. The bit is set exactly while `ai_state == Fighting`. On a change it sends one `onStateFieldUpdate` (`method_idx::ON_STATE_FIELD_UPDATE`, payload the `state_field` as little-endian bytes) to witnesses. The last-sent state lives in the `NpcCombatStance` extension; the log is debug on target `npc_ai.stance`. The doc comments in that file name the client side (`GameBeing::OnStateFieldUpdate` at 0x00e01c90 and `UpdateCombatStanceWeaponSet` at 0x00e7b4c0). Those addresses were taken from the file's comments and not re-checked. STRONGLY INFERRED. The file also cites `docs/reverse-engineering/findings/npc-attack-presentation.md`, which this trace did not read.
- **Consequence.** An `Unresolved` template still flips to the combat stance on acquire, because the bit follows the AI state, not the ability list.
- **Stance property.** No separate NPC stance property was found in the files read. Not exhaustively searched. UNRESOLVED.
- **`onSequence`.** Death: `send_death_sequence` (`death/side_effects.rs:33-62`) always looks up `(1025, 5001)` in `sequence_map` (line 38 hardcodes set 1025 for every entity), whatever the template's `event_set_id`, and broadcasts the result to self and witnesses; it no-ops when `(1025, 5001)` is missing. CURRENT CIMMERIA IMPLEMENTATION. The ability path sends `onSequence` through the wire modules `use_ability/sequence.rs` (not re-read here; F9 cites line 74). Both templates are on event set 570 in the seed. 570 plays no part in the death animation; what 570 holds for ability sequences was not traced. UNRESOLVED.
- **Movement type.** `abilities/movement_type.rs` and the `broadcast_movement_type(CombatAdvance)` call at `fight.rs:80-86` only update a server cache; nothing reaches the client (NA10), so movement type is not a stance channel. CURRENT CIMMERIA IMPLEMENTATION.

## 4. Gallery spawn 13306 and lineup template 1570 when 79 gains a set

- **Spawn 13306** (`db/resources/Worlds/Seed/spawnlist_debug_area_npcs.sql:59`): template 79, world 1300, `aggression_override = 3` (Neutral), respawn 20 s, not stationary. `effective_aggression` lets the override win over the faction table, so `is_hostile_to_players` is false and the Idle scan does not promote it, whatever abilities template 79 gets. It stays passive toward players until the override is removed. It will still fight if hit, because `generate_threat` preempts any Idle/Patrol/Wander state. `seeks_npc_targets` also returns false for a non-hostile override (`aggression.rs:127-131`), so 13306 runs neither the player scan nor the NPC scan. CURRENT CIMMERIA IMPLEMENTATION.
- **Spawn 13310** (`spawnlist_debug_area_npcs.sql:64`): template 72, world 1300, `aggression_override = 3`, respawn 20 s, not stationary; the same reasoning applies, so Horden is passive in the gallery whatever set it gains. CURRENT CIMMERIA IMPLEMENTATION.
- **Lineup template 1570** (`entity_templates_debug_area_lineup.sql:377`, spawn 14030 in `spawnlist_debug_area_lineup.sql:363`, set 1305): a separate template with the same body set, faction 1 (World Object), `ability_set_id` NULL, `event_set` NULL. Faction row 1 is all friendly (4), so it never aggros and has no NPC enemies. Giving template 79 a set changes nothing for it. There is no "lineup passive flag" in the files read; passivity comes from faction 1 plus `is_stationary = true`.
- **Risk.** Every other spawn of template 79 (the packet says none exist beyond 13306 and 14030) would become a live attacker once it gains a set. Not re-verified by a full grep of all spawnlists; `rg` on `79` hit unrelated rows only for the debug-area files.

## 5. Code points for NX-14 and NX-15

**NX-14, stance or phase switch.**
- State owner: `set_ai_state_on` and the `AiState` enum (`crates/entity/src/cell_entity/mod.rs`). A phase switch is best a new per-NPC extension read by the fight tick, as `NpcCombatStance` is for the wire bit.
- Wire: `combat_stance.rs` `sync_combat_stance` is the single place that sends `onStateFieldUpdate` for an NPC; any new stance bit goes there.
- Trigger: an HP crossing is a content-chain trigger, not an NPC-AI field. `damage_apply/mod.rs:257` samples `entity_health_below`, `fire_pending_health_below` / `fire_health_below_for_hit` run the chain, and `NpcAiStateAction` sets the AI state (`lifecycle_tests/health_crossing.rs:1-30`, drain at `crates/cell/src/cell/service/message_loop.rs:324-331`). A phase switch can be authored as a seeded chain on the template's tag; changing the ability set would still need the new extension above. The seeded chain loader was not read. CURRENT CIMMERIA IMPLEMENTATION.
- Ability choice: `ability_select.rs` `choose_npc_ability_within_reach` is where a phase would swap the candidate set.

**NX-15, ground-point delayed area hit.**
- Ground targeting exists for players: `abilities/dispatch/mod.rs:84` `handle_use_ability_on_ground`, `:273` `fire_ground_cast_after_warmup`, `:334` `collect_ground_targets` (nearest first, `area_candidates` then `may_hit_in_area`, radius squared). `may_hit_in_area` already has an NPC-caster arm (`aggression.rs:209-211`, `npc_may_target_npc`), so an NPC ground cast reaches only hostile NPCs, never players: `area_candidates` (`aggression.rs:219`) does not scan players. NX-15 needs a new player-facing arm there, and `handle_use_ability_on_ground` is entered from the player ability path, which NX-15 must read for an NPC entry point. CURRENT CIMMERIA IMPLEMENTATION.
- Reusable pulse: deployables (`abilities/deployable/`, `tick.rs` `deployable_tick`, every AoI tick) apply a pulse effect through `apply_damage_to_target` with the owner as attacker, on an interval, then despawn (`cell-world/src/cell/deployables/teardown.rs`). `player_deployable` answers only for players (`deployable/mod.rs`), so an NPC cast needs a seam there. A delayed hit can be modelled as a one-pulse deployable.
- Death side effects: `abilities/death/side_effects.rs` holds the `onSequence` death animation, kill XP and the Defeat Window; a detonate-on-death effect would hook the same transition (`apply_death_transition`).
- 0x7 timer pattern: not located. UNRESOLVED.

## UNRESOLVED summary

1. Shipped nav-mesh agent radius and height.
2. Effect of a 35.15 `eye_height` on the Titan's own line of sight in the gallery.
3. Any NPC stance property beyond `BSF_IN_COMBAT`; ability-sequence content of event set 570 (not used by death).
4. The 0x7 timer pattern.
5. Client behaviour for `OnStateFieldUpdate` (addresses taken from code comments, not checked).
