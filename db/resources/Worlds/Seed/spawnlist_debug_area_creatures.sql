-- Debug Area (world 1300) Z13 creature range: NX-03, spawns 14320-14339 (V1.1 C2).
-- Plan: docs/analysis/npc-combat-v1-1/work-packets.md NX-03. Reference: docs/content/debug-area.md.
-- Templates: 79 is the real Straegis Titan; no new template. Horden (72) lost its spawn 14321 to D-NM12 (NM-D14a).
--
-- One lone pen, y grounded from ihpet_crater_light.nav. The Titan (35 m tall, scale 35.15) stands
-- on the open east flank at (540, -710), 131 m or more from every other world-1300 spawn, respawner
-- and ring pad. The row is aggressive (aggression_override NULL = template default) with a 30 s
-- respawn and drops loot table 40 (NX-13, D-NX8). Heading is yaw = atan2(dx, dz); it faces west, toward the Z1 arrival.
-- NM-D14a (D-NM12) removed the Horden row 14321: the Horden has no complete client assets (NY-54i).
-- The verbatim row and its restore step: docs/analysis/npc-combat-master/worknotes/removed-spawns.md.

-- RECONSTRUCTED (NX-13): the Titan's crystal drop, loot table 40 on this spawn only (D-NX8, README F7)
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, loot_table_id) VALUES (14320, 540, 16.62, -710, -2.2866, 1300, 79, 'DebugArea_NT_Titan', NULL, 30, 40);

-- Reserve 14322-14339 for the creature range.
SELECT pg_catalog.setval('spawnlist_spawn_id_seq', GREATEST((SELECT MAX(spawn_id) FROM spawnlist), (SELECT last_value FROM spawnlist_spawn_id_seq), 14339), true);
