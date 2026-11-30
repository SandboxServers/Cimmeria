# NM-A02 worknote: cast timing per attack class

Evidence: TEST ONLY. Nothing LIVE VERIFIED. No runtime code changed.

Test: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/sync_by_attack_class.rs`
(6 live-DB tests, one per class, plus a unit test for the classifier).
Measurement log: `C:/Users/Steve/AppData/Local/cimmeria-build/logs/nm-a02/20261130-011840-15056.log`
Loop: 300 AoI passes at 100 ms each. The AI tick runs every 20th pass (2 s).

## Cooldown table (seeded cooldown vs observed launches)

| Ability | Class | Template (pen) | Dist | Seeded cooldown | Launches | Launch passes | Observed cadence |
|---|---|---|---|---|---|---|---|
| 559 | NID Guard | DebugArea_Ref_NID (24) | 8 m | 1.5 s | 14 | 39, 59, ..., 299 | every 20 passes (2 s) |
| 221 | PRU | DebugArea_Ref_PRU | 8 m | 2 s | 14 | 39, 59, ..., 299 | every 20 passes (2 s) |
| 1433 | ScavDog Mob Strike | DebugArea_Ref_ScavDog | 2 m | 2 s | 14 | 39, 59, ..., 299 | every 20 passes (2 s) |
| 3510 | Straegis Beacon Pulse | DebugArea_Ref_Beacon (77) | 8 m | 3 s | 7 | 39, 79, ..., 279 | every 40 passes (4 s) |
| 584 | Jaffa Guard staff ranged | DebugArea_Ref_JaffaGuard (1380) | 15 m | 3 s | 7 | 39, 79, ..., 279 | every 40 passes (4 s) |
| 710 | Jaffa Guard Staff Melee AA | DebugArea_Ref_JaffaGuard (1380) | 2 m | 2 s | 14 | 39, 59, ..., 299 | every 20 passes (2 s) |

Reading: each seeded cooldown is rounded up to the next 2 s AI tick. 1.5 s and 2 s both launch every tick (2 s). 3 s launches every second tick (4 s).

## Per-class message order

For each class, the first two launches (passes 39 and 79) show the same order:

| Launch pass | Source onSequence | Facing write (Moved) | Other rows |
|---|---|---|---|
| 39 (first) | same pass (39) | pass 40 | same pass (39) |
| 79 and later | same pass | same pass | same pass |

- Source sequence: same pass as the launch in every class.
- Facing write: one pass late on the first launch (40), same pass after that. This is the NPC turning toward the player.
- Other rows (RefreshAppearance, WitnessEntityMethod) go out in the launch pass.
- Hit rows (`onSequence` 2002..=2006): never observed in 300 passes. H4 (hit timing) is undetermined.

## Deviations from the spec

- 559 used NID pen 24 (the spec's 1395 is not a seeded pen).
- 584 and 710 used Jaffa Guard template 1380 (the spec's Jaffa 34 is not a seeded pen).
- 733, 983 and 1216 were skipped: no template binding found in the seeds.
- Hit rows never observed, so H4 is undetermined.

## Status

- Done: per-class and cooldown tables above, 6 live-DB tests and the unit test in the test file.
- Left: nothing in this packet beyond the commit and report.
- Last check: live-DB `sync_by_attack_class` passed (6 live-DB tests + unit test), fmt and clippy ok.
