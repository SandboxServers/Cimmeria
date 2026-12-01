# Humanoid turn-in-place: upper body, lower body, thresholds (NM-T02)

> **Diataxis type**: reference (evidence record)
> **Audience**: NM-T06 (what the server must send), NM-T01/T05/T07, NM-P01 and the R1/R2 rows of the reopen list ([addendum-4-disposition.md](../addendum-4-disposition.md))
> **Scope**: static reads only: headless Ghidra on the QA `SGW.exe`, cooked packages read through `tools/upk_parser.py`, the Editor-download UnrealScript source, and the current Rust code. Nothing here was seen in a running client: every result is `TEST ONLY / NOT TESTED LIVE`.
> **Campaign**: [npc-combat-master](../README.md). Packet: NM-T02 (docs only, no code, no seed).

Evidence classes are those of contract C2 (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED). Every section also carries a C15 status.

## Trees read

| Tree | Path | Used for |
|---|---|---|
| QA build | `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame` | `CookedPC\Packages\Character\SGWAnimTrees.upk` (1,384,145 B), `*_Animation.upk`, `BS_*.upk`; `..\binaries\SGW.exe` (the Ghidra project `SGW`) |
| Launcher install | `C:\Users\Steve\source\projects\SGW\Client\game` | `Working\SGWGame\CookedPC\Packages\Character\SGWAnimTrees.upk`: same size as QA (1,384,145 B); not parsed separately |
| Editor-download (BD-L2: original evidence) | `C:\Users\Steve\source\projects\SGW\Editor-download\extracted\SGWGame` | `SGWAnim_TurnInPlace.uc` script defaults and property names; `SGWAnimTrees.upk` same size (1,384,145 B); `HM_Animation.upk` same size as QA (15,640,699 B) |

No client bytes are reproduced here: only names, sizes, offsets, addresses and short hash prefixes.

## Summary

- The turn is the native node **`SGWAnim_TurnInPlace`**, one per humanoid AnimTree (Asgard, Avatar, Goauld, Jaffa in `SGWAnimTrees.upk`). It sits on the **Idle** child of the Standing and Crouching `AnimNodeBlendBySpeed` nodes, so it only has weight while the pawn is (near) stationary.
- It is **both procedural and clip-based**. Each frame it adds the pawn's yaw change to an accumulated `YawOffset`. Three things read that offset:
  - the `SGWAnim_TurnInPlace_Rotator` counter-rotates the root bone, so the feet stay planted;
  - the `SGWAnim_AimOffset` nodes with `bUseTurnInPlaceOffset` twist the upper body toward the new heading (YawOffset / 90°, clamped to ±1);
  - once the offset passes **90°** (cooked `TransitionThresholdAngle = 0`, transitions ±16384), it plays a 0.833 s turn clip (`sTurnR`/`sTurnL`, crouched `cTurnR`/`cTurnL`) that unwinds 90° of the offset. That is the "upper body first, lower body follows".
- The input is **only the pawn's `Rotation.Yaw`** (`pawn+0xEC`). For a remote pawn this is written every frame by `SGWAvatarFilter::Output`. Nothing gates it to the local player, and no stance or flag the server sends today disables it. Movement at 30 units/s or more drops its weight and resets the offset (Q8), and the effect of a one-shot attack sequence on it is UNRESOLVED (Q8 row 6).
- **H-T1 is refuted as stated.** The trigger is the *accumulated* yaw while stationary, not the size of one row. An 11-degree-per-row turn that totals more than 90° crosses the same threshold as a 90°+ snap; turns of 90° or less never play the clip under either scheme. **R2 is dropped in its stated form**, with one narrower timing risk left for NM-T06 (§ Q10).

## Q1: which AnimTree nodes produce the upper-then-lower turn

**Answer.** Per humanoid tree, in `SGWAnimTrees.upk` (QA; same file size in the launcher and Editor-download trees):

- `SGWAnim_TurnInPlace` (one export per tree), with two children:
  - `Source` → `SGWAnim_BlendByPosture(IdleBlendByPosture)` (Standing / Crouched idle);
  - `TurnTransition` → `SGWAnim_BlendByPosture(TurningBlendByPosture)`, whose children are `SGWAnim_TurnInPlace_Player(StandingTurnPlayer)` and `SGWAnim_TurnInPlace_Player(CrouchTurnPlayer)`.
- Its parents: the `Idle` child of `AnimNodeBlendBySpeed(StandingBlendBySpeed)` and of `AnimNodeBlendBySpeed(CrouchingBlendBySpeed)` (Asgard: `SGWAnim_BlendBySpeed2D(StandingBlendBySpeed2D)`). Above that: `SGWAnim_BlendByPosture(BlendByPosture)` → `SGWAnim_BlendByPhysics[PHYS_Walking]` → `SGWAnim_TransitionByPosture(TransitionByPosture)[Normal]` → an unnamed `AnimNodeBlendBySpeed[Child1]` → `SGWAnim_MaskChooser[Masked]`.
- `SGWAnim_TurnInPlace_Rotator(TurnInPlaceRotator)`, under `SGWAnim_UpperBodyIK(UpperBodyIKHack)` near the top of the tree: the lower-body (root) counter-rotation.
- `SGWAnim_AimOffset` nodes with `bUseTurnInPlaceOffset = True` (the node's `OffsetNodes` list: Asgard 2, Avatar 5, Goauld 3, Jaffa 3) and `BlendNodes` (6 per tree, none in Asgard): the upper-body twist.
- `bDelayBlendOutToPlayAnim = True` on every cooked TurnInPlace node.

Native classes (QA `SGW.exe`, headless Ghidra):

| Class | Vtable | Overrides |
|---|---|---|
| `USGWAnim_TurnInPlace` | `0x019e481c` (COL `0x01bda818`) | InitAnim `0x00e8e4f0`, TickAnim `0x00e8dd40`, CanBlendOutFrom `0x00e8d050`, GetBoneAtoms `0x00e8d9b0` |
| `USGWAnim_TurnInPlace_Rotator` | `0x019e499c` | InitAnim `0x00e8e960` (finds the TurnInPlace node, keeps it at `+0xC4`), GetBoneAtoms `0x00e8daf0` |
| `USGWAnim_TurnInPlace_Player` | `0x019e4b1c` | none in the AnimNode range; the clip is chosen by the TurnInPlace node (`0x00e8dca0`) |

`USGWAnim_MaskChooser::TickAnim` (`0x00e93400`, address map § USGWAnim_MaskChooser) is **not** part of the turn: it picks child 1 when its mask test `0x00e93370(this+0xE8)` passes, else child 0 or a default. In these trees the MaskChooser above the turn picks between locomotion (`Masked`, which holds the turn) and `FallingBlendBySpeed` (`UnMasked`).

- Evidence: ORIGINAL CLIENT VERIFIED (cooked tree topology, native vtables and decompiles).
- C15: confirmed original asset (the nodes exist; no NPC path is known to fail them yet).

## Q2: which clips it plays

**Answer.** `StandingTurnPlayer` plays `sTurnR` / `sTurnL`; `CrouchTurnPlayer` plays `cTurnR` / `cTurnL` (the node's `TIP_Transitions` map the `RotTransitions` names `Rt` / `Lt` to these sequence names). Every one of them is **0.833 s, 25 frames (30 fps)** in every set read.

They exist once per weapon AnimSet, in the QA `CookedPC\Packages\Character\*_Animation.upk`:

| Package (sha256, first 16 hex) | AnimSets holding sTurnR/L, cTurnR/L |
|---|---|
| `HM_Animation` (`062397ceaa924bad`) | Hand2Hand, Knife, OneHanded, Relaxed, StaffMelee, StaffRanged, TwoHanded |
| `HF_Animation` (`434672a4b23f4c46`) | same seven |
| `JM_Animation` (`07bd23774a47f00a`) | same seven |
| `JF_Animation` (`4f8bf58715a2ca29`) | same seven |
| `GM_Animation` (`2f0c564d345be4ee`) | as HM without TwoHanded, plus RibbonDevice |
| `GF_Animation` (`6f32a7d3b6cc3639`) | as GM (HM with RibbonDevice in place of TwoHanded; re-read of the AnimSet exports, 9 sets) |
| `AS_Animation` (`b92a162058c52ba5`) | Combat, Relaxed |

Some unrelated sequences in HM (16), JM (4) and GF (1) did not parse with the repo parser; none of them is a turn clip by name, but the count is noted. Editor-download `HM_Animation.upk` has the same size as QA (15,640,699 B); launcher packages exist at the same relative path and were not hashed.

- Evidence: ORIGINAL CLIENT VERIFIED (cooked `SequenceName`, `SequenceLength`, `NumFrames`).
- C15: confirmed original asset.

## Q3: procedural, clip, or both

**Answer: both.**

1. **Accumulate** (TickAnim `0x00e8dd40`): `delta = int16(PawnYaw − LastPawnYaw)`, `YawOffset += delta`, `PawnRotationRate = delta / dt` (fields `+0xE0`, `+0xD4`, `+0xD8`).
2. **Lower body, procedural** (Rotator GetBoneAtoms `0x00e8daf0`): when the TurnInPlace node is enabled and `YawOffset ≠ 0`, root bone atom 0 is yawed by `−ceil(TIPweight / thisweight × YawOffset)` relative to the component. The mesh is counter-rotated against the pawn's turn, so the legs keep their old heading.
3. **Upper body, procedural** (GetBoneAtoms `0x00e8d9b0` → SetAimOffset `0x00e8d530`): `RelativeOffset = YawOffset × NodeTotalWeight / 16384`, clamped to [−1, 1], written to each `OffsetNodes[i]+0x174` (the AimOffset's turn-in-place input) and `BlendNodes[i]+0x1A0`. The torso twists toward the pawn's real heading, up to 90°.
4. **Clip** (TickAnim, when not playing): `GetBestIndex` `0x00e8d670` picks a transition; the node blends `TurnTransition` to 1.0 over `TransitionBlendTime` (0.10 s), and each PlayerNode resolves the clip by name (`0x00e8dca0`: SetAnim, then PlayAnim non-looping from 0). While it plays, `YawOffset −= RotationOffset / clipLength × dt`: the clip unwinds 16384 units in 0.833 s (about 108°/s), as the feet step round.

- Evidence: ORIGINAL CLIENT VERIFIED (decompiles above; constants `0x019e4810` = 1/16384, `0x01814190` = −1.0).
- C15: confirmed original asset.

## Q4: the effect of combat stance

**Answer: stance picks which clip set plays; it does not disable the turn.**

- `UpdateCombatStanceWeaponSet` `0x00e7b4c0` (the `BSF_InCombat` handler, called from `GameBeing::OnStateFieldUpdate` `0x00e01c90`) calls `0x00e79fc0(this, param)`, sets the main mesh's AnimSets count (`mesh+0x2FC`) to 0, then re-adds every AnimSet from the table at `pawn+0x3C0` (8-byte entries, key bytes 0-2 plus an AnimSet pointer) whose three key bytes match `pawn+0x3D0..0x3D2` (0 is a wildcard). It does the same for attached meshes (`pawn+0x444`, count `+0x448`), then calls `0x00608320` on each mesh. It never touches a TurnInPlace node.
- The turn players resolve `sTurnR` etc. **by name** against the mesh's current AnimSets (Q2: every weapon set has its own copy), so a stance change swaps Relaxed turns for, e.g., TwoHanded turns.
- The tree has stance-related nodes (`SGWAnim_BlendByWeapon`, `TransitionByPosture`); none sits between the turn node and its idle parent.

Labels:

- ORIGINAL CLIENT VERIFIED for the decompile.
- STRONGLY INFERRED that `mesh+0x2F8/+0x2FC` is the `AnimSets` array and that `0x00608320` re-binds the sequence nodes (UE3 `SkeletalMeshComponent` layout; not decompiled here).
- UNRESOLVED: whether that re-bind restarts a turn clip already playing.
- C15: confirmed original asset.

## Q5: thresholds and rate

**Answer.**

| Quantity | Value | Source |
|---|---|---|
| Clip trigger | accumulated `abs(YawOffset)` **greater than 16384 (90°)** while the node has weight | cooked `TransitionThresholdAngle = 0.0`, `RotTransitions = [{16384, Rt}, {−16384, Lt}]`; GetBestIndex condition `abs(RotationOffset) − Threshold < abs(predicted)` |
| Script default (not cooked) | 4096 (22.5°) threshold with ±90° and ±180° entries: it would fire past 67.5° | Editor-download `SGWAnim_TurnInPlace.uc` defaults |
| Prediction while a clip plays | `predicted = YawOffset + PawnRotationRate × remaining clip time`; a new clip starts only if the best index has the **opposite** sign | GetBestIndex `0x00e8d670`; TickAnim |
| Clip blend in / out | 0.10 s (`TransitionBlendTime`) | cooked / script default |
| Early blend-out | non-looping clip, target weight ≠ 0 and `abs(PawnRotationRate) ≤ 1e-4` (the pawn stopped turning) | TickAnim, double at `0x01816aa0` |
| Unwind rate during the clip | 16384 / 0.833 s ≈ 19,660 units/s ≈ 108°/s | Q2, Q3 |
| Upper-body twist | linear in `YawOffset`, full at 90° | Q3 |
| "Stationary" (node has weight) | filter speed under **30 units/s** (Idle band of StandingBlendBySpeed `0, 30, 500, 900`; Crouching `0, 30, 300, 900`) | cooked `Constraints` |
| Reset | `YawOffset = 0` and SetAimOffset(0) whenever the node's weight is ≤ 1e-5 or it is disabled | TickAnim, `0x01818ca0` = 1e-5 |

So below 90° the lower body never moves: the legs hold, the torso twists. Past 90° the clip plays and the legs catch up 90° at a time.

Labels:

- ORIGINAL CLIENT VERIFIED for the code and the cooked values.
- STRONGLY INFERRED that a speed of 30 units/s or more drops the node's weight to 0 (UE3 `BlendBySpeed` semantics; blend times 0.3 s up and 0.2 s down).
- RECONSTRUCTED: what happens after the clip ends while the pawn keeps turning in the same direction (no opposite-sign restart; the playing flag clears only when the transition weight falls). A turn of 180° or more may show one clip and a held twist rather than two clips.
- C15: confirmed original asset.

## Q6: local versus remote pawn

**Answer: it runs for any pawn that has the tree, including a remote pawn driven by `SGWAvatarFilter`.**

- TickAnim reads its owner as `Cast<Pawn>(SkelComp+0x4C Owner)` (`+0xEC`) and the yaw at `pawn+0xEC`. There is no local-control or player-class test.
- `SGWAvatarFilter::Input` `0x00e81970`:
  - It snaps position and rotation when the implied speed exceeds 2500 (`0x451c4000`) or flag `+0x21C` bit 1 is set.
  - Otherwise it damps the yaw rate: `(wrappedDelta × 2 / dt + oldRate) / 3`.
  - The angle step folds by 0x4001, not a modulo ([docs/client/limits/timing.md](../../../client/limits/timing.md), row "Velocity smoothing"), so a row-to-row yaw jump above about 90 degrees gives a wrong yaw rate. ORIGINAL CLIENT VERIFIED (NM-T01 Q2: a single fold, not a modulo); the effect on the turn node is UNRESOLVED.
- `SGWAvatarFilter::Output` `0x00e81dc0` extrapolates yaw from the last sample by that rate and writes `pawn+0xEC`/`+0xE8` every frame. A remote pawn therefore turns continuously between rows, and the turn node sees a non-zero `PawnRotationRate` while it turns.
- `ResetTurnInPlace` `0x00e7b3f0` (zero the offset, stop the clip) has four callers found (none per-frame; whether each is local-player-only was not checked): a console command handler `0x00c7a7f0`, `GameProxyPlayer` setup `0x00de8670` and level change `0x00df27f0`, and a stats routine at `0x00dee8ee`.

Labels:

- ORIGINAL CLIENT VERIFIED for the code.
- STRONGLY INFERRED that no other per-frame writer of a remote pawn's yaw exists. Not searched exhaustively; [docs/protocol/position-updates.md](../../../protocol/position-updates.md) lines 359-457 list the filter as the writer.
- C15: confirmed original asset.

## Q7: the activating input

**Answer: the change of the pawn's `Rotation.Yaw` while the node has weight.**

- Not an aim target, not a property, not a message: TickAnim reads only the pawn yaw, `DeltaSeconds` and its own weight.
- On a remote NPC, that yaw comes from the yaw of its position rows (`avatarUpdate`-family yaw → filter → `pawn+0xEC`).
- Posture picks standing or crouched clips through `TurningBlendByPosture`.
- `EnableTurnInPlace` `0x00e7b2f0` (sets bit 2 `bEnabled` on every turn node) has one caller, `0x00d32357`, in a callback registered by `0x00d32370` / `0x00d34090` in the character-creation camera code (neighbour `0x00d32290` uses `zoomInPraxis` / `zoomOutPraxis` / `zoomInSGU` / `zoomOutSGU`). It always passes 0: the turn is off on the creation screen. The cooked default is on, and nothing turns it on or off in the world.

Labels:

- ORIGINAL CLIENT VERIFIED (code, single caller).
- STRONGLY INFERRED that in-world pawns are never disabled (only one writer was found).
- C15: confirmed original asset.

## Q8: whether anything the server sends today suppresses it

**Answer: nothing the server sends turns the node off. The server can still keep it at zero weight or reset it.**

| Server output today | Effect on the turn | Label |
|---|---|---|
| `BSF_InCombat` via `onStateFieldUpdate` (`crates/cell-combat/src/cell/service/npc_ai/combat_stance.rs:31-35`, only writer `sync_combat_stance`) | swaps the AnimSets (Q4); the turn clip names exist in every set, so no suppression | ORIGINAL CLIENT VERIFIED (client) / CURRENT CIMMERIA IMPLEMENTATION (server); re-bind effect on a playing clip UNRESOLVED |
| Facing: `face_target` → `turn_toward` (`fight.rs:545-556`), aim gate `facing_gate.rs:104`, stepped by `facing_tick` (`turn_rate.rs:78-100`, called from `crates/cell/src/cell/service/message_loop.rs:233`) at 20000 units/s (`turn_rate.rs:25`, 0.19 rad per 0.1 s tick) | this *is* the input. While the NPC holds still, a 90°+ total turn accumulates past the threshold | CURRENT CIMMERIA IMPLEMENTATION + ORIGINAL CLIENT VERIFIED |
| `BSF_MOVEMENT_LOCK` holds the goal; the NPC does not turn (`turn_rate.rs:91-93`) | no input, no turn | CURRENT CIMMERIA IMPLEMENTATION |
| Movement rows with speed of 30 units/s or more (chase, strafe, step-back, wander) | the turn node's weight goes to 0; `YawOffset` resets; no clip | STRONGLY INFERRED (Q5) |
| A position jump over 2500 units/s (teleport-class) | the filter snaps rotation in one frame; the node still sees the yaw delta | STRONGLY INFERRED |
| One-shot sequences (`onSequence` → `PlaybackChooser` → `MaskStyleChooser` → `SequenceListPlayer(Playback)`) | may cover the legs during an attack. Whether they drop the turn node's weight was **not traced** | UNRESOLVED |

No aim property or aim message reaches the node.

- C15: not searched exhaustively for other per-frame resets (only the four `ResetTurnInPlace` callers were found).

## Q9: whether SGWMob NPC pawns have the same nodes

**Answer: yes for the races checked. The tree is bound by the BodySet, not by the entity class.**

- `BS_JaffaMale` and `BS_JaffaFemale` name `SGWAnimTrees.JaffaAnimTree`; `BS_GoauldMale` and `BS_GoauldFemale` name `SGWAnimTrees.GoauldAnimTree` (QA `CookedPC\Packages\Character\BS_*.upk`, string reads).
- Each of those trees has the Q1 nodes.
- Humanoid NPC templates use these same BodySets: e.g. 1395 and 24 use `BS_HumanMale` ([registry/bindings-humanoid.md](../registry/bindings-humanoid.md)). `BS_GoauldMale`'s `CachedNodeNames` match `BS_HumanMale`'s ([ashrak-weapon.md](ashrak-weapon.md) § ruled-out table).
- `BS_HumanMale` / `BS_HumanFemale` hold no `AnimationTreeName` string of their own. The link is the class default: `Engine.u` export #3257 `Default__BodySet` sets `AnimationTreeName` = `SGWAnimTrees.AvatarAnimTree` (ORIGINAL CLIENT VERIFIED), and a BodySet without the property keeps the class default ([registry/turning-humanoid.md § 2](../registry/turning-humanoid.md#2-which-animtree-each-body-set-uses)).
- The native node has no class gate (Q6).

Labels:

- ORIGINAL CLIENT VERIFIED for Jaffa and Goauld, and for the node layouts.
- STRONGLY INFERRED for Human.
- C15: confirmed original asset for the Human BodySet → AvatarAnimTree link (the class default; an earlier search of the BodySet name table, raw strings, QA `Config\*.ini` and Editor-download `*.uc` / `*.ini` did not find it, and the registry read found it in `Engine.u`).

## Q10: verdict on H-T1, and R1 / R2

**H-T1** (old large snaps crossed the threshold and played the turn; 11-degree rows fall under it): **refuted as stated.**

- The threshold applies to the **accumulated** `YawOffset`, not to one row (Q3, Q5). The filter writes the pawn yaw every frame, so the node integrates the whole turn whatever the row size.
- A stationary NPC that turns more than 90° plays the clip under both schemes. One that turns 90° or less never plays it under either: it twists its torso with planted feet.
- The part that survives: a pre-B02 snap of more than 90° crossed the threshold within about one row (about 100 ms plus filter smoothing). A capped turn crosses it after about 0.82 s (90° / 109.86°/s), so the clip starts later. The capped turn rate (about 110°/s) is close to the clip's own unwind rate (about 108°/s), so the capped turn suits the clip better than a snap. Caveat: a snap above about 90 degrees also hits the 0x4001 fold (Q6), so the yaw written after it may drift for one row; whether that changes the first crossing is UNRESOLVED.
- Evidence: ORIGINAL CLIENT VERIFIED mechanism; the timing comparison is RECONSTRUCTED.

**R2** (NM-B02 #2116 possibly suppressed the humanoid turn): **dropped in its stated form.** Its upgrade condition was "NM-T02 shows a size threshold the 11-degree rows fall under"; no per-row size threshold exists. One narrower risk is handed to NM-T06 and NM-P01:

- **R2-timing**: with the cap, the 90° crossing comes about 0.8 s into the turn.
- If the AI starts moving the NPC (speed of 30 units/s or more) before then, the node's weight drops and the offset resets: no clip.
- A snap did its turning before the move started.
- This risk is a hypothesis only. NM-T06 should check whether any Fighting path issues movement while a `FacingGoal` is still set.

**Relation to R1** (11-degree rows seen as steps): **unchanged.** R1 moves only if the old snap played a turn the steps no longer play. For a stationary turn they play the same one (above). The steps R1 describes come from the row cadence and the filter, not from this node. That belongs to NM-T01.

- C15: confirmed original asset.

## T02-3: what the server must send for a remote humanoid NPC to play this turn

One row per trigger or condition found.

| # | Trigger or condition | What the server must send | Evidence |
|---|---|---|---|
| 1 | Pawn yaw changes (the only input) | position rows whose yaw changes toward the new facing; the current 20000 units/s cap is fine | ORIGINAL CLIENT VERIFIED (Q7) |
| 2 | Total turn of **more than 90°** to get the clip (90° or less gives the torso twist only) | the whole turn as one continuous turn without stopping. A turn split by a move resets the offset | ORIGINAL CLIENT VERIFIED (Q5) |
| 3 | Node must have weight: filter speed under 30 units/s | no position change (or under 30 units/s) for the whole turn; hold movement until the facing goal is reached | cooked constraints; STRONGLY INFERRED weight semantics |
| 4 | `PHYS_Walking`, Normal posture (no stand/crouch transition running) | nothing extra for a grounded NPC; avoid a posture change during the turn | ORIGINAL CLIENT VERIFIED topology |
| 5 | Standing or crouched clip | posture state as today; crouched picks `cTurnR`/`cTurnL` | ORIGINAL CLIENT VERIFIED (Q1, Q2) |
| 6 | Clip set (Relaxed vs weapon) | `BSF_InCombat` as `combat_stance.rs` already sends; every set has turn clips | ORIGINAL CLIENT VERIFIED (Q4) |
| 7 | Enable flag | nothing: on by default, only the creation screen turns it off | ORIGINAL CLIENT VERIFIED (Q7) |
| 8 | No teleport-class jump during the turn | keep implied speed under 2500 units/s (a snap still counts as yaw, but it is not a smooth turn) | ORIGINAL CLIENT VERIFIED threshold; effect STRONGLY INFERRED |
| 9 | No full-body one-shot covering the legs | UNRESOLVED: whether an attack `onSequence` during the turn hides it (Q8) | UNRESOLVED |

No new opcode, property or client patch is needed: the turn is driven by the yaw the server already sends.

## Open questions

- Q4: whether `0x00608320` restarts a turn clip that is playing when the stance changes.
- Q5: behaviour after a clip ends during a turn of more than 180° (one clip or two).
- Q8 row 6 (closing table row 9): whether `PlaybackChooser` one-shots drop the turn node's weight.
- Q6/Q10: the yaw the filter writes in the rows after a snap above about 90 degrees (0x4001 fold).
- All of the above are lab questions for NM-T06/V07, under the lab rules (ask first).

## Addresses

| Address | Name (recovered) |
|---|---|
| `0x00e8dd40` | `USGWAnim_TurnInPlace::TickAnim` |
| `0x00e8d670` | `USGWAnim_TurnInPlace::GetBestIndex` |
| `0x00e8d9b0` | `USGWAnim_TurnInPlace::GetBoneAtoms` (RelativeOffset) |
| `0x00e8d530` | `USGWAnim_TurnInPlace::SetAimOffset` |
| `0x00e8d050` | `USGWAnim_TurnInPlace::CanBlendOutFrom` |
| `0x00e8d960` | reset one node (offset 0, stop clip) |
| `0x00e8dca0` | play the named turn clip on a player node |
| `0x00e8e4f0` / `0x00e8e960` | InitAnim (TurnInPlace / Rotator) |
| `0x00e8daf0` | `USGWAnim_TurnInPlace_Rotator::GetBoneAtoms` |
| `0x00e7b2f0` / `0x00e7b3f0` | pawn EnableTurnInPlace / ResetTurnInPlace |
| `0x00e7b4c0` | `UpdateCombatStanceWeaponSet` |
| `0x00e81970` / `0x00e81dc0` | `SGWAvatarFilter::Input` / `Output` |
