# NM-S03b worknote

## Done (at 58e145cba)

- DB: `db/resources/Entities/Tables/npc_aggro_presentation.sql` (table, no rows), `Seed/npc_aggro_presentation.sql` (header only), PK on `template_id` in `_primary_keys.sql`, FKs to `entity_templates` and `event_sets` in `_foreign_keys.sql`, `\ir` lines in `db/database.sql`.
- cell-catalog: `spawner/aggro_presentation.rs` (`load_npc_aggro_presentation`), `pub use` in `spawner/mod.rs`.
- cell-combat: `npc_ai/aggro_presentation.rs` (`NpcAggroPresentation`, `send_aggro_presentation`), registered in `npc_ai/mod.rs`; call added in `combat_stance.rs` `sync_combat_stance` after the `onStateFieldUpdate` send, when `fighting`.
- cell: `service/aggro_presentation_load.rs` (`load`), `mod` in `service/mod.rs`, one call line in `startup.rs` before the melee-reach arm.
- Tests: six tests in `crates/cell/src/cell/service/tests/npc_ai/aggro_presentation.rs` (S03-1..S03-6).
- Ashrak variant guard: `npc_aggro_presentation` in the table list and a `mirror!` line.
- Docs: `docs/gameplay/npc-ai.md` (aggro cue paragraph), `docs/architecture/npc-combat-presentation.md` (one row), `docs/architecture/observability-target-catalog.md` (`npc_ai.stance` row gains the two DEBUG events).

## Checks at 58e145cba

- fmt on cimmeria-cell, cimmeria-cell-combat, cimmeria-cell-catalog.
- clippy `--all-targets -- -D warnings` on the same three crates.
- `live-db-test.ps1 -E 'package(cimmeria-cell)'`: 969 passed, 1 skipped (includes `live_db_ashrak_variant_parity`).
- `-p cimmeria-test-support sentinel_lint`: 3 passed.
- `-p cimmeria-server target_scan`: 8 passed.

## Left

- Nothing for S03b. S03c adds the rows.
- The S03a-1 row stays STRONGLY INFERRED, NOT TESTED LIVE.
- S03a-2 shows Goa'uld is `wait-V00` (no `xSignalRally` in `GM_`/`GF_`); S03c gives Goa'uld no row (see donor record § 5).

Last check status: see the fix report for pass 1.
