# NM-B16a collision edge cases: worknote (part 1, review fix 1)

> Type: worknote. Audience: architect, packet-reviewer. Packet: NM-B16a (wave A6-4). TEST ONLY / investigation, NOT TESTED LIVE. The bodies are RECONSTRUCTED (D-NM31). No runtime change; no fix made (B16a-2).

Source: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/collision_edges.rs`. Harness: the pit of `convergence_investigation.rs`, `ai_step` from `separation.rs`, 20 AI steps per run. Reference radii: `COMBINED_RADII` 1.0 m (`chase/policy.rs`); body radius of template 82 = 0.5 m (no seeded row); template 79 (Titan) = 4.2 m (`body_radius.rs`). Pet and second player have no seeded radius; 0.5 m is assumed for the tables only.

Each run prints one table with a line per pair: `start` (distance before the first AI step), `d` (final distance), the sum of the two radii, and whether the final distance is closer than that sum. The closest pair seen over the run is printed on its own line with its pair indices (indices into the run's ids) and its 1-based AI step. A closest value equal to a pair's `start` means the minimum is the setup, not something separation produced.

## Case 1: cornered melee trio

- Setup: three Bull Jaffa (82) on the player at bearings 0, 15 and 30 degrees and 2 m. Initial pairs 0-1 0.52 m, 1-2 0.52 m, 0-2 1.04 m, so the 1.0 m sum is under pressure from step 1. **Deviation:** the pit has no named navmesh corner; the narrow wedge stands in for it. A true corner is **UNRESOLVED**.
- Observed (run output):
  - pair 0-1: start 0.52, final 2.38
  - pair 0-2: start 1.04, final 1.04
  - pair 1-2: start 0.52, final 1.46
  - closest over the run: 0.52 m, pair 1-2, step 1 (equal to its start; no later step went lower)
- Expected (D-NM31, B04): no pair closer than the 1.0 m sum after separation has acted.
- Verdict: **OK** for this wedge. Pairs 0-1 and 1-2 start inside the sum and end clear of it, so separation acted; the corner geometry itself is UNRESOLVED.

## Case 2: cover holder plus two melee Jaffa (two runs)

- Setup: holder (82) at bearing 90 and 2 m, a mobile Fighting NPC on its slot (not stationary, empty `nav_path`). Two melee Jaffa at 80 and 100 degrees and 2 m. Run A gives the holder id 0 (lowest); run B gives it id 2 (highest). `holder_start` is taken straight after the holder's `place`. **Deviation:** `walk_to_cover_slot` is not run; the slot is a plain `Vector3` argument, so the holder is a mobile NPC that was placed, not a cover-search result. The real cover walk is **UNRESOLVED**.
- Run A (holder id 0, index 0):
  - holder-melee pairs 0-1 and 0-2: start 0.35 each, final 1.33 each
  - melee pair 1-2: start 0.69, final 2.51
  - holder moved: 0.00 m
  - closest over the run: 0.35 m, pair 0-1, step 1 (equal to its start)
- Run B (holder id 2, index 2):
  - pair 0-1 (melee-melee): start 0.69, final 1.30 in two runs and 1.66 in two others (same code)
  - holder-melee pairs 0-2 and 1-2: start 0.35 each, final 2.23 or 1.62 (pair 0-2) and 3.19 or 2.99 (pair 1-2), differing between runs of the same code
  - holder moved: 1.94 m
  - closest over the run: 0.35 m, pair 0-2, step 1 (equal to its start)
- Expected (D-NM31, B04): no pair closer than 1.0 m at any step.
- Verdict: **finding**. The 0.35 m minimum in both runs is the setup: the holder and each melee Jaffa stand at 2 m (each holder-melee pair is 10 degrees apart: 2 * 2 * sin 5 degrees = 0.35 m; the melee pair is 20 degrees apart: 2 * 2 * sin 10 degrees = 0.69 m). It is not created by separation, and both overlapping pairs end clear. The push question is answered for the mobile-holder model only: when the holder has the highest id, the two lower-id melee Jaffa push it 1.94 m off its slot (run B); when it has the lowest id, it is not pushed (run A, 0.00 m). The real cover-slot holder is **UNRESOLVED**.

## Case 3: Titan (79) with two Jaffa (82)

- Setup: Titan at bearing 180 and 6 m; Jaffa at 150 and 210 degrees and 3 m.
- Observed:
  - Titan to Jaffa 1 (pair 0-1): start 3.72, final 5.16, against a 4.70 m sum
  - Titan to Jaffa 2 (pair 0-2): start 3.72, final 5.16, against a 4.70 m sum
  - Jaffa to Jaffa (pair 1-2): start 3.00, final 1.00, against a 1.00 m sum
  - closest over the run: 1.00 m, pair 1-2, step 2 (the Jaffa pair closed to 1.00 at two decimals (the sum; whether it is under 1.00 by less than 0.005 is not recorded) and did not go below it)
- Expected (D-NM31, B04): each pair clear of its own radii sum.
- Verdict: **OK** for the final state; start 3.72 is under the sum, so the Titan pairs began overlapping and ended clear. The Jaffa pair sits exactly at its sum from step 2; it is the pair to watch in a longer run.

## Case 4: pet and second player in the melee ring

- Setup: pet (owner 8, `PET_FIXTURE_TEMPLATE_ID`) at bearing 5 and 2 m; second player (9) at bearing 175 and 2 m; Jaffa at 0 and 180 degrees and 2 m. Each NPC overlaps one of the pet or the second player by about 0.17 m (distance 2 * 2 * sin 2.5 degrees). The pet and the second player take no AI step.
- Neighbour filter: separation scans `SpaceManager::npc_ids_near` (`queries.rs`), which keeps only non-player SGWMob (class 0x04) entities. The second player is not a neighbour in `npc_ids_near` (non-player SGWMob only). The pet is not a neighbour either: `spawn_pet_from_template` spawns it as `SGWPET_CLASS_ID` (`pets/spawn.rs`, debug_assert at line 228); the run prints `class_id pet=5 player2=2`, so neither passes the SGWMob filter.
- Observed:
  - NPC 0 to pet (pair 0-2): start 0.17, final 0.17
  - NPC 180 to second player (pair 1-3): start 0.17, final 0.17
  - NPC 0 to second player (pair 0-3): start 4.00, final 4.00
  - NPC 180 to pet (pair 1-2): start 4.00, final 4.00
  - NPC pair 0-1: start 4.00, final 4.00; closest NPC pair 4.00 m at step 1
  - pet to second player (pair 2-3): start 3.98, final 3.98
- Expected: NPCs clear of the pet and the second player by the assumed 0.5 m radii (sum 1.0 m).
- Verdict: **finding**. Both overlapping NPC pairs stay at 0.17 m for the whole run and the NPCs do not move (final equals start to two decimals). Separation does not act on the pet or the second player because neither is an SGWMob neighbour. The per-step NPC-to-pet distance is not recorded; only start and final are.

## Summary

- Findings for the architect: 2 (case 2: the 0.35 m overlap is setup, and a holder with the highest id is pushed 1.94 m; case 4: overlapping NPCs stay at 0.17 m from the pet and the second player because neither is a separation neighbour).
- Case 2 run B final distances vary between runs of the same code: finals 1.30 / 2.23 / 3.19 in two runs and 1.66 / 1.62 / 2.99 in two others (cause not investigated). The 1.94 m holder push, the starts and the closest pair are the same in all four.
- Case 1 final distances also vary between runs: 2.38 / 1.04 / 1.46 in three runs and 1.46 / 1.97 / 3.11 in one. The closest 0.52 m at step 1 and the verdict are the same in all four.
- UNRESOLVED: `walk_to_cover_slot` for a real cover holder (case 2); a true navmesh corner (case 1).
- No fix made (B16a-2). The tests assert only harness facts: entities on the map and the still player unmoved.
- Test run: `live_db_collision_*`, 4 passed (live-DB lane, `sgw_nm_b16a`), run with `--no-capture`.

Labels: TEST ONLY / investigation, NOT TESTED LIVE, RECONSTRUCTED.
