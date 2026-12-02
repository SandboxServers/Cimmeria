# NM-A15 worknote (NPC cast scheduling, D-NM5)

## Done
- cast_schedule.rs in cimmeria-cell-combat: NPC_CAST_FLOOR (500 ms, EARLIEST LEGACY DATA), next_cast_at, schedule_next_cast; fight.rs calls it first in the fired block, so the NPC relaunches when the ability cooldown ends, not on the next 2 s AI pass.
- tests/npc_ai/cast_schedule.rs: unit-level fired/sweep/no-early tests plus a live-DB test on the seeded cooldown (calls finish_aim after the tick for the NM-A10 aim hold; Jaffa at 2 m).
- Recorded deviation: fight_space/spawn in debug_area_combat/live_db.rs widened to pub(in crate::cell::service::tests::npc_ai) for that test.
- docs/gameplay/npc-ai.md: paragraph "Cast scheduling (NM-A15, D-NM5)".

## Pins that moved (each carries a `NM-A15: D-NM5` comment)
- sync_by_attack_class.rs: cadence is ceil(cooldown*10) passes.
- sync_cadence.rs: `launch_passes` now counts Source onSequence rows, because the cooling-edge detector cannot see a relaunch in the same pass the cooldown ends (it reported one launch). The 2 s-grid pins (79/99/119, 56/99, 79) are replaced by `assert_gaps_follow_cooldown`.
- Band: a gap is <= interval+1 passes and >= 60% of interval. Reason: a test pass is a 100 ms sleep plus work, measured about 107 ms (1.5 s cooldown -> 14 passes, 3 s -> 28), so exact pass equality is wall-clock dependent. The measured gaps are 14 and 28; the 60% floor is loose (a loaded runner stretches a pass, which shortens the gap) and only guards against a return to the 2 s grid (20/40 passes would still fail the upper bound, a 2 s-grid cadence of 20 for a 1.5 s cooldown exceeds 16).

## Checks (all TEST ONLY / NOT TESTED LIVE against a real client)
- fmt, clippy -D warnings (cimmeria-cell, cimmeria-cell-combat): ok.
- nextest both crates: 1929 passed, 1 skipped.
- live-DB tier of both crates (filter live_db): 211 passed (after the sync_cadence fix; the first run had 3 sync_cadence failures).
- Revert proof: removing the schedule_next_cast call fails fired_cast_schedules_a_wake_at_the_cooldown_expiry; restored.

## Not done
- No lab UAT; real-client cast timing is untested.