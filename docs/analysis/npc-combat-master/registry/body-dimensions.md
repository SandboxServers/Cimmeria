# NPC combat master: per-body dimension table (NM-B15, OD-4)

> **Type:** reference. **Audience:** the NM-B04 and NM-B12 implementers, NM-T06, and the per-NPC dossier owners. **Last updated:** 2026-12-05. **Packet:** NM-B15 ([work-packets-add5b.md](../work-packets-add5b.md)), answering OD-4 ([owner-decisions.md](../owner-decisions.md), [addendum-5-disposition.md](../addendum-5-disposition.md)). **Result:** a document read of the cooked client packages and of the repo. Nothing here was tried in the game or the lab. **Not tested in the game.**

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
2. **Collision extents.** The cylinder radius and half-height that the client's appearance proxy writes. The client code computes radius = 0.5 × max(halfX, halfY) and height = halfZ from the mesh box unioned with the mesh origin (writer `0x00ebca30`, constant 0.5 at `0x01816a8c`; [re/appearance-proxy-size.md](../re/appearance-proxy-size.md), NM-B09). The formula is client code (O), but the value for each body is S: it applies the formula to the package bounds, and no live cylinder was read. Where the physics asset is known, its largest box half-edge is also given and labelled `R (physics extent)`, as OD-4 requires.
3. **Effective melee reach.** The distance at which the server lets an NPC's melee land. The current value is C. The original server value is U: it is not in the client, and no attack-clip decoder exists. The proposal is R: 3.0 m plus the body's forward extent (origin.y + extent.y along mesh +Y), as NM-B10 defined it.
4. **Attack origin.** The height used for the NPC's line-of-sight and attack ray. The current value is `body_sets.eye_height` (C). The original attack socket is U: no projectile or trace socket was traced.
5. **Navigation clearance.** The radius the path must clear. The current value is the one baked navmesh agent radius, 0.6 m (C), the same for every body. The body needs its collision radius (column 2, S). `over` marks a body whose radius exceeds 0.6 m, so its paths can graze walls.
6. **Stop distance.** How far from its target a chasing NPC stops. The current value is `stop_distance(min_range, max_range)` = max(min_range, 1.0) capped at max_range, so 1.0 m for a melee ability (C). The proposal is R: the body's radius plus the target's radius, using the human male player radius 0.25 m (template 24 row).
7. **NPC-to-NPC spacing.** The gap two NPCs keep. The current server keeps none (C). The proposal is R: a pair keeps r_a + r_b, so each body contributes its own radius (column 2). Pawn-pawn blocking in the client is on by script default (`bBlockActors` true); the native override was not read (NM-B10, U).

## Table

`fwd` is the forward extent used for the reach proposal. `r` is the column 2 radius.

| Tid | Body set and mesh | 1 Visual W×L×H | 2 Collision r / half-height | 3 Melee reach | 4 Attack origin | 5 Nav clearance | 6 Stop distance | 7 Spacing (own share) |
|---|---|---|---|---|---|---|---|---|
| 76 | `MOB_ScavDog.BS_MOB_ScavDog` | 0.91×1.86×1.13 (O, B10) | 0.46 / 0.57 (S, B09); physics 0.52 (R physics extent, B10) | now 3.0 (C, K1); proposal 4.07, fwd 1.07 (R, B10); original U | 1.01 (C, E); mesh top 1.13 (O, Z) | needs 0.46 (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 0.71 (R) | 0.46 (R) |
| 77 | `MOB_StraegisBeacon.BS_MOB_StraegisBeacon` | 2.18×2.62×5.90, Z 0.52–6.42 (O, Y) | 0.66 / 3.21 (S, F); physics U | now 3.0 (C, K1); proposal 4.31, fwd 1.31, axis S (R, Y); original U | 6.30 (C, E); original U | needs 0.66, over (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 0.91 (R) | 0.66 (R) |
| 78 | `MOB_StraegisFighter.BS_MOB_StraegisFighter` | 2.39×2.25×2.57, Z 0.20–2.77 (O, Y) | 0.60 / 1.39 (S, F); physics U | now 3.0 (C, K1); proposal 3.74, fwd 0.74, axis S (R, Y); original U | 2.65 (C, E); original U | needs 0.60 (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 0.85 (R) | 0.60 (R) |
| 79 | `MOB_StraegisTitan.BS_MOB_StraegisTitan` | 37.01×30.24×34.87 (O, B10) | 9.25 / 17.64 (S, B09); physics 10.47 (R physics extent, B10) | now 7.2 (S, K2); proposal U (forward axis U, Y); original U | 35.15 (C, E); original U | needs 9.25, over (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 9.50 (R) | 9.25 (R) |
| 80 | `MOB_TwillaTree.BS_MOB_TwillaTree` | bottom 3.41×2.94×4.29; top 5.01×4.28×7.01, Z 2.89–9.90 (O, Y) | bottom 0.85 / 2.14; top 1.25 (S, F); which mesh feeds the proxy U | now 3.0 (C, K1); proposal 4.51, fwd 1.51, axis S (R, Y); original U | 4.12 (C, E); original U | needs 0.85 to 1.25, over (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 1.10 (R, bottom) | 0.85 (R, bottom) |
| 81 | `MOB_AncientDrone.MOB_AncientDrone_BS` | 2.67×1.56×2.43, Z 2.03–4.45 (O, Y) | 0.67 / 2.23 (S, F); physics U | now 3.0 (C, K1); proposal 4.06, fwd 1.06, axis S (R, Y); original U | 4.33 (C, E); mesh top 4.45 (O, Z) | needs 0.67, over (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 0.92 (R) | 0.67 (R) |
| 70 | `MOB_BattleWalker.BS_MOB_BattleWalker` | 2.98×5.88×3.14 (O, Y) | 1.47 / 1.57 (S, F); physics 1.06 (R physics extent, P) | now 3.0 (C, K1); proposal 6.95, fwd 3.95 (R, Y); original U | 3.00 (C, E); original U | needs 1.47, over (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 1.72 (R) | 1.47 (R) |
| 71 | `MOB_Carnosaur.BS_MOB_Carnosaur` | 2.30×5.68×2.29 (O, B10) | 1.42 / 1.15 (S, B09); physics 0.43 (R physics extent, B10) | now 3.0 (C, K1); proposal 6.06, fwd 3.06 (R, B10); original U | 2.15 (C, E); original U | needs 1.42, over (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 1.67 (R) | 1.42 (R) |
| 72 | `MOB_Horden.BS_MOB_Horden` | 1.96×5.93×1.80 (O, A) | 1.48 / 0.90 (S, F); physics U (the package has no PhysicsAsset export, A) | now 3.0 (C, K1); proposal U (forward axis not checked by bones); original U | 1.68 (C, E); original U | needs 1.48, over (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 1.73 (R) | 1.48 (R) |
| 73 | `MOB_Lenny.BS_MOB_Lenny` | 1.79×1.56×1.85 (O, B10) | 0.45 / 0.92 (S, B09); physics 0.78, body 0.49 (R physics extent, B10) | now 3.0 (C, K1); proposal 3.69, fwd 0.69 (R, B10); original U | 1.72 (C, E); original U | needs 0.45 (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 0.70 (R) | 0.45 (R) |
| 74 | `MOB_AMBRat.BS_MOB_Rat` | 0.36×1.15×0.27 (O, Y) | 0.29 / 0.14 (S, F); physics U | now 3.0 (C, K1); proposal 3.38, fwd 0.38 (R, Y); original U | 0.15 (C, E); mesh top 0.27 (O, Z) | needs 0.29 (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 0.54 (R) | 0.29 (R) |
| 75 | `MOB_Rhinolion.BS_MOB_Rhinolion00` | 3.44×9.03×4.53 (O, B10) | 2.26 / 2.26 (S, B09); physics 1.89 (R physics extent, B10) | now 3.0 (C, K1); proposal 7.77, fwd 4.77 (R, B10); original U | 4.40 (C, E); original U | needs 2.26, over (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 2.51 (R) | 2.26 (R) |
| 4 | `MOB_CA_DroneTank.BS_MOB_DroneFlyer`, mesh `CADRoneFlyer` | 1.60×2.06×1.70, Z 1.73–3.43 (O, A) | 0.51 / 1.72 (S, F); physics U | now 3.0 (C, K1); proposal 4.07, fwd 1.07, axis S (R, A); original U | 3.31 (C, E); mesh top 3.43 (O, Z) | needs 0.51 (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 0.76 (R) | 0.51 (R) |
| 145 | `MOB_CA_DroneTank.BS_MOB_DroneFlyer`, mesh `CADRoneFlyer` | same as 4 (see [look-alikes](#look-alike-bodies)) | same as 4 | same as 4 | same as 4 | same as 4 | same as 4 | same as 4 |
| 69 | `MOB_Goauld_Drone.MOB_Goauld_Drone`, mesh `MOB_GoauldDrone00` | 2.49×2.56×1.78, Z 1.85–3.63 (O, Y) | 0.64 / 1.81 (S, F); physics U | now 3.0 (C, K1); proposal 4.42, fwd 1.42 (R, Y); original U | 3.51 (C, E); mesh top 3.63 (O, Z) | needs 0.64, over (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 0.89 (R) | 0.64 (R) |
| 1396 | `MOB_Goauld_Drone.MOB_Goauld_Drone`, mesh `MOB_GoauldDrone00` | same as 69 (see [look-alikes](#look-alike-bodies)) | same as 69 | same as 69 | same as 69 | same as 69 | same as 69 | same as 69 |
| 15 | `BS_HumanMale.BS_HumanMale`, base `HM_RefSkelMesh` | 1.01×0.33×1.93 (O, B10) | 0.25 / 0.97 (S, B09); physics 0.25 (R physics extent, B10) | now 3.0 (C, K1) for a melee ability; proposal 3.16, fwd 0.16 (R, B10); original U | 1.81 (C, E); mesh top 1.93 (O, Z) | needs 0.25 (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 0.50 (R) | 0.25 (R) |
| 24 | `BS_HumanMale.BS_HumanMale`, base `HM_RefSkelMesh` | same as 15 (see [look-alikes](#look-alike-bodies)) | same as 15 | same as 15 | same as 15 | same as 15 | same as 15 | same as 15 |
| 34 | `BS_JaffaMale.BS_JaffaMale`, base `JM_RefSkelMesh` | 1.35×0.47×2.24 (O, A) | 0.34 / 1.12 (S, F); physics U | now 3.0 (C, K1) for a melee ability; proposal 3.23, fwd 0.23 (R, A); original U | 2.12 (C, E); mesh top 2.24 (O, Z) | needs 0.34 (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 0.59 (R) | 0.34 (R) |
| 105 (Unas) | `BS_JaffaMale.BS_JaffaMale` with `AR_J_Unas` armour, base `JM_RefSkelMesh` | base as 34 (O, A); armour bounds U | base 0.34 / 1.12 (S, F); armour U | as 34 (R); original U | 2.12 (C, E); original U | needs 0.34 or more (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 0.59 (R) | 0.34 (R) |
| 210 | `BS_GoauldMale.BS_GoauldMale`, base `GM_RefSkelMesh` | 1.02×0.33×2.11 (O, A) | 0.26 / 1.05 (S, F); physics U | now 3.0 (C, K1) for a melee ability; proposal 3.14, fwd 0.14 (R, A); original U | 1.99 (C, E); mesh top 2.11 (O, Z) | needs 0.26 (S); baked 0.6 (C, N) | now 1.0 (C, D); proposal 0.51 (R) | 0.26 (R) |
| 211 | `BS_GoauldMale.BS_GoauldMale`, base `GM_RefSkelMesh` | same as 210 (see [look-alikes](#look-alike-bodies)) | same as 210 | same as 210 | same as 210 | same as 210 | same as 210 | same as 210 |

The Unas body is template 105 (`Unas_1`). Templates 106 to 110 and 132 to 137 are the other Unas rows; 132 to 137 use `BS_JaffaFemale`, which this packet did not read.

### Cells that need a note

- **Melee reach on ranged humanoids (15, 24, 34, 105, 210, 211).** These templates mostly attack with ranged abilities, which use the ability's own range, not this reach. The melee reach applies only to their melee abilities.
- **Collision union with the origin.** The proxy unions the bounds box with the mesh origin. For bodies whose box starts above the floor (4, 69, 77, 78, 80 top, 81, 79), the half-height covers the floor to the box top, so it is larger than the box half-extent. For example, 4 is 0.85 m tall as a box but has a 1.72 m half-height. The X/Y radius is unchanged for every listed body, because every X and Y box range contains 0. This applies the B09 formula; no live cylinder was read (S).
- **Twilla Tree 80** has two meshes, a bottom (`MOB_TwillaTree`) and an upper half ([re/twilla-upper-half.md](../re/twilla-upper-half.md)). Which mesh the composited proxy path (`0x00eb48e0`) measures is U, so both radii are given. The proposal columns use the bottom.
- **Horden 72** has no row in [npc-completion.md](npc-completion.md) (that file says so), so it gets no link there. Its box origin is at Y −1.51 m, which may mean a long tail behind the root. Its forward axis was not checked by bones, so no reach proposal is given.
- **Titan 79.** Its current reach of 7.2 m is the only row in `npc_melee_reach` (S, seeded by an earlier packet). Its forward axis is U (NY-54d), so no forward-extent proposal is given.

## Look-alike bodies

OD-4 and B15-3 forbid sharing a value between look-alike bodies without evidence. These are the pairs that share values here and the evidence for each, all read from the current seed (C) and the packages (O):

| Pair | Evidence for sharing | What could still differ |
|---|---|---|
| PRU 4 and 145 | Same `body_set` `MOB_CA_DroneTank.BS_MOB_DroneFlyer` and the same `components` `{MOB_CA_DroneTank.MOB_DroneFlyer00}` in `entity_templates.sql`. Both use the flyer mesh `CADRoneFlyer`, not `CADroneTank` (0.91 m collision radius; that is template 1563's body). | A runtime scale or map placement scale (not searched) |
| Drone 69 and 1396 | Same `body_set` `MOB_Goauld_Drone.MOB_Goauld_Drone` and the same `components` `{MOB_Goauld_Drone.MOB_Goauld_Drone00}` (69 in `entity_templates.sql`, 1396 in `entity_templates_debug_area_roster.sql`) | As above. The hover mode of both is U (NM-B10) |
| Human 15 and 24 | Same `body_set` `BS_HumanMale.BS_HumanMale` and the same armour components. Only the weapon differs (`WP_Pistol_1A` versus `WP_SMG_1A`). | Whether an attached weapon mesh enters the proxy bounds is U |
| Goa'uld 210 and 211 | Same `body_set` `BS_GoauldMale.BS_GoauldMale` | The components (armour and ribbon weapon) were not compared mesh by mesh; armour bounds U |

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
| Y | [creature-body-extents.md](../../../reverse-engineering/findings/creature-body-extents.md) (NY-54d): bounds, forward extents and bone-checked forward axes for 69, 70, 74, 77, 78, 80, 81 | cooked `Character` packages | bounds O; axes O by bones for 69, 70, 74; S for 77, 78, 80, 81 |
| P | [large-creature-physics-extents.md](../../../reverse-engineering/findings/large-creature-physics-extents.md) (NR-41e): BattleWalker physics export 60, largest box Forearm 211.822 UU, half-edge 1.06 m | `MOB_BattleWalker.upk` | R (physics extent) |
| Z | [being-eye-heights.md](../../../reverse-engineering/findings/being-eye-heights.md): mesh Z ranges per body set | cooked `Character` packages | O |
| E | `body_sets.eye_height` in `db/resources/Visuals/Seed/body_sets.sql`, used as the LOS and attack origin | repo seed | C |
| K1 | `NPC_MELEE_RANGE = 3.0` in `crates/cell-combat/src/cell/combat/threat/aggro.rs` | repo code | C |
| K2 | `resources.npc_melee_reach`, seed `db/resources/Entities/Seed/npc_melee_reach.sql`: only row `(79, 7.2)`; loaded by `crates/cell-catalog/src/cell/spawner/npc_melee_reach.rs`, read by `npc_ai/melee_reach.rs` | repo seed and code | value S (seed comment), use C |
| D | `COMBINED_RADII = 1.0` and `fn stop_distance` in `crates/cell-combat/src/cell/service/npc_ai/chase/policy.rs`; `ROUTE_END_REACHED = 1.0` | repo code | C |
| N | The single baked navmesh agent radius 0.6 m in `crates/entity/src/navigation/fingerprint.rs` | repo code | C |

## Server use

This maps each quantity to the code constant it would replace. No code was changed by this packet. NM-B04 implements the per-body values; NM-B12 owns the separation acceptance; NM-T06 tests against these rows.

| Quantity | Constant or table it would replace | Where | Packet | Notes |
|---|---|---|---|---|
| 1 Visual dimensions | none (reference only) | n/a | NM-B04 | Feeds 2, 3 and 5; the server never draws |
| 2 Collision extents | `COMBINED_RADII` (its "radius" half) and the test-only `MIN_NPC_SPACING = 2.5` | `npc_ai/chase/policy.rs`; live-DB tests | NM-B04 | A per-body radius column (no such column exists today, in `entity_templates` or `body_sets`) |
| 3 Effective melee reach | `NPC_MELEE_RANGE = 3.0`, and extending `resources.npc_melee_reach` beyond its one row | `threat/aggro.rs`; `npc_melee_reach.sql` | NM-B04 | One row per body from column 3's proposal, labelled R in the seed comment |
| 4 Attack origin | `DEFAULT_EYE_HEIGHT = 1.5` (fallback) | `crates/cell-world/src/cell/space_manager/occlusion.rs` | NM-B04 | `body_sets.eye_height` already varies per body; only the fallback is universal |
| 5 Navigation clearance | the single baked agent radius 0.6 m | `navigation/fingerprint.rs` | NM-B04 | Bodies marked `over` need a larger-radius query or a separate bake; that is a design call for NM-B04, not decided here |
| 6 Stop distance | `COMBINED_RADII = 1.0` in `stop_distance`, and `ROUTE_END_REACHED = 1.0` | `npc_ai/chase/policy.rs` | NM-B04 | r_self + r_target, still capped by the ability's max range |
| 7 NPC-to-NPC spacing | none today (no separation code); the live-DB `MIN_NPC_SPACING = 2.5` is spawn placement only | n/a | NM-B12 | r_a + r_b per pair; B10's spacing radii (71 1.15, 73 0.78, 75 1.72, 76 0.45 m) are an alternative from a different basis, and NM-B12 picks one |

## Open items (C15)

| Item | C15 status | What would resolve it |
|---|---|---|
| Original melee reach for every body | `needs-new-reconstruction`: the original server is gone, and the attack clips are not decoded (no `AnimSequence` track decoder) | A track decoder and the hit frame from each ability's event set (NM-B10 open item) |
| Live collision cylinder (confirms column 2) | `not-searched-exhaustively`: the NM-B09 x64dbg recipe was not run (no lab use in this packet) | A read of proxy `+0x34..+0x40` on live pawns, with the user's yes |
| Physics extents for 4, 34, 69, 74, 77, 78, 80, 81, 210 | `not-searched-exhaustively`: `PhysicsAsset` exports exist (for example `CADRoneFlyer_Physics`, `JM_RefSkelMesh_Physics`, `GM_RefSkelMesh_Physics`), but their `RB_BodySetup` boxes were not decoded | The NR-41e box read on these packages |
| Physics asset for Horden 72 | `absent-verified` in `MOB_Horden.upk` (export table read in this packet: no `PhysicsAsset` export) | Another package that binds one (not searched) |
| Unas armour and Goa'uld armour bounds | `not-searched-exhaustively`: `AR_J_Unas` and the Goa'uld armour packages were not read | Read the armour mesh bounds and check whether the composited proxy unions them |
| `BS_JaffaFemale` (Unas 132 to 137) | `not-searched-exhaustively` | Read `BS_JaffaFemale.upk` |
| Forward axis of 72 and 79; +Y for 4, 77, 78, 80, 81 | `not-searched-exhaustively`: not checked by bones | Bone positions, as NY-54d did |
| Which Twilla mesh feeds the proxy | `not-searched-exhaustively` | Trace `0x00eb48e0` over a two-mesh composite |
| Original attack origin socket | `not-searched-exhaustively` | The client code that picks the trace or projectile start for an NPC attack |
| Runtime or map scale | `not-searched-exhaustively` (NM-B10) | Map placement reads for these templates |

## Tested versus not

- Read: the four packages above (offline copies), the earlier finding and RE docs, the seeds and the server constants.
- **Not tested in the game.** No value here was observed on a live client, and no lab was used. All proposals (R) are for NM-B04 and NM-B12 to adopt or reject; none is in the seed.
- NM-C01 stays STRONGLY INFERRED; this packet does not touch it.
