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
