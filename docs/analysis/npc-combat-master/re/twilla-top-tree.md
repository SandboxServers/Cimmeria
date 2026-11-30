# Twilla Tree top tree: FUN_00dcf220 callers, bone names, anim refresh (NM-D22)

Status: research only. No code, seed or patch changed. Nothing here was run in
the lab or against a live client: every row is **TEST ONLY / NOT TESTED LIVE**.
Package facts come from read-only reads of a client copy
(`Packages/Character/MOB_TwillaTree.upk`, 199 exports;
`Packages/KIS-abilities_human.upk`, 4511 exports) with `tools/upk_parser.py`.
Code facts come from static headless-Ghidra decompiles of `SGW.exe` on
2026-11-30 (`-readOnly`, `tools/re/ghidra-headless/Probe.java`).

This note answers Q1, Q2, Q4 and Q5 of
[twilla-upper-half.md § Open questions](twilla-upper-half.md#open-questions)
and gives the NM-K07 gate verdict. Export numbers are 0-based (`upk_info` /
`upk_parser` index) with the 1-based number in brackets.

## Evidence classes used

| Class | Meaning here |
|---|---|
| ORIGINAL CLIENT VERIFIED (static) | Read from a shipped package or a decompile of `SGW.exe`; not observed running |
| STRONGLY INFERRED | Follows from two or more static facts; no runtime trace |
| UNRESOLVED | Not settled by any evidence gathered; carries a C15 status |

A decompile read is labelled "Original behavior verified (static)"; a package
read "Original asset verified".

## Short answer

1. **Q2: the skeletons share one bone name, `SOCKET`.** O11b would drive 94 of
   the top mesh's 95 bones from nothing, so it would kill the living upper half.
   O11b does not hold (STRONGLY INFERRED; the skeleton mismatch is verified, the 2009 bone-map behaviour is not).
2. **Q5: no stop.** A23 found that the BSF_Dead handlers leave attached
   components alone.
3. **Q1: every caller passes the tree of the mesh its Kismet `Target`
   resolves to.** None is hard-wired to the main mesh. A `Target` bound to a
   pawn-owned `SkeletalMeshComponent` makes the op use that component's tree.
   The shipped op `SeqAct_ComponentSlotAttachment` can write a socket-attached
   SkeletalMeshComponent into its Mesh variable (the written value is not visible in the decompile; STRONGLY INFERRED).
4. **Q4: `FUN_00608320` is the AnimSets refresh, not the per-frame tick.**
   STRONGLY INFERRED (body and callers read; the vfunc +0x118 target and the TickComponent slot were not read).
5. **Verdict (d): UNRESOLVED, with one candidate Kismet data route (O11e).**
   Three links are unread (§ Verdict); NM-D23 reads them. The candidate is a
   package edit with no client code change, but it lives in the shared
   `KIS-abilities_human.upk` death sequence, not in the Twilla package, so it
   needs OD-5 (§ Verdict, condition 1).

## Q2: bone tables (step 1)

The bone tables were read from the `USkeletalMesh` native tail (RefSkeleton
after Bounds, Materials, Origin and RotOrigin).

| Fact | Evidence | Class / status |
|---|---|---|
| Bottom mesh #190 [191]: 30 bones, depth 4; bone 29 is `SOCKET`, parent `Root`, at z = 210.99 | RefSkeleton read of #190 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Top mesh #191 [192]: 95 bones, depth 9; bone 0 (root) is `SOCKET` | RefSkeleton read of #191 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| The one shared name is `SOCKET`. The other 94 top bones (the tentacle and trunk chains) have no namesake in the bottom skeleton | name-by-name compare of both tables | ORIGINAL CLIENT VERIFIED / Original asset verified |
| AnimSet #38 [39] tracks name the bottom bones, #39 [40] the top bones | `TrackBoneNames` of both sets | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Sockets: #192 [193] `TopSocket` on bone `SOCKET`, offset (0, 0, -208.5); #193 [194] `Aim` and #194 [195] `Loot` on `Origin`; #195 [196] `Aim` on `SOCKET` | socket exports | ORIGINAL CLIENT VERIFIED / Original asset verified |
| The top mesh is built to sit on the bottom's `SOCKET` bone: the top root and the bottom `SOCKET` coincide once the -208.5 offset is applied | the rows above | STRONGLY INFERRED / Strongly inferred |
| With `bShareParentAnimTree` true, UE3 maps child bones to parent bones by name; an unmatched bone keeps the reference pose. So the 94 unmatched top bones would stand in the bind pose, alive and dead | UE3 `ParentBoneMap` contract (later-UE3 source; the 2009 build's function was not decompiled) | STRONGLY INFERRED / Strongly inferred |

Q2 answer: the skeletons do not share bone names. **O11b fails**: like O11d it
removes the living idle. C15 for the 2009 bone-map code: not-searched-exhaustively;
searched: none of `SGW.exe` for the parent-bone map; next source: the xrefs of
the `bShareParentAnimTree` field in `USkeletalMeshComponent`.

## Q5: BSF_Dead and attached components (step 2)

Cited from NM-A23, [beacon-emitter-end.md § 8](beacon-emitter-end.md), the
paragraph "For NM-D21 Q5": the BSF_Dead handlers `0x00e6e330` and `0x00e791d0`
do not stop, pause or detach attached components or touch their animation
(Original behavior verified (static) for both). A23's limits: the vtable calls
+0x20/+0x24/+0x2c/+0x34 inside `0x00e6e330` and the component-swap side effects
were not followed, and no other tick path was searched (C15
not-searched-exhaustively). As A23 allows, this note takes "Q5 finds no stop"
as **STRONGLY INFERRED / Strongly inferred**. Not re-read: A23 left no
UNRESOLVED item this packet could settle.

## Q1: the six other callers of `FUN_00dcf220` (step 3)

Class names come from the RTTI type descriptors next to each vtable.

| Caller | Class, vtable slot | Tree it passes | Trigger | Data reach |
|---|---|---|---|---|
| `0x00dcc470` | `USeqAct_PlayAnimationBase` (vtable `0x019cccf4`, TD `0x01e51904`), slot 81 helper: stop and restart. If `node+0xc0 & 2` it calls `FUN_00dcc250` (pawn+0x3d4), `FUN_00dcc300` (pawn+1000) and node vfunc +0x110; gated on op+0x88 bit 0 | `mesh+0x2a0` of the mesh from `FUN_00dca410`; node cache `pawn+0x3fc` | called by the three restart paths below | through the subclasses |
| `0x00dccfb0` | `USeqAct_PlayBIE` (vtable `0x019cce6c`, TD `0x01e5192c`, name `.?AVUSeqAct_PlayBIE@@`), slot 81 | as above | Kismet input; restarts through `0x00dcc470` when `node+300` is 1, 2 or 3 and `node+0xb4/0xb8` match an op pair at +0x100/+0x108/+0x110 | yes: a Kismet op |
| `0x00dcc930` | `USeqAct_PlayBIE`, slot 84 (latent tick); bails when the mesh has the frozen bit 0x40000 | as above | Kismet latent update | yes |
| `0x00dcd0b0` | `USeqAct_PlayOneShot` (vtable `0x019ccfe4`, name at `0x01e51954` `.?AVUSeqAct_PlayOneShot@@`), slot 81 | as above | Kismet input; restarts when `node+0xb4/0xb8` equal op+0x100/+0x104 | yes |
| `0x00dcd630` | `USeqAct_PlayRecoil` (vtable `0x019cd15c`, TD `0x01e51970`, name `.?AVUSeqAct_PlayRecoil@@`), slot 81 | as above | Kismet input; restarts when `FUN_00497f80(node+0xb4, op+0x188)` | yes |
| `0x00dcd160` | `USeqAct_PlayRecoil`, slot 84 (latent tick, float delta) | as above | Kismet latent update | yes |

All six: Original behavior verified (static). None is a native event handler;
all are Kismet ops. With `0x00dcc570` (PlayOneShot slot 84, read in NM-D21),
all seven callers share one resolve step.

**The resolve step, `FUN_00dca410`** (Original behavior verified (static)):

```c
FUN_006b5ac0(this, &list, L"Target");          // the op's Target variable
for each obj in list:
  if (class chain of obj contains ASGWGamePawn)    // DAT_01ef26d4
      { *pawn = obj; *mesh = obj + 0x34c; }        // main mesh
  else {
      *mesh = FUN_0055c820(obj);                   // IsA DAT_01ee2e30
      if (*mesh) *pawn = FUN_00d404b0(*(*mesh + 0x4c));  // owner as ASGWGamePawn
  }
return pawn && mesh && *(mesh + 0x2a0);           // the mesh has a tree
```

`DAT_01ee2e30` is the `USkeletalMeshComponent` class. Its builder (mislabelled
`UGameEngine__unknown_0060f750`) allocates a class of size 0x450, asserts in
`.\Src\UnSkeletalComponent.cpp` and names it with the string at `0x0184f6a2`,
`L"SkeletalMeshComponent"` (Original behavior verified (static)).

So NM-D21's "tree filter" is not a main-mesh filter. `FUN_00dcf220` keeps the
cached nodes whose `node+0x3c` equals the resolved mesh's tree. When `Target`
is the pawn, that is the bottom tree, and the cached `TopPlayback` (tagged with
the top tree by `FUN_00e7b7c0`) is skipped. When `Target` is the top mesh
component, the same filter keeps `TopPlayback` (STRONGLY INFERRED from the two
static reads).

**What puts the top mesh in a Kismet variable.** `SeqAct_ComponentSlotAttachment`
(vtable `0x019cc12c`, Activated `FUN_00dcb710`;
[npc-ranged-weapon-fx-native.md](../../../reverse-engineering/findings/npc-ranged-weapon-fx-native.md))
matches its slot key against each slot entry (`_wcsicmp`). For a match it calls
`FUN_0060ae80(pawn+0x34c, <entry socket name>, DAT_01ee2e30)`, which finds the
`SkeletalMeshComponent` attached to the main mesh at that socket. It then
writes the object variable `Mesh` (`0x019cbc68`) through `FUN_00dca220`
(Original behavior verified (static) for the calls). That the written object is
the found component is STRONGLY INFERRED: the value passed is not visible in
the decompile. That the entry list at variant+0x2c is the BodySocket list is
STRONGLY INFERRED (stride 0x50, key at +0, socket name at +0xc). Twilla's
BodySocket #43 [44] uses slot `Weapon` and socket `TopSocket` (NM-D21 step 1).

Q1 answer: a caller passes an attached tree whenever its `Target` is an
attached `SkeletalMeshComponent`. The route needs only Kismet data if the unread links in § Verdict hold (NM-D23).
STRONGLY INFERRED / Strongly inferred.

C15 for the remaining links: whether any shipped Kismet already wires
`ComponentSlotAttachment.Mesh` into a play op's `Target`: not-searched-exhaustively.
Searched: the NY-54f sweep, which found no op naming `TopPlayback`. Not
searched: the `VariableLinks` of the 4511 `KIS-abilities_human` exports for a
shared `SeqVar_Object`.

## Q4: `FUN_00608320` (step 4)

```c
if (*(mesh + 0x2a0)) { ++*(mesh + 0x364); Animations->vfunc[0x118/4](); }
```

Callers: `USeqAct_FreezeThaw__vfunc_85` (`0x006a5e24`), `FUN_00e7b4c0`
(`0x00e7b653`, `0x00e7b684`), `FUN_00e9cc80` (sets the mesh, then
`0060f130`/`0060f9c0`, `608320`, vfuncs 0x1e4/0x1e8) and
`GameEntity__unknown_00e9d860`. Original behavior verified (static).

Q4 answer: it is the component and AnimSets refresh (re-init) call, run when the
mesh, the AnimSets or the freeze state changes. It is not the per-frame tick. STRONGLY INFERRED (body and callers read; the vfunc +0x118 target and the TickComponent slot were not read; the callers list above stays Original behavior verified (static)).
`FUN_00e7b4c0` skips it for a frozen mesh. This changes only the wording of
NM-D21 step 3: the top mesh keeps animating because nothing freezes it, not
because a tick is skipped. C15 for the per-frame tick: not-searched-exhaustively;
searched: the callers of `0x00608320`; next source: the component tick
(`USkeletalMeshComponent` vtable, the `TickComponent` slot).

## Verdict for the NM-K07 gate (step 5)

**(d) UNRESOLVED, read by NM-D23 ([twilla-slot-links.md](twilla-slot-links.md)). The play ops can reach TopPlayback when Target is the top component (Original behavior verified (static)). Links 1 and 3 of O11e hold (Original asset verified; Original behavior verified (static)); link 2 holds in code, but the runtime BodySet and records of a Twilla pawn are STRONGLY INFERRED only. Not tested live.**

Links read by NM-D23 ([twilla-slot-links.md](twilla-slot-links.md)): (1) variant+0x2c (stride 0x50) is the BodySocket array, and #43 [44] holds `Weapon` / `TopSocket` (Original asset verified; Original behavior verified (static)); (3) FUN_00dca220 writes the FUN_0060ae80 return, the component attached at TopSocket, to Mesh, and nothing on a miss (Original behavior verified (static)); (2) pawn+0x3c0 is ASGWGamePawn.BodySet, written with pawn+0x3c4 by FUN_00eb4be0 from the appearance description (desc+0x70, desc+0x94) (Original behavior verified (static)), and BodySet #44 [45] selects #43's only variant (Original asset verified). Still open: that a Twilla pawn gets BodySet #44 [45] and #43 [44] at run time. C15: not-searched-exhaustively; next source: the writers of desc+0x70 and desc+0x94, or one live read of pawn+0x3c0/+0x3c4 (owner approval); and what attaches the top mesh at TopSocket (STRONGLY INFERRED). Until that closes, the O11e rows below are a candidate list, not the K07 gate's edit list; the missing export numbers are in [twilla-slot-links.md § Step 3](twilla-slot-links.md#step-3-export-numbers-in-kis-abilities_humanupk).

At death, one extra branch in the shared death sequence plays the top half's
own `sDeath1` on `TopPlayback`. The top AnimSet #39 [40] already holds
`sDeath1` (1.2 s) and `sDeath1Pose` (0.033 s) for that node (NM-D21 step 2),
so the original data was built for this. The living idle is untouched: the
branch runs only on death.

Candidate edit list (not the gate's list until NM-D23 merges), in the K11 op-row format. Package `KIS-abilities_human.upk`,
4511 exports; new exports are appended at #4511 [4512] and up.
`Sequence 'Death'` is #2584 [2585]; the bottom death one-shot is #1362 [1363].

| Op | Packet | Operation | Supported today | Reuse | Missing feature | Ref or export work | Validation | Owner |
|---|---|---|---|---|---|---|---|---|
| O11e-1 | K07 | New `SeqAct_ComponentSlotAttachment` in `Death`, slot key `Weapon`, `Target` the pawn variable #1362 uses; output `Mesh` to the new variable of O11e-2 | no (U12) | donor #713 [714] (`KIS-SA_Beam_Source`) in the same package; class import [15] present | U12 (clone without a `Level`, NM-K13); U4 if the slot key is a `StrProperty` (NM-K12) | new #4511 [4512], outer #2584 [2585] | U14; U22 lab-load | NM-K13, NM-K12 build; NM-K07 applies |
| O11e-2 | K07 | New `SeqVar_Object` holding the top component | no (U12) | a `SeqVar_Object` donor in `Death` (number not read) | U12 | new #4512 [4513], outer #2584 [2585] | U14 | as O11e-1 |
| O11e-3 | K07 | New `SeqAct_PlayOneShot`: `SequencePlayerNode` `TopPlayback`, mask nodes `TopPlaybackChooser`, `AnimationName` `sDeath1`, `bSearchAnimTree` false, `Target` the O11e-2 variable | no (U12) | donor #1362 [1363], then U2 Name overrides | U12; U7 for the mask-node array | new #4513 [4514], outer #2584 [2585] | U14; U22 | as O11e-1 |
| O11e-4 | K07 | Wire the branch: the output that fires #1362 also fires O11e-1; O11e-1 `Out` fires O11e-3 | no | U7 struct-array append on the source op's `OutputLinks` | U7 (NM-K15) | the source op of #1362's input link (number not read), and O11e-1 | U14; U22 | NM-K15 builds; NM-K07 applies |
| O11e-5 | K07 | Register O11e-1..3 in `Death`'s `SequenceObjects` | no for a non-map package | U10 (`host_splice.rs`) | U10 without a `Level` (NM-K13) | #2584 [2585] | U14 | NM-K13 builds; NM-K07 applies |

Not in the edit list, and why:

- **The hold after `sDeath1`.** `SeqAct_FreezeThaw` cannot target a component:
  it expects a pawn or an actor at +0x1b0 (Original behavior verified (static),
  `USeqAct_FreezeThaw__vfunc_85`, read for this packet). Whether `TopPlayback` holds the last frame of a non-looping
  one-shot, or must be followed by a second one-shot of `sDeath1Pose`, is
  UNRESOLVED. C15: not-searched-exhaustively; searched: none of
  `SGWAnim_SequenceListPlayer`'s end-of-clip path; next source: its vtable and
  `OnAnimEnd`. K07's lab grade (V04-4) settles it; a second one-shot is a sixth
  row of the O11e-3 kind.
- **O11b, O11c, O11d.** O11b fails on Q2. O11c (client code) is not needed if
  O11e holds. O11d stays rejected.

Conditions and risks the gate must weigh:

1. **Scope.** The K07 gate text expected (a) and (b) to be data edits to the
   Twilla package. O11e edits `KIS-abilities_human.upk`, the shared death
   sequence used by every body. D-NM10 covers patches to the Twilla package,
   not this one, and D-NM27 does not decide scope. So an O11e edit list raises
   OD-5 (owner, "a client patch outside the approved set") at the K07 gate, as
   a BlockedDecision, before K07 starts. It is still a data edit, not O11c.
2. **Other bodies.** The branch runs on every death. A body with no `Weapon`
   socket entry leaves the variable empty, so `FUN_00dca410` returns 0 and the
   op does nothing. A humanoid weapon mesh has no `TopPlayback` in its tree, so
   the node lookup finds nothing. Both are STRONGLY INFERRED; K07 must
   lab-grade one humanoid death and one creature death with the patch loaded.
3. **The unread export numbers** (O11e-2's donor, O11e-4's source op, #1362's
   `Target` variable) are read by NM-D23 with the three links above.
4. **Tools.** U4, U7, U10 without a `Level` and U12 are not built. K07 waits on
   NM-K12, NM-K13 and NM-K15.

## Sources

- [twilla-upper-half.md](twilla-upper-half.md) (NM-D21), steps 1-3 and 6
- [beacon-emitter-end.md § 8](beacon-emitter-end.md) (NM-A23)
- `docs/reverse-engineering/findings/creature-oneshot-activation.md` §1-§1.2
- `docs/reverse-engineering/findings/npc-ranged-weapon-fx-native.md`
- `docs/reverse-engineering/findings/death-kismet-graph.md`
- `docs/engine/upk-patcher-capabilities.md` (U2-U22)
- Headless Ghidra (read-only), 2026-11-30: `0x00dcc470`, `0x00dcc930`,
  `0x00dccfb0`, `0x00dcd0b0`, `0x00dcd160`, `0x00dcd630`, `0x00dca410`,
  `0x0055c820`, `0x0060f750`, `0x00dcb710`, `0x00608320` and its xrefs; vtables
  `0x019cccf4`, `0x019cce6c`, `0x019ccfe4`, `0x019cd15c`; RTTI names at
  `0x01e5190c`, `0x01e51934`, `0x01e51954`, `0x01e51978`
