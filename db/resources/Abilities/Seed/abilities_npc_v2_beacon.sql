-- Unassigned from templates 77 and 1568 by NM-D27a (D-NM40); kept for the patch 019 path and a future proposal.
-- NEW CONTENT (NR-37): Straegis Beacon ability 3510 (NR-34r section 4, decision D-NR13).
-- The Beacon attacks; the client holds no Beacon attack, so the row is RECONSTRUCTED.
-- The client shows "<Unknown Ability>" for this id (D-NX4). Ids 3504-3509 stay reserved (NX-11).
-- Columns and defaults copy ability 221 (Abilities/Seed/abilities.sql).

-- RECONSTRUCTED (NR-37, NR-34r § 4): no Beacon attack in the client; presentation is the original 1509 Str-StraegisBeacon00 on the target (STRONGLY INFERRED); cooldown 3 is a placeholder
INSERT INTO abilities (ability_id, name, description, type_id, cooldown, flags, icon, is_ranged, min_range, max_range, passive_yn, param1, param2, target_type_id, target_collection_method, taunt_adjustment, threat_level_id, training_cost, velocity, warmup, effect_ids, moniker_ids, event_set_id, required_ammo, positions, item_monikers) VALUES (3510, 'Straegis Beacon Pulse', 'Beacon relay discharge', 'ABILITY_TYPE_DD', 3, 0, 'set:CoreWidgets image:IconMissing', true, 0, 0, false, NULL, NULL, 2, 'TCM_Single', 0, 'THREAT_LEVEL_Undefined', 0, 100, 0, '{9180}', '{}', 1509, 0, NULL, '{}');
