# Stepped humanoid turn: root cause candidates (NM-J19)

## Sources and hashes

No client file was read in this packet. The client facts below come from the notes in this table, which recorded their own client hashes (prefixes repeated here from [turning-humanoid.md](../registry/turning-humanoid.md) and [humanoid-turn-in-place.md](humanoid-turn-in-place.md)). Repo files: SHA-256 of the file in this worktree at `93fd81794`, first 16 hex digits.

| Source | SHA-256 (prefix) | Used for |
|---|---|---|
| `crates/cell/src/cell/service/message_loop.rs` | `E51BF04728EC6702` | tick order (lines 38, 107, 241-252) |
| `crates/cell/src/cell/service/tick_timing.rs` | `2EA3EA74E3EE3400` | `TICK_PERIOD` 100 ms, `MissedTickBehavior::Delay` (lines 16-26) |
| `crates/cell/src/cell/service/ticks/aoi.rs` | `955A46CB629068D1` | `run_aoi_tick` forwards every AoI event to the base |
| `crates/cell-world/src/cell/space_manager/aoi.rs` | `9AC9AE1B89D81D52` | `EntityMoved` for every entity in AoI, every tick (lines 364-382) |
| `crates/base-world-entry/src/base/world_entry/cell_dispatch/aoi_dispatch.rs` | `A10EAA5B72FCF152` | routing to `entity_moved` (lines 85-106); pre-`onClientReady` drop (line 368) |
| `crates/base-world-entry/src/base/world_entry/cell_dispatch/aoi.rs` | `FC1A70935DDA4E64` | `entity_moved`: unreliable avatarUpdate, no diff (lines 286-327) |
| `crates/wire/src/mercury/aoi/update.rs` | `E39B3119D5648891` | `build_avatar_update`, one byte per angle (lines 22-52) |
| `crates/wire/src/mercury/aoi/mod.rs` | `48562B2287400AEC` | `pack_angle`: 256 steps per turn, rounded (lines 64-74) |
| `crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs` | `441C21F101AE829A` | `turn_toward`, `pre_turn_hold`, `facing_tick` |
| `crates/cell/src/cell/service/ticks/npc_movement.rs` | `ED98E74D147401B2` | walking yaw goes through `turn_toward` (lines 279-281, 385-393) |
| `crates/cell-combat/src/cell/service/npc_ai/leash/mod.rs` | `7F928CCC8B82DB35` | leash arrival yaw write (`npc.direction = dir`, lines 227-230) |
| `crates/cell-world/src/cell/service/npc_ai/movement_stop/mod.rs` | `C1D3F3CAD9220A15` | `snap_npc_to` yaw write (`npc.direction = dir`, lines 156-158) |
| `crates/cell-combat/src/cell/service/npc_ai/facing_gate.rs` | `CDC36FFA3530AC56` | aim gate, `AIM_RETRY_DELAY` 100 ms (line 26), `turn_toward` from `defer_until_facing` (line 125) |
| [remote-yaw-filter.md](remote-yaw-filter.md) (NM-T01) | `09DB5A2DCAC8E180` | `SGWAvatarFilter` Input/Output formula, no render delay |
| [humanoid-turn-in-place.md](humanoid-turn-in-place.md) (NM-T02) | `87CBED2E6406875C` | TurnInPlace accumulate, twist, clip, 30 UU/s gate; client package hashes: `JM_Animation` `07bd23774a47f00a`, `JF_Animation` `4f8bf58715a2ca29` |
| [movement-rotation-integration.md](movement-rotation-integration.md) (NM-T04) | `7D58BD59952C9387` | `DirDegreesPerSecond` 900, `DirTolerance` 40, BlendBySpeed bands |
| [turning-humanoid.md](../registry/turning-humanoid.md) | `084E8E13CBDF99ED` | body sets; client package hashes: `SGWAnimTrees.upk` `871F710C1B48897D`, `HM_Animation` `062397CEAA924BAD` |
| [nm-u16-rotation.md](../worknotes/nm-u16-rotation.md) | `F4D14FB606D1C65C` | turn rows (a)-(d), the "step train" prediction |
| [nm-u16-ruling.md](../worknotes/nm-u16-ruling.md) | `C8818CA593EF9D92` | ARCHITECT RULING NM-U16-R1 |

> **Diataxis type**: reference (evidence record)
> **Audience**: the J3 lab packet that writes the V-row for the stepped turn, NM-U16a, the movement and NPC-AI advisors
> **Scope**: repo code and existing RE notes only, plus filter arithmetic computed from the NM-T01 formula. No Ghidra, no x64dbg, no client, no lab. Every client-side result is `TEST ONLY / NOT TESTED LIVE`.
> **Campaign**: [npc-combat-master](../README.md). Packet: NM-J19 (docs only, no code, no seed).

Labels are the R8 set. Nothing here is the cause; every cause below is a candidate until a lab run measures it (Q4).

## What the earlier notes already settle

R13: this note adds only what they lack.

- NM-T01: the client draws a remote yaw as `previous row yaw + w * e`, where `e` is the time since the newest row arrived and `w = (2 * d / dt + w_old) / 3`, `dt` being the client arrival gap. No clamp, no render delay, no yaw snap. ORIGINAL CLIENT VERIFIED.
- NM-T02: the humanoid TurnInPlace node holds the legs and twists the torso; a 0.833 s clip plays only past an accumulated 90 degrees, and only while the filter speed is under 30 UU/s. ORIGINAL CLIENT VERIFIED (mechanism), STRONGLY INFERRED (the 30 UU/s reset).
- nm-u16: the server row shapes for a standing turn, a walk corner, attack facing and a chase. CURRENT CIMMERIA IMPLEMENTATION, TEST ONLY.

What none of them traced: how often and under what gate a yaw row actually leaves the server, what the filter draws when arrival gaps are uneven, and which of the many possible artefacts is the "step". Those are Q1 to Q3.

## Q1: how often an NPC's yaw reaches the client

**Answer: one avatarUpdate per NPC per witness per 100 ms tick, unconditionally, one tick after the yaw changes.** CURRENT CIMMERIA IMPLEMENTATION.

Send path, per 100 ms tick (`message_loop.rs`):

| Order | Step | Yaw effect | Source |
|---|---|---|---|
| 1 | `run_aoi_tick` (line 107) | sends `EntityMoved` for every entity in both the previous and the current AoI of each player, with the stored `direction`. No change test; the comment leaves the diff to the base | `cell-world/.../aoi.rs` 364-382 |
| 2 | `npc_movement_tick_scaled` (line 241) | walking: position only, then `turn_toward(leg yaw)` sets a `FacingGoal`. Leg change over 35 degrees: `pre_turn_hold` zeroes velocity and steps yaw one cap | `npc_movement.rs` 176-192, 385-393; `turn_rate.rs` 109-127 |
| 3 | `facing_tick` (line 242) | steps every `FacingGoal` by one cap (0.1917 rad, about 11 degrees, 2000 rotator units); the last step is the remainder | `turn_rate.rs` 144-166 |
| 4 | `npc_ai_tick`, every 20th tick (lines 250-252) | sets goals (`turn_toward`); the leash arrival and snap also write the spawn heading in one step, with no cap | `turn_rate.rs` 68-77; `leash/mod.rs` 227-230; `movement_stop/mod.rs` 156-158 |
| next tick, step 1 | the new yaw goes out | | |

On the base, `entity_moved` (`aoi.rs` 286-327) samples a log line and sends `build_avatar_update` to the witness **unreliable**. It does not diff, so a still NPC still gets a row every tick. The only gates are AoI membership, the pre-`onClientReady` drop (`aoi_dispatch.rs` 368) and the cinematic hold. CURRENT CIMMERIA IMPLEMENTATION.

Wire: yaw, pitch and roll are one byte each via `pack_angle` (256 steps per turn, 1.406 degrees, rounded). A cap step of 10.99 degrees is sent as 7 or 8 bytes (1792 or 2048 rotator units), alternating. CURRENT CIMMERIA IMPLEMENTATION; the 7/8 alternation is computed (RECONSTRUCTED).

Cadences, then:

- **Facing and movement tick, 100 ms**: the places yaw changes by a capped step (the leash arrival and snap change it in one step, row 4). CURRENT CIMMERIA IMPLEMENTATION.
- **AI tick, 2 s**: decides *to* turn (attack facing, chase target); it adds up to 2 s of latency before a turn starts for a decision made on that pass; the aim gate (`facing_gate.rs`, `AIM_RETRY_DELAY` 100 ms) and the retry sweep (every tick, `message_loop.rs` 254-263) also set `turn_toward` goals on a 100 ms cadence; none of them shapes the turn. CURRENT CIMMERIA IMPLEMENTATION.
- **Movement update to the client, 100 ms**: the same rows as the yaw. CURRENT CIMMERIA IMPLEMENTATION.
- **After a stall**: the interval uses `MissedTickBehavior::Delay`. The movement tick covers the elapsed time (`step_scale`, up to 4 periods, NM-A25), but `facing_tick` and `pre_turn_hold` use the fixed `FACING_TICK_SECS = 0.1` and step one cap only. No rows go out during the stall. CURRENT CIMMERIA IMPLEMENTATION.

This closes NM-T01's open server question ("whether Cimmeria keeps sending rows for an NPC that has stopped turning"): it does, every tick, while the NPC is in AoI. CURRENT CIMMERIA IMPLEMENTATION. "Server sent" is not "client received": rows are unreliable and no capture was taken here.

## Q2: what the client does with a 100 ms yaw step and no velocity

**Answer: it neither snaps nor plays TurnInPlace's clip for one step. The filter extrapolates the yaw smoothly after a ramp of about three visible rows (the rate takes four to five rows to settle, see below); the TurnInPlace node holds the legs and twists the torso, and plays a clip only past 90 degrees accumulated while standing.** Mechanism ORIGINAL CLIENT VERIFIED (NM-T01, NM-T02); the numbers are RECONSTRUCTED.

The filter has no rate limit of its own, so its rate is whatever the rows imply: about 20,000 units/s (110 deg/s) once ramped. Computed for a standing 180 degree turn (nm-u16 row (a)), with byte-quantized rows arriving exactly 100 ms apart and no wrap at the decoded seam (RECONSTRUCTED; the seam is NM-T01's open question):

| Row | Wire delta (units) | `w` (units/s) | Drawn yaw over the row vs the target |
|---|---|---|---|
| 1 | 2048 | 13,653 | -180.0 to -172.5 deg |
| 2-8 | 2048 (1792 at row 3) | 18,000-20,470 | even |
| 9, 14 | 1792 | about 18,770 | about 0.5 deg back-step at the next arrival |
| 16 | 2048 | 20,290 | -15.5 to -4.3 deg |
| 17 (last, remainder) | 768 | 11,883 | -4.3 to **+2.3 deg** (overshoot) |
| 18 (repeat) | 0 | 3,961 | snaps back to 0, then to +2.2 deg |
| 19 (repeat) | 0 | 1,320 | snaps back to 0, then to +0.7 deg |

So the drawn turn is a ramp of about three rows (first boundary jump 3.75 deg against 1.25 deg per 60 fps frame), an even turn, and an end wobble of about 2 deg out and back twice. RECONSTRUCTED. The three sources count differently: the visible boundary jumps last three rows (NM-T01 Q6), the rate `w` is within 4 percent of the cap after four rows and within 2 percent after five (nm-u16, about 4 ticks); both RECONSTRUCTED from the same formula.

**Jitter goes straight into the drawn yaw.** The drawn yaw at a row's arrival is always the previous row's yaw. If the gap before a row is `100 + j` ms, the yaw has run on for `j` ms at `w`, and snaps back by about `w * j` at the arrival:

| Arrival gap | Drawn step at the arrival, mid-turn |
|---|---|
| 110 ms | about 1.1 deg back |
| 150 ms | about 5.5 deg back, then about 6-7 deg forward when the next row comes 50 ms later |
| 200 ms (one row lost, or a 100 ms server stall) | about 11 deg back: one cap step |
| 300 ms (stall of two ticks; after it the server sends only one cap step) | about 22 deg back |

RECONSTRUCTED from the ORIGINAL CLIENT VERIFIED formula. The arrival time is a client clock read in the position handler (`FUN_00e68a30`, NM-T01 Q3); if the client handles packets once per rendered frame, the arrival gap is quantized to the frame time (33 ms at 30 fps, about 3.6 deg of jitter at the cap rate). STRONGLY INFERRED that packets are handled per frame; not traced.

**TurnInPlace on a 100 ms step with no velocity** (NM-T02 Q3, Q5):

- Filter speed under 30 UU/s: the node has weight. Each frame's yaw delta is added to `YawOffset`; the root is counter-rotated, so the legs stay put, and the torso twists toward the new heading, fully at 90 degrees. ORIGINAL CLIENT VERIFIED.
- Under 90 degrees accumulated: no clip. The legs never catch up while the NPC stands; the offset is cleared only when the node's weight drops (movement at 30 UU/s or more) or it is disabled. ORIGINAL CLIENT VERIFIED (reset rule), STRONGLY INFERRED (the weight drop on movement).
- Past 90 degrees: `sTurnR` or `sTurnL` (crouched `cTurnR`/`cTurnL`, 0.833 s) plays and unwinds 90 degrees at about 108 deg/s, nearly the server cap of 110 deg/s, so a long turn plays clip after clip. ORIGINAL CLIENT VERIFIED (trigger, rate), RECONSTRUCTED (back-to-back clips).
- A step of 11 degrees in a row never snaps (the yaw snap does not exist; the position snap needs 2500 UU/s). ORIGINAL CLIENT VERIFIED.

`DirDegreesPerSecond` 900 (NM-T04 § 1.3) is a client blend rate inside `SGWAnim_BlendByDirection`, which picks forward, strafe or back clips from the angle between Velocity and facing. It does not limit or smooth the pawn's yaw and is not a server rate. ORIGINAL CLIENT VERIFIED (property), STRONGLY INFERRED (role: the decision body is NM-T04 U2).

## Q3: which of these could produce a visible step

None is shown to be the cause. Each row names the artefact it would produce, so a lab run can tell them apart.

| # | Candidate | Visible artefact | When | Label |
|---|---|---|---|---|
| C1 | **Arrival jitter and lost rows** (Q2 table): no render delay, so every late row shows as a back-snap of `w * lateness` and a forward jump after | **stutter / step**: back-and-forth jumps of 1 to 11 degrees at row arrivals, irregular | any turn, worse on a loaded network or client | RECONSTRUCTED (mechanism ORIGINAL CLIENT VERIFIED) |
| C2 | **Server stall**: no rows during a stall; the next row carries only one cap step (`facing_tick` ignores `step_scale`) | **overshoot then snap back** of about 11 degrees per missed tick, then a slow patch | after a slow tick (the tick-timing WARN rows) | CURRENT CIMMERIA IMPLEMENTATION (code), RECONSTRUCTED (artefact) |
| C3 | **Pre-turn hold** (`pre_turn_hold`, D-NM55): walk stops dead, yaw turns until within 35 degrees, then the walk resumes | **pause / hold**: a stop-and-turn of about 0.6 s on a 90 degree corner (nm-u16 (b), ticks 12-16), a 1.4 s hold before a chase is measured only for the ScavDog body 76 (nm-u16 (d), 14 hold ticks); the humanoid 1380 did not chase in that run, so its chase hold is not measured | walk leg changes over 35 degrees; chase start (humanoid not measured) | CURRENT CIMMERIA IMPLEMENTATION, TEST ONLY |
| C4 | **Twist without leg catch-up**: a hold turns about 55-66 degrees, under the 90 degree clip threshold, so the legs stay planted and only the torso turns; when the walk starts the offset is cleared as the node blends out | **leg pop**: the legs swing into line at walk start, in the 0.2 s `BlendDownTime` | every corner the hold handles; standing turns of 90 degrees or less | STRONGLY INFERRED (NM-T02 rules); the leg swing itself RECONSTRUCTED |
| C5 | **Crab walk after the hold**: the hold releases at up to 35 degrees heading error and the walk starts at full speed while yaw catches up over about 3 ticks | **foot slide**: the legs face 35 degrees off the path; under `DirTolerance` 40 the forward clip stays, so it reads as a diagonal slide, not a strafe | release tick of every hold; leg changes under 35 degrees while walking | CURRENT CIMMERIA IMPLEMENTATION (code), STRONGLY INFERRED (clip choice) |
| C6 | **Turning while walking**: speed is over 30 UU/s, TurnInPlace has no weight, the whole mesh turns with the yaw | **foot slide / pivot**: the walk cycle plays while the body rotates about its root | leg changes under 35 degrees | STRONGLY INFERRED |
| C7 | **Filter ramp and end wobble** | **overshoot**: about 2 degrees past the target, back, again (Q2 table); a slightly late start | every capped turn; dominant on short turns (a 30 degree turn is three rows, all ramp and wobble) | RECONSTRUCTED |
| C8 | **Clip vs cap mismatch past 90 degrees**: the 0.833 s clip unwinds at about 108 deg/s; the clip fires about 0.8 s into the turn plus the one-row filter lag | **step**: the legs catch up in 90 degree jumps (one or two clips), the classic "upper body first, lower body follows" | standing turns over 90 degrees | RECONSTRUCTED from ORIGINAL CLIENT VERIFIED rules |
| C9 | **Turn cut by movement before 90 degrees** (NM-T02 R2-timing): movement at 30 UU/s or more resets the offset | **leg pop** as C4, but mid-turn | attack facing (nm-u16 (c): yaw lands and launch on the same tick) | STRONGLY INFERRED |
| C10 | **Byte quantization**: 7/8-byte alternation | a 0.5 degree back-step about every fifth or sixth row (rows 3, 9, 14 of the 180 degree turn) | always | RECONSTRUCTED; small |
| C11 | **The 0x4001 fold / yaw seam** (NM-T01 Q2) | a fast reverse spin for one row | a turn that crosses the decoded seam | RECONSTRUCTED; seam UNRESOLVED |
| C12 | **One-shot attack sequences** on the TurnInPlace weight | unknown | attacks during a turn | UNRESOLVED (NM-T02 Q8 row 6) |
| C13 | **Leash return facing snap**: the arrival or snap writes `spawn_direction` at once | **snap**: one-tick turn of up to 180 degrees, then the filter extrapolates and wobbles (Q2 table, row 1 behaviour with a large delta; a delta over about 90 degrees is folded wrongly, NM-T01 Q2) | an NPC that walked or snapped home after a leash | CURRENT CIMMERIA IMPLEMENTATION (code), RECONSTRUCTED (artefact) |

### Reconciliation with nm-u16

nm-u16-rotation.md line 57 predicts "a visible step train of 17 steps of about 11 deg, each 100 ms apart ... with no ramp in the displayed angle", and line 56 says the filter "does not overshoot the sent yaw". Both disagree with the NM-T01 Output formula, which draws `previous yaw + w * e` every frame: with even arrivals the drawn yaw moves every frame and only the first three boundaries jump (Q2 table), and with `w > 0` after the last moving row the drawn yaw passes the sent yaw. RECONSTRUCTED (computed from ORIGINAL CLIENT VERIFIED). A step train like the one nm-u16 describes would appear only if the rows arrive unevenly (C1, C2) or the filter is not the writer; the filter being the writer is ORIGINAL CLIENT VERIFIED for mobs (NM-T01). nm-u16 is not edited here (R9).

## Q4: what a lab run must measure

Input to the J3 V-row. One body per run (a Jaffa from the humanoid set in [turning-humanoid.md](../registry/turning-humanoid.md), by template and spawn id), standing still, then on a patrol path, with and without combat stance.

| # | Measure | Source | Separates |
|---|---|---|---|
| M1 | Server row yaw byte and send time per tick for the NPC | the `wire.firehose.aoi_position` full row in the base world-entry log (every row, files only, with the log level that target needs; the SigNoz `wire.out.avatar_update` sample is 1 in 101 and cannot be raised per entity), plus the tick-timing rows | C2 (gaps, stalls) from client-side causes |
| M2 | Client arrival time of each row for that entity | client receive telemetry or a packet capture at the client host | C1 (jitter, loss): the arrival gap distribution |
| M3 | Drawn pawn yaw per rendered frame (`pawn+0xEC`) and the frame time | client telemetry (a read-only probe, not x64dbg here) | C1, C2, C7, C10: back-snaps line up with late rows, wobble size at the end |
| M4 | Filter speed and the BlendBySpeed band per frame | client telemetry | C4-C6, C9: whether TurnInPlace had weight |
| M5 | `YawOffset`, the TurnInPlace clip played (`sTurnR`/`sTurnL`/`cTurnR`/`cTurnL`) and its start time | client telemetry of the turn node | C4, C8, C9 |
| M6 | Root (feet) yaw against pelvis or spine yaw per frame | bone transforms, or video at 60 fps with a top-down camera | C4, C5, C6: leg pop vs slide vs pivot |
| M7 | Hold duration in ticks and the heading error at release | server `pre_turn_hold` events | C3, C5 |
| M8 | Turns of 30, 45, 90, 135 and 180 degrees standing; 45 and 90 degree corners walking | scripted by the J3 fixture | short-turn wobble (C7) vs long-turn clips (C8) |

A step that lines up with late or lost rows (M2 vs M3) is C1/C2. A step at the release tick with the legs swinging (M6, M7) is C4/C5. A step about 0.9 s into a standing turn with a clip start (M5) is C8. A pause with no yaw change on screen and velocity zero is C3. The video alone cannot separate C1 from C4; M2 and M3 are required.

No global change to the AI frequency is proposed (Addendum 8 § 14). The turn rate stays (D-NM90).

## Answers

- **Q1:** One unreliable avatarUpdate per NPC per witness every 100 ms tick, unconditionally while in AoI, sent at the start of the tick after `facing_tick`/`pre_turn_hold` changed the yaw by one cap step (about 11 deg, one byte, 7 or 8 wire steps); the 2 s AI tick only sets goals; a stall sends nothing and then one cap step (`message_loop.rs` 107, 241-252; `cell-world aoi.rs` 364-382; `base aoi.rs` 286-327). CURRENT CIMMERIA IMPLEMENTATION.
- **Q2:** The `SGWAvatarFilter` extrapolates the previous row's yaw at `w = (2d/dt + w_old)/3`, reaching about 110 deg/s after about 4 rows, with no render delay and no yaw snap; a 100 ms step with no velocity is drawn smoothly, the TurnInPlace node holds the legs and twists the torso, and a clip plays only past 90 degrees accumulated under 30 UU/s. ORIGINAL CLIENT VERIFIED (mechanism), RECONSTRUCTED (numbers).
- **Q3:** Candidates, none confirmed: arrival jitter or lost rows (stutter, RECONSTRUCTED), server stalls (overshoot and back-snap, RECONSTRUCTED), the pre-turn hold (pause, CURRENT CIMMERIA IMPLEMENTATION), twist without leg catch-up then leg pop (STRONGLY INFERRED), crab walk after release and turning while walking (foot slide, STRONGLY INFERRED), filter end wobble (about 2 deg overshoot, RECONSTRUCTED), 90 degree clip steps on long standing turns (RECONSTRUCTED), a leash-return facing snap (RECONSTRUCTED); `DirDegreesPerSecond` 900 is a client blend rate, not a server rate. UNRESOLVED which one players see.
- **Q4:** Measure server row times and bytes, client arrival times, drawn yaw per frame, filter speed, TurnInPlace offset and clip, feet-vs-pelvis yaw, and hold duration, over 30-180 degree standing turns and 45/90 degree walk corners (table M1-M8). PROPOSAL.

## What this does not settle

- Which candidate is the step a player reported on December 7: player-reported evidence, not measured. UNRESOLVED until M1-M8 run.
- Whether the client handles packets once per frame (the arrival-time quantization in Q2). Not traced in `SGW.exe`.
- Whether the base or Mercury coalesces two ticks' rows into one datagram, which would give `dt = 0` and a dropped row (NM-T01 Q2). Not traced.
- The decoded yaw seam and the 0x4001 fold for turns across it (NM-T01 open question).
- How the TurnInPlace offset leaves the legs when the node blends out over 0.2 s (C4): the Rotator weight ratio was not modelled frame by frame.
- One-shot attack sequences and TurnInPlace weight (NM-T02 Q8 row 6).
- Remediations (for example softened first and last steps, a release gate nearer 0 degrees, or sending yaw on the same tick it changes) are out of scope here; any of them belongs to a packet that the architect assigns, within D-NM90 and Addendum 8 § 14.