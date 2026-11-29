# NPC combat V2: evidence registry

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md). Batches: [work-packets-batches.md](work-packets-batches.md).
This registry is the C6 evidence file for V2. NR-02 wrote the skeleton: one table per family (B1-B8) and one per named creature, in the C6 form `Field | Value | Class | Source | Packet`. Each packet fills its own table; NR-10 and the batch packets add rows.

Seed rows are `db/resources/` (Project Giza's approximation, so EARLIEST LEGACY DATA). Code rows cite `crates/`. A seed cite names the file and the template ids in brackets, with no line number, because each packet's C5 comment lines move the rows below them; find a row with `Select-String <file> -Pattern 'VALUES \(<id>,'`. Code line numbers are as of the NR-02 base (`8fbb9ed9e`).

Counts come from a raw parse of every `INSERT INTO entity_templates` and `INSERT INTO spawnlist` row, with no mob or interactive filter. NR-01 applies the filter and reconciles the counts with the lab's 21 + 266. The parse reads the multi-row INSERT in `entity_templates_tollana.sql` (420, 421); template 420 is a B7 human body.

## Classes

Every row names one of these six classes (README, Purpose). A split row names each class against the part it covers.

| Class | Meaning here |
|---|---|
| ORIGINAL CLIENT VERIFIED | Read from the owner's cooked client (UPK, pak, FEV) or SGW.exe RE, with the file and export cited |
| EARLIEST LEGACY DATA | The `db/resources` seeds (the Project Giza extraction) or the 2009 Python server, not checked against the client |
| CURRENT CIMMERIA IMPLEMENTATION | What the Rust server does today, cited by file and line |
| STRONGLY INFERRED | Indirect client evidence, such as a matching body family plus a generic set, with no direct link |
| RECONSTRUCTED | Behaviour or data Cimmeria chose by judgement, such as a damage payload taken from the ability text |
| UNRESOLVED | Unknown; listed in the open list at the end of this file, with the packet that settles it |

Client rows are UNRESOLVED until their packet (NR-04..08) cites the cooked client export or the audio bank itself. README R5 and R6 report export reads from an earlier pass; those reads are the packets' starting points, not closed rows.

## B1 firearm humans

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Templates (world and lineup) | 30 NULL-set templates with a whitelist firearm component spawn 40 rows in the raw parse, including armoury, vendor and friendly rows NR-01 filters out. README R1 counts 31 whitelist templates (21 spawned); NR-01 reconciles. Examples: 10 `Col Marsh (pet)`, 174 `Castle_OpCoreSoldier`, lineup 1411 `Cellblock Guard` and 1412 `NID Guard` | EARLIEST LEGACY DATA | `db/resources/Entities/Seed/entity_templates.sql` (10, 174); `entity_templates_debug_area_lineup.sql` (1411, 1412) | NR-02 (count NR-01) |
| Body set | `BS_HumanMale` or `BS_HumanFemale`, per template (for example `BS_HumanMale` at `entity_templates.sql` (174)) | EARLIEST LEGACY DATA | `entity_templates.sql` (174) | NR-02 |
| Weapon component | `WP-Human.WP_SMG_1A` or `WP-Human.WP_Pistol_1A`; the prefix is in the firearm whitelist | EARLIEST LEGACY DATA (seed); CURRENT CIMMERIA IMPLEMENTATION (whitelist) | `entity_templates_debug_area_lineup.sql` (1411); `crates/cell-world/src/cell/combat/combat_profile/mod.rs:41-48` | NR-04 (client export) |
| AnimSet | Not read; the weapon AnimSet is the export NR-04 cites | UNRESOLVED | (client) | NR-04 |
| Attack animation | Not read; KeyName of the `KIS-SA_*` slot is open (V1 registry, NID row) | UNRESOLVED | (client) | NR-04 |
| Particle systems | Not read | UNRESOLVED | (client) | NR-04 |
| Audio | Not read; no bank for humans (gate A2) | UNRESOLVED | (client) | NR-04 |
| Ability set and abilities | Set 3 `NID guard (SMG) ability set` holds 559 `Automatic Weapon Auto Attack`. Set 366 (559 + 595) is assigned to 9 B1 templates and 4 lineup rows by NR-12 (row below and the open-list row); the other weapon-class sets 365-372 (C2) are not yet assigned | EARLIEST LEGACY DATA | `db/resources/Abilities/Seed/ability_sets.sql` (3); `abilities.sql` (559) | NR-04 |
| Effect | 559 runs effect 5310 on the NID path (10H/100F), RECONSTRUCTED under V1 NC-25 | RECONSTRUCTED | `db/resources/Effects/Seed/effects.sql` (5310) | NR-11 |
| Event set | Template event set 570 on world templates; ability event set 15; effect event set 289 (NID path). KeyNames are open | EARLIEST LEGACY DATA; UNRESOLVED (KeyNames) | `db/resources/Events/Seed/event_sets.sql` (570, 15, 289) | NR-04 |
| Telemetry before | 592 Pistol Shot on the 21 placeholder rows (V1 lab session) | CURRENT CIMMERIA IMPLEMENTATION | README Purpose; `../npc-combat-reference/w4-lab-results.md` § NC-44 | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | Written (NR-12): `roster/firearms.rs` tests `firearms_templates_carry_their_set` (19 rows: 13 on 366, four lineup mirrors on set 3, 1411 and 1450 on set 1), `live_db_firearm_human_probe_fights_with_366` (174 probe) and `live_db_b1_world_templates_stay_friendly` (9 world rows), plus the NR-11 guard `debug_area_lineup_live_db_sets_mirror_the_source` on the lineup rows; live `firearm` 13 passed and `debug_area_lineup` passed | PASS (runtime; lab not driven) | `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/` | NR-12 |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## B2 Jaffa with a staff or zat component

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Templates (world and lineup) | 11 templates carry the staff in the raw parse; ten have set 4 since NR-21 (see the `Ability set assigned (NR-21)` row) and 63861 stays NULL as Omega ambient (UO-14, NR-21 ruling), with `WP-Jaffa.WP_Staff_Plasma_4A` spawn in the raw parse: 34 `SGC Jaffa`, 35 `SGC Ba'al Jaffa`, 1406 `Ra's Jaffa`, lineup 1453, 1488-1492 and 1494, and 63861 `Free Jaffa Warrior`. No NULL-set spawned template carries a zat component, so the zat set 1414 has no seed user yet | EARLIEST LEGACY DATA | `entity_templates.sql` (34, 35); `entity_templates_debug_area_lords.sql` (1406); `entity_templates_debug_area_lineup.sql` (1453, 1488, 1489, 1490, 1491, 1492, 1494); `entity_templates_union_omega.sql` (63861) | NR-02 (count NR-01) |
| Body set | `BS_JaffaMale` (`BS_JM_Base_Hands00_00` family) | EARLIEST LEGACY DATA | `entity_templates.sql` (34) | NR-02 |
| Weapon component | `WP-Jaffa.WP_Staff_Plasma_4A`; zat and `WP-Jaffa.*` other parts: none found on NULL-set spawned templates | EARLIEST LEGACY DATA | as above | NR-04 (client export) |
| AnimSet | Not read | UNRESOLVED | (client) | NR-04 |
| Attack animation | Not read | UNRESOLVED | (client) | NR-04 |
| Particle systems | Not read | UNRESOLVED | (client) | NR-04 |
| Audio | Not read; gate A2 | UNRESOLVED | (client) | NR-04 |
| Ability set and abilities | Set 4 `Jaffa staff ability set` with 584 `Staff Auto Attack` and 710 `Staff Melee AA`. Zat 1414 and 1415 exist with no seed user | EARLIEST LEGACY DATA | `db/resources/Abilities/Seed/ability_sets.sql` (4); `abilities.sql` (584, 710, 1414, 1415) | NR-04 |
| Effect | 584 Staff Auto Attack runs effect 646 `Staff Auto Attack Damage` (`RangedPhysicalDamage`, -250F/-25H); 710 Staff Melee AA runs effect 736 `Strike Damage` (`MeleePhysicalDamage`, -100F/-10H, damage payload RECONSTRUCTED under V1 NC-12) | EARLIEST LEGACY DATA | `db/resources/Effects/Seed/effects.sql` (646, 736); `abilities.sql` (584, 710) | NR-21 |
| Event set | Ability 584 event set 3, ability 710 event set 300; effect 646 event set 262, effect 736 event set 301. KeyNames are open | EARLIEST LEGACY DATA; UNRESOLVED (KeyNames) | same seed rows | NR-21 |
| Ability set assigned (NR-21) | Set 4 on the three world rows named in the Templates row above (34, 35, 1406) and on lineup 1453, 1488-1492, 1494, each lineup mirroring its source (34, 200, 202, 203, 206, 221, 1371). Set 4 is the staff pair, so the staff's ability pairing is STRONGLY INFERRED from the component; the rows carry the C5 comment | STRONGLY INFERRED | `entity_templates.sql` (34, 35); `entity_templates_debug_area_lords.sql` (1406); `entity_templates_debug_area_lineup.sql` (1453, 1488, 1489, 1490, 1491, 1492, 1494); `roster/jaffa.rs` | NR-21 |
| Telemetry before | Holds fire today: the staff component is not a firearm prefix, so the template resolves Unresolved and gets no 592 | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:41-49`, `:106-121` | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | Written (NR-21): `roster/jaffa.rs` tests `jaffa_templates_carry_their_set` (10 rows, all set 4: 34, 35, 1406, lineup 1453, 1488-1492 and 1494) and `live_db_sgc_jaffa_fights_with_set_4` (template 34 at 8 m knows exactly 584 and 710, never 592, and damages the player), plus the NR-11 guard `debug_area_lineup_live_db_sets_mirror_the_source` on the lineup rows; re-run after the 63861 ruling: no-DB `roster` 27 passed, live `debug_area_combat` 109 passed, `live_db_omega_ambient_templates_are_inert` passed; reverting the template 34 row fails both new tests (2 failed, 78 passed) | PASS (runtime; lab not driven) | `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/` | NR-21 |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## B3 Mechanical

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Templates (world and lineup) | World: 69 `Malfunctioning Drone`, 70 `BattleWalker`, 81 `Ancient Drone`. Lineup: 1563, 1564, 1565, 1566 and 1569. Template 69 has no world spawn row in the raw parse; its only spawn is lineup 1565 | EARLIEST LEGACY DATA | `db/resources/Entities/Seed/entity_templates.sql` (69, 70, 81); `entity_templates_debug_area_lineup.sql` (1563, 1564, 1565, 1566, 1569) | NR-02 (spawn gap NR-01) |
| Name id (K26) | Templates 70, 1563 and 1569 have name_id NULL, so the K26 blank attacker name applies (README R10; NX-08 finds the cause) | CURRENT CIMMERIA IMPLEMENTATION | `entity_templates.sql` (70); `entity_templates_debug_area_lineup.sql` (1563, 1569) | NR-02 |
| Body set | `MOB_Goauld_Drone.MOB_Goauld_Drone`, `MOB_BattleWalker.BS_MOB_BattleWalker`, `MOB_AncientDrone.MOB_AncientDrone_BS`, `MOB_CA_DroneTank.BS_MOB_DroneTank`, `MOB_CA_DroneTank.BS_MOB_DroneFlyer` (lineup 1564) | EARLIEST LEGACY DATA | `entity_templates.sql` (69, 70, 81); `entity_templates_debug_area_lineup.sql` (1563, 1564, 1565, 1566, 1569) | NR-02 |
| Weapon component | None; the components are `MOB_*` parts | EARLIEST LEGACY DATA | as above | NR-02 |
| AnimSet | README R5 names `CA_DroneTank` as shipping one; the others are not read | UNRESOLVED | (client) | NR-06 |
| Attack animation | Not read | UNRESOLVED | (client) | NR-06 |
| Particle systems | Not read | UNRESOLVED | (client) | NR-06 |
| Audio | Bank `mob_caDroneFlyer` (README R6, `Content\audio\mobs`), the one bank gate A2 allows; playback is gate A3 | UNRESOLVED | (client) | NR-06 |
| Ability set and abilities | Drone family: 1174 `Drone Shot` (`abilities.sql` (1174)), 1186 `Drone Strike` (`abilities.sql` (1186)), 1216 `Drone Ranged AA` (`abilities.sql` (1216)), 1209 `Drone Melee AA` (`abilities.sql` (1209)), 3283 `MS021_081010_DroneShot` (`abilities.sql` (3283)). Sets assigned by NR-13 (STRONGLY INFERRED, D-NR6): 373 = {1216}, 374 = {1209, 1216}, 375 = {1186, 1216}; C2 reserves 373-379 | EARLIEST LEGACY DATA; NR-13 set rows | `db/resources/Abilities/Seed/abilities.sql`; `entity_templates.sql` and `entity_templates_debug_area_lineup.sql` (NR-13 comments) | NR-06, NR-13 |
| Effect | 1216 is effect 1381, 1209 is effect 1378, 1186 is effect 1350 (`effect_nvps_npc_v2.sql`, NR-11); the drone effects carry their damage NVPs there | STRONGLY INFERRED | `db/resources/Effects/Seed/effect_nvps_npc_v2.sql` | NR-13 |
| Event set | Template event set 570 on the world templates | EARLIEST LEGACY DATA | `entity_templates.sql` (70) | NR-02 |
| Telemetry before | Holds fire today: no firearm component, so the template resolves Unresolved and gets no 592 | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:41-49`, `:106-121` | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | `roster/mechanical.rs`: no-DB seven-pair set test and three live-DB fights (375, 374, 373 by probe); status in the NR-13 report | STRONGLY INFERRED | `roster/mechanical.rs` | NR-13 |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## B6 Goa'uld

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Templates (world and lineup) | NULL-set spawned Goa'uld bodies: 17 male and 9 female, raw, without a WP component. Ribbon-armed: 1404 `Morrigan` (world), 1535 `Haughty Goa'uld`, 1536 `Ashrak Assassin`, 1545 `Morrigan` (lineup). NR-32a sets 1404 and 1545 to set 4; NR-32b sets 1535 and 1536 to set 4, and 210 and 211 move from set 5 to set 4 (set 5 stays seeded, unused; the Harset reach guard now probes it with a synthetic clone) | EARLIEST LEGACY DATA | `entity_templates.sql` (210, 211); `entity_templates_debug_area_lords.sql` (1404); `entity_templates_debug_area_lineup.sql` (1535, 1536, 1545) | NR-02 (count NR-07), NR-32a, NR-32b |
| Body set | `BS_GoauldMale` or `BS_GoauldFemale`, with `AR_G_Praxis` parts on the ribbon rows | EARLIEST LEGACY DATA | `entity_templates_debug_area_lineup.sql` (1535) | NR-02 |
| Weapon component | `WP-Goauld.WP_Ribbon_Elec_1A` on the four ribbon rows; none on the others | EARLIEST LEGACY DATA | as above | NR-07 (client export) |
| AnimSet | Not read | UNRESOLVED | (client) | NR-07 |
| Attack animation | Not read | UNRESOLVED | (client) | NR-07 |
| Particle systems | Not read | UNRESOLVED | (client) | NR-07 |
| Audio | Not read; gate A2 | UNRESOLVED | (client) | NR-07 |
| Ability set and abilities | Ribbon: 712 `Ribbon Device Auto Attack` (`abilities.sql` (712)) and 711 `Ribbon Device Melee AA` (`abilities.sql` (711)) stay unused. NR-32a arms 1404 and lineup 1545 with set 4 = {584 Staff Auto Attack, 710 Staff Melee AA} (D-NR7, `entity_templates_debug_area_lords.sql`, `entity_templates_debug_area_lineup.sql`). TEST ONLY / NOT TESTED LIVE | EARLIEST LEGACY DATA | `db/resources/Abilities/Seed/abilities.sql` | NR-07, NR-32a |
| Effect | 584 Staff Auto Attack runs effect 646 `Staff Auto Attack Damage` (`RangedPhysicalDamage`, -250F/-25H); 710 Staff Melee AA runs effect 736 `Strike Damage` (`MeleePhysicalDamage`, -100F/-10H, damage payload RECONSTRUCTED under V1 NC-12); reused unchanged by NR-32a, never edited | EARLIEST LEGACY DATA | `db/resources/Effects/Seed/effects.sql` (646, 736); `abilities.sql` (584, 710) | NR-21, NR-32a |
| Event set | Ability 584 event set 3, ability 710 event set 300; effect 646 event set 262, effect 736 event set 301; template event set 570 on 1404. KeyNames are open | EARLIEST LEGACY DATA; UNRESOLVED (KeyNames) | same seed rows; `entity_templates_debug_area_lords.sql` row 1404 | NR-21, NR-32a |
| Telemetry before | Holds fire today: no firearm component, so the template resolves Unresolved and gets no 592 | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:41-49`, `:106-121` | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | `roster/goauld.rs` `goauld_lord_carries_set_4` (no DB) and `live_db_morrigan_probe_fights_with_set_4` (sentinel `0x7000_0348`, NPC `340_320`, 8 m). Template 1404 is faction 1 (batch-spec S8), so the world Morrigan stays passive; the fight is proven through a faction-10 probe clone of template 4 only. TEST ONLY / NOT TESTED LIVE | CURRENT CIMMERIA IMPLEMENTATION | `roster/goauld.rs` | NR-32a |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## B7 Unarmed hostile humans and Jaffa

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Templates (world and lineup) | NULL-set spawned Jaffa bodies with no WP component: 95 male and 59 female, raw (this includes the Unas rows, which B8 holds). Melee-component examples: 92 `Hyena Jaffa` (`WP-Human.WP_HandToHand_1A`) and lineup 1465. Human bodies with no whitelist firearm: 102 NULL-set spawned templates in the raw parse (87 male, 15 female; includes armoury, vendor and friendly rows NR-01 filters out; template 1415 is one of them) | EARLIEST LEGACY DATA | `entity_templates.sql` (92); `entity_templates_debug_area_lineup.sql` (1465) | NR-02 (count NR-01) |
| Body set | `BS_JaffaMale` or `BS_JaffaFemale` | EARLIEST LEGACY DATA | `entity_templates.sql` (87) | NR-02 |
| Weapon component | None on most rows; `WP-Human.WP_HandToHand_1A` on 92 and 1465. Template 1415 (test avatar, DO NOT USE) is a human body with no whitelist firearm: it is in the 102 above, not a Jaffa row | EARLIEST LEGACY DATA | as above | NR-33 |
| AnimSet | Not read | UNRESOLVED | (client) | NR-04 |
| Attack animation | Not read; 733 `Fists Melee AA` is the candidate under D-NR6 | UNRESOLVED | (client) | NR-04 |
| Particle systems | Not read | UNRESOLVED | (client) | NR-04 |
| Audio | Not read; gate A2 | UNRESOLVED | (client) | NR-04 |
| Ability set and abilities | Set 390 = {733 `Fists Melee AA`} (`db/resources/Abilities/Seed/ability_sets_npc_v2.sql`), on the 49 B7 rows of `entity_templates.sql` (82-102, 111-131, 138, 139, 142, 143, 144, 151, 152) and the four Debug Area NPC rows 1340-1343 of `entity_templates_debug_area_npcs.sql` (NR-33b). 733 at `abilities.sql` (733); 740 `Blade Melee AA` (`abilities.sql` (740)) unused | STRONGLY INFERRED (NR-33a, NR-33b, D-NR6) | `entity_templates.sql`, `entity_templates_debug_area_npcs.sql` (C5 comments) | NR-33a, NR-33b |
| Effect | Not traced in NR-02 | UNRESOLVED | (seed trace) | NR-33 |
| Event set | Not traced in NR-02 | UNRESOLVED | (seed trace) | NR-33 |
| Pairing | Unarmed hostile humanoids get 733 by D-NR6, labelled STRONGLY INFERRED (same body and animations as the player's unarmed attack) | STRONGLY INFERRED | `docs/analysis/npc-combat-v2/README.md` D-NR6 | NR-33 |
| Telemetry before | Holds fire today | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:33` | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | `roster/unarmed.rs` (NR-33a, TEST ONLY / NOT TESTED LIVE): set test, neighbours NULL, live fight of template 82 at 2 m (`live_db_bull_jaffa_fights_with_fists`); set test for rows 1340-1343 (`unarmed_debug_area_npcs_carry_their_set`, NR-33b, TEST ONLY / NOT TESTED LIVE) | CURRENT CIMMERIA IMPLEMENTATION | `roster/unarmed.rs` | NR-33a, NR-33b |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## B8 Hold fire (Unas, Android and the other family)

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Templates (world and lineup) | Unas: 105-110 and 132-137 (`entity_templates.sql` (105, 106, 107, 108, 109, 110, 132, 133, 134, 135, 136, 137)). Android: lineup 1562 (`entity_templates_debug_area_lineup.sql` (1562)). Other: 18 `BS_Asgard`, 1 `NPC_Asgard` and 5 `NPC_Child` rows, raw (README R2 counts 21; NR-01 reconciles) | EARLIEST LEGACY DATA | as listed | NR-02 (count NR-01) |
| Body set | Unas: `BS_JaffaMale` or `BS_JaffaFemale`. Android: `BS_AN_Android` | EARLIEST LEGACY DATA | `entity_templates.sql` (105); `entity_templates_debug_area_lineup.sql` (1562) | NR-02 |
| Weapon component | None on Unas: the components are `AR_J_Unas.*` armour parts | EARLIEST LEGACY DATA | `entity_templates.sql` (105) | NR-02 |
| AnimSet | Android: none (README R5, gate A1). Unas: not read | UNRESOLVED | (client) | NR-06 (Android), NR-07 (Unas) |
| Attack animation | Not read | UNRESOLVED | (client) | NR-07 |
| Particle systems | Not read | UNRESOLVED | (client) | NR-07 |
| Audio | Not read; gate A2 | UNRESOLVED | (client) | NR-07 |
| Ability set and abilities | None: no Unas ability exists (README R9) | EARLIEST LEGACY DATA (absence) | README R9; `../npc-combat-reference/roster-followup.md` | NR-07 |
| Effect | None | EARLIEST LEGACY DATA (absence) | README R9 | NR-07 |
| Event set | Not applicable | EARLIEST LEGACY DATA (absence) | README R9 | NR-07 |
| Telemetry before | Holds fire today | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:33` | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | Written (TEST ONLY / NOT TESTED LIVE): `hold_fire_rows_have_no_set` (no DB) and `live_db_hold_fire_rows_resolve_unresolved` | CURRENT CIMMERIA IMPLEMENTATION | `roster/hold_fire.rs` | NR-34 |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## Named creatures

Each table below covers one creature from the README. Seed rows cite `db/resources/Entities/Seed/entity_templates.sql` unless a path is given. The client rows (AnimSet, attack, particle, audio) are UNRESOLVED until NR-05..08 read the cooked export.

## AMBRat (template 74)

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Template | 74 `AMBRat`, ability set NULL, body `MOB_AMBRat.BS_MOB_Rat`, component `MOB_AMBRat.MOB_AMBRat_00`, event set 570 | EARLIEST LEGACY DATA | `entity_templates.sql` (74) | NR-02 |
| AnimSet | Ships one (README R5, export tables); not read | UNRESOLVED | (client) | NR-05 |
| Attack animation | Not read | UNRESOLVED | (client) | NR-05 |
| Particle systems | Not read | UNRESOLVED | (client) | NR-05 |
| Audio | Not read; gate A2 | UNRESOLVED | (client) | NR-05 |
| Ability set and abilities | Set 380 = 983 Bite (NR-14); no client record pairs Bite with the AMBRat (README R7, registry B4a) | RECONSTRUCTED | `entity_templates.sql` C5 comment | NR-14 |
| Effect | Effect 1092 (983 Bite), seeded by V1.1 NX-17 and reused, never edited here | RECONSTRUCTED | V1.1 NX-17 | NR-14 |
| Telemetry before | Holds fire today: no firearm component, so the template resolves Unresolved and gets no 592 | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:41-49`, `:106-121` | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | Written: `ambrat_templates_carry_their_set` (no DB) and `live_db_ambrat_bites_in_reach_only` (15 m untouched, 2 m bites, never 592) | CURRENT CIMMERIA IMPLEMENTATION | `roster/ambrat.rs` | NR-14 |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## Carnosaur (template 71)

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Template | 71 `Carnosaur`, ability set 381 (was NULL; RECONSTRUCTED, NR-22), body `MOB_Carnosaur.BS_MOB_Carnosaur`, component `MOB_Carnosaur.BC_MOB_Carnosaur`, event set 570 | EARLIEST LEGACY DATA; RECONSTRUCTED (ability set) | `entity_templates.sql` (71) | NR-02, NR-22 |
| AnimSet | `MOB_Carnosaur_Animset`, `MOB_Carnosaur_CombatAnimset` and `MOB_Carnosaur_GenericAnimset` (ORIGINAL CLIENT VERIFIED, NR-05, `organic-creature-assets.md`) | ORIGINAL CLIENT VERIFIED | (client) | NR-05 |
| Attack animation | `Attack1` (combat set), played by 983 through set 1610 and sequence 3120 (RECONSTRUCTED, NR-27a; NOT TESTED LIVE, and whether the client plays a CombatAnimset sequence through `sAnimOneShot` is UNRESOLVED until lab NR-40). `RAttack1` stays unused, because no seeded creature ability is ranged (UNRESOLVED) | RECONSTRUCTED | (client) | NR-27a |
| Particle systems | None for `Attack1` (ORIGINAL CLIENT VERIFIED, NR-05) | ORIGINAL CLIENT VERIFIED | (client) | NR-05 |
| Audio | No sound bank (ORIGINAL CLIENT VERIFIED from the directory listing, NR-05; gate A2) | ORIGINAL CLIENT VERIFIED | (client) | NR-05 |
| Ability set and abilities | Set 381 = 983 Bite (NR-22); no client record pairs Bite with the Carnosaur (README R7, registry B4b) | RECONSTRUCTED | `entity_templates.sql` C5 comment | NR-22 |
| Presentation | (71, 983) -> set 1610, sequence 3120 | RECONSTRUCTED | npc_ability_presentation.sql; creature_v2_events.sql | NR-27a |
| Effect | Effect 1092 (983 Bite), seeded by V1.1 NX-17 and reused, never edited here | RECONSTRUCTED | V1.1 NX-17 | NR-22 |
| Telemetry before | Holds fire today: no firearm component, so the template resolves Unresolved and gets no 592 | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:41-49`, `:106-121` | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | Written: `carnosaur_templates_carry_their_set` (no DB) and `live_db_carnosaur_bites_in_reach_only` (15 m untouched, 2 m bites, never 592); NR-27a adds `live_db_creature_v2_sets_resolve` and `live_db_carnosaur_bite_sends_sequence_3120` (TEST ONLY / NOT TESTED LIVE: they prove the server sends sequence 3120, not that the client plays it) | CURRENT CIMMERIA IMPLEMENTATION | `roster/carnosaur.rs` | NR-22 |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## Rhinolion (template 75)

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Template | 75 `Rhinolion`, ability set 382 (was NULL; RECONSTRUCTED, NR-23), body `MOB_Rhinolion.BS_MOB_Rhinolion00`, component `MOB_Rhinolion.MOB_Rhinolion00`, event set 570 | EARLIEST LEGACY DATA; RECONSTRUCTED (ability set) | `entity_templates.sql` (75) | NR-02, NR-23 |
| Name id (K26) | name_id is NULL, so the K26 blank attacker name applies (README R10; NX-08) | CURRENT CIMMERIA IMPLEMENTATION | `entity_templates.sql` (75) | NR-02 |
| AnimSet | `MOB_Rhinolion_Anims` (ORIGINAL CLIENT VERIFIED, NR-05, `organic-creature-assets.md`) | ORIGINAL CLIENT VERIFIED | (client) | NR-05 |
| Attack animation | `Attack1`, its only attack, played by 1433 through set 1611 and sequence 3121 (RECONSTRUCTED, NR-27a; NOT TESTED LIVE, and whether the client plays a MOB_Rhinolion_Anims sequence through `sAnimOneShot` is UNRESOLVED until lab NR-40) | RECONSTRUCTED | (client) | NR-27a |
| Particle systems | None for `Attack1` (ORIGINAL CLIENT VERIFIED, NR-05) | ORIGINAL CLIENT VERIFIED | (client) | NR-05 |
| Audio | No sound bank (ORIGINAL CLIENT VERIFIED from the directory listing, NR-05; gate A2) | ORIGINAL CLIENT VERIFIED | (client) | NR-05 |
| Ability set and abilities | Set 382 = 1433 Mob Strike (NR-23); no client record pairs it with the Rhinolion (README R7, registry B4b) | RECONSTRUCTED | `entity_templates.sql` C5 comment | NR-23 |
| Presentation | (75, 1433) -> set 1611, sequence 3121 | RECONSTRUCTED | npc_ability_presentation.sql; creature_v2_events.sql | NR-27a |
| Effect | 1433 Mob Strike runs effect 1717 `Strike Damage` (`MeleePhysicalDamage`, -125F/-15H), reused unchanged (set 382, NR-23) | RECONSTRUCTED | `db/resources/Abilities/Seed/abilities.sql` (1433); `db/resources/Effects/Seed/effects.sql` (1717) | NR-23 |
| Telemetry before | Holds fire today: no firearm component, so the template resolves Unresolved and gets no 592 | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:41-49`, `:106-121` | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | Written: `rhinolion_templates_carry_their_set` (no DB) and `live_db_rhinolion_strikes_in_reach_only` (15 m untouched, 2 m strikes, never 592); NR-27a adds `live_db_creature_v2_sets_resolve` and `live_db_rhinolion_strike_sends_sequence_3121` (TEST ONLY / NOT TESTED LIVE: they prove the server sends sequence 3121, not that the client plays it) | CURRENT CIMMERIA IMPLEMENTATION | `roster/rhinolion.rs` | NR-23 |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## Lenny (template 73)

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Template | 73 `Lenny`, ability set 383 (was NULL; RECONSTRUCTED, NR-24), body `MOB_Lenny.BS_MOB_Lenny`, component `MOB_Lenny.MOB_Lenny00`, event set 570 | EARLIEST LEGACY DATA; RECONSTRUCTED (ability set) | `entity_templates.sql` (73) | NR-02, NR-24 |
| AnimSet | `Lenny_AnimSet` (STRONGLY INFERRED from the cooked file, NR-06) | STRONGLY INFERRED | (client) | NR-06 |
| Attack animation | `sMAttack1`, the bound sequence: played by 1433 through set 1612 and sequence 3122 (RECONSTRUCTED, NR-27b; NOT TESTED LIVE, and whether the client plays it through `sAnimOneShot` is UNRESOLVED until lab NR-40). `sRAttack1` and `sRAttack2` stay unused, because set 383 holds no ranged ability | RECONSTRUCTED | (client) | NR-27b |
| Particle systems | None (NR-06 § 3, empty `BodyParticles`) | STRONGLY INFERRED | (client) | NR-06 |
| Audio | Not read; gate A2 | UNRESOLVED | (client) | NR-06 |
| Ability set and abilities | Set 383 = 1433 Mob Strike (NR-24); no client record pairs Mob Strike with Lenny (registry B4b) | RECONSTRUCTED | `entity_templates.sql` C5 comment; `ability_sets_npc_v2.sql` (383, 1433) | NR-24 |
| Presentation | (73, 1433) -> set 1612, sequence 3122 | RECONSTRUCTED | npc_ability_presentation.sql; creature_v2_events.sql | NR-27b |
| Effect | 1433 Mob Strike runs effect 1717 `Strike Damage` (`MeleePhysicalDamage`, -125F/-15H), reused unchanged (set 383, NR-24) | RECONSTRUCTED | `db/resources/Abilities/Seed/abilities.sql` (1433); `db/resources/Effects/Seed/effects.sql` (1717) | NR-24 |
| Telemetry before | Holds fire today: no firearm component, so the template resolves Unresolved and gets no 592 | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:41-49`, `:106-121` | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | Written: `lenny_templates_carry_their_set`, `lenny_baby_row_stays_unset` (no DB) and `live_db_lenny_strikes_in_reach_only` (15 m untouched, 2 m strikes, never 592); NR-27b adds `live_db_creature_v2_sets_resolve` and `live_db_lenny_strike_sends_sequence_3122` (TEST ONLY / NOT TESTED LIVE: they prove the server sends sequence 3122, not that the client plays it) | CURRENT CIMMERIA IMPLEMENTATION | `roster/lenny.rs` | NR-24 |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## Twilla Tree (template 80)

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Template | 80 `Twilla Tree`, ability set 384 (was NULL; RECONSTRUCTED, D-NR10), body `MOB_TwillaTree.BS_MOB_TwillaTree`, two components (`BC_MOB_TwillaTreeBottom`, `BC_MOB_TwillaTreeTop`), event set 570 | EARLIEST LEGACY DATA; RECONSTRUCTED (ability set) | `entity_templates.sql` (80) | NR-02, NR-25 |
| AnimSet | `MOB_TwillaTree_Animset_Bottom` and `MOB_TwillaTree_Animset_Top` (STRONGLY INFERRED from the cooked file, NR-06) | STRONGLY INFERRED | (client) | NR-06 |
| Attack animation | `sMAttack1` through 1433 set 1613 and sequence 3123, and `sRAttack1` through 1216 set 1614 and sequence 3124 (RECONSTRUCTED, NR-27b; NOT TESTED LIVE; whether the client plays them through `sAnimOneShot` is UNRESOLVED until lab NR-40). Which half plays the sequence is UNRESOLVED (both halves carry it), and so is whether the 8 m ranged shot loses the drone tracer of set 15. `sRAttack2` and `sRAttack3` stay unused | RECONSTRUCTED | (client) | NR-27b |
| Particle systems | None (NR-06 § 3, empty `BodyParticles`) | STRONGLY INFERRED | (client) | NR-06 |
| Audio | Not read; gate A2 | UNRESOLVED | (client) | NR-06 |
| Ability set and abilities | Set 384 = 1433 `Mob Strike` + 1216 `Drone Ranged AA` (`abilities.sql` (1433, 1216)); no client record names the tree's attack (README R7, D-NR10) | RECONSTRUCTED | `entity_templates.sql` and `entity_templates_debug_area_lineup.sql` (NR-25 C5 comments) | NR-06, NR-25 |
| Presentation | (80, 1433) -> set 1613, sequence 3123; (80, 1216) -> set 1614, sequence 3124 (plays set 1614, not the borrowed drone set 15) | RECONSTRUCTED | npc_ability_presentation.sql; creature_v2_events.sql | NR-27b |
| Effect | 1216 runs effect 1381 (STRONGLY INFERRED, NR-13); 1433 runs effect 1717 (`effects.sql` (1717)) | STRONGLY INFERRED; RECONSTRUCTED (set) | `db/resources/Effects/Seed/effect_nvps_npc_v2.sql` | NR-13, NR-25 |
| Telemetry before | Holds fire today: no firearm component, so the template resolves Unresolved and gets no 592 | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:41-49`, `:106-121` | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | Written: `roster/twilla.rs` (Z14 spawn 14344 `is_stationary`; live-DB fight test on DB `sgw_nr_25`); NR-27b adds `live_db_creature_v2_sets_resolve`, `live_db_twilla_strike_sends_sequence_3123` and `live_db_twilla_ranged_sends_sequence_3124` (TEST ONLY / NOT TESTED LIVE: they prove the server sends sequences 3123 and 3124, not that the client plays them) | CURRENT CIMMERIA IMPLEMENTATION | `roster/twilla.rs` | NR-25 |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## Android (lineup 1562)

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Template | 1562 lineup, ability set NULL, body `MOB_AN_Android.BS_AN_Android`, component `MOB_AN_Android.MOB_Android00`; no world spawn in the Z14 range | EARLIEST LEGACY DATA | `entity_templates_debug_area_lineup.sql` (1562) | NR-02 |
| Name id (K26) | name_id is NULL, so the K26 blank attacker name applies (README R10; NX-08) | CURRENT CIMMERIA IMPLEMENTATION | `entity_templates_debug_area_lineup.sql` (1562) | NR-02 |
| Effect | None: no ability set is assigned, so no effect | EARLIEST LEGACY DATA (absence) | the `Template` row of this table | NR-02 |
| AnimSet | None per README R5 (earlier pass); gate A1 holds the Android to hold fire. NR-06 confirms from the export | UNRESOLVED | README R5, A1 | NR-06 |
| Attack animation | None; the Android holds fire (D-NR9) | UNRESOLVED | README A1, D-NR9 | NR-06 |
| Particle systems | Not read | UNRESOLVED | (client) | NR-06 |
| Audio | Not read; gate A2 | UNRESOLVED | (client) | NR-06 |
| Ability set and abilities | None | EARLIEST LEGACY DATA (absence) | `entity_templates_debug_area_lineup.sql` (1562) | NR-06 |
| Telemetry before | Holds fire today | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:33` | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | Written (TEST ONLY / NOT TESTED LIVE): the 1562 row of `hold_fire_rows_have_no_set` and `live_db_hold_fire_rows_resolve_unresolved` | CURRENT CIMMERIA IMPLEMENTATION | `roster/hold_fire.rs` | NR-34 |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## Unas (templates 105-110, 132-137)

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Template | 105-110 and 132-137 (rows in the B8 table); body `BS_JaffaMale` or `BS_JaffaFemale`; components are `AR_J_Unas.*` armour parts only | EARLIEST LEGACY DATA | `entity_templates.sql` (105, 137) | NR-02 |
| Effect | None: no ability set is assigned, so no effect | EARLIEST LEGACY DATA (absence) | the `Template` row of this table | NR-02 |
| AnimSet | Not read | UNRESOLVED | (client) | NR-07 |
| Attack animation | None on the seed; hold fire (B8) | UNRESOLVED | (client) | NR-07 |
| Particle systems | Not read | UNRESOLVED | (client) | NR-07 |
| Audio | Not read; gate A2 | UNRESOLVED | (client) | NR-07 |
| Ability set and abilities | None: no Unas ability exists | EARLIEST LEGACY DATA (absence) | README R9; `../npc-combat-reference/roster-followup.md` | NR-07 |
| Telemetry before | Holds fire today | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:33` | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | Written (TEST ONLY / NOT TESTED LIVE): the 105-110 and 132-137 rows of `hold_fire_rows_have_no_set` and `live_db_hold_fire_rows_resolve_unresolved` | CURRENT CIMMERIA IMPLEMENTATION | `roster/hold_fire.rs` | NR-34 |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## Straegis Fighter (template 78)

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Template | 78 `Straegis Fighter`, ability set 385 (was NULL; RECONSTRUCTED, NR-31), body `MOB_StraegisFighter.BS_MOB_StraegisFighter`, event set 570 | EARLIEST LEGACY DATA; RECONSTRUCTED (ability set) | `entity_templates.sql` (78) | NR-02, NR-31 |
| Pet abilities | 1156 `Straegis: Disengage` (`abilities.sql` (1156)), 2847 `Straegis: Dissonance` (`abilities.sql` (2847)), 1240 `Straegis Explode` (`abilities.sql` (1240)) with `sEmitAura` presentation event sets; summon 2826 `Summon Straegis` (`abilities.sql` (2826)) and 3491-3497 | EARLIEST LEGACY DATA | `db/resources/Abilities/Seed/abilities.sql`; README R8 | NR-08 |
| Effect | Not traced in NR-02 (the pet abilities carry the effects) | UNRESOLVED | (seed trace) | NR-08 |
| AnimSet | Ships one (README R5); not read | UNRESOLVED | (client) | NR-08 |
| Attack animation | Not read | UNRESOLVED | (client) | NR-08 |
| Particle systems | Not read | UNRESOLVED | (client) | NR-08 |
| Audio | Not read; gate A2 | UNRESOLVED | (client) | NR-08 |
| Hostile reuse | The pet abilities are not reused; set 385 holds 221 Energy Shock alone and the pet kit (1156, 2847, 1240, 2826, 3491-3497) is untouched (README R8) | RECONSTRUCTED | `db/resources/Abilities/Seed/ability_sets_npc_v2_straegis.sql` | NR-31 |
| Ability set and abilities | Set 385 = 221 Energy Shock (NR-31), on template 78 and lineup 1567; no client record names a hostile Fighter attack (NR-08 section 4). TEST ONLY / NOT TESTED LIVE | RECONSTRUCTED | `entity_templates.sql` C5 comment | NR-31 |
| Telemetry before | Holds fire today: no firearm component, so the template resolves Unresolved and gets no 592 | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:41-49`, `:106-121` | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | Written: `straegis_fighter_carries_set_385` (no DB), `live_db_straegis_fighter_fights_with_385` (8 m, knows exactly [221], never 592, damages the player) and `live_db_straegis_pet_kit_untouched` | CURRENT CIMMERIA IMPLEMENTATION | `roster/straegis.rs` | NR-31 |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## Straegis Beacon (template 77)

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Template | 77 `Straegis Beacon`, ability set 386 (RECONSTRUCTED, NR-37, D-NR13; was NULL), body `MOB_StraegisBeacon.BS_MOB_StraegisBeacon`, event set 570 | EARLIEST LEGACY DATA; set 386 RECONSTRUCTED | `entity_templates.sql` (77); `entity_templates_debug_area_lineup.sql` (1568, mirrors 77, STRONGLY INFERRED) | NR-02, NR-37 |
| Effect | 9180 `Beacon Pulse Damage` (ability 3510), no script, NVPs 502 HealthDamage 16 and 503 FocusDamage 80 | RECONSTRUCTED (D-NR8) | `effects_npc_v2_beacon.sql` | NR-37 |
| Pet abilities | The hostile Beacon uses none of the Straegis pet abilities (1156, 2847, 1240, summon 2826, 3491-3497); set 386 holds 3510 only | RECONSTRUCTED | `ability_sets_npc_v2_straegis.sql` | NR-37 |
| AnimSet | `Beacon_Anim` (10 sequences: Hit, Idle, Wakeup_*, Deactivate_*, Activate, sDeath1), with no attack, cast, beam or locomotion sequence (NR-34r § 2.3) | ORIGINAL CLIENT VERIFIED | `worknotes/NR-34r.md` § 2.3 | NR-08, NR-37 |
| Attack animation | None in the client: `Beacon_Anim` has no attack sequence, so the Beacon's shot is not animated (NR-34r § 2.3, § 4) | ORIGINAL CLIENT VERIFIED (no attack sequence); the unanimated shot is RECONSTRUCTED | `worknotes/NR-34r.md` § 2.3 | NR-37 |
| Particle systems | `Str-StraegisBeacon00` through set 1509 and sequence 2834, on the target. NR-41c (straegis-fighter-beacon-hostile.md § 5) found 2834 is a vertical pillar about 4,160 uu tall on the target, not a shot from the Beacon; how it reads in game is UNRESOLVED until lab NR-40 | STRONGLY INFERRED | `abilities_npc_v2_beacon.sql` | NR-37 |
| Audio | Not read; gate A2 | UNRESOLVED | (client) | NR-08 |
| Telemetry before | Holds fire today: no firearm component, so the template resolves Unresolved and gets no 592 | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:41-49`, `:106-121` | NR-02 |
| Telemetry after | Not recorded for V2 | UNRESOLVED | (lab) | NR-40 |
| Runtime test | `roster/beacon.rs`: set 386, stationary spawn 14346, live fight without moving, pulse resolves. TEST ONLY / NOT TESTED LIVE | TEST ONLY | `roster/beacon.rs` | NR-37 |
| Ability | 3510 Straegis Beacon Pulse, set 386, cooldown 3, event set 1509; the 1509 presentation is a pillar on the target (NR-41c), not a beam | RECONSTRUCTED | `abilities_npc_v2_beacon.sql` | NR-37 |
| Lab result | Not run | UNRESOLVED | (lab) | NR-40 |

## Gates

The README client-asset gates, copied here so each family row can cite them. A gate is a rule of the ledger, not evidence.

| Gate | Blocks | Effect |
|---|---|---|
| A1 | `AN_Android` has no AnimSet | Android holds fire (D-NR9) |
| A2 | No audio bank except `mob_caDroneFlyer` and `mob_scav` | Sound rows UNRESOLVED for every family except drones and ScavDog |
| A3 | The lab has no audio | Sound NOT VERIFIED everywhere |
| A4 | Research needs the owner's client tree (not in git) | NR-05..08 return `blocked - no client tree` without it |
| A5 | Any new ability id needs V1.1 D-NX4 | Batches reuse seeded abilities wherever one fits |

## Runtime results

No runtime or lab result is recorded in NR-02. The `roster/` tests are written in ambrat.rs, backlog.rs, beacon.rs, carnosaur.rs, firearms.rs, goauld.rs, hold_fire.rs, jaffa.rs, lenny.rs, lineup.rs, mechanical.rs, mod.rs, placeholder_retired.rs, presentation.rs, reach.rs, rhinolion.rs, straegis.rs, twilla.rs and unarmed.rs (TEST ONLY / NOT TESTED LIVE); no wave 4 packet leaves a stub. The lab has not been driven for V2. Telemetry after and lab result rows are UNRESOLVED until NR-40.

## Open list

Every UNRESOLVED row above, grouped by the packet that settles it. Counts are rows, not templates.

| Packet | Settles | Rows |
|---|---|---|
| NR-01 | Raw counts reconciled with the lab's 21 + 266; the template 69 spawn gap | B1, B2, B3, B6, B7, B8 templates |
| NR-03 | Z14 spawns 14340 and up; roster/ stubs | named-creature spawn pens |
| NR-04 | Weapon AnimSets, attack animations, particle systems and audio for human, Jaffa and unarmed families; B1 event KeyNames | B1, B2, B7 client rows |
| NR-05 | AMBRat, Carnosaur and Rhinolion client rows | 4 rows each |
| NR-06 | Lenny, Twilla Tree, Android (A1) and drone client rows | 4 rows each, plus B3 |
| NR-07 | Goa'uld and Unas client rows; Unas attack | B6, Unas |
| NR-08 | Straegis Fighter and Beacon client rows; pet-set hostile reuse | Straegis rows |
| NR-11 | B1 effect 5310 (RECONSTRUCTED) | B1 effect |
| NR-12 | B1 set 366 rows (13, 178 included) on 366; lineup 1411, 1450 on set 1; lineup 1412, 1426, 1438, 1448 mirror sources 24, 146, 215, 170 on set 3 (D-NR4 deviation from batch-spec section 4, see `worknotes/NR-12-ruling.md`); 1436 on 366 mirrors 178 | B1 runtime test |
| NR-13 | B3 effects; B3 runtime test | B3 |
| NR-14 | AMBRat runtime test | AMBRat |
| NR-22 | Carnosaur runtime test | Carnosaur |
| NR-23 | Rhinolion runtime test | Rhinolion |
| NR-24 | Lenny runtime test | Lenny |
| NR-25 | Twilla Tree runtime test | Twilla Tree |
| NR-37 | Straegis Beacon runtime test (D-NR13: the Beacon attacks, set 386) | Straegis Beacon rows |
| NR-21 | B2 effects and event sets; B2 runtime test | B2 |
| NR-32 | B6 effects and event sets; B6 runtime test | B6 |
| NR-33 | B7 effects, event sets and runtime test; D-NR6 pairing (STRONGLY INFERRED) | B7 |
| NR-34 | Hold-fire pins for B8, Android and Unas | B8, Android, Unas |
| NR-40 | Telemetry after and lab result for every family and creature | every family and creature |
