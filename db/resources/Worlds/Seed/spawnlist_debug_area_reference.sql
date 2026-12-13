--
-- Debug Area (world 1300) Z12 combat reference range: NC-03, spawns 14300-14319 (D-NC9).
-- Plan: docs/analysis/npc-combat-reference/README.md. Reference: docs/content/debug-area.md.
-- Templates: 1380/1381 in Entities/Seed/entity_templates_debug_area_reference.sql; 24, 4, 76 are
-- the real NID Guard, Prisoner retrieval unit and ScavDog templates.
--
-- Three pens on the flat navmesh terrace west of the south compound (y about 5.2-5.5), 46-72 m apart,
-- and the PRU alone on the open plaza, so a fight in one pen never pulls another and the reach guards hold.
-- NM-F04 (layout-proposal.md): 14301 PRU moved to the open plaza at (150, -1.42, -840) and
-- 14302 ScavDog 5 m south to (90, 5.41, -905) to clear the 14300 NID aggro overlap; heights
-- are the navmesh surface. TEST ONLY, NOT TESTED LIVE; obstacles UNVERIFIED (NM-F07 FU-3).
-- NM-D42: 14301's y was 0.12, 1.54 m above the ihpet_crater_light.nav floor (-1.424); grounded to -1.42.
-- Every row is aggressive
-- (aggression_override NULL = template default) with a 20 s respawn and no loot override.
-- Heading is yaw = atan2(dx, dz); all face east, toward the compound.

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14300, 100, 5.38, -860, 1.5708, 1300, 24, 'DebugArea_Ref_NID', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14301, 150, -1.42, -840, 1.5708, 1300, 4, 'DebugArea_Ref_PRU', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14302, 90, 5.41, -905, 1.5708, 1300, 76, 'DebugArea_Ref_ScavDog', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14303, 40, 5.38, -890, 1.5708, 1300, 1380, 'DebugArea_Ref_JaffaGuard', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14304, 40, 5.25, -900, 1.5708, 1300, 1381, 'DebugArea_Ref_JaffaLieutenant', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14305, 175, 18.13, -1025, 1.5708, 1300, 1382, 'DebugArea_J3_StaffF', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14306, 170, -6.90, -725, 1.5708, 1300, 1383, 'DebugArea_J3_StaffCover', NULL, 20);

-- Reserve 14307-14319 for the reference range.
SELECT pg_catalog.setval('spawnlist_spawn_id_seq', GREATEST((SELECT MAX(spawn_id) FROM spawnlist), (SELECT last_value FROM spawnlist_spawn_id_seq), 14319), true);
