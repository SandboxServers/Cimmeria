# Turning and locomotion registry: humanoid species (NM-T03a)

Packet: NM-T03a (docs only, no runtime change). Answers Lomiada's addendum § 7.2 for humanoids; creatures are NM-T03b. Spec: [work-packets-ad4a.md § NM-T03a](../work-packets-ad4a.md#nm-t03a-turning-capabilities-per-humanoid-species-registry). Body-set list: [bindings-humanoid.md](bindings-humanoid.md).

Status: TEST ONLY / NOT TESTED LIVE. Every fact below comes from the cooked client packages, read with a Python tagged-property walk over `tools/upk_parser.py`. No lab run and no live client were used. Whether a remote NPC actually plays these turns is the subject of NM-T02 ([re/humanoid-turn-in-place.md](../re/humanoid-turn-in-place.md)) and is not claimed here.

## How to read this file

- Evidence classes (contract C2): **O** = ORIGINAL CLIENT VERIFIED, **S** = STRONGLY INFERRED, **R** = RECONSTRUCTED, **U** = UNRESOLVED. No row here uses EARLIEST LEGACY DATA or CURRENT CIMMERIA IMPLEMENTATION.
- Status labels (contract C2): O = Original asset verified, S = Strongly inferred, R = Reconstructed, U = Unresolved. Every result is also Not tested live.
- Search status: the ten classes of contract C15 as amended in [work-packets-ad4c.md § Contract C15 amendment](../work-packets-ad4c.md#contract-c15-amendment-ten-asset-search-classes-her--6). The short forms used in the tables are:
  - `confirmed` = confirmed original asset
  - `not found` = not found by the searches performed
  - `not exhaustive` = not searched exhaustively
  - `unresolved` = unresolved
- Trees read. All three were checked; the five key packages are byte-identical across them (§ 6), so one read stands for all three:
  - QA build: `..\SGW\Stargate Worlds-QA\Working\SGWGame` (primary read)
  - launcher install: `..\SGW\Client\game`
  - Editor-download: `..\SGW\Editor-download\extracted\SGWGame`
- Package paths are relative to `CookedPC\Packages\Character\` unless they start with `Content\`. Export numbers are 0-based positions in the export table.
- Angles are UE3 rotation units: 65536 = 360°, so 16384 = 90°.
- Clip lengths are the AnimSequence `SequenceLength`, rounded to 0.01 s. `RateScale` was not read; play rate is assumed 1.0 (**S**).

## 1. Registry

One row per humanoid body set. "Turn clips" lists the clips the turn-in-place player node names (§ 3.2) and their lengths in the body set's animation package. "Walk, run, strafe" lists the directional clips present in every combat stance set; strafing is the L and R directional clips, blended by `SGWAnim_BlendByDirection` (§ 3.4).

| Body set (package, export) | Species | AnimTree | Turn-in-place node | Turn clips | Upper-body aim offset | Walk, run, strafe clips | Class RotationRate | Evidence | C15 status |
|---|---|---|---|---|---|---|---|---|---|
| `BS_HumanMale` (`BS_HumanMale.upk` #57) | Human male | `SGWAnimTrees.AvatarAnimTree`, by default (§ 2) | yes | `sTurnR`, `sTurnL`, `cTurnR`, `cTurnL`, 0.83 s each | yes: `TurnOffset` + 2 `AimOffset` + `FingerOffset` + `LShldrOffset` | `sWalkF/B/L/R` 0.93; `sRunF/B/L/R` 0.80; `cWalkF/B/L/R` 1.33; `cRunF/B/L/R` 0.80 (`HM_Animation`) | 20000, inherited (§ 4) | tree S (class default inherited); clips O; clip-to-node binding S; rotation S | turn node, turn clips, aim offset, walk and run clip names `confirmed`; strafe clips (L and R directional clips) and RotationRate applied to a remote NPC `unresolved` |
| `BS_HumanFemale` (`BS_HumanFemale.upk` #38) | Human female | `AvatarAnimTree`, by default | yes | as human male, 0.83 s (`HF_Animation`) | yes, as human male | as human male (`HF_Animation`) | 20000, inherited | as human male | as human male |
| `BS_JaffaMale` (`BS_JaffaMale.upk` #52) | Jaffa male | `SGWAnimTrees.JaffaAnimTree` | yes | as human male, 0.83 s (`JM_Animation`) | yes: `TurnOffset` + 2 `AimOffset` | as human male, except `sWalkL`/`sWalkR` are 0.97 s in one stance set (§ 3.3) | 20000, inherited | as human male | as human male |
| `BS_JaffaFemale` (`BS_JaffaFemale.upk` #38) | Jaffa female | `JaffaAnimTree` | yes | as human male, 0.83 s (`JF_Animation`) | yes, as Jaffa male | as human male (`JF_Animation`) | 20000, inherited | as human male | as human male |
| `BS_GoauldMale` (`BS_GoauldMale.upk` #51) | Goa'uld male | `SGWAnimTrees.GoauldAnimTree` | yes | as human male, 0.83 s (`GM_Animation`) | yes: `TurnOffset` + 2 `AimOffset` | as human male (`GM_Animation`) | 20000, inherited | as human male | as human male |
| `BS_GoauldFemale` (`BS_GoauldFemale.upk` #41) | Goa'uld female | `GoauldAnimTree` | yes | as human male, 0.83 s (`GF_Animation`) | yes, as Goa'uld male | as human male (`GF_Animation`) | 20000, inherited | as human male | as human male |
| `BS_Asgard` (`BS_Asgard.upk` #28) | Asgard (player and NPC) | `SGWAnimTrees.AsgardAnimTree` | yes | as human male, 0.83 s (`AS_Animation`) | partial: `TurnOffset` + 1 `AimOffset`, no weapon aim profiles (§ 3.1) | `sWalkF/L/R` 0.80, `sWalkB` 0.93; `sRun*` 0.80; `cWalkF` 1.00; `cRunF` 0.80 (`AS_Animation`) | 20000, inherited | as human male | as human male |
| `BS_AN_Android` (`MOB_AN_Android.upk` #2) | Android (human skeleton) | `AvatarAnimTree`, by default | yes (the Avatar tree's) | depends on the imported stance set (below) | yes (the Avatar tree's) | depends on the imported stance set | 20000, inherited | tree S (class default inherited); stance set S | turn and loco clips `unresolved` |
| `BS_Degenerated_Asgard` (`NPC_Asgard.upk` #2) | Degenerated Asgard | `AvatarAnimTree`, by default | yes (the Avatar tree's) | none: the body set lists no stances | yes (the Avatar tree's) | none: no stances | 20000, inherited | tree S (class default inherited); no stances O; how it animates U | clips `unresolved` |
| `NPC_Child_BS` (`NPC_Child.upk` #73) | Human child | `NPC_Child_AnimTree` (`NPC_Child.upk` #33) | no | none | no | `Relaxed` set only; clip names not read | 20000, inherited | O | turn node and aim `confirmed` absent from this tree; walk, run and strafe clip names `not exhaustive` |
| `MOB_StraegisFighter` (`MOB_StraegisFighter.upk` #61) | Straegis Fighter (pet 350; not a humanoid rig, listed because `bindings-humanoid.md` lists it) | `MOB_StraegisFighter_AnimTree` | no | none | no | `sRunF` 2.00 only; no walk, no strafe | 20000, inherited | O | turn clips `confirmed` absent from the package (25 sequences, none a turn) |
| Unas | Unas | none of its own: rides `BS_JaffaMale` | as Jaffa male | as Jaffa male | as Jaffa male | as Jaffa male | as Jaffa male | S (existing finding) | own body set `not found` (§ 5) |

Notes on the rows:

- "Inherited" for RotationRate means the pawn class sets none of its own (§ 4). Whether the client turns a remote NPC at that rate is U5 in `re/titan-restoration.md` and stays UNRESOLVED; narrowed by NM-T01 ([remote-yaw-filter.md Q5](../re/remote-yaw-filter.md)): STRONGLY INFERRED that a remote pawn is not turned at `RotationRate`; the turn the client draws is the filter's extrapolation of the yaw rows.
- The Android's body set holds one stance whose AnimSet is the import `Relaxed`, which the outer package resolves to `HF_Animation.Relaxed` (**O**, the import `AnimSet:Relaxed` from `HF_Animation`, read in `registry/turning-creatures.md` § 1.1). Which AnimSet it binds at runtime, and so whether the Android gets the human turn and walk clips, is **S**. Its AnimSet preview mesh is `BS_HumanMale.HM_RefSkelMesh`, a separate fact (**O**).
- The Degenerated Asgard body set carries only `RefSkelMesh` and `Physics` (**O**). With no stances it has no AnimSets, so the default tree has nothing to play unless something outside the body set supplies them. Not searched further.

## 2. Which AnimTree each body set uses

- `Content\FRScript\Engine.u` export #3257 `Default__BodySet` sets `AnimationTreeName` = `SGWAnimTrees.AvatarAnimTree` (**O**).
- Jaffa, Goa'uld and Asgard body sets override it with their own tree (**O**, the `AnimationTreeName` property of each export in the table).
- Human male, Human female, Android and Degenerated Asgard carry no `AnimationTreeName`, so they keep the class default `AvatarAnimTree` (absence of the property is **O**; that an absent property means the class default is **S**, from UE3 serialisation). The same reading would give the Titan (`re/titan-restoration.md`) and Horden (`horden-assets.md` H1) body sets `AvatarAnimTree`, which those documents assume they lack; UNRESOLVED, see [turning-creatures.md § 2.15](turning-creatures.md#215-templates-79-and-1570-straegis-titan-walker-multi-legged).
- `SGWAnimTrees.upk` holds four AnimTrees: #252 `AsgardAnimTree`, #253 `AvatarAnimTree`, #254 `GoauldAnimTree`, #255 `JaffaAnimTree`. Every node is outered to its tree (**O**).

## 3. The turn mechanism in the four humanoid trees

### 3.1 Node inventory per tree

Counts from `SGWAnimTrees.upk`, grouping each export by its outer tree (**O**).

| Node class | Avatar | Jaffa | Goa'uld | Asgard |
|---|---|---|---|---|
| `SGWAnim_TurnInPlace` | 1 (#588) | 1 (#590) | 1 (#589) | 1 (#587) |
| `SGWAnim_TurnInPlace_Player` | 2 (#593, #594) | 2 (#597, #598) | 2 (#595, #596) | 2 (#591, #592) |
| `SGWAnim_TurnInPlace_Rotator` | 1 | 1 | 1 | 1 |
| `SGWAnim_AimOffset` | 5 (#279..#283) | 3 (#287..#289) | 3 (#284..#286) | 2 (#277, #278) |
| `SGWAnim_BlendByAim` | 6 | 6 | 6 | 0 |
| `SGWAnim_BlendByDirection` | 11 | 11 | 11 | 9 |
| `SGWAnim_UpperBodyIK` | 1 | 1 | 1 | 1 |
| `SkelControlLookAt` | 1 | 1 | 1 | 1 |
| `SGWAnim_AimPlaybackSwitch` | 1 | 1 | 1 | 0 |
| `SGWAnim_BlendByWeapon` | 2 | 2 | 2 | 0 |
| `AnimNodeSequence` | 48 | 48 | 48 | 44 |

The rotator nodes are #599..#602, each named `TurnInPlaceRotator` and each pointing at its own tree's `SGWAnim_TurnInPlace` (**O**).

### 3.2 Turn-in-place settings (identical in all four trees)

| Property | Value | Source | Class |
|---|---|---|---|
| `RotTransitions` | two entries: {`RotationOffset` 16384.0 (+90°), `TransName` `Rt`}, {−16384.0 (−90°), `Lt`} | #587..#590 | O |
| `TransitionThresholdAngle` | 0.0 in each tree (class default 4096 = 22.5°, `SGWGame.u` #329) | #587..#590 | O |
| `TransitionBlendTime` | 0.1 s, class default, not overridden | `SGWGame.u` #329 | O |
| `bDelayBlendOutToPlayAnim` | 1 | #587..#590 | O |
| `CurrentTransitionIndex` | 1 (saved editor state) | #587..#590 | O |
| Children | `Source`, `TurnTransition` (a `BlendByPosture`) | #587..#590 | O |
| Standing player (`StandingTurnPlayer`) | `TIP_Transitions` `Rt`→`sTurnR`, `Lt`→`sTurnL`; `AnimSeqName` `sTurnR`; `NotifyWeightThreshold` 0.5 | #591, #593, #595, #597 | O |
| Crouching player (`CrouchTurnPlayer`) | `Rt`→`cTurnR`, `Lt`→`cTurnL` | #592, #594, #596, #598 | O |
| Player class defaults | `bForceLoopingInterpolation` 1; `RootRotationOption` 1 on all three axes | `SGWGame.u` #336 | O |
| `PawnRotationRate` | a float property of `SGWAnim_TurnInPlace` (`SGWGame.u` #321); no saved value, so it is filled at run time | `SGWGame.u` | O (property); S (filled from the pawn) |

What the settings mean (**S**, from the property names and UE3's turn-in-place pattern, not from the native code): when the pawn's facing moves far enough from the lower body, the node picks the `Rt` or `Lt` transition, plays the 90° turn clip for the posture, and rotates the lower body by `RotationOffset`. The threshold of 0.0 adds nothing to the two `RotTransitions` entries, so the turn clip starts only when the accumulated yaw offset passes 16384 (90 degrees); below that the upper body twists and the legs hold (NM-T02, [humanoid-turn-in-place.md Q5](../re/humanoid-turn-in-place.md#q5-thresholds-and-rate), ORIGINAL CLIENT VERIFIED).

Arithmetic (**R**): a 90° turn in 0.83 s is about 108°/s, close to the 109.86°/s of `RotationRate` 20000. Whether this match is designed is not known.

### 3.3 Turn and locomotion clips per animation package

Sequences read from every AnimSet in each package (**O**). "Turn" means the set holds `sTurnR` and `sTurnL`.

| Package | Stance sets (AnimSets) | Sets with turn clips | Turn lengths | Walk / run lengths |
|---|---|---|---|---|
| `HM_Animation` | Generic, Hand2Hand, Knife, OneHanded, Relaxed, StaffMelee, StaffRanged, StaffShared, TwoHanded | 7 (not Generic, StaffShared) | 0.83 | sWalk 0.93, sRun 0.80, cWalk 1.33, cRun 0.80 |
| `HF_Animation` | as HM | 7 | 0.83 | as HM |
| `JM_Animation` | as HM | 7 | 0.83 | as HM, plus `sWalkL`/`sWalkR` at 0.97 in one set |
| `JF_Animation` | as HM | 7 | 0.83 | as HM |
| `GM_Animation` | as HM, but `RibbonDevice` replaces `TwoHanded` | 7 | 0.83 | as HM |
| `GF_Animation` | as GM | 7 | 0.83 | as HM |
| `AS_Animation` | Combat, Generic, Relaxed | 2 (Combat, Relaxed) | 0.83 | sWalkF/L/R 0.80, sWalkB 0.93, sRun 0.80, cWalkF 1.00, cRun 0.80 |

- The `StaffMelee` and `StaffRanged` sets hold the four turn clips but no walk or run clips; `StaffShared` holds the staff locomotion and no turn clips (**O**). A staff wearer therefore turns from one set and walks from another (**S**: the BodyStances list several AnimSets per stance).
- No package holds any other turn-like name: a regex for `turn|strafe|pivot|rot` matched only the four turn clips (**O**). There are no 45° or 180° turn clips and no clip named "strafe".
- Which Jaffa male set has the 0.97 s side walks was not recorded (U, minor).

### 3.4 Upper-body aim offsets

Profiles and bones per `SGWAnim_AimOffset` node (**O**). Every range is −1..1 on both axes.

| Tree | Node | Profiles: bones |
|---|---|---|
| Avatar | `TurnOffset` #280 | `SGWTurn`: Spine, Spine1, Neck, Head |
| Avatar | `AimOffset` #281 | `SGWAim` (Pelvis, Spine, Spine1, Neck, Head, R_Hand, L_Clavicle); `SGWShotgun`; `SGWSniper`; `SGWPistol`; `SGWStaff` (no bones) |
| Avatar | `AimOffset` #282 | as #281 but `SGWPistolNA`, no `SGWStaff` |
| Avatar | `FingerOffset` #279 | `LFingers`: five left-finger bones |
| Avatar | `LShldrOffset` #283 | `LShoulder`: L_Clavicle |
| Jaffa | `TurnOffset` #287, `AimOffset` #288, #289 | as Avatar #280, #281, #282 |
| Goa'uld | `TurnOffset` #284, `AimOffset` #285, #286 | as Avatar #280, #281, #282 |
| Asgard | `TurnOffset` #278 | `SGWTurn`: Spine, Spine1, Neck, Head, `DroneSocket`, `ScreenSocket` |
| Asgard | `AimOffset` #277 | `SGWAvatar` (Pelvis); `SGWAim` (Spine1, Neck, Head, R_UpperArm, `DroneSocket`); no weapon profiles |

Every `TurnOffset` node has `bUseTurnInPlaceOffset` 1 and `bUseForAiming` 0 (**O**): it twists the spine and head toward the facing while the legs wait for the turn clip. The class default is `bUseForAiming` 1, `Speed` 5.0, `MaxRange` 30.0 (`SGWGame.u` #146, **O**); the Asgard `AimOffset` overrides `Speed` to 10.0. `SkelControlLookAt` has the same `TargetLocation` in all four trees (**O**).

## 4. RotationRate

- `Content\FRScript\Engine.u` #10292 `Default__Pawn`: `RotationRate` = (20000, 20000, 20000) (**O**), 109.86°/s (NX-32d in `re/titan-restoration.md`).
- `Content\FRScript\SGWGame.u` #535 `Default__SGWGamePawn` and #555 `Default__SGWOfflineGamePawn` set no `RotationRate` (**O**). No other `Default__` export in `SGWGame.u` sets one (**O**, searched all defaults for the property name).
- No body set carries a rotation rate; it is a pawn property, so no species differs (**S**: every body set in the table is worn by the same pawn classes).
- Whether the client applies it to a remote NPC: UNRESOLVED (U5); narrowed by NM-T01 ([remote-yaw-filter.md Q5](../re/remote-yaw-filter.md)): STRONGLY INFERRED that a remote pawn is not turned at `RotationRate`; the turn the client draws is the filter's extrapolation of the yaw rows.

## 5. Searches for other humanoid body sets

| Search | Tree and terms | Result | C15 status |
|---|---|---|---|
| Body-set packages | `CookedPC\Packages\Character\`, file names `BS_*`, `MOB_*`, `NPC_*` | 8 `BS_*`, 15 `MOB_*`, 6 `NPC_*` packages; humanoid body sets are those in § 1. `BS_Drones` holds `BaseDrone_AnimTree`, a creature (NM-T03b) | `confirmed` |
| Unas | all of `CookedPC`, file names and the byte string `Unas` (byte search from `goauld-and-unas-combat-evidence.md` § 2) | only `AR_J_Unas.upk` (16 BodyComponent, 32 SkeletalMesh, no BodySet, no AnimSet), plus props. The Unas ride `BS_JaffaMale` (that finding, § 1) | own body set `not found` |
| `NPC_Human`, `NPC_Goauld`, `NPC_Jaffa`, `NPC_Serrakin` | class histograms | BodyComponent and SkeletalMesh only, no BodySet, no AnimTree: parts worn on the species body sets | `confirmed` (no body set) |
| Serrakin | as above | `NPC_Serrakin.upk` has 2 BodyComponent and 1 SkeletalMesh, no body set or tree. Which body set a Serrakin NPC wears was not traced | `not exhaustive` |
| Tree name in scripts and exe | `Content\FRScript\*.u`, `Config\*`, `binaries\SGW.exe` (ASCII and UTF-16), string `AvatarAnimTree` | only `Engine.u` `Default__BodySet` | `confirmed` |

## 6. Tree cross-check

SHA-256 (first 16 hex digits) and size, identical in all three trees (**O**):

| Package | Size | SHA-256 prefix |
|---|---|---|
| `SGWAnimTrees.upk` | 1,384,145 | `871F710C1B48897D` |
| `BS_HumanMale.upk` | 3,614,853 | `E819144BB50FF179` |
| `BS_Asgard.upk` | 2,412,896 | `038C15124A5FC996` |
| `AS_Animation.upk` | 3,258,114 | `B92A162058C52BA5` |
| `HM_Animation.upk` | 15,640,699 | `062397CEAA924BAD` |

The other packages were read in the QA tree only; their cross-check is `not exhaustive`.

## 7. Turning differences from Human male (T03a-2)

| Species | What differs | Class |
|---|---|---|
| Human female | Nothing in turning or locomotion. Her body set's cached node names list `sRecoilPlayer` twice and omit `sRecoilBlend` and `StationaryChooser`; this is hit recoil, not turning | O |
| Jaffa male | Own tree, `JaffaAnimTree`, with the same turn node and clips. 3 aim-offset nodes, not 5: no `FingerOffset`, no `LShldrOffset`. One stance set has 0.97 s side walks | O |
| Jaffa female | As Jaffa male, without the 0.97 s walks | O |
| Goa'uld male | Own tree, `GoauldAnimTree`; aim offsets as Jaffa. `RibbonDevice` stance set instead of `TwoHanded` (with turn clips) | O |
| Goa'uld female | As Goa'uld male. Her cached node names end in `None` instead of `MaskStyleChooser` (not a turning field) | O |
| Asgard | Same turn node, turn angles and 0.83 s turn clips. Otherwise: 3 stances (Combat, Generic, Relaxed) instead of 9; no `BlendByAim`, no `AimPlaybackSwitch`, no `BlendByWeapon`; one aim offset without weapon profiles; `TurnOffset` also moves `DroneSocket` and `ScreenSocket`; 9 direction blends instead of 11; faster walk clips (0.80 s against 0.93 s; crouch walk 1.00 s against 1.33 s) | O |
| Android | Human tree; its stance set is probably `HF_Animation.Relaxed` | O / S |
| Degenerated Asgard | Human tree with no stance sets: nothing to play | O (no stance sets); S (Human tree by class default); how it animates U |
| Human child | Own tree with no turn node and no aim offset; its walk and run clips were not read (`not exhaustive`) | O |
| Straegis Fighter | Not a humanoid rig: no turn node, no direction blend, only `sRunF` | O |
| Unas | None: uses the Jaffa male body | S |

No species has a different turn angle, turn clip length, threshold or rotation rate. Searches: § 3.3 regex over every AnimSet in the seven animation packages; § 4 over every `Default__` in `SGWGame.u`; § 3.2 over the four `SGWAnim_TurnInPlace` exports.

## 8. Open questions

1. For a remote NPC, is the pawn's rotation driven by `RotationRate` or by the server's yaw updates? (U5, UNRESOLVED; narrowed by NM-T01 Q5, see § 1 note 1 and § 4. The node's own use of `PawnRotationRate` is answered by NM-T02 Q3 and Q5: it is the per-frame yaw delta over dt, used for the clip prediction.)
2. How does the Degenerated Asgard animate with no stance sets? (`unresolved`.)
3. Which body set does a Serrakin NPC wear? (`not exhaustive`.)
4. Which `AnimNodeSequence` under each `BlendByDirection` names which walk or run clip? The binding is **S** from the clip names; the node `AnimSeqName` values were not read.
5. Does a BodySet without `AnimationTreeName` run `Default__BodySet`'s tree at runtime? (Titan, Horden, Android; `unresolved`.)

## 9. Server rule after NM-T06a

Server rule after NM-T06a: pre-turn hold over 35 degrees, then walk and finish the turn (RECONSTRUCTED, TEST ONLY / NOT TESTED LIVE). Per-body rows: `turn_body_matrix.rs` (NM-T06b).
