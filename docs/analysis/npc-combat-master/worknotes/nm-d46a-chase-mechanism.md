# NM-D46a: ScavDog chase mechanism (controlled arena)

Status: TEST ONLY / investigation, NOT TESTED LIVE. Lab half pending session 2
(`lab/nm-d45-chase-results.md` is not on main). No production file changed: the
ScavDog speed (0.8125 m per 100 ms tick), reach (4.07) and leash (50, +5) are as
they were (D-NM73). Tests: `roster/scavdog_chase_mechanism.rs`, helpers from
`scavdog_speed_investigation.rs` (made `pub(super)`, visibility only).

## Setup

- Pit centre (250, -725), flat floor. Player kites at 6.0 m/s straight away from
  the dog (D45a), one row per 100 ms movement tick, AI tick every 10th tick
  (1 Hz) unless stated. The dog starts 10 m from the player and its start is
  its spawn.
- Row fields: `t`, `dog`, `spawn_d` (dog to spawn, horizontal), `gap`, `goal`
  and `route_end` (from `leash.chase_route`), `nav_len`, `replanned` (goal
  changed since the previous row), `ai_state`, `leash` (`leash_trigger(...)`
  with the entity's spawn and `leash_radius(distance_override)`). Whole-second
  rows only below; the per-tick rows print with `--no-capture`.
- E0 arena probe (flat mesh reach from the pit centre, bearing of the ray in
  degrees): 0:56, 45:84, 90:65, 135:91, 180:53, 225:55, 270:41, 315:48 m.
  The pit is a bowl, not a 130 m runway. E1 and E2 stay on bearing 0. The long
  kites (E3, E4, E4b, E5) flee toward 135 (dog bearing 315, 91 m) for 14 s, not
  the 20 s the spec asked for: 20 s would leave the mesh.

## E1 baseline (bearing 0, 10 s)

Gap at 10 s is 23.88 (harness fact, asserted +-0.5; reproduced).

| t | dog to spawn | gap | ai_state | leash_trigger |
|---|---|---|---|---|
| 1 | 0.00 | 16.00 | Fighting | none |
| 2 | 8.12 | 13.88 | Fighting | none |
| 3 | 16.25 | 11.75 | Fighting | none |
| 4 | 24.38 | 9.63 | Fighting | none |
| 5 | 32.50 | 7.50 | Fighting | none |
| 6 | 39.00 | 7.00 | Fighting | none |
| 7 | 45.00 | 7.00 | Fighting | none |
| 8 | 51.00 | 7.00 | Leashing | ChaseOutward |
| 9 | 51.00 | 13.00 | Leashing | ChaseOutward |
| 10 | 46.13 | 23.88 | Leashing | none |

- The dog stands still for the first second: no route exists before the first AI
  tick (gap 16.00 = 10 + 6).
- From t = 6 the gap is exactly 7.00 at every AI tick; the goal is replanned at
  every AI tick (the player moved 6 > `REPATH_HORIZONTAL` 5) and each new goal
  is the player's position at that tick, pulled 1.0 short (`chase_goal`).
- At t = 8.0 the dog is 51.00 m from spawn (> 50, player further out than the
  dog): `ChaseOutward`, state Leashing, chase record cleared. The gap then opens
  (13.00, 23.88) while the dog walks home.

## E2 circle (radius 20 m round the spawn, 6.0 m/s, 20 s)

`leash_trigger` is `None` in all 200 rows (asserted). 

| t | 3 | 4 | 5 | 6 | 10 | 15 | 20 |
|---|---|---|---|---|---|---|---|
| gap | 13.19 | 7.89 | 6.83 | 7.77 | 6.93 | 6.93 | 6.93 |

The stall needs no leash: the gap settles at 6.93 (t = 10, 15, 20; 6.83 at t = 5 and 7.77 at t = 6), within 7 +- 1.5, `replanned=true` at every AI tick, state Fighting throughout.

## E3 long straight, leash 500 on the cloned record (bearing 315, 14 s)

| t | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 |
|---|---|---|---|---|---|---|---|---|---|---|
| spawn_d | 32.50 | 39.00 | 45.00 | 51.00 | 57.00 | 63.00 | 68.08 | 68.38 | 72.91 | 80.99 |
| gap | 7.50 | 7.00 | 7.00 | 7.00 | 7.00 | 7.00 | 8.41 | 14.37 | 19.29 | 20.54 |

- The 7.00 gap holds through t = 10, past the stock 55 m band (51 to 63 m from
  spawn at t = 8..10), state Fighting, no opening. With the leash out of reach
  the dog never leashes.
- The opening from t = 10.8 is the arena, not the leash. The dog is at
  (207.60, -685.30) with a one-point path, `route_end` (208.09, -682.62) and
  `goal` (208.28, -683.28), a `replanned=false` hold for about 0.8 s, then a
  replan to a route that ends at the dog. This is 68 m from spawn on the
  bearing-315 line, where E0 shows the flat mesh narrowing. The cause there is
  UNRESOLVED (mesh edge or an obstacle; not a ScavDog rule).

## E4 cadence 2 Hz (AI tick every 5th tick, leash 500, 14 s)

Steady gap 5.94 from t = 4 to 10 (E3: 7.00), a drop of 1.06 m. Goals at the
whole-second rows show `replanned=false` because those rows sit between AI
ticks. The per-tick rows show the dog holding the old route (`hold_no_repath`)
on every second AI tick: the goal has moved 3 m, under `REPATH_HORIZONTAL` 5.
The route end is therefore still up to 1 s old when the dog arrives. Same
opening after t = 10.8 (68 m from spawn) as E3.

## E4b cadence 10 Hz (extra harness variant, leash 500, 14 s)

Not in the spec. The gap closes to 3.96 at t = 3.6, inside the 4.07 reach, and
the dog then stands still (route cleared, `nav_len 0`) for about 4 s while the
player runs away (gap 6.36 at t = 4.0), then walks again.
Cause of the stand-still is UNRESOLVED (an attack hold is a guess; ai_state stays Fighting). TEST
ONLY: not graded.

## E5 target-update probe (E3 geometry, 14 s)

E5 (TEST ONLY): the probe logs the player's own entity position, so it is not an independent measurement of what the AI reads. What it does measure is goal staleness: at each AI tick the held goal is 7.00 m from the player (E5 probe lines at t = 5, 6, 7, 8: goal_lag=Some(6.999986)); 7.00 = 1.0 stop-short + 6.0 travel in one AI period, which is the H-cadence inference. That the AI reads the live position is from code reading (`fight_target.rs:127`, `let target_pos = t.position;`): RECONSTRUCTED, not measured.

## Verdicts (rule of the packet)

All verdicts are TEST ONLY / NOT TESTED LIVE: server-side harness measurements with the player position written directly; no client movement was involved.

| Hypothesis | Verdict | Why |
|---|---|---|
| H-cadence | UNRESOLVED by the rule | E2 (about 7) and E3 (7.00) are within 1.5 m of 7 m, and E3 does not close to 4.07, so it is not REFUTED. The E4 drop is 1.06 m, under the 2 m the rule needs, so it is not CONFIRMED. The 7.00 equals 1.0 (stop short of the target) + 6.0 (player travel in one AI period), and 10 Hz (E4b) reaches melee range; the 2 Hz result is blunted by `REPATH_HORIZONTAL`. STRONGLY INFERRED: the stall is a goal that is up to one AI period stale. |
| H-leash | CONFIRMED | E1: first gap growth over 0.6 m in 1 s is t = 9; `ChaseOutward` is first reported at t = 8.0 (within 1 s). E3: no opening to t = 10, through 51 to 63 m from spawn, with the leash out of reach. The rule's "E3 shows no opening" is read as "no opening while the dog is inside the arena (to t = 10.6, 51 to 66 m from spawn)". E3 does open after t = 10.8 at the mesh limit (see Route termination); this reading is the coder's judgment, STRONGLY INFERRED for the arena cause. |
| Route termination | UNRESOLVED (arena only) | Condition of the rule met in E3/E4 at 68 m from spawn (t = 11.1 to 12.0, route end 7.4 m from the goal, `replanned=false`), read literally; the earlier hold at t = 10.8 to 11.0 is only 0.69 m and does not meet it. The cause is arena geometry or an unexplained stop (UNRESOLVED), not the 7 m stall at 6 to 51 m from spawn. The only `replanned=false` stall with `route_end` near the dog and the goal 2+ m further out sits at the mesh limit (E3/E4, 68 m from spawn). Whether it is the pit's geometry or something else is UNRESOLVED (no mesh-edge probe was run); a larger arena or an edge probe is a new packet. |
| Target update | REFUTED for the server read path (by code reading only; not measured, the harness writes the position directly). A late client position update is UNRESOLVED (lab half, pending session 2). | Evidence class: code reading (`fight_target.rs:127`, `let target_pos = t.position;`). The E5 probe logs the player's own position, so it is no measurement of the read. |
| Client movement processing | UNRESOLVED | Lab half, pending session 2. |

## E2 revert check (spec)

The packet asks that E2's assertion fails with a 60 m circle. It does not: at
60 m the circle leaves the pit mesh, the goals are partial or off mesh, and the
dog peaks at 48.54 m from spawn with no trigger (gap 17 to 25). The assertion is
not vacuous: the same `leash_trigger` call returns `ChaseOutward` in E1 at
t = 8.0. Restored to 20 m. A 60 m check needs a larger arena.

Mechanism: H-leash CONFIRMED (the opening of the gap is the 50 + 5 leash,
`ChaseOutward` at 51 m from spawn). The 7 m stall itself is STRONGLY INFERRED
to be goal staleness at the 1 Hz AI tick, not confirmed by the rule.

Intended behaviour: undecided (architect, at the NM-D46b gate)