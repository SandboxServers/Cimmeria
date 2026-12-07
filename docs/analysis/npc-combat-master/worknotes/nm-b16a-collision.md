# NM-B16a collision edge cases: worknote (part 1)

> Type: worknote. Audience: architect, packet-reviewer. Packet: NM-B16a (wave A6-4). TEST ONLY / investigation, NOT TESTED LIVE. The bodies are RECONSTRUCTED (D-NM31). No runtime change; no fix made (B16a-2).

Source: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/collision_edges.rs`. Harness: the pit of `convergence_investigation.rs`, `ai_step` from `separation.rs`, 20 AI steps per case. Reference radii: `COMBINED_RADII` 1.0 m (`chase/policy.rs`); body radius 82 = 0.5 m (no seeded row); 79 (Titan) = 4.2 m (`body_radius.rs`). Pet and second player have no seeded radius; 0.5 m is assumed for the table only.

Each case prints one `eprintln!` table: final pair distance, the sum of radii, and whether the final distance is closer than that sum. The minimum distance over the run is printed separately, because the table holds only final values.

## Case 1: cornered melee trio

- Setup: three Bull Jaffa (82) on the player at bearings 0, 45 and 90 and 2 m. **Deviation:** the pit has no named navmesh corner, so the wedge stands in for it.
- Observed (final): pairs 1.53, 2.83 and 1.53 m. Minimum over the run: 1.53 m.
- Expected (D-NM31, B04): no pair closer than the 1.0 m sum.
- Verdict: **OK** for this geometry. A true navmesh corner is not measured; a follow-up case would need a corner point from the pit mesh.

## Case 2: cover holder plus two melee Jaffa

- Setup: holder (82) at bearing 90 and 2 m, modelled as stationary at its slot. Two melee Jaffa at 80 and 100 degrees and 2 m. **Deviation:** `walk_to_cover_slot` is not run; the slot is a plain point, so the holder is modelled and not assigned by the cover search.
- Observed: holder moved 0.00 m (it is stationary by construction, so the push question is not measured). Final pairs 1.33, 1.33 and 2.51 m. Minimum over the run: **0.35 m**, below the 1.0 m sum at some step.
- Expected (D-NM31, B04): no pair closer than 1.0 m at any step.
- Verdict: **finding** (transient overlap of 0.35 m against a 1.0 m sum; the final state is clear). Whether separation pushes a real cover holder off its slot: **UNRESOLVED**, because the holder was not a live cover-slot holder in this case.

## Case 3: Titan (79) with two Jaffa (82)

- Setup: Titan at bearing 180 and 6 m; Jaffa at 150 and 210 degrees and 3 m.
- Observed (final): Titan to each Jaffa 5.16 m against a 4.70 m sum (clear). Jaffa to Jaffa 1.00 m against a 1.00 m sum (at the limit). Minimum over the run: 1.00 m.
- Expected (D-NM31, B04): each pair clear of its own radii sum.
- Verdict: **OK** for the final state. The Jaffa pair sits exactly at its sum, and it is the pair to watch in a longer run.

## Case 4: pet and second player in the melee ring

- Setup: pet (owner 8, `PET_FIXTURE_TEMPLATE_ID`) at bearing 90 and 2 m; second player (9) at 270 and 2 m; Jaffa at 0 and 180 and 2 m. The pet and the second player take no AI step.
- Observed (final): NPC to pet 2.83 m each; NPC to second player 2.83 m each; the two Jaffa 4.00 m apart. Minimum NPC pair over the run: 4.00 m.
- Expected: NPCs clear of the pet and the second player by the assumed 0.5 m radii (sum 1.0 m).
- Verdict: **OK** for this layout. Separation from the pet and the second player is not exercised: they never come within 1.0 m of an NPC.

## Summary

- Findings for the architect: 1 (case 2, transient overlap 0.35 m against 1.0 m).
- UNRESOLVED: whether separation pushes a live cover holder off its slot (case 2 modelled it as stationary); a corner geometry test for case 1.
- No fix made (B16a-2). The tests assert only harness facts: entities on the map and the still player unmoved.
- Test run: `live_db_collision_*`, 4 passed (live-DB lane, `sgw_nm_b16a`).

Labels: TEST ONLY / investigation, NOT TESTED LIVE, RECONSTRUCTED.
