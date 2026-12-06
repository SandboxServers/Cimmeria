# How the client animates a remote pawn that moves while turning (NM-T04)

Status: STATIC RE ONLY / NOT TESTED LIVE. No lab run, no code, no seed. Input to NM-T06.
Base: `origin/main` 339eda7e8. Trigger: Lomiada observation 2.3 and her § 7.3: the ScavDog runs while it rotates, and the turn is stepped. D-NM34 (open owner decision; the ledger's recommendation is server first) and her § 7.3: never a global tick-rate change.
Labels (contract C2): **ORIGINAL CLIENT VERIFIED** (client binary or package reads), **EARLIEST LEGACY DATA**, **CURRENT CIMMERIA IMPLEMENTATION** (the repo at a cited place: § 4 server lines and § 5), **STRONGLY INFERRED** (follows from evidence, one link not read), **RECONSTRUCTED** (a proposal or engine-default assumption), **UNRESOLVED** (searches listed). Each unresolved row also carries a C15 class.
Units: BigWorld metres on the server; UE3 units (UU) on the client; 1 m = 100 UU (`docs/analysis/harset-rebuild/placements/METHOD.md` line 59, `docs/analysis/dakara-e1-rebuild/audit.md` line 17).

Sources read for this packet:

- `SGW.exe` through headless Ghidra (`tools/re/ghidra-headless/Probe.java`, `-noanalysis -readOnly`).
- The cooked client packages `MOB_ScavDog.upk`, `SGWAnimTrees.upk` and `JM_Animation.upk`, and the script packages `Engine.u` and `SGWGame.u` (class defaults). All were read with `tools/upk_parser.py`, read only. Nothing from them is committed beyond names and numbers.

## TL;DR

- Every AoI row carries a packed velocity (`update.rs:28-41`; `npc_movement.rs` sets it per step, `movement_stop/mod.rs:87` zeroes it on a stop). `SGWAvatarFilter::Output` writes `Actor.Velocity` (`+0xf4`) from the filter's own velocity, and the speed blend reads its length. **ORIGINAL CLIENT VERIFIED** for Output and for the velocity formula (T01 Q2, [remote-yaw-filter.md](remote-yaw-filter.md)): the filter velocity is a blend of the previous row's stored velocity (the wire row's velocity, STRONGLY INFERRED: remote-yaw-filter.md Q2) and the position delta, `(slot1.Velocity + 2.0 * (newPos - slot1.Location) / dt) * 0.33333`, not the position delta alone and not the wire value alone.
- **The ScavDog tree has no directional node and no turn-in-place.** At any speed above 350 UU/s it plays its forward `run` clip, wherever its body points. When the server moves it along a new heading while its yaw is still catching up at 11° per tick, the dog runs forward-facing while drifting sideways. That is the "runs while it rotates" look. **STRONGLY INFERRED**
- The humanoid (Jaffa) tree does have directional blends and turn-in-place nodes, so the same rows would make a humanoid strafe instead. The tree properties are **ORIGINAL CLIENT VERIFIED**; the strafe look is **STRONGLY INFERRED** (U2).
- No NPC locomotion clip uses root motion. **STRONGLY INFERRED**: the sequence-level options are absent, and the mesh-component `RootMotionMode` was not read (U6).
- The ScavDog run clip covers 975 UU/s and the dog has no speed-scaling node. Before NM-D45a the server moved it at 600 UU/s, so its feet travelled about 1.6 times the ground distance: visible skating (now 812.5 UU/s, ratio 1.20, D-NM65, RECONSTRUCTED / NOT TESTED LIVE). Clip numbers **ORIGINAL CLIENT VERIFIED**, server numbers **CURRENT CIMMERIA IMPLEMENTATION** (600 UU/s before NM-D45a); the skating is **STRONGLY INFERRED** and assumes the filter reports 600 UU/s in steady state (§ 1.1: the steady-state speed equals the true row speed).
- The server advances position first and calls `turn_toward` second. `facing_tick` then steps the yaw once. Both changes leave in the same row on the next tick. **CURRENT CIMMERIA IMPLEMENTATION** (§ 5).
- The fix direction for NM-T06 is to couple yaw to the travel heading in the rows (§ 6), not to change the tick rate. **RECONSTRUCTED**.

## 1. Velocity source and the locomotion node

### 1.1 Velocity comes through the filter (Output and Input ORIGINAL CLIENT VERIFIED)

- `SGWAvatarFilter::Input` (`0x00e81970`, vtable slot `0x019e24d0`) stores each server sample in a ring of 0x38-byte frames that starts at `this+0x40`. It derives a velocity and a yaw rate from the change between samples (decompiled by NM-T01, see [remote-yaw-filter.md](remote-yaw-filter.md) Q2; the `docs/protocol/position-updates.md` lines 410-428 cite is superseded for the velocity and the damping).
  - Architecture: `docs/protocol/position-updates.md` lines 359-461.
  - `Input` blends the derived velocity with the previous row's stored velocity using `DAT_01816a84` = 2.0 and `DAT_01903cd4` = 0.33333 (T01 Q2), and extrapolates yaw from the previous row at a damped rate (T01 Q1-Q3; the `position-updates.md` 416-428 "clamp" and "damping < 1.0" are wrong, see [remote-yaw-filter.md](remote-yaw-filter.md) Q2). The steady-state speed equals the true row speed, so a 600 UU/s mover is reported near 600 UU/s. **ORIGINAL CLIENT VERIFIED**.
  - Class defaults (`Engine.u` / `SGWGame.u`): 8 frames, `SampleCount` 3, `SampleInterval` 1.0.
- `SGWAvatarFilter::Output` (`0x00e81dc0`, vtable slot `0x019e24d4`) was decompiled for this packet. It does the following each frame:
  1. Asserts that the owner at `this+0x3c` is set ("Entity", `BWFilter.cpp` line 0x213).
  2. Reads the current and previous frame indices from `DAT_01e69c94` and `DAT_01e69c98`.
  3. Extrapolates the position linearly: frame position (`+0x4c..+0x54`) = previous position + velocity (`+0x58..+0x60`) × dt.
  4. Extrapolates the angles: yaw (`+0x64`, int) = previous yaw + yaw velocity (`+0x68`) × dt, and pitch (`+0x70`) = previous + pitch velocity (`+0x6c`) × dt. It copies the physics byte (`+0x74`).
  5. Calls owner vfunc `0x170`, then writes the owner's **Velocity** (`+0xf4..+0xfc`) from the filter velocity, **Location** (`+0xdc..+0xe4`), **Rotation** yaw (`+0xec`) and pitch (`+0xe8`), and **Physics** (`+0x58`).
  6. Ends with owner vfunc `0x174`.
- So a remote pawn's `Actor.Velocity` is the velocity the filter reports (the filter velocity is the blend in § 1.1, T01 Q2). It is independent of the pawn's facing. The wire facing only reaches `Rotation`.
- This resolves U6 in `docs/reverse-engineering/findings/creature-animation-path.md` (line 126): the velocity that `BlendBySpeed` reads at `+0xf4` (`vfunc_96` `0x00684c90`, lines 91-100 of that finding) is written by `Output` `0x00e81dc0`.
- No player-class `TickSimulated` or `CalcVelocity` overrides this for NPCs. An FNSUB search for both names found no named function; the only writers found are the `execInput` (`0x00c65020`) and `execOutput` (`0x00c651b0`) script thunks, which call the same filter. That this is the only writer is **STRONGLY INFERRED**, because no full write-xref sweep of `+0xf4` was run.

### 1.2 Quadruped (ScavDog), `MOB_ScavDog.upk` (ORIGINAL CLIENT VERIFIED)

- The root is a stock `AnimNodeBlendBySpeed` with no stored properties, so it uses the class defaults (`Engine.u` `Default__AnimNodeBlendBySpeed`):
  - `Constraints` (0, 180, 350, 900), `BlendUpTime` 0.1, `BlendDownTime` 0.1, `BlendDownPerc` 0.2.
  - Below 180 UU/s it plays the idle `PlaybackChooser` child, from 180 to 350 UU/s `Walk`, and from 350 UU/s up `Run`.
  - Speed is the length of `Velocity` (§ 1.1).
- The tree has no `AnimNodeBlendDirectional`, no `SGWAnim_BlendByDirection`, no `SGWAnim_TurnInPlace*` and no `SGWAnim_ScaleBySpeed`.
- The same shape (BlendBySpeed to idle, walk, run, with nothing else) is recorded for the Straegis Titan in `re/titan-restoration.md` § 1. It appears to be the common creature layout.

### 1.3 Humanoid (Jaffa), `SGWAnimTrees.upk` `JaffaAnimTree` (ORIGINAL CLIENT VERIFIED)

The tree is named in `docs/reverse-engineering/findings/reference-npc-presentation.md` line 193. The package also holds `Asgard`, `Avatar` and `Goauld` trees. Its locomotion nodes:

| Node (class, name) | Stored settings | Role |
|---|---|---|
| `AnimNodeBlendBySpeed` "StandingBlendBySpeed" | `Constraints` (0, 30, 500, 900), `BlendUpTime` 0.3, `BlendDownTime` 0.2, `BlendDownPerc` 0.4, `bPlayActiveChild` | Idle, walk and run bands while standing |
| `AnimNodeBlendBySpeed` "CrouchingBlendBySpeed" | `Constraints` (0, 30, 300, 900) | The same while crouched |
| `SGWAnim_BlendByDirection` "StandingWalkDirectionalBlend", "StandingRunDirectionalBlend", the crouching pair, "AimDirectionalBlend" | `DirDegreesPerSecond` 900, `BlendSpeed` 15-30, `DirTolerance` 40 (class default 30, `bReverseBackwards` True, `BlendSpeed` 8) | Picks F, B, L or R by the angle between Velocity and facing |
| `SGWAnim_BlendBySpeed2D` | (present) | 2D speed blend |
| `SGWAnim_ScaleBySpeed` (18 nodes in Jaffa) | no stored properties | Scales clip rate by speed (§ 4) |
| `SGWAnim_TurnInPlace` (#590) | `CurrentTransitionIndex` 1, `TransitionThresholdAngle` 0.0, `bDelayBlendOutToPlayAnim`; class default `TransitionThresholdAngle` 4096, `TransitionBlendTime` 0.1 | Turn clip while standing |
| `SGWAnim_TurnInPlace_Player` "StandingTurnPlayer" (`AnimSeqName` `sTurnR`), "CrouchTurnPlayer"; `SGWAnim_TurnInPlace_Rotator` | | Turn clips |
| `SGWAnim_BlendByMotion` "PlaybackBlendByMotion" | | Playback layer by motion |

Across all trees, 70 sequences carry `SynchGroupName` 'Movement'.

Native code for the SGW nodes: `USGWAnim_BlendByDirection__vfunc_0` `0x00e8f0c0`, `USGWAnim_ScaleBySpeed__vfunc_0` `0x00e93be0`, `USGWAnim_TurnInPlace__vfunc_0` `0x00e8d1e0`, `_Player` `0x00e8d340` and `_Rotator` `0x00e8d4a0`. A headless decompile (`Probe.java`) of the three `vfunc_0` addresses returns only `return 1;`, so the decision code is elsewhere (§ Unresolved, U2, U3). U5 is answered by NM-T02 Q6: the turn node has no local-player gate, and a remote pawn driven by `SGWAvatarFilter::Output` runs it ([humanoid-turn-in-place.md Q6](humanoid-turn-in-place.md)).

**Per body class:**

- Quadruped: speed only, through the stock `AnimNodeBlendBySpeed`.
- Humanoid: speed through `StandingBlendBySpeed` or `CrouchingBlendBySpeed`, then direction relative to facing through `SGWAnim_BlendByDirection`, plus `SGWAnim_TurnInPlace` for yaw changes while idle.

## 2. When velocity and facing disagree

- **Quadruped (ScavDog).** Nothing in the tree reads facing, so the clip depends only on speed. While the server moves the dog along a heading its yaw has not reached, the dog plays its forward `Run` clip, oriented by `Rotation`, while `Location` moves sideways or diagonally. On screen, the dog runs forward and slides across the ground while its body visibly swings round. The swing is either stepped (one 11° row per tick) or extrapolated by the filter's yaw rate. **STRONGLY INFERRED** (tree reads and filter reads, both ORIGINAL CLIENT VERIFIED; not watched live). This matches observation 2.3, "runs while it rotates", and is the ScavDog look.
- **Humanoid (Jaffa).** `SGWAnim_BlendByDirection` measures the angle between Velocity and facing and switches to strafe (`sRunL`/`sRunR`) or backward (`sRunB`) clips outside `DirTolerance` 40°. The same rows would therefore show a humanoid running sideways or backward, which reads as a deliberate strafe, not a slide. **STRONGLY INFERRED** (node properties are ORIGINAL CLIENT VERIFIED; `0x00e8f0c0` decompiles to `return 1;` only, so the decision body is elsewhere (U2)).
- **The stepped turn.** The server steps yaw by 0.19 rad (11°) per 100 ms tick (§ 5). Whether the filter smooths that between rows, or the 8-bit wire angle plus a correction jump makes the steps visible, is NM-T01's question. It is answered by NM-T01 ([remote-yaw-filter.md](remote-yaw-filter.md) Q1-Q4): the filter extrapolates yaw from the previous row, with no clamp and no snap; the client does not apply `RotationRate` to a remote pawn (Q5, STRONGLY INFERRED).

## 3. Root motion

- No `RootBoneOption` or `RootRotationOption` property is stored on any `AnimNodeSequence` in `MOB_ScavDog.upk`, `SGWAnimTrees.upk` or `JM_Animation.upk`. `Default__AnimNodeSequence` in `Engine.u` has `Rate` 1.0 and `bSynchronize` True and also stores no root-bone option. **ORIGINAL CLIENT VERIFIED**

The turn clips are the exception: `Default__SGWAnim_TurnInPlace_Player` sets `RootRotationOption` 1 on all three axes ([turning-humanoid.md § 3.2](../registry/turning-humanoid.md); enum meaning not read: UNRESOLVED). They are idle-state clips, not locomotion, so the locomotion conclusion stands.
- `RootMotionMode` belongs to `SkeletalMeshComponent`; its stored value on the ScavDog and Jaffa mesh components and its class default were not read here (U6). **UNRESOLVED**
- The UE3 engine defaults for those properties are `RBA_Default` and `RMM_Ignore` (root motion discarded). **STRONGLY INFERRED** (stock UE3 default; the enum default was not read from the binary).
- Conclusion: NPC locomotion is driven purely by `Location` from the filter. The clips do not move the pawn, so there is no root-motion contribution to fight or to match.

## 4. Foot sliding: clip speed against server speed

Server speed (CURRENT CIMMERIA IMPLEMENTATION):

- `move_speed` is "world units per 100 ms tick" (`db/resources/Entities/Tables/entity_templates.sql` lines 82-85).
- Both Jaffa rows checked (templates 30 and 35) store `move_speed` NULL in `db/resources/Entities/Seed/entity_templates.sql`; the ScavDog (template 76) stored NULL until NM-D45a set 0.8125 (D-NM65). The spawner falls back to `COALESCE(t.move_speed, 0.6)` (`cell-catalog` `spawner/npcs.rs:46`, `templates.rs:90`).
- `npc_movement.rs:149` converts it with `speed_per_sec = move_speed / MOVEMENT_TICK_SECS` (`npc_ground.rs:30`, 0.1 s). That gives 6.0 m/s = **600 UU/s**.
- `npc_movement.rs:132` multiplies this by `effective_move_speed` (`:81-83`, `StatList::movement_speed_scale`). The 600 UU/s figure and the ratios in the table assume the default modifier.

Clip speeds: a clip's speed is `MovementCycleDistance / SequenceLength`, with both read from the `AnimSequence` exports (ORIGINAL CLIENT VERIFIED).

The server column of the table below is the 600 UU/s case, before NM-D45a; the ScavDog now runs at 812.5 UU/s (ratio 1.20, D-NM65). The table is left unchanged as evidence.

| Body | Clip | Length | Frames | MCD (UU) | Clip speed | Server 600 UU/s plays | Ratio (feet / ground) |
|---|---|---|---|---|---|---|---|
| ScavDog | `Walk` | 1.067 s | 32 | 200 | 187.5 UU/s | — (only used at 180-350) | — |
| ScavDog | `Run` | 0.667 s | 20 | 650 | 975 UU/s | `Run` (600 > 350) | **1.63** |
| Jaffa male | `sRunF` | 0.8 s | 24 | 650 | 812.5 UU/s | `sRunF` (600 is in 500-900) | 1.35 unscaled; 1.0 if `ScaleBySpeed` scales the rate |
| Jaffa male | `sWalkF` | 0.933 s | 28 | 200 | about 214 UU/s | — | — |

Other Jaffa MCDs:

- `sRunB` 487.5; `sRunL` and `sRunR` 650.
- `sWalkB` 150; `sWalkL` and `sWalkR` 200 (0.967 s, 29 frames).
- Crouched: `cRunF/L/R` 415 and `cRunB` 311.25; `cWalkF/L/R` 165 and `cWalkB` 123.75 (1.333 s).
- The backward values are three quarters of the forward ones, so these MCDs are authored per clip.
- MCD 200 and 650 appear on every creature walk and run checked, so the ScavDog values may be a default rather than measured. **STRONGLY INFERRED**

Reading:

- The ratios below assume the filter reports the server speed in steady state (T01 Q2; § 1.1).
- **ScavDog.** The tree has no rate-scaling node and the sequences store no `Rate` (default 1.0), so the run clip always plays at 975 UU/s. At the old 600 UU/s (before NM-D45a) its feet covered about 1.6 times the ground distance: visible skating; now 812.5 UU/s, ratio 1.20 (D-NM65, NOT TESTED LIVE). **STRONGLY INFERRED** (clip numbers are ORIGINAL CLIENT VERIFIED and server numbers CURRENT CIMMERIA IMPLEMENTATION (600 UU/s before NM-D45a); the absence of any native rate scaling is read from the tree, not the binary).
  - A ground speed matching the clip would be 9.75 m/s (`move_speed` 0.975). That is faster than a player can run, so changing the seed is not a free fix.
  - Walking at 1.875 m/s (`move_speed` 0.1875) would match `Walk`.
- **Jaffa.** `SGWAnim_ScaleBySpeed` nodes sit in the locomotion branches. If they scale the clip rate by speed over MCD, a 600 UU/s Jaffa plays `sRunF` at about 0.74 times and does not slide. **STRONGLY INFERRED** from the node name and the authored MCDs; `0x00e93be0` decompiles to `return 1;` only (UNRESOLVED U3).

## 5. Server side: where facing is set while moving, and the order within one tick (CURRENT CIMMERIA IMPLEMENTATION)

Facing primitives (`crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs`):

- `NPC_TURN_RATE_UNITS_PER_SEC` 20000 (line 25). This is 109.86°/s (line 29) and matches `Default__Pawn.RotationRate`.
- `FACING_TICK_SECS` is 0.1 (line 32), so one step is at most 0.19 rad (11°). The test at line 163 measures a half turn at 17 ticks (1.7 s).
- `turn_toward(npc, yaw)` (line 67) only records a facing goal.
- `facing_tick` (line 78) moves `direction.y` one capped step toward the goal. It holds while `BSF_MOVEMENT_LOCK` is set and drops the goal on `BSF_DEAD`.

Facing sites while moving or stopping:

| Site | What it does |
|---|---|
| `crates/cell/src/cell/service/ticks/npc_movement.rs:314` then `:319` | Mid-leg step: `update_position_preserving_facing` moves the full step along the leg, then `turn_toward(npc, atan2(dx, dz))` (yaw computed at `:246`). |
| `npc_movement.rs:196-200` then `:206-208` | Waypoint reached: snap the position to the waypoint, pop it, then `turn_toward` the next leg's heading (`:179`), the last leg's heading on arrival (`:187`) or nothing if standing on it (`:192`). |
| `npc_movement.rs:114-117` | `BSF_MOVEMENT_LOCK`: velocity zeroed, no step, no turn. |
| `crates/cell-combat/src/cell/service/npc_ai/chase/mod.rs:136` then `:137` | Hold unreachable: `stop_npc_movement`, then `face_target`. |
| `chase/mod.rs:376` then `:379` | One-point route: `stop_npc_movement`, then `face_target`. |
| `chase/mod.rs:411` | No path and an empty `nav_path`: `face_target` only. |
| `chase/mod.rs:345` | Route installed with `replace_nav_path_on`. No facing call; the first movement step sets the goal. |
| `crates/cell-combat/src/cell/service/npc_ai/fight.rs:545-557` | `face_target` = `turn_toward(npc, atan2(dx, dz))` at `:556`. Other callers: `fight.rs` 267, 307, 393, 414; `lifecycle/mod.rs` 235. `facing_gate.rs:104` calls `turn_toward` directly. |

Order within one 100 ms tick (`crates/cell/src/cell/service/message_loop.rs`):

1. `:100` `run_aoi_tick`. The rows sent now carry the position and yaw left by the **previous** tick.
2. `:232` `npc_movement_tick`. For each moving NPC: **position first** (`npc_movement.rs:196` or `:314`), then `turn_toward` records the goal (`:207` or `:319`). The step is the full `move_speed` along the leg regardless of the current yaw.
3. `:233` `facing_tick`. **Facing second**: one capped yaw step toward the goal.
4. `:241-242`, every 20th tick: `npc_ai_tick`, where `chase` and `fight` install routes and call `face_target`. Those goals are first stepped by the next tick's `facing_tick`.

Consequences:

- Position and the yaw step land in the same row. Position is on the new heading at full speed from the first row of a leg, while yaw reaches it only after ⌈angle / 11°⌉ rows: 9 rows (0.9 s) for 90° and 17 rows for 180°.
- At pursuit start (route installed at `npc_ai_tick`), the dog is moving at 600 UU/s from the first movement row while facing wherever it faced before.

## 6. Row sequences that read naturally (input to NM-T06)

Each item names the rows the server should send at 10 rows per second, with no tick-rate change. All are **RECONSTRUCTED** proposals; each cites the facts above.

### 6.1 Pursuit start

1. **Turn first, standing.** Rows with the position unchanged and yaw stepping toward the first leg's heading at the turn rate, until the remaining error is at most about 30-40°.
   - The filter then sees zero displacement, so `Velocity` stays under 180 UU/s and the ScavDog plays idle (§ 1.1, § 1.2). The quadruped pivots in place instead of running sideways (§ 2).
   - A humanoid gets its `TurnInPlace` clips (§ 1.3) only for an accumulated turn over 90 degrees while the filter speed is under 30 UU/s (NM-T02 Q5, T02-3 rows 2-3); a smaller turn gives the torso twist only.
   - 40° is the humanoid `DirTolerance`; the dog has no tolerance, so smaller is better.
2. **Then move along the facing.** The first moving rows place the position along the current yaw, not the raw leg. One or two rows at a walk-band speed (180-350 UU/s for the dog, 30-500 for the Jaffa) can soften the idle-to-run pop. This is optional: the blend already eases in over `BlendUpTime` 0.1 s for the dog and 0.3 s for the Jaffa (§ 1.2, § 1.3).
3. Cost: a pre-turn of up to 1.7 s for a full reversal at 109.9°/s (§ 5). NM-T06 decides whether to accept it, start moving earlier with a curved path (6.2), or use a faster pre-turn rate for creatures. A per-NPC turn rate is not a tick-rate change (D-NM34).

### 6.2 Turning while running

- **Keep yaw equal to the travel heading in every row.** Each movement step advances along the current yaw. Yaw rotates toward the leg by at most one turn-rate step per row, so the path curves through the corner instead of breaking to the new leg while the body lags (§ 5 order: today position takes the new heading at once).
- Velocity and facing then always agree, so:
  - the quadruped's forward `Run` is the right clip (§ 2);
  - the humanoid stays inside `DirTolerance` and keeps `sRunF` rather than flicking to strafe (§ 1.3).
- Because yaw changes every row while moving, the filter has a steady yaw rate to extrapolate between rows (§ 1.1). NM-T01 answers whether that hides the 11° steps: the filter neither snaps nor interpolates; it extrapolates yaw from the previous row at a damped rate, so 11-degree rows are drawn as a two-to-three-row ramp then even motion, with a 3 and 1 degree overshoot at the end ([remote-yaw-filter.md](remote-yaw-filter.md) Q3, ORIGINAL CLIENT VERIFIED mechanism).
- Small heading changes per row matter more than the tick rate. A curve radius at 6 m/s and 109.9°/s is about 3.1 m. Corners tighter than that on the nav path need either a slower corner speed or the stop-turn-go of 6.1.

### 6.3 Pursuit stop

1. **Stop the position first.** The last moving row lands on the stop point. The following rows repeat the same position, so the filter's velocity falls below 180 UU/s and the dog drops to idle over `BlendDownTime` 0.1 s (§ 1.1, § 1.2). The existing `stop_npc_movement` then `face_target` order at `chase/mod.rs:136-137` and `:376-379` already does this (§ 5).
2. **Then turn to face**, with yaw-only rows at the turn rate. The dog pivots in idle and the humanoid plays `TurnInPlace` only for an accumulated turn over 90 degrees while the filter speed is under 30 UU/s (NM-T02 Q5, T02-3 rows 2-3) (§ 1.3, § 2).
3. Do not send a yaw-only turn and a final positional step in the same row. In today's tick order (§ 5) that row shows the forward run while turning.
4. Arrival on the last waypoint keeps the last leg's heading (`npc_movement.rs:185-187`). That is fine provided 6.2 has already aligned the yaw.

### 6.4 Foot sliding (separate from rotation)

The ScavDog run clip expects 975 UU/s against a server speed of 600 UU/s (§ 4). Rows cannot fix that. NM-T06 options:

- accept it;
- a client patch to the dog's tree, adding a `ScaleBySpeed` node or setting a sequence `Rate` (needs a maintainer decision, per the project rules);
- a creature move speed nearer one of its clips: `Walk` at 1.875 m/s for a stalking gait, or 9.75 m/s for `Run`, which is faster than a player.

Owner chose the speed change (D-NM58, 2026-12-06); NM-D45 set 0.8125 (D-NM65).

## Unresolved

| # | Question | Searches made | Who closes it |
|---|---|---|---|
| U1 | Is `SGWAvatarFilter::Output` the only writer of `Actor.Velocity` (`+0xf4`) for a remote NPC? | FNSUB name search for `TickSimulated` and `CalcVelocity` (no hits); `execInput`/`execOutput` thunks found. No full write-xref of `+0xf4`. | A Ghidra write-xref sweep or a live watchpoint. C15: not searched exhaustively |
| U2 | The exact angle rule in `SGWAnim_BlendByDirection` (`0x00e8f0c0`): how `DirTolerance` 40 and `bReverseBackwards` pick F, B, L or R | Properties read from `SGWAnimTrees.upk` and `SGWGame.u`; `0x00e8f0c0` decompiled with `Probe.java`: `return 1;` only, so not the decision body | Find the decision body (the class's update slot or its callers), then decompile it. C15: unresolved |
| U3 | What `SGWAnim_ScaleBySpeed` (`0x00e93be0`) scales by: speed / MCD, or a fixed reference | No stored properties in any tree; `0x00e93be0` decompiled with `Probe.java`: `return 1;` only | Find the real rate-scaling body (the update slot or its callers), then decompile it. C15: unresolved |
| U6 | The engine defaults for `RootBoneOption` and `RootMotionMode` in this build | `RootBoneOption`/`RootRotationOption` searched on every `AnimNodeSequence` export in the three packages (none stored); `RootMotionMode` not searched; stock UE3 default assumed | Read `RootMotionMode` on the mesh-component exports in `MOB_ScavDog.upk` and `SGWAnimTrees.upk`, and the `SkeletalMeshComponent` default in `Engine.u`. C15: not searched exhaustively |
