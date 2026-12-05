# NM-A24 tick burst: evidence and pinning test

Status: TEST ONLY / NOT TESTED LIVE. Host of the PR #2100 UAT (D-NM21) is the colo; no colo numbers are in this note.

## Finding H1 (current behaviour)

The cell loop builds its interval with `tick_timing::tick_interval()` (`crates/cell/src/cell/service/tick_timing.rs`), which is `tokio::time::interval(TICK_PERIOD)` with no missed-tick behaviour set. Tokio's default `Burst` applies: after a slow tick the missed ticks fire back to back. Evidence class: CURRENT CIMMERIA IMPLEMENTATION. The effect on the client is UNRESOLVED.

## Pinning test

`a_slow_tick_is_followed_by_a_burst_of_missed_ticks` (`crates/cell/src/cell/service/tests/tick_burst.rs`, paused tokio time). After one 600 ms stall, 6 of the 8 following ticks return at the stall-end instant, and the last two are `TICK_PERIOD` apart.

Revert proof: setting `MissedTickBehavior::Delay` in `tick_interval()` locally made the test fail (`expected at least 4 back-to-back missed ticks, got 1`). The line was removed again; the test passes on the committed code.

## Step 2: tick consumers

| Consumer | file:line | Step | Evidence class |
|---|---|---|---|
| NPC movement along nav paths (`npc_movement_tick`) | `crates/cell/src/cell/service/ticks/npc_movement.rs:96`, step at `:149-151` (`move_speed` per call; `MOVEMENT_TICK_SECS` = 0.1 at `ticks/npc_ground.rs:30`) | fixed step | CURRENT CIMMERIA IMPLEMENTATION (code reading) |
| NPC AI turn | `crates/cell/src/cell/service/message_loop.rs:241-243` (every 20th tick, counter-based) | fixed step (tick count) | CURRENT CIMMERIA IMPLEMENTATION (code reading) |
| NPC AI retry sweep | `message_loop.rs:254` (`ai_retry_at` deadline vs. clock) | elapsed (body not read in full) | CURRENT CIMMERIA IMPLEMENTATION (code reading, partial) |
| Projectile landing (`drain_due_hits`) | `message_loop.rs:256` (`Instant::now()` vs. due time) | elapsed | CURRENT CIMMERIA IMPLEMENTATION (code reading) |
| Holster / pending holster | `ticks/holster.rs:34`, `ticks/pending_holster.rs:32` (`Instant::now()` vs. deadline) | elapsed | CURRENT CIMMERIA IMPLEMENTATION (code reading) |
| Reload completion | `ticks/reload_completion.rs:28` | elapsed | CURRENT CIMMERIA IMPLEMENTATION (code reading) |
| Vitals sample | `ticks/vitals.rs:27` | elapsed | CURRENT CIMMERIA IMPLEMENTATION (code reading) |
| Ability cooldown gate (auto-cycle fire check) | `crates/cell/src/cell/service/ticks/auto_cycle.rs:178` calling `crates/entity/src/abilities/manager.rs:247` (`Instant::now() < expires_at`) | elapsed | CURRENT CIMMERIA IMPLEMENTATION (code reading) |

Result: at least one fixed-step consumer (NPC movement) exists. A burst of missed ticks runs it several times in under 1 ms, so the step-2 criterion is met.

## Step 3: colo read

Test blocked: colo read not supplied. It was skipped by the brief (optional); no `NM-A24-colo.txt` exists. The slow-tick counts, p50, p99 and maxima of `elapsed_ms` and `late_ms` are not in this note.

## A25 gate

A25 gate: open. Reason: the code reading finds a fixed-step consumer (NPC movement, `npc_movement.rs:149-151`), which opens the gate on its own. The colo read was not run, so the gate rests on the code reading alone; the 2x `TICK_PERIOD` threshold in the colo data was not checked.

## NM-A25 (option b)

- D-NM47 points 1-2: `tick_interval()` sets `MissedTickBehavior::Delay`, so a slow tick is not followed by a burst of missed ticks. `TICK_PERIOD` is unchanged and no second timer was added. The NPC movement tick (fixed step) covers the elapsed periods after a stall: scale 1.0 up to one period plus 5 ms, then the elapsed periods, capped at 4.0. The scale multiplies the distance stepped; the speed sent is unchanged and the vertical speed divides by the step's duration.
- D-NM47 points 3-4: counter-based cadences (AI turn, regen, respawn, vitals) stay counted in ticks and are delayed by a stall, not repeated. Facing is not scaled. Both are accepted losses.
- Tests: `a_slow_tick_is_not_followed_by_a_burst`, `the_step_scale_counts_missed_periods_up_to_four`, `a_catch_up_tick_steps_the_elapsed_periods_at_the_same_speed`, `a_catch_up_step_snaps_to_a_waypoint_inside_it`, `scale_one_is_todays_step`, `vertical_speed_divides_the_rise_by_the_step_duration`, `message_loop_steps_npc_movement_by_the_catch_up_scale`.
- Revert proofs: removing the `set_missed_tick_behavior` line fails `a_slow_tick_is_not_followed_by_a_burst` with "missed ticks burst after the stall". Setting `step = move_speed` fails `a_catch_up_tick_steps_the_elapsed_periods_at_the_same_speed` (left 5.0, right 20.0).
- TEST ONLY / NOT TESTED LIVE.