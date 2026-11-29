# NPC combat V1.1: evidence registry

Type: evidence registry. Audience: packet agents, the reviewer and the campaign owner. Last updated: 2026-11-28.
Companions: [README.md](README.md) (ledger and findings F1-F12), [work-packets.md](work-packets.md) (C6 row shape).
Rule: a seed row alone is never ORIGINAL. Client paths appear only as `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`.

## Evidence classes

These are the six V1 classes, unchanged ([V1 README § Evidence classifications](../npc-combat-reference/README.md)).

| Class | Meaning here |
|---|---|
| ORIGINAL CLIENT VERIFIED | Read from the owner's cooked client (UPK, pak, FEV) or SGW.exe RE, with the file and export cited |
| EARLIEST LEGACY DATA | The `db/resources` seeds (the Project Giza extraction) or the 2009 Python server, not checked against the client |
| CURRENT CIMMERIA IMPLEMENTATION | What the Rust server does today, cited by file and line |
| STRONGLY INFERRED | Indirect client evidence, such as a matching name pair, with no direct link |
| RECONSTRUCTED | Behaviour or data Cimmeria chose by judgement, cited by PR or decision |
| UNRESOLVED | Unknown; listed in the open list below with the packet that settles it |

An export read from a client package is ORIGINAL CLIENT VERIFIED for the asset's existence and content only. Pairing that asset with an ability is at best STRONGLY INFERRED.

## Horden (template 72)

Seed: `db/resources/Entities/Seed/entity_templates.sql:120` (body set `MOB_Horden.BS_MOB_Horden`, event set 570, ability set 361 (NX-17, D-NX2), loot table NULL, name_id NULL).

| Field | Value | Class | Source (file:line, package.export, or PR) | Packet |
|---|---|---|---|---|
| Template id | 72, template_name `Horden`, class `mob` | EARLIEST LEGACY DATA | `db/resources/Entities/Seed/entity_templates.sql:120` | NX-01 |
| Body set | `BS_MOB_Horden`, eye height 1.68 | ORIGINAL CLIENT VERIFIED (export exists); EARLIEST LEGACY DATA (scale) | `MOB_Horden.upk` BodySet `BS_MOB_Horden` (README F2); `db/resources/Visuals/Seed/body_sets.sql:25` | NX-01 |
| Skeletal mesh | SkeletalMesh `MOB_Horden` | ORIGINAL CLIENT VERIFIED | `MOB_Horden.upk` export table (README F2) | NX-01 |
| Materials and textures | MIC `Tol-Horden00_MI`; textures `Tol-Horden00_D`, `_N`, `_S`, `_TM` | ORIGINAL CLIENT VERIFIED | `MOB_Horden.upk` export table (README F2) | NX-01 |
| Sockets and bones | Seed sockets `{}`; bone names `b_Bubble*`, `b_Squish*`, `b_Mouth*`, `b_arm*` describe a blob creature | EARLIEST LEGACY DATA (sockets); ORIGINAL CLIENT VERIFIED (bone names) | `db/resources/Visuals/Seed/skeletal_meshes.sql:3887` (sockets `{}` and bone_names `{}`); `MOB_Horden.upk` name table (bone names, README F2) | NX-01 |
| AnimSet and AnimTree | None in the local package | ORIGINAL CLIENT VERIFIED (absence in the local build) | `MOB_Horden.upk` has 10 exports, no AnimSet or AnimTree (README F2) | NX-06 (other builds) |
| Animation: idle | None | ORIGINAL CLIENT VERIFIED (absence) | README F2 | NX-06 |
| Animation: walk | None | ORIGINAL CLIENT VERIFIED (absence) | README F2 | NX-06 |
| Animation: run | None | ORIGINAL CLIENT VERIFIED (absence) | README F2 | NX-06 |
| Animation: combat idle | None | ORIGINAL CLIENT VERIFIED (absence) | README F2 | NX-06 |
| Animation: transition | None | ORIGINAL CLIENT VERIFIED (absence) | README F2 | NX-06 |
| Animation: melee | None in the client build; the server bite (983) has no animation (G1) | ORIGINAL CLIENT VERIFIED (absence); RECONSTRUCTED (ability 983 Bite, D-NX2) | README F2, F4; `db/resources/Abilities/Seed/ability_sets_horden.sql` | NX-17 |
| Animation: ranged | None | ORIGINAL CLIENT VERIFIED (absence) | README F2 | NX-06 |
| Animation: hit | None | ORIGINAL CLIENT VERIFIED (absence) | README F2 | NX-06 |
| Animation: death | None | ORIGINAL CLIENT VERIFIED (absence) | README F2 | NX-06 |
| Animation: special | None | ORIGINAL CLIENT VERIFIED (absence) | README F2 | NX-06 |
| Particle systems | Not searched for Horden in this registry | UNRESOLVED | none yet | NX-06 |
| Audio | No audio bank; `Content\audio\mobs` holds only `mob_caDroneFlyer` and `mob_scav` | ORIGINAL CLIENT VERIFIED | QA tree listing (README F3) | NX-01 (gate G2) |
| Ability and effect ids | Cooked paks hold none (abilities, effects, Kismet, missions, items searched). Set 361 holds ability 983 Bite, effect 1092 (`MeleePhysicalDamage`), NVPs 488-489 (`HealthDamage` 15, `FocusDamage` 125) | EARLIEST LEGACY DATA (absence); RECONSTRUCTED (983, 1092 and NVPs from the effect text `-125F -15H`, D-NX2, D-NC2) | README F4; `db/resources/Entities/Seed/entity_templates.sql:120`; `db/resources/Abilities/Seed/ability_sets_horden.sql`; `db/resources/Effects/Seed/effect_nvps.sql` | NX-01 (D-NX2), NX-17 |
| Event-set and sequence ids | Event set 570 (seed link only); no Horden sequence; ability 983 itself carries event set 300 (sequence 346 with no NVPs, and sequence 2959 with sfx1 abil_hum/statecast/interupt); whether the client plays that sound or any animation for a Horden is UNRESOLVED | EARLIEST LEGACY DATA (seed link); UNRESOLVED (client playback) | `db/resources/Entities/Seed/entity_templates.sql:120`; `db/resources/Abilities/Seed/abilities.sql` (983); `db/resources/Events/Seed/event_sets_sequences.sql:1507,1509`; `db/resources/Events/Seed/sequences_nvp.sql:3647`; README F4 | NX-09, NX-17 |
| Collision and physics | No PhysicsAsset in the local package | ORIGINAL CLIENT VERIFIED (absence) | README F2 | NX-06 |
| Loot | `loot_table_id` NULL | EARLIEST LEGACY DATA | `db/resources/Entities/Seed/entity_templates.sql:120` | NX-01 |
| Respawn | Gallery spawn 13310 (respawn 20 s, aggression override 3); lineup spawn 14018 sets no `respawn_secs` | EARLIEST LEGACY DATA | `db/resources/Worlds/Seed/spawnlist_debug_area_npcs.sql:64`; `db/resources/Worlds/Seed/spawnlist_debug_area_lineup.sql:338`; runtime UNRESOLVED | NX-09 |
| Server path | Since NX-17 (owner decision D-NX2, 2026-11-28): set 361 gives template 72 `ExplicitSet` with 983 Bite only, RECONSTRUCTED and invisible (G1). Before NX-17 the set was NULL, so `RequireWeaponEvidence` resolved `Unresolved`, held fire and logged `combat_profile_unresolved` | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:93-127` (`resolve_npc_combat_profile`, empty set and no `WP-Human` firearm component gives `Unresolved`); log at `crates/cell-world/src/cell/combat/combat_profile/report.rs:42` (C1); D-NX2 | NX-09 |
| Runtime test result | NX-17 live-DB tests pass (set 361 pick, no 592 cast, gallery neutral); no live-client run yet | UNRESOLVED (live client) | see `## Runtime results` | NX-16, NX-17 |
| Lab result | Not yet run | UNRESOLVED | see `## Runtime results` | NX-31 |

Lineup template: 1558 (`db/resources/Entities/Seed/entity_templates_debug_area_lineup.sql:352`; event_set_id NULL, ability_set_id NULL, faction 1, display name "Horden #72 BS_MOB_Horden"), spawn 14018 (`db/resources/Worlds/Seed/spawnlist_debug_area_lineup.sql:338`).

## Straegis Titan (template 79)

Seed: `db/resources/Entities/Seed/entity_templates.sql:167` (body set `MOB_StraegisTitan.BS_MOB_StraegisTitan`, event set 570, ability set 360 (NX-13), loot table NULL on the template (spawn 14320 sets table 40), name_id 7135).

| Field | Value | Class | Source (file:line, package.export, or PR) | Packet |
|---|---|---|---|---|
| Template id | 79, template_name `Straegis Titan`, class `mob` | EARLIEST LEGACY DATA | `db/resources/Entities/Seed/entity_templates.sql:167` | NX-01 |
| Body set | `BS_MOB_StraegisTitan`, eye height 35.15 | ORIGINAL CLIENT VERIFIED (export exists); EARLIEST LEGACY DATA (scale) | `MOB_StraegisTitan.upk` BodySet, 2,547 B (README F5); `db/resources/Visuals/Seed/body_sets.sql:61` | NX-01 |
| Skeletal mesh | SkeletalMesh `Mesh_StraegisTitan`, one socket | ORIGINAL CLIENT VERIFIED (mesh and socket count); EARLIEST LEGACY DATA (seed socket `Loot`) | `MOB_StraegisTitan.upk` (README F5); `db/resources/Visuals/Seed/skeletal_meshes.sql:781` | NX-04 |
| Materials and textures | Not yet listed in this registry | UNRESOLVED | none yet | NX-04 |
| Sockets and bones | Socket `Loot` in the seed | EARLIEST LEGACY DATA | `db/resources/Visuals/Seed/skeletal_meshes.sql:781` | NX-04 |
| AnimSet and AnimTree | AnimSet `StraegisTitan_Anim` (12 AnimSequences, exports 17-28); AnimTree `MOB_StraegisTitan_Animtree` (BlendBySpeed, three AnimNodeSequence nodes Idle, Walking, Running) | ORIGINAL CLIENT VERIFIED (existence) | `MOB_StraegisTitan.upk` (README F5) | NX-04 |
| Animation: idle | `sIdle1` (out of combat); `DIdle1` (combat idle) | ORIGINAL CLIENT VERIFIED (existence); STRONGLY INFERRED (role); UNRESOLVED (whether the s/D split is the combat stance, README F11, D-NX6) | README F5, F11 | NX-04, NX-07 |
| Animation: walk | `sWalkF` | ORIGINAL CLIENT VERIFIED (existence); STRONGLY INFERRED (role) | README F5 | NX-04 |
| Animation: run | `sRunF` (out of combat); `DRunF` (in combat) | ORIGINAL CLIENT VERIFIED (existence); STRONGLY INFERRED (role); UNRESOLVED (whether the s/D split is the combat stance, README F11, D-NX6) | README F5, F11 | NX-04, NX-07 |
| Animation: combat idle | `DIdle1` | ORIGINAL CLIENT VERIFIED (existence); STRONGLY INFERRED (role); UNRESOLVED (whether the s/D split is the combat stance, README F11, D-NX6) | README F5, F11 | NX-04, NX-07 |
| Animation: transition | `DTransition` | ORIGINAL CLIENT VERIFIED (existence); STRONGLY INFERRED (role); UNRESOLVED (whether the s/D split is the combat stance, README F11, D-NX6) | README F5, F11 | NX-04, NX-07 |
| Animation: melee | `DMelee_FINAL` (exists only in the `D` set) | ORIGINAL CLIENT VERIFIED (existence); UNRESOLVED (meaning of `D`) | README F5, F11 | NX-07 |
| Animation: ranged | `DRAttack_FINAL` (exists only in the `D` set) | ORIGINAL CLIENT VERIFIED (existence); UNRESOLVED (meaning of `D`) | README F5, F11 | NX-07 |
| Animation: hit | `sHit` | ORIGINAL CLIENT VERIFIED (existence); STRONGLY INFERRED (role) | README F5 | NX-04 |
| Animation: death | Twelfth AnimSequence, not yet named | UNRESOLVED | README F5 | NX-04 |
| Animation: special | `CreateTasker`, `DentonateTasker_FINAL` (spelled that way in the asset) | ORIGINAL CLIENT VERIFIED (existence); UNRESOLVED (behaviour) | README F5 | NX-05 |
| Particle systems | 17 `Str-Titan*` systems: TitanBase, TitanCrackingLegs, TitanCreateTasker, TitanDeath, TitanDeathGround, TitanDeathHead, TitanDeathHeart, TitanDeathLegs, TitanDetonateTasker, TitanHeart, TitanHeartD, TitanHit, TitanIdle, TitanIdleD, TitanMelee, TitanRangedAttack, TitanTransition | ORIGINAL CLIENT VERIFIED (existence, `Straegis-VFX.upk`); STRONGLY INFERRED (pairing with roles) | README F6 | NX-05 |
| Audio | No audio bank; BodySounds appears only in the name table | ORIGINAL CLIENT VERIFIED (absence of bank); UNRESOLVED (sound content) | README F3, F5 | NX-04 (gate G2) |
| Ability and effect ids | Titan kit: abilities 3500-3503 (3500 melee, 3501 ranged, 3502 CreateTasker, 3503 detonate) and effects 9170-9174; no ability in the cooked data names the Titan | RECONSTRUCTED (D-NX3; the kit is judged, not cooked; G4) | README D-NX3, F7; kit-spec.md | NX-10 (D-NX3), NX-11 |
| Event-set and sequence ids | Titan kit event sets 1550-1554 and sequences 3030-3034; seed link 570 (event set of template 79) is EARLIEST LEGACY DATA and is not the kit | RECONSTRUCTED (cooked absence per README F7, G4) | `db/resources/Entities/Seed/entity_templates.sql:167`; README F7, F9; kit-spec.md | NX-12a |
| Phase (one-time switch at 50% health) | Titan switches once to its D kit at 50% max health | RECONSTRUCTED (D-NX6; kit-spec.md § 5) | README D-NX6; kit-spec.md § 5 | NX-14 |
| Tasker (3502 CreateTasker, 3503 detonate) | Cast plays `Str-TitanCreateTasker` and marks a ground point; detonation is a delayed area hit with `Str-TitanDetonateTasker`. No minion | RECONSTRUCTED (D-NX5; kit-spec.md § 6) | README D-NX5; kit-spec.md § 6 | NX-15a, NX-15b |
| Collision and physics | PhysicsAsset `Mesh_StraegisTitan_Physics` | ORIGINAL CLIENT VERIFIED (existence); UNRESOLVED (contents) | README F5 | NX-04 |
| Loot | Template `loot_table_id` NULL; spawn 14320 sets loot table 40 = item 2041 "Theme crystal from a Straegis Titan" (spawn 14320 only) | EARLIEST LEGACY DATA (template NULL); ORIGINAL CLIENT VERIFIED (item text); RECONSTRUCTED (the Titan-to-item link, D-NX8, README F7) | `db/resources/Entities/Seed/entity_templates.sql:167`; `db/resources/Worlds/Seed/spawnlist_debug_area_creatures.sql:13`; `db/resources/Loot/Seed/loot_debug_area_creatures.sql`; README F7 | NX-13 (D-NX8) |
| Respawn | Gallery spawn 13306 (respawn 20 s, aggression override 3); lineup spawn 14030 | EARLIEST LEGACY DATA | `db/resources/Worlds/Seed/spawnlist_debug_area_npcs.sql:59`; `db/resources/Worlds/Seed/spawnlist_debug_area_lineup.sql:363` | NX-09 |
| Server path | Since NX-13 (D-NX3): set 360 gives template 79 `ExplicitSet` with 3500-3503, RECONSTRUCTED. Before NX-13 the set was NULL, so `Unresolved`, holds fire, logged `combat_profile_unresolved`. | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:93-127` (`resolve_npc_combat_profile`, empty set and no `WP-Human` firearm component gives `Unresolved`); log at `crates/cell-world/src/cell/combat/combat_profile/report.rs:42` (C1); README F8 | NX-09, NX-13 |
| Idle bind pose | Whether the idle animates is not known | UNRESOLVED | README F8 | NX-07, NX-09 |
| Runtime test result | `live_db_titan_*` (kit, tasker, sequence, melee-vs-ranged): pass 2026-11-28 | CURRENT CIMMERIA IMPLEMENTATION (server behaviour only) | see `## Runtime results` | NX-16 |
| Lab result | Not yet run | UNRESOLVED | see `## Runtime results` | NX-30 |

Lineup template: 1570 (`db/resources/Entities/Seed/entity_templates_debug_area_lineup.sql:377`; event_set_id NULL, ability_set_id NULL, name_id 7135, faction 1, display name "Straegis Titan #79 BS_MOB_StraegisTitan"). Its spawn 14030 is cited in the Respawn row.

## Gates

| Gate | What blocks | Why it is external | Effect on "done" |
|---|---|---|---|
| G1 | Horden animation, AnimTree and physics | Absent from every local build (F1, F2). Recovery needs another historical SGW client build that the project does not hold. Never rehost client files. | Horden can be no more than a static, correctly textured mesh unless D-NX1 changes this |
| G2 | Horden and Titan sound | Neither creature has an FMOD bank (F3). Adding one would be a client patch. | Every sound row is UNRESOLVED |
| G3 | Sound verification in the lab | The lab has no audio device (V1 W4 results) | Sound rows stay NOT VERIFIED even where a bank exists |
| G4 | An original Titan combat kit | Never cooked in this build (F7) | The Titan kit is RECONSTRUCTED at best, and is labelled so everywhere |
| G5 | Every research packet | The client tree is not in git; packets read the owner's local copy | A packet without the tree returns `blocked - no client tree` |

## Open (UNRESOLVED)

| Item | Creature | Settled by | Note |
|---|---|---|---|
| Titan materials and textures | 79 | NX-04 | Not yet listed |
| Titan death animation (twelfth sequence) | 79 | NX-04 | Settled: `Death`, 329 frames, 10.97 s (NX-04, README F5); not in the AnimTree (NX-32d) |
| Meaning of the `s` and `D` stance sets | 79 | NX-07 | README F11, D-NX6 |
| Whether `sAnimOneShot` plays a Titan `D*` sequence | 79 | NX-07 | README F9 |
| Client display of an unseen NPC ability id | 79 (and any new id) | NX-08 | README F10, D-NX4 (amended by D-NX13). NX-32a (static): the combat log holds the line for an uncached id, STRONGLY INFERRED; NX-32b serves the entries. Lab A/B (L3-T, L3-B) still owed |
| Titan sound content | 79 | NX-04, gate G2 | README F3 |
| Horden particle systems | 72 | NX-06 | Not searched |
| Horden animation in other builds | 72 | NX-06, gate G1 | D-NX1 |
| Event-set 570 contents | 72, 79 | NX-09 | Seed link only |
| Whether the Titan idle animates (bind pose) | 79 | NX-07, NX-09 | README F8 |

## Runtime results

| Creature | Test name | Packet | Result |
|---|---|---|---|
| 72 Horden | `live_db_horden_picks_set_361`, `live_db_horden_bites_never_592`, `live_db_gallery_horden_stays_neutral` (live DB): pass 2026-11-28; revert of template 72 fails them | NX-17 | Server side PASS; animation UNRESOLVED (G1); sound UNRESOLVED (G2; event set 300 sfx1, see the event-set row) |
| 79 Straegis Titan | `live_db_titan_fights_with_its_own_kit`, `live_db_titan_melee_in_reach_ranged_outside`, `live_db_titan_holds_tasker_until_half_health`, `live_db_titan_sends_its_sequences` (live DB, `creatures/titan.rs`): pass 2026-11-28, 36 titan tests pass (2026-11-28, before the V1.2 merges); re-run 2026-11-28 after wave 3 fix pass 1: live-DB filter `debug_area_combat` runs 95 tests, all pass (titan and v1_regression included); reverting the kit, tasker, sequence and melee-vs-ranged tests each fails. Melee-vs-ranged uses 12 m, not 20 m, because 20 m is outside the 18 m default aggro radius; the tasker test restricts the Titan to 3502/3503 at 12 m and sets only current Health | NX-16 | Server side PASS; animation UNRESOLVED (G1); sound UNRESOLVED (G2) |
| 79 Straegis Titan (reach) | `live_db_titan_melee_reach_selects_and_holds_band` (live DB, `npc_ai/melee_reach_tests.rs`): row 79 gives 7.2 m, a template with no row keeps 3 m | NX-32c | Server side only; TEST ONLY / NOT TESTED LIVE; reach STRONGLY INFERRED; lab check owed (L3-T) |
| 79 Straegis Titan, 3510 Beacon (definitions) | `additions_cover_exactly_the_five_ids`, `seed_rows_match_the_additions` (`resources/tests/ability_additions.rs`) | NX-32b | Server side only; TEST ONLY / NOT TESTED LIVE until the A/B lab check (L3-T, L3-B) |
| 72 Horden (lab) | pending | NX-31 | UNRESOLVED |
| 79 Straegis Titan (lab) | pending | NX-30 | UNRESOLVED |