# Scenario matrix (NM-M03)

Maps the 34 mandatory gameplay scenarios of the addendum (her § 20.1, evidence file lines 1492-1525) to the ten verification stages of contract C17, to an existing test, and to the lab rows that will cover them.

Rules for this file:

- Stage cells are blank until evidence exists. Nothing here is verified. A cell names a date and an evidence link only when that evidence exists.
- Stage 7 is `n/a` because this matrix involves no client patch. Stage 8 needs a release tag and NM-P01-style deploy evidence. Stage 9 needs a lab result file or tester recording. Stage 10 needs a tester's words.
- The test column names existing tests as `crate::path::fn` (crate `cell_catalog`, root `cell`). `none yet` means no test exists for that scenario.
- The lab column names rows only. Nothing is run. `G03` is the final integrated lab run; `G04` is the tester retest; `V00` to `V03` are the checkpoint runs of the README plan.
- No row carries a C2 label. The evidence class of each scenario is `Strongly inferred` (the scenario list is the owner's design brief, not a source).

| # | Scenario | Stage 1 Research complete | Stage 2 Original asset verified | Stage 3 Original behaviour statically verified | Stage 4 Implementation complete | Stage 5 Automated tests passed | Stage 6 Offline package validation passed | Stage 7 Client patch successfully loaded | Stage 8 Deployed to the test environment | Stage 9 Actual gameplay observed | Stage 10 Manual UAT accepted | Test | Lab row |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Passive NPC becoming aggressive |  |  |  |  |  |  | n/a (no client patch) |  |  |  | cell_catalog::cell::spawner::tests::live_db_castle_population::castle_population_live_db_friendlies_stand_outside_every_hostile_aggro_radius (placement only) | G03; V01 |
| 2 | Appropriate aggro animation and sound |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V00 |
| 3 | Weapon preparation |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V01 |
| 4 | Standing turns |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V02 |
| 5 | Animated turns during movement |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V02 |
| 6 | Player circling an NPC |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V02 |
| 7 | Player running away |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V02 |
| 8 | Player running past an NPC |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V02 |
| 9 | Direction reversal |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V02 |
| 10 | Target switching |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V03 |
| 11 | Melee attack |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V01; V00 |
| 12 | Ranged attack |  |  |  |  |  |  | n/a (no client patch) |  |  |  | cell_catalog::cell::spawner::tests::npc_ability_animation::live_db_a_hostile_template_fires_its_weapons_ranged_auto_attack | G03; V01 |
| 13 | Staff-weapon attack |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V01 |
| 14 | Projectile impact |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V01 |
| 15 | Beam attack |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V01 |
| 16 | Area effect |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V01 |
| 17 | Repeated attacks |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V01 |
| 18 | Hit reactions |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V00 |
| 19 | Damage synchronization |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; G04 |
| 20 | Attack interruption |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V01 |
| 21 | Target death during an attack |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V01 |
| 22 | NPC death during an attack |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V01 |
| 23 | Movement and attack transitions |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V02 |
| 24 | Cover behaviour |  |  |  |  |  |  | n/a (no client patch) |  |  |  | cell_catalog::cell::spawner::worlds::tests::live_db_debug_area_world_respawners_and_cover_are_seeded (seed only) | G03; V03 |
| 25 | Multiple NPC attackers |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V03 |
| 26 | Multiple independent players |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; G04 |
| 27 | First-hit ownership |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; G04 |
| 28 | Grey health-bar presentation for another player's claimed NPC |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; G04 |
| 29 | Final-blow ownership protection |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; G04 |
| 30 | Loot entitlement |  |  |  |  |  |  | n/a (no client patch) |  |  |  | cell_catalog::cell::spawner::tests::live_db_castle_loot::castle_live_db_hostile_loot_drops_sometimes_and_only_useful_items (drop table only) | G03; G04 |
| 31 | Combat reset |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V03 |
| 32 | Leash |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V03 |
| 33 | Respawn |  |  |  |  |  |  | n/a (no client patch) |  |  |  | cell_catalog::cell::spawner::tests::live_db_castle_seed::castle_faction_10_world8_spawns_all_have_a_respawn_timer | G03; G04 |
| 34 | Effect cleanup |  |  |  |  |  |  | n/a (no client patch) |  |  |  | none yet | G03; V00 |
