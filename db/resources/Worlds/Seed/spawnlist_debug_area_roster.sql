-- Debug Area (world 1300) Z14 roster range: NR-03, spawns 14340-14349 (V2 contract C2).
-- Plan: docs/analysis/npc-combat-v2/work-packets.md NR-03. Reference: docs/content/debug-area.md.
-- Templates 69-81 are the creature and mechanical rows already in entity_templates.sql; no new template.
-- Ten pens on the open flat band north of the Z1 plaza, y grounded from ihpet_crater_light.nav (0.19 m).
-- Each pen is 60 m or more from every world-1300 spawn, cover node and fixed point, and 150 m or more
-- from the Z13 Titan at (540, -710). Pens are 60 m or more apart. Every row is aggressive
-- (aggression_override NULL = template default) with a 20 s respawn and no loot override.
-- Heading 3.1416 faces -z, toward the Z1 plaza. NR-10 adds the human, Jaffa and Goa'uld rows from 14360.

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14340, -280, 0.19, 40, 3.1416, 1300, 74, 'DebugArea_NR_Creature_AMBRat', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14341, 780, 0.19, 40, 3.1416, 1300, 71, 'DebugArea_NR_Creature_Carnosaur', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14342, -220, 0.19, 40, 3.1416, 1300, 75, 'DebugArea_NR_Creature_Rhinolion', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14343, -300, 0.19, -20, 3.1416, 1300, 73, 'DebugArea_NR_Creature_Lenny', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14344, 720, 0.19, 40, 3.1416, 1300, 80, 'DebugArea_NR_Creature_TwillaTree', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14345, 800, 0.19, -20, 3.1416, 1300, 78, 'DebugArea_NR_Straegis_Fighter', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14346, -160, 0.19, 40, 3.1416, 1300, 77, 'DebugArea_NR_Straegis_Beacon', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14347, 660, 0.19, 40, 3.1416, 1300, 69, 'DebugArea_NR_Mechanical_MalfunctioningDrone', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14348, -240, 0.19, -20, 3.1416, 1300, 70, 'DebugArea_NR_Mechanical_BattleWalker', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14349, -300, 0.19, -80, 3.1416, 1300, 81, 'DebugArea_NR_Mechanical_AncientDrone', NULL, 20);

-- Reserve 14350-14399 for the rest of the Z14 block (NR-10).
SELECT pg_catalog.setval('spawnlist_spawn_id_seq', GREATEST((SELECT MAX(spawn_id) FROM spawnlist), (SELECT last_value FROM spawnlist_spawn_id_seq), 14399), true);
