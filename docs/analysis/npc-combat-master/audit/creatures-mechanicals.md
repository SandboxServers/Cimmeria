# Creature and mechanical combat audit (NM-E05)

Status: TEST ONLY / NOT TESTED LIVE. Docs only: no code, no seed, no lab, no Ghidra. Base: `origin/main` a33d62060.

Scope: the templates [registry/roster-owners.md](../registry/roster-owners.md) (NM-E09, contract C13) gives NM-E05: 4, 69, 70, 71, 73, 74, 75, 76, 77, 78, 79, 80, 81, 145, 400, 1396, 1557, 1562, 1563. The 13 Debug Area lineup clones (1554-1556, 1559-1561, 1564-1570) and the preserve-passive row 2333 get their headings in NM-E19. Rows 72 and 1558 are removed (D-NM12) and have no heading. The lineup rows 1557, 1562 and 1563 have no source template: only their body is audited.

## Format

- One heading per template, `### <tid> <name>`, with the register's name cell verbatim (the checker matches `^### (\d+) `).
- **Fields:** body, weapon or component, ability set and abilities, event set, faction, each with an evidence class. A field the sources cannot prove is `UNRESOLVED (<packet>)`.
- **Assignment:** ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA or RECONSTRUCTED, with its source row in [registry/ability-evidence.md](../registry/ability-evidence.md) (NM-E01). A missing assignment is a proposal for NM-E07; no seed is written here.
- **Preserve:** passive or noncombat behaviour to keep, or `none`.
- **Acceptance:** 3-6 criteria, `<tid>-<n>: <action> -> <observation>` (contract C11). All are TEST ONLY / NOT TESTED LIVE until a tester runs them.
- Evidence classes: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Status labels: Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved.

Sources are cited, not restated, in this order: [completion-matrix-world.md](../completion-matrix-world.md) and [completion-matrix-debug-area.md](../completion-matrix-debug-area.md) (both CURRENT CIMMERIA IMPLEMENTATION, "matrix" below); `registry/ability-evidence.md` § 3-4 ("AE"); [registry/bindings-mechanical.md](../registry/bindings-mechanical.md) (NM-C02, "BM"), [registry/bindings-organic.md](../registry/bindings-organic.md) (NM-C03, "BO"), [re/death-presentation.md](../re/death-presentation.md) (NM-C10), [re/sound-inventory.md](../re/sound-inventory.md) (NM-C09), [re/titan-restoration.md](../re/titan-restoration.md) (NM-D06); then the seeds. "UAT #2100" is the per-spawn pass/fail count from the PR #2100 run in the matrix (P pass, F fail, NT not tested); it is Current Cimmeria runtime observed, not original behaviour.

Shared facts. Every row is level 1. Every template with an ability set uses event set 570 (death sequence 1104) unless noted. No ability assignment in this audit is ORIGINAL CLIENT VERIFIED (AE § 3). The AE § 4 fallback `NPC_DEFAULT_ABILITY` 592 (`aggro.rs:116`) applies only to an empty ability list; D-NC13 makes a template with no set and no firearm hold fire.

## Prisoner retrieval unit bodies (4, 145, 1563)

4 and 145 use package `MOB_CA_DroneTank`, BodySet `BS_MOB_DroneFlyer` (components `MOB_DroneFlyer00`); 1563 uses the same package but the tank BodySet `BS_MOB_DroneTank` (BM § 2.1 pointer rows). BM: BodySet `BS_MOB_DroneFlyer` [47] caches no node names, and `Flyer_Animset` has no attack sequence (Known limitation). The attack is presented by ability 221's event set 802 (beam sequences 1866 and 2894). Death is event set 570 -> 1104 (`sDeath1` 2.167 s). Sound (NM-C09): `zat_elec_1a` beam and hit, `mob_caDroneFlyer` death notifies; the interrupt path is misspelled `interupt` (M5).

### 4 Prisoner retrieval unit

- **Fields:** body `MOB_CA_DroneTank.BS_MOB_DroneFlyer` (CURRENT CIMMERIA IMPLEMENTATION; asset ORIGINAL CLIENT VERIFIED, BM); no weapon (component beam via event set 802, BM); set 2 = 221 Energy Shock (EARLIEST LEGACY DATA, AE § 3); event set 570; faction H 10 (matrix). Spawns 12:1, 1300:2.
- **Assignment:** EARLIEST LEGACY DATA (AE set 2 row and template 4). No client record ties set 2 to the PRU.
- **Preserve:** the stationary spawn and no cover use (`entity_templates.sql:8`, NA22, CURRENT CIMMERIA IMPLEMENTATION).
- **Acceptance:**
- 4-1: aggro the 1300 spawn at 10 m -> Energy Shock fires; the beam (802 -> 1866/2894) draws from the drone to the player and `zat_elec_1a` plays.
- 4-2: take a hit from 221 -> damage lands in the combat log and the beam hit sound plays.
- 4-3: kill it -> `sDeath1` (about 2.2 s) plays once with the `mob_caDroneFlyer` death sound; the body does not T-pose.
- 4-4: watch idle between casts -> no attack body animation plays (Known limitation, `Flyer_Animset` has none); this is not a fail.
- 4-5: interrupt a cast -> record whether any interrupt sound plays (M5 path spelling); UNRESOLVED (NM-C09).

### 145 Prisoner retrieval unit - Castle

- **Fields:** as 4: body `MOB_CA_DroneTank.BS_MOB_DroneFlyer`, set 2 = 221, event set 570, faction H 10 (CURRENT CIMMERIA IMPLEMENTATION, matrix). Spawns 1300:1, 8:8.
- **Assignment:** RECONSTRUCTED: set 2 came from NA43 (AE § 3); no client record ties it to the PRU.
- **Preserve:** world 8 (Castle) placement and its eight spawns; patrol or noncombat role UNRESOLVED (NM-E07), and no cover use (`entity_templates.sql:8`, NA22).
- **Acceptance:**
- 145-1: aggro a world 8 spawn -> 221 fires with the 802 beam, as 4-1.
- 145-2: kill it -> `sDeath1` plays once with the death sound, as 4-3.
- 145-3: leave it unaggroed for 60 s -> it keeps its seeded placement and does not engage at range beyond its aggro radius.
- 145-4: run the 1300 spawn and a world 8 spawn side by side -> identical presentation (same body, set and event set).

### 1563 DebugArea Visual Lineup - MOB_CA_DroneTank.BS_MOB_DroneTank (no template)

- **Fields:** no source template. Body `MOB_CA_DroneTank.BS_MOB_DroneTank`, components `MOB_DroneTank00` and `MOB_DroneTreads00` (CURRENT CIMMERIA IMPLEMENTATION; the tank body, not the flyer body of 4; BM § 2.1); no ability set (why is UNRESOLVED: NR-06 found no source); no event set; faction F 1 (matrix). Spawn 1300:1. `sFire` exists on `Tank_Animset` but has no combat binding (BM).
- **Assignment:** none. Proposal for NM-E07 only if the lineup is meant to fight; today it is a visual row.
- **Preserve:** the lineup row stands still and friendly, as a body showcase.
- **Acceptance:**
- 1563-1: open the lineup -> the drone body renders, not a T-pose.
- 1563-2: target it -> it is friendly and offers no attack.
- 1563-3: wait 30 s nearby -> it never casts (no set, D-NC13 hold-fire).
- 1563-4: compare with 4 -> same package, but the tank body with treads, not the flyer body.

## Goauld drone body (69, 1396)

Body `MOB_Goauld_Drone`. BM: `Attack2` (1.167 s) is reachable through `Playback` [132] on BodySet [45]; a new one-shot row (NM-C13) is server-row-possible. The KismetData is undecoded. Sound (NM-C09): `ribbon_plasma_1a` attack; no hit KD (M6); death reuses the flyer death. Set 373 = 1216 Drone Ranged AA (range 15, event set 300) is STRONGLY INFERRED (NR-13, D-NR6).

### 69 Malfunctioning Drone

- **Fields:** body `MOB_Goauld_Drone` (asset ORIGINAL CLIENT VERIFIED, BM); no weapon; set 373 = 1216 (STRONGLY INFERRED, AE); event set 570; faction F 1 (matrix). Spawn 1300:1. UAT #2100 P3 F0 (s14347).
- **Assignment:** STRONGLY INFERRED (AE set 373, NR-13, D-NR6).
- **Preserve:** friendly faction 1: the "malfunctioning" drone does not attack players unless the faction is changed by content (UNRESOLVED, NM-E07).
- **Acceptance:**
- 69-1: walk up to it -> it does not aggro (F 1).
- 69-2: inspect it idle -> the drone body renders with idle motion, not a T-pose.
- 69-3: if content makes it hostile, it fires 1216 at up to 15 m -> `ribbon_plasma_1a` plays; the `Attack2` one-shot plays only once NM-C13 lands.
- 69-4: kill it (GM) -> the flyer death plays once.

### 1396 Debug Area - NR Hostile Drone

- **Fields:** as 69 but faction H 10 (matrix): body `MOB_Goauld_Drone`, set 373 = 1216, event set 570. Spawn 1300:1. UAT #2100 P10 F7 (s14364).
- **Assignment:** STRONGLY INFERRED (AE set 373).
- **Preserve:** none.
- **Acceptance:**
- 1396-1: aggro at 12 m -> 1216 fires at range (15 m max) with `ribbon_plasma_1a`.
- 1396-2: be hit -> damage in the log; no hit sound (M6, Known limitation).
- 1396-3: after NM-C13 -> `Attack2` (1.167 s) plays per cast; before it, record whether any attack animation plays.
- 1396-4: kill it -> death plays once, no T-pose.

## BattleWalker (70)

### 70 BattleWalker

- **Fields:** body `MOB_BattleWalker` (asset ORIGINAL CLIENT VERIFIED, BM); turret AnimSet UNRESOLVED (NM-C02); set 375 = 1216 Drone Ranged AA, 1186 Drone Strike (STRONGLY INFERRED, AE); event set 570; faction H 10. Spawns 1300:2. UAT #2100 P9 F4 (s14348).
- **Assignment:** STRONGLY INFERRED (AE set 375, NR-13, D-NR6).
- **Preserve:** none.
- **Acceptance:**
- 70-1: fight at melee -> 1186 is used; after a server row, `MAttack` (1.100 s) plays (BM: server-row-possible).
- 70-2: fight at 10 m -> 1216 is used; after a server row, `RAttack1` (2.100 s) plays.
- 70-3: kill it -> `sDeath1` (4.733 s) plays once.
- 70-4: listen through a fight -> no attack or death sound (M7, Known limitation).

## Ancient Drone (81)

### 81 Ancient Drone

- **Fields:** body `MOB_AncientDrone` (asset ORIGINAL CLIENT VERIFIED, BM); set 374 = 1216, 1209 Drone Melee AA (STRONGLY INFERRED, AE); event set 570; faction H 10. Spawns 1300:2. UAT #2100 P8 F5 (s14349). The body has no SequenceListPlayer, so `mAttack1`, `RAttack1` and `Death1`/`Death2` need a client patch (NM-K08, D-NM27; NM-C10: NM-K13/K16).
- **Assignment:** STRONGLY INFERRED (AE set 374).
- **Preserve:** none.
- **Acceptance:**
- 81-1: fight at range -> 1216 hits; no attack animation before NM-K08 (Known limitation).
- 81-2: fight at melee -> 1209 hits; after NM-K08, `mAttack1` plays.
- 81-3: kill it -> before the patch, record the pose; after NM-K08/K13, `Death1` or `Death2` plays once.
- 81-4: listen -> no sound (M7, Known limitation).

## Straegis (77, 78, 79)

The Straegis abilities 3500-3503 and 3510 are RECONSTRUCTED Cimmeria ids; the client shows `<Unknown Ability>` for them (D-NX4). Sound (NM-C09): no sound for any of the three (M8); the `abil_strae` bank exists but is not activated.

### 77 Straegis Beacon

- **Fields:** body `MOB_StraegisBeacon`; `Beacon_Anim` has no attack clip (ORIGINAL CLIENT VERIFIED, BM); set 386 = 3510 Straegis Beacon Pulse (event set 1509, effect 9180; RECONSTRUCTED, NR-37, D-NR13); event set 570; faction H 10. Spawns 1300:2. UAT #2100 P12 F4 (s14346). NM-D27a (D-NM40, D-NM56) unassigned set 386 from 77 and 1568: the Beacon has no ability set and does not attack; the set 386 text above is the pre-D27a seed.
- **Assignment:** RECONSTRUCTED (AE set 386). Presentation of 3510 is owned by NM-D08.
- **Preserve:** stationary beacon: it does not chase (STRONGLY INFERRED from the body; confirm in NM-D08).
- **Acceptance:**
- 77-1: (after NM-D27a the Beacon has no set: stand within the old pulse radius -> no effect 9180, no damage; the check below applies only after a re-arm with `/gmsetmobabilityset 386`) stand within the pulse radius -> 3510 applies effect 9180 on its cycle; the log names `<Unknown Ability>` (D-NX4, Known limitation).
- 77-2: hit it -> the hit clip (0.733 s) plays.
- 77-3: kill it -> `sDeath1` (1.700 s) plays once.
- 77-4: (re-armed Beacon only, see 77-1) watch a pulse -> no attack body clip (asset has none); the 1509 effect presentation follows NM-D08.
- 77-5: interrupt -> record any interrupt sound (M5 `interupt` path); UNRESOLVED (NM-C09).

### 78 Straegis Fighter

- **Fields:** body `MOB_StraegisFighter` (BodySet [61] caches `Playback`, BM § 1 item 8); set 385 = 221 Energy Shock (RECONSTRUCTED, NR-31); event set 570; faction H 10. Spawns 1300:3. UAT #2100 P8 F7 (s14345).
- **Assignment:** RECONSTRUCTED (AE set 385). Presentation is owned by NM-D07.
- **Preserve:** none.
- **Acceptance:**
- 78-1: aggro at 10 m -> 221 fires with the 802 beam.
- 78-2: after the NM-D07 server row -> `sBeamShoot` (2.433 s) plays per cast.
- 78-3: kill it -> a death plays once; record which (BM).
- 78-4: listen -> no sound (M8, Known limitation).

### 79 Straegis Titan

- **Fields:** body `MOB_StraegisTitan` (BodySet without `AnimationTreeName`, `BodyStances` or cached nodes; ORIGINAL CLIENT VERIFIED, NM-D06 § 1); set 360 = 3500 Titan Melee, 3501 Titan Ranged Attack, 3502 Create Tasker, 3503 Detonate Tasker (RECONSTRUCTED, NX-13, D-NX3, D-NX5); event set 570; reach 7.2 m (STRONGLY INFERRED, NX-32d § 5); faction H 10. Spawns 1300:2. UAT #2100 P0 F0 NT25 (s14320).
- **Assignment:** RECONSTRUCTED (AE set 360). Combat log naming of 3500-3503 is UNRESOLVED (NM-D06 row 15).
- **Preserve:** the 50 % phase change in `titan/phase.rs` (NM-D06 row 13); no tasker minion exists in the client (NX-05 § 6).
- **Acceptance:**
- 79-1: fight at 6 m -> 3500 lands within the 7.2 m reach.
- 79-2: fight at range -> 3501's beam; after NM-D13 it aims at the target, not the source (NM-D06 row 11).
- 79-3: bring it to 50 % -> the phase change fires once; the damaged-phase visuals need NM-K03/K04 (Known limitation).
- 79-4: watch the body before NM-K02 -> record the pose (U1); attack and death clips need the client patch (rows 1-8).
- 79-5: let it cast 3502/3503 -> no minion appears (by design of the client data).

## Organic creatures (71, 73, 74, 75, 76, 80)

BO: today's attack one-shot rows 3120 (71), 3122 (73), 3121 (75) and 3100 (76) play nothing because the BodySet does not cache the node (cache rule). A new `KIS-superAbilityGeneral` #1444 row is server-row-possible (NM-C01 § 4, NM-C14). 983 Bite (event set 300, effect 1092) and 1433 Mob Strike (event set 300) are the melee kits. Sound (NM-C09): 76 has `mob_scav/s/attack` via sfx1 (NY-31) with hit and death present but not activated (M9); 71, 73, 74, 75 and 80 have no sound (M10). Death (NM-C10): 71 and 73 pass; 74 and 75 need a client patch.

### 71 Carnosaur

- **Fields:** body `MOB_Carnosaur`; set 381 = 983 Bite (RECONSTRUCTED, NR-22); event set 570; one presentation row; faction H 10. Spawns 1300:2. UAT #2100 P10 F4 (s14341).
- **Assignment:** RECONSTRUCTED (AE set 381).
- **Preserve:** none.
- **Acceptance:**
- 71-1: melee it -> 983 lands with effect 1092.
- 71-2: after the NM-C14 row -> an attack clip plays per bite; before it, row 3120 plays nothing (Known limitation).
- 71-3: kill it -> the death animation plays once (NM-C10 pass).
- 71-4: listen -> no sound (M10).

### 73 Lenny

- **Fields:** body `MOB_Lenny`; set 383 = 1433 Mob Strike (RECONSTRUCTED, NR-24); event set 570; one presentation row; faction H 10. UAT #2100 P10 F4 (s14343). The `KIS-test_mob_lenny` reference is a misreferenced test Kismet (BO M7).
- **Assignment:** RECONSTRUCTED (AE set 383).
- **Preserve:** none.
- **Acceptance:**
- 73-1: melee it -> 1433 lands.
- 73-2: after NM-C14 -> attack clip per strike; row 3122 plays nothing today.
- 73-3: kill it -> death plays once (NM-C10 pass).
- 73-4: watch idle -> no test-Kismet effect fires (M7).

### 74 AMBRat

- **Fields:** body `MOB_AMBRat`; no attack or hit clip (ORIGINAL CLIENT VERIFIED absent, BO M1/M2); set 380 = 983 Bite (RECONSTRUCTED, NR-14); event set 570; faction H 10. UAT #2100 P10 F4 (s14340).
- **Assignment:** RECONSTRUCTED (AE set 380).
- **Preserve:** none.
- **Acceptance:**
- 74-1: melee it -> 983 lands with effect 1092; no attack clip (asset has none; Known limitation).
- 74-2: hit it -> no hit reaction (absent, not a fail).
- 74-3: kill it -> before the patch, record the pose; after the client patch naming blend list #7 `PlaybackChooser` (NM-C10), death plays once.
- 74-4: listen -> no sound (M10).

### 75 Rhinolion

- **Fields:** body `MOB_Rhinolion`; no hit clip (BO M3); set 382 = 1433 Mob Strike (RECONSTRUCTED, NR-23); event set 570; one presentation row; faction H 10. UAT #2100 P9 F5 (s14342).
- **Assignment:** RECONSTRUCTED (AE set 382).
- **Preserve:** none.
- **Acceptance:**
- 75-1: melee it -> 1433 lands.
- 75-2: after NM-C14 -> attack clip per strike; row 3121 plays nothing today.
- 75-3: hit it -> no hit reaction (M3, absent).
- 75-4: kill it -> after the client patch naming blend list #11 `PlaybackChooser` (NM-C10), death plays once.

### 76 ScavDog

- **Fields:** body `MOB_ScavDog`; set 6 = 1433 Mob Strike (RECONSTRUCTED, NC-13, D-NC5); event set 570; one presentation row; faction H 10. UAT #2100 P5 F4 (s14302).
- **Assignment:** RECONSTRUCTED (AE set 6).
- **Preserve:** none.
- **Acceptance:**
- 76-1: melee it -> 1433 lands and `mob_scav/s/attack` plays (sfx1, NY-31).
- 76-2: after NM-C14 -> attack clip per strike; row 3100 plays nothing today.
- 76-3: hit and kill it -> no hit or death sound until activated (M9, Known limitation).
- 76-4: kill it -> death plays once; record the pose.

### 80 Twilla Tree

- **Fields:** body `MOB_TwillaTree`; lower half cached, upper half UNRESOLVED (NM-D12, NM-K07, OD-5); set 384 = 1433 Mob Strike, 1216 Drone Ranged AA (RECONSTRUCTED, NR-25, D-NR10); event set 570; two presentation rows (3123, 3124); faction H 10. UAT #2100 P10 F7 (s14344).
- **Assignment:** RECONSTRUCTED (AE set 384).
- **Preserve:** rooted tree: it does not chase (STRONGLY INFERRED from the body; NM-D21 owns facing and repeated movement rows).
- **Acceptance:**
- 80-1: melee it -> 1433 lands; seed 3123 or 3124 plays as seeded (lower half).
- 80-2: stand at 12 m -> 1216 lands at range.
- 80-3: watch the upper half during an attack -> record what plays (UNRESOLVED, NM-D12).
- 80-4: kill it -> death plays once; listen: no sound (M10).

## Debug Area lineup bodies (1557, 1562)

Lineup event set NULL means no death 1104 link (BO). Neither row has an ability set; D-NC13 keeps them silent.

### 1557 DebugArea Visual Lineup - MOB_Lenny.BS_MOB_LennyBaby (no template)

- **Fields:** no source template. Body `MOB_Lenny` / `BS_MOB_LennyBaby`; `LennyBabyAnim` holds only `LennyBabyRun`, no attack, hit or death clip (ORIGINAL CLIENT VERIFIED for that AnimSet; whether `Lenny_AnimSet` applies to this BodySet is UNRESOLVED, BO M5 not-searched-exhaustively, D-NR3); no set; no event set; faction F 1. Spawn 1300:1. Not tested (NM-G04).
- **Assignment:** none; no combat kit can be presented with `LennyBabyAnim`, and whether another AnimSet applies is UNRESOLVED (BO M5).
- **Preserve:** visual lineup row only.
- **Acceptance:**
- 1557-1: open the lineup -> the baby body renders, using `LennyBabyRun` or a static pose.
- 1557-2: target it -> friendly, no attack offered.
- 1557-3: wait 30 s -> it never casts.

### 1562 DebugArea Visual Lineup - MOB_AN_Android.BS_AN_Android (no template)

- **Fields:** no source template. Body `MOB_AN_Android`: an empty 44-byte AnimSet stub and no AnimTree (ORIGINAL CLIENT VERIFIED, NR-06 § 1); no combat body (BM § 2 pointer rows, NR-06 § 1); no set; no event set; faction F 1. Spawn 1300:1. Not tested (NM-G04).
- **Assignment:** none.
- **Preserve:** visual lineup row only.
- **Acceptance:**
- 1562-1: open the lineup -> record the pose (a bind pose is expected; Known limitation).
- 1562-2: target it -> friendly, no attack offered.
- 1562-3: wait 30 s -> it never casts.

## Deployable (400)

Summoned by ability 1012 (Scientist, Support branch) through `db/resources/Entities/Seed/deployables.sql` line 15: template 400, lifetime effect 5065 "Pulser" (30 pulses x 1 s), pulse effect 5066 "Damage" in a 10 m radius, one active at a time. The seed and [docs/analysis/deployables/README.md](../../deployables/README.md) record the 1012 -> 400 binding as a Phase 0 design (owner in-client UAT pending; Q-DP1 asks whether the body look is right); this audit finds no client record of it.

### 400 Deployable: Microwave Emitter

- **Fields:** body `WP-Human.BS_DeployableLow` (matrix); no set and no event set (by design: damage comes from effect 5066, not an ability); faction F 1 (the owner's side); no spawns. Binding UNRESOLVED (NM-E05): no client asset ties this body to 1012.
- **Assignment:** RECONSTRUCTED by the auditor from `deployables.sql` and `docs/analysis/deployables/README.md` (Phase 0 design, Reconstructed); no client record pairs 1012 with template 400.
- **Preserve:** non-moving, non-attacking entity; it dies after 30 s or on a re-cast.
- **Acceptance:**
- 400-1: cast 1012 as a Scientist -> one emitter appears at the cast point with the deployable body.
- 400-2: stand a hostile within 10 m -> 5066 damages it once per second for 30 s.
- 400-3: wait 30 s -> the emitter despawns.
- 400-4: re-cast after a GM cooldown reset -> the first emitter is replaced (max 1).
- 400-5: click it -> record whether it can be targeted and what the target frame shows (the seed says a `being` is in no AoE or cone candidate list; UNRESOLVED, NM-E07); it never casts an ability.
