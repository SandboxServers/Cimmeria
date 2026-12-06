--
-- Data for Name: npc_melee_reach; Type: TABLE DATA; Schema: resources; Owner: -
--
-- NPC combat V1.2 (NX-32c, D-NY13), extended by NM-B04 (contract C8, OD-4). Table: resources/Entities/Tables/npc_melee_reach.sql.
-- One row per body from docs/analysis/npc-combat-master/registry/body-dimensions.md (NM-B15). body_radius_m = column 2, the collision radius (STRONGLY INFERRED: client cylinder formula, B09). reach_m + body_radius_m = column 3, the reach proposal (RECONSTRUCTED: 3.0 m + forward extent, B10). Look-alike bodies share a row only where B15 lists the evidence.
-- 79 Straegis Titan: NX-32c 7.2 m = 3.0 m + the 4.2 m physics-box half-width (STRONGLY INFERRED), stored as reach 3.0 + body 4.2 (RECONSTRUCTED physics extent, OD-4). The 9.25 m client cylinder radius (B15, S) exceeds the reach: UNRESOLVED, NM-V02.
-- 4 and 145 CA drone tank (same body).
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (4, 3.56, 0.51);
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (145, 3.56, 0.51);
-- 15 and 24 human male (same body).
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (15, 2.91, 0.25);
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (24, 2.91, 0.25);
-- 34 Jaffa male and 105 Unas (base body as 34).
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (34, 2.89, 0.34);
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (105, 2.89, 0.34);
-- 69 and 1396 Goa'uld drone (same body).
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (69, 3.78, 0.64);
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (1396, 3.78, 0.64);
-- 70 BattleWalker.
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (70, 5.48, 1.47);
-- 71 Carnosaur.
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (71, 4.64, 1.42);
-- 73 Lenny.
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (73, 3.24, 0.45);
-- 74 AMB rat.
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (74, 3.09, 0.29);
-- 75 Rhinolion.
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (75, 5.51, 2.26);
-- 76 ScavDog: effective reach 4.07 m (was 3.0).
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (76, 3.61, 0.46);
-- 77 Straegis Beacon.
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (77, 3.65, 0.66);
-- 78 Straegis Fighter.
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (78, 3.14, 0.60);
-- 79 Straegis Titan: effective reach 7.2 m (unchanged), body 4.2 m.
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (79, 3.0, 4.2);
-- 80 Twilla tree.
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (80, 3.66, 0.85);
-- 81 Ancient drone.
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (81, 3.39, 0.67);
-- 210 and 211 Goa'uld male ribbon body.
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (210, 2.88, 0.26);
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (211, 2.88, 0.26);
-- 1397 mirrors 211 (live_db_ashrak_variant_parity).
INSERT INTO npc_melee_reach (template_id, reach_m, body_radius_m) VALUES (1397, 2.88, 0.26);
