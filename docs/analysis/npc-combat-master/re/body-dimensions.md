# Combat body dimensions per body (NM-B10)

> **Packet**: NM-B10, campaign npc-combat-master, wave R1. Finding: NF-06.
> Also covers the r3c row NM-B10 (`work-packets-r3c.md:154`); see "B10 amendment".
> **Date**: 2026-11-30
> **Status**: `TEST ONLY / NOT TESTED LIVE`. Every value here is a static read of
> cooked client packages or of the Cimmeria tree. No lab, no x64dbg, no live
> client was used.
> **Sources**: `SGWGame\CookedPC\Packages\Character\{MOB_Carnosaur, MOB_Lenny,
> MOB_Rhinolion, MOB_ScavDog, MOB_StraegisTitan, BS_HumanMale}.upk`,
> `SGWGame\Content\FRScript\{Engine.u, SGWGame.u}`, read with `tools/upk_parser.py`
> and session scratch scripts (not committed); the seeds under `db/resources/`;
> `crates/cell-combat`.
> **Related**: [collision-radii.md](collision-radii.md) (NM-B03),
> [creature-body-extents.md](../../../reverse-engineering/findings/creature-body-extents.md) (NY-54d),
> [large-creature-physics-extents.md](../../../reverse-engineering/findings/large-creature-physics-extents.md) (NR-41e),
> [being-eye-heights.md](../../../reverse-engineering/findings/being-eye-heights.md) (NA31).

## Summary

This doc gives NM-B04 static numbers per combat body, so it does not have to
guess from meshes. The 34 UU (0.34 m) cylinder radius every pawn inherits is a
script default (`Engine.u` `Default__Pawn.CollisionCylinder`, NM-B03). It is not
evidence of any creature's size.

**B10-2: none of the values below is the runtime collision radius.** The client
overrides the pawn cylinder natively through `PawnAppearanceProxy` `+0x34..+0x40`
(`0x00ebcb20` → `0x0076eb20` → `0x0061ce20`, NM-B03). The writers of those proxy
fields are identified by NM-B09: `0x00ebca30` (+0x34/+0x38) and `0x00ebca50`
(+0x3c/+0x40), ORIGINAL CLIENT VERIFIED (code); see
[appearance-proxy-size.md](appearance-proxy-size.md). They take the size from
mesh bounds, so the per-body values are STRONGLY INFERRED, and the runtime
value stays UNRESOLVED until the live read. Until then, the mesh and physics
numbers here are size evidence only.
Pawn-pawn blocking: the script default blocks (`Default__Pawn` `bBlockActors` true, see the B10 amendment); the runtime value is UNRESOLVED.

Conventions:

- 100 UU = 1 m. Export numbers are **1-based** (NY-54d and NR-41e print 0-based;
  add 1). Each 1-based number below was re-read in this packet.
- Mesh bounds are `FBoxSphereBounds` (origin, box half-extent, sphere radius),
  the first native record after the tagged properties of the `SkeletalMesh`.
  The record checks itself: sphere radius = |extent|.
- KBoxElem `X`, `Y`, `Z` are **full** box edge lengths in bone space. The box
  transform (`TM`) is not decoded (NR-41e), so a box's axis in the creature's
  frame is unknown and boxes cannot be unioned into one hull.

## Evidence classes and status labels

Each value carries an evidence class and a status label:

| Class | Status label used here |
|---|---|
| ORIGINAL CLIENT VERIFIED | Original asset verified |
| CURRENT CIMMERIA IMPLEMENTATION | Not tested (read from code and seed, not run) |
| STRONGLY INFERRED | Strongly inferred |
| RECONSTRUCTED | Reconstructed |
| UNRESOLVED | Unresolved |

## The six values per body

### 1. Skeletal mesh bounds (box and sphere)

All rows: ORIGINAL CLIENT VERIFIED, Original asset verified. Byte offset is
inside the export's serial data.

| Template | Body set (export) | Mesh (export, @byte) | Origin (UU) | Box half-extent (UU) | Sphere r (UU) |
|---|---|---|---|---|---|
| 71 Carnosaur | `BS_MOB_Carnosaur` (45) | `MOB_Carnosaur` (305, @164) | (-1.854, 22.172, 112.247) | (115.171, 284.156, 114.555) | 327.310 |
| 73 Lenny | `BS_MOB_Lenny` (78) | `Lenny` (344, @164) | (2.494, -9.331, 91.416) | (89.473, 78.245, 92.396) | 150.548 |
| 75 Rhinolion | `BS_MOB_Rhinolion00` (31) | `MOB_Rhinolion` (167, @164) | (-0.000, 25.401, 225.433) | (171.914, 451.457, 226.407) | 533.506 |
| 76 ScavDog | `BS_MOB_ScavDog` (27) | `MOB_ScavDog` (174, @188) | (0.184, 14.122, 56.885) | (45.440, 92.751, 56.601) | 117.776 |
| 79 Titan | `BS_MOB_StraegisTitan` (33) | `Mesh_StraegisTitan` (40, @164) | (-76.278, -238.980, 1783.550) | (1850.363, 1511.840, 1743.724) | 2958.053 |
| 24 human control | `BS_HumanMale` (58) | `HM_RefSkelMesh` (316, @244) | (-0.000, -1.092, 96.484) | (50.622, 16.591, 96.516) | 110.242 |

The ScavDog row is new; NY-54d had none. Its z span, 0.28-113.49 UU, matches
the 0.3-113.5 in being-eye-heights.md, which cross-checks the read.

Derived horizontal reach of the mesh from its origin (arithmetic on the row
above, in metres):

| Template | Forward axis | Forward extent | Rear extent | Side half-width | Axis evidence |
|---|---|---|---|---|---|
| 71 Carnosaur | +Y | 3.06 | 2.62 | 1.17 | STRONGLY INFERRED, bones (NY-54d) |
| 73 Lenny | +Y | 0.69 (0.88 by -Y) | 0.88 | 0.92 | STRONGLY INFERRED, bones (NY-54d) |
| 75 Rhinolion | +Y | 4.77 | 4.26 | 1.72 | STRONGLY INFERRED, bones (NY-54d) |
| 76 ScavDog | +Y | 1.07 | 0.79 | 0.46 | STRONGLY INFERRED: the longest axis is Y, as for the other quadrupeds. Bones not checked |
| 79 Titan | UNRESOLVED | x ±18.5, y ±15.1 | | | UNRESOLVED (NY-54d) |
| 24 human | +Y? | 0.16 | 0.18 | 0.51 | Reference pose: the X width includes the arms, so the side half-width overstates the body |

Side half-width includes the origin X offset (NY-54d method); the spacing
proposals below use the box half-extent alone. Check: 115.171 + 1.854 gives
1.17, 115.171 alone 1.15; 45.440 + 0.184 gives 0.46, 45.440 alone 0.45.

The Titan's bounds span z 0.40-35.27 m; it is the largest body by an order of
magnitude.

### 2. Scale the body or BodySet applies

| Scope | Read | Value | Class / status |
|---|---|---|---|
| `Engine.u` `Default__Actor` (871) | `DrawScale` | 1.0 | ORIGINAL CLIENT VERIFIED, Original asset verified |
| | `DrawScale3D` | (1, 1, 1) | ORIGINAL CLIENT VERIFIED, Original asset verified |
| `Engine.u` `Default__Pawn` (10293) | scale tags | none (inherits 1.0) | ORIGINAL CLIENT VERIFIED, Original asset verified |
| `SGWGame.u` `Default__SGWGamePawn` (536) and its subobjects 551-554 | `DrawScale`, `DrawScale3D`, `PrePivot`, `Scale`, `Scale3D`, `Translation`, `Rotation` | none | ORIGINAL CLIENT VERIFIED, Original asset verified |
| Each roster BodySet, SkeletalMesh and PhysicsAsset (exports above) | same tag set | none | ORIGINAL CLIENT VERIFIED, Original asset verified |
| ScavDog `MOB_ScavDog_00` `BodyComponent` (26) | same tag set | none | ORIGINAL CLIENT VERIFIED, Original asset verified |
| `entity_templates`, `body_sets` seeds | scale column | none exists | CURRENT CIMMERIA IMPLEMENTATION |

So the effective static scale is **1.0** for every roster body: the script
default is 1.0 and no package or seed read here overrides it (STRONGLY INFERRED for those
sources only: a native writer, a map placement or a Kismet action could
change it, and none of the three was searched; they stay unexamined, so this
is not evidence against a runtime rescale). `Default__SGWGamePawn` has no mesh-component subobject, so
`Mesh.Scale` and `Mesh.Translation` come from the engine class default, not
from SGW script. This closes NY-54d open questions 1 and 2 for the static data;
a runtime rescale stays UNRESOLVED (C15: not searched natively; needs the
NM-B09 writer hunt).

### 3. Physics asset body extents

ORIGINAL CLIENT VERIFIED, Original asset verified for every count and edge
length. Each body is one `KBoxElem`. "Largest edge" is the biggest single
`X`/`Y`/`Z` across the asset; "h" is half of it, in metres.

| Template | PhysicsAsset (export) | Bodies (RB_BodySetup exports) | Largest box (export, bone, X × Y × Z UU) | Largest edge h (m) |
|---|---|---|---|---|
| 71 Carnosaur | `MOB_Carnosaur_Physics` (48) | 64 (114-176; that range holds 63 exports, the 64th is not identified here: UNRESOLVED, recount before reuse) | 145/156 `Bip01_L/R_Thigh` 48.927 × 25.706 × 86.357; head 176 is 36.262 × 80.590 × 27.642 | 0.43 |
| 73 Lenny | `Lenny_Physics` (83) | 41 (152-192) | 166 `Bone_RWing01` 79.250 × 155.442 × 84.280; body 152 is 90.367 × 97.194 × 95.934 | 0.78 (body 0.49) |
| 75 Rhinolion | `MOB_Rhinolion_Physics` (38) | 32 (72-102; that range holds 31 exports, the 32nd is not identified here: UNRESOLVED, recount before reuse) | 99 `Bip01_Head` 377.029 × 346.661 × 367.685 | 1.89 |
| 76 ScavDog | `ScavDog_Physics` (36) | 33 (71-103) | 99 `Bip01_Head` 103.492 × 33.067 × 50.426; spine1 93 is 59.162 × 51.035 × 43.478 | 0.52 |
| 79 Titan | `Mesh_StraegisTitan_Physics` (36) | 1 (39) | 39 `Leg01` 834.711 × 617.691 × 2094.359 | 10.47 (X 4.17, Y 3.09) |
| 24 human | `HM_RefSkelMesh_Physics` (120) | 42 | 182/186 `Bip01_L/R_Thigh` 23.918 × 18.65 × 50.821 | 0.25 |

Notes:

- The Lenny package holds 65 `RB_BodySetup` exports; 41 belong to
  `Lenny_Physics`. The rest belong to the LennyBaby asset and are excluded.
- The Carnosaur's largest single edge is the thigh (86.357), not the head
  (80.590) that NR-41e named as its largest box. NR-41e ranked by box, this
  table ranks by edge; both reads agree byte for byte.
- The Titan's 4.2 m half-width that the seeded reach uses is half of `X`
  (834.711). Its `Z` edge, 20.9 m, is larger. Which axis is horizontal needs
  the `TM` decode: UNRESOLVED.
- New reads in this packet: Lenny, ScavDog and human. Carnosaur, Rhinolion
  and Titan re-read and match NR-41e.

### 4. Attack reach implied by the attack clip

The clip metadata is ORIGINAL CLIENT VERIFIED, Original asset verified. The
**reach** is UNRESOLVED for every body: reading it needs the compressed bone
tracks (root and striking bone translation at the hit frame). C15: not
decoded; would need an `AnimSequence` raw-track decoder, which no tool in
`tools/` provides.

| Template | Attack clip (AnimSequence export: `SequenceName`, length s, frames) | Which clip the server's ability plays |
|---|---|---|
| 71 Carnosaur | 32 `Attack1` 1.667 s, 50 f, `RateScale` 0.9; 30/37 `RAttack1` 2.0 s, 60 f | UNRESOLVED (983 Bite, event set 300) |
| 73 Lenny | 46 `sMAttack1` 0.867 s, 26 f (also 56/65 `Lenny_MAttack_FINAL`); 39 `sRAttack1` 2.2 s | UNRESOLVED (1433 Mob Strike, event set 300) |
| 75 Rhinolion | 26 `Attack1` 2.0 s, 60 f | UNRESOLVED (1433, event set 300) |
| 76 ScavDog | 17 `sAttack1` 1.133 s, 34 f | UNRESOLVED (1433, event set 300) |
| 79 Titan | 28 `DMelee_FINAL` 5.0 s, 150 f; 29 `DRAttack_FINAL` 4.333 s | UNRESOLVED (3500 Titan Melee) |
| 24 human | `BS_HumanMale.upk` holds no `AnimSequence` | UNRESOLVED (C15: the human AnimSet package was not located) |

No root-motion tag (`bHasRootMotion`, `RootMotion`) was found on any of these
clips (ORIGINAL CLIENT VERIFIED for the absence of the tag). In UE3 the root
motion mode is set on the playing `AnimNodeSequence`, not the clip, so this
does not show whether an attack lunges: UNRESOLVED.

### 5. Seeded server radius or reach today

All rows: CURRENT CIMMERIA IMPLEMENTATION, Not tested (read from code and seed
at `228cab1cc`; not run).

| Template | Melee ability (`abilities.sql`) | Melee reach used | Chase stop | Body radius |
|---|---|---|---|---|
| 71 | 983 Bite: `is_ranged` false, max range 0 | 3.0 m (`NPC_MELEE_RANGE`) | 1.0 m | none |
| 73 | 1433 Mob Strike: `is_ranged` false, max 0 | 3.0 m | 1.0 m | none |
| 75 | 1433 | 3.0 m | 1.0 m | none |
| 76 | 1433 (ability set 6) | 3.0 m | 1.0 m | none |
| 79 | 3500 Titan Melee: `is_ranged` false, max 0 | 7.2 m (`npc_melee_reach` row) | 1.0 m | none |
| 24 | per its ability set (not a melee roster body) | 3.0 m | 1.0 m | none |

Chase stop is `stop_distance(min_range, max_range)` (`policy.rs:58`): 1.0 m for
every row here because abilities 983, 1433 and 3500 have `min_range` 0; a larger
minimum raises it. Row 24's 3.0 / 1.0 is the generic default, not read from its
ability set.

- `NPC_MELEE_RANGE = 3.0`: `crates/cell-combat/src/cell/combat/threat/aggro.rs:112`.
- `COMBINED_RADII = 1.0`, the chase stop distance:
  `crates/cell-combat/src/cell/service/npc_ai/chase/policy.rs:15`.
- Per-template override: `resources.npc_melee_reach`, seeded by
  `db/resources/Entities/Seed/npc_melee_reach.sql`; its only row is
  `(79, 7.2)`, looked up by `npc_ai/melee_reach.rs`. The seed's own label is
  STRONGLY INFERRED (3.0 m plus the Titan's 4.2 m box half-width).
- No seed or code stores a per-body radius. Every NPC uses the same 1.0 m
  combined radii.

### 6. Source export and evidence class

Each table above names its export (1-based) and class in the row or the
table's lead-in. The packages are under `CookedPC\Packages\Character\`; the
script defaults are in `Content\FRScript\`.

## B10-1: one row per body

| Template | 1. Mesh box / sphere (UU) | 2. Scale | 3. Physics largest edge h | 4. Clip reach | 5. Server reach / stop | Exports |
|---|---|---|---|---|---|---|
| 71 Carnosaur | ±115 × ±284 × ±115, r 327 | 1.0 | 0.43 m | UNRESOLVED (`Attack1` 1.667 s) | 3.0 / 1.0 | 45, 305, 48, 32 |
| 73 Lenny | ±89 × ±78 × ±92, r 151 | 1.0 | 0.78 m | UNRESOLVED (`sMAttack1` 0.867 s) | 3.0 / 1.0 | 78, 344, 83, 46 |
| 75 Rhinolion | ±172 × ±451 × ±226, r 534 | 1.0 | 1.89 m | UNRESOLVED (`Attack1` 2.0 s) | 3.0 / 1.0 | 31, 167, 38, 26 |
| 76 ScavDog | ±45 × ±93 × ±57, r 118 | 1.0 | 0.52 m | UNRESOLVED (`sAttack1` 1.133 s) | 3.0 / 1.0 | 27, 174, 36, 17 |
| 79 Titan | ±1850 × ±1512 × ±1744, r 2958 | 1.0 | 10.47 m (X 4.17) | UNRESOLVED (`DMelee_FINAL` 5.0 s) | 7.2 / 1.0 | 33, 40, 36, 28 |
| 24 human | ±51 × ±17 × ±97, r 110 | 1.0 | 0.25 m | UNRESOLVED (no clip in package) | 3.0 / 1.0 | 58, 316, 120, none |

Exports column: BodySet, SkeletalMesh, PhysicsAsset, attack AnimSequence.
Classes: columns 1-3 ORIGINAL CLIENT VERIFIED (scale: STRONGLY INFERRED as the
runtime value); column 4 UNRESOLVED; column 5 CURRENT CIMMERIA IMPLEMENTATION.

## B10 amendment (r3c): pawn-pawn blocking and hover

Status: static read of the same packages (scratch scan of every export's tagged
properties, not committed). Bool tags are read from the raw tag bytes (the `upk_parser.py` tagged-property
reader loses sync on them). The effective value can still be overridden
natively, not read. Not tested live.

### (a) Pawn-pawn blocking

Pawn class: `Default__SGWGamePawn` (536, `SGWGame.u`; collision component 552)
with subobjects 551-554, and `Default__Pawn` (10293, `Engine.u`). Archetype:
each template's BodySet, SkeletalMesh and PhysicsAsset.

| Template | Collision flags read (export, 1-based) | Value | Evidence class | Status label |
|---|---|---|---|---|
| 71 Carnosaur | `Default__Pawn` (10293): `bCollideActors` 1, `bBlockActors` 1, `bCollideWorld` 1; `Default__Pawn.CollisionCylinder` (12550): `CollideActors` 1, `BlockActors` 1, `BlockZeroExtent` 0, `BlockNonZeroExtent` 0; 536, 551-554 and BodySet 45, SkeletalMesh 305, PhysicsAsset 48 set none of them (554 `TargetingCylinder`: `CollideActors` 1, `BlockNonZeroExtent` 0) | Blocks other pawns by script default (`bBlockActors` true) | ORIGINAL CLIENT VERIFIED (script default); effective runtime value UNRESOLVED | Original asset verified (script default); runtime override Unresolved |
| 73 Lenny | `Default__Pawn` (10293): `bCollideActors` 1, `bBlockActors` 1, `bCollideWorld` 1; `Default__Pawn.CollisionCylinder` (12550): `CollideActors` 1, `BlockActors` 1, `BlockZeroExtent` 0, `BlockNonZeroExtent` 0; 536, 551-554 and BodySet 78, SkeletalMesh 344, PhysicsAsset 83 set none of them (554 `TargetingCylinder`: `CollideActors` 1, `BlockNonZeroExtent` 0) | Blocks other pawns by script default (`bBlockActors` true) | ORIGINAL CLIENT VERIFIED (script default); effective runtime value UNRESOLVED | Original asset verified (script default); runtime override Unresolved |
| 75 Rhinolion | `Default__Pawn` (10293): `bCollideActors` 1, `bBlockActors` 1, `bCollideWorld` 1; `Default__Pawn.CollisionCylinder` (12550): `CollideActors` 1, `BlockActors` 1, `BlockZeroExtent` 0, `BlockNonZeroExtent` 0; 536, 551-554 and BodySet 31, SkeletalMesh 167, PhysicsAsset 38 set none of them (554 `TargetingCylinder`: `CollideActors` 1, `BlockNonZeroExtent` 0) | Blocks other pawns by script default (`bBlockActors` true) | ORIGINAL CLIENT VERIFIED (script default); effective runtime value UNRESOLVED | Original asset verified (script default); runtime override Unresolved |
| 76 ScavDog | `Default__Pawn` (10293): `bCollideActors` 1, `bBlockActors` 1, `bCollideWorld` 1; `Default__Pawn.CollisionCylinder` (12550): `CollideActors` 1, `BlockActors` 1, `BlockZeroExtent` 0, `BlockNonZeroExtent` 0; 536, 551-554 and BodySet 27, SkeletalMesh 174, PhysicsAsset 36 set none of them (554 `TargetingCylinder`: `CollideActors` 1, `BlockNonZeroExtent` 0) | Blocks other pawns by script default (`bBlockActors` true) | ORIGINAL CLIENT VERIFIED (script default); effective runtime value UNRESOLVED | Original asset verified (script default); runtime override Unresolved |
| 79 Titan | `Default__Pawn` (10293): `bCollideActors` 1, `bBlockActors` 1, `bCollideWorld` 1; `Default__Pawn.CollisionCylinder` (12550): `CollideActors` 1, `BlockActors` 1, `BlockZeroExtent` 0, `BlockNonZeroExtent` 0; 536, 551-554 and BodySet 33, SkeletalMesh 40, PhysicsAsset 36 set none of them (554 `TargetingCylinder`: `CollideActors` 1, `BlockNonZeroExtent` 0) | Blocks other pawns by script default (`bBlockActors` true) | ORIGINAL CLIENT VERIFIED (script default); effective runtime value UNRESOLVED | Original asset verified (script default); runtime override Unresolved |
| 24 human | `Default__Pawn` (10293): `bCollideActors` 1, `bBlockActors` 1, `bCollideWorld` 1; `Default__Pawn.CollisionCylinder` (12550): `CollideActors` 1, `BlockActors` 1, `BlockZeroExtent` 0, `BlockNonZeroExtent` 0; 536, 551-554 and BodySet 58, SkeletalMesh 316, PhysicsAsset 120 set none of them (554 `TargetingCylinder`: `CollideActors` 1, `BlockNonZeroExtent` 0) | Blocks other pawns by script default (`bBlockActors` true) | ORIGINAL CLIENT VERIFIED (script default); effective runtime value UNRESOLVED | Original asset verified (script default); runtime override Unresolved |

`Default__CylinderComponent` (2848) sets `BlockZeroExtent` and `BlockNonZeroExtent` true; `Default__Pawn.CollisionCylinder` overrides both to false and keeps `BlockActors` and `CollideActors` true. The script default therefore blocks pawn-pawn. The client can override it natively through the `PawnAppearanceProxy` path (B10-2), so whether the running pawn blocks stays UNRESOLVED: next source is the native `APawn` default or NM-B09.

### (b) Hover and flight

| Template | Physics mode | Hover height | Export | Evidence class | Status label |
|---|---|---|---|---|---|
| 69 Goauld Drone | UNRESOLVED (no per-body flight tag; `PHYS_Flying` is in `SGWGame.u` names with no link to this body) | UNRESOLVED (no hover or float height tag in `MOB_Goauld_Drone.upk`) | BodySet 46, PhysicsAsset 57 | UNRESOLVED | Unresolved (next source: the script or native code that sets the drone's physics mode) |
| 81 Ancient Drone | UNRESOLVED (no per-body flight tag; `PHYS_Flying` as above) | UNRESOLVED (no hover or float height tag in `MOB_AncientDrone.upk`) | BodySet 36, PhysicsAsset 43 | UNRESOLVED | Unresolved (next source: as for 69) |
| 1396 Goauld Drone | UNRESOLVED (same body as 69) | UNRESOLVED (same body as 69) | BodySet 46, PhysicsAsset 57 | UNRESOLVED | Unresolved (next source: as for 69) |

## Spacing proposals for NM-B04 (RECONSTRUCTED)

Status: Reconstructed. These are candidates derived from the static numbers
above. They are not the client's collision radius (B10-2), and none is tested.

| Template | Candidate body radius (smaller horizontal mesh half-extent) | Candidate melee reach (3.0 m + forward extent) | Note |
|---|---|---|---|
| 71 Carnosaur | 1.15 m | 6.06 m | |
| 73 Lenny | 0.78 m | 3.69 m (3.88 m by -Y) | |
| 75 Rhinolion | 1.72 m | 7.77 m | |
| 76 ScavDog | 0.45 m | 4.07 m | |
| 79 Titan | UNRESOLVED | 7.2 m (keep the seeded value) | Bounds include the whole rig; axis unknown |
| 24 human | UNRESOLVED (the 0.34 m script default stays only as the current placeholder; mesh depth 0.17 m, width 0.51 m includes the arms) | 3.0 m (unchanged) | The width includes the arms |

- Chase stop candidate: attacker radius + target radius in place of the flat
  1.0 m, with a player at 0.34 m. Example: Rhinolion versus a player would stop
  at 2.06 m instead of 1.0 m.
- The forward extent is measured from the pawn origin to the mesh front, so
  "3.0 m + forward extent" assumes the 3.0 m was meant from the body's face.
  That intent is UNRESOLVED.
- Mesh bounds cover the reference pose, including tails, wings and limbs, so
  they overstate the body. A bone-space physics hull would be tighter but
  needs the `TM` decode.

## Open items (C15)

| Item | C15 status | What would resolve it |
|---|---|---|
| Runtime collision radius (proxy `+0x34..+0x40` writer) | Not found; NM-B09 owns the hunt | NM-B09 writer address, or a lab read of the cylinder on a live Rhinolion |
| Physics box `TM` (axis and offset of each box) | Not decoded | An `FMatrix` read at byte 124 of each `RB_BodySetup`, validated against bone positions |
| Attack-clip reach | Not decoded | An `AnimSequence` compressed-track decoder; the hit frame from the ability event set |
| Which clip event set 300 plays | Not searched | Trace the ability event set to its animation name in the client |
| Titan forward axis | Not resolved (NY-54d) | Bone positions of `Mesh_StraegisTitan` |
| ScavDog forward axis by bones | Not checked | Bone positions of `MOB_ScavDog`, as NY-54d did for the others |
| Human attack clips | Package not located | Find the AnimSet the human body sets reference |
| Runtime rescale by map, Kismet or native code | Not searched | Map placement reads for these templates; the NM-B09 native pass |
| Pawn-pawn blocking (r3c NM-B10 a): native override of the script default (`bBlockActors` true) | Script default read; runtime override not read | The native `APawn` default, or the NM-B09 native pass |
| Hover or flight mode of templates 69, 81, 1396 (r3c NM-B10 b) | UNRESOLVED; no hover or float height tag | The script or native code that sets `PHYS_Flying` for these pawns |

## Method

- Scratch scripts in the session scratchpad (not committed) used
  `tools/upk_parser.py` `PackageReader` for the name and export tables, then
  scanned each export's serial bytes for tag headers (`name`, `type`, `size`,
  `array index`) of the wanted property names.
- Mesh bounds: the first 28-byte window whose sphere radius equals |extent|
  within 0.1%.
- Physics: the `PhysicsAsset`'s `BodySetup` array gives the body exports; each
  body's `BoneName` and float tags `X`, `Y`, `Z` give the box.
- Pawn defaults: every export whose path starts with `Default__SGWGamePawn` in
  `SGWGame.u`, and `Default__Actor` and `Default__Pawn` in `Engine.u`.
- Bool flags: the raw tag (name, `BoolProperty`, size 0, array index 0, one value byte).
