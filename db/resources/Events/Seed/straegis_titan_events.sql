-- NEW CONTENT (NX-12a): Straegis Titan event sets and Kismet sequences 3030-3034.
-- RECONSTRUCTED pairing of original Titan assets: MOB_StraegisTitan.upk animations,
-- Straegis-VFX.upk particle systems (README F5, F6) and the generic KIS route of
-- cooked entry _2822 (README F9). Pairing with an ability is STRONGLY INFERRED by name
-- (docs/analysis/npc-combat-v1-1/kit-spec.md section 4). The sequences are not in the
-- cooked pak, so NX-12b adds SequenceOverride entries for them.
--
-- Id blocks (NX-12a, C2; NM-D34-79e-2a): event sets 1550-1556, sequences 3030-3036.
-- Sequences 3037-3049 and event sets 1557-1559 stay reserved.

SET search_path = resources, pg_catalog;

-- Event sets
-- RECONSTRUCTED (NX-12a): Straegis Titan Melee; no original kit was cooked (README F7); anim DMelee_FINAL + Straegis-VFX.Str-TitanMelee paired by name (STRONGLY INFERRED)
INSERT INTO event_sets (event_set_id, name) VALUES (1550, 'Straegis Titan Melee');
-- RECONSTRUCTED (NX-12a): Straegis Titan Ranged Attack; no original kit was cooked (README F7); anim DRAttack_FINAL + Straegis-VFX.Str-TitanRangedAttack paired by name (STRONGLY INFERRED)
INSERT INTO event_sets (event_set_id, name) VALUES (1551, 'Straegis Titan Ranged Attack');
-- RECONSTRUCTED (NX-12a): Straegis Titan Create Tasker; no original kit was cooked (README F7); anim CreateTasker + Straegis-VFX.Str-TitanCreateTasker paired by name (STRONGLY INFERRED)
INSERT INTO event_sets (event_set_id, name) VALUES (1552, 'Straegis Titan Create Tasker');
-- RECONSTRUCTED (NX-12a): Straegis Titan Detonate Tasker; no original kit was cooked (README F7); anim DentonateTasker_FINAL + Straegis-VFX.Str-TitanDetonateTasker paired by name (STRONGLY INFERRED)
INSERT INTO event_sets (event_set_id, name) VALUES (1553, 'Straegis Titan Detonate Tasker');
-- RECONSTRUCTED (NX-12a): Straegis Titan Phase Transition; no original kit was cooked (README F7); anim DTransition + Straegis-VFX.Str-TitanTransition paired by name (STRONGLY INFERRED)
INSERT INTO event_sets (event_set_id, name) VALUES (1554, 'Straegis Titan Phase Transition');
-- RECONSTRUCTED (NM-D34-79e-2): damaged-phase HeartD, route R2, re-sent every 5 s by the server (re/titan-phase-effects.md section 6)
INSERT INTO event_sets (event_set_id, name) VALUES (1555, 'Straegis Titan Damaged Heart');
-- RECONSTRUCTED (NM-D34-79e-2): damaged-phase IdleD, route R2, re-sent every 5 s by the server (re/titan-phase-effects.md section 6)
INSERT INTO event_sets (event_set_id, name) VALUES (1556, 'Straegis Titan Damaged Idle');

-- Sequences (event 1001, generic KIS route of _2822)
-- RECONSTRUCTED (NX-12a): Straegis Titan Melee sequence, kit-spec.md section 4; original KIS route per README F9
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3030, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');
-- RECONSTRUCTED (NX-12a): Straegis Titan Ranged Attack sequence, kit-spec.md section 4; original KIS route per README F9
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3031, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');
-- RECONSTRUCTED (NX-12a): Straegis Titan Create Tasker sequence, kit-spec.md section 4; original KIS route per README F9
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3032, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');
-- RECONSTRUCTED (NX-12a): Straegis Titan Detonate Tasker sequence, kit-spec.md section 4; original KIS route per README F9
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3033, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');
-- RECONSTRUCTED (NX-12a): Straegis Titan Phase Transition sequence, kit-spec.md section 4; original KIS route per README F9
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3034, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');
-- RECONSTRUCTED (NM-D34-79e-2): damaged-phase HeartD, route R2, re-sent every 5 s by the server (re/titan-phase-effects.md section 6)
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3035, 2000, 'KIS-abilities_human.KIS-SA_Effect_Target');
-- RECONSTRUCTED (NM-D34-79e-2): damaged-phase IdleD, route R2, re-sent every 5 s by the server (re/titan-phase-effects.md section 6)
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3036, 2000, 'KIS-abilities_human.KIS-SA_Effect_Target');

-- Sequence NVPs: pfx1, sAnimOneShot, cAnimOneShot, useAnims
-- RECONSTRUCTED (NX-12a): Straegis Titan Melee; anim DMelee_FINAL + Straegis-VFX.Str-TitanMelee paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3030, 'pfx1', 'Straegis-VFX.Str-TitanMelee');
-- RECONSTRUCTED (NX-12a): Straegis Titan Melee; anim DMelee_FINAL + Straegis-VFX.Str-TitanMelee paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3030, 'sAnimOneShot', 'DMelee_FINAL');
-- RECONSTRUCTED (NX-12a): Straegis Titan Melee; anim DMelee_FINAL + Straegis-VFX.Str-TitanMelee paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3030, 'cAnimOneShot', 'DMelee_FINAL');
-- RECONSTRUCTED (NX-12a): Straegis Titan Melee; anim DMelee_FINAL + Straegis-VFX.Str-TitanMelee paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3030, 'useAnims', '1');
-- RECONSTRUCTED (NX-12a): Straegis Titan Ranged Attack; anim DRAttack_FINAL + Straegis-VFX.Str-TitanRangedAttack paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3031, 'pfx1', 'Straegis-VFX.Str-TitanRangedAttack');
-- RECONSTRUCTED (NX-12a): Straegis Titan Ranged Attack; anim DRAttack_FINAL + Straegis-VFX.Str-TitanRangedAttack paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3031, 'sAnimOneShot', 'DRAttack_FINAL');
-- RECONSTRUCTED (NX-12a): Straegis Titan Ranged Attack; anim DRAttack_FINAL + Straegis-VFX.Str-TitanRangedAttack paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3031, 'cAnimOneShot', 'DRAttack_FINAL');
-- RECONSTRUCTED (NX-12a): Straegis Titan Ranged Attack; anim DRAttack_FINAL + Straegis-VFX.Str-TitanRangedAttack paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3031, 'useAnims', '1');
-- RECONSTRUCTED (NX-12a): Straegis Titan Create Tasker; anim CreateTasker + Straegis-VFX.Str-TitanCreateTasker paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3032, 'pfx1', 'Straegis-VFX.Str-TitanCreateTasker');
-- RECONSTRUCTED (NX-12a): Straegis Titan Create Tasker; anim CreateTasker + Straegis-VFX.Str-TitanCreateTasker paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3032, 'sAnimOneShot', 'CreateTasker');
-- RECONSTRUCTED (NX-12a): Straegis Titan Create Tasker; anim CreateTasker + Straegis-VFX.Str-TitanCreateTasker paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3032, 'cAnimOneShot', 'CreateTasker');
-- RECONSTRUCTED (NX-12a): Straegis Titan Create Tasker; anim CreateTasker + Straegis-VFX.Str-TitanCreateTasker paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3032, 'useAnims', '1');
-- RECONSTRUCTED (NX-12a): Straegis Titan Detonate Tasker; anim DentonateTasker_FINAL + Straegis-VFX.Str-TitanDetonateTasker paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3033, 'pfx1', 'Straegis-VFX.Str-TitanDetonateTasker');
-- RECONSTRUCTED (NX-12a): Straegis Titan Detonate Tasker; anim DentonateTasker_FINAL + Straegis-VFX.Str-TitanDetonateTasker paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3033, 'sAnimOneShot', 'DentonateTasker_FINAL');
-- RECONSTRUCTED (NX-12a): Straegis Titan Detonate Tasker; anim DentonateTasker_FINAL + Straegis-VFX.Str-TitanDetonateTasker paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3033, 'cAnimOneShot', 'DentonateTasker_FINAL');
-- RECONSTRUCTED (NX-12a): Straegis Titan Detonate Tasker; anim DentonateTasker_FINAL + Straegis-VFX.Str-TitanDetonateTasker paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3033, 'useAnims', '1');
-- RECONSTRUCTED (NX-12a): Straegis Titan Phase Transition; anim DTransition + Straegis-VFX.Str-TitanTransition paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3034, 'pfx1', 'Straegis-VFX.Str-TitanTransition');
-- RECONSTRUCTED (NX-12a): Straegis Titan Phase Transition; anim DTransition + Straegis-VFX.Str-TitanTransition paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3034, 'sAnimOneShot', 'DTransition');
-- RECONSTRUCTED (NX-12a): Straegis Titan Phase Transition; anim DTransition + Straegis-VFX.Str-TitanTransition paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3034, 'cAnimOneShot', 'DTransition');
-- RECONSTRUCTED (NX-12a): Straegis Titan Phase Transition; anim DTransition + Straegis-VFX.Str-TitanTransition paired by name (STRONGLY INFERRED); README F5, F6, F9
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3034, 'useAnims', '1');
-- RECONSTRUCTED (NM-D34-79e-2): damaged-phase HeartD, route R2, re-sent every 5 s by the server (re/titan-phase-effects.md section 6)
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3035, 'pfx1', 'Straegis-VFX.Str-TitanHeartD');
-- RECONSTRUCTED (NM-D34-79e-2): damaged-phase HeartD, route R2, re-sent every 5 s by the server (re/titan-phase-effects.md section 6)
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3035, 'pfx1Socket', 'Origin');
-- RECONSTRUCTED (NM-D34-79e-2): damaged-phase HeartD, route R2, re-sent every 5 s by the server (re/titan-phase-effects.md section 6)
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3035, 'pfx1LifeSpan', '8.0');
-- RECONSTRUCTED (NM-D34-79e-2): damaged-phase IdleD, route R2, re-sent every 5 s by the server (re/titan-phase-effects.md section 6)
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3036, 'pfx1', 'Straegis-VFX.Str-TitanIdleD');
-- RECONSTRUCTED (NM-D34-79e-2): damaged-phase IdleD, route R2, re-sent every 5 s by the server (re/titan-phase-effects.md section 6)
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3036, 'pfx1Socket', 'Origin');
-- RECONSTRUCTED (NM-D34-79e-2): damaged-phase IdleD, route R2, re-sent every 5 s by the server (re/titan-phase-effects.md section 6)
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3036, 'pfx1LifeSpan', '8.0');

-- Event set to sequence links
-- RECONSTRUCTED (NX-12a): Straegis Titan Melee; ability 3500 Titan Melee (STRONGLY INFERRED by name)
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1550, 3030);
-- RECONSTRUCTED (NX-12a): Straegis Titan Ranged Attack; ability 3501 Titan Ranged Attack (STRONGLY INFERRED by name)
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1551, 3031);
-- RECONSTRUCTED (NX-12a): Straegis Titan Create Tasker; ability 3502 Create Tasker (STRONGLY INFERRED by name)
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1552, 3032);
-- RECONSTRUCTED (NX-12a): Straegis Titan Detonate Tasker; ability 3503 Detonate Tasker (STRONGLY INFERRED by name)
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1553, 3033);
-- RECONSTRUCTED (NX-12a): Straegis Titan Phase Transition; ability NX-14 phase transition, sent by id (STRONGLY INFERRED by name)
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1554, 3034);
-- RECONSTRUCTED (NM-D34-79e-2): damaged-phase HeartD, route R2, re-sent every 5 s by the server (re/titan-phase-effects.md section 6)
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1555, 3035);
-- RECONSTRUCTED (NM-D34-79e-2): damaged-phase IdleD, route R2, re-sent every 5 s by the server (re/titan-phase-effects.md section 6)
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1556, 3036);
