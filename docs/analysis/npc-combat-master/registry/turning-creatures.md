# Turning and locomotion registry: creatures, mechanicals and rooted bodies (NM-T03b)

Packet NM-T03b, wave H0. This is a docs-only registry. Every row is `TEST ONLY / NOT TESTED LIVE`. The data was read from the cooked packages, and no client was launched.

Scope: every body set in `registry/bindings-organic.md` and `registry/bindings-mechanical.md`. That is, Carnosaur 71, Lenny 73, Lenny baby 1557, AMBRat 74, Rhinolion 75, ScavDog 76, Twilla Tree 80/1561, drone bodies 4/145/1563/1564, Goa'uld drone 69/1396, BattleWalker 70, Straegis Beacon 77, Straegis Fighter 78, Ancient Drone 81, Titan 79/1570, Android 1562 and Horden 72/1558, plus pointer rows for the debug-area lineups 1554-1570, pets 350-353 and children 140-141.

Input to: NM-T06 (turn sequencing) and NM-D29 (rooted bodies; `ROOTED_BODY_SETS`). Context: Lomiada § 2.7 (the Ancient Drone hovers stiffly and turns in steps), § 2.8 (the Twilla is rooted and must not turn toward the player), disposition 2.7 (the drone's hover idle and locomotion were never researched), D-NM34 (answered 2026-12-05: server first; NM-T06a implements the pre-turn hold, a client patch only if the NM-V07 rows in section 5 fail).

## Conventions

- **Evidence class (C2).** Each claim carries one of: ORIGINAL CLIENT VERIFIED (read from a cooked package or the binary), EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION (read from the Rust tree), STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED.
- **Status labels:** Original asset verified, Original behavior verified, Strongly inferred, Reconstructed, Known limitation, Not tested, Unresolved.
- **Search status (C15).** Every search names the trees it read:
  - QA: `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC\Packages\Character`
  - launcher: `C:\Users\Steve\source\projects\SGW\Client\game`
  - Editor-download: `...\Editor-download\extracted\SGWGame`

  `confirmed missing from the inspected sources` means all three trees were searched. "confirmed original asset" means the item exists, and the three copies are byte-identical.
- **Export references.** `[n]` is the export index in that package (zero-based, as `tools/upk_parser.py` prints it). Clip lengths are `SequenceLength` in seconds.
- **No client bytes.** This document holds names, sizes and hash prefixes only.
- **Engine default.** "Constraints: engine default" means the `AnimNodeBlendBySpeed` export carries no `Constraints` property, so the class default applies. Those default values are (0, 180, 350, 900) with BlendUp/Down 0.1 (NM-T04 § 1.2, `Default__AnimNodeBlendBySpeed` in `Engine.u`).

## 1 Sources

- `registry/bindings-organic.md`, `registry/bindings-mechanical.md`: the body set list and template ids.
- `re/twilla-top-tree.md` (NM-D22) and `re/twilla-upper-half.md` (NM-D21): how the Twilla top half is attached and what turns it.
- `re/titan-restoration.md`; `docs/reverse-engineering/findings/straegis-titan-animation-path.md` § 6:
  - `Default__Pawn` RotationRate is 20000 (Engine.u).
  - no `SGWGame.u` class overrides `RotationRate` (the name occurs only in the `PawnRotationRate` AnimNode variable).
  - ORIGINAL CLIENT VERIFIED.
- `docs/reverse-engineering/findings/creature-animation-path.md` § 4: `UAnimNodeBlendBySpeed` vfunc_96 at `0x00684c90` picks a child from the owner's Velocity length (actor+0xf4..0xfc), or its Acceleration when `bUseAcceleration` is set. ORIGINAL CLIENT VERIFIED.
- `docs/reverse-engineering/findings/horden-assets.md` H4: whether server-driven movement fills the remote pawn's Velocity is UNRESOLVED.
- `crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs`:
  - `NPC_TURN_RATE_UNITS_PER_SEC = 20000.0`, which is 109.86 deg/s, or about 0.19 rad per 100 ms row.
  - No yaw is written after death.
  - CURRENT CIMMERIA IMPLEMENTATION.
- New reads for this packet, made read-only with `python -I` and `tools/upk_parser.py` on the 15 MOB packages below. Scratch scripts were kept outside the repo. They decoded:
  - the export census
  - the AnimTree `Children` wiring
  - BlendBySpeed `Constraints`
  - AnimSequence lengths
  - BodySet `AnimationTreeName`
  - name-table searches
  - limb-like bone names

### 1.1 Package identity across the three trees

All 15 packages are byte-identical across QA, launcher and Editor-download: same size and same SHA-256. This is ORIGINAL CLIENT VERIFIED.

| Package (`MOB_*.upk`) | Size (bytes) | SHA-256 prefix |
|---|---|---|
| AMBRat | 279652 | 8BB32687ABDB |
| AN_Android | 1587842 | 0AFCFD2B4EFA |
| AncientDrone | 1607745 | 4ACE842B47F8 |
| BattleWalker | 1341766 | D5D5F1A8EB93 |
| CA_DroneTank | 1741123 | C3EC8FF74A19 |
| Carnosaur | 1652849 | CABD1ADF1A8A |
| Goauld_Drone | 658693 | AB4694AEC94A |
| Horden | 530673 | 22C4CB6A68A2 |
| Lenny | 1914741 | 927F623A1B97 |
| Rhinolion | 1022508 | 92BCB1CE7C03 |
| ScavDog | 916314 | 5851BE2D9BBF |
| StraegisBeacon | 746988 | F14273E3197C |
| StraegisFighter | 4652028 | 759AA1DBC45A |
| StraegisTitan | 4283273 | C453D28597A9 |
| TwillaTree | 2704312 | 30B5840EB730 |

The packages are self-contained for animation. Their only external animation import is `MOB_AN_Android`, which imports `AnimSet:Relaxed` from `HF_Animation` (ORIGINAL CLIENT VERIFIED). A node or clip that is absent from these packages is therefore absent from what the body can play.

## 1a Search log (C15)

| # | Search | Trees | Result | C15 |
|---|---|---|---|---|
| S1 | Export classes `SkelControl*`, `AnimNodeAimOffset`, `SGWAnim_*Turn*` or any class with `Turn` in all 15 packages | QA, read; other two byte-identical (§ 1.1) | none | confirmed missing from the inspected sources |
| S2 | Names `RotationRate`, `RotationRateZ`, `bRotateToDesired`, `DesiredRotation`, `AimOffset`, `AnimNodeAimOffset`, `SkelControlLookAt`, `SkelControlSingleBone` | same | none in any of the 15 | confirmed missing from the inspected sources |
| S3 | Names containing `Turn`, `Strafe`, `Hover`, `Yaw`, `Look`, `Direction` (case-insensitive) | same | none | confirmed missing from the inspected sources |
| S4 | `RotationRate` in `SGWGame.u` | per `docs/reverse-engineering/findings/straegis-titan-animation-path.md` § 6 | none; `Default__Pawn` 20000 applies (the name occurs only in the `PawnRotationRate` AnimNode variable, NM-T01 Q5) | not searched exhaustively |
| S5 | Names `Aim`, `AimSocket`, `AimBone` | same as S1 | `Aim`, `AimSocket` in TwillaTree (sockets, not nodes); `AimBone` in StraegisTitan | confirmed original asset |
| S6 | External animation imports | same | only `MOB_AN_Android` → `HF_Animation.Relaxed` | confirmed original asset |

Conclusion of S1-S3: no creature, mechanical or rooted body has a turn-in-place node, a turn clip, an upper-body aim offset, a look-at controller, a strafe clip or a per-class RotationRate (ORIGINAL CLIENT VERIFIED, confirmed missing from the inspected sources). Each body turns only when the whole pawn turns. Its legs keep playing whichever BlendBySpeed child the pawn's speed selects.

## 2 Registry rows

Fields per row:

- body class
- species
- AnimTree (export) and root wiring
- turn-in-place node
- turn clips
- aim offset
- walk / run / strafe
- RotationRate
- whole mesh rotates
- separate part rotates
- hover idle
- body set (`AnimationTreeName` holder)

Fields that every row in § 2 shares, unless a row says otherwise:

| Field | Value | Class | C15 |
|---|---|---|---|
| turn-in-place node | no | ORIGINAL CLIENT VERIFIED | confirmed missing from the inspected sources (S1, S3) |
| turn clips | none | ORIGINAL CLIENT VERIFIED | confirmed missing from the inspected sources (S3) |
| upper-body aim offset | none | ORIGINAL CLIENT VERIFIED | confirmed missing from the inspected sources (S1, S2) |
| strafe clips | none | ORIGINAL CLIENT VERIFIED | confirmed missing from the inspected sources (S3) |
| RotationRate | `Default__Pawn` 20000, no override | ORIGINAL CLIENT VERIFIED | confirmed missing from the inspected sources (S2) plus S4 |
| separate part rotates | no | ORIGINAL CLIENT VERIFIED (no SkelControl) | confirmed missing from the inspected sources (S1) |
| remote yaw smoothing on the client | answered by NM-T01 Q1-Q5: the filter extrapolates yaw from the previous row, no clamp, no snap (ORIGINAL CLIENT VERIFIED); no `RotationRate` on a remote pawn (STRONGLY INFERRED); native turn decision still U5 | ORIGINAL CLIENT VERIFIED (filter); STRONGLY INFERRED (`RotationRate` not applied to a remote pawn) | not searched exhaustively |

Body class is read from the limb bone names, which are noted in each row. A class is STRONGLY INFERRED where the bone names do not settle it.

### 2.1 Template 76, ScavDog: quadruped

- **Species:** ScavDog. Rig: `Bip01` biped rig with UpperArm/Forearm/Hand driven as forelegs (Strongly inferred: quadruped).
- **AnimTree:** `MOB_ScavDog_AnimTree` [24] → `PlaybackChooser` [9] → {BlendBySpeed [8], Playback [171]}. Confirmed original asset.
- **BlendBySpeed [8]:** Idle → AnimNodeRandom [10] {Idle1 1.5 s, Idle2 1.7 s}; Walk → `Walk` 1.067 s; run → `run` 0.667 s. Constraints: engine default (0, 180, 350, 900, per NM-T04 § 1.2).
- **One-shots:** sAttack1 1.133, sHit 0.9, sDeath1 1.7.
- **Body set:** `BS_MOB_ScavDog` [26].
- **Whole mesh rotates:** yes, with the pawn. ORIGINAL CLIENT VERIFIED (no other path; S1).
- **Hover idle:** n/a.

### 2.2 Template 71 (lineup 1559), Carnosaur: biped creature

- **Species:** Carnosaur. Rig: thigh/calf/foot/toe bones, no arm bones. Strongly inferred: a two-legged creature.
- **AnimTree:** `MOB_Carnosaur_Animtree` [42] → `PlaybackChooser` [17] → {BlendBySpeed [16], Playback [303]}.
- **BlendBySpeed [16]:** Constraints [0, 50, 400, 900] UU/s. Idle → random [18] {Idle1, Idle2}; Walking → `sWalkF` 1.233 s; Running → `sRunF` 0.667 s. Walk and run share SynchGroup `Movement`.
- **Other clip:** `GenericAnimset` holds `sPtoA` 2.667 s (peace to aggro), which is not wired to a turn.
- **Body set:** `BS_MOB_Carnosaur` [44]. Whole mesh rotates: yes.

### 2.3 Template 75 (lineup 1560), Rhinolion: quadruped

- **Rig:** arm and leg chains (`Bip01_*_UpperArm`, `*_Thigh`). Strongly inferred: quadruped.
- **AnimTree:** `MOB_Rhinolion_AnimTree` [28] → BlendList [10] → {BlendBySpeed [9], Playback [165]}.
- **BlendBySpeed [9]:** Idle → random {Idle1 2.0, Idle2 5.933, Idle3 2.0, Idle4 5.367}; Walk → `WalkF` 1.333 s; Run → `RunF` 0.667 s.
- **Body set:** `BS_MOB_Rhinolion00` [30]. Whole mesh rotates: yes.

### 2.4 Template 74 (lineup 1554), AMBRat: quadruped

- **Rig:** `b_bl_leg1-5`, `b_br_leg1-5`, `b_fl_arm1-3`, `b_fr_arm1-3`. Four limbs, so quadruped. ORIGINAL CLIENT VERIFIED (bone names).
- **AnimTree:** `MOB_AMBRat_AnimTree` [17] → BlendList [6] → {StandingBlendBySpeed [5], Playback [26]}.
- **StandingBlendBySpeed [5]:** Constraints [0, 30, 350, 900]. Idle → random [7] {Idle1 4.667, Idle2 4.533}; run → `RunF` 0.3 s. No walk child or walk clip, so a slow move plays the run cycle. Known limitation, ORIGINAL CLIENT VERIFIED.
- **Body set:** `BS_MOB_Rat` [19]. Whole mesh rotates: yes.

### 2.5 Template 73 (lineup 1556), Lenny: quadruped class (six-legged)

- **Rig:** `Bone_L/RFoot01-03`, `Bone_L/RRotateLeg01-03`, `Bone_L/RWing01-02`. Six legs and vestigial wings. The `RotateLeg` bones are animated leg bones, not a controller (S1). There is no six-leg class in the packet list, so it is filed under quadruped (ground multi-leg). RECONSTRUCTED class choice.
- **AnimTree:** `MOB_Lenny_AnimTree` [74] → `PlaybackChooser` [33] → {BlendBySpeed [32], Playback [342]}.
- **BlendBySpeed [32]:** Idle → random [34] {sIdle1 4.033}; Walking → `sWalk` 1.333 s; Running → `sRun` 1.333 s.
- **Cover clips:** the package also holds `sCoverBegin`, `sCoverIdle` and `sCoverEnd`. These are cover clips, not turn clips.
- **Body set:** `BS_MOB_Lenny` [77]. Whole mesh rotates: yes.

### 2.6 Lineup 1557, Lenny baby (`BS_MOB_LennyBaby`): quadruped class

- **Tree:** `BS_MOB_LennyBaby` [78] shares `MOB_Lenny_AnimTree` with § 2.5. Its own AnimSet `LennyBabyAnim` holds only `LennyBabyRun` 1.367 s.
- **Locomotion:** the tree's idle and walk children name Lenny clips, so they resolve only if the baby's AnimSets also hold those sequence names. Which clips play is UNRESOLVED (not searched exhaustively; no runtime check).
- **Rotation:** whole mesh rotates, yes. All other fields are as in § 2.

### 2.7 Template 80 (lineup 1561), Twilla Tree: rooted

- **Species:** Twilla Tree. Body set `MOB_TwillaTree.BS_MOB_TwillaTree` [44].
- **Bottom tree:** `MOB_TwillaTree_Animtree_Bottom` [40] → `PlaybackChooser` [17] → {BlendList [16] → `sIdle1` 1.867 s, Playback [188]}.
- **Top tree:** `MOB_TwillaTree_Animtree_Top` [41] → `TopPlaybackChooser` [19] → {BlendList [18] → `sIdle1` 1.867 s, `TopPlayback` [189]}.
- **Locomotion:** no BlendBySpeed and no walk or run clips in either tree, so the body has no locomotion at all. ORIGINAL CLIENT VERIFIED, confirmed missing from the inspected sources.
- **Whole mesh rotates:** the engine allows it, because the Twilla is an ordinary pawn whose yaw turns both halves. It must not rotate (Lomiada § 2.8; NM-D29). STRONGLY INFERRED from `re/twilla-top-tree.md` and `re/twilla-upper-half.md` step 3.
- **Separate part rotates:**
  - The top mesh rides the `TopSocket` skeletal mesh socket (#192, bone `SOCKET`, offset 0,0,-208.5), which a BodySocket (slot `Weapon`) names.
  - It has no SkelControl and no look-at node in either tree: ORIGINAL CLIENT VERIFIED (`re/twilla-upper-half.md` lines 89-91, S1). That it has no entity of its own is STRONGLY INFERRED (`re/twilla-upper-half.md` line 97).
  - Its facing is the pawn rotation plus the bottom pose, so it cannot turn on its own without a client patch. STRONGLY INFERRED (`re/twilla-upper-half.md`).
- **Aim:** the names `Aim` and `AimSocket` are sockets (projectile origin), not aim nodes (S5).

### 2.8 Template 81 (lineup 1566), Ancient Drone: hover

- **Rig:** `b_ROOT`, `b_L/R_engine`, `b_L/R_wing`, `b_L/R_headwing`. No legs, so hover. Strongly inferred from the bones and the name.
- **AnimTree:** `MOB_AncientDrone_AnimTree` [33] → `SGWAnim_MaskChooser` [130] → {Masked: BlendBySpeed [13], UnMasked: unnamed AnimNodeSequence [15]}.
- **BlendBySpeed [13]:** two children and no Constraints property (engine default 0, 180, 350, 900, per NM-T04 § 1.2).
  - Child1 → random [14] {`Idle1` 1.7 s, `Idle2_Idle` 2.3 s}.
  - Child2 → `run`. No walk child.
- **Hover idle clips:** `Idle1` 1.7 s, `Idle2_Idle` 2.3 s, plus the unwired `Idle2_begin` 0.333 s and `Idle2_End` 0.2 s. Confirmed original asset.
- **Locomotion clips:** `Walk` 0.033 s and `run` 0.033 s. Both are single-frame placeholders.
  - Moving therefore freezes the drone on one pose, with no bob or banking. This matches Lomiada's "stiff" report.
  - Known limitation. ORIGINAL CLIENT VERIFIED (lengths); the link to the report is STRONGLY INFERRED.
- **Other clips:** Spawn 1.167, mAttack1 2.133, RAttack1 2.167, Hit 0.2, Hit2 0.733, Death1 2.467, Death2 3.433.
- **Body set:** `MOB_AncientDrone_BS` [35].
- **Whole mesh rotates:** yes. On the server, the yaw cap (`turn_rate.rs`) gives at most about 0.19 rad per 100 ms row (CURRENT CIMMERIA IMPLEMENTATION); NM-T01 answers the client side (the filter extrapolates yaw from the previous row, with no clamp and no snap; [remote-yaw-filter.md](../re/remote-yaw-filter.md) Q1-Q4, ORIGINAL CLIENT VERIFIED), and the client does not apply `RotationRate` to a remote pawn (Q5, STRONGLY INFERRED). The choice between a server fix and a client patch was D-NM34 (answered 2026-12-05: server first; NM-T06a holds the pre-turn).

### 2.9 Templates 69 and 1396 (lineup 1565), Goa'uld drone (Malfunctioning Drone): hover

- **Rig:** `c_Root`, `c_L_Wing`, `c_R_Wing`. No leg bones. Hover is STRONGLY INFERRED; whether it is airborne or hovering is UNRESOLVED (no movement-physics evidence read).
- **AnimTree:** `MOB_GoauldDrone_AnimTree` [43] → MaskChooser [131] → {Masked: BlendBySpeed [17], UnMasked: Playback [132]}.
- **BlendBySpeed [17]:** Constraints [0, 30, 350, 900]. Children:
  - random [18] {`Idle1` ×2}
  - `run` 2.0 s
  - `Attack2` (wired as the third speed band, which looks like an authoring slip). The slip is RECONSTRUCTED; the wiring itself is ORIGINAL CLIENT VERIFIED.
- **Hover idle:** `Idle1`.
- **Body set:** export `MOB_Goauld_Drone` [45]. Whole mesh rotates: yes.

### 2.10 Templates 4, 145 and 1564, drone flyer (`BS_MOB_DroneFlyer` in `MOB_CA_DroneTank`): flyer

- **AnimTree:** `MOB_CA_DroneFlyer_AnimTree` [42] → MaskChooser [256] → {StandingBlendBySpeed [12], Playback [258]}.
- **StandingBlendBySpeed [12]:** Constraints [0, 30, 350, 900]. Idle → random [14] {`sIdle1` 2.0 ×2}; Running → `sRun` 2.0. No walk.
- **Hover idle:** `sIdle1` 2.0 s.
- **Body set:** `BS_MOB_DroneFlyer` [47]. Whole mesh rotates: yes.
- **Bindings:** 145 and 1564 are "same body as 4" (`bindings-mechanical.md` § 2.1).

### 2.11 Template 1563, drone tank (`BS_MOB_DroneTank`): walker (tracked)

- **Rig:** `LWheel01-04`, `RWheel01-04`, treads mesh, the `K_TreadSpeed` name, and claw arms. This is a tracked ground vehicle; the packet has no tracked class, so it is filed under walker. RECONSTRUCTED class choice.
- **AnimTree:** `MOB_CA_DroneTank_AnimTree` [43] → MaskChooser [257] → {StandingBlendBySpeed [13], Playback [259]}.
- **StandingBlendBySpeed [13]:** Constraints [0, 30, 300, 900]. Idle → `sIdle1` 2.8 s (×3); Walking → `sWalk` 2.833; Running → `sRun` 2.8.
- **Treads:** `K_TreadSpeed` is a material parameter name. What drives it is UNRESOLVED (not searched exhaustively).
- **Body set:** `BS_MOB_DroneTank` [48]. No combat binding. Whole mesh rotates: yes.

### 2.12 Template 70 (lineup 1569), BattleWalker: walker

- **Rig:** a two-legged `Bip01-*` chain. A mechanical walker.
- **AnimTree:** `MOB_BattleWalker_AnimTree` [53] → `PlaybackChooser` [21] → {StandingBlendBySpeed [20], Playback [240]}.
- **StandingBlendBySpeed [20]:** Constraints [0, 30, 300, 900], BlendUpTime 0.3, BlendDownTime 0.2. Idle → random [22] {Idle1 1.033, Idle2 2.833, Idle3 2.833, Idle4 5.367, Idle5 4.467}; Walking → `sWalk` 1.267; Running → `sRun` 0.8.
- **Turret clips:** `sRtoT` 3.1 s and `sTtoR` 3.6 s (run-to-turret and back) exist but are not in the tree. They are not turn clips. Known limitation.
- **Body set:** `BS_MOB_BattleWalker` [55]. Whole mesh rotates: yes.

### 2.13 Template 78 (lineup 1567) and pet 350, Straegis Fighter: walker (bipedal mechanical)

- **Rig:** articulated `Bone_/Anchor_/Dum_` arm chains.
- **AnimTree:** `MOB_StraegisFighter_AnimTree` [59] → MaskChooser [1752] → {Masked: `SGWAnim_TransitionByPosture` [1754], UnMasked: Playback [1753]}.
- **TransitionByPosture [1754]:** Normal → StandingBlendBySpeed [25]; StandToCrouch → `sStandtoCrouch` 0.967; CrouchToStand → `sCrounchtoStand`.
- **StandingBlendBySpeed [25]:** Constraints [0, 30, 300, 900]. Idle → `SGWAnim_BlendByPosture` [1751] {Standing `sIdle` 2.5, Crouched `cIdle1` 1.7}; run → `sRunF` 2.0. No walk.
- **Body set:** `BS_MOB_StraegisFighter` [61]. Whole mesh rotates: yes.
- **Pet 350:** uses the same body (`bindings-organic.md` § 2.8).

### 2.14 Template 77 (lineup 1568), Straegis Beacon: stationary mechanical

- **Rig:** none of the limb-bone names searched (legs, wings, engines, wheels) is present.
- **AnimTree:** `MOB_StraegidBeacon_AnimTree` [22] (sic) → MaskChooser `PlaybackChooser` [33] → {Masked: `Idle` [10] 2.5 s loop, UnMasked: Playback [34]}. No BlendBySpeed, so no locomotion.
- **Body set:** `BS_MOB_StraegisBeacon` [24].
- **Whole mesh rotates:** the engine allows it. Whether the original turned it is UNRESOLVED (see § 3).

### 2.15 Templates 79 and 1570, Straegis Titan: walker (multi-legged)

- **Rig:** `Leg01-07`, `LegControl01-07`.
- **AnimTree:** `MOB_StraegisTitan_Animtree` [30] → BlendBySpeed [12] {Idle → BlendList [13] → `sIdle1` 2.667, Walking → `sWalkF` 2.0, Running → `sRunF` 2.0}.
- **Body set:** `BS_MOB_StraegisTitan` [32] has no `AnimationTreeName` property (absent; `re/titan-restoration.md` NX-04 § 4). NM-T03a § 2 reads an absent property as the `Default__BodySet` value `SGWAnimTrees.AvatarAnimTree` (STRONGLY INFERRED), which would give the Titan the Avatar tree; `re/titan-restoration.md` assumes none. UNRESOLVED (C15: not searched exhaustively); the lab read of BodySet `+0x74` (`re/titan-restoration.md` U2) decides.
- **Name:** `AimBone` is a name only (S5).
- **Whole mesh rotates:** yes.

### 2.16 Pointer rows

| Body | Body class | Row |
|---|---|---|
| 1562 `MOB_AN_Android` (`BS_AN_Android` [2], `AnimationTreeName` absent (default-tree conflict, § 2.15)) | biped humanoid rig | no tree, no template; only its idle import `HF_Animation.Relaxed` (S6). Turning as § 2 defaults; locomotion: none in the package. Known limitation |
| 72 and 1558 Horden (`BS_MOB_Horden` [1], `AnimationTreeName` absent (default-tree conflict, § 2.15)) | n/a | removed under D-NM12/D-NM9 (`bindings-organic.md` § 2.8). No row. CURRENT CIMMERIA IMPLEMENTATION |
| Lineups 1554-1561, 1565-1570 | as their template | same body set as the template rows above |
| Pets 351-353 (`BS_JaffaMale`, `BS_GoauldMale`), children 140-141 (`NPC_Child_BS`) | humanoid | covered by NM-T03a `turning-humanoid.md`, not here |

## 3 Rotation rule per body class (input to NM-T06 and NM-D29)

| Body class | Bodies | Rule | Evidence |
|---|---|---|---|
| quadruped | ScavDog 76, Rhinolion 75, AMBRat 74, Lenny 73, Lenny baby 1557 | rotate whole pawn; the server cap of 20000 units/s (`turn_rate.rs`) is the only turn rate the client sees | No turn node, clip, aim or controller: ORIGINAL CLIENT VERIFIED, confirmed missing from the inspected sources. `Default__Pawn` 20000 exists (ORIGINAL CLIENT VERIFIED) but the client does not apply it to a remote pawn (T01 Q5, STRONGLY INFERRED); the yaw is drawn by `SGWAvatarFilter` (T01). The server cap is CURRENT CIMMERIA IMPLEMENTATION |
| biped creature | Carnosaur 71 | rotate whole pawn; the server cap of 20000 units/s (`turn_rate.rs`) is the only turn rate the client sees | as quadruped |
| walker | BattleWalker 70, Fighter 78, Titan 79/1570, drone tank 1563 | rotate whole pawn; the server cap of 20000 units/s (`turn_rate.rs`) is the only turn rate the client sees | as quadruped. The Titan's runtime tree is UNRESOLVED (§ 2.15) |
| flyer | drone flyer 4/145/1564 | rotate whole pawn; the server cap of 20000 units/s (`turn_rate.rs`) is the only turn rate the client sees | as quadruped |
| hover | Ancient Drone 81, Goa'uld drone 69/1396 | rotate whole pawn; the server cap of 20000 units/s (`turn_rate.rs`) is the only turn rate the client sees | As quadruped. The Ancient Drone's `Walk` and `run` clips are 0.033 s placeholders (ORIGINAL CLIENT VERIFIED, Known limitation); that they cause the reported stiffness is STRONGLY INFERRED, and they play whenever the filter velocity exceeds the Run band (item 2). A turn cannot fix that; this is for NM-T06 and the owner |
| rooted | Twilla Tree 80/1561 (`MOB_TwillaTree.BS_MOB_TwillaTree`) | never rotate | The top half has no SkelControl or look-at node: ORIGINAL CLIENT VERIFIED (`re/twilla-upper-half.md` lines 89-91). It has no own entity, and its facing is the pawn yaw: STRONGLY INFERRED (`re/twilla-upper-half.md` line 97). So "rotate part only" is impossible without a client patch, and any server yaw change turns the whole tree. Lomiada § 2.8 asks for no turn. Matches D-NM35 and NM-D29's `ROOTED_BODY_SETS` |
| stationary (extra class) | Straegis Beacon 77/1568 | UNRESOLVED | No locomotion (ORIGINAL CLIENT VERIFIED), but nothing shows whether the original turned it. Do not add it to `ROOTED_BODY_SETS` without an owner call. A "never rotate" rule would be RECONSTRUCTED |

No body class gets "rotate part only": no body in the 15 packages has a part that can rotate independently (S1, confirmed missing from the inspected sources).

Server rule after NM-T06a: pre-turn hold over 35 degrees, then walk and finish the turn (RECONSTRUCTED, TEST ONLY / NOT TESTED LIVE). Rooted bodies (Twilla 80) never turn and are never held (NM-D29); the Beacon (77) is not covered (UNRESOLVED, D-NM60). Per-body rows: `turn_body_matrix.rs` (NM-T06b).

NM-D29 needs one row in `ROOTED_BODY_SETS`, the Twilla. This registry adds no others.

## 4 Open items

1. **U5 (answered in part by NM-T01):** the client extrapolates a remote pawn's yaw from the previous row, with no clamp and no snap ([remote-yaw-filter.md](../re/remote-yaw-filter.md) Q1-Q4); it does not apply `RotationRate` to a remote pawn (Q5, STRONGLY INFERRED). The native turn decision stays open in U5.
2. **Answered:** `SGWAvatarFilter::Output` writes `Actor.Velocity` every frame from the filter velocity ([movement-rotation-integration.md § 1.1](../re/movement-rotation-integration.md)), so BlendBySpeed sees the moving speed; this closes `docs/reverse-engineering/findings/horden-assets.md` H4 for the filter path (ORIGINAL CLIENT VERIFIED for Output; the Input side per [remote-yaw-filter.md](../re/remote-yaw-filter.md) Q2).
3. **Ancient Drone placeholder clips:** `Walk` and `run` are 0.033 s (§ 2.8). A real hover-move clip needs a client asset change, so it needs an owner decision. Known limitation.
4. **Goa'uld drone `Attack2` in the third speed band** (§ 2.9): at high speed it would play the attack clip. Not tested.
5. **BlendBySpeed Constraints:** Rhinolion [9] and Lenny [32] were not recorded in this pass. UNRESOLVED.
6. **Lenny baby** clip resolution against the shared Lenny tree (§ 2.6). UNRESOLVED.
7. **Beacon rotation rule** (§ 3). UNRESOLVED; owner call.
8. **D-NM34 (chosen: server first):** NM-T06a implements the pre-turn hold server-side (RECONSTRUCTED, TEST ONLY / NOT TESTED LIVE); a client patch stays open only if the NM-V07 rows in section 5 show stepping or sliding.

Every row is TEST ONLY / NOT TESTED LIVE.

## 5 NM-V07 acceptance rows (lab, not run by NM-T06b)

Per NM-B15 body (templates 34, 76, 71, 70, 4, 81; rows 1 to 5 only for these):

1. Pursuit start from behind: the body pivots in place, then runs forward, with no sideways or backward run.
2. Sharp corner: stop, pivot, go.
3. Target switch: one smooth reversal, no snap.
4. Attack preparation: no shot leaves before the body faces the target.
5. Leash: pivot, then walk home forward.
6. Twilla Tree (80): never turns.

Any row that still shows stepping or sliding opens NM-T07 (a client patch proposal under D-NM29/OD-6).
