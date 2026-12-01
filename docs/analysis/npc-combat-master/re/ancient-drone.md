# Ancient Drone (template 81): hover, movement and turning (NM-D31)

Packet NM-D31 (`work-packets-ad4b.md`). Input: Lomiada's observation 2.7 and her § 15; NM-C02 and NM-C10 found that the Drone has no attack, hit or death route without client patch NM-K08. This record answers the six NM-D31 steps: clips, which nodes play them, hover, turning, weapon effects and sounds, and the acceptance rows NM-K08 and NM-D17 must add.

C17 stage reached: 1, Research complete. Nothing here was tested in the game: every in-game result is **Not tested**.

## Conventions

- **Classes (C2 and C18).** Each claim carries a C2 class and a status label. A package read is C18 "Original client asset verified", which reaches ORIGINAL CLIENT VERIFIED / Original asset verified. Seeds and server code are CURRENT CIMMERIA IMPLEMENTATION. Anything drawn from developer intent, recollection or naming is held at STRONGLY INFERRED or below, as the brief requires; no such claim here is labelled higher.
- **Export numbers** are 0-based, as `tools/upk_parser.py` prints them and as [bindings-mechanical.md](../registry/bindings-mechanical.md) uses them. Add 1 for a K01 `edits.json` entry.
- **Package.** `MOB_AncientDrone.upk`, 1607745 bytes, SHA-256 `4ACE842B47F8E7106B4A9BC9A07714A5F603487EA4F2F75846BE5681BDB92EDB`. Byte-identical in the QA, launcher and Editor-download trees ([turning-creatures.md § 1.1](../registry/turning-creatures.md#11-package-identity-across-the-three-trees)). This pass read a scratch copy of the QA file; the client trees were not written.
- **Templates.** 81 (`Ancient Drone`, body `MOB_AncientDrone.MOB_AncientDrone_BS`, component `MOB_AncientDrone_BC`, ability set 374, event set 570) and lineup 1566 (same body). Seed: `db/resources/Entities/Seed/entity_templates.sql` line 182 (CURRENT CIMMERIA IMPLEMENTATION).

## 1 AnimTree, AnimSet and clips (step 1)

### 1.1 The tree

All rows: ORIGINAL CLIENT VERIFIED, Original asset verified (export properties read this pass), unless marked.

| Export | Class | Name | What it holds |
|---|---|---|---|
| 33 | AnimTree | `MOB_AncientDrone_AnimTree` | one child: the MaskChooser [130]; preview mesh [131] |
| 130 | SGWAnim_MaskChooser | (no `NodeName`) | Masked → [13] weight 1; UnMasked → [15] weight 0 ([upk-patcher-capability-audit.md](upk-patcher-capability-audit.md) line 149) |
| 13 | AnimNodeBlendBySpeed | (no `NodeName`) | two children; no `Constraints` property, so the engine default (0, 180, 350, 900) applies (NM-T04 § 1.2) |
| 14 | AnimNodeRandom | | children [16] `Idle1` and [17] `Idle2_Idle` |
| 15 | AnimNodeSequence | (no `AnimSeqName`, no `NodeName`) | the UnMasked child; plays nothing |
| 16 | AnimNodeSequence | `Idle1` | |
| 17 | AnimNodeSequence | `Idle2_Idle` | saved with `bPlaying` True |
| 18 | AnimNodeSequence | `run` | |
| 32 | AnimSet | `AncientDrone_Anim` | 13 sequences; `bAnimRotationOnly` False; `PreviewSkelMeshName` `MOB_AN_Android.AN_Android` (an authoring leftover) |
| 35 | BodySet | `MOB_AncientDrone_BS` | `AnimationTreeName` `MOB_AncientDrone.MOB_AncientDrone_AnimTree`; no `CachedNodeNames` (no `Playback`) |

BlendBySpeed child order (child 0 = random [14], child 1 = `run` [18]) is taken from [turning-creatures.md § 2.8](../registry/turning-creatures.md#28-template-81-lineup-1566-ancient-drone-hover); re-decoded in this pass from the `Children` bytes of exports 13 and 14 (object refs 15 and 19 for [13]; 17 and 18 for [14]; refs are 1-based). ORIGINAL CLIENT VERIFIED, Original asset verified.

The package has no `SGWAnim_SequenceListPlayer` (so no `Playback`), no `PlaybackChooser`, no SkelControl, no AimOffset and no Kismet export (§ 7 S1). ORIGINAL CLIENT VERIFIED, confirmed missing from the inspected sources.

### 1.2 The 13 clips

All in AnimSet `AncientDrone_Anim` [32]. Lengths and frame counts read from each `AnimSequence` export. ORIGINAL CLIENT VERIFIED, Original asset verified.

| Export | Clip | Length (s) | Frames | Step-1 role | Played without a patch |
|---|---|---|---|---|---|
| 29 | `Idle1` | 1.700 | 51 | idle hover | yes, via [14] → [16] |
| 24 | `Idle2_Idle` | 2.300 | 69 | idle hover (second variant) | yes, via [14] → [17] |
| 19 | `Idle2_begin` | 0.333 | 10 | idle transition in | no |
| 20 | `Idle2_End` | 0.200 | 6 | idle transition out | no |
| 30 | `Walk` | 0.0333 | 1 | move (placeholder); `MovementCycleDistance` 200 | no (no node names it) |
| 31 | `run` | 0.0333 | 1 | move (placeholder); `MovementCycleDistance` 650 | yes, via [13] child 1 → [18] |
| 22 | `mAttack1` | 2.133 | 64 | melee attack | no |
| 23 | `RAttack1` | 2.167 | 65 | ranged attack | no |
| 28 | `Hit` | 0.200 | 6 | hit | no |
| 25 | `Hit2` | 0.733 | 22 | hit (long) | no |
| 26 | `Death1` | 2.467 | 74 | death | no |
| 27 | `Death2` | 3.433 | 103 | death (long) | no |
| 21 | `Spawn` | 1.167 | 35 | spawn-in | no |

Step-1 names with no clip: **bob** (no separate clip; any bob is inside the idle clips, § 3), **turn** (none), **hover-move** (only the two 1-frame placeholders). ORIGINAL CLIENT VERIFIED, confirmed missing from the inspected sources.

The "role" column comes from the clip names. STRONGLY INFERRED.

## 2 What plays stock and what needs NM-K08 (step 2)

### 2.1 Stock path

`AnimTree` [33] → MaskChooser [130] Masked (weight 1) → BlendBySpeed [13]:

- below the first speed band: AnimNodeRandom [14] picks `Idle1` or `Idle2_Idle`;
- above it: `run` [18], a single frame.

`SGWAvatarFilter::Output` writes `Actor.Velocity` every frame, and the BlendBySpeed native (vfunc_96 at `0x00684c90`) reads it ([movement-rotation-integration.md § 1.1](movement-rotation-integration.md#11-velocity-comes-through-the-filter-output-and-input-original-client-verified)), so a moving drone reaches child 1. ORIGINAL CLIENT VERIFIED (static) for the path; in game: Not tested.

So the stock client can show: the two idle hovers and one frozen moving pose. Nothing else. ORIGINAL CLIENT VERIFIED, Original asset verified.

### 2.2 What cannot play without a patch

| Clip(s) | Why not | Patch owner | Class |
|---|---|---|---|
| `mAttack1`, `RAttack1` | no sequence-list player; `SeqAct_PlayOneShot` defaults to `SequencePlayerNode=Playback` with `bSearchAnimTree` False ([creature-oneshot-activation.md](../../../reverse-engineering/findings/creature-oneshot-activation.md)), and the body caches no `Playback` | NM-K08 (D-NM27) | ORIGINAL CLIENT VERIFIED (absence); the fix shape RECONSTRUCTED |
| `Hit`, `Hit2` | same; no node names either; which one a hit should play is undecoded ([hit-sequence-names.md](hit-sequence-names.md)) | NM-K08 | ORIGINAL CLIENT VERIFIED (absence); choice UNRESOLVED |
| `Death1`, `Death2` | death plays on `Playback` under `PlaybackChooser`; the drone has neither, and its clips are not named `sDeath1`/`sDeath2` ([death-presentation.md § 6](death-presentation.md#6-ancient-drone-81)) | NM-K08 with the NM-C10 fix shape | ORIGINAL CLIENT VERIFIED (absence); fix RECONSTRUCTED |
| `Spawn`, `Idle2_begin`, `Idle2_End` | no node plays them ([mechanical-unfold.md](mechanical-unfold.md) line 70) | none assigned | ORIGINAL CLIENT VERIFIED (absence) |
| `Walk` | no node names it; BlendBySpeed has no walk child | none assigned | ORIGINAL CLIENT VERIFIED |

Two traps for the patch. First, the MaskChooser [130] has no `NodeName`, so the `PlayOneShot` default mask list `(MaskChooser, TorsoBlender)` cannot find it by name; STRONGLY INFERRED (the native name lookup was not read this pass). Second, the UnMasked child [15] plays no sequence, so a patch that flips the mask without filling [15] blanks the drone. STRONGLY INFERRED from the asset; Not tested.

## 3 Procedural hover (step 3)

- **No skel control.** No `SkelControl*`, `AimOffset`, look-at or bob node in the package (S1). ORIGINAL CLIENT VERIFIED, confirmed missing from the inspected sources.
- **No bob clip.** The idle hover is whatever motion the artist baked into `Idle1` (1.7 s) and `Idle2_Idle` (2.3 s); the random node alternates them. That the bob lives in those clips is STRONGLY INFERRED (the bone tracks were not decoded).
- **What drives it.** Only the BlendBySpeed band: at rest the idle clips loop; moving, the 1-frame `run` freezes the drone in one pose with no bob or bank. This matches Lomiada's "stiff" report ([turning-creatures.md § 2.8](../registry/turning-creatures.md#28-template-81-lineup-1566-ancient-drone-hover)). Clip lengths ORIGINAL CLIENT VERIFIED; the link to the report STRONGLY INFERRED.
- **Physics.** Physics asset `AncientDrone_Mesh_Physics` [42]: 22 bodies, 21 constraints, used for ragdoll and hit bodies. Nothing in the package sets a flying physics mode or a hover height. UNRESOLVED ([body-dimensions.md](body-dimensions.md) line 249 has the flight tag UNRESOLVED too). Next source: the script or native code that sets `PHYS_Flying` for a creature, or a capture of the original spawn Z.
- **Server.** The debug-area spawn row is `spawnlist` id 14349, world 1300, y -2.16 (`db/resources/Worlds/Seed/spawnlist_debug_area_roster.sql` line 21); `move_speed` is NULL in the template. CURRENT CIMMERIA IMPLEMENTATION. The server adds no hover offset. A moving NPC's Y is clamped to the navmesh floor on every step (`npc_movement.rs:242`, `grounded_y` in `npc_ground.rs:45`), with no flying-body exemption, so a moving drone drops to floor height; a drone at rest keeps its spawn Z. CURRENT CIMMERIA IMPLEMENTATION; not tested live.

## 4 How it should turn (step 4)

- **Whole body.** The rig has head and gun bones (§ 4.1), but no controller turns them on its own (S1). The only way the drone can face a target is the pawn yaw, so it turns as a whole. ORIGINAL CLIENT VERIFIED (no controller); "whole body" is the only option the assets allow. This agrees with the hover row in [turning-creatures.md § 3](../registry/turning-creatures.md#3-rotation-rule-per-body-class-input-to-nm-t06-and-nm-d29).
- **RotationRate.** No drone-specific value exists in the package (S2). `Default__Pawn` has 20000 units/s (about 109.86 deg/s), and no SGWGame.u override was found (S4, not searched exhaustively). ORIGINAL CLIENT VERIFIED for the default.
- **Remote pawns.** The client extrapolates a remote pawn's yaw from the previous row, with no clamp and no snap ([remote-yaw-filter.md](remote-yaw-filter.md) Q1-Q4, ORIGINAL CLIENT VERIFIED), and does not apply `RotationRate` to it ([remote-yaw-filter.md Q5](remote-yaw-filter.md#q5-u5-does-a-remote-pawns-yaw-also-go-through-rotationrate), STRONGLY INFERRED). So the turn rate a player sees is the server's.
- **Server.** `NPC_TURN_RATE_UNITS_PER_SEC = 20000.0` (`turn_rate.rs`) caps yaw at about 0.19 rad per 100 ms row. CURRENT CIMMERIA IMPLEMENTATION. Whether the stepped turn is fixed server-side or by client patch is D-NM34, an open owner decision.
- **Turn clip.** None (§ 1.2). A turn in place shows the idle hover rotating, which is the best the stock assets can do. STRONGLY INFERRED; Not tested.

### 4.1 Bones (from the physics bodies)

22 physics bodies: `b_ROOT`, `b_hips`, `b_Spine`, `b_head`, `b_horn`, `b_headCap`, `b_L_headwing`, `b_R_headwing`, `b_L_engine`, `b_R_engine`, `b_L_wing`, `b_R_wing`, `b_Shoulders`, `b_Guns`, `b_T_laser1`, `b_T_laser2`, `b_L_laser1`-`3`, `b_R_laser1`-`3`. Constraints: `b_Guns` hangs from `b_hips`; laser chains T1 → T2, L1 → L2 → L3 and R1 → R2 → R3 hang from `b_Guns`; `b_head` hangs from `b_Spine`. ORIGINAL CLIENT VERIFIED, Original asset verified.

This corrects the rig line in [turning-creatures.md § 2.8](../registry/turning-creatures.md#28-template-81-lineup-1566-ancient-drone-hover), which lists only the limb names its search used. The bone list there is incomplete, not wrong. The mesh may have bones without physics bodies; the full skeleton was not decoded (open item 3).

`b_Guns` and `b_head` are where a turret or head turn would go, if a patch added a `SkelControlLookAt` or similar. That is new authoring: RECONSTRUCTED, and a client asset change.

## 5 Weapon effects and sounds (step 5)

### 5.1 In the package

- `MOB_AncientDrone_BC` [34]: `BodySockets`, `BodyParticles`, `BodySounds` and `KismetData` are all empty arrays (count 0). ORIGINAL CLIENT VERIFIED, Original asset verified.
- One socket: `Loot` on bone `Origin`, offset (29.06, 0, 1.25) [132]. No muzzle socket on any laser bone. ORIGINAL CLIENT VERIFIED.
- No `ParticleSystem`, `SoundCue` or Kismet export. ORIGINAL CLIENT VERIFIED, confirmed missing from the inspected sources.
- Materials: `AGN-Drone_MI` [37] and `AGN-Drone_2_MI` [36], eight textures [133]-[140]. No emissive or "firing" parameter by name. ORIGINAL CLIENT VERIFIED (names); their use for a firing flash is not searched.

### 5.2 Sounds

No FMOD event path names the Ancient Drone, and the sound ini has only two mob projects ([sound-inventory.md](sound-inventory.md) line 102, Missing-asset row M7). ORIGINAL CLIENT VERIFIED, Known limitation.

### 5.3 What the server sends today

CURRENT CIMMERIA IMPLEMENTATION (seeds; Project Giza reconstruction, not the original data):

| Ability | Name | Effect | Event set | Sequences (Kismet) | Sound NVP |
|---|---|---|---|---|---|
| 1209 | `Drone Melee AA` | 1378 | 300 `Generic melee weapon source` | 2959 `KIS-abilities_human.KIS-SA_Effect_Source`, 346 `KIS-abilities_human.KIS-SA_Melee_Source` | 2959 `sfx1` `abil_hum/statecast/interupt` |
| 1216 | `Drone Ranged AA` | 1381 | 15 `Generic burst weapon use (channelable)` | 15 `KIS-SA_Burst_Source`, 2606/2607/2616 `KIS-SA_Channel_Source`, 2608 `KIS-SA_Charge_Source`, 2963 `KIS-SA_Effect_Source` | 2963 `sfx1` `abil_hum/statecast/interupt` |

Template event set 570 is `Players default event set`. These are generic human-ability Kismet sequences. Whether any of them draws a beam or plays a sound on a body with no sockets and no Kismet is Not tested; the drone has no muzzle socket for a burst source to attach to. STRONGLY INFERRED that the burst source finds no anchor.

So the drone's weapon has no effect or sound of its own in `MOB_AncientDrone.upk` and no sound in the FMOD inventory (S9). The effect and beam names the weapon uses in other client packages are UNRESOLVED: S8 was not run. Any laser beam is new authoring (RECONSTRUCTED).

## 6 Rows NM-K08 and NM-D17 must add (step 6)

For the orchestrator. `work-packets-ad4c.md` line 170 asks K08 and D17 to add these. Each row is an acceptance line; the class is that of the claim the row tests.

### 6.1 NM-K08 (client patch, [work-packets-k2.md](../work-packets-k2.md#nm-k08-ancient-drone-81-animation-activation-d-nm10))

| # | Row to add | Why | Class |
|---|---|---|---|
| K08-A1 | After the patch, the drone at rest still plays `Idle1`/`Idle2_Idle` through [13] → [14]; the added nodes keep MaskChooser [130] Masked → BlendBySpeed [13] as the base | the patch must not lose the only working hover | ORIGINAL CLIENT VERIFIED (current wiring) |
| K08-A2 | The UnMasked child [15] either stays unreached or gets a sequence; a mask flip never blanks the drone | [15] plays nothing | STRONGLY INFERRED |
| K08-A3 | The new `Playback` (`SGWAnim_SequenceListPlayer`) and `PlaybackChooser` are named so `SeqAct_PlayOneShot` and the death path find them; the MaskChooser gets a `NodeName` or the patch states how the mask is found | unnamed [130]; `bSearchAnimTree` False | STRONGLY INFERRED |
| K08-A4 | The patched export names `mAttack1` and `RAttack1` exactly (no rename); the README says which server sequence plays which | attack clip names | ORIGINAL CLIENT VERIFIED |
| K08-A5 | Hit row names `Hit` (0.2 s) or `Hit2` (0.733 s) and records the choice as an owner call | which hit is undecoded | UNRESOLVED |
| K08-A6 | Death: `Death1`/`Death2` aliased or renamed to what the death path asks for (`sDeath1`/`sDeath2`, NM-C10) | name mismatch | ORIGINAL CLIENT VERIFIED (names); alias RECONSTRUCTED |
| K08-A7 | `Spawn`, `Idle2_begin`, `Idle2_End`: listed as wired or as a stated non-goal | three unreachable clips | ORIGINAL CLIENT VERIFIED |
| K08-A8 | Locomotion: the README states that `Walk`/`run` stay 1-frame placeholders (Known limitation, owner call per turning-creatures open item 3) unless an asset is authored | moving drone freezes | ORIGINAL CLIENT VERIFIED |
| K08-A9 | No turn node, look-at or skel control is added unless the owner asks; turning stays whole-pawn under D-NM34 | § 4 | ORIGINAL CLIENT VERIFIED (absence) |
| K08-A10 | No sound is claimed (M7); no muzzle effect is claimed without a new socket on a `b_*_laser*` bone | § 5 | ORIGINAL CLIENT VERIFIED (absence) |
| K08-A11 | The stock-client view lists, row by row, what a player without the patch sees: idle hover, frozen move pose, whole-body turn, no attack, hit or death animation | K08-2 README | ORIGINAL CLIENT VERIFIED |

### 6.2 NM-D17 (server rows, [work-packets-gate2.md](../work-packets-gate2.md#nm-d17-ancient-drone-81))

| # | Row to add | Why | Class |
|---|---|---|---|
| D17-A1 | Hover idle: the server sends no animation for idle; the stock tree plays `Idle1`/`Idle2_Idle` itself. Probe: `TEST ONLY / NOT TESTED LIVE` drone at rest shows the idle hover | step 2 | STRONGLY INFERRED |
| D17-A2 | Locomotion: a moving drone shows the `run` frame; the row records it as Known limitation, not a server bug | step 3 | ORIGINAL CLIENT VERIFIED (asset) |
| D17-A3 | Turning: whole-pawn yaw at the server cap (20000 units/s); the row links D-NM34 and passes only on its decision | step 4 | CURRENT CIMMERIA IMPLEMENTATION |
| D17-A4 | Hover height: the spawn Z puts the drone off the ground at the height the original client showed it (no source gives that height; UNRESOLVED), or the row is UNRESOLVED; the row also records that the movement tick clamps a moving NPC's Y to the navmesh floor, so a hover height survives only while the drone stands still | § 3 | UNRESOLVED |
| D17-A5 | Attack, hit and death rows stay `client-patch` until K08 lands; without K08 the server rows play nothing | step 2 | ORIGINAL CLIENT VERIFIED (absence) |
| D17-A6 | Sound: none (M7); effects: the generic event sets 300 and 15 are recorded as Not tested on this body | step 5 | Known limitation / Not tested |

## 7 Search log (C15)

| # | Tree | Terms | Tool | Result | C15 class |
|---|---|---|---|---|---|
| S1 | QA copy of `MOB_AncientDrone.upk` (scratch) | every export class; looking for `SkelControl`, `AimOffset`, `LookAt`, `SequenceListPlayer`, `ParticleSystem`, `SoundCue`, Kismet | `tools/upk_parser.py` classes via a scratch script, `python -I` | none present; 141 exports listed | confirmed missing from the inspected sources |
| S2 | same | `RotationRate`, `Turn`, `Hover`, `Bob`, `Yaw` in names | same | none | confirmed missing from the inspected sources |
| S3 | same | `AnimSequence` length and frames | same | 13 clips, § 1.2 | confirmed original asset |
| S4 | SGWGame.u (per T03b S4) | `RotationRate` override for the drone | T03b | none found | not searched exhaustively |
| S5 | same package | `BodyComponent` arrays, sockets | same | all empty; one `Loot` socket | confirmed original asset |
| S6 | QA, launcher, Editor-download | package hash | T03b § 1.1 | byte-identical | confirmed original asset |
| S7 | Cimmeria `db/resources` | `Ancient`, `AncientDrone`, abilities 1209/1216, event sets 15/300/570 | Grep | § 5.3 rows | CURRENT CIMMERIA IMPLEMENTATION (not a client search) |
| S8 | other client packages (KIS-abilities, particle packages) | `Drone`, `Laser` effect names | not run | | not searched |
| S9 | client sound ini and FMOD projects | drone event path | NM-C09 ([sound-inventory.md](sound-inventory.md)) | none | confirmed missing from the inspected sources |

## 8 Open items

1. Hover height and physics mode: UNRESOLVED (§ 3). Needs the creature physics-mode native or an original spawn capture.
2. Which of `Hit` and `Hit2` the original played: UNRESOLVED; owner call in K08-A5.
3. The full skeleton (bones without physics bodies) was not decoded; read `AncientDrone_Mesh` [131] `RefSkeleton` if a turret patch is ever scoped.
4. The idle clips' bone tracks were not decoded, so the "bob is baked in" claim stays STRONGLY INFERRED.
5. Effect packages were not searched for a drone laser (S8). Step 5 effect names stay UNRESOLVED until it runs.
6. The MaskChooser lookup-by-name rule needs the native read before K08 relies on it (K08-A3).
7. D-NM34 (turning fix side) stays an open owner decision.

## Sources

- [turning-creatures.md](../registry/turning-creatures.md) (NM-T03b) § 1.1, § 2.8, § 3, open items 2-3 and 8.
- [bindings-mechanical.md](../registry/bindings-mechanical.md) § 2.6 and § 3 row 1.
- [hit-sequence-names.md](hit-sequence-names.md) (NM-C05), [death-presentation.md](death-presentation.md) (NM-C10) § 6 and § 8, [mechanical-unfold.md](mechanical-unfold.md), [sound-inventory.md](sound-inventory.md) (NM-C09), [upk-patcher-capability-audit.md](upk-patcher-capability-audit.md), [body-dimensions.md](body-dimensions.md), [remote-yaw-filter.md](remote-yaw-filter.md) (NM-T01), [movement-rotation-integration.md](movement-rotation-integration.md).
- [creature-oneshot-activation.md](../../../reverse-engineering/findings/creature-oneshot-activation.md) (NY-54c).
- Seeds: `db/resources/Entities/Seed/entity_templates.sql`, `db/resources/Abilities/Seed/ability_sets_npc_v2.sql`, `abilities.sql`, `db/resources/Events/Seed/event_sets.sql`, `event_sets_sequences.sql`, `sequences.sql`, `sequences_nvp.sql`.
