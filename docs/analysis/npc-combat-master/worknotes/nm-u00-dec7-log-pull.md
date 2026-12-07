# NM-U00: December 7 log pull and deployment identity

Packet NM-U00 (Addendum 7, wave A). Read-only pull from the colo SigNoz ClickHouse (`signoz_logs.distributed_logs_v2`) and `docker inspect`/`docker ps` on the game container. No writes. All times UTC, 2026-12-07. No IPs, host names, account or character names are recorded; entities are named by entity id, template id and spawn id. The tester is the entity with id 2 (the only `witness_id` on every `wire.out` row in the window).

Labels follow R8. **Observed** means a log row or inspect field says it. **Inferred** means I derived it and the derivation is written out. A December 7 player report is quoted as player-reported evidence and is never upgraded to a diagnosis here; no statement here depends on a file outside the repo.

Scope: packet steps 1 to 3 of `work-packets-ad7.md` section 4.0, plus the send, rotation and chase-gap sections below, per architect ruling `worknotes/nm-u00.md`. Steps 4 to 6 moved to NM-U00b.

## 1. Deployment identity (release v2026-12-07.1)

| Field | Value | Label |
|---|---|---|
| Release tag | `v2026-12-07.1`, a lightweight tag on commit `ecb15108abde04135d685b95549bab196f053797` ("NM wave A6-3/A6-4 review fixes, session A (#2296)", commit date 2026-12-07 16:54:10 +0000) | observed (git) |
| Running commit | Server log resource attribute `service.version` = `ecb15108abde04135d685b95549bab196f053797` on every row from 18:28:30 to the last row pulled (21:48:01) | observed |
| Previous commit | `7200913f739e4e8d8641f5cf0d1a9c7219337208` (tag `v2026-12-01.2`, commit date 2026-12-01T04:30:04Z). It is the `service.version` of all rows from 2026-12-06 00:00:01 to 2026-12-07 18:28:23 (642,321 rows) | observed |
| Container image tag | the `cimmeria-server` image, tag `latest-prerelease` | observed |
| Image digest (RepoDigest) | `sha256:22237c5a885eb3ec32f88ce82690bc2c4bf659bf4ec92e83165090eb6dce174a` | observed |
| Image id (local) | `sha256:29696bf928162d9bb6949ec8fce4ac96a47cc372a33672fe09b09ad43ac2d6a2` | observed |
| Image labels | `org.opencontainers.image.revision` = `ecb15108abde04135d685b95549bab196f053797`; `org.opencontainers.image.version` = `2026-12-07.1`; `org.opencontainers.image.created` = 2026-12-07T18:21:51Z | observed |
| Image config `Created` | 2026-12-07T17:24:37Z. This differs from the label `created` (18:21:51Z) by about 57 minutes; both are copied as read and I do not know which clock each records | observed; difference UNRESOLVED |
| Container created / started | created 2026-12-07T18:28:24.414Z, started 18:28:24.476Z; restart count 0 | observed |
| Server process start in the log | `Starting Cimmeria server` 18:28:30; `Starting cell service` and the first NPC spawns 18:28:31 | observed |
| Container still running that image | at the time of the pull (21:48:08Z) the container reports "Up 3 hours", started at the same 18:28:24; no restart after the session | observed |
| Deploy mechanism | An auto-update container (watchtower image) runs on the same host, up 14 hours at pull time. That it performed this swap is not shown by any row I read | inferred; UNRESOLVED |
| Database rebuild time | `PostgreSQL already running` at 18:28:30 and `Database connected` at 18:28:30. No log row says the database was rebuilt or the seeds reloaded at this deploy. The deploy documentation says an image update runs db-sync, which backs up and rebuilds the resources tables before the server starts and logs [db-sync] lines (`docs/operations/colo-deploy.md:130,144`; CURRENT CIMMERIA IMPLEMENTATION); no [db-sync] row was searched for in this pull (UNRESOLVED; NM-U00b) | not available |
| Client patch manifest served by the launcher | No row in the server, network or client services mentions a manifest; the only "patch" rows are the server's own `dialog_overrides::patch` (19) and `attribute_patches` (9) at 18:28:31 (override tables loaded at start), which are not the launcher manifest | not available |
| `cimmeria-client` rows on 2026-12-07 | none (re-confirmed by the `service.name` count in the window: only server, network, trace and the Claude Code exporter appear) | observed |

The session therefore ran on the first `ecb15108a` process, 3 minutes after it started (18:28:30 start, 18:31:06 world entry). Play window (tester entity 2): first row 18:31:06 (world entry), observed; source row not recorded in this pull (UNRESOLVED; NM-U00b). Last row UNRESOLVED (not queried; NM-U00b); the last fought-NPC aggro row in section 2 is 19:12:43 and the query upper bound was 19:24:00. Everything below is from that single process, with no deploy between its start and the end of the session.

## 2. Entity-id map for the tester's session

All from `npc_ai.aggro`, `npc_ai.tick` and `NPC death: respawn scheduled` rows. "Spawned NPC from DB" rows (18:28:31) give spawn ids where cited.

| Entity id | Template id | Template name | Spawn id / tag | Aggro rows (first to last) | Deaths |
|---|---|---|---|---|---|
| 100431 | 76 | ScavDog | tag `DebugArea_Ref_ScavDog` | 6 (18:33:29 to 18:46:11) | 3 |
| 100444 | 81 | Ancient Drone | n/a | 3 (18:31:51 to 18:42:31) | 2 |
| 100440 | 78 | Straegis Fighter | n/a | 3 (18:53:58 to 19:00:19) | 2 |
| 100448 | 82 | Bull Jaffa | tag `DebugArea_NR_Unarmed_Fists` | 2 (18:50:11 to 18:50:58) | 1 |
| 100432 | 1380 | DebugArea Ref Praxis Jaffa Guard | tag `DebugArea_Ref_JaffaGuard` | 3 (18:47:27 to 18:50:55) | 2 |
| 100433 | 1381 | DebugArea Ref Praxis Jaffa Lieutenant | n/a | 2 (18:47:27 to 18:48:47) | 2 |
| 100446 | 34 | SGC Jaffa | n/a | 2 (19:10:41 to 19:11:29) | 2 |
| 100447 | 211 | Ashrak Assassin | tag `DebugArea_NR_Goauld_Ribbon` | 2 (19:05:45 to 19:09:55) | 1 (19:09:33) |
| 100450 | 1397 | Ashrak Assassin Test Variant | n/a | 1 (19:12:43) | 0 |
| 100434 | 79 | Straegis Titan | spawn 14320, tag `DebugArea_NT_Titan` | none | none |
| 100274 | 79 | Straegis Titan | spawn 13306, tag `DebugArea_Gallery_79` | none | none |
| 100608 | 1570 | DebugArea Visual Lineup - Straegis Titan | spawn id not read (UNRESOLVED; 14030 is the STRONGLY INFERRED candidate in `addendum-7-disposition.md` row 4.12a, not confirmed; NM-U00b) | none; in view 18:36:32 to 18:38:17 (destroyed 18:38:17) | none |

The question "which Ashrak": the fought Ashrak was template 211 (entity 100447, killed 19:09:33); template 1397 (entity 100450) was fought once at 19:12:43 and not killed. Observed.

The question "which Titan" (observed): two template 79 Titans were spawned at 18:28:31: spawn 13306 (entity 100274) and spawn 14320 (entity 100434). The lineup Titan (template 1570) was a different entity that existed 18:36:32 to 18:38:17. Which of these the player reports call "Titan 79" is not stated in any log; both template 79 entities are covered in 3.1.

## 3. Per-entity outbound send checks

Source: `scope_name = 'wire.out'` rows (service `cimmeria-network`, body `wire_outbound`) with `method_name = 'onSequence'`; the decoded JSON carries `source_id`, `target_id` and `kismet_event_set_seq_id`. Window 18:31:00 to 19:24:00. Every row has `witness_id` 2. Launch counts are `useAbility: launched` rows from `cimmeria-server`, keyed by `entity_id` and `ability_id`.

Sequence meanings are from repo docs and seeds (CURRENT CIMMERIA IMPLEMENTATION, not read from the client): 2140 is the death send (event set 1025, `re/death-presentation.md` section 1); 3 is the source sequence of ability 584 (set 3); 346 is the melee source of 710 and 733 (set 300); 3154 is the Jaffa staff ranged one-shot (set 1644, `npc_master_events.sql`); 3142 is the Fighter beam one-shot (set 1632); 3134 is the ScavDog one-shot `sAttack1` (set 1624); 1845 is the rally cue (set 792); 313 to 317 are `KIS-SA_Burst_Target` and 348 to 352 `KIS-SA_Melee_Target`; 263 and 309 to 312 are the 584 hit target sequences (set 262). Sequence 15 is `KIS-SA_Burst_Source` (event 1001) in `db/resources/Events/Seed/sequences.sql:785` (CURRENT CIMMERIA IMPLEMENTATION); it is the Drone's attack source (count matches its launch count, below) and the same sequence appears with source 2 in section 3.1's target list.

### 3.1 Launch against send, by entity

| Entity (template) | Launches (ability id: count) | Attack-source sends (sequence: count, source = entity) | Death sends (2140, source = entity) against deaths | Result |
|---|---|---|---|---|
| 100431 (76 ScavDog) | 1433 Mob Strike: 57 | 3134: 57 | 3 against 3 | send per launch, send per death (observed) |
| 100444 (81 Drone) | 1216 Drone Ranged AA: 82 | 15: 82 | 2 against 2 | same |
| 100440 (78 Fighter) | 221 Energy Shock: 31 | 3142: 31 | 2 against 2 | same |
| 100448 (82 Bull Jaffa) | 733 Fists Melee AA: 23 | 346: 23 | 1 against 1 | same; also 1845 x2 (rally cue, 18:50:11 and 18:50:59) |
| 100432 (1380 Guard) | 584: 56; 710: 15 | 3154: 56; 346: 15 | 2 against 2 | same; 1845 x3 |
| 100433 (1381 Lieutenant) | 584: 53; 710: 12 | 3154: 53; 346: 12 | 2 against 2 | same; 1845 x2 |
| 100446 (34 SGC Jaffa) | 584: 15; 710: 2 | 3154: 15; 346: 2 | 2 against 2 | same; 1845 x2 |
| 100447 (211 Ashrak) | 584: 77 | 3: 77 | 1 against 1 | same; no 346 or 3154 |
| 100450 (1397 Ashrak variant) | 584: 22 | 3: 22 | 0 against 0 | same |
| 100434 (79 Titan, spawn 14320) | none | none | none | no launches and no sends of any kind with this entity as source or target |
| 100274 (79 Titan, spawn 13306) | none | none | none | one `wire.out` row targeting it (18:58:41, entity create or AoI entry); no `onSequence` |

Observed. A server send exists for every launch and every death of the nine fought entities in this window. This says only that the server sent them; it does not say the client played them (R8).

Other observed facts from the same rows:

- Each fought entity also received sends where it is the target: sequences 15 and 313 to 317 with `source_id` 2 (the tester's weapon fire (STRONGLY INFERRED: sequence 15 is Burst_Source with source_id 2) and its target sequences), which is what the server sends toward an NPC when hit (STRONGLY INFERRED from the 313 to 317 target sequences being `KIS-SA_Burst_Target`; not compared with `re/hit-sequence-names.md`). Counts: 100431: 15 x29, 313 x23, 314 x4, 315 x2, 348 x1; 100444: 15 x35, 313 x27; 100440: 15 x33, 313 x26; 100448: 15 x12, 313 x9; 100432: 15 x27, 313 x19; 100433: 15 x26, 313 x16; 100446: 15 x24, 313 x17; 100447: 15 x141, 313 x107. These are the only server sends that could be a hit reaction; I found no distinct "hit reaction" sequence beyond them (absence in this window's `onSequence` rows only; no sHit name was searched for, UNRESOLVED). Whether the client shows a reaction is not visible here.
- 100447 (Ashrak 211) is the only fought NPC whose attack source is sequence 3 (the 584 default) while the three Jaffa templates use 3154 for the same ability 584. Observed difference between template 211 and templates 34, 1380, 1381; the cause is not examined here.
- Template 76 (ScavDog) sends set 1624's one-shot 3134 only. Sequences 348 to 352 sent with the ScavDog as source (348 x45, 349 x3, 350 x1, 351 x5, 352 x3) are the melee-target sequences of its strikes, not a reaction of its own; the documented meaning of 348 to 352 is set 301 (CURRENT CIMMERIA IMPLEMENTATION), and why a ScavDog ability sends them is not examined here.

### 3.2 Titan (template 79), both spawns

- 100434 (NT_Titan): `npc_ai.tick` rows 83 over the session, first at 18:31:35, state Idle, `npc_to_spawn` `Some(0.0)`, position x 540, z -710, yaw -2.29 rad (first row; later rows not compared). Observed.
- It entered the tester's view once, 19:01:29, and left at 19:02:31. In that window `npc_ai.aggro_scan` logged `candidate_rejected` with reason `out_of_radius`, `aggro_radius` 18, and the tester at `npc_to_target` 25.3 m (19:01:29) then 20.7 m (19:01:39); later "no candidate" rows carry `suppressed` 14 (the scan rows are rate limited). Observed. That the tester never came within 18 m of this Titan is not shown by the sampled rows; the nearest sampled distance is 20.7 m. UNRESOLVED (scan rows are rate limited, suppressed 14; the tester may have been inside 18 m between samples).
- 100274 (Gallery_79): entered view 18:58:41, left 19:00:12; no `npc_ai.aggro` rows (section 2 table); `npc_ai.tick` and `aggro_scan` rows were not queried. Observed for the AoI rows; its AI state UNRESOLVED.
- The player report that a Titan stood still stays a player report. The only server fact here is that neither Titan entered combat, sent a sequence or launched, and that the NT_Titan's scan rejected the tester as out of radius for the sampled rows. Whether a Titan is meant to move or animate idle is not examined here.

## 4. Rotation and ScavDog chase-gap evidence

Source: `npc_ai.tick` rows (spacing of exactly 2 s between rows for a given NPC in this window; I take that as the sampling cadence) and `wire.out.avatar_update` (`sampled_1_in` = 101, so about 1 row in 101 sends). The avatar_update sample is far too sparse to reconstruct a yaw trace (2 to 5 rows per NPC per 90 s), so rotation is read from the tick rows.

### 4.1 Rotation

- `NPC_TURN_RATE_UNITS_PER_SEC` is 20000.0, about 1.9175 rad/s (`crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs:25` at `ecb15108a`, CURRENT CIMMERIA IMPLEMENTATION). D-NM90 forbids raising it (R12).
- Arithmetic (inferred): with ticks 2 s apart the cap allows about 3.83 rad per sample, more than the largest shortest-arc turn the sample can show (pi, 3.14). A 2 s sample therefore cannot show the cap binding, and these rows cannot prove or disprove "too slow". The largest shortest-arc change between consecutive ScavDog samples was 2.72 rad (18:34:23 yaw 1.31, 18:34:25 yaw -2.25), about 1.36 rad/s as a lower bound on the real rate. Observed values, inferred bound.
- Rows where a Fighting ScavDog changed yaw without changing position: 18:34:31 yaw 0.81, 18:34:33 yaw 2.01 (1.2 rad in 2 s); the avatar_update sample at 18:34:31.748 sent 0.81 and at 18:34:33.448 sent 2.01. Observed. This is one instance of a yaw sent equal to the yaw in the next tick row; it is the only confirmed pairing in the sample.
- Yaw changes while chasing are large and not monotonic across samples (ScavDog 18:34:17 to 18:34:29: 1.57, -0.28, 0.83, 1.31, -2.25, -2.28, -0.06 rad). Observed. Whether the client draws that as a stepped rotation is a client matter I cannot see here; the player report of stepped rotation stays unverified.
- Nothing here measures per-body turn profiles; that is D-NM90 work (NM-U16).

### 4.2 ScavDog chase gap (entity 100431, template 76)

Tick rows, first engagement, aggro 18:33:29:

| Tick | State and outcome | `dist_to_target` (m) | Position (x, z) |
|---|---|---|---|
| 18:33:29 | Fighting, aggro_acquired | 3.25 | 90, -905 |
| 18:33:31 | chase | 4.94 | 90, -905 |
| 18:33:33 | chase | 4.85 | 91, -901.2 |
| 18:33:35 | chase | 4.23 | 94.2, -899 |
| 18:33:37 | attack_in_place | 1.00 | 97, -897.3 |
| 18:33:39 to :51 | no_ability, same position | 1.00 | 97, -897.3 |
| 18:33:53 | Leashing | none | 95.3, -899.1 |
| 18:33:55 | Idle, leash_arrived | none | 90, -905 |

Second engagement, aggro 18:34:15: distances 11.74 at aggro, then 4.86, 9.17, 4.86, 7.92 (chase ticks 18:34:17 to :23), 1.24 (attack_in_place 18:34:25), 4.03 (no_ability), 5.83 (chase 18:34:29), 2.28 (18:34:31) and an unchanged 2.28 for the next 15 ticks to 18:35:01. Observed. The `dist_to_target` of 1.0006361 held for 7 ticks (14 s) and 2.2795618 for 16 ticks (32 s) are exactly equal values, which suggests the field stops updating or the target did not move; which is not distinguishable from the row. UNRESOLVED.

Displacement between chase samples (positions from the tick rows, 2 s apart): about 3.9 m, 3.9 m, 3.3 m (18:33:31 to :37), then 3.9, 6.5, 4.4 m in the second engagement. That is 1.7 to 3.3 m/s as a sample average, while the row's `move_speed` reads 0.81 (unit not stated in the row; D-NM73 sets ScavDog speed 0.8125, which I do not reopen). I do not convert between the two. Observed positions; unit of `move_speed` UNRESOLVED.

`npc_ai` "stuck" WARN rows (`has not closed on its target for 3 AI ticks`), all 7 in the session, with `npc_to_target_history`:

| Time | Entity (template) | History (m) | LOS | Nav path len |
|---|---|---|---|---|
| 18:34:21 | 100431 (76 ScavDog) | 4.86, 9.17, 4.86 | clear | 1 |
| 18:46:43 | 100431 (76 ScavDog) | 6.03, 6.00, 6.37 | clear | 1 |
| 18:51:41 | 100448 (82 Bull Jaffa) | 6.35, 12.33, 8.28 | blocked | 3 |
| 18:51:49 | 100432 (1380 Guard) | 31.6, 31.4, 31.3 | clear | 1 |
| 18:53:53 | 100429 (24 NID Guard) | 38.8, 49.2, 48.8 | clear | 1 |
| 18:58:45 | 100436 (71 Carnosaur) | 23.2, 28.5, 40.0 | clear | 8 |
| 19:10:31 | 100447 (211 Ashrak) | 39.9, 41.7, 41.6 | clear | 4 |

Observed. The ScavDog rows show a gap that is not closing at 4.9 to 9.2 m and 6.0 m while its nav path length is 1. They are the only rows where the history stays under 10 m. These are candidate-detector rows (`event = stuck`), not a verdict that the ScavDog failed to chase; the tester was moving during these samples (target positions are not in this pull).

## 5. Not covered

- UNRESOLVED (moved to NM-U00b by architect ruling `worknotes/nm-u00.md`): packet steps 4 to 6 (template 76 "56 Health" rows against the tester; per-Jaffa-template launch distance; the Ashrak `leash_begin`/return/re-engage rows with positions). Launch rows carry no distance field (the sample row has only `warmup_secs`, `entity_id`, `cast_id`, `ability_id`, `target_id`, `wire_target_id`, `cooldown_secs`), so per-launch distance would need a join to the tick rows.
- UNRESOLVED (not queried; NM-U00b item 5): AI state of Titan 100274.
- UNRESOLVED (not queried): the timing of the 2 s tick sample against actual launch times.

## 6. Hand-off

| Finding id | Observation (quoted, § 4 row id) | Candidate cause | Label | Evidence (file:line, commit, test row) | Fix route: seed / server code / client patch / owner decision / none | Proposed packet |
|---|---|---|---|---|---|---|
| U00-F1 | Every launch and death of 9 fought entities has a matching `onSequence` send (section 3.1) | none needed | observed | `wire.out` onSequence counts vs `useAbility: launched` counts | none for server sends; client play is a V-packet question | NM-V16 |
| U00-F2 | Both template 79 Titans: zero launches and zero sends; NT_Titan scan `out_of_radius` at 18 m radius, nearest sampled 20.7 m (addendum row 4.12a) | design (non-aggressor at range) or content; not shown | UNRESOLVED | `npc_ai.aggro_scan`, `npc_ai.tick` rows for entity 100434 | owner decision | NM-U06, NM-U22 |
| U00-F3 | Template 211 attack source is seq 3; templates 34, 1380, 1381 use seq 3154 for the same ability 584 | presentation override applies to the Jaffa templates only | STRONGLY INFERRED | seq counts in 3.1, `npc_master_events.sql` | seed | NM-U01 context |
| U00-F4 | ScavDog gap stays 4.9 to 9.2 m and 6 m with nav path 1 and LOS clear in two rows (addendum row 4.2j; no row names the gap) | unknown | UNRESOLVED | the two 100431 stuck rows in 4.2 | server code or seed, not decided | NM-U04 |
| U00-F5 | 2 s tick cadence cannot show turn-rate saturation; avatar_update sample is 1 in 101 | method limit | observed (arithmetic) | section 4.1 | measure with a harness (NM-T01) | NM-U16 |
| U00-F6 | Deployment identity is fully observable for the image (commit, digest, labels, start time) and not for DB rebuild time or the launcher manifest | missing telemetry | observed | section 1 | none | none |