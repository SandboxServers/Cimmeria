# Straegis Titan package assets (NX-04)

> **Campaign**: [npc-combat-v1-1](../../analysis/npc-combat-v1-1/README.md), packet NX-04
> **Date**: 2026-11-28
> **Sources**: the owner's QA client at `..\SGW\Stargate Worlds-QA\Working`, read-only. `SGWGame\CookedPC\Packages\Character\MOB_StraegisTitan.upk`, `SGWGame\CookedPC\Packages\GLB_Components.upk`, and for contrast every other `Character\MOB_*.upk` BodySet. No client file was copied into the repo.
> **Tools**: `upk_info` (`crates/upk`, `--imports --names --exports --properties N`), `inspect-export` (`crates/upk-objects`), and a throwaway Python tagged-property decoder over `tools/upk_parser.py` `PackageReader` (struct arrays and object refs, which `upk_info` leaves raw). Export indices below are 0-based; an object ref of `n > 0` is export `n - 1`.
> **Related**: [scavdog-combat-assets.md](scavdog-combat-assets.md) (the NC-05 template and the BodySet contrast), [being-eye-heights.md](being-eye-heights.md) (how `body_sets.eye_height` is derived), [ability-animation-links.md](ability-animation-links.md).

## Reproduce

Needs only `tools/upk_parser.py` (no third-party packages). `<QA tree>` is the owner's `..\SGW\Stargate Worlds-QA\Working`. The throwaway decoder for the tagged struct arrays is not committed; `tools/upk_parser.py` is the only dependency.

1. `python -I tools/upk_parser.py "<QA tree>\SGWGame\CookedPC\Packages\Character\MOB_StraegisTitan.upk" --exports 60 --imports 30` lists the imports and exports.
2. In Python, `pkg = PackageReader(path); pkg.parse()`, then `pkg.read_export_properties(pkg.exports[i])` for i in 17-28 (`SequenceName`, `SequenceLength`, `NumFrames`, `MovementCycleDistance`), 29 (`Sequences`), 30 and 12-16 (AnimTree nodes), 31 (BodyComponent), 32 (BodySet), 38 (`BoneName`) and 40 (`SocketName`, `BoneName`).
3. Mesh bounds: in the raw serial data of export 39 (read at `serial_offset` for `serial_size` bytes), read 9 little-endian float32 at byte offset 164 as origin xyz, extent xyz and sphere radius.
4. Physics box: the float32 `834.711` (X) is at byte offset 244 of export 38's serial data. The Y and Z extents are tagged properties further along.
5. `GLB_Components.upk`: find import 18 (`BS_MOB_StraegisTitan`), then search export 16's serial data for the int32 `-19`.

Check: export 21 prints SequenceLength 10.966666 and NumFrames 329; the bounds read from byte 176 of export 39 give 1850.363, 1511.840, 1743.724 and 2958.053 (extent and sphere radius).

## Summary

`MOB_StraegisTitan.upk` (4,283,273 B; Epic 486, licensee 8, engine 3004; 266 names, 25 imports, 46 exports) holds one skeletal mesh, one AnimSet with **twelve** sequences, one AnimTree, one BodySet, one BodyComponent, one PhysicsAsset, one socket and the Titan's own material and five textures. The twelfth sequence is `Death` (10.97 s). No sequence carries an AnimNotify, and the package imports no AnimNotify, SoundCue, Kismet or `SGWAnim_SequenceListPlayer` class.

The Titan's BodySet is unusual. It has **no `BodyStances` and no `AnimationTreeName`**. Of the 17 MOB BodySets in `Character\`, it is the only one with neither, apart from `BS_MOB_Horden`. Its BodyComponent has empty `BodyParticles`, `BodySounds` and `KismetData`. Nothing in the BodySet or BodyComponent links the AnimTree or the AnimSet to the body. The AnimTree itself wires only `sIdle1`, `sWalkF` and `sRunF` under a speed blend, with no slot and no one-shot player. No `D*` sequence and no `Death`, `sHit` or `CreateTasker` sequence is reachable from any tree in the package.

The "35.15" that the campaign README calls the body scale is the seeded **eye height**. The mesh top is 3527.3 UU, which is 35.27 m, and 35.27 − 0.12 = 35.15, the [being-eye-heights.md](being-eye-heights.md) formula. The client BodySet carries no scale. `GLB_Components.upk` names the Titan only so that the `Mission_Loot` BodyComponent can hang `PFX-MissionLoot` on its `Loot` socket.

The package alone cannot settle F11 (combat stance versus damage phase). See §5.

## Evidence classes

Every row carries one of the six V1 classes: ORIGINAL CLIENT VERIFIED (cooked client or `SGW.exe`, file and export cited), EARLIEST LEGACY DATA (`db/resources` seeds or the Python server), CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED and UNRESOLVED. Following the campaign rule ([README § Evidence](../../analysis/npc-combat-v1-1/README.md)), ORIGINAL CLIENT VERIFIED here covers an export's existence and content only. No row claims how the client presents an asset on screen; that needs the lab's visual sign-off (D-NX7).

## 1. Package inventory

| Object | Export | Facts | Class |
|---|---|---|---|
| AnimSet `StraegisTitan_Anim` | 29 | 12 sequences (exports 17-28), stored in the order 22, 21, 26, 23, 27, 28, 19, 17, 18, 25, 20, 24; `PreviewSkelMeshName = MOB_StraegisTitan.Mesh_StraegisTitan`; 104 `TrackBoneNames` | ORIGINAL CLIENT VERIFIED |
| AnimTree `MOB_StraegisTitan_Animtree` | 30 | `PreviewAnimSets = [StraegisTitan_Anim]`; nodes in §2 | ORIGINAL CLIENT VERIFIED |
| BodyComponent `MOB_StraegisTitan00` | 31 | `BodyVisuals[0]`: `BodySetList = [BS_MOB_StraegisTitan]`, `Priority = 0`; `CompositeMeshes[0].SkelMesh = Mesh_StraegisTitan` with `BodyUVs` `Main`, `Crystals`, `StraegisFighter`; `CompositeMaterials`, `BodySockets`, `BodyParticles`, `BodySounds` and `KismetData` all count 0 | ORIGINAL CLIENT VERIFIED |
| BodySet `BS_MOB_StraegisTitan` | 32 | `BodyMaterials` (3 entries), `Physics = Mesh_StraegisTitan_Physics`, `RefSkelMesh = Mesh_StraegisTitan`; nothing else (§4) | ORIGINAL CLIENT VERIFIED |
| MaterialInstanceConstant `Straegis_Titan00_MI` | 33 | Parent `ParentMaterials.Character_D-S-N-T_Tint`; textures `Straegis_Titan00_D`, `_E`, `_N`, `_S`, `_T` (exports 41-45) | ORIGINAL CLIENT VERIFIED |
| ObjectRedirector `AnimSet` | 34 | Redirector inside the package | ORIGINAL CLIENT VERIFIED |
| PhysicsAsset `Mesh_StraegisTitan_Physics` | 35 | One `RB_BodySetup` (export 38); instance export 36 with one `RB_BodyInstance` (export 37) | ORIGINAL CLIENT VERIFIED |
| SkeletalMesh `Mesh_StraegisTitan` | 39 | `Sockets = [export 40]`; one LOD (`LODHysteresis 0.02`); bounds in §4 | ORIGINAL CLIENT VERIFIED |
| SkeletalMeshSocket | 40 | `SocketName = Loot`, `BoneName = Origin`, no relative location or rotation | ORIGINAL CLIENT VERIFIED |
| Compression objects | 0-11 | One `AnimationCompressionAlgorithm_RemoveTrivialKeys` per sequence | ORIGINAL CLIENT VERIFIED |
| Imports | — | Core and Engine classes; `ParentMaterials.Character_D-S-N-T_Tint`; two `MOB_StraegisFighter` materials, `MB_StraegisFighter00_MI` (import 19) and `MB_StraegisFighterCrystals00_MI` (import 20). No AnimNotify, SoundCue, `KD_MOBs`, Kismet or `SGWAnim_SequenceListPlayer` import | ORIGINAL CLIENT VERIFIED |
| Name table | — | No `Notifies`, `AnimNotify*`, `BodyStances`, `AnimationSet`, `AnimationTreeName`, `Combat`, `MeleeDistance` or `Weapon` entry | ORIGINAL CLIENT VERIFIED |

The Titan borrows the StraegisFighter's two materials for its `StraegisFighter` and `Crystals` slots, so the Titan mesh renders fighter geometry with the fighter's textures. That the slots show attached fighters is **STRONGLY INFERRED** from the slot names only.

## 2. Animation sequences and the AnimTree

All rows are `MOB_StraegisTitan.upk` → `StraegisTitan_Anim.<SequenceName>`. Every sequence plays at 30 fps (frames ÷ length). None has a `Notifies` property, so none carries a sound cue or a timed event.

| Export | SequenceName | Length (s) | Frames | Notes | Class |
|---|---|---|---|---|---|
| 25 | `sIdle1` | 2.667 | 80 | In the tree (Idle) | ORIGINAL CLIENT VERIFIED |
| 24 | `sWalkF` | 2.000 | 60 | In the tree (Walking); `MovementCycleDistance = 200` | ORIGINAL CLIENT VERIFIED |
| 20 | `sRunF` | 2.000 | 60 | In the tree (Running); `MovementCycleDistance = 650` | ORIGINAL CLIENT VERIFIED |
| 18 | `sHit` | 1.300 | 39 | Not in the tree | ORIGINAL CLIENT VERIFIED |
| 23 | `DIdle1` | 4.000 | 120 | Not in the tree | ORIGINAL CLIENT VERIFIED |
| 19 | `DRunF` | 2.000 | 60 | Not in the tree; `MovementCycleDistance = 650` | ORIGINAL CLIENT VERIFIED |
| 17 | `DTransition` | 2.700 | 81 | Not in the tree | ORIGINAL CLIENT VERIFIED |
| 27 | `DMelee_FINAL` | 5.000 | 150 | Not in the tree | ORIGINAL CLIENT VERIFIED |
| 28 | `DRAttack_FINAL` | 4.333 | 130 | Not in the tree | ORIGINAL CLIENT VERIFIED |
| 26 | `DentonateTasker_FINAL` | 4.333 | 130 | Not in the tree; the name is spelled `Dentonate` | ORIGINAL CLIENT VERIFIED |
| 22 | `CreateTasker` | 5.633 | 169 | Not in the tree; no `s`/`D` prefix | ORIGINAL CLIENT VERIFIED |
| 21 | `Death` | 10.967 | 329 | The twelfth sequence; not in the tree; no prefix | ORIGINAL CLIENT VERIFIED |

The `s` set is idle, walk, run and hit. The `D` set is idle, run, a transition, a melee, a ranged attack and the tasker detonation. There is no `D` walk and no `s` attack. `CreateTasker` and `Death` sit outside both sets.

**AnimTree `MOB_StraegisTitan_Animtree` (export 30)**:

```
AnimTree (30)  PriorityList: 104 bytes, all zero
└─ AnimNodeBlendBySpeed (12)  Speed 159.677, ActiveChildIndex 1
   ├─ Idle    → AnimNodeBlendList (13)
   │            └─ Child1 → AnimNodeSequence (14) AnimSeqName sIdle1, looping
   ├─ Walking → AnimNodeSequence (15) AnimSeqName sWalkF
   └─ Running → AnimNodeSequence (16) AnimSeqName sRunF
```

**ORIGINAL CLIENT VERIFIED.** There is **no `AnimNodeSlot`, no `SGWAnim_SequenceListPlayer` and no other one-shot player**. The ScavDog tree, by contrast, routes a `PlaybackChooser` blend list to a `SGWAnim_SequenceListPlayer` (scavdog §1). The Titan's `Idle` blend list has a single child where the ScavDog's has a `Playback` branch. That the Titan's list was meant to gain a playback child that was never authored is **STRONGLY INFERRED** from the shared layout, not shown by any export.

## 3. Kismet hooks, particles and sounds

| Source | Field | Entries | Class |
|---|---|---|---|
| BodyComponent `MOB_StraegisTitan00` (31) | `KismetData` | 0 | ORIGINAL CLIENT VERIFIED |
| BodyComponent `MOB_StraegisTitan00` (31) | `BodyParticles` | 0 | ORIGINAL CLIENT VERIFIED |
| BodyComponent `MOB_StraegisTitan00` (31) | `BodySounds` | 0 | ORIGINAL CLIENT VERIFIED |
| BodyComponent `MOB_StraegisTitan00` (31) | `BodySockets`, `CompositeMaterials` | 0 | ORIGINAL CLIENT VERIFIED |
| BodySet `BS_MOB_StraegisTitan` (32) | `KismetData`, `BodyParticles`, `BodySounds` | The BodySet has no such properties | ORIGINAL CLIENT VERIFIED |
| Package | `ComponentKismetData` exports | None (the ScavDog has four) | ORIGINAL CLIENT VERIFIED |

The Titan package therefore names no particle system, no FMOD event, no animation trigger and no bone for any hook. Whatever plays its VFX, sound, hit reaction or death comes from outside this package (NX-05 covers `Straegis-VFX.upk` and the KIS packages). That outside source is **UNRESOLVED** here.

## 4. Stance, sockets and collision

**BodySet `BS_MOB_StraegisTitan` (export 32, 2547 B), complete property list:**

| Property | Value | Class |
|---|---|---|
| `BodyMaterials[0]` | `ParentMaterial = Straegis_Titan00_MI`; `BodySlots` `Main` (MaterialIndex 0) and `Loot` (MaterialIndex 1); D/S/N/T atlases 512² | ORIGINAL CLIENT VERIFIED |
| `BodyMaterials[1]` | `ParentMaterial = MB_StraegisFighterCrystals00_MI` (import 20); slot `Crystals`, MaterialIndex 1; atlases 256² | ORIGINAL CLIENT VERIFIED |
| `BodyMaterials[2]` | `ParentMaterial = MB_StraegisFighter00_MI` (import 19); slot `StraegisFighter`, MaterialIndex 2; atlases 512² | ORIGINAL CLIENT VERIFIED |
| `Physics` | `Mesh_StraegisTitan_Physics` (35) | ORIGINAL CLIENT VERIFIED |
| `RefSkelMesh` | `Mesh_StraegisTitan` (39) | ORIGINAL CLIENT VERIFIED |
| `BodyStances` | **absent** | ORIGINAL CLIENT VERIFIED |
| `AnimationTreeName` | **absent** | ORIGINAL CLIENT VERIFIED |
| Scale | **absent**; no scale or draw-scale property | ORIGINAL CLIENT VERIFIED |

So `StraegisTitan_Anim` is referenced by no stance, because no stance exists. Within this package its only referrers are the AnimTree's `PreviewAnimSets` (an editor-preview field) and the `AnimSet` redirector (export 34); other packages were not searched (NX-05 covers the KIS and map packages). Neither the `s*` nor the `D*` set is bound to a stance key.

**The BodySet contrast across `Character\MOB_*.upk`** (top-level tag scan of every BodySet):

| BodySet | `BodyStances` | `AnimationTreeName` |
|---|---|---|
| `BS_MOB_StraegisTitan` | no | no |
| `BS_MOB_Horden` | no | no |
| `BS_AN_Android` | yes | no |
| `MOB_AncientDrone_BS`, `BS_MOB_LennyBaby` | no | yes |
| the other 12, including `BS_MOB_ScavDog`, `BS_MOB_StraegisFighter`, `BS_MOB_StraegisBeacon` | yes | yes |

**ORIGINAL CLIENT VERIFIED** for the scan. The fighter and the beacon from the same faction both carry a stance and a tree path; `BS_MOB_StraegisFighter` has one stance on its `Generic` AnimSet with `Combat`, `MeleeDistance` and `Weapon` all 0, and `AnimationTreeName = MOB_StraegisFighter.MOB_StraegisFighter_AnimTree`. Without a tree path, whether the client instantiates `MOB_StraegisTitan_Animtree` on a spawned Titan, or leaves it in its reference pose, is **UNRESOLVED** from the package; `BS_AN_Android`, `MOB_AncientDrone_BS` and `BS_MOB_LennyBaby` each lack one of the two fields, and `BS_MOB_Horden` has no rig to compare. How the client chooses a tree when `AnimationTreeName` is empty is a code question for NX-07; it is **UNRESOLVED** from the package.

**Socket**: `Loot` on bone `Origin` (export 40). The seed row `skeletal_meshes.sql:781` lists sockets `{Loot}` and bone names `{Loot}`; that seed convention repeats the socket name, and the package bone is `Origin`. **ORIGINAL CLIENT VERIFIED** (package), **EARLIEST LEGACY DATA** (seed).

**Mesh bounds** (`Mesh_StraegisTitan`, the `FBoxSphereBounds` that follows the tagged properties; the sphere radius equals the box extent's length, which checks the read):

| Axis | Min (UU) | Max (UU) | Span |
|---|---|---|---|
| X | −1926.6 | 1774.1 | 37.0 m |
| Y | −1750.8 | 1272.9 | 30.2 m |
| Z | 39.8 | 3527.3 | 34.9 m (top 35.27 m above the origin) |

Origin (−76.28, −238.98, 1783.55), extent (1850.36, 1511.84, 1743.72), sphere radius 2958.05 UU (29.6 m). **ORIGINAL CLIENT VERIFIED.** That is the native mesh size; with no BodySet scale, it is also the size the client draws unless an actor or spawn sets a draw scale. Any such scale is **UNRESOLVED** from the package.

**Scale 35.15 is the eye height.** `db/resources/Visuals/Seed/body_sets.sql:61` is `('MOB_StraegisTitan.BS_MOB_StraegisTitan','Mesh_StraegisTitan',35.15)`, and that column is `eye_height`. [being-eye-heights.md](being-eye-heights.md) derives eye height as the mesh top minus 0.12 m, and 35.27 − 0.12 = 35.15 exactly. **EARLIEST LEGACY DATA** for the value; the derivation match is **STRONGLY INFERRED**.

**Collision**: `Mesh_StraegisTitan_Physics` has one `RB_BodySetup` (export 38) on bone **`Leg01`**, with one `KBoxElem` of X 834.711, Y 617.691, Z 2094.36 UU (8.3 × 6.2 × 20.9 m). **ORIGINAL CLIENT VERIFIED.** Its transform reads as an identity rotation with a translation of about (−71.9, −40.3, 129.5) UU; that layout reading of the licensee matrix is **STRONGLY INFERRED**. The box is not obviously in the mesh's frame: it is 20.9 m tall against a 34.9 m mesh, on a leg bone. So the approximate collision size from client data is:

- the render envelope: horizontal half-extents 18.5 × 15.1 m, about 17 m as a mean radius, and 35.3 m tall (ORIGINAL CLIENT VERIFIED from the bounds);
- the physics box: 8.3 × 6.2 × 20.9 m, half-widths of about 4.2 m (X) and 3.1 m (Y) (ORIGINAL CLIENT VERIFIED for the numbers; what it collides with is UNRESOLVED).

The server's own collision cylinder for the Titan is not in the package and is **UNRESOLVED** here.

## 5. Answers

1. **The twelve sequences** are those in §2. The twelfth is `Death` (10.967 s, 329 frames). All run at 30 fps. None has AnimNotifies, so the package gives no sound cue names and no timings. ORIGINAL CLIENT VERIFIED.
2. **BodyStances**: none. The BodySet has no `BodyStances`, and so no key, `AnimationSet`, `Combat`, `MeleeDistance` or `Weapon`. Within this package, `StraegisTitan_Anim` is referenced only by the AnimTree's `PreviewAnimSets` and the `AnimSet` redirector (export 34). No stance uses `s*` or `D*`. ORIGINAL CLIENT VERIFIED.
3. **KismetData, BodyParticles, BodySounds**: all empty on the BodyComponent, and absent from the BodySet. No particle system, FMOD event, animation or bone is named. ORIGINAL CLIENT VERIFIED.
4. **AnimTree**: `BlendBySpeed` → Idle (`BlendList` → `sIdle1`), Walking (`sWalkF`), Running (`sRunF`). No `AnimNodeSlot` and no one-shot player. ORIGINAL CLIENT VERIFIED. The tree is not named by the BodySet, so whether a live Titan runs it is UNRESOLVED (NX-07).
5. **Socket**: `Loot` on `Origin`. **Physics**: one box on `Leg01`, 8.3 × 6.2 × 20.9 m. **Envelope**: 37.0 × 30.2 m across and 35.3 m tall at native size. **Client BodySet scale**: none. "35.15" is the eye height. ORIGINAL CLIENT VERIFIED for the assets, EARLIEST LEGACY DATA for the seed value.
6. **`GLB_Components.upk`**: import 18 is `MOB_StraegisTitan.BS_MOB_StraegisTitan`. Its only user is the `Mission_Loot` BodyComponent (export 16), whose `BodyVisuals[1]` lists twelve MOB BodySets, the Titan among them, with one `BodyParticles` entry: `BodySlot = Loot`, `SocketName = Loot`, `ParticleSystem = PFX-abilities.PFX-MissionLoot`. It is the "this corpse has mission loot" sparkle. Nothing combat-related. ORIGINAL CLIENT VERIFIED.
7. **F11 verdict**: **UNRESOLVED from the package.** Neither (a) a combat stance nor (b) a damage phase is encoded. There is no stance key, the `D*` sequences are not wired into any tree, and no export carries a health threshold or a state name. What the package does show:
   - the `D` set is a near-complete second locomotion and attack set (idle, run, melee, ranged, detonate), and `DTransition` is a one-off bridge into it;
   - the `s` set has no attack at all.

   That shape reads more like a mode the Titan enters once and stays in, which fits either reading. A combat stance would normally sit in `BodyStances` with `Combat = 1`, as other MOBs do, and the Titan has none. That absence is a weak lean toward (b), the damage phase. It is **UNRESOLVED**, not an inference, because the package has no mechanism for either reading. NX-07 (the code path) or the 2009 server scripts must settle it.

## 6. Corrections to the campaign README

| Item | Was | Is | Class |
|---|---|---|---|
| F8 and the NX-04/C6 wording | "body scale 35.15" | 35.15 is `body_sets.eye_height`, the mesh top (35.27 m) minus 0.12 m. The client BodySet has no scale. | ORIGINAL CLIENT VERIFIED (bounds), EARLIEST LEGACY DATA (seed) |
| F5 | "`BodyParticles`, `BodySounds` and `KismetData` appear" | They appear only as property names with count 0 on the BodyComponent; the BodySet has none | ORIGINAL CLIENT VERIFIED |
| F11 premise | "which stance uses `s*` and which `D*`" | No stance exists; the `D*` sequences are reachable from no tree | ORIGINAL CLIENT VERIFIED |

The README is owned by the campaign; this doc does not edit it.

## Open questions

| Question | Evidence that would settle it | Owner |
|---|---|---|
| What tree and AnimSet does the client bind when a BodySet has neither `AnimationTreeName` nor `BodyStances`? Is the Titan frozen in its bind pose in the shipped client? | `SGW.exe` BodySet apply path (NX-07); a lab screenshot of a spawned Titan (D-NX7) | NX-07, lab |
| Who plays `sHit`, `Death`, `CreateTasker` and the `D*` set, with no slot or sequence-list player in the tree? | KIS `SeqAct_PlayOneShot` users (`bSearchAnimTree`) in NX-05; the client's one-shot code path | NX-05, NX-07 |
| Is the `D` set a combat stance or a damage phase (F11)? | A state or stance change in the client code or the 2009 server scripts | NX-07 |
| What does the `Leg01` box collide with, and in what frame are its extents? | The client's PhysicsAsset load for this mesh | UNRESOLVED, low priority |
| Does any spawn or actor give the Titan a draw scale? | Map placements naming the Titan (NX-05 surveys them) | NX-05 |
