# Collision cylinder per combat body set (NM-B03)

Status: **TEST ONLY / NOT TESTED LIVE.** Static RE only: cooked packages, the
committed decompile export and headless Ghidra on `SGW.exe`. No lab, no
x64dbg, no live client. Nothing here was measured on a running pawn.

## Summary

- Every combat body set in the seed spawns as an `SGWGamePawn`. No body-set
  package carries a collision cylinder, a scale, or any collision name, so the
  **script default is 34 UU radius and 78 UU half-height (0.34 m and 0.78 m)
  for every being**. The default comes from `Engine.Default__Pawn.CollisionCylinder`.
- The client also has a **native per-appearance override**.
  `PawnAppearanceJob` builds a `PawnAppearanceProxy`, and its apply step calls
  the pawn's set-collision-size routine with values held in that proxy. This
  contradicts `straegis-titan-animation-path.md` § 5, which says no native
  resize from a BodySet exists (see [Reconciliation](#reconciliation)).
- Superseded by NM-B09: the writers are identified (see
  [appearance-proxy-size.md](appearance-proxy-size.md)). The constructor zeroes
  the fields, and the writers fill them from mesh bounds. The per-body values
  are STRONGLY INFERRED, so the **effective runtime radius is UNRESOLVED** for
  every body set until the live read. The 34/78 default is the only value with
  evidence behind it.
- For combat reach, treat 34 UU as the client's script default only. Do not
  read it as a measured per-creature gameplay radius. Large meshes such as the
  Straegis Titan are far wider than 0.34 m (see [Large bodies](#large-bodies)).
  NM-B04's rule "values only from rows labelled ORIGINAL CLIENT VERIFIED" therefore has no qualifying row yet.

## Unit scale

| Claim | Value | Evidence | Class |
|---|---|---|---|
| UE3 units per metre | 100 UU = 1 m | `docs/engine/navmesh-build-pipeline.md` § 1 (`bw = ue/100`); `docs/reverse-engineering/findings/being-eye-heights.md` | ORIGINAL CLIENT VERIFIED (per those docs) |
| CollisionHeight meaning | half-height (UE3 `UCylinderComponent`) | engine convention; being-eye-heights.md § 1 | STRONGLY INFERRED |

So 34 UU is 0.34 m, and the 78 UU half-height gives a total cylinder height of
156 UU (1.56 m). This doc does not use any other scale, such as the 52.5 UU/m
sometimes quoted for UE3 content. No repo doc supports it.

## Inheritance chain (the script layer)

| Step | Object | CollisionRadius | CollisionHeight | Evidence | Class |
|---|---|---|---|---|---|
| 1 | `Engine.u` export `CollisionCylinder` under `Default__Pawn` | 34 | 78 | being-eye-heights.md § 1 (`Engine.u [12549]`) | ORIGINAL CLIENT VERIFIED |
| 2 | `SGWGame.u` import -74 `Engine.CylinderComponent CollisionCylinder` (outer `Default__Pawn`) | inherited | inherited | `tools/upk_parser.py` import listing, this pass | ORIGINAL CLIENT VERIFIED |
| 3 | `SGWGame.u` export 552 (1-based) `Default__SGWGamePawn.CollisionCylinder`, 24 bytes, no tagged properties | inherited (34) | inherited (78) | upk_parser export listing; being-eye-heights.md calls it [551] (0-based) | ORIGINAL CLIENT VERIFIED |
| 4 | `SGWGame.u` export 554 `Default__SGWGamePawn.TargetingCylinder`, 136 bytes, tagged | 34 | 78 | being-eye-heights.md § 1 ([553] 0-based) | ORIGINAL CLIENT VERIFIED |
| 5 | `SGWOfflineGamePawn` and `SGWSequenceTargetDummy` cylinders (exports 611-614), 24 bytes each, no tags | inherited | inherited | upk_parser export listing | ORIGINAL CLIENT VERIFIED |

More checks from this pass:

- `SGWGame.u` has no import of a `CollisionRadius` property, so no SGW script
  reads or writes it. The name `CollisionRadius` is in its name table only
  because the tagged defaults use it.
- The 23 body-set packages (`CookedPC\Packages\Character\*.upk` and
  `CookedPC\Packages\GLB_Components.upk`) are version 486, licensee 8, and
  uncompressed. A scan for length-prefixed FName entries found none of these
  names in any of them: `CollisionRadius`, `CollisionHeight`,
  `CylinderComponent`, `CollisionCylinder`, `CollisionComponent`,
  `TargetingCylinder`, `DrawScale`, `DrawScale3D`, `Scale3D`,
  `SetCylinderSize`, `SetCollisionSize` or `RotationRate`. All of them except
  `GLB_Components` and `MOB_Horden` name `PhysicsAsset`. Class: ORIGINAL
  CLIENT VERIFIED.
- No seed table has a scale or collision column (being-eye-heights.md, "no
  DrawScale column"). Class: CURRENT CIMMERIA IMPLEMENTATION.
- There is no mob pawn subclass. The script chain is `SGWGamePawn extends
  Pawn`, with only `SGWOfflineGamePawn` and `SGWSequenceTargetDummy` below it
  (being-eye-heights.md). Class: ORIGINAL CLIENT VERIFIED.

## Native layer: PawnAppearanceProxy

All addresses are in `SGW.exe`. Function names are the current Ghidra labels;
several are misnamed (for example `APawn__unknown_*` and `GameEntity__unknown_*`).

| Address | Role (recovered) | Evidence | Class |
|---|---|---|---|
| `0x0061ce20` | `UCylinderComponent` set-size body: writes `+0x288` and `+0x28c`, then calls `0x00816740` (component reattach). Ghidra calls it `APawn__unknown_0061ce20` | committed `docs/reverse-engineering/decompiled/14_standalone_named.c`; xrefs this pass | ORIGINAL CLIENT VERIFIED |
| `0x0076eb20` | Pawn set-collision-size: casts `pawn+0x15c` (CollisionComponent) to a cylinder, calls `0x0061ce20`, then refreshes the pawn. Callers include `AActor_execSetCollisionSize` (`0x005265a0`), so it is the native behind script `SetCollisionSize` | xrefs this pass; decompile export line 97022 | ORIGINAL CLIENT VERIFIED |
| `0x00eb7890` | `PawnAppearanceJob` vtable slot 4 (shared by the static-mesh and missing-asset jobs): `scalable_malloc` plus `PawnAppearanceProxy` ctor `0x00ebca70`, stored at `job+0x48`; then `0x00ebfad0` copies the entity's component list into the proxy | headless decompile this pass | ORIGINAL CLIENT VERIFIED |
| `0x00ebca70` | `PawnAppearanceProxy` ctor: base ctor `0x00ebf860`, vtable `0x019f0288`, then **zeroes `+0x34`, `+0x38`, `+0x3c`, `+0x40`** | headless decompile; RTTI `.?AVPawnAppearanceProxy@@` at `0x01e6e3f0` | ORIGINAL CLIENT VERIFIED |
| `0x00eb79b0` | `PawnAppearanceJob` slot 5: reattaches existing components (`0x00eb7b40`) or adds a fresh one (`0x00eb67d0`). It does not touch `+0x34..+0x40` | headless decompile | ORIGINAL CLIENT VERIFIED |
| `0x00eb7840` | `PawnAppearanceJob` slot 6 (apply): finds the pawn (assert text names `PawnAppearanceJob.cpp`) and calls `0x00ebcb20(job+0x48, pawn)` | headless decompile | ORIGINAL CLIENT VERIFIED |
| `0x00ebcb20` | Apply step. Its debug strings are `"Applying PawnAppearanceProxy to pawn"` and `"setting collision size:"`. It calls `0x0076eb20(pawn, proxy+0x34, proxy+0x38)` with no zero guard; sets the CollisionComponent translation to `(0, 0, proxy+0x38)`; and if `pawn[0xe7]` (byte `+0x39c`, STRONGLY INFERRED to be `TargetingCylinder`) exists, calls `0x0061ce20(it, proxy+0x3c, proxy+0x40)` | headless decompile; decompile export line ~323553 | ORIGINAL CLIENT VERIFIED (code path); field meaning STRONGLY INFERRED |

Two traps to avoid:

- The `PawnAppearanceProxy` vtable has one slot, which points at the function
  Ghidra labels `CompositedAppearanceProxy__vfunc_0` (`0x00ec09b0`). That is a
  shared or folded destructor. It is not evidence that the two classes share a
  field layout.
- `CompositedAppearanceProxy+0x34` is the weapon category
  (`npc-ranged-weapon-fx-native.md`: `0x00ebe840` sets `proxy+0x34 =
  job[0x1e]`). That offset means something else in that class, so do not
  carry it over to `PawnAppearanceProxy`.

**Not found:** this pass found no writer of `PawnAppearanceProxy` `+0x34`,
`+0x38`, `+0x3c` or `+0x40` after the ctor. Checked: the job slots 4, 5 and 6;
`0x00ebfad0` and `0x00ebf910`; and a grep of the committed decompile exports
for `job+0x48` field stores. An instruction scan for `MOVSS [reg+0x3c]` hit
the probe's 400-result cap before it reached `0x00eb....`, so it proves
nothing. Class: SUPERSEDED, NM-B09 found the writers (Open item 1; appearance-proxy-size.md).

Both readings below are superseded by NM-B09, which found the writers (see
[appearance-proxy-size.md](appearance-proxy-size.md)). Reading 2 (no writer) is
false. They are kept for the record:

1. (superseded) A writer exists outside the functions read here.
2. (superseded: writers found) No writer exists, and pawns get 0/0.

Neither reading tells us a per-creature value. The bytes are at runtime only.

## Per-template table

Columns: template, body set (seed `body_set`), pawn class or archetype, radius
in UU, radius in m, half-height in UU, evidence class, label.

The radius and height are the **script default inherited from
`Engine.Default__Pawn.CollisionCylinder` through `SGWGamePawn`** unless a row
says otherwise. Every row carries the same caveat: the native
`PawnAppearanceProxy` override value is **UNRESOLVED**. Body-set template ids
come from `db/resources/Entities/Seed/entity_templates*.sql`; the campaign
uses them in `completion-matrix*.md`.

No row in this document is a verified per-template radius for NM-B04. Do not seed a body radius from the 34 / 0.34 / 78 default: the effective runtime radius is UNRESOLVED for every body set.

### Priority templates (named in the packet)

| Template | Body set | Pawn class / archetype | Radius (uu) | Radius (m) | Height (uu, half) | Evidence class | Label |
|---|---|---|---|---|---|---|---|
| 4 | `MOB_CA_DroneTank.BS_MOB_DroneFlyer` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 24 | `BS_HumanMale.BS_HumanMale` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 34 | `BS_JaffaMale.BS_JaffaMale` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 69 | `MOB_Goauld_Drone.MOB_Goauld_Drone` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 70 | `MOB_BattleWalker.BS_MOB_BattleWalker` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 71 | `MOB_Carnosaur.BS_MOB_Carnosaur` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED (also docs/reverse-engineering/findings/pru-scavdog-attack-anims.md § 3) | TEST ONLY / NOT TESTED LIVE |
| 72 | `MOB_Horden.BS_MOB_Horden` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED. Package names no PhysicsAsset | TEST ONLY / NOT TESTED LIVE |
| 73 | `MOB_Lenny.BS_MOB_Lenny` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 74 | `MOB_AMBRat.BS_MOB_Rat` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED. Mesh is only 27 UU tall | TEST ONLY / NOT TESTED LIVE |
| 75 | `MOB_Rhinolion.BS_MOB_Rhinolion00` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED (pru-scavdog-attack-anims.md § 3) | TEST ONLY / NOT TESTED LIVE |
| 76 | `MOB_ScavDog.BS_MOB_ScavDog` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED (pru-scavdog-attack-anims.md § 3) | TEST ONLY / NOT TESTED LIVE |
| 77 | `MOB_StraegisBeacon.BS_MOB_StraegisBeacon` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 78 | `MOB_StraegisFighter.BS_MOB_StraegisFighter` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 79 | `MOB_StraegisTitan.BS_MOB_StraegisTitan` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED. Physics box about 4.2 × 3.1 m half-widths (docs/analysis/npc-combat-v1-1/worknotes/NX-04.md) | TEST ONLY / NOT TESTED LIVE |
| 80 | `MOB_TwillaTree.BS_MOB_TwillaTree` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED (pru-scavdog-attack-anims.md § 3) | TEST ONLY / NOT TESTED LIVE |
| 81 | `MOB_AncientDrone.MOB_AncientDrone_BS` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 82 | `BS_JaffaMale.BS_JaffaMale` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 211 | `BS_GoauldMale.BS_GoauldMale` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1380 | `BS_JaffaMale.BS_JaffaMale` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1381 | `BS_JaffaMale.BS_JaffaMale` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1395 | `BS_HumanMale.BS_HumanMale` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1396 | `MOB_Goauld_Drone.MOB_Goauld_Drone` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |

### Remaining body sets in the seed and completion matrices

Every template that shares a body set shares the row. The values are the same
34 / 0.34 / 78 inherited default, with the native override UNRESOLVED.
Seed body sets outside the combat matrices (BS_Asgard, BS_RaJaff, HM_BodySet, BS_Degenerated_Asgard, BS_DeployableLow and the GLB_Components world objects) are not covered here.

| Templates | Body set | Pawn class / archetype | Radius (uu) | Radius (m) | Height (uu, half) | Evidence class | Label |
|---|---|---|---|---|---|---|---|
| 145, 1564 | `MOB_CA_DroneTank.BS_MOB_DroneFlyer` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1563 | `MOB_CA_DroneTank.BS_MOB_DroneTank` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1565 | `MOB_Goauld_Drone.MOB_Goauld_Drone` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1569 | `MOB_BattleWalker.BS_MOB_BattleWalker` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1559 | `MOB_Carnosaur.BS_MOB_Carnosaur` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1558 | `MOB_Horden.BS_MOB_Horden` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1556 | `MOB_Lenny.BS_MOB_Lenny` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1557 | `MOB_Lenny.BS_MOB_LennyBaby` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1554 | `MOB_AMBRat.BS_MOB_Rat` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1560 | `MOB_Rhinolion.BS_MOB_Rhinolion00` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1555 | `MOB_ScavDog.BS_MOB_ScavDog` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1568 | `MOB_StraegisBeacon.BS_MOB_StraegisBeacon` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 350, 1567 | `MOB_StraegisFighter.BS_MOB_StraegisFighter` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1570 | `MOB_StraegisTitan.BS_MOB_StraegisTitan` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1561 | `MOB_TwillaTree.BS_MOB_TwillaTree` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1566 | `MOB_AncientDrone.MOB_AncientDrone_BS` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1562 | `MOB_AN_Android.BS_AN_Android` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 51 templates, among them 10, 15, 146, 148, 151, 152, 169, 171, 174, 175, 178 | `BS_HumanMale.BS_HumanMale` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 96 templates, among them 35 and 83-91 | `BS_JaffaMale.BS_JaffaMale` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 50 templates, from 112 | `BS_JaffaFemale.BS_JaffaFemale` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 170, 219, 260, 420, 1374, 1448, 1450 | `BS_HumanFemale.BS_HumanFemale` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 210, 353, 1535, 1536 | `BS_GoauldMale.BS_GoauldMale` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1404, 1545 | `BS_GoauldFemale.BS_GoauldFemale` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 140, 141 | `NPC_Child.NPC_Child_BS` | SGWGamePawn / Default__Pawn | 34 | 0.34 | 78 | UNRESOLVED (effective radius: native apply overwrites the default with a size computed from mesh bounds, see appearance-proxy-size.md, NM-B09); script default ORIGINAL CLIENT VERIFIED | TEST ONLY / NOT TESTED LIVE |
| 1 | `GLB_Components.WorldObject_Small` (DHD, not a combat body) | not established | UNRESOLVED | UNRESOLVED | UNRESOLVED | UNRESOLVED | TEST ONLY / NOT TESTED LIVE |

## Large bodies

The script cylinder does not fit the large meshes. Mesh heights from
being-eye-heights.md § 2: DroneFlyer 173-343 UU, Goauld_Drone 185-363 UU,
AncientDrone 203-445 UU. The Titan physics box from NX-04 is about 4.2 × 3.1 m
in half-widths. The handoff warns against reading a mesh's forward extent as
its gameplay radius (lomiada handoff, line 280). This doc gives no
per-creature radius beyond the default. The Titan reach figure in row 79
(7.2 m) is still the STRONGLY INFERRED value from `docs/analysis/npc-combat-v1-1/worknotes/nx-32d-ruling.md`, and this
pass did not confirm it.

## Reconciliation

`straegis-titan-animation-path.md` § 5 says that no native BodySet resize
exists and names `execSetCylinderSize` (`0x0061f270`) as the only setter. This
pass found a native caller of the same cylinder body: `0x00ebcb20` through
`0x0076eb20` and `0x0061ce20`, reached from `PawnAppearanceJob`. Per the
dispute rule, § 5 stays canon with a caveat. The proposed correction is
"native per-appearance resize exists. Its size source is unresolved." A doc
owner should flag § 5 as disputed by this file; this packet does not edit it.

## Open items

1. **What writes `PawnAppearanceProxy` `+0x34..+0x40`.** Settled by NM-B09
   ([appearance-proxy-size.md](appearance-proxy-size.md)): `0x00ebca30`
   (radius, height) and `0x00ebca50` (targeting radius, height), called only
   from `0x00eb48e0` (composited skeletal mesh bounds) and `0x00eb6870` (static
   mesh bounds). ORIGINAL CLIENT VERIFIED (static). Per-body values derived
   from them are STRONGLY INFERRED.
2. **Which argument is radius and which is height.** Settled: arg1 is the
   radius (`+0x28c`), arg2 the half-height (`+0x288`), so `+0x34` is the
   radius and `+0x38` the half-height. `AActor_execSetCollisionSize` and the
   NM-B09 skeletal writer pass them in that order. Argument routing ORIGINAL
   CLIENT VERIFIED (static); the radius/half-height meaning of the two
   arguments STRONGLY INFERRED (UE3 `SetCollisionSize(NewRadius, NewHeight)`,
   consistent across three callers); see appearance-proxy-size.md.
3. **Whether NPC pawns go through `PawnAppearanceJob`.** Settled for the code
   path: `CompositedAppearanceJob` and both `StaticMeshAppearanceJob` ctors
   call the `PawnAppearanceJob` base ctor `0x00eb7780`, and the composited
   slots run proxy create `0x00eb7890` and apply `0x00eb7840` before the
   composited apply. ORIGINAL CLIENT VERIFIED (static). That skeletal NPC
   bodies take the composited job is STRONGLY INFERRED.
