# NPC combat V2: batch spec (NR-10)

Type: campaign spec. Audience: wave 2-4 packet agents and reviewers. Written by the architect on 2026-11-28, after the owner answered D-NR6, D-NR7 and D-NR10 (all option A) and V1.1 D-NX4-8.
Ledger: [README.md](README.md). Packets: [work-packets-batches.md](work-packets-batches.md) (waves 2-3) and [work-packets-w4-w6.md](work-packets-w4-w6.md) (waves 4-6). Rules and contract: [work-packets.md](work-packets.md).

Every packet section in work-packets-batches.md repeats the rows and values it needs from here, so a packet agent does not need this file. This file is the single source a reviewer checks them against.

**Row locations.** Line numbers are those of the integration head 61b6aa273. Each C5 comment a packet adds pushes the rows below it down by one line, so a packet finds its row by `VALUES (<id>,` and treats the line number as a hint. Files without a folder are in `db/resources/Entities/Seed/`.

## 1. Findings that change the plan

| # | Finding | Effect |
|---|---|---|
| S1 | The V1 lineup guard `debug_area_lineup_live_db_actors_are_display_copies_only` (`crates/cell-catalog/src/cell/spawner/tests/live_db_debug_area_lineup.rs:213`) requires `ability_set_id IS NULL` on every lineup template. D-NR4 gives lineup actors their source's set, and V1.1 NX-13 sets lineup 1570, so the first lineup edit would turn CI red. | NR-11 relaxes the guard: a lineup set must equal the set of the source its spawn tag names (`DebugArea_VisualLineup_<source>`). Every lineup edit, NX-13 included, merges after NR-11. |
| S2 | `weapon-map.md` line 44 says the auto-attack effects 774, 657, 1381, 1378 and 1350 already deal damage through the NVP pipeline. They have no script and no `HealthDamage`/`FocusDamage` NVP, so they apply nothing (`NvpPlanner::add`, `effect_scripts.rs:133`). | NR-11 seeds their NVPs (§ 3). The weapon-map line is corrected in NR-11's Findings, not in the file (R9 keeps NR-04's doc). |
| S3 | The B1 world templates are faction 1, 3 or 9, friendly to players, so no B1 world spawn fights a player. | NR-12's fight test clones the V1 `probe()` (template 4, hostile) with a B1 template's abilities and components. NR-36 adds a hostile Debug Area clone (template 1395) for the lab. |
| S4 | Lineup 1411 (source 15) and 1450 (source 219) mirror V1 set 1, not a new pistol set. No B1 world template carries a pistol. | Set 365 is not seeded and stays reserved. NR-12 owns 1411 and 1450 because they sit between its B1 lineup rows. |
| S5 | D-NR7 moves templates 210 and 211 from set 5 to set 4. The Harset guard `HARSET_SET_PROBE_TEMPLATES` (`crates/cell-combat/src/cell/spawner_tests/harset/mod.rs:95-97`) uses template 210 as its set-5 probe. | NR-32b re-bases that probe on a synthetic set-5 record and keeps set 5 seeded. |
| S6 | The Straegis Beacon (77, lineup 1568) had no attack in the client: NR-08 found only pet and aura abilities. | D-NR13 (Decided, owner 2026-11-28): the Beacon attacks. NR-37 arms 77 and 1568 with set 386 = 3510 (RECONSTRUCTED, NR-34r § 4). |
| S7 | `is_stationary` stops movement only; a stationary NPC still picks targets and fires (`npc_ai/fight.rs:285`). Lineup actors stay passive through faction 1 alone. | Twilla (D-NR10) is stationary and fights. NR-25 sets `is_stationary` on its Z14 spawn 14344. |
| S8 | Template 69 Malfunctioning Drone is faction 1, so its Z14 pen 14347 never attacks a player. Templates 210, 1404, 1406 and 63861 are faction 1 too. | NR-13 fight-tests 69 through a probe, and NR-40 grades pen 14347 "passive, as designed". NR-32a uses a probe for 1404. Changing a faction is out of scope. |
| S9 | NR-11's mirror guard fails when a lineup row carries a set its source lacks. Lineup 1535 and 1536 mirror 210 and 211; the NR-26 rows mirror B7 templates. | A lineup row merges with or after its source: 1535 and 1536 move to NR-32b, and NR-26a and NR-26b follow NR-33a. |

## 2. Ability sets

| Set | Abilities | For | File (packet) | Class |
|---|---|---|---|---|
| 365 | none (reserved) | was the pistol set; S4 | n/a | n/a |
| 366 | 559, 595 | B1 assault rifle and SMG humans | `Abilities/Seed/ability_sets_npc_v2.sql` (NR-11) | STRONGLY INFERRED (weapon-map.md) |
| 367-372 | reserved | | | |
| 373 | 1216 | Malfunctioning Drone 69, lineup 1565 (DroneTank 1563 stays NULL: NoTemplate tag, NR-13) | same file (NR-11) | STRONGLY INFERRED (NR-06) |
| 374 | 1216, 1209 | Ancient Drone 81, lineup 1566 | same file (NR-11) | STRONGLY INFERRED (NR-06) |
| 375 | 1216, 1186 | BattleWalker 70, lineup 1569 | same file (NR-11) | STRONGLY INFERRED (NR-06) |
| 380 | 983 | AMBRat 74, lineup 1554 | same file (NR-11) | RECONSTRUCTED (NR-05) |
| 381 | 983 | Carnosaur 71, lineup 1559 | same file (NR-11) | RECONSTRUCTED (NR-05) |
| 382 | 1433 | Rhinolion 75, lineup 1560 | same file (NR-11) | RECONSTRUCTED (NR-05) |
| 383 | 1433 | Lenny 73, lineup 1556 | same file (NR-11) | RECONSTRUCTED (NR-06) |
| 384 | 1433, 1216 | Twilla Tree 80, lineup 1561 (D-NR10) | same file (NR-11) | RECONSTRUCTED (D-NR10) |
| 385 | 221 | Straegis Fighter 78, lineup 1567 | `Abilities/Seed/ability_sets_npc_v2_straegis.sql` (NR-31) | RECONSTRUCTED (NR-08 § 4) |
| 386 | 3510 | Straegis Beacon 77, lineup 1568 | `Abilities/Seed/ability_sets_npc_v2_straegis.sql` (NR-37) | RECONSTRUCTED (NR-34r § 4) |
| 390 | 733 | B7 unarmed hostile humanoids (D-NR6) | same file as 366 (NR-11) | STRONGLY INFERRED (D-NR6, NR-07) |
| 391-399 | reserved | | | |

V1 sets reused, with no new rows: set 1 (lineup 1411, 1450), set 3 (lineup 1412, 1426, 1438, 1448; NR-12 ruling), set 2 (lineup 1564), set 4 (B2 Jaffa, and B6 Goa'uld under D-NR7), set 6 (lineup 1555).

- No set holds 592.
- Effect 1092 (983 Bite) is V1.1 NX-17's. NR-14 and NR-22 start only once NX-17 is in the integration branch, and no V2 packet edits effect 1092.
- `\ir` anchors in `db/database.sql`: the NR-11 sets file after `\ir resources/Archetypes/Seed/racial_paradigm.sql` (line 298); the NR-31 file directly after NR-11's line. V1.1 owns the anchors after lines 281, 284, 286, 310 and 356; these two leave at least one unchanged line from each.

## 3. Effect NVPs (NR-11)

New file `Effects/Seed/effect_nvps_npc_v2.sql`, its `\ir` line after `\ir resources/Abilities/Seed/ammo_modifiers_incendiary.sql` (line 312). Row shape: `INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (490, 774, 'HealthDamage', '10');`

| NVP ids | Effect | Ability | HealthDamage | FocusDamage | Source of the numbers |
|---|---|---|---|---|---|
| 490, 491 | 774 | 733 Fists Melee AA | 10 | 100 | `effect_desc` |
| 492, 493 | 657 | 595 melee AA | 10 | 100 | `effect_desc` |
| 494, 495 | reserved (708's effect 734; set 365 is not seeded) | | | | |
| 496, 497 | 1381 | 1216 | 15 | 150 | `effect_desc` |
| 498, 499 | 1378 | 1209 | 10 | 100 | `effect_desc` |
| 500, 501 | 1350 | 1186 | 15 | 125 | `effect_desc` |

502-549 stay reserved. Effects 9180-9219, abilities 3510-3549, event sets 1560-1599 and sequences 3050-3099 are not used: every batch reuses a seeded ability and its presentation.

## 4. Template rows by packet

`ent` is `entity_templates.sql`, `lineup` is `entity_templates_debug_area_lineup.sql`, `npcs` is `entity_templates_debug_area_npcs.sql`, `lords` is `entity_templates_lords.sql`, `uo` is `entity_templates_union_omega.sql`.

| Packet | Rows (id at file:line) | Set |
|---|---|---|
| NR-12 (B1) | ent: 10:35, 174:560, 175:561, 178:568, 187:587, 188:588, 419:1104, 425:1106; npcs: 1331:31; lineup: 1410:48, 1433:94, 1434:96, 1436:100 | 366 |
| NR-12 (mirror) | lineup: 1411:50, 1450:129 (1); 1412:52, 1426:80, 1438:104, 1448:125 (3), per [worknotes/NR-12-ruling.md](worknotes/NR-12-ruling.md) | 1, 3 |
| NR-13 (B3) | ent: 70:107, 69:111, 81:162; lineup: 1565:367 (373), 1564:365 (2), 1566:369 (374), 1569:375 (375); 1563 (DroneTank, NoTemplate tag) stays NULL (NR-13 deviation) | 375, 373, 374 |
| NR-14 (AMBRat) | ent: 74:141; lineup: 1554:344 | 380 |
| NR-21 (B2) | ent: 35:43, 34:77; lords: 1406:30; lineup: 1453:136, 1488:206, 1489:208, 1490:210, 1491:212, 1492:214, 1494:218 | 4 |
| NR-22 (Carnosaur) | ent: 71:109; lineup: 1559:354 | 381 |
| NR-23 (Rhinolion) | ent: 75:156; lineup: 1560:356 | 382 |
| NR-24 (Lenny) | ent: 73:113; lineup: 1556:348. 1557 (baby) stays NULL | 383 |
| NR-25 (Twilla) | ent: 80:158; lineup: 1561:358; spawn 14344 `is_stationary` true | 384 |
| NR-31 (Fighter) | ent: 78:172; lineup: 1567:371 | 385 |
| NR-32a (Goa'uld) | lords: 1404:28; lineup: 1545:323 | 4 |
| NR-32b (Harset Goa'uld) | ent: 210:790, 211:800; lineup: 1535:302, 1536:304 (S9) | 4 |
| NR-33a (B7, ent) | ent, lines 139-288: 82-102, 111-131, 138, 139, 142, 143, 144, 151, 152 (49 rows; Unas 105-110 excluded) | 390 |
| NR-33b (B7, npcs) | npcs: 1340:34, 1341:35, 1342:36, 1343:37 | 390 |
| NR-26a (lineup) | lineup, lines 86-202: 1429, 1430, 1455-1475, 1482-1484 (390); 1486 (4) | as shown |
| NR-26b (lineup) | lineup, lines 225-346: 1497-1516, 1523, 1524 (390); 1555 (6) | as shown |

V1.1 rows in the same files: NX-13 owns 79 (ent :160) and lineup 1570 (:377); NX-17 owns 72 (ent :115) and leaves lineup 1558 (:352) NULL.

**Hold fire (NR-34 pins, no seed edit).** Unas 105-110 and 132-137; Android lineup 1562; the "other" family 22, 36, 147, 173, 412, 17, 42, 43, 44, 1400-1403, 1526-1534 and 1538-1544; the training dummies 1310-1314; the neutrals 1332 and 1333; lineup 1537 (the pet look, set 353 on its source) and 1415; lineup 1557 and 1558. Each resolves `Unresolved` today. A row an owner decision later arms leaves this table in the packet that arms it.

## 5. Adjacency (C3)

Two packets that run at the same time edit rows with at least one unchanged line between them; a C5 comment goes directly above its INSERT (after any `-- source` comment), so it never touches the line above.

- Wave 2: NR-13's 81 (:162) and V1.1 NX-13's 79 (:160) have line 161 between them; NR-13's 1569 (:375) and NX-13's 1570 (:377) have the source comment at 376 between them. NR-12, NR-13 and NR-14 share no neighbourhood.
- Wave 3: NR-22 71 (:109), NR-24 73 (:113) and NX-17 72 (:115) are each two lines apart; NR-23 75 (:156) and NR-25 80 (:158) have line 157 between them; the lineup rows 1556, 1559, 1560 and 1561 (:348-358) alternate with source comments. NR-21's rows are clear of all of them.
- Wave 4: NR-26a (lines 86-202) and NR-26b (225-346) both edit `roster/lineup.rs`, so they run in sequence. NR-33a and NR-33b both edit `roster/unarmed.rs`, and NR-32a and NR-32b both edit `roster/goauld.rs`, so each pair runs in sequence. `entity_templates.sql` puts a blank line between rows, so NR-31's 78 (:172) sits between NR-33a's 85 (:170) and 91 (:174) with a blank line on each side, and merges cleanly. NR-32b's lineup rows (:302, :304) are 23 lines from NR-26b's nearest (1524, :279) and clear of NR-32a's 1545 (:323).
- `roster/mod.rs` is NR-03's; only NR-36 edits it after that.

## 6. Debug Area representatives (NR-36)

| Spawn | Template | Batch | Fight-tested by |
|---|---|---|---|
| 14360 | 1395, a new hostile clone of 174 (faction 10, set 366), in a new `entity_templates_debug_area_roster.sql` | B1 | NR-36 |
| 14361 | 34 | B2 | NR-21 (template), NR-36 (spawn row) |
| 14362 | 211 | B6 | NR-32b (template), NR-36 (spawn row) |
| 14363 | 82 | B7 | NR-33a (template), NR-36 (spawn row) |

Tags `DebugArea_NR_Human_Firearm`, `DebugArea_NR_Jaffa_Staff`, `DebugArea_NR_Goauld_Ribbon`, `DebugArea_NR_Unarmed_Fists`; world 1300, `respawn_secs` 20, aggressive. Template 1396 is NR-41a's hostile drone (spawn 14364, outside this table); 1397-1399 stay reserved.

## 7. Dependencies

| Packet | Needs in the integration branch |
|---|---|
| NR-11 | nothing (dispatchable now) |
| NR-12 | NR-11, NR-03 (its roster stub file) |
| NR-13 | NR-11, NR-03 |
| NR-14 | NR-11, NR-03, V1.1 NX-17 |
| NR-15 | NR-12 |
| NR-21..25 | wave 2; NR-22 also NX-17 |
| NR-31 | wave 3, NR-08 |
| NR-32a, NR-33a, NR-34, NR-36 | wave 3 (wave 4a) |
| NR-32b | NR-32a |
| NR-33b, NR-26a | NR-33a |
| NR-26b | NR-26a |
| NR-35 | every other wave 4 packet |
| V1.1 NX-13 | NR-11 (S1), as well as its own V1.1 dependencies |
