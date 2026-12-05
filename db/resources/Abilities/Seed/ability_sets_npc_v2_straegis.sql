-- Unassigned from templates 77 and 1568 by NM-D27a (D-NM40); kept for the patch 019 path and a future proposal.
-- NPC combat V2 Straegis ability sets (NR-31, NR-37; batch-spec.md § 2): set 385 (Fighter) and set 386 (Beacon). No set holds 592.
SET search_path = resources, pg_catalog;

-- RECONSTRUCTED (NR-31): no client record names a hostile Fighter attack; 221 per NR-08 section 4.
INSERT INTO ability_sets (ability_set_id, description) VALUES (385, 'NPC V2 Straegis Fighter (hostile)');
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (385, 221);

-- RECONSTRUCTED (NR-37): Straegis Beacon set 386 = 3510 Beacon Pulse (D-NR13, NR-34r)
INSERT INTO ability_sets (ability_set_id, description) VALUES (386, 'NPC V2 Straegis Beacon');
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (386, 3510);
