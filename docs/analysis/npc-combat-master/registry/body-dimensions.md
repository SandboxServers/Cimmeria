# NPC combat master: per-body dimension table (NM-B15, OD-4)

> **Type:** reference. **Audience:** the NM-B04 and NM-B12 implementers, NM-T06, and the per-NPC dossier owners. **Last updated:** 2026-12-06. **Packet:** NM-B15 ([work-packets-add5b.md](../work-packets-add5b.md)), answering OD-4 ([owner-decisions.md](../owner-decisions.md), [addendum-5-disposition.md](../addendum-5-disposition.md)). **Result:** a document read of the cooked client packages and of the repo. Nothing here was tried in the game or the lab. **Not tested in the game.**

OD-4 asks for one set of dimensions per body, not one radius for every NPC. This table gives seven separate quantities for each body. Each cell has a value or `UNRESOLVED`, an evidence label (contract C2) and a source key from [Sources](#sources).

Labels are abbreviated in the cells:

| Code | Label |
|---|---|
| O | ORIGINAL CLIENT VERIFIED |
| C | CURRENT CIMMERIA IMPLEMENTATION |
| S | STRONGLY INFERRED |
| R | RECONSTRUCTED |
| U | UNRESOLVED |

No cell is EARLIEST LEGACY DATA: the legacy server has no per-body dimension.

## How each quantity is defined

All values are in metres (100 UU = 1 m). The effective static scale is 1.0 for every listed template: the seed has no scale column, and no runtime rescale was found ([re/body-dimensions.md](../re/body-dimensions.md), NM-B10).

1. **Visual dimensions.** The mesh bounding box from the cooked package, written as width (X) × length (Y) × height (Z). These are the full box edges, 2 × the stored half-extent. The bounds are read from the package (O). Where the box does not start at the floor, the Z span is given too.
2. **Collision extents.** The cylinder radius and half-height that the client's appearance proxy writes. The client code computes radius = 0.5 × max(halfX, halfY) and height = halfZ from the mesh box unioned with the mesh origin (writer `0x00ebca30`, constant 0.5 at `0x01816a8c`; [re/appearance-proxy-size.md](../re/appearance-proxy-size.md), NM-B09). The formula is client code (O), but the value for each body is S: it applies the formula to the package bounds, and no live cylinder was read. Where the physics asset is known, its largest box half-edge is also given and labelled `R (physics extent)`, as OD-4 requires. The widening vector at `M+0x64` is STRONGLY INFERRED to be `USkeletalMesh.Origin`, which NY-54d read as (0, 0, 0) for its meshes; it was not read for 4, 72, 34 and 210 (B09).
3. **Effective melee reach.** The distance at which the server lets an NPC's melee land. The current value is C. The original server value is U: it is not in the client, and no attack-clip decoder exists. The proposal is R: 3.0 m plus the body's forward extent (origin.y + extent.y along mesh +Y), as NM-B10 defined it.
4. **Attack origin.** The height used for the NPC's line-of-sight and attack ray. The current value is `body_sets.eye_height` (C). The original attack socket is U: no projectile or trace socket was traced.
5. **Navigation clearance.** The radius the path must clear. The current value is the navmesh agent radius baked into the mesh file, 0.6 m on castle.nav (C), the same for every body on one mesh; other maps UNRESOLVED. The body needs its collision radius (column 2, S). `over` marks a body whose radius exceeds 0.6 m, so its paths can graze walls.
6. **Stop distance.** How far from its target a chasing NPC stops. The current value is `stop_distance(min_range, max_range)` = max(min_range, 1.0) capped at max_range, so 1.0 m for a melee ability (C). The proposal is R: the body's radius plus the target's radius, using the human male player radius 0.25 m (template 24 row).
7. **NPC-to-NPC spacing.** The gap two NPCs keep. The current server keeps none (C). The proposal is R: a pair keeps r_a + r_b, so each body contributes its own radius (column 2). Pawn-pawn blocking in the client is on by script default (`bBlockActors` true); the native override was not read (NM-B10, U).

## Table

`fwd` is the forward extent used for the reach proposal. `r` is the column 2 radius.

In this table, "now" is the value at NM-B15 time, before NM-B04 (2026-12-05). What NM-B04 applied is in [Server use](#server-use) and in the seed.

| Tid | Body set and mesh | 1 Visual W×L×H | 2 Collision r / half-height | 3 Melee reach | 4 Attack origin | 5 Nav clearance | 6 Stop distance | 7 Spacing (own share) |
|---|---|---|---|---|---|---|---|---|
| 76 | `MOB_ScavDog.BS_MOB_ScavDog` | 0.91×1.86×1.13 (O, B10) | 0.46 / 0.57 (S, B09); physics 0.52 (R physics extent, B10) | at B15 3.0 (C, K1), NM-B04 seeded 4.07 (3.61 + 0.46); proposal 4.07, fwd 1.07 (R, B10); original U | 1.01 (C, E); mesh top 1.13 (O, Z) | needs 0.46 (S); 0.6 on castle.nav (C, N) | at B15 1.0 (C, D), NM-B04 route goal 1.0 (0.46 + 0.25 = 0.71, floored at 1.0); proposal 0.71 (R) | 0.46 (R) |
| 77 | `MOB_StraegisBeacon.BS_MOB_StraegisBeacon` | 2.18×2.62×5.90, Z 0.52–6.42 (O, Y) | 0.66 / 3.21 (S, F); physics 0.48 (R physics extent, Q) | now 3.0 (C, K1); proposal 4.31, fwd 1.31, axis S (R, Y); original U | 6.30 (C, E); original U | needs 0.66, over (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 0.91 (R) | 0.66 (R) |
| 78 | `MOB_StraegisFighter.BS_MOB_StraegisFighter` | 2.39×2.25×2.57, Z 0.20–2.77 (O, Y) | 0.60 / 1.39 (S, F); physics at least 0.72 (R physics extent, Q; 5 of 6 boxes read, export 1737 not decoded, see open items) | now 3.0 (C, K1); proposal 3.74, fwd 0.74, axis S (R, Y); original U | 2.65 (C, E); original U | needs 0.60 (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 0.85 (R) | 0.60 (R) |
| 79 | `MOB_StraegisTitan.BS_MOB_StraegisTitan` | 37.01×30.24×34.87 (O, B10) | 9.25 / 17.64 (S, B09); physics: largest box half-edge 10.47 is the Z edge, horizontal X half-edge 4.17, axis UNRESOLVED (R physics extent, B10) | now 7.2 (S, K2); proposal U (forward axis U, Y); original U | 35.15 (C, E); original U | needs 9.25, over (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 9.50 (R), above the current reach 7.2: NM-B04 caps it below reach: stop 4.45 m from the 4.2 m body (Server use, quantity 6) | 9.25 (R) |
| 80 | `MOB_TwillaTree.BS_MOB_TwillaTree` | bottom 3.41×2.94×4.29; top 5.01×4.28×7.01, Z 2.89–9.90 (O, Y) | bottom 0.85 / 2.14; top 1.25 (S, F); physics bottom 1.62, top 0.74 (R physics extent, Q); which mesh feeds the proxy U | now 3.0 (C, K1); proposal 4.51, fwd 1.51, axis S (R, Y); original U | 4.12 (C, E); original U | needs 0.85 to 1.25, over (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 1.10 (R, bottom) | 0.85 (R, bottom) |
| 81 | `MOB_AncientDrone.MOB_AncientDrone_BS` | 2.67×1.56×2.43, Z 2.03–4.45 (O, Y) | 0.67 / 2.23 (S, F); physics 0.79 (R physics extent, Q) | now 3.0 (C, K1); proposal 4.06, fwd 1.06, axis S (R, Y); original U | 4.33 (C, E); mesh top 4.45 (O, Z) | needs 0.67, over (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 0.92 (R) | 0.67 (R) |
| 70 | `MOB_BattleWalker.BS_MOB_BattleWalker` | 2.98×5.88×3.14 (O, Y) | 1.47 / 1.57 (S, F); physics 1.06 (R physics extent, P) | now 3.0 (C, K1); proposal 6.95, fwd 3.95 (R, Y); original U | 3.00 (C, E); original U | needs 1.47, over (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 1.72 (R) | 1.47 (R) |
| 71 | `MOB_Carnosaur.BS_MOB_Carnosaur` | 2.30×5.68×2.29 (O, B10) | 1.42 / 1.15 (S, B09); physics 0.43 (R physics extent, B10) | now 3.0 (C, K1); proposal 6.06, fwd 3.06 (R, B10); original U | 2.15 (C, E); original U | needs 1.42, over (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 1.67 (R) | 1.42 (R) |
| 72 | `MOB_Horden.BS_MOB_Horden` | 1.96×5.93×1.80 (O, A) | 1.48 / 0.90 (S, F); physics U (the package has no PhysicsAsset export, A) | now 3.0 (C, K1); proposal U (forward axis not checked by bones); original U | 1.68 (C, E); original U | needs 1.48, over (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 1.73 (R) | 1.48 (R) |
| 73 | `MOB_Lenny.BS_MOB_Lenny` | 1.79×1.56×1.85 (O, B10) | 0.45 / 0.92 (S, B09); physics 0.78, body 0.49 (R physics extent, B10) | now 3.0 (C, K1); proposal 3.69, fwd 0.69 (R, B10); original U | 1.72 (C, E); original U | needs 0.45 (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 0.70 (R) | 0.45 (R) |
| 74 | `MOB_AMBRat.BS_MOB_Rat` | 0.36×1.15×0.27 (O, Y) | 0.29 / 0.14 (S, F); physics 0.09 (R physics extent, Q) | now 3.0 (C, K1); proposal 3.38, fwd 0.38 (R, Y); original U | 0.15 (C, E); mesh top 0.27 (O, Z) | needs 0.29 (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 0.54 (R) | 0.29 (R) |
| 75 | `MOB_Rhinolion.BS_MOB_Rhinolion00` | 3.44×9.03×4.53 (O, B10) | 2.26 / 2.26 (S, B09); physics 1.89 (R physics extent, B10) | now 3.0 (C, K1); proposal 7.77, fwd 4.77 (R, B10); original U | 4.40 (C, E); original U | needs 2.26, over (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 2.51 (R) | 2.26 (R) |
| 4 | `MOB_CA_DroneTank.BS_MOB_DroneFlyer`, mesh `CADRoneFlyer` | 1.60×2.06×1.70, Z 1.73–3.43 (O, A) | 0.51 / 1.72 (S, F); physics 0.97 (R physics extent, Q) | now 3.0 (C, K1); proposal 4.07, fwd 1.07, axis S (R, A); original U | 3.31 (C, E); mesh top 3.43 (O, Z) | needs 0.51 (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 0.76 (R) | 0.51 (R) |
| 145 | `MOB_CA_DroneTank.BS_MOB_DroneFlyer`, mesh `CADRoneFlyer` | same as 4 (see [look-alikes](#look-alike-bodies)) | same as 4 | same as 4 | same as 4 | same as 4 | same as 4 | same as 4 |
| 69 | `MOB_Goauld_Drone.MOB_Goauld_Drone`, mesh `MOB_GoauldDrone00` | 2.49×2.56×1.78, Z 1.85–3.63 (O, Y) | 0.64 / 1.81 (S, F); physics 0.82 (R physics extent, Q) | now 3.0 (C, K1); proposal 4.42, fwd 1.42 (R, Y); original U | 3.51 (C, E); mesh top 3.63 (O, Z) | needs 0.64, over (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 0.89 (R) | 0.64 (R) |
| 1396 | `MOB_Goauld_Drone.MOB_Goauld_Drone`, mesh `MOB_GoauldDrone00` | same as 69 (see [look-alikes](#look-alike-bodies)) | same as 69 | same as 69 | same as 69 | same as 69 | same as 69 | same as 69 |
| 15 | `BS_HumanMale.BS_HumanMale`, base `HM_RefSkelMesh` | base mesh 1.01×0.33×1.93 (O, B10) | 0.25 / 0.97 (S, B09); physics 0.25 (R physics extent, B10) | now 3.0 (C, K1) for a melee ability; proposal 3.16, fwd 0.16 (R, B10); original U | 1.81 (C, E); mesh top 1.93 (O, Z) | needs 0.25 (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 0.50 (R) | 0.25 (R) |
| 24 | `BS_HumanMale.BS_HumanMale`, base `HM_RefSkelMesh` | same as 15 (see [look-alikes](#look-alike-bodies)) | same as 15 | same as 15 | same as 15 | same as 15 | same as 15 | same as 15 |
| 34 | `BS_JaffaMale.BS_JaffaMale`, base `JM_RefSkelMesh` | base mesh 1.35×0.47×2.24 (O, A) | 0.34 / 1.12 (S, F); physics 0.26 (R physics extent, Q) | now 3.0 (C, K1) for a melee ability; proposal 3.23, fwd 0.23 (R, A); original U | 2.12 (C, E); mesh top 2.24 (O, Z) | needs 0.34 (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 0.59 (R) | 0.34 (R) |
| 105 (Unas) | `BS_JaffaMale.BS_JaffaMale` with `AR_J_Unas` armour, base `JM_RefSkelMesh` | base as 34 (O, A); armour bounds U | base 0.34 / 1.12 (S, F); armour U | as 34 (R); original U | 2.12 (C, E); original U | needs 0.34 or more (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 0.59 (R) | 0.34 (R) |
| 210 | `BS_GoauldMale.BS_GoauldMale`, base `GM_RefSkelMesh` | base mesh 1.02×0.33×2.11 (O, A) | 0.26 / 1.05 (S, F); physics 0.26 (R physics extent, Q) | now 3.0 (C, K1) for a melee ability; proposal 3.14, fwd 0.14 (R, A); original U | 1.99 (C, E); mesh top 2.11 (O, Z) | needs 0.26 (S); 0.6 on castle.nav (C, N) | now 1.0 (C, D); proposal 0.51 (R) | 0.26 (R) |
| 211 | `BS_GoauldMale.BS_GoauldMale`, base `GM_RefSkelMesh` | base mesh as 210 (O, A); armour differs, composited bounds U (see [look-alikes](#look-alike-bodies)) | base mesh as 210 (O, A); armour differs, composited bounds U | as 210, from the base mesh | as 210, from the base mesh | as 210, from the base mesh | as 210, from the base mesh | as 210, from the base mesh |

The Unas body is template 105 (`Unas_1`). Templates 106 to 110 and 132 to 137 are the other Unas rows; 132 to 137 use `BS_JaffaFemale`, which this packet did not read.

### Cells that need a note

- **Melee reach on ranged humanoids (15, 24, 34, 105, 210, 211).** These templates mostly attack with ranged abilities, which use the ability's own range, not this reach. The melee reach applies only to their melee abilities.
- **Collision union with the origin.** The proxy unions the bounds box with the mesh origin. For bodies whose box starts above the floor (4, 69, 77, 78, 80 top, 81, 79), the half-height covers the floor to the box top, so it is larger than the box half-extent. For example, 4 has a box half-extent of 0.85 m (1.70 m tall) but a 1.72 m half-height. The X/Y radius is unchanged for every listed body, because every X and Y box range contains 0. This applies the B09 formula; no live cylinder was read (S).
- **Twilla Tree 80** has two meshes, a bottom (`MOB_TwillaTree`) and an upper half ([re/twilla-upper-half.md](../re/twilla-upper-half.md)). Which mesh the composited proxy path (`0x00eb48e0`) measures is U, so both radii are given. The proposal columns use the bottom.
- **Horden 72** has no row in [npc-completion.md](npc-completion.md) (that file says so), so it gets no link there. Its box origin is at Y −1.51 m, which may mean a long tail behind the root. Its forward axis was not checked by bones, so no reach proposal is given.
- **Titan 79.** Its reach of 7.2 m was the only row in `npc_melee_reach` when this packet was written (S, seeded by an earlier packet); NM-B04 now stores it as reach 3.0 + body radius 4.2. Its forward axis is U (NY-54d), so no forward-extent proposal is given.
- **Armoured humanoids (15, 24, 34, 105, 210, 211).** Columns 1 and 2 are the base reference mesh. The seed adds armour components, and whether they enlarge the composited bounds is UNRESOLVED (see the armour open item).

## Look-alike bodies

OD-4 and B15-3 forbid sharing a value between look-alike bodies without evidence. These are the pairs that share values here and the evidence for each, all read from the current seed (C) and the packages (O):

| Pair | Evidence for sharing | What could still differ |
|---|---|---|
| PRU 4 and 145 | Same `body_set` `MOB_CA_DroneTank.BS_MOB_DroneFlyer` and the same `components` `{MOB_CA_DroneTank.MOB_DroneFlyer00}` in `entity_templates.sql`. Both use the flyer mesh `CADRoneFlyer`, not `CADroneTank` (0.91 m collision radius; that is template 1563's body). | A runtime scale or map placement scale (not searched) |
| Drone 69 and 1396 | Same `body_set` `MOB_Goauld_Drone.MOB_Goauld_Drone` and the same `components` `{MOB_Goauld_Drone.MOB_Goauld_Drone00}` (69 in `entity_templates.sql`, 1396 in `entity_templates_debug_area_roster.sql`) | As above. The hover mode of both is U (NM-B10) |
| Human 15 and 24 | Same `body_set` `BS_HumanMale.BS_HumanMale` and the same armour components. Only the weapon differs (`WP_Pistol_1A` versus `WP_SMG_1A`). | Whether an attached weapon mesh enters the proxy bounds is U |
| Goa'uld 210 and 211 | Same `body_set` `BS_GoauldMale.BS_GoauldMale` | Components differ in the seed: 210 wears `AR_G_Praxis` armour, 211 wears none and has `BS_GM_Hair_03` and `BS_GM_Head_00`. Both columns 1 and 2 are the base mesh only; composited bounds U |

These pairs do **not** share values, despite looking alike:

- **Ancient Drone 81** versus Goa'uld Drone 69: different packages and meshes. The radius is 0.67 m versus 0.64 m, and the half-height 2.23 m versus 1.81 m.
- **BattleWalker 70** versus the PRU or DroneTank: a different package and mesh, with a radius of 1.47 m.
- **Jaffa 34 and Unas 105** share the base mesh, but the Unas armour (`AR_J_Unas`) was not read, so the Unas cells say `base` and leave the armour U.

## Sources

| Key | Source | Tree or file read | Label |
|---|---|---|---|
| A | This packet's offline read of mesh bounds: the 7-float box (origin, half-extent, sphere radius) at serial byte 132 to 240 of each `SkeletalMesh` export, found where the sphere radius equals the extent's length within 0.1% | Copies in the session scratchpad of `MOB_CA_DroneTank.upk` (export 261 `CADRoneFlyer`), `MOB_Horden.upk` (export 6), `BS_JaffaMale.upk` (export 267 `JM_RefSkelMesh`) and `BS_GoauldMale.upk` (export 263 `GM_RefSkelMesh`), from `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC\Packages\Character`. Read with `tools/upk_parser.py` `PackageReader`; nothing written to the client tree; no bytes committed | O (bounds) |
| B09 | [re/appearance-proxy-size.md](../re/appearance-proxy-size.md) (NM-B09): the proxy formula and the per-body radii for 71, 73, 75, 76, 79 and 24 | `SGW.exe` in Ghidra | formula O (code); values S |
| F | The B09 formula applied in this packet to the bounds from A, Y or B10 | as A, Y | S |
| B10 | [re/body-dimensions.md](../re/body-dimensions.md) (NM-B10): bounds, physics half-edges and reach proposals for 71, 73, 75, 76, 79 and 24 | cooked `Character` packages | bounds O; proposals R |
| Y | [creature-body-extents.md](../../../reverse-engineering/findings/creature-body-extents.md) (NY-54d): bounds, forward extents and bone-checked forward axes for 69, 70, 74, 77, 78, 80, 81 | cooked `Character` packages | bounds O; bone positions O for 69, 70, 74; in-game forward axis S for every body (mesh yaw not read, NY-54d question 1), and S by analogy only for 77, 78, 80, 81 |
| P | [large-creature-physics-extents.md](../../../reverse-engineering/findings/large-creature-physics-extents.md) (NR-41e): BattleWalker physics export 60, largest box Forearm 211.822 UU, half-edge 1.06 m | `MOB_BattleWalker.upk` | R (physics extent) |
| Q | RB_BodySetup box reads (NR-41e method) on this packet's offline copies, each body's PhysicsAsset, paired with its mesh by name (the binding itself was not read): 4 `CADRoneFlyer_Physics` (export 78), box export 125, Y 193.259 UU; 34 `JM_RefSkelMesh_Physics` (88), export 165, Z 51.878 UU; 69 `MOB_GoauldDrone00_Physics` (57), export 81, Y 164.071 UU; 74 `MOB_AMBrat_Physics` (23), export 26, Y 18.114 UU; 77 `Beacon_Mesh_Physics` (29), export 32, Y 96.003 UU; 78 `StraegisFighter_Physics` (1725), 5 of 6 boxes read, export 1737 not decoded; 80 `MOB_TwillaTree_Bottom_Physics` (49), export 113, Z 323.585 UU and `MOB_TwillaTree_Top_Physics` (50), export 116, Z 147.945 UU; 81 `AncientDrone_Mesh_Physics` (43), export 82, Y 157.423 UU; 210 `GM_RefSkelMesh_Physics` (84), export 152, Z 52.047 UU. Each h is half the largest single box edge. Read from `MOB_CA_DroneTank.upk`, `BS_JaffaMale.upk`, `MOB_Goauld_Drone.upk`, `MOB_AMBRat.upk`, `MOB_StraegisBeacon.upk`, `MOB_StraegisFighter.upk`, `MOB_TwillaTree.upk`, `MOB_AncientDrone.upk`, `BS_GoauldMale.upk`; the byte offsets were checked on the Titan `Leg01` box (834.711 × 617.691 × 2094.359 UU) | R (physics extent) |
| Z | [being-eye-heights.md](../../../reverse-engineering/findings/being-eye-heights.md): mesh Z ranges per body set | cooked `Character` packages | O |
| E | `body_sets.eye_height` in `db/resources/Visuals/Seed/body_sets.sql`, used as the LOS and attack origin | repo seed | C |
| K1 | `NPC_MELEE_RANGE = 3.0` in `crates/cell-combat/src/cell/combat/threat/aggro.rs` | repo code | C |
| K2 | `resources.npc_melee_reach`, seed `db/resources/Entities/Seed/npc_melee_reach.sql`: at B15 time only row `(79, 7.2)`; NM-B04 seeded 22 per-body rows (79 is now `(79, 3.0, 4.2)`); loaded by `crates/cell-catalog/src/cell/spawner/npc_melee_reach.rs`, read by `npc_ai/melee_reach.rs` | repo seed and code | value S (seed comment), use C |
| D | `COMBINED_RADII = 1.0` and `fn stop_distance` in `crates/cell-combat/src/cell/service/npc_ai/chase/policy.rs`; `ROUTE_END_REACHED = 1.0` | repo code | C |
| N | `crates/entity/tests/castle_navmesh.rs:57` asserts agent radius 0.6 m and height 1.8 m for the castle.nav mesh (Castle Cellblock). The runtime radius is the `agent_radius` in each navmesh file header (`crates/entity/src/navigation/mod.rs:137`); meshes of other maps were not read (UNRESOLVED) | repo test and code | C |

## Server use

This maps each quantity to the code constant it would replace. No code was changed by NM-B15. NM-B04 implements the per-body values; NM-B12 owns the separation acceptance; NM-T06 tests against these rows.

NM-B04 (2026-12-05) applied quantities 2, 3 and 6 for 22 templates (`db/resources/Entities/Seed/npc_melee_reach.sql`); TEST ONLY / NOT TESTED LIVE. NM-B12 (2026-12-06) applied quantity 7 (RECONSTRUCTED, D-NM31); TEST ONLY / NOT TESTED LIVE.

| Quantity | Constant or table it would replace | Where | Packet | Notes |
|---|---|---|---|---|
| 1 Visual dimensions | none (reference only) | n/a | NM-B04 | Feeds 2, 3 and 5; the server never draws |
| 2 Collision extents | `COMBINED_RADII` (its "radius" half) | `npc_ai/chase/policy.rs` | NM-B04 | Applied by NM-B04: column `npc_melee_reach.body_radius_m` (not a new table). |
| 3 Effective melee reach | `NPC_MELEE_RANGE = 3.0`, and extending `resources.npc_melee_reach` beyond its one row | `threat/aggro.rs`; `npc_melee_reach.sql` | NM-B04 | Applied by NM-B04: reach_m + body_radius_m = this table's column 3 proposal; 79 keeps 7.2 m (3.0 + 4.2). 72 (Horden) has no row (no proposal, forward axis U), so it keeps 3.0 m and no body radius; 1397 mirrors 211 (live_db_ashrak_variant_parity). |
| 4 Attack origin | `DEFAULT_EYE_HEIGHT = 1.5` (fallback) | `crates/cell-world/src/cell/space_manager/occlusion.rs` | NM-B04 | No change (NM-B04): already per body; the 1.5 m fallback stays. |
| 5 Navigation clearance | the per-mesh baked agent radius (0.6 m on castle.nav) | `navigation/mod.rs` (`NavMesh.agent_radius`), read from the mesh file | NM-B04 | Not applied by NM-B04: needs a per-body navmesh query or bake. Follow-up: new packet (proposed: per-body navigation clearance for bodies over the 0.6 m baked agent radius). |
| 6 Stop distance | `COMBINED_RADII = 1.0` in `stop_distance`, and `ROUTE_END_REACHED = 1.0` | `npc_ai/chase/policy.rs` | NM-B04 | Applied by NM-B04 (`chase_stop_m`): the route goal is max(1.0, r + 0.25) capped at the reach (an ability min range above it still wins); the NPC holds where a fight tick first finds the target in reach. 79 uses its physics half-width 4.2 (stop 4.45 m < 7.2 m reach); its 9.25 m cylinder exceeds the reach and is UNRESOLVED for NM-V02. |
| 7 NPC-to-NPC spacing | `npc_ai/separation/` (NM-B12): r_a + r_b per pair with the quantity-2 radii, 0.5 m with no row, 0.25 m for the player | `npc_ai/separation/` | NM-B12 | Applied by NM-B12. B10's spacing radii (71 1.15, 73 0.78, 75 1.72, 76 0.45 m) were not used: the collision radii are already the chase-stop basis (R-B12-5). Live check: NM-V02 (V02-C). |

## Open items (C15)

| Item | C15 status | What would resolve it |
|---|---|---|
| Original melee reach for every body | `needs-new-reconstruction`: the original server is gone, and the attack clips are not decoded (no `AnimSequence` track decoder) | A track decoder and the hit frame from each ability's event set (NM-B10 open item) |
| Live collision cylinder (confirms column 2) | `not-searched-exhaustively`: the NM-B09 x64dbg recipe was not run (no lab use in this packet) | A read of proxy `+0x34..+0x40` on live pawns, with the user's yes |
| Physics extent for 78 (`StraegisFighter_Physics`, export 1737) | `not-searched-exhaustively`: the other five boxes are decoded (key Q); export 1737 is a `RB_BodySetup` with 276 bytes of serial data, too short for the documented Z field at byte 300, so its box was not read and the largest box of 78 is unknown | Read that export with another layout, or the client path that picks its box |
| Physics asset for Horden 72 | `absent-verified` in `MOB_Horden.upk` (export table read in this packet: no `PhysicsAsset` export) | Another package that binds one (not searched) |
| Unas armour and Goa'uld armour bounds | `not-searched-exhaustively`: `AR_J_Unas` and the Goa'uld armour packages were not read | Read the armour mesh bounds and check whether the composited proxy unions them |
| `BS_JaffaFemale` (Unas 132 to 137) | `not-searched-exhaustively` | Read `BS_JaffaFemale.upk` |
| Forward axis of 72 and 79; +Y for 4, 77, 78, 80, 81 | `not-searched-exhaustively`: not checked by bones | Bone positions, as NY-54d did |
| Which Twilla mesh feeds the proxy | `not-searched-exhaustively` | Trace `0x00eb48e0` over a two-mesh composite |
| Original attack origin socket | `not-searched-exhaustively` | The client code that picks the trace or projectile start for an NPC attack |
| Runtime or map scale | `not-searched-exhaustively` (NM-B10) | Map placement reads for these templates |
| 79 cylinder versus reach | UNRESOLVED | The S cylinder radius 9.25 m exceeds the 7.2 m melee reach; if the client blocks pawns at that radius, the Titan's melee never lands. Next source NM-V02 (lab) |

## Tested versus not

- Read: the ten packages named in keys A and Q (offline copies), the earlier finding and RE docs, the seeds and the server constants.
- **Not tested in the game.** No value here was observed on a live client, and no lab was used. All proposals (R) were for NM-B04 and NM-B12 to adopt or reject. NM-B04 adopted quantities 2, 3 and 6 for 22 templates (TEST ONLY / NOT TESTED LIVE; see Server use); NM-B12 applied quantity 7 in code, not in the seed (RECONSTRUCTED, D-NM31; TEST ONLY / NOT TESTED LIVE). Quantity 1 is reference only, 4 needed no change and 5 is not applied.
- NM-C01 stays STRONGLY INFERRED; this packet does not touch it.
