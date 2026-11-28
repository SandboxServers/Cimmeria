--
-- Data for Name: npc_ability_presentation; Type: TABLE DATA; Schema: resources; Owner: -
--
-- NPC combat V1.2 (NY-24a, D-NY4). No rows yet: NY-31 adds the first row
-- (the ScavDog attack, template 76 with its own event set), and NY-24b
-- consumes the table. Table: resources/Entities/Tables/npc_ability_presentation.sql.
-- RECONSTRUCTED (NY-31): ScavDog (t76) Mob Strike plays set 1600, not the humanoid set 300 (D-NY2, D-NY4)
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (76, 1433, 1600);
