# NM-A05 worknote: Beacon 3510 persistent-effect lifecycle (NF-03)

Evidence: CURRENT CIMMERIA IMPLEMENTATION; status: TEST ONLY / NOT TESTED LIVE (no live client run).

Status: all seven cases have live-DB investigation tests; case 7 invokes no cancel or expiry, so its row is Strongly inferred. The tests pass against the live DB (`sgw_nm_a05`). Observed values below come from the `--no-capture` run; the ones the tests assert are marked `asserted` or are stated as asserted in Outlive findings. The per-message method names are the ones that run prints (see the End/remove column).

Seed facts: ability 3510 applies effect 9180 (`HealthDamage` 16, `FocusDamage` 80). These are the Beacon placeholder damage (README D-NM16, kept unchanged). Effect 9180 has `pulse_count` 1 and `pulse_duration` 0, so no pulsing instance is registered and the damage lands once on the cast. Evidence class for this: Strongly inferred (read from the seed file, not checked against the original client).

## Case rows

Observations are read over 4 AI passes after the event. "Effect on player" counts active instances of 9180 and lists every effect id on the player. "End/remove message" names the messages sent over those passes (or the kill, where stated) and says whether any of them ends or removes an effect.

| Case | Event | Evidence | Status | Effect on player | End/remove message | Damage continues | Beacon cast active | Test |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Beacon dies (`kill_npc_out_of_band`) | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed | none registered (one-shot, pulse_count 1); no effect id on player | no effect-end message sent; kill sent `EntityMethodCall:onTargetUpdate`, `EntityMethodCall:onStateFieldUpdate`, `WitnessEntityMethod:InteractionType`, `WitnessEntityMethod:onStateFieldUpdate`; none ends an effect | No (0 lost) | No | `live_db_investigation_beacon_effect_dies_with_the_beacon` PASS |
| 2 | Player dies (`resolve_death_for_test`, the real resolver) | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed | none registered (one-shot, pulse_count 1); no effect id on player | no effect-end message sent; sent `EntityMethodCall:onStateFieldUpdate`, `EntityMethodCall:onBeginAidWait`, `WitnessEntityMethod:onTargetUpdate`, `WitnessEntityMethod:onStateFieldUpdate`, `WitnessEntityMethod:onStatUpdate` | No (0 lost) | No | `live_db_investigation_beacon_effect_after_player_death` PASS |
| 3 | Player moves to 60 m (target loss) | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed | none registered (one-shot, pulse_count 1); no effect id on player | no effect-end message sent (no message sent over the 4 passes) | No (0 lost) | No | `live_db_investigation_beacon_effect_after_player_leaves_range` PASS |
| 4 | Beacon moved 62 m from its spawn (70 m on X; leash band); stationary (set in `open`, as the seeded spawnlist rows) | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed | none registered; no effect id on player (asserted) | no effect-end message sent; sent `EntityMethodCall:onStateFieldUpdate`, `WitnessEntityMethod:onTargetUpdate`, `WitnessEntityMethod:onStateFieldUpdate`, `WitnessEntityMethod:onStatUpdate` | No (0 lost, asserted) | No (`beacon_casting` false; ai_state Idle, asserted not Fighting) | `live_db_investigation_beacon_effect_after_beacon_leash_or_reset` PASS (effect, ai_state and loss asserted) |
| 5 | Beacon despawns (`despawn_npc`) | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed | none registered; no effect id on player | no effect-end message sent (only `LeftAoI`, an area-of-interest message, over the 4 passes) | No (0 lost) | No (no Beacon) | `live_db_investigation_beacon_effect_after_beacon_despawn` PASS |
| 6 | Beacon respawns (`despawn_npc` plus fresh spawn of template 77 under the same id; simulation) | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed | none registered (old instance gone); pulses_on_player 0 | no effect-end message sent; `RefreshAppearance` (an appearance refresh, not an end), `WitnessEntityMethod:onTargetUpdate`, `WitnessEntityMethod:onStateFieldUpdate`, `WitnessEntityMethod:onEffectResults`, `EntityMethodCall:onEffectResults`, `EntityMethodCall:onStatUpdate` | Yes, lost > 0 asserted: 372 lost over 4 passes, from the respawned Beacon's own casts | No at the end of the passes (`beacon_casting` false, not asserted); the respawned Beacon cast during the passes (`lost` 372) | `live_db_investigation_beacon_effect_after_beacon_respawn` PASS |
| 7 | Effect expiry or cancel (no cancel or expiry invoked; see Simplifications) | STRONGLY INFERRED | Strongly inferred; cancel and expiry paths Not tested | none registered; nothing for the expiry sweep to clear | no effect-end message sent; sent `WitnessEntityMethod:onEffectResults`, `EntityMethodCall:onEffectResults`, `EntityMethodCall:onStatUpdate` | Not asserted (observed 496 lost over 4 passes; not pinned) | Not asserted | `live_db_investigation_beacon_effect_after_effect_expires_or_is_cancelled` PASS (no cancel or expiry invoked) |

## Outlive findings

- Cases 1, 2, 3 and 5: no effect instance, no damage and no Beacon cast outlives the Beacon or the event in the server state, as asserted.
- Case 4: the absence of a lingering effect, the Beacon leaving `Fighting` (ai_state `Idle`) and zero loss are asserted; the Beacon's cast is observed (not active) but not asserted.
- Case 6 damage is the respawned Beacon's own casts, not the old effect.
- Case 7: no effect instance is on the player. The 496 lost over 4 passes is not pinned, because no cancel or expiry was invoked and the Beacon is alive in this case.
- NM-A12 candidates from the effect state: none. No server-side effect outlives its owner in these cases. This does not exclude a client-side visual: see Visuals.
- Open: the reported beam on the player after death (Beacon comment, handoff 7) is not explained by server-side effect state. Remaining causes are an unnamed client visual or a retarget path not pinned here.

## Visuals

Method names are from the `--no-capture` run (lane log `20261129-161803-27220.log`). Senders, traced under `crates/cell-combat/src/cell/`:

- `RefreshAppearance` (case 6, the respawned Beacon's casts): sent at `abilities/messaging.rs:530` by `request_appearance_refresh` (`abilities/messaging.rs:486`), called from `abilities/damage_apply/mod.rs:475` (hit path) and `abilities/use_ability/weapon_gate.rs:138`. An appearance refresh, not a cast-start visual; it is not sent on the kill (case 1), so no kill-time counterpart is needed.
- `onBeginAidWait` (case 2, player death): on the death path, documented at `abilities/death/side_effects.rs:484` (the send follows). A Defeat Window message, not an effect visual.
- `InteractionType` (case 1, corpse flip): documented at `abilities/death/mod.rs:21-25`. A corpse-loot visual, not an effect end.
- `onEffectResults` (cases 6 and 7, damage on the player): sent per landed hit by `send_hit_results` at `abilities/damage_apply/hit_wire.rs:66` (attacker, self and witnesses) and `hit_wire.rs:83` (a player target). A damage result, not an effect visual or an end message; it is not sent on the kill (case 1), so it needs no kill-time counterpart.
- No cast-start visual is paired or unpaired on the kill path for the names above; every sender is traced and none is an effect-start visual with a missing end, so no NM-A12 candidate is established from the visuals.

## Simplifications

- Case 2 runs the real player-death resolver (`crate::cell::abilities::resolve_death_for_test`). The earlier flag-only simulation (Health 0 plus the dead state flag) was removed. It skipped every effect-clearing step the resolver performs. Whether the Beacon stops because of the resolver or its retarget logic is not separated here.
- Case 4 moves the Beacon to 70 m on the X axis (62 m from its spawn at 8 m). A stationary Beacon leashes through the hard leash (`cell-combat/src/cell/service/npc_ai/fight.rs:135`); `chase::give_up` (`chase/mod.rs:168`) is the soft path and is not reached by a stationary NPC. The policy is `leash_trigger` (`cell-world/.../leash/policy.rs:99`); the production path is `cell-combat/.../leash/begin.rs`.
- Case 6 simulates respawn as `despawn_npc` plus a fresh spawn under the same id. The spawner respawn timer is not driven.
- Case 7 invokes no cancel. Effect 9180 never gets an instance, so the expiry sweep (`cell-combat/src/cell/effects/pulsing/tick.rs:150`, which clears instances with `remaining_pulses` at 0) and the cancel paths (`pulsing/channel_cancel.rs:121`, `cell-content/src/cell/content/effect_apply.rs:256` `remove_effect`) have nothing to act on.
- Template 77's `is_stationary` is set true in `open`: the seeded spawnlist rows (`spawnlist_debug_area_roster.sql:18`, `spawnlist_debug_area_npcs.sql:57`) set it true, while `load_spawn_templates` leaves it false (`cell-catalog/src/cell/spawner/templates.rs:226`). The Beacon is spawned 8 m from a player at the origin.
- `step` clears the Beacon's ability cooldowns every pass, so "damage continues" in case 6 is not cadence-faithful.

## Lane status

- `lane.ps1 cargo fmt --check -p cimmeria-cell`: status=ok exit=0
- `lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`: status=ok exit=0
- `live-db-test.ps1 beacon_effect_lifecycle --no-capture`: status=ok exit=0 ran=188.236s. The DB ran: tests (nextest) 7 passed, 10464 skipped. Log: `C:/Users/Steve/AppData/Local/cimmeria-build/logs/nm-a05/20261129-161803-27220.log`.

## Open items

- Case 7 pins only the effect invariant; no cancel is invoked (see Simplifications).
