-- NEW CONTENT (NY-31): ScavDog Mob Strike event set and Kismet sequence 3100.
-- RECONSTRUCTED binding of original ScavDog assets: MOB_ScavDog sAttack1 animation,
-- VFX-ScavDog.VFX-Attack particle system and the mob_scav/s/attack sound (README F3b,
-- corrected by NY-06). Each is ORIGINAL CLIENT VERIFIED; pairing with the bite on ability
-- 1433 is STRONGLY INFERRED by name (docs/reverse-engineering/findings/scavdog-attack-binding.md
-- lines 159-176). No cooked binding exists. The sequence is not in the cooked pak, so
-- NY-31 adds the matching SequenceOverride in crates/resources/src/base/sequence_overrides.rs.
--
-- Id block (NY-31, C2): event set 1600, sequence 3100. Sequences 3101-3119 and event
-- sets 1601-1609 stay reserved for the NY-53 Jaffa and NID packets.

SET search_path = resources, pg_catalog;

-- Event sets
-- RECONSTRUCTED (NY-31): ScavDog bite on 1433; set name only, STRONGLY INFERRED (NY-06)
INSERT INTO event_sets (event_set_id, name) VALUES (1600, 'ScavDog Mob Strike source');

-- Sequences (event 1001 Ability_End, generic KIS route of 2822 as on the Titan sets)
-- RECONSTRUCTED (NY-31): ScavDog bite sequence; MOB_ScavDog sAttack1 paired by name (STRONGLY INFERRED, NY-06)
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3100, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');

-- Event set to sequence
-- RECONSTRUCTED (NY-31): ScavDog bite; no cooked binding exists (STRONGLY INFERRED, NY-06)
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1600, 3100);

-- Sequence NVPs, in override order
-- RECONSTRUCTED (NY-31): ScavDog sAttack1 animation, MOB_ScavDog (ORIGINAL CLIENT VERIFIED; STRONGLY INFERRED pairing, NY-06)
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3100, 'sAnimOneShot', 'sAttack1');
-- RECONSTRUCTED (NY-31): ScavDog animation flag, blended Switch link 1 as on the Titan rows (STRONGLY INFERRED, NY-06)
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3100, 'useAnims', '1');
-- RECONSTRUCTED (NY-31): VFX-ScavDog.VFX-Attack particle (ORIGINAL CLIENT VERIFIED; STRONGLY INFERRED pairing, NY-06)
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3100, 'pfx1', 'VFX-ScavDog.VFX-Attack');
-- RECONSTRUCTED (NY-31): particle socket on the dog's top (STRONGLY INFERRED, NY-06)
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3100, 'pfx1Socket', 'Top');
-- RECONSTRUCTED (NY-31): mob_scav/s/attack sound, corrected path; bank structure ORIGINAL CLIENT VERIFIED, path STRONGLY INFERRED, runtime resolution UNRESOLVED (NY-06, U3)
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3100, 'sfx1', 'mob_scav/s/attack');
