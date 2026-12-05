# Lenny, Twilla Tree, drone, BattleWalker and Android combat assets (NR-06)

> **Campaign**: [npc-combat-v2](../../analysis/npc-combat-v2/README.md), packet NR-06
> **Date**: 2026-11-28
> **Sources**: the owner's QA client at `..\SGW\Stargate Worlds-QA\Working`, read-only. Packages under `SGWGame\CookedPC\Packages\Character\`, cooked data under `SGWGame\SourceCache.en-us\`. No client file was copied into the repo.
> **Tools**: `upk_info` (`crates/upk`; `--exports <count>`, `--imports`, `--names`, `--properties <export-index>`), a scratch Python decoder for the tagged struct arrays `upk_info` prints raw (`BodyStances`, `KismetData`, `CompositeMeshes`), and Python `zipfile` over the cooked `.pak` files ([cooked-data-pipeline.md](../../engine/cooked-data-pipeline.md)).
> **Related**: [scavdog-combat-assets.md](scavdog-combat-assets.md) (the model for this doc, and event set 300), [being-eye-heights.md](being-eye-heights.md) (Android and drone mesh bounds), [../../client/audio-voice-inventory.md](../../client/audio-voice-inventory.md) (`mob_caDroneFlyer.fev`), [../../analysis/pets/research/content-inventory.md](../../analysis/pets/research/content-inventory.md) (the Asgard program drones).

## Summary

Seven creature packages were read. Six of them carry their own attack animation: Lenny has one melee and two ranged sequences, the Twilla Tree has one melee and three ranged sequences on each of its two halves, the drone tank has `sFire`, the Goa'uld drone has `Attack1` and `Attack2`, the Ancient drone has `mAttack1` and `RAttack1`, and the BattleWalker has `MAttack`, `RAttack1-3` and a turret `sRAttack1`. The BattleWalker has its own package, `MOB_BattleWalker.upk`.

Three bodies have no attack animation of their own: the Lenny baby (which shares Lenny's AnimTree, so UNRESOLVED whether it plays Lenny's sequences), the Android (below) and the Prisoner retrieval unit's flyer body (`BS_MOB_DroneFlyer`). The flyer's BodyComponent carries a Kismet hook keyed `EnergyShock`, which plays a long-range taser beam from `Barrel`. That key matches cooked event sets 802 (`beamWeapon = EnergyShock`) and 803 (`hitDamage = EnergyShock`). The PRU's seeded ability set 2 is ability 221 Energy Shock, whose seed event set is 802, and its effect 264 has event set 803. This is the only creature in the batch with an unbroken chain from template to ability, event set and body Kismet.

`AN_Android` has no animation sequence of its own. Its package holds only an empty 44-byte `AnimSet` stub. Its one `BodyStance` borrows the human-female `HF_Animation.Relaxed` AnimSet, which is a non-combat stance. That supports gate A1 in substance and refines it: the Android has no animation of its own, but it is not animation-less.

The drone ability family (1174, 1186, 1209, 1216, 3283) is named after drones in the cooked catalogue, but no cooked record ties any of them to a creature body. Nor do they match the Kismet keys of templates 69, 81 or 70.

## Evidence classes

Every row carries one of the six V1 classes: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED and UNRESOLVED.

**This packet did no visual confirmation.** Nothing was loaded in a running client, so, as the NR-06 brief requires, no row here is labelled ORIGINAL CLIENT VERIFIED. Facts read directly from cooked package export tables or cooked `.pak` XML are labelled **STRONGLY INFERRED (cooked file)**. They are byte-level reads of the shipped client, and the campaign README's R5 calls the same kind of read "ORIGINAL CLIENT VERIFIED (export tables)". They should be promoted to ORIGINAL CLIENT VERIFIED once someone confirms them visually (for example, the attack animation plays in the lab). Seed rows in `db/resources/` are EARLIEST LEGACY DATA, meaning present in the original seed commit 4b8dea9f2 (2026-03-02), except where a row says otherwise. The entity template rows 73, 80, 69, 81, 70, 4 and 145 and the ability rows 221, 1209, 1216 and 3283 are in that commit. Event-set links that #822 (commit f153138b5) filled in are RECONSTRUCTED, not legacy: 1174 (set 15) and 1186 (set 300) here. The seed event sets 802 (221), 300 (1209) and 15 (1216) are the earliest data available, not proof of a CME link. Rows that exist only in `entity_templates_debug_area_lineup.sql` are CURRENT CIMMERIA IMPLEMENTATION.

## 1. Templates and package inventory

| Template(s) | Name | BodySet | Components | Seed ability / event set | Class |
|---|---|---|---|---|---|
| 73; 1556 | Lenny | `MOB_Lenny.BS_MOB_Lenny` | `MOB_Lenny00` | no ability set; event set 570 on template 73, NULL on lineup 1556 | EARLIEST LEGACY DATA (73); CURRENT CIMMERIA IMPLEMENTATION (1556) |
| 1557 | Lenny baby | `MOB_Lenny.BS_MOB_LennyBaby` | `MOB_LennyBaby00` | none (D-NR3 keeps it NULL) | CURRENT CIMMERIA IMPLEMENTATION |
| 80; 1561 | Twilla Tree | `MOB_TwillaTree.BS_MOB_TwillaTree` | `BC_MOB_TwillaTreeBottom`, `BC_MOB_TwillaTreeTop` | no ability set; event set 570 on template 80, NULL on lineup 1561 | EARLIEST LEGACY DATA (80) |
| 4, 145; 1564 | Prisoner retrieval unit | `MOB_CA_DroneTank.BS_MOB_DroneFlyer` | `MOB_DroneFlyer00` | templates 4, 145: ability set 2 = {221}, template event set 570; lineup 1564: ability set NULL, event set NULL | EARLIEST LEGACY DATA |
| 1563 | Drone tank | `MOB_CA_DroneTank.BS_MOB_DroneTank` | `MOB_DroneTank00`, `MOB_DroneTreads00` | none | CURRENT CIMMERIA IMPLEMENTATION |
| 69; 1565 | Malfunctioning Drone | `MOB_Goauld_Drone.MOB_Goauld_Drone` | `MOB_Goauld_Drone00` | ability set 373 on template 69 (pinned by NM-E24 `npc_seed_pins_debug_area_drone_templates_69_and_1396`) and on lineup 1565 (seeded in entity_templates_debug_area_lineup.sql, not pinned); V2-seeded, the pre-V2 state had no set; event set 570 on template 69, NULL on lineup 1565 | EARLIEST LEGACY DATA (69) |
| 81; 1566 | Ancient Drone | `MOB_AncientDrone.MOB_AncientDrone_BS` | `MOB_AncientDrone_BC` | no ability set; event set 570 on template 81, NULL on lineup 1566 | EARLIEST LEGACY DATA (81) |
| 70; 1569 | BattleWalker | `MOB_BattleWalker.BS_MOB_BattleWalker` | `MOB_BattleWalker00` | ability set 375 on template 70 (pinned by NM-E24 `npc_seed_pins_templates_70_and_71_ability_sets`) and on lineup 1569 (seeded in entity_templates_debug_area_lineup.sql, not pinned); V2-seeded, the pre-V2 state had no set; event set 570 on template 70, NULL on lineup 1569 | EARLIEST LEGACY DATA (70) |
| 1562 | Android | `MOB_AN_Android.BS_AN_Android` | `MOB_Android00` | none (D-NR9: holds fire) | CURRENT CIMMERIA IMPLEMENTATION |

Template 570 is "Players default event set": only music-engage and `Death` Kismet, no attack content (cooked `CookedDataKismetSetEvent.pak` `_570`). STRONGLY INFERRED (cooked file).

| Package | Bytes | AnimSets | Other combat-relevant exports | Class |
|---|---|---|---|---|
| `MOB_Lenny.upk` | 1,914,741 | `Lenny_AnimSet` (70), `lenny_test2` (71), `LennyBabyAnim` (72), `Test_Lenny_Animset` (73) | AnimTree `MOB_Lenny_AnimTree` (74); BodyComponents 75, 76; BodySets 77, 78; meshes `Lenny` (343), `LennyBaby` (344) | STRONGLY INFERRED (cooked file) |
| `MOB_TwillaTree.upk` | 2,704,312 | `MOB_TwillaTree_Animset_Bottom` (38), `MOB_TwillaTree_Animset_Top` (39) | AnimTrees 40, 41; BodyComponents 42, 43; BodySet 44 | STRONGLY INFERRED (cooked file) |
| `MOB_CA_DroneTank.upk` | 1,741,123 | `Flyer_Animset` (40), `Tank_Animset` (41) | AnimTrees 42, 43; BodyComponents 44-46; BodySets 47, 48; 7 local `ComponentKismetData` (49-55); 4 `AnimNotify_SGWSound` (24-27); meshes `CADRoneFlyer` (260), `CADroneTank` (261), `CADroneTank_Treads` (263) | STRONGLY INFERRED (cooked file) |
| `MOB_Goauld_Drone.upk` | 658,693 | `Combat` (40), `Generic` (41), `Relaxed` (42) | AnimTree 43; BodyComponent 44; BodySet 45; 3 local `ComponentKismetData` (46-48); redirectors `MOB_GoauldDrone_Agressive` (53), `MOB_GoauldDrone_Passive` (55) | STRONGLY INFERRED (cooked file) |
| `MOB_AncientDrone.upk` | 1,607,745 | `AncientDrone_Anim` (32) | AnimTree 33 (with `SGWAnim_MaskChooser` 130, no `SGWAnim_SequenceListPlayer`); BodyComponent 34; BodySet 35 | STRONGLY INFERRED (cooked file) |
| `MOB_BattleWalker.upk` | 1,341,766 | `BattleWalker_Anim` (50), `BattleWalker_Generic_Anim` (51), `BattleWalker_Turret_Anim` (52) | AnimTree 53; BodyComponent 54; BodySet 55; no local `ComponentKismetData` | STRONGLY INFERRED (cooked file) |
| `MOB_AN_Android.upk` | 1,587,842 | export 0, `AnimSet`, 44 bytes, no sequences | BodyComponent `MOB_Android00` (1); BodySet `BS_AN_Android` (2); mesh `AN_Android` (237); no AnimTree | STRONGLY INFERRED (cooked file) |

The VFX packages next to them hold these particle systems:

| Package | ParticleSystems | Class |
|---|---|---|
| `VFX-AgnosDrone.upk` | `MOB-DroneHoverDistortion`, `MOB-DroneMuzzleFlash`, `MOB-DroneZap`, `MOB-LightToolActivate`, `MOB-LightToolactive00/01`, `MOB-LightToolattack00`, `MOB-LightToolIdle00/01` | STRONGLY INFERRED (cooked file) |
| `VFX-Battlewalker.upk` | `MOB-BattleWalkerBrainBurst`, `MOB-BattleWalkerDeath01`, `MOB-BattleWalkerFlameThrower`, `MOB-BattleWalkerHit00`, `MOB-BattleWalkerLargeBlast`, `MOB-BattleWalkerMuzzleFlash`, `MOB-BattleWalkerScanLaser`, `MOB-HitGround` | STRONGLY INFERRED (cooked file) |
| `VFX-GaouldDrone.upk` | `Mob-DroneShield` | STRONGLY INFERRED (cooked file) |

No cooked `.pak` record names any of these three VFX packages or `CA_Drones-VFX`, and no VFX package imports an AnimNotify, SoundCue or Kismet class. How `VFX-Battlewalker` and `VFX-AgnosDrone` effects are spawned is **UNRESOLVED**.

## 2. Animation sequences by role

All lengths are `SequenceLength` in seconds; frames are `NumFrames`. Every row is **STRONGLY INFERRED (cooked file)**. The role column reads the sequence name; which ability plays which sequence is not stated by any client asset (see §5).

### Lenny (`Lenny_AnimSet`, the stance AnimSet of `BS_MOB_Lenny`)

| Role | Export | SequenceName | Length | Frames |
|---|---|---|---|---|
| Idle | 44 | `sIdle1` | 4.033 | 121 |
| Walk / run | 50 / 49 | `sWalk` / `sRun` | 1.333 / 1.333 | 40 / 40 |
| **Melee attack** | 45 | `sMAttack1` | 0.867 | 26 |
| **Ranged attack** | 38 | `sRAttack1` | 2.200 | 66 |
| **Ranged attack** | 43 | `sRAttack2` | 3.467 | 104 |
| Cover | 39 / 42 / 46 | `sCoverBegin` / `sCoverIdle` / `sCoverEnd` | 1.367 / 0.067 / 0.667 | 41 / 2 / 20 |
| Spawn | 47 | `sSpawn` | 1.867 | 56 |
| Hit | 40 | `sHit` | 1.567 | 47 |
| Death / pose | 48 / 41 | `sDeath1` / `sDeath1Pose` | 1.733 / 0.033 | 52 / 1 |

The work AnimSet `lenny_test2` (export 71) carries `Lenny_RangeFart_FINAL`, the same length as `sRAttack1`, and `S_BabyAttack`, the same length as `sRAttack2` (3.467 s). STRONGLY INFERRED: `sRAttack1` is a "fart" ranged attack and `sRAttack2` is the attack that spawns or throws a baby. **Lenny baby:** `BS_MOB_LennyBaby` has **no `BodyStances`** property at all, and its only AnimSet, `LennyBabyAnim` (72), holds one sequence, `LennyBabyRun` (export 59, 1.367 s). The baby has no attack, hit or death sequence. Its BodySet names the same AnimTree as Lenny (`MOB_Lenny.MOB_Lenny_AnimTree`, export 78 vs 77), so it may still play `Lenny_AnimSet` sequences: UNRESOLVED.

### Twilla Tree (`MOB_TwillaTree_Animset_Bottom`, exports 22-29; `MOB_TwillaTree_Animset_Top`, exports 30-37)

| Role | SequenceName | Length (bottom) | Notes |
|---|---|---|---|
| Idle | `sIdle1` | — | both halves |
| **Melee attack** | `sMAttack1` | 1.433 | both halves |
| **Ranged attack** | `sRAttack1` | 3.367 | both halves |
| **Ranged attack** | `sRAttack2` | 1.367 | both halves |
| **Ranged attack** | `sRAttack3` | 2.800 | both halves |
| Hit | `sHit` | — | both halves |
| Death / pose | `sDeath1` / `sDeath1Pose` | — | both halves |

There is no walk or run sequence. The tree is stationary. STRONGLY INFERRED (cooked file).

### Prisoner retrieval unit and drone tank (`MOB_CA_DroneTank`)

| AnimSet | Role | Export | SequenceName | Length |
|---|---|---|---|---|
| `Flyer_Animset` | Idle / move | 32 / 33 | `sIdle1` / `sRun` | — |
| `Flyer_Animset` | Hit | 31 | `sHit` | — |
| `Flyer_Animset` | Death / pose | 29, 30 / 28 | `sDeath1` (2.167), `sDeath2` / `sDeath1Pose` | — |
| `Flyer_Animset` | **Attack** | — | **none** | — |
| `Tank_Animset` | Idle / walk / run | 35 / 37 / 36 | `sIdle1` / `sWalk` / `sRun` | — |
| `Tank_Animset` | **Attack** | 34 | `sFire` | 2.400 |
| `Tank_Animset` | Hit / death | 38 / 39 | `sHitC` / `sDeath` | — |

The flyer sequences `sDeath1`, `sDeath2`, `sHit` and `sIdle1` each carry an `AnimNotify_SGWSound` (exports 24-27) with `SoundEventName` = `mob_caDroneFlyer/s/death1`, `/s/death2`, `/s/hit` and `/s/idle`. These are the only animation notifies in the batch. The only other literal `mob_caDroneFlyer` path found is the Goa'uld drone's death hook (section 3). STRONGLY INFERRED (cooked file). This refines [audio-voice-inventory.md](../../client/audio-voice-inventory.md): the bank's death, hit and idle events are notify-driven from the flyer AnimSet. No notify names `hover` or `hitch`.

### Malfunctioning Drone, template 69 (`MOB_Goauld_Drone`)

| AnimSet | Role | Export | SequenceName | Length |
|---|---|---|---|---|
| `Combat` | Idle / run | 23 / 27 | `Idle1` / `run` | 2.000 / 2.000 |
| `Combat` | **Attack** | 25 | `Attack1` | 0.800 |
| `Combat` | **Attack** | 26 | `Attack2` | 1.167 |
| `Combat` | Passive to aggressive | 28 | `PtoA` | 2.333 |
| `Combat` | Hit | 24 | `Hit` | 1.333 |
| `Combat` | Death / poses | 29, 30 / 31, 32 | `sDeath1`, `sDeath2` / poses | 2.333 |
| `Generic` | Death / poses | 33-36 | `sDeath1`, `sDeath2` and poses | 2.333 |
| `Relaxed` | Idle / hit / transition | 37 / 38 / 39 | `Idle1` / `Hit` / `PtoA` | 2.0 / 1.0 / 2.333 |

### Ancient Drone, template 81 (`AncientDrone_Anim`)

| Role | Export | SequenceName | Length | Frames |
|---|---|---|---|---|
| Idle | 29 | `Idle1` | 1.700 | 51 |
| Alt idle | 19 / 24 / 20 | `Idle2_begin` / `Idle2_Idle` / `Idle2_End` | 0.333 / 2.300 / 0.200 | 10 / 69 / 6 |
| Walk / run | 30 / 31 | `Walk` / `run` | 0.033 | 1 (static poses) |
| Spawn | 21 | `Spawn` | 1.167 | 35 |
| **Melee attack** | 22 | `mAttack1` | 2.133 | 64 |
| **Ranged attack** | 23 | `RAttack1` | 2.167 | 65 |
| Hit | 28 / 25 | `Hit` / `Hit2` | 0.200 / 0.733 | 6 / 22 |
| Death | 26 / 27 | `Death1` / `Death2` | 2.467 / 3.433 | 74 / 103 |

None of these sequences has the `s` prefix, and the AnimTree has no `SGWAnim_SequenceListPlayer` (§1). How the client plays the attack sequences on this body is **UNRESOLVED**.

### BattleWalker, template 70 (`MOB_BattleWalker`)

| AnimSet | Role | Export | SequenceName | Length | Frames |
|---|---|---|---|---|---|
| `BattleWalker_Anim` | Idle | 30-34 | `Idle1`-`Idle5` | 1.03-5.37 | 31-161 |
| `BattleWalker_Anim` | Walk / run | 43 / 39 | `sWalk` / `sRun` | 1.267 / 0.800 | 38 / 24 |
| `BattleWalker_Anim` | **Melee attack** | 36 | `MAttack` | 1.100 | 33 |
| `BattleWalker_Anim` | **Ranged attack** | 41 | `RAttack1` | 2.100 | 63 |
| `BattleWalker_Anim` | **Ranged attack** | 42 | `RAttack2` | 2.933 | 88 |
| `BattleWalker_Anim` | **Ranged attack** | 35 | `RAttack3` | 3.000 | 90 |
| `BattleWalker_Anim` | Hit | 37 | `cHit` | 0.833 | 25 |
| `BattleWalker_Anim` | Death / pose | 40 / 38 | `sDeath1` / `sDeath1Pose` | 4.733 / 0.033 | 142 / 1 |
| `BattleWalker_Generic_Anim` | Walker to turret, turret to walker | 44 / 45 | `sRtoT` / `sTtoR` | 3.100 / 3.600 | 93 / 108 |
| `BattleWalker_Turret_Anim` | **Turret attack** | 46 | `sRAttack1` | 3.167 | 95 |
| `BattleWalker_Turret_Anim` | Hit / death / pose | 47 / 48 / 49 | `sHit` / `sDeath1` / `sDeath1Pose` | 0.3 / 1.5 / 0.033 | 9 / 45 / 1 |

STRONGLY INFERRED from the names: the BattleWalker has a walking mode and a deployed turret mode, switched by `sRtoT` and `sTtoR`. Only `BattleWalker_Anim` is in `BodyStances` (§4), so whether the server or client ever selects the turret AnimSet is **UNRESOLVED**.

### Android, template 1562 (`MOB_AN_Android`)

No AnimSequence export exists. The one `BodyStances` entry points at import 0, `HF_Animation.Relaxed`. That is the human-female package (`HF_Animation.upk`, 14,910,161 B), whose AnimSets are `Generic`, `Hand2Hand`, `Knife`, `OneHanded`, `Relaxed`, `StaffMelee`, `StaffRanged`, `StaffShared` and `TwoHanded`. The Android's mesh has humanoid weapon sockets (`1HActive`, `2HActive`, `StaffActive` on `Bip01_R_Hand`). STRONGLY INFERRED (cooked file). Whether the Android plays human combat animations when it fights (the `HF_Animation` combat sets are not in its stance list) is **UNRESOLVED**.

## 3. Kismet hooks, BodyParticles and BodySounds

`BodyParticles` and `BodySounds` are empty on every BodyComponent in the batch (`MOB_Lenny00`, `MOB_LennyBaby00`, both Twilla components, all three `MOB_CA_DroneTank` components, `MOB_AncientDrone_BC`, `MOB_BattleWalker00`, `MOB_Android00`). STRONGLY INFERRED (cooked file). `MOB_Goauld_Drone00` could not be decoded past its `ActiveChildIndex` property, so its `KismetData`, `BodyParticles` and `BodySounds` are **UNRESOLVED**.

| Body | `KismetData` | Class |
|---|---|---|
| `MOB_Lenny00` | the six generic `KD_MOBs` imports: `MOB-Hit`, `MOB-HitCrit`, `MOB-HitCrit2x`, `MOB-HitGlance`, `MOB-HitMiss`, `MOB-Death` | STRONGLY INFERRED (cooked file) |
| `MOB_LennyBaby00` | empty | STRONGLY INFERRED (cooked file) |
| `BC_MOB_TwillaTreeBottom`, `BC_MOB_TwillaTreeTop` | the six `KD_MOBs` imports, on each half | STRONGLY INFERRED (cooked file) |
| `MOB_BattleWalker00` | the six `KD_MOBs` imports | STRONGLY INFERRED (cooked file) |
| `MOB_DroneFlyer00` | seven local exports (table below) | STRONGLY INFERRED (cooked file) |
| `MOB_DroneTank00`, `MOB_DroneTreads00`, `MOB_AncientDrone_BC`, `MOB_Android00` | empty | STRONGLY INFERRED (cooked file) |

None of the `KD_MOBs` hooks covers an attack (see [scavdog-combat-assets.md](scavdog-combat-assets.md) §3).

**Local Kismet exports.** `SequenceEvent` 2 is the attack hook; 7-10 are hit, crit, crit2x and glance; 15 is death.

| Export | Name | SequenceEvent / KeyName | Object / sound / socket | Class |
|---|---|---|---|---|
| `MOB_CA_DroneTank` 50 | `Mul_CA-DroneFlyerEnergyShock` | 2 / `EnergyShock` | `CA_Drones-VFX.CA-TazzerLongRange`; `zat_elec_1a/atk/sing`; socket `Barrel`; float 1.8 | STRONGLY INFERRED (cooked file) |
| `MOB_CA_DroneTank` 51 | `Mul_CA-DroneFlyerStatsisBeam` | 2 / `Stasis` | `VFX-Weapons.Mob.WFX-StasisBeam`; `zat_elec_1a/atk/sing`; socket `Barrel`; float 1.8 | STRONGLY INFERRED (cooked file) |
| `MOB_CA_DroneTank` 52-55 | `Mul_CA-Hit_EnergyShock`, `-HitCrit_`, `-HitCrit2x_`, `-HitGlances_` | 7 / 8 / 9 / 10, all `EnergyShock` | `VFX-Weapons.Explosions.WFX-ExploElectricSmall`; `zat_elec_1a/atk/hit`, `/hitcrit`, `/hitglance` | STRONGLY INFERRED (cooked file) |
| `MOB_CA_DroneTank` 49 | `Mul_CA-DroneFlyerDeath` | 15 / `Death` | `CA_Drones-VFX.CA-FlyerDeath00`; name `Body` | STRONGLY INFERRED (cooked file) |
| `MOB_Goauld_Drone` 48 | `MOB_Goauld_Drone_Sing_Plasma` | 2 / `singBeam` | `VFX-Weapons.Goauld.WFX-PlasmaBeam`; `ribbon_plasma_1a/atk/sing`; anim `Attack2`; socket `Muzzle`; float 0.38 | STRONGLY INFERRED (cooked file) |
| `MOB_Goauld_Drone` 47 | `MOB_Goauld_Drone_BurstASR_Plasma` | 2 / `singBeamContinued` | `VFX-Weapons.Goauld.WFX-PlasmaBeamContinue`; `ribbon_plasma_1a/atk/burstASR`; anim `Attack2`; socket `Muzzle`; float 0.38 | STRONGLY INFERRED (cooked file) |
| `MOB_Goauld_Drone` 46 | `Death_MOB_Goauld_Drone` | 15 / `Death` | `VFX-Weapons.SGC.WFX-TurretDeathT1`; `mob_caDroneFlyer/s/death1`; name `c_Neck1` | STRONGLY INFERRED (cooked file) |

Two things are worth noting. The Goa'uld drone's attack hooks name the `Attack2` sequence explicitly, which is the closest any asset in the batch comes to tying an attack to an animation. Its death hook also borrows the CA drone flyer's death sound. `Barrel` is not a socket on `CADRoneFlyer`, whose 14 sockets (264-277) are `Priority`, `Buff`, `Top`, `Center`, `Miss`, `BeingName`, `DeBuff`, `ground`, `Text`, `LHigh`, `Loot`, `RHigh`, `LLow` and `RLow`. Whether `Barrel` resolves to a bone is **UNRESOLVED**.

**Matching cooked event sets** (`CookedDataKismetSetEvent.pak`). A whole-pak search for `beamWeapon` or `hitDamage` values equal to these keys finds:

| Key | Event sets | Seed name | Class |
|---|---|---|---|
| `EnergyShock` | 802 (`KIS-SA_Beam_Source` EventID 1001, `beamWeapon = EnergyShock`, plus `KIS-SA_Effect_Source`); 803 (`KIS-SA_Beam_Source` 2004 and four `KIS-SA_Sing_Target` 2002/2003/2005/2006 with `hitDamage = EnergyShock`) | 802 "Energy shock ability source"; 803 "Energy shock effect target" | STRONGLY INFERRED (cooked file); names EARLIEST LEGACY DATA |
| `Stasis` | 723 (`KIS-SA_Beam_Source`, `beamWeapon = Stasis`) | "Stasis ability source" | STRONGLY INFERRED (cooked file) |
| `singBeamContinued` | 1055 and 1072 (`beamWeapon = singBeamContinued`, `muzzleFlash2 = VFX-Weapons.Goauld.WFX-DisruptionStream`, `streamBeam = true`) | 1055 "Disruption stream ability (beam) source"; 1072 "Dsruption stream (beam) ability target" | STRONGLY INFERRED (cooked file) |
| `singBeam` | none as an exact value | — | STRONGLY INFERRED (cooked file) |

No seeded ability uses event sets 723, 1055 or 1072.

## 4. Stance, sockets and collision

| BodySet | `BodyStances` (AnimationSet, Combat, MeleeDistance, Weapon) | Sockets | Class |
|---|---|---|---|
| `BS_MOB_Lenny` | (`Lenny_AnimSet`, 0, 0, 0) | `Loot` x2 | STRONGLY INFERRED (cooked file) |
| `BS_MOB_LennyBaby` | **no `BodyStances` property** | (shared mesh socket list) | STRONGLY INFERRED (cooked file) |
| `BS_MOB_TwillaTree` | (`MOB_TwillaTree_Animset_Bottom`, 0, 0, 0); the top half's `BodySockets` entry `TopSocket` carries its own stance (`MOB_TwillaTree_Animset_Top`, 0, 0, 0) | `TopSocket`, `Aim` x2, `Loot` | STRONGLY INFERRED (cooked file) |
| `BS_MOB_DroneFlyer` | (`Flyer_Animset`, 0, 0, 0) | 14 (§3) | STRONGLY INFERRED (cooked file) |
| `BS_MOB_DroneTank` | (`Tank_Animset`, 0, 0, 0) | — | STRONGLY INFERRED (cooked file) |
| `MOB_Goauld_Drone` | three: (`Relaxed`, 2, 0, 0), (`Combat`, 1, 0, 0), (`Generic`, 0, 0, 0) | `Muzzle` | STRONGLY INFERRED (cooked file) |
| `MOB_AncientDrone_BS` | **no `BodyStances` property** | `Loot` | STRONGLY INFERRED (cooked file) |
| `BS_MOB_BattleWalker` | (`BattleWalker_Anim`, 0, 0, 0) | `Loot` | STRONGLY INFERRED (cooked file) |
| `BS_AN_Android` | (`HF_Animation.Relaxed`, 0, 0, 0) | 15 humanoid sockets incl. `1HActive`, `2HActive`, `StaffActive` | STRONGLY INFERRED (cooked file) |

The Goa'uld drone is the only body with more than one stance, and it is the only one whose `Combat` byte is not 0. Every `MeleeDistance` is 0, as on the ScavDog. What the client does with `Combat` and `MeleeDistance`, and how it chooses an AnimSet for the two bodies with no stance (Lenny baby, Ancient Drone), is **UNRESOLVED**. Collision boxes were not decoded in this packet.

## 5. Abilities in cooked data

From `CookedDataAbilities.pak` and `CookedDataEffects.pak`. Every cooked ability has `MinRange="0" MaxRange="0"`, and the cooked record has no event-set or creature field.

| Ability | Cooked fields | Effect | Seed event set (ability / effect) | Class |
|---|---|---|---|---|
| 221 `Energy Shock` | ranged, cd 2, `Flags=0`, "80F 16H" | 264 `Energy Blast Damage` | 802 / 803 (`script_name = RangedEnergyDamage`) | STRONGLY INFERRED (cooked file); seed EARLIEST LEGACY DATA |
| 1174 `Drone Shot` | ranged, cd 1, `Flags=21`, `Threat_Level_id=1`, "General Drone Shot -20H -175F", 3 monikers | 1336 `Drone Shot Damage` (uses ability velocity) | 15 / NULL | STRONGLY INFERRED (cooked file) for the cooked fields; seed event set RECONSTRUCTED (#822, f153138b5) |
| 1186 `Drone Strike` | melee, cd 1.5, `Flags=21`, "Melee Attack -125F -15H" | 1350 `Strike Damage` | 300 / 301 | STRONGLY INFERRED (cooked file) for the cooked fields; seed event set RECONSTRUCTED (#822, f153138b5) |
| 1209 `Drone Melee AA` | melee, cd 1.5, `Flags=21`, "-100F -10H" | 1378 | 300 / 1268 | STRONGLY INFERRED (cooked file) for the cooked fields; seed EARLIEST LEGACY DATA |
| 1216 `Drone Ranged AA` | ranged, cd 1.5, `Flags=21`, "-100F -10H" (effect says -150F -15H) | 1381 | 15 / 289 | STRONGLY INFERRED (cooked file) for the cooked fields; seed EARLIEST LEGACY DATA |
| 3283 `MS021_081010_DroneShot` | ranged, cd 0, `Flags=1557`, "Single Shot Ability template." | 4888 `Single Shot Damage` | NULL / — | STRONGLY INFERRED (cooked file) for the cooked fields; seed EARLIEST LEGACY DATA |

A case-insensitive search of `CookedDataAbilities.pak`, `CookedDataEffects.pak`, `CookedDataKismetSetEvent.pak`, `CookedDataKismetSeqEvent.pak` and `CookedDataItems.pak` for `lenny`, `twilla`, `battlewalker`, `MOB_Lenny`, `MOB_CA_Drone`, `VFX-Battlewalker`, `VFX-AgnosDrone`, `VFX-GaouldDrone` and `CA_Drones-VFX` finds nothing, so no cooked ability, effect or Kismet record names Lenny, the Twilla Tree, the BattleWalker or a drone body. The `lenny`, `twilla` and `battlewalker` hits in `TextStrings.pak` are the display names (7485 Lenny, 26844 Twilla Tree, 7480 BattleWalker), and `android` hits are dialog and mission text. `CookedDataMissions.pak` step `_207` and `CookedDataDialogs.pak` entries `_496`, `_602`, `_771` and `_908` describe the Twilla as an infestation to clear out and a danger to players who enter its area; that is mission and dialog text, not an attack asset. STRONGLY INFERRED (cooked file). The pets content inventory records that the 1174/1186/1209/1216 family belongs to the Asgard program drones in `BS_Drones.upk` (Attack, Defense and Scientific drones), not to these mobs. No evidence in this packet contradicts it. The 1209/1216 descriptions ("Auto Attack") fit a summoned-drone auto-attack.

## 6. Candidate pairings

These are proposals for NR-13 (mechanical sets 373-379) and the Lenny/Twilla sets 383 and 384. None is client-stated.

| Body | Candidate | Basis | Class |
|---|---|---|---|
| PRU flyer (templates 4, 145; 1564) | **221 Energy Shock** (already set 2) | Template → set 2 → 221 → event set 802 `beamWeapon = EnergyShock` → `Mul_CA-DroneFlyerEnergyShock` (KeyName `EnergyShock`); effect 264 → set 803 `hitDamage = EnergyShock` → the four `Mul_CA-Hit*_EnergyShock` hooks | STRONGLY INFERRED (seed link EARLIEST LEGACY DATA; key match from cooked files) |
| PRU flyer, second ability | an ability on event set 723 (`Stasis`) | `Mul_CA-DroneFlyerStatsisBeam`; no seeded ability uses 723 | UNRESOLVED (no ability exists to pair) |
| Drone tank (1563) | a ranged ability on event set 15, e.g. 1216 or 1174 | `Tank_Animset.sFire`; no Kismet on the tank body | RECONSTRUCTED |
| Malfunctioning Drone (69) | a ranged ability on event set 1055 (`singBeamContinued`) | `MOB_Goauld_Drone_BurstASR_Plasma` names `Attack2` and the key matches 1055/1072; no seeded ability uses 1055. 1216 Drone Ranged AA on set 15 is the nearest seeded fallback (body attachment unconfirmed: `KismetData` undecoded) | RECONSTRUCTED |
| Ancient Drone (81) | 1209 Drone Melee AA (set 300) for `mAttack1`, 1216 (set 15) for `RAttack1` | sequence names only; no Kismet hooks | RECONSTRUCTED |
| BattleWalker (70) | 1186 Drone Strike (set 300) for `MAttack`; 1174 or 1216 (set 15) for `RAttack1-3` | sequence names only; the body has only `KD_MOBs` hooks | RECONSTRUCTED |
| Lenny (73) | 1433 Mob Strike (set 300) for `sMAttack1`; a ranged ability on set 15 for `sRAttack1` | sequence names only; R7 candidates | RECONSTRUCTED |
| Twilla Tree (80) | 1433 Mob Strike (set 300) for `sMAttack1`; a ranged ability for `sRAttack1-3` | sequence names only; stationary | RECONSTRUCTED |
| Android (1562) | none (D-NR9) | no own animation, `Relaxed` stance only | — |

Event sets 15 and 300 are generic human source sets (`KIS-SA_Burst_Source` and channel variants for 15; `KIS-SA_Melee_Source` for 300). Neither carries creature content, so pairing them with a creature body is consistent at best. STRONGLY INFERRED (cooked file).

## 7. Answers to the packet questions

1. **Per-creature assets.** §2 gives the sequences, and the attack rows are in bold. §4 gives stances; §3 gives Kismet and the empty `BodyParticles` and `BodySounds`; §5 gives cooked abilities; §6 gives candidates.
   - Lenny: `sMAttack1` melee, `sRAttack1`/`sRAttack2` ranged.
   - Lenny baby: no attack sequence of its own and no stance, but it shares Lenny's AnimTree (UNRESOLVED whether it plays Lenny's sequences).
   - Twilla Tree: `sMAttack1` and `sRAttack1-3` on both halves.
   - PRU flyer: no attack animation. Its attack is the `EnergyShock` Kismet beam.
   - Drone tank: `sFire`.
   - Template 69: `Attack1` and `Attack2`; Kismet names `Attack2`.
   - Template 81: `mAttack1` and `RAttack1`.
   - BattleWalker: `MAttack`, `RAttack1-3` and turret `sRAttack1`.
   - Android: none of its own.
2. **Drone abilities, event sets, and whether the BattleWalker has its own package.**
   - **Yes,** the BattleWalker has its own package: `MOB_BattleWalker.upk`, plus `VFX-Battlewalker.upk`.
   - None of 1174, 1186, 1209, 1216 or 3283 is tied to these bodies by the client. Their descriptions and event sets (300 for melee, 15 for ranged), which for 1174 and 1186 are #822 reconstructions rather than legacy links, make them shape-compatible fillers for templates 69, 81, 70 and 1563, which is RECONSTRUCTED.
   - The PRU flyer's true pairing is 221 Energy Shock with sets 802 and 803, which is STRONGLY INFERRED.
   - The local Kismet exports in `MOB_Goauld_Drone.upk` name `singBeamContinued` (sets 1055 and 1072), but `MOB_Goauld_Drone00`'s `KismetData` is undecoded, so it is not confirmed that template 69's body references them, and no seeded ability uses those sets.
   - The drone family is more likely the Asgard program drones' kit (pets content inventory).
3. **Twilla (D-NR10): does it have an attack animation?** **Yes.** `sMAttack1` (1.433 s) plus `sRAttack1` (3.367 s), `sRAttack2` (1.367 s) and `sRAttack3` (2.8 s), in both the bottom and top AnimSets. STRONGLY INFERRED (cooked file), pending visual confirmation. Mission `_207` and four dialogs also describe the Twilla as a hostile infestation (section 5).
4. **Android gate A1.** **Confirmed in substance.** `MOB_AN_Android.upk` has no AnimSequence and no AnimTree. Its only AnimSet export is an empty 44-byte stub named `AnimSet`. One refinement: `BS_AN_Android.BodyStances[0]` borrows `HF_Animation.Relaxed`, so the Android is not animation-less. It uses the human-female relaxed set, which has no combat stance. STRONGLY INFERRED (cooked file).

## 8. Corrections to existing docs

- [README.md](../../analysis/npc-combat-v2/README.md) R5 says "`AN_Android` has none". It should say: no AnimSequence of its own, an empty `AnimSet` stub, and a stance that borrows `HF_Animation.Relaxed`.
- [audio-voice-inventory.md](../../client/audio-voice-inventory.md): `mob_caDroneFlyer` `death1`, `death2`, `hit` and `idle` are driven by `AnimNotify_SGWSound` on `MOB_CA_DroneTank.Flyer_Animset`. The Goa'uld drone death Kismet also plays `mob_caDroneFlyer/s/death1`.

Neither file is in NR-06's edit set. The corrections are left to their owners.

## Reproducing

- `upk_info "SGWGame\CookedPC\Packages\Character\MOB_Lenny.upk" --properties 45` prints `SequenceName`, `SequenceLength` and `NumFrames` for export 45. The sequence exports are the indices quoted in section 2; the Lenny rows reproduce as 0.867 s for export 45, 2.2 s for export 38 and 3.467 s for export 43.
- `upk_info <pkg> --properties <BodySet export>` prints `BodyStances` as raw bytes. The struct decoder reads the tagged struct array, where an object reference of -1 means import 0, for example `HF_Animation.Relaxed` for the Android.
- `upk_info <pkg> --properties <BodyComponent export>` prints `KismetData`, `BodyParticles` and `BodySounds`. `Array([0, 0, 0, 0])` is an empty list.
- The pak search is a `python -I` script over the `CookedData*.pak` files, reading entries with `zipfile`. It applies the regex `<KismetScriptNVPs Value="([^"]*)" Name="([^"]*)"` to the `CookedDataKismetSetEvent.pak` entries `_<EventSetID>`.

The struct decoder is a throwaway script and is not committed.

## Open questions

- How does the client play attack sequences on bodies without an `SGWAnim_SequenceListPlayer` (Ancient Drone), or without any `BodyStances` (Ancient Drone, Lenny baby)?
- Does anything select `BattleWalker_Turret_Anim`, or `sRtoT`/`sTtoR`?
- What does `Barrel` resolve to on `CADRoneFlyer`?
- What is in `MOB_Goauld_Drone00`'s `KismetData` list? `upk_info` stops at `ActiveChildIndex`.
- Is there a cooked ability for the flyer's `Stasis` beam (set 723) or the Goa'uld drone's plasma beam (set 1055)? None is seeded.
- What triggers the `VFX-Battlewalker` and `VFX-AgnosDrone` particle systems?
- Visual confirmation of every attack sequence above, which would promote §2 to ORIGINAL CLIENT VERIFIED.
- Does the Lenny baby play `Lenny_AnimSet` sequences through the shared `MOB_Lenny_AnimTree`?
