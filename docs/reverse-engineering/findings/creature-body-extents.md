# Creature body extents from the pawn origin (NY-54d)

> **Campaign**: npc-combat-v1-2, packet NY-54d (spec: `docs/analysis/npc-combat-v1-2/worknotes/lomiada-handoff-2026-11-29-reconcile.md` § NY-54d and § 4 Rules)
> **Date**: 2026-11-29
> **Sources**: the owner's QA client at `..\SGW\Stargate Worlds-QA\Working`, read-only: the `SGWGame\CookedPC\Packages\Character\` packages named in the table, and the seed `db/resources/Entities/Seed/entity_templates.sql`. No client file was copied into the repo.
> **Tools**: `tools/upk_parser.py` `PackageReader`, plus throwaway scripts (not committed) that scan for tagged properties and decode the `RefSkeleton` that follows the mesh bounds. Export indices are 0-based; an object ref `n > 0` is export `n - 1`.
> **Related**: [large-creature-physics-extents.md](large-creature-physics-extents.md) (NR-41e, the box metric this finding replaces for spacing), [straegis-titan-assets.md](straegis-titan-assets.md) (NX-04, the Titan method check), [organic-creature-assets.md](organic-creature-assets.md) (NR-23).
>
> **TEST ONLY / NOT TESTED LIVE.** Static package reads only: no lab run, no Ghidra run, no x64dbg, no code changed. Every number here is a cooked-asset read (**Original asset verified**), never a behavior observation.

## Why

The chase goal is `COMBINED_RADII` = 1.0 m (`crates/cell-combat/src/cell/service/npc_ai/chase/policy.rs:15`, H1) but it only steers while the NPC is out of reach; once the centre distance is within `NPC_MELEE_RANGE` 3.0 m `fight.rs` strikes, so the observed stop and first strike are at 3.0 m for 71, 73 and 75 (NY-54e, `worknotes/ny-54e-spacing.md`). **CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (NY-54e live-DB test; not a live client).** The NR-41e box metric (half the largest single physics box) underestimates body length (H2): a Carnosaur box gives 0.4 m, but the animal is about 6 m nose to tail (bounds Y span 5.7 m, **ORIGINAL CLIENT VERIFIED / Original asset verified**). The NY-54l contract is `stop = COMBINED_RADII + h` and `reach = NPC_MELEE_RANGE + h`, where `h` is the forward extent in metres from this table.

## Reproduce

`<QA tree>` is the owner's `..\SGW\Stargate Worlds-QA\Working`; `<pkg>` is `<QA tree>\SGWGame\CookedPC\Packages\Character\<name>.upk`.

1. `pkg = PackageReader(path); pkg.parse()`. Find the template's BodySet by the seed's `body_set` value, then read its `RefSkelMesh` object ref to get the `SkeletalMesh` export.
2. In the `SkeletalMesh` export's raw serial data, find 7 consecutive little-endian float32 values where the last (sphere radius) equals the length of values 4-6 (box extent) to within 0.1%. Values 1-3 are the bounds origin. That run starts at byte 164 for most meshes; the exceptions are listed in the table.
3. Right after the bounds: `Materials` (int32 count + object refs), `Origin` (3 float32), `RotOrigin` (3 int32), then `RefSkeleton` (int32 count, then 48-byte `FMeshBone` records: name FName at +0, flags at +8, orientation quaternion 4 float32 at +12, position 3 float32 at +28, child count and parent index as int32 at +40 and +44). Composing parent transforms gives each bone's component-space position.
4. Scan every BodySet, BodyComponent, `SkeletalMesh` and `PhysicsAsset` export for `DrawScale`, `DrawScale3D`, `Scale`, `Scale3D`, `Translation` and `Rotation` tags.

**Method check**: `MOB_StraegisTitan.upk` export 39 at byte 164 gives extent (1850.363, 1511.840, 1743.724) and radius 2958.053, the same values as [straegis-titan-assets.md](straegis-titan-assets.md) § 4 and NR-41e. The Carnosaur skeleton decode gives 78 bones with every parent index lower than its child; `Bip01_Head` lands at component Y +235.7 and `Bip01_Tail3` at Y -213.0, both inside the mesh bounds (Y -262.0 to +306.3). **ORIGINAL CLIENT VERIFIED / Original asset verified**.

## Findings

### Scale

No `DrawScale`, `DrawScale3D`, `Scale` or `Scale3D` tag exists in any BodySet, BodyComponent, `SkeletalMesh` or `PhysicsAsset` export of the roster, and `entity_templates.sql` has no scale column (it has `move_speed` and `use_cover`, but nothing about size). Scale is therefore 1.0 for every row. **ORIGINAL CLIENT VERIFIED / Original asset verified** (asset exports); **EARLIEST LEGACY DATA / Original asset verified** (seed columns). A pawn-class `DrawScale` in script class defaults was not read: see Open question 2.

### Forward axis

Mesh **+Y is forward** for the seven meshes in the table below (head bone at the +Y end, tail at the -Y end); for the Straegis Fighter (t78), Ancient Drone (t81), Straegis Beacon (t77) and Twilla Tree (t80) no head-tail axis was read from the skeleton, so +Y is **STRONGLY INFERRED / Strongly inferred** by analogy there (Open question 6); for the Straegis Titan (t79) the skeleton gives no forward axis at all (**UNRESOLVED / Unresolved**, Open question 4). `RotOrigin` is (0, 0, 0) and `Origin` is (0, 0, 0) on the meshes decoded above.

| Mesh | Head-end bone (component Y) | Tail-end bone (component Y) |
|---|---|---|
| `MOB_Carnosaur` | `Bip01_Head` +235.7, `BONE_Petal_UL_1` +242.2 | `Bip01_Tail3` -213.0 |
| `MOB_Rhinolion` | `Bip01_Head` +212.2, `Bip01_Lip` +219.8 | `Bip01_Tail3` -368.8 |
| `MOB_AMBRat` | `b_head` +19.4, `b_nose` +29.4 | `b_tail4` -65.0 |
| `Lenny` | `Bone_Head` +46.5, `Bone_RTooth` +51.2 | `Dum01_Butt02` -86.1 |
| `BattleWalker_Mesh` | `Bone_HeadGunMount` +263.4, `Bip01-R-Hand` +394.0 | `Bip01-L-HorseLink` -159.3 |
| `MOB_GoauldDrone00` | `c_Head` +91.7, `c_R_Antenna` +108.2 | `c_backfin` -86.5 |
| `HM_RefSkelMesh` | `Bone_EyeBlink` +3.8, toes +4.2 | `Bip01_Tail2` (cloth) -29.9 |

On the human, X is the T-pose arm span (`Bip01_L_Finger22` +49.2, `Bip01_R_Finger22` -49.2), which confirms X is the side axis. **ORIGINAL CLIENT VERIFIED / Original asset verified** for the bone positions; that +Y is the direction the pawn faces in game is **STRONGLY INFERRED / Strongly inferred** (the actor's mesh-component yaw was not read: Open question 1).

### Extents

Forward extent `h` is the +Y front face of the bounds box from the pawn origin: `origin.y + extent.y`, times scale (1.0). The spec formula `|origin.y| + extent.y` gives the same number when `origin.y >= 0`; where `origin.y < 0` it is larger, and it is shown in brackets. Side half-width is `|origin.x| + extent.x`. 100 UU = 1 m.

| template | mesh export | origin (UU) | box extent (UU) | scale | forward extent (UU, m) | side half-width (m) | class |
|---|---|---|---|---|---|---|---|
| 71 Carnosaur | `MOB_Carnosaur` export 304 | (-1.854, 22.172, 112.247) | (115.171, 284.156, 114.555) | 1.0 | 306.3, **3.06** | 1.17 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 73 Lenny | `MOB_Lenny` export 343 `Lenny` | (2.494, -9.331, 91.416) | (89.473, 78.245, 92.396) | 1.0 | 68.9, **0.69** [87.6, 0.88] | 0.92 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 74 AMBRat | `MOB_AMBRat` export 27 | (1.205, -19.025, 13.358) | (18.226, 57.461, 13.674) | 1.0 | 38.4, **0.38** [76.5, 0.76] | 0.19 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 75 Rhinolion | `MOB_Rhinolion` export 166 | (-0.000, 25.401, 225.433) | (171.914, 451.457, 226.407) | 1.0 | 476.9, **4.77** | 1.72 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 80 Twilla Tree, bottom | `MOB_TwillaTree` export 190 `MOB_TwillaTree_Bottom` (bounds at byte 172) | (-0.388, 3.555, 209.091) | (170.435, 147.097, 214.474) | 1.0 | 150.7, **1.51** | 1.71 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 80 Twilla Tree, top | `MOB_TwillaTree` export 191 `MOB_TwillaTree_Top` | (-3.859, -17.038, 639.742) | (250.500, 213.791, 350.694) | 1.0 | 196.8, 1.97 [230.8, 2.31] | 2.54 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 70 BattleWalker | `MOB_BattleWalker` export 241 `BattleWalker_Mesh` | (-0.000, 100.969, 154.947) | (149.178, 293.789, 156.833) | 1.0 | 394.8, **3.95** | 1.49 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 81 Ancient Drone | `MOB_AncientDrone` export 131 `AncientDrone_Mesh` | (10.015, 27.801, 323.883) | (133.627, 78.115, 121.253) | 1.0 | 105.9, **1.06** | 1.44 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 78 Straegis Fighter | `MOB_StraegisFighter` export 1755 `StraegisFighter` (bounds at byte 212) | (-0.550, -38.674, 148.685) | (119.443, 112.725, 128.571) | 1.0 | 74.1, **0.74** [151.4, 1.51] | 1.20 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 77 Straegis Beacon | `MOB_StraegisBeacon` export 35 `Beacon_Mesh` | (0.000, 0.000, 347.419) | (109.016, 131.054, 294.951) | 1.0 | 131.1, **1.31** | 1.09 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 69 Malfunctioning Drone | `MOB_Goauld_Drone` export 133 `MOB_GoauldDrone00` | (0.000, 14.174, 274.053) | (124.502, 128.077, 88.752) | 1.0 | 142.3, **1.42** | 1.25 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 79 Straegis Titan (method check) | `MOB_StraegisTitan` export 39 `Mesh_StraegisTitan` | (-76.278, -238.980, 1783.550) | (1850.363, 1511.840, 1743.724) | 1.0 | 1272.9, 12.73 [1750.8, 17.51] | 19.27 | ORIGINAL CLIENT VERIFIED / Original asset verified (axis UNRESOLVED / Unresolved) |
| 24 human baseline | `BS_HumanMale` export 315 `HM_RefSkelMesh` (bounds at byte 244) | (-0.000, -1.092, 96.484) | (50.622, 16.591, 96.516) | 1.0 | 15.5, **0.16** [17.7, 0.18] | 0.51 | ORIGINAL CLIENT VERIFIED / Original asset verified |

BodySet exports (from the seed's `body_set`): Carnosaur 44, Lenny 77, AMBRat 19 (`BS_MOB_Rat`), Rhinolion 30, Twilla 44, BattleWalker 55, Ancient Drone 35, Fighter 61, Beacon 24, Drone 45, Titan 32, human 57. PhysicsAsset exports: Carnosaur 47, Lenny 82, AMBRat 22, Rhinolion 37, Twilla 48 and 49, BattleWalker 60, Ancient Drone 42, Fighter 1724, Beacon 28, Drone 56, Titan 35, human 119 (`HM_RefSkelMesh_Physics`). Seed rows: `entity_templates.sql` lines 112 (t70), 115 (t71), 118 (t69), 121 (t73), 152 (t74), 166 (t77), 173 (t75), 176 (t80), 179 (t79), 182 (t81), 197 (t78), 438 (t24). **EARLIEST LEGACY DATA / Original asset verified** for the seed mapping.

### Notes per row

- **Twilla Tree (t80)** has two meshes, one per BodyComponent: `BC_MOB_TwillaTreeBottom` and `BC_MOB_TwillaTreeTop` (export 43; `BodySockets` `SocketName` `TopSocket`, physics `MOB_TwillaTree_Top_Physics`). The top is a canopy 4-10 m up, attached at `TopSocket`, so its placement is relative to the socket, not the pawn origin. Use the bottom row for ground spacing. The top row is shown for completeness. **STRONGLY INFERRED / Strongly inferred** (socket attach offset not decoded).
- **Lenny (t73)**: the package also holds `LennyBaby` (export 344; origin (0.120, -1.238, 10.658), extent (15.955, 15.784, 10.491), radius 24.774, physics `LennyBaby_Physics`). The t73 BodySet points to `Lenny`, not `LennyBaby`.
- **Straegis Fighter (t78)**: the skeleton has 215 bones, including helper `Anchor_*` bones far outside the bounds (`Anchor_BackSpike03` at Y -589.1). The bounds, not the helper bones, are the rendered body.
- **Stationary or radial bodies** (t77 Beacon, t80 Twilla, t81 Ancient Drone, t79 Titan) have no head-tail axis to face a target with. For these, the larger of forward extent and side half-width is the safer spacing radius. **STRONGLY INFERRED / Strongly inferred**.
- **Titan (t79)**: the `Head` bone sits near the centre (58.1, 57.9, 1304.6) and the legs splay on both axes (`Leg04` Y -1468.8, `LegControl02` X 1503.5), so no forward axis can be read from the skeleton. The table shows the +Y value only as a method check. **UNRESOLVED / Unresolved**.
- **Body stances**: the BodySets carry `BodyStances` entries with `Combat`, `MeleeDistance`, `Weapon` and `PadValue` `ByteProperty` keys, all 0 on the roster. These select an animation stance; they are not distances and are not a spacing source. **ORIGINAL CLIENT VERIFIED / Original asset verified** (values); **STRONGLY INFERRED / Strongly inferred** (meaning).

### Against the NR-41e box metric

| template | NR-41e box `h` | NY-54d forward extent |
|---|---|---|
| 71 Carnosaur | 0.4 m | 3.06 m |
| 75 Rhinolion | 1.9 m | 4.77 m |
| 70 BattleWalker | 1.1 m | 3.95 m |
| 79 Titan | 4.2 m | 12.73 m (+Y, axis unresolved) |

The box metric reads one bone box; the bounds cover the whole reference-pose body. H2 holds: the box metric underestimates body length by 2.5x (Rhinolion) to 7.6x (Carnosaur) across the four rows above (Carnosaur 7.6x, BattleWalker 3.6x, Titan 3.0x with its axis unresolved, Rhinolion 2.5x). **ORIGINAL CLIENT VERIFIED / Original asset verified** (both inputs); the comparison is arithmetic.

## Open questions

1. **Mesh-component yaw on the pawn.** UE3 pawns often rotate a +Y-forward mesh by yaw -16384 so it faces actor +X. If SGW does that, +Y is still the head end, and the forward extent is unchanged. If the mesh yaw were +16384 instead, the front face would be `-(origin.y - extent.y)`, which gives, for example, Carnosaur 2.62 m instead of 3.06 m. *Settled by*: the `SkeletalMeshComponent` `Rotation` default on the SGW pawn class in the script packages, or one lab read of a creature's mesh-component rotation. **UNRESOLVED / Unresolved**.
2. **Pawn-class `DrawScale` and mesh `Translation`.** No scale or translation is set on the assets; a script class default could still scale or shift the mesh. *Settled by*: reading the SGW pawn class defaults in the cooked script packages (`DrawScale`, `Mesh.Scale`, `Mesh.Translation`). **UNRESOLVED / Unresolved**.
3. **Reference pose is an upper bound.** The bounds cover the reference (bind) pose, tail included. In combat animations the head may reach further (a lunge) or the body may crouch shorter. *Settled by*: per-sequence root and head bone tracks from the creature's attack `AnimSequence` exports, or a live position read at the attack frame. **Known limitation**.
4. **Titan forward axis.** *Settled by*: the Titan's locomotion or attack sequences (which way the root moves), or a lab look at it walking. **UNRESOLVED / Unresolved**.
5. **Twilla top attach offset.** *Settled by*: decoding `TopSocket` on the bottom mesh (socket bone, relative location). **UNRESOLVED / Unresolved**.
6. **Forward axis of t78, t81, t77, t80.** *Settled by*: head or muzzle bone of each skeleton, or the locomotion root track. **UNRESOLVED / Unresolved**.

## 2009 vs Cimmeria

- **2009 client**: bodies are rendered from these meshes at scale 1.0; how the 2009 server spaced melee NPCs is not known (no server binary). **ORIGINAL CLIENT VERIFIED / Original asset verified** for the meshes; spacing **UNRESOLVED / Unresolved**.
- **Cimmeria today**: chase goal 1.0 m (`COMBINED_RADII`), but the observed stop and first strike are at the 3.0 m melee reach (NY-54e): **CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed**.
- **NY-54l**: consumes `h` from the bolded forward-extent column. **RECONSTRUCTED / Reconstructed** (the per-template spacing is a reconstruction from asset geometry, not recovered behavior).
