# NM-U18 worknote: Wave A execution model, damage against presentation timing

> Type: investigation worknote (docs only). Packet NM-U18, [work-packets-ad7.md](../work-packets-ad7.md) § 4.11. Source claim: Lomiada's addendum 7 § 4.3 "attack animation, sound and damage remain unsynchronized" and § 10.1, read as player-reported data. Nothing here was run live; no runtime code, seed or test changed. Every row is read from source at the commit this worktree branched from.

## 1. Scope and how to read this

Attacks covered: 710 (Staff Melee AA; templates 34, 1380, 1381), 584 (Staff Auto Attack; same templates), 1433 (Mob Strike; template 76), 733 (Fists Melee AA; template 82), 3501 (Titan Ranged Attack; template 79), 221 (Energy Shock; template 78). The cast-class cadence and message order are NM-A02's measurement and are cited, not re-derived: [nm-a02-sync.md](nm-a02-sync.md) ("Cooldown table", "Per-class message order"), measured by `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/sync_by_attack_class.rs` and `sync_cadence.rs`. Those tests are CURRENT CIMMERIA IMPLEMENTATION, TEST ONLY / NOT TESTED LIVE.

Caveat on the NM-A02 cadence table: its "Reading" line says each cooldown rounds up to the 2 s AI pass. That predates NM-A15; the test file header and `cast_schedule.rs` (below) say the next launch is now the cooldown expiry. The NM-A02 launch-pass numbers are therefore not today's cadence for any row; § 4 gives the source reading. Not re-measured (docs only).

Time base: the cell tick is 100 ms (`TICK_PERIOD`, `crates/cell/src/cell/service/tick_timing.rs`). One "pass" below is one tick. "Server time" is a send order and a tick, never a client play time (R8).

## 2. The server timeline of one NPC cast

All labels CURRENT CIMMERIA IMPLEMENTATION unless stated.

| Step | Where | What happens | Time |
|---|---|---|---|
| T0 launch decision | `npc_ai_tick` (every 20th pass, `message_loop.rs:249-251`) or `npc_ai_retry_sweep` (every pass, `message_loop.rs:262-263`) | the NPC picks the ability and calls `handle_use_ability` | tick-quantized to 100 ms |
| Cooldown start | `use_ability/handle.rs:497-508` | `start_ability_cooldown(ability, cooldown + warmup)`; a cooldown of 0 is replaced by 0.5 s (`handle.rs:500`). The timer message goes to the owner only (`handle.rs:605-612`), so an NPC sends nothing | at T0 |
| Warmup | `handle.rs:653-670`, `warmup/mod.rs` | only a warmup above 0 sends `Ability_Begin` and parks the cast. All six abilities seed `warmup = 0` (`db/resources/Abilities/Seed/abilities.sql`, columns `velocity 100, warmup 0`), so none parks and none sends `Ability_Begin` | none |
| Ability_End send | `use_ability/fire.rs:172-213` (`play_ability_sequence`, `AbilityPhase::End`) | `onSequence` to the NPC and its witnesses, `InstanceId` = the cast id | T0, same pass |
| Projectile launch | `fire.rs:333-339` (`defer_target_part`), `projectile_travel.rs:30-92` | NPC casts only, and only with a row in `resources.npc_projectile_travel` for (ability, weapon component) | T0 |
| Damage application | `fire.rs:348-381` (`resolve_target_part` to `apply_damage_to_target`) | QR roll, damage, threat, then the cone fan-out. Runs at T0 with no row, or at impact | T0, or T0 + travel |
| Hit reaction send | `damage_apply/hit_sequence.rs` (`send_target_hit_sequences`, events 2002-2006) | server `onSequence` to the target, one per effect with an event-set row. Same call chain as the damage, so same pass as the damage (STRONGLY INFERRED from the call chain; the order inside the pass was not read) | with the damage |
| Impact drain | `message_loop.rs:265` (`drain_due_hits`), `projectile_travel.rs:97-131` | pending hits whose `due` has passed run in due order; a dead or gone caster or target drops the hit | next 100 ms pass at or after `due` |
| Next cast | `cast_schedule.rs:33-72`, `NPC_CAST_FLOOR` 500 ms (`:20`) | `ai_retry_at` = max(earliest known-ability cooldown expiry, now + 0.5 s), woken by the 100 ms retry sweep | cooldown expiry, up to 100 ms late |

Effect delay: every effect row of these six abilities seeds `delay = 0` (effects 736, 646, 1717, 774, 264, 9171). The effect rows carry no per-effect wait.

Ability_End and damage order: `Ability_End` is sent before `fire_at_target` runs, so with no travel row the cast animation message precedes the damage and the hit reaction by program order, in the same pass. NM-A02 could not observe a hit row in 300 passes (its "H4 undetermined"), so the same-pass claim for damage is source-read, not measured.

## 3. Per-attack table

Seed columns from `abilities.sql` (710 line 5119, 584 line 1452, 1433 line 2047, 733 line 4797, 221 line 5078) and `abilities_straegis_titan.sql` line 9 (3501): cooldown, warmup, event set, effect id.

| Attack | Template | Cooldown | Warmup | Event set | Effect | Ability_End | Travel row | Damage + hit reaction | Hit sequences 2002-2006 (from `hit_react_coverage_live_db_tests.rs`) |
|---|---|---|---|---|---|---|---|---|---|
| 710 | 34, 1380, 1381 | 2 s | 0 | 300 | 736 | at T0 | none | at T0, same pass as Ability_End | 348..352 |
| 584 | 34, 1380, 1381 | 3 s | 0 | 3 | 646 | at T0 | yes, weapon component `WP-Jaffa.WP_Staff_Plasma_4A`, 100 m/s (`npc_projectile_travel.sql`) | at T0 + distance / 100 s | 263, 309, 310, 311, 312 |
| 1433 | 76 | 2 s | 0 | 300 | 1717 | at T0 | none | at T0 | 348..352 |
| 733 | 82 | 2 s | 0 | 300 | 774 | at T0 | none | at T0 | 348..352 |
| 3501 | 79 | 4 s | 0 | 1551 | 9171 | at T0 | none | at T0 | none: `no_hit_sequence:no_event_set` for all five events |
| 221 | 78 (and 4) | 2 s | 0 | 802 | 264 | at T0 | none | at T0 | 1867..1871 |

Rows that need a note:

- **584 travel.** One `INSERT` in the seed (a count of `^INSERT` lines is 1). The component on templates 34, 1380 and 1381 is RECONSTRUCTED (`npc_projectile_travel.sql` comment, NC-22 / D-NC3). 100 m/s is ORIGINAL CLIENT VERIFIED (static): `KD_WP-Jaffa` export 546, tracer `WFX-SerpentStaffTracer`, `KIS #3049` `FloatValue 10000.0` UU/s over 100 UU per metre ([staff-projectile.md](../re/staff-projectile.md) § 6). At 15 m the delay is 150 ms, so the damage lands in the pass at or after T0 + 150 ms; at 8 m, 80 ms, next pass. The Ashrak ribbon shares ability 584 and has no row: its damage lands at T0 (`npc_combat_timing.rs:53-57`, D-A16-1).
- **733 on template 82.** NM-A02 dropped 733 as a measured class: on lineup template 1455 (set 390) it never launched. Whether template 82 launches 733 under the AI was not measured here. UNRESOLVED (TEST ONLY / NOT TESTED LIVE).
- **3501.** The cast has no hit reaction on any result code, so a hit shows no target reaction from the server at all; whether the client plays a reaction by itself is not in the files read. UNRESOLVED.
- **Ability_End sequence ids.** The event-set to `Ability_End` sequence ids for sets 300, 3, 802 and 1551 were not read in this pass. UNRESOLVED (not read).

## 4. Next-cast cadence

CURRENT CIMMERIA IMPLEMENTATION: after a fired cast, `schedule_next_cast` sets the NPC's retry to the earliest cooldown expiry among its known abilities, floored at 500 ms (`cast_schedule.rs:15-27, 45`), checked every 100 ms. For a lone ability the gap between two launches is its cooldown (2, 3 or 4 s from § 3) plus up to one tick (100 ms), not the 2 s AI pass multiple NM-A02 recorded. An NPC with two abilities casts whichever expires first. EARLIEST LEGACY DATA: the 500 ms floor is the legacy launch-retry delay (`SGWMob.py:287`); NM-A07 recorded no original think interval.

## 5. Where the clip's strike moment is known

Answer: nowhere, for any of the six attacks. Label: UNRESOLVED for every row of § 3.

- No attack script times the impact off an animation notify. `animnotify` is absent from the name tables of five ability packages, and the NPC attack scripts read use Delay nodes and `ImpactTime` ([client-combat-timing-2.md](../re/client-combat-timing-2.md) § 3.2, § 3.3; [client-combat-timing.md](../re/client-combat-timing.md) Q2). ORIGINAL CLIENT VERIFIED (static); notifies inside the character packages' AnimSets were not searched (`not-searched-exhaustively`).
- The server sends `ImpactTime` as 0.0 (`use_ability/sequence.rs:74`), so for `KIS-SA_Sing_Source` the client computes its own tracer travel (distance / 10000 UU/s). This is the only impact time with a recorded value, and it matches the 584 travel row.
- The melee sound delay is a per-weapon KD float whose value was not recorded ([client-combat-timing.md](../re/client-combat-timing.md) Q3). The Titan beam spawns `abilityDelay + 1.0 s` after `ActionEnd` ([client-combat-timing.md](../re/client-combat-timing.md) Q2 table); the abilityDelay value for 3501 was not read here. The ScavDog `abilityDelay` NVP feeds a Delay (same table); no strike offset is recorded for 1433.
- So no clip strike offset is stated for 710, 584, 1433, 733, 3501 or 221. The only gap that can be computed is server-side: Ability_End to damage = 0 ms for five attacks and distance / 100 s for 584.

## 6. Reading of addendum 4.3 against this model

Player-reported evidence (quoted from the addendum, not independently seen): the animation, sound and damage "remain unsynchronized". What the server model supports as candidates, none as the cause:

- For 710, 1433, 733, 221 and 3501 the server sends the animation and applies damage in one pass, so any visible offset between the swing and the number is client-side presentation (script Delay nodes, clip length) or the unmeasured sound delay. STRONGLY INFERRED, not tested live.
- For 584 the damage trails Ability_End by distance / 100 s (at most a few ticks at staff range), while the client's own tracer uses distance / 10000 UU/s, the same speed. A mismatch would come from the tracer start, not the speed. UNRESOLVED.
- 3501 sends no hit reaction, so a "no reaction" report on the Titan ranged attack matches the seeds.

## Hand-off
| Finding id | Observation (quoted, § 4 row id) | Candidate cause | Label | Evidence (file:line, commit, test row) | Fix route: seed / server code / client patch / owner decision / none | Proposed packet |
|---|---|---|---|---|---|---|
| U18-F1 | "attack animation, sound and damage remain unsynchronized" (addendum 4.3, row 4.11) | Five of six attacks apply damage in the Ability_End pass; the offset a player sees is client-side or unmeasured | STRONGLY INFERRED, TEST ONLY / NOT TESTED LIVE | `fire.rs:172-239`, `abilities.sql` warmup 0 for all six | none until a strike offset is known | none |
| U18-F2 | same | Strike moment of the six clips is unknown, so no server delay can be chosen | UNRESOLVED | `client-combat-timing-2.md` § 3.3 (no AnimNotify; AnimSets not searched) | owner decision / client asset read of the AnimSets for the six bodies | architect re-spec at the gate |
| U18-F3 | same, ranged 584 | Damage trails Ability_End by distance / 100 s through a RECONSTRUCTED component row | CURRENT CIMMERIA IMPLEMENTATION | `projectile_travel.rs:56-62`, `npc_projectile_travel.sql` | none | none |
| U18-F4 | 3501 no target reaction | Seed gives event set 1551 no hit-sequence row for any result code | CURRENT CIMMERIA IMPLEMENTATION | `hit_react_coverage_live_db_tests.rs:75` | seed (only after F2 and a client check of a Titan hit clip) | architect re-spec at the gate |
| U18-F5 | cadence | NM-A02 cadence table predates NM-A15; per-attack cadence not re-measured | UNRESOLVED | `cast_schedule.rs:15-27`, `nm-a02-sync.md` Reading line | none (re-run `sync_by_attack_class`) | NM-U02 harness or a re-run |
| U18-F6 | 733 | Template 82 launch of 733 never measured | UNRESOLVED | `nm-a02-sync.md` "Deviations from the spec" | none | NM-U14 trace |