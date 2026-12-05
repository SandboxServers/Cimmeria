-- NEW CONTENT (NR-27a, NR-27b): V2 creature attack presentation (NR-27a and NR-27b).
-- Each attack animation is RECONSTRUCTED from the original client's creature animsets (NR-05).
-- Pairing an animation with the seeded ability is STRONGLY INFERRED by name. No cooked binding
-- exists, so each sequence is not in the cooked pak and needs the matching SequenceOverride in
-- crates/resources/src/base/sequence_overrides.rs.
-- No pfx, sfx or socket rows: NR-05 and NR-06 found no attack particle system or sound bank for these creatures (D-NY2).
--
-- Id block (NR-27a, NR-27b, C2): event sets 1610-1619 and sequences 3120-3129. NR-27a takes
-- 1610-1611 and 3120-3121, NR-27b takes 1612-1614 and 3122-3124, NM-D13 takes 1615 and 3125, and 1616-1617 and 3126-3127 go to NM-K07
-- (1618-1619 and 3128-3129 went to NM-C13a, see npc_master_events.sql). NY-53 keeps event sets 1601-1609 and sequences 3101-3119.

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

-- NM-C14a (wave V0, D-NM28): one-shot route rows for ScavDog (76) and Lenny (73), the probe
-- for NM-V00. Contract C3 ids: event sets 1624-1625 and sequences 3134-3135, kept by NM-C14.
-- Route per re/oneshot-route.md section 4: event 1001 Ability_End runs KIS-superAbilityGeneral.
-- Event sets
-- STRONGLY INFERRED (NM-C01): ScavDog one-shot route source (template 76, Mob Strike 1433)
INSERT INTO event_sets (event_set_id, name) VALUES (1624, 'ScavDog one-shot route source');
-- STRONGLY INFERRED (NM-C01): Lenny one-shot route source (template 73, Mob Strike 1433)
INSERT INTO event_sets (event_set_id, name) VALUES (1625, 'Lenny one-shot route source');

-- Sequences (event 1001 Ability_End, KIS-superAbilityGeneral)
-- STRONGLY INFERRED (NM-C01): sAttack1 is the ScavDog attack clip (re/oneshot-route.md section 4)
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3134, 1001, 'KIS-abilities_human.KIS-superAbilityGeneral');
-- STRONGLY INFERRED (NM-C01): sMAttack1 is the Lenny attack clip (re/oneshot-route.md section 4)
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3135, 1001, 'KIS-abilities_human.KIS-superAbilityGeneral');

-- Event set to sequence
-- STRONGLY INFERRED (NM-C01): ScavDog one-shot route, sAttack1
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1624, 3134);
-- STRONGLY INFERRED (NM-C01): Lenny one-shot route, sMAttack1
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1625, 3135);

-- Sequence NVPs, in override order (animMode, oneShotAnim, one_shot_anim; nothing else)
-- STRONGLY INFERRED (NM-C01): ScavDog one-shot route, sAttack1
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3134, 'animMode', '1');
-- STRONGLY INFERRED (NM-C01): ScavDog one-shot route, sAttack1
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3134, 'oneShotAnim', 'sAttack1');
-- STRONGLY INFERRED (NM-C01): ScavDog one-shot route, sAttack1
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3134, 'one_shot_anim', 'sAttack1');
-- STRONGLY INFERRED (NM-C01): Lenny one-shot route, sMAttack1
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3135, 'animMode', '1');
-- STRONGLY INFERRED (NM-C01): Lenny one-shot route, sMAttack1
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3135, 'oneShotAnim', 'sMAttack1');
-- STRONGLY INFERRED (NM-C01): Lenny one-shot route, sMAttack1
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3135, 'one_shot_anim', 'sMAttack1');

-- NM-D13 (NY-54n): Straegis Titan Ranged Attack aimed at the target through Beam_Source_Generic.
-- Not in the cooked pak; needs the SequenceOverride 3125 in crates/resources/src/base/sequence_overrides.rs.
-- RECONSTRUCTED (NM-D13, NY-54g §2, re/titan-restoration.md §4): Straegis Titan target beam set
INSERT INTO event_sets (event_set_id, name) VALUES (1615, 'Straegis Titan Ranged Attack (target beam)');
-- RECONSTRUCTED (NM-D13, NY-54g §2): Beam_Source_Generic aims pfxBeam at the target (ORIGINAL CLIENT VERIFIED graph)
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3125, 1001, 'KIS-abilities_human.KIS-SA_Beam_Source_Generic');
-- RECONSTRUCTED (NM-D13): Straegis Titan target beam set
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1615, 3125);
-- RECONSTRUCTED (NM-D13, NY-54g §2): the Titan's ranged particle as the beam
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3125, 'pfxBeam', 'Straegis-VFX.Str-TitanRangedAttack');
-- RECONSTRUCTED (NM-D13, NY-54g §2): abilityDelay 0 (SpawnDelay 1.0 s is in the graph)
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3125, 'abilityDelay', '0');
