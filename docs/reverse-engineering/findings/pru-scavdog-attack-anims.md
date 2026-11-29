# PRU and ScavDog attack animations, creature collision and turn rate

> **Packet:** NR-41b (npc-combat v2), 2026-11-28
> **Question:** do the original PRU (template 4) and ScavDog (template 76)
> assets carry a dedicated attack animation, why does NY-31's sequence 3100
> show no bite, and what collision radius and RotationRate do ScavDog, Twilla
> Tree (t80), Carnosaur (t71) and Rhinolion (t75) use?
> **Method:** static reads of the cooked client packages (version 486,
> licensee 8: name, import and export tables, tagged properties), the cooked
> Kismet event-set table, and the UnrealScript sources under `Src` (Engine classes as shipped; SGWGame classes are decompiler output). No lab run, no
> Ghidra run, no live client. Client files stay in the client tree; this doc
> cites packages, exports and counts only.
> **Labels:** ORIGINAL CLIENT VERIFIED = read from a shipped file;
> STRONGLY INFERRED = follows from verified facts plus engine source;
> UNRESOLVED = needs the evidence named in § 6.

## TL;DR

- **The PRU has no attack animation.** Its body set `BS_MOB_DroneFlyer` names
  one stance, `Flyer_Animset`, and that set contains no attack sequence. The
  only drone attack clip, `sFire` (2.400 s), lives in `Tank_Animset` on the
  drone-tank body. No server row can make the PRU play a bite or fire clip.
  ORIGINAL CLIENT VERIFIED.
- **The ScavDog has a bite.** `sAttack1` (1.133 s) is in `ScavDog_Anim`, and
  the ScavDog AnimTree has a `Playback` sequence-list player. A server row can
  name it, but sequence 3100 does not get it on screen. ORIGINAL CLIENT
  VERIFIED (asset); cause UNRESOLVED.
- **Why 3100 shows no bite (leading hypothesis, UNRESOLVED).** The `useAnims=1` branch of
  `KIS-SA_Effect_Source` runs two `SeqAct_PlayOneShot` ops. Each needs three
  named blend nodes in the pawn's AnimTree: `PlaybackChooser`,
  `MaskStyleChooser` and `MaskChooser`. The ScavDog tree has
  `PlaybackChooser` and `Playback`, but no `MaskChooser` and no
  `MaskStyleChooser`. Every original row that plays a one-shot through this
  script targets a humanoid or Straegis tree. Sequence 3100 also omits
  `cAnimOneShot` and `maskStyle`, which every comparable original row sets.
  UNRESOLVED, leading hypothesis (H1): the missing mask nodes may stop the one-shot; the native lookup is not traced.
- **Collision.** Every creature here uses the one script pawn class, so the
  collision cylinder is radius 34 UU, half-height 78 UU. None of the five
  creature packages overrides it. ORIGINAL CLIENT VERIFIED (class defaults, no override name in the five packages); STRONGLY INFERRED (that these creatures spawn as the stock pawn class; and NA31, [being-eye-heights.md](being-eye-heights.md)). This supersedes the collision UNRESOLVED line in [organic-creature-assets.md](organic-creature-assets.md) § on Carnosaur and Rhinolion.
- **Turn rate.** No SGW package sets `RotationRate`. The pawn default is the
  engine's (20000, 20000, 20000) rotator units per second, about 109.9 deg/s.
  The client takes NPC facing from the server through its BWFilter.
  ORIGINAL CLIENT VERIFIED (value); UNRESOLVED (whether the client smooths a
  server-sent facing jump with it; NX-32d U5, lab L3-R).

## 1. Per-creature answer

| Creature | Template | Body / anim package | Attack sequence | AnimTree player node | Mask nodes | Can a server row play it? |
|---|---|---|---|---|---|---|
| PRU (drone flyer) | 4 | `MOB_CA_DroneTank.BS_MOB_DroneFlyer` → `Flyer_Animset` | none | `Playback` (flyer tree) | `MaskChooser` | No attack exists. Any existing flyer clip can be named; `sFire` cannot (wrong body). |
| ScavDog | 76 | `ScavDog_Anim` (export #23) | `sAttack1` #16, 1.133 s | `Playback` #171 under `PlaybackChooser` #9 | none | Asset yes; 3100 as written does not show it (§ 2). |
| Twilla Tree | 80 | Twilla package | not part of this question | `Playback` #188, `TopPlayback` #189 | none | n/a (rotation only, § 3) |
| Carnosaur | 71 | Carnosaur package, AnimSets #39-41 | not part of this question | `Playback` #303 under `PlaybackChooser` #17 | none | n/a |
| Rhinolion | 75 | Rhinolion package, AnimSet #27 | not part of this question | `Playback` #165 under `BlendList` #10 | none | n/a |

Export numbers are 0-based export-table indices in the creature's own
package. The PRU rows come from the drone package's two trees: the flyer tree
(#42) has `MaskChooser` #256 and `Playback` #258; the tank tree (#43) has
`MaskChooser` #257 and `Playback` #259; body sets #47 and #48. NR-06
([mechanical-and-other-creature-assets.md](mechanical-and-other-creature-assets.md)
§ 4) already records the two stances and the `sFire` clip.

**PRU beam.** The beam and sound Lomiada saw come from the PRU's own Kismet
definition #50 (`EnergyShock`). It aims at socket `Barrel`, which is not on the
flyer mesh (NR-06). That is effect placement, not an attack animation. The PRU has no separate weapon package: its weapon Kismet data is the body's own (`MOB_CA_DroneTank` #50, `SequenceEvent` 2, key `EnergyShock`, no animation name, against the Goa'uld hooks #47/#48 that name `Attack2`), so the weapon side holds no attack sequence either. STRONGLY INFERRED (cooked file; NR-06 § 3, [hit-reaction-pipeline.md](hit-reaction-pipeline.md)). The
PRU idling while it attacks is the asset's real state: the flyer has no fire
clip to play.

**Not recommended:** swapping the PRU to the tank body to borrow `sFire`.
That changes the creature's look and is a content change, not a recovery.

## 2. Why sequence 3100 shows no bite

### 2.1 What 3100 sends

`db/resources/Events/Seed/scavdog_events.sql` (NY-31) puts sequence 3100 in
event set 1600 on `KIS-abilities_human.KIS-SA_Effect_Source`, event 1001,
with these values: `sAnimOneShot=sAttack1`, `useAnims=1`, `pfx1`,
`pfx1Socket=Top`, `sfx1`. The particle and sound play in Lomiada's UAT, so the
event fires and the script runs. STRONGLY INFERRED.

### 2.2 The animation branch of KIS-SA_Effect_Source

Package `KIS-abilities_human.upk`, sequence export #2609:

- `SeqAct_SetString` #1836 writes the `useAnims` value into `SeqVar_Union`
  #4343. `SeqAct_Switch` #2115 reads that union.
- Switch #2115: `LinkCount=3`, `IncrementAmount=0`. `SeqAct_Switch.uc`
  subtracts 1 from the index, so value 1 takes output link 1. STRONGLY
  INFERRED (source plus properties). NY-06
  ([scavdog-attack-binding.md](scavdog-attack-binding.md)) gives the wiring:
  link 1 → #1391 and #1392, link 3 → #1389 and #1390.
- The four `SeqAct_PlayOneShot` ops (all ORIGINAL CLIENT VERIFIED from their
  tagged properties):

| Export | Link | Player node | Mask blend nodes (in order) | Overrides |
|---|---|---|---|---|
| #1391 | 1 | `Playback` (class default) | `PlaybackChooser` (target 1, 0.15/0.25 s), `MaskStyleChooser` (search tree, 0.15/0.25 s), `MaskChooser` | none |
| #1392 | 1 | `cPlayback` | `MaskChooser`, `PlaybackChooser`, `MaskStyleChooser` (search tree) | none |
| #1389 | 3 | `cPlayback` | `MaskChooser`, `PlaybackChooser` | begin target 1, end time 0.3 s |
| #1390 | 3 | `Playback` (class default) | `PlaybackChooser`, `MaskChooser` | begin target 1, end time 0.3 s |

The class default in `Engine.u` (`Default__SeqAct_PlayOneShot`, export
#13284) is player node `Playback` with masks `MaskChooser` and
`TorsoBlender`. SGW's script replaces the mask list on every op.

### 2.3 How the original content used this branch

The cooked event-set table (`SourceCache.en-us\CookedDataKismetSetEvent.pak`,
676 entries) holds 175 `KIS-SA_Effect_Source` instances. 18 of them name a
one-shot (sets 622, 792, 793, 944-948, 956, 1210, 1236-1239, 1511-1513, 1521).
Every one:

- sets **both** `sAnimOneShot` and `cAnimOneShot`;
- uses `useAnims=1` (11 rows), `useAnims=true` (6 rows) or no `useAnims`
  (set 1210, one row); three other rows use `useAnims=2` with no one-shot;
- plays a humanoid gesture (`xShout`, `xSignal*`, `xTalk2`) or a Straegis clip
  (`sAffectGround`, `sSkySummon`). The Straegis rows 1511-1513 also send
  `maskStyle=0.0`.

No original row plays a one-shot through this script on a four-legged
creature. ORIGINAL CLIENT VERIFIED.

### 2.4 Hypotheses

| # | Hypothesis | Status | Evidence |
|---|---|---|---|
| H1 | The one-shot needs `MaskChooser` and `MaskStyleChooser` in the tree; the ScavDog tree has neither, so the op plays nothing | UNRESOLVED, leading | Both link-1 ops list them; the ScavDog tree lacks them; of the five creature packages read here, only the PRU trees carry `MaskChooser`; no original creature row uses this path. The Straegis Titan, whose PlayOneShot also shows nothing ([straegis-titan-vfx-and-tasker.md](straegis-titan-vfx-and-tasker.md)), has the same symptom, but its cause is also UNRESOLVED, so it is not supporting evidence. |
| H2 | 3100 picks the wrong switch link | Ruled out only if H4 holds | `useAnims=1` → link 1 per `SeqAct_Switch.uc` (index minus 1). Depends on H4 (the string is read as 1). |
| H3 | Missing `cAnimOneShot` or `maskStyle` aborts the branch | UNRESOLVED, weaker | Every original row sets `cAnimOneShot`; the Straegis rows set `maskStyle`. Link 1 runs the `Playback` op (#1391) independently of the `cPlayback` op (#1392), so a blank `c` name should only blank #1392. |
| H4 | The union hand-off: `SetString` fills the string slot and the Switch reads the int slot | UNRESOLVED | `SeqVar_Union.uc` declares the slots but the copy between them is native. The original content sends both `1` and `true`, which hints at a string-to-int conversion, but this is not traced. If it read 0, the switch would fall outside its links. |
| H5 | The native op chooses a node other than `SequencePlayerNode` | UNRESOLVED | NX-07 ([creature-animation-path.md](creature-animation-path.md)) U5: `USeqAct_PlayOneShot` vfunc_0 `0x00dc8b80` is a stub; the real activation path is not decompiled. |

**What a server row can do today.** It can name `sAttack1`, and the client can
play it: the clip is in the set and the tree has `Playback`. What is not
proven is a path through `KIS-SA_Effect_Source` that reaches that node on a
tree without mask choosers. The cheapest server-only test is `useAnims=3`
(ops #1389 and #1390, no `MaskStyleChooser`), with `cAnimOneShot` also set.
That still needs `MaskChooser`, so H1 predicts it fails too.

## 3. Collision radius and turn rate

| Creature | Template | Collision radius / half-height | RotationRate (P, Y, R) | Source |
|---|---|---|---|---|
| ScavDog | 76 | 34 / 78 UU | 20000, 20000, 20000 | pawn class defaults |
| Twilla Tree | 80 | 34 / 78 UU | 20000, 20000, 20000 | pawn class defaults |
| Carnosaur | 71 | 34 / 78 UU | 20000, 20000, 20000 | pawn class defaults |
| Rhinolion | 75 | 34 / 78 UU | 20000, 20000, 20000 | pawn class defaults |

Evidence, all ORIGINAL CLIENT VERIFIED:

- The five creature packages (drone, ScavDog, Twilla, Carnosaur, Rhinolion)
  contain none of the names `CollisionRadius`, `CollisionHeight`,
  `RotationRate`, `CylinderComponent`, `DrawScale` or `Scale3D`. They cannot
  override either value.
- `SGWGame.u` has no `RotationRate` name. `SGWPawn.uc` is an empty
  `GamePawn` subclass.
- `Engine.u`, `Default__Pawn` (export #10292): `RotationRate` =
  (20000, 20000, 20000), matching `Pawn.uc` line 3558. The collision cylinder
  (`Pawn.uc` lines 3594-3595; NA31) is radius 34, height 78.
- For contrast: `Default__Controller` (#1616) is (30000, 30000, 2048).

20000 rotator units per second is 20000 × 360 / 65536, about 109.9 deg/s, so a
180-degree turn takes about 1.64 s.

**Who applies it.** The decompiled `SGWGamePawn.uc` `FaceRotation` sets the rotation with `SetRotation` (the decompile's control flow is garbled), and NPC position and facing arrive through the pawn's BWFilter.
Whether the client smooths a server-sent facing jump with `RotationRate` is UNRESOLVED (the same question as [straegis-titan-animation-path.md](straegis-titan-animation-path.md) U5; lab row L3-R settles it). The server's `face_target` (`fight.rs`, `npc_movement.rs`) sets facing in one step (CURRENT CIMMERIA IMPLEMENTATION).

**Size for gameplay.** The 34 UU cylinder is the same for a ScavDog and a
Carnosaur, so it is a poor guide to visual size. Better per-creature extents
are the mesh bounds and physics assets (for example the ScavDog mesh is
113.5 UU tall and its PhysicsAsset #35 head box is 103.49 × 33.07 × 50.43 UU,
[scavdog-combat-assets.md](scavdog-combat-assets.md)) and the eye heights in
`body_sets`.

## 4. Notes for NY-53d and NR-41d

- **NY-53d (turn snap on ScavDog and Twilla).** Cap server-side yaw change to
  about 20000 units/s (109.9 deg/s), the value the client would use for a pawn
  it rotated itself. Twilla has no walk sequence, so its snap is facing only.
  The cap is a 2026 server choice anchored to the client default; the client
  does not enforce it.
- **NR-41d (reach and spacing).** The client cylinder gives no per-creature radius (34 UU for every creature measured here, STRONGLY INFERRED per § TL;DR). Per-creature reach must come from physics-asset box extents, as the Titan's did (NX-04, [straegis-titan-assets.md](straegis-titan-assets.md)). This packet did not read the `RB_BodySetup` boxes of `MOB_Carnosaur_Physics`, `MOB_Rhinolion_Physics` or the BattleWalker's physics asset; NR-41e does.
- **PRU.** Do not seed an attack one-shot for template 4. The idle-while-firing
  look is the original asset.

## 5. What was not done

- No lab run and no live client: H1 is not confirmed on screen.
- No Ghidra run: the `SeqAct_PlayOneShot` activation and the
  `SeqVar_Union` copy are native and not traced.
- Twilla, Carnosaur and Rhinolion attack clips were out of scope.

## 6. Open questions and the evidence that settles them

| ID | Question | Settling evidence |
|---|---|---|
| U1 | Does a missing `MaskChooser` or `MaskStyleChooser` stop the one-shot (H1)? | Decompile the `USeqAct_PlayOneShot` activation (vtable past vfunc_0 `0x00dc8b80`) and its node-by-name lookup; or a logging breakpoint on the SequenceListPlayer natives `FUN_00e96140` / `FUN_00e96200` while 3100 fires. |
| U2 | Does the Switch read the `useAnims` string as 1 (H4)? | Decompile the `SeqVar_Union` copy path; or a logging breakpoint on `SeqAct_Switch` activation that logs the read index. |
| U3 | Does adding `cAnimOneShot`, `maskStyle` or `useAnims=3` change anything? | One lab run per variant on a ScavDog, server-only seed edits (ask the user first). |
| U4 | If no Effect_Source path works, is there another original script that plays a one-shot on a creature tree? | Search the cooked Kismet packages for `SeqAct_PlayOneShot` ops whose mask list is empty or names only `PlaybackChooser`. |
| U5 | Which pawn class does the client spawn for these templates, and does a mesh or physics-asset collision component override the cylinder? | Entity class lookup in the cooked entity table, or a client_mem_read of the pawn's CylinderComponent in a lab run (ask first). |

U1, U2 and U4: Superseded in part by [creature-oneshot-activation.md](creature-oneshot-activation.md) (NY-54c).

## Related

- [scavdog-attack-binding.md](scavdog-attack-binding.md) (NY-06): switch wiring
  and the `s` / `c` op split.
- [scavdog-combat-assets.md](scavdog-combat-assets.md) (NC-05): `sAttack1`,
  `sHit`, physics asset.
- [creature-animation-path.md](creature-animation-path.md) (NX-07):
  SequenceListPlayer natives, U5.
- [mechanical-and-other-creature-assets.md](mechanical-and-other-creature-assets.md)
  (NR-06): drone stances, `sFire`, `Barrel` socket.
- [being-eye-heights.md](being-eye-heights.md) (NA31): the 34/78 cylinder.
- [straegis-titan-vfx-and-tasker.md](straegis-titan-vfx-and-tasker.md): the
  Titan's PlayOneShot.
- Spec: `docs/analysis/npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md` § 3.
