# NM-U09: Ashrak leash and template identity

> Type: investigation worknote (static, no harness). Packet NM-U09, wave A7-A2. Source: Lomiada addendum 7 section 4.15 and 11.2, read as data. Tree: `ecb15108a`. No code, seed or lab change. NM-U00 (session evidence) is not merged in this tree, so every identity question that needs the December 7 logs is UNRESOLVED here.

## 1. Observation (quoted, player-reported)

Addendum 7 section 4.15: "Pursues the player to the spawn area without properly disengaging." Section 11.2 asks that no global leash reduction be proposed. Quoted as player-reported evidence; the report names neither a template nor a spawn id.

## 2. Which Ashrak (template identity)

| Candidate | Template | Spawn | Position (x, y, z) | Notes | Label |
|---|---|---|---|---|---|
| Roster pen | 211 `Ashrak Assassin`, level 43 | 14362 `DebugArea_NR_Goauld_Ribbon` | 46, 5.19, -810 | aggressive (no override), respawn 20 | CURRENT CIMMERIA IMPLEMENTATION (`spawnlist_debug_area_roster.sql:24`) |
| Test variant | 1397 `Ashrak Assassin Test Variant`, level 1 | 14365 `DebugArea_NR_Goauld_RibbonTestVariant` | 190, 6.66, -890 | same body, set 4, event set 570; TEST ONLY (D-NM14) | CURRENT CIMMERIA IMPLEMENTATION (`spawnlist_debug_area_roster.sql:31`) |
| Gallery copy | 211 | 13332 `DebugArea_Gallery_211` | 115, 23.06, -612 | `aggression_override` 3 (not the aggressive default) | CURRENT CIMMERIA IMPLEMENTATION (`spawnlist_debug_area_npcs.sql:88`) |
| Visual lineup | 1536 (mirror of 211 set 4) | 13996 `DebugArea_VisualLineup_211` | 340.5, 6.58, -956 | `is_stationary` true: never chases | CURRENT CIMMERIA IMPLEMENTATION (`spawnlist_debug_area_lineup.sql:290`) |

Which one the tester fought: UNRESOLVED until NM-U00 lists the template and spawn ids in the play window. Only 14362 and 14365 are aggressive mobile Ashraks, so one of those two is the likely subject (STRONGLY INFERRED from the table; the gallery copy is not aggressive and the lineup copy cannot move). A "different template entirely" (an Ashrak-like Jaffa or a Goa'uld elsewhere) is not excluded by the report.

## 3. Configured leash for 211 and 1397

- Both `entity_templates` INSERTs (`entity_templates.sql:877`, `:879`) list no `leash_distance` column, so the template value is NULL. CURRENT CIMMERIA IMPLEMENTATION.
- The loaders keep a template `leash_distance` only when positive and finite (`cell-catalog/.../spawner/npcs.rs:183`, `normalize_leash_distance`); NULL stays `None`.
- `leash_radius(None)` returns `LEASH_DISTANCE` = 50.0 (`cell-world/.../leash/policy.rs:32,90`). `fight_target.rs:100` feeds it `npc.leash.distance_override`.
- Effective leash for both templates: 50 u, plus a 5 u hysteresis band, so a hard give-up at 55 u of the NPC's own horizontal distance from spawn. No per-template override, no per-spawn override. Same as the D-NM73 ScavDog figure (50 + 5), which this packet must not change (R12).
- The only leash override in the seeds is template 1342 at 15 u (`entity_templates_debug_area_npcs.sql:21`). Not Ashrak.

## 4. The two leash paths in the fighting code

Both call `leash_trigger(npc_pos, spawn, target_pos, leash_distance, wants_to_advance)` (`policy.rs:99`); both measure the NPC's own horizontal distance from spawn, never the player's.

1. Hard leash, every fight tick, before any cast or move (`fight.rs:129-146`, `wants_to_advance = false`): vertical offset above 20 u gives `VerticalCap`; NPC-to-spawn above 55 u gives `BeyondBand`.
2. Soft leash, only at the point where the NPC would chase (`fight.rs:334-351`, `wants_to_advance = true`): NPC-to-spawn above 50 u and the target farther from spawn than the NPC gives `ChaseOutward`.

Neither path reads the player's distance from spawn, so a player who kites far away does not by itself reset the NPC; the NPC resets only when its own walk takes it past 50 u (outward chase) or 55 u (anything). STRONGLY INFERRED consequence: the NPC cannot physically follow a player to a spawn area that is more than 55 u from the NPC's home by chasing.

Other disengage routes in the same handler: the target selector prunes a dead, vanished or lost target (`select_target`); `TARGET_LOST_GRACE` is 5 s beyond the AoI radius (`policy.rs:51`). Template 211/1397 aggro and assist radii are null, so the effective radius is 18 (`spawnlist_debug_area_roster.sql:29`).

## 5. Target state, return path, re-engage

- `leash_out` logs `npc_ai decision_outcome=leashed` with `trigger`, `npc_to_spawn`, `target_to_spawn`, `npc_dy_from_spawn`, `leash_distance` (`begin.rs:159-172`), then `begin_leash` (`begin.rs:196`): drains player combat, sets `AiState::Leashing`, clears ownership and the threat list, stops targeting, plans a route home (`plan_home_path`), logs `npc_ai.leash event=enter`.
- While Leashing the NPC evades: threat generation against it is refused (`leash/mod.rs:13`). It keeps walking the route; a stale route is replanned; no route, a 20 s timeout (`LEASH_WALK_TIMEOUT`) or the end of a partial route snaps it home (`leash/mod.rs:116-155`).
- `arrive` heals, restores the authored facing (walked arrival), clears cooldowns and goes Idle, then opens the re-aggro suppression window: 5 s (`REAGGRO_SUPPRESSION`, `leash/mod.rs:283`). After that, the Idle auto-aggro scan (`idle_aggro.rs:63`) may re-acquire any player inside the 18 u radius of the Ashrak's spawn area.
- The walk home is visible on the client as a movement toward the spawn, with the NPC unhittable. A tester who stays near the NPC during that walk sees an Ashrak that "follows" until it reaches home. Candidate, not a cause (UNRESOLVED; needs NM-U00 rows or a live trace).

## 6. Distances in world 1300

Player arrival point: Z1 arrival (251, 8, -962), as pinned by `roster/mod.rs` (`roster_pens_stand_on_mesh_and_reach_from_arrival`). Horizontal distances computed from the seed coordinates above (arithmetic, not a navmesh route; the walking distance is longer):

| Spawn | Pen to arrival (horizontal) | Hard give-up at | Gap the NPC cannot close by chase |
|---|---|---|---|
| 14362 (template 211) | 255.2 u | 55 u | at least 200 u |
| 14365 (template 1397) | 94.4 u | 55 u | at least 39 u |
| 13996 (lineup, stationary) | 89.7 u | never moves | all |
| 13332 (gallery, override 3) | 375.5 u | 55 u (if it were provoked) | at least 320 u |

CURRENT CIMMERIA IMPLEMENTATION (arithmetic on seed rows). So by the code at `ecb15108a`, neither mobile Ashrak can end a chase at the player arrival point; the observation "to the spawn area" therefore means either its own spawn area (the pen), or a different NPC, or a client-side presentation (the walk home). UNRESOLVED which.

## 7. Existing coverage

- `ashrak_test_variant.rs` (175 lines) pins variant 1397's rows and fight, not its leash.
- `leash_walk.rs`, `leash_reset.rs` and `disengage_and_switch.rs` cover the generic leash walk, reset and 5 s suppression on other bodies; no test measures an Ashrak kite. A harness would need the navmesh, `fight_space` and a kite loop; it was not written: the static reading above yields no state the harness could measure that the policy functions do not already decide (the policy is a pure function of three positions), and the open questions (which template, what the tester stood next to) need the logs, not the code. Recorded so U13 can decide whether to add one.

## 8. Hypotheses

| Id | Hypothesis | Evidence | Label |
|---|---|---|---|
| H1 | The Ashrak chased up to 55 u from its pen, leashed, and the tester read the walk home plus the 5 s-later re-aggro as "not disengaging". | Section 4, 5 | STRONGLY INFERRED, UNRESOLVED until `leash_begin` rows exist |
| H2 | The tester fought variant 1397 (pen 94 u from arrival), which sits close enough to the arrival route that the 18 u aggro radius plus a 55 u chase covers most of the walk. | Section 6 | STRONGLY INFERRED |
| H3 | The leash fired but the NPC re-aggroed after the 5 s suppression because the player stood within 18 u of the pen. | `REAGGRO_SUPPRESSION`, `idle_aggro.rs` | STRONGLY INFERRED |
| H4 | A different NPC (not 211 or 1397) was the subject. | Report names none | UNRESOLVED |
| H5 | The leash is working as designed (50 + 5) and the complaint is a matter of the owner's tuning for these templates. | Section 3 | RECOMMENDED to rule on after H1 to H4 |

## Hand-off

| Finding id | Observation (quoted, section row id) | Candidate cause | Label | Evidence (file:line, commit, test row) | Fix route: seed / server code / client patch / owner decision / none | Proposed packet |
|---|---|---|---|---|---|---|
| U09-F1 | "Pursues the player to the spawn area without properly disengaging." (4.15) | Templates 211 and 1397 carry no leash override, so the default 50 + 5 applies; the policy leashes on the NPC's own distance only | CURRENT CIMMERIA IMPLEMENTATION | `entity_templates.sql:877,879`; `policy.rs:32,90,99`; `fight.rs:133,338` | none until identity is known | NM-U13 |
| U09-F2 | same | Walk home (capped at 20 s) plus 5 s suppression, read by the tester as "still pursuing" | STRONGLY INFERRED | `leash/mod.rs:116-155,283` | seed (per-template `leash_distance` for the one template, only if the logs confirm H1 to H3) | NM-U13 |
| U09-F3 | same | Template identity (211 pen, 1397 variant or other) not established | UNRESOLVED | section 2; needs NM-U00 | none | NM-U00 then NM-U13 |
| U09-F4 | 11.2 | No global leash change is proposed; a per-template override would be a seed row on `entity_templates.leash_distance` | RECOMMENDED | `npcs.rs:183` loads it | owner decision (architect ruling on the value) | NM-U13 |
