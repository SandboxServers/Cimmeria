# NM-U16 turn row shapes per body (TEST ONLY / investigation, NOT TESTED LIVE)

Packet: NM-U16 (`docs/analysis/npc-combat-master/work-packets-ad7.md` § 4.10). Harness: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/turn_rows.rs`, filter `turn_rows`. Rows are printed with `eprintln!` (`U16 <scenario> id=<template> n=<tick> ...`). Nothing in the runtime changed: `NPC_TURN_RATE_UNITS_PER_SEC` stays 20000, the facing tick 0.1 s, `PRE_TURN_HOLD_RAD` 35 deg, the aim tolerance about 15 deg (D-NM90 holds).

## Inputs (CURRENT CIMMERIA IMPLEMENTATION)

- Cap step per tick: `NPC_TURN_RATE_RAD_PER_SEC * 0.1` = 0.1917 rad (10.98 deg), `turn_rate.rs`.
- Bodies: 1380 `BS_JaffaMale.BS_JaffaMale`, 76 `MOB_ScavDog.BS_MOB_ScavDog`, 79 `MOB_StraegisTitan.BS_MOB_StraegisTitan`, 81 `MOB_AncientDrone.MOB_AncientDrone_BS` (`entity_templates.sql`, `entity_templates_debug_area_reference.sql`).
- The server has one turn rate and one hold for every non-rooted body. The four bodies print identical rows, so the rows below hold for all four. Per-body differences are not in the server; they come from the client tree (NM-T04) and are a D-NM91 question.

## Rows (player-independent harness, one AI pass and one facing step per tick)

| Scenario | Tick rows observed | Shape |
|---|---|---|
| (a) standing 180 deg, player astern | ticks 1-17: `d` = 0.1917 rad each, last tick (17) 0.0736 | Yaw lands on pi at tick 17. Launch at tick 18, one tick after the landing. |
| (b) walking 90 deg leg change (new fixture: leg due +Z to a corner at 6 m, then due +X; the NPC faces its first leg) | ticks 1-10: walk, 0.6 m each. Tick 11: the corner snap (`step` below 0.0005), the facing goal is set and the facing tick turns 0.1917 in the same tick (`hold=0`). Ticks 12-16: `d` = 0.1917 each, no position change, hold flag 1. Tick 17: release, 0.6 m walk in the same tick. Ticks 17-26: walk 0.6 m each, path end at tick 26, position change 0 from tick 27 (rows 21-27 not pasted). | Yaw settles at pi/2 at tick 19. Row 11 prints `hold=0` because the corner snap and the facing step share that tick and `pre_turn_hold` first runs on tick 12 (INFERRED from `npc_movement.rs:268-281` and `turn_rate.rs:109-127`, not instrumented). |
| (b0) earlier fixture (leg due +X from rest, yaw pi/2, heading 0) | ticks 1-6: `hold=1`, `d` = 0.1917 each, no position change. Tick 7: release and a 0.6 m step in the same tick. Ticks 8 to 12: 0.6 m each (the rows below); the later ticks are not pasted. | Not a stall. The `step` column is the movement of that tick (printed as `pos` in the first commit), so `step=0.600` on ticks 7 to 12 is the walk at 0.6 m per tick. The earlier note that the walk stopped after one step misread that column. |
| (c) attack facing, player at 135 deg, 14 m, inside reach (no chase: the NPC does not move) | yaw reaches 3pi/4 at tick 13 | Launch at tick 13, the tick the yaw lands, with a 0.0552 rad gap at the start of the tick. Position change 0 (no nav path in the fixture). |

Raw rows of fixture (b), ticks 9 to 20 (the 90 degree leg change, printed by this pass's `turn_rows_walking_90`, filter `turn_rows`, `--no-capture`):

```
U16 walking id=1380 n=09 t=0.9 yaw=+0.0000 d=+0.0000 step=0.600 hold=0 w=+0.000 launch=0
U16 walking id=1380 n=10 t=1.0 yaw=+0.0000 d=+0.0000 step=0.600 hold=0 w=+0.000 launch=0
U16 walking id=1380 n=11 t=1.1 yaw=+0.1917 d=+0.1917 step=0.000 hold=0 w=+1.278 launch=0
U16 walking id=1380 n=12 t=1.2 yaw=+0.3835 d=+0.1917 step=0.000 hold=1 w=+1.704 launch=0
U16 walking id=1380 n=13 t=1.3 yaw=+0.5752 d=+0.1917 step=0.000 hold=1 w=+1.846 launch=0
U16 walking id=1380 n=14 t=1.4 yaw=+0.7670 d=+0.1917 step=0.000 hold=1 w=+1.894 launch=0
U16 walking id=1380 n=15 t=1.5 yaw=+0.9587 d=+0.1917 step=0.000 hold=1 w=+1.910 launch=0
U16 walking id=1380 n=16 t=1.6 yaw=+1.1505 d=+0.1917 step=0.000 hold=1 w=+1.915 launch=0
U16 walking id=1380 n=17 t=1.7 yaw=+1.3422 d=+0.1917 step=0.600 hold=0 w=+1.917 launch=0
U16 walking id=1380 n=18 t=1.8 yaw=+1.5340 d=+0.1917 step=0.600 hold=0 w=+1.917 launch=0
U16 walking id=1380 n=19 t=1.9 yaw=+1.5708 d=+0.0368 step=0.600 hold=0 w=+0.884 launch=0
U16 walking id=1380 n=20 t=2.0 yaw=+1.5708 d=+0.0000 step=0.600 hold=0 w=+0.295 launch=0
```
Raw rows of the earlier fixture (b0), ticks 5 to 12, printed by the earlier fixture (the first commit's `turn_rows_walking_90`, filter `turn_rows`, `--no-capture`):

```
U16 walking id=1380 n=05 t=0.5 yaw=+0.9587 d=+0.1917 step=0.000 hold=1 w=+1.910 launch=0
U16 walking id=1380 n=06 t=0.6 yaw=+1.1505 d=+0.1917 step=0.000 hold=1 w=+1.915 launch=0
U16 walking id=1380 n=07 t=0.7 yaw=+1.3422 d=+0.1917 step=0.600 hold=0 w=+1.917 launch=0
U16 walking id=1380 n=08 t=0.8 yaw=+1.5340 d=+0.1917 step=0.600 hold=0 w=+1.917 launch=0
U16 walking id=1380 n=09 t=0.9 yaw=+1.5708 d=+0.0368 step=0.600 hold=0 w=+0.884 launch=0
U16 walking id=1380 n=10 t=1.0 yaw=+1.5708 d=+0.0000 step=0.600 hold=0 w=+0.295 launch=0
U16 walking id=1380 n=11 t=1.1 yaw=+1.5708 d=+0.0000 step=0.600 hold=0 w=+0.098 launch=0
U16 walking id=1380 n=12 t=1.2 yaw=+1.5708 d=+0.0000 step=0.600 hold=0 w=+0.033 launch=0
```

The hold is released at tick 7 (not 8 as the earlier note said): the release tick walks the same tick (`npc_movement.rs`, the `Released` arm falls through to the step). The source arithmetic gives the same tick (error 0.6121 at the start of tick 6, 0.4204 at tick 7).

## Filter model (NM-T01, `re/remote-yaw-filter.md`)

`w = (2*dyaw/dt + w_old)/3`, no clamp, no render delay, dt = 0.1 s. Applied to the sent yaw of each row:

- Start (a): w goes 1.278, 1.704, 1.846, 1.894, 1.910, 1.915, then 1.917 (ticks 1 to 12). So the client velocity ramps over about 4 ticks (0.4 s) to the cap, then holds.
- Stop (a): w falls to 0.377 at tick 18 and 0.042 at tick 20. The filter does not overshoot the sent yaw; it decays within about 3 ticks of the stop.
- Predicted time to face: the sent yaw reaches the target at tick 17 (1.7 s); the filter velocity is near zero by tick 20 (2.0 s). A visible step train of 17 steps of about 11 deg, each 100 ms apart, is predicted, with no ramp in the displayed angle (the ramp lives in `w`, not in the yaw).
- Walk (b): the hold starts the filter ramp in the first hold tick (w 1.278 at tick 11 in the new fixture), so the ramp runs over the hold, not at the release. Six ticks of pure rotation with no position change, then the walk: a visible stop-and-turn, then the walk.

Labels: the filter model itself is ORIGINAL CLIENT VERIFIED per NM-T01; the predicted steps above are STRONGLY INFERRED from it, TEST ONLY / NOT TESTED LIVE. No lab run was made.

Observed = the printed rows in the table above (yaw, delta, position, hold). Inferred = the filter velocities, the predicted steps and the coupling below. Nothing here is lab-observed.

## Coupling to travel heading (NM-T04)

The humanoid tree has turn-in-place nodes; the ScavDog tree has none (`re/movement-rotation-integration.md`). Turning in the server holds the NPC still for 6 ticks in (b), so a humanoid shows the torso twist only in (b) (a 90 degree turn does not exceed the over-90 TurnInPlace threshold, NM-T02 Q5) and the TurnInPlace clips in (a) (180 degrees at filter speed under 30 UU/s); a ScavDog would show a run clip drifting sideways for the same 6 ticks. The server rows cannot tell these apart: the coupling is STRONGLY INFERRED and needs V07 (lab, not run).

## Navigation yaw against attack yaw (addendum § 6.2)

- Navigation yaw wants the leg heading and holds until it is inside 35 deg (`PRE_TURN_HOLD_RAD`).
- Attack yaw wants the bearing to the target and launches inside about 15 deg (`NPC_AIM_TOLERANCE_RAD`); in the rows the launch comes one tick after the aim enters tolerance and at or after the landing: tick 18 against landing at 17 in (a), tick 13 against landing at 13 in (c) (gap 0.0552 rad). The tolerance does not shorten the visible turn here. CURRENT CIMMERIA IMPLEMENTATION, observed.
- The two are not the same goal and the server keeps them apart (the facing goal is set by the AI pass, the hold by the movement tick).

## Per-body profile table (for D-NM91, not implemented)

Every row is a candidate, not an applied value. No row is applied; no constant changed.

| Body | Turn rate | Rate label | Hold | Hold label | Ramp | Ramp label | Proposed |
|---|---|---|---|---|---|---|---|
| 1380 humanoid | 20000 units/s | ORIGINAL CLIENT VERIFIED (NR-41b); CURRENT CIMMERIA IMPLEMENTATION | 35 deg | RECONSTRUCTED (D-NM55) | client filter, 4 ticks | ORIGINAL CLIENT VERIFIED (NM-T01) | PROPOSAL (not applied): keep 35 deg (inside DirTolerance 40) |
| 76 ScavDog | 20000 units/s | ORIGINAL CLIENT VERIFIED (NR-41b); CURRENT CIMMERIA IMPLEMENTATION | 35 deg | RECONSTRUCTED (D-NM55) | no turn-in-place node: whole-body yaw | STRONGLY INFERRED (NM-T04) | PROPOSAL (not applied): a hold under 35 deg is the direction the RE supports (`re/movement-rotation-integration.md:169`, the dog has no tolerance); candidate range only, no value |
| 79 Titan | 20000 units/s | ORIGINAL CLIENT VERIFIED (NR-41b); CURRENT CIMMERIA IMPLEMENTATION | 35 deg | RECONSTRUCTED (D-NM55) | UNRESOLVED (no measured clip) | UNRESOLVED | UNRESOLVED, no proposal |
| 81 Ancient Drone | 20000 units/s | ORIGINAL CLIENT VERIFIED (NR-41b); CURRENT CIMMERIA IMPLEMENTATION | 35 deg | RECONSTRUCTED (D-NM55) | UNRESOLVED | UNRESOLVED | UNRESOLVED, no proposal |

Open: the rate is the same for all four in the server. A per-body rate needs D-NM90 to be reopened (owner gate); this packet does not change it. The table is for D-NM91; a rate change is D-NM90.

## Open items

- RESOLVED (misreading): the earlier fixture (b0) did not stall; `step` is per-tick movement.
- RESOLVED (NM-U16a): a true chase turn is measured in section (d). ScavDog 76 walks at 15 m and 25 m (first step tick 15, stops at tick 31 and tick 41) and launches at tick 31 (15 m) and tick 41 (25 m), the launch tick recorded for a chasing body. Bodies 1380, 79 and 81 do not move (no chase at 15 m or 25 m; cause not measured). (c) is inside reach.
- UNRESOLVED (NM-U16a), tick 11 corner: the `z` column (4 dp) reads 6.0000 at ticks 10 and 11, so this run cannot show the sub-0.0005 residue. The session-1 9-digit readings (tick 10 z=5.999999523, tick 11 z=6.000000000) are not reproduced in any committed row. The `hold=0` mechanism at tick 11 stays INFERRED (`npc_movement.rs:268-281`, not instrumented).

## Checks

- `lane.ps1 cargo fmt -p cimmeria-cell`: status=ok exit=0
- `lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`: status=ok exit=0
- `lane.ps1 cargo nextest run -p cimmeria-cell turn_rows`: status=ok exit=0, 3 passed
- `lane.ps1 cargo nextest run -p cimmeria-test-support sentinel_lint`: status=ok exit=0, 3 passed
- `lane.ps1 cargo nextest run -p cimmeria-server target_scan`: status=ok exit=0, 8 passed

Known unrelated flake: cell-combat parallel tests, not touched.

Pass 2 (review fixes N1 to N4, rerun after the edits):
- `lane.ps1 cargo fmt -p cimmeria-cell`: status=ok exit=0
- `lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`: status=ok exit=0
- `lane.ps1 cargo nextest run -p cimmeria-cell turn_rows`: status=ok exit=0, 3 passed
- `lane.ps1 cargo nextest run -p cimmeria-test-support sentinel_lint`: status=ok exit=0, 3 passed
- `lane.ps1 cargo nextest run -p cimmeria-server target_scan`: status=ok exit=0, 8 passed

## (d) attack-facing turn while chasing (NM-U16a)

Harness: `roster/turn_rows_chase.rs`, `live_db_turn_rows_chase` (DB run; rows go to `eprintln!`, so pass `--no-capture`). Bodies 1380, 76, 79, 81; start 15 m and 25 m from a still player on the pit; the NPC faces away (+pi). 60 ticks of 100 ms; one AI pass on ticks 1, 11, 21, ...; launch = `ON_SEQUENCE` from the NPC. Row fields: the first `d=` is the start distance, the second `d=` is the yaw change. Observed = the printed rows of this run (CURRENT CIMMERIA IMPLEMENTATION, 480 rows = 8 scenarios x 60 ticks). Nothing in the runtime changed.

| Body | Start | Chased | First step tick | Hold ticks | Yaw lands tick | Launch tick | Stop |
|---|---|---|---|---|---|---|---|
| 1380 humanoid | 15 m | no chase at 15 m (inside reach, or a rooted body) | none | none (hold=0, 60 ticks) | 17 | tick 31 (dist 15.000 m) | no movement |
| 1380 humanoid | 25 m | no chase at 25 m (inside reach, or a rooted body) | none | none (hold=0, 60 ticks) | 17 | tick 31 (dist 25.000 m) | no movement |
| 76 ScavDog | 15 m | yes | 15 (0.812 m per tick) | 1-14 | 17 | tick 31 (dist 2.000 m) | tick 31, dist 2.000 m |
| 76 ScavDog | 25 m | yes | 15 (0.812 m per tick) | 1-14 | 17 | tick 41 (dist 3.875 m) | tick 41, dist 3.875 m |
| 79 Titan | 15 m | no chase at 15 m (inside reach, or a rooted body) | none | none (hold=0, 60 ticks) | 17 | tick 31 (dist 15.000 m) | no movement |
| 79 Titan | 25 m | no chase at 25 m (inside reach, or a rooted body) | none | none (hold=0, 60 ticks) | 17 | tick 31 (dist 25.000 m) | no movement |
| 81 Ancient Drone | 15 m | no chase at 15 m (inside reach, or a rooted body) | none | none (hold=0, 60 ticks) | 17 | tick 31 (dist 15.000 m) | no movement |
| 81 Ancient Drone | 25 m | no chase at 25 m (inside reach, or a rooted body) | none | none (hold=0, 60 ticks) | 17 | tick 31 (dist 25.000 m) | no movement |

Observed (this run): the yaw lands on the chase heading at tick 17 in all eight scenarios (the row with `d=+0.0736`). The NM-T01 filter `w` on that tick is 1.130 in all eight and 0.000 by tick 25. A launch (`launch=1`) appears in all eight scenarios: first at tick 31 in seven of them and at tick 41 for 76 at 25 m. The 1380, 79 and 81 launches at 15 m and 25 m come with no step, so the launch detection does not show a chase for them. Only body 76 has a step (`step > 0`) in any row. Body 76 walks 0.812 m per tick from tick 15 to tick 30 (15 m) and to tick 40 (25 m), then stops; hold=1 on ticks 1-14 at both distances.

Inferred (not measured): why bodies 1380, 79 and 81 do not move at 15 m or 25 m. The rows do not say (the cause is not guessed here). The ScavDog walk toward a target 15 m away is the only chase the rows show.

Filter model: `w` is the NM-T01 filter of section "Filter model", unchanged; the chase rows add no new filter claim.

(b) rows, body 1380, walking 90 deg, ticks 9-12 and 21-27, with the `z` column (this run, `turn_rows_walking_90`, `--no-capture`). Rows for bodies 76, 79 and 81 were not re-pasted.

```
U16 walking id=1380 n=09 t=0.9 yaw=+0.0000 d=+0.0000 step=0.600 hold=0 w=+0.000 launch=0 z=5.4000
U16 walking id=1380 n=10 t=1.0 yaw=+0.0000 d=+0.0000 step=0.600 hold=0 w=+0.000 launch=0 z=6.0000
U16 walking id=1380 n=11 t=1.1 yaw=+0.1917 d=+0.1917 step=0.000 hold=0 w=+1.278 launch=0 z=6.0000
U16 walking id=1380 n=12 t=1.2 yaw=+0.3835 d=+0.1917 step=0.000 hold=1 w=+1.704 launch=0 z=6.0000
U16 walking id=1380 n=21 t=2.1 yaw=+1.5708 d=+0.0000 step=0.600 hold=0 w=+0.098 launch=0 z=6.0000
U16 walking id=1380 n=22 t=2.2 yaw=+1.5708 d=+0.0000 step=0.600 hold=0 w=+0.033 launch=0 z=6.0000
U16 walking id=1380 n=23 t=2.3 yaw=+1.5708 d=+0.0000 step=0.600 hold=0 w=+0.011 launch=0 z=6.0000
U16 walking id=1380 n=24 t=2.4 yaw=+1.5708 d=+0.0000 step=0.600 hold=0 w=+0.004 launch=0 z=6.0000
U16 walking id=1380 n=25 t=2.5 yaw=+1.5708 d=+0.0000 step=0.600 hold=0 w=+0.001 launch=0 z=6.0000
U16 walking id=1380 n=26 t=2.6 yaw=+1.5708 d=+0.0000 step=0.600 hold=0 w=+0.000 launch=0 z=6.0000
U16 walking id=1380 n=27 t=2.7 yaw=+1.5708 d=+0.0000 step=0.000 hold=0 w=+0.000 launch=0 z=6.0000
```

Tick 11 (corner): `z` is 6.0000 at ticks 10 and 11 at 4 dp. The 9-digit residue of session 1 (5.999999523 at tick 10, 6.000000000 at tick 11) is not in these rows; the 4-dp print cannot confirm it. Labels: the tick-11 `z` snap UNRESOLVED (the 4-dp rows show 6.0000 at ticks 10 and 11; the earlier 9-digit readings are not reproduced in any committed row); the mechanism of `hold=0` at tick 11 INFERRED.

Checks (this pass):
- `lane.ps1 cargo fmt -p cimmeria-cell`: status=ok exit=0
- `lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`: status=ok exit=0
- `lane.ps1 cargo nextest run -p cimmeria-cell turn_rows`: status=ok exit=0, 4 passed (the chase test takes its skip path here; its rows come from the live run below)
- `live-db-test.ps1 live_db_turn_rows_chase --no-capture`: status=ok exit=0, 1 passed, 480 U16d rows printed (no skip)
- `lane.ps1 cargo nextest run -p cimmeria-test-support sentinel_lint`: status=ok exit=0, 3 passed
- `lane.ps1 cargo nextest run -p cimmeria-server target_scan`: status=ok exit=0, 8 passed

Review fix pass 1 (NM-U16a review fixes N1 to N5):
- N1: the chase harness loads `sequence_map` (`load_event_set_sequences`) and connects PLAYER, and asserts that some scenario launched. With the `sequence_map` line removed the test fails with "no scenario launched: the launch detection is blind" (verified, then restored). The (d) Launch tick column and the open item come from the rerun with the map.
- N2: the tick-11 corner is UNRESOLVED in both places; no tick-11 line says OBSERVED.
- N3: a pit scene that cannot be built now skips (let-else, as in `spacing_investigation.rs`).
- N4: the open item stays RESOLVED: (d) records the launch tick for the chasing body 76 (tick 31 at 15 m, tick 41 at 25 m).
- N5: the sentence about bodies 76, 79 and 81 now says the rows were not re-pasted; the attack and standing `z=0.0000` claim is deleted.
- Deviation (N1): PLAYER is not defined in `spacing_investigation.rs` (it is imported there from `debug_area_combat`), so the chase file imports `super::super::PLAYER` and no shared file changed.
- Known unrelated cell-combat parallel flake: cited, not fixed.

Checks (fix pass 1):
- `lane.ps1 cargo fmt -p cimmeria-cell`: status=ok exit=0
- `lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`: status=ok exit=0
- `lane.ps1 cargo nextest run -p cimmeria-cell turn_rows`: status=ok exit=0, 4 passed
- `live-db-test.ps1 live_db_turn_rows_chase --no-capture`: status=ok exit=0, 1 passed, 480 U16d rows printed, launch=1 in 8 of 8 scenarios (no skip)
- `lane.ps1 cargo nextest run -p cimmeria-test-support sentinel_lint`: status=ok exit=0, 3 passed
- `lane.ps1 cargo nextest run -p cimmeria-server target_scan`: status=ok exit=0, 8 passed
