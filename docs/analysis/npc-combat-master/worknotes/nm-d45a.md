# NM-D45a: ScavDog runs at 8.125 m/s (worknote, RECONSTRUCTED / TEST ONLY / NOT TESTED LIVE)

Contract: OWNER DECISION D-NM58 (2026-12-06); `move_speed` 0.8125 (D-NM65). Seed row: template 76 in `db/resources/Entities/Seed/entity_templates.sql` (was NULL, runtime default 0.6 = 6.0 m/s; now 0.8125 = 8.125 m/s). Full measured tables: `docs/analysis/npc-combat-master/worknotes/nm-d45-speed.md`.

## Done
- Seed row 76 `move_speed` 0.8125 with a label comment (one row only).
- Pin `live_db_scavdog_move_speed_is_0_8125` (`corrective/scavdog.rs`): passes at 0.8125; fails on the NULL seed (revert proof).
- Investigation `roster/scavdog_speed_investigation.rs` (registered in `roster/mod.rs`): chase from 10 and 20 m, kite at 6.0 and 8.125 m/s, leash step below `ROUTE_END_REACHED`.
- Doc: `re/movement-rotation-integration.md` § 6.4 one-line append (D-NM58, D-NM65).
- `docs/gameplay/npc-ai.md` checked: no ScavDog speed statement (line 367 is reach, line 744 is the generic mechanism), so no row added.

## Measured (summary)
- Chase, still player: 10 m start, first attack at AI tick 2 (gap 1.88 m, 0.8125) vs tick 4 (gap 4.00 m, 0.6); 20 m start, final gap 3.75 m (0.8125) vs 2.00 m (0.6). All final gaps inside reach 4.07 m and above the 0.46 m stop.
- Kite, 10 s, start 10 m: with the 0.8125 dog, a 6.0 m/s player is caught and held at about 7.00 m; an 8.125 m/s player keeps the gap at about 18 m. Assert only at 8.125 (gap at 10 s >= 9.00 m).

## UNRESOLVED caveat
- The client is told `runSpeed` 6.0 (wire), the seed now says 8.125. The 6.0 m/s dog holds about 7 m against a 6.0 m/s player, so no reach is asserted for the 6.0 m/s kite row. V05-3 (lab check) settles which speed the client shows.

## Left
- Nothing in NM-D45a. NM-D45b (docs) is next, in the same worktree.

## Last check
- Pin and investigation: 11 passed (scavdog filter). cimmeria-cell live-db: 985 passed, 1 skipped. cimmeria-cell-catalog: 311 passed. sentinel_lint 3 passed; target_scan 8 passed; logging:: 113 passed; roster unittest 46 OK; fmt ok; clippy -D warnings ok.
- status=ok (final run)
