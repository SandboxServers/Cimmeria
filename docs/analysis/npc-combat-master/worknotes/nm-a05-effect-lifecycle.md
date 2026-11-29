# NM-A05 worknote: Beacon 3510 persistent-effect lifecycle (NF-03)

Evidence: CURRENT CIMMERIA IMPLEMENTATION; status: TEST ONLY / NOT TESTED LIVE (no live client run).

Status: all seven cases are pinned by live-DB investigation tests. The tests pass against the live DB (`sgw_nm_a05`). Observed values below are the ones the passing assertions pin; the per-message method names are not in the captured log (see Open items).

Seed facts: ability 3510 applies effect 9180 (`HealthDamage` 16, `FocusDamage` 80). These are the Beacon placeholder damage (README D-NM16, kept unchanged). Effect 9180 has `pulse_count` 1 and `pulse_duration` 0, so no pulsing instance is registered and the damage lands once on the cast. Evidence class for this: Strongly inferred (read from the seed file, not checked against the original client).

## Case rows

Observations are read over 4 AI passes after the event. "Effect on player" counts active instances of 9180 and lists every effect id on the player. "Sent" lists message variants; method names are UNRESOLVED in the captured log (see Open items).

| Case | Event | Evidence | Status | Effect on player | End/remove message | Damage continues | Beacon cast active | Test |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Beacon dies (`kill_npc_out_of_band`) | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed | none registered (one-shot, pulse_count 1); no effect id on player | UNRESOLVED: kill sends EntityMethodCall and WitnessEntityMethod messages; no effect-end message sent is asserted | No (0 lost) | No | `live_db_investigation_beacon_effect_dies_with_the_beacon` PASS |
| 2 | Player dies (`resolve_death_for_test`, the real resolver) | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed | none registered (one-shot, pulse_count 1); no effect id on player | UNRESOLVED: death sends messages; names not logged | No (0 lost) | No | `live_db_investigation_beacon_effect_after_player_death` PASS |
| 3 | Player moves to 60 m (target loss) | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed | none registered (one-shot, pulse_count 1); no effect id on player | None asserted | No (0 lost) | No | `live_db_investigation_beacon_effect_after_player_leaves_range` PASS |
| 4 | Beacon moved 62 m from its spawn (leash band); template 77 forced mobile for this case only | UNRESOLVED | Not tested | none registered; no effect id on player (asserted) | UNRESOLVED: leash give-up path not confirmed reached; ai_state logged but not asserted | Not asserted | Not asserted | `live_db_investigation_beacon_effect_after_beacon_leash_or_reset` PASS (effect invariant only) |
| 5 | Beacon despawns (`despawn_npc`) | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed | none registered; no effect id on player | None asserted | No (0 lost) | No (no Beacon) | `live_db_investigation_beacon_effect_after_beacon_despawn` PASS |
| 6 | Beacon respawns (`despawn_npc` plus fresh spawn of template 77 under the same id; simulation) | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed | none registered (old instance gone); pulses_on_player 0 | UNRESOLVED: RefreshAppearance and witness/entity-method messages sent; names not logged | Yes, lost > 0 asserted: from the new Beacon own casts (about 372 lost over 4 passes in an earlier run) | Yes, the new Beacon own cast | `live_db_investigation_beacon_effect_after_beacon_respawn` PASS |
| 7 | Effect expiry or cancel (no cancel invoked; see Simplifications) | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed | none registered; nothing for the expiry sweep to clear | None asserted | Not asserted | Not asserted | `live_db_investigation_beacon_effect_after_effect_expires_or_is_cancelled` PASS |

## Outlive findings

- Cases 1, 2, 3, 5 and 7: no effect instance, no damage and no Beacon cast outlives the Beacon or the event in the server state, as asserted. Case 6 damage is the respawned Beacon's own casts, not the old effect.
- Case 4: only the absence of a lingering effect is asserted; the Beacon's damage and cast after the move are not pinned.
- NM-A12 candidates from the effect state: none. No server-side effect outlives its owner in these cases. This does not exclude a client-side visual: see Visuals.
- Open: the reported beam on the player after death (Beacon comment, handoff 7) is not explained by server-side effect state. Remaining causes are an unnamed client visual or a retarget path not pinned here.

## Visuals

UNRESOLVED: no server-side visual-end message identified. The captured log does not carry method names, so it is not shown which message carried a client-visible effect or appearance method, nor whether a remove counterpart was sent after the Beacon's death. The sender of the cast-visual method has not been traced under `crates/cell-combat/src/cell/abilities/`.

## Simplifications

- Case 2 runs the real player-death resolver (`crate::cell::abilities::resolve_death_for_test`). The earlier flag-only simulation (Health 0 plus the dead state flag) was removed. It skipped every effect-clearing step the resolver performs. Whether the Beacon stops because of the resolver or its retarget logic is not separated here.
- Case 4 forces template 77 to mobile (`is_stationary` false) for this case only and moves the Beacon to 70 m on the X axis (62 m from its spawn at 8 m). A stationary NPC never chases, so the leash give-up in `chase::give_up` (`cell-combat/src/cell/service/npc_ai/chase/mod.rs:168`) is not reached by a stationary Beacon. `leash_trigger` (`cell-world/.../leash/policy.rs:99`) is only called from tests; the production begin path is `cell-combat/.../leash/begin.rs`.
- Case 6 simulates respawn as `despawn_npc` plus a fresh spawn under the same id. The spawner respawn timer is not driven.
- Case 7 invokes no cancel. Effect 9180 never gets an instance, so the expiry sweep (`cell-combat/src/cell/effects/pulsing/tick.rs:150`, which clears instances with `remaining_pulses` at 0) and the cancel paths (`pulsing/channel_cancel.rs:121`, `cell-content/src/cell/content/effect_apply.rs:256` `remove_effect`) have nothing to act on.
- Template 77 is forced `is_stationary = true` for cases 1, 2, 3, 5, 6 and 7. The Beacon is spawned 8 m from a player at the origin.
- `step` clears the Beacon's ability cooldowns every pass, so "damage continues" in case 6 is not cadence-faithful.

## Lane status

- `lane.ps1 cargo fmt -p cimmeria-cell`: status=ok exit=0
- `lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`: status=ok exit=0
- `live-db-test.ps1 beacon_effect_lifecycle`: status=ok exit=0. The DB ran: tests (nextest) 7 passed, 10464 skipped. Log: `C:/Users/Steve/AppData/Local/cimmeria-build/logs/nm-a05/20261129-155743-73120.log`.

## Open items

- Method names for EntityMethodCall and WitnessEntityMethod (review N2) are implemented in the test's `describe` helper, but nextest captured the `eprintln!` output of passing tests, so the names are not in the log. A `--nocapture` run is needed to fill the cells.
- Cases 4 and 7 pin only the effect invariant; the Beacon's post-move behaviour in case 4 is not pinned.
- Visuals: see the Visuals section.
