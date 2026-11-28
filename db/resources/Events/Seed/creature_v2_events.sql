-- NEW CONTENT (NR-27a, NR-27b): V2 creature attack presentation (NR-27a and NR-27b).
-- Each attack animation is RECONSTRUCTED from the original client's creature animsets (NR-05).
-- Pairing an animation with the seeded ability is STRONGLY INFERRED by name. No cooked binding
-- exists, so each sequence is not in the cooked pak and needs the matching SequenceOverride in
-- crates/resources/src/base/sequence_overrides.rs.
-- No pfx, sfx or socket rows: NR-05 and NR-06 found no attack particle system or sound bank for these creatures (D-NY2).
--
-- Id block (NR-27a, NR-27b, C2): event sets 1610-1619 and sequences 3120-3129. NR-27a takes
-- 1610-1611 and 3120-3121, NR-27b takes 1612-1614 and 3122-3124, and 1615-1619 and 3125-3129
-- stay free. NY-53 keeps event sets 1601-1609 and sequences 3101-3119.

SET search_path = resources, pg_catalog;

-- Event sets
-- RECONSTRUCTED (NR-27a): Carnosaur Bite source (983); set name only, STRONGLY INFERRED (NR-05)
INSERT INTO event_sets (event_set_id, name) VALUES (1610, 'Carnosaur Bite source');
-- RECONSTRUCTED (NR-27a): Rhinolion Mob Strike source (1433); set name only, STRONGLY INFERRED (NR-05)
INSERT INTO event_sets (event_set_id, name) VALUES (1611, 'Rhinolion Mob Strike source');
-- RECONSTRUCTED (NR-27b): Lenny Mob Strike source (1433); set name only, STRONGLY INFERRED (NR-06)
INSERT INTO event_sets (event_set_id, name) VALUES (1612, 'Lenny Mob Strike source');
-- RECONSTRUCTED (NR-27b): Twilla Tree Mob Strike source (1433); set name only, STRONGLY INFERRED (NR-06)
INSERT INTO event_sets (event_set_id, name) VALUES (1613, 'Twilla Tree Mob Strike source');
-- RECONSTRUCTED (NR-27b): Twilla Tree Drone Ranged source (1216); set name only, STRONGLY INFERRED (NR-06)
INSERT INTO event_sets (event_set_id, name) VALUES (1614, 'Twilla Tree Drone Ranged source');

-- Sequences (event 1001 Ability_End, generic KIS route of 2822 as on the Titan sets)
-- RECONSTRUCTED (NR-27a): Carnosaur Attack1 is in MOB_Carnosaur_CombatAnimset (ORIGINAL CLIENT VERIFIED, NR-05); pairing it with 983 Bite is STRONGLY INFERRED
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3120, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');
-- RECONSTRUCTED (NR-27a): Rhinolion Attack1 is in MOB_Rhinolion_Anims (ORIGINAL CLIENT VERIFIED, NR-05); pairing it with 1433 Mob Strike is STRONGLY INFERRED
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3121, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');
-- RECONSTRUCTED (NR-27b): sMAttack1 is in Lenny_AnimSet (STRONGLY INFERRED, NR-06); pairing it with 1433 is RECONSTRUCTED
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3122, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');
-- RECONSTRUCTED (NR-27b): sMAttack1 is in MOB_TwillaTree_Animset_Bottom/_Top (STRONGLY INFERRED, NR-06); pairing it with 1433 is RECONSTRUCTED
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3123, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');
-- RECONSTRUCTED (NR-27b): sRAttack1 is in MOB_TwillaTree_Animset_Bottom/_Top (STRONGLY INFERRED, NR-06); pairing it with 1216 is RECONSTRUCTED
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3124, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');

-- Event set to sequence
-- RECONSTRUCTED (NR-27a): Carnosaur Attack1 is in MOB_Carnosaur_CombatAnimset (ORIGINAL CLIENT VERIFIED, NR-05); pairing it with 983 Bite is STRONGLY INFERRED
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1610, 3120);
-- RECONSTRUCTED (NR-27a): Rhinolion Attack1 is in MOB_Rhinolion_Anims (ORIGINAL CLIENT VERIFIED, NR-05); pairing it with 1433 Mob Strike is STRONGLY INFERRED
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1611, 3121);
-- RECONSTRUCTED (NR-27b): sMAttack1 is in Lenny_AnimSet (STRONGLY INFERRED, NR-06); pairing it with 1433 is RECONSTRUCTED
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1612, 3122);
-- RECONSTRUCTED (NR-27b): sMAttack1 is in MOB_TwillaTree_Animset_Bottom/_Top (STRONGLY INFERRED, NR-06); pairing it with 1433 is RECONSTRUCTED
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1613, 3123);
-- RECONSTRUCTED (NR-27b): sRAttack1 is in MOB_TwillaTree_Animset_Bottom/_Top (STRONGLY INFERRED, NR-06); pairing it with 1216 is RECONSTRUCTED
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1614, 3124);

-- Sequence NVPs, in override order
-- RECONSTRUCTED (NR-27a): Carnosaur Attack1 is in MOB_Carnosaur_CombatAnimset (ORIGINAL CLIENT VERIFIED, NR-05); pairing it with 983 Bite is STRONGLY INFERRED
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3120, 'sAnimOneShot', 'Attack1');
-- RECONSTRUCTED (NR-27a): Carnosaur Attack1 is in MOB_Carnosaur_CombatAnimset (ORIGINAL CLIENT VERIFIED, NR-05); pairing it with 983 Bite is STRONGLY INFERRED
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3120, 'useAnims', '1');
-- RECONSTRUCTED (NR-27a): Rhinolion Attack1 is in MOB_Rhinolion_Anims (ORIGINAL CLIENT VERIFIED, NR-05); pairing it with 1433 Mob Strike is STRONGLY INFERRED
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3121, 'sAnimOneShot', 'Attack1');
-- RECONSTRUCTED (NR-27a): Rhinolion Attack1 is in MOB_Rhinolion_Anims (ORIGINAL CLIENT VERIFIED, NR-05); pairing it with 1433 Mob Strike is STRONGLY INFERRED
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3121, 'useAnims', '1');
-- RECONSTRUCTED (NR-27b): sMAttack1 is in Lenny_AnimSet (STRONGLY INFERRED, NR-06); pairing it with 1433 is RECONSTRUCTED
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3122, 'sAnimOneShot', 'sMAttack1');
-- RECONSTRUCTED (NR-27b): sMAttack1 is in Lenny_AnimSet (STRONGLY INFERRED, NR-06); pairing it with 1433 is RECONSTRUCTED
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3122, 'useAnims', '1');
-- RECONSTRUCTED (NR-27b): sMAttack1 is in MOB_TwillaTree_Animset_Bottom/_Top (STRONGLY INFERRED, NR-06); pairing it with 1433 is RECONSTRUCTED
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3123, 'sAnimOneShot', 'sMAttack1');
-- RECONSTRUCTED (NR-27b): sMAttack1 is in MOB_TwillaTree_Animset_Bottom/_Top (STRONGLY INFERRED, NR-06); pairing it with 1433 is RECONSTRUCTED
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3123, 'useAnims', '1');
-- RECONSTRUCTED (NR-27b): sRAttack1 is in MOB_TwillaTree_Animset_Bottom/_Top (STRONGLY INFERRED, NR-06); pairing it with 1216 is RECONSTRUCTED
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3124, 'sAnimOneShot', 'sRAttack1');
-- RECONSTRUCTED (NR-27b): sRAttack1 is in MOB_TwillaTree_Animset_Bottom/_Top (STRONGLY INFERRED, NR-06); pairing it with 1216 is RECONSTRUCTED
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3124, 'useAnims', '1');
