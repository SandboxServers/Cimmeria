# NM-U00b: December 7 log pull, part 2 (damage rows, Jaffa launch distance, Ashrak leash, identity gaps)

Packet NM-U00b (Addendum 7, wave A). Read-only ClickHouse queries (`signoz_logs.distributed_logs_v2`, about 27 queries, all read-only) on the colo, plus repo greps. Slice defined by `worknotes/nm-u00.md` (U00b). Continues `worknotes/nm-u00-dec7-log-pull.md` (U00), whose entity ids and window it reuses: window 2026-12-07 18:31:00 to 19:24:00 UTC, running commit `ecb15108a`, tester = entity 2. No IPs, host names, account or character names appear here; entities are named by entity, template and spawn ids.

Labels follow R8. **Observed** = a log row or repo file says it. **Inferred** = derived, derivation written out. **UNRESOLVED** = not known. "Launched" and "sent" mean the server did it, never that the client played it. Player reports are quoted as reports only (`"56 Health"` is the report behind addendum row 4.2i).

## 1. "56 Health" rows (addendum row 4.2i; hand-off NM-U04 U04-F4)

Source and target: entity 100431 (template 76) source, entity 2 target. `useAbility: launched` rows for ability 1433 (Mob Strike): 57 (matches U00). Every damage-related row type found for these 57 casts, from any scope:

| Row (service, scope) | Field | Rows with an amount | Equal to 56 | Min and max |
|---|---|---|---|---|
| server `abilities.qr`, QR rolled for the hit | `result` (text) | 57 | n/a | hit 45, critical 3, double_critical 1, glancing 5, miss 3 |
| server `abilities`, MeleePhysicalDamage "Focus pierced, applied HEALTH bleed" | `health_damage_applied` (also `base_health_damage` 15 on all, `focus_damage` 125) | 32 | 28 | 33 to 56 (33, 36, 48, 53, and 28 x 56) |
| server `abilities`, MeleePhysicalDamage "Focus absorbed all damage, no HEALTH bleed" | `health_damage_applied` 0 | 22 | 0 | 0 |
| server `abilities`, "damage scripts resolved the hit's damage" | `health_delta` (also `focus_delta`) | 32 non-zero (54 rows, 22 are 0) | 25 | -56 to -6 (25 x -56; -53, -48, -36, -33, -30, -7, -6 once each) |
| server `abilities.wire`, "onEffectResults queued" | `results` text `7:<amount>` | 64 rows (32 casts x 2: self, witness) | 50 rows (25 casts) | `7:-56` to `7:-6`; same 32-cast multiset as `health_delta` |
| server `wire.out`, method onEffectResults, witness 2 | decoded from `args_hex`: result list entry, stat byte 7, int32 LE | 32 rows to target 2 (plus 32 copies to the NPC) | 25 | -56 to -6 |
| server `abilities`, "god mode: damage to a GM put back" | `health_absorbed` | 10 | 0 | 0 (all ten rows `health_absorbed` 0; `focus_absorbed` present) |

All observed.

The table is aggregated by row type, not one row per cast: it carries no per-row time and no effect id (the ability 1433 launches are the 57 casts; ability id on the QR and damage rows not recorded in this pull, UNRESOLVED). A per-cast listing was not produced.

Notes:

- **Count of amounts equal to 56 on the wire: 25 of 32 health entries** (the 7 others: 53, 48, 36, 33, 30, 7, 6). Minimum 6, maximum 56. The wire carries the number as stat id 7 with value -56, and the number is the signed int32 `0xFFFFFFC8`, bytes `c8ffffff` after the stat byte (decoded here from `args_hex`; the byte offsets are INFERRED from the result-entry layout in the repo wire code, not re-read in this pull).
- 56 is the maximum amount in every row type, and it recurs 25 to 28 times. I did not find the source of the 56 in this pull (no repo search for the constant). UNRESOLVED.
- 56 is paired with QR results: hit 23, critical 3, glancing 2 (joined by `cast_id` between the QR row and the pierced row). So a critical and a glancing hit both landed 56. Observed. Why is UNRESOLVED.
- The multisets differ by 3: the pierced rows have 28 x 56 and no 30, 7 or 6; the script and wire rows have 25 x 56 plus 30, 7, 6. The damage-script rows carry no `cast_id`, so I cannot pair them per cast. Cause UNRESOLVED (a clamp to remaining target health is one possibility; not checked).
- The 25 empty-result wire rows (result list empty) belong to the 22 Focus-absorbed casts plus the 3 misses. Inferred from the counts: 32 + 22 + 3 = 57.
- The wire field is stat id 7. That stat 7 is the Health stat the client labels "Health" is INFERRED from the sibling row text "HEALTH bleed"; not read from the stat table in this pull. Whether the client prints the value as "56 Health" is a client matter not visible here. Nothing here proves the "56 Health" report was a defect or not.
- No row of any other service (network, trace) carries a damage amount for these casts; `onCombatLog`, `onDamage` and similar method names returned no rows in the window.
- The ten "god mode: damage to a GM put back" rows are not paired with the 32 health hits (no cast_id join was made); whether the tester's health was restored for any of them is UNRESOLVED.

## 2. Jaffa launch distance (hand-off NM-U01 H1, H3, NM-U03)

Launches: `useAbility: launched` for entities 100432 (template 1380), 100433 (1381), 100446 (34); 153 rows, matching U00 section 3.1 (56+15, 53+12, 15+2). Each launch is joined to the latest `npc_ai.tick` row of the same entity at or before it; `dist_to_target` is the tick value and gap is launch minus tick. Launches with no tick row within 2 s before them are counted UNRESOLVED. The distances are STRONGLY INFERRED (tick-row distance, not launch-time distance). Ticks are not a fixed 2 s cadence here: the gap minimum is 98 ms.

| Template | Ability | Launches | Distance known | UNRESOLVED (no tick within 2 s) | Min m | Median m | Max m | Gap ms min / median / max |
|---|---|---|---|---|---|---|---|---|
| 1380 Guard | 584 | 56 | 54 | 2 | 1.33 | 14.14 | 24.87 | 100 / 1098 / 2000 |
| 1380 Guard | 710 | 15 | 13 | 2 | 1.35 | 1.35 | 1.93 | 99 / 399 / 2000 |
| 1381 Lieutenant | 584 | 53 | 49 | 4 | 0.85 | 15.39 | 32.36 | 98 / 1099 / 2000 |
| 1381 Lieutenant | 710 | 12 | 12 | 0 | 0.85 | 0.85 | 10.00 | 299 / 1599 / 2000 |
| 34 SGC Jaffa | 584 | 15 | 15 | 0 | 1.23 | 5.25 | 5.25 | 199 / 1099 / 2000 |
| 34 SGC Jaffa | 710 | 2 | 2 | 0 | 2.08 | 3.42 | 4.76 | 1899 / 1949 / 2000 |

- All 145 launches that have a tick row within 2 s before them fall on ticks whose state is Fighting (observed); the other 8 have no tick state, UNRESOLVED.
- 584 distance buckets (5 m, known 118 launches): 0 to 5 m 23, 5 to 10 m 27, 10 to 15 m 26, 15 to 20 m 23, 20 to 25 m 12, 25 to 30 m 6, 30 to 35 m 1. 710 buckets (2 m, 27): 0 to 2 m 24, 2 to 4 m 1, 4 to 6 m 1, 8 to 10 m 1 (the maximum, printed as 10.00 above, is rounded). Observed.
- Observed: ability 584 (source sequence 3154 for templates 34, 1380, 1381 per U00 section 3.1) launched across distances from about 1 m to about 32 m, and ability 710 (source sequence 346, the melee source per U00 section 3.1, CURRENT CIMMERIA IMPLEMENTATION) mostly at 0.85 to 1.93 m. The configured range of either ability is not read in this pull, so "launched out of range" is not stated. UNRESOLVED.

## 3. Ashrak leash (addendum 4.15, row 4.15h; hand-off NM-U09 U09-F3, NM-U13)

Spawn rows ("Spawned NPC from DB", 18:28:31.644): entity 100447, template 211, spawn id 14362, tag `DebugArea_NR_Goauld_Ribbon`; entity 100450, template 1397, spawn id 14365, tag `DebugArea_NR_Goauld_RibbonTestVariant`. Observed. The spawn row carries no position. The spawn position is therefore taken from the tick rows that report `npc_to_spawn` 0: 100447 at (x 46, z -810); 100450 at (x 190, z -890) (observed on the first aggro tick and on every leash-arrived tick). INFERRED as the spawn position.

Both leash rows report `leash_distance` 50 (observed). Positions below are (x, z); `n2s` = `npc_to_spawn` m; `dt` = `dist_to_target` m. Tick rows are sampled, not every tick (gaps below).

### 3.1 Entity 100447 (template 211)

| Time | Row | Position | n2s | dt |
|---|---|---|---|---|
| 19:05:45.650 | idle to fighting (auto_aggro), aggro acquired (proximity) | 46, -810 | 0 | 15.47 |
| 19:09:33.348 | fighting to dead (died), `npc_to_spawn` 10.61 | n/a | 10.61 | n/a |
| 19:09:53.650 | dead to idle (respawn) | n/a | n/a | n/a |
| 19:09:55.650 | idle to fighting (auto_aggro), aggro acquired | 46, -810 | 0 | 6.34 |
| 19:10:23.650 | tick Fighting, chase | 42.9, -801.8 | 8.76 | 36.17 |
| 19:10:27.649 | tick chase | 56.9, -806.2 | 11.58 | 39.89 |
| 19:10:29.650 | tick chase | 67.6, -807.9 | 21.78 | 41.74 |
| 19:10:31.650 | tick chase; the `stuck` WARN on this entity (not closed on target for 3 AI ticks) | 79.4, -810.4 | 33.74 | 41.57 |
| 19:10:33.649 | tick chase | 90.7, -813.9 | 45.80 | 42.37 |
| 19:10:35.649 | tick chase | 94.3, -820.3 | 50.20 | 46.90 |
| 19:10:37.648 | `player_combat_exit` row ("player's last threatening mob drained, BSF_InCombat cleared"); then fighting to leashing (reason leash_out) | n/a | n/a | n/a |
| 19:10:37.649 | `leash` enter, trigger `beyond_band`; tick Leashing/leashed | 103.3, -828.3 | 60.12 (row); 60.88 (tick) | none |
| 19:10:39 to 19:10:49 (6 ticks, 2 s apart) | tick Leashing, leash_walking | 100.5, -826.0 to 50.1, -811.9 | 57.61, 46.96, 37.97, 26.42, 16.53, 4.53 | none |
| 19:10:51.649 | leashing to idle (leash_arrived); `leash` arrived, arrival `walked`, walk 14.0 s, to (46, -810), snap distance 0 | 46, -810 | 0 | none |
| 19:10:53 and 19:10:55 | tick Idle, `reaggro_suppressed` | 46, -810 | 0 | none |

Observed. Facts from the rows: the chase tick rows between 19:09:55 and 19:10:23 and the three-tick `stuck` history are not all listed (rows sampled; 19:09:57 to 19:10:21 not in this pull, UNRESOLVED). The `leash` enter row reports `target_to_spawn` 105.1 m; the `stuck` WARN at 19:10:31 reports the target-distance history 39.9, 41.7, 41.6 (U00 section 4.2). The `leash_out` came 6 s after the stuck WARN and at the same instant as `player_combat_exit`. **Whether the combat exit or the distance band caused the leash is not distinguishable from these rows** (the row's trigger field says `beyond_band`; the same-timestamp combat-exit row is also present). UNRESOLVED.

### 3.2 Entity 100450 (template 1397)

| Time | Row | Position | n2s | dt |
|---|---|---|---|---|
| 19:12:43.650 | idle to fighting (auto_aggro), aggro acquired (proximity) | 190, -890 | 0 | 15.08 |
| 19:12:49.650 | tick chase | 185.0, -882.2 | 9.31 | 35.08 |
| 19:12:53.649 | tick chase | 191.6, -891.2 | 1.97 | 45.38 |
| 19:12:57.649 | tick chase | 214.2, -897.1 | 25.19 | 41.45 |
| 19:14:07.649 | tick chase (next sampled row; 70 s gap) | 228.9, -907.0 | 42.50 | 33.19 |
| 19:14:11.649 | `player_combat_exit`; fighting to leashing (leash_out); `leash` enter, trigger `chase_outward` | 230.3, -924.1 | 52.79 | none |
| 19:14:13 to 19:14:23 (6 ticks) | tick Leashing, leash_walking | 229.0, -920.7 to 190.9, -890.7 | 49.66, 40.40, 35.82, 24.46, 12.57, 1.12 | none |
| 19:14:25.649 | leashing to idle (leash_arrived), arrival `walked` | 190, -890 | 0 | none |
| 19:14:27 and 19:14:29 | tick Idle, `reaggro_suppressed` | 190, -890 | 0 | none |

Observed. `target_to_spawn` on the enter row 87.9 m. Entity 100450 was never killed (no death row; U00 section 2).

### 3.3 Re-aggro after a leash

Observed: no `npc_ai.aggro` or idle-to-fighting row for either entity after its leash arrival, to 19:24:00; each shows two `reaggro_suppressed` ticks right after arrival. The only aggro rows are the three listed (100447 at 19:05:45 and 19:09:55, 100450 at 19:12:43). Whether the tester left the aggro radius, or the suppression stopped re-aggro, is not shown. UNRESOLVED.

The player report (addendum 4.15h, "pursues the player to the spawn area without properly disengaging") is not confirmed or refuted here. What the rows do show: 100447 was at 50.20 m on its last chase tick and 60.12 m on the `leash` enter row (trigger `beyond_band`), 100450 at 52.79 m on its enter row (trigger `chase_outward`); both walked back to the spawn point in 14 s (100447; the row's `walk_secs`).

## 4. Identity gaps left by U00

- **Spawn id of entity 100608 (template 1570).** No "Spawned NPC from DB" row exists for it (searched 18:28:00 to 19:24:00 by entity id; the entity first appears in 18:36:32.548 as an AoI entry, destroyed 18:38:17.575). Observed: one `spawn set switched` row at 18:36:32.496 (set id 1305, "Visual NPC Lineup - Creatures and machines") preceded the entry by 52 ms. The sampled avatar updates for 100608 place it at x 368.5, y 6.58, z -922, yaw 0 and unchanged (6 rows, 18:36:47 to 18:37:35). The repo seed `db/resources/Worlds/Seed/spawnlist_debug_area_lineup.sql:363` has spawn 14030 (template 1570, tag `DebugArea_VisualLineup_79`, 368.50, 6.58, -922.00, heading 0, stationary), the only spawnlist row at that position; `spawn_sets_debug_area_lineup.sql:22` says set 1305 covers spawns 14014 to 14030 (CURRENT CIMMERIA IMPLEMENTATION). **STRONGLY INFERRED: entity 100608 is spawn 14030** (position, template and set agree). The spawn id is not read from any log row, so the Spawn id cell of U00 section 2 stays "not read"; row 4.12a's candidate is now corroborated, not confirmed. The entity is the stationary lineup Titan, not the fought-area Titan 14320.
- **First and last rows carrying entity 2.** First: 18:31:06.506 (server, `CreateEntity` in `base_messages::lifecycle`; the "Cell entity created" row follows 36 ms later and "World entry: sending RESET_ENTITIES" at 18:31:06.511). Last row with entity 2 in the server service: 19:23:13.324, the `player session ended` family (`disconnect_reason` `inactivity_timeout`; observed; the tester's last activity before that is not examined). Last network-service row with witness 2 (`mercury.reliable_send`): 19:17:59.348. Observed. `player entered world` at 18:31:17.390. So the play window ends at 19:23:13, 47 s before the U00 query bound of 19:24:00.
- **`[db-sync]` rows 18:20:00 to 18:31:00 (any service).** None: a case-insensitive search of body and scope for `db-sync` and `db_sync` returned no rows. DB rebuild time: **not available** (rows absent; the retention of that line is not checked, UNRESOLVED).

## 5. Titan 100274 (spawn 13306), 18:58:00 to 19:00:30 (hand-off NM-U06)

- **`npc_ai.tick` rows: none** in the window, and none at all from 18:28:00 to 19:24:00 (the other Titan, 100434, has 87 tick rows in that range; U00 section 3.2 says 83 for its narrower window). No other `npc_ai*` row exists for 100274. Observed (absence in the retained rows).
- The spawn row (18:28:31.639) and its "NPC spawned: resolved behaviour" row (observed values): spawn 13306, tag `DebugArea_Gallery_79`, template 79, position (89, 23.19, -592), spawn yaw 3.1416, `aggro_radius` 18, `aggression` 3, `move_speed` 0.6, `wander_radius` 0, `patrol_len` 0, `respawn_secs` 20, ability ids [3500, 3501, 3502, 3503], event set ids [1550, 1551, 1552, 1553].
- Seven sampled avatar updates (18:58:43 to 18:59:56): position (89, -592) and yaw 3.1416 in every one, equal to the spawn values (observed). It was in the tester's view 18:58:41 to 19:00:12 (U00 section 3.2).
- INFERRED: the absence of tick rows means the entity has no AI tick (a stationary entry of the Gallery spawn set) or its ticks were not logged; not distinguished here. UNRESOLVED. The player report that "the Titan remained completely motionless" (row 4.12a) is consistent with no movement of this entity but does not say which Titan the report is about.

## 6. Not covered

- UNRESOLVED: the source of the constant 56 and the per-cast pairing of script and wire amounts (section 1).
- UNRESOLVED: configured range of abilities 584 and 710 (section 2); launch-time distance (the rows carry none).
- UNRESOLVED: sampled-out tick rows around the Ashrak chase (19:09:57 to 19:10:21; 19:12:59 to 19:14:05).
- Nothing was written on the colo and nothing but ClickHouse reads were run there.

## 7. Hand-off

| Finding id | Observation (quoted, § 4 row id) | Candidate cause | Label | Evidence (file:line, commit, test row) | Fix route: seed / server code / client patch / owner decision / none | Proposed packet |
|---|---|---|---|---|---|---|
| U00b-F1 | "56 Health" (4.2i): 25 of 32 ScavDog health hits to the tester carry exactly 56 on the wire, max 56, min 6; 22 casts absorbed by Focus, 3 missed (section 1) | amount capped or constant at 56 (not shown) | observed (counts); cause UNRESOLVED | `abilities` melee rows, `wire.out` onEffectResults, ecb15108a | none decided; server code if the 56 is a clamp | NM-U04 |
| U00b-F2 | Critical and glancing results also landed 56 (section 1) | QR class does not scale the amount (not shown) | observed | QR row joined to pierced row by `cast_id` | server code, not decided | NM-U04 |
| U00b-F3 | Jaffa 584 launches from 0.85 to 32.36 m by tick distance, median 14.1 to 15.4 m for templates 1380 and 1381, 5.25 m for 34; 710 launches mostly at about 0.85 to 1.9 m (section 2) | range of 584 not read | STRONGLY INFERRED (tick distance) | join of `useAbility: launched` to `npc_ai.tick` | none decided | NM-U01, NM-U03 |
| U00b-F4 | Ashrak leash (4.15h): 100447 reached 60.1 m and 100450 52.8 m from spawn on the `leash` enter row (50.2 m on 100447's last chase tick), then both walked 14 s home; no re-aggro after (section 3) | leash band 50 as configured; trigger of the exit not isolated | observed; cause UNRESOLVED | `npc_ai.leash`, `npc_ai.transition` rows | none decided | NM-U09, NM-U13 |
| U00b-F5 | Entity 100608 is STRONGLY INFERRED to be spawn 14030, the stationary lineup Titan (4.12a) | position match to seed row | STRONGLY INFERRED | `spawnlist_debug_area_lineup.sql:363` | none | NM-U06 |
| U00b-F6 | Titan 100274 has no `npc_ai.tick` rows at all; sampled avatar updates show no movement (section 5) | no AI tick or not logged | observed; cause UNRESOLVED | `npc_ai.tick` query, avatar_update rows | none decided | NM-U06 |
| U00b-F7 | No `[db-sync]` row 18:20 to 18:31; play window ends 19:23:13 (section 4) | missing telemetry | observed | queries in section 4 | none | none |
