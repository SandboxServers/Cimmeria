# Hover and flight per body (NM-D41)

> **Type:** reference (RE record). **Packet:** NM-D41, decision D-NM50 ([addendum-5-disposition.md](../addendum-5-disposition.md) line 36). **Last updated:** 2026-12-05. **Feeds:** NM-D42 ([work-packets-add5b.md](../work-packets-add5b.md)). **Client:** QA4046, tree `SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` (read-only; nothing copied into git). **Result:** research only. Not tested in the game.

There is no universal hover offset. This record answers, for each of the four bodies named by D-NM50, where its height above the ground comes from: the animation, the mesh origin, or server vertical movement. It then names the smallest mechanism that keeps it looking right. The four bodies are kept apart, as [addendum-5-disposition.md](../addendum-5-disposition.md) line 104 requires: no hover, clip or binding assumption is shared between them.

## Summary

| Body | Templates | Where the height comes from | Smallest mechanism | Label |
|---|---|---|---|---|
| Ancient Drone | 81, 1566 | Modelled into the mesh and skeleton: the root bone `b_ROOT` sits 2.70 m above the `Origin` bone | **none** | ORIGINAL CLIENT VERIFIED (asset); the on-screen result STRONGLY INFERRED |
| BattleWalker | 70, 1569 | Not a hover body: feet on the mesh origin (mesh bottom at -0.02 m) | **none** (stays grounded) | ORIGINAL CLIENT VERIFIED (asset); the on-screen result STRONGLY INFERRED |
| Prisoner retrieval unit (drone flyer) | 4, 145 (and the lineup copy 1564) | Modelled into the mesh and skeleton: bone `Main` sits 2.44 m above `Origin` | **none** | ORIGINAL CLIENT VERIFIED (asset); the on-screen result STRONGLY INFERRED |
| Goa'uld (Malfunctioning) Drone | 69, 1396 (and the lineup copy 1565) | Modelled into the mesh and skeleton: the root bone `c_Root` sits 2.49-2.62 m above `Origin` | **none** | ORIGINAL CLIENT VERIFIED (asset); the on-screen result STRONGLY INFERRED |

None of the four needs a seed `y` (vertical) offset or server altitude. Adding either would lift the three flying bodies twice: once by the asset and once by the server. Each flying body's death clip lowers its root bone to between 0.23 m and 0.44 m above `Origin`, so the wreck comes to rest on the floor with no server vertical movement. For the Ancient Drone this holds only after NM-K08: the stock client plays no attack, hit, death or spawn clip for body 81 ([ancient-drone.md](ancient-drone.md) § 2.2, [death-presentation.md](death-presentation.md) § 4), so without the patch the corpse's on-screen height is UNRESOLVED.

The key reading, for all four bodies, is the same:

- Track 0 of every clip is the `Origin` bone, held at (0, 0, 0).
- The next bone down (`b_ROOT`, `Main`, `Bip01` or `c_Root`) carries the height.
- For the three flying bodies, the skeletal mesh's bounding box starts 1.73 m to 2.03 m above the mesh origin.

STRONGLY INFERRED: no per-body offset is added between the wire position and the mesh. This rests on three things and one open premise:

- The client renders the wire Y it is sent as is ([npc-ground-audit.md](../../npc-ai-restoration/evidence/npc-ground-audit.md) § B).
- No body set, mesh or `Default__SGWGamePawn` carries a `Translation` or `PrePivot` tag ([body-dimensions.md](body-dimensions.md) § 2, and search S4 below).
- Ground bodies such as the ScavDog have a mesh bottom at about 0 ([body-dimensions.md](body-dimensions.md) § 1).
- The client's own physics does not move the actor vertically (UNRESOLVED; audit § B).

So whatever places a ground creature on the floor places these bodies' modelled altitude above it.

## Conventions

- 100 UU = 1 m. Export numbers are **1-based** here. [ancient-drone.md](ancient-drone.md) prints 0-based numbers (its export 22 `mAttack1` is export 23 here).
- **Bounds** are the `FBoxSphereBounds` read straight after the tagged properties of the `SkeletalMesh`. Bottom = origin z minus half-extent z; top = origin z plus half-extent z. Every record checks itself: sphere radius = |extent|, recomputed for all six meshes read.
- **Bone heights** come from the clip's compressed translation keys. Every clip read uses `TranslationCompressionFormat` default (no tag, so `ACF_None`, raw float triples) and `RotationCompressionFormat` = 1. `CompressedTrackOffsets` holds four ints per track (translation offset, translation key count, rotation offset, rotation key count). The tracks follow the owning `AnimSet`'s `TrackBoneNames` order.
- **Bone heights are relative to `Origin`,** in the bone's parent space. Because `Origin` is identity in every clip, the second bone's z is its height above the mesh origin. A third bone's z (the PRU `Body`) is relative to its parent, and is added.
- The reader was a scratch script built on `tools/upk_parser.py` (`python -I`, kept outside the repo). It read the packages in place and wrote nothing to the client tree.

| Package | Bytes | SHA-256 (first 12) | Matches |
|---|---|---|---|
| `Packages\Character\MOB_AncientDrone.upk` | 1607745 | `4ACE842B47F8` | [turning-creatures.md](../registry/turning-creatures.md) § 1.1 |
| `Packages\Character\MOB_BattleWalker.upk` | 1341766 | `D5D5F1A8EB93` | same |
| `Packages\Character\MOB_CA_DroneTank.upk` | 1741123 | `C3EC8FF74A19` | same |
| `Packages\Character\MOB_Goauld_Drone.upk` | 658693 | `AB4694AEC94A` | same |

### What the server does today (CURRENT CIMMERIA IMPLEMENTATION, not tested)

- A moving NPC's vertical coordinate (wire Y) is clamped to the navmesh floor on every movement step (`grounded_y` call at `npc_movement.rs` lines 175 and 260; the function is at `npc_ground.rs` line 45). There is no exemption for flying bodies.
- An NPC at rest keeps its seed Y.
- Every NPC update goes out as `0x10` FullPos with the physics byte hard-coded to `0x01` ([npc-ground-audit.md](../../npc-ai-restoration/evidence/npc-ground-audit.md) § B; ORIGINAL CLIENT VERIFIED that the client stores that byte at `actor+0x58`, while the meaning of value 1 as `PHYS_Walking` is only plausible (audit § B, confidence L), and whether the client's physics ever moves a server-driven NPC vertically was not verified (UNRESOLVED)).
- No server code knows `PHYS_Flying`, a hover height or a fly flag ([nm-b13-hold-distance.md](../worknotes/nm-b13-hold-distance.md) line 53).

For these four bodies, that behaviour is already the right one. NM-D42 should **guard** it, not change it (see § NM-D42 hand-off).

### Seed heights

The `y` column is the vertical one. The rows below are CURRENT CIMMERIA IMPLEMENTATION.

| Spawn | Template | y | Source | Grounding |
|---|---|---|---|---|
| 14349 | 81 | -2.16 | `spawnlist_debug_area_roster.sql` line 21 | Header line 4: "y grounded from ihpet_crater_light.nav" |
| 14348 | 70 | 5.35 | same file, line 20 | same |
| 14347 | 69 | -8.61 | same file, line 19 | same |
| 14364 | 1396 | 4.13 | same file, line 27 | Added by NR-41a under the same header. That it was grounded the same way is STRONGLY INFERRED |
| 14026, 14029, 14024, 14025 | 1566, 1569, 1564, 1565 | 6.58 each | `spawnlist_debug_area_lineup.sql` lines 355, 361, 351, 353 | One shared lineup height. On floor (NM-D42, within 0.30 m; deltas 14024 -0.01, 14025 -0.01, 14026 -0.01, 14029 -0.10) |
| 13300-13303 | 4, 145, 81, 70 | 23.06 each | `spawnlist_debug_area_npcs.sql` lines 52-55 | File header (lines 8-12): y is the occluder terrain top, checked within 0.6 m of the navmesh; pinned at 23.06 +/- 0.3 by `live_db_debug_area_npcs.rs` lines 80-83. Not re-checked here |
| 14301 | 4 | -1.42 | `spawnlist_debug_area_reference.sql` line 18 | Grounded by NM-D42 (seed was 0.12, floor -1.424; NM-F04's "navmesh surface" height was wrong) |
| 10 | 4 | 66.744 | `spawnlist.sql` line 97 (Cellblock, `is_stationary` true) | Known offset, pinned by NM-D42: seed 66.744, floor 65.895 (+0.85). Stationary, so never grounded by the movement tick; EARLIEST LEGACY DATA; the LOS tests use this y. Grounding is follow-up NM-D42b (UNRESOLVED) |
| 90, 98, 106, 111, 114, 254, 259, 278 | 145 | 17.68-70.27 | `spawnlist.sql` lines 217-740 (Castle) | On floor for 90, 98, 111, 114, 254, 259, 278 (within 0.30 m); 106 grounded by NM-D42 (seed was 17.305, floor 17.677) |

No row carries a hover offset on purpose: no comment, column or template field asks for one, and `entity_templates.move_speed` is NULL for all eight templates. A row whose y turns out to sit above the floor would make a stationary flyer hover higher still. NM-D42 checked those rows against the navmesh (open item 2): only spawn 10 sits above its floor (+0.85 m), and it is pinned as a known offset, not grounded.

### Flight mode and archetype (C15)

- **Package names.** None of the four package name tables contains `bCanFly`, `PHYS_`, `Fly` (as a property), `Hover`, `Translation`, `PrePivot` or `Height`, apart from `DrawHeight`. A property whose name is not in a package's name table cannot be serialised in that package. So no body set, body component, mesh or physics asset in these packages sets a flight flag, a physics mode or a mesh offset. ORIGINAL CLIENT VERIFIED (C15: confirmed missing from the inspected sources).
- **`DrawHeight`.** STRONGLY INFERRED to be the AnimTree editor's node-layout field, because it occurs in every package that has an AnimTree. It is not used further here.
- **Script.** `PHYS_Flying` exists in the `SGWGame.u` names, with no link to these bodies ([body-dimensions.md](body-dimensions.md) line 248).
- **Collision height.** The pawn's collision height is not a per-body tag. The client computes it from the mesh bounds (height = half-extent z; [appearance-proxy-size.md](appearance-proxy-size.md); per-body values STRONGLY INFERRED). It is listed per body below for NM-D42, and is out of scope to change here.

## Clip name case: `MAttack1` or `mAttack1`

The source is the third-party research collection (C18: third-party research evidence; [intake-add5.md](../intake-add5.md) line 45), which says `MAttack1` up to build 60130 and `mAttack1` from 62429. Checked against the client in use:

- **Ancient Drone, QA4046.** `MOB_AncientDrone.upk` export 23 has `SequenceName` = **`mAttack1`** (lower-case m; 2.1333 s, 64 frames). There is no `MAttack1`. ORIGINAL CLIENT VERIFIED. This matches [ancient-drone.md](ancient-drone.md) § 1.2.
- **Build order.** Whether QA4046 comes after 62429 is STRONGLY INFERRED from the case alone. Builds 60130 and 62429 are not on this machine (C15: not searched).
- **Other trees.** The launcher and Editor-download trees hold byte-identical copies of this package ([turning-creatures.md](../registry/turning-creatures.md) § 1.1), so they say the same.
- **BattleWalker.** Its melee clip is **`MAttack`**: capital M and no digit (export 37, 1.1 s). ORIGINAL CLIENT VERIFIED. A server or presentation row must use the exact string per body. Name lookup in UE3 is not case-sensitive (STRONGLY INFERRED, engine behaviour, not checked in this binary), but the seeds should match the asset anyway.

## 1 Ancient Drone (templates 81 and 1566)

**Body.**

- Body set `MOB_AncientDrone_BS` [36], component `MOB_AncientDrone_BC` [35], mesh `AncientDrone_Mesh` [132], physics `AncientDrone_Mesh_Physics` [43].
- AnimSet `AncientDrone_Anim` [33], 27 tracks: `Origin`, `b_ROOT`, `b_hips`, `b_Guns`, ...
- Template 1566 uses the same body set and component (`entity_templates_debug_area_lineup.sql` line 447). It differs from 81 in name, faction (1, where 81 has 10), event set (NULL, where 81 has 570) and its stationary lineup spawn; ability set (374) and skin tint are the same. CURRENT CIMMERIA IMPLEMENTATION.

**Mesh bounds** (ORIGINAL CLIENT VERIFIED): origin (10.0, 27.8, 323.9) UU, half-extent (133.6, 78.1, 121.3), r 196.6.

- Bottom: **2.03 m**. Top: 4.45 m above the mesh origin.
- Collision cylinder from the formula: radius 0.67 m, half-height 1.21 m. STRONGLY INFERRED.

**Root-bone height per clip** (track 1, `b_ROOT`; `Origin` is 0 in every clip; ORIGINAL CLIENT VERIFIED):

| Clip (export) | Length | `b_ROOT` z min-max (UU) | Ends at | Reading |
|---|---|---|---|---|
| `Idle1` (30) | 1.70 s | 270.19-270.22 | 270.22 | Hovers at 2.70 m with essentially no bob |
| `Idle2_Idle` (25) | 2.30 s | 266.52-271.55 | 270.28 | Bob of about 5 UU |
| `Idle2_begin` / `Idle2_End` (20/21) | 0.33 / 0.20 s | 266.91-270.28 / 270.22 | 270.22 | Transitions |
| `Walk` (31), `run` (32) | 1 frame each | 273.75 / 283.67 | same | Placeholders. While moving, the body is held 0.04 m / 0.13 m higher and stops bobbing |
| `mAttack1` (23) | 2.13 s | **197.47**-270.22 | 270.22 | Swoops down 0.73 m and back |
| `RAttack1` (24) | 2.17 s | 267.10-297.66 | 270.22 | Rises 0.27 m |
| `Hit` (29), `Hit2` (26) | 0.20 / 0.73 s | 270.22-272.27 | 270.2 | Small jolt, mostly horizontal (y spread 13-18 UU) |
| `Death1` (27), `Death2` (28) | 2.47 / 3.43 s | 10.67-271.23 | **23.37** | Falls to 0.23 m: comes to rest on the floor |
| `Spawn` (22) | 1.17 s | 266.35-**340.15** | 270.22 | Starts 0.70 m above hover and settles |

**Where the hover comes from:** the mesh and the skeleton. Animation adds only bob and the attack, hit and death motion. ORIGINAL CLIENT VERIFIED for the asset. This resolves [ancient-drone.md](ancient-drone.md) open items 1 and 4, and the `81` hover row of [body-dimensions.md](body-dimensions.md) § B10(b), as "no separate hover height exists; it is built in".

**Mechanism: none.** The seed y stays at the floor, and the server keeps clamping a moving drone to the floor.

What each behaviour must show:

| Behaviour | What must show | Label |
|---|---|---|
| Turning | The whole pawn yaws about the actor origin. The mesh centre is 0.10 m / 0.28 m off-axis, so it swings slightly. There is no turn clip and no `SkelControl`. Turn rate: server cap `NPC_TURN_RATE_UNITS_PER_SEC` 20000; the stepped-turn fix is owner decision D-NM34 | STRONGLY INFERRED (asset ORIGINAL CLIENT VERIFIED, [ancient-drone.md](ancient-drone.md) § 1) |
| Pursuit | Wire Y follows the navmesh floor. The body keeps a constant 2.7 m hover above it, frozen in the 1-frame `run` pose (0.13 m higher, no bob). On slopes it follows the floor step by step; there is no altitude smoothing | asset ORIGINAL CLIENT VERIFIED; server CURRENT CIMMERIA IMPLEMENTATION, not tested |
| Attack | `mAttack1` dips 0.73 m and `RAttack1` rises 0.27 m, both by animation. The server sends no vertical movement during the attack. Only with NM-K08; the stock client plays no such clip ([ancient-drone.md](ancient-drone.md) § 2.2). | ORIGINAL CLIENT VERIFIED (asset) |
| Hit reaction | `Hit` or `Hit2`: a jolt of about 2 UU up and 13-18 UU sideways. No server movement. Only with NM-K08; the stock client plays no such clip ([ancient-drone.md](ancient-drone.md) § 2.2). | ORIGINAL CLIENT VERIFIED (asset) |
| Death | `Death1` or `Death2` drops `b_ROOT` to 0.23 m. The server must keep the corpse's Y at the floor where it died, and send no movement after death. Only with NM-K08; the stock client plays no such clip ([ancient-drone.md](ancient-drone.md) § 2.2). | asset ORIGINAL CLIENT VERIFIED; corpse handling STRONGLY INFERRED |
| Reset | Return path on the floor (clamped); the hover resumes through the idle clips with no server action | STRONGLY INFERRED |
| Respawn | Placed at the seed y (floor). `Spawn` (drop-in from 3.40 m) exists. No node in the AnimTree plays it, so the stock client does not ([ancient-drone.md](ancient-drone.md) § 2.2; ORIGINAL CLIENT VERIFIED, absence) | ORIGINAL CLIENT VERIFIED (absence, stock client); with NM-K08 UNRESOLVED |

Template 1566 is a stationary lineup row (`is_stationary` true), so pursuit and reset do not apply to it.

## 2 BattleWalker (templates 70 and 1569)

**Body.**

- Body set `BS_MOB_BattleWalker` [56], component `MOB_BattleWalker00` [55], mesh `BattleWalker_Mesh` [242], physics `BattleWalker_Mesh_Physics` [61].
- AnimSets `BattleWalker_Anim` [51] (clips 31-44), `BattleWalker_Generic_Anim` [52] (clips 45-46) and `BattleWalker_Turret_Anim` [53] (clips 47-50), each with 50 tracks: `Origin`, `Bip01`, `Bip01-Pelvis`, ...
- Template 1569 uses the same body (`entity_templates_debug_area_lineup.sql` line 456), with the same ability set (375) and colours as 70; it differs in faction (1, where 70 has 10), event set (NULL, where 70 has 570) and name. CURRENT CIMMERIA IMPLEMENTATION.

**Mesh bounds** (ORIGINAL CLIENT VERIFIED): origin (0.0, 101.0, 154.9) UU, half-extent (149.2, 293.8, 156.8), r 364.9.

- Bottom: **-0.02 m**. Top: 3.12 m. The feet are on the mesh origin.
- Collision cylinder from the formula: radius 1.47 m, half-height 1.57 m. STRONGLY INFERRED.

**`Bip01` height per clip** (track 1; ORIGINAL CLIENT VERIFIED):

| Clip (set, export) | Length | `Bip01` z (UU) | Reading |
|---|---|---|---|
| `Idle1`, `Idle4` (Anim, 31/34) | 1.03 / 5.37 s | 164.91 | Pelvis 1.65 m, still |
| `Idle2`, `Idle3`, `Idle5` (Anim, 32/33/35) | 2.83-4.47 s | 132.50-178.82 | Shifts weight; `Idle5` crouches to 1.33 m |
| `sWalk` (Anim, 44) | 1.27 s | 155.55-165.07 | Gait bob of 0.10 m |
| `sRun` (Anim, 40) | 0.80 s | 173.98-204.47 | Bounces up to 0.40 m |
| `MAttack` (Anim, 37) | 1.10 s | 124.48-210.84 | Stomp: rises 0.46 m, drops 0.40 m |
| `RAttack1`, `RAttack2`, `RAttack3` (Anim, 42/43/36) | 2.10-3.00 s | 133.51-165.47 | Braces down about 0.3 m |
| `cHit` (Anim, 38) | 0.83 s | 155.74-166.08 | Small flinch |
| `sDeath1` (Anim, 41) / `sDeath1Pose` (39) | 4.73 s / 1 frame | 66.50-194.21, ends **76.08** | Collapses to 0.76 m |
| `sRtoT` / `sTtoR` (Generic, 45/46) | 3.10 / 3.60 s | 123.38-178.69 | Robot to turret: settles at 1.23 m |
| `sRAttack1`, `sHit`, `sDeath1`, `sDeath1Pose` (Turret, 47-50) | | 123.38-130.56, death ends 125.77 | Turret-mode set |

**Where the height comes from:** a ground walker. Nothing hovers. ORIGINAL CLIENT VERIFIED (asset).

**Mechanism: none.** Keep the floor clamp.

The turret mode (`sRtoT`, `sTtoR` and the Turret set) is not wired into the AnimTree ([turning-creatures.md](../registry/turning-creatures.md) § 2.12). Its lower stance is an animation change, not a server altitude change.

| Behaviour | What must show | Label |
|---|---|---|
| Turning | The whole pawn yaws. The body is 5.9 m long (half-extent y 2.94 m), so the rear swings wide. No turn clip; the turret clips are not wired. Turn rate as for 81 (D-NM34) | STRONGLY INFERRED (asset ORIGINAL CLIENT VERIFIED) |
| Pursuit | `sWalk` or `sRun` through `StandingBlendBySpeed`; the feet stay on the floor (clamped wire Y). No foot IK was searched (C15: not searched), so the legs will not conform to slopes | asset ORIGINAL CLIENT VERIFIED; IK UNRESOLVED |
| Attack | `MAttack` (melee) or `RAttack1`-`RAttack3`. All vertical motion is in the clip | ORIGINAL CLIENT VERIFIED (asset) |
| Hit reaction | `cHit` | ORIGINAL CLIENT VERIFIED (asset) |
| Death | `sDeath1` collapses to 0.76 m and `sDeath1Pose` holds it. The corpse stays at the floor Y | asset ORIGINAL CLIENT VERIFIED; corpse handling STRONGLY INFERRED |
| Reset | Walks back on the floor | STRONGLY INFERRED |
| Respawn | At the seed y (floor). There is no spawn clip in the package | ORIGINAL CLIENT VERIFIED (no `Spawn` sequence) |

## 3 Prisoner retrieval unit, drone flyer (templates 4 and 145)

**Body.**

- Body set `BS_MOB_DroneFlyer` [48], component `MOB_DroneFlyer00` [45], mesh `CADRoneFlyer` [261], AnimSet `Flyer_Animset` [41] (clips 29-34), 23 tracks: `Origin`, `Main`, `Body`, `TurretBase`, `Turret`, `Barrel`, ...
- Templates 4, 145 and the lineup copy 1564 all use this body set (seed lines 10 and 346 of `entity_templates.sql`; line 441 of the lineup file). CURRENT CIMMERIA IMPLEMENTATION.
- The same package holds the drone **tank**: `BS_MOB_DroneTank` [49], `Tank_Animset` [42], clips 35-40. It is a different body and is not used by these templates.

**A shipped mismatch** (ORIGINAL CLIENT VERIFIED, object references): `BS_MOB_DroneFlyer.Physics` points at `CADroneTank_Physics_Physics` [79], whose `DefaultSkelMesh` is the tank's physics mesh [263]. The flyer's own `CADRoneFlyer_Physics` [78] is unused by the body set.

- Effect (STRONGLY INFERRED): ragdoll and hit bodies for the flyer are tank-shaped boxes near the floor, not around the hovering hull. No server change follows from it.
- Hit tests are client-side: the server's hit model is in [collision-radii.md](collision-radii.md).

**Mesh bounds** (ORIGINAL CLIENT VERIFIED): origin (0.0, 4.1, 258.3) UU, half-extent (80.0, 102.9, 84.9), r 155.5.

- Bottom: **1.73 m**. Top: 3.43 m.
- Collision cylinder from the formula: radius 0.51 m, half-height 0.85 m. STRONGLY INFERRED.

**Bone heights per clip.** `Main` (track 1) is **244.45** in every flyer clip, with one key. `Body` (track 2) is relative to `Main`. ORIGINAL CLIENT VERIFIED.

| Clip (export) | Length | `Body` z (UU, add 244.45) | Reading |
|---|---|---|---|
| `sIdle1` (33) | 2.00 s | 11.59-22.87 | Hull at 2.56-2.67 m, bob of 0.11 m |
| `sRun` (34) | 2.00 s | 7.54-24.46 | Bob of 0.17 m while moving |
| `sHit` (32) | 1.00 s | -82.74-27.92 | Knocked down 1.0 m, then recovers |
| `sDeath1` (30) / `sDeath1Pose` (29) | 2.17 s / 1 frame | ends **-209.46** | Hull at 0.35 m: comes to rest on the floor |
| `sDeath2` (31) | 1.07 s | ends -169.12 | Hull at 0.75 m |

**No attack clip.** `Flyer_Animset` has no attack sequence. `sFire` belongs to `Tank_Animset`. Already recorded in [pru-scavdog-attack-anims.md](../../../reverse-engineering/findings/pru-scavdog-attack-anims.md) lines 19-22; confirmed again here by the export outers.

**Where the hover comes from:** the mesh and the skeleton (`Main` at 2.44 m). ORIGINAL CLIENT VERIFIED (asset).

**Mechanism: none.**

| Behaviour | What must show | Label |
|---|---|---|
| Turning | The whole pawn yaws. No turn clip. Turn rate as for 81 (D-NM34) | STRONGLY INFERRED |
| Pursuit | Only where the spawn moves. Spawn 10 (Cellblock) is `is_stationary`. The Castle rows (145) and gallery row 13300 move. `sRun` bob; wire Y on the floor (clamped) | asset ORIGINAL CLIENT VERIFIED; server CURRENT CIMMERIA IMPLEMENTATION, not tested |
| Attack | No clip: the idle or run pose holds while the Energy Shock beam effect plays (ability 221 through ability set 2). No vertical change | ORIGINAL CLIENT VERIFIED (no clip); effect side per the finding above |
| Hit reaction | `sHit`: a visible 1 m drop and recovery, all by animation | ORIGINAL CLIENT VERIFIED (asset) |
| Death | `sDeath1` (or `sDeath2`): the hull falls to 0.35 m (0.75 m). The corpse stays at the floor Y | asset ORIGINAL CLIENT VERIFIED; corpse handling STRONGLY INFERRED |
| Reset | Return on the floor; the hover resumes through `sIdle1` | STRONGLY INFERRED |
| Respawn | At the seed y. No spawn clip in `Flyer_Animset`. The Castle rows respawn after 120 s | ORIGINAL CLIENT VERIFIED (no clip); timer CURRENT CIMMERIA IMPLEMENTATION |

## 4 Goa'uld Drone, "Malfunctioning Drone" (templates 69 and 1396, lineup copy 1565)

**Body.**

- Body set `MOB_Goauld_Drone` [46], component `MOB_Goauld_Drone00` [45], mesh `MOB_GoauldDrone00` [134], physics `MOB_GoauldDrone00_Physics` [57].
- AnimSets `Combat` [41] (clips 24-33), `Generic` [42] (34-37) and `Relaxed` [43] (38-40), each with 19 tracks: `Origin`, `c_Root`, `c_Neck1`, ...
- 69 is the peaceful row and 1396 the hostile variant ([aggro-presentation.md](../registry/aggro-presentation.md) line 32). Both use the same body (`entity_templates.sql` line 118; `entity_templates_debug_area_roster.sql` line 10). CURRENT CIMMERIA IMPLEMENTATION. Lineup copy 1565 (`entity_templates_debug_area_lineup.sql` line 444) uses the same body set and is stationary.

**Mesh bounds** (ORIGINAL CLIENT VERIFIED): origin (0.0, 14.2, 274.1) UU, half-extent (124.5, 128.1, 88.8), r 199.5.

- Bottom: **1.85 m**. Top: 3.63 m.
- Collision cylinder from the formula: radius 0.64 m, half-height 0.89 m. STRONGLY INFERRED.

**`c_Root` height per clip** (track 1; ORIGINAL CLIENT VERIFIED):

| Clip (set, export) | Length | `c_Root` z (UU) | Reading |
|---|---|---|---|
| `Idle1` (Combat, 24) | 2.00 s | 249.24-261.70 | Hovers at 2.5-2.6 m, bob of 0.12 m |
| `run` (Combat, 28) | 2.00 s | 249.24-261.70 | Same band as idle |
| `Attack1` (Combat, 26) | 0.80 s | 260.39-266.61 | |
| `Attack2` (Combat, 27) | 1.17 s | 259.27-297.17 | Rears up 0.36 m. This is the weapon clip ([mechanical-and-other-creature-assets.md](../../../reverse-engineering/findings/mechanical-and-other-creature-assets.md) line 182) |
| `Hit` (Combat, 25) | 1.33 s | 222.75-268.47 | Knocked down 0.39 m |
| `PtoA` (Combat 29, Relaxed 40) | 2.33 s | 245.57-295.78, ends 261.70 | Change of stance; reading the name as "passive to aggressive" is STRONGLY INFERRED |
| `sDeath1`, `sDeath2` (Combat 30/31, Generic 34/35) | 2.33 s | 43.57-298.96, ends **43.57** | Falls to 0.44 m: comes to rest on the floor |
| `sDeath1Pose`, `sDeath2Pose` (Combat 32/33, Generic 36/37) | 1 frame | 43.57 | Holds the wreck |
| `Idle1`, `Hit` (Relaxed, 38/39) | 2.00 / 1.00 s | 274.13-285.29 | The relaxed stance hovers 0.23 m higher |

**Which `Idle1` plays.** `Idle1` exists in both `Combat` and `Relaxed`. The BlendBySpeed children (`Idle1` ×2, `run`, `Attack2`; [turning-creatures.md](../registry/turning-creatures.md) § 2.9) include `run` and `Attack2`, which exist only in `Combat`. So the combat stance is the one in use. STRONGLY INFERRED: the mesh's AnimSets search order was not read.

**Where the hover comes from:** the mesh and the skeleton. ORIGINAL CLIENT VERIFIED (asset). This resolves the 69 and 1396 hover rows of [body-dimensions.md](body-dimensions.md) § B10(b): there is no separate hover height.

**Mechanism: none.**

| Behaviour | What must show | Label |
|---|---|---|
| Turning | The whole pawn yaws. No turn clip. Turn rate as for 81 (D-NM34) | STRONGLY INFERRED |
| Pursuit | 1396 only; 69 is peaceful. `run` keeps the idle hover band. Wire Y on the floor (clamped). Above the third speed band (350 UU/s) the tree plays `Attack2` while moving ([turning-creatures.md](../registry/turning-creatures.md) § 2.9); the drone then rears up 0.36 m. Whether 1396's seed speed reaches that band is not checked. | asset ORIGINAL CLIENT VERIFIED; server CURRENT CIMMERIA IMPLEMENTATION, not tested |
| Attack | `Attack2` rears up 0.36 m, by animation | ORIGINAL CLIENT VERIFIED (asset) |
| Hit reaction | `Hit` drops 0.39 m and recovers | ORIGINAL CLIENT VERIFIED (asset) |
| Death | `sDeath1` or `sDeath2` falls to 0.44 m; the pose holds it. The corpse stays at the floor Y | asset ORIGINAL CLIENT VERIFIED; corpse handling STRONGLY INFERRED |
| Reset | Return on the floor; idle hover resumes | STRONGLY INFERRED |
| Respawn | At the seed y. No spawn clip. Whether 1396 plays `PtoA` when it aggroes is UNRESOLVED (the tree binding was not read) | UNRESOLVED (`PtoA` binding) |

## NM-D42 hand-off

D42 "implements the per-body hover mechanism D41 names, smallest first". For all four bodies that mechanism is **none**. The work left for D42 is therefore a guard and a check, not a feature:

1. **Guard.** Add a test that a moving NPC with each of these four body sets keeps wire Y equal to the navmesh floor, with no added altitude, so that a future "flying" exemption or hover offset fails the test. CURRENT CIMMERIA IMPLEMENTATION is already this behaviour.
2. **Seed check.** Compare the unchecked seed rows (lineup, reference, Cellblock, Castle) against the navmesh floor. Ground any row that sits above it, through the seed (`db/resources/`), never through a migration.
3. **Do not add** a seed y offset, a server altitude or a physics byte other than `0x01` for these bodies. Each would lift the body above its modelled hover, and a physics byte change risks the client's `sentPhysics_` assertion ([position-movement-wire-formats.md](../../../reverse-engineering/findings/position-movement-wire-formats.md) line 61).
4. The Ancient Drone's attack, hit, death and spawn motion exists only after NM-K08; the guard test in step 1 must not assume a death drop.

Done by NM-D42 (2026-12-05): items 1 and 2 as guards (roster/hover_guard.rs, crates/entity/tests/spawn_seed_floor.rs); 106 and 14301 grounded; spawn 10 pinned as a known +0.85 m offset, not grounded (follow-up NM-D42b); items 3 and 4 hold, as no mechanism was added. TEST ONLY / NOT TESTED LIVE.

## Search log (C15)

| # | Tree | Terms | Tool | Result | C15 class |
|---|---|---|---|---|---|
| S1 | QA4046 `Packages\Character\`, the four packages | `SkeletalMesh` bounds | scratch reader on `tools/upk_parser.py`, `python -I` | Six meshes read; every one self-checks | confirmed original asset |
| S2 | same | `AnimSequence` length, frames, compression and translation tracks 0-2 | same | 45 clips read | confirmed original asset |
| S3 | same | `AnimSet.TrackBoneNames`, each export's outer | same | Track order and set membership as above | confirmed original asset |
| S4 | same | Name tables: `fly`, `hover`, `PHYS_`, `float`, `height`, `Translation`, `PrePivot`, `bCan` | same | Only `DrawHeight`, `FloatProperty`, `ComponentFloatVar` and the flyer's own asset names | confirmed missing from the inspected sources |
| S5 | same | `BodySet` `Physics`, `RefSkelMesh` | same | As listed; the flyer body set points at the tank physics asset | confirmed original asset |
| S6 | `SGWGame.u` | `PHYS_Flying` linked to a body | [body-dimensions.md](body-dimensions.md) line 248 | Name present, no link | not searched exhaustively |
| S7 | Builds 60130, 62429 | `MAttack1` case | not on this machine | | not searched |
| S8 | Native code that sets a creature's physics mode | `setPhysics`, `PHYS_Flying` writers | not run (Ghidra not needed: the assets settle the question) | | not searched |
| S9 | Cimmeria `db/resources` | spawn rows for the nine templates; `move_speed` | Grep, PowerShell | § Seed heights | CURRENT CIMMERIA IMPLEMENTATION (not a client search) |
| S10 | Cimmeria `docs/`, `crates/` | `PHYS_Flying`, physics byte, hover | Grep (docs); [nm-b13-hold-distance.md](../worknotes/nm-b13-hold-distance.md) line 53 for the cell crates | No server flight code | CURRENT CIMMERIA IMPLEMENTATION |

## Open items

1. **Respawn and aggro clips.** Is the Goa'uld Drone `PtoA` clip played by the client? That needs the AnimTree or Kismet binding (UNRESOLVED).
2. **Seed heights.** Are the unchecked seed y values on the navmesh floor? This is NM-D42 step 2. Resolved by NM-D42: 11 rows on the floor, 2 grounded (106, 14301), 1 pinned known offset (10, follow-up NM-D42b).
3. **Corpse height.** A dead flyer keeping the floor Y is STRONGLY INFERRED from the clips ending near 0. It needs a lab look to confirm that the wreck neither floats nor sinks. For the Ancient Drone (81) the stock client plays no death clip (NM-K08, [ancient-drone.md](ancient-drone.md) § 2.2), so its corpse height without the patch is UNRESOLVED.
4. **The flyer's physics asset.** The tank physics asset on the flyer body set was shipped that way. Whether it affects anything visible (a ragdoll on death) is UNRESOLVED.
5. **Bone hierarchy.** Bone heights assume each tracked bone's parent is the one before it (`Origin` → root). The `RefSkeleton` parent indices were not decoded (C15: not searched). For the second track this does not matter, because `Origin` is identity.

## Not tested in the game

Nothing here was run against the client or a server. Every on-screen statement is STRONGLY INFERRED from the asset reads and the server code. No lab was used. Verifying it is a lab look at templates 81, 70, 4 or 145, and 1396 in world 1300: idle, chase, attack, hit, death, reset and respawn.
