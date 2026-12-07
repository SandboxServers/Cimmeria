# NM-U18 worknote: Wave A execution model, damage against presentation timing

> Type: investigation worknote (docs only). Packet NM-U18, [work-packets-ad7.md](../work-packets-ad7.md) § 4.11. Source claim: Lomiada's addendum 7 § 4.3 "attack animation, sound and damage remain unsynchronized" and § 10.1, read as player-reported data. Nothing here was run live; no runtime code, seed or test changed. Every row is read from source at the commit this worktree branched from.

## 1. Scope and how to read this

Attacks covered: 710 (Staff Melee AA; templates 34, 1380, 1381), 584 (Staff Auto Attack; same templates), 1433 (Mob Strike; template 76), 733 (Fists Melee AA; template 82), 3501 (Titan Ranged Attack; template 79), 221 (Energy Shock; template 78). The cast-class cadence and message order are NM-A02's measurement and are cited, not re-derived: [nm-a02-sync.md](nm-a02-sync.md) ("Cooldown table", "Per-class message order"), measured by `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/sync_by_attack_class.rs` and `sync_cadence.rs`. Those tests are CURRENT CIMMERIA IMPLEMENTATION, TEST ONLY / NOT TESTED LIVE.

Caveat on the NM-A02 cadence table: its "Reading" line says each cooldown rounds up to the 2 s AI pass. That predates NM-A15; the test file header and `cast_schedule.rs` (below) say the next launch is now the cooldown expiry. The NM-A02 launch-pass numbers are therefore not today's cadence for any row; § 4 gives the source reading. Not re-measured (docs only).

Time base: the cell tick is 100 ms (`TICK_PERIOD`, `crates/cell/src/cell/service/tick_timing.rs`). One "pass" below is one tick. "Server time" is a send order and a tick, never a client play time (R8).

## 2. The server timeline of one NPC cast

All labels CURRENT CIMMERIA IMPLEMENTATION unless stated.

Paths: `crates/cell-combat/src/cell/abilities/use_ability/` (`fire.rs`, `handle.rs`, `sequence.rs`, `projectile_travel.rs`, `warmup/mod.rs`), `crates/cell-combat/src/cell/abilities/damage_apply/` (`hit_sequence.rs`, `hit_wire.rs`), `crates/cell-combat/src/cell/service/npc_ai/cast_schedule.rs`, `crates/cell-world/src/cell/space_manager/npc_combat_timing.rs`, `crates/cell/src/cell/service/message_loop.rs` and `tick_timing.rs`.

| Step | Where | What happens | Time |
|---|---|---|---|
| T0 launch decision | `npc_ai_tick` (every 20th pass, `message_loop.rs:249-251`) or `npc_ai_retry_sweep` (every pass, `message_loop.rs:262-263`) | the NPC picks the ability and calls `handle_use_ability` | tick-quantized to 100 ms |
| Cooldown start | `use_ability/handle.rs:497-508` | `start_ability_cooldown(ability, cooldown + warmup)`; a cooldown of 0 is replaced by 0.5 s (`handle.rs:500`). The timer message goes to the owner only (`handle.rs:605-612`), so an NPC sends nothing | at T0 |
| Warmup | `handle.rs:653-670`, `warmup/mod.rs` | only a warmup above 0 sends `Ability_Begin` and parks the cast. All six abilities seed `warmup = 0` (`db/resources/Abilities/Seed/abilities.sql`, columns `velocity 100, warmup 0`), so none parks and none sends `Ability_Begin` | none |
| Ability_End send | `use_ability/fire.rs:172-213` (`play_ability_sequence`, `AbilityPhase::End`) | `onSequence` to the NPC and its witnesses, `InstanceId` = the cast id; for a non-player caster whose template has a row in `resources.npc_ability_presentation` the event set is that row's set, not the ability's (`sequence.rs:205-206`, `presentation.rs:18-51`; CURRENT CIMMERIA IMPLEMENTATION) | T0, same pass |
| Projectile launch | `fire.rs:333-339` (`defer_target_part`), `projectile_travel.rs:30-92` | NPC casts only, and only with a row in `resources.npc_projectile_travel` for (ability, weapon component) | T0 |
| Damage application | `fire.rs:348-381` (`resolve_target_part` to `apply_damage_to_target`) | QR roll, damage, threat, then the cone fan-out. Runs at T0 with no row, or at impact | T0, or T0 + travel |
| Hit reaction send | `damage_apply/hit_sequence.rs` (`send_target_hit_sequences`, events 2002-2006) | server `onSequence` to the target, one per effect with an event-set row. Same call chain as the damage, so same pass as the damage. Order inside the pass, in `crates/cell-combat/src/cell/abilities/damage_apply/hit_wire.rs` `send_hit_results` (called at `damage_apply/mod.rs:403`): `onEffectResults` to the attacker's self and witnesses (`hit_wire.rs:66-75`), then a second `onEffectResults` for a player target (`:82-93`), then the hit `onSequence` (`:96-105`), then `onStatUpdate` (`:109-118`) (CURRENT CIMMERIA IMPLEMENTATION) | with the damage |
| Combat-log and health send | `crates/cell-combat/src/cell/abilities/damage_apply/hit_wire.rs:66-75, 82-93, 109-118` | `onEffectResults` (the combat-log line) and `onStatUpdate` (the health change), which the player reads as "damage". The client does not delay them with the projectile (`re/client-combat-timing.md` Q4 and H4; ORIGINAL CLIENT VERIFIED for the event emit, drain delay UNRESOLVED) | with the damage |
| Impact drain | `message_loop.rs:265` (`drain_due_hits`), `projectile_travel.rs:97-131` | pending hits whose `due` has passed run in due order; a dead or gone caster or target drops the hit | next 100 ms pass at or after `due` |
| Next cast | `cast_schedule.rs:33-72`, `NPC_CAST_FLOOR` 500 ms (`:20`) | `ai_retry_at` = max(earliest known-ability cooldown expiry, now + 0.5 s), woken by the 100 ms retry sweep | cooldown expiry, up to 100 ms late |

Effect delay: every effect row of these six abilities seeds `delay = 0` (effects 736, 646, 1717, 774, 264, 9171). The effect rows carry no per-effect wait.

Ability_End and damage order: `Ability_End` is sent before `fire_at_target` runs, so with no travel row the cast animation message precedes the damage and the hit reaction by program order, in the same pass. NM-A02 could not observe a hit row in 300 passes (its "H4 undetermined"), so the same-pass claim for damage is source-read, not measured.

## 3. Per-attack table

Seed columns from `abilities.sql` (710 line 5119, 584 line 1452, 1433 line 2047, 733 line 4797, 221 line 5078) and `abilities_straegis_titan.sql` line 9 (3501): cooldown, warmup, event set, effect id.

| Attack | Template | Cooldown | Warmup | Event set (ability's own) | Effect | Ability_End | Ability_End set played -> sequence / script (recorded Delays) | Travel row | Damage + hit reaction | Hit sequences 2002-2006 (from `hit_react_coverage_live_db_tests.rs`) |
|---|---|---|---|---|---|---|---|---|---|---|
| 710 | 34, 1380, 1381 | 2 s | 0 | 300 | 736 | at T0 | no override row; set 300 -> sequence 346 `KIS-SA_Melee_Source`; Delay #882 is a weapon KD float, value not recorded (`re/client-combat-timing.md` Q3; ORIGINAL CLIENT VERIFIED, static; what it gates is not mapped here) | none | at T0, same pass as Ability_End | 348..352 |
| 584 | 34, 1380, 1381 | 3 s | 0 | 3 | 646 | at T0 | set 1644 (override on 34, 1380, 1381) -> sequence 3154 `KIS-SA_Sing_Source` (the ability's own set 3 -> sequence 3 is not played by these templates); no Delay value recorded for this script in the files read | yes, weapon component `WP-Jaffa.WP_Staff_Plasma_4A`, 100 m/s (`npc_projectile_travel.sql`) | at T0 + distance / 100 s | 263, 309, 310, 311, 312 |
| 1433 | 76 | 2 s | 0 | 300 | 1717 | at T0 | set 1624 (override on 76) -> sequence 3134 `KIS-superAbilityGeneral`; 18 Delays #923-#940, mostly 0 or 0.01, #929 0.33, #930 0.25 (`re/client-combat-timing-2.md` § 3.2; ORIGINAL CLIENT VERIFIED, static; what they gate is not mapped here). The ability's own set 300 -> Melee_Source is not played | none | at T0 | 348..352 |
| 733 | 82 | 2 s | 0 | 300 | 774 | at T0 | no override row; set 300 -> sequence 346 `KIS-SA_Melee_Source`; Delay #882 as for 710 | none | at T0 | 348..352 |
| 3501 | 79 | 4 s | 0 | 1551 | 9171 | at T0 | set 1615 (override on 79, RECONSTRUCTED, NM-D13) -> sequence 3125 `KIS-SA_Beam_Source_Generic`; no Delay value recorded for this script in the files read (the ability's own set 1551 -> 3031 Effect_Source, Delays #868 3.0 and #870 2.0, is not played by template 79). Beam spawn: abilityDelay 0 + SpawnDelay 1.0 s after ActionEnd (§ 5) | none | at T0 | none: `no_hit_sequence:no_event_set` for all five events (§ 3 note) |
| 221 | 78 (and 4) | 2 s | 0 | 802 | 264 | at T0 | set 1632 (override on 78) -> sequence 3142 `KIS-SA_Effect_Source`; Delays #868 3.0, #870 2.0 (`re/client-combat-timing-2.md` § 3.2; ORIGINAL CLIENT VERIFIED, static; what they gate is not mapped here). The ability's own set 802 -> Beam_Source is not played | none | at T0 | 1867..1871 |

Rows that need a note:

- **584 travel.** One `INSERT` in the seed (a count of `^INSERT` lines is 1). The component on templates 34, 1380 and 1381 is RECONSTRUCTED (`npc_projectile_travel.sql` comment, NC-22 / D-NC3). 100 m/s is ORIGINAL CLIENT VERIFIED (static): `KD_WP-Jaffa` export 546, tracer `WFX-SerpentStaffTracer`, `KIS #3049` `FloatValue 10000.0` UU/s over 100 UU per metre ([staff-projectile.md](../re/staff-projectile.md) § 6). At 15 m the delay is 150 ms, so the damage lands in the pass at or after T0 + 150 ms; at 8 m, 80 ms, next pass. The Ashrak ribbon shares ability 584 and has no row: its damage lands at T0 (`npc_combat_timing.rs:53-57`, D-A16-1).
- **733 on template 82.** NM-A02 dropped 733 as a measured class: on lineup template 1455 (set 390) it never launched. Whether template 82 launches 733 under the AI was not measured here. UNRESOLVED (TEST ONLY / NOT TESTED LIVE).
- **3501.** The cast has no hit reaction on any result code, so a hit shows no target reaction from the server at all; whether the client plays a reaction by itself is not in the files read. UNRESOLVED. Cause: effect 9171 has no `event_set_id` (`effects_straegis_titan.sql`), so `plan_effect_sequences` plans nothing for 2002-2006 (`hit_sequence.rs:58-64`); template 79 plays set 1615 at Ability_End (override), and the missing piece is a hit set, not the Ability_End set. The RE doc `re/titan-restoration.md` row 7 says "No hit one-shot seeded"; the fix is a client patch (NM-K03; no Titan hit one-shot is seeded); a seed edit alone has nothing to play.

## 4. Next-cast cadence

CURRENT CIMMERIA IMPLEMENTATION: after a fired cast, `schedule_next_cast` sets the NPC's retry to the earliest cooldown expiry among its known abilities, floored at 500 ms (`cast_schedule.rs:15-27, 45`), checked every 100 ms. For a lone ability the gap between two launches is its cooldown (2, 3 or 4 s from § 3) plus up to one tick (100 ms), not the 2 s AI pass multiple NM-A02 recorded. An NPC with two abilities casts whichever expires first. EARLIEST LEGACY DATA: the 500 ms floor is the legacy launch-retry delay (`SGWMob.py:287`); NM-A07 recorded no original think interval.

## 5. Where the clip's strike moment is known

Answer: nowhere, for any of the six attacks. Label: UNRESOLVED for every row of § 3.

- No attack script times the impact off an animation notify. `animnotify` is absent from the name tables of five ability packages, and the NPC attack scripts read use Delay nodes and `ImpactTime` ([client-combat-timing-2.md](../re/client-combat-timing-2.md) § 3.2, § 3.3; [client-combat-timing.md](../re/client-combat-timing.md) Q2). ORIGINAL CLIENT VERIFIED (static); notifies inside the character packages' AnimSets were not searched (`not-searched-exhaustively`).
- The server sends `ImpactTime` as 0.0 (`use_ability/sequence.rs:74`), so for `KIS-SA_Sing_Source` the client computes its own tracer travel (distance / 10000 UU/s). This is the only impact time with a recorded value, and it matches the 584 travel row.
- The melee sound delay is a per-weapon KD float whose value was not recorded ([client-combat-timing.md](../re/client-combat-timing.md) Q3). The Titan beam spawns abilityDelay + 1.0 s after ActionEnd, with abilityDelay 0 and SpawnDelay 1.0 s ([titan-restoration.md](../re/titan-restoration.md) Field 7 timing, ORIGINAL CLIENT VERIFIED, static); the server applies 3501's damage at T0, so by this model the beam is first drawn about 1.0 s after the server damage (STRONGLY INFERRED; "ActionEnd" client timing not tested live). The ScavDog `abilityDelay` NVP feeds a Delay (same table); no strike offset is recorded for 1433.
- Clip length against cooldown: 221 `sBeamShoot` 2.433 s vs 2 s ([straegis-fighter-78.md](../npc/straegis-fighter-78.md):93, pairing RECONSTRUCTED); 3501 `DRAttack_FINAL` 4.333 s vs 4 s ([titan-restoration.md](../re/titan-restoration.md)). Both are existing RE, not re-read here. Both clips are longer than the cooldown, so the next Ability_End arrives while the previous clip still runs (what the client does is [client-combat-timing.md](../re/client-combat-timing.md) Q1 and Q5). Clip lengths for 710, 584, 1433, 733 are not recorded in the files read. The clip's strike moment stays UNRESOLVED.
- So no clip strike offset is stated for 710, 584, 1433, 733, 3501 or 221. The only gap that can be computed is server-side: Ability_End to damage = 0 ms for five attacks and distance / 100 s for 584.

## 6. Reading of addendum 4.3 against this model

Player-reported evidence (addendum 4.3, Jaffa 710 and 584 only; quoted, not independently seen): the animation, sound and damage "remain unsynchronized". For 1433, 733, 221 and 3501 no desync report exists; the same model is shown because addendum 10.1 requires it. What the server model supports as candidates, none as the cause:

- For 710, 1433, 733, 221 and 3501 the server sends the animation and applies damage in one pass. Candidates for a visible offset: (a) the zero server-side gap between Ability_End and damage against a later clip strike (UNRESOLVED, strike offset unknown), (b) client script Delay nodes (§ 3 table), (c) the unmeasured sound delay. None is established. STRONGLY INFERRED, TEST ONLY / NOT TESTED LIVE.
- For 584 the damage trails Ability_End by distance / 100 s (at most a few ticks at staff range), while the client's own tracer uses distance / 10000 UU/s, the same speed. A mismatch would come from the tracer start, not the speed. UNRESOLVED.
- 3501 has no hit-reaction row in the seeds (`hit_react_coverage_live_db_tests.rs:75`). No December 7 report covers a Titan ranged hit: addendum 4.12 reports the Titan "remained completely motionless", so 3501 may never have fired in the observed test. CURRENT CIMMERIA IMPLEMENTATION; nothing player-reported.
- Clip length against cooldown (§ 5): the next Ability_End can arrive while the previous clip still runs, for 221 and 3501. STRONGLY INFERRED, not tested live.

## Hand-off
| Finding id | Observation (quoted, § 4 row id) | Candidate cause | Label | Evidence (file:line, commit, test row) | Fix route: seed / server code / client patch / owner decision / none | Proposed packet |
|---|---|---|---|---|---|---|
| U18-F1 | Observation: addendum 4.3 (710, 584 only); other four attacks: addendum 10.1 requirement, no report | (a) the zero server-side gap between Ability_End and damage against a later clip strike (UNRESOLVED); (b) client script Delay nodes; (c) the unmeasured sound delay. None established | STRONGLY INFERRED, TEST ONLY / NOT TESTED LIVE | `fire.rs:172-239`, `abilities.sql` warmup 0 for all six | none until a strike offset is known | none |
| U18-F2 | same | Strike moment of the six clips is unknown, so no server delay can be chosen | UNRESOLVED | `client-combat-timing-2.md` § 3.3 (no AnimNotify; AnimSets not searched) | owner decision / client asset read of the AnimSets for the six bodies | architect re-spec at the gate |
| U18-F3 | same, ranged 584 | Damage trails Ability_End by distance / 100 s through a RECONSTRUCTED component row | CURRENT CIMMERIA IMPLEMENTATION | `projectile_travel.rs:56-62`, `npc_projectile_travel.sql` | none | none |
| U18-F4 | 3501 no target reaction | Effect 9171 has no `event_set_id`, so `plan_effect_sequences` plans nothing for 2002-2006 | CURRENT CIMMERIA IMPLEMENTATION | `hit_sequence.rs:58-64`, `effects_straegis_titan.sql` (9171), `hit_react_coverage_live_db_tests.rs:75`, `re/titan-restoration.md` row 7 | client patch (NM-K03; no Titan hit one-shot is seeded); a seed edit alone has nothing to play | NM-K03 (existing) |
| U18-F5 | cadence | NM-A02 cadence table predates NM-A15; per-attack cadence not re-measured | UNRESOLVED | `cast_schedule.rs:15-27`, `nm-a02-sync.md` Reading line | none (re-run `sync_by_attack_class`) | NM-U02 harness or a re-run |
| U18-F6 | 733 | Template 82 launch of 733 never measured | UNRESOLVED | `nm-a02-sync.md` "Deviations from the spec" | none | NM-U14 trace |