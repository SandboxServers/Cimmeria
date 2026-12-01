# How the client turns a remote NPC from yaw rows (NM-T01)

> **Diataxis type**: reference (evidence record)
> **Audience**: NM-T06 (the server row shape for NPC turns), the movement advisor, and whoever picks up U5 in [titan-restoration.md](titan-restoration.md)
> **Scope**: static reads only: headless Ghidra decompiles of `SGW.exe`, the script text embedded in the shipped `SGWGame.u`, the donor UE3 source, and the repo. Nothing was run on a live client. Every result is `TEST ONLY / NOT TESTED LIVE`.
> **Campaign**: [npc-combat-master](../README.md). Packet: NM-T01 (docs only, no code, no seed).

## Summary

- Remote NPCs and remote players are smoothed by `USGWAvatarFilter`, not by `BWAvatarFilter` or `BWNPCFilter`. Both native construction sites (`FUN_00d31790` for mobs, `FUN_00e07030` for players) build the SGW class. ORIGINAL CLIENT VERIFIED.
- The filter neither interpolates between rows nor sets yaw on arrival. It **extrapolates**: the rendered yaw is the *previous* row's yaw plus a damped angular rate multiplied by the time since the *newest* row arrived. ORIGINAL CLIENT VERIFIED.
- The rate is `w = (2·Δyaw/dt + w_old) / 3`, constants `2.0` at `0x01816a84` and `0.33333` at `0x01903cd4`. There is **no clamp** on the rate or on the extrapolation time. The "clamp" in `position-updates.md` is a one-step fold by `0x4001` (about 90 degrees), which is not a full wrap. ORIGINAL CLIENT VERIFIED.
- There is **no render delay** in the SGW filter. Rows are stamped with the client clock when they arrive, and `Output` reads the same clock. The 0.1 to 1.0 s latency window belongs to the BW filters. The client builds no BW filter at any native site, and the shipped `SGWGame.u` script text creates no filter (Q5). ORIGINAL CLIENT VERIFIED.
- The teleport test (`2500.0` at `0x01e69c90`) is on position speed only. Yaw never triggers a snap. ORIGINAL CLIENT VERIFIED.
- U5: the filter writes `Rotation.Yaw` straight into the actor and nothing in the filter or its callers reads `RotationRate`. The donor UE3 `APawn::physicsRotation` returns at once when the pawn has no Controller. Narrowed, not closed: STRONGLY INFERRED that remote pawns are not turned at `RotationRate`.
- Q6 verdict for NM-T06: **(a), today's capped steps, is the row shape the filter renders as one smooth turn**, after a two to three row ramp, one row behind. Every shape fails across the yaw seam (Q2); NM-T06 must find where the seam is. (b) one final-yaw row renders as a fast partial turn, a jump, and a decaying wobble. (c) only matters as "keep `dt` uniform". The visible steps are the ramp at the start and the overshoot at the end, which matter most on short turns. STRONGLY INFERRED from the recovered formula; not lab-confirmed.

## The classes and who builds them

| Class | StaticClass | Size | Built by | Status |
|---|---|---|---|---|
| `USGWAvatarFilter` | `FUN_00e82f30` (`BWFilter.cpp` line 0x278, name `L"SGWAvatarFilter"`) | 0x230 | `FUN_00d31790` (`GameMob.cpp` lines 0x3b, 0x40), `FUN_00e07030` (`GamePlayer.cpp` lines 0x4a, 0x4e) | ORIGINAL CLIENT VERIFIED |
| `UBWAvatarFilter` | `FUN_00e82d10` | | only the class registration `FUN_00c66120`; no script creator found in `SGWGame.u` | ORIGINAL CLIENT VERIFIED |
| `UBWNullFilter` | `FUN_00e82c40` | | only `FUN_00c66120` | ORIGINAL CLIENT VERIFIED |

C15 for the BW classes: `not found by the searches performed` for any construction site. Searched: all xrefs to the three StaticClass functions in `SGW.exe` (headless Ghidra, read only, project copy in the scratchpad), and the `SGWGame.u` script text for `BWAvatarFilter`, `BWNullFilter` and `Filter` assignments (Q5).

The mob construction site `FUN_00d31790` creates the filter through `T_StaticClass_130(FUN_00e82f30())`, calls pawn vfunc `+0x1d0 (1, 0, 0, 1.0)`, clears pawn `+0x1e4` bits `0x10000` and `0x2000`, sets pawn `+0x74 |= 0xc000`, sets filter `+0x21c |= 4`, then links both ways: filter `+0x3c` = pawn, pawn `+0x394` = filter. ORIGINAL CLIENT VERIFIED.

The constructor `FUN_00e82a30` sets the vtable to `0x019e23c4` (the BW one is `0x019e2054`), sets bit 1 of `+0x21c` (the reset flag, so the first row snaps), zeroes the latency fields and the frames, asserts a frame count above 4 (`BWFilter.cpp` line 0x1ac), and sets `TopIndex = 7`. ORIGINAL CLIENT VERIFIED.

Vtable slots: `Input` at vt `+0x10c` (`0x019e24d0` → `FUN_00e81970`), `Output` at vt `+0x110` (`0x019e24d4` → `FUN_00e81dc0`), `Reset` at vt `+0x114` (STRONGLY INFERRED from the caller in `FUN_00e688c0`). ORIGINAL CLIENT VERIFIED for the first two.

### Frame layout

From the script text embedded in the shipped `SGWGame.u` (`Working\SGWGame\Content\FRScript\SGWGame.u`, 177888 bytes, dated 2009-06-30): `class SGWAvatarFilter extends BWFilter native;` with the struct `SGWUpdateFrame`. Frame `i` is at `this + 0x40 + i·0x38`. The offsets match every field access in `Input` and `Output`. ORIGINAL CLIENT VERIFIED.

| Offset | Field | Offset | Field |
|---|---|---|---|
| `+0x00` | Time | `+0x24` | Yaw (int) |
| `+0x04` | SpaceID | `+0x28` | YawVelocity (float) |
| `+0x08` | vehicleID | `+0x2c` | PitchVelocity (float) |
| `+0x0c` | Location (3 floats) | `+0x30` | Pitch (int) |
| `+0x18` | Velocity (3 floats) | `+0x34` | Physics |

There is no Roll field. Only three frames are used: slot 0 newest (`DAT_01ef26f0` = 0), slot 1 previous (`DAT_01e69c98` = 1), slot 2 output (`DAT_01e69c94` = 2). The three globals are only read, never written (all xrefs are in `Input` and `Output`). ORIGINAL CLIENT VERIFIED.

Reconciliation: [position-updates.md](../../../protocol/position-updates.md) line 385 puts yaw at frame `+0x28`. The script struct and the code put yaw at `+0x24` and YawVelocity at `+0x28`. That doc is not edited here; the doc-update follow-up is listed at the end.

## Q1: interpolate, or set on arrival? Which fields carry yaw?

**Answer: neither. It extrapolates from the previous row.** Label: ORIGINAL CLIENT VERIFIED. C15: n/a (code, not an asset) (the `SGW.exe` code that runs for mobs).

`Output` (`FUN_00e81dc0(this, now)`, `BWFilter.cpp` line 0x213) runs only when `slot0.Time − slot1.Time > 0` and `e = now − slot0.Time > 0`. It then writes:

```text
Location = slot1.Location + slot2.Velocity · e
Yaw      = (int)(slot2.YawVelocity   · e + slot1.Yaw)
Pitch    = (int)(slot2.PitchVelocity · e + slot1.Pitch)
Velocity = slot2.Velocity ; Physics = slot1.Physics
```

(paraphrased pseudocode). The writes go to actor `+0xdc` (Location), `+0xf4` (Velocity), `+0xec` (Rotation.Yaw), `+0xe8` (Rotation.Pitch) and `+0x58` (Physics), bracketed by actor vfuncs `+0x170` and `+0x174`. The actor offsets are the UE3 `AActor` layout: STRONGLY INFERRED from the write pattern.

So at the moment row `k` arrives, the drawn yaw is row `k−1`'s yaw. The filter never reads the newest row's yaw at draw time; it only uses it to update the rate.

Fields: yaw is the row's yaw (frame `+0x24`), pitch is the row's pitch (frame `+0x30`). Roll is not stored and not written by the filter. `Input` receives the angles from the position-update handler `FUN_00e68a30` (argument order `this, t, space, vehicle, x, y, z, vx, vy, vz, pitch, yaw, ?, physics`). ORIGINAL CLIENT VERIFIED.

## Q2: the damping, the clamp and the per-frame formula

**Answer: one damped rate, a one-step fold, no clamp.** Label: ORIGINAL CLIENT VERIFIED. C15: n/a (code, not an asset).

`Input` (`FUN_00e81970`, `BWFilter.cpp` line 0x1b1), for a row at time `t` that is not a snap:

```text
dt = t − slot0.Time            ; dt == 0 → row dropped
slot1 ← slot0 (time, space, vehicle, velocity, yaw, pitch, physics)
slot1.Location ← slot2.Location            ; the drawn position
slot2.Velocity = (slot1.Velocity + 2.0 · (newPos − slot1.Location) / dt) · 0.33333
d = yaw − slot1.Yaw
if d >= 0x4002: d −= 0x4001
if d < −0x4001: d += 0x4001
slot2.YawVelocity = ((float)(d · 2) / dt + slot2.YawVelocity) · 0.33333
(the same for pitch, against slot1.Pitch)
slot0 ← the new row
```
`slot0.Velocity` is the velocity of the wire row copied into slot 0 at the last step of the pseudocode (STRONGLY INFERRED: the step copies the row, and the Output path reads only slot2); slot 1 receives it at the first step, and `slot2.Velocity` is the filter output.

| Address | Value | Use |
|---|---|---|
| `0x01816a84` | 2.0 | weight of the new sample (position) |
| `0x01903cd4` | 0.33333 | damping divisor (position and angles) |
| `0x01e69c90` | 2500.0 | teleport speed (Q4) |
| `0x01e69c94`, `0x01e69c98`, `0x01ef26f0` | 2, 1, 0 | output, previous and newest slot |

The angle path uses the integer `d · 2` rather than the `2.0` constant; the effect is the same.

Per frame: `yaw(now) = slot1.Yaw + w · (now − slot0.Time)`, with `w = (2·Δ/dt + w_old) / 3`. The steady state for a constant `Δ/dt` is `w = Δ/dt`, so the filter converges on the true rate with a `1/3` memory per row.

There is **no clamp**:

- `e = now − slot0.Time` has no upper bound. If rows stop, the yaw keeps turning at the last `w` forever.
- `w` has no upper bound.
- The only bound on `d` is the fold. It subtracts or adds `0x4001` (16385, about 90 degrees) once. A delta over about 90 degrees is not brought into range. The int yaw is made by `FUN_0084a9d0` (0x0084a9d0, called from `BW_client_entity_manager_6` 0x00dd1650 line 182): `(int)(yawRadians * 10430.378)`, where 10430.378 (`0x4622f983` at `0x018cafcc`) is 65536 / 2 pi; pitch and roll use the negated constant at `0x018cafd0`; truncation, no wrap. ORIGINAL CLIENT VERIFIED. The filter therefore sees a signed rotator unit, and a turn across the end of the decoded yaw range arrives as a delta near 65536, which the single fold leaves near 49150. That gives a rate near 3.3e5 units/s (about 1800 deg/s) for one row. RECONSTRUCTED from the formula; not lab-confirmed. Where the decoded yaw range ends (the 8-bit wire decode upstream of `BW_client_entity_manager_6`) was not traced: UNRESOLVED, searched: xrefs to 0x00dd1650 (data only, vtable slots 0x019aaeec and 0x019ce99c).

Reconciliation: [position-updates.md](../../../protocol/position-updates.md) lines 418-427 describe this as `clamp(newYaw − storedYaw, −0x4001, 0x4001)`. The code is a single fold, not a clamp, and the "damping factor < 1.0" at `0x01816a84` is 2.0.

## Q3: render delay, cadence, and a worked 60 fps example

**Answer: no render delay; the filter assumes nothing about cadence and uses each row's own `dt`.** Label: ORIGINAL CLIENT VERIFIED for the mechanism, RECONSTRUCTED for the worked numbers. C15: n/a (code, not an asset).

Time source: `FUN_00e68a30` (position update) calls `Input` (vt `+0x10c`) with `FUN_00c6e220(Mercury__unknown_00c6f870())`, a client clock read on arrival. `FUN_00e79f70` (per tick) calls `Output` (vt `+0x110`) with the same clock. A server timestamp is not used. `FUN_00e68670` (set position) and `FUN_00e688c0` call `Reset` (vt `+0x114`) with `now − _DAT_019d5e88`; the value of `_DAT_019d5e88` was not read. ORIGINAL CLIENT VERIFIED.

`FUN_00e79f70` (Output) does nothing when pawn vfunc `+0x3b0` returns nonzero or pawn `+0x70 & 0x200000` is set. `FUN_00e68a30` returns without writing when the `0x200000` bit is set, sends the position through the object at pawn `+0x1d0` (via `FUN_00e69690`) when `+0x3b0` returns nonzero, and writes the actor directly only when the pawn has no filter (`+0x394` is 0). STRONGLY INFERRED: the first two are the local-control or attached cases.

So `dt` is the gap between arrivals on the client, and network jitter feeds straight into `w`. The only delay is structural: the drawn yaw starts from the previous row, so a turn is drawn about one row (100 ms) late.

The 0.1 to 1.0 s latency window in [client limits: timing](../../../client/limits/timing.md) (rows 17-18) and in [client-combat-timing.md](client-combat-timing.md) line 14 is the `BWAvatarFilter::Output` latency (`FUN_00e824f0`, `0.3` s/s convergence at `0x01e69c80`, floor `0.1` at `0x01e69c84`, ceiling `1.0` at `0x01e69c88`). That class is not built (see the table above), so the window does not apply to NPCs or remote players.

### Worked example: 2000 units every 100 ms at 60 fps

Server: `NPC_TURN_RATE_UNITS_PER_SEC = 20000.0` (`crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs`), so a 100 ms row moves yaw by 2000 units (10.99 degrees). CURRENT CIMMERIA IMPLEMENTATION. Assumptions: rows arrive exactly 100 ms apart, the NPC was at rest (`w = 0`), frames at `e = 0, 1/60, …, 5/60` after each arrival, and rows keep arriving with the final yaw after the turn. RECONSTRUCTED. Yaw units are the filter's signed rotator units, 65536 per turn (Q2), so 2000 units is 10.99 degrees.

`w_k = (40000 + w_{k−1}) / 3`:

| Row | Row yaw | `w` (u/s) | Drawn at arrival | Drawn at last frame before next row (`e = 5/60`) | Step at the next arrival (per frame) |
|---|---|---|---|---|---|
| 1 | 2000 | 13333 | 0 | 1111 | +889 |
| 2 | 4000 | 17778 | 2000 | 3481 | +519 |
| 3 | 6000 | 19259 | 4000 | 5605 | +395 |
| 4 | 8000 | 19753 | 6000 | 7646 | +354 |
| 5 | 10000 | 19918 | 8000 | 9660 | +340 |
| steady | | 20000 | | | +333 |

A normal frame inside a row moves `w/60` units: 222, 296, 321, 329, then 333. The boundary step is `2000 − w·(5/60)`. In degrees the first boundary frame jumps 4.9 degrees against 1.2 degrees for its neighbours, the second 2.9 against 1.6, the third 2.2 against 1.8. From the fourth row on the motion is even. RECONSTRUCTED.

The end of the turn, with the last moving row at yaw `Y` and later rows repeating `Y` (`Δ = 0`):

| Row | `w` | Drawn over the row | Step at the next arrival |
|---|---|---|---|
| first repeat | 6667 | `Y` → `Y + 556` | −556 (back) |
| second repeat | 2222 | `Y` → `Y + 185` | −185 |
| third repeat | 741 | `Y` → `Y + 62` | −62 |

So the NPC overshoots by about 3 degrees, snaps back, overshoots by 1 degree, snaps back, and settles after about four rows. If rows stop after the last moving row instead, the yaw keeps turning at 20000 u/s with no limit until the next row. Whether Cimmeria keeps sending rows for an NPC that has stopped turning was not checked; NM-T06 should check it. RECONSTRUCTED.

## Q4: the snap threshold and `DAT_01e69c90`

**Answer: `DAT_01e69c90` = 2500.0, a position speed; yaw has no snap.** Label: ORIGINAL CLIENT VERIFIED. C15: n/a (code, not an asset).

In `Input`, a row snaps when `|newPos − slot2.Location| / dt > 2500.0` or when the reset bit (`+0x21c` bit 1) is set. `slot2.Location` is the drawn position, so the test measures against what is on screen, not the last row. On a snap all three slots take the row's position, velocity, physics, space, vehicle, yaw and pitch, both angular rates are zeroed, the actor is written directly (between vfuncs `+0x170` and `+0x174`), and the reset bit is cleared.

The yaw delta is not part of the test, so no yaw change, of any size, snaps. A yaw change only snaps when it rides on a position jump over 2500 units/s, or after a `Reset` (the first row, and `FUN_00e68670` set-position). Bit 2 of `+0x21c` (value 4, set by the mob constructor) is not read by `Input` or `Output`. STRONGLY INFERRED: it is the script `bDropFilter` flag, read elsewhere or not at all.

## Q5 (U5): does a remote pawn's yaw also go through `RotationRate`?

**Answer: not in the filter path; the UE3 physics path probably skips it. Narrowed, not closed.** Labels below. C15: `not searched exhaustively`.

What is verified (ORIGINAL CLIENT VERIFIED):

- `Output` writes `Rotation.Yaw` at actor `+0xec` directly. Neither `Input`, `Output`, `FUN_00e68a30`, `FUN_00e68670`, `FUN_00e688c0` nor `FUN_00e79f70` reads a `RotationRate` field.
- The shipped `SGWGame.u` script text names `RotationRate` only inside `PawnRotationRate`, a transient AnimNode variable fed from `LastPawnYaw` (an animation input, not a turn limit). No script assigns `RotationRate`, `Filter`, or calls the filter. That partly corrects [straegis-titan-animation-path.md](../../../reverse-engineering/findings/straegis-titan-animation-path.md), which says the package has no `RotationRate` name; the name exists, but only in that AnimNode variable.

What is inferred (STRONGLY INFERRED, from the donor UE3 source at `Editor-download\extracted\Development\Src\Engine\Src\UnPhysic.cpp`, a reconstructed donor tree, not the shipped build):

- `AActor::performPhysics` calls `physicsRotation` only when `RotationRate` is non-zero and Physics is not `PHYS_Interpolating` (lines 353-356). `APawn` calls it unless Physics is `PHYS_RigidBody` or `PHYS_Interpolating` (lines 434-436).
- `APawn::physicsRotation` (line 562) returns at once when the pawn has no `Controller`, and otherwise turns toward `DesiredRotation`, not toward the filter's value. A remote BigWorld pawn has no client Controller in this design (the server drives it). So even if physics runs, it does not turn the pawn at `RotationRate`.
- If a remote pawn did have a Controller, `physicsRotation` would pull `Rotation` toward `DesiredRotation` after the filter wrote it, and the two would fight. Nothing seen suggests that happens.

Searches made: xrefs from the filter and its four callers; the `SGWGame.u` text for `RotationRate`, `Filter` and `physicsRotation`; a name search for `physicsRotation` in `SGW.exe` (no named function found: the symbol is not in the binary's names). What would close U5: locate the shipped `APawn::physicsRotation` by its `fixedTurn` call pattern and confirm the null-Controller return, or a lab read of a remote mob's `Controller` pointer. `re/titan-restoration.md` is not edited (T01-2).

## Q6: which row shape renders as one smooth turn (input to NM-T06)

**Answer: (a).** Label: STRONGLY INFERRED from the recovered formula; not lab-confirmed. C15: n/a (the renderings below are computed, not observed; RECONSTRUCTED).

| Shape | What the filter draws | Smooth? |
|---|---|---|
| (a) capped steps, 2000 u per 100 ms | Converges on 20000 u/s. Boundary steps of 4.9, 2.9, 2.2 degrees on the first three rows, then even. Overshoot of about 3 degrees then about 1 degree at the end, if rows keep coming. | **Yes, after a two to three row ramp**, drawn one row late, except for a turn that crosses the end of the decoded yaw range (Q2), which renders as a fast reverse spin in all three shapes. |
| (b) one row with the final yaw `D` | `w = 2D/(3·dt)`: for `D` = 90 degrees, 600 deg/s for one row, which covers 60 degrees, then a 30 degree jump at the next row, then an overshoot of 20 degrees, snap back, 7 degrees, and so on. Turns over about 90 degrees are folded wrongly (Q2). | **No.** A fast partial turn, a jump and a wobble. |
| (c) a different cadence | Only `Δ/dt` and the uniformity of `dt` matter. Uneven arrival gaps make `w` jump from row to row. A slower cadence makes each ramp and overshoot step larger. A faster tick is out of scope (her § 7.3). | Only as "keep `dt` uniform". |

Why she still sees steps with (a) (hypotheses for NM-T06, all STRONGLY INFERRED, none tested):

1. Most combat turns are short. A 30 degree turn is three rows, which is all ramp and overshoot.
2. Rows that arrive unevenly (two in one frame, or a late one) give a `dt` far from 100 ms and a rate spike; a `dt` of 0 drops the row. timing.md row 23 already advises the server to coalesce rows to the latest per entity per bundle; NM-T06 should apply that.
3. If the server stops sending rows once the yaw stops changing, the last rate keeps turning the NPC until the next row, and then it snaps back.
4. A wire angle quantised to 256 steps per turn (see [mercury memory](../../../../.claude/agent-memory/game-archaeology-specialist/mercury-section-2-live-capture-findings.md)) alternates 7 and 8 steps per row, which adds about 0.4 degrees of jitter at each boundary. Small.

Server-side options within (a), for NM-T06 to weigh (RECONSTRUCTED, not tested): keep the 100 ms cadence; keep sending the final yaw for at least four rows after a turn; and soften the ends, for example a smaller first step and a shrinking last two steps, to cut the ramp jump and the overshoot. The boundary step is `(Δ_k − w_{k−1}·dt)/3`, so a first step at half size roughly halves the first jump.

## Q7: what the original `yawID` controller sent

**Answer: the controller's output is not recorded anywhere in the repo.** Label: EARLIEST LEGACY DATA for the property and method, STRONGLY INFERRED for the mechanism. C15: `not found by the searches performed` for the controller's behaviour.

- `entities/defs/SGWMob.def` lines 21-25: `yawID`, type `CONTROLLER_ID`, `CELL_PRIVATE`, comment "ID of the yaw controller we're using to rotate". EARLIEST LEGACY DATA.
- `entities/defs/SGWMob.def` lines 730-733, under `<CellMethods>`: `setYawRotation(FLOAT aAngle, FLOAT aSpeed)`. So the original server turned a mob toward an angle at a speed. EARLIEST LEGACY DATA.
- `entities/defs/SGWMob.def` line 8 leaves out `<Volatile/>` on purpose, inheriting the volatile `yaw`/`pitch`/`roll` set of `SGWEntity.def` lines 10-15. EARLIEST LEGACY DATA.
- `deprecated/python/` has no `yawID`, `setYawRotation` or yaw rotator use. Its yaw uses are teleport and `moveTo` arguments (`cell/SGWSpawnableEntity.py:271-287`, `cell/SGWPlayer.py:593-606`). That tree is the Atrea reimplementation, not the 2009 server. C15: `not found by the searches performed` (searched: `deprecated/python/` for `yawID`, `setYawRotation`, `YawRotator`).
- STRONGLY INFERRED (BigWorld engine practice, not SGW evidence): a cell yaw controller changes the entity's direction a little on every cell tick, and the cell sends the new direction in its normal volatile position update. On that reading the original server sent shape (a): capped steps at the cell's update rate, with the step size set by `aSpeed`. The `aSpeed` values the original AI used are not known.

Searches made: `git grep -i "yawID|yaw_id|setYawRotation|YawRotator"` over `deprecated/`, `entities/`, `docs/` and `crates/` in this worktree; `git grep -i yaw` over `deprecated/*.py` and `entities/defs/`.

## Trees read

| Tree | Use | C15 status |
|---|---|---|
| `SGW.exe` (2009 client, headless Ghidra, read-only project copy) | all function and constant reads | `confirmed original asset` |
| `Stargate Worlds-QA\Working\SGWGame\Content\FRScript\SGWGame.u` | script text: filter classes, frame struct, `RotationRate` names | `confirmed original asset` |
| `Editor-download\extracted\Development\Src\` | `BWFilter.uc` family (no SGW class), `UnPhysic.cpp` | `original asset in another distribution` for UE3 engine source; the SGW filter scripts there are inert donor stubs (`SGWGame.cpp` line 153) |
| this worktree: `entities/defs/`, `deprecated/python/`, `docs/`, `crates/` | Q7, the server cap, prior docs | `confirmed original asset` (`entities/defs/`, EARLIEST LEGACY DATA); `not found by the searches performed` (`deprecated/python/` for `yawID`, Q7); n/a (`crates/`, CURRENT CIMMERIA IMPLEMENTATION) |

The client tree was read only; nothing was copied into the repo.

## Docs that disagree with this record

Not edited by this packet (outside its file list); listed for the doc-update map:

- [position-updates.md](../../../protocol/position-updates.md) lines 385, 418-427: yaw offset `+0x28` (is `+0x24`); "clamp" (is a single fold); "damping factor < 1.0" at `0x01816a84` (is 2.0).
- [client limits: timing](../../../client/limits/timing.md) rows 17-18 (render delay and convergence; rows 22-23 already record the fold and the same-timestamp drop, and this record agrees) and [client-combat-timing.md](client-combat-timing.md) line 14: the 0.1 to 1.0 s render delay belongs to the unused BW filter, not to remote NPCs.
- [client-entity-capacity.md](../../../reverse-engineering/findings/client-entity-capacity.md): its open question about which filter class an entity gets is answered: `USGWAvatarFilter` for mobs and players.
- [straegis-titan-animation-path.md](../../../reverse-engineering/findings/straegis-titan-animation-path.md): `RotationRate` exists in `SGWGame.u` as part of `PawnRotationRate`.

Reconciled by NM-T08 ([work packet](../work-packets-ad4a.md#nm-t08-older-yaw-path-docs-agree-with-nm-t01-and-nm-t04-docs)).

## Open questions

- The value of `_DAT_019d5e88` (the back-dating of `Reset`).
- Where the decoded wire yaw range ends (the 8-bit angle decode upstream of `BW_client_entity_manager_6`, reached through the two vtable slots that hold 0x00dd1650): it decides which heading is the seam in Q2.
- U5 closure: the shipped `APawn::physicsRotation` and the Controller of a remote mob.
- A lab capture of drawn yaw per frame during a server turn would confirm the Q3 tables. Not run (no lab use in this packet).
