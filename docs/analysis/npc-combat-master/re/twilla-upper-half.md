# Twilla Tree upper half after death (NM-D21)

Status: research only. No code, seed or patch changed. Nothing here was run in the
lab or against a live client: every row is **TEST ONLY / NOT TESTED LIVE**. The
client package facts were read with `upk_info` from a read-only client copy
(`Packages/Character/MOB_TwillaTree.upk`, 199 exports); the client code facts
come from static headless-Ghidra decompiles of `SGW.exe` on 2026-11-30.

Packet rule kept in mind: a frozen server transform is not a frozen client
animation. NM-D12 proved the server sends no new yaw for the corpse; this note
asks what the client keeps playing on its own.

## Evidence classes used

| Class | Meaning here |
|---|---|
| ORIGINAL CLIENT VERIFIED (static) | Read from the shipped package (`upk_info`) or a decompile of `SGW.exe`; not observed running |
| STRONGLY INFERRED | Follows from two or more static facts; no runtime trace |
| CURRENT CIMMERIA IMPLEMENTATION | Read from this repo's code or tests |
| UNRESOLVED | Not settled by any evidence gathered |

Status labels follow the campaign (C2): Original asset verified, Original behavior verified, Strongly inferred, Current Cimmeria runtime observed (in-process tests only), Unresolved. A read of the decompile is labelled "Original behavior verified (static)": read from the binary, not an observed run.

## Short answer

1. **TopPlayback is real, and the one decompiled play op cannot reach it.**
   It is an `SGWAnim_SequenceListPlayer` in the top AnimTree, under
   `TopPlaybackChooser`. The client caches it, but the play op `FUN_00dcc570`
   filters its lookup to the pawn's main (bottom) tree; the other six callers
   of `FUN_00dcf220` are not decompiled (Q1), so a route is not excluded (callers since read: NM-D22)
   (STRONGLY INFERRED).
2. **The death freeze (`SeqAct_FreezeThaw`) reaches only the bottom mesh.**
   `SeqAct_FreezeThaw` sets its freeze bit on `pawn+0x34c` (the main mesh)
   only. The top mesh, attached by socket, keeps running its looping `sIdle1`
   after death (conditional on Q5). That loop is the likely cause of the
   "upper half still moving" the testers saw (STRONGLY INFERRED; the tick path
   is not decompiled, Q4, Q5).
3. **The server is not the cause.** Repeated unchanged corpse rows hold the
   client yaw still (filter maths); NM-D12a is not needed (strongly inferred).
4. **No K0-tool edit list is proven sufficient.** Every candidate needs either
   a struct-array write (NM-K15) with a bone-name risk, or a client code route
   that is an owner decision. O11 stays partly unresolved; the rows below say
   what each candidate needs.

## Step 1: TopPlayback, its parent, what activates it, CachedNodeNames

| Fact | Evidence | Class / status |
|---|---|---|
| Export #189 is `SGWAnim_SequenceListPlayer`, `NodeName = TopPlayback` | `upk_info --exports 199`, `--properties 189` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Its parent is `TopPlaybackChooser` #19 (`AnimNodeBlendList`), child 2; child 1 is #18 leading to `AnimNodeSequence` #21 (`sIdle1`, `bPlaying` true, `bLooping` true) | `upk_info --properties` on #19, #21 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Top AnimTree #41: `Children` points to #19; `PreviewSkelMesh` #191; `PreviewAnimSets` #39 | `upk_info --properties` on #41 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| The bottom tree's `Playback` is #188, same class, under `PlaybackChooser` | `upk_info` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| BodySet #44 `CachedNodeNames = [PlaybackChooser, Playback]`: TopPlayback is **not** in the main list | `upk_info --properties 44` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| BodySocket on #43 (`slot Weapon`, socket `TopSocket`, tree = top tree, `bShareParentAnimTree` false) carries its own `CachedNodeNames` listing all four names | `upk_info --properties 43` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| The socket's list **is** read by native code: `FUN_00e7b7c0` caches the main tree's nodes from `BodySet+0x3c`, then walks each attached component in the pawn's `+0x430` map and caches that mesh's tree nodes from the component entry's `+0x3c` list. So TopPlayback is cached in `pawn+0x3fc`, tagged with the **top** tree | decompile `0x00e7b7c0` (calls `FUN_00e7b690` twice; map lookup `FUN_01101e40`) | ORIGINAL CLIENT VERIFIED / Original behavior verified (static) |
| The play op filters on tree: `FUN_00dcc570` gets the mesh from `FUN_00dca410` (pawn => `pawn+0x34c`), then calls `FUN_00dcf220(pawn+0x3fc, name, number, mesh+0x2a0, bSearch)`. `FUN_00dcf220` returns a cached node only if `node+0x3c == tree+0x3c`; with `bSearch` it searches only that tree (`FUN_00687680(tree, name)`) | decompiles `0x00dcc570`, `0x00dcf220` | ORIGINAL CLIENT VERIFIED / Original behavior verified (static) |
| Nothing shipped activates TopPlayback; no Kismet op names it (NY-54f sweep) and the one play op decompiled could not reach it | NY-54f, `creature-oneshot-activation.md` §1.1-1.3 and §5, plus the two rows above. C15 status: not-found-by-search; searched: NY-54f Kismet sweep and `creature-oneshot-activation.md` §1.1-1.3 (term: `TopPlayback`); not searched: the six other `FUN_00dcf220` callers (Q1) | STRONGLY INFERRED / Strongly inferred |

All `#N` in this table are 0-based `upk_info` indexes, as in
`twilla-two-part-presentation.md`.

Correction to earlier notes: adding TopPlayback to #44's `CachedNodeNames`
(op U3) is **not** a fix and is not needed. The socket list already caches it;
the block is the tree filter in the op. `creature-oneshot-activation.md` and
`twilla-two-part-presentation.md` carry a superseded note pointing here.

Other callers of `FUN_00dcf220` (`0x00dcc470`, `0x00dcc930`, `0x00dccfb0`,
`0x00dcd0b0`, `0x00dcd160`, `0x00dcd630`) were not decompiled (callers since read: NM-D22). If one passes
an attached mesh's tree, it would be a native route to TopPlayback. UNRESOLVED.

## Step 2: upper-half clips and the node that plays each

Both AnimSets carry the same eight sequences with the same lengths (seconds).
The bottom set is #38 (exports 22-29), the top set #39 (exports 30-37).

| Clip | Length | Bottom node that plays it today | Top node that could play it | Class / status |
|---|---|---|---|---|
| `sIdle1` | 1.867 | #20 `AnimNodeSequence` (loop) | #21 `AnimNodeSequence` (loop, always on) | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `sMAttack1` (melee) | 1.433 | `Playback` #188 via Kismet (seed 3123 `sAnimOneShot`) | `TopPlayback` #189, unreachable in the decompiled op | as above; seed CURRENT CIMMERIA IMPLEMENTATION |
| `sRAttack1` (ranged; also `sRAttack2` 1.367, `sRAttack3` 2.8) | 3.367 | `Playback` #188 (seed 3124) | `TopPlayback` #189, unreachable in the decompiled op | as above |
| `sHit` | 2.167 | `Playback` #188 | `TopPlayback` #189, unreachable in the decompiled op | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `sDeath1` | 1.2 | `Playback` #188, Kismet #1362 with `bSearchAnimTree` | `TopPlayback` #189, unreachable in the decompiled op | ORIGINAL CLIENT VERIFIED (death-kismet-graph.md) |
| `sDeath1Pose` | 0.033 | none: the witness path never plays it | `TopPlayback` #189, unreachable in the decompiled op | ORIGINAL CLIENT VERIFIED / Original asset verified |

On the paths examined (the one decompiled play op and the death Kismet), the top half plays only `sIdle1`. Other callers that could activate `TopPlayback` are unread (Q1), and whether death stops the top component is open (Q5), so this is not established for all states. This also settles O3 of
`creature-oneshot-activation.md`: `sMAttack1` and `sRAttack1` are in the
bottom AnimSet.

The package has no `SkelControl*` and no look-at node in either tree (class
census: 16 `AnimSequence`, 4 `AnimNodeBlendList`, 2 `AnimNodeSequence`,
2 `AnimTree`, 2 `AnimSet`, 4 `SkeletalMeshSocket`). ORIGINAL CLIENT VERIFIED.

## Step 3: what drives upper-half facing, and whether death stops it

| Fact | Evidence | Class / status |
|---|---|---|
| The top mesh has no own entity and no bone controller; it rides `TopSocket` on the bottom mesh, so its facing is the pawn's rotation plus the bottom pose at that socket | #43 BodySocket, class census, `FUN_00e7b7c0` attach map | STRONGLY INFERRED / Strongly inferred |
| The server writes no yaw after death | NM-D12 guard and ruling 1; `turn_rate.rs:78-99` | CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (in-process only) |
| Death Kismet: `sDeath1` on `Playback`, then `Completed` fires `SeqAct_FreezeThaw` #990 (Freeze) on the pawn | death-kismet-graph.md | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `USeqAct_FreezeThaw__vfunc_85` (`0x006a5d90`) resolves the target to `pawn+0x34c` (or a non-pawn actor's `+0x1b0`) and on Freeze sets bit `0x40000` at `mesh+0x380`. It touches no attached component | decompile `0x006a5d90` | ORIGINAL CLIENT VERIFIED / Original behavior verified (static) |
| The play op bails on a mesh with `0x40000` set (`FUN_00dcc570`), and the mesh refresh `FUN_00e7b4c0` skips `FUN_00608320` only for a mesh carrying `0x40000`, checked per attached mesh and for the main mesh separately | decompiles `0x00dcc570`, `0x00e7b4c0` | ORIGINAL CLIENT VERIFIED / Original behavior verified (static) |
| So after death the bottom mesh freezes on its last `sDeath1` frame, while the top mesh keeps ticking `#21 sIdle1` (`bLooping` true) on a frozen socket | the three rows above | STRONGLY INFERRED / Strongly inferred |

The conclusion in the row above is conditional on Q5. The `BSF_Dead` handler
`0x00e6e330` (and `0x00e791d0` when actor `+0x398` is set), recorded in
`docs/analysis/lab-autopilot/ue3-backport-verified.md` line 108, is not
decompiled here, and either could pause or stop attached components. Until Q5
is read, "the top mesh keeps ticking" is not established.

This answers U4 of `twilla-two-part-presentation.md` on static evidence:
death is not shown to stop the upper half. Whether `sIdle1` reads as
"turning" to a player is a lab question (V04-4).

## Step 4: a repeated unchanged movement row

`docs/protocol/position-updates.md` (lines 359-457) documents the client
filter for other entities. `SGWAvatarFilter::Input` (`0x00e81970`) takes
`yawDelta = new - stored`, clamps and damps it into an angular velocity;
`Output` (`0x00e81dc0`) gives `yaw = lastYaw + yawVelocity * t`. An identical
row gives a zero `yawDelta`, but the filter does not reset the velocity: it becomes
`prevAngularVel * dampingFactor` (`position-updates.md:427`), and `Output` keeps
extrapolating yaw from it (`position-updates.md:434`). Yaw holds exactly only
when the prior angular velocity is zero; a corpse with nonzero angular velocity
at death can keep advancing yaw while it decays, at a rate set by a damping
factor not decompiled here (`position-updates.md` states a factor below 1.0 only
for the position term). A repeated row cannot start a turn. NM-D12a must
allow for this residual motion and assume no damping value. A large jump snaps through the teleport threshold `DAT_01e69c90`.

Class: ORIGINAL CLIENT VERIFIED (static, from the existing doc's Ghidra RE) /
Original behavior verified (static). Applied to the corpse: STRONGLY
INFERRED.

## Step 5: effect cleanup on death, both halves

| Fact | Evidence | Class / status |
|---|---|---|
| Both components carry the same six `KD_MOBs` ability entries (same imports); `BodyParticles` and `BodySounds` are empty on both | `upk_info --properties 42, 43` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| The Twilla event rows 3123 and 3124 carry `sAnimOneShot` and `useAnims=1` only: no `pfx` or `sfx` | `db/resources/Events/Seed/creature_v2_events.sql` lines 22-70 | CURRENT CIMMERIA IMPLEMENTATION |
| So no Twilla effect exists in the seed rows and the two BodyComponent fields checked. Whether another source creates one is unread, so a cleanup defect is not ruled out. The "Ranged effect visible" FAIL row (`evidence/uat-row-map-2.md` line 117, row 5, NM-D12) fits a missing-FX seed matter (reserved ids 1616-1617, 3126-3127, D-NM10) on the sources read; UNRESOLVED until the ability tables and other client packages are searched | rows above. C15 status: not-searched-exhaustively; searched: `creature_v2_events.sql` lines 22-70 (terms `pfx`, `sfx`), `BodyParticles` and `BodySounds` of both BodyComponents (empty); not searched: other client packages and the ability tables for a Twilla effect name | STRONGLY INFERRED / Strongly inferred |
| The FreezeThaw freeze does not reach the top mesh (step 3), so a future effect parented to a top-mesh socket would keep animating after death unless it is ended by its own sequence | step 3 | STRONGLY INFERRED / Strongly inferred |

## Step 6: NM-K07 edit list (O11)

The K11 audit (`re/upk-patcher-capability-audit.md`) is not on this branch's
base, so the rows below are written in its format for NM-K11 or the ledger to
copy in. Op numbers U* are from
[upk-patcher-capabilities.md](../../../engine/upk-patcher-capabilities.md).

The placeholder row in K11 reads:

| Op | Packet | Operation | Supported today | Reuse | Missing feature | Ref or export work | Validation | Owner |
|---|---|---|---|---|---|---|---|---|
| O11 | K07 | Twilla TopPlayback activation | UNRESOLVED (edit list from NM-D21) | | | | | K11 records the row; NM-D21 fills it |

NM-D21's fill. No candidate is proven to stop the upper half. Each row says
what it would need and why it is not sufficient on its own.

| Op | Packet | Operation | Supported today | Reuse | Missing feature | Ref or export work | Validation | Owner |
|---|---|---|---|---|---|---|---|---|
| O11 | K07 | Twilla TopPlayback activation: neutral row U18 (activate an AnimTree node) | no | U7 + U11 | the node's parent and class are now known (#189 under #19, child 2); the decompiled play op cannot reach the top tree (tree filter in `FUN_00dcf220`; other callers open, Q1), so a data-only activation has no trigger | none until a route exists | U14; U22 lab-load | NM-K07 (decision), K11 records |
| O11a | K07 | Add `TopPlaybackChooser`, `TopPlayback` to BodySet #44 `CachedNodeNames` | yes (U3) | `set-properties` NameArray | **not useful**: the socket list already caches them, and the op still filters on the main tree | `MOB_TwillaTree.upk` export #44 (0-based `upk_info` index; 1-based 45) | `audit-names --strict` | dropped (NM-D21 evidence) |
| O11b | K07 | Set `bShareParentAnimTree = true` in #43's BodySocket struct, so the top mesh is driven by the bottom tree and freezes with it | no (U6/U7: the field sits inside a struct array) | U6 struct writer on a donor element | struct-array element write | export #43 (0-based; 1-based 44), BodySocket element 0; bone-name match between top and bottom skeletons not checked (risk in `twilla-two-part-presentation.md` §3.1 shape 2) | U14; U22 lab-load; V04-4 grading | not to be used: the skeletons share only `SOCKET`, so 94 of 95 top bones would hold the reference pose (STRONGLY INFERRED) (NM-D22, [twilla-top-tree.md § Q2](twilla-top-tree.md#q2-bone-tables-step-1)) |
| O11c | K07 | Make the top tree hold a pose after death: switch `TopPlaybackChooser` #19 to `TopPlayback` and play `sDeath1` / `sDeath1Pose` there | no route | none in the patcher | a client code or script route that resolves an attached mesh's tree (native change, or a caller of `FUN_00dcf220` that passes an attached tree: every caller does when its Kismet `Target` is the top component (NM-D22); whether data can bind it is open (NM-D23); see [twilla-top-tree.md § Verdict](twilla-top-tree.md#verdict-for-the-nm-k07-gate-step-5)) | none in the package | lab | OD-5, only if NM-D23 finds no data route (client code change) |
| O11d | K07 | Stop `sIdle1` on #21 (`bLooping` false or `bPlaying` false) | yes (U2 Bool) | `set-properties` | **rejected**: stops the idle while alive too | export #21 (0-based; 1-based 22) | -- | not to be used |

Verdict for D21-2: **no K0-tool edit list is proven sufficient.** O11b is the
only candidate inside the patcher's design; it waits on NM-K15 and carries the
bone-name risk, and it needs a lab load (U22) and a graded V04-4 row before it
can be called a fix. O11c needs an owner decision. The settling evidence for a
cheaper route is a decompile of the six other `FUN_00dcf220` callers.

NM-D22 update: the six callers were read. They reach TopPlayback only through a Kismet Target bound to the top component. The candidate edit list O11e-1..5 is in [twilla-top-tree.md § Verdict](twilla-top-tree.md#verdict-for-the-nm-k07-gate-step-5); its verdict is (d), UNRESOLVED, until NM-D23 reads three links. O11b is not to be used. The statements above that the callers are unread are superseded.

### NM-D12a

**Not needed** (STRONGLY INFERRED / Strongly inferred). Identical corpse rows
give a zero yaw delta in the client filter (step 4), and the visible motion
most likely comes from the top mesh's `sIdle1` loop (step 3, conditional on
Q5), which no server row can stop. NM-D12a stays formally conditional on the
V04-4 lab row, per the NM-D12 ruling; this note recommends closing it if V04-4
confirms the loop and Q5 finds no stop of the top mesh.

## Open questions

| # | Question | What settles it |
|---|---|---|
| Q1 | Does any other caller of `FUN_00dcf220` pass an attached mesh's tree? | Answered (NM-D22): every caller passes the tree of the mesh its Kismet `Target` resolves to (`FUN_00dca410`), so a `Target` bound to the top component reaches `TopPlayback`. Original behavior verified (static). NM-D23 read the ComponentSlotAttachment links: 1 and 3 hold, 2 holds in code but the runtime BodySet and records of a Twilla pawn are STRONGLY INFERRED, so the route stays a candidate (verdict (d); [twilla-slot-links.md](twilla-slot-links.md)). [twilla-top-tree.md § Q1](twilla-top-tree.md#q1-the-six-other-callers-of-fun_00dcf220-step-3) |
| Q2 | Do the top and bottom skeletons share bone names, so `bShareParentAnimTree` can work? | Answered (NM-D22): no. Only `SOCKET` is shared (bottom 30 bones, top 95). Original asset verified; the effect on O11b is STRONGLY INFERRED. [twilla-top-tree.md § Q2](twilla-top-tree.md#q2-bone-tables-step-1) |
| Q3 | Does the looping top `sIdle1` read as "turning" to a player after death? | V04-4 lab row (ask the user first) |
| Q4 | Is `FUN_00608320` the anim-tick or the component-refresh call skipped for frozen meshes? | Answered (NM-D22): the AnimSets refresh, not the per-frame tick; `FUN_00e7b4c0` skips it for frozen meshes. STRONGLY INFERRED (body and callers read; the vfunc +0x118 target and the TickComponent slot were not read); the callers list is Original behavior verified (static). [twilla-top-tree.md § Q4](twilla-top-tree.md#q4-fun_00608320-step-4) |
| Q5 | Does the BSF_Dead handler (`0x00e6e330`, `0x00e791d0`) or any tick path stop attached components' animation? | Answered (NM-A23, cited by NM-D22): neither handler stops attached components; STRONGLY INFERRED (other tick paths not searched). [twilla-top-tree.md § Q5](twilla-top-tree.md#q5-bsf_dead-and-attached-components-step-2) |

## Sources

- `docs/reverse-engineering/findings/twilla-two-part-presentation.md` §1-§5
- `docs/reverse-engineering/findings/creature-oneshot-activation.md` §1.1-1.5, §5
- `docs/reverse-engineering/findings/death-kismet-graph.md`
- `docs/protocol/position-updates.md` lines 359-457
- `docs/analysis/npc-combat-master/worknotes/nm-d12-twilla.md`, `NM-D12.md`
- [uat-row-map-2.md](../evidence/uat-row-map-2.md), line 117 (row 5)
- `docs/engine/upk-patcher-capabilities.md`
- `db/resources/Events/Seed/creature_v2_events.sql`
- Headless Ghidra (read-only) on 2026-11-30: `0x00dcf220`, `0x00dcc570`,
  `0x00e7b7c0`, `0x00e7b4c0`, `0x006a0ff0`, `0x006a28a0`, `0x006a5d90`; xrefs
  to `0x01101e40` and `0x00e7b4c0`
