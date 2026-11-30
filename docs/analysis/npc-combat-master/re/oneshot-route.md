# One-shot route for creature bodies without CachedNodeNames (NM-C01)

Status label for this whole file: `TEST ONLY / NOT TESTED LIVE`. Nothing here is live-verified. No lab, no x64dbg, no live client was used.

Index base: every export number in this file is 1-based (`pkg.exports[n-1]`), the same base as the `upk_parser.py` survey. Baseline numbers in `creature-oneshot-activation.md` for `KIS-abilities_human` are one lower than these (its `#1359` is export `#1360` here); the section 2 and section 3 numbers were re-read in this pass; the baseline's BodySet numbers are one lower.

Evidence classes used: ORIGINAL CLIENT VERIFIED, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Status labels: Original asset verified, Strongly inferred, Known limitation, Not tested, Unresolved.

## 1. Baseline (citations only)

- Cache rule (pawn+0x3fc, filled from BodySet `CachedNodeNames`; no cache and `bSearchAnimTree` False means the op plays nothing): `creature-oneshot-activation.md` § 1.2-1.3.
- The 28 tree-searching ops and their 12 (package, sequence) pairs: `creature-oneshot-activation.md` § 4 L164-170. This file re-reads them in § 2.
- The five BodySets have no `CachedNodeNames` and each has a `Playback` sequence-list player: § 5 L189-198 (table), L202 (reasoning).
- Creature deaths already play through the `bSearchAnimTree` True ops of `KIS-abilities_human.Death`: § 4 L172 and [death-kismet-graph.md](../../../reverse-engineering/findings/death-kismet-graph.md). Cited here, not re-derived.
- Body assets: `.claude/agent-memory/game-archaeology-specialist/organic-creature-assets-nr05.md`, `docs/reverse-engineering/findings/scavdog-attack-binding.md`, `scavdog-combat-assets.md`, `pru-scavdog-attack-anims.md` (cited by the packet; not re-read in this pass).
- Method of this pass: `tools/upk_parser.py` (`PackageReader.parse()`, `read_export_properties`, `get_export_class_name`) run with `python -I` from a scratch script outside the repo. The `VariableLinks` blob was decoded by locating each link name string and the `SeqVar` export index stored just before it. No `.uc`, no decompiled body and no client file is copied here.

## 2. Tree-search sweep (12 pairs)

Each row: package; sequence; tree-searching ops (1-based); `SequencePlayerNode` (blank = default `Playback`); where the op's animation name comes from; the server-route question (O5); what else the op does on the actor; verdict.

The name source was read from the `AnimationName` link of each op: the `SeqVar_*` export feeding it, its `VarName`, its literal value, and whether another op in the same sequence writes to it.

| # | Package | Sequence (export) | Ops (1-based) | Node | Animation-name source (read) | Other effects on the actor | Verdict |
|---|---|---|---|---|---|---|---|
| 1 | `KIS-abilities_human` | `Death` (#2585) | #1360-#1371 (12 PlayOneShot) | `cPlayback` on #1360, #1364, #1365, #1367, #1369, #1371; default on the rest | Literal on the SeqVar: `cDeath1Pose`, `sDeath1`, `sDeath2`, `xFocus` and similar, on `SeqVar_Name` #3222-#3234. No NVP key (no `VarName`). | Sound, emitter, component slot data, freeze-thaw | `server route exists (KIS-abilities_human.Death)`, cited from [death-kismet-graph.md](../../../reverse-engineering/findings/death-kismet-graph.md). Not re-derived. |
| 2 | `KIS-abilities_human` | `KIS-SA_Beam_Source` (#2592) | #1378 | default | Literal `sMAttack1` on `SeqVar_Name` #3243. No `VarName`. A fixed name, not an NVP. | Spawns emitter #1983 on the target | `UNRESOLVED` (a fixed humanoid name; § 6: `sMAttack1` is present only in Lenny, so it is no route for 71, 75 or 76) |
| 3 | `KIS-abilities_human` | `KIS-SA_Burst_Target` (#2597) | #1383, #1384 | default | `SeqVar_Name` #3256 and #3257 (`ObjComment` 'kismet data name'): unset (no literal, no `VarName`). Fed by `SeqAct_ComponentSlotData` #759 (#3256) and #758 (#3257). | Emitters, sound, attach to actor | hit route only (name fed by SeqAct_ComponentSlotData / a 'kismet data name' variable; D-NY9c/f reading: the attacker weapon KD keys `HitBurst` (burst) and `HitMelee`, the target `Abilities` key `Hit`; `hit-reaction-pipeline.md` § NY-53a. A burst hit finds no `sHitS`/`sHitC` (Known limitation). A hit route for the bodies, not an attack route; STRONGLY INFERRED) |
| 4 | `KIS-abilities_human` | `KIS-SA_Effect_Target` (#2611) | #1396 | default | Literal `sDeath1` on `SeqVar_Name` #3304. No `VarName`. | Emitters, sound, freeze-thaw, PlayBIE | `UNRESOLVED` (fixed name; § 6: `sDeath1` is a death clip, not an attack; no attack route) |
| 5 | `KIS-abilities_human` | `KIS-SA_Melee_Target` (#2613) | #1398 (`cPlayback`), #1399 | #1398 `cPlayback`; #1399 default | `SeqVar_Name` #3318 and #3317: unset, no `VarName`. Fed by `SeqAct_ComponentSlotData` #779 (both). | Emitters, sound, compare-object | hit route exists (name fed by SeqAct_ComponentSlotData / a 'kismet data name' variable; D-NY9c/f reading: the source weapon KD key `HitMelee`, the target `Abilities` key `Hit`, so the name is the body's `sHit` (ORIGINAL CLIENT VERIFIED for 71, 73, 76; absent in 75). Op #1399 is the tree-searching hit op. STRONGLY INFERRED) |
| 6 | `KIS-abilities_human` | `KIS-superAbilityCDEffectSource` (#2622) | #1421 | default | `SeqVar_Name` #3349: `VarName=one_shot_anim`, default `sMAttack1`. Named by `VarName`, so an NVP `one_shot_anim` can set it. | Recoil (x10), emitters, attach to actor, action begin/end, effect pulse, distance check | `UNRESOLVED` (NVP-fed, `one_shot_anim` default `sMAttack1`; § 6 bodies' own names. Held back as the alternative to row 7; row 7 passes the side-effect check, so this row is not needed) |
| 7 | `KIS-abilities_human` | `KIS-superAbilityGeneral` (#2623) | #1441, #1442, #1444 | default | #1441: `SeqVar_Name` #3360 `VarName=one_shot_anim`, default `sMAttack1`. #1444: `SeqVar_Name` #3358 `VarName=oneShotAnim`, no default. #1442: literal on the op, `AnimationName` = `sShotgunPump` (a humanoid shotgun clip; no VarName, so no NVP can change it). | Recoil (x18), emitters, sound, attach to actor, action begin/end, PlayBIE, distance check | `server route exists (KIS-abilities_human.KIS-superAbilityGeneral)` via #1444 only (§ 3a); STRONGLY INFERRED. #1441 has no inbound link in the sequence (dead). #1442 is the fixed literal `sShotgunPump`, reached only on the weaponType 5 branch, and no AnimSet read has that name; no NVP changes it |
| 8 | `KIS-abilities_human` | `KIS-superAbilityGeneralEffect` (#2624) | #1446 | default | `SeqVar_Name` #3366: `VarName=oneShotAnim`, no default. NVP-fed. | Emitters, sound, attach to actor, PlayBIE | `UNRESOLVED` (NVP-fed, `oneShotAnim` has no default; not needed, row 7 serves) |
| 9 | `KIS-abilities_asgard` | `KIS-SA_Beam_Source` (#167) | #75 | default | `SeqVar_Name` #260: unset, no `VarName`. Fed by `SeqAct_ComponentSlotData` #19 and #20 (byte match). (`Target` link: `SeqVar_Object` #279.) | `SpawnEmitter` #112, #114, #115 on the target | `UNRESOLVED` (not needed for these bodies; name fed by SeqAct_ComponentSlotData / a 'kismet data name' variable; KD value not read; `hit-reaction-pipeline.md` D-NY9c/f covers the human route only) |
| 10 | `KIS-abilities_asgard` | `KIS-SA_Melee_Target` (#168) | #76, #77 (`cPlayback`) | #77 `cPlayback`; #76 default | `SeqVar_Name` #266 (#76) and #265 (#77): unset, no `VarName`. Fed by `SeqAct_ComponentSlotData` #20 (byte match). | `SpawnEmitter` #117, `PlaySound` #89 | `UNRESOLVED` (not needed for these bodies; name fed by SeqAct_ComponentSlotData / a 'kismet data name' variable; KD value not read; `hit-reaction-pipeline.md` D-NY9c/f covers the human route only) |
| 11 | `KIS-abilities_asgard` | `KIS-SA_Sing_Source` (#169) | #79 | default | `SeqVar_Name` #269: unset, no `VarName`. Fed by `SeqAct_ComponentSlotData` #21 (byte match). | `SpawnEmitter` #118, #120 | `UNRESOLVED` (not needed for these bodies; name fed by SeqAct_ComponentSlotData / a 'kismet data name' variable; KD value not read; `hit-reaction-pipeline.md` D-NY9c/f covers the human route only) |
| 12 | `KIS-abilities_tests` | `KIS-15_CA_DroneTankDeath` (#2022) | #968 | default | Literal on the op, `AnimationName` = `sDeath1`. | Death-side effects (spawn emitter, entity death event, freeze-thaw) | `UNRESOLVED` (fixed literal `sDeath1`; a test sequence, not a body route; § 6: no body AnimSet read has `sDeath1` as an attack; a test sequence) |

Notes on the sweep:

- Evidence class for the name reads: ORIGINAL CLIENT VERIFIED / Original asset verified (export properties of the named exports). The "no writer" finding is STRONGLY INFERRED: it checks only `VariableLinks` and `OutputLinks` of the sibling exports in the same sequence, and so excludes `SeqAct_ComponentSlotData`.
- "Unset" means the `SeqVar_Name` export has no `NameValue` and no `VarName` in its tagged properties. A default from the class is possible but not read.
- NVP mechanism (for rows 6-8): an NVP named like the `VarName` sets the variable. This matches the baseline's `sAnimOneShot`/`cAnimOneShot` reading (`creature-oneshot-activation.md` § 5, L202). STRONGLY INFERRED / Strongly inferred; the binding is `FUN_00d02140` (cooked, then wire NVPs; `hit-reaction-pipeline.md` § 4.4 L124/L132). A Ghidra decompile was not made, so it stays STRONGLY INFERRED.

**O5 answer (asked in `creature-oneshot-activation.md` § 7), per body:** 71 `yes`, 73 `yes`, 75 `yes`, 76 `yes` through `KIS-superAbilityGeneral` op #1444 (§ 3a); 74 `no` (no attack clip). STRONGLY INFERRED: the `animMode` value and the binding are not decompiled.
- NVP-fed ops: #1444 (`oneShotAnim`, row 7), #1421 (`one_shot_anim`, row 6), #1446 (`oneShotAnim`, row 8). Fixed literals: #1378 `sMAttack1` (row 2), #1442 `sShotgunPump` (row 7).
- Tree search: `FUN_00dcf220` searches the tree by `NodeName` when `bSearchAnimTree` is set (baseline § 1.2 step 2, § 4 L147 and § 1.5). The five `NodeName` values were read (§ 3): all `Playback`.
- Census difference: op 1412 (`Sing_Target` #2620) has `bSearchAnimTree` False and the default `Playback` node, so it does not tree-search. The 23 human ops with the flag are 1360-1371, 1378, 1383, 1384, 1396, 1398, 1399, 1421, 1441, 1442, 1444, 1446; with 4 asgard and 1 tests that is the baseline's 28. `hit-reaction-pipeline.md` § NY-53a calls 1412 a searching op; the export read does not support that. Only op 1399 (`Melee_Target`) is a proven searching hit op.

## 3. Verdicts (templates 71, 73, 74, 75, 76)

One row per template. Death and hit are existing routes, cited, with no new server row. Attack is the new route of § 3a. Playback `NodeName` values (R1) are in the list below the table.

| Template | Creature | BodySet (export, 1-based) | Attack verdict | Hit verdict | Death verdict | Evidence class | Status label |
|---|---|---|---|---|---|---|---|
| 71 | Carnosaur | `BS_MOB_Carnosaur` (#45) | `server route exists (KIS-abilities_human.KIS-superAbilityGeneral)`; `one_shot_anim`/`oneShotAnim` = `Attack1` (`RAttack1` for ranged) | `server route exists (KIS-abilities_human.KIS-SA_Melee_Target; op 1399)`, cited, no new server row (`sHit` present) | `server route exists (KIS-abilities_human.Death)`, cited | STRONGLY INFERRED (attack, hit); ORIGINAL CLIENT VERIFIED (clip names) | Strongly inferred; Known limitation (burst/crit hits find no `sHitS`/`sHitC`) |
| 73 | Lenny | `BS_MOB_Lenny` (#78); `BS_MOB_LennyBaby` (#79) also has no cache | `server route exists (KIS-abilities_human.KIS-superAbilityGeneral)`; clip `sMAttack1` | `server route exists (KIS-abilities_human.KIS-SA_Melee_Target; op 1399)`, cited, no new server row (`sHit` present) | `server route exists (KIS-abilities_human.Death)`, cited | STRONGLY INFERRED; ORIGINAL CLIENT VERIFIED (clip names) | Strongly inferred; Known limitation (as 71) |
| 74 | AMBRat | `BS_MOB_Rat` (#20) | `no animation in the body (missing-resource list)` | `no animation in the body (missing-resource list)` | `server route exists (KIS-abilities_human.Death)`, cited | ORIGINAL CLIENT VERIFIED (export tables) for the absence | Original asset verified (absence); Strongly inferred (death) |
| 75 | Rhinolion | `BS_MOB_Rhinolion00` (#31) | `server route exists (KIS-abilities_human.KIS-superAbilityGeneral)`; clip `Attack1` | `no animation in the body (missing-resource list)` (no `sHit` in `MOB_Rhinolion_Anims`) | `server route exists (KIS-abilities_human.Death)`, cited | STRONGLY INFERRED (attack); ORIGINAL CLIENT VERIFIED (export tables) for the hit absence | Strongly inferred (attack); Original asset verified (hit: absence) |
| 76 | ScavDog | `BS_MOB_ScavDog` (#27) | `server route exists (KIS-abilities_human.KIS-superAbilityGeneral)`; clip `sAttack1` (seeded 3100 uses `KIS-SA_Effect_Source`, `bSearchAnimTree` False) | `server route exists (KIS-abilities_human.KIS-SA_Melee_Target; op 1399)`, cited, no new server row (`sHit` present) | `server route exists (KIS-abilities_human.Death)`, cited | STRONGLY INFERRED; ORIGINAL CLIENT VERIFIED (clip names) | Strongly inferred; Known limitation (as 71) |

Playback `NodeName` (R1; ORIGINAL CLIENT VERIFIED / Original asset verified, export properties): the `SGWAnim_SequenceListPlayer` of ScavDog #172, Carnosaur #304, Rhinolion #166, Lenny #343 and AMBRat #27 each read `NodeName = Playback`, so none is `not usable (node <name>)`. The tree search itself: baseline § 1.2 step 2, § 4 L147 and § 1.5.

No row for 70, 79, 80 or 81 (out of scope, per the packet).

Known limitation: a burst or crit hit looks for `sHitS`/`sHitC` (`hit-reaction-pipeline.md` § NY-53a, D-NY9c/f); the bodies read have none, so burst and crit hits play nothing. A melee hit plays through op 1399 (`KIS-SA_Melee_Target`). A single-shot hit goes through `Sing_Target`, whose op 1412 has `bSearchAnimTree` False (§ 2 notes), so it is not shown to play: UNRESOLVED.

### 3a. Attack path through `KIS-superAbilityGeneral` (#2623)

Read with a scratch link decoder (`python -I`, outside the repo; `kismet_extractor.py --graph` rejects a single .upk). Only `SeqEvent_ActionEnd` (#2430) reaches the three PlayOneShot ops.

- (a) Binding: `FUN_00d02140` binds the NVPs (`hit-reaction-pipeline.md` § 4.4 L124/L132): a `SeqVar` with `VarName` takes the NVP of the same name. Not decompiled; STRONGLY INFERRED.
- (b) Path. #1441 (`one_shot_anim`) has no inbound link, so it is dead. #1442 is the fixed literal `sShotgunPump`, reached through Delay #929 (0.33 s) from CompareFloat #2312 (`weaponType` == 5); no NVP changes the literal. #1444 is NVP-fed: its `AnimationName` is `SeqVar_Name` #3358 (`VarName=oneShotAnim`, no default). NVP `animMode` (`SeqVar_String` #4173) feeds SetString #1908, Union #4416 and Switch #2128. Switch link 1 goes through SetString #1915 and Delay #924 (0.0) to #1444; link 2 goes to PlayBIE #1342 and not to #1444; links 3 and 4 also reach #1444. So the NVPs are `animMode=1` plus `oneShotAnim=<clip>`. The Switch case value for link 1 is read from link order, not from a decoded `Switch` value: STRONGLY INFERRED. Note the live name is `oneShotAnim`, not `one_shot_anim` (that belongs to the dead #1441).
- (c) Side effects on that branch. Sounds #1567/#1568/#1569 take `weaponSfx`, `sfx2`, `sfx1` (`SeqVar_String`, no default): nothing plays unless an NVP sets them. PlayBIE #1342 takes `beginAnim`/`idleAnim`/`endAnim` (no default) and sits on link 2, not on #1444. Emitters #2063/#2061 take `pfx1` (socket default `Buff`, a bone name) and `pfx2` (no default); #2071 takes `beamTracer` (no default); emitters #2062, #2064, #2065, #2067, #2072 and #2068 have no `ParticleSystem` link. Recoil ops use `xRecoilBlend` on `sRecoilPlayer`/`cRecoilPlayer`, which do not tree-search. No literal humanoid or weapon asset was found on the branch, so (c) passes. Limitation: the `SeqAct_ComponentSlotData` weapon-mesh feeds were not read, and an emitter with no template is inferred to draw nothing. STRONGLY INFERRED.
- (d) Result: `server route exists (KIS-abilities_human.KIS-superAbilityGeneral)` for 71, 73, 75, 76. #2622 (`CDEffectSource`) was not needed.

## 4. Server route spec

Strongly inferred, `TEST ONLY / NOT TESTED LIVE`. No ids are assigned here; NM-C14 assigns them. The event each body fires today is set `Ability_End` (event 1001) with `kismet_script_name = KIS-abilities_human.KIS-SA_Effect_Source` (`bSearchAnimTree` False, so it plays nothing on these bodies): ScavDog event set 1600 from `scavdog_events.sql` (sequence 3100, `sAnimOneShot=sAttack1`, `useAnims=1`, `pfx1=VFX-ScavDog.VFX-Attack`, `pfx1Socket=Top`); Carnosaur sequence 3120 (set 1610, `Attack1`); Rhinolion 3121 (set 1611, `Attack1`); Lenny 3122 (set 1612, `sMAttack1`) in `creature_v2_events.sql`.

The new sequence row replaces that script for each body:

| Template | Event | `kismet_script_name` | NVPs (all required) |
|---|---|---|---|
| 71 | 1001 | `KIS-abilities_human.KIS-superAbilityGeneral` | `animMode=1`; `oneShotAnim=Attack1` (`RAttack1` for the ranged attack); `one_shot_anim=Attack1` (harmless, #1441 is dead) |
| 73 | 1001 | same | `animMode=1`; `oneShotAnim=sMAttack1`; `one_shot_anim=sMAttack1` |
| 75 | 1001 | same | `animMode=1`; `oneShotAnim=Attack1`; `one_shot_anim=Attack1` |
| 76 | 1001 | same | `animMode=1`; `oneShotAnim=sAttack1`; `one_shot_anim=sAttack1` |

Leave `weaponType`, `pfx1`, `pfx2`, `beamTracer`, `sfx1`, `sfx2`, `weaponSfx`, `beginAnim`, `idleAnim`, `endAnim` unset (no default draws nothing). The existing `sAnimOneShot`/`useAnims` NVPs of the old rows do not bind to this script and are dropped. `pfx1` and `sfx1` do bind by name (§ 3a (c)); the ScavDog seed sets `pfx1`, `pfx1Socket` and `sfx1`. They are left out of the table because the emitter and sound side effects were not read (§ 3a (c) limitation); NM-C14 decides whether to carry them.

## 5. Client-patch edits (NM-K05 gate)

None. No template has a `client patch required (D-NM10)` verdict: every attack verdict is a server route (§ 3). AMBRat 74 gets no edit (no attack or hit clip; death already plays). The main table is empty and NM-K05 copies only it.

### Standby (NM-V03 fallback, not for the NM-K05 gate)

If the live check of § 7 fails, apply edit (a) (`creature-oneshot-activation.md` § 5, L203). Blast radius: this body only. K packet NM-K05; variant `NameArray`.

| Edit | Target export (1-based) | Property | Read value | Wanted | Variant |
|---|---|---|---|---|---|
| (a) | `BS_MOB_Carnosaur` #45 | `CachedNodeNames` | `absent` | `(Playback)` | `NameArray` |
| (a) | `BS_MOB_Lenny` #78 | `CachedNodeNames` | `absent` | `(Playback)` | `NameArray` |
| (a) | `BS_MOB_LennyBaby` #79 | `CachedNodeNames` | `absent` | `(Playback)` | `NameArray` |
| (a) | `BS_MOB_Rhinolion00` #31 | `CachedNodeNames` | `absent` | `(Playback)` | `NameArray` |
| (a) | `BS_MOB_ScavDog` #27 | `CachedNodeNames` | `absent` | `(Playback)` | `NameArray` |

## 6. Missing resources

- AnimSets read (`AnimSet` exports and the `SequenceName` of every `AnimSequence` export of the package; ORIGINAL CLIENT VERIFIED (export tables)): `MOB_Carnosaur.upk` (`MOB_Carnosaur_Animset`, `MOB_Carnosaur_CombatAnimset`, `MOB_Carnosaur_GenericAnimset`); `MOB_Lenny.upk` (`Lenny_AnimSet`, `lenny_test2`, `LennyBabyAnim`, `Test_Lenny_Animset`); `MOB_ScavDog.upk` (`ScavDog_Anim`); `MOB_Rhinolion.upk` (`MOB_Rhinolion_Anims`). The NVP values `one_shot_anim` / `oneShotAnim` are not set in any route: the value per body is chosen only after the `Playback` check (§ 7).
- AMBRat attack and hit: no attack and no hit sequence in `MOB_AMBRat.upk` (AnimSet `Ambrat_Anim`: `sDeath1`, `sDeath1Pose`, `Idle1`, `Idle2`, `RunF`; `organic-creature-assets-nr05.md`: "No attack, no hit sequence"; `re/hit-sequence-names.md`, row 74).
- Tests sequence `KIS-15_CA_DroneTankDeath` (row 12): literal `sDeath1` on the op; not a body route.

## 7. Open items

- O5: answered per body in § 2 (71, 73, 75, 76 `yes`; 74 `no`). Not decompiled: the `animMode` Switch value and `FUN_00d02140`; both STRONGLY INFERRED.
- Probe line for NM-V03 (lab checkpoint, not run here), unpatched client: on one ScavDog fire `KIS-abilities_human.KIS-superAbilityGeneral` with `animMode=1`, `oneShotAnim=sAttack1`, `one_shot_anim=sAttack1`; on a Lenny use `sMAttack1` as the control. If the ScavDog attack does not play and the Lenny control does, the clip route is at fault; if neither plays, use the § 5 Standby edit. `TEST ONLY / NOT TESTED LIVE`.
- Death (row 1) is cited; re-check only if the Death route is challenged.
- Documentation debt: `hit-reaction-pipeline.md` § NY-53a says op 1412 searches the tree; the export read says it does not (§ 2 notes). Fix that finding or this file.
