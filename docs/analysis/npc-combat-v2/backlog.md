# NPC combat V2: backlog classification (NR-01)

NR-01 backlog. Scope: every `INSERT INTO entity_templates` row in `db/resources/Entities/Seed/entity_templates*.sql` with a NULL `ability_set_id` and at least one `INSERT INTO spawnlist` row in `db/resources/Worlds/Seed/spawnlist*.sql`. Method: [placeholder-inventory.md](../npc-combat-reference/placeholder-inventory.md) § Method, run with `python -I` at worktree HEAD.

Ledger: [README.md](README.md). Packet: [work-packets.md](work-packets.md) § NR-01.

## Files

- [backlog-humans.md](backlog-humans.md): Human bodies.
- [backlog-jaffa.md](backlog-jaffa.md): Jaffa and Goa'uld bodies.
- [backlog-other.md](backlog-other.md): mechanical, creature and other bodies.

## Evidence and rules

- Row facts (template, file:line, body, components, faction, tags, worlds, spawns) are CURRENT CIMMERIA IMPLEMENTATION, read from the seeds at the cited line.
- Batch ids (B3, B4a, B4b, B5, B8) follow the README id lists; B1, B2, B6 and B7 follow the family rules below, and B8 takes the rest by rule 9. These rules are STRONGLY INFERRED from the seed columns, not client evidence.
- Rule order: (1) tag `interactive`, `vendor` or `trainer`, or class `spawnable`: out of scope; (2) README id list; (3) mechanical body (`MOB_*` with Drone or Walker): B3; (4) `WP-Human.WP_<firearm>` on a Human body (the `HUMAN_FIREARM_PREFIXES` whitelist): B1; (5) Jaffa with a Staff or Zat component: B2; (6) Goa'uld body: B6; (7) faction 1 with no `WP-*` component: out of scope (friendly); (8) Human or Jaffa: B7; (9) the rest: B8.
- Today's C1 verdict: `placeholder` when the body is Human and a component matches the firearm whitelist, else `unresolved` (C1; `combat_profile/mod.rs` `HUMAN_FIREARM_PREFIXES`).
- Lineup twin: another template with the same name_id, or a lineup template whose name holds `#<id>` of this template.

## Counts per batch

| Batch | Templates (NULL set, spawned) |
|---|---|
| B1 | 18 |
| B2 | 11 |
| B3 | 7 |
| B4a | 2 |
| B4b | 9 |
| B5 | 4 |
| B6 | 29 |
| B7 | 62 |
| B8 | 20 |
| out of scope | 303 |
| **Total** | **465** |

## Reconciliation with the lab (w4-lab-results.md § NC-44)

The lab logged 21 `combat_profile_placeholder` rows and 266 `combat_profile_unresolved` rows (287 in all).

| Measure | Seeds (this packet) | Lab | Difference |
|---|---|---|---|
| Placeholder (firearm whitelist, NULL set, spawned) | 30 | 21 | 9 |
| Unresolved (NULL set, spawned) | 435 | 266 | 169 |

- Of the 435 unresolved rows, 157 are in `entity_templates_debug_area_lineup.sql` (lineup rows), which leaves 278 against the lab's 266 (residual 12). Of the 30 placeholder rows, 10 are lineup rows, which leaves 20 against the lab's 21 (residual -1). The lab logs once per template and only in worlds it loads; the seeds cannot show which worlds those were, so the residuals are UNRESOLVED.
- Of the 30 placeholder rows, 12 carry the `interactive` and `vendor` tags (out of scope). They keep 592 when spawned under C1, so they are a finding, not a batch row.
- The README (31 whitelist, 21 spawned) predates this seed count; the seeds now give 30 spawned whitelist rows. The lab's 21 is the logged figure.

## Findings

- README id lists not spawned on main (NULL set): 69 (B3). Template 69 (Malfunctioning Drone) has no spawnlist row on main; NR-03 adds its Z14 pen. It is kept in B3 by its id.
- Out of scope but placeholder: 12 interactive and vendor rows on the firearm whitelist keep 592 under C1 when spawned. Their batch is out of scope, so this is a finding for the owner.
- Batch B7 (62 rows) holds the unarmed or non-firearm Human and Jaffa hostiles. Its attack source is 733 Fists per D-NR6, and NR-07 settles the Jaffa fists animation.
- B8 holds the README's Unas 105-110 and 132-137 and Android 1562, plus 7 other-family rows (22, 36, 72, 79, 147, 173, 412). The lineup Unas twins 1476-1481 and 1517-1522 are not on the README list and stay out of scope.
- Friendly by faction 1 and no weapon is treated as out of scope. Faction 1 Jaffa with a staff stay in B2 (D-NC3 keeps their faction 1).

## Jaffa and Goa'uld weapon components (NR-10 input)

| Component | Class | Templates (spawned, NULL set) |
|---|---|---|
| `WP-Goauld.WP_Ribbon_Elec_1A` | Ribbon | 1535, 1536, 1545, 1404 |
| `WP-Jaffa.WP_Staff_Plasma_4A` | Staff | 35, 34, 1453, 1488, 1489, 1490, 1491, 1492, 1494, 1406, 63861 |

No zat component exists in `db/resources/Entities/Seed/entity_templates*.sql`. Zat abilities 1414 and 1415 (README B2) have no template that carries a zat, so NR-10 and NR-21 take the zat from the item seeds or leave it.

## After (NR-35: the V2 recount)

Measured at the integration head `494424c96` by `live_db_v2_backlog_matches_the_ledger` (cell crate, `roster/backlog.rs`), with `PLACEHOLDER_POLICY` and `load_spawn_templates`.

| Measure | Count |
|---|---|
| Templates resolved | 569 |
| `LegacyPlaceholder` (592, D-NR5) | 0 |
| `Unresolved` | 349 |

Breakdown of the 349 `Unresolved` rows:

- Hold fire (batch-spec § 4, the 53 NR-34 pins in `roster/hold_fire.rs`): 53. All 53 are in the seed and all resolve `Unresolved`.
- Other: 296. These are the rows no V2 batch arms (out of scope, or not armed). The split by batch is not measured here (UNRESOLVED).

`V2_UNRESOLVED_AFTER` is 349. A batch row put back to NULL raises it and fails the test.

NM-D27a (D-NM40) moved the count from 347 to 349. Templates 77 (Straegis Beacon) and 1568 (its lineup twin) lost set 386 and now resolve `Unresolved`; no other seed row changed. The Beacon is meant not to attack, so the rise is expected. The test prints the total as 571 templates; the 569 above is the figure from the earlier head and was not re-measured.

Findings:

- NR-15's printed count (`placeholder_retired`) runs the same resolver over the same seed, so it prints the same Unresolved count as this table (349 after NM-D27a). It was not re-run separately; there is no difference to explain.
- The hold-fire table (NR-34) has 53 rows, all `Unresolved`, so it matches the 53 hold-fire part of the 349.
- The lineup reverse guard `debug_area_lineup_live_db_null_sets_mirror_the_source` (cell-catalog, NR-35) allows only `HOLD_FIRE_PINS` (1415, 1537, 1557, 1558, 1562). 1568 is not on the list; it is NULL because its source 77 is NULL since NM-D27a, and the guard flags only a NULL lineup row whose source has a set. Both guards are TEST ONLY / NOT TESTED LIVE: they read the seeded DB, not a lab session.
