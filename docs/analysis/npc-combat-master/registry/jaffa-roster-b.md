# Jaffa roster B: unarmed, female, Ra, Debug, Unas, lineup, passive and pets (NM-J04b)

Per-template rows for variants V7-V11 and V13-V15 of the [Jaffa master registry](jaffa-master-registry.md) (Addendum 8 § 6). Fields F1-F8, F12, F13, F14, F16 and F26 come from the seeds; the § 3 category and the `JP-*` profile key are PROPOSAL; each row links its C17 row in [npc-completion.md](npc-completion.md) or says "no C17 row". Rows for V1-V6 and V12 are in `jaffa-roster-a.md` (NM-J04a). Plan: [work-packets-ad8.md](../work-packets-ad8.md) § 4.5.

Status: **NM-J04b, 2026-12-12. Research only.** Nothing here is implemented, tested or observed in the client. No stage cell: completion lives only in C17.

## 1. How to read this file

- **Seed facts** (template columns, ability set rows, spawn rows) are CURRENT CIMMERIA IMPLEMENTATION. The seeds are Project Giza's reconstruction, not the original server's data, so no seed value is an original value.
- **Not in the seeds** and left UNRESOLVED, never guessed: F14 Health and Focus (no column exists); F16 movement speed where `move_speed` is NULL; F26 loot (every in-scope `loot_table_id` is NULL); F3 System Lord unless the name says it.
- **Group facts.** Each variant section opens with the fields every row in it shares. A row's own cell overrides the group line.
- **Category** (registry § 3) and **profile key** are PROPOSAL. The J5 profile records do not exist yet; a key here is a pointer, not a record.
- **Rank** (F6) is PROPOSAL from name and level, pending D-NM105.
- **C17** column: a link means [npc-completion.md](npc-completion.md) has a row for that template id; the link text is the line of that row; every such Jaffa row is stage 0.
- **Names.** The V8 and V13 female names write "Female" as "F" and drop the "DebugArea Visual Lineup - " prefix; seed spellings differ for 127 ("Praxis Jaffa 2 Female"), 128 ("Praxis Jaffa 1 Female") and 1523 ("Viking Jaffa Female").
- Seed paths are shortened: `et` = `db/resources/Entities/Seed/entity_templates.sql`, `et_lineup` = `entity_templates_debug_area_lineup.sql`, `et_npcs` = `entity_templates_debug_area_npcs.sql`, `et_uo` = `entity_templates_union_omega.sql`, `et_b1` = `entity_templates_beta_e1.sql`, `et_b1l` = `entity_templates_beta_e1_life.sql`, `et_dk` = `entity_templates_dakara_e1.sql` (same folder). Spawns: `sp_npcs` = `db/resources/Worlds/Seed/spawnlist_debug_area_npcs.sql`, `sp_lineup` = `spawnlist_debug_area_lineup.sql`, `sp` = `spawnlist.sql`, `sp_uo` = `spawnlist_union_omega.sql`.

Ability sets (CURRENT CIMMERIA IMPLEMENTATION):

| Set | Abilities | Seed |
|---|---|---|
| 4 | 584 Staff Auto Attack, 710 Staff Melee AA | `db/resources/Abilities/Seed/ability_set_abilities.sql:40,49` |
| 390 | 733 Fists Melee AA | `ability_sets_npc_v2.sql:47` (same folder) |
| 351 | 584, 710, 1652 Double Blast | `ability_set_abilities.sql:91,93,95`; description `ability_sets.sql:53` |
| 352 | 584, 710, 1654 Focus Degeneration | `ability_set_abilities.sql:102,104,106`; description `ability_sets.sql:54` |

`aggression_override` 3 is NEUTRAL (`db/resources/Worlds/Tables/spawnlist.sql:33-39`, an `EMobAggressionLevel`).

## 2. V7: unarmed male Jaffa, set 390

Group facts (CURRENT CIMMERIA IMPLEMENTATION unless labelled):

- F1: male, `BS_JaffaMale`; `name_id` NULL. F8: `BS_JaffaMale` with the `AR_J_<style>` parts in the armour column.
- F2: faction 10, alignment 0, class mob, event set 570. Spawn pinned NEUTRAL (aggression 3).
- F3: UNRESOLVED. The armour names a style, not an allegiance.
- F4: world 1300 (Debug Area), one gallery spawn each, `sp_npcs` (13341 is line 99), `respawn_secs` 20. No placement in a live zone.
- F5: level 1. F6: soldier (PROPOSAL). F7: melee, fists only; `use_cover` NULL.
- F12: set 390 (733). F13: none in the seed. F14: UNRESOLVED. F16: NULL, UNRESOLVED. F26: loot NULL, UNRESOLVED; respawn 20 on the spawn.
- Category: Debug clone (PROPOSAL). Placed only in the NEUTRAL-pinned Debug Area gallery (world 1300); no hostile placed encounter (registry § 3). Open item 1.
- Profile: `JP-unarmed-male` (PROPOSAL; registry § 4 lists V7 under it).
- Intent behind fists only: STRONGLY INFERRED, no tester evidence ([jaffa-family.md](../npc/jaffa-family.md) V7).

| Id | Name | Armour | Seed | Spawn | C17 |
|---|---|---|---|---|---|
| 83 | Asian Jaffa | AR_J_Asian | `et:158` | 13341 | [L62](npc-completion.md) |
| 84 | Cat Jaffa | AR_J_Cat | `et:163` | 13342 | [L63](npc-completion.md) |
| 85 | Cobra Jaffa | AR_J_Cobra | `et:196` | 13343 | [L64](npc-completion.md) |
| 86 | Croc Jaffa | AR_J_Croc | `et:193` | 13344 | [L65](npc-completion.md) |
| 87 | Demon Jaffa | AR_J_Demon | `et:187` | 13345 | [L66](npc-completion.md) |
| 88 | Dragon Jaffa | AR_J_Dragon | `et:190` | 13346 | [L67](npc-completion.md) |
| 89 | Eagle Jaffa | AR_J_Eagle | `et:149` | 13347 | [L68](npc-completion.md) |
| 90 | Falcon Jaffa | AR_J_Falcon | `et:205` | 13348 | [L69](npc-completion.md) |
| 91 | Horse Jaffa | AR_J_Horse | `et:202` | 13349 | [L70](npc-completion.md) |
| 93 | Jackal Jaffa | AR_J_Jackal | `et:317` | 13351 | [L72](npc-completion.md) |
| 94 | Mayan Jaffa | AR_J_Mayan | `et:232` | 13352 | [L73](npc-completion.md) |
| 95 | Morrigan Jaffa | AR_J_Morrigan | `et:235` | 13353 | [L74](npc-completion.md) |
| 96 | Naga Jaffa | AR_J_Naga | `et:238` | 13354 | [L75](npc-completion.md) |
| 97 | Praxis Jaffa | AR_J_Praxis | `et:217` | 13355 | [L76](npc-completion.md) |
| 98 | Praxis 2 Jaffa | AR_J_Praxis | `et:214` | 13356 | [L77](npc-completion.md) |
| 100 | Standard Jaffa | AR_J_Standard | `et:211` | 13358 | [L79](npc-completion.md) |
| 101 | Savarog Jaffa | AR_J_Svarog | `et:320` | 13359 | [L80](npc-completion.md) |
| 102 | Tiki Jaffa | AR_J_Tiki | `et:220` | 13360 | [L81](npc-completion.md) |
| 111 | Viking Jaffa | AR_J_Viking | `et:278` | 13361 | [L88](npc-completion.md) |

Template 92 (Hyena) is not in this range; it is NM-J04a's.

## 3. V8: unarmed female Jaffa, set 390

Group facts: as V7, except F1 female, `BS_JaffaFemale`. The parts are the male `AR_JM_*` meshes on the female body ([jaffa-family.md](../npc/jaffa-family.md) V8); whether the female body has a Hand2Hand set is UNRESOLVED. Spawns: one each in `sp_npcs` (13371 is line 131), world 1300, respawn 20, aggression 3.

- Category: Debug clone (PROPOSAL), as V7 (open item 1).
- Profile: `JP-unarmed-female` (PROPOSAL; registry § 4, V8).

| Id | Name | Armour | Seed | Spawn | C17 |
|---|---|---|---|---|---|
| 112 | Asian Jaffa F | AR_J_Asian | `et:241` | 13371 | [L89](npc-completion.md) |
| 113 | Bull Jaffa F | AR_J_Bull | `et:244` | 13372 | [L90](npc-completion.md) |
| 114 | Cat Jaffa F | AR_J_Cat | `et:247` | 13373 | [L91](npc-completion.md) |
| 115 | Cobra Jaffa F | AR_J_Cobra | `et:250` | 13374 | [L92](npc-completion.md) |
| 116 | Croc Jaffa F | AR_J_Croc | `et:253` | 13375 | [L93](npc-completion.md) |
| 117 | Demon Jaffa F | AR_J_Demon | `et:256` | 13376 | [L94](npc-completion.md) |
| 118 | Dragon Jaffa F | AR_J_Dragon | `et:331` | 13377 | [L95](npc-completion.md) |
| 119 | Eagle Jaffa F | AR_J_Eagle | `et:259` | 13378 | [L96](npc-completion.md) |
| 120 | Falcon Jaffa F | AR_J_Falcon | `et:262` | 13379 | [L97](npc-completion.md) |
| 121 | Horse Jaffa F | AR_J_Horse | `et:265` | 13380 | [L98](npc-completion.md) |
| 122 | Hyena Jaffa F | AR_J_Hyena | `et:271` | 13381 | [L99](npc-completion.md) |
| 123 | Jackal Jaffa F | AR_J_Jackal | `et:268` | 13382 | [L100](npc-completion.md) |
| 124 | Mayan Jaffa F | AR_J_Mayan | `et:337` | 13383 | [L101](npc-completion.md) |
| 125 | Morrigan Jaffa F | AR_J_Morrigan | `et:334` | 13384 | [L102](npc-completion.md) |
| 126 | Naga Jaffa F | AR_J_Naga | `et:311` | 13385 | [L103](npc-completion.md) |
| 127 | Praxis 2 F | AR_J_Praxis | `et:303` | 13386 | [L104](npc-completion.md) |
| 128 | Praxis 1 F | AR_J_Praxis | `et:300` | 13387 | [L105](npc-completion.md) |
| 129 | Standard Jaffa F | AR_J_Standard | `et:297` | 13388 | [L106](npc-completion.md) |
| 130 | Svarog Jaffa F | AR_J_Svarog | `et:294` | 13389 | [L107](npc-completion.md) |
| 131 | Tiki Jaffa F | AR_J_Tiki | `et:291` | 13390 | [L108](npc-completion.md) |
| 138 | Viking Jaffa F | AR_J_Viking | `et:306` | 13391 | [L115](npc-completion.md) |
| 139 | Clothed Jaffa Female 1 | AR_JF_Clothing00 | `et:314` | 13392 | [L116](npc-completion.md) |

139 is the only V8 row with female-specific parts (`AR_JF_Clothing00`).

## 4. V9: Ra-armoured unarmed male Jaffa, set 390

Group facts: as V7, with `AR_J_Ra` parts. Spawns in `sp_npcs` (13357 is line 115), world 1300, respawn 20, aggression 3.

- F3: Ra, STRONGLY INFERRED from the template name and armour; no mission or world places them under Ra.
- F6: soldier, except 143 officer (PROPOSAL, from the name).
- Category: Debug clone (PROPOSAL), as V7.
- Profile: `JP-unarmed-male` (PROPOSAL). It becomes `JP-ra` if J14 finds a separate Ra presentation (registry § 4).

| Id | Name | name_id | Seed | Spawn | F6 | C17 |
|---|---|---|---|---|---|---|
| 99 | Ra Jaffa | NULL | `et:229` | 13357 | soldier | [L78](npc-completion.md) |
| 142 | Ra Jaffa 2 | NULL | `et:325` | 13362 | soldier | [L117](npc-completion.md) |
| 143 | Ra's Officer | 8920 | `et:328` | 13363 | officer | [L118](npc-completion.md) |
| 144 | Ra's Jaffa | 7455 | `et:340` | 13364 | soldier | [L119](npc-completion.md) |

NM-J52 verdict (D-NM110, RECONSTRUCTED, [jaffa-family.md V9](../npc/jaffa-family.md#v9-verdict-for-143-and-144-nm-j52-d-nm110)): 143 `genuine reference` and 144 `genuine reference`; both preserved as is (set 390, no weapon), and NM-J53 is skipped for both unless the owner overrides. Only placements are the Debug Area test spawns 13363 and 13364.

143 fighting with fists may be an assignment defect, not filed ([jaffa-family.md](../npc/jaffa-family.md) open item 6); its other attack is UNRESOLVED ([roster-defects-jaffa-set390.md](roster-defects-jaffa-set390.md) line 239). 144 shares `name_id` 7455 with lineup 1490 "Ra's Jaffa Infiltrator", which carries a staff (§ 7).

## 5. V10: Debug Area behaviour templates, set 390

Group facts: `et_npcs`; male `BS_JaffaMale`; faction 10, level 1, class mob; set 390 (733); world 1300 spawns in `sp_npcs` (13240 is line 43), `respawn_secs` 30, aggression NULL (the faction table decides: hostile). F3 UNRESOLVED; F6 soldier (PROPOSAL); F14, F16, F26 as V7. F7: melee, fists only, as V7 (CURRENT CIMMERIA IMPLEMENTATION).

- Category: Debug clone (PROPOSAL; these are Cimmeria test fixtures, not original content).
- Profile: `JP-unarmed-male` (PROPOSAL, follows the kit).
- Behaviour values come from [jaffa-family.md](../npc/jaffa-family.md) V10 (CURRENT CIMMERIA IMPLEMENTATION).
- 1382 DebugArea J3 TEST Staff Jaffa Female (spawn 14305): Category: Debug clone (NM-J31, D-NM112); not a C17 row. Exempt from the lineup look guard (D-NM116).
- 1383 DebugArea J3 TEST Staff Jaffa Cover (spawn 14306): Category: Debug clone (NM-J31, D-NM112); not a C17 row.

| Id | Name | Armour | name_id | Seed | Spawns | Test role | C17 |
|---|---|---|---|---|---|---|---|
| 1340 | DebugArea - Patroller | AR_J_Standard | 7405 | `et_npcs:34` | 13240 | patrol | [L179](npc-completion.md) |
| 1342 | DebugArea - Leash test | AR_J_Svarog | 7406 | `et_npcs:38` | 13242 | leash 15, aggro 12 | [L181](npc-completion.md) |
| 1343 | DebugArea - Assist trio | AR_J_Jackal | 7509 | `et_npcs:40` | 13243, 13244, 13245 | aggro 6, assist 10 | [L182](npc-completion.md) |

## 6. V11: Unas (separate family)

Unas family, out of Jaffa scope. The rows are listed so the Jaffa roster stays complete; no Jaffa profile applies.

Group facts: `AR_J_Unas` parts, no weapon component, no ability set (hold fire, D-NR1 in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/hold_fire.rs`; [audit/jaffa.md](../audit/jaffa.md) lines 302-321). Faction 10, level 1, class mob, event set 570; one gallery spawn each in world 1300 (`sp_npcs`, 13365 is line 124), respawn 20, aggression 3. F3, F6 do not apply. F7: none (no ability set, hold fire; CURRENT CIMMERIA IMPLEMENTATION). F12: none. F13: none in the seed; mission text says Unas throw explosives (EARLIEST LEGACY DATA, `docs/reverse-engineering/findings/goauld-and-unas-combat-evidence.md` lines 204, 243, 266), naming no ability. F14, F16, F26 UNRESOLVED. Kit blocked on OD-8a Gb1 (male) and Gb2 (female).

- Category: Unas (separate family). Profile: none.

| Id | Name | Body | Seed | Spawn | C17 |
|---|---|---|---|---|---|
| 105 | Unas_1 | BS_JaffaMale | `et:222` | 13365 | [L82](npc-completion.md) (family "Jaffa") |
| 106 | Unas_2 | BS_JaffaMale | `et:224` | 13366 | [L83](npc-completion.md) (family "Jaffa") |
| 107 | Unas_3 | BS_JaffaMale | `et:226` | 13367 | [L84](npc-completion.md) (family "Jaffa") |
| 108 | Unas_4 | BS_JaffaMale | `et:322` | 13368 | [L85](npc-completion.md) (family "Jaffa") |
| 109 | Unas_5 | BS_JaffaMale | `et:273` | 13369 | [L86](npc-completion.md) (family "Jaffa") |
| 110 | Unas_6 | BS_JaffaMale | `et:275` | 13370 | [L87](npc-completion.md) (family "Jaffa") |
| 132 | Unas 1 Female | BS_JaffaFemale | `et:288` | 13393 | [L109](npc-completion.md) (family "Jaffa") |
| 133 | Unas 2 Female | BS_JaffaFemale | `et:286` | 13394 | [L110](npc-completion.md) (family "Jaffa") |
| 134 | Unas 3 Female | BS_JaffaFemale | `et:284` | 13395 | [L111](npc-completion.md) (family "Jaffa") |
| 135 | Unas 4 Female | BS_JaffaFemale | `et:282` | 13396 | [L112](npc-completion.md) (family "Jaffa") |
| 136 | Unas 5 Female | BS_JaffaFemale | `et:280` | 13397 | [L113](npc-completion.md) (family "Jaffa") |
| 137 | Unas 6 Female | BS_JaffaFemale | `et:308` | 13398 | [L114](npc-completion.md) (family "Jaffa") |

C17 files the Unas under family "Jaffa" (for example [npc-completion.md](npc-completion.md) line 82); see open item 2.

## 7. V13: Visual NPC Lineup clones with a combat kit

Group facts: `et_lineup`; faction 1 (the source is faction 10 except 160 and 206, which are faction 1, and 1371, which is faction 3), class mob, no event set; one spawn each in world 1300 (`sp_lineup`), `respawn_secs` NULL, aggression NULL. Lineup spawn sets 1302 "Visual NPC Lineup - Jaffa male" (spawns 13912-13955) and 1303 "Jaffa female" (13956-13985), type `visual_lineup` (`db/resources/Worlds/Seed/spawn_sets_debug_area_lineup.sql`). F3 UNRESOLVED; F6 as the source; F13 none; F14, F16, F26 UNRESOLVED. F7: as the source row (melee for set 390, staff for set 4) (CURRENT CIMMERIA IMPLEMENTATION).

- Category: Visual reference (PROPOSAL). No placed spawn outside the lineup says otherwise.
- Source template: matched by name, RECONSTRUCTED ([audit/jaffa-lineup.md](../audit/jaffa-lineup.md)). Profile follows the source (PROPOSAL); a source in V1-V6 or V12 is NM-J04a's row.
- Names below drop the "DebugArea Visual Lineup - " prefix.

Male, set 390 (733), level 1, `BS_JaffaMale`:

| Id | Name | Source | Seed | Spawn | Profile | C17 |
|---|---|---|---|---|---|---|
| 1455 | Bull Jaffa | 82 (J04a) | `et_lineup:154` | 13915 | as 82 | [L211](npc-completion.md) |
| 1456 | Asian Jaffa | 83 | `et_lineup:157` | 13916 | JP-unarmed-male | [L212](npc-completion.md) |
| 1457 | Cat Jaffa | 84 | `et_lineup:160` | 13917 | JP-unarmed-male | [L213](npc-completion.md) |
| 1458 | Cobra Jaffa | 85 | `et_lineup:163` | 13918 | JP-unarmed-male | [L214](npc-completion.md) |
| 1459 | Croc Jaffa | 86 | `et_lineup:166` | 13919 | JP-unarmed-male | [L215](npc-completion.md) |
| 1460 | Demon Jaffa | 87 | `et_lineup:169` | 13920 | JP-unarmed-male | [L216](npc-completion.md) |
| 1461 | Dragon Jaffa | 88 | `et_lineup:172` | 13921 | JP-unarmed-male | [L217](npc-completion.md) |
| 1462 | Eagle Jaffa | 89 | `et_lineup:175` | 13922 | JP-unarmed-male | [L218](npc-completion.md) |
| 1463 | Falcon Jaffa | 90 | `et_lineup:178` | 13923 | JP-unarmed-male | [L219](npc-completion.md) |
| 1464 | Horse Jaffa | 91 | `et_lineup:181` | 13924 | JP-unarmed-male | [L220](npc-completion.md) |
| 1465 | Hyena Jaffa (`WP_HandToHand_1A`) | 92 (J04a) | `et_lineup:184` | 13925 | as 92 | [L221](npc-completion.md) |
| 1466 | Jackal Jaffa | 93 | `et_lineup:187` | 13926 | JP-unarmed-male | [L222](npc-completion.md) |
| 1467 | Mayan Jaffa | 94 | `et_lineup:190` | 13927 | JP-unarmed-male | [L223](npc-completion.md) |
| 1468 | Morrigan Jaffa | 95 | `et_lineup:193` | 13928 | JP-unarmed-male | [L224](npc-completion.md) |
| 1469 | Naga Jaffa | 96 | `et_lineup:196` | 13929 | JP-unarmed-male | [L225](npc-completion.md) |
| 1470 | Praxis Jaffa | 97 | `et_lineup:199` | 13930 | JP-unarmed-male | [L226](npc-completion.md) |
| 1471 | Praxis 2 Jaffa | 98 | `et_lineup:202` | 13931 | JP-unarmed-male | [L227](npc-completion.md) |
| 1472 | Ra Jaffa | 99 | `et_lineup:205` | 13932 | as 99 | [L228](npc-completion.md) |
| 1473 | Standard Jaffa | 100 | `et_lineup:208` | 13933 | JP-unarmed-male | [L229](npc-completion.md) |
| 1474 | Savarog Jaffa | 101 | `et_lineup:211` | 13934 | JP-unarmed-male | [L230](npc-completion.md) |
| 1475 | Tiki Jaffa | 102 | `et_lineup:214` | 13935 | JP-unarmed-male | [L231](npc-completion.md) |
| 1482 | Viking Jaffa | 111 | `et_lineup:229` | 13942 | JP-unarmed-male | [L232](npc-completion.md) |
| 1483 | Ra Jaffa 2 | 142 | `et_lineup:232` | 13943 | as 142 | [L233](npc-completion.md) |
| 1484 | Ra's Officer (name_id 8920) | 143 | `et_lineup:235` | 13944 | as 143 | [L234](npc-completion.md) |

Male, set 4 (584, 710), `BS_JaffaMale`:

| Id | Name | Level | Armour | Weapon | name_id | Seed | Spawn | Source | Profile | C17 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1453 | SGC Jaffa | 1 | AR_J_Standard | WP_Staff_Plasma_4A | 8168 | `et_lineup:149` | 13913 | 34 (J04a) | JP-staff-male | [L210](npc-completion.md) |
| 1486 | Praxis Jaffa Guard | 50 | AR_J_Praxis | none | 8917 | `et_lineup:240` | 13946 | 160 (J04a) | JP-staff-noweapon | [L235](npc-completion.md) |
| 1488 | Mala'c | 15 | AR_J_Praxis | WP_Staff_Plasma_4A | 7590 | `et_lineup:245` | 13948 | 200 (J04a) | JP-staff-male | [L236](npc-completion.md) |
| 1489 | Bra'hin | 25 | AR_J_Ra | WP_Staff_Plasma_4A | 8356 | `et_lineup:248` | 13949 | 202 (J04a) | JP-staff-male | [L237](npc-completion.md) |
| 1490 | Ra's Jaffa Infiltrator | 24 | AR_J_Ra | WP_Staff_Plasma_4A | 7455 | `et_lineup:251` | 13950 | 203 (J04a) | JP-staff-male | [L238](npc-completion.md) |
| 1491 | Angry Jaffa | 50 | AR_J_Standard | WP_Staff_Plasma_4A | 8457 | `et_lineup:254` | 13951 | 206 (J04a) | JP-staff-male | [L239](npc-completion.md) |
| 1492 | Petbe (hostile) | 42 | AR_J_Praxis | WP_Staff_Plasma_4A | 7586 | `et_lineup:257` | 13952 | 221 (J04a) | JP-staff-male | [L240](npc-completion.md) |
| 1494 | DebugArea Arena Praxis Jaffa | 5 | AR_J_Praxis | WP_Staff_Plasma_4A | 8917 | `et_lineup:262` | 13954 | 1371 (J04a) | JP-staff-male | [L241](npc-completion.md) |

Sources of the set-4 clones are J04a rows, RECONSTRUCTED by name match (jaffa-family.md V13 table; the seed names, levels and name_ids agree). 1486 has set 4 and no weapon component (open item 3).

Female, set 390 (733), level 1, `BS_JaffaFemale`; source is the V8 row of the same name; profile `JP-unarmed-female`; C17 link for every row:

| Id | Name | Source | Seed | Spawn | C17 |
|---|---|---|---|---|---|
| 1497 | Asian Jaffa F | 112 | `et_lineup:270` | 13957 | [L242](npc-completion.md) |
| 1498 | Bull Jaffa F | 113 | `et_lineup:273` | 13958 | [L243](npc-completion.md) |
| 1499 | Cat Jaffa F | 114 | `et_lineup:276` | 13959 | [L244](npc-completion.md) |
| 1500 | Cobra Jaffa F | 115 | `et_lineup:279` | 13960 | [L245](npc-completion.md) |
| 1501 | Croc Jaffa F | 116 | `et_lineup:282` | 13961 | [L246](npc-completion.md) |
| 1502 | Demon Jaffa F | 117 | `et_lineup:285` | 13962 | [L247](npc-completion.md) |
| 1503 | Dragon Jaffa F | 118 | `et_lineup:288` | 13963 | [L248](npc-completion.md) |
| 1504 | Eagle Jaffa F | 119 | `et_lineup:291` | 13964 | [L249](npc-completion.md) |
| 1505 | Falcon Jaffa F | 120 | `et_lineup:294` | 13965 | [L250](npc-completion.md) |
| 1506 | Horse Jaffa F | 121 | `et_lineup:297` | 13966 | [L251](npc-completion.md) |
| 1507 | Hyena Jaffa F | 122 | `et_lineup:300` | 13967 | [L252](npc-completion.md) |
| 1508 | Jackal Jaffa F | 123 | `et_lineup:303` | 13968 | [L253](npc-completion.md) |
| 1509 | Mayan Jaffa F | 124 | `et_lineup:306` | 13969 | [L254](npc-completion.md) |
| 1510 | Morrigan Jaffa F | 125 | `et_lineup:309` | 13970 | [L255](npc-completion.md) |
| 1511 | Naga Jaffa F | 126 | `et_lineup:312` | 13971 | [L256](npc-completion.md) |
| 1512 | Praxis 2 F | 127 | `et_lineup:315` | 13972 | [L257](npc-completion.md) |
| 1513 | Praxis 1 F | 128 | `et_lineup:318` | 13973 | [L258](npc-completion.md) |
| 1514 | Standard Jaffa F | 129 | `et_lineup:321` | 13974 | [L259](npc-completion.md) |
| 1515 | Svarog Jaffa F | 130 | `et_lineup:324` | 13975 | [L260](npc-completion.md) |
| 1516 | Tiki Jaffa F | 131 | `et_lineup:327` | 13976 | [L261](npc-completion.md) |
| 1523 | Viking Female | 138 | `et_lineup:342` | 13983 | [L262](npc-completion.md) |
| 1524 | Clothed Jaffa Female 1 | 139 | `et_lineup:345` | 13984 | [L263](npc-completion.md) |

## 8. V14: passive Jaffa-bodied rows, no ability set

Group facts: faction 1, class mob, no ability set, no weapon component except 63861; F12 none; F13 none; F14 UNRESOLVED; F16 NULL; F26 loot NULL. Disposition "preserve passive: passive-current-unknown" ([roster-owners-excluded.md](roster-owners-excluded.md), NM-E17; list in [audit/jaffa-passive-1.md](../audit/jaffa-passive-1.md)). Profile: none (a passive row has no combat profile; `JP-neutral` is V12's, NM-J04a). F3 UNRESOLVED on every row. **No V14 row has a C17 row.** F7: none (no ability set; passive) (CURRENT CIMMERIA IMPLEMENTATION).

Named, vendor, civilian and template rows (event set 570 unless noted):

| Id | Name | Body | Lvl | Notes | Seed | Spawns (world) | Category |
|---|---|---|---|---|---|---|---|
| 30 | Teal'c | M | 1 | `AR_H_SGC` + `NPC_Jaffa`; speaker 2316; name_id 7908; ammo Bullet_Default | `et:52` | 53 (58) | Named story character |
| 54 | Moh'Katan | F | 50 | `NPC_Jaffa`; speaker 945; name_id 8259 | `et:83` | 120 (8), 343 (68), 8005 (62) | Named story character |
| 59 | Bra'tak | M | 50 | `AR_JF_Clothing00` + `NPC_Jaffa`; speaker 2323; name_id 7429 | `et:140` | 8004 (62) | Named story character |
| 154 | JaffaFemale Template - DO NOT USE | F | 1 | | `et:402` | none | Unused or obsolete |
| 155 | JaffaMale Template - DO NOT USE | M | 1 | | `et:364` | none | Unused or obsolete |
| 163 | Petbe | M | 42 | `AR_J_Praxis`; name_id 7586; no event set | `et:433` | 223 (57) | Named story character |
| 441 | Dakara E1 - Rak'nor | M | 50 | `AR_J_Standard`; speaker 2956; name_id 26720; template respawn 300 | `et_dk:82` | 8006 (61) | Named story character |
| 2306 | Beta E1 - Ras'nor | M | 50 | speaker 716; name_id 7374; template respawn 300 | `et_b1:83` | 23110 (23) | Named story character |
| 2307 | Beta E1 - Sick Nine Peaks Warrior | M | 5 | name_id 7414; template respawn 300 | `et_b1:89` | 23111-23113 (23) | Civilian |
| 2309 | Beta E1 - Jaffa Non Combatant | M | 50 | name_id 7409; template respawn 300 | `et_b1l:27` | 23170-23172 (23) | Civilian |
| 63801 | Union Omega - Bra'tac | M | 50 | speaker 2323 | `et_uo:17` | 63801 (80) | Named story character |
| 63802 | Union Omega - Teal'c | M | 1 | speaker 2316 | `et_uo:18` | 63802 (80) | Named story character |
| 63808 | Union Omega - Jaffa Trainer | M | 1 | interaction_type 128; trainer list 1; `use_cover` false | `et_uo:88` | 63808 (18) | Vendor or trainer |
| 63831-63834 | Union Omega - Jaffa Weapons Tier 1-4 | M | 1 | interaction_type 16384; buy lists 63808-63811; sell list 2; `use_cover` false | `et_uo:37-40` | 63831: 63853, 63857; 63832-63834: 63854-63856 (18) | Vendor or trainer |
| 63835-63838 | Union Omega - Jaffa Armor Tier 1-4 | M | 1 | interaction_type 8192; buy lists 63812-63815; `use_cover` false | `et_uo:54-57` | 63835: 63859, 63863; 63836-63838: 63860-63862 (18) | Vendor or trainer |
| 63839 | Union Omega - Jaffa Crafting Biomedical | M | 1 | interaction_type 262144; buy list 63817 | `et_uo:71` | 63968 (18) | Vendor or trainer |
| 63840 | Union Omega - Jaffa Crafting Electronics | M | 1 | interaction_type 2097152; buy list 63818 | `et_uo:72` | 63969 (18) | Vendor or trainer |
| 63841 | Union Omega - Jaffa Crafting Power Systems | M | 1 | interaction_type 524288; buy list 63819 | `et_uo:73` | 63970 (18) | Vendor or trainer |
| 63842 | Union Omega - Jaffa Crafting Materials | M | 1 | interaction_type 1048576; buy list 63820 | `et_uo:74` | 63971 (18) | Vendor or trainer |
| 63861 | Union Omega - Free Jaffa Warrior | M | 1 | `WP_Staff_Plasma_4A`, no ability set; ammo Bullet_Default; name_id 26723 | `et_uo:136` | 63892-63897 (18) | UNRESOLVED: Friendly combatant or Civilian (open item 5) |

Spawn respawn: 120, 53, 63801-63971 NULL; the other named spawns 30. Spawn files: `sp` (53, 120, 223, 343), `spawnlist_dakara_e1.sql` (8004-8006), `spawnlist_beta_e1_ninepeaks.sql` (23110-23113), `spawnlist_beta_e1_life.sql` (23170-23172), `sp_uo` (63801-63971). F6 rank: none proposed; these do not fight.

Lineup copies of passive rows (`et_lineup`, faction 1, no event set, one spawn in world 1300, respawn NULL). Category Visual reference (PROPOSAL), except the Unas copies, which are Unas (separate family) and out of Jaffa scope:

| Id | Name | Body | Lvl | Source | Seed | Spawn | Category |
|---|---|---|---|---|---|---|---|
| 1452 | Teal'c (name_id 7908) | M | 1 | 30 | `et_lineup:146` | 13912 | Visual reference |
| 1454 | Bra'tak | M | 50 | 59 | `et_lineup:151` | 13914 | Visual reference |
| 1476 | Unas_1 | M | 1 | 105 | `et_lineup:216` | 13936 | Unas (separate family) |
| 1477 | Unas_2 | M | 1 | 106 | `et_lineup:218` | 13937 | Unas (separate family) |
| 1478 | Unas_3 | M | 1 | 107 | `et_lineup:220` | 13938 | Unas (separate family) |
| 1479 | Unas_4 | M | 1 | 108 | `et_lineup:222` | 13939 | Unas (separate family) |
| 1480 | Unas_5 | M | 1 | 109 | `et_lineup:224` | 13940 | Unas (separate family) |
| 1481 | Unas_6 | M | 1 | 110 | `et_lineup:226` | 13941 | Unas (separate family) |
| 1485 | JaffaMale Template - DO NOT USE | M | 1 | 155 | `et_lineup:237` | 13945 | Visual reference |
| 1487 | Petbe | M | 42 | 163 | `et_lineup:242` | 13947 | Visual reference |
| 1493 | Debug Area - Training Dummy L1 (`AR_J_Standard`, name_id 8168) | M | 1 | 1310 (J04a) | `et_lineup:259` | 13953 | Visual reference |
| 1495 | AR_J_Ra.BS_RaJaff (no template) | `AR_J_Ra.BS_RaJaff` | 1 | none | `et_lineup:264` | 13955 | Visual reference |
| 1496 | Moh'Katan | F | 50 | 54 | `et_lineup:267` | 13956 | Visual reference |
| 1517 | Unas 1 Female | F | 1 | 132 | `et_lineup:329` | 13977 | Unas (separate family) |
| 1518 | Unas 2 Female | F | 1 | 133 | `et_lineup:331` | 13978 | Unas (separate family) |
| 1519 | Unas 3 Female | F | 1 | 134 | `et_lineup:333` | 13979 | Unas (separate family) |
| 1520 | Unas 4 Female | F | 1 | 135 | `et_lineup:335` | 13980 | Unas (separate family) |
| 1521 | Unas 5 Female | F | 1 | 136 | `et_lineup:337` | 13981 | Unas (separate family) |
| 1522 | Unas 6 Female | F | 1 | 137 | `et_lineup:339` | 13982 | Unas (separate family) |
| 1525 | JaffaFemale Template - DO NOT USE | F | 1 | 154 | `et_lineup:347` | 13985 | Visual reference |

Source by name match, RECONSTRUCTED. 1495's name says "no template", but the row exists and uses a body set no other in-scope row uses (open item 6). 1493 matches 1310 "Debug Area - Training Dummy L1" (J04a, RECONSTRUCTED by name, armour, level and name_id 8168); it also shares name_id 8168 with 1453 "SGC Jaffa".

## 9. V15: player pets

Group facts: `et`; class pet, faction 1, level 1, `BS_JaffaMale` with `AR_J_Praxis` parts, no weapon component, event set 570, flags 1024, `use_cover` false, `move_speed` 0.9 (the only F16 value in scope). No placed spawn: summoned by ability (`db/resources/Entities/Seed/pet_summons.sql:16-17`, one active each, Servant Lord roster per D-PT04). F3 does not apply (the player's pet). F14, F26 UNRESOLVED. Category: Pet. Profile: `JP-staff-noweapon` (PROPOSAL: staff set, no staff mesh; same gap as 1486, open item 3). F7: UNRESOLVED (staff set 351 or 352 with no staff mesh, open item 3; pet behaviour is outside this roster).

| Id | Name | Set | F12 | F13 | name_id | Summoned by | Seed | C17 |
|---|---|---|---|---|---|---|---|---|
| 351 | Jaffa Soldier | 351 | 584, 710 | 1652 Double Blast | 8087 | 1643 Summon Jaffa | `et:1246` | [L168](npc-completion.md) (family "companions and pets", NM-E06) |
| 352 | Jaffa Prime | 352 | 584, 710 | 1654 Focus Degeneration | 28892 | 1645 Summon Prime | `et:1250` | [L169](npc-completion.md) (family "companions and pets", NM-E06) |

## 10. Counts

| Variant | Rows | With C17 row |
|---|---|---|
| V7 | 19 | 19 |
| V8 | 22 | 22 |
| V9 | 4 | 4 |
| V10 | 3 | 3 |
| V11 | 12 | 12 |
| V13 | 54 | 54 |
| V14 | 46 | 0 |
| V15 | 2 | 2 |
| **Total** | **162** | **116** |

## 11. Open items

1. **V7, V8, V9 category.** Their only placement is a NEUTRAL-pinned gallery spawn in the Debug Area, so they are "Debug clone" (registry § 3: "spawns hostile in a placed encounter" is not met). If the owner wants them "Hostile enemy" or "Visual reference", J7 changes the cell. Labelled PROPOSAL.
2. **Unas in C17.** C17 files the 12 Unas templates under family "Jaffa", owner NM-E03. This roster makes them their own family. The J7 C17 owner decides whether to move the family cell; this packet does not touch C17.
3. **Staff set with no staff mesh.** Lineup 1486 and pets 351 and 352 carry staff abilities 584 and 710 with no weapon component. What the client draws for a staff shot without a staff is UNRESOLVED (a lab question, not answered here). Candidate key `JP-staff-noweapon`.
4. **1492 "Petbe (hostile)".** It has set 4 and a staff, as does its source 221 (same name, level 42, name_id 7586); passive 163 "Petbe" (no set, no staff) is a different template. Which kit Petbe should have is UNRESOLVED.
5. **63861 Free Jaffa Warrior.** It carries a staff, has no ability set and has six placed spawns in world 18. It is passive by disposition. Whether it should fight (like Dakara's 444 Free Jaffa Warrior, which has a C17 row) is UNRESOLVED. If it should, it needs a C17 row: candidate for J7.
6. **1495.** The name says "no template", but the template row exists with body set `AR_J_Ra.BS_RaJaff`. Whether that body set exists in the client is not checked (no client read in this packet).
7. **No seed source for F14 or F26** on any of the 162 rows, nor for F16 on 160 of them (only pets 351 and 352 have `move_speed`). They stay UNRESOLVED until original stats or loot data are found.
8. **Needed but missing C17 rows:** none for V7-V13 or V15. V14 needs none while passive; 63861 is the only candidate (item 5).
