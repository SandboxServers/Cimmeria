# Removed spawns

> Contract C7 ([work-packets.md](../work-packets.md)). One section per spawn row removed from the seeds, with the row verbatim so it can be restored. Spawnlist rows have no enable flag, so removal is the only way to switch a spawn off.

## Spawn 14321: Horden, Z13 creature range

- **File and line before removal:** `db/resources/Worlds/Seed/spawnlist_debug_area_creatures.sql:14`
- **Removed:** 2026-12-01 (NM-D14a)
- **Reason:** D-NM12. The Horden has no complete client assets (NY-54i: mesh only; `docs/reverse-engineering/findings/horden-assets.md`). Template 72, ability set 361 and ability 983 stay (`worknotes/nm-d04-horden-audit.md`).
- **Restore:** paste the row back at line 14 of `db/resources/Worlds/Seed/spawnlist_debug_area_creatures.sql` and reload the seeds; then revert the NM-D14a test changes (the tests assert the absence).

```sql
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14321, 320, -1.93, -820, -2.6891, 1300, 72, 'DebugArea_NT_Horden', NULL, 30);
```

## Spawn 13310: Horden, Z7 gallery

- **File and line before removal:** `db/resources/Worlds/Seed/spawnlist_debug_area_npcs.sql:64`
- **Removed:** 2026-12-01 (NM-D14a)
- **Reason:** D-NM12. The Horden has no complete client assets (NY-54i: mesh only; `docs/reverse-engineering/findings/horden-assets.md`). Template 72, ability set 361 and ability 983 stay (`worknotes/nm-d04-horden-audit.md`).
- **Restore:** paste the row back at line 64 of `db/resources/Worlds/Seed/spawnlist_debug_area_npcs.sql` and reload the seeds; and drop template 72 from `GALLERY_EXCLUSIONS` in `crates/cell-catalog/src/cell/spawner/tests/live_db_debug_area_npcs.rs`; then revert the NM-D14a test changes (the tests assert the absence).

```sql
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs, patrol_path_id, patrol_point_delay, aggression_override) VALUES (13310, 113.00, 23.06, -592.00, 3.1416, 1300, 72, 'DebugArea_Gallery_72', NULL, false, 20, NULL, NULL, 3);
```
