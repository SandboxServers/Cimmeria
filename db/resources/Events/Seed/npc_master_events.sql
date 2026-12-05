-- NEW CONTENT (NM-C13a, contract C3 and C10): attack presentation for the BattleWalker (70) and the
-- hostile Malfunctioning Drone (1396). The shared D-wave seed file; each packet owns one marker block.
-- Id block (NM-C13): event sets 1618-1623 and sequences 3128-3133. NM-C13a takes 1618-1620 and
-- 3128-3130 (NM-C13b adds their SequenceOverride entries, no new ids); 1621-1623 and 3131-3133 stay free. NM-C14a takes 1624-1625
-- and 3134-3135 (contract C3).
-- Clips are ORIGINAL CLIENT VERIFIED in the registry (bindings-mechanical.md:50, 54, 64, 65). Pairing a clip
-- with its ability is RECONSTRUCTED. Playback rests on the BodySets cache rule (CachedNodeNames = [Playback]),
-- which is STRONGLY INFERRED.
-- Marker blocks for NM-C14, D07, D08, D09, D10, D12, D13, D15, D16, D17 and D18 are empty here; each owner
-- fills its own block and no packet edits another's.

SET search_path = resources, pg_catalog;

-- NM-C13 begin (owner NM-C13; ids per contract C3)
-- Event sets
-- RECONSTRUCTED (NM-C13a, registry/bindings-mechanical.md:64): BattleWalker Drone Strike source (1186); set name only, STRONGLY INFERRED
INSERT INTO event_sets (event_set_id, name) VALUES (1618, 'BattleWalker Drone Strike source');
-- RECONSTRUCTED (NM-C13a, registry/bindings-mechanical.md:65): BattleWalker Drone Ranged source (1216); set name only, STRONGLY INFERRED
INSERT INTO event_sets (event_set_id, name) VALUES (1619, 'BattleWalker Drone Ranged source');
-- RECONSTRUCTED (NM-C13a, registry/bindings-mechanical.md:54): Malfunctioning Drone Drone Ranged source (1216); set name only, STRONGLY INFERRED
INSERT INTO event_sets (event_set_id, name) VALUES (1620, 'Malfunctioning Drone Drone Ranged source');

-- Sequences (event 1001 Ability_End, generic KIS route of 2822 as on the Titan sets)
-- ORIGINAL CLIENT VERIFIED clip MAttack (MOB_BattleWalker.upk BattleWalker_Anim export 36, 1.100 s); pairing with 1186 is RECONSTRUCTED
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3128, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');
-- ORIGINAL CLIENT VERIFIED clip RAttack1 (MOB_BattleWalker.upk BattleWalker_Anim export 41, 2.100 s); pairing with 1216 is RECONSTRUCTED
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3129, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');
-- ORIGINAL CLIENT VERIFIED clip Attack2 (MOB_Goauld_Drone.upk Combat export 26, 1.167 s); pairing with 1216 is RECONSTRUCTED
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3130, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');

-- Event set to sequence
-- RECONSTRUCTED (NM-C13a): BattleWalker MAttack (3128) on set 1618, pairing with 1186 Drone Strike
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1618, 3128);
-- RECONSTRUCTED (NM-C13a): BattleWalker RAttack1 (3129) on set 1619, pairing with 1216 Drone Ranged
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1619, 3129);
-- RECONSTRUCTED (NM-C13a): Malfunctioning Drone Attack2 (3130) on set 1620, pairing with 1216 Drone Ranged
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1620, 3130);

-- Sequence NVPs, in override order
-- ORIGINAL CLIENT VERIFIED clip MAttack (MOB_BattleWalker.upk, export 36); pairing with 1186 is RECONSTRUCTED
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3128, 'sAnimOneShot', 'MAttack');
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3128, 'useAnims', '1');
-- ORIGINAL CLIENT VERIFIED clip RAttack1 (MOB_BattleWalker.upk, export 41); pairing with 1216 is RECONSTRUCTED
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3129, 'sAnimOneShot', 'RAttack1');
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3129, 'useAnims', '1');
-- ORIGINAL CLIENT VERIFIED clip Attack2 (MOB_Goauld_Drone.upk, export 26); pairing with 1216 is RECONSTRUCTED
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3130, 'sAnimOneShot', 'Attack2');
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3130, 'useAnims', '1');
-- NM-C13 end

-- NM-C14 begin (owner NM-C14; ids per contract C3)
-- NM-C14 end

-- NM-D07 begin (owner NM-D07; ids per contract C3)
-- Event set
-- RECONSTRUCTED (NM-D07, registry/bindings-mechanical.md:90): Straegis Fighter Energy Shock source (ability 221); set name only, STRONGLY INFERRED
INSERT INTO event_sets (event_set_id, name) VALUES (1632, 'Straegis Fighter Energy Shock source');

-- Sequence (event 1001 Ability_End, generic KIS route of 3128 as on the NM-C13 sets)
-- ORIGINAL CLIENT VERIFIED clip sBeamShoot (MOB_StraegisFighter.upk, Generic export 33, 2.433 s); pairing with ability 221 is RECONSTRUCTED
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3142, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');

-- Event set to sequence
-- RECONSTRUCTED (NM-D07, registry/bindings-mechanical.md:90): Straegis Fighter sBeamShoot (3142) on set 1632, replaces 1866 Beam_Source for t78
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1632, 3142);
-- Kept from set 802: the ability's own 1002 interrupt row (2894)
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1632, 2894);

-- Sequence NVPs, in override order
-- ORIGINAL CLIENT VERIFIED clip sBeamShoot (MOB_StraegisFighter.upk, export 33); pairing with ability 221 is RECONSTRUCTED
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3142, 'sAnimOneShot', 'sBeamShoot');
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3142, 'useAnims', '1');
-- NM-D07 end

-- NM-D08 begin (owner NM-D08; ids per contract C3)
-- NM-D08 end

-- NM-D09 begin (owner NM-D09; ids per contract C3)
-- NM-D09 end

-- NM-D10 begin (owner NM-D10; ids per contract C3)
-- Event set
-- RECONSTRUCTED (NM-D10, re/staff-projectile.md § 4 D0): staff Jaffa Staff Auto Attack source (ability 584, the pfxDart bolt); set name only, STRONGLY INFERRED
INSERT INTO event_sets (event_set_id, name) VALUES (1644, 'Staff Jaffa Staff Auto Attack source (pfxDart)');

-- Sequence (event 1001 Ability_End, the Sing_Source route of set 3's sequence 3, which carries no seed NVP)
-- RECONSTRUCTED (NM-D10, re/staff-projectile.md § 2 C10 and § 4 D0): set 1644's Ability_End; the pfxDart definition NVP is the NM-C12 R1 lab check
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3154, 1001, 'KIS-abilities_human.KIS-SA_Sing_Source');

-- Event set to sequence
-- RECONSTRUCTED (NM-D10, re/staff-projectile.md § 2 C10): set 1644 takes 3154 for 1001 in place of set 3's sequence 3
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1644, 3154);
-- Set 3's own row, kept (event 1000)
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1644, 2182);
-- Set 3's own row, kept (event 1004)
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1644, 2617);
-- Set 3's own row, kept (event 1007)
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1644, 2618);
-- Set 3's own row, kept (event 1006)
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1644, 2619);
-- Set 3's own row, kept (event 1002)
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1644, 2969);

-- Sequence NVPs, in override order
-- RECONSTRUCTED (NM-D10, re/staff-projectile.md § 4 D0): definition NVP, the Jaffa staff tracer (KD export 546 tracer) as sequence 1723 sends its tracer
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3154, 'pfxDart', 'VFX-Weapons.Jaffa.WFX-SerpentStaffTracer');
-- NM-D10 end

-- NM-D12 begin (owner NM-D12; ids per contract C3)
-- NM-D12 end

-- NM-D13 begin (owner NM-D13; ids per contract C3)
-- NM-D13 end

-- NM-D15 begin (owner NM-D15; ids per contract C3)
-- NM-D15 end

-- NM-D16 begin (owner NM-D16; ids per contract C3)
-- NM-D16 end

-- NM-D17 begin (owner NM-D17; ids per contract C3)
-- NM-D17 end

-- NM-D18 begin (owner NM-D18; ids per contract C3)
-- NM-D18 end
