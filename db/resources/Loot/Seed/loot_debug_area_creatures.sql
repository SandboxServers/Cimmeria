-- Debug Area loot (NX-13, D-NX8). Table 40 holds item 2041 "Theme crystal from a
-- Straegis Titan" (ORIGINAL CLIENT VERIFIED, item text); the link to the Titan is
-- RECONSTRUCTED (README F7). Spawn 14320 is the only row that uses table 40.

-- RECONSTRUCTED (NX-13): loot table 40 is the Titan's crystal drop (D-NX8); the link is not in the original data (README F7)
INSERT INTO loot_tables (loot_table_id, description) VALUES (40, 'Debug Area Straegis Titan (RECONSTRUCTED, NX-13)');

-- RECONSTRUCTED (NX-13): table 40 always drops item 2041 (D-NX8); the drop is not in the original data (README F7)
INSERT INTO loot (loot_id, loot_table_id, design_id, min_quantity, probability, max_quantity) VALUES (9160, 40, 2041, 1, 1, 1);
