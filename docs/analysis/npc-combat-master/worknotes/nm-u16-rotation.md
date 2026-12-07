# NM-U16 turn row shapes per body (TEST ONLY / investigation, NOT TESTED LIVE)

Packet: NM-U16 (`docs/analysis/npc-combat-master/work-packets-ad7.md` § 4.10). Harness: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/turn_rows.rs`, filter `turn_rows`. Rows are printed with `eprintln!` (`U16 <scenario> id=<template> n=<tick> ...`). Nothing in the runtime changed: `NPC_TURN_RATE_UNITS_PER_SEC` stays 20000, the facing tick 0.1 s, `PRE_TURN_HOLD_RAD` 35 deg, the aim tolerance about 15 deg (D-NM90 holds).

## Inputs (CURRENT CIMMERIA IMPLEMENTATION)

- Cap step per tick: `NPC_TURN_RATE_RAD_PER_SEC * 0.1` = 0.1917 rad (10.98 deg), `turn_rate.rs`.
- Bodies: 1380 `BS_JaffaMale.BS_JaffaMale`, 76 `MOB_ScavDog.BS_MOB_ScavDog`, 79 `MOB_StraegisTitan.BS_MOB_StraegisTitan`, 81 `MOB_AncientDrone.MOB_AncientDrone_BS` (`entity_templates.sql`, `entity_templates_debug_area_reference.sql`).
- The server has one turn rate and one hold for every non-rooted body. The four bodies print identical rows, so the rows below hold for all four. Per-body differences are not in the server; they come from the client tree (NM-T04) and are a D-NM91 question.

## Rows (player-independent harness, one AI pass and one facing step per tick)

| Scenario | Tick rows observed | Shape |
|---|---|---|
| (a) standing 180 deg, player astern | ticks 1-17: `d` = 0.1917 rad each, last tick 0.0736 | Yaw lands on pi at tick 17. Launch at tick 18 (aim within tolerance after the turn). |
| (b) walking 90 deg leg change (leg yaw pi/2, heading 0) | ticks 1-6: `hold=1`, `d` = 0.1917 each, no position change | Hold released at tick 7 (the leg is inside 35 deg). Position change 0.6 m at tick 8. Yaw settles at pi/2 at tick 9-10. Observed: only one 0.6 m step (tick 8), then the walk stopped; the cause is not established. UNRESOLVED harness artifact, not analysed here; the walk rows are not evidence of a full walk. |
| (c) attack facing, chasing, player at 135 deg, 14 m | yaw reaches 3pi/4 at tick 13-14 | Launch at tick 13, inside the 15 deg tolerance with a 0.0552 rad gap. Position change 0 (no nav path in the fixture). |

## Filter model (NM-T01, `re/remote-yaw-filter.md`)

`w = (2*dyaw/dt + w_old)/3`, no clamp, no render delay, dt = 0.1 s. Applied to the sent yaw of each row:

- Start (a): w goes 1.278, 1.704, 1.846, 1.894, 1.910, 1.915, then 1.917 (ticks 1 to 12). So the client velocity ramps over about 4 ticks (0.4 s) to the cap, then holds.
- Stop (a): w falls to 0.377 at tick 18 and 0.042 at tick 20. The filter does not overshoot the sent yaw; it decays within about 3 ticks of the stop.
- Predicted time to face: the sent yaw reaches the target at tick 17 (1.7 s); the filter velocity is near zero by tick 20 (2.0 s). A visible step train of 17 steps of about 11 deg, each 100 ms apart, is predicted, with no ramp in the displayed angle (the ramp lives in `w`, not in the yaw).
- Walk (b): the hold makes 6 ticks of pure rotation with no position change, then a 0.6 m step: a visible stop-and-turn, then a short walk. The filter ramp at the release is the same 4-tick ramp as (a).

Labels: the filter model itself is ORIGINAL CLIENT VERIFIED per NM-T01; the predicted steps above are STRONGLY INFERRED from it, TEST ONLY / NOT TESTED LIVE. No lab run was made.

Observed = the printed rows in the table above (yaw, delta, position, hold). Inferred = the filter velocities, the predicted steps and the coupling below. Nothing here is lab-observed.

## Coupling to travel heading (NM-T04)

The humanoid tree has turn-in-place nodes; the ScavDog tree has none (`re/movement-rotation-integration.md`). Turning in the server holds the NPC still for 6 ticks in (b), so a humanoid with a turn-in-place node would show a turn over the hold; a ScavDog would show a run clip drifting sideways for the same 6 ticks. The server rows cannot tell these apart: the coupling is STRONGLY INFERRED and needs V07 (lab, not run).

## Navigation yaw against attack yaw (addendum § 6.2)

- Navigation yaw wants the leg heading and holds until it is inside 35 deg (`PRE_TURN_HOLD_RAD`).
- Attack yaw wants the bearing to the target and launches inside about 15 deg (`NPC_AIM_TOLERANCE_RAD`), so it does not need the full turn: in (c) the launch came 4 ticks before the yaw settled.
- The two are not the same goal and the server keeps them apart (the facing goal is set by the AI pass, the hold by the movement tick).

## Per-body profile proposal (for D-NM91, not implemented)

| Body | Turn rate | Hold | Ramp | Label |
|---|---|---|---|---|
| 1380 humanoid | 20000 units/s (server, all bodies) | 35 deg | client filter, 4 ticks | CURRENT CIMMERIA IMPLEMENTATION (rate and hold); RECONSTRUCTED (a per-body split is a proposal) |
| 76 ScavDog | 20000 units/s | 35 deg | no turn-in-place node: whole-body yaw | STRONGLY INFERRED (NM-T04); PROPOSAL |
| 79 Titan | 20000 units/s | 35 deg | UNRESOLVED (no measured clip) | UNRESOLVED |
| 81 Ancient Drone | 20000 units/s | 35 deg | UNRESOLVED | UNRESOLVED |

Open: the rate is the same for all four in the server. A per-body rate needs D-NM90 to be reopened (owner gate); this packet does not change it.

## Checks

- `lane.ps1 cargo fmt -p cimmeria-cell`: status=ok exit=0
- `lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`: status=ok exit=0
- `lane.ps1 cargo nextest run -p cimmeria-cell turn_rows --no-capture`: status=ok exit=0, 3 passed