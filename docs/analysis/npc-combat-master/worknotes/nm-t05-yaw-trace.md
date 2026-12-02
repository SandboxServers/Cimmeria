# NM-T05 worknote: yaw trace for the turning scenarios (pinning test)

Status: TEST ONLY / NOT TESTED LIVE. These are server-state traces that pin the
CURRENT CIMMERIA IMPLEMENTATION. The client-visible acceptance is NM-V07, not
this test file.

## What is pinned

File: `crates/cell/src/cell/service/tests/npc_ai/turn_yaw_trace.rs` (eight
`#[tokio::test]` or `#[test]` cases, `mod turn_yaw_trace;` after `mod turn_rate;`).

Each 100 ms tick is one AI pass (`npc_ai_tick`, which sets the facing goal)
then one `facing_tick`. The yaw held after each tick is checked against the
target yaw of that tick:

- the per-tick change is at most one step plus 1e-4;
- the turn moves the short way round;
- the yaw never overshoots the target.

Constants (from `turn_rate.rs`): `NPC_TURN_RATE_UNITS_PER_SEC` = 20000,
`NPC_TURN_RATE_RAD_PER_SEC` = 1.917476 rad/s, so one 100 ms step is
0.191748 rad (10.986 degrees).

## Per-tick yaw, scenarios (a) to (c) (from the constants, current implementation)

Pinned NPC at rest (yaw 0), fixed target. Degrees after each tick, capped at
the target. Tick count is `ceil(angle / step)`.

| Tick | (a) 45 deg | (b) 90 deg | (c) 180 deg |
|-----:|-----------:|-----------:|------------:|
| 1 | 10.99 | 10.99 | 10.99 |
| 2 | 21.97 | 21.97 | 21.97 |
| 3 | 32.96 | 32.96 | 32.96 |
| 4 | 43.95 | 43.95 | 43.95 |
| 5 | 45.00 (lands) | 54.93 | 54.93 |
| 6 | - | 65.92 | 65.92 |
| 7 | - | 76.90 | 76.90 |
| 8 | - | 87.89 | 87.89 |
| 9 | - | 90.00 (lands) | 98.88 |
| 10 | - | - | 109.86 |
| 11 | - | - | 120.85 |
| 12 | - | - | 131.84 |
| 13 | - | - | 142.82 |
| 14 | - | - | 153.81 |
| 15 | - | - | 164.79 |
| 16 | - | - | 175.78 |
| 17 | - | - | 180.00 (lands) |

The test asserts the landing tick equals `ceil(angle / step)` (5, 9 and 17)
and that the turn does not land earlier.

## Scenarios (d) to (h): observed in the test run

| Scenario | What it drives | Largest per-tick change | Settle tick seen |
|---|---|---|---|
| (d) repeated changes | target jumps between 90, -90 and 135 degrees every 3 ticks, 12 ticks | 0.191748 rad (one step) | none (keeps chasing) |
| (e) circling | target orbits at 5 m, 30 degrees a tick, 24 ticks | 0.191748 rad (one step) | none (trails the orbit at the cap) |
| (f) run-past | target crosses 6 m in front at 6 m/s, x from -6 to +6 m, 20 ticks | 0.191748 rad (one step) | tick 4 (lands on bearing -0.540 rad) |
| (g) target switch | target 180 degrees behind, switched to ahead at tick 4 | 0.191748 rad (one step) | tick 6 (turn reverses) |
| (h) pursuit start | moving NPC turns onto a due-south leg (yaw PI), one movement tick and one facing step per tick | 0.191748 rad (one step) | tick 17 |

In (g) the NPC turns positively for three ticks, then reverses on tick 4 and
takes the short way back to yaw 0.

## Not covered here (V07 rows only)

These need the movement and leash ticks, so they are not in this file:

- pursuit stop;
- leash return;
- long-range tracking of a moving player.

## Exact-seam note

An exact half turn has no short way. In f32, `sin(PI)` is slightly negative,
so the test targets for a half turn are placed on the z axis (`[0, 0, -d]`) and
aims come from `atan2` on the target position, the same expression
`face_target` uses. Otherwise the test's expected bearing and the AI's wanted
yaw disagree at the seam.

## Checks (lane)

- `cargo fmt --check -p cimmeria-cell`: status=ok exit=0
- `cargo clippy -p cimmeria-cell --all-targets -- -D warnings`: status=ok exit=0
- `cargo nextest run -p cimmeria-cell turn_yaw_trace`: status=ok exit=0, 8 passed
- `cargo nextest run -p cimmeria-cell`: status=ok exit=0, 909 passed, 1 skipped

## Revert proof

Recorded in the commit body. The commit is made before the mutation, and the
body is amended with the proof afterwards.
