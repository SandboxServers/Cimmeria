# Humanoid ranged and unarmed combat audit (NM-E02)

Type: audit (analysis). For the tester and the NM-E07/NM-E19 packets. Packet NM-E02, NPC combat master campaign. Last updated: 2026-12-01.

**TEST ONLY / NOT TESTED LIVE.** This page reads seeds, the campaign registries and earlier UAT maps. There was no lab run, no Ghidra and no x64dbg session. Only templates 24 and 1395 have live UAT rows, and both predate this audit. Every acceptance line below is a criterion for NM-G04, not a result.

## Scope

The 44 templates the roster register ([roster-owners.md](../registry/roster-owners.md), contract C13) gives NM-E02 with disposition `audit`. The register wins over the packet list in [work-packets-e.md](../work-packets-e.md). Not here:

- The 12 Visual Lineup clones (1410-1412, 1426, 1429, 1430, 1433, 1434, 1436, 1438, 1448, 1450) and the 143 `preserve-passive` rows. NM-E19 owns them.
- Seeds. A missing assignment is a proposal for NM-E07, and this page writes no seed.

## Format

The shared audit format from the gate spec:

- One heading per template, `### <tid> <name>`, with the register's name cell verbatim. The coverage checker matches `^### (\d+) `.
- **Fields.** Body, weapon component, ability set, event set and faction, each with an evidence class. A field nobody has proved is `UNRESOLVED (<packet>)`.
- **Assignment.** The ability-set evidence, from the NM-E01 registry row.
- **Preserve.** Passive or noncombat behaviour to keep, or `none`.
- **Acceptance.** 3-6 lines, `<tid>-<n>: <what to do> -> <what you see>` (contract C11).
- Templates that share a body, weapon and set sit under one `##` group with one shared paragraph. Each template lists only what differs.

Evidence classes (contract C2): ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Status labels: Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved.

## Facts every template shares

All 44 rows carry these values in `db/resources/Entities/Seed/entity_templates*.sql`. CURRENT CIMMERIA IMPLEMENTATION / Not tested.

- Class `mob`, flags 0, event set 570, no interaction set and no template patrol path.
- **Event set 570.** This is the standard mob event set. It binds death event 5001 to sequence 1104, `KIS-abilities_human.Death` ([bindings-mechanical.md](../registry/bindings-mechanical.md) row 4). The server's death path does not read it: it sends event set 1025, sequence 2140, to the same script for every entity ([death-presentation.md](../re/death-presentation.md) § 1).
- **Human death on screen.** UNRESOLVED (NM-C10 follow-up): [bindings-humanoid.md](../registry/bindings-humanoid.md) leaves the human death row open.
- **Hit reaction.** Most `HM_Animation` human stance sets (not `StaffMelee` or `StaffRanged`) hold `sHit`, `cHit`, `sHitS` and `cHitS`: ORIGINAL CLIENT VERIFIED / Original asset verified; the SMG stance set itself is UNRESOLVED (NM-D09, NM-D18) ([bindings-humanoid.md](../registry/bindings-humanoid.md)). Whether a hit on an NPC plays one is intermittent on 1395 and fails on 24. UNRESOLVED (NM-C11 -> NM-D09, NM-D18). Pipeline: [hit-reaction-pipeline.md](../../../reverse-engineering/findings/hit-reaction-pipeline.md).
- **Ability choice.** `choose_npc_ability_within_reach` (`crates/cell-combat/src/cell/service/npc_ai/ability_select.rs`) picks an off-cooldown melee ability first when the target is inside melee reach (NC-20), then the lowest-id off-cooldown ability that reaches the target, else the unfiltered lowest-id pick (`choose_npc_ability`). A template with no ability set holds fire: `PLACEHOLDER_POLICY` is `Never` (NR-15), so 592 is not granted. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment.** No ability-set assignment here is ORIGINAL CLIENT VERIFIED. That is the NM-E01 headline: [ability-evidence.md](../registry/ability-evidence.md).
- **Aggro.** Faction 10 is hostile on sight. Faction 3 is the players' own faction, so a faction-3 NPC never attacks a player. An `aggression_override` on a spawn row replaces both: 3 is NEUTRAL (`db/resources/Worlds/Tables/spawnlist.sql` comment). Every `DebugArea_Gallery_<tid>` spawn sets override 3, so a gallery copy only fights after a player attacks it.
- **Spawn counts.** As in [completion-matrix-world.md](../completion-matrix-world.md) and [completion-matrix-debug-area.md](../completion-matrix-debug-area.md). They are not repeated here.
- **Movement and cover.** NM-B04 and NM-B06 own the distance and cover rules. `use_cover` is a seed value only: UNRESOLVED (NM-B06 -> NM-B07).

## Set 1: pistol humans

Set 1 holds one ability, 579 Pistol Auto Attack. The set row is EARLIEST LEGACY DATA. Pairing it with a `WP_Pistol_*` component is STRONGLY INFERRED from the weapon map's Pistol row ([weapon-map.md](../../npc-combat-v2/weapon-map.md)).

The pistol shot and stance sequences are UNRESOLVED (NM-E06 trace, per [bindings-humanoid.md](../registry/bindings-humanoid.md)). That registry says no in-scope template wears a pistol. All four rows below do, so its pistol row is stale.

### 15 Cellblock Guard
- **Fields.** `BS_HumanMale`, `AR_H_SGC`, `WP_Pistol_1A`, weapon item 55, level 1, faction 10, set 1, loot 2, `use_cover` true. All seed values: EARLIEST LEGACY DATA (legacy row).
- **Assignment.** EARLIEST LEGACY DATA (ability-evidence, set 1 row; 15 is a legacy row).
- **Preserve.** The Cellblock spawn `ArmYourself_NIDGuard` sets override 3, so it is a neutral tutorial guard. Keep it neutral.
- **Acceptance.**
  - 15-1: walk up to the Cellblock `ArmYourself_NIDGuard` without attacking -> the guard does not attack.
  - 15-2: attack the Debug Area gallery copy -> it turns to you and fires its pistol (579).
  - 15-3: watch its shots -> each shot has a pistol firing animation and sound. Expect a fail until NM-E06 traces them.
  - 15-4: kill it -> a death animation plays and it stops attacking.
  - 15-5: wait 20 s by the gallery spawn -> it respawns.

### 219 Storage Lo'taur
- **Fields.** `BS_HumanFemale`, base armour, `WP_Pistol_1A`, no weapon item, level 50, faction 1, set 1. EARLIEST LEGACY DATA (legacy row).
- **Assignment.** EARLIEST LEGACY DATA (ability-evidence, set 1 row).
- **Preserve.** A stationary Harset storage attendant (`Harset_StorageLotaur`, `is_stationary` true). Faction 1 never aggroes, so set 1 only matters if a content chain turns her hostile.
- **Acceptance.**
  - 219-1: walk up to her in Harset -> she stays at her post and does not attack.
  - 219-2: look at her -> she holds a pistol.
  - 219-3: walk past her several times -> she never draws or fires.

### 1374 DebugArea Arena Yellow Faction
- **Fields.** As 219 (HF, pistol), level 5, faction 29 (arena), set 1, loot 2, `use_cover` false. CURRENT CIMMERIA IMPLEMENTATION (debug row).
- **Assignment.** CURRENT CIMMERIA IMPLEMENTATION (ability-evidence, set 1 row).
- **Preserve.** The two `DebugArea_Arena_Yellow` spawns fight the arena's other factions. Keep that.
- **Acceptance.**
  - 1374-1: stand outside the arena -> the yellow pair fights the other arena factions.
  - 1374-2: watch one shoot -> a pistol firing animation and sound play.
  - 1374-3: watch one die -> a death animation plays and it stops attacking.

### 1377 DebugArea Respawn Timer Target
- **Fields.** As 15 (HM, SGC, pistol, item 55), level 1, faction 10, set 1, loot 2, `use_cover` false. CURRENT CIMMERIA IMPLEMENTATION (debug row).
- **Assignment.** CURRENT CIMMERIA IMPLEMENTATION (ability-evidence, set 1 row).
- **Preserve.** It is a respawn test target. `DebugArea_Respawn_Fast` respawns after 10 s; `DebugArea_Respawn_Slow` takes the default. Both set override 3.
- **Acceptance.**
  - 1377-1: kill the Fast target -> it respawns 10 s later.
  - 1377-2: kill the Slow target -> it respawns after the default delay, later than the Fast one.
  - 1377-3: attack either one -> it fires its pistol back.

## Set 3: SMG humans, NID and Castle hostiles

Set 3 holds one ability, 559 Automatic Weapon Auto Attack. The set row ("NID guard (SMG) ability set") is EARLIEST LEGACY DATA. Its effect 5310 is RECONSTRUCTED (NC-25). The bodies are `BS_HumanMale` (170 is `BS_HumanFemale`) with an SMG component, faction 10.

- **Animation.** The SMG attack sequence and stance set are UNRESOLVED (NM-D18 for 24, NM-D09 for 1395, [bindings-humanoid.md](../registry/bindings-humanoid.md)).
- **Sound, sync and impact.** UNRESOLVED (NM-C09, NM-C11 -> NM-D18). The tester recorded these as failures on 24 ([uat-row-map-3.md](../evidence/uat-row-map-3.md), Z12).
- **Castle respawn.** The Castle spawns respawn after 120 s.

### 24 NID Guard
- **Fields.** HM, `AR_H_SGC`, `WP_SMG_1A`, item 21, level 1, faction 10, set 3, loot 2, `use_cover` true. EARLIEST LEGACY DATA (legacy row).
- **Assignment.** EARLIEST LEGACY DATA (ability-evidence, set 3 row).
- **Preserve.** The twelve Cellblock guard posts (mess hall, barracks, hallways). Three Debug Area copies: `DebugArea_Yard_Hostile_2`, `DebugArea_Ref_NID` (the Z12 test spawn) and `DebugArea_Gallery_24` (override 3, neutral).
- **UAT (Z12, spawn 14300).** P8 F4. Fails: shot sound #4, impact effect #5, sync #6, hit animation #10. #7 moves to cover is uncertain (NM-B06 -> NM-B07). Current Cimmeria runtime observed, pre-fix.
- **Acceptance.**
  - 24-1: approach `DebugArea_Ref_NID` -> it aggroes, plays the SMG shot animation and shows a muzzle flash and projectile.
  - 24-2: listen to a burst -> the shot sound matches each shot (Z12 #4, #6).
  - 24-3: get hit -> an impact effect shows on you (Z12 #5).
  - 24-4: shoot it -> it plays a hit reaction (Z12 #10).
  - 24-5: fight it near the rear cover wall -> it keeps its distance and uses cover (tester note; NM-B07).
  - 24-6: kill it -> it dies and stops attacking. Its loot is lootable, and it respawns 20 s later.

### 146 NID Guard - Castle outside
- **Fields.** HM, `AR_H_Clothing00` Winter, SMG component, no weapon item, level 1, faction 10, set 3, loot 4, `use_cover` true. Seed values: CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment.** RECONSTRUCTED: NA43 gave it set 3 (`entity_templates.sql:7`; ability-evidence, set 3 row).
- **Preserve.** The fifteen `Castle_NidGuard*` outdoor posts.
- **Acceptance.**
  - 146-1: approach a Castle outdoor NID guard -> it aggroes and fires its SMG with a shot animation.
  - 146-2: shoot it -> it plays a hit reaction.
  - 146-3: kill it -> it dies, it is lootable, and it respawns after 120 s.
  - 146-4: look at it -> it wears winter clothing and holds an SMG.

### 148 NID Guard - Castle inside
- **Differs from 146.** `AR_H_SGC`, item 21. RECONSTRUCTED (NA43).
- **Preserve.** The three `Castle_NidGuard*Inside` posts.
- **Acceptance.**
  - 148-1: enter the Castle interior -> the inside guards aggro and fire their SMGs with a shot animation.
  - 148-2: shoot one -> it plays a hit reaction.
  - 148-3: kill one -> it dies, it is lootable, and it respawns after 120 s.

### 169 Castle_Romney
- **Differs from 148.** Name id 6962, loot 5. RECONSTRUCTED (NA43).
- **Preserve.** The single named post `Castle_Romney`.
- **Acceptance.**
  - 169-1: approach Romney -> he aggroes and fires his SMG.
  - 169-2: kill him -> he dies and drops loot table 5 loot.
  - 169-3: wait 120 s -> he respawns at his post.

### 170 Castle_Muelbach
- **Differs from 169.** `BS_HumanFemale`, name id 6965. RECONSTRUCTED (NA43).
- **Preserve.** The single named post `Castle_Muelbach`.
- **Acceptance.**
  - 170-1: approach Muelbach -> she aggroes and fires her SMG with a female-body shot animation.
  - 170-2: shoot her -> she plays a hit reaction.
  - 170-3: kill her -> she dies, is lootable, and respawns after 120 s.

### 171 Castle_BravoOfficer
- **Differs from 146.** Name id 6966, loot 5. RECONSTRUCTED (NA43).
- **Preserve.** The three `Castle_BravoOfficer*` posts.
- **Acceptance.**
  - 171-1: approach the Bravo officers -> all three aggro and fire their SMGs.
  - 171-2: kill one -> the other two keep fighting.
  - 171-3: kill all three -> each is lootable and respawns after 120 s.

### 181 NID Guard - Castle inside L2
- **Differs from 148.** Level 2. RECONSTRUCTED (clone of 148).
- **Preserve.** Spawn-row patrol paths 2087, 2089, 2091 and 2092 (`HallPatrol`, `TransPatrol`), plus a stationary `Castle_Pop_Symbiote_2` post.
- **Acceptance.**
  - 181-1: watch a `Castle_Pop_HallPatrolN_2` guard -> it walks its patrol route.
  - 181-2: get in range during its patrol -> it leaves the route, aggroes and fires.
  - 181-3: break off and leave -> it returns to its patrol.
  - 181-4: kill it -> it respawns after 120 s and resumes the patrol.

### 182 NID Guard - Castle inside L3
- **Differs from 148.** Level 3. RECONSTRUCTED (clone of 148).
- **Preserve.** Spawn-row patrol paths 2086 and 2088, a stationary Symbiote post, and the Throne and BunkerTunnel posts.
- **Acceptance.**
  - 182-1: watch a `Castle_Pop_HallPatrolW_1` guard -> it walks its patrol route.
  - 182-2: enter the throne room -> the Throne guards aggro and fire.
  - 182-3: kill one -> it respawns after 120 s.

### 183 NID Guard - Castle inside L4
- **Differs from 148.** Level 4, loot 5. RECONSTRUCTED (clone of 148).
- **Preserve.** The HallPost, TransB, Throne and BunkerTunnel posts.
- **Acceptance.**
  - 183-1: approach `Castle_Pop_Throne_1` -> it aggroes and fires its SMG.
  - 183-2: kill it -> it drops loot table 5 loot.
  - 183-3: wait 120 s -> it respawns.

### 184 NID Guard - Castle outside L2
- **Differs from 146.** Level 2, name id 7703. RECONSTRUCTED (clone of 146).
- **Preserve.** The `FieldW_3` and `BunkerApproach_2` posts.
- **Acceptance.**
  - 184-1: approach the west field -> it aggroes and fires its SMG.
  - 184-2: shoot it -> it plays a hit reaction.
  - 184-3: kill it -> it respawns after 120 s.

### 185 NID Guard - Castle outside L3
- **Differs from 146.** Level 3, name id 7703. RECONSTRUCTED (clone of 146).
- **Preserve.** The `FieldW_2` and `BunkerApproach_1` posts.
- **Acceptance.**
  - 185-1: approach the bunker -> it aggroes and fires its SMG.
  - 185-2: kill it -> it is lootable.
  - 185-3: wait 120 s -> it respawns.

### 186 NID Guard - Castle outside L4
- **Differs from 146.** Level 4, name id 7703, loot 5. RECONSTRUCTED (clone of 146).
- **Preserve.** The `FieldW_1` post.
- **Acceptance.**
  - 186-1: approach `Castle_Pop_FieldW_1` -> it aggroes and fires its SMG.
  - 186-2: kill it -> it drops loot table 5 loot.
  - 186-3: wait 120 s -> it respawns.

## Set 3: Harset and Command Center humans

These rows were authored for the Harset rebuild ([H11.md](../../harset-rebuild/worknotes/H11.md)). They are HM with an SMG component and no weapon item. The friendly rows (faction 1) never aggro, so set 3 only matters if a content chain turns them hostile; their hostile twins (faction 10) fight. Assignment: RECONSTRUCTED, Harset-authored (ability-evidence, set 3 row). The weapon match is STRONGLY INFERRED where `WP_SMG_1A` is present. The SMG sequences are UNRESOLVED (NM-D18).

### 212 Hansen
- **Fields.** `AR_H_SGC`, level 50, faction 1, speaker 950. CURRENT CIMMERIA IMPLEMENTATION.
- **Preserve.** Stationary at `Harset_Hansen` (respawn 30 s). Speaker 950 dialog.
- **Acceptance.**
  - 212-1: walk up to Hansen -> he does not attack.
  - 212-2: talk to him -> his dialog opens under speaker 950.
  - 212-3: look at him -> he wears SGC armour and holds an SMG.

### 213 Jacobs
- **Fields.** `AR_H_SGC`, level 50, faction 1, no speaker. CURRENT CIMMERIA IMPLEMENTATION.
- **Preserve.** Stationary at `Harset_Jacobs`.
- **Acceptance.**
  - 213-1: walk up to Jacobs -> he does not attack.
  - 213-2: walk past him repeatedly -> he stays at his post.
  - 213-3: look at him -> he holds an SMG.

### 214 Blackstock
- **Fields.** `AR_H_SGC`, level 50, faction 1, speaker 948. CURRENT CIMMERIA IMPLEMENTATION.
- **Preserve.** Stationary at `CmdCenter_Blackstock` (world 68). Speaker 948 dialog.
- **Acceptance.**
  - 214-1: enter the Command Center -> Blackstock does not attack.
  - 214-2: talk to him -> his dialog opens under speaker 948.
  - 214-3: look at him -> he holds an SMG.

### 215 Opheltes
- **Fields.** `AR_H_Clothing00` Winter, level 50, faction 1, speaker 399. CURRENT CIMMERIA IMPLEMENTATION.
- **Preserve.** Stationary at `CmdCenter_Opheltes` (world 68). Speaker 399 dialog.
- **Acceptance.**
  - 215-1: enter the Command Center -> Opheltes does not attack.
  - 215-2: talk to him -> his dialog opens under speaker 399.
  - 215-3: look at him -> he wears winter clothing and holds an SMG.

### 216 Lance Corporal Grogan
- **Fields.** `AR_H_SGC`, level 36, faction 1, no speaker. No spawn row. CURRENT CIMMERIA IMPLEMENTATION.
- **Preserve.** none (nothing spawns it). Its hostile twin is 222.
- **Acceptance.**
  - 216-1: search the spawn seeds -> no row places 216. Test blocked until a chain or spawn adds one.
  - 216-2: spawn it with a GM command -> it does not attack.
  - 216-3: look at it -> it holds an SMG.

### 217 Dawson
- **Fields.** `AR_H_SGC`, level 11, faction 1, speaker 1139. No spawn row. CURRENT CIMMERIA IMPLEMENTATION.
- **Preserve.** Speaker 1139 dialog, if a chain spawns him. Hostile twin 223.
- **Acceptance.**
  - 217-1: search the spawn seeds -> no row places 217. Test blocked.
  - 217-2: spawn it with a GM command -> it does not attack.
  - 217-3: talk to it -> speaker 1139 dialog opens.

### 218 NID Operative
- **Fields.** `AR_H_Clothing00` Winter, level 31, faction 10, set 3. CURRENT CIMMERIA IMPLEMENTATION.
- **Preserve.** Only the neutral gallery copy spawns it.
- **Acceptance.**
  - 218-1: attack the gallery copy -> it turns and fires its SMG with a shot animation.
  - 218-2: shoot it -> it plays a hit reaction.
  - 218-3: kill it -> it dies, stops attacking, and respawns after 20 s.

### 220 Lethander's Contact
- **Fields.** `AR_H_Clothing00` Winter, level 50, faction 1. No spawn row. CURRENT CIMMERIA IMPLEMENTATION.
- **Preserve.** none (nothing spawns it).
- **Acceptance.**
  - 220-1: search the spawn seeds -> no row places 220. Test blocked.
  - 220-2: spawn it with a GM command -> it does not attack.
  - 220-3: look at it -> it wears winter clothing and holds an SMG.

### 222 Lance Corporal Grogan (hostile)
- **Differs from 216.** Faction 10. CURRENT CIMMERIA IMPLEMENTATION.
- **Preserve.** Only the gallery copy spawns it.
- **Acceptance.**
  - 222-1: attack the gallery copy -> it fires its SMG back.
  - 222-2: shoot it -> it plays a hit reaction.
  - 222-3: kill it -> it dies and respawns after 20 s.

### 223 Dawson (hostile)
- **Differs from 217.** Faction 10; keeps speaker 1139. CURRENT CIMMERIA IMPLEMENTATION.
- **Preserve.** Only the gallery copy spawns it.
- **Acceptance.**
  - 223-1: attack the gallery copy -> it fires its SMG back.
  - 223-2: kill it -> it dies and stops attacking.
  - 223-3: wait 20 s -> it respawns.

### 260 Harset - Sgt. Kaerlia (PROVISIONAL)
- **Fields.** `BS_HumanFemale`, `AR_H_SGC`, **no weapon component**, level 50, faction 1, set 3, speaker 3219. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment.** RECONSTRUCTED, not weapon-matched: a provisional block-guard placeholder (FZ-19, D-FZ10). She carries an SMG set with no SMG. Known limitation.
- **Preserve.** Stationary at `Harset_Kaerlia`. Speaker 3219 dialog.
- **Acceptance.**
  - 260-1: walk up to her -> she does not attack.
  - 260-2: talk to her -> speaker 3219 dialog opens.
  - 260-3: look at her -> she holds no weapon (expected while provisional).

## Set 3: Debug Area arena and test rows

Debug rows, all CURRENT CIMMERIA IMPLEMENTATION (ability-evidence, set 3 row). They exist to exercise combat, cover and death, so their passive behaviour is the test layout itself.

### 1370 DebugArea Arena Op-CORE Soldier
- **Fields.** Op-CORE body as 174, SMG, item 21, level 5, faction 3, **set 3** (not 366), `use_cover` false.
- **Preserve.** The two `DebugArea_Arena_Praxis` spawns fight the arena's hostile factions on the players' side.
- **Acceptance.**
  - 1370-1: watch the arena -> the Praxis soldiers fire SMGs at the NID guards.
  - 1370-2: stand next to one -> it never targets you.
  - 1370-3: watch one die -> a death animation plays and it stops firing.

### 1372 DebugArea Arena NID Guard
- **Fields.** As 24, level 5, faction 10, `use_cover` false.
- **Preserve.** The three `DebugArea_Arena_NID` spawns.
- **Acceptance.**
  - 1372-1: watch the arena -> the NID guards fire SMGs at the Praxis soldiers.
  - 1372-2: enter the arena -> they aggro on you as well.
  - 1372-3: kill one -> it dies and stops firing.

### 1373 DebugArea Arena Green Sniper
- **Fields.** HM, Winter, SMG, no item, level 5, faction 27 (arena), set 3, loot 2, `use_cover` false. The name says sniper; the component is an SMG.
- **Preserve.** The two `DebugArea_Arena_Green` spawns.
- **Acceptance.**
  - 1373-1: watch the arena -> the green pair fires at the other factions.
  - 1373-2: watch a shot -> an SMG shot animation plays (no sniper rifle).
  - 1373-3: kill one -> it dies and is lootable.

### 1375 DebugArea Cover Rifleman
- **Fields.** As 24, level 5, faction 10, loot 2, `use_cover` **true**.
- **Preserve.** The three `DebugArea_Cover_Rifleman` spawns are the cover test.
- **Acceptance.**
  - 1375-1: approach a rifleman -> it moves to cover before firing (NM-B06/B07).
  - 1375-2: flank its cover -> it changes cover and keeps attacking.
  - 1375-3: kill it -> it dies behind or at its cover.

### 1376 DebugArea Death Test NID Operative
- **Fields.** As 24, level 31, name id 7581, faction 10, loot 2, `use_cover` false.
- **Preserve.** The four `DebugArea_Death_Operative` spawns are the death test.
- **Acceptance.**
  - 1376-1: kill an operative -> a death animation plays and the corpse stays down.
  - 1376-2: watch after the kill -> it fires no more shots.
  - 1376-3: loot it -> loot table 2 opens.

## Set 366: Op-CORE soldiers

Set 366 holds 559 Automatic Weapon Auto Attack and 595 Automatic Weapon Melee AA. It is STRONGLY INFERRED (NR-12, [NR-12-ruling.md](../../npc-combat-v2/worknotes/NR-12-ruling.md); weapon map). Body: HM, `AR_Global.Prisoner_Boots` plus `AR_H_Clothing00` PL1 and PT1, an SMG, item 21. The head varies.

The world rows are faction 1 or 3. They stay friendly (`live_db_b1_world_templates_stay_friendly`, NR-12), so set 366 only matters if a spawn overrides aggression. Only 1395 is hostile.

Inside its melee reach an NPC takes an off-cooldown melee ability first (NC-20), so 595 swings at close range and 559 fires beyond it. The SMG sequences are UNRESOLVED (NM-D09).

### 174 Castle_OpCoreSoldier
- **Fields.** Head_02, level 4, faction 1.
- **Preserve.** The `Castle_Pop_Armory_Soldier1/2` posts. Keep them friendly.
- **Acceptance.**
  - 174-1: enter the Castle armory -> the soldiers do not attack.
  - 174-2: look at one -> it wears Op-CORE gear with an SMG.
  - 174-3: stand by them for a minute -> they stay friendly and at their posts.

### 175 Castle_OpCoreSoldier_Wander
- **Fields.** Head_04, level 4, faction 1. The name says wander, but neither the template nor its spawns have a patrol. UNRESOLVED (NM-B04).
- **Preserve.** The `Castle_Pop_Armory_Soldier3/4` posts.
- **Acceptance.**
  - 175-1: walk up to one -> it does not attack.
  - 175-2: watch for a minute -> record whether it wanders (expected: no route in the seeds).
  - 175-3: look at it -> Head_04 differs from 174's Head_02.

### 178 Castle_SgtStanton
- **Fields.** Head_00, level 50, faction 1. No spawn row (its standoff twin 188 spawns).
- **Preserve.** none (nothing spawns it).
- **Acceptance.**
  - 178-1: search the spawn seeds -> no row places 178. Test blocked.
  - 178-2: spawn it with a GM command -> it does not attack.
  - 178-3: look at it -> it holds an SMG.

### 187 Castle_OpCoreSoldier_Standoff
- **Fields.** As 174, faction 3, `use_cover` true.
- **Preserve.** The four `Castle_Standoff_Courtyard_Soldier` posts (respawn 120 s). Faction 3 is the players' own.
- **Acceptance.**
  - 187-1: enter the courtyard standoff -> the soldiers do not attack you.
  - 187-2: bring a hostile into range -> they fire on it (559) and swing at close range (595).
  - 187-3: watch one die -> it respawns after 120 s.

### 188 Castle_SgtStanton_Standoff
- **Fields.** As 178, level 4, faction 3, `use_cover` true.
- **Preserve.** The `Castle_Standoff_SgtStanton` post.
- **Acceptance.**
  - 188-1: enter the standoff -> Stanton does not attack you.
  - 188-2: bring a hostile into range -> he fires on it.
  - 188-3: look at him -> he wears Head_00 and holds an SMG.

### 419 Castle_GuardPostSentry
- **Fields.** As 174 (Head_02), level 4, faction 1.
- **Preserve.** The stationary `Castle_DefenseQ1_Sentry` post.
- **Acceptance.**
  - 419-1: approach the sentry -> it stays at its post and does not attack.
  - 419-2: walk around it -> it does not move.
  - 419-3: look at it -> it holds an SMG.

### 425 Castle_DefenseQ3_Giver
- **Fields.** As 178 (Head_00), level 4, faction 3, `use_cover` true. The name and the spawn tag say quest giver, but the template has no interaction set. UNRESOLVED (NM-E07).
- **Preserve.** The stationary `Castle_DefenseQ3_Giver` post.
- **Acceptance.**
  - 425-1: walk up to it -> it does not attack.
  - 425-2: try to interact -> record whether any mission offer appears.
  - 425-3: look at it -> it holds an SMG.

### 1331 DebugArea - Friendly (faction 9 Friendly_Ambient)
- **Fields.** As 174, level 1, faction 9. CURRENT CIMMERIA IMPLEMENTATION.
- **Preserve.** The two `DebugArea_Yard_Friendly` spawns (respawn 30 s) show the faction-9 reaction.
- **Acceptance.**
  - 1331-1: walk up to one in the yard -> it does not attack.
  - 1331-2: attack it -> record whether it fights back (faction 9 reaction).
  - 1331-3: kill it -> it respawns after 30 s.

### 1395 Debug Area - NR Firearm Human
- **Fields.** As 174, level 4, faction 10 (hostile). CURRENT CIMMERIA IMPLEMENTATION.
- **UAT (Z14, spawn 14360).** P18 F2. Fails: shot sound #11 and attack-damage sync #15 (NF-10, NF-01). Intermittent: shot animation #9 and hit animation #17. #7 turning needs a retest (NM-A10). All -> NM-D09. Current Cimmeria runtime observed, pre-fix ([uat-row-map-1.md](../evidence/uat-row-map-1.md)).
- **Acceptance.**
  - 1395-1: approach `DebugArea_NR_Human_Firearm` -> it turns to face you before its first shot (Z14 #7).
  - 1395-2: watch ten shots -> every shot plays a shot animation (Z14 #9).
  - 1395-3: listen -> the shot sound and the damage land with each shot (Z14 #11, #15).
  - 1395-4: shoot it ten times -> each hit plays a hit reaction (Z14 #17).
  - 1395-5: close to melee range -> it swings (595) with a melee animation and sound.
  - 1395-6: kill it -> it dies, stops attacking, and respawns after 20 s.

## Set 390: unarmed humans

Set 390 holds 733 Fists Melee AA. It is STRONGLY INFERRED: unarmed hostile humanoids get the player's unarmed attack (ability-evidence § B7; NR-33a/b, D-NR6). Body: HM, Lucian armour, no weapon. Faction 10.

The human unarmed animation is UNRESOLVED. [bindings-humanoid.md](../registry/bindings-humanoid.md) traces `Hand2Hand` only for the Jaffa body; the human Kismet candidate is `KD_WP-Human` `HM-Hand2Hand_Melee_*`, unconfirmed (NM-C04 follow-up).

### 151 Lucian - Blue Faction Scientist
- **Fields.** `AR_H_Lucia` with Head_05, level 1, name id 7912, no loot table.
- **Preserve.** Only the neutral gallery copy spawns it.
- **Acceptance.**
  - 151-1: attack the gallery copy -> it closes to melee and punches (733).
  - 151-2: watch a punch -> an unarmed melee animation plays. Expect a fail until the human unarmed binding is traced.
  - 151-3: kill it -> it dies and stops attacking.
  - 151-4: wait 20 s -> it respawns.

### 152 Lucian - Slum Dweller
- **Fields.** `AR_H_Lucia`, level 1, name id 7920, no loot table.
- **Preserve.** Only the neutral gallery copy spawns it.
- **Acceptance.**
  - 152-1: attack the gallery copy -> it closes to melee and punches.
  - 152-2: get punched -> damage lands with each punch animation.
  - 152-3: kill it -> it dies and respawns after 20 s.

### 1341 DebugArea - Wanderer
- **Fields.** As 152, name id 7514. CURRENT CIMMERIA IMPLEMENTATION.
- **Preserve.** The `DebugArea_Slope_Wander` spawn (respawn 30 s, not stationary). Whether it wanders is a movement question: UNRESOLVED (NM-B04).
- **Acceptance.**
  - 1341-1: approach the slope -> it aggroes and runs to melee range.
  - 1341-2: watch it fight -> it punches with an unarmed animation.
  - 1341-3: kill it -> it respawns after 30 s.
