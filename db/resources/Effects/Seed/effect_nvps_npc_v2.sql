-- NPC combat V2 effect NVPs (NR-11, batch-spec.md § 3, decision D-NR8). Each pair
-- is the effect's own effect_desc; the lower id is HealthDamage, the next FocusDamage.
-- NVP ids 494-495 and 504-549 stay free (502-503 are effects_npc_v2_beacon.sql, NR-37). No script: NvpPlanner::add applies these.
SET search_path = resources, pg_catalog;

-- STRONGLY INFERRED (effect_desc): effect 774, ability 733 Fists Melee AA.
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (490, 774, 'HealthDamage', '10');
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (491, 774, 'FocusDamage', '100');

-- STRONGLY INFERRED (effect_desc): effect 657, ability 595 Automatic Weapon Melee AA.
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (492, 657, 'HealthDamage', '10');
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (493, 657, 'FocusDamage', '100');

-- STRONGLY INFERRED (effect_desc): effect 1381, ability 1216 Drone Ranged AA.
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (496, 1381, 'HealthDamage', '15');
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (497, 1381, 'FocusDamage', '150');

-- STRONGLY INFERRED (effect_desc): effect 1378, ability 1209 Drone Melee AA.
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (498, 1378, 'HealthDamage', '10');
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (499, 1378, 'FocusDamage', '100');

-- STRONGLY INFERRED (effect_desc): effect 1350, ability 1186 Drone Strike.
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (500, 1350, 'HealthDamage', '15');
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (501, 1350, 'FocusDamage', '125');

