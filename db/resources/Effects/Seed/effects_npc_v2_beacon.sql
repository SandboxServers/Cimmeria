-- Unassigned from templates 77 and 1568 by NM-D27a (D-NM40); kept for the patch 019 path and a future proposal.
-- NEW CONTENT (NR-37): Straegis Beacon effect 9180 and its two damage NVPs (NR-34r section 4).
-- Every row is RECONSTRUCTED: no Beacon effect was cooked. No script: NvpPlanner::add applies the NVPs.
-- Columns and defaults copy effect 264 (Effects/Seed/effects.sql).

-- RECONSTRUCTED (NR-37, NR-34r § 4): Beacon Pulse damage carrier; 264's columns without its script or target event set
INSERT INTO effects (effect_id, ability_id, delay, effect_desc, effect_sequence, flags, icon_location, pulse_count, pulse_duration, tcm_param1, tcm_param2, target_collection_method, use_ability_velocity, is_channeled, name, target_collection_id, event_set_id, script_name) VALUES (9180, 3510, 0, 'Beacon Pulse Effect', 0, 0, 'set:CoreWidgets image:IconMissing', 1, 0, NULL, NULL, 'TCM_Single', false, false, 'Beacon Pulse Damage', 0, NULL, NULL);
-- RECONSTRUCTED (NR-37, D-NR8): Energy Shock 221 parity, 16H; no Beacon text to derive a value from
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (502, 9180, 'HealthDamage', '16');
-- RECONSTRUCTED (NR-37, D-NR8): Energy Shock 221 parity, 80F
INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (503, 9180, 'FocusDamage', '80');
