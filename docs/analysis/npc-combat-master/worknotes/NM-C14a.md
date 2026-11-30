# NM-C14a worknote

Worktree: C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c14a, branch npc-combat-master/c14a-oneshot-probe-rows.

## Done

- Commit 6fe760963: seed block in db/resources/Events/Seed/creature_v2_events.sql (event sets 1624 ScavDog and 1625 Lenny, sequences 3134 and 3135 on event 1001 with KIS-abilities_human.KIS-superAbilityGeneral, their event_sets_sequences rows and six sequences_nvp rows); db/resources/Entities/Seed/npc_ability_presentation.sql (76,1433) -> 1624 and (73,1433) -> 1625.
- Tests: scavdog.rs (binds_set_1624, new live_db_lenny_mob_strike_binds_set_1625, cast test renamed _3134); presentation.rs (Lenny cast test renamed _3135, expects 3135); presentation_binding.rs (guard now expects 1624 and 1625; it also pinned the old sets, see the report).
- Live-DB: scavdog 7 passed; presentation 11 passed.
- Revert proof: 1600 restored in the presentation seed; scavdog run failed with live_db_scavdog_mob_strike_binds_set_1624 (left Some(1600), right Some(1624)) and live_db_scavdog_cast_sends_sequence_3134 (got [3100]). Seed restored from git (clean).
- Checks: fmt --check status=ok; clippy -D warnings status=ok.

## Left

- SequenceOverride entries for 3134 and 3135 in crates/resources/src/base/sequence_overrides.rs are not added. The DB load and server event resolution do not read them. Clients need them to resolve the ids in a live probe; the spec file list excludes that file.
- Sets 1600 and 1612 stay in the seed, unused by the presentation rows.
- Blocked-on-merge state of NM-V00 unchanged.

## Next step

Owner decision for NM-V00 or a follow-up: add the two SequenceOverride entries (3134 -> 1001 superAbilityGeneral with the three NVPs each) before the lab probe, if the client must play them.

Last check: clippy -p cimmeria-cell --all-targets -D warnings status=ok exit=0.

## Review fix pass 1 (widening approved by the orchestrator)

- N1: presentation_binding.rs doc comment rewrapped; no line over 100 columns.
- Widening: SequenceOverride entries for 3134 and 3135 added to crates/resources/src/base/sequence_overrides.rs (event 1001, KIS-abilities_human.KIS-superAbilityGeneral, NVPs as in creature_v2_events.sql: animMode=1, oneShotAnim, one_shot_anim; sAttack1 for 3134, sMAttack1 for 3135). The client resolves onSequence ids through its own catalogue, so without them the NM-V00 probe would silently no-op. Values came from the seed header and re/oneshot-route.md section 4.
- Test: nm_c14a_overrides_carry_their_seeded_nvps in sequence_overrides_tests.rs. Revert-proof: with the two entries removed it fails with "sequence 3134 must be overridden"; restored.
- Checks: fmt --check cimmeria-cell and cimmeria-resources ok; clippy -D warnings ok for both; nextest cimmeria-resources 302 passed, cimmeria-cell 883 passed; live-db scavdog 7 passed; live-db presentation 11 passed (first attempt hit a DB drop/create permission error in reload-db, rerun was green).