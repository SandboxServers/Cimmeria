# NM-O03d worknote (encounter release and expiry)

RECONSTRUCTED / OWNER DECISION D-NM63 / NOT TESTED LIVE.

## Done (committed)
- `cell::ownership::sweep` in cimmeria-cell-world: `ownership_sweep_tick` (1 Hz) and `clear_ownership`, with 8 unit tests in `sweep_tests.rs`.
- `clear_ownership(npc, "leash")` in `begin_leash`, with test `leash_begin_clears_ownership`.
- `clear_ownership(npc, "respawn")` in `forget_encounter_extensions`, with test `respawn_clears_encounter_ownership` in the cell crate.
- `ownership_sweep_tick` called in the 1 Hz block of `message_loop.rs`, after `npc_respawn_tick`.
- Catalog row `npc.ownership` / `encounter_released` in `docs/architecture/observability-target-catalog.md`.

## Deviation
- `clear_ownership` logs ids and `reason` only (no names). The leash and respawn call sites hold the entity alone; the sweep rows carry names. The `player_id` field is marked `// nt:id-only` for the unpaired-ID lint.

## Revert proofs (run, files restored and mtimes touched)
- Leash line removed: `leash_begin_clears_ownership` fails.
- Respawn line removed: `respawn_clears_encounter_ownership` fails.
- Sweep presence forced false: `an_owner_in_range_keeps_ownership_past_expiry` fails.
- Sweep call in `message_loop.rs` not reverted: no unit test covers the message loop.

## Checks (last run)
- fmt, clippy -D warnings (cell-world, cell-combat, cell): status=ok exit=0.
- live-db-test `package(cimmeria-cell)`: status=ok exit=0, 985 passed, 1 skipped.
- cimmeria-cell-combat: 1115 passed.
- sentinel_lint: 3 passed. target_scan: 8 passed. logging::: status=ok exit=0, 113 passed.

## Next step
- None for NM-O03d. Next packet is NM-O03e (kill credit through the owner).
