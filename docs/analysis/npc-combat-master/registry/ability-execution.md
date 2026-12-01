# NPC ability execution model and timing source (NM-A29)

Status: EARLIEST LEGACY DATA for the client-side types (not verified against client sequences this session); CURRENT CIMMERIA IMPLEMENTATION for the timing source and the seeded types. Scope: the 17 distinct abilities held by the ability sets of the Debug Area lineup templates (`audit/*-lineup.md`, 82 headings mapping to 19 ability sets). Floor table: 0 of 17 rows (0%) fall back to the minimum-interval floor, so the floor does not dominate the lineup scope; NM-G05 is not triggered by this evidence. The ids outside the lineup scope are listed at the end as NM-A30 input.

Read this session: the A4 timing code and the seed rows named below. Not read this session: client sequences, Kismet, effect data, the 23-phase pipeline list, and the ability names. Where a column says UNRESOLVED, the packet did not establish it.

## Timing source (merged A4, PR #2135)

- `crates/cell-combat/src/cell/service/npc_ai/cast_schedule.rs:20` defines `NPC_CAST_FLOOR` = 500 ms (`Duration::from_millis(500)`), CURRENT CIMMERIA IMPLEMENTATION.
- `cast_schedule.rs:24` `next_cast_at(expiries, now, floor)` returns the earliest cooldown expiry, not earlier than `now + floor`. The floor is a lower bound on the next cast.
- `cast_schedule.rs:33` `schedule_next_cast(space_mgr, npc_id, now)` feeds the expiries into `next_cast_at` with `NPC_CAST_FLOOR` (call at `:45`).
- `cast_trace.rs` is log-only; it is not a timing source.
- Projectile travel applies only through `db/resources/Abilities/Seed/npc_projectile_travel.sql` (one row: ability 584, `WP-Jaffa.WP_Staff_Plasma_4A`, 100 m/s). Deferral is in `use_ability/projectile_travel.rs` and `fire.rs:333-334`. Evidence class: CURRENT CIMMERIA IMPLEMENTATION.
- Seeded cooldowns for the 17 abilities are 1.5 to 20 s (CURRENT CIMMERIA IMPLEMENTATION, seed data as reported by the previous session). Because every cooldown exceeds the 500 ms floor, the floor never binds.

## Per-ability rows

Columns: id; name; her type (client-side claim); evidence for the type; timing source; pipeline phases (her 23); evidence class. Name is UNRESOLVED (not read this session). Pipeline phases are UNRESOLVED for every row (the 23-phase list was not read this session).

Seed type for all 17: ABILITY_TYPE_DD, TCM_Single, warmup 0 (CURRENT CIMMERIA IMPLEMENTATION, seed rows).

| id | name | her type | evidence for type | timing source (A4) | phases | evidence class |
|---|---|---|---|---|---|---|
| 221 | UNRESOLVED | ranged hitscan (beam vs hitscan UNRESOLVED) | seed type DD/TCM_Single only; no client sequence read | cooldown expiry via `next_cast_at` (`cast_schedule.rs:24`) | UNRESOLVED | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 559 | UNRESOLVED | ranged hitscan (beam vs hitscan UNRESOLVED) | as 221 | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 579 | UNRESOLVED | ranged hitscan (beam vs hitscan UNRESOLVED) | as 221 | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 584 | UNRESOLVED | projectile | projectile travel row in `npc_projectile_travel.sql` (100 m/s, WP-Jaffa.WP_Staff_Plasma_4A) | cooldown expiry plus projectile deferral (`use_ability/projectile_travel.rs`, `fire.rs:333-334`) | UNRESOLVED | CURRENT CIMMERIA IMPLEMENTATION (type and travel); client evidence UNRESOLVED |
| 595 | UNRESOLVED | melee contact | seed type only | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 710 | UNRESOLVED | melee contact | seed type only | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 733 | UNRESOLVED | melee contact | seed type only | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 983 | UNRESOLVED | melee contact | seed type only | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 1186 | UNRESOLVED | melee contact | seed type only | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 1209 | UNRESOLVED | melee contact | seed type only | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 1216 | UNRESOLVED | ranged hitscan (beam vs hitscan UNRESOLVED) | seed type only | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 1433 | UNRESOLVED | melee contact | seed type only | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 3500 | UNRESOLVED | melee contact | seed type only | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 3501 | UNRESOLVED | ranged hitscan (beam vs hitscan UNRESOLVED) | seed type only | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 3502 | UNRESOLVED | scripted | scripted classification; script not read this session | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | RECONSTRUCTED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 3503 | UNRESOLVED | scripted | as 3502 | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | RECONSTRUCTED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 3510 | UNRESOLVED | scripted | as 3502 | cooldown expiry (`cast_schedule.rs:24`) | UNRESOLVED | RECONSTRUCTED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |

Type counts: melee contact 8 (595, 710, 733, 983, 1186, 1209, 1433, 3500); ranged hitscan 5 (221, 559, 579, 1216, 3501); projectile 1 (584); scripted 3 (3502, 3503, 3510). Beam vs hitscan for the five hitscan rows is UNRESOLVED.

## Floor table

Abilities whose schedule falls back to `NPC_CAST_FLOOR`: none (0 of 17). Every row takes its schedule from a cooldown expiry, and every seeded cooldown (1.5 to 20 s) is above the 500 ms floor. Missing evidence that would change this: none for the timing source; the client-side types and the 23-phase mapping remain missing for all 17 rows.

## Remaining ids (NM-A30 input)

The lineup scope has no remaining ids (17 distinct abilities, fewer than the 60-row cap). NPC-set ability ids outside the lineup scope, for NM-A30:

711, 712, 1156, 1652, 1653, 1654, 3326, 3327, 3328, 3329.

The ability set holding 711 and 712 is not identified in this file.
