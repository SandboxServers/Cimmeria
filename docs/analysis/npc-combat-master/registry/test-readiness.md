# NPC combat master: test-readiness queue

| | |
|---|---|
| Type | Reference (a queue of merged work and what each item still needs before a tester sees it) |
| Audience | The orchestrator (decides when to ask for a tester); `ops` (confirms deployment); the tester (reads the handoff, not this file) |
| Last updated | 2026-12-07 (NM-L06e), against `origin/main` ecb15108a (#2296); queue blocks last re-read 2026-12-05 at af47a9ada |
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
- **Client patch** is `none` or an id. A patch is `not lab-loaded` unless a `lab/` file proves it. The `lab/` folder holds `nm-lab-s1-results.md` and `nm-v00-results.md`.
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
- **Dependency status:** builds on RQ-003. Owner decision D-NM35 (every direction or a front arc) was answered 2026-12-05: keep the provisional rooted 360-degree attack, so the shipped default stands (RECONSTRUCTED).
- **Automated tests:** `a_rooted_body_keeps_its_heading_and_fires_in_every_direction`, `a_rooted_body_behind_it_does_not_defer_for_aim`, `a_rooted_body_does_not_chase_out_of_range`, `a_body_without_a_root_turns_first_and_defers`, `turn_90_degrees_from_rest`. TEST ONLY / NOT TESTED LIVE.
- **Offline package status:** n/a.
- **Client-load status:** n/a (server only).
- **Known limitations:** the front-arc alternative was not chosen (D-NM35 answered 2026-12-05); NM-D30 reports on the original behaviour.
- **Scenario:** stand behind Twilla Tree 80, then beside it, inside its range.
- **Expected result:** it attacks from behind without turning; it does not walk toward you.
- **NPCs:** Twilla Tree 80.
- **Location:** world 1300; `.gotolocation DebugArea 100 -4.48 -765` (stop 11).
- **Players needed:** 1.
- **Retest triggers:** NM-D30, any change to `rooted_body.rs` or `facing_gate.rs`.
- **State:** `waiting: release; deployment confirmation`.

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

### RQ-011 Engagement music edges (default off)

- **Packets:** NM-H03b (wave H3).
- **PR:** #2182 (merge `8f69afd91`).
- **Server version:** `unreleased`.
- **DB changes:** none.
- **Client patch:** none.
- **Player-visible change:** with `CIMMERIA_ENGAGE_MUSIC` on, a player who gains or loses threatening NPCs gets the engagement music edges (onSequence 5005, 5012, 5013, 5014 on set 1025), sent to that player only. Off by default, so nothing changes on the shipped server.
- **Dependency status:** none open. The NM-H03c probe is owed.
- **Tests that guard it:** `crates/cell-combat/src/cell/combat/engage_music_tests.rs` (for example `combat_start_sends_enter_then_aggro_once`, `disabled_sends_nothing_and_stores_nothing`, `missing_sequence_row_sends_nothing`). TEST ONLY / NOT TESTED LIVE.
- **Never tested:** any live run; the music itself is not heard; the leave delay (`OOC_HOLSTER_DELAY`) is not timed in a client.
- **Lab or gameplay prerequisite:** a lab run with the flag on (NM-H03c probe), then a tester in world 1300 fights and leaves a hostile.
- **Ready / Not ready:** Not ready. Unreleased, default off, not lab-tested, and the probe is owed.
- **State:** `waiting: release; flag decision; NM-H03c probe`.

### RQ-012 NPC projectile dropped when its caster dies in flight

- **Packets:** NM-A31 (wave A6).
- **PR:** #2183 (merge `02b004a64`).
- **Server version:** `unreleased`.
- **DB changes:** none.
- **Client patch:** none.
- **Player-visible change:** a bolt fired by an NPC that dies before it lands no longer deals damage, and no hit sequence plays for it.
- **Dependency status:** builds on the projectile travel of RQ-006 (NM-A15 to A17). Merged.
- **Tests that guard it:** `a_hit_in_flight_when_the_caster_dies_is_dropped` (cell-combat `a4_checks`), `hit_is_dropped_when_the_caster_died_in_flight` (cell-combat `projectile_travel`), `a_caster_dying_mid_flight_sends_no_hit_sequence` (cell `presentation_once`). TEST ONLY / NOT TESTED LIVE. The PR records a revert proof for each.
- **Never tested:** the live case of a ranged NPC killed while its shot is in flight; the client's hit sequence for that case.
- **Lab or gameplay prerequisite:** release and deployment confirmation; then a ranged NPC (Straegis Fighter 78 or Op-CORE Soldier 1370) shot down while it is firing at a player in world 1300.
- **Ready / Not ready:** Not ready. Unreleased and not deployed; the live case has not been run.
- **State:** `waiting: release; deployment confirmation`.

### RQ-013 Slow server tick does not burst NPC movement

- **Packets:** NM-A25 (wave A6).
- **PR:** #2187 (merge `5dd95834c`).
- **Server version:** `unreleased`.
- **DB changes:** none.
- **Client patch:** none.
- **Player-visible change:** after a server stall, NPCs no longer replay the missed ticks back to back; the movement tick covers the elapsed time at the normal speed (capped at four periods), so NPCs do not lose distance. Facing is not scaled. The change is in the cell tick loop, so it reaches every NPC.
- **Dependency status:** none open. Merged.
- **Tests that guard it:** `a_slow_tick_is_not_followed_by_a_burst` and `a_catch_up_tick_steps_the_elapsed_periods_at_the_same_speed` (`crates/cell/src/cell/service/tests/tick_burst.rs`). TEST ONLY / NOT TESTED LIVE.
- **Never tested:** a real stall on a running server; the player's view of NPC movement after one.
- **Lab or gameplay prerequisite:** release and deployment confirmation; a lab stall (for example a held server tick) with an NPC walking a leg, then a read of its distance.
- **Ready / Not ready:** Not ready. Unreleased; a stall is not a normal play path, so the check needs a forced stall.
- **State:** `waiting: release; deployment confirmation; a forced stall in the lab`.

### RQ-014 Rooted body holds no cover slot

- **Packets:** NM-D35 (wave D3), the cover follow-up of NM-D29.
- **PR:** #2188 (merge `fd09a758c`).
- **Server version:** `unreleased`.
- **DB changes:** none (no seed change; Twilla spawn 14344 is already stationary).
- **Client patch:** none.
- **Player-visible change:** a rooted NPC (Twilla Tree 80) no longer reserves a cover slot at spawn, respawn, leash home or startup, so other cover-seeking NPCs are not blocked by it. The false no-cover WARN for such a world is also gone (a log change only).
- **Dependency status:** builds on RQ-009 (NM-D29, rooted bodies). Merged.
- **Tests that guard it:** `a_rooted_body_holds_no_cover_slot_at_spawn` and `a_rooted_body_is_not_a_cover_npc` (cell-combat `detector_tests::cover`). TEST ONLY / NOT TESTED LIVE. Revert proofs are in the PR.
- **Never tested:** a live fight where a cover NPC needs the slot a rooted body used to hold.
- **Lab or gameplay prerequisite:** release and deployment confirmation; the arena (world 1300, stop 23) with Twilla and a cover-seeking NPC.
- **Ready / Not ready:** Not ready. Unreleased and not deployed; D-NM35 was answered 2026-12-05 (keep the provisional rooted 360-degree attack), so it is no longer a blocker.
- **State:** `waiting: release; deployment confirmation`.

### RQ-015 Killable Ashrak test variant (template 1397)

- **Packets:** NM-D11 (wave D1), with NM-D07 and NM-D10 (the squash `b08ae0c82` also carries the docs-only NM-D09a).
- **PR:** #2190 (merge `b08ae0c82`).
- **Server version:** `unreleased`.
- **DB changes:** the Debug Area spawn seed (spawn 14365, template 1397 copies 211 at level 1); `entity_templates.sql`, `spawnlist_debug_area_roster.sql`, `npc_ability_presentation.sql`, `npc_master_events.sql` (sets 1632 and 1644, sequences 3142 and 3154).
- **Client patch:** none.
- **Player-visible change:** a new hostile Ashrak in the Debug Area that can be killed. Its spawn sits clear of every aggro radius on the arrival's navmesh component (the PR's claim). The Straegis Fighter's Energy Shock plays sBeamShoot (set 1632, sequence 3142); the staff Jaffa Staff Auto Attack (584) plays a pfxDart tracer (set 1644, sequence 3154) for Jaffa 34, 1380 and 1381.
- **Dependency status:** none open. Merged.
- **Tests that guard it:** new and extended tests in the PR: `roster/ashrak_test_variant.rs` (new), `roster/presentation.rs`, `presentation_binding.rs`, `layout_guard.rs`, `sequence_overrides_tests.rs`. Other roster tests that list 1397 (`target_frame_roster.rs`, `log_names_investigation.rs`, `hit_react_coverage_live_db_tests.rs`) and the layout guards of RQ-010 apply. TEST ONLY / NOT TESTED LIVE.
- **Never tested:** a kill in the client; the Fighter beam and the Jaffa tracer in the client; the aggro-radius clearance is stated, not measured in play.
- **Lab or gameplay prerequisite:** release, database rebuild from it and deployment confirmation; a tester walks to the spawn and kills it.
- **Ready / Not ready:** Not ready. Unreleased; the seed needs a rebuild and the spawn is not tested.
- **State:** `waiting: release; database rebuild; deployment confirmation`.

### RQ-016 Horden test spawns removed; Titan energy beam sequence 3125 seeded (client delivery unresolved)

- **Packets:** NM-D14a and NM-D14b (wave D1), with NM-D13 (the squash message also carries the NM-D13 beam commit).
- **PR:** #2195 (merge `8a54f87a1`).
- **Server version:** `unreleased`.
- **DB changes:** `spawnlist_debug_area_creatures.sql` (spawn 14321 removed), `spawnlist_debug_area_npcs.sql` (spawn 13310 removed), `creature_v2_events.sql` and `npc_ability_presentation.sql` (the D13 beam: the 3501 cast sends 3125).
- **Client patch:** none.
- **Player-visible change:** the two Horden test spawns are gone from the Debug Area (the Horden has no complete client assets). The Titan energy beam is meant to reach the player (NM-D13, per the squash message); lab session 1 saw the server send 3125 on 115 of 115 casts but could not show it in the client (see RQ-019). The removed rows are kept in `worknotes/removed-spawns.md`.
- **Dependency status:** none open. Merged.
- **Tests that guard it:** the Rust Debug Area tests and the live-DB guards were updated to match (names not listed in the PR). TEST ONLY / NOT TESTED LIVE.
- **Never tested:** that the Titan beam reaches the client; the lab results for the beam (lab session 1, 3125) are `Unresolved` (see RQ-019).
- **Lab or gameplay prerequisite:** release and database rebuild; a tester checks that no Horden appears and that the Titan beam reaches the screen.
- **Ready / Not ready:** Not ready. Unreleased; the beam row is unresolved in the lab.
- **State:** `waiting: release; database rebuild; deployment confirmation; lab beam check`.

### RQ-017 Titan damaged-phase Heart and Idle effects (sequences 3035, 3036)

- **Packets:** NM-D34-79e-2a and NM-D34-79e-2b (route R2, `titan-phase-effects.md`).
- **PR:** #2196 (merge `faa606e71`).
- **Server version:** `unreleased`.
- **DB changes:** event sets 1555 and 1556; sequences 3035 (HeartD) and 3036 (IdleD) on `KIS-SA_Effect_Target`.
- **Client patch:** none (stock client effects).
- **Player-visible change:** the Straegis Titan shows a Heart and an Idle effect in its damaged phase, sent when its phase changes and resent about every 5 s while it is in that phase; they stop on death or leash reset.
- **Dependency status:** none open. Merged.
- **Tests that guard it:** `crates/cell/src/cell/service/npc_ai/titan/phase_effect_tests.rs`, `titan/tests.rs` and a live-DB test (`SequenceOverride` entries). The automated tests are TEST ONLY. Lab session 1 (#2203, RQ-019) ran the server half live against `6fb4f5db0`: L1 and L3 to L9 pass in `server.log` (L3 with a gap, owner question (a)); L2 is unresolved.
- **Never tested:** the client half of lab session 1 for L1 to L9 (server halves pass; frames not graded). Open owner questions (a) to (d) on the spec gap, the leash stop, the first-send window and the respawn id.
- **Lab or gameplay prerequisite:** release and deployment confirmation; a lab run on the Titan (world 1300, stop 22) with frames at the phase change and after the kill; owner answers to (a) to (d).
- **Ready / Not ready:** Not ready. Unreleased; the lab's client rows are unresolved and the owner has not answered (a) to (d).
- **State:** `waiting: release; deployment confirmation; owner answers (a) to (d); client frames`.

### RQ-018 Titan Heart, Base and Idle patch 020 (unsigned)

- **Packets:** NM-K04 (T1 to T3, patch 020).
- **PR:** #2201 (merge `a033c4cb7`).
- **Server version:** `unreleased`.
- **DB changes:** none.
- **Client patch:** `020-nm-titan-heart`, unsigned. The PR body must say "unsigned, lab-load done or failed" (K04 cut rule). Lab-loaded in session 1 with result `unresolved`.
- **Player-visible change:** patch 020 replaces the Titan's Heart, Base and Idle effects in the client (glow at the chest, ground-level effect, sparks), with the object-import and struct-array edits in the patcher that build it.
- **Dependency status:** NM-K10 gate (L1, L2, L3, L6) not met. Patch is not signed.
- **Tests that guard it:** `crates/patchset/src/titan_heart_tests.rs` (for example `real_client_titan_heart`, the committed K04 tests) and `crates/upk/src/patcher/tests/` (`import_ref`, `struct_elem`, `body_component_layout`). TEST ONLY / NOT TESTED LIVE for the server side.
- **Never tested:** the client glow, ground effect, sparks, corpse and Fighter sparkle; all lab frames for patch 020 are `unresolved` (the Beacon column fills every frame).
- **Lab or gameplay prerequisite:** owner signature and manifest approval; a fresh client and a clean beam check first; a lab rerun that passes L1, L2, L3 and L6.
- **Ready / Not ready:** Not ready. Unsigned, the NM-K10 gate is not met, and the client rows are unresolved.
- **State:** `waiting: owner signature; manifest approval; lab rerun (NM-K10 gate)`.

### RQ-019 Lab session 1 (#2203): 79e-2 Titan phase, D13 beam, patches 019 and 020

- **Packets:** NM-D34-79e-2 (rows L1 to L9), D13 beam (rows R2a, R2b), NM-K04 (patch 020, rows R5a to R5c), NM-A12b (patch 019 rows).
- **PR:** #2203 (merge `748bc44dd`, lab record; the lab ran against origin/main `6fb4f5db0`).
- **Server version:** `unreleased` (the lab server was `6fb4f5db0`; the client build is `not recorded`).
- **DB changes:** none in this record.
- **Client patch:** none for 79e-2 and D13 (stock client); 020 for the K04 rows; 019 for the A12b rows.
- **Player-visible change:** (the lab set) the Titan phase effects in its damaged phase; the D13 beam (3501 casts send 3125); the Titan Heart effects (020); and the beacon beam end on death and respawn (019).
- **Dependency status:** the verdicts are `lab-load 019-nm-beacon-beam-end pass-with-gaps` and `lab-load 020-nm-titan-heart unresolved`.
- **Tests that guard it:** the lab rows only (no automated test). Server halves are read from `server.log`, `wire_sent` and `npc.creature` rows.
- **Never tested:** the client half of 79e-2 L1 to L9 (frames not graded); D13 beam in any frame (3125 not shown by the client); patch 019 L5 (the walk) and L7 (6 s and 10 s); patch 020 L1 to L8 (all frames unresolved).
- **Lab or gameplay prerequisite:** the owner answers (a) to (d); the D-NM29 report is owed before signing 019; patch 020 needs a rerun with a fresh client. A lab run is a technical gate, not a batch: the user's yes and a lab lease are needed.
- **Ready / Not ready:** Not ready. Patch 019 is `pass-with-gaps` and 020 `unresolved`; none is signed; the owner questions are open.
- **State:** `waiting: owner answers (a) to (d); D-NM29 report; patch 020 rerun (lab gate)`.

### RQ-020 NM-V00 ScavDog one-shot probe (route not established)

- **Packets:** NM-V00 (first one-shot route, RS-7), with NM-V08 (the results are on main).
- **PR:** the lab results (`lab/nm-v00-results.md`, published by NM-V08 in #2209; the run's server commit is `v0-integration` `16fab1d9c`).
- **Server version:** `unreleased` (`v0-integration` base `d033bc49a`).
- **DB changes:** the ability presentation seed (`npc_ability_presentation.sql`, sequence 3134).
- **Client patch:** none (stock client).
- **Player-visible change:** ScavDog's attack plays its one-shot sequence 3134 on each strike.
- **Dependency status:** RQ-005 (the seed) and NM-K05 for a visible one-shot.
- **Tests that guard it:** `live_db_scavdog_cast_sends_sequence_3134` and `live_db_scavdog_mob_strike_binds_set_1624` (RQ-005). Lab: server rows show 139 of 139 `wire_sent` 3134 (V00-5 Pass).
- **Never tested:** V00-1 (the bite frame), V00-2 (the client `ability.shown` on 10 of 10 casts), V00-9 (end-pose, stuck pose) are `Unresolved`; V00-6, 7 and 8 are `Pass with limitation`; V00-3 and 4 were not run (`Test blocked`); V00-10 to 12 were not reached. Sound was not tested. The run's client build and DB revision are not recorded (V08 identity block).
- **Lab or gameplay prerequisite:** the NM-V00 rerun is lab-gated (the user's yes and a lease). It needs clips or timed frames for V00-1 and V00-9, a `lab_timeline` read for V00-2, a kill on the probe for V00-10 and 11, and an owner decision on non-freezing breakpoints for V00-3 and 4.
- **Ready / Not ready:** Not ready. The route verdict is `Route not established`: V00-1, 2 and 9 are unresolved.
- **State:** `waiting: lab rerun (lab gate); owner decision on breakpoints`.

No meaningful new gameplay test batch is ready yet. Development is continuing.

## 2026-12-05 reconciliation (addendum 5; queue owner NM-Q04)

NM-Q04 assessed the items below on 2026-12-05 and added them as RQ-011 to RQ-020. This section stays as the record of what was in scope; the states are in the blocks.

- PRs merged since the last run whose files may touch `crates/` or `db/resources/`: #2182 (engagement music, default off), #2183, #2187, #2188, #2190, #2195, #2196, #2201 (Titan Heart and base patch 020, lab-loaded in session 1, `unresolved`). Each has a block (RQ-011 to RQ-018); the PR facts came from the merge commits, not `gh pr view`.
- Lab session 1 (#2203, [lab/nm-lab-s1-results.md](../lab/nm-lab-s1-results.md)): patch 019 `pass-with-gaps`, patch 020 `unresolved`, client logs 0 bytes, client build not recorded. A technical lab gate, not a batch.
- NM-V00 first run: results published on main by NM-V08 (#2209) as `lab/nm-v00-results.md`; V00-1, 2 and 9 Unresolved, route not established (RQ-020); the rerun is lab-gated.
- D-NM35 (PB-1's last missing decision) was answered 2026-12-05; PB-1 still waits on the rest of its Missing column.
- No batch is `batch-ready`. The C17 stage columns are not filled by this section.

## 2026-12-06 reconciliation (addendum 6; NM-L06b)

Merged on main since `af47a9ada` (#2209), all `TEST ONLY / NOT TESTED LIVE` unless a results file says otherwise: #2210 (C16 batch 1), #2211 (V09), #2212 (Q04), #2213 (D39), #2214 (D36, D37, D38), #2215 (E24), #2216 (B15), #2217 (D40), #2218 (D41), #2219 (E23), #2221 (D43), #2222 (H07 plan), #2223 (H08), #2224 (H09), #2225 (D44), #2226 (H10), #2227 (E21), #2228 (H11a), #2231, #2232, #2233 (E22a..c), #2236 (D34-78a), #2237 (A32), #2239 (D44b), #2240 (H11b), #2243 (E21b), #2269 (B12 separation), #2271 (ScavDog speed), #2272 (O1 ownership core), #2273 (O2 ownership payouts).

- #2204 is the V00 results record; the C14a seed rows are on main through #2132 (`59dfbabc0`), so the lines that say so stay as written.
- The per-item `RQ-` blocks above were not re-graded in this pass: the queue owner (NM-Q02) adds blocks for the packets above that reach a tester. Nothing merged here is deployed, and none is in `v2026-12-01.2`.
- Lab session 2 (2026-12-06, results files outside git) graded nothing as Pass for a tester batch: patch 020 drew a placeholder cube (L6 FAIL as drawn; cause STRONGLY INFERRED), Beacon 08a UNRESOLVED, aggro cue G3-1..4 NOT TESTED, G3-5 UNRESOLVED.
- No batch is `batch-ready`. The C17 stage columns are not filled by this section.

## 2026-12-07 reconciliation (NM-L06e)

Merged on main since `152707c15`, all `TEST ONLY / NOT TESTED LIVE` (code and tests) or document reads: #2274 (A6-1 ledger), #2275-#2280 (A6-2 records and RE), #2281 (O06h), #2282 (D46a), #2283 (B16a), #2284 (S04a), #2285 (E25), #2287 (O06c), #2289 (O06d), #2290 (S04b), #2292 (B16b), #2293 (O06e), #2294 (L06d), #2295 (O06f), #2296 (wave A6-3 and A6-4 review fixes).

- **Release:** tag `v2026-12-07.1` points at `ecb15108a` (2026-12-07 16:54Z), so everything on main up to #2296, including the items the batch table below calls unreleased, is in a release. Deployment is **not confirmed**: no `provenance/` file records it, so no grouping moves on that account. A fresh `ops` read of the running commit is still owed.
- Nothing merged since `v2026-12-01.2` has been tried in a client except what lab session 1 covered. (corrected 2026-12-07: a player UAT of `v2026-12-07.1` reported FAIL; see ../addendum-7-ledger.md section 1)
- The per-item `RQ-` blocks were not re-graded in this pass (NM-Q02 owns them).
- No batch is `batch-ready`. The C17 stage columns are not filled by this section.

## Proposed batches

At most three groupings by the definition above. A grouping is `batch-ready` only when every field of every member is known and deployment is confirmed in a `provenance/` file; none is.

| Grouping | Members | Definition it meets | Status | Missing |
|---|---|---|---|---|
| PB-1 Turning, facing and aim | RQ-001, RQ-002, RQ-003, RQ-009, RQ-010 | a turning and locomotion reconstruction | `waiting` | RQ-009 is unreleased (so a release and deployment confirmation); the NM-V07 turning baseline lab gate; a fresh `ops` read of the running commit (the last is 2026-12-01 15:01 UTC). |
| PB-2 Ranged fight timing and cover | RQ-004, RQ-006, RQ-008 | a shared foundation change across attack types | `waiting` | all three unreleased; the database rebuild for RQ-006; no deployment evidence; NM-B14 for the real cover band. |
| PB-3 ScavDog proof | RQ-005, RQ-007 | a complete NPC proof | `waiting` | RQ-005 is in release `v2026-12-07.1` (deployment not confirmed); NM-V00 and the patch lab-load gates; the owner's signature and manifest approval for patch 018; NM-K05 for a visible one-shot (NM-C14a rows are already on main). Blocker added 2026-12-06: NM-D46a verdict; the owner's yes for V05 (OD-9). 2026-12-07: NM-D46a merged (#2282; the leash ends the chase, the 7 m trail is UNRESOLVED); the blocker is now the owner's answer on [the chase options](../design/scavdog-chase-intended-behaviour.md) and the NM-D46b re-spec. |

The orchestrator asks the user before any lab gate. When a grouping becomes ready, copy [templates/test-handoff.md](../templates/test-handoff.md) and run its 16-step release check.
