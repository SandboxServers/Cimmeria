-- Horden's ability set (NX-17, D-NX2). Horden gets one creature melee, 983
-- Bite, which plays with no animation (G1): the bite is invisible on the client.
-- Effect 1092 and its NVPs 488-489 are the NC-34 shape; see effects.sql.

-- RECONSTRUCTED (NX-17): Horden set 361 (D-NX2); no original Horden attack was recovered (README F4), so the set and its bite are RECONSTRUCTED
INSERT INTO ability_sets (ability_set_id, description) VALUES (361, 'Horden (RECONSTRUCTED, NX-17)');

-- RECONSTRUCTED (NX-17): Horden set 361 holds 983 Bite alone (D-NX2); 983 was unassigned until NX-17
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (361, 983);