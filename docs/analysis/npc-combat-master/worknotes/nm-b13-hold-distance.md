# NM-B13 worknote: ranged hold distance, stationary and flying bodies

Investigation only. No runtime code changed. Test: `roster/hold_distance_investigation.rs` (3 live-DB tests, TEST ONLY, NOT TESTED LIVE against the real client). Date 2026-11-30. Lane log: `logs/nm-b13/20261130-231242-77332.log` (3 passed). Evidence classes: CURRENT CIMMERIA IMPLEMENTATION (CCI), STRONGLY INFERRED (SI), UNRESOLVED, Test blocked. Status labels used: Current Cimmeria runtime observed (the CCI rows), Known limitation (Part 2 placed at the pit centre; flying rows ground-clamped), Not tested (original client, the per-tick turn cap, lab). Re-run 2026-12-01 on b2b-integration (origin/main 109dd1f17 incl. D29, A4, B07): Parts 1 and 3 unchanged, Part 2 spawn 14344 changed (see below).

Harness: NM-B05/B11 pattern. Still player on the flat pit (250, -725); NPC forced to Fighting with a threat entry; one step = 10 movement ticks + facing tick, then AI tick, then forced warmup. Cooldowns are NOT cleared (B05/B11 cleared them).

## Part 1: ranged hold distance per family

Player starts 30 m (and 40 m) from the NPC and stands still. Stop = last of 24 steps.

| Template | Family | Ability (def min/max, ranged) | Stop, start 30 m | Stop, start 40 m | First launch (tick, distance) | From 5 m | From 1.5 m | Class |
|---|---|---|---|---|---|---|---|---|
| 1395 | automatic weapon | 559 Automatic Weapon Auto Attack, 0/0, ranged | 24.00 | 28.00 | 2 @ 24.0 / 3 @ 28.0 | holds 5.00 | holds 1.50 | CCI |
| 34 | staff | 584 Staff Auto Attack, 0/0, ranged | 24.00 | 28.00 | 2 @ 24.0 / 3 @ 28.0 | holds 5.00 | holds 1.50 | CCI |
| 24 | automatic weapon (no melee AA) | 559, 0/0, ranged | 24.00 | 28.00 | 2 @ 24.0 / 3 @ 28.0 | holds 5.00 | 1.50 then 5.00 | CCI |
| 1396 | drone | 1216 Drone Ranged AA, 0/0, ranged | 24.00 | 28.00 | 2 @ 24.0 / 3 @ 28.0 | holds 5.00 | 1.50 then 5.00 | CCI |

Findings:
- All four rows are identical. The def ranges are 0/0, so no per-family band exists in the data. The ranged hold is `effective_max_range` falling back to `NPC_ATTACK_RANGE` (30 m, `ability_select.rs`) via `holds_for_ranged` (`tactical_range.rs`, D-NY3).
- The first launch happens at the stop distance (24.0 / 28.0), inside the 30 m range; the NPC does not fire from outside it. CCI.
- The stop distances 24.00 and 28.00 are not family values. A step is 6 m (10 movement ticks); the NPC stops on the first step whose distance is inside 30 m, so the stop depends on the start distance modulo 6 m (30 -> 24, 40 -> 28). CCI.
- No row steps back from 5 m. NA32 step-back (`step_back.rs`: comfort 2.0, margin 3.0, cooldown 3 s) applies to ranged-only NPCs or those with a `min_range`; with min_range 0 and a melee AA present or the 3 s cooldown not elapsed, nothing moves. Templates 24 and 1396 (ranged only) do step back from 1.5 m, to exactly 5.00 in one step (inside the 2 m comfort range, margin lands on 5 m). Templates 1395 and 34 (melee AA present) do not. 1395 and 34 each carry a melee auto-attack (595, 710) and do not step back; 24 and 1396 are ranged-only and do (step_back.rs module doc lines 9-15, ability_select::npc_is_ranged_only). CCI.
- No original-client or original-server value for family hold distances was consulted. SI only.

B12 proposal (no code): no change for the 30 m hold; if designers want per-family bands, they need `min_range`/`max_range` data on the seed abilities (0/0 today), not code. Consider whether 1395/34 should step back like 24/1396.

## Part 2: stationary bodies

Real spawns 14344 (template 80, (125, -12.10, -765)) and 14346 (template 77, (205, -10.47, -800)). The test placed the NPC at the pit centre (250, -725) with `is_stationary = true`, NOT at the real coordinates. Class CCI.

| Spawn | Player 10 m (10 ticks) | Player 30 m (10 ticks) | Facing (AI step: yaw deg) | Max move from home |
|---|---|---|---|---|
| 14344 | no move, holds | no move | 1 to 10: 0.0 and held at 0.0 through 30 m (rooted body, NM-D29: the body never turns) | 0.00 |
| 14346 | no move, holds | no move | 1: 0.0; 2: -90.0 (snap), held to tick 10 and through 30 m | 0.00 |

14346 (Beacon): circle at 10 m, 18 deg steps over 5 ticks: yaw 1: -90.0 (no turn), 2: -72, 3: -54, 4: -36, 5: -18 (18 deg per tick; one-tick lag behind the bearing). `face_target` only sets a `FacingGoal` (`turn_toward`) except a rooted body, for which turn_toward returns without setting a goal; `facing_tick` then steps the yaw at `NPC_TURN_RATE_RAD_PER_SEC` (~109.9 deg/s). The harness runs ten facing ticks (1.0 s, ~110 deg of budget) before each AI tick, so the "tick" in these rows is one AI step, a goal set in step N lands in step N+1, and a 90 deg turn completes inside one step. The test pins position and the final yaw only (Twilla 0.0, Beacon -18.0); the per-step facing is printed, not asserted; it does not measure the per-tick turn cap (Not tested). 14344 (Twilla): yaw 0.0 on all five circle ticks, no turn (rooted body, NM-D29, RECONSTRUCTED under D-NM35).

B12 proposal: no change for position (stationary holds at every range). The one-step facing lag comes from the harness order (facing ticks before the AI tick); it is not evidence about what a client sees, so no facing change is proposed from this data (Not tested against the client). 14344 needs no facing change from this data: D29 made it a rooted body on purpose, and V02-S must not expect the Twilla to turn to a circling player (only the Beacon turns).

## Part 3: flying bodies

Templates 81 and 1396 on a connected navmesh pair with a height difference of at least 2 m (5 m grid scan, path must reach the target within 2 m).

| Template | Pair span | NPC start / player | Observed | max abs(y - floor) |
|---|---|---|---|---|
| 81 | 15-25 m | (171, 10.91, -992) / (171, 8.69, -977), 15 m | holds in place (inside 30 m attack range) | 0.00 |
| 1396 | 15-25 m | same | holds in place | 0.00 |
| 81 | 32-45 m | same NPC / (171, 6.59, -957), 35 m | walks away along the path, 55.7 m path detour at tick 12 | 0.00 |
| 1396 | 32-45 m | same | same as 81 | 0.00 |

Findings: flying bodies are ground-clamped; y equals the navmesh floor on every tick. There is no hover offset or flight model. The 15 m pair never chases because the target is within 30 m (the first setup attempt looked like a failed chase for this reason, not a path failure). At 35 m the chase takes the walkable detour and moves away from the player in straight-line distance. Class CCI.

Code grep (cell crates for `PHYS_Flying|hover|fly`): no `PHYS_Flying` anywhere; only hover comments, detector tests on hovering spawns, the GM `/gmsetfly` console, and a client_move comment. No server flying movement exists.

B12 proposal: flying NPCs need an owner decision (D-NM) on whether a hover height is wanted; today they behave as walkers. If wanted, a seed hover column plus a floor offset in the movement tick is the smallest change. Otherwise no change.

## Not done / limits

- Real spawn coordinates for Part 2 were not used (pit centre instead).
- Original-client behaviour was not checked for any row.
- Nothing was run in the lab.