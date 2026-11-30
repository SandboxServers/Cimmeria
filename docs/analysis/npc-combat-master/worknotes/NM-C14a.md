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
