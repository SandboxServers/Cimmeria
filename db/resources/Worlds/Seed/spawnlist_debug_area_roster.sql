-- Debug Area (world 1300) Z14 roster range: NR-03, spawns 14340-14349 (V2 contract C2). NR-41a adds the hostile drone 14364 (template 1396).
-- Plan: docs/analysis/npc-combat-v2/work-packets.md NR-03. Reference: docs/content/debug-area.md.
-- Templates 69-81 are the creature and mechanical rows already in entity_templates.sql; no new template.
-- Ten pens on the Z1 plaza ground that the arrival (251, 8, -962) reaches by navmesh path; y grounded from ihpet_crater_light.nav.
-- Each pen is 40 m or more from every world-1300 spawn, cover node and fixed point, 50 m or more from Horden, clear of the Slope patrol, and 150 m or more
-- from the Z13 Titan at (540, -710). Pens are 40 m or more apart. Every row is aggressive
-- (aggression_override NULL = template default) with a 20 s respawn and no loot override.
-- Heading 3.1416 faces -z, toward the Z1 plaza. NR-36 adds the human, Jaffa, Goa'uld and unarmed rows from 14360 (spawns 14360-14363).

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14340, -25, 30.45, -770, 3.1416, 1300, 74, 'DebugArea_NR_Creature_AMBRat', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14341, -20, 33.16, -725, 3.1416, 1300, 71, 'DebugArea_NR_Creature_Carnosaur', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14342, -20, 37.13, -670, 3.1416, 1300, 75, 'DebugArea_NR_Creature_Rhinolion', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14343, 5, 16.10, -800, 3.1416, 1300, 73, 'DebugArea_NR_Creature_Lenny', NULL, 20);
-- RECONSTRUCTED (NR-25): the Twilla Tree does not move (D-NR10)
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, is_stationary) VALUES (14344, 125, -12.10, -765, 3.1416, 1300, 80, 'DebugArea_NR_Creature_TwillaTree', NULL, 20, true);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14345, 120, -8.87, -810, 3.1416, 1300, 78, 'DebugArea_NR_Straegis_Fighter', NULL, 20);
-- RECONSTRUCTED (NR-37): the Beacon does not move (Beacon_Anim has no locomotion sequence, NR-34r)
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, is_stationary) VALUES (14346, 205, -10.47, -800, 3.1416, 1300, 77, 'DebugArea_NR_Straegis_Beacon', NULL, 20, true);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14347, 250, -8.61, -805, 3.1416, 1300, 69, 'DebugArea_NR_Mechanical_MalfunctioningDrone', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14348, 275, 5.35, -665, 3.1416, 1300, 70, 'DebugArea_NR_Mechanical_BattleWalker', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14349, 195, -2.16, -845, 3.1416, 1300, 81, 'DebugArea_NR_Mechanical_AncientDrone', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14360, 80, 21.31, -960, 3.1416, 1300, 1395, 'DebugArea_NR_Human_Firearm', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14361, 150, 5.62, -880, 3.1416, 1300, 34, 'DebugArea_NR_Jaffa_Staff', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14362, 46, 5.19, -810, 3.1416, 1300, 211, 'DebugArea_NR_Goauld_Ribbon', NULL, 20);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14363, 10, 5.19, -850, 3.1416, 1300, 82, 'DebugArea_NR_Unarmed_Fists', NULL, 20);
-- STRONGLY INFERRED (NR-41a): a hostile Malfunctioning Drone pen (template 1396) for set 373 (1216); 14347 stays friendly
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14364, 420, 4.13, -860, 3.1416, 1300, 1396, 'DebugArea_NR_Mechanical_HostileDrone', NULL, 20);
-- NM-D11 (D-NM14, TEST ONLY / NOT TESTED LIVE): the killable Ashrak variant (template 1397, level 1 = template 82's), same world, set and respawn as 14362.
-- Spot from radii and navmesh: R(1397) = R(211) = 18 (aggro and assist null -> 18, wander null -> 0). Nearest: 14361 R 18 at 41.2 m (need 40), 13620 R 25 at 46.6 m (need 45).
-- nav_inspect ihpet_crater_light.nav --probe arrival=251,8,-962 --probe ashrak_test=190,6.66,-890 exit 0: component 17 for both, h 0.00 m, dy -0.00 m.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (14365, 190, 6.66, -890, 3.1416, 1300, 1397, 'DebugArea_NR_Goauld_RibbonTestVariant', NULL, 20);

-- Reserve 14350-14399 for the rest of the Z14 block (NR-10).
SELECT pg_catalog.setval('spawnlist_spawn_id_seq', GREATEST((SELECT MAX(spawn_id) FROM spawnlist), (SELECT last_value FROM spawnlist_spawn_id_seq), 14399), true);
