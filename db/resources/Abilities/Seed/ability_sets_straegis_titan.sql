-- Straegis Titan ability set (NX-13, D-NX3, kit-spec.md section 2). Set 360 is the
-- Titan's own kit: a RECONSTRUCTED pairing of abilities 3500-3503 (README F7).

-- RECONSTRUCTED (NX-13): Straegis Titan set 360 (D-NX3); the Titan kit 3500-3503 is RECONSTRUCTED (README F7)
INSERT INTO ability_sets (ability_set_id, description) VALUES (360, 'Straegis Titan (RECONSTRUCTED, NX-13)');

-- RECONSTRUCTED (NX-13): set 360 holds Melee 3500 (D-NX3); no original Titan melee was cooked (README F7)
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (360, 3500);
-- RECONSTRUCTED (NX-13): set 360 holds Ranged Attack 3501 (D-NX3); no original Titan ranged attack was cooked (README F7)
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (360, 3501);
-- RECONSTRUCTED (NX-13): set 360 holds Create Tasker 3502 (D-NX5); the tasker is a Titan cast, not a minion (README F7)
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (360, 3502);
-- RECONSTRUCTED (NX-13): set 360 holds Detonate Tasker 3503 (D-NX5); the area hit is RECONSTRUCTED (README F7)
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (360, 3503);
