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
| Send (x11) | ability 221 (inferred from sequence 1866 -> event set 802, name Energy Shock), `onSequence` 1866, cast ids 1 to 11 |

- Ability set: only 221 launched. The 592 `NPC_DEFAULT_ABILITY` fallback did not launch.
- The `onSequence` id is 1866 for every send (observed). That every send is ability 221 is STRONGLY INFERRED from the sequence id, not read from the cast (see the next bullet).
- The launch row appears once: a launch is detected only as a cooldown start observed between ticks.
  Ability 221 has cooldown 2 and the AI recasts in the tick its cooldown expires, so only the first start is seen.
  The ability of casts 2 to 11 is inferred (STRONGLY INFERRED) from their sequence id 1866, which the seed maps to event set 802 (event_sets_sequences.sql:3193), the event set of 221.
  It is not read from the cast.

## D-NM20

D-NM20 question: should the PRU's melee fall back to ability 592 if 221 is not the original attack, and is there original-client evidence that 221 is not? The observed melee cast is 221 with event set 802, so no change is made. (Evidence class: CURRENT CIMMERIA IMPLEMENTATION; status: Current Cimmeria runtime observed; the original-client evidence is UNRESOLVED.)

## Open

- Whether the client plays sequence 1866 is not shown by this test; the test only records what
  the server sends. The missing melee animation is UNRESOLVED.
- Seed comment (db/resources/Abilities/Seed/ability_set_abilities.sql:71-73, CURRENT CIMMERIA IMPLEMENTATION) says event set 802 plays the EnergyShock beam, sequence 1866, which needs no humanoid animation; that this beam is the only presentation, and so a missing melee swing is expected, is STRONGLY INFERRED, not shown.
- No original-client evidence for the 221 versus 592 choice was checked here.
