# ScavDog 76: dossier

Type: analysis (per-NPC dossier). Packet NM-D24. Feeds NM-D25 (what remains) and the NM-M01 template (`npc/audit-template.md`, on main since #2160; the section order below follows the NM-M01 step 1 field list, which the template later fixed in a different order and with per-row C15 columns; follow-up packet NM-D24b realigns this file).

Status of this dossier: research gathered from the campaign's existing files; nothing new was searched and no client tree was read in this packet. Not tested in the game. Nothing here is live-verified: any result is `TEST ONLY / NOT TESTED LIVE` (code) or `Not tested` in the game (docs).

Label rule for this dossier: no label above STRONGLY INFERRED is assigned here. Where a source file carries a stronger label it is quoted as "source label: ..." so the origin stays visible. Evidence class and C15 search class are on each row where the source gives them. Evidence class (contract C18) of a client-derived row is `Original client asset verified` (second hand, read from the cited doc); of a seed or code row `Current Cimmeria implementation`; a row marked RECONSTRUCTED is `Reconstructed`.

Key: **Row** = one fact. **Src** = the file (and line) the fact comes from. Repo paths are relative to the worktree root. Campaign files are under `docs/analysis/npc-combat-master/`.

## 1. Identity

| Item | Value | Src | Status |
|---|---|---|---|
| Template id | 76 | `db/resources/Entities/Seed/entity_templates.sql:169` | CURRENT CIMMERIA IMPLEMENTATION |
| Template name | `ScavDog` (`template_name`), class `mob`, interaction type 0, level 1, alignment 0, faction 10 | `entity_templates.sql:169` | CURRENT CIMMERIA IMPLEMENTATION |
| Client name (`name_id`, `name`) | NULL in the seed. No client text names the ScavDog. Candidate `6971` "Guard Dog" is a Cellblock mob text and is not tied to this body | `entity_templates.sql:169`; `worknotes/nm-d02-log-names.md` § 3 (C15: `not found by the searches performed` for a client name; source label for the archive scan: ORIGINAL CLIENT VERIFIED, absence) | UNRESOLVED (candidate only) |
| Pointer rows | Debug lineup 1555 "DebugArea Visual Lineup - ScavDog" (same body and set as 76; event set NULL; faction 1 (76 has 10)) | `db/resources/Entities/Seed/entity_templates_debug_area_lineup.sql:415-417`; `registry/roster-owners.md:339` | STRONGLY INFERRED (lineup mirrors its source, NR-26b) |
| Reference pen | `DebugArea_Ref_ScavDog` (76), used by the Z12 reference tests | `worknotes/nm-d02-log-names.md:16`; `worknotes/nm-a02-sync.md:24` | CURRENT CIMMERIA IMPLEMENTATION |
| Spawn | spawn 14302 (90, 5.41, -905), heading 1.5708, world 1300, template 76, tag DebugArea_Ref_ScavDog, respawn_secs 20 | `db/resources/Worlds/Seed/spawnlist_debug_area_reference.sql:18`; `docs/analysis/npc-combat-master/debug-area/spawn-registry.md:76` | CURRENT CIMMERIA IMPLEMENTATION |
| Lineup spawn | spawn 14015 (352, 6.58, -909), heading 3.1416, world 1300, template 1555, tag DebugArea_VisualLineup_76, stationary | `db/resources/Worlds/Seed/spawnlist_debug_area_lineup.sql:332` | CURRENT CIMMERIA IMPLEMENTATION |
| Template event set | event_set_id 570 (death route; Players default event set) | `db/resources/Entities/Seed/entity_templates.sql:169`; `docs/analysis/npc-combat-master/audit/creatures-mechanicals.md:199`; `docs/analysis/npc-combat-master/audit/jaffa.md:41` | CURRENT CIMMERIA IMPLEMENTATION |
| Roster row | `registry/roster-owners.md:127` (owner NM-E05, class `audit`, set 6) | `registry/roster-owners.md:127` | CURRENT CIMMERIA IMPLEMENTATION |
| Debug-area location | World 1300, `.gotolocation DebugArea 70 9.56 -920` (stop 5); spawn point 90, 5.41, -905 (row Spawn above) | `registry/test-readiness.md:62` | CURRENT CIMMERIA IMPLEMENTATION |
| Species and rig | Quadruped (rig is `Bip01` with arm bones as forelegs). Quadruped is STRONGLY INFERRED | `registry/turning-creatures.md:116` | STRONGLY INFERRED |

## 2. Role (original)

| Item | Finding | Src | Status |
|---|---|---|---|
| Original role | Not researched. The campaign has no source for the original tactical role (range, cover, flanking, retreat, group behaviour) | — | Not researched: NM-D25 to list; NM-B14 owns the role table |
| Faction and alignment | Faction 10, alignment 0 (seed). The original values are not compared here | `entity_templates.sql:169` | CURRENT CIMMERIA IMPLEMENTATION |
| Stance and reach | BodyStances[0] = Combat 0, MeleeDistance 0, Weapon 0; 1433 and 983 have MinRange 0, MaxRange 0; no client reach value, any server reach is RECONSTRUCTED; what the client does with MeleeDistance is UNRESOLVED | `docs/reverse-engineering/findings/scavdog-combat-assets.md` § 4 and § 7 answer 3 | STRONGLY INFERRED; source label: ORIGINAL CLIENT VERIFIED |
| Server melee reach | `npc_melee_reach` row `(76, 3.61, 0.46)` (NM-B04b): effective reach 4.07 m, body radius 0.46 m, chase route goal 1.0 m. It was 3.0 m (`NPC_MELEE_RANGE`) before NM-B04b gave the template a row. No investigation test places the ScavDog; the 3.0 m spacing pins cover 71, 73, 74, 75 and 82 and are the step-3 tick sample inside each body's reach (NM-B11 FU-1). Any NM-D25 spacing pin uses 4.07 m. TEST ONLY / NOT TESTED LIVE | `db/resources/Entities/Seed/npc_melee_reach.sql`; `registry/body-dimensions.md` (reach RECONSTRUCTED, radius STRONGLY INFERRED) | CURRENT CIMMERIA IMPLEMENTATION |
| Use cover, `CombatStance`, `minIdealRange`, `maxIdealRange` | Not researched in this packet | — | Not researched: NM-B14 (role table) |

## 3. Appearance and equipment

| Item | Finding | Src | Status |
|---|---|---|---|
| Body set | `MOB_ScavDog.BS_MOB_ScavDog` (BodySet 26 in the cooked package; `BS_MOB_ScavDog` [27] named for the standby edit) | `entity_templates.sql:169`; `registry/bindings-organic.md:37`; `re/oneshot-route.md:106` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED; the index differs by source, 26 and 27 are both cited, the convention is not settled); class: original client asset verified (second hand) |
| Components and mesh | `MOB_ScavDog.MOB_ScavDog_00`; mesh `MOB_ScavDog` (173/174 by source) | `entity_templates.sql:169`; `re/body-dimensions.md:72` | STRONGLY INFERRED; class: original client asset verified (second hand) |
| Body set row | eye_height 1.01 | `db/resources/Visuals/Seed/body_sets.sql:71` | CURRENT CIMMERIA IMPLEMENTATION |
| Component row | MOB_ScavDog.MOB_ScavDog_00, body set BS_MOB_ScavDog, slot Main, mesh MOB_ScavDog | `db/resources/Visuals/Seed/body_components.sql:1825` | CURRENT CIMMERIA IMPLEMENTATION |
| Body dimensions | Bounds about ±45 × ±93 × ±57 UU, radius 118 UU; longest axis Y | `re/body-dimensions.md:72, 212`; `re/body-dimensions.md:87` | STRONGLY INFERRED (bones not checked) |
| Collision radius | Script default 34 UU, 0.34 m; effective radius UNRESOLVED (native apply overwrites the default with a size from mesh bounds) | `re/collision-radii.md:140`; `re/appearance-proxy-size.md:139` | UNRESOLVED |
| Proxy size | 46.38 UU, 0.46 m (STRONGLY INFERRED; TEST ONLY) | `re/appearance-proxy-size.md:139, 215` | STRONGLY INFERRED |
| Colours and skin | `primary_color_id` 0, `secondary_color_id` 0, `skin_tint` -52773120 | `entity_templates.sql:169` | CURRENT CIMMERIA IMPLEMENTATION |
| Equipment | None (`weapon_item_id` NULL, no loot table) | `entity_templates.sql:169` | CURRENT CIMMERIA IMPLEMENTATION |
| Second mesh | MOB_Pitbull is in the same package but not on the ScavDog body | `docs/reverse-engineering/findings/scavdog-combat-assets.md` § 1 | STRONGLY INFERRED; source label: ORIGINAL CLIENT VERIFIED; class: original client asset verified (second hand) |

## 4. Animation inventory

The tree and the clips are read from the cooked package. The source files label clip names, durations and node names as original client data; the labels here stay at STRONGLY INFERRED. The package has eight sequences, none with a `Notifies` property.

| Item | Finding | Src | Status |
|---|---|---|---|
| AnimTree | `MOB_ScavDog_AnimTree` [24] → `PlaybackChooser` [9] → {`BlendBySpeed` [8], `Playback` [171]} | `registry/turning-creatures.md:117` | STRONGLY INFERRED (source label: confirmed original asset); class: original client asset verified (second hand) |
| Idle | `AnimNodeRandom` [10] over `Idle1` 1.5 s and `Idle2` 1.7 s | `registry/turning-creatures.md:118` | STRONGLY INFERRED; class: original client asset verified (second hand) |
| Walk | `Walk` 1.067 s; used at 180-350 UU/s | `re/movement-rotation-integration.md:103` | STRONGLY INFERRED; class: original client asset verified (second hand) |
| Run | `run` 0.667 s, covers 975 UU/s; no speed-scaling node and no stored `Rate` | `re/movement-rotation-integration.md:104, 119` | STRONGLY INFERRED; class: original client asset verified (second hand) |
| Turn | No directional node and no turn-in-place clip. Rotation is the whole mesh with the pawn | `re/movement-rotation-integration.md:16`; `registry/turning-creatures.md:121` | STRONGLY INFERRED; class: original client asset verified (second hand) |
| Attack one-shot | `sAttack1` 1.133 s, 34 frames, export 16 (`MOB_ScavDog.upk`); `re/body-dimensions.md:161` and `:212` give 17 (index convention differs, not reconciled) | `registry/bindings-organic.md:119`; `docs/reverse-engineering/findings/scavdog-combat-assets.md` § 2 | STRONGLY INFERRED; class: original client asset verified (second hand) |
| Hit one-shot | `sHit` 0.900 s, 27 frames, export 18; played by `Playback` 171 via op 1399 (melee) or op 1412 (ranged, not shown to play) | `registry/bindings-organic.md:120-121` | STRONGLY INFERRED; class: original client asset verified (second hand) |
| Death one-shot | `sDeath1` 1.700 s, 51 frames, export 17, pose 15 | `registry/bindings-organic.md:122` | STRONGLY INFERRED; class: original client asset verified (second hand) |
| Clip `sMAttack1` | Absent from the ScavDog AnimSet; not a valid probe for this body | `worknotes/NM-C01.md:49` | STRONGLY INFERRED |
| Hit-burst and crit clips (`sHitS`, `sHitC`) | Absent | `registry/bindings-organic.md:165` (M4) | STRONGLY INFERRED (source label: absent-verified); class: original client asset verified (second hand) |
| Combat idle | none; no combat-idle sequence exists | `docs/reverse-engineering/findings/scavdog-combat-assets.md` § 2 | STRONGLY INFERRED; source label: ORIGINAL CLIENT VERIFIED |
| Death pose | sDeath1Pose export 15, 0.033 s, 1 frame | `docs/reverse-engineering/findings/scavdog-combat-assets.md` § 2 | STRONGLY INFERRED; source label: ORIGINAL CLIENT VERIFIED; class: original client asset verified (second hand) |
| Per-clip fields (14 fields, NM-M01) | Not filled beyond the rows above (the 14 fields are not all on record) | — | Not researched: NM-M01 template; NM-D25 to list |

## 5. Abilities

| Item | Finding | Src | Status |
|---|---|---|---|
| Ability set | Set 6 holds 1433 Mob Strike (chosen for the ScavDog by NC-13, D-NC5). Its event-set link (300) is a PR #822 judgement call | `db/resources/Abilities/Seed/ability_sets.sql:43-44`; `registry/ability-evidence.md:209-211` | RECONSTRUCTED |
| Unassigned ability | 983 Bite stays unassigned in set 6 | `db/resources/Abilities/Seed/ability_set_abilities.sql:126` | RECONSTRUCTED |
| Template ability set | `ability_set_id` 6 (replaces the NULL set that fired 592 Pistol Shot) | `entity_templates.sql:168-169` | RECONSTRUCTED (NC-13) |
| Presentation row | (76, 1433) → event set 1624 (one-shot route, sAttack1; was 1600, and not the humanoid set 300) | `db/resources/Entities/Seed/npc_ability_presentation.sql:7-8` | RECONSTRUCTED (NY-31, NM-C14a) |
| Old binding | Event set 1600 → sequence 3100 (`KIS-SA_Effect_Source`, `sAnimOneShot=sAttack1`, `pfx1=VFX-ScavDog.VFX-Attack`, `pfx1Socket=Top`, `sfx1=mob_scav/s/attack`) plays no clip | `db/resources/Events/Seed/scavdog_events.sql:16-36`; `registry/bindings-organic.md:119` | RECONSTRUCTED; STRONGLY INFERRED (pairing by name) |
| One-shot route | Event set 1624 → sequence 3134 on event 1001 with `KIS-abilities_human.KIS-superAbilityGeneral`; NVPs `animMode=1`, `oneShotAnim=sAttack1`, `one_shot_anim=sAttack1` | `db/resources/Events/Seed/creature_v2_events.sql:72-101`; `re/oneshot-route.md:60` | STRONGLY INFERRED |
| Reference spawn | `DebugArea_Ref_ScavDog` (76) fires 1433 every 20 passes (2 s) | `worknotes/nm-a02-sync.md:24` | CURRENT CIMMERIA IMPLEMENTATION |
| Hit route | Melee hit on the existing route (`KIS-abilities_human.KIS-SA_Melee_Target`, op 1399), no new server row. Ranged hit: standby edit (a) on BodySet 26 | `re/oneshot-route.md:60, 106, 117`; `registry/bindings-organic.md:121` | STRONGLY INFERRED (ranged: UNRESOLVED) |
| Death route | `KIS-abilities_human.Death`, event set 570 → sequence 1104; cited, no new row | `re/oneshot-route.md:60`; `registry/bindings-organic.md:122`; `evidence/uat-row-map-3.md:62` | STRONGLY INFERRED (death animation observed in UAT #2100, Z12 row 8, NF-09 PASS, `evidence/uat-row-map-3.md:62`; effects and pose not observed) |
| Cooked ability data | 1433 Mob Strike: AbilityTypeId 5, TargetTypeId 2, IsRanged false, CooldownSeconds 2, Flags 261, desc "Melee Attack -125F -15H", effect 1717 Strike Damage; 983 Bite: CooldownSeconds 3, effect 1092; 984 Infected Bite: CooldownSeconds 25 | `docs/reverse-engineering/findings/scavdog-combat-assets.md` § 6 | STRONGLY INFERRED; source label: ORIGINAL CLIENT VERIFIED |
| 1433 and 983 event set 300 | cooked ability has no event-set field; the 300 link is seed only (PR #822, RECONSTRUCTED); 983 has no client link to the ScavDog | `docs/reverse-engineering/findings/scavdog-combat-assets.md` § 7 answers 1-2 | RECONSTRUCTED |
| Other abilities | Not researched beyond 1433, 983 and 984. The original "all available relevant abilities" list (her § 12.1) is open | `evidence/lomiada-addendum-2026-12-01.txt:1105` | Not researched: NM-D25 to list |

## 6. Sound

| Item | Finding | Src | Status |
|---|---|---|---|
| Sound bank | `mob_scav` (`mobs\mob_scav.fev`), group `s`: attack, breathe, death, hit, shake | `re/sound-inventory.md:50` | STRONGLY INFERRED (source label for the bank path: ORIGINAL CLIENT VERIFIED); class: original client asset verified (second hand) |
| Attack sound | `mob_scav/s/attack` as `sfx1` on sequence 3100 (old route only) | `db/resources/Events/Seed/scavdog_events.sql:36`; `re/sound-inventory.md:112` | RECONSTRUCTED (binding); runtime resolution UNRESOLVED (U3); class: original client asset verified (second hand) |
| Hit and death sounds | `mob_scav/s/hit`, `s/death`: no cooked row names any `mob_scav/` path; present but not activated | `re/sound-inventory.md:113, 157` (M9); `registry/roster-defects-creatures-pets.md:30`; `audit/creatures-mechanicals.md:205` | STRONGLY INFERRED (C15: not searched exhaustively); class: original client asset verified (second hand) |
| Breathe, shake | Bank groups exist; no binding found | `re/sound-inventory.md:157` | STRONGLY INFERRED; class: original client asset verified (second hand) |
| Aggro and threat sounds | Not researched | — | Not researched: NM-D25 to list |
| Sound ownership | mob_scav.fev: attack (5 wave variants), breathe (2), death (3), hit (5), shake (3); no ScavDog notify and no cooked string names any mob_scav event path; BodySounds count 0; who plays them UNRESOLVED | `docs/reverse-engineering/findings/scavdog-combat-assets.md` § 5 | UNRESOLVED; source label: ORIGINAL CLIENT VERIFIED for the bank contents; class: original client asset verified (second hand) |
| Music on engage | Not researched for this body | `re/engage-music.md` | Not researched: NM-S02 row |

NM-C16 content search (2026-12-05, audit row 9): `mob_scav.fev` events, `MOB_ScavDog` `BodySounds` (count 0, no `AnimNotify_SGWSound`) and both cooked event paks (no `mob_scav` string) were read in QA, the launcher install and the Editor tree, which are byte-identical. Hit and death are **exists-needs-binding** (ORIGINAL CLIENT VERIFIED, static read; not tested in the game). See [known-limitation-audit § NM-C16 batch 1](../worknotes/known-limitation-audit.md#nm-c16-batch-1-content-level-re-search-p0-rows-game-archaeology-specialist-2026-12-05).

## 7. Effects

| Item | Finding | Src | Status |
|---|---|---|---|
| Attack effect | `VFX-ScavDog.VFX-Attack` on `pfx1`, socket `Top`, on the old sequence 3100 | `db/resources/Events/Seed/scavdog_events.sql:32-34` | RECONSTRUCTED (pairing by name) |
| Attach point and end event | Socket `Top` (bone `Bip01_Head`). End event not recorded; the effect is not shown to end on the one-shot route | `scavdog_events.sql:34`; `re/oneshot-route.md` | UNRESOLVED (NM-M01 fields) |
| Hit effect | Not researched (no hit-effect row found) | — | hooks listed above; effects Not researched: NM-C08 |
| Death presentation | Route cited; no effect or burst row | `re/oneshot-route.md:60` | hooks listed above; effects Not researched: NM-C08 |
| Idle effects | VFX-Idle1Drool and VFX-Idle2Drool particle systems exist in VFX-ScavDog.upk; what triggers them is not recorded in the source | `docs/reverse-engineering/findings/scavdog-combat-assets.md` § 1 | STRONGLY INFERRED; source label: ORIGINAL CLIENT VERIFIED |
| Hit and death hooks | KD_MOBs MOB-Hit, MOB-HitCrit, MOB-HitCrit2x, MOB-HitGlance, MOB-HitMiss, MOB-Death on MOB_ScavDog_00 and four local Mul_MOB_ScavDog_* exports; no attack hook | `docs/reverse-engineering/findings/scavdog-combat-assets.md` § 3 | STRONGLY INFERRED; source label: ORIGINAL CLIENT VERIFIED |
| Sockets | Loot, ground, Priority, Buff, DeBuff, Top (Bip01_Head), Center (Bone_AllFur); no mouth, jaw or weapon socket | `docs/reverse-engineering/findings/scavdog-combat-assets.md` § 4 | STRONGLY INFERRED; source label: ORIGINAL CLIENT VERIFIED |

## 8. Stats

| Item | Finding | Src | Status |
|---|---|---|---|
| Seed stats | The template row carries no health, damage or level stats beyond `level` 1 | `entity_templates.sql:169` | CURRENT CIMMERIA IMPLEMENTATION |
| Move speed | `move_speed` 0.8125 (8.125 m/s, 812.5 UU/s; run clip 975 UU/s over server speed = 1.20), seed row 76; was NULL, where the spawner uses `COALESCE(move_speed, 0.6)`. Owner decision D-NM58 (2026-12-06), value D-NM65. See § 9, "Speed change measured (NM-D45a)" | `re/movement-rotation-integration.md:95`; `worknotes/nm-d45a.md` | RECONSTRUCTED / OWNER DECISION / TEST ONLY / NOT TESTED LIVE |
| Test variants | Kept apart from the original values (D-NM14, NM-D11). No ScavDog test variant is recorded in this packet | `registry/roster-owners.md` (NM-D11 context) | Not researched: NM-D25 to list |
| Original statistics | Not researched | — | Not researched: NM-D25 to list |

## 9. Turning and locomotion

| Item | Finding | Src | Status |
|---|---|---|---|
| Turn clip | None. The dog runs its forward `run` clip whatever its heading | `re/movement-rotation-integration.md:16` | STRONGLY INFERRED |
| Yaw rate | Server yaw catches up at 11° per tick, so a new heading gives a run clip drifting sideways. The turn looks stepped | `re/movement-rotation-integration.md:16, 4` | STRONGLY INFERRED |
| Speed mismatch | Run clip 975 UU/s; server speed was 600 UU/s (feet covered about 1.6 times the ground distance). The owner chose the speed change (D-NM58, D-NM65): server speed is now 812.5 UU/s (8.125 m/s); clip over server speed is now 1.20 (was 1.63). Whether the feet still skate on the client is UNRESOLVED (V05-3) | `re/movement-rotation-integration.md:19, 104, 119`; `worknotes/nm-d45a.md` | STRONGLY INFERRED (clip and old speed); RECONSTRUCTED / OWNER DECISION / NOT TESTED LIVE (new speed) |
| Walk-run thresholds | Idle below 180 UU/s, walk 180-350, run above 350 (engine defaults) | `re/movement-rotation-integration.md:103`; `registry/turning-creatures.md:118` | STRONGLY INFERRED |
| Stop behaviour | `stop_npc_movement` then `face_target` at `chase/mod.rs:136-137` and `:376-379` | `re/movement-rotation-integration.md:165, 182` | CURRENT CIMMERIA IMPLEMENTATION |
| Root motion | `RootBoneOption` absent; `RootMotionMode` not read (U6) | `re/movement-rotation-integration.md:83, 86, 202` | UNRESOLVED |
| Leash and return | Test scenario only (`registry/test-readiness.md:81`); no leash evidence recorded | `registry/test-readiness.md:81` | Not researched: NM-D25 to list |
| Respawn | works in UAT (Z12 row 9, NF-15 PASS) | `evidence/uat-row-map-3.md:63` | CURRENT CIMMERIA IMPLEMENTATION; class: Current Cimmeria runtime observed (tester's note) |

### Speed change measured (NM-D45a)

Labels: RECONSTRUCTED (a server-side simulation, not the live client), OWNER DECISION (D-NM58, 2026-12-06; value D-NM65), TEST ONLY (`scavdog_speed_investigation.rs`), NOT TESTED LIVE. Full tables: [nm-d45-speed.md](../worknotes/nm-d45-speed.md); summary: [nm-d45a.md](../worknotes/nm-d45a.md).

Seed row 76 `move_speed` was NULL (runtime default 0.6, 6.0 m/s) and is now 0.8125 (8.125 m/s). The pin `live_db_scavdog_move_speed_is_0_8125` fails on the NULL seed.

| Chase of a still player | Start 10 m: first attack (AI tick, gap) | Start 20 m: first attack (AI tick, gap) |
|---|---|---|
| Before, 0.6 | tick 2, 4.00 m | tick 4, 2.00 m |
| After, 0.8125 | tick 2, 1.88 m | tick 3, 3.75 m |

Reach is 4.07 m and the body stop 0.46 m; every final gap is inside reach and above the stop. The kite test (player walks straight away from 10 m, gap after 10 s):

| Player speed | Dog 0.6 | Dog 0.8125 |
|---|---|---|
| 6.0 m/s | 16.00 m (holds) | 23.88 m (closes to 7.00 m, holds it seconds 6 to 8, then opens) |
| 8.125 m/s | 37.38 m | 39.39 m (about 18 m for seconds 1 to 7) |

One 0.8125 m leash step per 100 ms tick is below `ROUTE_END_REACHED` (1.0 m); this is a unit-level read, not exercised in a live chase.

**UNRESOLVED.**
- The client is told `runSpeed` 6.0 on the wire, while the seed says 8.125. Which speed the client shows is not known; V05-3 (lab, not run) settles it. The remote NPC's animation velocity comes from the filter over the position samples (`re/movement-rotation-integration.md` § 1.1), so the wire `runSpeed` is a possible client clamp or extrapolation input, not the animation input; whether it clamps is not read.
- A 6.0 m/s fleeing player is never brought into reach by the 0.8125 dog (the gap stalls at 7.00 m, then opens). The cause is not established (chase re-plan cadence and leash are candidates, unverified), so no reach is asserted for that row.

## 10. Aggro presentation

| Item | Finding | Src | Status |
|---|---|---|---|
| Entering combat (clip, sound, effect, bark, stance) | Not researched in this packet. No ScavDog row in the NM-S02 table was read | — | Not researched: NM-S02 row (ad4b) |
| Target frame | `method 11` absent, name None | `worknotes/nm-a04-target-frame.md:53` | CURRENT CIMMERIA IMPLEMENTATION |
| Faction on the target frame | Faction 10 (seed) | `entity_templates.sql:169` | CURRENT CIMMERIA IMPLEMENTATION |

## 11. Issues

Each row: evidence, cause if known, fix packet, verification, status. The four observations of her § 2.3 map to rows I1 to I4; I12 to I16 come from the UAT of PR #2100. Observation numbering follows the sentences of `evidence/lomiada-addendum-2026-12-01.txt` § 2.3 (lines 79-85): **a** moved towards and ran away, **b** running animation while rotating and pursuing, **c** stepped turning, **d** combat animation and presentation unsatisfactory.

| ID | Issue | Evidence | Cause if known | Fix packet | Verification | Status |
|---|---|---|---|---|---|---|
| I1 | Runs while rotating; direction and body orientation look unnatural (obs. 2.3 **a**, **b**) | `re/movement-rotation-integration.md:16` | No directional node; yaw catch-up 11° per tick (STRONGLY INFERRED) | NM-T06 (spec), NM-T07 (implementation), after D-NM34; NM-D25 lists the rest | NM-V05 (per addendum row 2.3); lab, not run | open |
| I2 | Turning is visibly stepped (obs. 2.3 **c**) | `re/movement-rotation-integration.md:4, 16` | Same yaw rate; D-NM34 open owner decision (server first) | NM-T06, NM-T07 (D-NM34) | lab, not run | open |
| I3 | Run clip speed does not match server speed (feet skate); part of the pursuit look (obs. 2.3 **b**) | `re/movement-rotation-integration.md:19, 104, 189` | 975 UU/s clip vs 600 UU/s server | NM-T06 (decision: accept, client patch, or move speed); owner chose move speed (D-NM58), NM-D45 set 0.8125 (D-NM65) | NM-V05 V05-3 (lab, not run) | speed changed server side, RECONSTRUCTED / NOT TESTED LIVE; client look UNRESOLVED |
| I4 | Combat animation and presentation unsatisfactory (obs. 2.3 **d**) | `audit/creatures-mechanicals.md:204` (76-2); `re/oneshot-route.md:60, 117` | Old sequence 3100 plays no clip; route not deployed (addendum § 2 row 2.3, "likely"); body has no `CachedNodeNames` (NM-C01) | NM-C14a (rows on main, #2132); NM-V00 (lab probe, not run); NM-K05 (patch, if the route fails) | NM-V00 V00-1 (`sAttack1` plays on the ScavDog); not run | open |
| I5 | No hit or death sound (M9) | `re/sound-inventory.md:157`; `audit/creatures-mechanicals.md:205` | Bank present; no cooked row names `mob_scav/` paths | NM-E13 (per roster-defects row 30) | lab | open (Known limitation) |
| I6 | Attack sound and effect may not play at runtime | `db/resources/Events/Seed/scavdog_events.sql:36`; `registry/roster-owners.md`; UAT #2100 Z12 rows 2-3 PASS (effect, attack sound), `evidence/uat-row-map-3.md:56-57` | Runtime resolution of `mob_scav/s/attack` UNRESOLVED (U3) | NM-C14 (whether `pfx1`/`sfx1` carry over) | lab | UNRESOLVED |
| I7 | Ranged hit may not show a hit reaction | `re/oneshot-route.md:106`; `registry/bindings-organic.md:121` | Op 1412 path has no cache; standby edit (a) | NM-V03 probe (per `re/oneshot-route.md:117`) | lab | open (UNRESOLVED) |
| I8 | Death presentation: animation present in UAT, effects and pose not observed | `evidence/uat-row-map-3.md:62` (Z12 row 8, NF-09 PASS) | Route cited (`registry/bindings-organic.md:122`); effects and pose not observed | NM-V03 family (lab); NM-C08 for effects | lab | open (effects and pose not observed) |
| I9 | No client name; the template is nameless | `entity_templates.sql:169`; `worknotes/nm-d02-log-names.md` § 3 | No client text names the body | none (UNRESOLVED) | none | UNRESOLVED |
| I10 | Original attack range, cover and role | Not researched | — | NM-B14 (role table, gap row) | — | Not researched |
| I11 | Aggro recognition, leash and return, multiplayer ownership presentation (her § 12.2 list) | Not researched in this packet | — | NM-S02 row; NM-E05 audit; NM-D25 to list | lab | Not researched |
| I12 | Bite animation missing (Z12 row 1) | `evidence/uat-row-map-3.md:55-63` (row 1, NF-07, FAIL) | Not traced in this packet | NM-C14a rows and NM-C14 | NM-V00 V00-1 | open; class: Current Cimmeria runtime observed (tester's note) |
| I13 | Bite, sound and damage not synchronized (row 4) | `evidence/uat-row-map-3.md:55-63` (row 4, NF-01, FAIL) | Not traced in this packet | NM-C14 | lab | open; class: Current Cimmeria runtime observed (tester's note) |
| I14 | Turning shows abrupt snapping (row 5) | `evidence/uat-row-map-3.md:55-63` (row 5, NF-05, FAIL) | Not traced in this packet | NM-B02 (for I2 also NM-T06 and NM-T07) | lab | open; class: Current Cimmeria runtime observed (tester's note) |
| I15 | Hit animation missing (row 7) | `evidence/uat-row-map-3.md:55-63` (row 7, NF-08, FAIL) | Not traced in this packet | NM-C11, then NM-C14 | lab | open; class: Current Cimmeria runtime observed (tester's note) |
| I16 | Attacker name missing from the combat log | `evidence/uat-row-map-3.md:65`; `evidence/uat-row-reconciliation.md:86` | Not traced in this packet | NM-D19 (D-NM15, gated) | lab | open; class: Current Cimmeria runtime observed (tester's note) |

## 12. Contract C17 stages

Filled only with stages reached (contract C17, `work-packets-ad4c.md` § Contract C17). Stage 5 has a dated cell. Stage 1 (research complete) is not reached: sections 2, 4, 5, 6, 7, 8, 9 and 10 are open.

| 1 Research complete | 2 Original asset verified | 3 Original behaviour statically verified | 4 Implementation complete | 5 Automated tests passed | 6 Offline package validation passed | 7 Client patch successfully loaded | 8 Deployed to the test environment | 9 Actual gameplay observed | 10 Manual UAT accepted |
|---|---|---|---|---|---|---|---|---|---|
|  |  |  |  | 2026-11-30 (commit 6fe760963): worknotes/NM-C14a.md:9-10, live-DB scavdog 7 passed, revert proof; merged in #2132 2026-12-01 | n/a: no client patch is involved in this packet | | | | |

Reasons for the blank and n/a cells:

- Stage 1: open rows in sections 2, 4, 5, 6, 7, 8, 9 and 10.
- Stage 2: no dated link to a verification report from this packet.
- Stage 3: no static behaviour verification recorded in this packet.
- Stage 4: NM-C14a rows are on main (`registry/test-readiness.md:129`) but not verified.
- Stage 6: n/a, no client patch is involved in this packet.
- Stage 7: no patch for the ScavDog is loaded.
- Stage 8: #2132 is in no tag and is not deployed (provenance/uat-2026-12-01.md:71).
- Stage 9: NM-V00 not run (`registry/test-readiness.md:134`).
- Stage 10: needs a tester.

## 13. Gaps for NM-M01 (what this dossier lacks against the template)

- § 2 original role (NM-B14), § 4 per-clip fields (14), § 5 full ability list, § 6 aggro, hit and death sounds, § 7 hit and death effects, § 8 original stats and test variants, § 9 leash and return, § 10 entering-combat presentation, the issue list fields (cause for I6 to I8), C17 stages 1 to 4 and 7 to 10 (blank, see section 12).

## 14. Completion disposition

`Open`. Open issue rows: I1 to I16. I3 waits on a decision; I6, I7 and I9 are UNRESOLVED; I10 and I11 are Not researched; I5 is a candidate Known limitation, not yet accepted. Section 12 stages 1 to 4 and 7 to 10 are blank, so the dossier cannot be `Complete`. NM-D25 lists what remains: [design/scavdog-remaining-work.md](../design/scavdog-remaining-work.md) (route-independent rows W01..W17; rows waiting for the V00 rerun R01..R09).

## Open items

- Stats source, leash and return, and the entering-combat row: listed in [design/scavdog-remaining-work.md](../design/scavdog-remaining-work.md) (W08, W09, W13).
- NM-V00 and NM-V03 are lab gates; no result is recorded here. `TEST ONLY / NOT TESTED LIVE`.
- The campaign's `registry/npc-completion.md` is not merged yet (NM-M02). No completion figure is given. Packets are ledger work; this dossier is not a gameplay result.
