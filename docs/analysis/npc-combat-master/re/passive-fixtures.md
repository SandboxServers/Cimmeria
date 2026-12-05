# NM-D43: passive lineup fixtures and hostile templates with no ability set

Status: analysis from the seeds and the code. Nothing here is lab-tested.
Test pins: `crates/cell-combat/src/cell/service/npc_ai/passive_fixture_tests.rs` and the live-DB test `debug_area_lineup_live_db_horden_clones_are_faction_one` (`crates/cell/tests/live_db_debug_area_lineup_sets.rs`).

## Mechanism (D43-1)

Lineup and display fixtures are passive by two facts together:

- Faction 1 (World Object). The Horden lineup clone (template 1558) is faction 1 with ability set NULL. Its source template (72) is faction 10 with set 361 and Bite 983 kept as data.
- Faction 1 gives `player_may_attack_pve` false (it needs faction 10), `is_hostile_to_players` false, `seeks_npc_targets` false and `may_hit_in_area` false. Column 1 of the faction-reaction table is 4 (friendly) in all 44 rows, so no NPC viewer takes it as a target.

The faction is not a guard by itself. `generate_threat` has no faction check, so a content-forced threat moves a faction-1 actor that has a kit to Fighting, and `choose_npc_ability` picks 983 (pinned by `a_forced_threat_would_make_a_kitted_fixture_bite`). With no kit, `choose_npc_ability` returns None (`PLACEHOLDER_POLICY` is `Never`; the production spawn path does not grant 592).

Open owner question: add a faction-1 guard in `generate_threat`?

## Hostile templates with no ability set (D43-3)

Fourteen rows from `db/resources/Entities/Seed/entity_templates.sql` have faction 10 and `ability_set_id` NULL. They were re-derived by parsing the seed.

- 105-110 Unas_1..6 and 132-137 Unas 1-6 Female have spawns: 105-110 map to spawn_ids 13365-13370 and 132-137 to 13393-13398. Tag `DebugArea_Gallery_<id>`, world 1300, in `db/resources/Worlds/Seed/spawnlist_debug_area_npcs.sql` lines 124-129 and 154-159.
- 140 (NPC Child 1) and 141 (NPC Child 2) have no spawns.
- All 12 spawns above carry `aggression_override = 3` (`MobAggression::Neutral`, `crates/entity/src/cell_entity/aggression.rs:29`), so they do not aggro on sight. A player can still attack them (faction 10), the threat puts them in Fighting, and with no kit the selector returns None, so they idle and warn.

Beyond `entity_templates.sql`, other seed files also hold faction-10 NULL-set templates:

- 1310-1313 Debug Area Training Dummy L1, L10, L25 and L50 (`entity_templates_debug_area_plaza.sql`).
- 1333 Debug Area Neutral Jaffa (`entity_templates_debug_area_npcs.sql`; its spawn is pinned NEUTRAL).

`registry/npc-completion.md` is not changed by this note: line 291 shows that template 72 Horden has no row.
