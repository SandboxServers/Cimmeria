# NM-A10c coder report (TEST ONLY / NOT TESTED LIVE)

Red: finish_aim on the sweep path failed the arena live-DB test (flaky: threat_empty leash on a NID guard, once 0 kills).
Cause: dispatch.rs `npc_ai_retry_sweep` runs a snapshot `to_run`. An earlier fighter killed a later one in the same sweep; `npc_ai_fight` on the corpse saw an empty threat list and leashed it dead -> leashing (`threat_empty`, log "dead -> leashing"). Production path too (message_loop sweep).
Fix: `run_due_retries` (dispatch.rs, 1 runtime file) re-checks Fighting per id; the slot is still cleared.
Guard: facing_gate::tests::a_retry_for_an_npc_killed_mid_sweep_is_dropped; revert proof failed with Leashing vs Dead.
finish_aim (aim.rs) runs npc_ai_retry_sweep; deviation sentence removed. A10-5 closed in worknote; npc-ai.md sentence added (CRLF).
Lanes: fmt, clippy -D warnings ok; nextest cell+cell-combat 1907 passed; debug_area_combat 200 passed 0 failed; live_db 3010 passed 0 failed.
