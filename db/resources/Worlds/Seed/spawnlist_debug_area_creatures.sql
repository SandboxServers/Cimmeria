-- Debug Area (world 1300) Z13 creature range: NX-03, spawns 14320-14339 (V1.1 C2).
-- Plan: docs/analysis/npc-combat-v1-1/work-packets.md NX-03. Reference: docs/content/debug-area.md.
-- Templates: 79 is the real Straegis Titan, 72 the real Horden; no new template.
--
-- Two lone pens, y grounded from ihpet_crater_light.nav. The Titan (35 m tall, scale 35.15) stands
-- on the open east flank at (540, -710), 131 m or more from every other world-1300 spawn, respawner
-- and ring pad, Horden included. Horden stands on the flat ground south of the arena at
-- (320, -820), 68 m from the nearest spawn and 246 m from the Titan. Both rows are aggressive
-- (aggression_override NULL = template default) with a 30 s respawn; Horden has no loot override
-- and the Titan drops loot table 40 (NX-13, D-NX8). Heading is yaw = atan2(dx, dz); both face west, toward the Z1 arrival.

-- RECONSTRUCTED (NX-13): the Titan's crystal drop, loot table 40 on this spawn only (D-NX8, README F7)
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, loot_table_id) VALUES (14320, 540, 16.62, -710, -2.2866, 1300, 79, 'DebugArea_NT_Titan', NULL, 30, 40);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14321, 320, -1.93, -820, -2.6891, 1300, 72, 'DebugArea_NT_Horden', NULL, 30);

-- Reserve 14322-14339 for the creature range.
SELECT pg_catalog.setval('spawnlist_spawn_id_seq', GREATEST((SELECT MAX(spawn_id) FROM spawnlist), (SELECT last_value FROM spawnlist_spawn_id_seq), 14339), true);
