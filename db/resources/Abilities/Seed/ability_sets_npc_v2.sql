-- NPC combat V2 ability sets (NR-11, batch-spec.md § 2). No set holds 592.
-- Reserved and not seeded: 365, 367-372, 376-379, 387-389, 391-399. Sets 385 (NR-31) and 386 (NR-37) live in ability_sets_npc_v2_straegis.sql.
SET search_path = resources, pg_catalog;

-- STRONGLY INFERRED (weapon-map.md): WP-Human rifle and SMG -> 559 and 595 (B1 humans, NR-12).
INSERT INTO ability_sets (ability_set_id, description) VALUES (366, 'NPC V2 B1 assault rifle and SMG humans');
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (366, 559);
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (366, 595);

-- STRONGLY INFERRED (NR-06): Malfunctioning Drone 69 and its lineup 1565 -> 1216 (the DroneTank 1563 has no source, so no set; NR-13).
INSERT INTO ability_sets (ability_set_id, description) VALUES (373, 'NPC V2 Malfunctioning Drone');
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (373, 1216);

-- STRONGLY INFERRED (NR-06): Ancient Drone 81 -> 1216 and 1209.
INSERT INTO ability_sets (ability_set_id, description) VALUES (374, 'NPC V2 Ancient Drone');
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (374, 1216);
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (374, 1209);

-- STRONGLY INFERRED (NR-06): BattleWalker 70 -> 1216 and 1186.
INSERT INTO ability_sets (ability_set_id, description) VALUES (375, 'NPC V2 BattleWalker');
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (375, 1216);
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (375, 1186);

-- RECONSTRUCTED (NR-05): AMBRat 74 -> 983 Bite.
INSERT INTO ability_sets (ability_set_id, description) VALUES (380, 'NPC V2 AMBRat');
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (380, 983);

-- RECONSTRUCTED (NR-05): Carnosaur 71 -> 983 Bite.
INSERT INTO ability_sets (ability_set_id, description) VALUES (381, 'NPC V2 Carnosaur');
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (381, 983);

-- RECONSTRUCTED (NR-05): Rhinolion 75 -> 1433.
INSERT INTO ability_sets (ability_set_id, description) VALUES (382, 'NPC V2 Rhinolion');
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (382, 1433);

-- RECONSTRUCTED (NR-06): Lenny 73 -> 1433.
INSERT INTO ability_sets (ability_set_id, description) VALUES (383, 'NPC V2 Lenny');
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (383, 1433);

-- RECONSTRUCTED (D-NR10): Twilla Tree 80 -> 1433 and 1216.
INSERT INTO ability_sets (ability_set_id, description) VALUES (384, 'NPC V2 Twilla Tree');
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (384, 1433);
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (384, 1216);

-- STRONGLY INFERRED (D-NR6, NR-07): B7 unarmed hostile humanoids -> 733 Fists Melee AA.
INSERT INTO ability_sets (ability_set_id, description) VALUES (390, 'NPC V2 B7 unarmed hostile humanoids');
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (390, 733);

