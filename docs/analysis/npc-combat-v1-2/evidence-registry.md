# NPC combat V1.2 evidence registry

Ledger: [README.md](README.md). Contract C5 (`work-packets.md`). NY-01 defines this file. NY-03 to NY-10 settle the UNRESOLVED client rows, NY-41 fills `## Runtime results` and NY-50 and NY-51 fill `## Lab results`. Seed rows are CURRENT CIMMERIA IMPLEMENTATION; they never prove the original.

## Evidence classes

These are the six V1 classes, unchanged: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED and UNRESOLVED.

- A seed row alone is never ORIGINAL. `db/resources` is Project Giza's reconstruction, not the original server DB.
- `deprecated/python/` is EARLIEST LEGACY DATA for server behaviour.
- An export read from a client package is ORIGINAL CLIENT VERIFIED for that asset's existence and content only. Pairing the asset with an ability is at best STRONGLY INFERRED.
- A presentation defect is fixed only on live-client evidence (D-NY11). A green server test is CURRENT CIMMERIA IMPLEMENTATION, not proof that the client draws anything.

## Shared hit pipeline

Findings F1, F1a, F1b and F1c in the README.

| Field | Value | Class | Source (file:line, package.export, or PR) | Packet |
|---|---|---|---|---|
| Target-side hit reaction asset (`_Target` KIS script or BodyComponent KismetData) | not decoded | UNRESOLVED | README F1b | NY-03 |
| Hit event sent to the target today | none; `send_hit_results` sends only `onEffectResults` and `onStatUpdate` | CURRENT CIMMERIA IMPLEMENTATION | `damage_apply/hit_wire.rs`; README F1 | NY-11 |
| Legacy result code to event | RC_HIT 2002, RC_CRITICAL 2003, RC_DOUBLE_CRITICAL 2004, RC_GLANCING 2005, RC_MISS 2006 | EARLIEST LEGACY DATA | `deprecated/python/cell/AbilityManager.py:255-262,445-474,879-893` | NY-11 |
| Target sets in `sequence_map` | 262, 289, 301, 803 | CURRENT CIMMERIA IMPLEMENTATION | `crates/entity/src/abilities/defs.rs:278`; README F1 | NY-11 |
| `onEffectResults` EffectID | effect_seq, legacy sent effect.id | CURRENT CIMMERIA IMPLEMENTATION vs EARLIEST LEGACY DATA | `hit_wire.rs:49`; README F1c | NY-03, NY-23 |
| Client hit reaction observed | none in any Cimmeria client | UNRESOLVED | `docs/analysis/npc-combat-reference/uat-checklist.md:77` | NY-03, NY-10 |
| Handler `0x00d07d40`, RC_* or client index | open | UNRESOLVED | README F1b (B-62, Q4) | NY-03 |

## NID Guard (template 24)
| Field | Value | Class | Source (file:line, package.export, or PR) | Packet |
|---|---|---|---|---|
| Template id and name | 24, `NID Guard` (template_name) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `db/resources/Entities/Seed/entity_templates.sql` | NY-01 |
| Body set | `BS_HumanMale.BS_HumanMale` | CURRENT CIMMERIA IMPLEMENTATION (seed) | `entity_templates.sql` | NY-01 |
| Weapon component | `WP-Human.WP_SMG_1A` | CURRENT CIMMERIA IMPLEMENTATION (seed); F2a | `entity_templates.sql`; `crates/wire/src/mercury/aoi/create.rs:426-451` | NY-05 |
| AnimSet | UNRESOLVED (the seed names no AnimSet; body set BS_HumanMale) | UNRESOLVED | `entity_templates.sql` | NY-10 |
| Idle, walk, run, combat idle, melee, hit, crit hit, death | UNRESOLVED | UNRESOLVED | none in README | NY-10 |
| Ranged (SMG burst) | `KIS-SA_Burst_Source` (seq 15) reads the Source weapon slot, then muzzle, tracer and recoil | ORIGINAL CLIENT VERIFIED (script) | README F2; `docs/reverse-engineering/findings/npc-attack-presentation.md:38-44` | NY-04 |
| Particle systems | UNRESOLVED (muzzle and tracer named by F2 only) | UNRESOLVED | README F2 | NY-04 |
| Audio events | UNRESOLVED | UNRESOLVED | none | NY-04 |
| Ability ids | 559 SMG burst (ability set 3) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `db/resources/Abilities/Seed/ability_set_abilities.sql` | NY-01 |
| Effect ids | 559 -> effect 5310 | CURRENT CIMMERIA IMPLEMENTATION (seed); original effect ids UNRESOLVED | `db/resources/Abilities/Seed/abilities.sql` | NY-04 |
| Entity event set | 570 | CURRENT CIMMERIA IMPLEMENTATION (seed) | `entity_templates.sql` | NY-01 |
| Ability event set | 15 (includes the charge sequences 2606, 2616, 2607; the server never sends them, README F2b) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `abilities.sql:5252`; `event_sets_sequences.sql:1273-1281`; README F2b | NY-22 |
| Sequence ids (set 570) | 2694-2700, 2701-2707, 1104 | CURRENT CIMMERIA IMPLEMENTATION (seed) | `db/resources/Events/Seed/event_sets_sequences.sql` | NY-22 |
| Name id and client text | name_id 7417; text 7417 'NID Guard' | CURRENT CIMMERIA IMPLEMENTATION (seed); original text UNRESOLVED | `entity_templates.sql`; `texts.sql:53900` | NY-07 |
| Server path | spawn 14300 (respawn 20) into the NPC AI service | CURRENT CIMMERIA IMPLEMENTATION | `db/resources/Worlds/Seed/spawnlist_debug_area_reference.sql` | NY-01 |
| Runtime test | `debug_area_combat/reference/nid.rs` | CURRENT CIMMERIA IMPLEMENTATION | repo | NY-41 |
| Lab result | UNRESOLVED | UNRESOLVED | none | NY-50 |

## Prisoner retrieval unit (template 4)
| Field | Value | Class | Source (file:line, package.export, or PR) | Packet |
|---|---|---|---|---|
| Template id and name | 4, `Prisoner retrieval unit` (template_name) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `entity_templates.sql` | NY-01 |
| Body set | `MOB_CA_DroneTank.BS_MOB_DroneFlyer`; component `MOB_CA_DroneTank.MOB_DroneFlyer00` | CURRENT CIMMERIA IMPLEMENTATION (seed) | `entity_templates.sql` | NY-01 |
| Weapon component | none; FX live in the body KD `Mul_CA-DroneFlyerEnergyShock` (key `EnergyShock`) | ORIGINAL CLIENT VERIFIED (renders); README F2e | `docs/reverse-engineering/findings/npc-attack-presentation.md` | NY-04 |
| AnimSet and animation roles | UNRESOLVED | UNRESOLVED | none | NY-10 |
| Ranged (Energy Shock) | sequence 1866 with `beamWeapon=EnergyShock` | ORIGINAL CLIENT VERIFIED (renders) | README F2e; `db/resources/Events/Seed/sequences.sql:1269` | NY-04 |
| Particle systems and audio events | UNRESOLVED | UNRESOLVED | none | NY-04 |
| Ability ids | 221 Energy Shock (ability set 2) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `ability_set_abilities.sql` | NY-01 |
| Effect ids | 221 -> effect 264 | CURRENT CIMMERIA IMPLEMENTATION (seed); original effect ids UNRESOLVED | `db/resources/Abilities/Seed/abilities.sql` | NY-04 |
| Ability event set | 802 (sequences 1866 and 2894) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `abilities.sql:5078`; `event_sets_sequences.sql` | NY-22 |
| Entity event set | 570 | CURRENT CIMMERIA IMPLEMENTATION (seed) | `entity_templates.sql` | NY-01 |
| Sequence ids (set 570) | as NID | CURRENT CIMMERIA IMPLEMENTATION (seed) | `event_sets_sequences.sql` | NY-22 |
| Name id and client text | name_id 7599 (empty text); candidate 6968 'Prisoner Retrieval Unit' | UNRESOLVED | README F4; `texts.sql:52984` | NY-07 |
| Server path | spawn 14301 (respawn 20) | CURRENT CIMMERIA IMPLEMENTATION | `spawnlist_debug_area_reference.sql` | NY-01 |
| Runtime test | `debug_area_combat/reference/pru.rs` | CURRENT CIMMERIA IMPLEMENTATION | repo | NY-41 |
| Lab result | UNRESOLVED | UNRESOLVED | none | NY-50 |

## ScavDog (template 76)
| Field | Value | Class | Source (file:line, package.export, or PR) | Packet |
|---|---|---|---|---|
| Template id and name | 76, `ScavDog` (template_name) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `entity_templates.sql` | NY-01 |
| Body set | `MOB_ScavDog.BS_MOB_ScavDog`; component `MOB_ScavDog.MOB_ScavDog_00` | ORIGINAL CLIENT VERIFIED (export); seed CURRENT | `scavdog-combat-assets.md` section 1 | NY-06 |
| Weapon component | none; BodySockets count 0 | ORIGINAL CLIENT VERIFIED | `scavdog-combat-assets.md` section 1 | NY-06 |
| AnimSet | `ScavDog_Anim` (export 23 of `MOB_ScavDog.upk`) | ORIGINAL CLIENT VERIFIED | `scavdog-combat-assets.md` section 1 | NY-06 |
| Idle | `Idle1` 1.500 s, `Idle2` 1.700 s | ORIGINAL CLIENT VERIFIED | `scavdog-combat-assets.md` section 2 | NY-06 |
| Walk, run | `Walk` 1.067 s, `run` 0.667 s | ORIGINAL CLIENT VERIFIED | `scavdog-combat-assets.md` section 2 | NY-06 |
| Combat idle | none (`BodyStances[0].Combat = 0`) | ORIGINAL CLIENT VERIFIED | `scavdog-combat-assets.md` section 2 | NY-06 |
| Melee (attack) | `sAttack1` 1.133 s, the only attack sequence | ORIGINAL CLIENT VERIFIED | `scavdog-combat-assets.md` section 2 | NY-06 |
| Ranged | none | ORIGINAL CLIENT VERIFIED | `scavdog-combat-assets.md` section 2 | NY-06 |
| Hit, crit hit | `sHit` 0.9 s; KD `MOB-Hit`, `MOB-HitCrit` | ORIGINAL CLIENT VERIFIED | `scavdog-combat-assets.md` sections 2-3 | NY-06 |
| Death | `sDeath1` 1.700 s, pose `sDeath1Pose` | ORIGINAL CLIENT VERIFIED | `scavdog-combat-assets.md` section 2 | NY-06 |
| Particle systems | `VFX-ScavDog.VFX-Attack` (unreferenced) | ORIGINAL CLIENT VERIFIED (exists); pairing STRONGLY INFERRED | README F3 | NY-06 |
| Audio events | `mob_scav` `characters/attack` (5 variants), `characters/hit` | ORIGINAL CLIENT VERIFIED (exists); path form STRONGLY INFERRED | README F3, F3b | NY-06 |
| Ability ids | 1433 Mob Strike (ability set 6) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `ability_set_abilities.sql` | NY-01 |
| Effect ids | 1433 -> effect 1717 | CURRENT CIMMERIA IMPLEMENTATION (seed); original effect ids UNRESOLVED | `db/resources/Abilities/Seed/abilities.sql` | NY-06 |
| Ability event set | 1433 -> set 300 (seed, `abilities.sql:2047`); none in cooked data; set 300 contents (`Melee_Source` 346, `Effect_Source` 2959) | CURRENT CIMMERIA IMPLEMENTATION (seed link); set contents RECONSTRUCTED | README F3a | NY-06, NY-24 |
| Entity event set and sequences | 570 (sequences as NID) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `event_sets_sequences.sql` | NY-22 |
| Name id and client text | none; no name, no name_id | CURRENT CIMMERIA IMPLEMENTATION | README F4; `entity_templates.sql` | NY-07 |
| Server path | spawn 14302 (respawn 20) | CURRENT CIMMERIA IMPLEMENTATION | `spawnlist_debug_area_reference.sql` | NY-01 |
| Runtime test | `debug_area_combat/reference/scavdog.rs` | CURRENT CIMMERIA IMPLEMENTATION | repo | NY-41 |
| Lab result | UNRESOLVED | UNRESOLVED | none | NY-51 |

## Praxis Jaffa Guard (template 1380)
| Field | Value | Class | Source (file:line, package.export, or PR) | Packet |
|---|---|---|---|---|
| Template id and name | 1380, `DebugArea Ref Praxis Jaffa Guard` (copy of 1371) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `entity_templates_debug_area_reference.sql` | NY-01 |
| Body set | `BS_JaffaMale.BS_JaffaMale` | CURRENT CIMMERIA IMPLEMENTATION (seed) | same | NY-01 |
| Weapon component | `WP-Jaffa.WP_Staff_Plasma_4A` | CURRENT CIMMERIA IMPLEMENTATION (seed); README F2d | `entity_templates.sql:324` | NY-05 |
| AnimSet and animation roles | UNRESOLVED (melee and ranged roles not decoded) | UNRESOLVED | none | NY-10 |
| Melee | `Melee_Source`, keys `Melee1` and `Melee2` from the staff KD; renders | ORIGINAL CLIENT VERIFIED (renders, Lomiada); README F2d | `npc-attack-presentation.md` section 4 | NY-04 |
| Ranged (Sing, 584) | does not render | ORIGINAL CLIENT VERIFIED (negative); README F2d | README F2d | NY-04 |
| Particle systems and audio events | UNRESOLVED | UNRESOLVED | none | NY-04 |
| Ability ids | 584 staff ranged, 710 Staff Melee AA (ability set 4) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `ability_set_abilities.sql` | NY-01 |
| Effect ids | 584 -> effect 646; 710 -> effect 736 | CURRENT CIMMERIA IMPLEMENTATION (seed); original effect ids UNRESOLVED | `db/resources/Abilities/Seed/abilities.sql` | NY-04 |
| Ability event set | 584 -> set 3 (sequences 3, 2182, 2617, 2618, 2619, 2969); 710 -> set 300 (sequences 346, 2959) | CURRENT CIMMERIA IMPLEMENTATION (seed); the set 300 link is RECONSTRUCTED (PR #822 Tier 3) | `abilities.sql:1452,5119`; `ability_set_abilities.sql:42-45` | NY-22 |
| Entity event set and sequences | 570 (sequences as NID) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `event_sets_sequences.sql` | NY-22 |
| Name id and client text | name_id 8917; text 8917 'Praxis Jaffa Guard' (world 160) | UNRESOLVED (original intent) | README F5; `texts.sql` | NY-08 |
| Server path | spawn 14303 (respawn 20) | CURRENT CIMMERIA IMPLEMENTATION | `spawnlist_debug_area_reference.sql` | NY-01 |
| Runtime test | `debug_area_combat/reference/jaffa.rs` | CURRENT CIMMERIA IMPLEMENTATION | repo | NY-41 |
| Lab result | UNRESOLVED | UNRESOLVED | none | NY-51 |

## Praxis Jaffa Lieutenant (template 1381)
| Field | Value | Class | Source (file:line, package.export, or PR) | Packet |
|---|---|---|---|---|
| Template id and name | 1381, `DebugArea Ref Praxis Jaffa Lieutenant` (copy of 1371) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `entity_templates_debug_area_reference.sql` | NY-01 |
| Body set and weapon | as 1380 (`BS_JaffaMale`, `WP-Jaffa.WP_Staff_Plasma_4A`) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `entity_templates_debug_area_reference.sql` | NY-05 |
| Torso | same torso as the Guard (1381 is cut from 1371, which wears the Guard torso) | CURRENT CIMMERIA IMPLEMENTATION (seed); UNRESOLVED (original intent) | README F5 | NY-08 |
| AnimSet and animation roles | as 1380 | UNRESOLVED | none | NY-10 |
| Melee, ranged | as 1380 (710 Staff Melee AA, 584 Sing) | UNRESOLVED | README F2d | NY-04 |
| Particle systems and audio events | UNRESOLVED | UNRESOLVED | none | NY-04 |
| Ability ids | 584, 710 (ability set 4) | CURRENT CIMMERIA IMPLEMENTATION (seed) | `ability_set_abilities.sql` | NY-01 |
| Effect ids | as 1380 (584 -> 646, 710 -> 736) | CURRENT CIMMERIA IMPLEMENTATION (seed) | abilities.sql | NY-04 |
| Ability event set | as 1380 | CURRENT CIMMERIA IMPLEMENTATION (seed) | as 1380 | NY-22 |
| Entity event set and sequences | 570 | CURRENT CIMMERIA IMPLEMENTATION (seed) | `event_sets_sequences.sql` | NY-22 |
| Name id and client text | name_id 8918; text 8918 'Praxis Jaffa Lieutenant' (world 159) | UNRESOLVED (original intent) | README F5 | NY-08 |
| Server path | spawn 14304 (respawn 20) | CURRENT CIMMERIA IMPLEMENTATION | `spawnlist_debug_area_reference.sql` | NY-01 |
| Runtime test | `debug_area_combat/reference/jaffa.rs` | CURRENT CIMMERIA IMPLEMENTATION | repo | NY-41 |
| Lab result | UNRESOLVED | UNRESOLVED | none | NY-51 |

## Open (UNRESOLVED)

- Hit reaction asset, KD key mapping and the 0x00d07d40 handler (NY-03).
- Hit event sent on the target (NY-11 sends it, NY-03 names the 2008 meaning).
- Animation roles and AnimSets for templates 24, 4, 1380 and 1381 (NY-10, lab).
- Name text for template 4 (NY-07) and the nameless ScavDog (NY-07).
- Guard vs Lieutenant original intent (NY-08).
- Per-caster presentation for 1433 and the ScavDog audio pairing (NY-06, NY-24).
- Weapon-source Kismet decode for 559 and 584 (NY-04, NY-05).

## Runtime results

| Creature | Test | Packet | Result |
|---|---|---|---|
| NID Guard (24) | `reference/nid.rs`; pinned in `corrective/regression.rs` | NY-41 | PASS: nextest debug_area_combat 109 and npc_ai 388 pass; v1_z12_spawns_hold pass (spawn tag, template, respawn 20 s, aggression, loot table 2); live_db_v1_z12_contract_holds pass (name 7417) |
| Prisoner retrieval unit (4) | `reference/pru.rs`; pinned in `corrective/regression.rs` | NY-41 | PASS: live_db_v1_z12_contract_holds pass (name 6968); reverting to 7599 fails |
| ScavDog (76) | `reference/scavdog.rs`; pinned in `corrective/regression.rs` | NY-41 | PASS: live_db_v1_z12_contract_holds pass (presentation 76/1433 to 1600); dropping the row fails |
| Praxis Jaffa Guard (1380) | `reference/jaffa.rs`; pinned in `corrective/regression.rs` | NY-41 | PASS: live_db_v1_z12_contract_holds pass (name 8917) |
| Praxis Jaffa Lieutenant (1381) | `reference/jaffa.rs`; pinned in `corrective/regression.rs` | NY-41 | PASS: live_db_v1_z12_contract_holds pass (name 8918, NY-34 torso); the old torso fails |

Measured at integration head 346958789. NY-41 sweep (2026-11-28): nextest debug_area_combat (109 passed), v1_z12_spawns_hold (new, in debug_area_combat, counted in the 109); npc_ai in cimmeria-cell (388), npc_ai in cimmeria-cell-combat (176), damage_apply (`-p cimmeria-cell-combat damage_apply`, 108 passed), use_ability (`-p cimmeria-cell-combat use_ability`, 300 passed), sequence in cimmeria-resources (16); all green. Live-DB on a reloaded per-worktree test DB: live_db_debug_area 44, live_db_reference 10, live_db_seed_sequences 1, live_db_z12_ranged_fx 1, live_db_tactical_range 3, live_db_scavdog 2, every_override_matches_its_seeded_sequence_row 1, live_db_v1_z12_contract_holds 1; all pass (live_db_scavdog and live_db_v1_z12_contract_holds re-measured at this head; no earlier recorded result). Revert proofs: presentation row removed (re-run at this head: live_db_v1_z12_contract_holds fails at regression.rs:87, seed restored byte-exact); template 4 name 7599 and old torso on 1381 (NY-41 branch, not re-run at this head).

NR-12 and NR-14 re-check (NY-41): firearm humans (559) carry the NY-22a `getAmmoType=false` NVP on every NPC cast (`live_db_z12_ranged_fx_npc_casts_carry_get_ammo_type`). AMBRat (983 on set 300) has no `npc_ability_presentation` row (the table holds only 76/1433), so its attack presentation stays UNRESOLVED until NR-27 (D-NY2, D-NY4).

## Lab results

| Creature | Step | Packet | Result |
|---|---|---|---|
| NID Guard (24) | ranged and hit | NY-50 | NOT VERIFIED |
| Prisoner retrieval unit (4) | ranged FX | NY-50 | NOT VERIFIED |
| ScavDog (76) | attack and hit | NY-51 | NOT VERIFIED |
| Praxis Jaffa Guard (1380) and Lieutenant (1381) | melee, ranged, names | NY-51 | NOT VERIFIED |