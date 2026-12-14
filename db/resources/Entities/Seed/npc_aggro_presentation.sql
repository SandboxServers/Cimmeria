--
-- Data for Name: npc_aggro_presentation; Type: TABLE DATA; Schema: resources; Owner: -
--
-- NM-S03b adds the table. NM-S03c seeds one row per faction-10 human and Jaffa
-- template with an ability set (registry/aggro-donors.md § 6, D-NM64), all with
-- the donor pair set 792 / event 1001; STRONGLY INFERRED, NOT TESTED LIVE.
-- Table: resources/Entities/Tables/npc_aggro_presentation.sql.
-- STRONGLY INFERRED (NM-S03c-1, D-NM39, D-NM57): NID Guard (t24, BS_HumanMale) plays the
-- signal-rally source sequence once on entering combat: set 792 'Signal rally source',
-- event 1001, sequence 1845, xSignalRally in the HM_ Generic AnimSet. Donor record
-- registry/aggro-donors.md § 1. NPC-body AnimSet load UNRESOLVED; NOT TESTED LIVE.
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (24, 792, 1001);
-- STRONGLY INFERRED (NM-S03c-2, D-NM39, D-NM57, D-NM64): faction-10 human templates with an
-- ability set (BS_HumanMale; 170 BS_HumanFemale, xSignalRally in HF_ Generic) play the same
-- signal-rally source as t24 once on entering combat. Donor record registry/aggro-donors.md § 6.
-- NPC-body AnimSet load UNRESOLVED; NOT TESTED LIVE.
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (15, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (146, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (148, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (151, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (152, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (169, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (170, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (171, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (181, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (182, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (183, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (184, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (185, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (186, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (218, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (222, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (223, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (1341, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (1372, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (1375, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (1376, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (1377, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (1395, 792, 1001);
-- STRONGLY INFERRED (NM-S03c-3, D-NM39, D-NM57, D-NM64): faction-10 Jaffa templates with an
-- ability set (BS_JaffaMale, xSignalRally in JM_ Generic; BS_JaffaFemale, JF_ Generic) play the
-- signal-rally source once on entering combat. Unas 105-110 and 132-137 get no row (directive
-- § 12.3). Donor record registry/aggro-donors.md § 6. NPC-body AnimSet load UNRESOLVED; NOT TESTED LIVE.
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (34, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (35, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (82, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (83, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (84, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (85, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (86, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (87, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (88, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (89, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (90, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (91, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (92, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (93, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (94, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (95, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (96, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (97, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (98, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (99, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (100, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (101, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (102, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (111, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (112, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (113, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (114, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (115, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (116, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (117, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (118, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (119, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (120, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (121, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (122, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (123, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (124, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (125, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (126, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (127, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (128, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (129, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (130, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (131, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (138, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (139, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (142, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (143, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (144, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (200, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (202, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (203, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (208, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (221, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (1340, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (1342, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (1343, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (1380, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (1381, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (1382, 792, 1001);
INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (1383, 792, 1001);
