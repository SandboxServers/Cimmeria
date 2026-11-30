# NM-A02 worknote: cast timing per attack class

Evidence: Current Cimmeria runtime observed (CURRENT CIMMERIA IMPLEMENTATION). TEST ONLY. Nothing LIVE VERIFIED. No runtime code changed.

Test: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/sync_by_attack_class.rs`
(11 live-DB tests, one per class, plus a unit test for the classifier).
Measurement log (pass-by-pass, first run): `C:/Users/Steve/AppData/Local/cimmeria-build/logs/nm-a02/20261130-011840-15056.log`
Loop: 300 AoI passes at 100 ms each. The AI tick runs every 20th pass (2 s).
Pass checks: the tests assert the first launch at pass 39, the cadence, the Source pass, the facing pass and no hit row (see the test file).

Lane summary of the final run (pass 1 of review fixes):
`tests (nextest): 12 passed, 10509 skipped` (11 class tests plus the classifier unit test), `[lane] status=ok exit=0 ran=193.130s`.

## Cooldown table

Current Cimmeria runtime observed:

| Ability | Class | Template (pen or id) | Dist | Seeded cooldown | Launch passes | Observed cadence |
|---|---|---|---|---|---|---|
| 559 | NID Guard | DebugArea_Ref_NID (24) | 8 m | 1.5 s | 39, 59, ..., 299 (14) | every 20 passes (2 s) |
| 559 | NR36 | NR36_1395 (1395) | 8 m | 1.5 s | 39, then every 20 passes (asserted, not logged) | every 20 passes (2 s) |
| 221 | PRU | DebugArea_Ref_PRU (4) | 8 m | 2 s | 39, 59, ..., 299 (14) | every 20 passes (2 s) |
| 1216 | NR41a | NR41a_1396 (1396) | 8 m | 1.5 s | 39, then every 20 passes (asserted, not logged) | every 20 passes (2 s) |
| 1433 | ScavDog Mob Strike | DebugArea_Ref_ScavDog (76) | 2 m | 2 s | 39, 59, ..., 299 (14) | every 20 passes (2 s) |
| 983 | Carnosaur | Carnosaur_71 (71) | 2 m | 3 s | 39, then every 40 passes (asserted, not logged) | every 40 passes (4 s) |
| 3510 | Straegis Beacon Pulse | DebugArea_Ref_Beacon (77) | 8 m | 3 s | 39, 79, ..., 279 (7) | every 40 passes (4 s) |
| 584 | Jaffa Guard staff ranged | DebugArea_Ref_JaffaGuard (1380) | 15 m | 3 s | 39, 79, ..., 279 (7) | every 40 passes (4 s) |
| 584 | Jaffa staff ranged | Jaffa_34 (34) | 15 m | 3 s | 39, then every 40 passes (asserted, not logged) | every 40 passes (4 s) |
| 710 | Jaffa Guard Staff Melee AA | DebugArea_Ref_JaffaGuard (1380) | 2 m | 2 s | 39, 59, ..., 299 (14) | every 20 passes (2 s) |
| 710 | Jaffa Staff Melee AA | Jaffa_34 (34) | 2 m | 2 s | 39, then every 20 passes (asserted, not logged) | every 20 passes (2 s) |

Reading: each seeded cooldown is rounded up to the next 2 s AI tick. 1.5 s and 2 s both launch every tick (2 s). 3 s launches every second tick (4 s).
The rows marked "asserted" are checked by the test (first launch 39, cadence `ceil(cooldown / 2) * 20` passes) and pass; their per-pass values were not recorded in the logged run (the test prints them only on failure).

## Per-class message order

Current Cimmeria runtime observed (first run log for the six original classes; for the five added classes only what the test asserts, per-row passes not logged):

| Ability | First launch | Warmup / method 19 pass | Source pass | Hit pass | method 14 / method 1 / method 20 pass | Facing, first launch | Facing, later launches |
|---|---|---|---|---|---|---|---|
| 559 | 39 | 39 | 39 | none in 300 passes | 39 | 40 | same pass (59, 79) |
| 221 | 39 | 39 | 39 | none in 300 passes | 39 | 40 | same pass (59, 79) |
| 1433 | 39 | 39 | 39 | none in 300 passes | 39 | 40 | same pass (59, 79) |
| 584 | 39 | 39 | 39 | none in 300 passes | 39 | 40 | same pass (79) |
| 710 | 39 | 39 | 39 | none in 300 passes | 39 | 40 | same pass (59, 79) |
| 3510 | 39 | 39 | 39 | none in 300 passes | 39 | 40 | same pass (79) |
| 559 (1395) | 39 | not recorded | 39 (asserted) | none in 300 passes (asserted) | not recorded | 40 (asserted) | same pass (asserted) |
| 1216 (1396) | 39 | not recorded | 39 (asserted) | none in 300 passes (asserted) | not recorded | 40 (asserted) | same pass (asserted) |
| 983 (71) | 39 | not recorded | 39 (asserted) | none in 300 passes (asserted) | not recorded | 40 (asserted) | same pass (asserted) |
| 584 (34) | 39 | not recorded | 39 (asserted) | none in 300 passes (asserted) | not recorded | 40 (asserted) | same pass (asserted) |
| 710 (34) | 39 | not recorded | 39 (asserted) | none in 300 passes (asserted) | not recorded | 40 (asserted) | same pass (asserted) |

Columns, by method index (`crates/wire/src/cell/client_methods`):
- method 19: `ON_STATE_FIELD_UPDATE` (being.rs). Not tied to a warmup or to Ability_End; the column heading "Warmup / method 19 pass" only records when the NPC's method 19 message goes out.
- method 14: `ON_EFFECT_RESULTS` (being.rs).
- method 1: `ON_SEQUENCE` (spawnable_entity.rs), the player's onSequence.
- method 20: `ON_STAT_UPDATE` (combatant.rs).
- The `Ability_End` send itself could not be tied to a constant: unidentified.

Per class, for every launch:
- Source onSequence: the launch pass (checked in the test for every launch).
- WitnessEntityMethod(NPC, method 19), then Source, then WitnessEntityMethod(NPC, method 14), then EntityMethodCall(player, method 14), (player, method 1), (player, method 20), all in the launch pass (log, pass 39 and later launches).
- Facing reaches witnesses before Source onSequence: no on the first launch (facing pass 40, Source pass 39); later launches: same pass, order within a pass not recorded.
- Hit and damage in the same pass as Ability_End (H4): undetermined, no hit row (2002..=2006) in 300 passes; deferred to a case that lands a hit (NM-A10).

Other message rows:
- RefreshAppearance goes out at pass 19 (aggro); the WitnessEntityMethod and EntityMethodCall rows go out in the launch pass.
- On the first launch the NPC turns one pass after the Source onSequence. On later launches it already faces the player; the test cannot tell a cast-specific facing write from the regular position update.

## Deviations from the spec

- 559 is tested on template 1395 (NR36) as the spec asks, and also on NID pen 24. 1216 on 1396, 983 on 71, 584 and 710 on 34 are tested as the spec asks, and the Jaffa Guard 1380 and ScavDog/PRU/NID/Beacon rows are kept as extra rows.
- 733 (set 390) is not tested. Grep run: `ability_sets_npc_v2.sql` has `(390, 733)`; the templates with ability set 390 are visual lineup templates (`entity_templates_debug_area_lineup.sql`: 1429, 1430, 1455, 1456, 1457, ...). The test on 1455 (Bull Jaffa, 8 m) failed "launches at least once": the lineup NPC never launches 733. Per the review the class is dropped and the measured result is recorded here.
- Hit rows never observed, so H4 is undetermined.

## Status

- Done: cooldown and per-class tables above, 11 live-DB class tests plus the unit test in the test file, the cadence, Source, facing and no-hit asserts.
- Left: the cadence mutation check (change `is_multiple_of(20)` to `is_multiple_of(10)` and expect the cadence assert to fail in every class test) was not run in this pass.
- Last check: `live-db-test.ps1 sync_by_attack_class`: `[lane] status=ok exit=0 ran=193.130s`, `tests (nextest): 12 passed, 10509 skipped`. fmt check and clippy `status=ok exit=0`.
