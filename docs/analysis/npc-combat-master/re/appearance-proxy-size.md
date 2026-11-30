# Where PawnAppearanceProxy gets its collision size (NM-B09)

> **Packet**: NM-B09, campaign npc-combat-master. Static companion: NM-B10
> ([body-dimensions.md](body-dimensions.md)). Parent finding: NM-B03
> ([collision-radii.md](collision-radii.md)).
> **Date**: 2026-11-30
> **Status**: `TEST ONLY / NOT TESTED LIVE`. Static only: headless Ghidra
> (`-readOnly`) on `SGW.exe`, and the mesh bounds NM-B10 read from cooked
> packages. No lab, no x64dbg, no live client.

## Summary

- **The writers exist.** Two 25-byte setters next to the proxy ctor fill the
  four size fields: `0x00ebca30` writes `+0x34` (radius) and `+0x38` (height);
  `0x00ebca50` writes `+0x3c` and `+0x40` (targeting cylinder). NM-B03 missed
  them. Class: ORIGINAL CLIENT VERIFIED, Original behavior verified (static).
- **The data source is the appearance's mesh bounds, computed at runtime.**
  Exactly two functions call the setters:
  - `0x00eb48e0` (CompositedAppearanceJob, compositing-complete callback) reads
    the composited skeletal mesh's `FBoxSphereBounds`;
  - `0x00eb6870` (StaticMeshAppearanceJob) reads the loaded `UStaticMesh` bounds.
  There is no data table, body-set property or wire field behind the size.
- **Formula** (skeletal path, constant `0.5` at `0x01816a8c`):
  `CollisionRadius = 0.5 × max(halfX, halfY)`, `CollisionHeight = halfZ`,
  targeting radius `= sqrt(halfX² + halfY²)`, targeting height `= halfZ`.
- **The 34 UU default is NOT a per-body value.** It is the
  `Engine.Default__Pawn.CollisionCylinder` script default, which the native
  apply overwrites for every pawn that finishes an appearance job. Do not read
  34 UU (0.34 m) as any creature's size.
- Per-body values below come from NM-B10's bounds through this formula. They
  are **STRONGLY INFERRED**, not ORIGINAL CLIENT VERIFIED: the runtime mesh the
  composite step produces was not observed. NM-B04's rule (only ORIGINAL CLIENT
  VERIFIED rows) therefore still has no qualifying row. See [OD-4 note](#od-4-note-for-the-nm-b04-gate).
- **Row (c), pawn-pawn blocking**: within the stated coverage, no native code
  clears `bBlockActors` or the cylinder's `BlockActors` for SGW pawns, and the
  proxy apply clears only `BlockZeroExtent`. ORIGINAL CLIENT VERIFIED for the
  proxy and composited apply paths and the scanned AND/OR forms only; the
  whole-client question is UNRESOLVED (MOV-form writes, script `SetCollision`
  calls, code outside `0x00d00000-0x00ec2000`, and the `0x0076f510` trigger
  were not read). Whether that raises D-NM31 is the orchestrator's call (ruling
  `worknotes/NM-B10.md`).

## Evidence classes

Classes as in body-dimensions.md: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY
DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED,
UNRESOLVED. Status labels: Original behavior verified (static), Strongly
inferred, Not tested, Unresolved. Every row is `TEST ONLY / NOT TESTED LIVE`.

## Coverage

| Scan | Range | Size | Result |
|---|---|---|---|
| Functions listed | `0x00eb0000-0x00ec2000` | 340 functions | full list read |
| Stores to `+0x34`, `+0x38`, `+0x3c`, `+0x40` (all forms) | same | 20,464 instructions | ctor `0x00ebca70` and setters `0x00ebca30` / `0x00ebca50` are the only `PawnAppearanceProxy` writers; the other hit, `0x00ebe840`, is `CompositedAppearanceProxy+0x34` (weapon category, `npc-ranged-weapon-fx-native.md`) |
| Xrefs to `0x00ebca30`, `0x00ebca50` | whole binary | | two callers each: `0x00eb48e0` and `0x00eb6870`; no data pointer to either setter (`FINDPTR`) |
| `AND`/`OR` on `[reg+0x1c8]` (component flags) | `0x00d00000-0x00ec2000` | 494,851 instructions | 4 hits, listed under row (c) |
| `AND`/`OR` on `[reg+0x74]` (actor flags) | same | 494,851 instructions | 6 hits, none clears bit 17 |
| Calls to `0x0076f3a0` (native `SetCollision`) | `0x00eb0000-0x00ec2000`, and xrefs whole binary | | none in range; callers elsewhere are all stock engine classes |

Not scanned: `MOV`-form whole-dword rewrites of `+0x74` / `+0x1c8`, and
UnrealScript calls to `SetCollision` in `SGWGame.u` (row (c) asks about native
code only).

## The writers

All addresses in `SGW.exe`. Names are the current Ghidra labels.

| Address | What it does | Class |
|---|---|---|
| `0x00ebca70` | `PawnAppearanceProxy` ctor. `XORPS XMM0,XMM0` at `00ebcac3`, then `MOVSS` of XMM0 to `+0x34/+0x38/+0x3c/+0x40` (`00ebcacf..00ebcade`): the fields start at 0 | ORIGINAL CLIENT VERIFIED |
| `0x00ebca30` | `this+0x34 = arg1`, `this+0x38 = arg2`, `RET 8` (`00ebca36`, `00ebca41`) | ORIGINAL CLIENT VERIFIED |
| `0x00ebca50` | `this+0x3c = arg1`, `this+0x40 = arg2`, `RET 8` (`00ebca56`, `00ebca61`) | ORIGINAL CLIENT VERIFIED |
| `0x00eb48e0` | CompositedAppearanceJob callback; `this` is the `ICompositingProcessContinuation` subobject at `job+0x4c`, so `this-4` is `job+0x48`, the proxy. Asserts `"NULL != mesh"` (`CompositedAppearanceJob.cpp`, line `0x91`). Reads the mesh through `0x00ebc170` (returns `obj+0x70`) then `+0x80`. Calls `0x00ebca30` at `00eb4a68` and `0x00ebca50` at `00eb4aa2`. Reached through vtable data `0x019eb584` | ORIGINAL CLIENT VERIFIED (code); mesh identity STRONGLY INFERRED |
| `0x00eb6870` | StaticMeshAppearanceJob step: `StaticLoadObject` of the static mesh, then `0x00ebca50(job+0x48, sqrt(m+0x9c² + m+0xa0²), m+0xa4)` at `00eb6af1` and `0x00ebca30(job+0x48, 0.5 × max(m+0x9c, m+0xa0), m+0xa4)` at `00eb6b2b`. Reached through vtable data `0x019e7f54` and `0x019eb8d8` | ORIGINAL CLIENT VERIFIED (code); `+0x9c..+0xa4` = `Bounds.BoxExtent` STRONGLY INFERRED |
| `0x01816a8c` | float `0.5` (bytes `00 00 00 3f`) | ORIGINAL CLIENT VERIFIED |

### Skeletal path, step by step (`0x00eb48e0`)

Field offsets on the mesh object `M`:

1. Box min/max per axis from `M+0x3c..+0x44` (centre) ± `M+0x48..+0x50`
   (half-extent). That is the
   `FBoxSphereBounds` layout right after a 0x3c-byte `UObject` header:
   STRONGLY INFERRED.
2. Each min/max is widened to include the vector at `M+0x64..+0x6c`.
   STRONGLY INFERRED to be `USkeletalMesh.Origin` (after the `Materials` array
   at `+0x58`). Its per-mesh value was not read; the table assumes (0, 0, 0).
3. `halfX`, `halfY`, `halfZ` = (max − min) × 0.5.
4. `0x00ebca30(proxy, 0.5 × max(halfX, halfY), halfZ)`.
5. `0x00ebca50(proxy, sqrt(halfX² + halfY²), halfZ)`.

The extra 0.5 in step 4 is real: the collision radius is a quarter of the
longest horizontal width, not half. Class: ORIGINAL CLIENT VERIFIED (code). Why
the developers chose it is not recorded; a hypothesis is that it keeps long
quadrupeds from blocking corridors while the targeting cylinder (step 5) still
covers the whole body.

## Settling NM-B03 open items 2 and 3

**Item 2, radius vs height.** `AActor_execSetCollisionSize` (`0x005265a0`)
calls `0x0076eb20` at `00526629` with script `NewRadius` then `NewHeight`;
`0x0061ce20` stores arg1 at `+0x28c` and arg2 at `+0x288`; `0x00ebcb20` puts
`proxy+0x38` into the cylinder translation Z; and the skeletal writer passes
`halfZ` as arg2. So `+0x34` is CollisionRadius and `+0x38` is CollisionHeight
(half-height). `APlayerStart__vfunc_188` (`0x00704880`, call at `007048d5`) is
a further caller. Argument routing ORIGINAL CLIENT VERIFIED (static); the
radius/half-height meaning of the two arguments STRONGLY INFERRED (UE3
`SetCollisionSize(NewRadius, NewHeight)`, consistent across three callers).

**Item 3, which job NPC pawns use.**

- `PawnAppearanceJob` ctor `0x00eb7780` is called by the CompositedAppearanceJob
  ctor `0x00eb4ee0` (created at `00e00dfa` in `0x00e00ce0`) and by the two
  StaticMeshAppearanceJob ctors `0x00eb6c90` (from `0x00e9bbe0`) and
  `0x00eb6db0` (from `0x00e6dbd0`).
- The composited job's slots call the base `0x00eb7890` (proxy create) and
  `0x00eb7840` (proxy apply → `0x00ebcb20`) before their own work.

So every composited being runs the `PawnAppearanceProxy` apply, with the size
its compositing callback wrote. ORIGINAL CLIENT VERIFIED (static) for the code
path. That skeletal-bodied NPCs take the composited job (not the static-mesh
one, which looks up a `StaticMeshComponent`) is STRONGLY INFERRED; the creator
`0x00e00ce0` was not decompiled.

## Per-body-set radius table

Inputs: NM-B10 § 1 bounds (ORIGINAL CLIENT VERIFIED, cooked assets). Formula:
this doc (ORIGINAL CLIENT VERIFIED, code). The combination is **STRONGLY
INFERRED** because the runtime composited mesh may not equal the package mesh,
the `M+0x64` vector was assumed zero, and nothing was observed live. 100 UU =
1 m. Height is the half-height.

| Template | Body set | Radius (uu) | Radius (m) | Height (uu, half) | Targeting r / h (uu) | Evidence class | Label |
|---|---|---|---|---|---|---|---|
| 71 | `BS_MOB_Carnosaur` | 142.08 | 1.42 | 114.56 | 306.61 / 114.56 | STRONGLY INFERRED | TEST ONLY / NOT TESTED LIVE |
| 73 | `BS_MOB_Lenny` | 44.74 | 0.45 | 92.40 | 118.86 / 92.40 | STRONGLY INFERRED | TEST ONLY / NOT TESTED LIVE |
| 75 | `BS_MOB_Rhinolion00` | 225.73 | 2.26 | 226.41 | 483.08 / 226.41 | STRONGLY INFERRED | TEST ONLY / NOT TESTED LIVE |
| 76 | `BS_MOB_ScavDog` | 46.38 | 0.46 | 56.74 (56.60 if `M+0x64` is not on the box) | 103.28 / 56.74 | STRONGLY INFERRED | TEST ONLY / NOT TESTED LIVE |
| 79 | `BS_MOB_StraegisTitan` | 925.18 | 9.25 | 1763.64 (1743.72, same caveat) | 2389.46 / 1763.64 | STRONGLY INFERRED | TEST ONLY / NOT TESTED LIVE |
| 24, 1395 | `BS_HumanMale` (`HM_RefSkelMesh`) | 25.31 | 0.25 | 96.52 | 53.27 / 96.52 | STRONGLY INFERRED; the reference mesh is not the composited body, so weaker than the mob rows | TEST ONLY / NOT TESTED LIVE |
| 4 | `BS_MOB_DroneFlyer` | UNRESOLVED | | | | UNRESOLVED: mesh bounds not read | TEST ONLY / NOT TESTED LIVE |
| 69, 1396 | `MOB_Goauld_Drone` | UNRESOLVED | | | | UNRESOLVED: mesh bounds not read | TEST ONLY / NOT TESTED LIVE |
| 70 | `BS_MOB_BattleWalker` | UNRESOLVED | | | | UNRESOLVED: mesh bounds not read | TEST ONLY / NOT TESTED LIVE |
| 72 | `BS_MOB_Horden` | UNRESOLVED | | | | UNRESOLVED: mesh bounds not read | TEST ONLY / NOT TESTED LIVE |
| 74 | `BS_MOB_Rat` | UNRESOLVED | | | | UNRESOLVED: mesh bounds not read | TEST ONLY / NOT TESTED LIVE |
| 77 | `BS_MOB_StraegisBeacon` | UNRESOLVED | | | | UNRESOLVED: mesh bounds not read | TEST ONLY / NOT TESTED LIVE |
| 78 | `BS_MOB_StraegisFighter` | UNRESOLVED | | | | UNRESOLVED: mesh bounds not read | TEST ONLY / NOT TESTED LIVE |
| 80 | `BS_MOB_TwillaTree` | UNRESOLVED | | | | UNRESOLVED: mesh bounds not read | TEST ONLY / NOT TESTED LIVE |
| 81 | `MOB_AncientDrone_BS` | UNRESOLVED | | | | UNRESOLVED: mesh bounds not read | TEST ONLY / NOT TESTED LIVE |
| 34, 82, 1380, 1381 | `BS_JaffaMale` | UNRESOLVED | | | | UNRESOLVED: composited body, mesh bounds not read | TEST ONLY / NOT TESTED LIVE |
| 211 | `BS_GoauldMale` | UNRESOLVED | | | | UNRESOLVED: composited body, mesh bounds not read | TEST ONLY / NOT TESTED LIVE |

Notes:

- The script default 34 / 78 UU appears in no row on purpose: a pawn that
  finishes its appearance job no longer has it.
- The human row (25 UU) is smaller than the default. Player and humanoid bodies
  are composited from part meshes at runtime, so their bounds are the least
  certain inputs here.
- The unresolved mob rows need only a static read: the `FBoxSphereBounds`
  record of each body set's `SkeletalMesh` export, as NM-B10 § 1 did for six.

## Row (c): native override of pawn-pawn blocking

Flag maps used:

| Field | Bit | Meaning | Evidence | Class |
|---|---|---|---|---|
| actor `+0x74` | 14 | `bCollideActors` | native `SetCollision` `0x0076f3a0`: arg1 → bit 14, arg2 → bit 17, arg3 → `+0x70` bit 9; called by `AActor_execSetCollision` (`0x006e0f10`, call at `006e1007`) | ORIGINAL CLIENT VERIFIED (code); argument names from the UE3 signature STRONGLY INFERRED |
| actor `+0x74` | 17 | `bBlockActors` | same | same |
| component `+0x1c8` | 1, 2 | `CollideActors`, `BlockActors` | `UPrimitiveComponent_execSetActorCollision` (`0x0061d8f0`) writes bits 1 then 2 | STRONGLY INFERRED (decompiler argument binding is garbled; bit positions are not) |
| component `+0x1c8` | 3, 4 | `BlockZeroExtent`, `BlockNonZeroExtent` | `UPrimitiveComponent_execSetTraceBlocking` (`0x0061d830`) writes mask `0x18` | STRONGLY INFERRED (same caveat) |

Native writes found:

| Address | Function | Write | Target | Reading |
|---|---|---|---|---|
| `00ebcd41` | `0x00ebcb20` (proxy apply) | `AND [EAX+0x1c8], 0xfffffff7` | pawn CollisionComponent | clears `BlockZeroExtent` only |
| `00ec0748` | `0x00ec0710` (CompositedAppearanceProxy apply, `"Applying CompositedAppearanceProxy to skel mesh component"`) | `OR [ESI+0x1c8], 0xa` | skeletal mesh component | sets `CollideActors` and `BlockZeroExtent` |
| `00e9e0b9` | `0x00e9dfc0` | `OR [EDI+0x1c8], 0xa` | a component | same as above |
| `00eb6aa4` | `0x00eb6870` (static-mesh job) | `AND [EDI+0x1c8], 0xfffffffb` | the static mesh component, not a pawn cylinder | clears `BlockActors` on static-mesh appearances |
| `00d31832`, `00dee8fc` | `0x00d31790`, unfunctioned | `OR [ESI+0x74], 0xc000` | actor | sets bits 14-15; clears nothing |
| `00e69bba` | `0x00e69b20` | `OR [ESI+0x74], EDI` | actor | sets only |
| `00ebb669`, `00ebba25`, `00ebbc11` | `0x00ebb640`, `0x00ebb810`, `0x00ebbb70` | bit 0 of `+0x74` | actor | unrelated to blocking |

The callers of native `SetCollision` are `ADoorMarker`, `ALiftCenter`,
`AScout`, `ACoverLink`/`ANavigationPoint` paths (`0x009124b0`),
`USkeletalMeshComponent` (`0x006a0d70`, `0x006a2610`), `AActor__vfunc_93`, and
`0x0076f510` (`SetCollision(false, false, …)` after a float compare, reached
from `APawn__vfunc_117` and `AActor` vfuncs 118/121/122). All are stock UE3
classes; none is SGW-specific.

**Answer:** ORIGINAL CLIENT VERIFIED (static) for the proxy and composited
apply paths and the scanned `AND`/`OR` forms; UNRESOLVED for the whole client.
Within that coverage no native code overrides `bBlockActors` or
`CollisionCylinder.BlockActors` for SGW pawns. The proxy apply changes only
`BlockZeroExtent`, which makes line traces (clicks, shots) skip the cylinder;
with the composited apply setting `BlockZeroExtent` on the skeletal mesh,
zero-extent traces hit the mesh instead (STRONGLY INFERRED intent: per-poly
targeting). The `Default__Pawn` script default (blocks) stands within that
coverage. Not read: `MOV`-form writes of `+0x74` / `+0x1c8`, UnrealScript
`SetCollision` calls, code outside `0x00d00000-0x00ec2000`, and the trigger of
`0x0076f510`. A `0x0076f510` call on a pawn would turn blocking off; its
trigger (likely a stock engine state such as leaving world bounds) was not
identified: residual UNRESOLVED. Whether this raises D-NM31 is the
orchestrator's call (ruling `worknotes/NM-B10.md`).

## OD-4 note for the NM-B04 gate

Reported, not decided. The radius is the mesh size, not a tuned per-creature
number, and it is a quarter of the longest horizontal width. If NM-B04 adopts
these values, mob spacing grows a lot for large bodies (Titan 9.25 m, Rhinolion
2.26 m, Carnosaur 1.42 m) and shrinks slightly for small ones (Lenny 0.45 m,
ScavDog 0.46 m). All rows are STRONGLY INFERRED, so the "ORIGINAL CLIENT
VERIFIED only" rule still yields nothing. Promoting a row needs the live read
below. OD-4 is the owner's call at the NM-B04 gate.

## x64dbg recipe (written, not run)

Purpose: promote table rows to ORIGINAL CLIENT VERIFIED. Needs the user's OK
before any live use.

1. Settings: fast resume **off**. Attach to a running `SGW.exe` in a zone with
   the target creature not yet in view.
2. Non-freezing logging breakpoint on `0x00ebcb20`, entry (`ECX` = proxy):
   `bp 0x00ebcb20`, `SetBreakpointCondition 0x00ebcb20, 0` (never breaks),
   `SetBreakpointLog 0x00ebcb20, "proxy={x:ecx} r={x:[ecx+34]} h={x:[ecx+38]} tr={x:[ecx+3c]} th={x:[ecx+40]} arg={x:[esp+4]}"`.
   The four values are raw IEEE-754 dwords; convert to floats afterwards.
3. Same style on `0x00ebca30` and `0x00ebca50`, logging `ecx`, `[esp+4]` and
   `[esp+8]` (the two float arguments), to tie each write to its apply.
4. Walk the creature into view; match `pawn` to the entity by its position.
5. Remove the breakpoints and detach. Copy the log lines into a worknote.

## Reconciliation

- collision-radii.md (NM-B03) said the ctor zeroes the fields and no writer was
  found. The ctor part is confirmed; the writers are above. Its open items 1-3
  are updated to point here.
- body-dimensions.md (NM-B10) line 29 said NM-B09 "has not found" the writer.
  That was stale; the NM-B10 note now names the writers and their evidence
  limits (CodeRabbit fix, wave B2).
- `straegis-titan-animation-path.md` § 5 (no native BodySet resize): disputed
  by NM-B03; this doc adds that the resize is from mesh bounds.

## Open items

1. Read the `SkeletalMesh` `FBoxSphereBounds` for the UNRESOLVED body sets
   (static, cheap), and the `Origin` property each mesh may tag.
2. Confirm live with the recipe above (needs the user's OK).
3. Composited humanoids: the runtime mesh bounds after compositing are not
   recoverable statically; only the live read settles them.
4. The trigger of `0x0076f510` for pawns (row (c) residual).
