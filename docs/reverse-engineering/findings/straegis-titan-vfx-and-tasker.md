# Straegis Titan VFX, the Straegis KIS and the tasker

- **Campaign:** npc-combat-v1-1, packet NX-05 ([work packets](../../analysis/npc-combat-v1-1/work-packets.md))
- **Date:** 2026-11-28
- **Sources:** the user's local client copy at `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC\Packages`: `Character\Straegis-VFX.upk`, `Character\Straegis.upk`, `Character\MOB_StraegisTitan.upk`, `Character\MOB_StraegisFighter.upk`, `KIS-abilities_human.upk`, `KIS-abilities_straegis.upk`, `GLB_Components.upk`, `Cine-Marsh_Straegis.upk`, every `.upk` and `.umap` under CookedPC, and the `SourceCache.en-us` cooked `.pak` files under `..\SGW\Stargate Worlds-QA\Working\SGWGame`; the seeds `db/resources/Texts/Seed/texts.sql` and `db/resources/Entities/Seed/entity_templates.sql`. The client copy is read-only; no client file was copied into the repo.
- **Tools:** `tools/upk_parser.py` (`python -I`) for export listings, and the byte and `zipfile` searches in [Reproduce](#reproduce). Module values come from a scratch decoder that is not committed. No Ghidra, x64dbg or lab use.
- **Related:** [scavdog-combat-assets.md](scavdog-combat-assets.md), [ability-animation-links.md](ability-animation-links.md), [npc-attack-presentation.md](npc-attack-presentation.md), [campaign README](../../analysis/npc-combat-v1-1/README.md)

## Summary

`Straegis-VFX.upk` holds 17 Titan particle systems (`Str-Titan*`, exports 35169-35185). Each one is an editor preview built on a Titan pose (`FloorMesh`). None has a socket or bone location module. The only instance parameter in any of them is `'beamtarget'`, and only `RangedAttack` has it. `CreateTasker` is a 4.6 s one-shot in which energy and crystal shards converge on the effect origin, then a ring, a flash and arcs fire. `DetonateTasker` is a 3.3 s one-shot that draws energy inward, then fires a fixed beam about 4000 UU along local +X with a muzzle flash and a ring at the origin. It has no actor-target parameter. The two Kismet sequences the packet asks about are shared ability presentation sequences. `KIS-abilities_human` `Effect_Source` and `Effect_Target` choose between crouch (`c`) and stand (`s`) animation names and play one particle and one sound on each end. `KIS-abilities_straegis` `KIS-SA_Beam_Source` takes its animation, beam particle and socket from the source's `'Weapon'` slot data, and binds `'beamtarget'` to a dummy emitter at the target's `Center`. "Tasker" exists in the client only as two Titan animation names, two Titan VFX names and three display-name strings (8091 "Straegis Tasker", 8126 and 8127 with empty text). No package, mesh, Kismet, map object or entity template exists for a tasker creature, so a summoned minion stays RECONSTRUCTED and D-NX5's no-minion default is unopposed; its ground-point and area-hit parts are RECONSTRUCTED.

## Evidence classes

The six V1 classes are used as defined in [V1 README § Evidence classifications](../../analysis/npc-combat-reference/README.md#evidence-classifications), with the V1.1 rule that an export read from a package is ORIGINAL CLIENT VERIFIED for content only ([campaign README](../../analysis/npc-combat-v1-1/README.md)).

- **ORIGINAL CLIENT VERIFIED** in this doc covers **export content only**: the values the cooked export stores (property values, module lists, distribution tables, Kismet links, string tables). No one watched these effects on screen for this packet, so no on-screen appearance is ORIGINAL CLIENT VERIFIED. Every statement about what an effect looks like is at most STRONGLY INFERRED.
- **EARLIEST LEGACY DATA** marks the Giza-era seed rows (`texts.sql`, `entity_templates.sql`).
- **STRONGLY INFERRED** marks a reading of verified data (what a timeline looks like, what a naming pairing means).
- **RECONSTRUCTED** marks behaviour we would have to author.
- **UNRESOLVED** marks a question the assets do not answer. Absence is recorded as a finding.
- No row here is CURRENT CIMMERIA IMPLEMENTATION: NX-05 changes no code.

Decoding notes (ORIGINAL CLIENT VERIFIED for the format, from round-trip parsing of these packages): the packages are UE3 version 486, licensee 8 (`Straegis.upk` is licensee 2). In this build a `ByteProperty` tag carries no enum FName, and a `BoolProperty` value is stored as an i32. Particle defaults that apply when a property is absent: `EmitterLoops` 0 means looping, `EmitterDuration` 1.0. A vector `LookupTable` holds two header floats and then one sample of 3 floats for a constant distribution, or 6 floats (max xyz, then min xyz) for a uniform one. `Beam2` `TargetMethod` 4 is Actor.

## 1. Package inventory

| Object | Export | Facts | Class |
|---|---|---|---|
| `Character\Straegis-VFX.upk` | 17 `ParticleSystem` exports `Str-Titan*`, #35169-#35185 | All share `UpdateTime_Delta` 0.0167 and `LODDistances` [0, 2500]. `FloorMesh` is a `StraegisTempPose.*` editor preview mesh. | ORIGINAL CLIENT VERIFIED |
| `Character\Straegis-VFX.upk` | `Str-TitanCreateTasker` #35171, `Str-TitanDetonateTasker` #35177 | The only two "Tasker" names in the VFX package. | ORIGINAL CLIENT VERIFIED |
| `Character\Straegis-VFX.upk` | `Str-Retask` #35158 | 7 emitters, one-shot of about 1.0 s, `FloorMesh` `straegis.Straegis_Crystals`. A Fighter-side effect, not Titan-named. | ORIGINAL CLIENT VERIFIED |
| `Character\MOB_StraegisTitan.upk` | sequences `CreateTasker`, `DentonateTasker_FINAL` | The only "Tasker" names outside the VFX package and the text strings. (`Dentonate` is the shipped spelling.) | ORIGINAL CLIENT VERIFIED |
| `Character\Straegis.upk` | 13,615,177 bytes, licensee 2 | The StraegisFighter build: `Straegis.StraegisFighter`, `Straegis_Animset`, `StraegisFighter_Physics`, `Str-*` particle materials. No "Titan" or "Tasker" string anywhere in the file. | ORIGINAL CLIENT VERIFIED |
| `Character\Straegis.upk` | animation sequences | `sEmitAura`, `sReTask`, `sSkySummon`, `sBeacon`, `sBeamShoot`, `sPBAOEMAttack`, `sMAttack1`, `sDeath`, `sHit`, `sIdle`, `cIdle1`, `sCrouchtoStand`, `sStandtoCrouch`, `BuildupBegin`, `BuildupIdle`. Found by raw string scan; this licensee-2 file's name table misparses in `upk_parser.py`. | ORIGINAL CLIENT VERIFIED |
| `Character\MOB_StraegisFighter.upk` | sequence `sReTask` | Fighter retask animation. | ORIGINAL CLIENT VERIFIED |
| `GLB_Components.upk` | names and imports `BS_MOB_StraegisTitan`, `MOB_StraegisTitan` | The global component set references the Titan body set and package. | ORIGINAL CLIENT VERIFIED |
| `Cine-Marsh_Straegis.upk` | 2,548,823 bytes; `ObjectRedirector` `cine_marsh_straegis` #0, `TextureMovie` `marsh_straegis` #1 | No Titan name. The movie was not played, so its content is unknown. | ORIGINAL CLIENT VERIFIED (exports); content UNRESOLVED |
| `KIS-abilities_human.upk` | `Effect_Source` #2609, `Effect_Target` #2610 | Section 4. | ORIGINAL CLIENT VERIFIED |
| `KIS-abilities_straegis.upk` | `Seq` #6 `KIS-SA_Beam_Source` | Section 5. | ORIGINAL CLIENT VERIFIED |

## Reproduce

Paths are relative to the worktree root. `<CookedPC>` is `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`, and `<SGWGame>` is its parent.

1. Export ids: `python -I tools/upk_parser.py "<CookedPC>\Packages\Character\Straegis-VFX.upk" --exports 40000`. The `ParticleSystem` rows `[35169]` to `[35185]` are the 17 `Str-Titan*` systems.
2. Whole-tree search: `python -I - "<CookedPC>"` with the script below on stdin. It prints exactly two paths, ending `Packages\Character\MOB_StraegisTitan.upk` and `Packages\Character\Straegis-VFX.upk`.

```python
import os, sys
pats = [b"Tasker", "Tasker".encode("utf-16-le")]
for d, _, files in os.walk(sys.argv[1]):
    for f in files:
        if f.lower().endswith((".upk", ".umap")):
            p = os.path.join(d, f)
            with open(p, "rb") as fh:
                if any(x in fh.read() for x in pats):
                    print(p)
```

3. Pak search: `python -I - "<SGWGame>"` with the script below on stdin. It prints exactly `TextStrings.pak ['_8091', '_8126', '_8127']`.

```python
import glob, os, re, sys, zipfile
pat = re.compile(rb"Tasker")
for p in sorted(glob.glob(os.path.join(sys.argv[1], "SourceCache.en-us", "*.pak"))):
    with zipfile.ZipFile(p) as z:
        hits = [n for n in z.namelist() if pat.search(z.read(n))]
    if hits:
        print(os.path.basename(p), hits)
```

Module values (emitter, beam and distribution rows, and the durations and beam targets in sections 2 to 5) were read with a decoder that is not committed. A reader cannot redo them from this doc. The export listing in step 1 confirms object names, classes and export counts only.

## 2. Titan particle systems (`Straegis-VFX.upk`)

Durations are the longest emitter's delay plus duration. "Looping" means every emitter has `EmitterLoops` 0. `Str-TitanTransition` timing is UNRESOLVED (values not decoded).

| Object | Export | Facts | Class |
|---|---|---|---|
| `Str-TitanBase` | #35169 | 5 emitters, all looping. FloorMesh `TitanIdle`. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanCrackingLegs` | #35170 | 2 emitters, looping; `CrystalShard` mesh; `endDust` bursts at 1.0 and 2.5 s. FloorMesh `Titandead`. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanCreateTasker` | #35171 | 11 emitters, all one-shot, about 4.6 s. FloorMesh `TitanIdle`. Section 3. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanDeath` | #35172 | 26 emitters, one-shot, about 12.8 s; 2 beams; meshes `CrystalShard`, `dome00`, `plane00`, `ring03`. FloorMesh `Titandead`. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanDeathGround` | #35173 | 16 emitters, one-shot, about 10.3 s; 4 beams. FloorMesh `Titandead2`. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanDeathHead` | #35174 | 4 emitters, one-shot, about 20.6 s. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanDeathHeart` | #35175 | 19 emitters, one-shot, about 13.3 s; 1 beam. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanDeathLegs` | #35176 | 3 emitters, one-shot, 6.0 s. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanDetonateTasker` | #35177 | 13 emitters, one-shot, about 3.3 s. FloorMesh `TitanDetonate01` at FloorPosition (-174.4, 0, -412.5), FloorRotation yaw -16384. Section 3. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanHeart` | #35178 | 9 emitters, looping. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanHeartD` | #35179 | 12 emitters, looping; 1 beam. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanHit` | #35180 | 7 emitters, one-shot, about 1.0 s; 1 beam. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanIdle` | #35181 | 11 emitters, looping. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanIdleD` | #35182 | 12 emitters, looping; 1 beam. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanMelee` | #35183 | 5 emitters, one-shot, about 1.0 s. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanRangedAttack` | #35184 | 18 emitters, one-shot, about 3.0 s; 6 beams; `Par-ring03` mesh. FloorMesh `TitanRanged2`. Beam sources at (900, 0, -200) and (700, 0, -200). | ORIGINAL CLIENT VERIFIED |
| `Str-TitanRangedAttack` beam target | `ParticleModuleBeamTarget` #21658, `DistributionVectorParticleParameter` #17507 | `TargetMethod` 4 (Actor), `TargetName` `'beamtarget'`; parameter `'beamtarget'` with MaxInput/MaxOutput 8000. The only named instance parameter in the 17 systems. | ORIGINAL CLIENT VERIFIED |
| `Str-TitanTransition` | #35185 | 11 emitters, 1 of them a beam emitter (`ParticleModuleTypeDataBeam2`, with beam source, target and noise modules). Looping state, duration and FloorMesh UNRESOLVED (values not decoded). | ORIGINAL CLIENT VERIFIED (count and modules); values UNRESOLVED |
| all 17 | module lists | No `ParticleModuleLocationBoneSocket` in any emitter, so no system names a socket or bone. Where an effect attaches is decided by whoever spawns it. | ORIGINAL CLIENT VERIFIED |
| `D`-suffixed systems (`HeartD`, `IdleD`) | names | Read as the damaged-state variants of `Heart` and `Idle`, paired with the `Death*` and `CrackingLegs` set. | STRONGLY INFERRED (naming) |

## 3. CreateTasker and DetonateTasker timelines

### 3.1 `Str-TitanCreateTasker` #35171

| Object | Export | Facts | Class |
|---|---|---|---|
| `heart03` | emitter in #35171 | Fireball sprite, 4.5 s. | ORIGINAL CLIENT VERIFIED |
| `orbit_chunks_Dup` | emitter in #35171 | `Par-CrystalShard00` mesh particles spawned on a cylinder of radius 1200, height 25, velocity inward; delay 0.5 s. | ORIGINAL CLIENT VERIFIED |
| `center_energy1_Dup` | emitter in #35171 | 4.1 s at the origin. | ORIGINAL CLIENT VERIFIED |
| `lead`, `follow2_Dup` | emitters in #35171 | `lead` spawns on a sphere of radius 1100 and is pulled inward; `follow2_Dup` trails it. | ORIGINAL CLIENT VERIFIED |
| `energyVortex` | emitter in #35171 | Cylinder of radius 500, pulled inward. | ORIGINAL CLIENT VERIFIED |
| `energyRing_Dup` | emitter in #35171 | `Shockwave02`, delay 3.4 s. | ORIGINAL CLIENT VERIFIED |
| `flash_Dup_Dup`, `electricalBuild_Dup`, `Sparks` | emitters in #35171 | Flash at delay 3.6 s. `electricalBuild_Dup` is a `Beam2` from the origin to a random target within x ±1200, y ±1200, z ±800, delay 3.6 s, 0.2 s. | ORIGINAL CLIENT VERIFIED |
| `darkness_Dup` | emitter in #35171 | 3.3 s. | ORIGINAL CLIENT VERIFIED |
| whole system | #35171 | Energy and crystal shards converge on one point for about 3.4 s, then a ring, a flash and arcs. No projectile, no persistent ground object, no actor target. | STRONGLY INFERRED (visual intent) |

### 3.2 `Str-TitanDetonateTasker` #35177

| Object | Export | Facts | Class |
|---|---|---|---|
| `heart03`, `center_energy1_Dup` | emitters in #35177 | Bursts at 0.6 s, 3.0 s long. | ORIGINAL CLIENT VERIFIED |
| `energyDraw` | emitter in #35177 | `StretchSpark` from a sphere of radius 1800 with `VelocityScale` -3 (drawn inward), from 0.6 s. | ORIGINAL CLIENT VERIFIED |
| `shootingEnergy`, `shootingEnergy_Dup` | emitters in #35177 | Delays 1.2 and 1.3 s. | ORIGINAL CLIENT VERIFIED |
| `muzzleFlash` | emitter in #35177 | `GLB-LaserFlash` material, delay 1.66 s. | ORIGINAL CLIENT VERIFIED |
| `energyRing_Dup`, `flash_Dup_Dup` | emitters in #35177 | `Shockwave02` ring and flash at the origin, delay 1.66 s. | ORIGINAL CLIENT VERIFIED |
| `leader_Dup_Dup` | emitter in #35177 | Bursts of 5 and 8 from 1.6 s. | ORIGINAL CLIENT VERIFIED |
| `darkness_Dup` | emitter in #35177 | 3.3 s. | ORIGINAL CLIENT VERIFIED |
| `electricalBuild_Dup` | beam emitter in #35177 | Source (1200, 0, -125); random target x -2000..-1500, y -500..500, z -200..800; delay 1.66 s, 0.3 s. | ORIGINAL CLIENT VERIFIED |
| `electricalBuild_Dup_Dup` | beam emitter in #35177 | Source the origin; random target x/y ±1200, z -200..1600. | ORIGINAL CLIENT VERIFIED |
| `Beam` | beam emitter in #35177 | Source (1200, 0, -125); fixed target (4000, 0, 0), `LockRadius` 3; delay 1.66 s, 0.3 s. | ORIGINAL CLIENT VERIFIED |
| target parameter | #35177 | No `'beamtarget'` or other instance parameter, so the system cannot aim at an actor. | ORIGINAL CLIENT VERIFIED |
| whole system | #35177 | Energy is drawn in for about 1 s, then at 1.66 s a beam fires about 4000 UU along the effect's local +X with a muzzle flash, while a ring and flash go off at the origin. It reads as a directional discharge, not a burst at a remote target. | STRONGLY INFERRED (visual intent) |
| beam space | #35177 | Whether the fixed beam follows the component's rotation (and so the Titan's facing) or stays in world +X. | UNRESOLVED |
| gameplay area | #35177 | Any area of effect, radius or damage shape. The assets carry none. | UNRESOLVED |

## 4. Shared ability Kismet (`KIS-abilities_human.upk`)

### 4.1 Crouch and stand prefixes

| Object | Export | Facts | Class |
|---|---|---|---|
| PlayBIE comments | #1334 `'crouch'`, #1335 `'stand'` | The two BIE players are labelled crouch and stand. | ORIGINAL CLIENT VERIFIED |
| frame comment | in `Effect_Source` | "*** note the sequence player node remained with the name 'Playback' to avoid breaking things ***" | ORIGINAL CLIENT VERIFIED |
| node names | c players / s players | `c` players use the `SequencePlayerNode` `'cPlayback'`; `s` players use the default `'Playback'`. | ORIGINAL CLIENT VERIFIED |
| prefix meaning | | `c` = crouch, `s` = stand. Both the `c` and `s` actions fire together; the AnimTree plays whichever node and sequence exist on the mesh. | STRONGLY INFERRED |

### 4.2 `Effect_Source` #2609

| Object | Export | Facts | Class |
|---|---|---|---|
| target | #3580 | Everything plays on the source. | ORIGINAL CLIENT VERIFIED |
| delays | | `abilityDelay`, then `pfx1Delay`. | ORIGINAL CLIENT VERIFIED |
| dummy | SpawnEmitter #2017 | Blank emitter at `'Center'` on the source. | ORIGINAL CLIENT VERIFIED |
| pfx1 | SpawnEmitter #2018 | `pfx1` at `pfx1Socket` (default `'Origin'`). | ORIGINAL CLIENT VERIFIED |
| beam bind | SetParticleSysParam #1747 | `'beamtarget'` set to the dummy. | ORIGINAL CLIENT VERIFIED |
| cleanup | SetObject #1704, detach #699 | Clears pfx1 (comment "TTP 7478 temporary fix"); optional detach. | ORIGINAL CLIENT VERIFIED |
| `useAnims` switch | Switch #2115 | Link 1: blended one-shots, `endBlendTime` 0.3, `maskStyle` 1.0, PlayOneShot #1391 (`sAnimOneShot`) and #1392 (`cAnimOneShot`). Link 2: BIE #1334/#1335 with Delay #869 (2.0 s). Link 3: non-blending one-shots #1389/#1390. | ORIGINAL CLIENT VERIFIED |
| sound | #1545 | `sfx1` on the source. | ORIGINAL CLIENT VERIFIED |
| failure | Failed and Interrupt outputs | Spawn `PFX-InterruptTarget` at `'ground'`. | ORIGINAL CLIENT VERIFIED |

### 4.3 `Effect_Target` #2610

| Object | Export | Facts | Class |
|---|---|---|---|
| target | #3586 | Everything plays on the target. Frame comment: "Effects do not need to grab anything from weapons". | ORIGINAL CLIENT VERIFIED |
| pfx1 | SpawnEmitter #2021, #2022 | `pfx1` at `pfx1Socket` (default `'Center'`), a dummy at `pfx1TargetSocket` `'Center'`, lifespan `pfx1LifeSpan`. | ORIGINAL CLIENT VERIFIED |
| pfx2 | SpawnEmitter #2023 | `pfx2` at `pfx2Socket`. | ORIGINAL CLIENT VERIFIED |
| sounds | #1546, #1547 | `sfx1`, `sfx2`. | ORIGINAL CLIENT VERIFIED |
| anim switch | Switch #2116, 2 links | Link 1: one-shots #1393 (`c`) and #1394 (`s`). Link 2: BIE #1338/#1336. | ORIGINAL CLIENT VERIFIED |
| end | EffectRemoved | `pfxEnd` at `'Origin'`. | ORIGINAL CLIENT VERIFIED |
| `turnAndDie` | Interp #1106, BIE #1337, PlayOneShot #1395, FreezeThaw #992 | Turn, `sWalkF`, `'sDeath1'`, freeze. | ORIGINAL CLIENT VERIFIED |
| `persistentEffects` | ApplyDSP #4506 | Applies a DSP effect for the player. | ORIGINAL CLIENT VERIFIED |
| cooked `_2822` | cooked ability-effect pak entry | Fills `Effect_Target` with `Str-AuraChemical` at the target's `Heart` socket and the `sEmitAura` one-shot through link 1. | STRONGLY INFERRED (switch indexing taken as 1-based) |
| var binding | | How the cooked name/value pairs fill these variables by `VarName`, and how the string-set union selects the Switch link. NX-07 owns this. | UNRESOLVED |

## 5. `KIS-SA_Beam_Source` (`KIS-abilities_straegis.upk` Seq #6)

| Object | Export | Facts | Class |
|---|---|---|---|
| slot lookup | ActionEnd #5 → `ComponentSlotData` #0 | `KeyName` `'beamWeapon'` (empty SeqVar #18), `SlotName` `'Weapon'` (#19), target the source (#12). Outputs: Object → beam particle #13, Name → animation #11, Name2 → socket #10. | ORIGINAL CLIENT VERIFIED |
| animation | PlayOneShot #1 | On the source. `AnimationName` = #11 from slot data, no static name; `MaskChooser` and `PlaybackChooser` with `bSearchAnimTree` False; default `'Playback'` node. | ORIGINAL CLIENT VERIFIED |
| target dummy | SpawnEmitter #3 | Blank emitter at the target's `'Center'`. | ORIGINAL CLIENT VERIFIED |
| beam | SpawnEmitter #4 | Slot particle on the source at Name2 socket, 2.0 s lifespan, 1.0 s delay. | ORIGINAL CLIENT VERIFIED |
| beam bind | SetParticleSysParam #2 | `'beamtarget'` set to the target dummy. | ORIGINAL CLIENT VERIFIED |
| pairing with the Titan | #2 and #35184 | `Str-TitanRangedAttack` is the only Titan system with a `'beamtarget'` parameter, so it is the one this sequence can aim. | STRONGLY INFERRED |
| Titan slot data | | Which animation, particle and socket the Titan's `'Weapon'` slot supplies, and so whether a Titan sequence plays at all. Nothing in the Titan or Straegis packages names it. | UNRESOLVED (NX-07) |

## 6. The tasker

| Object | Export | Facts | Class |
|---|---|---|---|
| whole CookedPC byte search | 405 `.upk`, 5083 `.umap` | ASCII and UTF-16 "Tasker" appears only in `MOB_StraegisTitan.upk` (`CreateTasker`, `DentonateTasker_FINAL`) and `Straegis-VFX.upk` (`Str-TitanCreateTasker`, `Str-TitanDetonateTasker`). No mesh, body set, animation set, Kismet or map object is named for a tasker. | ORIGINAL CLIENT VERIFIED |
| cooked paks | `SourceCache.en-us` | "Tasker" appears only in `TextStrings.pak` (ids 8091, 8126, 8127). The Abilities, Effects, Kismet and Missions paks have none. | ORIGINAL CLIENT VERIFIED |
| `texts.sql` 8091 | line 55296 | `DN_Mb_Agnos_Straegis_Tasker_Matter_36-50` = "Straegis Tasker". | EARLIEST LEGACY DATA (matches the cooked string table) |
| `texts.sql` 8126, 8127 | | `DN_Mb_Agnos_Straegis_Tasker_Force_36-50` and `…_Tasker_Matter_Force_36-50`, both with empty text. | EARLIEST LEGACY DATA |
| sibling names | `texts.sql` | Fighter 8090 and 8123-8125, Beacon 8094, Meta 8120 ("Meta Straegis"): the same Agnos 36-50 Matter/Force naming family. | EARLIEST LEGACY DATA |
| `entity_templates.sql` | | No row uses name_id 8091, 8126 or 8127. The Titan is template 79 (line 160, name_id 7135 `DN_Mb_Straegis_Titan_Boss_Anima_40-42`). | EARLIEST LEGACY DATA |
| design reading | | "Straegis Tasker" was a designed Agnos Straegis creature (levels 36-50, three element variants) that never got a cooked package or template. `CreateTasker` (energy converging into a point) reads as the Titan creating one. | STRONGLY INFERRED (naming) |
| minion behaviour | | Spawning, stats, model and AI for a tasker. No asset shows any of it. | RECONSTRUCTED if built |
| `sReTask` and `Str-Retask` | `Straegis.upk`, `MOB_StraegisFighter.upk`, #35158 | A Fighter animation and effect pair, not Titan-linked. Whether "retask" relates to "Tasker". | UNRESOLVED |

## 7. Other Titan links

| Object | Export | Facts | Class |
|---|---|---|---|
| `.umap` files | all 5083 | None names Titan or Tasker. Titan placement is not in any map. | ORIGINAL CLIENT VERIFIED |
| Kismet and NVP references | all packages and paks | Nothing references any `Str-Titan*` system by name. Who spawns them is not in cooked data. | ORIGINAL CLIENT VERIFIED (absence); spawner UNRESOLVED |
| `CookedDataDialogs` | `_556`, `_557`, `_558`, `_561`, `_933`, `_934`, `_938` | `_561` and `_938`: the Titans relay orders to the other Straegis. `_556`: the Straegis "congeal into a massive Titan". | ORIGINAL CLIENT VERIFIED (text) |
| other paks | `CookedDataMissions` `_97`, `_265`; `CookedInteractionSet` `_1138`, `_1140` (DialogSet 167), `_1252` (DialogSet 231); `CookedDataItems` `_2041`; TextStrings 7135 and the A04 `KillATitan` monikers | Titan mentions in mission, interaction and item data. Many other "Titan" hits are "Titanium" items. | ORIGINAL CLIENT VERIFIED (text) |
| lore reading | | The Titan is a command node that relays orders and forms from smaller Straegis. That fits a Titan that creates taskers. | STRONGLY INFERRED |

## 8. Answers to the packet questions

1. **What do the Titan VFX look like, and which plays when?** Seventeen systems: looping idle and heart sets (`Base`, `Idle`, `Heart` and the `D` damaged variants), one-shot `Hit`, `Melee` and `RangedAttack` (about 1-3 s), `Transition` (timing UNRESOLVED), the `CreateTasker` and `DetonateTasker` specials, and five death systems of 6-21 s (section 2). Export content is ORIGINAL CLIENT VERIFIED; appearance is STRONGLY INFERRED; which system plays for which ability is UNRESOLVED, because no Kismet or NVP names them.
2. **Where do they attach?** No system has a socket or bone module, so the spawner decides. The only actor-aimed beam is `RangedAttack`'s `'beamtarget'` (ORIGINAL CLIENT VERIFIED).
3. **Is DetonateTasker an area burst?** The assets show a forward beam about 4000 UU along local +X plus a ring at the origin, not a burst at a remote point (STRONGLY INFERRED). Any gameplay area is UNRESOLVED.
4. **What is CreateTasker?** A 4.6 s converge-then-flash effect with no projectile and no lasting object (ORIGINAL CLIENT VERIFIED content, STRONGLY INFERRED reading).
5. **What do `Effect_Source` and `Effect_Target` do, and what are the `c`/`s` prefixes?** Section 4: one particle, a dummy for beam targets, one or two sounds, and an animation switch on the source or the target; `c` = crouch and `s` = stand (STRONGLY INFERRED from the node comments).
6. **What does `KIS-SA_Beam_Source` do?** Section 5: slot-data-driven animation and beam from the source's `'Weapon'` slot, aimed at the target's `Center` through `'beamtarget'` (ORIGINAL CLIENT VERIFIED). Its pairing with `Str-TitanRangedAttack` is STRONGLY INFERRED. The packet's premise of an AnimTree search does not match the export: `bSearchAnimTree` is False and `AnimationName` comes from the `'Weapon'` slot data, so whether a Titan `D*` sequence (for example `DentonateTasker_FINAL`) plays is UNRESOLVED and owned by NX-07.
7. **Does a tasker minion exist in the client?** No. It is a name only: display strings 8091, 8126 and 8127 and four Titan-side animation and VFX names (ORIGINAL CLIENT VERIFIED absence). No minion exists in the client. D-NX5's no-minion part stands; the ground-point and area-hit parts have no asset support and are RECONSTRUCTED (see [D-NX5 facts for the owner](#d-nx5-facts-for-the-owner)).

### D-NX5 facts for the owner

The D-NX5 default in the campaign README has three parts. This table records what the assets show for each.

| Part of the default | What the assets show | Class |
|---|---|---|
| (a) no minion entity | No package, mesh, body set, animation set or template for a tasker creature (sections 6 and 7). | ORIGINAL CLIENT VERIFIED (absence); supported |
| (b) `CreateTasker` marks a ground point | The effect converges on its own origin for about 3.4 s, then flashes, with no persistent ground object. That is compatible with an effect spawned at a ground point, but the spawner is not in the cooked data, so the point is not shown. | STRONGLY INFERRED; UNRESOLVED |
| (c) `DetonateTasker` is a delayed area hit | The assets show a directional beam from (1200, 0, -125) and an origin ring, with no radius, damage shape or actor target. The area, its radius and its delay are RECONSTRUCTED and have no asset evidence. | RECONSTRUCTED (area); beam space UNRESOLVED |
| (d) display strings | 8091 "Straegis Tasker" is the only named string; 8126 and 8127 are empty. | ORIGINAL CLIENT VERIFIED (strings in `TextStrings.pak`); EARLIEST LEGACY DATA (seed rows) |

## 9. Corrections

- The campaign README's F6/F7 say `CreateTasker` appears only in the Titan package and its VFX. That is **confirmed**. The new fact is that the text table also names a "Straegis Tasker" creature (8091, 8126, 8127) with no package or template. The README is outside NX-05's edit set, so the architect owns that update.
- An earlier reading in this packet's scratch work gave the `DetonateTasker` beam source as (-125, 1200, 1200). That was a misread of the `LookupTable` layout; the decoded source is (1200, 0, -125), and `RangedAttack`'s sources are (900, 0, -200) and (700, 0, -200).
- No existing findings doc described these exports, so no other doc is corrected.

## Open questions

- How the cooked name/value pairs bind to `Effect_Source`/`Effect_Target` variables by `VarName`, and how the string-set union selects a Switch link (NX-07).
- Whether Switch link indices are 1-based as assumed for `_2822`.
- What the Titan's `'Weapon'` slot data supplies to `KIS-SA_Beam_Source`, and so whether a Titan sequence plays there (NX-07).
- Whether `Str-TitanDetonateTasker`'s fixed beam follows the component rotation. Visual confirmation in the lab, with the user's OK, would settle it.
- What spawns any `Str-Titan*` system at run time, given no cooked reference names them.
- The content of the `marsh_straegis` movie in `Cine-Marsh_Straegis.upk`.
- Whether `sReTask` and `Str-Retask` relate to the tasker.
