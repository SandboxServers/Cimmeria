# NM-B16b: collision and separation edge cases, part 2

Status: TEST ONLY / investigation, NOT TESTED LIVE. These are FINDINGS, not fixes.
There is no runtime change, so no revert proof applies: removing
`roster/collision_edges_2.rs` removes the cases. Tests: `roster/collision_edges_2.rs`
(four `#[tokio::test]` cases, live DB), helpers shared from `roster/collision_edges.rs`
(NM-B16a, made `pub(super)`, visibility only) and `convergence_investigation.rs`.
The bodies are RECONSTRUCTED (D-NM31). No case asserts the spacing under study.

## Run

`pwsh tools/build-lane/live-db-test.ps1 collision_edges --no-capture`: 8 passed
(the four NM-B16a cases and the four NM-B16b cases). The NM-B16b numbers below are
the `eprintln!` lines of that run (lane log `20261207-072419-62868.log`).

## Case 1: per-body nav clearance (Titan and ScavDog, same route)

Output:

    NM-B16b nav_route titan body_radius=Some(4.2) waypoints=2 length=11.31
    NM-B16b nav_route scavdog body_radius=Some(0.46) waypoints=2 length=11.31

- Setup: the Titan (79) at bearing 90 and the ScavDog at bearing 270, both 8 m from
  the player, route to a goal 8 m past the player. Both return a route of 2 waypoints
  and length 11.31 m.
- The two bodies differ by 3.74 m in radius (4.2 against 0.46), and the route is the
  same.
- **Verdict: UNRESOLVED for a real doorway.** The pit has no doorway, so the flat
  floor stands in for the gap. The route query takes no body radius
  (`find_path(id, start, goal)`), so it is radius-free by signature. That is STRONGLY
  INFERRED from the signature, not shown by a doorway-width gap. A doorway-width test
  is the open step.

## Case 2: Titan radius against melee reach (body_radius row 79)

Output:

    NM-B16b titan_reach min_gap=8.00 body=4.20 sum_radii=4.70 inside_body=false first_cast_gap=Some(8.0)
    NM-B16b titan_reach hits_from_outside_body=true

- Setup: the Titan 8 m from a still player at bearing 0, 20 AI ticks (200 movement
  ticks).
- The Titan never closed: `min_gap = 8.00`, so the player never stood inside the
  4.2 m body. `sum_radii` is 4.70 (4.2 + 0.5, `R_OTHER`).
- The ability launched at a gap of 8.00 m, 3.80 m outside the body.
- **Verdict: the Titan can hit from outside its own body** (the launch is 3.80 m beyond
  the body edge), and the player was not inside the body at any tick. This records the
  launch distance only. Whether the hit lands at 8.00 m was not recorded.

## Case 3: Jaffa at seed speed against a 6.0 m/s kiting player

Output (ai_tick 1 to 10, abridged): every line is `gap=16.00`.

    NM-B16b pursuit ai_tick=1 gap=16.00 ... ai_tick=10 gap=16.00
    NM-B16b pursuit tail_in_7_pm_1_5=false

- Setup: the Jaffa (82) starts 10 m out, the player steps 0.6 m per movement tick
  (6.0 m/s), an AI tick every 10th movement tick, 10 s.
- The gap at each AI tick is 16.00 for all ten AI ticks. The player moves 6 m per AI
  tick and the Jaffa moved 0 m. So the Jaffa did not pursue at all in this harness.
  The 7 +- 1.5 band was not reached: `tail_in_7_pm_1_5=false`.
- **Verdict: no cadence stall to compare; the Jaffa did not follow.** The result
  differs from D46a's ScavDog E1. In D46a the dog did close (gap 16.00, 13.88, 11.75,
  9.63, 7.50, then a constant 7.00 from t = 6). Here the gap never fell. The cause (the
  Jaffa's aggro or AI state in this pit, or the harness setup) was NOT investigated in
  this packet. The 7.00 cadence stall of D46a is therefore not shown to be general
  for the Jaffa. The case records the difference; it does not explain it.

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
  This is one run of one geometry with a still player.

## Summary

| Case | Result | Verdict |
|---|---|---|
| 1 nav clearance | same route for radius 4.2 and 0.46, length 11.31 | UNRESOLVED for a real doorway; radius-free by signature (STRONGLY INFERRED) |
| 2 Titan reach | launch at 8.00 m, body 4.20 m, never inside | can hit from outside its body |
| 3 Jaffa pursuit | gap 16.00 at every AI tick, Jaffa did not move | no cadence stall to compare; differs from D46a E1; cause not investigated |
| 4 separation | 15 overlap ticks, separated at 1.5 s, 0 flips | separates once, no jitter in this pit |

## Next step

- Case 1: a doorway-width gap in the mesh, with the same two bodies. Until then the
  verdict stays UNRESOLVED.
- Case 3: find out why the Jaffa does not close (aggro or AI state, then the harness
  setup). Until then it is not known whether the D46a stall is general.
- Nothing here changes runtime behaviour; any change needs its own packet.

Last check: `status=ok exit=0` (live-db collision_edges, 8 passed).
