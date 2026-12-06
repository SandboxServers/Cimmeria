# NM-D45a: ScavDog speed 8.125 m/s (RECONSTRUCTED / TEST ONLY / NOT TESTED LIVE)

Contract: OWNER DECISION D-NM58 (2026-12-06), `move_speed` 0.8125 (D-NM65). Seed row: template 76 in `db/resources/Entities/Seed/entity_templates.sql`. Before = seed NULL (runtime default 0.6, 6.0 m/s); after = 0.8125. Source: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/scavdog_speed_investigation.rs` (TEST ONLY), run with `live-db-test.ps1 scavdog_speed_investigation --no-capture`.

## Chase: still player, dog placed at 10 m or 20 m

| start (m) | before 0.6: first attack (AI tick, gap) | before final gap (m) | after 0.8125: first attack (AI tick, gap) | after final gap (m) |
|---|---|---|---|---|
| 10 | 2, 4.00 | 4.00 | 2, 1.88 | 1.88 |
| 20 | 4, 2.00 | 2.00 | 3, 3.75 | 3.75 |

Reach 4.07 m, body stop 0.46 m. Every final gap is inside reach and above the stop.

## Kite: player walks straight away, start 10 m (gap in m after each second)

| second | before: player 6.0, dog 0.6 | before: player 8.125, dog 0.6 | after: player 6.0, dog 0.8125 | after: player 8.125, dog 0.8125 |
|---|---|---|---|---|
| 1 | 16.00 | 18.12 | 16.00 | 18.12 |
| 2 | 16.00 | 20.25 | 13.88 | 18.12 |
| 3 | 16.00 | 22.37 | 11.75 | 18.12 |
| 4 | 16.00 | 24.50 | 9.63 | 18.12 |
| 5 | 16.00 | 26.62 | 7.50 | 18.12 |
| 6 | 16.00 | 28.75 | 7.00 | 18.12 |
| 7 | 16.00 | 30.87 | 7.00 | 18.12 |
| 8 | 16.00 | 33.03 | 7.00 | 18.29 |
| 9 | 16.00 | 35.20 | 13.00 | 26.42 |
| 10 | 16.00 | 37.38 | 23.88 | 39.39 |

Reading: with the 0.6 dog, a 6.0 m/s player holds the gap, and a 8.125 m/s player opens it. With the 0.8125 dog, a 6.0 m/s player closes to 7.00 m, holds that gap for three seconds, then the gap opens to 13.00 m and 23.88 m (the dog stops pursuing; cause not established), and an 8.125 m/s player holds the gap at 18.12 m through second 7, reads 18.29 m at second 8, then the gap opens to 26.42 m at second 9 and ends at 39.39 m at second 10. The 6.0 m/s case never reaches the 4.07 m reach, so the spec's "at 6.0 the dog reaches reach" is not asserted (see the report).

## Leash return

The dog is set Leashing 15 m from its spawn in the pit and walks home on the seeded `move_speed`. Observed: the largest step per 100 ms tick is 0.8125 m (the seed), and the dog arrives Idle 0.00 m from its spawn. The test reads the seed (it fails with the NULL seed), asserts that no step is over 0.8125 m and that arrival is within 1.0 m of spawn. Revert proof (a temporary 3.0 m/s dog in the test): the step assertion fails at 3.0000 m.

## Pin

`live_db_scavdog_move_speed_is_0_8125` (corrective/scavdog.rs) passes with 0.8125. Revert proof (seed NULL): fails with `ScavDog move_speed is seeded, not NULL`.
