# NY-54e: chase stop distance and melee reach for large creatures

**TEST ONLY / NOT TESTED LIVE.** Tests: `roster/spacing_investigation.rs`
(`live_db_investigation_spacing_*`). No runtime code changed.

## Measured (CURRENT CIMMERIA IMPLEMENTATION; Lomiada label: Current Cimmeria runtime observed)

Player still on the flat Ihpet pit floor, NPC 15 m away, Fighting, real mesh.

| Template | Chase stops at | First strike | Launches from |
|---|---|---|---|
| 71 Carnosaur | 3.00 m | 983 | 3.00 m |
| 73 Lenny | 3.00 m | 1433 | 3.00 m |
| 75 Rhinolion | 3.00 m | 1433 | 3.00 m |
| 79 Titan | no chase from 15 m; holds at 7.0 m and 8.0 m | 3501 at 15 m and 8 m; 3500 at 7.0 m | 15.0 m (3501); 7.0 m (3500); 8.0 m (3501) |
| 80 Twilla (stationary) | holds | 1433 at 2 and 3 m; 1216 at 5 and 8 m | 1433 does launch |

H1 (stop at COMBINED_RADII 1.0 m) is refuted for the in-range case. The 1.0 m
goal in `chase/policy.rs` only steers while the NPC is out of reach. Once the
centre distance is within the melee reach (`NPC_MELEE_RANGE` 3.0 m by default)
`fight.rs` takes the in-range branch, clears the path and strikes. The stop
distance is therefore the melee reach, centre to centre, regardless of body size.

## Cause class per Lomiada row

- Carnosaur neck, Rhinolion abdomen (the player's view intersects the body): stop distance. Lenny head: not explained by stop distance (UNRESOLVED / Unresolved).
  - (a) Stop distance is 3.0 m centre to centre for 71, 73 and 75: CURRENT
    CIMMERIA IMPLEMENTATION (stop distance = default reach 3.0 m); label Current
    Cimmeria runtime observed.
  - (b) That 3.0 m is smaller than the creature's forward extent, so the strike
    lands inside the mesh: STRONGLY INFERRED; label Strongly inferred; NY-54d forward extents: Carnosaur 3.06 m (marginal), Rhinolion 4.77 m (inside the mesh), Lenny 0.69 m (clear, so the Lenny row needs another cause: side half-width 0.92 m, head or neck bones, or a client-side view). Visible overlap on the client:
    UNRESOLVED; label Not tested.
- Twilla melee: not selection. 1433 launches at 2 and 3 m; the ranged 1216 wins
  only from 5 m, where the melee ability is out of reach. Class: CURRENT CIMMERIA
  IMPLEMENTATION; label Current Cimmeria runtime observed. Any visual
  mismatch of the melee animation is client-side (label Unresolved). 1433 needs
  a centre distance of 3.0 m or less (5 m and 8 m only ever launch 1216); a
  player at melee-looking range but beyond 3.0 m from the tree origin sees only
  1216 (STRONGLY INFERRED; label Strongly inferred). The test sets
  `is_stationary` on template 80, as spawn 14344 does in the seed
  (`roster/twilla.rs:18-26`).
- Titan: reach is not the problem at 15 m. A ranged ability reaches, so it
  never closes to its 7.2 m melee reach; 3500 is not launched from that spot.
  Class: CURRENT CIMMERIA IMPLEMENTATION (D-NY3 hold-band selection); label
  Current Cimmeria runtime observed. Measured at 7.0 m (inside the 7.2 m reach):
  3500 launches on each of four steps and the Titan holds; at 8.0 m 3501
  launches on each step and it holds (label Current Cimmeria runtime observed).

## Shape of NY-54l (replaces the held NR-41d; label Reconstructed)

Add a per-template body radius (a column beside `npc_melee_reach`, same loader).
Make the in-range test (`melee_reach_m`, `crates/cell-combat/src/cell/service/npc_ai/melee_reach.rs:14`) return `reach + radius`, and have the chase goal
(`chase/policy.rs::stop_distance`) stop no farther than that effective reach; `COMBINED_RADII` is only the chase-goal floor and stays.
Large creatures then hold off at a distance
that clears their mesh, while templates with no row or radius 0 keep today's 3.0 m. Selection and
cooldowns stay as they are, so no damage, HP or cooldown change (Q8). The
radius values need client-side bounds evidence per creature before seeding.
This shape (`reach + radius`) and the handoff § 4 sketch (`stop = COMBINED_RADII + h`, `reach = NPC_MELEE_RANGE + h`) both use NY-54d's forward extent `h` (metres) as the per-template input; they differ only in what the stop is measured against. The architect fixes the contract at the NY-54k gate.
