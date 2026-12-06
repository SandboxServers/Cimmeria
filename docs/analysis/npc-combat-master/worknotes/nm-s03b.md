# NM-S03b worknote (coder session 1)

## Done (commit dff388f86, WIP, unchecked)

- DB: `db/resources/Entities/Tables/npc_aggro_presentation.sql` (table, no rows), `Seed/npc_aggro_presentation.sql` (header only), PK on `template_id` in `_primary_keys.sql`, FKs to `entity_templates` and `event_sets` in `_foreign_keys.sql`, `\ir` lines in `db/database.sql`.
- cell-catalog: `spawner/aggro_presentation.rs` (`load_npc_aggro_presentation`), `pub use` in `spawner/mod.rs`.
- cell-combat: `npc_ai/aggro_presentation.rs` (`NpcAggroPresentation`, `send_aggro_presentation`), registered in `npc_ai/mod.rs`; call added in `combat_stance.rs` `sync_combat_stance` after the `onStateFieldUpdate` send, when `fighting`.
- cell: `service/aggro_presentation_load.rs` (`load`), `mod` in `service/mod.rs`, one call line in `startup.rs` before the melee-reach arm.

## Left

1. Nothing compiled or checked yet. Run `pwsh -NoProfile -File tools/build-lane/lane.ps1 cargo check -p cimmeria-cell-catalog -p cimmeria-cell-combat -p cimmeria-cell` and fix. Watch: `sqlx::PgPool` import in the cell loader, `db_pool` type at startup.rs (`pool` is `&PgPool`), `WireRoute` and `WireCtx` paths.
2. Tests: `crates/cell/src/cell/service/tests/npc_ai/aggro_presentation.rs` (S03-1..S03-6 per work-packets-x6.md § 7; copy `add_player`, `fixture`, `tick`, `npc_methods_to` from `tests/npc_ai/combat_stance.rs`), `mod` line in `tests/npc_ai/mod.rs`. Revert proof for S03-1.
3. Docs: `docs/gameplay/npc-ai.md` (aggro cue paragraph, TEST ONLY / NOT TESTED LIVE), `docs/architecture/npc-combat-presentation.md` (one row), database docs row (doc-update-map). CRLF.
4. Checks in order: fmt (`-p` each crate), clippy `-D warnings` per crate, tests for the three crates, `live-db-test.ps1 -E 'package(cimmeria-cell)'` (whole set), `-p cimmeria-test-support sentinel_lint`, `-p cimmeria-server target_scan`.
5. Commit as `NM-S03b` with the two trailers; amend nothing (squash-free: a final commit is fine).
6. Row S03a-1 is STRONGLY INFERRED, NOT TESTED LIVE. No seed rows in this packet.

Last check status: none run yet.
