# Straegis bodies, components and motion (NM-H06a)

Packet NM-H06a, wave J1. Goal (directive § 9): the art director recalls the Straegis as articulated machines, not humanoids ([historical row SGW-H05](../registry/historical-evidence.md#sgw-h05-ep442-2026-05-16-howard-lyon-art-director-david-read-and-katie-postma-as-co-speakers-inferred), timecodes 1:17:11 and 1:21:51). This doc records, per Straegis template, what the shipped packages hold for that body, and checks the recollection against it.

Status: **TEST ONLY / NOT TESTED LIVE.** Every row is a static package read or a citation. Nothing here was seen in the game. No damage, immunity, armour-penetration or hit-rule claim is made: no data in these packages supports one (SGW-H05-h2 is not a rule).

## 1. Conventions

**Evidence classes (C18) and status labels (C2).** Each fact row carries both.

| C18 class | Highest C2 label used here |
|---|---|
| Original client asset verified (a value read from a package copy) | ORIGINAL CLIENT VERIFIED |
| Not implemented in the inspected original build (an absence, with its C15 search) | ORIGINAL CLIENT VERIFIED (absence) |
| Retrospective developer recollection | STRONGLY INFERRED (cap) |
| Strongly inferred (a reading of names or structure) | STRONGLY INFERRED |
| Current Cimmeria implementation (seed or code) | CURRENT CIMMERIA IMPLEMENTATION |
| Reconstructed | RECONSTRUCTED |
| Unresolved | UNRESOLVED |

Label rule applied: no claim that rests on the developer recollection, or on a reading of names, carries a label above STRONGLY INFERRED. Only values read directly from a package carry ORIGINAL CLIENT VERIFIED.

**Trees.** Packages were copied out of each tree and read offline from the copies (D-NM33); nothing was written to a client tree.

| Tag | Tree |
|---|---|
| QA | `SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` |
| ED | `SGW\Editor-download\extracted\SGWGame` |
| LA | `SGW\Client\game` (launcher install) |

| Package | Bytes | SHA-256 prefix | QA | ED | LA |
|---|---|---|---|---|---|
| `MOB_StraegisBeacon.upk` | 746988 | F14273E3197C | yes | yes | yes |
| `MOB_StraegisFighter.upk` | 4652028 | 759AA1DBC45A | yes | yes | yes |
| `MOB_StraegisTitan.upk` | 4283273 | C453D28597A9 | yes | yes | yes |
| `Straegis-VFX.upk` | 13317884 | 85E775720896 | yes | yes | yes |
| `KIS-abilities_straegis.upk` | 35644 | 20A69D57A3E6 | yes | yes | yes |
| `Cine-Marsh_Straegis.upk` | 2548823 | 81E50479FE58 | yes | yes | yes |
| `Straegis.upk` | 13615177 | 226D218FB3A6 | yes | yes | **no** |

Where a package is in more than one tree, every copy has the same SHA-256, so a fact read from the QA copy holds for every tree that has the file. In the tables below "3T" means QA = ED = LA (byte-identical) and "QA+ED" means the file is absent from LA. The reader was `tools/upk_parser.py` (`PackageReader`), with throwaway scripts kept outside the repo. Export numbers in square brackets are 0-based (the reader's own numbering is 1-based, one higher). "The inspected original build" means the three trees in the table above, with the byte-identical package copies listed there.

Prior work cited and not re-derived: [titan-restoration.md](titan-restoration.md) (NM-D06), [straegis-fighter-beacon-hostile.md](../../../reverse-engineering/findings/straegis-fighter-beacon-hostile.md) (NR-08, NR-41c), [straegis-sound-evidence.md](../../../reverse-engineering/findings/straegis-sound-evidence.md) (NY-54h), [turning-creatures.md](../registry/turning-creatures.md) (NM-T03b, the "T03b registry"), [bindings-mechanical.md](../registry/bindings-mechanical.md) (NM-C02), [beacon-circles.md](beacon-circles.md) (NM-A22), [hit-sequence-names.md](hit-sequence-names.md) (NM-C05), [death-presentation.md](death-presentation.md) (NM-C10).

## 2. Template map

| Template | Name | Body set (seed) | Section | Class / label |
|---|---|---|---|---|
| 77 | Straegis Beacon (set 386) | `MOB_StraegisBeacon.BS_MOB_StraegisBeacon` | § 3 | Current Cimmeria implementation / CURRENT CIMMERIA IMPLEMENTATION |
| 1568 | Debug Area lineup copy of 77 | same | § 3 | Current Cimmeria implementation / CURRENT CIMMERIA IMPLEMENTATION |
| 78 | Straegis Fighter (set 385) | `MOB_StraegisFighter.BS_MOB_StraegisFighter` | § 4 | Current Cimmeria implementation / CURRENT CIMMERIA IMPLEMENTATION |
| 1567 | Debug Area lineup copy of 78 | same | § 4 | Current Cimmeria implementation / CURRENT CIMMERIA IMPLEMENTATION |
| 350 | Summoned Straegis Fighter (pet, summoned by 2826) | same as 78 | § 4.9 | Current Cimmeria implementation / CURRENT CIMMERIA IMPLEMENTATION |
| 79 | Straegis Titan (set 360) | `MOB_StraegisTitan.BS_MOB_StraegisTitan` | § 5 | Current Cimmeria implementation / CURRENT CIMMERIA IMPLEMENTATION |
| 1570 | Debug Area lineup copy of 79 | same | § 5 | Current Cimmeria implementation / CURRENT CIMMERIA IMPLEMENTATION |
| (none) | `Straegis.upk`, an unbound Fighter build | none | § 6 | Original client asset verified / ORIGINAL CLIENT VERIFIED |

Sources: `db/resources/Entities/Seed/entity_templates.sql`, `entity_templates_debug_area_lineup.sql`, `db/resources/Visuals/Seed/body_sets.sql` (eye heights 6.30, 2.65 and 35.15), and `registry/roster-owners.md`. Template 246 (Strange Beacon Technology) is not an NPC and is out of scope. No other seed row names a `MOB_Straegis*` body set (searched `db/resources` for `StraegisFighter`, `StraegisBeacon` and `StraegisTitan`).

## 3. Straegis Beacon (templates 77 and 1568)

### 3.1 Body and rig

| Fact | Class / label | Tree |
|---|---|---|
| SkeletalMesh `Beacon_Mesh` [35]; BodySet [24] `AnimationTreeName` = `MOB_StraegisBeacon.MOB_StraegidBeacon_AnimTree` (sic) | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| AnimSet `Beacon_Anim` [21], `bAnimRotationOnly` False, 65 track bones | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| Named track bones: `Origin`, `Main`, `Lower`, `Mid01`, `Mid02`, `Top`, `Base`, `Dummy01`, `Bone_Heart`, plus about 40 `Object##` bones, each paired with a `BoneNoise*` or `BoneNoise3*` bone | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| Reading: each `Object##` is a loose plate driven by its own noise bone, which fits floating or drifting parts around a stacked core (Lower, Mid, Top) | Strongly inferred / STRONGLY INFERRED (names only) | 3T |
| PhysicsAsset `Beacon_Mesh_Physics` [28]: one RB_BodySetup [31], on bone `BoneNoise3` | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| One socket [36]: `Loot` on `Origin` | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |

### 3.2 AnimTree and sequences

| Fact | Class / label | Tree |
|---|---|---|
| Tree: `SGWAnim_MaskChooser` `PlaybackChooser` [33]; Masked child loops `Idle`; UnMasked is `SGWAnim_SequenceListPlayer` `Playback` [34]; BodySet `CachedNodeNames` = [Playback] (NR-41c § 1) | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| 10 sequences: `Activate`, `Deactivate_Begin`, `Deactivate_Idle`, `Hit` (0.733 s), `Idle` (2.5 s), `sDeath1`, `Wakeup_Begin`, `Wakeup_End`, `Wakeup_Idle`, `Wakeup_PreBegin` (2.533 s); none carries a notify | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| No turn, aim, walk or run sequence; no locomotion node | Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence), C15 search S-1 | 3T |
| Hover, rotation, separation or reassembly sequence: none by name; the deploy cycle (`Wakeup_*`, `Activate`, `Deactivate_*`) is the only multi-stage motion | Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence), S-2 | 3T |
| That the deploy cycle is the "parts separate and come back together" motion | Strongly inferred / STRONGLY INFERRED at most; no transcript detail ties it to the Beacon | 3T |

### 3.3 Components, particles and sounds

| Fact | Class / label | Tree |
|---|---|---|
| BodyComponent [23]: `BodySockets` 0, `BodyParticles` 0, `BodySounds` 0, `KismetData` 1 (`Death_MOB_StraegisBeacon` [25]) | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| The death KD spawns `Straegis-VFX.Str-BeaconDeath` at `Bone_Heart` (NR-41c § 2; bindings § 2.4) | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| `Straegis-VFX.upk` holds Beacon systems `Str-Beaconactivate`, `Str-BeaconCall`, `Str-BeaconDeactivate`, `Str-BeaconDeath`, `Str-Beaconheart`, `Str-BeaconheartDeact`, `Str-BeaconWakebegin`, `Str-BeaconWakeIdle`, `Str-BeaconWakeBuff`, `Str-BeaconWake{Dark,Energy,Light}{Area,Beam}`, `Str-StraegisBeacon00` | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| Emitters named `smoketrail` sit in `Str-Beaconactivate`, `Str-Beaconheart` and `Str-BeaconheartDeact`; `orbit_chunks_Dup*` sit in `Str-Beaconheart`, `Str-BeaconheartDeact` and `Str-BeaconDeath` | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| Seed sequences name these systems: 2827 `Str-Beaconactivate`, 2829 `Str-BeaconDeactivate` and 2830 `Str-BeaconDeath` at `Origin` (a bone on the Beacon); 2828 `Str-BeaconCall` at `Heart` with the Fighter clip `sSkySummon`; 2831 `Str-Beaconheart` and 2834 `Str-StraegisBeacon00` at `Center`; 2844 `Str-Beaconheart` at `Heart` (`sequences_nvp.sql`). The Beacon mesh has only the `Loot` socket, so 2828, 2831, 2834 and 2844 name sockets this body lacks (NR-41c, socket evidence) | Current Cimmeria implementation / CURRENT CIMMERIA IMPLEMENTATION | repo |
| No sound cue by name: no SoundCue or SoundNodeWave export, `BodySounds` 0; the only Straegis audio bank is `abilities\abil_strae.fev`, group `beam`, which nothing names (NY-54h) | Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence), S-3 | 3T |

### 3.4 Attack, hit and death

| Fact | Class / label | Tree |
|---|---|---|
| No attack sequence and no attack-specific component motion; ability 3510 has no clip (bindings § 2.4) | Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence) | 3T |
| Hit: the body's flinch is `Hit`; the weapon hit KD asks for `sHit`, so a standard hit plays nothing on this body (NR-41c § 4) | Original client asset verified / ORIGINAL CLIENT VERIFIED (names); that nothing plays is STRONGLY INFERRED | 3T |
| Death: the server death packet is event set 1025 → sequence 2140 ([death-presentation.md](death-presentation.md) § 1), not set 570; the Beacon tree names its chooser `PlaybackChooser` [33], which the death one-shot masks, and the AnimSet holds `sDeath1`, so the clip is reachable (STRONGLY INFERRED; the Beacon is not in NM-C10's table and was not tested); the body KD adds `Str-BeaconDeath` at `Bone_Heart` ([death-presentation.md](death-presentation.md)) | Current Cimmeria implementation / CURRENT CIMMERIA IMPLEMENTATION (server path); asset names ORIGINAL CLIENT VERIFIED | repo, 3T |

## 4. Straegis Fighter (templates 78 and 1567; pet 350)

### 4.1 Body and rig

| Fact | Class / label | Tree |
|---|---|---|
| SkeletalMesh `StraegisFighter` [1755]; AnimTree [59]; BodyComponent `MOB_StraegisFighter00_00` [60]; BodySet [61] `AnimationTreeName` = `MOB_StraegisFighter.MOB_StraegisFighter_AnimTree`, `CachedNodeNames` = [Playback] | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| AnimSet `Generic` [58], `bAnimRotationOnly` False, 215 track bones | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| Bone chain per plate: `Dum_<part>` → `Point_<part>` → `Bone_<part>` → `BoneNoise*`; parts are Pelvis, Chest, Head, Heart, Shoulders, L/R Ribs, L/R ShoulderBlade, L/R Back01-03, BackSpike01-03, L/R UpperArm01-04, L/R MiddleArm01-02, L/R ForeArm01-02 | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| Group bones: `Joint_*` (BackL, BackR, BackR01, LArm, RArm, LElbow, RElbow, Shoulders), `Handle_*` (BackL, BackR, FrontL, FrontLside, FrontR, FrontRside, Head), 32 `Anchor_<part>` bones (one per plate) and `Dummy##` | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| Reading: every armour plate hangs off its own dummy, point and noise bone, with an anchor per plate. That is a rig for plates that drift apart and return, not a humanoid skin. It matches the recollection of separated, levitating parts | Strongly inferred / STRONGLY INFERRED (names and hierarchy, not motion data) | 3T |
| PhysicsAsset `StraegisFighter_Physics` [1724]: 7 bodies [1733-1739] on `BoneNoise_08`, `Dummy12`, `Joint_BackR01`, `BoneNoise3_01`, `BoneNoise`, `Joint_RElbow`, `Dummy49` | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |

### 4.2 Sockets

13 sockets [1756-1768], read from the mesh. ORIGINAL CLIENT VERIFIED, 3T.

| Socket | Bone | Offset | Socket | Bone | Offset |
|---|---|---|---|---|---|
| `LLow` | `BoneNoise` | - | `Priority` | `Origin` | z 314.5 |
| `RLow` | `BoneNoise` | - | `Text` | `Origin` | z 290 |
| `LHigh` | `BoneNoise` | - | `Buff` | `Origin` | 60, 0, 290 |
| `RHigh` | `BoneNoise_01` | - | `DeBuff` | `Origin` | -60, 0, 290 |
| `Center` | `Bone_Chest` | -1.2, 6.0, 0 | `ground` | `Origin` | - |
| `Heart` | `Bone_Heart` | - | `Top` | `Bone_Head` | 0, 9.7, 0 |
| `Loot` | `Origin` | - | | | |

Unlike the Beacon and Titan, the Fighter has a `Center` socket, so a standard hit impact particle has a place to spawn (STRONGLY INFERRED from the NR-41c § 4 rule).

### 4.3 AnimTree

| Fact | Class / label | Tree |
|---|---|---|
| Root [59] → `SGWAnim_MaskChooser` [1752] (`ChoiceSequences` [Playback]) → {`SGWAnim_TransitionByPosture` [1754], `SGWAnim_SequenceListPlayer` `Playback` [1753]} (T03b § 2.13) | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| Under the posture nodes: `SGWAnim_BlendByPosture` [1751]; `AnimNodeBlendBySpeed` `StandingBlendBySpeed` [25] with Constraints [0, 30, 300, 900]; two `AnimNodeRandom` [26, 27]; sequence leaves `sRunF` (looping), `sIdle`, `cIdle1`, `sStandtoCrouch` and `sCrounchtoStand` | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| Data defect: the tree leaf asks for `sCrounchtoStand`, the AnimSet has `sCrouchtoStand`; the stand-up transition finds no sequence | Original client asset verified / ORIGINAL CLIENT VERIFIED (both names); the missing playback is STRONGLY INFERRED, not seen | 3T |
| No walk band (no `sWalkF`), no turn node, no SkelControl, no aim node | Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence), S-1 | 3T |

### 4.4 Sequences

25 sequences in `Generic` (length in seconds). ORIGINAL CLIENT VERIFIED, 3T.

| Sequence | s | Sequence | s | Sequence | s |
|---|---|---|---|---|---|
| `sIdle` | 2.5 | `sBeamShoot` | 2.433 | `sKnockdownBegin` | 1.667 |
| `cIdle1` | 1.7 | `sMAttack1` | 2.133 | `sKnockdownIdle` | 1.667 |
| `sRunF` | 2.0 | `sPBAOEMAttack` | 2.033 | `sKnockdownEnd` | 2.0 |
| `sStandtoCrouch` | 0.967 | `sEmitAura` | 1.867 | `sStunned` | 1.967 |
| `sCrouchtoStand` | 0.667 | `sSkySummon` | 2.167 | `sHit` | 0.467 |
| `BuildupBegin` | 0.367 | `sAffectGround` | 2.367 | `sHitC` | 1.367 |
| `BuildupIdle` | 1.033 | `sGTBegin` | 0.6 | `sDeath1` | 5.333 |
| `sBeacon` | 5.367 | `sGTIdle` | 1.067 | `sReTask` | 1.4 |
| | | `sGTEnd` | 0.667 | | |

| Fact | Class / label | Tree |
|---|---|---|
| `sDeath1` and `BuildupBegin` each carry one notify at time 0.0 whose `Notify` object is None and `Comment` is None: an empty slot that fires nothing | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| No sequence is named for flip, turn, separate, assemble, orbit, hover or levitate; any plate motion lives inside the clips above | Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence), S-2 | 3T |
| That clips such as `sBeacon` (5.367 s), `sSkySummon` and `sReTask` move plates apart and back is plausible from the rig but was not decoded (bone tracks not sampled) | Unresolved / UNRESOLVED | 3T |

### 4.5 Components and Kismet

| Fact | Class / label | Tree |
|---|---|---|
| BodyComponent [60]: `BodySockets` 0, `BodyParticles` 0, `BodySounds` 0, `KismetData` 11, all in slot `Weapon` | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| KDs: `Death_MOB_StraegisFighter` [62]; `STR-HandToHand_Melee_{Acid,Electrical,Gravity,Info,LifeForce}` [63-67]; `STR-Sing_Beam_{DarkLight,Gravity,LifeForce,QuickSilver,WhiteLight}` [68-72] (NR-08 § 2) | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| The Death KD's spawn target and bone were not decoded by this read (property tags parse as junk with the current reader) | Unresolved / UNRESOLVED | 3T |

### 4.6 Particles on the body

| Fact | Class / label | Tree |
|---|---|---|
| Four ParticleSystems are embedded in the Fighter package: `Str-Flame_Pieces` [1720], `Str-FlameArm00` [1721], `Str-FlameMainBody00` [1722], `Str-PowerRing00` [1723] (38 sprite emitters) | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| Materials on those emitters include `Str-roundsmoke_MI`, `Str-roundsmoke02_MI`, `GLB-Smoke02_DaO_MI` and `Str-circleParticle*_MI` | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| In `Straegis-VFX.upk`, `Str-FlameMainBody00` has emitters `orbit_chunks`, `orbit_chunks_Dup` and `smoketrail`; `Str-Idle` has the same three | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| Reading: the "parts orbiting with smoke" look is at least partly particle work (`orbit_chunks`, `smoketrail`), not only skeletal motion | Strongly inferred / STRONGLY INFERRED (emitter names) | 3T |
| What references the four embedded systems is not found: `BodyParticles` is 0, no socket names them, no seed row names them (`db/resources` search for `Str-Idle`, `Str-FlameMainBody00`, `Str-FlameArm`) | Unresolved / UNRESOLVED | 3T, repo |
| Other Fighter-named systems in `Straegis-VFX.upk`: `Str-FlameArm01`, `Str-FlameCrown00`, `Str-FlameNeck00`, `Str-Buildup`, `Str-Retask`, `Str-Stunned`, `Str-GTStart`, `Str-GTEnd`, `Str-HitCritical`, `Str-Death`, the Melee, Sweep, Aura, Ground and Sky families | Original client asset verified / ORIGINAL CLIENT VERIFIED (names); which clip each pairs with is STRONGLY INFERRED from matching names | 3T |

### 4.7 Attack, hit and death

| Fact | Class / label | Tree |
|---|---|---|
| Attack: ability 221 (set 385) plays `sBeamShoot`, with the `STR-Sing_Beam_*` KDs as the beam hooks (bindings § 2.5) | Reconstructed / RECONSTRUCTED (pairing); asset names ORIGINAL CLIENT VERIFIED | repo, 3T |
| Attack-specific component motion: none beyond what the clip and its KD particles do; no attached component moves on its own | Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence: `BodySockets` and `BodyParticles` 0) | 3T |
| The AnimSet holds `sHit` and `sHitC`, the names the weapon KD asks for ([hit-sequence-names.md](hit-sequence-names.md)); whether the `Playback` node reaches either is not decoded | Original client asset verified / ORIGINAL CLIENT VERIFIED (names); reachability UNRESOLVED | 3T |
| Death: `sDeath1` (5.333 s) on `Playback`, plus the Death KD; the Fighter's MaskChooser has no NodeName, and NM-C10 did not cover body 78, so whether sDeath1 shows on screen is UNRESOLVED | Original client asset verified / ORIGINAL CLIENT VERIFIED (assets); the row that reaches it is CURRENT CIMMERIA IMPLEMENTATION | 3T, repo |

### 4.8 Sounds

No SoundCue, no SoundNodeWave, `BodySounds` 0; the only Straegis bank is `abil_strae.fev` (beam group), named by nothing (NY-54h). Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence), S-3. Tree 3T (the FEV and FSBs were checked in ED and LA by NY-54h).

### 4.9 Pet 350

Template 350 uses the same body set as 78 (`entity_templates.sql` lines 1213-1230; the lineup comment names the look as shared by 78 and 350). Every row in §§ 4.1-4.8 applies. Current Cimmeria implementation / CURRENT CIMMERIA IMPLEMENTATION. As a pet it follows its owner, so it turns and runs like 78 (§ 9).

## 5. Straegis Titan (templates 79 and 1570)

[titan-restoration.md](titan-restoration.md) (NM-D06) is the full record of this body; this section adds only the rig reading and the motion questions.

### 5.1 Body, rig and tree

| Fact | Class / label | Tree |
|---|---|---|
| SkeletalMesh `Mesh_StraegisTitan` [39]; BodyComponent [31] (`BodySockets`, `BodyParticles`, `BodySounds`, `KismetData` all 0); BodySet [32] with no `AnimationTreeName`, `BodyStances` or `CachedNodeNames` | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| AnimSet `StraegisTitan_Anim` [29], `bAnimRotationOnly` False, 104 track bones: `Origin`, `Main`, `Outer`, `LegControl01-07`, `Leg01-07`, leg pieces `Leg0xPiece0y` (each with its own `BoneNoise_2x/3x`), `AimBone`, `Head`, `inner`, `InnerRing01-04`, `Object10-38` each with a `BoneNoise*`, `Bone_Heart` | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| Reading: seven leg controllers with loose leg pieces, and four inner rings carrying about 29 loose objects around a heart. That is a rig for parts orbiting a core | Strongly inferred / STRONGLY INFERRED (names) | 3T |
| AnimTree `MOB_StraegisTitan_Animtree` [30]: `AnimNodeBlendBySpeed` [12] → `AnimNodeBlendList` [13] and sequences `sIdle1`, `sWalkF`, `sRunF` (all looping) [14-16]; no `Playback` node | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| The runtime tree is UNRESOLVED: the BodySet names none ([turning-creatures.md](../registry/turning-creatures.md) § 2.15) | Unresolved / UNRESOLVED | 3T |
| `AimBone` exists only as a bone name; no aim node or SkelControl uses it | Original client asset verified / ORIGINAL CLIENT VERIFIED (absence), S-1 | 3T |
| PhysicsAsset [35]: one body [38] on `Leg01`; socket [40] `Loot` on `Origin` | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |

### 5.2 Sequences

12 sequences, none with a notify: `sIdle1` 2.667, `sWalkF` 2.0, `sRunF` 2.0, `sHit` 1.3, `DIdle1` 4.0, `DRunF` 2.0, `DTransition` 2.7, `DMelee_FINAL` 5.0, `DRAttack_FINAL` 4.333, `DentonateTasker_FINAL` 4.333 (sic), `CreateTasker` 5.633, `Death` 10.967 (NX-04, [straegis-titan-assets.md](../../../reverse-engineering/findings/straegis-titan-assets.md)). ORIGINAL CLIENT VERIFIED, 3T.

| Fact | Class / label | Tree |
|---|---|---|
| `DTransition` and the `D*` set are the only "change of state" motion: a second, damaged stance (D) entered by a transition clip | Original client asset verified / ORIGINAL CLIENT VERIFIED (names); "damaged stance" is STRONGLY INFERRED from `Str-TitanHeartD`/`IdleD` | 3T |
| No sequence named for flip, turn, separate, reassemble, orbit or hover | Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence), S-2 | 3T |

### 5.3 Particles, sounds, attack, hit and death

| Fact | Class / label | Tree |
|---|---|---|
| 22 `Str-Titan*` systems in `Straegis-VFX.upk`, including `Heart`, `HeartD`, `Idle`, `IdleD`, `Base`, `Transition`, `CrackingLegs`, `Hit`, `Melee`, `RangedAttack`, `CreateTasker`, `DetonateTasker`, `Death`, `DeathGround`, `DeathHead`, `DeathHeart`, `DeathLegs` | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| `Str-TitanHeart` and `Str-TitanHeartD` carry `orbit_chunks` and `smoketrail` emitters; `Str-TitanCrackingLegs`, `Str-TitanCreateTasker`, `Str-TitanDeath` and `Str-TitanDeathHeart` carry `orbit_chunks_Dup`; `Str-TitanDeathHead` carries `Smoke1` | Original client asset verified / ORIGINAL CLIENT VERIFIED | 3T |
| Sounds: none by name (S-3, as § 4.8) | Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence) | 3T |
| Attack, hit and death bindings, one-shot failure and patches K02-K04: see [titan-restoration.md](titan-restoration.md) §§ 2-3 | as cited there | 3T, repo |

## 6. `Straegis.upk` (no template)

| Fact | Class / label | Tree |
|---|---|---|
| An earlier Fighter build: SkeletalMesh `StraegisFighter` [1717] (no `Sockets` property), the same 215 track bones and 25 sequences, but `sDeath` for `sDeath1` and no notifies | Original client asset verified / ORIGINAL CLIENT VERIFIED | QA+ED |
| The same four embedded ParticleSystems [1709-1712]; PhysicsAsset [1713] with one body on `BoneNoise3_01`; StaticMeshes `crystal`, `Straegis`, `Straegis_Crystals` and Materials `Crystals_Mat`, `Straegis_Mat` | Original client asset verified / ORIGINAL CLIENT VERIFIED | QA+ED |
| No BodySet, BodyComponent, AnimTree or socket; no seed row names it; absent from the launcher tree | Original client asset verified / ORIGINAL CLIENT VERIFIED (absence) | QA+ED, LA |
| Reading: an authoring or pre-cook copy, not a live body. It adds no motion data the MOB package lacks | Strongly inferred / STRONGLY INFERRED | QA+ED |

`Cine-Marsh_Straegis.upk` holds two exports: an ObjectRedirector and a TextureMovie `marsh_straegis` (a pre-rendered movie). No rig, sequence or particle data. ORIGINAL CLIENT VERIFIED, 3T.

## 7. The recollection against the assets (SGW-H05-h1)

The recollection is Retrospective developer recollection, capped at STRONGLY INFERRED. Each row says what the packages show.

| Recalled feature | Asset evidence | Result | Class / label |
|---|---|---|---|
| Not animated like humans | Fighter, Beacon and Titan rigs are plate, ring and noise-bone hierarchies with no humanoid spine or limb bones (§§ 3.1, 4.1, 5.1) | Consistent | Strongly inferred / STRONGLY INFERRED |
| Turning 180 degrees by flipping parts | No turn clip, turn node, SkelControl or flip name in any Straegis package (S-1, S-2; T03b S1-S3) | Not in the inspected build. If it existed, it was cut or lived inside generic clips that were not decoded | Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence of a turn clip, node or control by name, S-1, S-2); a flip inside the undecoded clips is UNRESOLVED |
| Separating and reassembling | No sequence by that name. Candidate carriers: Beacon deploy cycle (`Wakeup_*`, `Activate`, `Deactivate_*`), Fighter `sBeacon`, `sSkySummon`, `sReTask`, Titan `DTransition` | UNRESOLVED until the bone tracks are sampled | Unresolved / UNRESOLVED |
| Parts orbiting a central torso and head, levitating | Fighter `Anchor_*`/`Point_*`/`BoneNoise*` per plate; Titan `InnerRing01-04` with `Object##`; Beacon `Object##` with `BoneNoise*`; particle emitters `orbit_chunks` | Consistent; driven by the client's clips and particles | Strongly inferred / STRONGLY INFERRED |
| Smoke emitted | `smoketrail` emitters in `Str-Idle`, `Str-FlameMainBody00`, `Str-Beaconheart`, `Str-TitanHeart`; smoke materials in the Fighter package | Consistent; only the Beacon systems are wired by seed rows today | Original client asset verified / ORIGINAL CLIENT VERIFIED (assets); "is the recalled smoke" STRONGLY INFERRED |
| Bullets passing through gaps (H05-h2) | Fighter has 7 physics bodies, Beacon and Titan 1 each; no per-part hit data | Not a rule. No hit, immunity or damage claim follows | Unresolved / UNRESOLVED |
| "Titans" naming (H05-i) | `MOB_StraegisTitan`, `Str-Titan*` | Consistent (naming only) | Original client asset verified / ORIGINAL CLIENT VERIFIED (names) |

## 8. What the server drives and what the client animates

| Motion | Who | Evidence | Class / label |
|---|---|---|---|
| Idle loop, plate drift and orbiting parts inside the idle | Client, from the AnimTree's looping leaf (`Idle`, `sIdle`/`cIdle1`, `sIdle1`) | Trees §§ 3.2, 4.3, 5.1 | Original client asset verified / ORIGINAL CLIENT VERIFIED (tree); that the drift is in the clip is STRONGLY INFERRED |
| Run (Fighter, Titan) | Client, from filter velocity through BlendBySpeed; the server only moves the pawn | T03b § 3, [movement-rotation-integration.md](movement-rotation-integration.md) § 1.1 | Original client asset verified / ORIGINAL CLIENT VERIFIED |
| Facing (all) | Server sends yaw; the whole pawn turns; no part turns alone | T03b § 3 and S1-S3 | Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence of part-turn, S-1); server cap Current Cimmeria implementation / CURRENT CIMMERIA IMPLEMENTATION |
| Attack, emit-aura, summon, knockdown, stun clips | Server: an event that names the sequence (seed event-set rows to `Playback`) | bindings §§ 2.4-2.7 | Current Cimmeria implementation / CURRENT CIMMERIA IMPLEMENTATION |
| Beacon deploy cycle (`Wakeup_*`, `Activate`, `Deactivate_*`) | Server would have to send it; no seed row does (NR-41c) | NR-41c § 6 | Unresolved / UNRESOLVED |
| Hit flinch | Client, from the attacker's weapon KD key; Beacon name mismatch means nothing plays | § 3.4, § 4.7 (Fighter: reachability UNRESOLVED) | Original client asset verified / ORIGINAL CLIENT VERIFIED (names) |
| Death clip and death KD particles | Server sends the death event; the client plays the clip and the KD where the tree allows it (Fighter UNRESOLVED, § 4.7) | [death-presentation.md](death-presentation.md) | Current Cimmeria implementation / CURRENT CIMMERIA IMPLEMENTATION |
| Titan state change (`DTransition`, `D*` set) | Server would have to send it; no tree node selects it (titan-restoration § 2) | NM-D06 | Unresolved / UNRESOLVED |
| Separation or reassembly as its own event | Nothing to drive: no sequence or node exists | S-2 | Not implemented in the inspected original build / ORIGINAL CLIENT VERIFIED (absence) |

## 9. T06 rows

Row shape as [turning-creatures.md § 3](../registry/turning-creatures.md#3-rotation-rule-per-body-class-input-to-nm-t06-and-nm-d29): body class, bodies, rule, evidence.

| Body class | Bodies | Rule | Evidence |
|---|---|---|---|
| walker (bipedal mechanical) | Straegis Fighter 78, 1567, pet 350 | rotate whole pawn; the server cap of 20000 units/s (`turn_rate.rs`) is the only turn rate the client sees | No turn node, clip, SkelControl or aim node (ORIGINAL CLIENT VERIFIED, absence, S-1). Plates are separate bones but nothing rotates them on a yaw change, so no asset shows a part-turn on a yaw change; a flip inside an undecoded clip is UNRESOLVED (§ 11 item 1). Server cap CURRENT CIMMERIA IMPLEMENTATION |
| walker (multi-legged) | Straegis Titan 79, 1570 | rotate whole pawn; same server cap | As the Fighter. `AimBone` is a name only. The runtime tree is UNRESOLVED (§ 5.1) |
| stationary (extra class) | Straegis Beacon 77, 1568 | UNRESOLVED | No locomotion (ORIGINAL CLIENT VERIFIED, absence). Nothing shows whether the original turned it to face a target. Do not add it to `ROOTED_BODY_SETS` without an owner call; "never rotate" would be RECONSTRUCTED |

These match T03b § 3; this packet adds no new rule.

## 10. Search log (C15)

| ID | Search | Scope (copies) | Result | C15 status |
|---|---|---|---|---|
| S-1 | Export classes `SkelControl*`, `AnimNodeAimOffset`, any turn or rotate node; sequence names with `turn`, `rot`, `flip`, `aim` | `MOB_StraegisBeacon`, `MOB_StraegisFighter`, `MOB_StraegisTitan`, `Straegis` | None found | Confirmed missing from the inspected sources |
| S-2 | Name table, regex `flip|separ|assem|orbit|levit|hover|split|detach|piece|spin|turn` | the same four plus `Cine-Marsh_Straegis`, `KIS-abilities_straegis` | No sequence, node or bone names match except Titan `Leg0xPiece0y` bones and the Fighter and `Straegis` particle-system name `Str-Flame_Pieces` (§ 4.6); none is a motion name | Confirmed missing from the inspected sources |
| S-3 | Export classes `SoundCue`, `SoundNodeWave`; `BodySounds` arrays | the four body packages | None; every `BodySounds` is 0 | Confirmed missing from the inspected sources |
| S-4 | Same regex over `Straegis-VFX.upk` names and emitter `EmitterName` values | `Straegis-VFX` | Emitters `orbit_chunks*`, `smoketrail`, `Smoke*`, `spin_crystal` (in `Str-RangedAuraShell*`) | Found |
| S-5 | `db/resources` for `StraegisFighter`, `StraegisBeacon`, `StraegisTitan`, `Str-Idle`, `Str-FlameMainBody00`, `Str-FlameArm`, `Str-Beaconheart` | repo seeds | Body sets only for 77/78/79/350 and lineup copies; `Str-Beaconheart` in seq 2831 and 2844; no Fighter body particle row | Found (seed rows); Fighter particles confirmed missing |

Bone-track sampling (what each clip does to each plate) was not done. That is the main gap.

## 11. Open items

1. **Plate motion inside the clips (UNRESOLVED).** Sampling the bone tracks of `sBeacon`, `sSkySummon`, `sReTask` (Fighter), `Wakeup_*` (Beacon) and `DTransition` (Titan) would show whether any clip separates and reassembles the parts. Needs a reader that decompresses `AnimSequence` keys (`RemoveTrivialKeys` and others); `tools/upk_parser.py` does not.
2. **Fighter `sCrounchtoStand` tree typo (ORIGINAL CLIENT VERIFIED names).** A fix is a client asset patch; a candidate row for `client-patch-requirements.md` is in the NM-H06a report's Open items (rule Y7), not here.
3. **Embedded Fighter particles (UNRESOLVED).** Who references `Str-Flame_Pieces`, `Str-FlameArm00`, `Str-FlameMainBody00` and `Str-PowerRing00` is not found. A server-side option would be a seed sequence row naming `Str-Idle` or `Str-FlameMainBody00` on a body socket, like the Beacon rows; that is RECONSTRUCTED and needs an owner call.
4. **Fighter Death KD target (UNRESOLVED).** The current reader does not decode its tags.
5. **Beacon rotation rule (UNRESOLVED, owner call)** as T03b open item 7.
6. **Titan runtime tree (UNRESOLVED)** as T03b § 2.15 and NM-D06 U-items.
7. **H05-h2** stays a non-rule; no hit-through-gaps behaviour is proposed.
