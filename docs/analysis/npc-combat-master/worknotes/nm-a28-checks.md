# NM-A28: tests for the A4 synchronization checks (her section 9.2)

Evidence class for every row: CURRENT CIMMERIA IMPLEMENTATION. Status: Current Cimmeria runtime observed (unit tests, paused time), TEST ONLY / NOT TESTED LIVE. Wave A4 is #2135 (NM-A15 cast schedule, NM-A16 travel rows, NM-A17 projectile impact).

| # | Check | Existing test | New test | Evidence class |
|---|---|---|---|---|
| 1 | Cooldown honoured | `crates/cell/src/cell/service/tests/npc_ai/cast_schedule.rs::no_relaunch_before_expiry` | none needed | CURRENT CIMMERIA IMPLEMENTATION |
| 2 | A preparation animation is not cut off by the next cast | `use_ability/tests/warmup.rs::second_press_during_warmup_is_refused` (press level); none at the AI level | `npc_ai/a4_checks.rs::the_wake_never_precedes_the_end_of_the_warmup`, `a_due_wake_mid_warmup_does_not_replace_the_cast_in_flight` (the second test pins the pair of guards, not either alone) | CURRENT CIMMERIA IMPLEMENTATION |
| 3 | A new cast does not overwrite one in flight | none (A17 tests queue one hit at a time) | `use_ability/tests/a4_checks.rs::a_second_cast_in_flight_does_not_overwrite_the_first` | CURRENT CIMMERIA IMPLEMENTATION |
| 4 | Damage never lands before the hit time | `use_ability/tests/projectile_travel.rs::projectile_damage_waits_for_its_travel_time`; `warmup.rs::warmup_damage_waits_for_the_warmup_and_lands_once` | none needed | CURRENT CIMMERIA IMPLEMENTATION |
| 5 | A projectile hit is applied once | none (A17 asserts the queue is empty, not that a second drain deals nothing) | `a4_checks.rs::a_landed_projectile_is_applied_once` | CURRENT CIMMERIA IMPLEMENTATION |
| 6 | An interrupt (stun, target death) cancels the pending hit | target death in flight: `projectile_travel.rs::hit_is_dropped_when_the_target_died_in_flight`; stun in warmup: `incapacitated.rs::a_stun_cancels_an_npc_warmup` (no projectile involved) | `a4_checks.rs::an_interrupted_projectile_warmup_queues_no_hit` | CURRENT CIMMERIA IMPLEMENTATION |
| 7 | No effect or damage after the NPC dies | warmup: `warmup_interrupt.rs::caster_death_interrupts_the_warmup` | `a4_checks.rs::a_dead_npc_launches_no_projectile`; `npc_ai/a4_checks.rs::a_dead_npc_with_a_due_wake_launches_nothing`; `a4_checks.rs::a_hit_in_flight_when_the_caster_dies_is_dropped` (defect D1, fixed by NM-A31) | CURRENT CIMMERIA IMPLEMENTATION |
| 8 | The NPC does not stall (a cast follows within one floor interval of the cooldown ending) | `cast_schedule.rs::fired_cast_schedules_a_wake_at_the_cooldown_expiry`, `sweep_relaunches_when_the_cooldown_has_expired`, `a_spent_wake_does_not_shadow_the_new_schedule`; unit `next_cast_at_never_goes_below_the_floor` | none needed | CURRENT CIMMERIA IMPLEMENTATION |

## Defects found

- D1 (check 7): `drain_due_hits` drops a landed projectile only when the caster is gone, the target is gone or the target is dead (`projectile_travel.rs` `drop_reason`). A caster that died while its projectile flew still deals the damage. Observed: target at 100 health takes 8 with the caster dead. The test stays `#[ignore = "NM-A28: ..."]`; report it for an NM-G05 cut. Whether a launched projectile should survive its caster is a design call; her section 9.2 says nothing lands after the NPC dies. Fixed by NM-A31 (D-NM46: a dead caster's hit is dropped).

## Notes

- Check 2 holds structurally: launch charges cooldown plus warmup, so the NM-A15 wake lands at or after the fire time. The second test forces a due wake mid-warmup to pin the refusal as well.
- The projectile tests sit in `cimmeria-cell-combat`, not `cimmeria-cell`, because the damage fixtures (`duel_mgr`, `health`, the A17 flight fixture) live there; the cell crate's NPC fixture has no damaging effect.

## Revert proofs

Each revert below was applied to production code, the listed test was run through the lane and failed, and the production change was reverted.

- Check 3: `defer_target_part` cleared before the push -> `a_second_cast_in_flight_does_not_overwrite_the_first`.
- Check 5: a drained hit re-queued after the drain -> `a_landed_projectile_is_applied_once`.
- Check 6: `interrupt_pending_cast` leaves the cast parked and indexed (`take()` replaced by `clone()`, `pending_casts.remove` dropped) -> `an_interrupted_projectile_warmup_queues_no_hit`.
- Check 7: the `CasterDead` refusal made non-returning -> `a_dead_npc_launches_no_projectile`, `a_dead_npc_with_a_due_wake_launches_nothing`.
- Check 2: `charged_secs = cooldown_secs` (no warmup charged) -> `the_wake_never_precedes_the_end_of_the_warmup`.
