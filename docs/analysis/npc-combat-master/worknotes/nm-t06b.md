# NM-T06b worknote (session 2)

Done (uncommitted except the WIP commit `NM-T06b WIP`):
- `turn_body_matrix.rs` compacted to 299 lines, fmt clean. Six scenarios over seven bodies.
- clippy `-D warnings` `--all-targets` on cimmeria-cell: ok.
- `turn_body_matrix` filter: 6 passed.
- whole `cimmeria-cell` tests: 963 passed, 0 failed, 1 ignored.
- live-DB for cimmeria-cell: run `live-db-test.ps1 -E 'package(cimmeria-cell)'` (the positional form matched zero tests).

Left:
1. Read the result of the live-DB run (background task bd9ru3rq0).
2. `-p cimmeria-test-support sentinel_lint`, `-p cimmeria-server target_scan` (lane cargo).
3. Revert proof: remove T06a pre-turn hunk in `crates/cell/src/cell/service/ticks/npc_movement.rs` locally, confirm moving-turn and leash rows fail, `git checkout -- <file>`. Never commit.
4. Docs (CRLF, UTF-8, no BOM): `registry/turning-creatures.md` section 3 sentence and section 4 item 8; `registry/turning-humanoid.md` same sentence; NM-V07 rows into `turning-creatures.md` section 5 (new) since scenario-matrix.md has no turning section; `npc-ai.md` per doc-update-map. Then npc-roster unittest.
5. Commit `NM-T06b` with the two trailer lines.

Next step: item 1.
