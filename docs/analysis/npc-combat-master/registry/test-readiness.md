# NPC combat master: test-readiness queue

| | |
|---|---|
| Type | Reference (a queue of merged work and what each item still needs before a tester sees it) |
| Audience | The orchestrator (decides when to ask for a tester); `ops` (confirms deployment); the tester (reads the handoff, not this file) |
| Last updated | 2026-12-01 (NM-Q01), against `origin/main` 0018bc224 (#2145) |
| Owner | NM-Q01 wrote it; afterwards only NM-Q02's rolling runs change it (state changes and new `RQ-` blocks; conflict rule Y9). Other packets list candidates in their report's Open items. |
| Companions | [templates/test-handoff.md](../templates/test-handoff.md) (the handoff, the result vocabulary and the id rules), [directive-final-disposition.md § 3](../directive-final-disposition.md#3-section-by-section-disposition-its--3-23), [provenance/uat-2026-12-01.md](../provenance/uat-2026-12-01.md) (deployment evidence), [client-patch-requirements.md](../client-patch-requirements.md), [debug-area/spawn-registry.md](../debug-area/spawn-registry.md), [Combat test route](../../../content/debug-area.md#combat-test-route) |

Nothing here is live-verified. Merged is not deployed, and deployed is not tested. No item below has been graded in the game client by a tester. Every automated test listed is `TEST ONLY / NOT TESTED LIVE`.

## What a batch is

A tester session on the test server is requested only for a **meaningful batch**. There is **no minimum PR count**. A batch is one of:

- several related NPC improvements;
- a complete proof of one NPC;
- a shared foundation change across attack types;
- a complete ownership or UI feature;
- a turning and locomotion reconstruction;
- an encounter reconstruction.

**Technical lab gates are not batches.** Each still needs the user's yes and a lab lease, and each is asked for on its own: NM-V00 (first one-shot route), every patch lab-load (for example NM-A12b-4, original-client package loading), the NM-V07 turning baseline (before NM-T07), and any shared client patch that could break others. When the orchestrator asks for one, it says which work it unblocks and why it cannot wait for the next batch.

## States

| State | Meaning |
|---|---|
| `candidate` | Merged, player-visible, not yet assessed for readiness. |
| `waiting: <what>` | Something named is missing (a release, a deployment confirmation, a patch signature, a gate, a dependency). |
| `batch-ready` | Every field below is known and deployment is confirmed in a file under `provenance/`. |
| `handed-off: TB-...` | In a handoff made from the template. |
| `graded` | The tester returned results; the per-case results live in the batch file. |

## How to read a block

- **Server version** is the first release tag that contains the merge commit (`git tag --contains <sha>`), or `unreleased`. The latest tag at writing is `v2026-12-01.2`.
- **Deployed** is read only from [provenance/uat-2026-12-01.md](../provenance/uat-2026-12-01.md): the colo ran build `7200913f` (release `v2026-12-01.2`) when read on 2026-12-01 at 15:01 UTC. Nothing newer is confirmed, so "deployed" below means "in that build", and the running commit today is `unconfirmed`.
- **Client patch** is `none` or an id. A patch is `not lab-loaded` unless a `lab/` file proves it. No `lab/` folder exists in this campaign yet.
- A value is a value, `none`, `unknown` or `unconfirmed`. Never blank.

## Queue

Candidates are every PR merged since #2100 whose packet changes something a player can see or hear. A PR is docs-only when `gh pr view <n> --json files` lists no file under `crates/`, `db/resources/` or the client patch folders; #2137, #2140 and #2142 are docs-only and are not candidates, nor are #2101, #2102, #2104, #2106-#2108, #2110, #2113, #2115, #2118, #2124-#2126, #2128-#2131, #2133, #2134, #2139, #2143 and #2145. PRs that touch `crates/` but change nothing a player sees or hears are also left out: tests only (#2105, #2109, #2121, #2144), the offline UPK patcher (#2111, #2114, #2119, #2122) and #2117 (a coverage test and a research note; it changes no gameplay by itself).

### RQ-001 Wave 1: stepped NPC turning and hit-sequence rows

- **Packets:** NM-A01, A03, A04, A05, A06, B01, B03, B05, B06, B08, C05, C06, D03, D04, D05, F01, F02 (the player-visible ones are B01, the turn-rate core, and A06, the hit-sequence rows).
- **PR:** #2103 (merge `e1c514648`).
- **Server version:** `v2026-11-30.1`.
- **DB changes:** none (no `db/` file in the PR).
- **Client patch:** none.
- **Dependency status:** none open. RQ-002 supersedes its turn-rate callers.
- **Automated tests:** `investigation_player_melee_with_weapon_at_1_5m`, `investigation_player_melee_unarmed_at_2_5m` and the other player-melee investigation rows, `settle_facing`, `facing_tick`, `turn_toward` (in `crates/cell-combat/` and `crates/cell/`). TEST ONLY / NOT TESTED LIVE.
- **Offline package status:** n/a (no client package).
- **Client-load status:** n/a (server only).
- **Known limitations:** callers of the turn rate were incomplete until #2116; the 2026-12-01 UAT still recorded unnatural turning ([addendum-4-disposition.md § 2](../addendum-4-disposition.md#2-her--2-observations-classified--3-taxonomy)).
- **Scenario:** fight any Debug Area NPC and keep moving round it.
- **Expected result:** the NPC rotates in steps toward you, not in one snap.
- **NPCs:** any hostile in world 1300; ScavDog 76 is the easiest.
- **Location:** world 1300 (Debug Area); `.gotolocation DebugArea 70 9.56 -920` (stop 5, ScavDog).
- **Players needed:** 1.
- **Retest triggers:** any change to `turn_rate.rs`, NM-B02, NM-A10, NM-D29, or the NM-V07 baseline result.
- **State:** `waiting: folded into PB-1; deployment of this PR is in build 7200913f per provenance, but the current running commit is unconfirmed`.

### RQ-002 NPC turn-rate callers and facing cap

- **Packets:** NM-B02 (wave B2); NM-B09 (RE, research note only, no player-visible change).
- **PR:** #2116 (merge `c12694f32`).
- **Server version:** `v2026-12-01.1`.
- **DB changes:** none.
- **Client patch:** none.
- **Dependency status:** builds on RQ-001 (NM-B01). Merged.
- **Automated tests:** `stationary_npc_turns_at_the_capped_rate`, `moving_npc_turns_toward_its_leg_over_ticks`, `a_long_leg_turns_the_npc_over_several_ticks_to_its_heading`, `arriving_on_a_waypoint_with_no_heading_keeps_the_pending_turn`. TEST ONLY / NOT TESTED LIVE.
- **Offline package status:** n/a.
- **Client-load status:** n/a (server only).
- **Known limitations:** an NPC that returns home faces its authored spawn direction; NPC body size and separation stay with the owner (the same PR's research note).
- **Scenario:** let an NPC lose you and walk home; watch the turn on the way and the heading at home.
- **Expected result:** it turns a step at a time, and ends facing its spawn direction.
- **NPCs:** any hostile with a leash, for example ScavDog 76.
- **Location:** world 1300; `.gotolocation DebugArea 70 9.56 -920` (stop 5).
- **Players needed:** 1.
- **Retest triggers:** any change to `leash/mod.rs`, `fight.rs`, NM-B01 or NM-B04.
- **State:** `waiting: folded into PB-1`.

### RQ-003 Aim gate: NPCs launch only when they face the target

- **Packets:** NM-A10, A10b, A10c, A18 (wave A3).
- **PR:** #2120 (merge `7200913f7`).
- **Server version:** `v2026-12-01.2`.
- **DB changes:** none.
- **Client patch:** none.
- **Dependency status:** needs RQ-001 and RQ-002 (turning). Merged. Follow-ups RQ-009 and RQ-010 change the same files.
- **Automated tests:** `npc_facing_away_turns_before_it_fires`, `switched_target_is_fired_at_once_it_is_faced`, `turn_is_smooth_and_no_launch_happens_mid_turn`, `self_target_is_never_gated`. TEST ONLY / NOT TESTED LIVE. One measured limit: the first launch's turn update can reach a witness about 100 ms late, up to about 26 degrees off.
- **Offline package status:** n/a.
- **Client-load status:** n/a (server only).
- **Known limitations:** the 100 ms witness lag above; rooted bodies are handled in RQ-009.
- **Scenario:** stand behind a ranged NPC's line of fire, then step in front and orbit it.
- **Expected result:** it turns before its first shot; no shot leaves mid-turn.
- **NPCs:** a ranged NPC, for example Straegis Fighter 78 or Op-CORE Soldier 1370.
- **Location:** world 1300; `.gotolocation DebugArea 95 -4.45 -810` (stop 10) or `.gotolocation DebugArea 320 -10.81 -725` (stop 23, the arena).
- **Players needed:** 1.
- **Retest triggers:** any change to `facing_gate.rs`, `dispatch.rs`, NM-B14, NM-D29 or NM-B07a.
- **State:** `waiting: folded into PB-1; it is in build 7200913f per provenance; running commit unconfirmed`.

### RQ-004 Player melee fallback

- **Packets:** NM-A11 (and NM-A12a, tests only) (wave A5).
- **PR:** #2127 (merge `7acb715ec`).
- **Server version:** `unreleased`.
- **DB changes:** none.
- **Client patch:** none.
- **Dependency status:** none. Merged.
- **Automated tests:** `right_click_with_a_melee_only_weapon_fires_its_melee_binding`, `right_click_with_a_melee_only_weapon_out_of_reach_is_refused_by_range`, `combat_knife_right_click_fires_blade_melee_live_db`, `fists_right_click_at_two_and_a_half_metres_fires_fists_melee_live_db`. TEST ONLY / NOT TESTED LIVE.
- **Offline package status:** n/a.
- **Client-load status:** n/a (server only).
- **Known limitations:** the Beacon beam that never ends is not fixed here; only its cleanup rows are pinned by tests.
- **Scenario:** equip Fists, then the Combat Knife; right-click a hostile at 1.5 m and at 2.5 m.
- **Expected result:** the melee ability fires; out of reach it is refused by range.
- **NPCs:** any hostile; ScavDog 76.
- **Location:** world 1300; `.gotolocation DebugArea 70 9.56 -920` (stop 5).
- **Players needed:** 1.
- **Retest triggers:** any change to `hostile_attack.rs` or the weapon ability bindings.
- **State:** `waiting: release (unreleased) and deployment confirmation`.

### RQ-005 Creature and mechanical presentation rows: ScavDog, Lenny, BattleWalker and drone one-shots

- **Packets:** NM-C13a, NM-C13b, and the NM-C14a ScavDog and Lenny rows (they reached main through the c3-integration base of #2132; the ledger still lists NM-C14a as shipped-unmerged).
- **PR:** #2132 (merge `59dfbabc0`).
- **Server version:** `unreleased`.
- **DB changes:** `db/database.sql`, `db/resources/Entities/Seed/npc_ability_presentation.sql`, `db/resources/Events/Seed/creature_v2_events.sql`, `db/resources/Events/Seed/npc_master_events.sql`.
- **Client patch:** none. The body has no `CachedNodeNames` of its own, so a visible one-shot may need NM-K05; `not lab-loaded`.
- **Dependency status:** NM-V00 (first one-shot route, a lab gate) not run; NM-C14a rows are on main in #2132 but the ledger row says unmerged (state mismatch, not resolved here).
- **Automated tests:** `live_db_scavdog_mob_strike_binds_set_1624`, `live_db_lenny_mob_strike_binds_set_1625`, `live_db_scavdog_cast_sends_sequence_3134`, `live_db_lenny_strike_sends_sequence_3135`, `live_db_battlewalker_strike_sends_sequence_3128`, `live_db_battlewalker_ranged_sends_sequence_3129`, `live_db_hostile_drone_ranged_sends_sequence_3130`. TEST ONLY / NOT TESTED LIVE.
- **Offline package status:** n/a (no package).
- **Client-load status:** `unconfirmed`; the rows are a probe and no client has shown them.
- **Known limitations:** ScavDog still runs while rotating ([addendum-4-disposition.md § 2](../addendum-4-disposition.md#2-her--2-observations-classified--3-taxonomy), row 2.3); the one-shot is unverified in the real client.
- **Scenario:** let ScavDog 76, Lenny 73, BattleWalker 70 and the NR Hostile Drone 1396 each attack you through one full exchange.
- **Expected result:** a one-shot attack animation plays on each strike (sequences 3134 and 3135 for ScavDog and Lenny); BattleWalker and the drone play an attack animation on each strike (sequences 3128, 3129 and 3130).
- **NPCs:** ScavDog 76, Lenny 73, BattleWalker 70 (spawn 14348), NR Hostile Drone 1396 (spawn 14364).
- **Location:** world 1300; `.gotolocation DebugArea 70 9.56 -920` (stop 5) and `.gotolocation DebugArea -20 29.19 -800` (stop 15), `.gotolocation DebugArea 250 0.59 -665` (stop 22, BattleWalker) and `.gotolocation DebugArea 395 -2.81 -860` (stop 27, drone).
- **Players needed:** 1.
- **Retest triggers:** any change to the four seed files, NM-C14a, NM-K05, NM-V00, sequences 3128-3130 or the `sequence_overrides.rs` loader.
- **State:** `waiting: release; database rebuild from it; NM-V00 lab gate; deployment confirmation`.

### RQ-006 Per-ability NPC cast scheduling and projectile travel time

- **Packets:** NM-A15, A16, A17 (wave A4).
- **PR:** #2135 (merge `b8271f8da`).
- **Server version:** `unreleased`.
- **DB changes:** `db/database.sql`, `db/resources/Abilities/Seed/npc_projectile_travel.sql`, `db/resources/Abilities/Tables/npc_projectile_travel.sql`, `db/resources/_foreign_keys.sql`, `db/resources/_primary_keys.sql` (a new table: the colo needs the rebuild from the release).
- **Client patch:** none.
- **Dependency status:** builds on RQ-003. NM-A28 (#2144, tests of the scheduling checks) merged.
- **Automated tests:** `projectile_damage_waits_for_its_travel_time`, `fired_cast_schedules_a_wake_at_the_cooldown_expiry`, `live_db_cast_schedule_uses_the_seeded_cooldown`, `travel_for_needs_the_weapon_component`, `load_npc_projectile_travel`. TEST ONLY / NOT TESTED LIVE.
- **Offline package status:** n/a.
- **Client-load status:** n/a (server only).
- **Known limitations:** only abilities with a seeded travel time delay their damage; attacks with no matching row, and player or pet attacks, resolve at once; the minimum attack interval is 500 ms.
- **Scenario:** fight a ranged NPC and watch the gap between its shot and your health dropping.
- **Expected result:** damage lands when the projectile arrives, and attacks follow the ability's own cooldown.
- **NPCs:** Straegis Fighter 78; Op-CORE Soldier 1370.
- **Location:** world 1300; `.gotolocation DebugArea 95 -4.45 -810` (stop 10); `.gotolocation DebugArea 320 -10.81 -725` (stop 23).
- **Players needed:** 1.
- **Retest triggers:** any change to `cast_schedule.rs`, `projectile_travel.rs`, the `npc_projectile_travel` seed or NM-A28.
- **State:** `waiting: release; database rebuild from it; deployment confirmation`.

### RQ-007 Target frame survives a failing portrait call (client patch 018)

- **Packets:** NM-K06 (D-NM11).
- **PR:** #2136 (merge `e9b591988`).
- **Server version:** `unreleased`.
- **DB changes:** none.
- **Client patch:** `018-nm-target-frame-pcall` (reserved: built and tested, not signed or published). `not lab-loaded`.
- **Dependency status:** needs the owner's signature and the patch-manifest approval; NM-A19 lists the failing bodies.
- **Automated tests:** `target_frame_pcall_block_is_ascii_crlf`, `real_client_target_frame_pcall` (`crates/patchset/`) and the patch's Lua test. TEST ONLY / NOT TESTED LIVE.
- **Offline package status:** `unconfirmed` (the PR reports tests only; no offline-package report is linked).
- **Client-load status:** `unconfirmed`; a lab-load is a technical gate and needs the user's yes.
- **Known limitations:** the patch is not in the manifest, so no tester has it.
- **Scenario:** target a body whose portrait call fails.
- **Expected result:** the target frame still shows name and health.
- **NPCs:** `unknown` (per body, in the NM-A19 findings).
- **Location:** `unknown` (world and command not yet chosen).
- **Players needed:** 1.
- **Retest triggers:** any change to the patch files or to the client's target-frame script.
- **State:** `waiting: owner signature and manifest approval; lab-load gate; offline-package evidence`.

### RQ-008 Ranged NPCs use cover and fire while walking to it

- **Packets:** NM-B07a, B07b (wave B2c).
- **PR:** #2138 (merge `048676ec1`).
- **Server version:** `unreleased`.
- **DB changes:** none.
- **Client patch:** none.
- **Dependency status:** builds on RQ-003. Directional cover (NM-H04c) and per-role ideal ranges (NM-B14) are not merged.
- **Automated tests:** `a_cover_pick_facing_away_installs_the_route_and_drops_the_launch`, `a_walking_npc_facing_away_launches_nothing`, `a_walking_npc_facing_its_target_fires_559_and_keeps_walking`, `ranged_npc_too_close_takes_cover_in_its_band`, `band_with_no_candidate_falls_back_to_the_normal_pick`. TEST ONLY / NOT TESTED LIVE.
- **Offline package status:** n/a.
- **Client-load status:** n/a (server only).
- **Known limitations:** cover is not yet directional against the target (NM-H04c, gated); the cover band is not the per-role band (NM-B14).
- **Scenario:** engage a ranged NPC in the arena and move so cover is between you.
- **Expected result:** it walks to cover and fires on the way, and does not fire while facing away.
- **NPCs:** Op-CORE Soldier 1370, Praxis Jaffa 1371.
- **Location:** world 1300; `.gotolocation DebugArea 320 -10.81 -725` (stop 23).
- **Players needed:** 1.
- **Retest triggers:** any change to `fight_cover.rs`, `cell-cover` scoring, NM-B14 or NM-H04c.
- **State:** `waiting: release; deployment confirmation; NM-B14 (so the band is the real one)`.

### RQ-009 Rooted bodies attack in every direction

- **Packets:** NM-D29, NM-T05.
- **PR:** #2141 (merge `ba4f1b330`).
- **Server version:** `unreleased`.
- **DB changes:** none.
- **Client patch:** none.
- **Dependency status:** builds on RQ-003. Owner decision D-NM35 (every direction or a front arc) is open; the shipped default is RECONSTRUCTED.
- **Automated tests:** `a_rooted_body_keeps_its_heading_and_fires_in_every_direction`, `a_rooted_body_behind_it_does_not_defer_for_aim`, `a_rooted_body_does_not_chase_out_of_range`, `a_body_without_a_root_turns_first_and_defers`, `turn_90_degrees_from_rest`. TEST ONLY / NOT TESTED LIVE.
- **Offline package status:** n/a.
- **Client-load status:** n/a (server only).
- **Known limitations:** the front-arc alternative is undecided (D-NM35); NM-D30 reports on the original behaviour.
- **Scenario:** stand behind Twilla Tree 80, then beside it, inside its range.
- **Expected result:** it attacks from behind without turning; it does not walk toward you.
- **NPCs:** Twilla Tree 80.
- **Location:** world 1300; `.gotolocation DebugArea 100 -4.48 -765` (stop 11).
- **Players needed:** 1.
- **Retest triggers:** D-NM35's answer, NM-D30, any change to `rooted_body.rs` or `facing_gate.rs`.
- **State:** `waiting: release; deployment confirmation; D-NM35 (asked again when NM-D30 reports)`.

### RQ-010 Debug Area test layout

- **Packets:** wave F (NM-F03 to F06: spawn move, overlap guard, teleport commands).
- **PR:** #2112 (merge `796e6d484`).
- **Server version:** `v2026-11-30.3`.
- **DB changes:** `db/resources/Worlds/Seed/spawnlist_debug_area_reference.sql`.
- **Client patch:** none.
- **Dependency status:** none. Merged.
- **Automated tests:** `layout_guard_no_non_group_pair_overlaps`, `layout_guard_every_hostile_spawn_is_on_the_navmesh`. TEST ONLY / NOT TESTED LIVE.
- **Offline package status:** n/a.
- **Client-load status:** n/a (server only).
- **Known limitations:** the obstacle layout is UNVERIFIED against runtime collision ([NM-F07 ruling](../worknotes/NM-F07.md)); one template awaiting a later packet is not seeded.
- **Scenario:** walk the 30-stop combat test route in order.
- **Expected result:** each stop reaches one group without pulling its neighbour.
- **NPCs:** all combat test spawns in world 1300.
- **Location:** world 1300; `.gotolocation DebugArea` then each stop from the [Combat test route](../../../content/debug-area.md#combat-test-route).
- **Players needed:** 1.
- **Retest triggers:** any change to the spawn seed or the route table.
- **State:** `waiting: it is the foundation of every other case; confirm it in the first batch that is handed off`.

## 2026-12-05 reconciliation (addendum 5; queue owner NM-Q04)

The queue above stops at #2145 and records no lab result. Addendum 5 § 10 calls it stale. NM-Q04 (after NM-V08 publishes the NM-V00 results) assesses each item below with the `RQ-` block rules and adds the lab rows; until then each is a **candidate, not assessed**, and nothing here changes a state above.

- PRs merged since the last run whose files may touch `crates/` or `db/resources/`: #2182 (engagement music, default off), #2183, #2187, #2188, #2190, #2195, #2196, #2201 (Titan Heart and base patch, not lab-loaded). NM-Q04 checks each with `gh pr view <n> --json files` and drops the docs-only ones.
- Lab session 1 (#2203, [lab/nm-lab-s1-results.md](../lab/nm-lab-s1-results.md)): patch 019 `pass-with-gaps`, patch 020 `unresolved`, client logs 0 bytes, client build not recorded. A technical lab gate, not a batch.
- NM-V00 first run: results only on `v0-integration` (208100c0a) until NM-V08; three rows Unresolved; the rerun is lab-gated.
- D-NM35 (PB-1's last missing decision) was answered 2026-12-05; PB-1 still waits on the rest of its Missing column.
- No batch is `batch-ready`. The C17 stage columns are not filled by this section.

## Proposed batches

At most three groupings by the definition above. A grouping is `batch-ready` only when every field of every member is known and deployment is confirmed in a `provenance/` file; none is.

| Grouping | Members | Definition it meets | Status | Missing |
|---|---|---|---|---|
| PB-1 Turning, facing and aim | RQ-001, RQ-002, RQ-003, RQ-009, RQ-010 | a turning and locomotion reconstruction | `waiting` | RQ-009 is unreleased (so a release and deployment confirmation); the NM-V07 turning baseline lab gate; a fresh `ops` read of the running commit (the last is 2026-12-01 15:01 UTC); D-NM35. |
| PB-2 Ranged fight timing and cover | RQ-004, RQ-006, RQ-008 | a shared foundation change across attack types | `waiting` | all three unreleased; the database rebuild for RQ-006; no deployment evidence; NM-B14 for the real cover band. |
| PB-3 ScavDog proof | RQ-005, RQ-007 | a complete NPC proof | `waiting` | RQ-005 unreleased; NM-V00 and the patch lab-load gates; the owner's signature and manifest approval for patch 018; NM-K05 for a visible one-shot (NM-C14a rows are already on main). |

The orchestrator asks the user before any lab gate. When a grouping becomes ready, copy [templates/test-handoff.md](../templates/test-handoff.md) and run its 16-step release check.
