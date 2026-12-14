# Debug Area combat spawn registry

> TEST ONLY / NOT TESTED LIVE. Nothing here was run in the game. Every row is read from the seed files.
> Audience: the tester who walks the Debug Area and the packet writers for NM-F03 and NM-F04.
> Layout and test route: [debug-area.md](../../../content/debug-area.md) (zones, spawn tables, `.gotolocation` routes).
> Ledger: [README.md](../README.md). Finding: NF-22.

## Evidence and status

| Claim | Evidence class | Status label |
|---|---|---|
| Spawn ids, templates, x/y/z, heading, respawn, stationary flag, aggression override | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed (seed files only; not played) |
| Aggro radius of a template with an `aggro_radius` value | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed (seed files only) |
| Aggro radius of a template with no `aggro_radius` value: `DEFAULT_AGGRO_RADIUS` 18 u | STRONGLY INFERRED | Strongly inferred (the default is in `crates/cell-world/src/cell/combat/aggression.rs`; not checked in a live fight) |
| Overlap flags (the pair geometry below) | RECONSTRUCTED | Reconstructed (computed from the table) |
| Zone per row | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed (zone is set by the file and spawn range; `set_name` is NULL on every Debug Area row) |

## Sources

- Spawn rows: `db/resources/Worlds/Seed/spawnlist_debug_area_combat.sql` (Z6, Z8, Z9), `..._reference.sql` (Z12), `..._creatures.sql` (Z13), `..._roster.sql` (Z14), and the combat rows of `..._npcs.sql` (yard hostiles, Z4; slope rows, Z5).
- Templates: `db/resources/Entities/Seed/entity_templates_debug_area_combat.sql` (1370-1377), `..._reference.sql` (1380-1381), `..._roster.sql` (1395-1396), `..._npcs.sql` (1340-1343), and the base `entity_templates.sql` for the other ids.
- Excluded: the enemy gallery rows (`DebugArea_Gallery_*`, 13300-13397) and the yard friendly and neutral rows (13200-13207). The gallery is display only and the yard rows are not hostile; both are outside the combat set.

## Registry

Teleport: each row shows a stop from the guide's [Combat test route](../../../content/debug-area.md#combat-test-route) (the layout proposal's Route order): outside every aggro radius, not the NPC's own coordinates. The x, y, z columns are the spawn's own coordinates.

Aggro radius `r` is in game units. `18*` marks a template with no `aggro_radius` value, so the default applies (STRONGLY INFERRED). `respawn` is the row's `respawn_secs` or the template's when the row sets none.

Stationary: no row is stationary except 14344 and 14346 in Z14 (marked in that table); every other row has `is_stationary` unset.

### Z6 arena (spawns 13600-13613)

| Spawn | Tag | Template | x | y | z | Heading | r | Respawn | Teleport |
|---|---|---|---|---|---|---|---|---|---|
| 13600 | DebugArea_Arena_Praxis1 | 1370 Op-CORE Soldier | 378 | -11.12 | -738 | -1.5708 | 28 | 30 | `stop 23: .gotolocation DebugArea 320 -10.81 -725` |
| 13601 | DebugArea_Arena_Praxis2 | 1371 Praxis Jaffa | 378 | -11.12 | -741 | -1.5708 | 28 | 30 | `stop 23: .gotolocation DebugArea 320 -10.81 -725` |
| 13602 | DebugArea_Arena_Praxis3 | 1370 Op-CORE Soldier | 378 | -11.12 | -744 | -1.5708 | 28 | 30 | `stop 23: .gotolocation DebugArea 320 -10.81 -725` |
| 13603 | DebugArea_Arena_NID1 | 1372 NID Guard | 354 | -11.12 | -738 | 1.5708 | 30 | 30 | `stop 23: .gotolocation DebugArea 320 -10.81 -725` |
| 13604 | DebugArea_Arena_NID2 | 1372 NID Guard | 354 | -11.12 | -741 | 1.5708 | 30 | 30 | `stop 23: .gotolocation DebugArea 320 -10.81 -725` |
| 13605 | DebugArea_Arena_NID3 | 1372 NID Guard | 354 | -11.12 | -744 | 1.5708 | 30 | 30 | `stop 23: .gotolocation DebugArea 320 -10.81 -725` |
| 13610 | DebugArea_Arena_Green1 | 1373 Green Sniper | 364 | -11.12 | -700 | -1.5708 | 26 | 30 | `stop 23: .gotolocation DebugArea 320 -10.81 -725` |
| 13611 | DebugArea_Arena_Green2 | 1373 Green Sniper | 364 | -11.12 | -696 | -1.5708 | 26 | 30 | `stop 23: .gotolocation DebugArea 320 -10.81 -725` |
| 13612 | DebugArea_Arena_Yellow1 | 1374 Yellow Faction | 343 | -11.12 | -700 | 1.5708 | 26 | 30 | `stop 23: .gotolocation DebugArea 320 -10.81 -725` |
| 13613 | DebugArea_Arena_Yellow2 | 1374 Yellow Faction | 343 | -11.12 | -696 | 1.5708 | 26 | 30 | `stop 23: .gotolocation DebugArea 320 -10.81 -725` |

Fight 1 is the NID squad against the Praxis squad. Fight 2 is the Green and Yellow pairs. The Z6 notes in the file give the sight and pull limits.

### Z8 cover course (spawns 13620-13622)

| Spawn | Tag | Template | x | y | z | Heading | r | Respawn | Teleport |
|---|---|---|---|---|---|---|---|---|---|
| 13620 | DebugArea_Cover_Rifleman1 | 1375 Cover Rifleman (use cover) | 166 | 6.7 | -930 | 1.5708 | 25 | 30 | `stop 3: .gotolocation DebugArea 135 6.68 -925` |
| 13621 | DebugArea_Cover_Rifleman2 | 1375 Cover Rifleman (use cover) | 142 | 6.7 | -958 | 1.9415 | 25 | 30 | `stop 3: .gotolocation DebugArea 135 6.68 -925` |
| 13622 | DebugArea_Cover_Rifleman3 | 1375 Cover Rifleman (use cover) | 181.33 | 6.58 | -964.62 | 0.1133 | 25 | 30 | `stop 3: .gotolocation DebugArea 135 6.68 -925` |

### Z9 death and respawn (spawns 13630-13641)

| Spawn | Tag | Template | x | y | z | Heading | r | Respawn | Teleport |
|---|---|---|---|---|---|---|---|---|---|
| 13630 | DebugArea_Death_Operative1 | 1376 NID Operative (lethal) | 466 | 13.33 | -911 | -1.5708 | 10 | 60 | `stop 30: .gotolocation DebugArea 455 14.77 -935` |
| 13631 | DebugArea_Death_Operative2 | 1376 NID Operative (lethal) | 466 | 13.91 | -915 | -1.5708 | 10 | 60 | `stop 30: .gotolocation DebugArea 455 14.77 -935` |
| 13632 | DebugArea_Death_Operative3 | 1376 NID Operative (lethal) | 466 | 14.25 | -919 | -1.5708 | 10 | 60 | `stop 30: .gotolocation DebugArea 455 14.77 -935` |
| 13633 | DebugArea_Death_Operative4 | 1376 NID Operative (lethal) | 469 | 12.86 | -913 | -1.5708 | 10 | 60 | `stop 30: .gotolocation DebugArea 455 14.77 -935` |
| 13640 | DebugArea_Respawn_Fast | 1377 Respawn Timer Target (neutral) | 430 | 9.86 | -910 | 2.2143 | 18* | 10 (row) | `stop 30: .gotolocation DebugArea 455 14.77 -935` |
| 13641 | DebugArea_Respawn_Slow | 1377 Respawn Timer Target (neutral) | 430 | 10.03 | -922 | 0.9273 | 18* | 30 (template) | `stop 30: .gotolocation DebugArea 455 14.77 -935` |

The two respawn targets are seeded neutral (`aggression_override` 3) and do not aggro.

### Z12 combat reference (spawns 14300-14306)

| Spawn | Tag | Template | x | y | z | Heading | r | Respawn | Teleport |
|---|---|---|---|---|---|---|---|---|---|
| 14300 | DebugArea_Ref_NID | 24 NID Guard | 100 | 5.38 | -860 | 1.5708 | 18* | 20 | `stop 7: .gotolocation DebugArea 75 5.19 -880` |
| 14301 | DebugArea_Ref_PRU | 4 Prisoner retrieval unit | 150 | -1.42 | -840 | 1.5708 | 18* | 20 | `stop 9: .gotolocation DebugArea 125 -3.96 -840` |
| 14302 | DebugArea_Ref_ScavDog | 76 ScavDog | 90 | 5.41 | -905 | 1.5708 | 18* | 20 | `stop 5: .gotolocation DebugArea 70 9.56 -920` |
| 14303 | DebugArea_Ref_JaffaGuard | 1380 Praxis Jaffa Guard | 40 | 5.38 | -890 | 1.5708 | 28 | 20 | `stop 6: .gotolocation DebugArea 75 5.19 -885` |
| 14304 | DebugArea_Ref_JaffaLieutenant | 1381 Praxis Jaffa Lieutenant | 40 | 5.25 | -900 | 1.5708 | 28 | 20 | `stop 6: .gotolocation DebugArea 75 5.19 -885` |
| 14305 | DebugArea_J3_StaffF | 1382 J3 TEST Staff Jaffa Female (debug clone, D-NM112) | 175 | 18.13 | -1025 | 1.5708 | 28 | 20 | - |
| 14306 | DebugArea_J3_StaffCover | 1383 J3 TEST Staff Jaffa Cover (walk-fire fixture, D-NM113) | 170 | -6.90 | -725 | 1.5708 | 28 | 20 | - |

### Z13 creatures (spawn 14320; 14321 removed, D-NM12)

| Spawn | Tag | Template | x | y | z | Heading | r | Respawn | Teleport |
|---|---|---|---|---|---|---|---|---|---|
| 14320 | DebugArea_NT_Titan | 79 Straegis Titan | 540 | 16.62 | -710 | -2.2866 | 18* | 30 | `stop 29: .gotolocation DebugArea 515 12.38 -710` |
| 14321 | REMOVED (D-NM12, NM-D14): DebugArea_NT_Horden | 72 Horden | 320 | -1.93 | -820 | -2.6891 | 18* | 30 | `stop 26: .gotolocation DebugArea 295 -4.54 -820` |

The Titan row sets no `aggression_override` (NULL, so the template default applies). The `40` on that row is its `loot_table_id` (the crystal drop, NX-13 and D-NX8 in the creatures file header), not an aggression value.

### Z14 roster (spawns 14340-14365)

All rows have a 20 s respawn and heading 3.1416. Stationary rows are marked.

| Spawn | Tag | Template | x | y | z | r | Stationary | Teleport |
|---|---|---|---|---|---|---|---|---|
| 14340 | DebugArea_NR_Creature_AMBRat | 74 AMBRat | -25 | 30.45 | -770 | 18* | no | `stop 16: .gotolocation DebugArea -25 31.65 -795` |
| 14341 | DebugArea_NR_Creature_Carnosaur | 71 Carnosaur | -20 | 33.16 | -725 | 18* | no | `stop 17: .gotolocation DebugArea -20 34.4 -700` |
| 14342 | DebugArea_NR_Creature_Rhinolion | 75 Rhinolion | -20 | 37.13 | -670 | 18* | no | `stop 18: .gotolocation DebugArea -20 36.79 -695` |
| 14343 | DebugArea_NR_Creature_Lenny | 73 Lenny | 5 | 16.10 | -800 | 18* | no | `stop 15: .gotolocation DebugArea -20 29.19 -800` |
| 14344 | DebugArea_NR_Creature_TwillaTree | 80 Twilla Tree | 125 | -12.10 | -765 | 18* | yes | `stop 11: .gotolocation DebugArea 100 -4.48 -765` |
| 14345 | DebugArea_NR_Straegis_Fighter | 78 Straegis Fighter | 120 | -8.87 | -810 | 18* | no | `stop 10: .gotolocation DebugArea 95 -4.45 -810` |
| 14346 | DebugArea_NR_Straegis_Beacon | 77 Straegis Beacon | 205 | -10.47 | -800 | 18* | yes | `stop 24: .gotolocation DebugArea 185 -6.21 -815` |
| 14347 | DebugArea_NR_Mechanical_MalfunctioningDrone | 69 Malfunctioning Drone | 250 | -8.61 | -805 | 18* | no | `stop 25: .gotolocation DebugArea 230 -5.29 -820` |
| 14348 | DebugArea_NR_Mechanical_BattleWalker | 70 BattleWalker | 275 | 5.35 | -665 | 18* | no | `stop 22: .gotolocation DebugArea 250 0.59 -665` |
| 14349 | DebugArea_NR_Mechanical_AncientDrone | 81 Ancient Drone | 195 | -2.16 | -845 | 18* | no | `stop 1: .gotolocation DebugArea 175 -0.05 -860` |
| 14360 | DebugArea_NR_Human_Firearm | 1395 NR Firearm Human | 80 | 21.31 | -960 | 18* | no | `stop 4: .gotolocation DebugArea 55 29.73 -960` |
| 14361 | DebugArea_NR_Jaffa_Staff | 34 SGC Jaffa | 150 | 5.62 | -880 | 18* | no | `stop 8: .gotolocation DebugArea 125 1.82 -880` |
| 14362 | DebugArea_NR_Goauld_Ribbon | 211 Ashrak Assassin | 46 | 5.19 | -810 | 18* | no | `stop 13: .gotolocation DebugArea 70 3.5 -810` |
| 14363 | DebugArea_NR_Unarmed_Fists | 82 Bull Jaffa | 10 | 5.19 | -850 | 18* | no | `stop 14: .gotolocation DebugArea -5 21.45 -830` |
| 14364 | DebugArea_NR_Mechanical_HostileDrone | 1396 NR Hostile Drone | 420 | 4.13 | -860 | 18* | no | `stop 27: .gotolocation DebugArea 395 -2.81 -860` |
| 14365 | DebugArea_NR_Goauld_RibbonTestVariant | 1397 Ashrak test variant of 211 | 190 | 6.66 | -890 | 18* | no | - |

The roster rows 14340-14349 and 14360-14365 are the NR pens in the Z14 block. The pen rows are 40 m or more apart.

### Z4 faction yard hostiles and Z5 slope (spawns 13210-13212, 13240-13245)

| Spawn | Tag | Template | x | y | z | r | Teleport |
|---|---|---|---|---|---|---|---|
| 13210 | DebugArea_Yard_Hostile_1 | 35 SGC Ba'al Jaffa | 436 | -1.61 | -800 | 18* | `stop 28: .gotolocation DebugArea 415 -6.67 -775` |
| 13211 | DebugArea_Yard_Hostile_2 | 24 NID Guard | 440 | -1.11 | -796 | 18* | `stop 28: .gotolocation DebugArea 415 -6.67 -775` |
| 13212 | DebugArea_Yard_Hostile_3 | 78 Straegis Fighter | 436 | -1.86 | -792 | 18* | `stop 28: .gotolocation DebugArea 415 -6.67 -775` |
| 13240 | DebugArea_Slope_Patrol | 1340 Patroller (path 13200) | 28 | 12.39 | -760 | 18* | `stop 12: .gotolocation DebugArea 50 6.07 -770` |
| 13241 | DebugArea_Slope_Wander | 1341 Wanderer (roam radius 8 u) | 74 | -0.25 | -746 | 18* | `stop 20: .gotolocation DebugArea 55 3.73 -720` |
| 13242 | DebugArea_Slope_Leash | 1342 Leash test | 60 | 5.08 | -680 | 12 (template 1342) | `stop 19: .gotolocation DebugArea 45 10.25 -690` |
| 13243 | DebugArea_Slope_Assist_A | 1343 Assist trio | 116 | -7.19 | -696 | 6 (template 1343) | `stop 21: .gotolocation DebugArea 100 -4.82 -700` |
| 13244 | DebugArea_Slope_Assist_B | 1343 Assist trio | 116 | -7.19 | -690 | 6 (template 1343) | `stop 21: .gotolocation DebugArea 100 -4.82 -700` |
| 13245 | DebugArea_Slope_Assist_C | 1343 Assist trio | 116 | -7.19 | -710 | 6 (template 1343) | `stop 21: .gotolocation DebugArea 100 -4.82 -700` |

Respawn is 30 s on every row in this table (the row's `respawn_secs`). Heading: 13210-13212 -1.5708; 13240-13241 0.0; 13242-13245 -1.5708. Slope Patrol (13240) follows path 13200 with a 4 s point delay. None of these rows is stationary.

Slope Patrol (13240, template 1340) and Wander (13241, template 1341) have no `aggro_radius` on their templates (NULL), so the 18 u default applies (STRONGLY INFERRED). Template 1341's 8 u is its wander (roam) radius, not an aggro radius. Patrol follows path 13200 and carries no radius of its own. Both are in the overlap check below.

## Overlapping aggro radii

A pair is flagged when the two aggro circles intersect on the XZ plane: distance < r_a + r_b. The distance is between the two spawn points. The geometry comes from the table above (RECONSTRUCTED). 56 pairs are flagged (57 before NM-F04 moved 14301 out of the 14301-14303 overlap), in the Z4, Z5, Z6, Z8, Z9 and Z12 groups. No roster pair (14340-14365), no Z13 pair and no Z14 pair is flagged. The Patrol and Wander rows (13240-13241) are not in any flagged pair.

- Z6 Praxis with Praxis: 13600-13601, 13600-13602, 13601-13602.
- Z6 Praxis with NID: 13600-13603, 13600-13604, 13600-13605, 13601-13603, 13601-13604, 13601-13605, 13602-13603, 13602-13604, 13602-13605.
- Z6 Praxis with Green: 13600-13610, 13600-13611, 13601-13610, 13601-13611, 13602-13610, 13602-13611.
- Z6 Praxis with Yellow: 13600-13612, 13601-13612.
- Z6 NID with NID: 13603-13604, 13603-13605, 13604-13605.
- Z6 NID with Green: 13603-13610, 13603-13611, 13604-13610, 13604-13611, 13605-13610, 13605-13611.
- Z6 NID with Yellow: 13603-13612, 13603-13613, 13604-13612, 13604-13613, 13605-13612, 13605-13613.
- Z6 Green with Green: 13610-13611. Yellow with Yellow: 13612-13613.
- Z6 Green with Yellow: 13610-13612, 13610-13613, 13611-13612, 13611-13613.
- Z8 riflemen: 13620-13621, 13620-13622, 13621-13622.
- Z9 operatives: 13630-13631, 13630-13632, 13630-13633, 13631-13632, 13631-13633, 13632-13633. Z9 respawn targets (neutral, do not aggro): 13640-13641 (12 u apart, radii 18 + 18).
- Z12 reference: 14303-14306.
- Z4 yard hostiles: 13210-13211, 13210-13212, 13211-13212.
- Z5 slope assist trio: 13243-13244.

The Z6 pairs are the designed fights; the sight and pull limits are in the file comment and are not restated here. The Z9 operatives overlap each other as a group of four. The Z8 riflemen overlap by radius only: their distance (37-40 u) is more than their 25 u radius.

NM-F04 applied the layout plan's two moves (14301 to the plaza, 14302 5 m south). Spawn 14365 (the NM-D11 Ashrak variant, template 1397) is seeded at (190, 6.66, -890) from the plan; margins 41.2 m to 14361 (need 40) and 46.6 m to 13620 (need 45) are checked by `layout_guard`. Obstacles are UNVERIFIED (NM-F07 FU-3); nothing here is lab-tested.

## Open items

- Resolved: Titan (14320) has no `aggression_override`; its `40` is `loot_table_id` (crystal drop). The earlier reading of 40 as an aggression value was wrong.
- Resolved: Slope Patrol (13240) and Wander (13241) have no `aggro_radius`, so the 18 u default applies (STRONGLY INFERRED, see above). Wander's 8 u is a roam radius.
- Z9 respawn targets (13640-13641) are neutral (`aggression_override` 3, Neutral in `crates/entity/src/cell_entity/aggression.rs`), so their pair is flagged by geometry but does not start a fight.
- Base templates with no `aggro_radius` value (4, 24, 34, 35, 69-82, 211, and the slope templates 1340-1341) use the 18 u default. Template 24 (NID Guard) sets `assist_radius` 26 (the radius at which it joins a fight, seed comment citing D-NA09 UAT tuning), not an aggro radius; rows 14300 and 13211 therefore use 18 u. This is STRONGLY INFERRED and not verified in a live fight.
- `set_name` is NULL on all rows, so the zone column is taken from the file and the spawn range.
- No live fight was run; all results are TEST ONLY / NOT TESTED LIVE.

## J3 player stops (NM-J32)

TEST ONLY / NOT TESTED LIVE. Stops come from the `j3_stops` test (`--no-capture` prints the `.gotolocation` lines); the table is filled from that output. The pair 14303/14304 is one station 10 m apart; each ignores the other in the stop rule (D-NM117), so the partner is despawned first (`.despawn` outliving the 20 s respawn is NOT TESTED LIVE).

| Spawn | Template | Distance | `.gotolocation` | Before the pull |
|---|---|---|---|---|
| 14303 | 1380 | 2 m | `.gotolocation DebugArea 40 5.09 -888` | `.despawn` 14304 (D-NM117) |
| 14303 | 1380 | 15 m | `.gotolocation DebugArea 40 5.36 -875` | `.despawn` 14304 (D-NM117) |
| 14304 | 1381 | 2 m | `.gotolocation DebugArea 40 5.19 -898` | `.despawn` 14303 (D-NM117) |
| 14304 | 1381 | 15 m | `.gotolocation DebugArea 40 4.97 -885` | `.despawn` 14303 (D-NM117) |
| 14305 | 1382 | 2 m | `.gotolocation DebugArea 175 18.05 -1023` | none |
| 14305 | 1382 | 15 m | `.gotolocation DebugArea 175 16.33 -1010` | none |
| 14306 | 1383 | 2 m | `.gotolocation DebugArea 170 -6.95 -723` | none |
| 14306 | 1383 | 15 m | `.gotolocation DebugArea 170 -7.01 -710` | none |
| 14361 | 34 | 2 m | `.gotolocation DebugArea 150 5.66 -878` | none |
| 14361 | 34 | 15 m | `.gotolocation DebugArea 160.61 3.15 -869.39` | none |
| 14363 | 82 | 2 m | `.gotolocation DebugArea 10 5.20 -848` | none |
| 14363 | 82 | 15 m | `.gotolocation DebugArea 25 5.19 -850` | none |

## J3 rerun stops (NM-J39)

TEST ONLY / NOT TESTED LIVE. From the `j3_stops` test (`--no-capture`); ARCHITECT RULING D-NM118.

| Spawn | Template | Stop | .gotolocation | Before the pull |
|---|---|---|---|---|
| 14303 | 1380 | 3.5 m | `.gotolocation DebugArea 40.00 4.93 -886.50` | `.despawn` 14304 |
| 14304 | 1381 | 3.5 m | `.gotolocation DebugArea 40.00 5.19 -896.50` | `.despawn` 14303 |
| 14305 | 1382 | 3.5 m | `.gotolocation DebugArea 175.00 17.85 -1021.50` | none |
| 14361 | 34 | 3.5 m | `.gotolocation DebugArea 150.00 5.68 -876.50` | none |
| 14361 | 34 | 3.12 m | `.gotolocation DebugArea 150.00 5.68 -876.88` | none |
| 14303 | 1380 | ring +0 (base 0, sign 1) | `.gotolocation DebugArea 40.00 5.02 -882.00` | `.despawn` 14304 |
| 14303 | 1380 | ring +30 (base 0, sign 1) | `.gotolocation DebugArea 44.00 5.19 -883.07` | `.despawn` 14304 |
| 14303 | 1380 | ring +45 (base 0, sign 1) | `.gotolocation DebugArea 45.66 5.19 -884.34` | `.despawn` 14304 |
| 14303 | 1380 | ring +90 (base 0, sign 1) | `.gotolocation DebugArea 48.00 5.29 -890.00` | `.despawn` 14304 |
| 14303 | 1380 | ring +135 (base 0, sign 1) | `.gotolocation DebugArea 45.66 5.26 -895.66` | `.despawn` 14304 |
| 14303 | 1380 | ring +180 (base 0, sign 1) | `.gotolocation DebugArea 40.00 5.19 -898.00` | `.despawn` 14304 |
| 14304 | 1381 | ring +0 (base 45, sign -1) | `.gotolocation DebugArea 45.66 5.19 -894.34` | `.despawn` 14303 |
| 14304 | 1381 | ring +30 (base 45, sign -1) | `.gotolocation DebugArea 42.07 5.26 -892.27` | `.despawn` 14303 |
| 14304 | 1381 | ring +45 (base 45, sign -1) | `.gotolocation DebugArea 40.00 5.29 -892.00` | `.despawn` 14303 |
| 14304 | 1381 | ring +90 (base 45, sign -1) | `.gotolocation DebugArea 34.34 5.19 -894.34` | `.despawn` 14303 |
| 14304 | 1381 | ring +135 (base 45, sign -1) | `.gotolocation DebugArea 32.00 5.19 -900.00` | `.despawn` 14303 |
| 14304 | 1381 | ring +180 (base 45, sign -1) | `.gotolocation DebugArea 34.34 5.25 -905.66` | `.despawn` 14303 |
| 14305 | 1382 | ring +0 (base 0, sign 1) | `.gotolocation DebugArea 175.00 17.28 -1017.00` | none |
| 14305 | 1382 | ring +30 (base 0, sign 1) | `.gotolocation DebugArea 179.00 17.87 -1018.07` | none |
| 14305 | 1382 | ring +45 (base 0, sign 1) | `.gotolocation DebugArea 180.66 18.11 -1019.34` | none |
| 14305 | 1382 | ring +90 (base 0, sign 1) | `.gotolocation DebugArea 183.00 18.68 -1025.00` | none |
| 14305 | 1382 | ring +135 (base 0, sign 1) | `.gotolocation DebugArea 180.66 18.18 -1030.66` | none |
| 14305 | 1382 | ring +180 (base 0, sign 1) | `.gotolocation DebugArea 175.00 19.49 -1033.00` | none |

14361 (template 34) has no 8 m turn ring (all 8 bases x 2 signs fail); no row needs one. L09 in S2 runs on 14304 (1381) (D-NM118 amendment 1).
