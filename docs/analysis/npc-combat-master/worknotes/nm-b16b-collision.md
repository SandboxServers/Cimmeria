# NM-B16b: collision and separation edge cases, part 2

Status: TEST ONLY / investigation, NOT TESTED LIVE. These are FINDINGS, not fixes.
There is no runtime change, so no revert proof applies: removing
`roster/collision_edges_2.rs` removes the cases. Tests: `roster/collision_edges_2.rs`
(four `#[tokio::test]` cases, live DB), helpers shared from `roster/collision_edges.rs`
(NM-B16a, made `pub(super)`, visibility only), `separation.rs` `decide` (made
`pub(super)`, visibility only) and `convergence_investigation.rs`.
The bodies are RECONSTRUCTED (D-NM31). No case asserts the spacing under study.

## Run

`pwsh tools/build-lane/live-db-test.ps1 collision_edges --no-capture`: 8 passed
(the four NM-B16a cases and the four NM-B16b cases). The NM-B16b numbers below are
the `eprintln!` lines of that run (lane log `20261207-073416-47304.log`).

## Case 1: per-body nav clearance (Titan and ScavDog, mirror-image routes)

Output:

    NM-B16b nav_route titan body_radius=Some(4.2) waypoints=2 length=11.31
    NM-B16b nav_route scavdog body_radius=Some(0.46) waypoints=2 length=11.31

- Setup: the Titan (79) at bearing 90 and the ScavDog at bearing 270, both 8 m from
  the player, route to a goal 8 m past the player. Both return a straight 2-waypoint
  route of 11.31 m; the starts are mirror images (bearing 90 and 270), so the equal
  length is geometry, not evidence about radius.
- The two bodies differ by 3.74 m in radius (4.2 against 0.46), and the two routes
  are mirror images of equal length.
- **Verdict: UNRESOLVED for a real doorway.** The pit has no doorway, so the flat
  floor stands in for the gap. The route query takes no body radius
  (`find_path(id, start, goal)`), so it is radius-free by signature. That is STRONGLY
  INFERRED from the signature, not shown by a doorway-width gap. A doorway-width test
  is the open step.

## Case 2: Titan radius against melee reach (body_radius row 79)

Output:

    NM-B16b titan_reach min_gap=8.00 body=4.20 sum_radii=4.70 inside_body=false first_cast_gap=Some(8.0) known_ability_max_range=[(3500, Some(0.0)), (3501, Some(30.0)), (3502, Some(30.0)), (3503, Some(30.0))] melee_reach=Some(7.2)
    NM-B16b titan_reach launch_outside_body=true

- Setup: the Titan 8 m from a still player at bearing 0, 20 AI ticks (200 movement
  ticks).
- The Titan never closed: `min_gap = 8.00`, so the player never stood inside the
  4.2 m body. `sum_radii` is 4.70 (4.2 + 0.5, `R_OTHER`). Its melee reach row is
  7.2 m (`npc_melee_reach`, row 79).
- The first launch was at a gap of 8.00 m, 3.80 m outside the body edge and 0.80 m
  beyond the 7.2 m melee reach.
- The launched ability id is not recorded: `decide` clears the abilities after each
  AI tick and `warmup_tick` clears `pending_cast`, so the id cannot be read after the
  run. The Titan's known abilities are 3500 (max_range 0.0) and 3501 to 3503
  (max_range 30.0), so the launch was one of these.
- **Verdict: UNRESOLVED for melee.** The Titan launched an ability at 8.00 m (one of
  3500 to 3503, id not recorded) and never closed, so melee reach against the 4.2 m
  body was not exercised. A launch is not a hit.

## Case 3: Jaffa at seed speed against a 6.0 m/s kiting player

Output (ai_tick 1 to 10, abridged):

    NM-B16b pursuit flee_end_on_mesh=true
    NM-B16b pursuit ai_tick=1 gap=16.00 ... ai_tick=10 gap=16.00
    NM-B16b pursuit jaffa_moved=54.00
    NM-B16b pursuit tail_in_7_pm_1_5=false

- Setup: the Jaffa (82) starts 10 m out at bearing 315 from the player; the player
  steps 0.6 m per movement tick (6.0 m/s) straight away, an AI tick every 10th
  movement tick, 10 s. The 60 m flee line ends on the navmesh (`flee_end_on_mesh=true`).
- The gap is 16.00 at every AI tick. The Jaffa moved 54.00 m in the run: none in the
  first second (no path before the first AI tick), then 6 m per AI tick, the same pace
  as the player. The 7 +- 1.5 band was not reached: `tail_in_7_pm_1_5=false`.
- **Verdict: the Jaffa keeps pace; no stall was observable, because it never closed to the 7 m band. The D46a stall is UNRESOLVED for the Jaffa.** Its speed is the 0.6 m per
  tick default (6.0 m/s, `move_speed` NULL, `COALESCE(t.move_speed, 0.6)` in
  `templates.rs:90`), equal to the player's, so the gap stays at 16.00 and never
  closes. The ScavDog in the [NM-D46a worknote](nm-d46a-chase-mechanism.md) closes about 2.1 m per second (its gaps fall 2.12 per AI tick,
  so it runs about 8.1 m/s against the 6.0 m/s player) and then stalls at 7.00. The
  closing speeds differ, so the D46a stall is neither shown general nor absent for the
  Jaffa: UNRESOLVED. A player speed under 6.0 m/s is the test that would show it.

## Case 4: separation timing of two overlapping Jaffa

Output:

    NM-B16b separation overlap_ticks=15 first_separated_tick=Some(15) flips_per_10s=0 combined_radii=1.00

- Setup: Jaffa 0 and Jaffa 1 about 0.35 m apart (2 m out, 10 degrees apart), a still
  player, 10 s. Pair distance is sampled every movement tick (100 per run).
- `overlap_ticks=15`: 15 movement ticks (0 to 14, 0-based) are under
  `COMBINED_RADII` (1.00). `first_separated_tick=Some(15)` (0-based, the 16th tick).
  So the pair is separated after 1.5 s.
- `flips_per_10s=0`: no direction flip in the pair distance over the run.
- **Verdict: separation takes about 1.5 s and there is no jitter in this pit.** The
  pair separates once and does not oscillate, so no cooldown-caused jitter is seen.
  This is one run of one geometry with a still player, with the make-room cooldown
  rewound 1 s per AI tick as in `separation.rs` `ai_step`.

## Summary

| Case | Result | Verdict |
|---|---|---|
| 1 nav clearance | mirror-image routes, same length 11.31 for radius 4.2 and 0.46 | UNRESOLVED for a real doorway; radius-free by signature (STRONGLY INFERRED); equal length is geometry, not radius evidence |
| 2 Titan reach | launch at 8.00 m, body 4.20 m, melee reach 7.2 m, never closed | UNRESOLVED for melee; launched id not recorded; a launch is not a hit |
| 3 Jaffa pursuit | gap 16.00 at every AI tick, Jaffa moved 54.00 m at 6 m per AI tick | keeps pace at 6.0 m/s, no stall at this speed; D46a stall UNRESOLVED |
| 4 separation | 15 overlap ticks, separated at 1.5 s, 0 flips | separates once, no jitter in this pit |

## Next step

- Case 1: a doorway-width gap in the mesh, with the same two bodies. Until then the
  verdict stays UNRESOLVED.
- Case 2: capture the launched ability id before `decide` clears it, then a player
  inside 7.2 m, to exercise melee reach against the 4.2 m body.
- Case 3: rerun at a player speed under 6.0 m/s. Until then it is not known whether
  the D46a stall is general.
- Nothing here changes runtime behaviour; any change needs its own packet.

Last check: `status=ok exit=0 ran=60.387s` (live-db collision_edges, 8 passed).
