# NPC combat V2: work packets, waves 2-3

Ledger: [README.md](README.md). Rules R1-R12 and the contract C1-C6 are in [work-packets.md](work-packets.md). The rows and ids below come from [batch-spec.md](batch-spec.md) (the NR-10 gate, Done 2026-11-28). Each packet repeats the values it needs, so a packet agent reads only the shared block below and its own section. Waves 4-6 are in [work-packets-w4-w6.md](work-packets-w4-w6.md).

## Integration (D-NR12)

- V2 ships inside **one combined PR** with V1.1, from the integration branch `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`; D-NR12 amended 2026-11-28). Every packet branches from the integration head: `ops` cuts the branch at the head SHA ("branch at SHA"), because `mk-worktree.ps1` alone cuts from `origin/main`. "In" below means merged into the integration branch.
- `ops` merges each packet branch into it with `merge-noff.ps1` after the packet's review returns `ship`, then retires the packet worktree with `rm-worktree.ps1`.
- The wave review runs on the integration tree, and its fix notes go to one fresh packet-coder there.
- Cross-campaign order: **NR-03 merges before V1.1 NX-17** (both edit `docs/content/debug-area.md`), and **NR-11 merges before V1.1 NX-13** (batch-spec S1).

---

## Rules every wave 2-4 packet carries

- **R1** Work only in your worktree. Start every shell call with `Set-Location <worktree>;`. Use PowerShell, never Bash. **Host: windows.**
- **R2** Every compiling cargo call goes through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo <cmd> -p <crate>`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`, which rebuilds the worktree DB from the seeds. Never call `cargo` directly. Read the lane's summary and failures file; never rerun a check just to see its output.
- **R3** Edit only the files and rows your packet names. No `git stash`, no `git worktree prune`, no push. Commit once, locally, with the subject given and the attribution lines from your brief.
- **R4** Game data lives in seeds under `db/resources/` only, never in `db/scripts` migrations or one-off UPDATEs. Keep each INSERT on one line, in the file's column order. To change a template, edit `ability_set_id` in its INSERT row in place and no other column. Use only the ids your packet names.
- **R5** Files have a soft cap of 500 lines and a hard cap of 700. If a file would pass 500, split it along a natural seam and say so in the report.
- **R6** Files under `docs/` are CRLF. After writing one, normalise it: `$p='<absolute path>'; $nl=[string][char]13+[char]10; $t=[IO.File]::ReadAllText($p) -replace '\r?\n',$nl; [IO.File]::WriteAllText($p,$t)`. Always use absolute paths with `[IO.File]`. Never hand-edit a `<!-- gen:NAME -->` block.
- **R7** A behaviour change needs a test that fails when the change is reverted. Live-DB tests are gated with `require_db_or_skip!` and have `live_db` in the fn or module name. Sentinel template ids are `0x7000_0340` and up (one block per packet, given below); test NPC ids are `340_000` and up.
- **R8** A log line that carries an id carries its name next to it. No IPs, credentials or account names anywhere.
- **R10** You get 5 reruns of any one lane check. After that, stop and return `blocked`, with a worknote in your report.
- **R11** Label every new fact with an evidence class. Never present RECONSTRUCTED or STRONGLY INFERRED as original.
- **Pinned rows.** If an existing test pins a row you edit (to NULL, to no abilities, or to 592), update only that assertion to the new set and name the test in Findings. Change nothing else in it.
- **C5 comment.** Put one line directly above each edited seed row, after any `-- source N` comment already there, and change nothing else near it. Each packet gives its comment text.
- **Finding a row.** Line numbers are hints from integration head 61b6aa273; earlier C5 comments push rows down. Find each row by `VALUES (<id>,`. Files without a folder are in `db/resources/Entities/Seed/`; `lineup` is `entity_templates_debug_area_lineup.sql`.
- **Registry.** Fill only your own family or creature table in `docs/analysis/npc-combat-v2/evidence-registry.md` (C6 fields: templates, ability set and abilities, effect, event set, runtime test), then run R6.
- **Report and return.** Report at `<worktree>\.claude\reports\npc-combat-v2\<packet>-coder.md` with sections Summary, Files, Tests (each test and why it fails on revert), Lane (each check's `status=` line) and Findings. Return one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`. Load the `seed-change` skill before editing a seed.

### Test shapes (C4)

Tests live in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/<file>.rs`. NR-03 made each file a one-line stub; replace the stub with a `//!` doc naming the packet, and edit no other roster file.

- **Set test (no DB).** `super::assert_set_for_templates(&[(template_id, set_id), ...])` from `roster/mod.rs` reads every `entity_templates*.sql` seed and asserts each pair. Name it `<file>_templates_carry_their_set`.
- **Fight test (live DB)**, the shape of `reference/scavdog.rs` `live_db_reference_scavdog_bites_in_reach_only`, inside `mod live_db`:

```rust
use super::super::super::live_db::{fight_space, pass, set_pools, spawn};
use super::super::super::PLAYER;
use crate::cell::spawner::load_spawn_templates;
use crate::test_support::require_db_or_skip;
// let pool = require_db_or_skip!();
// let templates = load_spawn_templates(&pool).await.expect("templates load");
// let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
// set_pools(&mut mgr, PLAYER, 1000, 1000); mgr.connect_entity(PLAYER);
// spawn(&mut mgr, &templates, NPC, TEMPLATE, x, 0.0); let _ = mgr.compute_aoi_changes();
// let (tx, mut rx) = tokio::sync::mpsc::channel(65_536);
// for _ in 0..4 { pass(&mut mgr, &[NPC], &tx, &mut rx).await; }
```

  Assert: `known_ability_ids()` (sorted) equals the set's abilities and has no 592; the player's `HEALTH` or `FOCUS` (`cimmeria_entity::stats`) is below 1000. Place the NPC at 2 m for a melee-only set and at 8 m for a set with a ranged ability (every reused ability has `max_range` 0, so the server default reach applies).
- **Probe (friendly world templates).** A faction-1, 3 or 9 template never attacks a player (batch-spec S3). Clone the hostile template 4 (the PRU, faction 10) under your sentinel id with the source's look and abilities, insert it into the loaded map, then `spawn` it:

```rust
let mut templates = load_spawn_templates(&pool).await.expect("templates load");
let src = templates[&SOURCE].clone();
let mut probe = templates[&4].clone();
probe.template_id = SENTINEL;
probe.template_name = format!("NR_PROBE_{SENTINEL:x}");
(probe.body_set, probe.components, probe.ability_ids) = (src.body_set, src.components, src.ability_ids);
templates.insert(SENTINEL, probe);
```

### Standard lane

1. `pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-cell`
2. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`
3. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell roster`
4. `pwsh tools/build-lane/live-db-test.ps1 roster`
5. `pwsh tools/build-lane/live-db-test.ps1 debug_area_lineup` (every packet that edits a lineup row)

---

## Wave 2: best evidence first (5 packets, on the integration branch)

- **Merge order:** NR-11, NR-12, NR-13, NR-14, NR-15.
- **Dispatch:** NR-11 now. Once NR-11 is in: NR-12, and NR-13 if NR-03 is in. Once NR-11, NR-03 and V1.1 NX-17 are in: NR-14. Once NR-12 is in: NR-15.
- **Adjacency (batch-spec § 5):** NR-13's template 81 and V1.1 NX-13's 79 have one line between them, and lineup 1569 and 1570 have a source comment between them. NR-12, NR-13 and NR-14 share no neighbourhood.
- One packet-reviewer holds the wave: one seed-and-guard packet, three seed packets and one small Rust packet.

### NR-11 V2 ability sets, damage NVPs and the lineup guard

- **Agent:** packet-coder. **Host:** windows. **Depends:** NR-10 (Done). Dispatch now.
- **Branch:** `npc-combat-v2/NR-11-v2-sets`. **Worktree:** `nr-11`.
- **Commit:** `feat(seeds): V2 NPC ability sets and auto-attack damage (NR-11)`
- **Files:**
  - new `db/resources/Abilities/Seed/ability_sets_npc_v2.sql`; its `\ir resources/Abilities/Seed/ability_sets_npc_v2.sql` line in `db/database.sql` directly after `\ir resources/Archetypes/Seed/racial_paradigm.sql` (line 298);
  - new `db/resources/Effects/Seed/effect_nvps_npc_v2.sql`; its `\ir` line directly after `\ir resources/Abilities/Seed/ammo_modifiers_incendiary.sql` (line 312);
  - `crates/cell-catalog/src/cell/spawner/tests/live_db_debug_area_lineup.rs` (one clause and the doc lines that describe it);
  - new `crates/cell-catalog/src/cell/spawner/tests/live_db_debug_area_lineup_sets.rs` and its `mod` line in `crates/cell-catalog/src/cell/spawner/tests/mod.rs`, after `mod live_db_debug_area_lineup_tint;` (line 164). The lineup file is already 525 lines, so the new test goes in its own file (R5);
  - new `crates/cell-combat/src/cell/abilities/damage_apply/npc_v2_seed_live_db_tests.rs` and its `#[cfg(test)] mod npc_v2_seed_live_db_tests;` in `damage_apply/mod.rs`, after `mod damage_seed_live_db_tests;` (line 652).
- **Sets file.** A header comment (`-- NPC combat V2 ability sets (NR-11, batch-spec.md § 2). No set holds 592.`), `SET search_path = resources, pg_catalog;`, then for each set one `INSERT INTO ability_sets (ability_set_id, description) VALUES (...)` and one `ability_set_abilities (ability_set_id, ability_id)` row per ability, in the shape of the set 6 rows in `ability_sets.sql` and `ability_set_abilities.sql`. Put a C5 comment above each set's `ability_sets` row with its class:

| Set | Description | Abilities | Class (C5) |
|---|---|---|---|
| 366 | `NPC V2 B1 assault rifle and SMG humans` | 559, 595 | STRONGLY INFERRED (weapon-map.md) |
| 373 | `NPC V2 Malfunctioning Drone` | 1216 | STRONGLY INFERRED (NR-06) |
| 374 | `NPC V2 Ancient Drone` | 1216, 1209 | STRONGLY INFERRED (NR-06) |
| 375 | `NPC V2 BattleWalker` | 1216, 1186 | STRONGLY INFERRED (NR-06) |
| 380 | `NPC V2 AMBRat` | 983 | RECONSTRUCTED (NR-05) |
| 381 | `NPC V2 Carnosaur` | 983 | RECONSTRUCTED (NR-05) |
| 382 | `NPC V2 Rhinolion` | 1433 | RECONSTRUCTED (NR-05) |
| 383 | `NPC V2 Lenny` | 1433 | RECONSTRUCTED (NR-06) |
| 384 | `NPC V2 Twilla Tree` | 1433, 1216 | RECONSTRUCTED (D-NR10) |
| 390 | `NPC V2 B7 unarmed hostile humanoids` | 733 | STRONGLY INFERRED (D-NR6, NR-07) |

  Seed no other set: 365, 367-372, 376-379, 385-389 and 391-399 stay free (385 is NR-31's).
- **NVP file.** Header, `SET search_path`, then rows in the shape `INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (490, 774, 'HealthDamage', '10');`. The values are each effect's own `effect_desc` (STRONGLY INFERRED; one C5 comment above each pair):

| NVPs | Effect (ability) | HealthDamage | FocusDamage |
|---|---|---|---|
| 490, 491 | 774 (733 Fists Melee AA) | '10' | '100' |
| 492, 493 | 657 (595 Automatic Weapon Melee AA) | '10' | '100' |
| 496, 497 | 1381 (1216 Drone Ranged AA) | '15' | '150' |
| 498, 499 | 1378 (1209 Drone Melee AA) | '10' | '100' |
| 500, 501 | 1350 (1186 Drone Strike) | '15' | '125' |

  The lower id of each pair is `HealthDamage`. 494-495 and 502-549 stay free. These effects have no script and no damage NVP today, so they apply nothing (`NvpPlanner::add`, batch-spec S2). Say in Findings that `weapon-map.md` line 44 is wrong on this point; do not edit `weapon-map.md`.
- **Lineup guard (batch-spec S1).**
  1. In `debug_area_lineup_live_db_actors_are_display_copies_only` (line 213), delete only `AND ability_set_id IS NULL` from the query (line 220). In the doc comments (lines 17-18 and 204-211), drop "ability set" from the list of empty columns and add one sentence: "An ability set is allowed when it mirrors the source template's set (`live_db_debug_area_lineup_sets`)." Faction 1 keeps every actor non-combat.
  2. The new file holds `mod live_db { ... }` with one test, `debug_area_lineup_live_db_sets_mirror_the_source`. Copy the constants `TEMPLATES (1410, 1589)`, `SPAWNS (13870, 14079)` and `TAG = "DebugArea_VisualLineup_"` from the lineup file. Query every lineup template with a non-NULL `ability_set_id`, its spawn's `tag` (join `resources.spawnlist` on `template_id`, spawns in `SPAWNS`) and the set of the template that tag names: `src.template_id::text = substr(s.tag, length($TAG) + 1)`. Tags of the form `DebugArea_VisualLineup_NoTemplate_*` name no source, so such a row may not carry a set at all. Assert the list of mismatches (lineup id, its set, source id, source set) is empty.
  3. Module doc: why a lineup actor may carry a set (D-NR4: a lineup actor shows its source's kit; faction 1 keeps it passive) and the revert proof.
- **Tests:**
  1. live-DB `live_db_npc_v2_seed_sets_and_damage` in `npc_v2_seed_live_db_tests.rs`, in the pattern of `damage_seed_live_db_tests.rs`. Query `resources.ability_set_abilities` for sets 366-399 with sqlx and assert the exact `(set, ability)` list from the table above (sorted), and that no row has ability 592. Load `crate::cell::spawner::load_effect_defs` and assert each NVP value (`def.params.get("HealthDamage").map(String::as_str)`) from the table.
  2. live-DB `debug_area_lineup_live_db_sets_mirror_the_source` (above). It passes with every lineup set NULL; it is the guard later packets meet.
- **Revert proof:** dropping either seed file or its `\ir` line fails test 1. Giving lineup 1410 set 3 (its source 174 has no set) fails test 2: run that once by hand, record it in the report, and do not commit it.
- **Lane:**
  1. `pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-cell-combat`, then `-p cimmeria-cell-catalog`
  2. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell-combat --all-targets -- -D warnings`, then the same for `-p cimmeria-cell-catalog`
  3. `pwsh tools/build-lane/live-db-test.ps1 npc_v2_seed`
  4. `pwsh tools/build-lane/live-db-test.ps1 debug_area_lineup`
- **Docs:** none (the registry rows belong to the batch packets).

### NR-12 B1 firearm humans take set 366

- **Superseded in part (2026-11-28):** [worknotes/NR-12-ruling.md](worknotes/NR-12-ruling.md) moved lineup 1412, 1426, 1438 and 1448 to set 3 (they mirror their sources, D-NR4) and added template 178 to set 366. What merged is in [batch-spec.md § 4](batch-spec.md#4-template-rows-by-packet); the rows below are as dispatched.

- **Agent:** packet-coder. **Host:** windows. **Depends:** NR-11 and NR-03 in.
- **Branch:** `npc-combat-v2/NR-12-firearm-humans`. **Worktree:** `nr-12`. **Sentinels:** `0x7000_0340`-`0x7000_0343`.
- **Commit:** `feat(seeds): firearm humans fire their own weapon (NR-12)`
- **Files:** the rows below; `roster/firearms.rs`; the B1 table in `evidence-registry.md`.
- **Rows** (`ability_set_id` NULL to the set shown):

| File | Template (line) | Set |
|---|---|---|
| `entity_templates.sql` | 10 (35), 174 (560), 175 (561), 187 (587), 188 (588), 419 (1104), 425 (1106) | 366 |
| `entity_templates_debug_area_npcs.sql` | 1331 (31) | 366 |
| lineup | 1410 (48), 1412 (52), 1426 (80), 1433 (94), 1434 (96), 1436 (100), 1438 (104), 1448 (125) | 366 |
| lineup | 1411 (50; source 15), 1450 (129; source 219) | 1 |

- **C5:** `-- STRONGLY INFERRED (NR-12): AR/SMG human -> set 366 (559 + 595), weapon-map.md` on set-366 rows; `-- STRONGLY INFERRED (NR-12): lineup mirrors source <src> set 1 (D-NR4)` on 1411 and 1450, with its source id.
- **Tests,** in `firearms.rs`:
  1. no-DB `firearms_templates_carry_their_set`: all 18 pairs above.
  2. live-DB `live_db_firearm_human_probe_fights_with_366`: a probe (sentinel `0x7000_0340`, NPC `340_120`) of template 174 at 8 m. It knows exactly [559, 595], never 592, and damages the player within 4 passes.
  3. live-DB `live_db_b1_world_templates_stay_friendly`: templates 10, 174, 175, 187, 188, 419, 425 and 1331 keep faction 1, 3 or 9 (query `resources.entity_templates`), so NR-12 arms none of them against players (S3).
- **Revert proof:** reverting the 174 row fails tests 1 and 2 (the probe falls back to no abilities, or to 592 under the old policy).
- **Lane:** the standard lane, steps 1-5.

### NR-13 B3 mechanical

- **Superseded in part (2026-11-28):** lineup 1563 (DroneTank, NoTemplate tag) stays NULL (NR-13 deviation; NR-12 ruling general rule). What merged is in [batch-spec.md § 4](batch-spec.md#4-template-rows-by-packet).

- **Agent:** packet-coder. **Host:** windows. **Depends:** NR-11 and NR-03 in.
- **Branch:** `npc-combat-v2/NR-13-mechanical`. **Worktree:** `nr-13`. **Sentinels:** `0x7000_0344`-`0x7000_0347`.
- **Commit:** `feat(seeds): drones and walkers fight with the drone kit (NR-13)`
- **Files:** the rows below; `roster/mechanical.rs`; the B3 table in `evidence-registry.md`.
- **Rows:**

| File | Template (line) | Set |
|---|---|---|
| `entity_templates.sql` | 70 BattleWalker (107) | 375 |
| `entity_templates.sql` | 69 Malfunctioning Drone (111) | 373 |
| `entity_templates.sql` | 81 Ancient Drone (162) | 374 |
| lineup | 1563 (363), 1565 (367) | 373 |
| lineup | 1564 (365) | 2 |
| lineup | 1566 (369) | 374 |
| lineup | 1569 (375) | 375 |

  Template 79 (line 160) and lineup 1570 (line 377) are V1.1 NX-13's: do not touch them or the lines next to them.
- **C5:** `-- STRONGLY INFERRED (NR-13): <name> set <n> = <abilities>, drone kit paired in NR-06` on templates; `-- STRONGLY INFERRED (NR-13): lineup mirrors source <src> set <n> (D-NR4)` on lineup rows.
- **Tests,** in `mechanical.rs`:
  1. no-DB `mechanical_templates_carry_their_set`: the eight pairs above.
  2. live-DB `live_db_battlewalker_fights_with_375`: template 70 (faction 10) at 8 m, NPC `340_130`. It knows exactly [1186, 1216], never 592, and damages the player.
  3. live-DB `live_db_ancient_drone_fights_with_374`: template 81 at 8 m, NPC `340_131`; [1209, 1216].
  4. live-DB `live_db_malfunctioning_drone_probe_fights_with_373`: template 69 is faction 1 (friendly, batch-spec S8), so use a probe (sentinel `0x7000_0344`, NPC `340_132`) at 8 m; [1216].
- **Revert proof:** reverting the 70 row fails tests 1 and 2.
- **Lane:** the standard lane, steps 1-5.
- **Findings to report:** the Z14 Malfunctioning Drone pen (spawn 14347) will not attack in the lab, because template 69 is faction 1.

### NR-14 B4a AMBRat

- **Agent:** packet-coder. **Host:** windows. **Depends:** NR-11, NR-03 and V1.1 NX-17 in (NX-17 seeds effect 1092, 983 Bite's damage; C2). Never edit effect 1092.
- **Branch:** `npc-combat-v2/NR-14-ambrat`. **Worktree:** `nr-14`.
- **Commit:** `feat(seeds): the AMBRat bites back (NR-14)`
- **Files:** the rows below; `roster/ambrat.rs`; the AMBRat table in `evidence-registry.md`; one line in `docs/analysis/hub-pass-uat/README.md` (R6), saying the AMBRat attacks again with set 380 = 983 Bite (NR-14).
- **Rows:** `entity_templates.sql` 74 AMBRat (141) and lineup 1554 (344), set 380.
- **C5:** `-- RECONSTRUCTED (NR-14): AMBRat set 380 = 983 Bite; no client record pairs Bite with the AMBRat (registry B4a); MOB_AMBRat AnimSet present (NR-05)`; on 1554, the lineup mirror comment.
- **Tests,** in `ambrat.rs`:
  1. no-DB `ambrat_templates_carry_their_set`: (74, 380), (1554, 380).
  2. live-DB `live_db_ambrat_bites_in_reach_only`: the ScavDog test with template 74 and NPC `340_140`: at 15 m the player is untouched after two passes; at 2 m the bite lands within three passes; it never knows 592.
- **Revert proof:** reverting the 74 row fails both tests.
- **Lane:** the standard lane, steps 1-5.

### NR-15 Retire the 592 placeholder

- **Agent:** packet-coder. **Host:** windows. **Depends:** NR-12 in (D-NR5 decided yes, 2026-11-28).
- **Branch:** `npc-combat-v2/NR-15-retire-592`. **Worktree:** `nr-15`.
- **Commit:** `feat(cell-world): no NPC receives 592 Pistol Shot implicitly (NR-15)`
- **Files:**
  - `crates/cell-world/src/cell/combat/combat_profile/mod.rs` and its `tests.rs`;
  - `crates/cell-world/src/cell/spawner_tests/spawn_records.rs` (one test);
  - `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/reference/placeholder_policy.rs` (one test);
  - `roster/placeholder_retired.rs`;
  - `docs/gameplay/npc-combat-references.md` and `docs/architecture/observability-target-catalog.md`: the lines that name the production policy (R6).
- **Do:**
  1. Add the variant `PlaceholderPolicy::Never`, with a doc line: an empty set always resolves `Unresolved`; no NPC receives 592 implicitly (D-NR5).
  2. In `resolve_npc_combat_profile` (the match at line 107) `Never` gives `false`; in `placeholder_ability` (line 131) it gives `None`.
  3. Set `PLACEHOLDER_POLICY = PlaceholderPolicy::Never`, and extend its doc comment: D-NR5 (2026-11-28) retires the placeholder under NR-15. Keep `Legacy` and `RequireWeaponEvidence` and every test that names them (V1 C1). Keep `HUMAN_FIREARM_PREFIXES`.
  4. Log no new event: an unmapped firearm human now logs `combat_profile_unresolved`.
- **Known tests to update** (pinned rows rule; invert only the assertion and rename where shown):
  - `combat_profile/tests.rs:174`: `assert_eq!(PLACEHOLDER_POLICY, PlaceholderPolicy::Never)`.
  - `spawn_records.rs:175` `spawn_record_with_empty_ability_ids_and_human_firearm_knows_exactly_592`: rename to `..._knows_no_ability`; it knows `[]`.
  - `placeholder_policy.rs:98` `live_db_human_with_firearm_still_knows_pistol_shot`: rename to `live_db_human_with_firearm_holds_fire`; it knows no ability, never puts 592 on cooldown, and logs `combat_profile_unresolved` for its template.
  - Any other test that fails because an empty set no longer yields 592: update it the same way and list it. If more than five other tests fail, stop and return `blocked` with the list.
- **Tests (new):**
  1. unit `never_policy_gives_no_placeholder_to_a_firearm_human` in `tests.rs`: `resolve_npc_combat_profile(&[], Some(&["WP-Human.WP_SMG_1A".into()]), PLACEHOLDER_POLICY)` is `Unresolved` with no abilities, and `placeholder_ability(PLACEHOLDER_POLICY)` is `None`.
  2. live-DB `live_db_no_template_resolves_to_the_placeholder` in `placeholder_retired.rs`: load `load_spawn_templates`, resolve every template under `PLACEHOLDER_POLICY`, assert none is `LegacyPlaceholder`, and print the count of `Unresolved` templates (NR-35 uses it).
- **Revert proof:** restoring `RequireWeaponEvidence` fails test 1 and the three updated tests.
- **Lane:**
  1. fmt and clippy (`--all-targets -- -D warnings`) `-p cimmeria-cell-world`, then `-p cimmeria-cell`
  2. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell-world`
  3. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell npc_ai`
  4. `pwsh tools/build-lane/live-db-test.ps1 debug_area_combat`

---

## Wave 3: Jaffa and the organic creatures (5 packets, on the integration branch)

- **Merge order:** NR-21, NR-22, NR-23, NR-24, NR-25. All start together once wave 2 is in; NR-22 also needs V1.1 NX-17 in.
- **Adjacency:** NR-22's 71 (line 109), NR-24's 73 (113) and V1.1 NX-17's 72 (115) are each two lines apart; NR-23's 75 (156) and NR-25's 80 (158) have line 157 between them; lineup 1556, 1559, 1560 and 1561 alternate with source comments. NR-21's rows are clear of all of them.
- Effect 1092 is V1.1 NX-17's (C2); no V2 packet edits it.

### NR-21 B2 Jaffa take set 4

- **Agent:** packet-coder. **Host:** windows. **Depends:** wave 2 in.
- **Branch:** `npc-combat-v2/NR-21-jaffa`. **Worktree:** `nr-21`.
- **Commit:** `feat(seeds): armed Jaffa fight with their staff (NR-21)`
- **Files:** the rows below; `roster/jaffa.rs`; the B2 table in `evidence-registry.md`.
- **Rows,** all set 4 (V1 set {584 Staff Auto Attack, 710 Staff Melee AA}, the NC-41 path):

| File | Template (line) |
|---|---|
| `entity_templates.sql` | 35 SGC Ba'al Jaffa (43), 34 SGC Jaffa (77) |
| `entity_templates_lords.sql` | 1406 (30) |
| lineup | 1453 (136), 1488 (206), 1489 (208), 1490 (210), 1491 (212), 1492 (214), 1494 (218) |
| `entity_templates_union_omega.sql` | 63861 (136) |

- **C5:** `-- STRONGLY INFERRED (NR-21): WP-Jaffa staff -> set 4 (584 + 710), weapon-map.md`; lineup rows take the mirror comment with their source id.
- **Tests,** in `jaffa.rs`:
  1. no-DB `jaffa_templates_carry_their_set`: the eleven pairs.
  2. live-DB `live_db_sgc_jaffa_fights_with_set_4`: template 34 (faction 10) at 8 m, NPC `340_210`. It knows exactly [584, 710], never 592, and damages the player.
- **Revert proof:** reverting the 34 row fails both tests.
- **Lane:** the standard lane, steps 1-5.

### NR-22 B4b Carnosaur

- **Agent:** packet-coder. **Host:** windows. **Depends:** wave 2 and V1.1 NX-17 in.
- **Branch:** `npc-combat-v2/NR-22-carnosaur`. **Worktree:** `nr-22`.
- **Commit:** `feat(seeds): the Carnosaur fights with its own set (NR-22)`
- **Rows:** `entity_templates.sql` 71 Carnosaur (109) and lineup 1559 (354), set 381 = 983 Bite. Template 72 (line 115) is V1.1 NX-17's.
- **C5:** `-- RECONSTRUCTED (NR-22): Carnosaur set 381 = 983 Bite; no client record pairs Bite with the Carnosaur (registry B4b); MOB_Carnosaur AnimSet present (NR-05)`; the mirror comment on 1559.
- **Files:** those rows; `roster/carnosaur.rs`; the Carnosaur table in `evidence-registry.md`.
- **Tests:** no-DB `carnosaur_templates_carry_their_set`; live-DB `live_db_carnosaur_bites_in_reach_only` (the ScavDog shape, template 71, NPC `340_220`, 15 m then 2 m).
- **Revert proof:** reverting the 71 row fails both tests.
- **Lane:** the standard lane, steps 1-5.

### NR-23 B4b Rhinolion

- **Agent:** packet-coder. **Host:** windows. **Depends:** wave 2 in.
- **Branch:** `npc-combat-v2/NR-23-rhinolion`. **Worktree:** `nr-23`.
- **Commit:** `feat(seeds): the Rhinolion fights with its own set (NR-23)`
- **Rows:** `entity_templates.sql` 75 Rhinolion (156) and lineup 1560 (356), set 382 = 1433 Mob Strike.
- **C5:** `-- RECONSTRUCTED (NR-23): Rhinolion set 382 = 1433 Mob Strike; no client record pairs it with the Rhinolion (registry B4b); MOB_Rhinolion AnimSet present (NR-05)`; the mirror comment on 1560.
- **Files:** those rows; `roster/rhinolion.rs`; the Rhinolion table in `evidence-registry.md`.
- **Tests:** no-DB `rhinolion_templates_carry_their_set`; live-DB `live_db_rhinolion_strikes_in_reach_only` (template 75, NPC `340_231` (340_230 lands no strike: the roll is seeded by the caster id), 15 m then 2 m).
- **Revert proof:** reverting the 75 row fails both tests.
- **Lane:** the standard lane, steps 1-5.

### NR-24 B4b Lenny

- **Agent:** packet-coder. **Host:** windows. **Depends:** wave 2 in.
- **Branch:** `npc-combat-v2/NR-24-lenny`. **Worktree:** `nr-24`.
- **Commit:** `feat(seeds): Lenny fights with its own set (NR-24)`
- **Rows:** `entity_templates.sql` 73 Lenny (113) and lineup 1556 (348), set 383 = 1433. The baby, lineup 1557 (D-NR3), stays NULL: do not edit it.
- **C5:** `-- RECONSTRUCTED (NR-24): Lenny set 383 = 1433 Mob Strike; no client record pairs it with Lenny (registry Lenny); attack AnimSequence per NR-06`; the mirror comment on 1556.
- **Files:** those rows; `roster/lenny.rs`; the Lenny table in `evidence-registry.md`.
- **Tests:** no-DB `lenny_templates_carry_their_set`, plus an assertion that template 1557's seed `ability_set_id` is NULL (`super::super::opt` on the `seed_rows` row, as `assert_set_for_templates` does); live-DB `live_db_lenny_strikes_in_reach_only` (template 73, NPC `340_240`, 15 m then 2 m).
- **Revert proof:** reverting the 73 row fails both tests.
- **Lane:** the standard lane, steps 1-5.

### NR-25 B4b Twilla Tree (D-NR10)

- **Agent:** packet-coder. **Host:** windows. **Depends:** wave 2 in.
- **Branch:** `npc-combat-v2/NR-25-twilla`. **Worktree:** `nr-25`.
- **Commit:** `feat(seeds): the Twilla Tree fights where it stands (NR-25)`
- **Rows:**
  - `entity_templates.sql` 80 Twilla Tree (158) and lineup 1561 (358): set 384 = {1433, 1216}.
  - `db/resources/Worlds/Seed/spawnlist_debug_area_roster.sql`, the spawn 14344 row (tag `DebugArea_NR_Creature_TwillaTree`): add `is_stationary` to the end of its column list and `true` to the end of its values. Edit no other spawn row.
- **C5:** `-- RECONSTRUCTED (NR-25): Twilla Tree set 384 = 1433 + 1216, a stationary creature with a ranged strike (D-NR10); no client record names its attack (NR-06)`; above 14344, `-- RECONSTRUCTED (NR-25): the Twilla Tree does not move (D-NR10)`; the mirror comment on 1561.
- **Files:** those rows; `roster/twilla.rs`; the Twilla Tree table in `evidence-registry.md`.
- **Tests,** in `twilla.rs`:
  1. no-DB `twilla_templates_carry_their_set`: (80, 384), (1561, 384); and `twilla_pen_is_stationary`: `super::roster_row(&world_records(), "DebugArea_NR_Creature_TwillaTree").is_stationary` is true.
  2. live-DB `live_db_twilla_fights_without_moving`: template 80 with `is_stationary` set true on the cloned record before `spawn` (or spawn it through the record from `load_spawns_from_db`), NPC `340_250`, at 8 m. It knows exactly [1216, 1433], damages the player within 4 passes, and its x and z are unchanged (within 0.1 m) after the passes. `is_stationary` stops movement only (S7).
- **Revert proof:** reverting the 80 row fails tests 1 and 2; dropping `is_stationary` fails `twilla_pen_is_stationary`.
- **Lane:** the standard lane, steps 1-5.
