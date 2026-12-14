# Work packets, Addendum 8: NM-J36 slicing from V17 S1, and the rerun plan

> **Type:** work packets (architect). **Updated:** 2026-12-14. **Source:** [lab/nm-v17-results.md § 6](lab/nm-v17-results.md#6-defect-candidates-inputs-for-nm-j36-none-is-a-confirmed-fail), [lab/nm-v17-raw/s1-raw.md](lab/nm-v17-raw/s1-raw.md), [work-packets-ad8-j3.md § 5](work-packets-ad8-j3.md#5-wave-j3b-the-lab-checkpoint). **Ruling:** [worknotes/nm-j36-slicing.md](worknotes/nm-j36-slicing.md), ARCHITECT RULING D-NM118 ([README § Decisions](README.md#decisions)).

## 1. Result of the slicing

| S1 candidate | Ruling (D-NM118) | NM-J36 cut |
|---|---|---|
| 1. Male Guard 1380 fired 584 at 3.11-4.31 m; reach is 3.0 m | **Not a defect.** The server's melee boundary and the client's StaffMelee/StaffRanged boundary are the same 3.0 m 3D centre distance for 1380-1383, with no hysteresis on either side (§ 2.1). The seven casts are on the ranged side. No hysteresis band and no seed reach row (either would split the server's intent from the client's posture). | none |
| 2. No sSRtoSM / sSMtoSR sent | **Not a defect.** The client plays both transitions itself from method 22 and its own distance poll (ORIGINAL CLIENT VERIFIED, `re/jaffa-weapon-mode.md` § Q4). They are AnimTree clips, not onSequence ids; the server must not send anything for them (§ 2.2). | none |
| 3. Lab-harness items | Tooling, folded into the rerun driver rules (§ 4.1) and the J3 § 5.2 prerequisites. | none |

No S1 row is FAIL, so no NM-J36 packet is sliced. One harness packet, **NM-J39**, adds the teleport stops the rerun needs (§ 3). Two spec errors in J3 § 5.3 are corrected in place (L01's method 22 value is 3, not 4; L02's transition source is `re/jaffa-weapon-mode.md`). No BlockedDecision is raised now; § 5 lists the conditional cuts and the one that could become an owner call.

## 2. Evidence for the rulings

### 2.1 Candidate 1: where the melee and ranged boundary is

CURRENT CIMMERIA IMPLEMENTATION (worktree `nm-j34`, `867a3c4e4`):

- Reach: `melee_reach_m` (`crates/cell-combat/src/cell/service/npc_ai/melee_reach.rs`) returns the template's `npc_melee_reach` row (`reach_m + body_radius_m`, floored at 1.0 m), else `NPC_MELEE_RANGE` = 3.0 m (`threat/aggro.rs:112`). `db/resources/Entities/Seed/npc_melee_reach.sql` has no row for 1380, 1381, 1382 or 1383, so each is 3.0 m. Template 34 has a row: 2.89 + 0.34 = 3.23 m.
- One reach, one comparison, three users. `cover_band` (`tactical_profile.rs:168`) sets `tactical_intent` to `melee_engage` for a hybrid when `dist <= melee_reach`; `choose_npc_ability_within_reach` (`ability_select.rs:178`) picks melee only when `target_dist <= melee_reach`; the D-NM89 hold `jaffa_waits_for_melee` (`melee_wait.rs:40`) uses the same `melee_reach_m`. `dist` is `npc_pos.distance_to(&target_pos)`, a 3D Euclidean distance (`crates/common/src/math.rs:32`). No hysteresis: the intent flips on the first tick across the line, which is what S1 logged (melee at 1.3-2.5 m, ranged again at 3.1-3.2 m).
- The logged distance is the launch distance. The `decision` row with `dist_to_target` is written in the same `npc_ai_fight` call, immediately before `handle_use_ability` (`fight.rs:482-538`). The only gap is the server's copy of the player position against the client's, which is negligible for a standing player.
- The client. ORIGINAL CLIENT VERIFIED (`re/jaffa-weapon-mode.md` § Q1, Q3): `pawn+0x3D1` is 1 (StaffMelee) when the 3D centre distance to the target is at most `gb+0x150`, a value method 22 sets as whole metres x 100; no hysteresis. NM-J26 sends `round(reach)` (`crates/cell-world/src/cell/space_manager/npc_melee_range.rs`): 3 for 1380-1383 and 3 for 34.
- So for 1380-1383 the server's line (3.0 m) and the client's line (300 UU) coincide. A 584 at 3.11 m is a ranged shot while the client shows StaffRanged: consistent with D-NM89 (OWNER DECISION, 2026-12-08: a Jaffa inside its melee reach does not fire ranged).
- Why no hysteresis band. The client has none and method 22 is its only input. A band that keeps the server in melee past 3.0 m makes it swing while the client shows StaffRanged; a band that keeps it ranged inside 3.0 m makes it fire 584 while the client shows StaffMelee, the visible D-NM89 failure. ARCHITECT RULING D-NM118.
- Why no seed row for 1380-1383. Copying 34's row (3.23 m) would open a 0.23 m band where the server swings and the client still shows StaffRanged. Template 34 already has that band; § 5 CB-1 checks it in S2.
- The 4.2-4.3 m casts. Ranged band by the same rule. Where the NPC and the player stood is UNRESOLVED (S1 recorded no positions; the Guard reset once when the player died, so it need not have been at its spawn). The rerun records both positions per launch (§ 4.1 rules 3 and 6).

### 2.2 Candidate 2: who plays the transitions

ORIGINAL CLIENT VERIFIED (code and data, not seen live), `re/jaffa-weapon-mode.md` § Q4 and feed item 5: `USGWAnim_TransitionByStance` (JaffaAnimTree exports 585 and 586) plays `sSRtoSM` / `sSMtoSR` (0.367 s, Generic AnimSet) on each MeleeDistance flip, keyed on the pawn's previous and current stance bytes. The server's part is method 22 (NM-J26, D-NM101) and method 16, the target (already sent, `target_update.rs`). A server-sent clip would be a new wire behaviour with no sequence id to carry it, and would play on top of the client's own; the 0.367 s must not become a server delay. Under D-NM103 and D-NM89 (server-authoritative, no client patch) there is nothing to change. Three client facts stay NOT TESTED LIVE: method 22 arriving with 3, `pawn+0x3D2 = 3` (U9), and the clip being visible.

## 3. NM-J39 Rerun stops: ranged side, flip band and turn ring

- **Host:** windows. **Agent:** packet-coder. **Wave:** J3b (harness, before the S1 rerun). **Status:** Ready. **Depends:** none (J32 #2347 is merged). **PR:** one PR; merge any time before the next lab session.
- **Worktree:** `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/j3-j39 nm-j39` (ops creates it from `origin/main`). **Commit subject:** `test(debug-area): ranged-side, flip-band and turn-ring player stops for the V17 rerun (NM-J39, D-NM118)`.
- **Goal.** S1 showed that walking does not work in the lab (chat keeps focus; `client_move_to` fails), so every later session drives by teleport only. The rerun needs, besides J32's 2 m and 15 m stops: a stop 0.5 m outside reach on the ranged side, a stop inside template 34's 3.0-3.23 m band, and a ring of stops round 14303, 14304 and 14305 (not 14361: it has no 8 m ring, D-NM118 amendment 1) at fixed bearings so a teleport makes the NPC turn by 30, 45, 90, 135 and 180 degrees (L09).

**Rules (packet-coder skips CLAUDE.md; these are the ones that apply):**

1. `Host: windows`. PowerShell 7 only, never Bash. Begin every command with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-j39;`. Absolute paths; `[IO.File]` with a relative path writes into the main checkout.
2. Never run `cargo` directly: `pwsh tools/build-lane/lane.ps1 cargo <args>`. Run every lane call in the foreground and read its output; do not rerun to read it.
3. Lane order: `lane.ps1 cargo fmt -p cimmeria-cell`; `lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`; `lane.ps1 cargo nextest run -p cimmeria-cell j3_ -- --no-capture`; then `lane.ps1 cargo nextest run -p cimmeria-test-support sentinel_lint` and `lane.ps1 cargo nextest run -p cimmeria-server target_scan`. At most 5 fix rounds per check, then return `failed`.
4. Each test's doc comment says what reverting the change does to it. Revert proof: edit the change out by hand (never `git stash`), run, copy the failing test name and panic text into the report, restore, rerun green.
5. File caps: `j3_stops.rs` is 128 lines; it may grow to at most 240. No other Rust file changes.
6. Docs under `docs/` are CRLF: write with `[IO.File]::WriteAllText('<abs>', ($text -replace "`r?`n", "`r`n"), [Text.UTF8Encoding]::new($false))`, or Edit the file (it is already CRLF). No IPs, account or character names; spawn and template ids only. Label the new table TEST ONLY / NOT TESTED LIVE.
7. Edit only the two files named below. Commit locally with the subject above and the attribution lines your brief gives. No push, no `git stash`, no `git worktree prune`, no rebase. No lab, lease, client or colo.
8. Report: files changed (net lines), every lane call and its result, the revert proof, the printed stop lines. Return exactly one line: `NM-J39 <done|blocked|failed> <commit-sha|-> <report-path>`.

**Write:**

1. `crates/cell/src/cell/service/tests/npc_ai/debug_area/j3_stops.rs`:
   1. Move the body of `stop_for`'s closure into `fn stop_at(records: &[SpawnRecord], mesh: &NavMesh, occ: &PagedOccluder, spawn_id: i32, bearing_deg: f32, dist_m: f32) -> Option<Vector3>` (checks (a), (b), (c) unchanged, partner skip included). `stop_for` becomes `BEARINGS_DEG.iter().find_map(|&deg| stop_at(records, mesh, occ, spawn_id, deg, dist_m))`. J32's output must not change.
   2. Constants, each with a one-line doc comment carrying its label:
      - `STAFF_SPAWNS: [i32; 4] = [14303, 14304, 14305, 14361]` (1380, 1381, 1382, 34).
      - `RANGED_SIDE_M: f32 = 3.5` — ARCHITECT RULING D-NM118: 0.5 m outside the 3.0 m reach (0.27 m outside 34's 3.23 m); the server's intent is `ranged_engage` and the client's threshold (method 22 = 3) is StaffRanged.
      - `FLIP_BAND: (i32, f32) = (14361, 3.12)` — template 34: inside the server reach 3.23 m, outside the client threshold 3 m.
      - `TURN_RING_M: f32 = 8.0` — ranged band, so the NPC stays at its spawn and turns.
      - `TURN_OFFSETS_DEG: [f32; 6] = [0.0, 30.0, 45.0, 90.0, 135.0, 180.0]` (L09, `re/humanoid-stepped-turn.md`).
   3. `fn turn_ring(records, mesh, occ, spawn_id) -> Option<(f32, f32, Vec<Vector3>)>`: for each `base` in `BEARINGS_DEG`, then each `sign` in `[1.0, -1.0]`, compute `stop_at(.., base + sign * off, TURN_RING_M)` for every `off` in `TURN_OFFSETS_DEG`; return `(base, sign, stops)` for the first pair where all six are `Some`, else `None`.
   4. Test `j3_rerun_stops_exist_for_the_staff_jaffa_bodies`, skipping like the J32 test when the `.nav` or `.occ` file is absent. For each id in `STAFF_SPAWNS`: print the partner line as J32 does; `stop_for(.., id, RANGED_SIDE_M)` must be `Some` (panic `"no stop for spawn {id} at {dist} m"`) and prints `.gotolocation DebugArea x y z` (two decimals); for `FLIP_BAND.0` also the stop at `FLIP_BAND.1`; then `turn_ring` must be `Some` (panic `"no turn ring for spawn {id}"`) and prints `turn ring {id} base {base} sign {sign}` followed by one line per offset: `+{off}: .gotolocation DebugArea x y z`.
2. `docs/analysis/npc-combat-master/debug-area/spawn-registry.md`: after the table "J3 player stops (NM-J32)", a section `## J3 rerun stops (NM-J39)` with the line "TEST ONLY / NOT TESTED LIVE. From the `j3_stops` test (`--no-capture`); ARCHITECT RULING D-NM118." and one table, columns `Spawn | Template | Stop | .gotolocation | Before the pull`: four 3.5 m rows, one 3.12 m row (14361), and six turn-ring rows per spawn (`ring +0` ... `ring +180`, base and sign in the Stop cell). Copy the values from the test output; `.despawn` partner as in the J32 table.

- **Test type:** unit, file-based (navmesh and occluder), as J32. **Revert proof:** in `stop_at`, drop the `partner_of` exclusion; the new test panics `no stop for spawn 14303 at 3.5 m` (14304 is 10 m away, inside its own aggro reach). Restore and rerun green.
- **Stop:** a spawn has no 3.5 m stop, no 3.12 m stop or no ring (rings for 14303-14305 only) → return `blocked` with the spawn, the distance and the bearings tried. Do not change the radius, the offsets or a seed; the architect re-rules.

## 4. Rerun plan (NM-J34 sessions; the orchestrator briefs Haiku lab-drivers)

Every session: the owner's fresh yes and a lease (OD-9), a fresh server start, J3 § 5.2 prerequisites (now including the PhysX 2.6.3 legacy core), and the C19 header. Grading per C19 § 4: PASS only when the server, client-receipt and presentation records agree.

### 4.1 Driver rules learned in S1 (front-load in every brief)

1. **Teleport only.** No `client_move_to`, no W/A/S/D. Every position change is a `.gotolocation` to a J32 or J39 stop. Phase C of L02 and the L09 circle become teleports.
2. **Release chat focus** after every typed command and confirm it with a UI read before any hotkey, screenshot burst or the next command (S1: focus stayed in chat and swallowed keys).
3. **Read the position back** after every teleport (an `entity_query` on the player, or the server's position row); a `.gotolocation` Enter can be "posted only" and never reach the server. Retry once, then stop and report.
4. **Arm the event cursor** before the first pull, and read events only after it is armed.
5. **One NPC per pull.** A teleport to 15 m is a pull. Before a pull on 14303 or 14304, `.despawn` the partner with it selected from outside aggro range (the player alive), confirm with `entity_query`. If a second NPC aggroes, stop and report.
6. **NPC at spawn.** Before each row, `entity_query` the NPC and record its position; if it is more than 0.5 m from its spawn, wait for it to settle or reset it (teleport out past 60 m, wait for it to return) before using a stop distance.
7. **Short briefs.** At most about 25 steps per driver brief (the S1 female driver hit its 50-turn limit with no report). One brief per row group; the orchestrator verifies each driver report against the server log and the tap before the next brief.
8. **God mode** only for L04 and L05. L07, L08, L10 and L11 run without it (god mode leaves no absorbed-hit rows).
9. Take every listed screenshot and review it in the same session; record each frame's UTC time for the timeline.

### 4.2 S1 rerun (1380 at 14303, 14304 despawned; 1382 at 14305)

| Row | What to get that S1 did not | Stops |
|---|---|---|
| L00 | entity enter in the tap; idle frame at spawn. The 15 m teleport also pulls, so the idle frame is the first frame after arrival, before the aggro cue (about 2.2 s later in S1) | 15 m |
| L01 | tap: method 22 for the NPC = **3** (1380, 1382); method 16 target on aggro; `client_mem_read` of `pawn+0x3D0..0x3D2` per the J38 recipe at 15 m, 3.5 m and 2 m (expect `0x3D1` 2, 2, 1 and `0x3D2` 3) | 15 m, 3.5 m, 2 m |
| L02 | frame bursts (5 frames over 1 s) across each flip: 15 m to 2 m, 2 m to 3.5 m, 3.5 m to 2 m, 2 m to 15 m; `ai_cast_link` intent per launch; the 12 s stand at 15 m after the last teleport | 15 m, 2 m, 3.5 m |
| L04 | per-shot tap count of onSequence 3154 for 10 eligible shots; review the frames (charge, flash, bolt, impact) | 15 m |
| L05 | per-swing tap count of onSequence 346 for 10 eligible swings, a frame per swing; then 10 launches at 3.5 m: expect 584 only, `0x3D1` = 2 (closes candidate 1 live) | 2 m, 3.5 m |
| L07 | effect_hit both ways with reaction frames (no god mode) | 2 m |
| L08 | five hits: server `stat_update` health against the client's target health (`client_lua_eval`), no god mode | 2 m |
| L10 | Jaffa death (player damage, or GM `.kill` on the selected Jaffa, noted as out-of-band), death frame, respawn at 20 s plus or minus 2 s, partner still despawned | 15 m |
| L11 | teleport the player past the leash (more than 60 m from spawn); the NPC's walk home, full health, `onTargetUpdate` 0, re-engage when pulled again | 15 m, then far |
| L15 | 1382 front frame at 3.5 m and side frame from the ring stop `+90` | 3.5 m, ring +90 |
| L03, L06 | L03 observation frames at combat entry and reset; L06 stays on the owner UAT list | — |

### 4.3 S2 (34 at 14361; 1381 at 14304, 14303 despawned)

J3 § 5.4 rows L04, L05, L09, L10, L11, plus L00, L01 (method 22 = **3** for both; 34's 3.23 m rounds to 3) and the L02 burst for 34. Added for CB-1: at the 14361 stop at 3.12 m, 10 launches; the server should swing 710 (inside 3.23 m) while `0x3D1` reads 2 (StaffRanged); take a frame per swing. L09 by teleport round the 14304 ring (14303 despawned; 34 has no ring): base, +30, base, +45, base, +90, base, +135, base, +180, a frame burst (M8) on each teleport, with M1 yaw rows, M2 tap arrival times and M7 `pre_turn_hold` rows (the facing gate should now fire, since the player lands behind the NPC's aim). M3 from `pawn+0xEC` per the J38 recipe.

### 4.4 S3 (switch on: `CIMMERIA_HYBRID_WALK_FIRE=1`)

- L12 (1383 at 14306): the player stands at the J32 15 m stop; the NPC walks to cover by itself, so the player never moves. Record `attack_while_walking` and `walk_fire_held` rows, the tap onSequence 3154 per walking shot, and frame bursts while it walks. The negative case (no walking shot inside 4.5 m) is graded from the `walk_fire_held` reasons and the logged distance only; no stop can place the player relative to a moving NPC.
- L13 (82 at 14363): J32 15 m stop; rally once at entry.
- L14 (V16 carried rows): before the session the orchestrator lists each V16 row that needs player walking (for example the Ashrak leash approach from the arrival side) and replaces it with a teleport sequence, or marks it owner-driven; no driver walks.

## 5. Conditional cuts (sliced only if the rerun shows the trigger)

| Id | Trigger | Cut | Owner call? |
|---|---|---|---|
| CB-1 | S2: at 3.12 m on 34 the frame shows a melee swing from the StaffRanged posture (`0x3D1` = 2) | NM-J36-L05-34. Options: (a) for Jaffa bodies (the D-NM89 scope) the intent, the D-NM89 hold and the melee pick use the client's whole-metre threshold (`npc_melee_range_m` as f32), the hit reach stays 3.23 m; (b) seed 34's row so reach plus body is 3.0 m (seed change, live-DB pin); (c) accept the 0.23 m band. Recommendation (a): server-only, no seed or client change, and server intent, launch and client posture then agree for every Jaffa template. | No (architect ruling after S2) |
| CB-2 | S1 rerun: method 22 = 3 and `0x3D1` flips, but `0x3D2` is not 3, or no transition clip is visible across the flip | First an RE packet: trace the appearance proxy byte `+0x34` to `pawn+0x3D2` (U9) and find what server data sets it. If a server-side lever exists, a J36 seed or appearance cut. If none: **BlockedDecision**, options (a) accept the missing transitions as a known limitation, (b) a client patch (outside D-NM103's no-patch rule; owner only). Recommendation (a) until a server lever is found. | Only if no server lever |
| CB-3 | Method 22 absent from the tap for a Jaffa, or not 3 | NM-J36-L01: an NM-J26 regression in `crates/cell-world/src/cell/space_manager/aoi.rs` (send on enter view); a unit test in `tests/aoi_npc_melee_range.rs` that fails when the send is removed | No |
| CB-4 | Any 584 launch logged at a distance at most the NPC's reach (3.0 m; 3.23 m for 34) | NM-J36-L05: a D-NM89 regression in `ability_select.rs` / `melee_wait.rs`; an `ai_tick` integration test at reach minus 0.1 m with 710 cooling that asserts no 584 | No |
