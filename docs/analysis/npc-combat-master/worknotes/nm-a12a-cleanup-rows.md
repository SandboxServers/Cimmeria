# NM-A12a worknote: Beacon cleanup rows as server-side tests

Status label for every row: `TEST ONLY / NOT TESTED LIVE`. Server state is `Current Cimmeria runtime observed` (the test assertions held on this commit's live-DB run). Beam and circle end paths are from A22 § 4 and A23 § 7, evidence class `STRONGLY INFERRED`.

The Straegis Beacon beam is seq 2834's `pfx1` emitter, attached to the player, lifespan 0. The circles fade 2.0 s after the beam's system stops. No server message or client event named in A22 ends the beam except level teardown.

## Table: eleven rows of `re/beacon-circles.md` § 4

| row | test name | server state after the event (from the test) | beam end path | circles end path | status |
|---|---|---|---|---|---|
| 1 | `live_db_investigation_beacon_effect_dies_with_the_beacon` | no effect 9180 on player, Beacon dead, no cast | none server-side; NM-A12b (OD-10) or client patch (NM-C12 pending row) | none server-side; client fade 2.0 s after beam stops | Test ONLY / NOT TESTED LIVE |
| 2 | `live_db_investigation_beacon_effect_after_player_death` | no effect on player, player dead, no cast | none server-side; NM-A12b (OD-10) or client patch (NM-C12 pending row) | none server-side; client fade 2.0 s after beam stops | Test ONLY / NOT TESTED LIVE |
| 3 | `live_db_investigation_beacon_effect_after_player_leaves_range` | no effect on player at 60 m, no damage | none server-side; NM-A12b (OD-10) or client patch (NM-C12 pending row) | none server-side; client fade 2.0 s after beam stops | Test ONLY / NOT TESTED LIVE |
| 4 | `live_db_beacon_cleanup_row4_disengage` | Beacon forced Idle with no target; no pulse instance or effect 9180 on player | none server-side; NM-A12b (OD-10) or client patch (NM-C12 pending row) | none server-side; client fade 2.0 s after beam stops | Test ONLY / NOT TESTED LIVE (disengage path STRONGLY INFERRED, see note) |
| 5 | `live_db_investigation_beacon_effect_after_beacon_leash_or_reset` | no effect on player, Beacon not Fighting, no damage | none server-side; NM-A12b (OD-10) or client patch (NM-C12 pending row) | none server-side; client fade 2.0 s after beam stops | Test ONLY / NOT TESTED LIVE |
| 6 | `live_db_investigation_beacon_effect_after_beacon_despawn` | no effect on player, no Beacon, no cast, no damage | none server-side; NM-A12b (OD-10) or client patch (NM-C12 pending row) | none server-side; client fade 2.0 s after beam stops | Test ONLY / NOT TESTED LIVE |
| 7a | `live_db_investigation_beacon_effect_after_beacon_respawn` | respawned Beacon inherits no instance and pulses again | none server-side; NM-A12b (OD-10) or client patch (NM-C12 pending row) | none server-side; client fade 2.0 s after beam stops | Test ONLY / NOT TESTED LIVE (respawn simulated, spawner timer not driven) |
| 7b | `live_db_beacon_cleanup_row7b_player_release` | player dead after resolver, then released: alive, full pools, no pulse instance, no effect 9180 | none server-side; NM-A12b (OD-10) or client patch (NM-C12 pending row) | none server-side; client fade 2.0 s after beam stops | Test ONLY / NOT TESTED LIVE (STRONGLY INFERRED negative, A22 § 4) |
| 8 | `live_db_beacon_cleanup_row8_interruption_has_no_window` | seeded ability 3510: warmup 0.0, event_set_id 1509, effect_ids [9180] | none server-side; no beam before `Ability_End` (instant cast); NM-A12b or client patch | none server-side; client fade 2.0 s after beam stops | Test ONLY / NOT TESTED LIVE (STRONGLY INFERRED, A22 row 8) |
| 9 | `live_db_investigation_beacon_effect_after_effect_expires_or_is_cancelled` | no effect or pulse instance to expire or cancel | none server-side; NM-A12b (OD-10) or client patch (NM-C12 pending row) | none server-side; client fade 2.0 s after beam stops | Test ONLY / NOT TESTED LIVE |
| 10 | `live_db_investigation_beacon_effect_after_effect_expires_or_is_cancelled` | same test as row 9 (shared name, rows 9 and 10 of the map) | none server-side; NM-A12b (OD-10) or client patch (NM-C12 pending row) | none server-side; client fade 2.0 s after beam stops | Test ONLY / NOT TESTED LIVE |

Notes:

- Rows 1, 2, 3, 5, 6, 7a, 9 and 10 are NM-A05 tests in `corrective/beacon_effect_lifecycle.rs`, unchanged in assertions. Only their helpers became `pub(super)`.
- Row 4 sets Idle and no target directly with `force_ai_state`, so it pins the state a disengage ends in. It does not drive a separate disengage code path (STRONGLY INFERRED).
- Row 7b's revert gate: skipping `resolve_death_for_test` makes the `is_dead_state` precondition fail (verified: the lane run failed at that assertion, exit 100).

## Pending row for NM-C12

Straegis Beacon beam (seq 2834 pfx1, lifespan 0) and red circles have no client-side end except level teardown (A22 § 4, A23 § 7). Server end path: NM-A12b if OD-10 picks (a); otherwise a client requirement.

## Open items

- No assertion failed on today's code, so no row was renamed to `live_db_investigation_beacon_cleanup_row<n>_...`.
- Beam and circle ends are not tested live. Server-side visual end depends on OD-10.
