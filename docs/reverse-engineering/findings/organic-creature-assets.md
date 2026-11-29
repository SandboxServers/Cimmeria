# AMBRat, Carnosaur and Rhinolion combat assets (NR-05)

> **Campaign**: [npc-combat-v2](../../analysis/npc-combat-v2/README.md), packet NR-05
> **Date**: 2026-11-28
> **Sources**: the owner's QA client at `..\SGW\Stargate Worlds-QA\Working`, read-only. Packages under `SGWGame\CookedPC\Packages\Character\` and `SGWGame\CookedPC\Packages\GLB_Components.upk`, cooked data under `SGWGame\SourceCache.en-us\`, audio under `SGWGame\Content\audio\mobs\`. No client file was copied into the repo.
> **Tools**: `upk_info` (`crates/upk`, `--names --imports --exports N --properties N`), a scratch tagged-property decoder for the struct arrays that `upk_info` prints as raw bytes, Python `zipfile` over the cooked `.pak` files ([cooked-data-pipeline.md](../../engine/cooked-data-pipeline.md)), and a whole-tree byte search of `SGWGame\` for `MOB_AMBRat`, `Ambrat_Anim`, `MOB_Carnosaur`, `VFX-Carnosaur`, `VFX-Rattack` and `MOB_Rhinolion`.
> **Reproduce**: counts and export indices, `python -I tools/upk_parser.py "<client>\SGWGame\CookedPC\Packages\Character\MOB_Carnosaur.upk"` (the parser prints only the first 50 names; use `upk_info --names` for the rest). Stance bytes: the `BS_*` export holds, per stance, the AnimSet object reference (export index + 1) followed by tagged `Combat`, `MeleeDistance`, `Weapon` and `PadValue` byte properties; the `Combat` value byte reads `02`, `01`, `00` for Carnosaur stances 0-2. Section 5: open each `SGWGame\SourceCache.en-us\*.pak` with Python `zipfile` and search every entry, case-insensitively, for `carnosaur|ambrat|rhinolion|vfx-carnosaur|mob_rat|bs_mob_rat`. Not reproducible from a repo tool: the AnimSequence tagged-property values in section 2 (length, frames, `Priority`, `RateScale`, `MovementCycleDistance`) and the KismetData slot names in section 4 came from a scratch decoder that is not committed, and the whole-tree byte search used a plain case-insensitive scan of every file under `SGWGame\`. Treat those values as unverified until a repo decoder exists.
> **Model and related**: [scavdog-combat-assets.md](scavdog-combat-assets.md) (NC-05, same method; the cooked 983, 984 and 1433 records), [reference-npc-presentation.md](reference-npc-presentation.md) (BodyStance `Combat` values on the Jaffa), [ability-animation-links.md](ability-animation-links.md) (no ability-keyed animation lookup in the client), [being-eye-heights.md](being-eye-heights.md) (AMBRat mesh bounds).

## Summary

The three creatures differ sharply. The **AMBRat** has no attack animation at all: its AnimSet holds two idles, a run loop and a death with its pose, and its BodyComponent links only the `KD_MOBs.MOB-Death` Kismet hook, with no hit reactions. The **Carnosaur** is the richest: three AnimSets bound to three stances (relaxed, combat, generic), a melee `Attack1`, a second attack `RAttack1`, a hit reaction, and a separate `VFX-Carnosaur.upk` whose particle systems include `VFX-Rattack1` and `VFX-RattackTracer`, so `RAttack1` reads as a ranged attack. The **Rhinolion** has one AnimSet, one attack `Attack1` (2.0 s) and the six `KD_MOBs` hooks, but no hit-reaction sequence.

On all three, `BodyParticles` and `BodySounds` are empty and `MeleeDistance` is 0. No sequence carries an AnimNotify. The client has no audio bank for any of them. No cooked ability, effect or Kismet record names any of them; the only cooked text is display names and a dialog line saying Oranians were "trampled by Rhinolions". So every creature-to-ability pairing below is RECONSTRUCTED. The best fits are 983 Bite for the AMBRat and the Carnosaur melee, and 1433 Mob Strike for the Rhinolion. Nothing seeded fits the Carnosaur's ranged `RAttack1`.

## Evidence classes

Every row carries one of the six classes from the campaign spec: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED and UNRESOLVED.

**ORIGINAL CLIENT VERIFIED (export tables)** is used here as in the campaign README's R5: the fact was read from the cooked package's name, import, export or property tables, from a cooked `.pak` record, or from a directory listing of the client tree, and nothing was seen in game. No row in this doc was confirmed visually in the running client, so no row carries the bare ORIGINAL CLIENT VERIFIED class.

## 1. Package inventory

All packages are Epic 486, licensee 8, engine 3004, uncompressed.

| Package | Size (B) | Names / imports / exports | Class |
|---|---|---|---|
| `Character\MOB_AMBRat.upk` | 279,652 | 232 / 27 / 32 | ORIGINAL CLIENT VERIFIED (export tables) |
| `Character\MOB_Carnosaur.upk` | 1,652,849 | 287 / 35 / 310 | ORIGINAL CLIENT VERIFIED (export tables) |
| `Character\MOB_Rhinolion.upk` | 1,022,508 | 260 / 36 / 173 | ORIGINAL CLIENT VERIFIED (export tables) |
| `Character\VFX-Carnosaur.upk` | 971,729 | 179 / 54 / 965 | ORIGINAL CLIENT VERIFIED (export tables) |
| `Character\KD_MOBs.upk` | 2,470 | the shared `MOB-*` hit and death hooks | ORIGINAL CLIENT VERIFIED (export tables) |

There is no `VFX-AMBRat` or `VFX-Rhinolion` package. `Content\audio\mobs\` holds only `mob_caDroneFlyer` and `mob_scav` (FEV and FSB), so none of the three creatures has a sound bank. **ORIGINAL CLIENT VERIFIED (export tables)** (directory listing).

### Main objects

| Creature | Object | Export | Facts | Class |
|---|---|---|---|---|
| AMBRat | AnimSet `Ambrat_Anim` | 16 | 5 sequences (exports 11-15); `PreviewSkelMeshName = MOB_BattleWalker.BattleWalker_Mesh`, an authoring leftover | ORIGINAL CLIENT VERIFIED (export tables) |
| AMBRat | AnimTree `MOB_AMBRat_AnimTree` | 17 | `StandingBlendBySpeed`, an idle random node and `Playback` (`SGWGame.SGWAnim_SequenceListPlayer`) | ORIGINAL CLIENT VERIFIED (export tables) |
| AMBRat | BodyComponent `MOB_AMBRat_00` | 18 | `BodySetList = [BS_MOB_Rat]`; one CompositeMesh `MOB_AMBRat` (slot `Main`) | ORIGINAL CLIENT VERIFIED (export tables) |
| AMBRat | BodySet `BS_MOB_Rat` | 19 | `AnimationTreeName = MOB_AMBRat.MOB_AMBRat_AnimTree`, `Physics = MOB_AMBrat_Physics` (export 22), `RefSkelMesh = MOB_AMBRat`; one BodyMaterial `Rat00_MI` with slots `Main`, `Loot`, `Abilities` | ORIGINAL CLIENT VERIFIED (export tables) |
| AMBRat | ObjectRedirector `MOB_Rat` | 21 | redirector inside the package | ORIGINAL CLIENT VERIFIED (export tables) |
| AMBRat | SkeletalMeshSocket | 28 | `Loot` on `b_ROOT`, the only socket | ORIGINAL CLIENT VERIFIED (export tables) |
| Carnosaur | AnimSets | 39, 40, 41 | `MOB_Carnosaur_Animset` (7 sequences), `MOB_Carnosaur_CombatAnimset` (8), `MOB_Carnosaur_GenericAnimset` (1); preview mesh `MOB_Carnosaur.MOB_Carnosaur` | ORIGINAL CLIENT VERIFIED (export tables) |
| Carnosaur | AnimTree `MOB_Carnosaur_Animtree` | 42 | `AnimGroups` "Movement"; `BlendBySpeed` (16), `PlaybackChooser` blend list (17), random node (18), loops `Idle1`, `sRunF`, `Idle2`, `sWalkF` (19-22), `Playback` (303) | ORIGINAL CLIENT VERIFIED (export tables) |
| Carnosaur | BodyComponent `BC_MOB_Carnosaur` | 43 | `BodySetList = [BS_MOB_Carnosaur]`; one CompositeMesh `MOB_Carnosaur` (slot `Main`) | ORIGINAL CLIENT VERIFIED (export tables) |
| Carnosaur | BodySet `BS_MOB_Carnosaur` | 44 | three stances (§3); `Physics = MOB_Carnosaur_Physics` (47); BodyMaterial `MB_Carnosaur00_MI` with slots `Main`, `Abilities` | ORIGINAL CLIENT VERIFIED (export tables) |
| Carnosaur | other | 46, 305, 306 | ObjectRedirector `MOB_Carnosaur_BS`; socket `Loot` on `Origin`; StaticMesh `carnosaur_test_delete` | ORIGINAL CLIENT VERIFIED (export tables) |
| Rhinolion | AnimSet `MOB_Rhinolion_Anims` | 27 | 9 sequences (exports 18-26); preview mesh `MOB_Rhinolion.MOB_Rhinolion` | ORIGINAL CLIENT VERIFIED (export tables) |
| Rhinolion | AnimTree `MOB_Rhinolion_AnimTree` | 28 | `BlendBySpeed`, `IdleRandomizer` over `Idle1`-`Idle4` (exports 12, 13, 16, 17), loops `WalkF` (14) and `RunF` (15), `Playback` (165) | ORIGINAL CLIENT VERIFIED (export tables) |
| Rhinolion | BodyComponent `MOB_Rhinolion00` | 29 | `BodySetList = [BS_MOB_Rhinolion00]`; one CompositeMesh `MOB_Rhinolion` with slots `Main` and `Fur` | ORIGINAL CLIENT VERIFIED (export tables) |
| Rhinolion | BodySet `BS_MOB_Rhinolion00` | 30 | one stance (§3); `Physics = MOB_Rhinolion_Physics`; BodyMaterials `MB_Rhinolion00_MI` (slots `Main`, `Loot`, `Abilities`) and `MB_Rhinolion01_MI` (slot `Fur`) | ORIGINAL CLIENT VERIFIED (export tables) |
| Rhinolion | other | — | ObjectRedirectors `BS_MOB_Rhinolion`, `BS_MOB_Rhinolion00_00`, `MOB_Rhinolion00`, `Rhinolion_Anims`; one socket `Loot` on `Origin` (export 167) | ORIGINAL CLIENT VERIFIED (export tables) |

Unlike the ScavDog, none of the three packages carries local `ComponentKismetData` exports; they only import `KD_MOBs` entries.

### References from outside the packages

The whole-tree byte search finds:

- `MOB_AMBRat` and `MOB_Rhinolion` in `GLB_Components.upk`, as imports 7 `MOB_AMBRat.BS_MOB_Rat` and 14 `MOB_Rhinolion.BS_MOB_Rhinolion00`, among 20 imported BodySets. `MOB_Carnosaur` is not there.
- `MOB_Carnosaur` in `VFX-Carnosaur.upk` only, as the import `MOB_Carnosaur.MB_Carnosaur00_MI`.
- `VFX-Carnosaur`, `VFX-Rattack` and `Ambrat_Anim` in their own packages only.

All three facts are **ORIGINAL CLIENT VERIFIED (export tables)**. Which `GLB_Components` BodyComponent uses those two BodySets, and why the Carnosaur's is missing, was not decoded and is **UNRESOLVED**.

## 2. Animation sequences by role

No sequence on any of the three has a non-empty `Notifies` entry. The Carnosaur and Rhinolion name tables have no `Notifies` name at all. The AMBRat `sDeath1` has one `Notifies` entry with `Time = 0`, `Notify = None` and `Comment = None`, an empty slot. **ORIGINAL CLIENT VERIFIED (export tables).**

### AMBRat (`MOB_AMBRat.upk` → `Ambrat_Anim`)

| Role | Export | SequenceName | Length (s) | Frames | Priority | Notes | Class |
|---|---|---|---|---|---|---|---|
| Idle | 12 | `Idle1` | 4.667 | 140 | 2 | | ORIGINAL CLIENT VERIFIED (export tables) |
| Idle | 13 | `Idle2` | 4.533 | 136 | 2 | | ORIGINAL CLIENT VERIFIED (export tables) |
| Move (run) | 14 | `RunF` | 0.300 | 9 | 8 | `MovementCycleDistance = 650`; no walk loop | ORIGINAL CLIENT VERIFIED (export tables) |
| Attack | — | **none** | — | — | — | No attack sequence of any kind | ORIGINAL CLIENT VERIFIED (export tables) |
| Hit reaction | — | **none** | — | — | — | | ORIGINAL CLIENT VERIFIED (export tables) |
| Death | 11 | `sDeath1` | 1.833 | 55 | 100 | the empty `Notifies` entry | ORIGINAL CLIENT VERIFIED (export tables) |
| Death pose | 15 | `sDeath1Pose` | 0.033 | 1 | 100 | | ORIGINAL CLIENT VERIFIED (export tables) |

The rig has `b_jaw`, `b_head` and `b_nose` bones, so a bite could have been authored, but none was cooked. **ORIGINAL CLIENT VERIFIED (export tables).**

### Carnosaur (`MOB_Carnosaur.upk`)

| Role | Export | AnimSet | SequenceName | Length (s) | Frames | Priority | Notes | Class |
|---|---|---|---|---|---|---|---|---|
| Idle (relaxed) | 26 | `Animset` | `Idle1` | 2.667 | 80 | 2 | | ORIGINAL CLIENT VERIFIED (export tables) |
| Idle (relaxed) | 27 | `Animset` | `Idle2` | 3.600 | 108 | 2 | `VFX-Idle2` exists (§4) | ORIGINAL CLIENT VERIFIED (export tables) |
| Move (walk) | 28 | `Animset` | `sWalkF` | 1.233 | 37 | 8 | `MovementCycleDistance = 200` | ORIGINAL CLIENT VERIFIED (export tables) |
| Second attack | 29 | `Animset` | `RAttack1` | 2.000 | 60 | 12 | also in the relaxed set | ORIGINAL CLIENT VERIFIED (export tables) |
| Death | 23 | `Animset` | `sDeath1` | 2.000 | 60 | 100 | | ORIGINAL CLIENT VERIFIED (export tables) |
| Death pose | 24 | `Animset` | `sDeath1Pose` | 0.033 | 1 | 100 | | ORIGINAL CLIENT VERIFIED (export tables) |
| Hit reaction | 25 | `Animset` | `sHit` | 0.733 | 22 | 10 | | ORIGINAL CLIENT VERIFIED (export tables) |
| Combat idle | 34 | `CombatAnimset` | `Idle1` | 1.333 | 40 | | shorter than the relaxed idle | ORIGINAL CLIENT VERIFIED (export tables) |
| Combat idle | 35 | `CombatAnimset` | `Idle2` | 2.000 | 60 | | | ORIGINAL CLIENT VERIFIED (export tables) |
| **Melee attack** | 31 | `CombatAnimset` | `Attack1` | 1.667 | 50 | 12 | `RateScale = 0.9`, so about 1.85 s on screen | ORIGINAL CLIENT VERIFIED (export tables) |
| **Ranged attack** | 36 | `CombatAnimset` | `RAttack1` | 2.000 | 60 | 12 | | ORIGINAL CLIENT VERIFIED (export tables) |
| Move (run) | 37 | `CombatAnimset` | `sRunF` | 0.667 | 20 | 8 | `MovementCycleDistance = 650` | ORIGINAL CLIENT VERIFIED (export tables) |
| Death, death pose, hit | 30, 32, 33 | `CombatAnimset` | `sDeath1`, `sDeath1Pose`, `sHit` | 2.000, 0.033, 0.733 | | | copies of the relaxed set's | ORIGINAL CLIENT VERIFIED (export tables) |
| Transition | 38 | `GenericAnimset` | `sPtoA` | 2.667 | 80 | 8 | `VFX-PtoA` exists (§4) | ORIGINAL CLIENT VERIFIED (export tables) |

- **`sPtoA`** is read as "passive to aggressive", the move from the relaxed to the combat stance. **STRONGLY INFERRED** from the name, its single-entry Generic set and the matching `VFX-PtoA` particle system.
- **`RAttack1`** is read as a ranged attack, from the `R` prefix and the `VFX-Rattack1` plus `VFX-RattackTracer` particle systems; a tracer is a projectile trail. **STRONGLY INFERRED.**
  - The VFX package imports the water materials `GLB-VFX.GLB-waterdrop_MI`, `GLB-waterfountain01_MI` and `GLB-waterfountain02_MI`. That hints at a liquid spit or spray, but which emitter uses which material was not decoded. **UNRESOLVED.**
- **`Attack1`** is the melee attack. The rig has no jaw bone; the head carries six `BONE_Petal_*` bones (`L`, `LL`, `LR`, `R`, `UL`, `UR`), which suggests a petal-like mouth. Whether `Attack1` is a bite, a lunge or a claw is not knowable from the names. **UNRESOLVED.**

### Rhinolion (`MOB_Rhinolion.upk` → `MOB_Rhinolion_Anims`)

| Role | Export | SequenceName | Length (s) | Frames | Priority | Notes | Class |
|---|---|---|---|---|---|---|---|
| Idle | 26 | `Idle1` | 2.000 | 60 | 2 | via `IdleRandomizer` | ORIGINAL CLIENT VERIFIED (export tables) |
| Idle | 18 | `Idle2` | 5.933 | 178 | 2 | via `IdleRandomizer` | ORIGINAL CLIENT VERIFIED (export tables) |
| Idle | 19 | `Idle3` | 2.000 | 60 | 2 | via `IdleRandomizer` | ORIGINAL CLIENT VERIFIED (export tables) |
| Idle | 20 | `Idle4` | 5.367 | 161 | 2 | via `IdleRandomizer` | ORIGINAL CLIENT VERIFIED (export tables) |
| Move (walk) | 22 | `WalkF` | 1.333 | 40 | 8 | `MovementCycleDistance = 200` | ORIGINAL CLIENT VERIFIED (export tables) |
| Move (run) | 21 | `RunF` | 0.667 | 20 | 8 | `MovementCycleDistance = 650` | ORIGINAL CLIENT VERIFIED (export tables) |
| **Attack** | 25 | `Attack1` | 2.000 | 60 | 12 | the only attack | ORIGINAL CLIENT VERIFIED (export tables) |
| Hit reaction | — | **none** | — | — | — | the six hit hooks are linked anyway (§4) | ORIGINAL CLIENT VERIFIED (export tables) |
| Death | 23 | `sDeath1` | 2.833 | 85 | 100 | | ORIGINAL CLIENT VERIFIED (export tables) |
| Death pose | 24 | `sDeath1Pose` | 0.033 | 1 | 100 | | ORIGINAL CLIENT VERIFIED (export tables) |

The rig has `Bip01_Jaw`, `Bip01_Lip` and arm bones (`Bip01_L/R_Hand`, `Finger0`). Whether `Attack1` is a bite, a swipe or a charge is not knowable from the names. **UNRESOLVED.** The cooked dialog 580 ("These Oranians have been trampled to death by Rhinolions", §5) is flavour text, not an animation link.

### The `s` prefix

The ScavDog doc reads the `s` prefix as "played on demand by `SGWAnim_SequenceListPlayer`". These packages break that pattern. The attacks `Attack1` and `RAttack1` carry no prefix, and the Carnosaur's `sWalkF` and `sRunF` movement loops do. So the prefix is not a reliable marker of on-demand sequences; the `Priority` value (12 for attacks, 10 for hits, 100 for death, 8 for movement, 2 for idles) is consistent across all four creatures. **ORIGINAL CLIENT VERIFIED (export tables)** for the values. What the client uses `Priority` for was not traced in `SGW.exe` and is **UNRESOLVED**.

## 3. BodySet stances

`BodyStances` entries are `{AnimationSet, Combat, MeleeDistance, Weapon, PadValue}`, all bytes after the AnimSet reference.

| Creature | Stance | AnimationSet | Combat | MeleeDistance | Weapon | PadValue | Class |
|---|---|---|---|---|---|---|---|
| AMBRat | 0 | `Ambrat_Anim` | 0 | 0 | 0 | 0 | ORIGINAL CLIENT VERIFIED (export tables) |
| Carnosaur | 0 | `MOB_Carnosaur_Animset` | 2 | 0 | 0 | 0 | ORIGINAL CLIENT VERIFIED (export tables) |
| Carnosaur | 1 | `MOB_Carnosaur_CombatAnimset` | 1 | 0 | 0 | 0 | ORIGINAL CLIENT VERIFIED (export tables) |
| Carnosaur | 2 | `MOB_Carnosaur_GenericAnimset` | 0 | 0 | 0 | 0 | ORIGINAL CLIENT VERIFIED (export tables) |
| Rhinolion | 0 | `MOB_Rhinolion_Anims` | 0 | 0 | 0 | 0 | ORIGINAL CLIENT VERIFIED (export tables) |

- The Carnosaur's `Combat = 2` on the relaxed set and `0` on the generic set match the Jaffa `Relaxed` and `Generic` stances in [reference-npc-presentation.md](reference-npc-presentation.md) (the Jaffa's only `Combat = 1` stance is `Hand2Hand`, so `1` on the Carnosaur's combat set has no Jaffa match). Reading 2 as out of combat, 1 as in combat and 0 as shared is **STRONGLY INFERRED** from the AnimSet names. It was not traced in `SGW.exe`.
- The AMBRat and the Rhinolion have one stance with `Combat = 0`, like the ScavDog. They have no combat idle and play the same set in and out of combat. **STRONGLY INFERRED.**
- `MeleeDistance` is 0 on every stance, so no client asset gives these creatures an attack reach. What the client does with 0 is **UNRESOLVED**, as in NC-05.
- **Collision** was not decoded. Each package carries a PhysicsAsset (`MOB_AMBrat_Physics` export 22, `MOB_Carnosaur_Physics` export 47, `MOB_Rhinolion_Physics`); the `RB_BodySetup` box sizes were not read, so nothing here gives a hit radius or a snout position. **UNRESOLVED.**
  Superseded in part by [large-creature-physics-extents.md](large-creature-physics-extents.md) (NR-41e): the Carnosaur and Rhinolion box sizes.

## 4. KismetData, BodyParticles and BodySounds

| Creature | `KismetData` (BodyComponent) | `BodyParticles` | `BodySounds` | `BodySockets` | Class |
|---|---|---|---|---|---|
| AMBRat (`MOB_AMBRat_00`) | **1 entry**: slot `Abilities` → `KD_MOBs.MOB-Death` | empty | empty | empty | ORIGINAL CLIENT VERIFIED (export tables) |
| Carnosaur (`BC_MOB_Carnosaur`) | 6 entries, all slot `Abilities`: `KD_MOBs.MOB-Hit`, `MOB-HitCrit`, `MOB-HitCrit2x`, `MOB-HitGlance`, `MOB-HitMiss`, `MOB-Death` | empty | empty | empty | ORIGINAL CLIENT VERIFIED (export tables) |
| Rhinolion (`MOB_Rhinolion00`) | 6 entries, all slot `Abilities`: same six `KD_MOBs` hooks (import refs -23 to -28) | empty | empty | empty | ORIGINAL CLIENT VERIFIED (export tables) |

- None of the hooks covers an attack. That matches the ScavDog. **ORIGINAL CLIENT VERIFIED (export tables).**
- The AMBRat has no hit hooks, so a hit on it can trigger no `KD_MOBs` hit reaction, and it has no hit sequence to play either. **STRONGLY INFERRED** from the missing entries. What, if anything, the client shows instead was not observed.
- The Rhinolion links the six hit hooks but has no `sHit` sequence. What `MOB-Hit` does on a body without one was not traced and is **UNRESOLVED**.
- The ScavDog doc's `KismetData[4]` had an empty slot; here all six slots are `Abilities`.

### `VFX-Carnosaur.upk`

The package holds six ParticleSystems, a StaticMesh and one thumbnail texture per system. It imports only particle-module classes, the three `GLB-VFX` water materials and `MOB_Carnosaur.MB_Carnosaur00_MI`: no AnimNotify, SoundCue or Kismet class.

| Export | Object | Matching sequence | Class |
|---|---|---|---|
| 952 | ParticleSystem `VFX-Death` | `sDeath1` | ORIGINAL CLIENT VERIFIED (export tables) |
| 953 | ParticleSystem `VFX-Hit` | `sHit` | ORIGINAL CLIENT VERIFIED (export tables) |
| 954 | ParticleSystem `VFX-Idle2` | `Idle2` | ORIGINAL CLIENT VERIFIED (export tables) |
| 955 | ParticleSystem `VFX-PtoA` | `sPtoA` | ORIGINAL CLIENT VERIFIED (export tables) |
| 956 | ParticleSystem `VFX-Rattack1` | `RAttack1` | ORIGINAL CLIENT VERIFIED (export tables) |
| 957 | ParticleSystem `VFX-RattackTracer` | `RAttack1` (projectile trail) | ORIGINAL CLIENT VERIFIED (export tables) for the name; the trail reading is STRONGLY INFERRED |
| 958 | StaticMesh `Carnasaur` (sic) | — | ORIGINAL CLIENT VERIFIED (export tables) |

- There is no particle system for `Attack1`. **ORIGINAL CLIENT VERIFIED (export tables).**
- No cooked file outside the package names `VFX-Carnosaur` or any of its systems, and `BC_MOB_Carnosaur.BodyParticles` is empty. How these effects get spawned is **UNRESOLVED**, the same open question as the ScavDog's `VFX-Attack`.

## 5. Cooked records that name the creatures

A case-insensitive search of every `SourceCache.en-us\*.pak` entry for `carnosaur`, `ambrat`, `rhinolion`, `vfx-carnosaur`, `mob_rat` and `bs_mob_rat` finds only text and dialog records.

| Pak | Entry | Content | Class |
|---|---|---|---|
| `TextStrings.pak` | `_26846` | `Text="Carnosaur"`, `MonikerName="DN_Mb_Carnosaur"`, the template name (name_id 26846) | ORIGINAL CLIENT VERIFIED (export tables) |
| `TextStrings.pak` | `_21662` | "These Oranians have been trampled by Rhinolions." | ORIGINAL CLIENT VERIFIED (export tables) |
| `CookedDataDialogs.pak` | `_580` | "These Oranians have been trampled to death by Rhinolions. Their smashed gear has been smashed to bits." (screen 9049) | ORIGINAL CLIENT VERIFIED (export tables) |
| `CookedInteractionSet.pak` | `_1292`, `_1294` | topic text "These Oranians have been trampled by Rhinolions." on dialog 580 (dialog sets 330 and 174) | ORIGINAL CLIENT VERIFIED (export tables) |

- **No record in `CookedDataAbilities.pak`, `CookedDataEffects.pak`, `CookedDataKismetSetEvent.pak` or `CookedDataKismetSeqEvent.pak` names any of the three creatures (the search at the top of this section covered every `*.pak` in `SourceCache.en-us`).** **ORIGINAL CLIENT VERIFIED (export tables).**
- The AMBRat's display name "Rat" (name_id 7940, [roster-followup.md](../../analysis/npc-combat-reference/roster-followup.md)) does not contain the searched strings; that row is from the roster doc, not re-read here.
- A search of the ability names in `CookedDataAbilities.pak` for creature verbs (bite, claw, trample, gore, maul, pounce, stomp, rake, tail, lunge, rend, horn, swipe, charge) finds no creature ability beyond those already known. "Charge" hits only the C-4 link charges and Charged Blast, which are player abilities. **ORIGINAL CLIENT VERIFIED (export tables).**

## 6. Candidate seeded abilities

### The seeded creature abilities

From `db/resources/Abilities/Seed/abilities.sql` (**EARLIEST LEGACY DATA**, apart from `event_set_id`):

| Ability | Description | Cooldown (s) | Range | Effects | `event_set_id` |
|---|---|---|---|---|---|
| 983 `Bite` | "Melee Attack -125F -15H" | 3 | 0-0, not ranged | `{1092}` | 300 (RECONSTRUCTED, PR #822) |
| 984 `Infected Bite` | "Melee Attack -125F -15H" | 25 | 0-0, not ranged | `{1758,1093}` | NULL |
| 1433 `Mob Strike` | "Melee Attack -125F -15H" | 2 | 0-0, not ranged | `{1717}` | 300 (RECONSTRUCTED, PR #822) |

A name search of the seed for creature verbs finds no other creature attack. `2321 MS020_080829_Roar` is a heal ("Heals 35% of the player"), not an attack. No seeded ranged creature ability exists. **EARLIEST LEGACY DATA.**

### Pairings

The client carries no ability-to-creature link and no ability-keyed animation lookup ([ability-animation-links.md](ability-animation-links.md)), so every pairing is **RECONSTRUCTED**. The rows rank the fit by name, text and timing only.

| Creature | Attack animation | Best candidate | Why | Alternatives | Class of the pairing |
|---|---|---|---|---|---|
| AMBRat | **none** | 983 `Bite` | a rat bites; the rig has a jaw bone, but no bite was cooked. Any ability plays no attack animation on this body | 1433 `Mob Strike` (generic); 984 `Infected Bite` fits a sewer rat by name, but its 25 s cooldown and damage-over-time effect 1758 would be its only attack | RECONSTRUCTED |
| Carnosaur, melee | `Attack1` (1.667 s at rate 0.9) | 983 `Bite` | creature-named melee; the 3 s cooldown is longer than the about 1.85 s animation. The NR-22 plan already names it (set 381) | 1433 `Mob Strike` (2 s cooldown, also longer than the animation) | RECONSTRUCTED |
| Carnosaur, ranged | `RAttack1` (2.0 s) + `VFX-Rattack1` and `VFX-RattackTracer` | **none seeded** | no seeded creature ability is ranged | a new ability would be invention; leave `RAttack1` unused | UNRESOLVED |
| Rhinolion | `Attack1` (2.0 s) | 1433 `Mob Strike` | the generic "strike" fits a trampling horned beast (dialog 580) better than a bite; its 2 s cooldown equals the 2.0 s animation | 983 `Bite` (the rig has a jaw) | RECONSTRUCTED |

The "trampled by Rhinolions" text is narrative. It supports a charging, trampling creature in the world's fiction, but it is not a client link to any ability. **STRONGLY INFERRED** as flavour only.

## 7. The AMBRat's hub-pass role

[hub-pass-uat/README.md](../../analysis/hub-pass-uat/README.md) uses template 74 "Rat" as the hostile mob (`.spawnrandom 74 5 5 <n>`) and as the pet kill target for XP (Straegis pet ability 221 Energy Shock). It has no ability set and idles since NC-30. A passive gallery rat sits at Debug Area spawn 13307.

- **For that role, the client assets need nothing more.** The rat only has to be targeted, take damage and die. It has `sDeath1`, `sDeath1Pose` and the `KD_MOBs.MOB-Death` hook, which are what a death needs. **ORIGINAL CLIENT VERIFIED (export tables)** for the assets; that they cover the role is **STRONGLY INFERRED**.
- **What to expect when NR-14 gives it set 380 and an attack.** The rat will start damaging the hub-pass characters and pets. Its attack shows **no attack animation**, because none exists, and a hit on it shows no hit reaction, because it has no hit sequence and no hit hook. Only the damage numbers and the death will show. **STRONGLY INFERRED** from §2 and §4; not observed in game.
  - The hub-pass rows that spawn rats near level-1 characters, and the pet-XP row, should then say the rat fights back. A grader should not log a missing rat attack animation as a server bug.
  - That note belongs in the hub-pass README with the NR-14 change. It is not in this packet's edit set.
- If NR-14 picks 984 `Infected Bite`, its 25 s cooldown would make the rat attack rarely, which suits a level-1 target but leaves it idle most of the time. That is a design call for NR-10 and NR-14. **RECONSTRUCTED.**

## 8. Answers to the packet questions

| Q | AMBRat | Carnosaur | Rhinolion |
|---|---|---|---|
| 1. Sequences; the attack | `Idle1`, `Idle2`, `RunF`, `sDeath1`, `sDeath1Pose`; **no attack** | relaxed: `Idle1`, `Idle2`, `sWalkF`, `RAttack1`, `sHit`, `sDeath1`, `sDeath1Pose`; combat: `Idle1`, `Idle2`, `Attack1` (melee), `RAttack1` (ranged, STRONGLY INFERRED), `sRunF`, `sHit`, `sDeath1`, `sDeath1Pose`; generic: `sPtoA` | `Idle1`-`Idle4`, `WalkF`, `RunF`, `Attack1` (melee, kind UNRESOLVED), `sDeath1`, `sDeath1Pose`; no hit sequence |
| 2. Stances | one: `Combat` 0, `MeleeDistance` 0 | three: `Combat` 2 (relaxed), 1 (combat), 0 (generic); `MeleeDistance` 0 | one: `Combat` 0, `MeleeDistance` 0 |
| 3. KismetData / particles / sounds | `MOB-Death` only / empty / empty | six `KD_MOBs` hooks / empty (but `VFX-Carnosaur.upk` exists) / empty | six `KD_MOBs` hooks / empty / empty |
| 4. Cooked records naming it | none | `TextStrings _26846` (name only) | dialog 580 and its text and interaction rows (flavour only) |
| 5. Candidate | 983 Bite, RECONSTRUCTED, with no animation | melee 983 Bite, RECONSTRUCTED; ranged none, UNRESOLVED | 1433 Mob Strike, RECONSTRUCTED |
| 6. Hub-pass role | nothing more for a kill target; note "fights back, no attack animation" when NR-14 lands | — | — |

Every client row is **ORIGINAL CLIENT VERIFIED (export tables)** unless the row or its section says otherwise.

## Open questions

- What triggers `VFX-Carnosaur`'s particle systems, given `BodyParticles` is empty and nothing else names them? The ScavDog's `VFX-Attack` has the same question; one trace in `SGW.exe` of how a body finds a `VFX-<creature>` package would answer both.
- What does the client do with `BodyStance.MeleeDistance = 0`, and with a `Priority` value?
- What does `KD_MOBs.MOB-Hit` do on a body with no `sHit` (Rhinolion), and what plays when a sequence the server asks for is missing (AMBRat attack)?
- Does any `GLB_Components` BodyComponent actually use `BS_MOB_Rat` and `BS_MOB_Rhinolion00`, and why is the Carnosaur's BodySet left out?
- Who would play creature sounds? None of the three has an FEV project, so in the 2009 client these creatures were most likely silent apart from shared ability sounds. **STRONGLY INFERRED** from the audio directory.
- What are the `RB_BodySetup` box sizes of the three PhysicsAssets? NC-05 decoded them for the ScavDog only. Answered for the Carnosaur and Rhinolion by NR-41e; the AMBRat stays open.
