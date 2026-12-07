# Scenario matrix (NM-M03)

Maps the 34 mandatory gameplay scenarios of the addendum (her § 20.1, evidence file lines 1492-1525) to the ten verification stages of contract C17, to an existing test, to the packet that adds a missing test, and to the lab rows that will cover them.

Rules for this file:

- Stage cells are blank until evidence exists. Nothing here is verified. A cell names a date and an evidence link only when that evidence exists.
- Stage 7 stays blank until a row's client-patch status is known (NM-O04 for row 28; NM-K05, K06 and V03 for creature presentation rows); `n/a` is written only with a reason from evidence. Stage 8 needs a release tag and NM-P01-style deploy evidence. Stage 9 needs a lab result file or tester recording. Stage 10 needs a tester's words.
- The test column names existing tests as `crate::path::fn`, with crate `cimmeria_cell_catalog` or `cimmeria_cell_combat` and root `cell`. A parenthesised qualifier marks a test that is a live-DB seed or linter (`seed only`), a placement check, a drop-table check, a music check, a log-row check or a player caster (`player caster only`: the caster is a player, not an NPC). `none yet` means no test exists for that scenario in the workspace.
- The packet column names the packet that adds a missing test (`-` where the test column names one). `none: no packet owns it yet` means no packet is assigned to add the test.
- The lab column names row ids `Vnn-m` from the V00 to V07 ledgers (`work-packets-r3a.md`, `work-packets-v.md`, `work-packets-ad4c.md`), or `none`. Nothing is run.

| # | Scenario | Stage 1 Research complete | Stage 2 Original asset verified | Stage 3 Original behaviour statically verified | Stage 4 Implementation complete | Stage 5 Automated tests passed | Stage 6 Offline package validation passed | Stage 7 Client patch successfully loaded | Stage 8 Deployed to the test environment | Stage 9 Actual gameplay observed | Stage 10 Manual UAT accepted | Test | Packet that adds the test | Lab row |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Passive NPC becoming aggressive |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_combat::cell::service::npc_ai::idle_aggro::tests::proximity_aggro_on_a_player_logs_unannounced_combat_once (log row only); cimmeria_cell_combat::cell::service::npc_ai::detector_tests::target_update::aggro_sends_one_target_update_naming_the_player | - | V05-1 |
| 2 | Appropriate aggro animation and sound |  |  |  |  |  |  |  |  |  |  | cimmeria_cell::cell::service::tests::npc_ai::aggro_presentation::fires_once_on_entering_combat (NM-S03b #2262); cimmeria_cell::cell::service::tests::npc_ai::aggro_presentation::never_repeats_per_tick; cimmeria_cell::cell::service::tests::npc_ai::aggro_presentation::resets_when_combat_ends; cimmeria_cell_catalog::cell::spawner::tests::live_db_aggro_presentation::live_db_aggro_rows_resolve (NM-S03c #2267, seed only); cimmeria_cell_catalog::cell::spawner::tests::live_db_aggro_presentation::live_db_aggro_rows_are_hostile_humanoids (seed only) | NM-S03b, NM-S03c (both Done); NM-S04a | NM-V14; V05-1 |
| 3 | Weapon preparation |  |  |  |  |  |  |  |  |  |  | none yet | NM-A02 | V01-1 |
| 4 | Standing turns |  |  |  |  |  |  |  |  |  |  | none yet | NM-T05 | V07-1; V07-2; V07-3 |
| 5 | Animated turns during movement |  |  |  |  |  |  |  |  |  |  | none yet | NM-T05 | V07-8; V07-9 |
| 6 | Player circling an NPC |  |  |  |  |  |  |  |  |  |  | none yet | NM-T05 | V07-6; V01-2 |
| 7 | Player running away |  |  |  |  |  |  |  |  |  |  | none yet | NM-T05 | V07-9; V07-5 |
| 8 | Player running past an NPC |  |  |  |  |  |  |  |  |  |  | none yet | NM-T05 | V07-7 |
| 9 | Direction reversal |  |  |  |  |  |  |  |  |  |  | none yet | NM-T05 | V07-4 |
| 10 | Target switching |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_combat::cell::service::npc_ai::detector_tests::target_update::a_higher_threat_target_is_shown_on_a_switch | - | V07-10; V02-5 |
| 11 | Melee attack |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_combat::cell::abilities::use_ability::tests::player_melee_investigation::investigation_player_melee_with_weapon_at_1_5m (player caster only) | none: no packet owns it yet | V01-5; V05-4 |
| 12 | Ranged attack |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_catalog::cell::spawner::tests::npc_ability_animation::live_db_a_hostile_template_fires_its_weapons_ranged_auto_attack (seed only: checks the ability set, fires nothing) | - | V01-3; V05-4 |
| 13 | Staff-weapon attack |  |  |  |  |  |  |  |  |  |  | none yet | NM-C08 | V01-4; V04-2 |
| 14 | Projectile impact |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_combat::cell::abilities::use_ability::tests::projectile_travel::projectile_damage_waits_for_its_travel_time | - | V01-4; V04-2 |
| 15 | Beam attack |  |  |  |  |  |  |  |  |  |  | none yet | NM-D13 | V01-6; V04-6 |
| 16 | Area effect |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_combat::cell::abilities::cone_aoe::tests::fan_out_cone_effects_damages_each_secondary_inside_cone (player caster only) | none: no packet owns it yet | none |
| 17 | Repeated attacks |  |  |  |  |  |  |  |  |  |  | none yet | NM-A02 | V01-3; V00-2 |
| 18 | Hit reactions |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_combat::cell::abilities::damage_apply::hit_react_coverage_live_db_tests::live_db_investigation_hit_react_coverage (seed only: pins the seeded hit-react cells, no fight is run) | - | V05-5; V01-4 |
| 19 | Damage synchronization |  |  |  |  |  |  |  |  |  |  | none yet | NM-A02 | V00-11; V05-4 |
| 20 | Attack interruption |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_combat::cell::abilities::use_ability::tests::warmup_interrupt::moving_interrupts_the_warmup_and_refunds_the_cooldown (player caster only); cimmeria_cell_combat::cell::abilities::use_ability::tests::interrupt_effect::interrupting_shot_breaks_an_npc_warmup | - | V00-10 |
| 21 | Target death during an attack |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_combat::cell::abilities::use_ability::tests::warmup_interrupt::target_death_during_warmup_interrupts_at_fire (player caster only) | none: no packet owns it yet | none |
| 22 | NPC death during an attack |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_combat::cell::abilities::death::npc_only_kill_tests::a_dead_npc_leaves_every_threat_list_at_once; cimmeria_cell_combat::cell::combat::engage_music::tests::npc_death_sends_death_not_leash (music only) | - | V05-6; V00-10 |
| 23 | Movement and attack transitions |  |  |  |  |  |  |  |  |  |  | none yet | NM-A18 | V07-8; V05-3 |
| 24 | Cover behaviour |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_catalog::cell::spawner::worlds::live_db_tests::live_db_debug_area_world_respawners_and_cover_are_seeded (seed only); cimmeria_cell_combat::cell::abilities::damage_apply::cover_tests::cover_scales_a_damage_script; cimmeria_cell_combat::cell::service::npc_ai::detector_tests::cover_cadence::a_cover_pick_facing_away_installs_the_route_and_drops_the_launch | - | V02-3 |
| 25 | Multiple NPC attackers |  |  |  |  |  |  |  |  |  |  | none yet | none: no packet owns it yet | none |
| 26 | Multiple independent players |  |  |  |  |  |  |  |  |  |  | none yet | NM-B08 | V06-1; V06-2 |
| 27 | First-hit ownership |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_world::cell::ownership::tests::first_player_hit_taps (NM-O03 #2272; added to this file 2026-12-07 by NM-L06e) | - (NM-O03 Done #2272, #2273; TEST ONLY / NOT TESTED LIVE) | V06-1; V06-2 |
| 28 | Grey health-bar presentation for another player's claimed NPC |  |  |  |  |  |  |  |  |  |  | none yet | NM-O05 | V06-1; V06-4 |
| 29 | Final-blow ownership protection |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_combat::cell::abilities::death::owner_credit::tests::an_owned_npc_killed_by_another_player_pays_the_owner (NM-O03 #2273); cimmeria_cell_combat::cell::abilities::death::owner_credit_edge_tests::tag_and_run_owner_leaves_space_then_other_kills (NM-O06d #2289) | - (NM-O03 Done #2272, #2273; O06d #2289; TEST ONLY / NOT TESTED LIVE) | V06-3 |
| 30 | Loot entitlement |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_catalog::cell::spawner::tests::live_db_castle_loot::live_db::castle_live_db_hostile_loot_drops_sometimes_and_only_useful_items (drop table only); cimmeria_cell_world::cell::ownership::loot_rights_tests::round_robin_assigns_items_in_turn (assignment only, no drop; NM-O03 #2273) | - | V06-3 |
| 31 | Combat reset |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_combat::cell::combat::engage_music::tests::reset_and_reaggro_pairs_in_order (music only) | - | V02-4; V05-7 |
| 32 | Leash |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_combat::cell::service::npc_ai::detector_tests::leash::the_leash_snap_reports_its_jump_and_the_stale_path; cimmeria_cell_combat::cell::combat::threat::aggro::tests::leash_distance_is_50 | - | V02-4; V07-11; V05-7 |
| 33 | Respawn |  |  |  |  |  |  |  |  |  |  | cimmeria_cell_catalog::cell::spawner::tests::live_db_castle_seed::live_db::castle_faction_10_world8_spawns_all_have_a_respawn_timer (seed only: respawn timer present) | - | V05-8 |
| 34 | Effect cleanup |  |  |  |  |  |  |  |  |  |  | none yet | NM-A05 | V05-6; V01-6 |

## Appendix: proposed lab rows

Scenarios that end with no lab row (`none` in the lab row column). The ids are proposals; they are not yet in any ledger.

- Row 16 Area effect: `V07-12` (proposed). Two NPCs hit one player with an area ability; record which targets take the damage and the hit reaction.
- Row 21 Target death during an attack: `V07-13` (proposed). Kill the target mid-cast; record that the cast ends with no damage and no hit reaction.
- Row 25 Multiple NPC attackers: `V07-14` (proposed). Two NPCs attack one player at once; record both attack cadences and both target rows.
