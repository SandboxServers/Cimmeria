# NM-A10 ruling: aim gate fixtures, tolerance and the fight.rs cap

Status: architect ruling after the first coder pass returned `blocked` (report `.claude/reports/npc-combat-master/NM-A10-coder.md`). This note amends the NM-A10 spec in `work-packets-a2.md`. Where they differ, this note wins. The spec's Rules 1-11 still bind, with the changes listed below. No owner decision is needed: D-NM4 already decides the gate, and every item below is an architect call.

## Decision summary

1. **Re-spec plus a split into two passes in the same worktree.** Widen the Files list to the fixtures the gate breaks. Do the work in two packet-coder passes, each about 40k tokens, on the branch `npc-combat-master/a10-aim-gate` (worktree `nm-a10`), with two commits. Do not add a new packet or a new branch. Wave A3's merge order is unchanged: NM-A10 merges first.
2. **Fixtures get aimed, not settled, by default.** The 19 failures are fixtures that were never about aim (range, LoS, stance, stun, kill credit). They get a precondition: "the NPC already faces its target". The gate itself is proven by NM-A10's own test and by NM-A18. This follows the NM-B02 precedent (`worknotes/NM-B02.md`: `tick_row.rs` was preset to face the target, and `settle_facing` was added before facing assertions). No asserted value changes.
3. **Tolerance: keep 15 degrees (0.2618 rad), RECONSTRUCTED / Reconstructed.** Record it in three places, listed below. The legacy 45 degree front arc was considered and rejected.
4. **fight.rs: the 6-line cap stands.** Move `Instant::now()` into `facing_gate.rs` behind a thin wrapper, so the call fits on one line.

## Where things stand (uncommitted in `nm-a10`, on merge commit c4306cf68)

- `crates/cell-combat/src/cell/service/npc_ai/facing_gate.rs` (new, 165 lines). It has the constant, `yaw_error`, `defer_until_facing` and 4 unit tests, which pass. Keep it.
- `crates/cell-combat/src/cell/service/npc_ai/mod.rs`: `mod facing_gate;` and `pub use facing_gate::NPC_AIM_TOLERANCE_RAD;`. Keep both.
- `crates/cell-combat/src/cell/service/npc_ai/fight.rs`: 11 added lines. Replace them as described in Pass 2, step 1.
- Do not merge `a3-integration` again: Step 1 of the spec is already done (c4306cf68).

## Pass 1: aim the fixtures (commit 1)

Commit subject: `test(npc-ai): aim NPC fixtures at their targets ahead of the aim gate (NM-A10)`.

**Files (in addition to the spec's Files).**

- `crates/cell/src/cell/service/tests/npc_ai/mod.rs`: one new helper (below), placed after `seed_target_with_threat`.
- Only the failing tests in these 12 files: `tests/npc_ai/ability_range.rs` (5 tests), `attack_sequence.rs`, `combat_stance.rs`, `crowd_control.rs`, `lab_dummy.rs`, `melee_reach.rs` (2), `npc_vs_npc.rs` (3), `occluder_los.rs`, `pet_kill_credit.rs`, `stationary_los.rs` and `training_dummy.rs`, all under `crates/cell/src/cell/service/`, plus `tests/npc_ai_cover_peek.rs`.
- Up to 3 more test files, only if step 2 finds more failures. They must be test-only files in `cimmeria-cell` or `cimmeria-cell-combat`, and you must name them in the report. If step 2 finds a 4th extra file, or a failure in another crate, or a failure in a non-test file, stop and return `blocked` with the list.

**The helper (contract).**

```rust
/// NM-A10: aim NPC `npc_id` straight at `target_id` (yaw = dx.atan2(dz), the
/// `face_target` convention) for fixtures that are not about aim, so the aim
/// gate lets the first AI pass fire. Call it once both entities stand where
/// the test fires. A coincident target (no XZ bearing) is left alone.
pub(super) fn aim_npc_at(mgr: &mut SpaceManager, npc_id: u32, target_id: u32)
```

It writes only `npc.direction = Vector3::new(0.0, yaw, 0.0)`. It does not use `NPC_AIM_TOLERANCE_RAD`, so commit 1 compiles without the gate. `npc_ai_cover_peek.rs` reaches it as `super::npc_ai::aim_npc_at` (the same path as `make_aggression_fixture`).

**Steps.**

1. Keep the gate code in the working tree throughout. Commit 1 leaves it out by adding files by explicit path.
2. Find every failure. Run `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell --no-fail-fast` and `... cargo nextest run -p cimmeria-cell-combat --no-fail-fast`, with no filter. The first pass ran only the `npc_ai` filter, but these callers sit outside it: `ticks/npc_respawn/tests/respawn_target_memory.rs`, the cell-combat `test_fixtures/npc_detectors.rs`, `test_fixtures/npc_surrender.rs` and `detector_tests/target_update.rs`. Any failure that is not an aim deferral (the panic does not trace back to no shot or no `onSequence`) is a finding: stop and return `blocked`.
3. Fix each failing test with **approach A** (the default): one `aim_npc_at(&mut mgr, <npc>, <target>);` line with a `// NM-A10: fixture is not about aim.` comment. Put it after the target is placed and before the first AI pass that the test expects to fire. In `npc_vs_npc.rs`, aim each NPC that is expected to fire at the enemy it is expected to pick.
4. Use **approach B** only where A cannot work, and name each use in the report. A cannot work when the test asserts a facing or yaw message, or the facing-before-`onSequence` order (pre-aiming would remove the thing it measures), or when the bearing changes between setup and the shot. Approach B is `crate::cell::service::npc_ai::settle_facing(&mut mgr);` before the pass that is expected to fire, with the same `// NM-A10:` comment. If that pass already ran and deferred, add one `npc_ai_retry_sweep` call after the settle.
5. Caps:
   - Insertions only: `git diff` on a fixture file shows no `-` line.
   - At most 3 inserted lines per failing test and 12 per file (the helper in `mod.rs` may be up to 20).
   - No assert, expected count, timestamp, cooldown, damage or Health value changes or goes away. No `#[ignore]`.
   - If a test needs more than this, leave it failing, finish the rest, and return `blocked` naming it with the panic.
6. Size caps: the hard cap of 700 lines holds. `ability_range.rs` (549 lines) and `npc_vs_npc.rs` (501) are already past the soft cap. They may grow by their inserted lines, and you must not split them in this packet.
7. Check that the fixtures are harmless on their own. Comment out the fight.rs gate call as a scratch edit and run `... cargo nextest run -p cimmeria-cell npc_ai`: it must be green. Restore the call. Then re-run the step 2 runs with the gate on: they must be fully green. Then run `cargo fmt --check` and `cargo clippy --all-targets -- -D warnings` on `-p cimmeria-cell`.
8. Commit only the fixture files and `tests/npc_ai/mod.rs`, by explicit path. Update this worknote's progress section (CRLF), then return `NM-A10 done <sha> <report>` with the report's Open items saying "pass 2 next".

## Pass 2: the gate, its test, the pins and the doc (commit 2, the spec's subject)

1. **fight.rs (6-line cap; it is at 622 lines).** In `facing_gate.rs`, add:
   `pub(super) fn defers_now(space_mgr: &mut SpaceManager, npc_id: u32, target_id: u32, ability_id: i32) -> bool { defer_until_facing(space_mgr, npc_id, target_id, ability_id, Instant::now()) }` (rustfmt decides the layout).
   Replace the 11 fight.rs lines with exactly this, in the same place:
   ```rust
       // Aim gate (NM-A10): wait, turning, until the NPC faces its target.
       if super::facing_gate::defers_now(space_mgr, npc_id, target_id, chosen_ability) {
           return;
       }
   ```
   With the blank line, that is 5 added lines. If rustfmt still wraps it, rename the wrapper to something shorter. Do not import into fight.rs and do not add lines past the cap.
2. Write the integration test `npc_facing_away_turns_before_it_fires` and its `mod facing_gate;` line, exactly as the spec says. Do the revert proof on the fight.rs call (it must fail on "no onSequence"). This is the gate's guard. The pass 1 fixtures do not weaken it, because this test never calls `aim_npc_at`.
3. Update the NM-A02 pins in `sync_by_attack_class.rs` only if they now fail, each with a `// NM-A10:` note (spec).
4. Write the `docs/gameplay/npc-ai.md` paragraph `Aim gate (NM-A10)`, as described in the tolerance section below. Make it CRLF.
5. Run the spec's lane list in full, plus the no-filter runs from pass 1, step 2, on both crates. Commit by explicit path with the spec's subject, then update this note's progress section.

## Tolerance ruling (15 degrees)

- Value: `NPC_AIM_TOLERANCE_RAD = 0.2618` (15 degrees). Evidence class RECONSTRUCTED, status Reconstructed, TEST ONLY / NOT TESTED LIVE.
- Derivation: one 100 ms turn step is `NPC_TURN_RATE_RAD_PER_SEC x 0.1 = 0.19 rad` (11 degrees; the rate is ORIGINAL CLIENT VERIFIED, NR-41b) plus margin. So a turning NPC waits at most one tick past alignment. `step_yaw` lands exactly on a still target's bearing, so the tolerance only matters for a moving target (NM-A18).
- Considered and rejected: the legacy front arc `CAS_FRONT_FACING = pi/4` (45 degrees; EARLIEST LEGACY DATA, `deprecated/python/common/Constants.py:92-100`, ported in `crates/cell-console/src/cell/console/query.rs`). It classifies which side of a target an attacker stands on. It is not an aim check. At 45 degrees the NPC would still visibly fire before it faces the player, which is the bug this packet fixes (handoff 9.4). NM-A07 records no aim tolerance.
- Record it in three places:
  - the constant's doc comment in `facing_gate.rs`: add the rejected 45 degree arc in one line;
  - the `npc-ai.md` paragraph: the value, the derivation, both evidence classes and the 45 degree note;
  - the pass 2 coder report, under Evidence.
- The orchestrator adds a line to the README's wave A3 close-out naming it as a reconstructed value for NM-V01 to check in the lab (aim row).

## Rules this ruling adds (packet-coder skips CLAUDE.md)

- PowerShell only. Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a10;`. Run every cargo call through `pwsh tools/build-lane/lane.ps1`, in the foreground. Never call cargo directly.
- No `git stash`, `git worktree prune`, push, amend or rebase. Add files by explicit path. End each commit with the attribution lines from your brief.
- This file and `docs/gameplay/npc-ai.md` are CRLF. Convert with `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`. Then `git ls-files --eol <file>` must show `w/crlf` (or `i/` empty for an untracked file).
- Never edit `death/mod.rs`, a seed, or any runtime file other than the three gate files.
- Report path (both passes): `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a10\.claude\reports\npc-combat-master\NM-A10-coder.md`. Overwrite it, keeping a one-line history of the earlier passes at the top.

## Progress

- Pass 0 (first coder): blocked on fixtures; gate code written, uncommitted.
- Pass 1: done (commit NM-A10 aim fixtures, pass 1 of 2). Extra files: cell-combat detector_tests/cover_cadence.rs, titan/cast_tests.rs, test_fixtures/mod.rs (helper aim_npc_at). Pass 2 next.
- Pass 2: done (commit fix(npc-ai): NPC fires an aimed ability only once it faces its target (NM-A10)). Gate, test, NM-A02 pins and npc-ai.md paragraph. The sync_by_attack_class loop gained facing_tick (message_loop runs it; the loop did not). Finding: the in-tolerance avatar update lands one pass after the first Source onSequence (pinned, not fixed).
- Pass 2 open item: the live-DB tier (live-db-test.ps1 debug_area_combat) has about 50 more gate-induced failures beyond the NM-A02 pins (beacon_effect_lifecycle, roster::*, reference::*, creatures::titan, sync_cadence, tactical_range, jaffa_melee_casts and others; the drivers call npc_ai_tick once or loop without facing_tick). Verified: with the gate scratch-disabled only the sync pins fail. Needs a pass 3 (aim fixtures or add facing_tick to the loops) and an architect ruling.

## Ruling 2 (after pass 2): live-DB drivers, the B2 merge, A10-2 and acceptance

Status: architect ruling on the pass 2 report (`.claude/reports/npc-combat-master/NM-A10-coder-3.md`, head d506e11c8). This section amends the spec and Ruling 1. Where they differ, this section wins. No owner decision is needed.

### Decision summary

1. **Pass 3 in the same worktree, one commit, after a B2 merge.** Two kinds of driver get two fixes. A driver that models `message_loop` (Kind L) gains `facing_tick`, as message_loop.rs:233 runs it. Every other driver (Kind T) gains one call to a new shared helper, `finish_aim`, right after its `npc_ai_tick` call. The `settle_facing` lines that #2116 added are dropped from the two sync loops, because those loops now run the real turn.
2. **A10-2: accept with a follow-up, NM-A10b.** NM-A10b lands in wave A3 after NM-A10 and before NM-A18, so main never sees the lag. The wave A3 PR does not open without it.
3. **The A10 acceptance wording** is recorded below, under "A10 acceptance as recorded".

### Why the drivers fail

`fight.rs` calls `face_target` (which only sets a `FacingGoal` since NM-B02) and then the gate. A driver that never runs `facing_tick` never turns, so the gate holds forever. The B2 fix in #2116 (6ac8c4a5a) put `settle_facing` after `npc_ai_tick` in the two sync loops. A10 must not copy that fix into the sync loops. It finishes the turn inside the AI pass, so the next pass's AoI tick sends the aimed yaw before the retry sweep fires. That makes A10-2 look met in the test while production still lags one pass. Pins must model `message_loop`.

For the tight drivers (no AoI tick, no sleep), settling after the tick would delay the first launch by one AI tick and change counts. `finish_aim` instead runs the gate's own retry at once. The fixture then fires in the tick it always fired in, through the real deferral path, at the target the fight pass chose.

### Step 0 (ops, before pass 3)

In `nm-a10`: `git fetch origin npc-combat-master/b2-integration`, then `git merge --no-ff origin/npc-combat-master/b2-integration`. This brings in 6ac8c4a5a, the only commit A10 lacks. `git merge-tree` showed a clean merge at 6ac8c4a5a on 2026-11-30. If b2-integration has moved and the merge conflicts, return `blocked` to the architect. Do not resolve the conflict.

### Pass 3 (packet-coder, about 40k tokens, `Host: windows`)

Commit subject: `test(npc-ai): live-DB drivers run the aim gate's turn (NM-A10, pass 3)`.
Report: `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a10\.claude\reports\npc-combat-master\NM-A10-coder-4.md`. Put a one-line history of passes 1-2 at the top.

**Files.** All paths are under `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/` (call it `dac/`).

- New `dac/aim.rs` (at most 60 lines) holding `finish_aim`, and one `mod aim;` line in `dac/mod.rs` (376 lines), in alphabetical order.
- Kind T, one inserted call per driver site, only in tests that fail:
  - `cover.rs` (`ai_tick`)
  - `live_db.rs` (the `pass` helper near line 245; the file is 492 lines and may grow by these lines only)
  - `death_respawn.rs`
  - `corrective/beacon_effect_lifecycle.rs`
  - `corrective/disengage_and_switch.rs` (`ai_tick_msgs`, before its drain)
  - `corrective/jaffa_melee_casts.rs`, `corrective/ranged_fx.rs`, `corrective/regression_section15.rs` (`tick`), `corrective/scavdog.rs`
  - `corrective/tactical_range.rs`, inside the `live_tick!` macro body
  - `creatures/titan.rs`
  - `reference/melee_preference.rs`, `reference/placeholder_policy.rs`, `reference/pru_melee_investigation.rs`
  - `roster/melee_spacing_investigation.rs`, `roster/presentation.rs`, `roster/spacing_investigation.rs`
- Kind L, the loops that call `run_aoi_tick` and sleep 100 ms:
  - `corrective/sync_cadence.rs`
  - `corrective/sync_by_attack_class.rs`, which already has `facing_tick`
  - `roster/twilla_after_death.rs` already has `facing_tick`. If it still fails, do not edit it; name it in the report.
- At most 3 more test files in `cimmeria-cell`, only if the runs below find failures there. Use the same two fixes and name the files in the report. A 4th file, a failure in a non-test file, or a failure that is not an aim hold (no shot, or no `onSequence`): stop and return `blocked` with the list.

**Helper contract (`dac/aim.rs`).**

```rust
/// NM-A10: for drivers that call `npc_ai_tick` without the 100 ms loop (no
/// `facing_tick`, no retry sweep). The NPCs the aim gate held this tick are the
/// pending-retry NPCs whose `FacingGoal` is still more than
/// `NPC_AIM_TOLERANCE_RAD` from their yaw. Finish their turn and run the gate's
/// retry now, so a fixture that is not about aim fires in the tick it always did.
/// Launch-failure retries already passed the gate and are left alone.
/// Call it right after `npc_ai_tick`, before any drain or `pending_cast` edit.
pub(super) async fn finish_aim(tx: &mpsc::Sender<CellToBaseMsg>, mgr: &mut SpaceManager, events: <same type as npc_ai_tick's>)
```

The body is the doc above, in order:

1. Collect `held` from `mgr.pending_ai_retries`: entities with `extensions.get::<FacingGoal>()` where the wrapped difference is more than the tolerance. Compute it as `let d = (goal - yaw).rem_euclid(TAU); d.min(TAU - d)`.
2. If `held` is empty, return.
3. Call `settle_facing(mgr)`.
4. For each id in `held`, set `ai_retry_at = Some(Instant::now())`.
5. Call `npc_ai_retry_sweep(tx, mgr, events).await`.

Imports come from `crate::cell::service::npc_ai::{npc_ai_retry_sweep, settle_facing, FacingGoal, NPC_AIM_TOLERANCE_RAD}`. Callers reach it as `super::aim::finish_aim` from files directly in `dac/`, and as `super::super::aim::finish_aim` from the subfolders. A driver that builds `events` inline in the `npc_ai_tick` call builds its own the same way in the inserted call.

**Kind L fix.**

- Insert `crate::cell::service::npc_ai::facing_tick(&mut mgr);` right after `npc_movement_tick`, with the same two-line `// NM-A10:` comment `sync_by_attack_class.rs` uses.
- In both sync files, delete #2116's 4 lines after `npc_ai_tick` (the `settle_facing` call and its 3 comment lines). These are the only deletions allowed, apart from the re-pins below. The comment on those lines states their own reason (the loop did not run `facing_tick`), and that reason no longer holds.
- `sync_by_attack_class.rs` then equals d506e11c8's version of the loop, which was green (12 passed).

**Re-pins in `sync_cadence.rs`.** Its S1 tests (`face_away: true`, "attack precedes turn") and S3 (the NPC faces +z and the player arrives at -x) pin the pre-gate timing, so the gate moves them. Re-pin only these values, as measured, each with a `// NM-A10:` note. Follow the `sync_by_attack_class.rs` pattern:

- the first launch pass;
- O1's `facing == Some(src + 1)` for the first launch (expect it to stay `launch + 1`, the A10-2 lag);
- the O3 cadence lists and S3's "every launch on a 20-pass AI pass" check. Apply both from the second launch on.

No other asserted value changes.

**Steps.**

1. Confirm that step 0's merge is HEAD^1 or HEAD. Then run `pwsh tools/build-lane/live-db-test.ps1 debug_area_combat` and save the failing list.
2. Write `aim.rs` and the `mod` line. Fix each failing driver: Kind L if the loop sleeps 100 ms and calls `run_aoi_tick`, otherwise Kind T. Then do the sync-file deletions and re-pins.
3. Harmless check: comment out the fight.rs gate call as a scratch edit and run `live-db-test.ps1 debug_area_combat`. Only the re-pinned sync values may fail, because `held` is empty with the gate off. Restore the call.
4. With the gate on, run, in order:
   - `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell`
   - `... cargo clippy -p cimmeria-cell --all-targets -- -D warnings`
   - `... cargo nextest run -p cimmeria-cell npc_ai`
   - `pwsh tools/build-lane/live-db-test.ps1 debug_area_combat`, which must show 0 failures
   - `pwsh tools/build-lane/live-db-test.ps1 live_db`, which must show no failure beyond the b2-integration baseline (3009 passed there, per waveB2-fix-2)
5. Commit by explicit path, then append one Progress line (CRLF) to this note.

**Rules (inlined; packet-coder skips CLAUDE.md).**

1. PowerShell only. Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a10;`. Run every cargo call through `pwsh tools/build-lane/lane.ps1` or `live-db-test.ps1`, in the foreground. Never call cargo directly. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then return `blocked`.
2. Edit only the files above. Never edit `fight.rs`, `facing_gate.rs`, `death/mod.rs`, a seed or any runtime file.
3. Insertions only, apart from the named sync deletions and re-pins: `git diff` on a Kind T file shows no `-` line. Each driver site gets at most 8 inserted lines, and each file at most 12. No `#[ignore]`. No assert, count, pass number, damage, cooldown or Health value changes outside the `sync_cadence.rs` re-pins.
4. Files: soft cap 500 lines, hard cap 700. Do not split any file in this pass.
5. No `git stash`, `git worktree prune`, push, amend, rebase or merge. Add files by explicit path. End the commit with the attribution lines from the brief.
6. This note is CRLF. Convert with `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`. Then `git ls-files --eol` must show `w/crlf`.
7. Label results TEST ONLY / NOT TESTED LIVE. The lab is not touched.

### Merge order against #2116

1. Step 0 merge, then pass 3, then the packet-reviewer covers passes 1-3. Pass 3 does not wait for #2116.
2. #2116 (b2-integration to main) merges first. NM-A10 does not merge into `npc-combat-master/a3-integration` before it.
3. Ops merges main into `a3-integration`, then merges `a3-integration` into `nm-a10`. That is a no-op for the two sync files, because 6ac8c4a5a is already in. If #2116 gained commits under `tests/npc_ai/` after 6ac8c4a5a, rerun `live-db-test.ps1 debug_area_combat` before merging.
4. NM-A10 merges into `a3-integration` with `--no-ff`. Retire `nm-a10` the same day.
5. Then NM-A10b, then NM-A18 (whose dependency becomes "NM-A10b merged"), then the rest of wave A3.

### A10-2 ruling: accept with follow-up NM-A10b

**What happens in production.** `message_loop` runs `run_aoi_tick` first, then `facing_tick`, then the retry sweep. The yaw enters tolerance in pass N, and the sweep fires the Source `onSequence` in pass N. The avatar update carrying that yaw goes out at pass N+1's AoI tick. The earlier turn updates do precede the `onSequence`. The yaw the witness has at that moment is at most the tolerance plus one step off (0.2618 + 0.192 = 0.454 rad, about 26 degrees).

**Why a follow-up, not a fix here.** This is a big step from firing facing away, but it misses D-NM4 by one pass on the deferred launch. The fix is server-authoritative and needs no client patch. It also changes `finish_aim`, the integration test and both sync pins, which pass 3 is still building. Folding it into pass 3 would push the pass past 40k tokens.

**NM-A10b: the aimed yaw reaches witnesses before the first launch.** `Host: windows`. Agent: packet-coder, about 40k tokens. Wave A3. Depends on NM-A10 merged into a3-integration.

- Branch `npc-combat-master/a10b-aim-sent`, worktree `nm-a10b`.
- Commit subject: `fix(npc-ai): a held NPC fires only after its aimed yaw is sent (NM-A10b)`.
- Docs row: `docs/gameplay/npc-ai.md` (one sentence in "Aim gate (NM-A10)", CRLF).

**Change** (in `facing_gate.rs` only; `message_loop.rs` is untouched):

- Add `pub struct AimHeld(pub u32)` (the target id), as an entity extension.
- `defer_until_facing` inserts it when it defers.
- In the in-tolerance branch:
  - If the NPC holds `AimHeld(t)` with `t == target_id`, remove the marker, set the same 100 ms retry, queue the NPC in `pending_ai_retries`, log one debug row (`decision_outcome="facing_sent"`) and return `true`.
  - If `t` names another target, remove the marker and go on.
- An NPC that was already aimed never gets the extra hold.

The result: the fire lands in the next pass, whose AoI tick already sent the in-tolerance yaw. The cost is one extra 100 ms on a deferred launch only. Export `AimHeld` next to `NPC_AIM_TOLERANCE_RAD`. `facing_gate.rs` stays under 250 lines.

**Tests.**

- Unit:
  - `in_tolerance_after_a_hold_waits_one_more_tick`
  - `already_aimed_npc_fires_without_an_extra_hold`
  - `marker_for_an_old_target_is_dropped`
- `tests/npc_ai/facing_gate.rs`: add an AoI tick and a sweep after the extra hold. Assert that the in-tolerance avatar update precedes the Source `onSequence` in the witness's order.
- `sync_by_attack_class.rs`: flip the A10-2 pin to `aimed == Some(launches[0])`, with that Moved row before the Source row in the pass, and re-measure `launches[0]` (expect 56).
- `sync_cadence.rs`: re-measure the first-launch and O1 pins the same way.
- `dac/aim.rs`: `finish_aim` also selects NPCs holding `AimHeld`, and runs the forced retry at most twice.
- Revert proof: remove the marker check. The flipped pin and the integration order assert must fail.

**Files.** The four above, plus `aim.rs`, `mod.rs` (the export) and `npc-ai.md`. Add at most 3 pass 1 fixture files if one of them breaks, using `finish_aim` or `aim_npc_at`. A 4th breaking file means stop and return `blocked`.

**Lane.**

- fmt and clippy `-D warnings` on `cimmeria-cell-combat` and `cimmeria-cell`.
- `nextest -p cimmeria-cell-combat facing_gate`.
- `nextest -p cimmeria-cell npc_ai`.
- `live-db-test.ps1 debug_area_combat`, with 0 failures.

**Acceptance.** For every NM-A02 attack class, the in-tolerance facing update reaches the witness in the launch pass, before the Source `onSequence`. This closes A10-2.

### A10 acceptance as recorded

- **A10-1: met (TEST ONLY / NOT TESTED LIVE).** An NPC whose yaw is more than 15 degrees off its target fires nothing that pass and keeps turning at the NM-B02 rate. It fires on the first 100 ms retry at which its yaw is within `NPC_AIM_TOLERANCE_RAD` (0.2618 rad, RECONSTRUCTED; the lab aim row is NM-V01's). The guard is `npc_facing_away_turns_before_it_fires`; its revert proof fails on "must not fire yet".
- **A10-2: partly met, accepted with follow-up NM-A10b.** Every launch after the first goes out already aimed. On the first, deferred launch, the turn's facing updates precede the Source `onSequence`. The in-tolerance avatar update reaches the witness one AoI pass (100 ms) later, with the witnessed yaw at most about 26 degrees off. This is pinned as measured in `sync_by_attack_class.rs` and `sync_cadence.rs`. NM-A10b closes it before the wave A3 PR.
- **A10-3: met.**
  - There is no seed diff.
  - The gate never changes a cooldown or the chosen ability (unit tests).
  - Non-aim fixtures are aimed through `aim_npc_at` (pass 1), or held and retried at once through `finish_aim` (pass 3).
  - No asserted value changed outside the two sync pin files.
- **A10-4 (added): the live-DB tier is green.**
  - `live-db-test.ps1 debug_area_combat` shows 0 failures.
  - `live-db-test.ps1 live_db` shows no failure beyond the b2-integration baseline.
  - Every message_loop-style driver runs `facing_tick` in message_loop's order.
- NM-A10 pass 3: finish_aim (aim.rs) added after npc_ai_tick in 18 tight drivers (17 plus live_db_npc_vs_npc.rs); sync_cadence re-pinned (first launch 39 to 55 or 46, O3 from the second launch), settle_facing removed from the real-loop drivers. finish_aim runs a second npc_ai_tick, not npc_ai_retry_sweep (the sweep leashes arena NPC-vs-NPC fighters on threat_empty; follow-up). TEST ONLY / NOT TESTED LIVE.
