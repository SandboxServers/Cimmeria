# NM-D03: PRU melee cast (investigation)

Status: TEST ONLY / NOT TESTED LIVE. Findings NF-07, NF-12.
Evidence class: CURRENT CIMMERIA IMPLEMENTATION (seeded rows, live DB `sgw_nm_d03`).
Status label: Current Cimmeria runtime observed.

## Observed data

Test: `live_db_investigation_pru_melee_casts`, file
`crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/reference/pru_melee_investigation.rs`.
The PRU (template 4) was spawned 2 m from a player with 1,000,000 pools and run for 20 s
of 100 ms ticks. Run: `pwsh tools/build-lane/live-db-test.ps1 live_db_investigation_pru_melee_casts --no-capture`,
result `1 passed, 10464 skipped` (the DB ran; the test did not skip).

| Row | Value |
|---|---|
| Launch | ability 221, name "Energy Shock", event set 802, player at 2.0 m |
| Send (x11) | ability 221, `onSequence` 1866, cast ids 1 to 11 |

- Ability set: only 221 launched. The 592 `NPC_DEFAULT_ABILITY` fallback did not launch.
- The `onSequence` id is 1866 for every send, and every send maps to 221.
- The launch row appears once: the test records a launch when a cooldown starts, so one
  cooldown start in the run is the only launch row the test saw.

## D-NM20

No fallback ability (592) is assigned to the PRU without original evidence (D-NM20); the
observed melee cast is 221 with event set 802, so no change is made.

## Open

- Whether the client plays sequence 1866 is not shown by this test; the test only records what
  the server sends. The missing melee animation is UNRESOLVED.
- No original-client evidence for the 221 versus 592 choice was checked here.
