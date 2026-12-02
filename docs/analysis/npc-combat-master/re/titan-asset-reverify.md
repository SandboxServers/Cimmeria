# Straegis Titan: clip, effect and blend-time re-verify (NM-D34-79c)

> Status: **TEST ONLY / NOT TESTED LIVE.** Every result here is `not tested`: nothing ran in a client or a server.
> Scope: offline, read-only reads of the original cooked client assets in the QA tree (`Q` = `<client root>\Working\SGWGame\CookedPC`) and of the script packages in `<client root>\Working\SGWGame\Content\FRScript`. No client file was written, no lab was used.
> Labels: a fact read from an asset carries the evidence class **Original client asset verified** and the source label **ORIGINAL CLIENT VERIFIED** (an absence reads **ORIGINAL CLIENT VERIFIED (absence)**). Every behavioural reading (what the engine does with the value at run time) is capped at **STRONGLY INFERRED**.
> Consumers: NM-D34-79f applies § 5 to the Titan dossier (`L/npc/straegis-titan-79.md`, `L/npc/straegis-titan-79-animation.md`). This doc edits neither.
> Key: `L` = `docs/analysis/npc-combat-master/`; `F` = `docs/reverse-engineering/findings/`.

## 1. Method and tools

**Packages read** (sizes in bytes; SHA-256 prefix). The QA, ED and LA trees are byte-identical for the two Straegis packages (`L/re/straegis-articulation.md` § 1); only QA was read.

| Package | Size | SHA-256 (first 16 hex) |
|---|---|---|
| `Q\Packages\Character\MOB_StraegisTitan.upk` | 4283273 | `C453D28597A9B202` |
| `Q\Packages\Character\Straegis-VFX.upk` | 13317884 | `85E7757208961163` |
| `Content\FRScript\Engine.u` | 5246729 | `1CC22F878B254418` |

**Tools.**

- `cimmeria-upk-objects` bins, built through the lane: `build-package-index` over `Q` (5488 packages, 2,922,800 exports) and `query-index --class <C>` over that index. The bin names use hyphens; `--bin build_package_index` (underscores, as the packet cut wrote it) fails with "no bin target".
- `inspect-export --props` was tried on AnimSet 29 and printed wrong property names for this build, so it was not used for any value below.
- A scratch tagged-property walker (not committed) on top of `tools/upk_parser.py`'s `PackageReader`. `upk_parser.py` has no `--help`; it reads the argument as a file path.
- **Bool values are read from the raw tag bytes.** `read_export_properties` loses sync on this build's bool tags (NM-B10 ruling). In every export read here a `BoolProperty` tag carries a 4-byte value after the tag header; the walker checks the width by confirming the next tag resolves, and reads the first byte. A tag that is absent takes the class default.
- An untagged property takes its class default. Defaults were read from the class default objects (`Default__<Class>`) in `Engine.u`; the class declarations were checked in the `ScriptText` buffers that ship in `Engine.u` (exports 18213, 18221, 18225, 0-based). `SGWGame.u` has no `AnimNode*` class (it holds `SGWAnimController` and two `SGWAnimNotify_*` classes only).

**Export numbering.** All export numbers in this doc are **0-based** (the `[i]` that `tools/upk_parser.py --exports` prints, and `query-index`'s `export_index`). Object references inside a package are 1-based (reference `r` is export `r - 1`). The Titan dossier writes the particle systems as "#35169-#35185"; those are 0-based numbers, while `L/re/titan-restoration.md` line 5 and `L/re/beacon-emitter-end.md` use `#` for 1-based numbers (1-based: 35170-35186). See § 7.

**Limits.** Bone tracks were never sampled (no key data decoded). No run-time path was traced in the executable. FloorMesh and preview fields are editor data and say nothing about the game.

## 2. Clips outside AnimSet 29

**Search (C15).** Tree: QA `CookedPC`. Method: `query-index --class AnimSet` over the whole-tree index gave **229 AnimSet exports in 46 packages**; a direct scan of those 46 packages (real AnimSet exports only) also found 229, with 0 parse errors and every property walk clean. The two lists differ in 5 entries, because the index keys by object name and another export with the same name replaced a real AnimSet (index 957, 949, 367, 368 and 76 stand in for the real exports 58, 50, 45, 46 and 41); the scan list is the one used below. For each AnimSet the walker read `TrackBoneNames` (FName numbers decoded as `_<n-1>`) and `Sequences`, and for each sequence `SequenceName`, `SequenceLength` and `NumFrames`. The 229 AnimSets reference 5621 sequences, which matches the index's 5621 `AnimSequence` exports. Terms: object or package name matching `Titan|Straegis`; same track count as the Titan (104); bone-name overlap with the Titan.

**AnimSet 29** (`StraegisTitan_Anim`, `MOB_StraegisTitan.upk`): 104 tracks, all distinct. First five: `Origin`, `Main`, `Outer`, `LegControl01`, `Leg01`. Last five: `Object36`, `BoneNoise_18`, `Object38`, `BoneNoise_09`, `Bone_Heart`.

**Bone-list comparison.** 217 of the 229 AnimSets carry `TrackBoneNames` and were compared. The other 12 carry no tracks and no sequences (empty sets of 12 or 44 bytes in `BTS-Prebuilt-JK`, `CA-Building`, `MOB_AN_Android`, `EM-Prebuilt-JK`, `Em-Props`, `GA-Prebuilt_JK`, `GLB-Decals DeleteMe`, `GP-Props`, `JF-Prebuilt-JK`, `SGC_Props`, `Spt-ASN`, `TOL-Prebuild_JK`), so they hold no clip of any rig.

| AnimSet (export, package) | Tracks | Shared with Titan | Same list | Reading |
|---|---|---|---|---|
| `StraegisTitan_Anim` (29, `MOB_StraegisTitan`) | 104 | 104 | yes | the Titan |
| `Beacon_Anim` (21, `MOB_StraegisBeacon`) | 65 | 47 | no | Beacon rig. Shared: `Origin`, `Main`, `Bone_Heart`, `BoneNoise_01`-`_23`, 21 `Object` bones |
| `Generic` (58, `MOB_StraegisFighter`) | 215 | 29 | no | Fighter rig |
| `Generic` (50, `Straegis.upk`) | 215 | 29 | no | Fighter rig (same set name in the shared package) |

No other AnimSet has 104 tracks. The highest overlap with any other AnimSet is 47 of 104 (the Beacon). The Titan's leg bones (`LegControl*`, `Leg0*`, the leg pieces) and `InnerRing` appear in no other AnimSet; of the Titan-specific names only `Bone_Heart` is shared, with the Beacon. Reading: the Beacon and the Titan share a generic Straegis core-and-noise rig, but no other AnimSet can drive the Titan's legs. **STRONGLY INFERRED** (a shared name is not a shared skeleton; no mesh binding was tested).

**Sequences in the matching AnimSets.** The Titan's twelve (0-based export, name, length in s, frames): 22 `CreateTasker` 5.633/169; 21 `Death` 10.967/329; 26 `DentonateTasker_FINAL` 4.333/130; 23 `DIdle1` 4.000/120; 27 `DMelee_FINAL` 5.000/150; 28 `DRAttack_FINAL` 4.333/130; 19 `DRunF` 2.000/60; 17 `DTransition` 2.700/81; 18 `sHit` 1.300/39; 25 `sIdle1` 2.667/80; 20 `sRunF` 2.000/60; 24 `sWalkF` 2.000/60. Original client asset verified.

The Beacon's ten (`Activate`, `Deactivate_Begin`, `Deactivate_Idle`, `Hit`, `Idle`, `sDeath1`, `Wakeup_Begin`, `Wakeup_End`, `Wakeup_Idle`, `Wakeup_PreBegin`) and the Fighter's 25 (`BuildupBegin`, `BuildupIdle`, `cIdle1`, `sAffectGround`, `sBeacon`, `sBeamShoot`, `sCrouchtoStand`, `sDeath1` (`sDeath` in `Straegis.upk`), `sEmitAura`, `sGTBegin`, `sGTEnd`, `sGTIdle`, `sHit`, `sHitC`, `sIdle`, `sKnockdownBegin`, `sKnockdownEnd`, `sKnockdownIdle`, `sMAttack1`, `sPBAOEMAttack`, `sReTask`, `sRunF`, `sSkySummon`, `sStandtoCrouch`, `sStunned`) are keyed to other rigs. Some name a dossier kind (Fighter `sStunned`, `sKnockdownIdle`, `sStandtoCrouch`), but they animate the Fighter's 215 tracks, not the Titan's 104, so they are not Titan clips.

**Mapping to the "no sequence" kinds.** None of the Titan's twelve sequences is a separate clip for any of the fourteen kinds; `CreateTasker` is the summon action itself (the tasker row of the dossier), not a preparation or channel clip that precedes another attack (STRONGLY INFERRED, by name and by its own 4.6 s effect `Str-TitanCreateTasker`). No Titan-rig clip exists outside AnimSet 29.

**Verdict for each "no sequence" kind:** C15 `confirmed missing from the inspected sources`. Sources: QA `CookedPC`, 229 AnimSets in 46 packages (whole-tree index, checked by direct scan), 217 bone lists compared against the Titan's 104 tracks, 12 empty sets; terms `Titan|Straegis`, track count 104, bone overlap. Evidence class: Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence). The per-kind rows are in § 5.

## 3. Particle systems and effect kinds

**Count: 17, settled.** Search (C15 `Found`): `Straegis-VFX.upk` (one package, 35241 exports, 855 names), terms `titan` (case-insensitive) over export names, the name table and the whole file's bytes.

- 17 exports carry `titan` in their name; all 17 are `ParticleSystem` (0-based 35169-35185). 17 name-table entries contain `titan`.
- The whole-tree index has 1795 `ParticleSystem` exports; the only ones named `*Titan*` are the same 17, all in `Straegis-VFX`.
- A raw byte scan of the package finds 22 distinct strings containing `Titan`: the 17 system names plus 5 `StraegisTempPose.StraegisTitan*` paths (`Idle`, `dead`, `dead2`, `Detonate01`, `Ranged2`). Those 5 are the editor `FloorMesh` string values of the systems (a `StrProperty`, not a name-table entry, not an object).
- Reason for the difference: `L/re/straegis-articulation.md` § 5.3 says "22 `Str-Titan*` systems" but lists 17 names. 22 matches the raw string count above, so the 22 is most likely that string count, not a system count (STRONGLY INFERRED). There are no `_Dup` or numbered copies of any `Str-Titan*` system. NX-05's 17 stands.

**Per-system emitter table.** Columns follow `L/re/beacon-emitter-end.md` § 5. Values come from each emitter's LOD 0 `RequiredModule` and `TypeDataModule`. An untagged `EmitterDuration` is the class default 1.0 s and an untagged `EmitterLoops` is 0, which loops forever (`Default__ParticleModuleRequired`, `Engine.u` export 9409 0-based, tags `EmitterDuration` 1.0 and no `EmitterLoops`; the reading of 0 as "forever" is STRONGLY INFERRED from the UE3 runtime, not traced). "End" is the largest delay plus duration among the system's emitters. "Local" counts emitters whose `bUseLocalSpace` tag is present with raw byte 1.

| System (0-based export) | Emitters: sprite / mesh / beam | Loops | End (s) | Local | Materials (examples, count if more than 1) | Kind it serves, and why |
|---|---|---|---|---|---|---|
| `Str-TitanBase` (35169) | 5 / 0 / 0 | all forever | 1.0 per cycle | 4 | `GLB-DistortionFlame_MI`, `GLB-Shockwave01_MI`, `GLB-sparkcluster02` | Body-mounted (base glow): looping, local space |
| `Str-TitanCrackingLegs` (35170) | 1 / 1 / 0 | all forever | 6.0 per cycle (`endDust` 3.0, `orbit_chunks_Dup` 6.0) | 1 | `GLB-Debris00_MI`, `Str-StraegisShard01_MI` | Ground (damaged legs): looping debris |
| `Str-TitanCreateTasker` (35171) | 9 / 1 / 1 | all 1 | 4.6 | 9 | `Str-StraegisHeart02_MI`, `Str-StraegisShard01_MI`, `GLB-electricbeam00_MI` | Preparation (tasker summon), one-shot |
| `Str-TitanDeath` (35172) | 16 / 8 / 2 | all 1 | 12.8 | 14 | `Str-StraegisShard01_MI`, `Str-Vortex01_MI`, `GLB-electricbeam00_MI` | Death, one-shot |
| `Str-TitanDeathGround` (35173) | 9 / 3 / 4 | all 1 | 10.3 | 4 | `GLB-grainysmoke_DaO_MI` (8), `GLB-electricbeam00_MI` (4) | Death and ground; emitters `leg1`-`leg6`, `Head`, `shock01/02` |
| `Str-TitanDeathHead` (35174) | 4 / 0 / 0 | all 1 | 20.6 | 2 | `Str-StraegisNebula01_MI`, `GLB-roundsmoke02_DaO_MI` | Death; emitters `burningEye1/2`, `Smoke1` |
| `Str-TitanDeathHeart` (35175) | 14 / 4 / 1 | all 1 | 13.3 | 8 | `Str-StraegisShard01_MI` (3), `Str-StraegisHeart02_MI`, `Str-Vortex01_MI` | Death, one-shot |
| `Str-TitanDeathLegs` (35176) | 1 / 2 / 0 | all 1 | 6.0 | 2 | `GLB-Debris00_MI`, `Str-StraegisShard01_MI` (2) | Death, one-shot |
| `Str-TitanDetonateTasker` (35177) | 10 / 0 / 3 | all 1 | 3.3 | 9 | `GLB-LaserFlash_MI` (emitter `muzzleFlash`), `GLB-electricbeam00_MI` (3) | Detonation, with muzzle (`muzzleFlash`) and beam (`Beam`, `shootingEnergy`) emitters inside |
| `Str-TitanHeart` (35178) | 6 / 3 / 0 | all forever | 1.4 per cycle | 8 | `Str-StraegisHeart01_MI`, `Str-StraegisNebula02_MI`, `Str-Vortex01_MI` | Body-mounted (heart) |
| `Str-TitanHeartD` (35179) | 7 / 4 / 1 | all forever | 3.0 per cycle | 7 | `Str-StraegisHeart02_MI`, `GLB-Fireball04_MI`, `GLB-electricbeam00_MI` | Body-mounted, damaged variant (naming) |
| `Str-TitanHit` (35180) | 5 / 1 / 1 | all 1 | 1.0 | 4 | `Str-StraegisHeart02_MI`, `GLB-Fireball04_MI`, `GLB-electricbeam00_MI` | Hit, one-shot |
| `Str-TitanIdle` (35181) | 7 / 4 / 0 | all forever | 4.0 per cycle | 8 | `Str-StraegisNebula02_MI`, `Str-StraegisHeart01_MI`, `Str-StraegisShard01_MI` (3) | Ambient |
| `Str-TitanIdleD` (35182) | 7 / 4 / 1 | all forever | 4.0 per cycle | 7 | `Str-StraegisHeart02_MI`, `GLB-Fireball04_MI`, `GLB-electricbeam00_MI` | Ambient, damaged variant (naming) |
| `Str-TitanMelee` (35183) | 3 / 2 / 0 | all 1 | 1.0 | 3 | `GLB-SmokePuff04_MI`, `GLB-evapCloud01_DB_MI`, `Str-StraegisShard01_MI` | Melee; ground impact emitters `groundHit1`, `dome1` |
| `Str-TitanRangedAttack` (35184) | 10 / 2 / 6 | all 1 | 3.0 | 9 | `GLB-electricbeam00_MI` (6), `GLB-LaserFlash_MI`, `GLB-energyring01_MI` (2) | Beam; impact emitters `ring`, `groundHit1_Dup` at the far end |
| `Str-TitanTransition` (35185) | 9 / 1 / 1 | all 1 | 1.0 | 7 | `Str-StraegisHeart01_MI`, `Str-StraegisNebula02_MI`, `GLB-electricbeam00_MI` | Phase transition, **one-shot** |

All rows: Original client asset verified / ORIGINAL CLIENT VERIFIED (asset values); the "Kind" column is STRONGLY INFERRED (naming and emitter content). `Str-TitanTransition` corrects the dossier: every one of its 11 emitters has `EmitterLoops` 1, durations 0.2-0.8 s or the 1.0 s default, delays up to 0.4 s, so it is a one-shot of about 1.0 s, not a looping state (`L/npc/straegis-titan-79.md` § 6, "Phase transition" row).

**Modules.** Across all 17 systems the LOD 0 module classes are: `Acceleration`, `BeamNoise`, `BeamSource`, `BeamTarget`, `ColorOverLife`, `Lifetime`, `Location`, `LocationEmitter`, `LocationPrimitiveCylinder`, `LocationPrimitiveSphere`, `MeshRotation`, `MeshRotationRate`, `OrientationAxisLock`, `Rotation`, `RotationRate`, `Size`, `SizeMultiplyLife`, `SizeMultiplyVelocity`, `Velocity`, `VelocityInheritParent`, `VelocityOverLifetime`. There is no `LocationBoneSocket`, no trail, no event module and no decal or projected-indicator module.

**T79-26 verdicts** (C15 for "missing": `confirmed missing from the inspected sources`; sources `Straegis-VFX.upk` all 17 `Str-Titan*` systems and their emitter and module lists, plus the whole-tree index of 1795 `ParticleSystem` exports for the name `Titan`).

| Kind | Verdict | Why |
|---|---|---|
| weapon | confirmed missing from the inspected sources | No system or emitter named for a weapon; the Titan has no weapon slot |
| ambient | asset `Str-TitanIdle` (35181); damaged `Str-TitanIdleD` (35182) | Looping, local, no ability link |
| aggro | confirmed missing from the inspected sources | No system or emitter for aggro or alert |
| telegraph | confirmed missing from the inspected sources | No warning or ground-marker system; no decal module |
| projectile | confirmed missing from the inspected sources | No travelling sprite or mesh emitter; the ranged attack and the detonation are `Beam2` emitters |
| area indicator | confirmed missing from the inspected sources | No decal, cylinder marker or radius emitter in any system |
| impact | asset: embedded emitters `groundHit1` and `dome1` in `Str-TitanMelee` (35183), `groundHit1_Dup` and `ring` in `Str-TitanRangedAttack` (35184); no stand-alone impact system | The impact visuals ship inside the attack systems |
| damage over time | confirmed missing from the inspected sources | No looping damage-tick or burn system tied to a target |
| status | confirmed missing from the inspected sources | No system for a stun, slow or debuff state |

## 4. AnimTree 30 blend times

**Tree** `MOB_StraegisTitan_Animtree` (export 30, 640 bytes, walk clean). Tags: one child `Child` (weight 1.0) whose `Anim` is the `AnimNodeBlendBySpeed` (export 12); `PreviewSkelMesh` `Mesh_StraegisTitan`; `PreviewAnimSets` one entry (AnimSet 29); `PriorityList` and editor layout. The tree itself stores no blend time. There are exactly two blend nodes: [12] and [13]. Nodes [14]-[16] are `AnimNodeSequence`.

**Classes in this build** (`Engine.u` `ScriptText` and property exports, 0-based 2063-2180):

- `AnimBlendChild` (the element of `Children`) has `Name`, `Anim`, `Weight`, `TotalWeight`, `bHasRootMotion`, `RootMotion`, `bMirrorSkeleton`, `DrawY`. **It has no `BlendTime` field.** No per-child blend time can exist in this build.
- `AnimNodeBlendList` has `TargetWeight`, `BlendTimeToGo`, `ActiveChildIndex`, `bPlayActiveChild`, and the native function `SetActiveChild(ChildIndex, BlendTime)`: the blend time for a list switch is an argument of each call, not stored data.
- `AnimNodeBlendBySpeed` (extends `AnimNodeBlendList`) has `Speed`, `LastChannel`, `BlendUpTime`, `BlendDownTime`, `BlendDownPerc`, `Constraints`, `bUseAcceleration`. **There is no `BlendUpPerc` in this build.** Of these, only `BlendUpTime`, `BlendDownTime`, `BlendDownPerc`, `Constraints` and `bUseAcceleration` are editable (`var()`); `Speed`, `LastChannel`, `TargetWeight` and `ActiveChildIndex` are run-time state.

**Class defaults** (`Engine.u`, 0-based exports):

| Default object | Tagged values |
|---|---|
| `Default__AnimNodeBlendBySpeed` (2182) | `BlendUpTime` 0.1; `BlendDownTime` 0.1; `BlendDownPerc` 0.2; `Constraints` [0.0, 180.0, 350.0, 900.0]. `bUseAcceleration` untagged: False |
| `Default__AnimNodeBlendList` (2162) | one default child `Child1`; `bPlayActiveChild` untagged: False; `ActiveChildIndex` untagged: 0 |
| `Default__AnimNodeSequence` (2357) | `Rate` 1.0; `bSynchronize` True (raw byte 1) |

**Node [12] `AnimNodeBlendBySpeed`** (900 bytes, clean). Tagged: `Speed` 159.677, `LastChannel` 1, `TargetWeight` [0.0, 1.0, 0.0], `ActiveChildIndex` 1, `bPlayActiveChild` True (raw byte 1), `Children` (3), editor layout. **Not tagged: `Constraints`, `BlendUpTime`, `BlendDownTime`, `BlendDownPerc`, `bUseAcceleration`**, so each takes the class default above. Children:

| Child | Name | Anim | Weight saved |
|---|---|---|---|
| 0 | `Idle` | `AnimNodeBlendList` [13] | 0.0 |
| 1 | `Walking` | `AnimNodeSequence` [15] `sWalkF` | 1.0 |
| 2 | `Running` | `AnimNodeSequence` [16] `sRunF` | 0.0 |

**Node [13] `AnimNodeBlendList`** (392 bytes, clean). Tagged: `TargetWeight` [1.0], `Children` (1: `Child1` → `AnimNodeSequence` [14] `sIdle1`, weight 1.0), editor layout. Not tagged: `ActiveChildIndex` (0), `bPlayActiveChild` (False). With one child there is nothing to switch to.

**Nodes [14]-[16].** `AnimSeqName` `sIdle1`, `sWalkF`, `sRunF`; `bPlaying` and `bLooping` True (raw byte 1 each); `CurrentTime` 2.152, 1.255, 1.548 (saved preview state). `Rate` untagged: 1.0.

**Reading.** The saved `Speed` 159.677, `ActiveChildIndex` 1, `LastChannel` 1 and the child weights are the state the AnimTree editor's preview left behind (none of them is `var()`), not configuration; the dossier rows that quote them as configuration should say so. The configuration the Titan ships is the class default: speed bands at 0, 180, 350 and 900 units per second for Idle, Walking and Running; a 0.1 s blend when the band goes up and a 0.1 s blend when it goes down, with a down-switch margin of 20 percent (`BlendDownPerc` 0.2); no acceleration input. The band reading and the margin semantics are **STRONGLY INFERRED** from the UE3 class contract; nothing here traced the native `AnimNodeBlendBySpeed` code in the executable.

**Blend row 7 for the dossier** (all three tables cite this doc § 4; evidence class Original client asset verified for the tags and defaults, STRONGLY INFERRED for the band reading):

- `sIdle1`: reached through `AnimNodeBlendList` [13] (one child, no switch blend) under the `Idle` child of [12]. Into and out of Idle: `BlendUpTime` 0.1 s / `BlendDownTime` 0.1 s, `BlendDownPerc` 0.2, band 0-180 (class defaults, untagged on [12]). No `BlendUpPerc` and no per-child `BlendTime` exist in this build.
- `sWalkF`: `Walking` child of [12]; same 0.1 s / 0.1 s / 0.2 defaults, band 180-350.
- `sRunF`: `Running` child of [12]; same defaults, band 350-900.

## 5. For the Titan dossier

`A` = `L/npc/straegis-titan-79-animation.md`; `D` = `L/npc/straegis-titan-79.md`; `R` = this doc. "Missing" = C15 `confirmed missing from the inspected sources`, sources as in § 2 (229 AnimSets by direct scan, 46 packages, QA tree) or § 3 (17 systems, 1795 `ParticleSystem` exports). Evidence class for a missing clip or effect: Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence).

| Dossier file | Section | Row | New finding | Evidence class | C15 class | Source |
|---|---|---|---|---|---|---|
| A | Clip kinds with no sequence | ambient, variations | No Titan-rig clip outside AnimSet 29 | ORIGINAL CLIENT VERIFIED (absence) | Missing (§ 2 counts) | R § 2 |
| A | as above | awareness and alert; aggro; threat display | as above | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 2 |
| A | as above | weapon draw and holster; reload; aim | as above | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 2 |
| A | as above | backward, strafe, directional | as above | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 2 |
| A | as above | turn left and right; turn in place; upper and lower body | as above; agrees with articulation S-1 and S-2 | ORIGINAL CLIENT VERIFIED (absence) | Missing (unchanged) | R § 2 |
| A | as above | start and stop; acceleration and deceleration | as above; the only speed blend is [12] with 0.1 s defaults | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 2, § 4 |
| A | as above | crouch; cover | as above; Fighter `sStandtoCrouch` is another rig | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 2 |
| A | as above | attack preparation; cast; channel | as above; `CreateTasker` is the summon itself (STRONGLY INFERRED) | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 2 |
| A | as above | recovery | as above | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 2 |
| A | as above | critical and glancing hit | as above; `sHit` is the only Titan hit clip | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 2 |
| A | as above | stunned or interrupted | as above; Fighter `sStunned` is another rig | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 2 |
| A | as above | corpse | as above; holding the last frame of `Death` stays UNRESOLVED | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 2 |
| A | as above | respawn | as above | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 2 |
| A | as above | hover and fly | as above | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 2 |
| A | as above | section prose ("`not searched exhaustively` except where a source gives one") | Now searched over the whole QA index | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 2 |
| A | `sIdle1` table | 7 | § 4 `sIdle1` bullet; Speed 159.677 and ActiveChildIndex 1 are editor preview state | Original client asset verified; band reading STRONGLY INFERRED | n/a | R § 4 |
| A | `sWalkF` table | 7 | § 4 `sWalkF` bullet | as above | n/a | R § 4 |
| A | `sRunF` table | 7 | § 4 `sRunF` bullet | as above | n/a | R § 4 |
| D | § 6 | Weapon | Missing | ORIGINAL CLIENT VERIFIED (absence) | Missing (§ 3) | R § 3 |
| D | § 6 | Ambient | asset `Str-TitanIdle` (35181), 11 emitters, all loop forever, 8 local | Original client asset verified | Found | R § 3 |
| D | § 6 | Aggro | Missing | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 3 |
| D | § 6 | Telegraph | Missing | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 3 |
| D | § 6 | Projectile | Missing; attacks are `Beam2` emitters | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 3 |
| D | § 6 | Area indicator | Missing; no decal or marker module | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 3 |
| D | § 6 | Impact | asset: emitters inside `Str-TitanMelee` (35183) and `Str-TitanRangedAttack` (35184); no stand-alone system | Original client asset verified | Found (embedded) | R § 3 |
| D | § 6 | Damage over time | Missing | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 3 |
| D | § 6 | Status | Missing | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 3 |
| D | § 6 | Phase transition (extra) | One-shot, about 1.0 s, 11 emitters all `EmitterLoops` 1 (replaces "looping state, duration UNRESOLVED") | Original client asset verified | Found | R § 3 |
| D | § 6 | intro prose and every row citing `#3516x`/`#3518x` | Numbers are 0-based; write "0-based 35169-35185" or 1-based 35170-35186 | Original client asset verified | n/a | R § 1 |
| D | § 10 | T79-26 | Seven kinds missing, two found: ambient (`Str-TitanIdle`), impact (embedded emitters) | as in § 3 | as in § 3 | R § 3 |
| D | § 13 | T79-26 Missing effect kinds | Closed by § 3: seven kinds missing, ambient and impact found | as in § 3 | as in § 3 | R § 3 |
| D | § 13 | Template clip kinds with no AnimSet sequence | Closed by § 2: all 14 kinds confirmed missing from the inspected sources | ORIGINAL CLIENT VERIFIED (absence) | Missing | R § 2 |
| D | § 13 | Per-child blend times (BlendBySpeed) | Closed by § 4: no per-child BlendTime exists in this build; node [12] uses class defaults | Original client asset verified | n/a | R § 4 |

## 6. For C17 stages 2 and 3

These dossier rows can now carry the source label **ORIGINAL CLIENT VERIFIED** from this doc. The dossier label itself stays capped at STRONGLY INFERRED for any run-time behaviour, and every row stays `not tested`.

- `A`, "Clip kinds with no sequence": all fourteen rows, as absences (§ 2).
- `A`, row 7 of the `sIdle1`, `sWalkF` and `sRunF` tables: the stored tags and class defaults (§ 4). The band and margin reading stays STRONGLY INFERRED.
- `D` § 6: Ambient, Impact and Phase transition as found assets; Weapon, Aggro, Telegraph, Projectile, Area indicator, Damage over time and Status as absences (§ 3).
- `D` § 10, T79-26 (§ 3).

Stage 3 also needs the rows above to agree with `L/re/titan-restoration.md`; this doc did not re-read that file beyond its line 5 numbering note, so the orchestrator or NM-D34-79f decides whether stage 3 is met.

## 7. Open items

1. **Export numbering.** The dossier and `F/straegis-titan-vfx-and-tasker.md` write 0-based numbers with `#`, while `L/re/titan-restoration.md` and `L/re/beacon-emitter-end.md` use `#` for 1-based. NM-D34-79f should state the base wherever a `#` number appears.
2. **Articulation's "22 systems".** `L/re/straegis-articulation.md` § 5.3 should read 17; the 22 is most likely the raw string count (17 names plus 5 `FloorMesh` paths). Owner: whoever next edits that doc.
3. **Transition is a one-shot.** The dossier's "looping state" for `Str-TitanTransition` is wrong (§ 3).
4. **Editor preview state quoted as configuration.** `F/straegis-titan-assets.md` § 2 quotes `Speed` 159.677 and `ActiveChildIndex` 1; both are preview state (§ 4).
5. **Not done here.** Bone tracks were not sampled (a flip or a held last frame inside a clip is still UNRESOLVED); the native `AnimNodeBlendBySpeed` and `SetActiveChild` code was not traced; no caller of `SetActiveChild` on node [13] was looked for (with one child it cannot change the pose).
6. **Missing clips and effects keep their owners** (NM-K02, NM-K03, NM-K04 as the dossier names them). This doc names no new owner.
