# NM-A28 coder report

## Summary
All eight A4 checks mapped (docs/analysis/npc-combat-master/worknotes/nm-a28-checks.md). 3 checks already covered, 5 got new tests (7 new passing tests, 1 ignored). Commit bda05fd1a (tests) plus this report commit.

## Changes
- crates/cell/src/cell/service/tests/npc_ai/a4_checks.rs (new, 3 tests); cast_schedule.rs helpers widened to pub(super); mod.rs registers it.
- crates/cell-combat/src/cell/abilities/use_ability/tests/a4_checks.rs (new, 4 passing + 1 ignored); projectile_travel.rs helpers widened; mod.rs registers it.
- Deviation: the projectile tests (checks 3, 5, 6, 7) live in cimmeria-cell-combat, not cimmeria-cell, because the damage fixtures are there.

## Checks
See the worknote table. 1, 4, 8 existing; 2, 3, 5, 6, 7 new.

## Revert proof (production code mutated, test run, mutation restored by git checkout; tree clean after)
- Check 3: clear pending_hits before push in defer_target_part -> a_second_cast_in_flight_does_not_overwrite_the_first FAILS.
- Check 5: re-queue due hits in drain_due_hits -> a_landed_projectile_is_applied_once and check-3 test FAIL.
- Check 6: interrupt_pending_cast early-return no-op -> an_interrupted_projectile_warmup_queues_no_hit FAILS.
- Check 7 launch: disable CasterDead refusal in handle.rs -> a_dead_npc_launches_no_projectile and a_dead_npc_with_a_due_wake_launches_nothing FAIL.
- Check 2: cooldown charge without warmup -> the_wake_never_precedes_the_end_of_the_warmup FAILS.
- Check 2/3 AI: a_due_wake_mid_warmup_... fails only when BOTH guards are removed (handle.rs AlreadyWarming and fight.rs is_casting); each alone still passes (defense in depth), so the test pins the pair, not either guard.
Ignored test: fails today (target 92 vs 100) as intended.
Lane: fmt, clippy -D warnings clean; nextest cell-combat 1036 passed/1 skipped, cell 912 passed/1 skipped.

## Open items
- D1 for NM-G05: drain_due_hits (projectile_travel.rs drop_reason) does not drop a hit whose caster died in flight; ignored test a_hit_in_flight_when_the_caster_dies_is_dropped pins it.
- Projectile damage varies per cast, so check 3 asserts the second hit landed, not equals the first.
