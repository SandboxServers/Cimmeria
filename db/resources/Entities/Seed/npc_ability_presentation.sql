--
-- Data for Name: npc_ability_presentation; Type: TABLE DATA; Schema: resources; Owner: -
--
-- NPC combat V1.2 (NY-24a, D-NY4). NY-31 adds the first row (the ScavDog attack,
-- template 76 with its own event set); NY-24b consumes the table.
-- Table: resources/Entities/Tables/npc_ability_presentation.sql.
-- RECONSTRUCTED (NY-31, NM-C14a): ScavDog (t76) Mob Strike plays set 1624 (one-shot route, sAttack1; was 1600), not the humanoid set 300 (D-NY2, D-NY4)
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (76, 1433, 1624);
-- RECONSTRUCTED (NR-27a): Carnosaur (t71) Bite plays set 1610, not the humanoid set 300 (D-NY2, D-NY4)
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (71, 983, 1610);
-- RECONSTRUCTED (NR-27a): Rhinolion (t75) Mob Strike plays set 1611, not the humanoid set 300 (D-NY2, D-NY4)
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (75, 1433, 1611);
-- RECONSTRUCTED (NR-27b, NM-C14a): Lenny (t73) Mob Strike plays set 1625 (one-shot route, sMAttack1; was 1612), not the humanoid set 300 (D-NY2, D-NY4)
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (73, 1433, 1625);
-- RECONSTRUCTED (NR-27b): Twilla Tree (t80) Mob Strike plays set 1613, not the humanoid set 300 (D-NY2, D-NY4)
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (80, 1433, 1613);
-- RECONSTRUCTED (NR-27b): Twilla Tree (t80) Drone Ranged plays set 1614, not the borrowed drone set 15 (D-NY2, D-NY4)
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (80, 1216, 1614);

-- NM-C13 begin (owner NM-C13; ids per contract C3)
-- RECONSTRUCTED (NM-C13a): BattleWalker (t70) Drone Strike (1186) plays set 1618 (MAttack, sequence 3128), not the humanoid set 300 (D-NY2, D-NY4)
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (70, 1186, 1618);
-- RECONSTRUCTED (NM-C13a): BattleWalker (t70) Drone Ranged (1216) plays set 1619 (RAttack1, sequence 3129), not the borrowed drone set 15 (D-NY2, D-NY4)
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (70, 1216, 1619);
-- RECONSTRUCTED (NM-C13a): hostile Malfunctioning Drone (t1396) Drone Ranged (1216) plays set 1620 (Attack2, sequence 3130), not the borrowed drone set 15 (D-NY2, D-NY4)
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (1396, 1216, 1620);
-- NM-C13 end

-- NM-C14 begin (owner NM-C14; ids per contract C3)
-- NM-C14 end

-- NM-D07 begin (owner NM-D07; ids per contract C3)
-- RECONSTRUCTED (NM-D07): Straegis Fighter (t78) Energy Shock plays sBeamShoot (export 33, 2.433 s) through set 1632, not set 802's Beam_Source (D-NY2, D-NY4)
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (78, 221, 1632);
-- NM-D07 end

-- NM-D08 begin (owner NM-D08; ids per contract C3)
-- NM-D08 end

-- NM-D09 begin (owner NM-D09; ids per contract C3)
-- NM-D09 end

-- NM-D10 begin (owner NM-D10; ids per contract C3)
-- RECONSTRUCTED (NM-D10, re/staff-projectile.md D0): staff Jaffa Staff Auto Attack sends pfxDart (KD export 546 tracer) through set 1644
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (34, 584, 1644);
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (1380, 584, 1644);
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (1381, 584, 1644);
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (1382, 584, 1644);
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (1383, 584, 1644);
-- NM-D10 end

-- NM-D12 begin (owner NM-D12; ids per contract C3)
-- NM-D12 end

-- NM-D13 begin (owner NM-D13; ids per contract C3)
-- RECONSTRUCTED (NM-D13, NY-54g §2): Straegis Titan (t79) Ranged Attack (3501) plays set 1615 (KIS-SA_Beam_Source_Generic, sequence 3125), not set 1551's Effect_Source (D-NY2, D-NY4)
INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (79, 3501, 1615);
-- NM-D13 end

-- NM-D15 begin (owner NM-D15; ids per contract C3)
-- NM-D15 end

-- NM-D16 begin (owner NM-D16; ids per contract C3)
-- NM-D16 end

-- NM-D17 begin (owner NM-D17; ids per contract C3)
-- NM-D17 end

-- NM-D18 begin (owner NM-D18; ids per contract C3)
-- NM-D18 end
