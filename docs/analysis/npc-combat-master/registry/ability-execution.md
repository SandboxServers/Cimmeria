# NPC ability execution model and timing source (NM-A29)

Status: EARLIEST LEGACY DATA for the client-side types (not verified against client sequences); CURRENT CIMMERIA IMPLEMENTATION for the timing source and the seeded data. Scope: the 17 distinct abilities held by the ability sets of the Debug Area lineup templates (`audit/*-lineup.md`, 82 headings mapping to 18 ability sets). Floor table: 0 of 17 ids (0%) fall back to the minimum-interval floor on their own cooldown, so the floor does not dominate the lineup scope; the floor is a per-NPC bound that can bind in six multi-ability sets (see Floor table). NM-G05 is not triggered by the seeded cooldowns; the multi-ability case is open. The ids outside the lineup scope are listed at the end as NM-A30 input.

Searches (tree, status):
- `db/resources/Abilities/Seed` (`abilities.sql`, `abilities_straegis_titan.sql`, `abilities_npc_v2_beacon.sql`, `npc_projectile_travel.sql`, `ability_set_abilities.sql`): read; all 17 rows found; the ids outside scope confirmed. CURRENT CIMMERIA IMPLEMENTATION.
- `db/resources/Entities/Seed/entity_templates_debug_area_lineup.sql`: read (template ids, ability sets, ribbon templates 1535, 1536, 1545). CURRENT CIMMERIA IMPLEMENTATION.
- `crates/cell-combat/src/cell/service/npc_ai/cast_schedule.rs`, `use_ability/fire.rs`, `use_ability/projectile_travel.rs`, `cast_trace.rs` (module doc): read. CURRENT CIMMERIA IMPLEMENTATION.
- `docs/analysis/npc-combat-master/registry/ability-evidence.md` (lines 105-131, 249), `docs/analysis/npc-combat-master/re/ashrak-weapon.md` (lines 102-114, 285), `docs/analysis/npc-combat-master/re/beacon-circles.md` (lines 11, 14), `docs/reverse-engineering/findings/straegis-titan-vfx-and-tasker.md` (lines 11, 31-33, 83, 89, 97, 217): read; evidence classes carried from those files.
- `docs/analysis/npc-combat-master/evidence/lomiada-addendum-2026-12-01.txt` lines 815-849 (her 23 phases): read.
- Client sequences, Kismet, effect data: UNRESOLVED: not searched.

## Timing source (merged A4, PR #2135)

- `crates/cell-combat/src/cell/service/npc_ai/cast_schedule.rs:20` defines `NPC_CAST_FLOOR` = 500 ms (`Duration::from_millis(500)`), CURRENT CIMMERIA IMPLEMENTATION.
- `cast_schedule.rs:24` `next_cast_at(expiries, now, floor)` returns the earliest cooldown expiry, not earlier than `now + floor`. The floor is a lower bound on the next cast.
- `cast_schedule.rs:33` `schedule_next_cast(space_mgr, npc_id, now)` feeds the expiries into `next_cast_at` with `NPC_CAST_FLOOR` (call at `:45`).
- `cast_trace.rs` is log-only; it is not a timing source.
- Projectile travel applies only through `db/resources/Abilities/Seed/npc_projectile_travel.sql` (one row: ability 584, `WP-Jaffa.WP_Staff_Plasma_4A`, 100 m/s). Deferral is in `use_ability/projectile_travel.rs` and `fire.rs:333-334`. Evidence class: CURRENT CIMMERIA IMPLEMENTATION.
- Seeded cooldowns, re-read from `abilities.sql`, `abilities_straegis_titan.sql` and `abilities_npc_v2_beacon.sql`: 1.5 s (559, 579, 1186, 1209, 1216), 2 s (221, 595, 710, 733, 1433), 3 s (584, 983, 3500, 3510), 4 s (3501), 8 s (3503), 20 s (3502). CURRENT CIMMERIA IMPLEMENTATION.

## Per-ability rows

Columns: id; name; her type (client-side claim); evidence for the type; timing source (A4); cooldown (s); pipeline phases (her 23, numbered as in `evidence/lomiada-addendum-2026-12-01.txt` lines 815-849); evidence class.

Phase sets are inferred from her type and the seed `is_ranged` flag, not read from client sequences, so they are not client-verified. Groups: H = 1-3, 5-10, 14-23 (melee contact and hitscan; 4 absent because warmup is 0; 11-13 absent). P = 1-3, 5-12, 14-23 (projectile). B = 1-3, 5-10, 13-23 (beam; 11-12 absent).

Seed type for all 17: ABILITY_TYPE_DD, TCM_Single, warmup 0 (CURRENT CIMMERIA IMPLEMENTATION, seed rows). The seed type does not separate melee from ranged; the discriminators used are the seed `is_ranged` flag, the seed description and the `ability-evidence.md` row.

| id | name | her type | evidence for type | timing source (A4) | cooldown (s) | phases | evidence class |
|---|---|---|---|---|---|---|---|
| 221 | Energy Shock | ranged hitscan (beam vs hitscan UNRESOLVED) | seed `is_ranged=true` (`abilities.sql`); `registry/ability-evidence.md:105` | cooldown expiry via `next_cast_at` (`cast_schedule.rs:24`) | 2 | 1-3, 5-10, 14-23 (H) | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 559 | Automatic Weapon Auto Attack | ranged hitscan (beam vs hitscan UNRESOLVED) | seed `is_ranged=true`, description "Ranged Single Target Attack" (`abilities.sql`); `ability-evidence.md:106` | cooldown expiry (`cast_schedule.rs:24`) | 1.5 | 1-3, 5-10, 14-23 (H) | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 579 | Pistol Auto Attack | ranged hitscan (beam vs hitscan UNRESOLVED) | seed `is_ranged=true`, description "Ranged Single Target Attack" (`abilities.sql`); `ability-evidence.md:107` | cooldown expiry (`cast_schedule.rs:24`) | 1.5 | 1-3, 5-10, 14-23 (H) | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 584 (Jaffa staff, WP-Jaffa.WP_Staff_Plasma_4A) | Staff Auto Attack | projectile | seed `is_ranged=true`, description "Ranged Single Target Attack" (`abilities.sql`); projectile travel row in `npc_projectile_travel.sql` (100 m/s); `ability-evidence.md:108` | cooldown expiry plus projectile deferral (`use_ability/projectile_travel.rs`, `fire.rs:333-334`) | 3 | 1-3, 5-12, 14-23 (P) | CURRENT CIMMERIA IMPLEMENTATION (type and travel); client evidence UNRESOLVED |
| 584 (Ashrak ribbon, WP-Goauld.WP_Ribbon_Elec_1A; templates 1535, 1536, 1545) | Staff Auto Attack (same id) | beam | `re/ashrak-weapon.md:114` ("`singBeam`, a beam, not a projectile"), `:285`; `npc_projectile_travel.sql` header (no row) | cooldown expiry only (`cast_schedule.rs:24`); the cast lands at once, no travel row; impact delay UNRESOLVED | 3 | 1-3, 5-10, 13-23 (B); impact delay UNRESOLVED | ORIGINAL CLIENT VERIFIED (assets, `ashrak-weapon.md:285`) for the beam key; CURRENT CIMMERIA IMPLEMENTATION for the timing |
| 595 | Automatic Weapon Melee AA | melee contact | seed `is_ranged=false`, description "Melee Attack: Auto Attack" (`abilities.sql`); `ability-evidence.md:109` | cooldown expiry (`cast_schedule.rs:24`) | 2 | 1-3, 5-10, 14-23 (H) | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 710 | Staff Melee AA | melee contact | seed `is_ranged=false`, description "Melee Attack: Auto Attack" (`abilities.sql`); `ability-evidence.md:110` | cooldown expiry (`cast_schedule.rs:24`) | 2 | 1-3, 5-10, 14-23 (H) | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 733 | Fists Melee AA | melee contact | seed `is_ranged=false`, description "Melee Attack: Auto Attack" (`abilities.sql`); `ability-evidence.md:113` | cooldown expiry (`cast_schedule.rs:24`) | 2 | 1-3, 5-10, 14-23 (H) | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 983 | Bite | melee contact | seed `is_ranged=false`, description "Melee Attack" (`abilities.sql`); `ability-evidence.md:114` | cooldown expiry (`cast_schedule.rs:24`) | 3 | 1-3, 5-10, 14-23 (H) | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 1186 | Drone Strike | melee contact | seed `is_ranged=false`, description "Melee Attack" (`abilities.sql`); `ability-evidence.md:116` | cooldown expiry (`cast_schedule.rs:24`) | 1.5 | 1-3, 5-10, 14-23 (H) | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 1209 | Drone Melee AA | melee contact | seed `is_ranged=false`, description "Melee Attack: Auto Attack" (`abilities.sql`); `ability-evidence.md:117` | cooldown expiry (`cast_schedule.rs:24`) | 1.5 | 1-3, 5-10, 14-23 (H) | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 1216 | Drone Ranged AA | ranged hitscan (beam vs hitscan UNRESOLVED) | seed `is_ranged=true`, description "Ranged Attack: Auto Attack" (`abilities.sql`); `ability-evidence.md:118` | cooldown expiry (`cast_schedule.rs:24`) | 1.5 | 1-3, 5-10, 14-23 (H) | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 1433 | Mob Strike | melee contact | seed `is_ranged=false`, description "Melee Attack" (`abilities.sql`); `ability-evidence.md:119` | cooldown expiry (`cast_schedule.rs:24`) | 2 | 1-3, 5-10, 14-23 (H) | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 3500 | Titan Melee | melee contact | seed `is_ranged=false`, description "Melee Attack -300F -30H" (`abilities_straegis_titan.sql:7`); `ability-evidence.md:127` | cooldown expiry (`cast_schedule.rs:24`) | 3 | 1-3, 5-10, 14-23 (H) | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 3501 | Titan Ranged Attack | beam | seed `is_ranged=true`, description "Ranged Attack -250F -25H" (`abilities_straegis_titan.sql:9`); `straegis-titan-vfx-and-tasker.md:11,97` (`RangedAttack` is the only system with a `beamtarget` parameter); `ability-evidence.md:128` | cooldown expiry (`cast_schedule.rs:24`) | 4 | 1-3, 5-10, 13-23 (B) | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 3502 | Create Tasker | ground-targeted (marker under the target) | seed description "Marks a tasker point under the target" (`abilities_straegis_titan.sql:11`); `straegis-titan-vfx-and-tasker.md:31-33,83` (sequence `CreateTasker`; one-shot particle timeline about 4.6 s); `ability-evidence.md:129` | cooldown expiry (`cast_schedule.rs:24`) | 20 | 1-3, 5-10, 14-23 (H) | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 3503 | Detonate Tasker | delayed impact | seed description "Detonates the tasker point" (`abilities_straegis_titan.sql:13`); `straegis-titan-vfx-and-tasker.md:31-33,89` (sequence `DentonateTasker_FINAL`; one-shot about 3.3 s); `:217` reads the assets as a forward beam, so the type is contested | cooldown expiry (`cast_schedule.rs:24`) | 8 | 1-3, 5-10, 14-23 (H); impact delayed | STRONGLY INFERRED (type), CURRENT CIMMERIA IMPLEMENTATION (timing) |
| 3510 | Straegis Beacon Pulse | UNRESOLVED (no attack sequence; effect on `Ability_End`) | seed description "Beacon relay discharge" (`abilities_npc_v2_beacon.sql:7`); `registry/ability-evidence.md:249`; `re/beacon-circles.md:11` | cooldown expiry (`cast_schedule.rs:24`) | 3 | no phase set (no attack sequence to map; effect on `Ability_End`) | ORIGINAL CLIENT VERIFIED (no attack sequence), type UNRESOLVED |

Type counts (18 rows for 17 ids; 584 has two rows): melee contact 8 (595, 710, 733, 983, 1186, 1209, 1433, 3500); ranged hitscan 4 (221, 559, 579, 1216); beam 2 (3501; 584 ribbon); projectile 1 (584 Jaffa); ground-targeted 1 (3502); delayed impact 1 (3503); UNRESOLVED 1 (3510). No `scripted` row remains.

## Floor table

No row falls back to `NPC_CAST_FLOOR` on its own cooldown: the shortest seeded cooldown is 1.5 s against the 500 ms floor (0 of 17 ids; 0 of 18 rows). The floor is a per-NPC lower bound: `schedule_next_cast` (`cast_schedule.rs:33-47`) takes the earliest unexpired cooldown over all abilities the NPC knows, then `max(earliest, now + 500 ms)`. It binds only when the NPC's other known ability has under 500 ms left when a cast fires. That can happen in ability sets 4 (584+710), 360 (3500-3503), 366 (559+595), 374 (1209+1216), 375 (1186+1216) and 384 (1216+1433); it cannot happen in the single-ability sets (1, 2, 3, 6, 373, 380, 381, 382, 383, 385, 386, 390). Missing evidence: whether the multi-ability sets hit that case in play (no cast trace read; NOT TESTED LIVE). The client-side types and the phase sets remain missing for every row.

## Remaining ids (NM-A30 input)

The lineup scope has no remaining ids (17 distinct abilities, fewer than the 60-row cap). NPC-set ability ids outside the lineup scope, with their ability set (`db/resources/Abilities/Seed/ability_set_abilities.sql`):

711 (set 5), 712 (set 5), 1156 (set 350), 1652 (set 351), 1653 (set 353), 1654 (set 352), 3326 (set 353), 3327 (set 353), 3328 (set 353), 3329 (set 353).

711 and 712 are in ability set 5; set 5 is not among the lineup templates' sets. CURRENT CIMMERIA IMPLEMENTATION.
