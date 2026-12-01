# NM-D05-F1 queue fix

Cause: exposed by main (wave A3 #2120, NM-A10 aim gate), not by a defect in the PR's design. The PR's own test driver `pass_observed` (corrective/observed_pass.rs) ticks the AI without the 100 ms loop and never finished the turn the aim gate held. The hostile drone (template 1396) at yaw 0 faces away from the watcher, so it never launched: "launched nothing in 10 passes". The PR branch passed alone because the branch predates A3; the queue tests PR on top of main.

Reproduced locally (whole cimmeria-cell live-DB: 10547 passed, 1 failed; also fails alone, launched=[] in all 10 passes).

Fix: `pass_observed` calls `debug_area_combat::aim::finish_aim` right after `npc_ai_tick`, the same as `live_db::pass`. Revert proof: removing that call reproduces the failure (the pre-fix run above).

Main-wide note: wave A3 left about 50 live-DB tests needing aimed fixtures per its worknote; any other PR adding a ticking driver without finish_aim will hit the same thing.

Verification: cimmeria-cell live-DB 10548 passed, 3 skipped; fmt check ok; clippy --all-targets -D warnings ok. Main merged (ecdbb3d6b).