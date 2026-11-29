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
| 79 Titan | no chase | 3501 (ranged) | 15.0 m; 3500 never chosen |
| 80 Twilla (stationary) | holds | 1433 at 2 and 3 m; 1216 at 5 and 8 m | 1433 does launch |

H1 (stop at COMBINED_RADII 1.0 m) is refuted for the in-range case. The 1.0 m
goal in `chase/policy.rs` only steers while the NPC is out of reach. Once the
centre distance is within the melee reach (`NPC_MELEE_RANGE` 3.0 m by default)
`fight.rs` takes the in-range branch, clears the path and strikes. The stop
distance is therefore the melee reach, centre to centre, regardless of body size.

## Cause class per Lomiada row

- Carnosaur neck, Rhinolion abdomen, Lenny head (the player's view intersects
  the body): stop distance. A 3.0 m centre gap is smaller than the half-length of
  a large creature, so the strike lands while the player is inside the mesh. Class:
  CURRENT CIMMERIA IMPLEMENTATION (stop distance = default reach 3.0 m);
  label Current Cimmeria runtime observed. Which body part visibly overlaps is
  client-side and NOT TESTED LIVE (label Not tested).
- Twilla melee: not selection. 1433 launches at 2 and 3 m; the ranged 1216 wins
  only from 5 m, where the melee ability is out of reach. Class: CURRENT CIMMERIA
  IMPLEMENTATION; label Current Cimmeria runtime observed. Any visual
  mismatch of the melee animation is client-side (label Unresolved).
- Titan: reach is not the problem at 15 m. A ranged ability reaches, so it
  never closes to its 7.2 m melee reach; 3500 is not launched from that spot.
  Class: CURRENT CIMMERIA IMPLEMENTATION (D-NY3 hold-band selection); label
  Current Cimmeria runtime observed. Whether 3500 launches at 7.2 m is not
  measured here (label Not tested).

## Shape of NY-54l (replaces the held NR-41d; label Reconstructed)

Add a per-template body radius (a column beside `npc_melee_reach`, same loader)
and make the chase goal and the in-range test use `reach + radius` instead of
the global `COMBINED_RADII`. Large creatures then hold off at a distance
that clears their mesh, while small ones keep today's 3.0 m. Selection and
cooldowns stay as they are, so no damage, HP or cooldown change (Q8). The
radius values need client-side bounds evidence per creature before seeding.
