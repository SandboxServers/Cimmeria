# NM-A05 worknote: Beacon 3510 persistent-effect lifecycle (NF-03)

Status: part 1. Cases 1, 2, 3 and 6 are pinned and pass against the live DB. Cases 4, 5 and 7 are left over.

Seed facts (from the test module header): ability 3510 applies effect 9180 (HealthDamage 16, FocusDamage 80). Effect 9180 has `pulse_count` 1 and `pulse_duration` 0, so no pulsing instance is registered and the damage lands once on the cast.

## Case rows

Observations are read over 4 AI passes after the event. "Effect" counts active instances of 9180 on the player. "Sent" lists CellToBaseMsg variant names only.

| Case | Event | Effect on player | End/remove message | Damage continues | Beacon cast active | Test |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Beacon dies (`kill_npc_out_of_band`) | 0 | Kill sends 2 EntityMethodCall and 2 WitnessEntityMethod; nothing after | No (0 lost) | No | `live_db_investigation_beacon_effect_dies_with_the_beacon` PASS |
| 2 | Player dies (Health 0 plus BSF_DEAD flag; resolver not run) | 0 | 1 EntityMethodCall and 4 WitnessEntityMethod | No (0 lost) | No | `live_db_investigation_beacon_effect_after_player_death` PASS |
| 3 | Player moves to 60 m (target loss) | 0 | None | No (0 lost) | No | `live_db_investigation_beacon_effect_after_player_leaves_range` PASS |
| 4 | Beacon leashes or resets | NOT RUN | | | | |
| 5 | Beacon despawns | NOT RUN | | | | |
| 6 | Beacon respawns (`despawn_npc` plus fresh spawn of template 77 under the same id) | 0 (old instance gone) | RefreshAppearance, then 11 witness and entity-method messages | Yes, 372 lost over 4 passes, from the new Beacon own casts | Yes, the new Beacon own cast | `live_db_investigation_beacon_effect_after_beacon_respawn` PASS |
| 7 | Effect cancelled or expires | NOT RUN | | | | |

## Outlive findings

- Cases 1, 2 and 3: no effect instance, no damage and no Beacon cast outlives the Beacon or the event in the server state. Case 6 damage is the respawned Beacon own casting, not the old effect.
- Candidates for NM-A12 from these cases: none found.
- Open: the reported beam on the player after death (Beacon comment, handoff 7) is not explained by server-side effect state in case 1. Either a client-side visual is left over from a message whose method name is not logged here, or the cause lies in cases 4, 5 or 7.
- Limitation: EntityMethodCall and WitnessEntityMethod are logged by variant only. Which method each carries is UNRESOLVED, so "effect-end message sent" is not proven for any case.

## Simplifications

- Case 2 simulates player death by Health=0 plus the dead state flag. The death resolver is not run.
- Case 6 simulates respawn as despawn_npc plus a fresh spawn under the same id.

## Lane status

- `cargo fmt --check -p cimmeria-cell`: status=ok exit=0
- `cargo clippy -p cimmeria-cell --all-targets -- -D warnings`: status=ok exit=0
- `live-db-test.ps1 beacon_effect_lifecycle`: status=ok exit=0. The DB ran: `sgw_nm_a05` reloaded and cloned, DATABASE_URL set, 4 run, 4 passed, 0 skipped.
- One first attempt failed with a transient rustc out-of-memory error while compiling cimmeria-base. It was rerun unchanged and was not a test failure.

## Next step

Add cases 4, 5 and 7 to `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/beacon_effect_lifecycle.rs` (235 lines, limit 450). Find the leash or reset, despawn and expiry or cancel server functions first and record each file:line. Then rerun the live-DB filter and add rows to this table.
