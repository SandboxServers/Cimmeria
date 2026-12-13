# NPC combat master: completion matrix, templates in the `entity_templates_debug_area_*.sql` files

> Seed-derived inventory (CURRENT CIMMERIA IMPLEMENTATION, read from `db/resources/` at main 3f87b7e1f). Columns and the open fields: [completion-matrix.md](completion-matrix.md). Every column not shown here is UNRESOLVED until the packets in the last column (and the per-field packets of the legend) resolve it.

## Humans (armed and unarmed) (22)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1331 | DebugArea - Friendly (faction 9 Friendly_Ambient) (t7552) | human | ? 9 | 1 | BS_HumanMale | WP_SMG_1A | 366: 559, 595 | 570 | - | - | 1300:2 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1341 | DebugArea - Wanderer (t7514) | human | H 10 | 1 | BS_HumanMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1370 | DebugArea Arena Op-CORE Soldier (t7552) | human | F 3 | 5 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:2 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1372 | DebugArea Arena NID Guard (t7417) | human | H 10 | 5 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:3 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1373 | DebugArea Arena Green Sniper (t7916) | human | ? 27 | 5 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:2 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1374 | DebugArea Arena Yellow Faction (t7927) | human | ? 29 | 5 | BS_HumanFemale | WP_Pistol_1A | 1: 579 | 570 | - | - | 1300:2 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1375 | DebugArea Cover Rifleman (t7417) | human | H 10 | 5 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:3 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1376 | DebugArea Death Test NID Operative (t7581) | human | H 10 | 31 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:4 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1377 | DebugArea Respawn Timer Target (t6961) | human | H 10 | 1 | BS_HumanMale | WP_Pistol_1A | 1: 579 | 570 | - | - | 1300:2 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1395 | Debug Area - NR Firearm Human (t7552) | human | H 10 | 4 | BS_HumanMale | WP_SMG_1A | 366: 559, 595 | 570 | - | - | 1300:1 | P18 F2 NT0 (s14360) | NM-E02, NM-C04 |
| 1410 | DebugArea Visual Lineup - Col Marsh (pet) (t7569) | human | F 1 | 30 | BS_HumanMale | WP_SMG_1A | 366: 559, 595 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1411 | DebugArea Visual Lineup - Cellblock Guard (t6961) | human | F 1 | 1 | BS_HumanMale | WP_Pistol_1A | 1: 579 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1412 | DebugArea Visual Lineup - NID Guard (t7417) | human | F 1 | 1 | BS_HumanMale | WP_SMG_1A | 3: 559 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1426 | DebugArea Visual Lineup - NID Guard - Castle outside (t7417) | human | F 1 | 1 | BS_HumanMale | WP_SMG_1A | 3: 559 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1429 | DebugArea Visual Lineup - Lucian - Blue Faction Scientist (t7912) | human | F 1 | 1 | BS_HumanMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1430 | DebugArea Visual Lineup - Lucian - Slum Dweller (t7920) | human | F 1 | 1 | BS_HumanMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1433 | DebugArea Visual Lineup - Castle_OpCoreSoldier (t7552) | human | F 1 | 4 | BS_HumanMale | WP_SMG_1A | 366: 559, 595 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1434 | DebugArea Visual Lineup - Castle_OpCoreSoldier_Wander (t7552) | human | F 1 | 4 | BS_HumanMale | WP_SMG_1A | 366: 559, 595 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1436 | DebugArea Visual Lineup - Castle_SgtStanton (t7036) | human | F 1 | 50 | BS_HumanMale | WP_SMG_1A | 366: 559, 595 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1438 | DebugArea Visual Lineup - Opheltes (t7068) | human | F 1 | 50 | BS_HumanMale | WP_SMG_1A | 3: 559 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1448 | DebugArea Visual Lineup - Castle_Muelbach (t6965) | human | F 1 | 1 | BS_HumanFemale | WP_SMG_1A | 3: 559 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 1450 | DebugArea Visual Lineup - Storage Lo'taur (t29463) | human | F 1 | 50 | BS_HumanFemale | WP_Pistol_1A | 1: 579 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |

## Jaffa (64)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1333 | DebugArea - Neutral Jaffa (faction 10, spawn pinned NEUTRAL) (t7409) | jaffa | H 10 | 1 | BS_JaffaMale | - | no set: none | 570 | - | - | 1300:2 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1340 | DebugArea - Patroller (t7405) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1342 | DebugArea - Leash test (t7406) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1343 | DebugArea - Assist trio (t7509) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:3 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1371 | DebugArea Arena Praxis Jaffa (t8917) | jaffa | F 3 | 5 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1380 | DebugArea Ref Praxis Jaffa Guard (t8917) | jaffa | H 10 | 5 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 1300:1 | P9 F5 NT0 (s14303) | NM-E03, NM-C04 |
| 1381 | DebugArea Ref Praxis Jaffa Lieutenant (t8918) | jaffa | H 10 | 5 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 1300:1 | P10 F4 NT0 (s14304) | NM-E03, NM-C04 |
| 1382 | DebugArea J3 TEST Staff Jaffa Female (no name_id) | jaffa | H 10 | 5 | BS_JaffaFemale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1383 | DebugArea J3 TEST Staff Jaffa Cover (no name_id) | jaffa | H 10 | 5 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1406 | Debug Area - Ra's Jaffa (t7455) | jaffa | F 1 | 30 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1453 | DebugArea Visual Lineup - SGC Jaffa (t8168) | jaffa | F 1 | 1 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1455 | DebugArea Visual Lineup - Bull Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1456 | DebugArea Visual Lineup - Asian Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1457 | DebugArea Visual Lineup - Cat Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1458 | DebugArea Visual Lineup - Cobra Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1459 | DebugArea Visual Lineup - Croc Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1460 | DebugArea Visual Lineup - Demon Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1461 | DebugArea Visual Lineup - Dragon Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1462 | DebugArea Visual Lineup - Eagle Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1463 | DebugArea Visual Lineup - Falcon Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1464 | DebugArea Visual Lineup - Horse Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1465 | DebugArea Visual Lineup - Hyena Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | WP_HandToHand_1A | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1466 | DebugArea Visual Lineup - Jackal Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1467 | DebugArea Visual Lineup - Mayan Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1468 | DebugArea Visual Lineup - Morrigan Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1469 | DebugArea Visual Lineup - Naga Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1470 | DebugArea Visual Lineup - Praxis Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1471 | DebugArea Visual Lineup - Praxis Jaffa 2 (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1472 | DebugArea Visual Lineup - Ra Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1473 | DebugArea Visual Lineup - Standard Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1474 | DebugArea Visual Lineup - Savarog Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1475 | DebugArea Visual Lineup - Tiki Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1482 | DebugArea Visual Lineup - Viking Jaffa (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1483 | DebugArea Visual Lineup - Ra Jaffa 2 (no text) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1484 | DebugArea Visual Lineup - Ra's Officer (t8920) | jaffa | F 1 | 1 | BS_JaffaMale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1486 | DebugArea Visual Lineup - Praxis Jaffa Guard (t8917) | jaffa | F 1 | 50 | BS_JaffaMale | - | 4: 584, 710 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1488 | DebugArea Visual Lineup - Mala'c (t7590) | jaffa | F 1 | 15 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1489 | DebugArea Visual Lineup - Bra'hin (t8356) | jaffa | F 1 | 25 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1490 | DebugArea Visual Lineup - Ra's Jaffa Infiltrator (t7455) | jaffa | F 1 | 24 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1491 | DebugArea Visual Lineup - Angry Jaffa (t8457) | jaffa | F 1 | 50 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1492 | DebugArea Visual Lineup - Petbe (hostile) (t7586) | jaffa | F 1 | 42 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1494 | DebugArea Visual Lineup - DebugArea Arena Praxis Jaffa (t8917) | jaffa | F 1 | 5 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1497 | DebugArea Visual Lineup - Asian Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1498 | DebugArea Visual Lineup - Bull Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1499 | DebugArea Visual Lineup - Cat Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1500 | DebugArea Visual Lineup - Cobra Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1501 | DebugArea Visual Lineup - Croc Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1502 | DebugArea Visual Lineup - Demon Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1503 | DebugArea Visual Lineup - Dragon Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1504 | DebugArea Visual Lineup - Eagle Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1505 | DebugArea Visual Lineup - Falcon Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1506 | DebugArea Visual Lineup - Horse Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1507 | DebugArea Visual Lineup - Hyena Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1508 | DebugArea Visual Lineup - Jackal Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1509 | DebugArea Visual Lineup - Mayan Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1510 | DebugArea Visual Lineup - Morrigan Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1511 | DebugArea Visual Lineup - Naga Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1512 | DebugArea Visual Lineup - Praxis Jaffa 2 Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1513 | DebugArea Visual Lineup - Praxis Jaffa 1 Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1514 | DebugArea Visual Lineup - Standard Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1515 | DebugArea Visual Lineup - Svarog Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1516 | DebugArea Visual Lineup - Tiki Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1523 | DebugArea Visual Lineup - Viking Jaffa Female (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 1524 | DebugArea Visual Lineup - Clothed Jaffa Female 1 (no text) | jaffa | F 1 | 1 | BS_JaffaFemale | - | 390: 733 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |

## Goa'uld and lords (5)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1397 | Ashrak Assassin test variant of 211 (t7751) | goauld | H 10 | 1 | BS_GoauldMale | WP_Ribbon_Elec_1A | 4: 584, 710 | 570 | - | - | 1300:1 | NOT TESTED (NM-D11, s14365) | NM-E04, NM-D11 |
| 1404 | Debug Area - Morrigan (t7521) | goauld | F 1 | 50 | BS_GoauldFemale | WP_Ribbon_Elec_1A | 4: 584, 710 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E04, NM-C04 |
| 1535 | DebugArea Visual Lineup - Haughty Goa'uld (t8461) | goauld | F 1 | 50 | BS_GoauldMale | WP_Ribbon_Elec_1A | 4: 584, 710 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E04, NM-C04 |
| 1536 | DebugArea Visual Lineup - Ashrak Assassin (t7751) | goauld | F 1 | 43 | BS_GoauldMale | WP_Ribbon_Elec_1A | 4: 584, 710 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E04, NM-C04 |
| 1545 | DebugArea Visual Lineup - Debug Area - Morrigan (t7521) | goauld | F 1 | 50 | BS_GoauldFemale | WP_Ribbon_Elec_1A | 4: 584, 710 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E04, NM-C04 |

## Mechanical (10)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1396 | Debug Area - NR Hostile Drone (t7438) | mech | H 10 | 1 | MOB_Goauld_Drone | - | 373: 1216 | 570 | - | - | 1300:1 | P10 F7 NT0 (s14364) | NM-E05, NM-C02 |
| 1562 | DebugArea Visual Lineup - MOB_AN_Android.BS_AN_Android (no template) (no text) | mech | F 1 | 1 | MOB_AN_Android | - | no set: none | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C02 |
| 1563 | DebugArea Visual Lineup - MOB_CA_DroneTank.BS_MOB_DroneTank (no template) (no text) | mech | F 1 | 1 | MOB_CA_DroneTank | - | no set: none | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C02 |
| 1564 | DebugArea Visual Lineup - Prisoner retrieval unit (t7599) | mech | F 1 | 1 | MOB_CA_DroneTank | - | 2: 221 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C02 |
| 1565 | DebugArea Visual Lineup - Malfunctioning Drone (t7438) | mech | F 1 | 1 | MOB_Goauld_Drone | - | 373: 1216 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C02 |
| 1566 | DebugArea Visual Lineup - Ancient Drone (t8128) | mech | F 1 | 1 | MOB_AncientDrone | - | 374: 1216, 1209 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C02 |
| 1567 | DebugArea Visual Lineup - Straegis Fighter (t8090) | mech | F 1 | 1 | MOB_StraegisFighter | - | 385: 221 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C02 |
| 1568 | DebugArea Visual Lineup - Straegis Beacon (t6979) | mech | F 1 | 1 | MOB_StraegisBeacon | - | 386: 3510 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C02 |
| 1569 | DebugArea Visual Lineup - BattleWalker (no text) | mech | F 1 | 1 | MOB_BattleWalker | - | 375: 1216, 1186 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C02 |
| 1570 | DebugArea Visual Lineup - Straegis Titan (t7135) | mech | F 1 | 1 | MOB_StraegisTitan | - | 360: 3500, 3501, 3502, 3503 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C02 |

## Organic creatures (8)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1554 | DebugArea Visual Lineup - AMBRat (t7940) | organic | F 1 | 1 | MOB_AMBRat | - | 380: 983 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C03 |
| 1555 | DebugArea Visual Lineup - ScavDog (no text) | organic | F 1 | 1 | MOB_ScavDog | - | 6: 1433 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C03 |
| 1556 | DebugArea Visual Lineup - Lenny (t7485) | organic | F 1 | 1 | MOB_Lenny | - | 383: 1433 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C03 |
| 1557 | DebugArea Visual Lineup - MOB_Lenny.BS_MOB_LennyBaby (no template) (no text) | organic | F 1 | 1 | MOB_Lenny | - | no set: none | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C03 |
| 1558 | DebugArea Visual Lineup - Horden (no text) | organic | F 1 | 1 | MOB_Horden | - | no set: none | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C03 |
| 1559 | DebugArea Visual Lineup - Carnosaur (t26846) | organic | F 1 | 1 | MOB_Carnosaur | - | 381: 983 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C03 |
| 1560 | DebugArea Visual Lineup - Rhinolion (no text) | organic | F 1 | 1 | MOB_Rhinolion | - | 382: 1433 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C03 |
| 1561 | DebugArea Visual Lineup - Twilla Tree (t26844) | organic | F 1 | 1 | MOB_TwillaTree | - | 384: 1433, 1216 | - | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E05, NM-C03 |

## Children and training dummies (4)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1310 | Debug Area - Training Dummy L1 (t8168) | dummy | H 10 | 1 | BS_JaffaMale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E06, NM-C04 |
| 1311 | Debug Area - Training Dummy L10 (t8168) | dummy | H 10 | 10 | BS_JaffaMale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E06, NM-C04 |
| 1312 | Debug Area - Training Dummy L25 (t8168) | dummy | H 10 | 25 | BS_JaffaMale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E06, NM-C04 |
| 1313 | Debug Area - Training Dummy L50 (t8168) | dummy | H 10 | 50 | BS_JaffaMale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E06, NM-C04 |
