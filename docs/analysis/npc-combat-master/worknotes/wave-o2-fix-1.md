# Wave O2 review fixes, pass 1: worknote (session 2, blocked on context)

Uncommitted in the worktree (HEAD 3c17bc7b9). Last check: `cargo nextest run` over the five cell crates: `status=failed` (4864 passed, 1 failed).

## Done (compiles, clippy `-D warnings` ok, fmt ok)
- N1 (owner_credit.rs, owner_credit_tests.rs): owner and contributors resolved by player_id. Test `a_relogged_owner_is_paid_on_its_new_entity_id` added. `an_absent_owner_pays_the_members_in_range` now destroys the owner entity (absent = no entity). `loot_drop_rights_tests.rs` owner fixture now uses `add_pet_owner` (lookup needs a registered player).
- N1 entity_death test: `a_relogged_owner_gets_entity_death_on_its_new_entity_id` in owned_quest_credit.rs (done, not yet run in isolation).
- N2: `owned_plain_npc_kill` re-exported via `use_ability/mod.rs` (fix of the missing re-export that broke the build).
- N3, N4: done in the prior session.
- N5 (docs/architecture/observability-target-catalog.md): "Nothing reads ownership" replaced; npc_held origin to `grant_owned_kill_xp`; `zero_xp` added to the owner_absent list. Loot target already `cell::interactions::loot` (no change). Written with a UTF-8 no-BOM write that keeps CRLF in the working copy; index blob is LF (`i/lf w/crlf`), check the diff size before committing.

## Left
1. `cell::effects::pulsing::tests::a_lethal_pulse_raises_the_death_then_drains_health_below` fails deterministically (expects `EntityDeath{killer 1, pid 100}` before `PendingHealthBelow`; actual has no EntityDeath). Trace: pulse.rs:129 `kill_npc_out_of_band` returns false, so the pulse returns at pulse.rs:141. `death/mod.rs:437-440` returns false when the target is already dead state. No diff in this test or in its path (credit_recipient_quiet, kill_credit Legacy) was found. Next step: check whether `effect_pulse_tick` / `armed_dot_npc` kills the NPC before the death gate, and whether this fails at HEAD (e.g. a `git worktree` of HEAD built elsewhere, not in this worktree). Do not change the test without a reason.
2. N1 revert proof (lookup reverted to stored id) and N2 revert proof: not run.
3. N2 fight-path test: no existing test drives `npc_ai_fight`; the helper test stays. Report it as not done unless a fixture is cheap.
4. Remaining checks: live-db-test (`package(cimmeria-cell)`), sentinel_lint, `-p cimmeria-server target_scan`, `-p cimmeria-server logging::`, `python tools/docs-gen/regen.py --check --skip-crate-graph`.
5. Commit: one commit on top of HEAD, subject `npc: wave O2 review fixes, pass 1`, only after all checks pass. Trailers: Co-Authored-By line for the model actually running (the environment reports Haiku 5.5, the brief says Sonnet 5.5; decide and report), then the Claude-Session line.

## Last check status
- `cargo nextest run -p cimmeria-cell-world -p cimmeria-cell-combat -p cimmeria-cell-content -p cimmeria-cell-interactions -p cimmeria-cell --no-fail-fast`: status=failed exit=100 (1 failed test, item 1 above).
