# Work packets, Addendum 8: wave J3, the male and female Staff Jaffa slice

The first runtime checkpoint of Addendum 8 (owner priority P2, 2026-12-12): V16 plus the J3 Staff Jaffa vertical slice with real male and female Staff Jaffa. Waves J4-J8 are in [work-packets-ad8-j4.md](work-packets-ad8-j4.md). Rules R1-R13 and the shared contract are in [work-packets-ad8.md § 2-3](work-packets-ad8.md#2-rules-copy-into-every-brief-packet-coder-skips-claudemd); every packet below inlines the ones it needs. Decisions: [README § Decisions](README.md#decisions) (D-NM99..D-NM114) and [addendum-8-gate.md](addendum-8-gate.md). Ledger: [addendum-8-ledger.md](addendum-8-ledger.md).

Baseline: `origin/main` `175dc5f33` (NM-J25 #2330). Ids continue at `NM-J31`. Worktrees: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/j3-<id> nm-<id>` (ops creates them). Reports: `<worktree>\.claude\reports\npc-combat-master\<packet>-<role>.md`.

## 1. Waves, PR mode, merge order

| Wave | Packets | Gate | PR mode | Merge order |
|---|---|---|---|---|
| **J3a Fixtures and switch (first)** | NM-J31, J32, J33, J38 | J31 and J38 **Ready now**. J32 stacks on J31. J33: BlockedDependency on #2329 (NM-J23) and #2331 (NM-J26) merging | one PR per packet | J31, then J32 (restacked by `ship.ps1`); J33 after #2329 and #2331; J38 any time |
| **J3b Lab checkpoint** | NM-J34 (lab run V17), NM-J35 (results), NM-J36-&lt;row&gt; (fixes, rolling), NM-J37 (general D-NM102 enable) | J3a merged and a lab server built from that main SHA; **J34 needs the owner's fresh yes and a lease (OD-9)** | J34: no PR (driver session). J35: one docs PR. Each J36 cut: one PR. J37: one PR | J34, then J35; each J36 merges, then its row reruns in the next J34 session; J37 last |
| J4-J8 | [work-packets-ad8-j4.md](work-packets-ad8-j4.md) | BlockedDependency on the J3 checkpoint (NM-J35 merged with no open FAIL row, or the owner accepts the rest) | per wave there | per wave there |

J3a has four small packets, so one packet-reviewer holds the wave at its boundary (campaign-packet § 4). The owner's rule "fix defects before expanding" (P2) is the J3 to J4 gate: no J4-J6 code packet starts while a J3 lab row is FAIL, unless the owner accepts that row as a known limitation.

What overlaps and is coordinated (P2 "coordinate overlapping tests"): V16's Jaffa rows (templates 34, 1380, 1381 at 2 m and 15 m) are the same attempts as the J3 rows L04 and L05, so one session records both; V16's non-Jaffa rows ride in session S3 (§ 5.4). The turn measurements of J19 (M1, M7, M8) run in the same session as L09.

## 2. Rules for these packets (inline in every brief; packet-coder skips CLAUDE.md)

1. **Host and shell.** `Host: windows`. PowerShell 7 only, never Bash. Begin every command with `Set-Location <worktree>;`. Absolute paths everywhere; `[IO.File]` with a relative path writes into the main checkout.
2. **Build lane.** Never run `cargo` directly. Compiles: `pwsh tools/build-lane/lane.ps1 cargo <args>`. Live-DB tests: `pwsh tools/build-lane/live-db-test.ps1 <filter>` (it reloads this worktree's own `sgw_<name>` database from the seeds). Run every lane call in the foreground and read its output; do not rerun to read it.
3. **Lane order.** fmt, then `clippy --all-targets -- -D warnings`, then `nextest run`, each `-p <crate>`; then the live-DB filter the packet names; then `lane.ps1 cargo nextest run -p cimmeria-test-support sentinel_lint` and `lane.ps1 cargo nextest run -p cimmeria-server target_scan`. At most 5 fix rounds per check, then stop and return `failed`.
4. **Tests.** Each test's doc comment says what reverting the change does to it. Revert proof: edit the runtime change out by hand (never `git stash`), run, copy the failing test name and assertion into the report, restore, rerun green.
5. **File caps.** Soft cap 500 lines, hard cap 700; a new file is at most 400. `fight.rs` is 615 lines at `175dc5f33`; J33 may add at most 5 net lines to it.
6. **Seeds only.** Rows go in `db/resources/<Area>/Seed/`; no `db/scripts/*.sql`, no one-off UPDATE. Wave J3 may add seed rows (J31 only).
7. **Docs.** Files under `docs/` are CRLF: write with `[IO.File]::WriteAllText('<abs>', ($text -replace "`r?`n", "`r`n"), [Text.UTF8Encoding]::new($false))`, or Edit a file that is already CRLF. Never hand-edit a `<!-- gen:NAME -->` block. `docs/gameplay/npc-ai.md` changes net 0. No IPs, credentials, account or character names; use template, entity and spawn ids.
8. **Labels.** Every stated rule or cause carries one: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED, TEST ONLY / NOT TESTED LIVE, ARCHITECT RULING (id), OWNER DECISION (id, date). "Server sent" is never written as "client played".
9. **Git.** Edit only the files the packet names. Commit locally with the packet's subject and the attribution lines your brief gives. No push, no `git stash`, no `git worktree prune`, no rebase.
10. **Report and return.** The report lists files changed (net lines), every lane call and its result, the revert proof, open questions, and what is research, implemented, tested, observed and accepted. Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`.
11. **Lab.** No J3a packet touches the lab, a lease, a running client or the colo. Only NM-J34 uses the lab, through a Haiku `lab-driver` the orchestrator briefs; workers never drive.
12. **Settled.** Do not reopen D-NM58, D-NM59, D-NM60, D-NM63, OD-8, D-NM89, D-NM91 or D-NM95. Reach stays 4.07 and leash 50 + 5 (D-NM73). Do not raise `NPC_TURN_RATE_UNITS_PER_SEC` (D-NM90). Do not change Goa'uld, pet or scripted combatants (D-NM103).

## 3. Contract

### 3.1 Fixture ids (ARCHITECT RULING D-NM112)

| Id | What | Values |
|---|---|---|
| Template 1382 | `DebugArea J3 TEST Staff Jaffa Female` | Template 129's `body_set` and `components` (Standard Jaffa Female) plus `WP-Jaffa.WP_Staff_Plasma_4A`; event set 570, level 5, faction 10, `name_id` NULL, ability set 4 (584 ranged, 710 melee), respawn 20, `use_cover` false, aggro 28. RECONSTRUCTED debug clone (no original female Staff template is known); debug-only. |
| Template 1383 | `DebugArea J3 TEST Staff Jaffa Cover` | Template 1380 unchanged except `template_name` and `use_cover` true. The walk-fire fixture (D-NM102). |
| Spawn 14305 | `DebugArea_J3_StaffF`, template 1382 | (175, 18.13, -1025), heading 1.5708, world 1300, respawn 20 |
| Spawn 14306 | `DebugArea_J3_StaffCover`, template 1383 | (170, -6.90, -725), heading 1.5708, world 1300, respawn 20 |

The positions were checked on 2026-12-12 against `ihpet_crater_light.nav` with `nav_inspect --probe` (both `ok`, component 17, the same component as 14303) and against the NM-F05 layout guard rule `max(40, R(a) + R(b) + 2)` with R = 28 (margins 5.7 m to 13622 and 12.2 m to 14344; nearest spawn of any kind 60.7 m and 56.0 m). 14306 lies about 10 m from the cover cluster of groups 130000314 and 130000315. TEST ONLY / NOT TESTED LIVE.

Both templates are debug clones: the template name carries `J3 TEST` so a lab frame and the server log tell them from production (D-NM107). Neither gets a C17 row; the registry lists them as debug clones.

### 3.2 Hybrid walk-fire switch (ARCHITECT RULING D-NM113, from OWNER DECISION D-NM102, 2026-12-12)

The owner's conditions, in order: the correct ranged weapon mode is active; the NPC faces and aims at the target; line of sight and attack requirements are met; the presentation works; no incompatible locomotion. The server can check the first three. "Presentation works" and "no incompatible locomotion" are client facts, so the server keeps the gate behind an off-by-default switch until lab row L12 passes; NM-J37 then enables it generally.

```rust
// crates/cell-combat/src/cell/service/npc_ai/walk_fire.rs (new, at most 150 lines)
pub const ENV_VAR: &str = "CIMMERIA_HYBRID_WALK_FIRE";
/// J26 rounds the reach to whole metres; the client may flip to melee mode inside this window.
pub(super) const CLIENT_MODE_MARGIN_M: f32 = 0.5; // RECONSTRUCTED
pub(super) struct WalkFireCheck {
    pub ranged_only: bool, pub mode: EngageMode, pub intent: TacticalIntent, pub role: AbilityRole,
    pub dist_m: f32, pub client_melee_m: i32, pub in_range: bool, pub has_los: bool,
    pub faces_target: bool, pub has_ability: bool,
}
#[derive(Debug, PartialEq, Eq)]
pub(super) enum WalkFire { Fire, Hold(&'static str) }
pub(super) fn walk_fire(c: &WalkFireCheck, hybrid_switch_on: bool) -> WalkFire;
pub(super) fn hybrid_walk_fire_enabled() -> bool;
```

Upstream shapes it reads (copy into the J33 brief):

- J22 (merged): `EngageMode {None, Ranged, Melee, Hybrid}`, `TacticalIntent {RangedEngage, MeleeEngage}`, `cover_band(..) -> CoverBand {intent, attack_range, in_range, skip_cover, keeps_band}` in `npc_ai/tactical_profile.rs`.
- J23 (#2329): `pub(super) enum AbilityRole {AttackRanged, AttackMelee, Support, Passive, Unknown}` and `pub(super) fn ability_role(def: Option<&AbilityDef>, space_mgr: &SpaceManager) -> AbilityRole` in `tactical_profile.rs`.
- J26 (#2331): `pub fn npc_melee_range_m(&self, npc: &CellEntity) -> i32` on `SpaceManager` (`crates/cell-world/src/cell/space_manager/npc_melee_range.rs`): the template's `npc_melee_reach` floored at 1.0 m (else 3.0 m), rounded to whole metres; reach 4.07 gives 4. The client enters melee mode when the 3D distance to its target is at most that value (ORIGINAL CLIENT VERIFIED, `re/jaffa-weapon-mode.md`).
- Switch pattern: `crates/cell-combat/src/cell/combat/engage_music.rs` (`ENV_VAR`, `parse_enabled(Option<&str>) -> bool` accepting `1`, `true`, `yes`; an INFO row when read).

### 3.3 Evidence records the lab plan uses (CURRENT CIMMERIA IMPLEMENTATION; no new instrumentation)

| Record | Target and event | Join |
|---|---|---|
| AI launch | DEBUG `npc_ai` `event="ai_cast_link"` (J25): `npc_id`, `target_id`, `ability_id`, `cast_id`, `tactical_intent` | `(npc_id, cast_id)` |
| Cast phases | `abilities.lifecycle` `event=cast_phase`: phases `warmup`, `ability_end`, `source_sequence`, `stat_update`; fields `cast_trace`, `cast_id`, `caster_id`, `ability_id`, `target_id` | `cast_id` |
| Hit sequence | `abilities.sequence` `event=effect_hit` (no `cast_id`; join by caster, target and time) | time window |
| Wire send | `abilities.wire` `event=wire_sent`, one row per send (onSequence 3154 ranged, 346 melee; hit 263/309-312) | time window |
| Walk fire | `npc_ai` outcome `attack_while_walking`; DEBUG `npc_ai` `event="walk_fire_held"` with `reason` (J33) | `npc_id` |
| Mode switch | INFO `npc_ai` `event="walk_fire_mode"`, `enabled` (J33) | once per cell start |
| Client receipt | `client.ue3.log` lines and the lab `packet_tap` (method 22 melee range, onSequence ids) | time |
| Presentation | `lab_screenshot` frames or a frame burst | time |

## 4. Wave J3a packets

### 4.1 NM-J31 Seed the female Staff Jaffa and the walk-fire fixture

- **Host:** windows. **Agent:** packet-coder (load the `seed-change` skill first). **Wave:** J3a. **Status:** Ready. **Depends:** none.
- **Worktree:** `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/j3-j31 nm-j31`. **Commit subject:** `feat(debug-area): a female Staff Jaffa and a cover Staff Jaffa test fixture (NM-J31, D-NM112)`.
- **Rules:** § 2 items 1-11. Crate for the lane: `cimmeria-cell-catalog` (pin) and `cimmeria-cell` (layout guard).
- **Contract:** § 3.1 (copy the table into the brief).
- **Write:**
  1. `db/resources/Entities/Seed/entity_templates_debug_area_reference.sql`: two rows after 1381, using the same column list as the 1380 row. 1382 copies 1380's row with `body_set` `'BS_JaffaFemale.BS_JaffaFemale'`, `components` `'{AR_J_Standard.AR_JM_SB1_SH100,AR_J_Standard.AR_JM_SG1_SG100,AR_J_Standard.AR_JM_SH1_SH100,AR_J_Standard.AR_JM_SL1_SS100,AR_J_Standard.AR_JM_ST1_ST100SS100SP100,BS_JaffaFemale.BS_JF_Boots_00,BS_JaffaFemale.BS_JF_Hands_00,BS_JaffaFemale.BS_JF_Head_00,BS_JaffaFemale.BS_JF_Legs_00,BS_JaffaFemale.BS_JF_Torso_00,WP-Jaffa.WP_Staff_Plasma_4A}'`, `name_id` NULL, `template_name` `'DebugArea J3 TEST Staff Jaffa Female'`. 1383 copies 1380's row with `template_name` `'DebugArea J3 TEST Staff Jaffa Cover'` and `use_cover` true. Change the reserve comment to "Reserve 1384-1389"; add a comment line: "1382-1383: NM-J31 debug clones (D-NM112), RECONSTRUCTED, TEST ONLY".
  2. `db/resources/Worlds/Seed/spawnlist_debug_area_reference.sql`: rows 14305 and 14306 per § 3.1, same column list as 14303; reserve comment "Reserve 14307-14319". Leave the `setval` line as it is.
  3. `db/resources/Entities/Seed/npc_aggro_presentation.sql`: `(1382, 792, 1001)` and `(1383, 792, 1001)`, next to the 1380 and 1381 rows.
  4. `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/layout_guard.rs`: add `(14305, 14306)` to `COMBAT_SPAWNS` with the comment `// NM-J31 J3 fixtures`; change the count assertion from 48 to 50 and its comment and message to "52 registry spawns minus 2 neutral".
  5. `crates/cell-catalog/src/cell/spawner/tests/live_db_npc_seed_pins.rs`: a test `npc_seed_pins_j3_staff_jaffa_fixtures` in the existing `live_db` style (`require_db_or_skip`). It asserts: 1382 has `body_set` `BS_JaffaFemale.BS_JaffaFemale`, ability set 4, `use_cover` false, and components containing `WP-Jaffa.WP_Staff_Plasma_4A`; 1383 has `body_set` `BS_JaffaMale.BS_JaffaMale`, ability set 4 and `use_cover` true; spawn 14305 uses template 1382 and spawn 14306 template 1383; both templates have an `npc_aggro_presentation` row `(792, 1001)`. Query the columns directly if the `template()` helper does not return them.
  6. Docs (CRLF): `docs/analysis/npc-combat-master/debug-area/spawn-registry.md`: two rows in the "Z12 combat reference" table, heading "(spawns 14300-14306)", and the line `- Z12 reference: 14303-14306.`. `docs/content/debug-area.md` line 71: "templates 1380-1383; 1384-1389 reserved"; two rows after the `DebugArea_Ref_JaffaLieutenant` row (about line 687), same columns: `DebugArea_J3_StaffF` 14305, 1382, set 4, 584 and 710, "J3 female Staff Jaffa, debug clone (D-NM112)", and `DebugArea_J3_StaffCover` 14306, 1383, set 4, 584 and 710, "J3 walk-fire fixture, `use_cover` true (D-NM113)". `docs/analysis/npc-combat-master/registry/jaffa-roster-b.md` § 5 (V10): one bullet per template, "Category: Debug clone (NM-J31, D-NM112); not a C17 row".
- **Tests:** live-DB (the pin) and unit (the layout guard). Revert proof: delete the 14305 row and run `layout_guard_no_non_group_pair_overlaps`; it fails with "registry spawns missing from the seeds: [14305]". Restore and rerun green.
- **Lane:** `fmt` and `clippy` for `-p cimmeria-cell-catalog` and `-p cimmeria-cell`; `lane.ps1 cargo nextest run -p cimmeria-cell layout_guard`; `live-db-test.ps1 npc_seed_pins_j3`; then rule 3's sentinel and target-scan calls.
- **Stop:** `layout_guard_every_hostile_spawn_is_on_the_navmesh` fails for 14305 or 14306 → do not move them; return `blocked` with the message (the architect re-places them).

### 4.2 NM-J32 Player stops for the J3 fixtures

- **Host:** windows. **Agent:** packet-coder. **Wave:** J3a. **Status:** BlockedDependency (stacks on NM-J31; ops creates the worktree from `npc-combat-master/j3-j31` with `git worktree add`, or after J31 merges).
- **Worktree:** branch `npc-combat-master/j3-j32`, worktree `nm-j32`. **Commit subject:** `test(debug-area): on-mesh player stops for the J3 Staff Jaffa fixtures (NM-J32)`.
- **Rules:** § 2 items 1-11. Crate `cimmeria-cell`.
- **Goal.** The lab plan needs, for each J3 spawn (14303 male, 14304 Lieutenant, 14305 female, 14306 cover, 14361 template 34, 14363 Bull 82), one player stop at 2 m (melee) and one at 15 m (ranged) that are on the navmesh, in line of sight, and outside the aggro of every other hostile spawn, so the driver pulls one NPC at a time.
- **Write:** `crates/cell/src/cell/service/tests/npc_ai/debug_area/j3_stops.rs` (new, at most 200 lines) and one `mod j3_stops;` line in `debug_area/mod.rs`. Use the module's helpers (`world_records()`, `navmesh()`, `occluder()`, `xz`); skip with `eprintln!("SKIPPED: ...")` when the `.nav` or `.occ` file is absent, as `isolation.rs` does.
  - `fn stop_for(records, spawn_id, dist_m) -> Option<Vector3>`: try the eight bearings 0, 45 ... 315 degrees in that order; a candidate is `spawn + dist_m * (sin b, 0, cos b)` with y from `navmesh.get_height_near`; accept the first that (a) has a height, (b) has occluder line of sight to the spawn at eye height +1.6 m on both ends, and (c) is farther than `aggro_radius + 2` (default 18 + 2) from every other hostile world-1300 spawn (hostile = not `MobAggression::Neutral`), except a pull partner listed in `PULL_PARTNERS` (D-NM117).
  - Test `j3_stops_exist_for_every_staff_jaffa_fixture`: for each of the six spawns and both distances, `stop_for` returns `Some`; print each stop as `.gotolocation DebugArea <x> <y> <z>` to two decimals.
- **Docs (CRLF):** `docs/analysis/npc-combat-master/debug-area/spawn-registry.md`: a table "J3 player stops (NM-J32)" with the twelve `.gotolocation` lines the test prints. Run the test with `--no-capture` to read them.
- **Tests:** unit. Revert proof: move spawn 14305's x by +200 in the seed, rerun; the test fails because no stop has a height. Restore and rerun green.
- **Lane:** `fmt`, `clippy`, `lane.ps1 cargo nextest run -p cimmeria-cell j3_stops -- --no-capture`; rule 3's sentinel and target-scan calls.
- **Stop:** a spawn has no stop at some distance → return `blocked` with the spawn and distance (the architect moves the stop rule or the spawn).

### 4.3 NM-J33 Hybrid Staff Jaffa may fire while walking to cover, behind a switch (D-NM102)

- **Host:** windows. **Agent:** packet-coder. **Wave:** J3a. **Status:** BlockedDependency on #2329 (NM-J23) and #2331 (NM-J26) merged. Branch from `origin/main` after both merge.
- **Worktree:** `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/j3-j33 nm-j33`. **Commit subject:** `feat(npc): a hybrid Staff Jaffa may fire while walking to cover, behind CIMMERIA_HYBRID_WALK_FIRE (NM-J33, D-NM102)`.
- **Rules:** § 2 items 1-12. Crate `cimmeria-cell-combat`; `crates/server/src/main.rs` gets one doc-comment table row only.
- **Contract:** § 3.2 (copy it into the brief, with the OWNER DECISION D-NM102 text).
- **Today (CURRENT CIMMERIA IMPLEMENTATION, `fight.rs` at `175dc5f33`, lines 166-245):** after `route_via_cover`, `walking` is `route == CoverRoute::ToSlot`. The gate `if walking && !(ranged_only && in_range && has_los && chosen_ability.is_some() && faces_target(..)) { return; }` lets only ranged-only NPCs fire while walking. Hybrids (set 4) never do.
- **Write:**
  1. `npc_ai/walk_fire.rs` (new) and `npc_ai/walk_fire_tests.rs` (new); register both in `npc_ai/mod.rs` (`mod walk_fire;` and `#[cfg(test)] mod walk_fire_tests;`).
  2. `walk_fire(c, on)`, returning the first hold that applies, in this order: `!in_range` → `Hold("out_of_range")`; `!has_los` → `"no_los"`; `!has_ability` → `"no_ability"`; `!faces_target` → `"not_facing"`; `ranged_only` → `Fire` (today's behaviour, unchanged); `mode != Hybrid` → `"not_ranged_kit"`; `!on` → `"hybrid_switch_off"`; `intent != RangedEngage` → `"melee_intent"`; `role != AttackRanged` → `"not_ranged_role"`; `dist_m <= melee + CLIENT_MODE_MARGIN_M`, where `melee` is `client_melee_m` as f32 (2.0 when `client_melee_m <= 0`, the client default) → `"client_melee_mode"`; else `Fire`.
  3. `hybrid_walk_fire_enabled()`: a `OnceLock<bool>` filled from `std::env::var(ENV_VAR)` with the same parse as `engage_music::parse_enabled` (call it if it is reachable, else copy its three accepted values). On first fill, log `tracing::info!(target: "npc_ai", event = "walk_fire_mode", enabled = on)`. Under `#[cfg(test)]` a `thread_local! { static OVERRIDE: Cell<Option<bool>> }` and `pub(super) fn set_hybrid_walk_fire_for_test(v: Option<bool>)` take precedence.
  4. `pub(super) fn may_fire_walking(space_mgr: &SpaceManager, npc_id, target_id, chosen: Option<i32>, in_range: bool, has_los: bool, dist_m: f32, ranged_only: bool, profile: &TacticalProfile, band: &CoverBand) -> bool`. It builds the check (`role` from `ability_role(chosen.and_then(|id| space_mgr.ability_defs.get(&id)), space_mgr)`; `client_melee_m` from `space_mgr.npc_melee_range_m(entity)` for the NPC entity, 0 when the entity is missing; `faces_target` from `super::facing_gate::faces_target`) and calls `walk_fire`. On `Hold(reason)` with `profile.mode == Hybrid` and the switch on, it logs DEBUG `npc_ai` `event = "walk_fire_held"` with `npc_id`, `npc_name`, `target_id`, `target_name`, `ability_id`, `reason`. Use the exact field names of the `ai_cast_link` row for the names.
  5. `fight.rs`: replace the `if walking && !(...) { return; }` block with `if walking && !super::walk_fire::may_fire_walking(space_mgr, npc_id, target_id, chosen_ability, in_range, has_los, dist_to_target, ranged_only, &profile, &band) { return; }`. Net growth at most 5 lines.
- **Tests:**
  - `walk_fire_tests.rs` (unit), one test per hold reason and both `Fire` paths (ranged-only with the switch off; hybrid with the switch on at 8 m with `client_melee_m` 4). One boundary test: hybrid, switch on, `client_melee_m` 4, `dist_m` 4.5 → `client_melee_mode`; `dist_m` 4.51 → `Fire`.
  - `detector_tests/cover_band.rs` (integration through `ai_tick`; it is 141 lines). Reuse its `fight(nodes, player)`, `node()` and `outcome_rows()`, and the cover nodes and player `[8,0,0]` of `a_hybrid_too_close_takes_cover_in_its_band`. Follow `cover_cadence.rs` `a_walking_npc_facing_its_target_fires_559_and_keeps_walking`: tick once (the NPC routes to the slot), aim with `crate::test_fixtures::aim_npc_at`, then tick again under `LogCapture`. Three tests:
    - `a_hybrid_walking_to_cover_fires_584_when_the_switch_is_on`: `set_hybrid_walk_fire_for_test(Some(true))`; expects one `attack_while_walking` row naming 584 and a non-empty nav path.
    - `a_hybrid_walking_to_cover_holds_fire_when_the_switch_is_off`: `Some(false)`; expects 0 `attack_while_walking` rows and 0 `walk_fire_held` rows (a held row is logged only with the switch on).
    - `a_hybrid_inside_the_client_melee_window_holds_fire`: switch on, player placed so the walking NPC is 4.2 m away (set the player position before the second tick); expects 0 `attack_while_walking` and one `walk_fire_held` with `reason="client_melee_mode"` or `"melee_intent"` (assert the one the code produces and say which in the report).
  - Each test resets the override to `None` at its end.
- **Revert proof:** restore the old `if walking && !(ranged_only && ...)` line in `fight.rs`; `a_hybrid_walking_to_cover_fires_584_when_the_switch_is_on` fails (0 rows). Restore and rerun green.
- **Docs (CRLF):**
  - `docs/architecture/cover-system.md` line 174, the `attack_while_walking` row: add "A hybrid (set 4) also fires when `CIMMERIA_HYBRID_WALK_FIRE` is on, its intent is RangedEngage, the chosen ability is AttackRanged and it is outside the client melee window (J26 reach + 0.5 m); a held shot logs DEBUG `walk_fire_held` (NM-J33, D-NM102)."
  - `docs/architecture/observability-target-catalog.md` line 655 (the same outcome row): the same addition, plus the INFO `walk_fire_mode` row.
  - `crates/server/src/main.rs` env table (after the `CIMMERIA_ENGAGE_MUSIC` row): `| \`CIMMERIA_HYBRID_WALK_FIRE\` | off | \`1\`, \`true\` or \`yes\` lets a hybrid Staff Jaffa fire its ranged attack while walking to cover when it faces its target, has line of sight and is outside the client melee window (D-NM102). Off until lab row L12 passes (NM-J37). Read once at cell start. See docs/architecture/cover-system.md. |`
- **Lane:** `fmt`, `clippy` and `lane.ps1 cargo nextest run -p cimmeria-cell-combat walk_fire cover_band cover_cadence` (the last proves ranged-only walking fire is unchanged); then `lane.ps1 cargo clippy -p cimmeria-server -- -D warnings`; rule 3's sentinel and target-scan calls.
- **Stop:** `ability_role` or `npc_melee_range_m` is missing or has another signature on the branch base → return `blocked` (the upstream PR has not merged as specified).

### 4.4 NM-J38 Pawn address recipe for posture and turn reads

- **Host:** windows. **Agent:** game-archaeology-specialist. **Wave:** J3a. **Status:** Ready. **Depends:** none. May run beside J31-J33.
- **Worktree:** `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/j3-j38 nm-j38`. **Commit subject:** `docs(re): find an NPC's pawn from its entity id for lab memory reads (NM-J38)`.
- **Rules:** work-packets-ad8.md R1, R7, R7b, R8, R9, R10, R13 (Ghidra MCP or headless Ghidra; no x64dbg, no live client).
- **Goal.** `re/jaffa-weapon-mode.md` gives the pawn offsets (`pawn+0x3D0` combat state, `+0x3D1` melee or ranged mode, `+0x3D2` weapon state, `+0xEC` yaw) but no way to find a given NPC's pawn at run time. Lab rows L01 and L09 need it for `client_mem_read`.
- **Write:** a section "Finding a pawn from an entity id (NM-J38)" appended to `docs/analysis/npc-combat-master/re/jaffa-weapon-mode.md`: (1) the client's entity-id-to-entity map (global or singleton address, container layout); (2) entity to GameBeing to pawn pointer chain, with offsets and the functions that prove each hop; (3) a `client_mem_read` recipe as a numbered list of reads (base module `SGW.exe` plus RVA, then offsets), with the expected value types; (4) the alternative if no static path exists (a `client_lua_eval` expression that returns the pawn, if Lua exposes one). Label every hop.
- **Test type:** none (RE, docs). **Docs row:** Analysis, the `re/` note.
- **Stop:** no static path found after the entity map, GameBeing and pawn searches → write what was found, mark L01's and L09's memory reads UNRESOLVED, and return `done`.

## 5. Wave J3b: the lab checkpoint

### 5.1 NM-J34 Lab run V17: the J3 checkpoint (with the V16 rows)

- **Agent:** the orchestrator briefs a Haiku `lab-driver` per session from § 5.3-5.5; it verifies every driver claim against the server log and packet tap (lab-uat skill). Workers never drive.
- **Status:** BlockedDecision (the owner's fresh yes for each session, then a lease; OD-9) and BlockedDependency (J31, J32 and J33 merged; J38 merged or explicitly skipped; a lab server built from that main SHA).
- **Output:** raw driver results and server-log extracts, copied by the orchestrator to `docs/analysis/npc-combat-master/lab/nm-v17-raw/` in the J35 worktree. No PR of its own.

### 5.2 Prerequisites and build identity (check before every session)

1. **Owner yes and lease.** The owner's fresh yes for this session (OD-9); then `lab_lease_acquire {owner, purpose: "NM-V17 S<n>"}`. Release the lease at the end. Ask before any lab use; wait until the lab is free.
2. **Server build.** Server built from `origin/main` at or after the J33 merge commit; record the SHA. DB reloaded from seeds at that SHA (read-only SQL `SELECT template_id, template_name, use_cover FROM entity_templates WHERE template_id IN (1380,1381,1382,1383,34,82)` must return six rows, 1382 and 1383 with `J3 TEST` names).
3. **Server switches.** Start the cell with `CIMMERIA_HYBRID_WALK_FIRE=1` for S3 only (S1 and S2 run with it unset, so L04 and L05 grade today's default). Record `CIMMERIA_ENGAGE_MUSIC` as set or unset. The INFO `walk_fire_mode` row must show the intended value.
4. **Log levels.** DEBUG for `npc_ai`, `npc_ai.aggro_scan`, `abilities.lifecycle`, `abilities.sequence`, `abilities.wire`.
5. **Client identity (stock client, no patch).** `binaries\SGW.exe` size 31228448 bytes, SHA-256 `109F307763A5C6C59FF484840739860BDC7163092F0644343D0B2C03E4925783`; manifest SHA-256 `EC69D7F311CC2DFEB401244FCBE08EEDADD947B43370B3E5939C11EC54866C3F` ([worknotes/nm-j02-build-identity.md](worknotes/nm-j02-build-identity.md)). Any mismatch stops the session. The host needs the legacy PhysX 2.6.3 core (NVIDIA 9.13.0604 legacy package); without it the client fails with "Failed to initialize physics sub system" (V17 S1).
6. **C19 header** ([lab/lab-evidence-contract.md](lab/lab-evidence-contract.md) § 1): server commit, DB revision, SGW.exe size and SHA-256, patch state "stock", entity ids, UTC window, clean client start.
7. **Driver gotchas** (front-load in the brief): clear dialogs first; teleport with the J32 `.gotolocation` stops only; stand still during a count; one NPC per pull (if a second NPC aggroes, stop and report); for 14303 or 14304, find the partner's entity id with `entity_query` and `.despawn` it before the first pull, confirm with `entity_query` that it is gone, and again after the target's L10 respawn (that `.despawn` outlasts the 20 s respawn is NOT TESTED LIVE); the driver reports raw tool results and never grades; take a `lab_screenshot` at each listed moment; `packet_tap_start` before the first pull, `packet_tap_read` after each row. From the S1 rerun on, also the nine rules of [work-packets-ad8-j36.md § 4.1](work-packets-ad8-j36.md#41-driver-rules-learned-in-s1-front-load-in-every-brief) (teleport only, chat focus released, position read back, cursor armed, short briefs).
8. **Fresh server start.** Each session starts from a fresh server start (a `.despawn` lasts until restart; S3 needs its own switch anyway; D-NM117).

### 5.3 Rows and evidence

Every row: three records (server, client receipt, presentation frame); PASS only when all three agree (C19 § 2); a driver claim alone never grades. "Ten eligible" means ten consecutive attempts where the NPC was in the stated state; an ineligible attempt (second NPC, player moved, NPC dead) is logged and skipped, not counted. Male rows use 1380 (14303); female rows use 1382 (14305); every presentation row runs for both.

| Row | Scope | Server record | Client receipt | Presentation | PASS when |
|---|---|---|---|---|---|
| L00 | Identity and fixture | SQL of § 5.2 item 2; `entity_query` near each stop shows the expected template | entity enter for the NPC | frame of the NPC idle at spawn | ids, template names and positions match |
| L01 | Posture before and in combat | — | `packet_tap` method 22 value for the NPC (3 for 1380-1383 and for 34 after J26: no reach row gives 3.0 m, 34's 3.23 m rounds to 3; corrected by D-NM118, the earlier "4" was ScavDog's 4.07); `client_mem_read` of `pawn+0x3D0..0x3D2` if NM-J38 delivered a recipe | frame of the staff at rest, then in the ranged pose | method 22 equals the J26 value; posture reads 2 then 1 or 2 by distance (if read) |
| L02 | Ranged to melee and back | `ai_cast_link` with `tactical_intent` switching | onSequence order around the switch | frame burst (5 frames over 1 s) as the player steps from 15 m to 2 m and back | sSRtoSM and sSMtoSR transitions visible (0.367 s each, played by the client itself, `re/jaffa-weapon-mode.md` § Q4; the server sends none, D-NM118); no ranged shot inside reach (D-NM89) |
| L03 | Weapon open and close | — | — | frames at combat entry and reset | Observation only; expected UNRESOLVED (the open and close meshes are not bound, NM-J13). Record what is seen. |
| L04 | Ranged chain at 15 m, 10 eligible shots | per shot: one `ai_cast_link` and `cast_phase` rows with one `cast_id`; one `wire_sent` onSequence 3154 and one hit 263 or 309-312 | onSequence 3154 per shot in `client.ue3.log` or tap | per shot: charge 31, flash 468, bolt 546, impact 77 (`re/jaffa-staff-ranged-presentation.md`) | 10 of 10 with one cast id, no duplicate flash (DC-1, DC-2), bolt visible from the staff to the player |
| L05 | Melee at 2 m, 10 eligible swings | per swing: 710 `ai_cast_link`; `wire_sent` onSequence 346; no 584 inside reach | onSequence 346 per swing | sMAttack1 or sMAttack2 frame per swing | 10 of 10; zero 584 launches inside reach (D-NM89) |
| L06 | Sounds | `wire_sent` sequences that carry the sound events | — | The driver cannot hear. | NOT TESTED in the lab; goes to the owner UAT list (staff_plasma_4a fire, melee_punch, footsteps, death foley; no voice, D-NM108). |
| L07 | Hit reactions both ways | `effect_hit` rows for player-to-NPC and NPC-to-player hits | hit sequence ids in the tap | frame of the NPC flinch and of the player flinch | each hit direction shows a reaction frame |
| L08 | Damage sync | `stat_update` cast phase health values | the client health bar value (Lua read of the target health, `client_lua_eval`) | target frame | server health and client health agree after each of 5 hits |
| L09 | Turning | M1 `wire.firehose.aoi_position` yaw rows; M7 `pre_turn_hold` events | M2 arrival times in the tap; M3 `pawn+0xEC` per frame only with NM-J38 | M8 frame burst during scripted turns: player circles to 30, 45, 90, 135, 180 degrees standing | M1, M2 and M7 recorded; M8 shows no snap larger than the J19 threshold (`re/humanoid-stepped-turn.md` § Q4). M3-M6 UNRESOLVED without J38. |
| L10 | Death and respawn | death event; respawn after 20 s at the spawn | entity leave and enter | death pose frame; corpse; respawn frame | death pose plays once; respawn at 20 s plus or minus 2 s |
| L11 | Reset and leash | leash at 50 + 5 m; health reset; threat cleared | combat state back to out of combat (posture 2 if read) | frame of the walk back and the staff at rest | resets, full health, re-engages when pulled again |
| L12 | D-NM102 walk-fire (S3, switch on, 1383 at 14306) | `attack_while_walking` rows naming 584; `walk_fire_held` reasons | onSequence 3154 while the NPC moves | frame burst while walking: staff aimed, ranged pose, legs walking | 10 eligible shots, each with the NPC facing the player, ranged pose and walking legs together; negative case: inside 4.5 m no walking shot. Any foot slide, wrong pose or shot without aim is FAIL |
| L13 | D-NM111 Bull rally (template 82 at 14363) | aggro presentation once per fight (set 792, event 1001) | xSignalRally sequence 1845 once | frames at combat entry and during attacks | rally once at entry; attacks are Hand2Hand, not the rally gesture |
| L14 | V16 carried rows | per [work-packets-ad7.md § 4.13](work-packets-ad7.md#413-wave-a-client-check-a7-a4): ScavDog bite, hit reaction, drool, combat-log name; Titan activation and movement; Drone and Fighter death pose; Ashrak leash from the arrival side (with the 14365 probe); NID Guard hit reactions | per row | per row | per V16's own pass rules |
| L15 | Female appearance (NM-E11) | — | — | frames of 1382 front and side at 4 m | Observation; body and armour parts render without gaps or a male mesh |

### 5.4 Sessions

| Session | Rows | NPCs | Switch |
|---|---|---|---|
| S1 | L00-L08, L10, L11, L15 | 1380 (14303, 14304 despawned) and 1382 (14305), one at a time | unset |
| S2 | L04, L05, L09, L10, L11 | 34 (14361) and 1381 (14304, 14303 despawned) | unset |
| S3 | L12, L13, L14 | 1383 (14306), 82 (14363), the V16 non-Jaffa spawns | `CIMMERIA_HYBRID_WALK_FIRE=1` |

Each session is about 45 minutes of driving. A FAIL in S1 stops that NPC's remaining rows (the defect is fixed first, P2); S2 and S3 may still run.

### 5.5 C17 recording (ARCHITECT RULING D-NM114)

D-NM114 amends the old rule that only J7 fills C17 cells: the J3 results may record cells for templates 34, 1380 and 1381 when the C17 stage contract ([work-packets-ad4c.md § Contract C17](work-packets-ad4c.md#contract-c17-the-ten-verification-stages-her--20)) is met, and only then.

- Stage 1 (research complete): blank; it needs a per-template dossier (the family dossier is not enough).
- Stages 2 and 3: record only when a J1 note verifies that template's own asset or behaviour; otherwise blank.
- Stage 4 and 5: the merged PRs and green test names, if the J3 implementation covers the template's J3 behaviour.
- Stage 6 and 7: `n/a (stock client, no patch)`.
- Stage 8: only with a release tag and NM-P01-style deploy evidence; a local lab server does not fill it.
- Stage 9: only from this lab result file with the original client and a PASS row for that template.
- Stage 10: blank (needs the tester's words).
- 1382 and 1383 are debug clones and get no C17 row.

### 5.6 NM-J35 Results record

- **Host:** windows. **Agent:** documentation-writer. **Status:** BlockedDependency on NM-J34 (at least S1).
- **Worktree:** `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/j3-j35 nm-j35`. **Commit subject:** `docs(npc): J3 Staff Jaffa lab checkpoint results (NM-J35, V17)`.
- **Write:** `lab/nm-v17-results.md` (C19 header, one row per L-row and NPC, the three records, the grade, the label); `registry/npc-completion.md` cells for 34, 1380, 1381 per § 5.5; one ledger line per FAIL row naming the NM-J36 cut it needs.
- **Rules:** work-packets-ad8.md R7, R8, R9, R10. CRLF. A server send alone never grades.

### 5.7 NM-J36-&lt;row&gt; Defect fixes (rolling)

One packet per FAIL row, sliced by the architect from the J35 results (a ruling note `worknotes/nm-j36-<row>.md` with the files, test and revert proof). Each merges, then its row reruns in the next J34 session. Status: BlockedDependency on J35.

Slicing of S1 (2026-12-14, D-NM118, [worknotes/nm-j36-slicing.md](worknotes/nm-j36-slicing.md)): no FAIL row and no defect, so no NM-J36 cut. The harness packet NM-J39 (rerun stops), the S1 rerun, S2 and S3 plans and the conditional cuts CB-1..CB-4 are in [work-packets-ad8-j36.md](work-packets-ad8-j36.md).

### 5.8 NM-J37 Enable D-NM102 generally

- **Status:** BlockedDependency on L12 PASS for both bodies (male 1383; a female walk-fire run on 1382 with `use_cover` set by a J36 cut if the owner wants it).
- **Change:** default the switch to on (`CIMMERIA_HYBRID_WALK_FIRE` unset means on; `0` turns it off), update the unit test for the default and the three docs rows of J33. One PR. Crate `cimmeria-cell-combat`. The architect writes the full spec when L12 passes.
