-- NEW CONTENT (NX-11): damage NVPs 480-485 for Straegis Titan effects 9170, 9171 and
-- 9174 (kit-spec.md section 3). NVPs 486-487 stay reserved; 488-489 belong to NX-17.
-- Values are RECONSTRUCTED: no Titan effect was cooked (README F7).
--
-- RECONSTRUCTED (NX-11): Titan Melee HealthDamage; no original kit was cooked (README F7); damage per kit-spec.md § 3
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (480, 9170, 'HealthDamage', '30');
-- RECONSTRUCTED (NX-11): Titan Melee FocusDamage; no original kit was cooked (README F7); damage per kit-spec.md § 3
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (481, 9170, 'FocusDamage', '300');
-- RECONSTRUCTED (NX-11): Titan Ranged Damage HealthDamage; no original kit was cooked (README F7); damage per kit-spec.md § 3
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (482, 9171, 'HealthDamage', '25');
-- RECONSTRUCTED (NX-11): Titan Ranged Damage FocusDamage; no original kit was cooked (README F7); damage per kit-spec.md § 3
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (483, 9171, 'FocusDamage', '250');
-- RECONSTRUCTED (NX-11): Tasker Blast HealthDamage; no original kit was cooked (README F7); damage per kit-spec.md § 3
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (484, 9174, 'HealthDamage', '40');
-- RECONSTRUCTED (NX-11): Tasker Blast FocusDamage; no original kit was cooked (README F7); damage per kit-spec.md § 3
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (485, 9174, 'FocusDamage', '400');
