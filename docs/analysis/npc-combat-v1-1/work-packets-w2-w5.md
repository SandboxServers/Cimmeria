# NPC combat V1.1: work packets, waves 2-5

Ledger: [README.md](README.md). The dispatch rules, rules R1-R12 and the contract C1-C7 are in [work-packets.md](work-packets.md). The values below come from [kit-spec.md](kit-spec.md) (the NX-10 gate, Done 2026-11-28), and each packet repeats the ones it needs, so a packet agent reads only its own section and the shared block above it.

## Gate: NX-10 Titan kit spec (Done 2026-11-28)

The architect wrote [kit-spec.md](kit-spec.md) after the owner chose option A on D-NX4-8. F11 is settled as (b), a damage phase. D-NX4 accepts "<Unknown Ability>", so NX-18 is not built (amended by D-NX13: NX-32b serves their definitions). Wave 2 is re-sliced into seven packets (NX-15 became NX-15a and NX-15b), and NX-16 moved to wave 3.

---

## Rules every wave 2 and wave 3 packet carries

- **R1** Work only in your worktree. Start every shell call with `Set-Location <worktree>;`. Use PowerShell, never Bash. **Host: windows.**
- **R2** Every compiling cargo call goes through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo <cmd> -p <crate>`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`, which rebuilds the worktree DB from the seeds. Never call `cargo` directly. Read the lane's summary and failures file; never rerun a check just to see its output.
- **R3** Edit only the files and rows your packet names. No `git stash`, no `git worktree prune`, no push. Commit once, locally, with the subject given and the attribution lines from your brief.
- **R4** Game data lives in seeds under `db/resources/` only, never in `db/scripts` migrations or one-off UPDATEs. Keep each INSERT on one line, in the file's column order. Use only the ids your packet names.
- **R5** Files have a soft cap of 500 lines and a hard cap of 700. If a file would pass 500, split it along a natural seam.
- **R6** Files under `docs/` are CRLF. After writing one, normalise it: `$p='<absolute path>'; $nl=[string][char]13+[char]10; $t=[IO.File]::ReadAllText($p) -replace '\r?\n',$nl; [IO.File]::WriteAllText($p,$t)`. Always use absolute paths with `[IO.File]`. Never hand-edit a `<!-- gen:NAME -->` block.
- **R7** A behaviour change needs a test that fails when the change is reverted. Live-DB tests are gated with `require_db_or_skip!`, have `live_db` in the fn or module name, and take their URL from `test_support::database_url()`.
- **R8** A log line that carries an id carries its name next to it (`template_id` with `template_name`, `ability_id` with `ability_name`). No IPs, credentials or account names anywhere.
- **R10** You get 5 reruns of any one lane check. After that, stop and return `blocked`, with a worknote in your report.
- **R11** Label every new fact with an evidence class. Never present RECONSTRUCTED as original. Every RECONSTRUCTED seed row carries the C5 comment.
- **C5 comment.** Put one line directly above each added or changed seed row, after any `-- source` comment already there, and change nothing else near it. Example: `-- RECONSTRUCTED (NX-11): Titan Melee; no original kit was cooked (README F7); damage per kit-spec.md § 3`.
- **Seed shapes.** Copy the column list from an existing row of the same table. Patterns: ability 221 Energy Shock (`Abilities/Seed/abilities.sql`), effect 736 and its NVPs 470-471 (`Effects/Seed/effects.sql`, `effect_nvps.sql`), and `Events/Seed/debug_area_ring_events.sql` for event sets and sequences. Load the `seed-change` skill.
- **Report and return.** Report at `<worktree>\.claude\reports\npc-combat-v1-1\<packet>-coder.md` with sections Summary, Files, Tests (each test and why it fails on revert), Lane (each check's `status=` line) and Findings. Return one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave 2: Titan implementation (7 packets, on the integration branch)

- **Integration (D-NX12):** every packet branches from the head of `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`). `ops` cuts the branch at the integration head SHA ("branch at SHA"), makes the worktree on it, merges it back with `merge-noff.ps1` after the packet's review loop returns `ship`, and retires the packet worktree.
- **Merge order:** NX-12a, NX-11, NX-12b, NX-13, NX-14, NX-15a, NX-15b.
- **Dispatch:**
  - now: **NX-12a** and **NX-14**;
  - once NX-12a is in: **NX-11** and **NX-12b**. NX-11 waits because `abilities.event_set_id` has a foreign key to `event_sets` (`db/resources/_foreign_keys.sql`), so abilities 3500-3503 need event sets 1550-1553 in the DB;
  - once NX-11, V1.1 NX-17 and V2 NR-11 are in: **NX-13** (NX-17 splits the `creature_profiles_today` test that NX-13 edits; NR-11 relaxes the lineup guard so lineup 1570 may carry set 360);
  - once NX-14 is in: **NX-15a**; once NX-15a is in: **NX-15b**.
- The wave review runs on the integration worktree after all seven are in. One packet-reviewer holds the wave: three seed packets, one override packet and three small Rust packets.
- **File ownership (no two packets share a file; the `titan/` files are edited in sequence):**

| Packet | Owns |
|---|---|
| NX-12a | `Events/Seed/straegis_titan_events.sql`, its `\ir` line, `creatures/titan_presentation.rs` |
| NX-11 | `Abilities/Seed/abilities_straegis_titan.sql`, `Effects/Seed/effects_straegis_titan.sql`, `Effects/Seed/effect_nvps_straegis_titan.sql`, their `\ir` lines, `creatures/titan_kit.rs` |
| NX-12b | `crates/resources/src/base/sequence_overrides.rs` (or a new `sequence_overrides/straegis_titan.rs`) |
| NX-13 | `Abilities/Seed/ability_sets_straegis_titan.sql`, `Loot/Seed/loot_debug_area_creatures.sql`, their `\ir` lines, the template 79 row in `entity_templates.sql`, the lineup 1570 row in `entity_templates_debug_area_lineup.sql`, the spawn 14320 row in `spawnlist_debug_area_creatures.sql`, `creatures/titan_set.rs`, the `titan_profile_today` test in `creatures/mod.rs` |
| NX-14 | new `npc_ai/titan/` (`mod.rs`, `phase.rs`, `tests.rs`, a stub `tasker.rs`), one line each in `npc_ai/mod.rs`, `ability_select.rs`, `fight.rs`, `leash/mod.rs`, `abilities/death/mod.rs`; `creatures/stance.rs` (doc pointer) |
| NX-15a | `npc_ai/titan/tasker.rs` (fills the stub), `creatures/tasker.rs` (doc pointer) |
| NX-15b | new `npc_ai/titan/cast.rs`, two lines in `titan/mod.rs`, the cast hook in `fight.rs`, the visibility of `apply_damage_to_target` |

`creatures/` is `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/`. `npc_ai/` is `crates/cell-combat/src/cell/service/npc_ai/`. `abilities/` is `crates/cell-combat/src/cell/abilities/`.

- **`db/database.sql` anchors.** Each packet inserts its `\ir` line directly after the named line, in a different region, so the merges are clean. Match on the file name, not the line number:

| Packet | Insert after | About line |
|---|---|---|
| NX-11 | `\ir resources/Abilities/Seed/abilities.sql` (the abilities file) | 281 |
| NX-11 | `\ir resources/Effects/Seed/effects.sql` (the effects file, then the NVP file) | 310 |
| NX-13 | `\ir resources/Abilities/Seed/ability_sets.sql` | 284 |
| NX-13 | `\ir resources/Loot/Seed/loot_tables.sql` | 377 |
| NX-12a | `\ir resources/Events/Seed/debug_area_ring_events.sql` | 356 |
| NX-17 (wave 3) | `\ir resources/Abilities/Seed/trainer_abilities.sql` | 286 |
| V2 NR-11 | `racial_paradigm.sql` and `ammo_modifiers_incendiary.sql` | 298, 312 |

### NX-12a Titan event sets and sequences

- **Agent:** packet-coder. **Host:** windows. **Depends:** NX-10 (Done). Dispatch now.
- **Branch:** `npc-combat-v1-1/NX-12a-titan-events`. **Worktree:** `nx-12a`.
- **Commit:** `feat(seeds): Straegis Titan event sets and sequences (NX-12a)`
- **Files:** new `db/resources/Events/Seed/straegis_titan_events.sql`; its `\ir` line in `db/database.sql`; `creatures/titan_presentation.rs` (the NX-03 stub).
- **Do:**
  1. Write the file in the shape of `debug_area_ring_events.sql`: a header comment (RECONSTRUCTED pairing of original Titan assets, README F5, F6 and F9, kit-spec.md § 4), `SET search_path = resources, pg_catalog;`, then `sequences`, `sequences_nvp`, `event_sets` and `event_sets_sequences` rows.
  2. Five sequences, each `event_id 1001`, `kismet_script_name 'KIS-abilities_human.KIS-SA_Effect_Source'`, with four NVP rows in this order: `pfx1`, `sAnimOneShot`, `cAnimOneShot`, `useAnims` = `'1'`. `sAnimOneShot` and `cAnimOneShot` take the same value:

| Event set (name) | Sequence | `pfx1` | Anim |
|---|---|---|---|
| 1550 `Straegis Titan Melee` | 3030 | `Straegis-VFX.Str-TitanMelee` | `DMelee_FINAL` |
| 1551 `Straegis Titan Ranged Attack` | 3031 | `Straegis-VFX.Str-TitanRangedAttack` | `DRAttack_FINAL` |
| 1552 `Straegis Titan Create Tasker` | 3032 | `Straegis-VFX.Str-TitanCreateTasker` | `CreateTasker` |
| 1553 `Straegis Titan Detonate Tasker` | 3033 | `Straegis-VFX.Str-TitanDetonateTasker` | `DentonateTasker_FINAL` (the asset's spelling; do not correct it) |
| 1554 `Straegis Titan Phase Transition` | 3034 | `Straegis-VFX.Str-TitanTransition` | `DTransition` |

  3. One `event_sets_sequences` row per pair (1550, 3030) ... (1554, 3034).
- **Tests:** in `titan_presentation.rs`, a `mod live_db` with `live_db_titan_event_sets_load`. Query `sequences`, `sequences_nvp` and `event_sets_sequences` with sqlx and assert the table above exactly: the five pairs, each sequence's event id and KIS name, and each NVP list in order. Add a no-DB test `titan_sequence_ids_are_not_cooked`: read the keys of `data/cache/CookedDataKismetSeqEvent.pak` with the `zip` crate, as the `sequence_overrides.rs` tests do, and assert none of 3030-3034 is a key (skip with a message if the pak is absent).
- **Revert proof:** dropping the seed file fails the live-DB test.
- **Lane:**
  1. fmt `-p cimmeria-cell`
  2. clippy `-p cimmeria-cell --all-targets -- -D warnings`
  3. `pwsh tools/build-lane/live-db-test.ps1 titan_event_sets`
  4. `pwsh tools/build-lane/live-db-test.ps1 seed_sequences`

### NX-11 Titan abilities, effects and NVPs

- **Agent:** packet-coder. **Host:** windows. **Depends:** NX-12a in the integration branch (the event-set foreign key).
- **Branch:** `npc-combat-v1-1/NX-11-titan-abilities`. **Worktree:** `nx-11`.
- **Commit:** `feat(seeds): Straegis Titan abilities and effects, RECONSTRUCTED (NX-11)`
- **Files:** new `Abilities/Seed/abilities_straegis_titan.sql`, `Effects/Seed/effects_straegis_titan.sql` and `Effects/Seed/effect_nvps_straegis_titan.sql`; their three `\ir` lines (anchors above); `creatures/titan_kit.rs`.
- **Do:**
  1. Abilities, in ability 221's column list and defaults (`type_id 'ABILITY_TYPE_DD'`, `flags 0`, icon `'set:CoreWidgets image:IconMissing'`, `min_range 0`, `passive_yn false`, `param1`/`param2` NULL, `target_type_id 2`, `target_collection_method 'TCM_Single'`, `taunt_adjustment 0`, `threat_level_id 'THREAT_LEVEL_Undefined'`, `training_cost 0`, `velocity 100`, `warmup 0`, `moniker_ids '{}'`, `required_ammo 0`, `positions` NULL, `item_monikers '{}'`). One-line descriptions:

| Id | Name | Description | Cooldown | `is_ranged` | `max_range` | `effect_ids` | `event_set_id` |
|---|---|---|---|---|---|---|---|
| 3500 | Titan Melee | `Melee Attack -300F -30H` | 3 | false | 0 | `'{9170}'` | 1550 |
| 3501 | Titan Ranged Attack | `Ranged Attack -250F -25H` | 4 | true | 30 | `'{9171}'` | 1551 |
| 3502 | Create Tasker | `Marks a tasker point under the target` | 20 | true | 30 | `'{9172}'` | 1552 |
| 3503 | Detonate Tasker | `Detonates the tasker point -400F -40H` | 8 | true | 30 | `'{9173}'` | 1553 |

  2. Effects, in effect 736's column list and defaults (`delay 0`, `effect_sequence 0`, `flags 0`, icon as above, `pulse_count 1`, `pulse_duration 0`, `tcm_param1`/`tcm_param2` NULL, `'TCM_Single'`, `use_ability_velocity false`, `is_channeled false`, `target_collection_id 0`, `event_set_id` NULL):

| Effect | `ability_id` | `effect_desc` | Name | `script_name` |
|---|---|---|---|---|
| 9170 | 3500 | `-300F -30H` | Titan Melee Damage | `'MeleePhysicalDamage'` |
| 9171 | 3501 | `-250F -25H` | Titan Ranged Damage | `'RangedPhysicalDamage'` |
| 9172 | 3502 | `Tasker marker` | Create Tasker Marker | NULL |
| 9173 | 3503 | `Tasker detonation marker` | Detonate Tasker Marker | NULL |
| 9174 | 3503 | `-400F -40H` | Tasker Blast | `'RangedPhysicalDamage'` |

  3. NVPs, in NVP 470's shape (`nvp_id, effect_id, name, value`, value a string): 480 (9170, HealthDamage, '30'), 481 (9170, FocusDamage, '300'), 482 (9171, HealthDamage, '25'), 483 (9171, FocusDamage, '250'), 484 (9174, HealthDamage, '40'), 485 (9174, FocusDamage, '400'). Use nothing else in 480-489 (488-489 are NX-17's).
  4. Every row gets the C5 comment.
- **Tests:** in `titan_kit.rs`, `mod live_db`, `live_db_titan_abilities_resolve`. Load with `crate::cell::spawner::{load_ability_defs, load_effect_defs}` (the pattern in `crates/cell-combat/src/cell/abilities/damage_apply/damage_seed_live_db_tests.rs`) and assert every value in the three tables: cooldown, `is_ranged`, `max_range`, `effect_ids`, `event_set_id`, each effect's script name, and each NVP value (`def.params.get("FocusDamage")`). Also assert no Titan ability lists effect 5310 and that 9174 is in no ability's `effect_ids`.
- **Revert proof:** dropping any one of the three seed files fails the test.
- **Lane:**
  1. fmt `-p cimmeria-cell`
  2. clippy `-p cimmeria-cell --all-targets -- -D warnings`
  3. `pwsh tools/build-lane/live-db-test.ps1 titan_abilities`
  4. `pwsh tools/build-lane/live-db-test.ps1 seed_sequences`

### NX-12b Titan sequence overrides

- **Agent:** packet-coder. **Host:** windows. **Depends:** NX-02 (integrated); NX-12a in the integration branch.
- **Branch:** `npc-combat-v1-1/NX-12b-titan-overrides`. **Worktree:** `nx-12b`.
- **Commit:** `feat(resources): Straegis Titan Kismet sequence overrides (NX-12b)`
- **Files:** `crates/resources/src/base/sequence_overrides.rs` only. If it would pass 500 lines, move the Titan entries to a new `sequence_overrides/straegis_titan.rs` and say so in the report.
- **Contract (C3):** `SequenceOverride` has an `nvps` field (NX-02); read its exact type at the top of the file and copy an existing entry's shape.
- **Do:**
  1. Add one `SequenceOverride` for each of sequences 3030-3034, with `event_id 1001`, KIS `KIS-abilities_human.KIS-SA_Effect_Source` and the four NVPs in order, from the NX-12a table above.
  2. Add a module doc line: the Titan entries are RECONSTRUCTED pairings of original Titan assets (README F9, D-NX3).
- **Tests:** the existing `every_override_matches_its_seeded_sequence_row` and `override_ids_are_unique` now cover the Titan rows. Add `titan_overrides_carry_their_kit_nvps`: each Titan entry's NVP list equals its `sequences_nvp` seed rows, read from `db/resources/Events/Seed/straegis_titan_events.sql` with the file's `seeded_sequences` helper (extend it to read NVP rows if it does not).
- **Revert proof:** dropping one NVP pair from an override fails the new test.
- **Lane:**
  1. fmt `-p cimmeria-resources`
  2. clippy `-p cimmeria-resources --all-targets -- -D warnings`
  3. nextest `-p cimmeria-resources sequence`

### NX-13 Titan set, template and loot

- **Agent:** packet-coder. **Host:** windows. **Depends:** NX-11, V1.1 NX-17 and V2 NR-11 in the integration branch. NR-11 relaxes the V1 lineup guard `debug_area_lineup_live_db_actors_are_display_copies_only`, which today fails on any lineup row with a set, lineup 1570 included (V2 batch-spec.md S1).
- **Branch:** `npc-combat-v1-1/NX-13-titan-set`. **Worktree:** `nx-13`.
- **Commit:** `feat(seeds): the Straegis Titan picks its own set and drops its crystal (NX-13)`
- **Do:**
  1. New `Abilities/Seed/ability_sets_straegis_titan.sql`: `INSERT INTO ability_sets (ability_set_id, description) VALUES (360, 'Straegis Titan (RECONSTRUCTED, NX-13)');` and four `ability_set_abilities` rows (360, 3500) ... (360, 3503). Edit nothing in `ability_sets.sql`.
  2. `entity_templates.sql`, the template 79 row (about line 160): `ability_set_id` NULL to 360, with the C5 comment directly above it.
  3. `entity_templates_debug_area_lineup.sql`, the lineup 1570 row (about line 377): `ability_set_id` to 360, with the C5 comment. It stays passive through faction 1 and `is_stationary = true` (D-NR4, NX-09 runtime-trace.md § 4).
  4. Loot (D-NX8): new `Loot/Seed/loot_debug_area_creatures.sql` with `INSERT INTO loot_tables (loot_table_id, description) VALUES (40, 'Debug Area Straegis Titan (RECONSTRUCTED, NX-13)');` and `INSERT INTO loot (loot_id, loot_table_id, design_id, min_quantity, probability, max_quantity) VALUES (9160, 40, 2041, 1, 1, 1);`.
  5. `Worlds/Seed/spawnlist_debug_area_creatures.sql`, the spawn 14320 row (line 12): add `loot_table_id` to the end of its column list and `40` to the end of its values, with the C5 comment above it. Edit no other row (14321 is on the next line).
  6. `creatures/mod.rs`: in `titan_profile_today` (NX-17 created it), assert the Titan's `ability_ids` are `[3500, 3501, 3502, 3503]`, and name NX-13 in its doc comment. Edit no other test.
- **Tests:** fill `titan_set.rs`:
  1. live-DB `live_db_titan_picks_set_360`: template 79 and lineup 1570 resolve `ExplicitSet` with abilities 3500-3503 (copy the resolve call from the V1 `reference/` tests).
  2. live-DB `live_db_gallery_titan_stays_neutral`: gallery spawn 13306 keeps its neutral `aggression_override` and never acquires aggro (copy the V1 gallery guard); lineup 1570 keeps faction 1 and `is_stationary`.
  3. live-DB `live_db_titan_loot_table`: spawn 14320's `loot_table_id` is 40, table 40 holds exactly item 2041, and no other spawn of template 79 has a loot table.
- **Revert proof:** reverting the template 79 row fails test 1 and `titan_profile_today`; reverting the spawn row fails test 3.
- **Lane:**
  1. fmt `-p cimmeria-cell`
  2. clippy `-p cimmeria-cell --all-targets -- -D warnings`
  3. `pwsh tools/build-lane/live-db-test.ps1 titan`
  4. `pwsh tools/build-lane/live-db-test.ps1 debug_area`

### NX-14 Titan damage phase

- **Agent:** rust-gameserver-dev. **Host:** windows. **Depends:** NX-10 (Done). Dispatch now. No seed dependency: the tests build the NPC with known abilities in memory.
- **Branch:** `npc-combat-v1-1/NX-14-titan-phase`. **Worktree:** `nx-14`.
- **Commit:** `feat(cell-combat): Straegis Titan damage phase at half health (NX-14)`
- **Spec (kit-spec.md § 5):**
  - New `npc_ai/titan/mod.rs`. A `TitanState { phase: Phase, tasker: Option<tasker::Tasker> }`, stored as an NPC extension (follow how `pet` stores its state). `Phase` is `S` or `D`. The mechanic applies only to an NPC whose known abilities include 3502.
  - `pub(crate) fn ability_allowed(space_mgr: &SpaceManager, npc: &Entity, id: i32) -> bool`: true for a non-Titan; in phase `S`, false for 3502 and 3503; otherwise `tasker::allowed(state, id, now)`.
  - `pub(crate) async fn tick_phase(npc_id, tx, space_mgr)`, in `titan/phase.rs`: when the phase is `S` and `health * 2 <= max_health`, switch to `D` once, log `creature_stance_changed` (C7: target `npc.creature`, `info!`, `template_id`, `template_name`, `entity_id`, `from "S"`, `to "D"`, `cause "health_below_50"`), and send `onSequence` 3034 with `wire_ledger::send(npc_id, ON_SEQUENCE, args, WireRoute::SelfAndWitnesses, WireCtx::new("titan").reason("phase_transition"), tx, space_mgr)`. Build the 28 bytes the way `abilities/death/side_effects.rs` `send_death_sequence` does, with the NPC as both source and target.
  - `pub(crate) fn on_reset(space_mgr, npc_id, cause: &'static str)`: phase back to `S`, tasker cleared; log `creature_stance_changed` (`from "D"`, `to "S"`) only if the phase was `D`.
  - Stub `titan/tasker.rs`: `pub(crate) struct Tasker { pub point: <the entity position type>, pub created_at: std::time::Instant }` and `pub(crate) fn allowed(_state: &TitanState, _id: i32, _now: Instant) -> bool { true }`, with `//! NX-15a fills this.`
- **Edits (one line each):** `npc_ai/mod.rs` declares `mod titan;`. `ability_select.rs` adds `&& super::titan::ability_allowed(space_mgr, npc, id)` next to each `super::pet::ability_allowed` check in `choose_npc_ability` (about line 81) and `choose_npc_ability_within_reach` (about lines 170 and 185). `fight.rs` calls `super::titan::tick_phase(npc_id, tx, space_mgr).await;` right after `sync_combat_stance` (about line 75). `leash/mod.rs` `arrive` (about line 187) calls `on_reset(.., "leash_reset")` where it restores health. `abilities/death/mod.rs` `apply_death_transition` (line 59) calls `on_reset(.., "death")`. `creatures/stance.rs` gets a `//!` line pointing at `titan/tests.rs`.
- **Tests** in `titan/tests.rs`, no DB, built on the crate's existing npc_ai test fixtures: `titan_switches_phase_once_at_half_health`, `titan_phase_does_not_repeat`, `phase_s_blocks_tasker_abilities` (and a non-Titan is never blocked), `phase_resets_on_leash_and_death`.
- **Revert proof:** removing the switch, the `ability_select` lines or a reset call fails a named test.
- **Lane:**
  1. fmt `-p cimmeria-cell-combat`
  2. clippy `-p cimmeria-cell-combat --all-targets -- -D warnings`
  3. nextest `-p cimmeria-cell-combat titan`
  4. nextest `-p cimmeria-cell-combat npc_ai` (nothing else regresses)

### NX-15a Tasker rules

- **Agent:** packet-coder. **Host:** windows. **Depends:** NX-14 in the integration branch.
- **Branch:** `npc-combat-v1-1/NX-15a-tasker-rules`. **Worktree:** `nx-15a`.
- **Commit:** `feat(cell-combat): Straegis Titan tasker rules, RECONSTRUCTED (NX-15a)`
- **Files:** `crates/cell-combat/src/cell/service/npc_ai/titan/tasker.rs` (replace the NX-14 stub; keep its `Tasker` struct and the `allowed` signature); `creatures/tasker.rs` (a `//!` line pointing at `titan/tasker.rs`).
- **Do:** pure functions, no I/O, no async:
  - constants `TASKER_ARM_S: f32 = 4.6`, `TASKER_RADIUS_M: f32 = 8.0`, `TASKER_EXPIRE_S: f32 = 20.0`, each with a doc comment (arm = the `Str-TitanCreateTasker` duration, NX-05; the other two RECONSTRUCTED);
  - `allowed(state, id, now)`: 3502 only when `state.tasker` is `None`; 3503 only when it is `Some` and at least `TASKER_ARM_S` old; any other id true;
  - `record(state, point, now)` (sets the tasker; never replaces a live one), `clear(state)`, `expire(state, now) -> bool` (clears and returns true once older than `TASKER_EXPIRE_S`);
  - `targets_in_radius(center, candidates: &[(u32, <position type>)]) -> Vec<u32>`: ids within `TASKER_RADIUS_M`, horizontal (x/z) distance.
- **Tests** (no DB, in a `#[cfg(test)] mod tests` at the end of `tasker.rs`): `tasker_detonates_once_at_its_point`, `tasker_hits_only_targets_in_radius` (7.9 m in, 8.1 m out), `tasker_clears_on_titan_death`, `only_one_tasker_per_titan`, `detonate_waits_for_arm_time`, `tasker_expires`. Use `Instant::now()` plus `Duration` offsets; never sleep.
- **Revert proof:** each test fails when its rule is removed.
- **Lane:**
  1. fmt `-p cimmeria-cell-combat`
  2. clippy `-p cimmeria-cell-combat --all-targets -- -D warnings`
  3. nextest `-p cimmeria-cell-combat tasker`

### NX-15b Tasker cast hook

- **Agent:** rust-gameserver-dev. **Host:** windows. **Depends:** NX-15a in the integration branch.
- **Branch:** `npc-combat-v1-1/NX-15b-tasker-cast`. **Worktree:** `nx-15b`.
- **Commit:** `feat(cell-combat): Straegis Titan tasker creates and detonates (NX-15b)`
- **Do:**
  1. New `npc_ai/titan/cast.rs` with `pub(crate) async fn on_npc_cast(npc_id, ability_id, target_id, tx, space_mgr)`, re-exported from `titan/mod.rs` (`mod cast; pub(crate) use cast::on_npc_cast;`).
  2. In `fight.rs`, after the `let fired = ...` block (about lines 458-477), when `fired` is true call `super::titan::on_npc_cast(npc_id, chosen_ability, target_id, tx, space_mgr).await;`.
  3. 3502: `tasker::record` the target's position, then log `tasker_created` (C7: `template_id`, `template_name`, `entity_id`, `ability_id`, `ability_name`, the position).
  4. 3503: gather alive, hostile players from `space_mgr.all_player_entity_ids()` with their positions, take `tasker::targets_in_radius`, and apply effect 9174 to each through `apply_damage_to_target` (`abilities/damage_apply/mod.rs:68`; widen it from `pub(super)` to `pub(crate)`, through a re-export if its module is private). It takes an `AbilityDef`: pass a clone of ability 3503's def with `effect_ids = vec![9174]`, and a fresh `effect_seq` per target. Log `tasker_detonated` with `targets_hit`, then `tasker::clear`.
  5. On each fight tick, `tasker::expire`; an expiry logs one `debug!` line.
- **Tests** in `titan/tests.rs` (async, no DB, the crate's npc_ai fixtures): `detonate_damages_players_in_radius_only` (two players, one inside, one outside), `create_then_detonate_clears_the_tasker`.
- **Revert proof:** removing the fight.rs hook fails both tests.
- **Lane:**
  1. fmt `-p cimmeria-cell-combat`
  2. clippy `-p cimmeria-cell-combat --all-targets -- -D warnings`
  3. nextest `-p cimmeria-cell-combat titan`
  4. nextest `-p cimmeria-cell-combat damage_apply`

---

## Wave 3: Horden, the Titan suite, lab prep and regression (4 packets, on the integration branch)

**Merge order:** NX-17, NX-16, NX-20, NX-19. NX-17 is Ready and runs before wave 2 ends; it merges after V2 **NR-03**, because both edit `docs/content/debug-area.md`. NX-16 and NX-20 need wave 2 in. NX-19 is last, so its checklist cites the merged state. The wave review covers all four. NX-18 is Done (not needed): D-NX4 accepts "<Unknown Ability>" (amended by D-NX13: NX-32b serves their definitions).

### NX-17 Horden 983 Bite (RECONSTRUCTED, invisible)

- **Agent:** packet-coder. **Host:** windows. **Depends:** D-NX1, D-NX2 (decided); NX-06 (integrated); **V2 NR-03 in the integration branch**. Cut it at the integration head after NR-03 merges.
- **Branch:** `npc-combat-v1-1/NX-17-horden`. **Worktree:** `nx-17`.
- **Commit:** `feat(seeds): Horden bites, RECONSTRUCTED and invisible (NX-17)`
- **Owner decision (D-NX2):** Horden gets **983 Bite** as a RECONSTRUCTED creature melee. It has no animation (G1), so the bite is invisible on the client. That is accepted.
- **Files (edit only these):**
  - new `db/resources/Abilities/Seed/ability_sets_horden.sql`, with its `\ir` line directly after `\ir resources/Abilities/Seed/trainer_abilities.sql` (about line 286);
  - `Entities/Seed/entity_templates.sql`: the template 72 row only (about line 115). Leave lineup 1558 NULL;
  - `Effects/Seed/effects.sql`: the effect 1092 row only;
  - `Effects/Seed/effect_nvps.sql`: new rows 488-489 only;
  - `creatures/horden.rs` (the NX-03 stub), and the `creature_profiles_today` test in `creatures/mod.rs`;
  - `docs/analysis/npc-combat-v1-1/evidence-registry.md` (the Horden rows);
  - `docs/content/debug-area.md` (the Z13 Horden row, and the gallery row for spawn 13310 if it mentions combat).
- **Do:**
  1. `INSERT INTO ability_sets (ability_set_id, description) VALUES (361, 'Horden (RECONSTRUCTED, NX-17)');` and `INSERT INTO ability_set_abilities (ability_set_id, ability_id) VALUES (361, 983);`.
  2. Template 72: `ability_set_id` NULL to 361, with the C5 comment naming D-NX2 and NX-17.
  3. Effect 1092: its last column `script_name` goes from NULL to `'MeleePhysicalDamage'`. Nothing else in the row changes.
  4. NVPs `(488, 1092, 'HealthDamage', '15')` and `(489, 1092, 'FocusDamage', '125')`, RECONSTRUCTED from the effect text `-125F -15H` (D-NC2). Each changed or new row gets the C5 comment. V2 NR-14 and NR-22 reuse this edit and never repeat it.
  5. In `creatures/mod.rs`, replace `creature_profiles_today` (about lines 110-119) with two tests: `titan_profile_today` (the Titan's `ability_ids` are empty; doc comment "NX-13 gives it set 360") and `horden_profile_today` (Horden's `ability_ids` are `[983]`; doc comment naming NX-17). NX-13 later edits only the Titan one.
  6. List every spawn of template 72 in the report (expected: Z13 14321 and gallery 13310). Gallery 13310 stays neutral through `aggression_override` 3.
  7. Registry and debug-area rows: the attack is RECONSTRUCTED (983 Bite, D-NX2) and plays with no animation (G1); sound UNRESOLVED (G2). On the Z13 row, replace "Holds fire: no abilities (D-NC1)" with "Bites (983, RECONSTRUCTED; no animation, G1)".
- **Tests:** in `creatures/horden.rs` `mod live_db`, in the V1 `reference/scavdog.rs` shape:
  1. `live_db_horden_picks_set_361`: template 72 resolves `ExplicitSet` with ability 983 only.
  2. `live_db_horden_bites_never_592`: spawn Horden with `fight_space`, aggro a test player, step until it casts; every cast is 983, never 592, and the player loses health.
  3. `live_db_gallery_horden_stays_neutral`: gallery spawn 13310 never acquires aggro (copy the V1 gallery guard).
- **Revert proof:** reverting the template 72 row fails tests 1 and 2 and `horden_profile_today`; reverting the 1092 `script_name` and NVPs fails test 2 (no damage).
- **Lane:**
  1. fmt `-p cimmeria-cell`
  2. clippy `-p cimmeria-cell --all-targets -- -D warnings`
  3. `pwsh tools/build-lane/live-db-test.ps1 horden`
  4. `pwsh tools/build-lane/live-db-test.ps1 debug_area`
  5. R6 on both docs.

### NX-16 Titan reference tests and docs

- **Agent:** packet-coder. **Host:** windows. **Depends:** wave 2 and NX-17 in the integration branch.
- **Branch:** `npc-combat-v1-1/NX-16-titan-reference`. **Worktree:** `nx-16`.
- **Commit:** `test(npc-combat): Straegis Titan reference suite (NX-16)`
- **Files:** `creatures/titan.rs`; `docs/analysis/npc-combat-v1-1/evidence-registry.md` (the Titan rows and § Runtime results); `docs/content/debug-area.md` (the Z13 Titan row).
- **Tests** in `titan.rs` `mod live_db`, in the V1 `reference/scavdog.rs` shape (`fight_space`, `spawn` with template 79):
  1. `live_db_titan_fights_with_its_own_kit`: aggro a test player, step until it casts; every cast is in 3500-3503, never 592.
  2. `live_db_titan_melee_in_reach_ranged_outside`: at 2 m the first cast is 3500; at 20 m it is 3501.
  3. `live_db_titan_holds_tasker_until_half_health`: at full health no cast is 3502 or 3503; after setting health to 40% of max, a 3502 cast appears within the cooldown window.
  4. `live_db_titan_sends_its_sequences`: a 3500 cast emits sequence 3030 in its `onSequence` (`use_ability/sequence.rs`).
- **Docs:** registry rows for the ability, effect, event-set, phase and tasker fields (classes as in kit-spec.md); the Z13 Titan row says it fights with a RECONSTRUCTED kit, switches phase at 50% and drops item 2041 at spawn 14320. R6 on both.
- **Revert proof:** reverting NX-13 fails test 1; pointing 3500 at another event set fails test 4.
- **Lane:**
  1. fmt `-p cimmeria-cell`
  2. clippy `-p cimmeria-cell --all-targets -- -D warnings`
  3. `pwsh tools/build-lane/live-db-test.ps1 titan`

### NX-20 V1 regression verify

- **Agent:** packet-coder (verify only). **Host:** windows. **Depends:** wave 2 in the integration branch.
- **Branch:** `npc-combat-v1-1/NX-20-v1-regression`. **Worktree:** `nx-20`.
- **Commit:** `test(npc-combat): V1 reference suite unchanged by V1.1 (NX-20)`
- **Files:** `creatures/v1_regression.rs` only.
- **Do:**
  1. Run the V1 suites unchanged: `live-db-test.ps1 debug_area_combat`, nextest `-p cimmeria-cell-world combat_profile`, `-p cimmeria-cell-combat` and `-p cimmeria-cell npc_ai`.
  2. Add `live_db_v1_reference_sets_unchanged`: templates 4, 24, 76, 159, 160, 1380 and 1381 keep their V1 sets (221, 559, 1433 and set 4), and no V1.1 ability id (3500-3509) appears in them.
  3. A failure on current code keeps the assertion, marks it `#[ignore = "NX finding: <one line>"]` and returns `done` with the finding.
- **Revert proof:** changing any V1 set fails the test.
- **Lane:** fmt and clippy `-p cimmeria-cell`, then the runs in step 1.

### NX-19 Lab prep and UAT checklist

- **Agent:** packet-coder (docs only, plus an optional drill template). **Host:** windows. **Depends:** NX-16, NX-17 and NX-20 in the integration branch.
- **Branch:** `npc-combat-v1-1/NX-19-lab-prep`. **Worktree:** `nx-19`.
- **Commit:** `docs(npc-combat): V1.1 lab UAT checklist (NX-19)`
- **Files:** new `docs/analysis/npc-combat-v1-1/uat-checklist.md`. If the drill clone is needed: `Entities/Seed/entity_templates_debug_area_creatures.sql` (template 1390), spawn 14322 in `spawnlist_debug_area_creatures.sql`, and a new `creatures/titan_drill.rs`.
- **Do:**
  1. Graded rows (expected, server evidence, client evidence, class) for:
     - the Titan: idle, aggro, melee, ranged, the 50% transition (sequence 3034), create tasker, detonate tasker (`tasker_detonated targets_hit`), hit, death, respawn, loot (item 2041);
     - the kit-spec § 7 limitations as their own rows: melee reach against the 4.2 m half-width, "<Unknown Ability>" in the combat log, the beam's aim, `DIdle1` selection;
     - Horden: rendering, then the invisible 983 Bite: damage lands with no attack animation.
  2. Give each row its screenshot beat (D-NX7: `lab_screenshot` with `image: true` at aggro, each cast, 50% health and death), and mark the rows the owner signs off in the watch session.
  3. Lab gotchas from V1 W4: the world name is `DebugArea`; `/gmsethealth` fails, so refill health by death and Release; stand 4-6 m off targets; the driver reads chat unless it gets `image: true`.
  4. The kill path: look for a GM or `.`-console kill the lab account holds. If none exists, add template 1390, a level-1 clone of 79 with set 360 and a small health pool, as Debug Area spawn 14322, pinned by `live_db_titan_drill_spawns` in `titan_drill.rs`.
- **Lane:** if 1390 is added: fmt, clippy and `live-db-test.ps1 titan`. R6 on the checklist.

---

## Wave 4: lab UAT (ask first)

NX-30 and NX-31 run in **one** lab session (one lease, one login), only after the orchestrator asks "may I use the lab now?" and gets a yes (D-NX10). Both are BlockedDependency on NX-19. The orchestrator runs the `lab-uat` skill with a Haiku `lab-driver`, briefed with the NX-19 checklist and its gotchas. The driver takes `lab_screenshot` with `image: true` at each beat (D-NX7, decided). The orchestrator grades each row against `logs/combat.log` and `logs/server.log`, never on the driver's word, and books the owner's watch session for the animation and VFX sign-off.

| Packet | Rows | Pass bar |
|---|---|---|
| NX-30 Titan | NX-19 Titan rows | Every server row PASS. Animation and VFX rows graded from the screenshots and the owner's watch; sound NOT VERIFIED (G3). |
| NX-31 Horden | NX-19 Horden rows | Rendering graded from screenshots; 983 Bite damage graded from the server log and combat text (no animation, G1) |

- **Output:** `docs/analysis/npc-combat-v1-1/lab-results.md` (CRLF), in the V1 `w4-lab-results.md` shape, written by a packet-coder from the orchestrator's graded notes.
- **NX-32:** fix packets cut by the architect from failed rows, one per finding, under the rules above.

## Wave 5: campaign review and close-out

### NX-40 Campaign review loop

The `campaign-packet` skill § 4 loop runs on `npc-combat-all/pr2-integration` (worktree `npc-pr2`) before PR 2 opens, over everything V1.1 integrated (V2's NR-50 may run in the same pass). It checks the docs against the behaviour, the decisions against the code, the registry against the lab results, and the links and `<!-- gen: -->` blocks. Fixes go to one fresh packet-coder in `npc-pr2` and ship inside PR 2.

### NX-41 Close-out

- **Agent:** documentation-writer. **Host:** windows. **Depends:** NX-40 `ship`.
- **Branch:** `npc-combat-v1-1/NX-41-close-out`. **Worktree:** `nx-41`.
- **Commit:** `docs(npc-combat): V1.1 close-out (NX-41)`
- **Files:** `docs/gap-analysis*` (the NPC combat rows); `docs/project-status.md`; `docs/guides/unified-uat.md` (the owner's remaining UAT: the D-NX7 sign-off, and sound if a bank ever appears); this campaign's README and RESUME.
- **Do:** state plainly what works, what was verified in the lab, and what is RECONSTRUCTED or blocked by G1-G4. Run `python tools/docs-gen/regen.py --check` and never hand-edit a gen block. R6 on every file.
- `ops` retires every worker worktree, the orchestrator empties `.claude/state/active-campaign`, and `ops` posts a board handoff.
