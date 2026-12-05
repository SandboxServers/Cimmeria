# Straegis Titan Animation Path, Collision Radius and RotationRate

> **Last updated**: 2026-11-28
> **Source**: `SGW.exe` (headless Ghidra, `tools/re/ghidra-headless/Probe.java`); cooked client packages `CookedPC\Packages\Character\MOB_StraegisTitan.upk`, `CookedPC\Packages\GLB_Components.upk`, a byte scan of all 5,488 `.upk`/`.umap` files under `CookedPC`; script packages `Content\FRScript\Engine.u` and `SGWGame.u`; the seeds `db/resources/Events/Seed/straegis_titan_events.sql`
> **Confidence**: HIGH for the missing BodySet data and the RotationRate default (byte-exact reads). MEDIUM for the apply path reading (BodySet +0x74 as AnimationTreeName is inferred, U2). MEDIUM for the claim that the Titan ends with no AnimTree and no AnimSets at runtime (follows from the code, not observed in a live client).
> **Issue/packet**: NX-32d (`docs/analysis/npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md` § 3, item 1f); feeds NX-32c, NR-41d and NY-53d; client-patch decision G3 / D-NY9
> **Related findings**: [straegis-titan-assets.md](straegis-titan-assets.md) (NX-04), [straegis-titan-vfx-and-tasker.md](straegis-titan-vfx-and-tasker.md) (NX-05), [creature-animation-path.md](creature-animation-path.md) (NX-07), [scavdog-attack-binding.md](scavdog-attack-binding.md), [being-eye-heights.md](being-eye-heights.md)

---

## TL;DR

None of the Titan's 12 sequences has a path to play in the shipped client,
and no server row can give it one. The client builds a creature's animation
state from its BodySet. `BS_MOB_StraegisTitan` has neither of the two
properties that state needs:

1. **No `AnimationTreeName`.** The BodySet apply code loads the AnimTree by
   that name and assigns it only if the load succeeds. With an empty name
   the mesh is never given `MOB_StraegisTitan_Animtree`.
2. **No `BodyStances`.** The stance filter empties the mesh's AnimSets and
   then adds one AnimSet per matching stance row. With no rows the mesh ends
   with zero AnimSets, so `StraegisTitan_Anim` is never bound.

The script pawn has no skeletal mesh component of its own to fall back on, and
no other package in the cooked tree names the Titan's AnimSet, AnimTree or
BodySet. So the KIS one-shots the server already sends (`sAnimOneShot` in
sequences 3030-3034) find no node and no sequence. Even if the BodySet were
fixed, the AnimTree has no `Playback` node for those one-shots. The fix is a
client patch to `MOB_StraegisTitan.upk` (G3 / D-NY9); there is no
server-only fix. Class of this conclusion: STRONGLY INFERRED. U1 (a memory
read on a live Titan) and U2 settle it. If the live Titan plays any
animation, this model is wrong.

The client collision cylinder is 34 UU (0.34 m) for every being, the Titan
included, as far as the native code and SGWGame.u show; it is a stock UE3
default, not a Titan size. NX-32c's 7.2 m reach
comes from the physics box and stays as it is. `RotationRate` is
`(20000, 20000, 20000)` Rotator units per second (about 109.9 degrees per
second) from `Engine.Pawn`, and no SGW class overrides it.

## Evidence classes

- **ORIGINAL CLIENT VERIFIED**: read from `SGW.exe` code or from client
  package bytes.
- **STRONGLY INFERRED**: follows from verified facts, but no live client was
  observed doing it.
- **UNRESOLVED**: the evidence does not settle it; see [Open questions](#open-questions).

No decompiled bodies are reproduced here; the addresses are enough to
re-derive every step.

## 1. How the client gives a creature its animations

`CompositedAppearanceProxy::ApplyToPawn` (`FUN_00ec0840`) applies a BodySet to
a pawn. It calls five helpers in order:

| Step | Function | What it does | Class |
|---|---|---|---|
| 1 | `FUN_00ec0710` | Sets the skeletal mesh from the BodySet's `RefSkelMesh` (`FUN_00608dd0`, BodySet `+0x6c`), then resolves the AnimTree (below) | ORIGINAL CLIENT VERIFIED |
| 2 | `FUN_00e7bcf0` | Walks the pawn's BodyComponents (`pawn+0x3c4`, count `+0x3c8`) for the matching BodySet and fills the `pawn+0x410` map from 16-byte entries. Purpose not decoded (likely Kismet, particle or sound hooks) | ORIGINAL CLIENT VERIFIED (control flow); purpose UNRESOLVED |
| 3 | `UGameEngine__unknown_00e7ba70` | Builds the component meshes (`pawn+0x444/0x448`) from the BodyComponent's composite meshes | ORIGINAL CLIENT VERIFIED |
| 4 | `FUN_00e7b4c0` | The stance filter: empties the mesh's AnimSets, then adds the AnimSet of each `BodyStances` row whose stance bytes match `pawn+0x3d0..0x3d2` (NX-07) | ORIGINAL CLIENT VERIFIED |
| 5 | `FUN_00e7b7c0` | Binds named AnimTree nodes to the pawn (`FUN_00e7b690`, then a named-node lookup over BodySet `+0x48`/`+0x4c` with `FUN_00687680`, collected into `pawn+0x424`). It runs only when the mesh has an AnimTree instance (`mesh+0x2a0`) | ORIGINAL CLIENT VERIFIED |

**The AnimTree step inside `FUN_00ec0710`:**

- If the BodySet's cached tree (`+0x70`) is null, it calls
  `UObject::StaticLoadObject` with the AnimTree class (`DAT_01ee323c`). The
  name passed is the FString at BodySet `+0x74` when its length (`+0x78`)
  is non-zero, and otherwise the empty string (`PTR_017f8e10`). The result
  is stored back in `+0x70`. **ORIGINAL CLIENT VERIFIED.**
- Only if the result is non-null, and differs from the mesh's current
  template, does it call `FUN_0060f150`. That is the native behind
  `SkeletalMeshComponent.SetAnimTreeTemplate` (exec thunk `0x0060f2b0`).
  **ORIGINAL CLIENT VERIFIED.**
- So BodySet `+0x74/+0x78` is the `AnimationTreeName` property. **STRONGLY
  INFERRED** from the layout: an FString loaded as an AnimTree, and
  `AnimationTreeName` is the only string property a BodySet carries for it.
- An empty name loads nothing, so the cache stays null, the load is retried
  on every apply, and the mesh keeps whatever template it already had.
  **ORIGINAL CLIENT VERIFIED.**

**What the mesh "already had"** is nothing:

- `Default__SGWGamePawn` (`SGWGame.u` export 535) lists three default
  components: `Sprite`, `CollisionCylinder` and `Arrow`, plus
  `TargetingCylinder`. There is no `SkeletalMeshComponent`, so no default
  `AnimTreeTemplate` or `AnimSets`. **ORIGINAL CLIENT VERIFIED.**
- The only AnimTree-related name in the `SGWGame.u` name table is
  `bHaltAnimTree`. **ORIGINAL CLIENT VERIFIED.**
- So the pawn mesh (`pawn+0x34c`) is created natively with no template, and
  the Titan's mesh has no AnimTree unless the BodySet names one. **STRONGLY
  INFERRED.**

## 2. What the Titan's BodySet lacks

From NX-04 ([straegis-titan-assets.md](straegis-titan-assets.md)), **ORIGINAL
CLIENT VERIFIED**:

- `BS_MOB_StraegisTitan` (export 32) has only `BodyMaterials` (3),
  `Physics` and `RefSkelMesh`. It has no `BodyStances` and no
  `AnimationTreeName`.
- Of the 17 MOB BodySets, only the Titan's and the Horden's lack both. The
  Fighter and the Beacon carry both.
- The AnimTree (export 30) wires only `sIdle1`, `sWalkF` and `sRunF` under
  `BlendBySpeed`. It has no `AnimNodeSlot` and no `SGWAnim_SequenceListPlayer`.

This packet adds the cross-tree scan (**ORIGINAL CLIENT VERIFIED**, with the
caveat in U4):

- A byte search of all 5,488 `.upk` and `.umap` files under `CookedPC`
  (5.70 GB) finds `StraegisTitan_Anim` and `MOB_StraegisTitan_Animtree` only
  in `MOB_StraegisTitan.upk`.
- `BS_MOB_StraegisTitan` appears in `MOB_StraegisTitan.upk` and in
  `GLB_Components.upk`, the global BodyComponent list.
- No map, Kismet package, `KD_*` package or `Straegis-VFX` package names the
  Titan's AnimSet or AnimTree. So no Kismet `SeqAct_PlayAnim` or custom-anim
  action targets them by name.

Combined with § 1, the runtime result is: the mesh has no AnimTree, so steps
4 and 5 have nothing to drive, and it has zero AnimSets. The Titan renders in
its reference or bind pose. Lomiada's UAT note, "virtually all skeletal
animations missing" (reconcile item 1f), matches only if no animation plays at
all; "virtually all" in the note leaves one open, which U1 checks. That this
is the pose she saw is **STRONGLY INFERRED**; U1 confirms it.

## 3. Per-sequence paths

All 12 sequences are in `StraegisTitan_Anim` (AnimSet export 29; lengths from
NX-04). "Server row" means a seeded sequence that names the anim.

| Sequence | Length (s) | Intended path | Server row | Path in the shipped client | Fix |
|---|---|---|---|---|---|
| `sIdle1` | 2.667 | AnimTree `BlendBySpeed` (idle) | none needed | none: no tree assigned, no AnimSet bound | client patch |
| `sWalkF` | 2.0 | AnimTree `BlendBySpeed` (walk) | none needed | none, as above | client patch |
| `sRunF` | 2.0 | AnimTree `BlendBySpeed` (run) | none needed | none, as above | client patch |
| `DMelee_FINAL` | 5.0 | KIS `SeqAct_PlayOneShot` on `Playback` | 3030 (`sAnimOneShot`, `cAnimOneShot`) | none: no AnimSet, and no `Playback` node in the tree | client patch |
| `DRAttack_FINAL` | 4.333 | the same | 3031 | none | client patch |
| `CreateTasker` | 5.633 | the same | 3032 | none | client patch |
| `DentonateTasker_FINAL` | 4.333 | the same | 3033 | none | client patch |
| `DTransition` | 2.7 | the same | 3034 | none | client patch |
| `sHit` | 1.3 | hit-reaction one-shot (KD_MOBs, NY-53a) on `Playback` | none | none | client patch |
| `Death` | 10.967 | a one-shot or death node | none | none | client patch |
| `DIdle1` | 4.0 | a second locomotion set after `DTransition` | none | none: the tree has no `D*` branch | client patch |
| `DRunF` | 2.0 | the same | none | none | client patch |

Classes:

- **Path in the shipped client: STRONGLY INFERRED** for "no AnimSet is bound and no tree assigned": each premise is ORIGINAL CLIENT VERIFIED (§ 1 and § 2), but the identity of BodySet +0x74 is STRONGLY INFERRED (U2), compressed packages were not scanned (U4) and no live client was read (U1). The bind pose is STRONGLY INFERRED.
- **Intended path:** the `BlendBySpeed` rows are ORIGINAL CLIENT VERIFIED
  (the tree wires them). The one-shot rows are STRONGLY INFERRED: the
  server's KIS rows and NX-05's `Effect_Source` reading say they play on
  `Playback`, the node every other creature tree has (scavdog-attack-binding
  § 4). The `Death` and `D*` locomotion rows are UNRESOLVED (U3).
- **Server rows: ORIGINAL CLIENT VERIFIED** for the KIS package and NVP
  names. The rows themselves are RECONSTRUCTED seeds.

So the three candidates in the packet brief all fail:

- **A missed slot node:** none exists (NX-04 export table).
- **A Kismet action in another package:** no package names the anims or the
  tree (§ 2).
- **A native call:** the only native writers of AnimSets and the tree are
  the BodySet steps in § 1, and both need the missing properties.
  `USeqAct_PlayOneShot` has no native behaviour (NX-07, `0x00dc8b80`).

## 4. Fix classification

**There is no server-only fix (STRONGLY INFERRED).** The server cannot set an
AnimTree or AnimSets on a client mesh. NVP and sequence rows only choose which
anim name a KIS one-shot asks for. No other BodySet uses the Titan's mesh, so
switching template 79's body set does not help.

The client patch has three parts. It belongs under G3 / D-NY9 and needs a
maintainer decision:

1. Add `AnimationTreeName` = `MOB_StraegisTitan.MOB_StraegisTitan_Animtree`
   to `BS_MOB_StraegisTitan`. This restores `sIdle1`, `sWalkF` and `sRunF`.
2. Add a `BodyStances` row binding `StraegisTitan_Anim` for the default
   stance bytes (0, 0, 0), copying the Fighter's or Beacon's row shape.
   Without it the tree has no sequences to play.
3. Reproduce the ScavDog layout: a new AnimNodeBlendList named `PlaybackChooser` (where it sits in the tree is not stated in `scavdog-attack-binding.md`; match MOB_ScavDog_AnimTree #9), with `Child1` = the existing `BlendBySpeed` node and `Child2` = a new `SGWAnim_SequenceListPlayer` named `Playback` (MOB_ScavDog_AnimTree #9 and #171, `scavdog-attack-binding.md` Q1). With it, sequences 3030-3034 and `sHit` might play with no server change. This is UNRESOLVED, not inferred: NR-41b H1 ([pru-scavdog-attack-anims.md](pru-scavdog-attack-anims.md)) says the ScavDog layout alone plays nothing, because the one-shot op also needs `MaskChooser` and `MaskStyleChooser` (NR-41b U1 is open), and NX-07 U5 is open. Do not cut a patch from this recipe before U1 is answered. A `cPlayback` node is not needed: the `cAnimOneShot` op then simply does nothing, as on the ScavDog.

`DIdle1`/`DRunF` and `Death` need more authoring (a `D*` locomotion branch and
a death node) and are out of scope until U3 is settled.

Parts 1 and 2 are BodySet property edits; part 3 adds an AnimTree export.
Patch 011 shows that adding names to a package is the risky part
(`data/client-patches/README.md`; non-client name entries read as
`NAME_None`). Lab-load the patch before adding it to the signed manifest.

## 5. Collision radius (for NX-32c and NR-41d)

| Size | Value | Source | Class |
|---|---|---|---|
| Client collision cylinder | radius 34 UU (0.34 m), half-height 78 UU | `Engine.u` `CollisionCylinder` (12549); `SGWGamePawn.TargetingCylinder` the same; `Default__SGWGamePawn` and its cylinder override nothing ([being-eye-heights.md](being-eye-heights.md) § 1) | ORIGINAL CLIENT VERIFIED |
| Native resize from a BodySet | none found | the only cylinder setter is `UCylinderComponent::execSetCylinderSize` (`0x0061f270`, writes `+0x288`/`+0x28c`), reachable only from script; nothing in the § 1 apply path calls it | ORIGINAL CLIENT VERIFIED (no native caller; SGWGame.u has no SetCylinderSize or SetCollisionSize name, byte scan of the package); map and Kismet callers not searched (STRONGLY INFERRED none) |
| Titan physics box | `RB_BodySetup` on `Leg01`, half-widths about 4.2 × 3.1 m, half-height about 10.5 m | NX-04 | ORIGINAL CLIENT VERIFIED for the numbers; the frame and what the box collides with are UNRESOLVED (NX-04) |

The cylinder is the same 0.34 m for a rat and for the Titan, so it is not a
creature size. **The client yields no Titan-specific collision radius, so NR-41d's trigger (a radius other than 4.2 m) is not met: leave row 79 at 7.2 m** (3.0 m plus the 4.2 m box half-width, NX-32c). Both the 4.2 m half-width as a creature radius and the 7.2 m reach are STRONGLY INFERRED. Using 0.34 m would make the Titan's reach 3.34 m,
which is the "3 m center-based reach" Lomiada called unsuitable (reconcile
item 3). The client never uses the box for reach.

## 6. RotationRate (for NY-53d)

| Export | Property | Value | Class |
|---|---|---|---|
| `Engine.u` `[10292]` `Default__Pawn` | `RotationRate` (`StructProperty`, `Rotator`, 12 bytes; the tag starts at byte 1729 of the export) | Pitch 20000, Yaw 20000, Roll 20000 | ORIGINAL CLIENT VERIFIED |
| `SGWGame.u` | `RotationRate` occurs only inside the `PawnRotationRate` AnimNode variable (a transient animation input fed from `LastPawnYaw`, not a turn limit); no `SGWGame.u` class overrides `RotationRate` ([remote-yaw-filter.md Q5](../../analysis/npc-combat-master/re/remote-yaw-filter.md#q5-u5-does-a-remote-pawns-yaw-also-go-through-rotationrate)) | n/a | ORIGINAL CLIENT VERIFIED |
| `Engine.u` `[870]` `Default__Actor` | no `RotationRate` tag | n/a | ORIGINAL CLIENT VERIFIED |

- 20000 Rotator units per second is 20000 × 360 / 65536 = **109.86 degrees per
  second** for every being.
- For `step_yaw`, NY-53d can use the engine default, naming the class
  `Engine.Pawn` in the comment. There is no per-creature value to read.
- Whether the client applies `RotationRate` to a server-driven NPC at all is
  **UNRESOLVED** (U5). If its remote-entity movement filter sets rotation
  directly, the client shows exactly the yaw the server sends, and the
  server-side cap is the only smoothing.

**Tool gotcha.** `tools/upk_parser.py` `read_export_properties` returns 51
properties for `Default__Pawn` and stops before `RotationRate`. The value
above was read straight from the export bytes by the name index (9329).
Check the raw tag before taking that parser's silence as "not set".

## Open questions

| # | Question | Evidence that settles it |
|---|---|---|
| U1 | Does the live Titan really have no AnimTree and zero AnimSets? | A lab memory read on a spawned Titan pawn: mesh `+0x2a0` (tree instance, expect null) and the AnimSets count at `+0x2fc` (expect 0); plus a screenshot of the pose |
| U2 | Is BodySet `+0x74/+0x78` the `AnimationTreeName` property? | A memory read of `+0x74` on the Fighter's or Beacon's BodySet object, expected to point at its tree path string |
| U3 | How were `Death`, `DIdle1` and `DRunF` meant to play? | A creature tree with a death node or a stance-switched locomotion branch; the Beacon's or Fighter's tree is the first place to look |
| U4 | Could a compressed package hide a reference the byte scan missed? | A count of `CookedPC` packages with `PKG_StoreCompressed` set, and a name-table scan of those after decompression |
| U5 | Does the client turn a remote NPC at `RotationRate` or snap to the sent yaw? | A decompile of the remote-entity movement filter's rotation write, or a lab watch of `Rotation` on a turning NPC across ticks |
| U6 | What does `FUN_00e7bcf0` put in `pawn+0x410`? | A decompile of its consumers; not needed for the Titan fix |

## Evidence trail

| Claim | Evidence |
|---|---|
| ApplyToPawn order | `FUN_00ec0840` calls `FUN_00ec0710`, `FUN_00e7bcf0`, `UGameEngine__unknown_00e7ba70`, `FUN_00e7b4c0`, `FUN_00e7b7c0` |
| Tree loaded by name, set only on success | `FUN_00ec0710`: `UObject__StaticLoadObject` with class `DAT_01ee323c`, name from BodySet `+0x74`/`+0x78` or `PTR_017f8e10`; `FUN_0060f150` (exec `0x0060f2b0`) |
| AnimSets come only from stance rows | `FUN_00e7b4c0` (NX-07, [creature-animation-path.md](creature-animation-path.md)) |
| Node binding needs a tree | `FUN_00e7b7c0` returns unless `mesh+0x2a0` is set; asserts cite `.\Src\SGWGamePawn.cpp` |
| No script mesh default | `SGWGame.u` exports 535 and 550-553 |
| Titan BodySet and tree contents | NX-04, `MOB_StraegisTitan.upk` exports 29-32 |
| No other referrers | byte scan of 5,488 `CookedPC` packages for the four Titan names |
| One-shot has no native behaviour | `USeqAct_PlayOneShot` `vfunc_0` `0x00dc8b80` (NX-07) |
| Server one-shot rows | `straegis_titan_events.sql`, sequences 3030-3034, `KIS-abilities_human.KIS-SA_Effect_Source` |
| Cylinder setter | `UCylinderComponent_execSetCylinderSize` `0x0061f270` |
| RotationRate | `Engine.u` `[10292]` tag at byte 1729, name index 9329; `SGWGame.u` name table |
