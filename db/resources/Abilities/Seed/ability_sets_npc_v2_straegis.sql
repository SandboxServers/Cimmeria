-- NPC combat V2 Straegis Fighter ability set (NR-31, batch-spec.md § 2). Set 385 only; no set holds 592.
SET search_path = resources, pg_catalog;

-- RECONSTRUCTED (NR-31): no client record names a hostile Fighter attack; 221 per NR-08 section 4.
INSERT INTO ability_sets (ability_set_id, description) VALUES (385, 'NPC V2 Straegis Fighter (hostile)');
INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (385, 221);
