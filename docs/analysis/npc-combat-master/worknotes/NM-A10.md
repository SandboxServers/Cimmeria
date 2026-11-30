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
