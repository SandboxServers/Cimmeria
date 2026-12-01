# NM-A16 ruling pass 2
History: pass 1 (0b6eeb03f) keyed travel on ability_id; review verdict decision; ruling re-keys on (ability_id, weapon_component).
Applied F1-F5 exactly as ruled. TEST ONLY / NOT TESTED LIVE.
Lane: fmt, clippy -D warnings ok (cell-world, cell-catalog, cell); nextest cell-world npc_combat_timing 4 passed; cell-catalog 300 passed; cell startup_order 2 passed; live-db-test projectile_travel 2 passed (1 target + startup pin).
Revert proofs (each failed as expected, then restored; tree clean of scratch edits):
1 travel_for ignoring weapon: travel_for_needs_the_weapon_component and live_db_projectile_travel_rows_load (Ashrak assert) failed.
2 seed source 'x': live_db_projectile_travel_rows_load failed (source lacks evidence class).
3 startup load call altered: startup_order::projectile_travel_rows_reach_the_space_manager_at_startup failed (restored with git checkout of startup.rs).
4 from_secs_f64: speed_delay_never_panics failed.
Note: NM-A16.md appended with a Progress line (CRLF verified). Seed files LF. NM-A17 edits in the ruling are for the ledger owner; not applied here.