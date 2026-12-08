# NPC combat master: work packets, addendum 6 follow-ups (wave A6-6)

> Type: reference (work packets). Audience: packet-coder, packet-reviewer, orchestrator. Written 2026-12-07 at `ecb15108a` (#2296) by NM-L06e, from the wave A6-3/A6-4 review follow-ups. Companions: [README.md](README.md) (ledger), [work-packets-ad6.md](work-packets-ad6.md) (waves A6-1..A6-5, its rules block R), [RESUME.md](RESUME.md). Nothing here authorizes a lab run, signing or deployment.

## 1. Wave A6-6, PR mode and merge order

| Packet | What | Agent | Status | Depends on | Worktree, branch |
|---|---|---|---|---|---|
| NM-O06j | Split `death/mod.rs` (695 lines) along its natural seam | packet-coder | Ready | none | `nm-o06j`, `npc-combat-master/a6-o06j` |
| NM-O06i | Shared ownership test fixture, `cell-world` | packet-coder | Ready | none | `nm-o06i`, `npc-combat-master/a6-o06i` |
| NM-O06k | Shared ownership test fixture, `cell-combat` | packet-coder | BlockedDependency | NM-O06j merged (both edit `death/mod.rs`) | `nm-o06k`, `npc-combat-master/a6-o06k` |
| NM-S04c | Idle-unticked gauge: comments and docs say what the code counts | packet-coder | Ready | none | `nm-s04c`, `npc-combat-master/a6-s04c` |
| NM-S04d | Corpse despawn test: one test per guarded line | packet-coder | Ready | none | `nm-s04d`, `npc-combat-master/a6-s04d` |
| NM-B16c | Roster tests: one make-room rewind helper (low priority) | packet-coder | Ready | none | `nm-b16c`, `npc-combat-master/a6-b16c` |
| NM-S04e | Corpse out of `Dead`: the behaviour (finding F2 and the S04c count) | architect re-spec, then packet-coder | BlockedDecision (architect: NM-S04a-R1 addendum F2) | the ruling | cut at the gate |

- **PR mode:** one PR per packet. Ops cuts each worktree with `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a6-<id> nm-<id>` from `origin/main`.
- **Merge order:** NM-O06j before NM-O06k (O06k adds a `mod` line to the file O06j splits; cut O06k's worktree after O06j merges). The rest in any order; NM-B16c last if the queue is busy. No two Ready packets edit the same file.
- **Wave review:** one packet-reviewer at the boundary over the five packets cut in step 1 (O06j, O06i, S04c, S04d, B16c). It checks that O06i moves helpers without changing a test's assertions, and that S04c's wording matches the code at `sweep.rs` `before_tick`. NM-O06k gets its own packet-reviewer pass after NM-O06j merges, with the same check (helpers move, no assertion changes).
- All six are server-only test, comment or docs work: no wire, client, seed or content change, and no behaviour change. TEST ONLY / NOT TESTED LIVE.

## 2. Rules every packet in this file carries

packet-coder skips CLAUDE.md, so these are the repo rules each packet needs. Each packet below names the ones that apply.

- **R1 Host.** `Host: windows`. PowerShell 7 only, never Bash. Begin every command with `Set-Location <worktree>;`. Absolute paths; `[IO.File]` calls with a relative path hit the main checkout.
- **R2 Build lane.** Never run `cargo` directly (a hook refuses it). Compiles: `pwsh tools/build-lane/lane.ps1 cargo <args>`. Live-DB tests: `pwsh tools/build-lane/live-db-test.ps1 <filter>` (it reloads `sgw_<worktree>` from the seeds). Run every lane call in the foreground and read its output; do not rerun just to read.
- **R3 Lane order.** (1) `lane.ps1 cargo fmt -p <crate>`; (2) `lane.ps1 cargo clippy -p <crate> --all-targets -- -D warnings`; (3) `lane.ps1 cargo nextest run -p <crate> <filter>`; (4) `lane.ps1 cargo nextest run -p <crate>`; (5) the packet's live-DB set; (6) `lane.ps1 cargo nextest run -p cimmeria-test-support sentinel_lint` and `lane.ps1 cargo nextest run -p cimmeria-server target_scan`. At most 5 fix rounds per check; then stop and return `failed`.
- **R4 Tests.** Unit tests live in a sibling `tests.rs` or `<name>_tests.rs` (`#[cfg(test)] mod ...;`). Live-DB tests are named `live_db_*` and start `let pool = require_db_or_skip!();`. Every new or changed test's doc comment names the revert that makes it fail. **Revert proof:** edit the runtime line out by hand (never `git stash`), run the test, copy the failing name and assertion into the report, restore, rerun green.
- **R5 File caps.** Soft cap 500 lines, hard cap 700. New files at most 400. A refactor packet moves code; it never changes an assertion.
- **R6 Docs.** Files under `docs/` are CRLF. Write them with `[IO.File]::WriteAllText('<abs>', ($text -replace "`r?`n", "`r`n"), [Text.UTF8Encoding]::new($false))`, or Edit a file that is already CRLF; check 0 bare LF after. Never hand-edit a `<!-- gen:NAME -->` block. `docs/gameplay/npc-ai.md` changes net 0 lines (it is over the cap).
- **R7 Git.** Edit only the named files. Commit locally with the packet's subject and the attribution lines the dispatch brief gives. No push, no `git stash`, no `git worktree prune`, no rebase.
- **R8 Labels.** A comment or doc that states a rule carries its label: ARCHITECT RULING (id), OWNER DECISION (id), STRONGLY INFERRED, UNRESOLVED, or TEST ONLY / NOT TESTED LIVE.
- **R9 Report and return.** Report: `<worktree>\.claude\reports\npc-combat-master\<packet>-coder.md` (files changed with net lines, every lane call and its result, the revert proof, anything left over). Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`. A stop condition returns `blocked` with the reason.
- **R10 No lab.** No packet here touches the lab, a lease, a client or the colo.

## 3. Packets

### NM-O06j Split `death/mod.rs` along its seam (review follow-up N9)

- `Host: windows`. Agent: packet-coder. Wave A6-6. Commit subject: `refactor(combat): move the death transition out of death/mod.rs (NM-O06j)`. Test type: none new (pure move; the existing `death` unit tests are the guard). Rules: R1-R5, R7, R9, R10. Budget: about 25k working tokens.
- **Why.** `crates/cell-combat/src/cell/abilities/death/mod.rs` is 695 lines, 5 under the hard cap; any further ownership or death change breaks the cap.
- **Files (only these)**
  - `crates/cell-combat/src/cell/abilities/death/mod.rs` (695 lines): remove `apply_death_transition` (its `#[tracing::instrument]` attribute at about line 53, the doc comment above it, and the body from line 59 to the closing brace at about line 367). Add `mod transition;` next to `mod side_effects;` (about line 669) and `pub(super) use transition::apply_death_transition;` with the other `use` lines. Target: under 400 lines.
  - New `crates/cell-combat/src/cell/abilities/death/transition.rs`, at most 360 lines: a two-line `//!` doc ("The death transition: kill-site state, the corpse wire burst and the dead-state flip. Called only by `resolve_death`."), the `use` lines the function needs (copy from `mod.rs` only what the moved body uses), then the function, its attribute and its doc comment, byte for byte.
- **Visibility.** `apply_death_transition` is `pub(super)` in `death`; callers today are `death/mod.rs:541` (`resolve_death`) and `death/tests.rs` (lines 100-387). In `transition.rs` make it `pub(in crate::cell::abilities)` so the `pub(super) use` re-export keeps both callers compiling unchanged. Check with `git grep -n "apply_death_transition" -- crates`; no caller outside `death/` may appear.
- **Do not** touch `side_effects.rs` (581 lines; do not grow it), `owner_credit.rs`, `npc_only_kill.rs`, the test module list (lines 674-695), `resolve_death`, `kill_npc_out_of_band` or `resolve_death_for_test`.
- **Lane set (R3, package `cimmeria-cell-combat`):** fmt; clippy `-D warnings`; `nextest run -p cimmeria-cell-combat death`; full `nextest run -p cimmeria-cell-combat`; `live-db-test.ps1 attribution_live_db`; sentinel_lint and target_scan.
- **Stop conditions:** a moved line needs a change other than its `use` path or visibility; `mod.rs` is still over 500 lines after the move; any test count in `death` changes.
- **Acceptance.** O06j-1: `mod.rs` under 400 lines, `transition.rs` at most 360, the moved function identical apart from visibility. O06j-2: the `death` test count is the same before and after (record both in the report).

### NM-O06i Shared ownership test fixture, `cell-world` (review follow-up N8, part 1)

- `Host: windows`. Agent: packet-coder. Wave A6-6. Commit subject: `test(npc): one ownership test fixture in cell-world (NM-O06i)`. Test type: unit (in-memory, nextest); no new test. Rules: R1-R5, R7, R9, R10. Budget: about 35k working tokens.
- **Why.** Four test files in `crates/cell-world/src/cell/ownership/` repeat the same helpers; the A6-3 wave review found them drifting (two `form_squad` shapes).
- **Files (only these)**
  - New `crates/cell-world/src/cell/ownership/fixture.rs`, at most 160 lines, declared in `ownership/mod.rs` as `#[cfg(test)] mod fixture;` next to the other test modules (lines 11-23); items `pub(super)`.
  - `edge_tests.rs` (220), `sweep_tests.rs` (310), `loot_rights_tests.rs` (209), `tap_tests.rs` (167): delete the moved helpers and add `use super::fixture::*;` (or named imports). Leave `tests.rs` (policy tests on plain values) alone.
- **Move into `fixture.rs`** (each is identical, or differs only by the player list, in the files named):
  - Constants `HOLDER: u32 = 7` and `MATE: u32 = 8` (player ids 1007 and 1008 come from `add_pet_owner`: entity id + 1000).
  - `world_with(players: &[u32]) -> SpaceManager`: Agnos loaded (the two XML strings as they are), `seed_pet_template(&mut mgr, PET_FIXTURE_TEMPLATE_ID)`, then `add_pet_owner(&mut mgr, id, "Agnos", [10.0, 0.0, 10.0], 12)` per id. Each file keeps a one-line `fn world()` that calls it with its own list (`[HOLDER, MATE, THIRD]` in edge, `[HOLDER, MATE]` in sweep and loot_rights, `[HOLDER, MATE, STRANGER]` in tap, where `add_player` is the same call).
  - `spawn_npc` (edge, sweep, tap), `far_away` (edge, sweep), `hold_by_owner` (edge, sweep), `state` (edge, sweep, tap), `corpse_with_loot` and `rights` (edge, loot_rights).
  - `form_squad(mgr, mates: &[i32])`, the edge_tests shape (leader 1007, members named `P<pid>`). sweep_tests and loot_rights_tests call it as `form_squad(&mut mgr, &[1008])`.
- File-specific constants (`THIRD`, `STRANGER`, `STRANGER_PID`) and helpers used by one file only (`npc_hold` in sweep, `owner_and_mate` in loot_rights) stay where they are.
- **Lane set (R3, package `cimmeria-cell-world`):** fmt; clippy `-D warnings`; `nextest run -p cimmeria-cell-world ownership`; full `nextest run -p cimmeria-cell-world`; sentinel_lint and target_scan. No live-DB set.
- **Stop conditions:** a test asserts a squad member's name that the rename to P1007 or P1008 would break (`"Holder"` or `"Mate"`; check with `git grep -n "\"Holder\"\|\"Mate\"" -- crates/cell-world/src/cell/ownership`); a helper differs in a way that changes a test's setup; the `ownership` test count changes.
- **Acceptance.** O06i-1: one definition of each moved helper. O06i-2: same `ownership` test count before and after (record both), and no assertion line changed (`git diff` shows only removed helpers, imports and `world()` bodies).

### NM-O06k Shared ownership test fixture, `cell-combat` (review follow-up N8, part 2)

- `Host: windows`. Agent: packet-coder. Wave A6-6, after NM-O06j merges. Commit subject: `test(npc): one ownership test fixture for the kill-credit tests (NM-O06k)`. Test type: unit (in-memory, tokio, nextest); no new test. Rules: R1-R5, R7, R9, R10. Budget: about 35k working tokens.
- **Why.** `owner_credit_tests.rs` (389), `owner_credit_edge_tests.rs` (257) and `attribution_tests.rs` (353) under `crates/cell-combat/src/cell/abilities/death/` repeat the kill, hold and squad helpers.
- **Files (only these)**
  - New `crates/cell-combat/src/cell/abilities/death/ownership_fixture.rs`, at most 160 lines, declared in `death/mod.rs` as `#[cfg(test)] mod ownership_fixture;` in the test module list; items `pub(super)`. `owner_credit_tests.rs` is the `tests` child of `owner_credit` (`#[path]` at `owner_credit.rs:24`), so it imports `super::super::ownership_fixture::*`; the two sibling files import `super::ownership_fixture::*`.
  - The three test files: delete the moved helpers and import them.
- **Move into `ownership_fixture.rs`:**
  - The shared constants: `OWNER = 10`, `OWNER_PID = 700`, `MATE = 11`, `MATE_PID = 701`, `THIRD = 12`, `THIRD_PID = 702`, `ATTACKER = 14`, `ATTACKER_PID = 800`, `FAR = 15`, `MOB_LEVEL = 5`. Move a constant only if every file that defines it gives it the same value.
  - `kill(mgr, target, attacker) -> Vec<(u32, u64)>` (owner_credit and owner_credit_edge; identical) and the `GrantXP` drain it uses.
  - `hold(mgr, npc, holder, contributors)` and `owner_hold(mgr, npc, contributors)` (owner_credit_edge's `owner_hold` builds the same state inline; make it call the shared one).
  - `form_squad(mgr, leader: i32, mates: &[i32])`, the owner_credit shape; owner_credit_edge calls it as `form_squad(&mut mgr, OWNER_PID, mates)`.
  - `attribution_tests.rs`: move its `kill` and `grants` only if they are the same code; otherwise leave the file alone and say why in the report.
- Each file keeps its own `world()` (their spaces, players and loot tables differ). Leave `pet_credit_tests.rs`, `pet_credit_log_tests.rs` and `npc_only_kill_tests.rs` alone (different constants).
- **Lane set (R3, package `cimmeria-cell-combat`):** fmt; clippy `-D warnings`; `nextest run -p cimmeria-cell-combat death`; full `nextest run -p cimmeria-cell-combat`; `live-db-test.ps1 attribution_live_db`; sentinel_lint and target_scan.
- **Stop conditions:** `death/mod.rs` would pass 500 lines (it should be under 400 after O06j); a helper differs in a way that changes a test's setup; the `death` test count changes.
- **Acceptance.** O06k-1: one definition each of `kill`, `hold`, `owner_hold` and `form_squad` across the three files, or, if attribution_tests.rs keeps its own `kill` under the Files rule, that exception is named in the report. O06k-2: same `death` test count before and after, and no assertion line changed.

### NM-S04c Idle-unticked gauge: comments and docs say what the code counts (review follow-up)

- `Host: windows`. Agent: packet-coder. Wave A6-6. Commit subject: `docs(npc): the idle-unticked gauge also counts a revived corpse (NM-S04c)`. Test type: none (comments and docs; the behaviour is NM-S04e's, gated). Rules: R1-R3, R6-R10. Budget: about 20k working tokens.
- **The fact.** `crates/cell-world/src/cell/service/npc_ai/detectors/sweep.rs` `before_tick` (lines 31-47) counts every NPC whose `ai_state` is `Idle` and that is not in `admitted`; it skips only `Dead` and `Spawning`. Since NM-S04b (#2290) `npc_ai_tick` (`crates/cell-combat/src/cell/service/npc_ai/dispatch.rs:117`) drops an incapacitated NPC before the admit filter: a corpse (`BSF_DEAD`) in any state but Despawning, or an NPC at 0 HEALTH. So an Idle NPC is counted when it has no aggression, patrol or wander **or** when it is incapacitated, for example a corpse a GM or content command moved from `Dead` to `Idle`. The comments and docs below say only the first. Document the code as it is; do not change it.
- **Files (only these; each edit net 0 to +3 lines)**
  1. `sweep.rs` lines 3-6 (module doc): the gauge counts "an Idle NPC the AI tick does not admit: one with no aggression, patrol or wander, or one that is incapacitated (a corpse moved out of `Dead`, or an NPC at 0 HEALTH; NM-S04b)".
  2. `sweep.rs` lines 97-98 (the DEBUG row text): "npc_ai: Idle NPCs the AI tick does not admit (no aggression, patrol or wander, or incapacitated)". Keep it one string with the `\` continuation; do not change `target`, `event` or the fields.
  3. `crates/cell-world/src/cell/service/npc_ai/detectors/mod.rs:176-177`: leave the field doc as is unless it restates the reason; if it does, use the wording of item 1.
  4. `dispatch.rs:152-153`: replace "the idle-unticked gauge counts exactly the NPCs this filter just left out" with "the idle-unticked gauge counts the Idle NPCs not admitted here, including an incapacitated one removed by the `retain` above".
  5. `docs/architecture/observability-target-catalog.md:149`: in the `npc_ai.idle` row, "how many Idle NPCs the AI tick does not admit (no aggression, patrol or wander, or incapacitated: a corpse moved out of `Dead`, or 0 HEALTH)". Leave the rest of the row.
  6. `docs/architecture/observability.md:518`: "NA02: Idle NPCs the AI tick does not admit (no aggression, patrol or wander, or incapacitated), driven by deltas each AI tick".
  7. `docs/operations/npc-ai-telemetry-runbook.md:42`: the last cell becomes "Each `candidate_rejected` row names a `reason`. **No rows at all** does not by itself mean the NPC was not ticked. A candidate that was selected produces no rejection row (find NPCs that selected a candidate in the aggro view), and a `no_candidates` row is sampled once per NPC every 30 s, so it can be missing. To find Idle NPCs that were not ticked, use `npc_ai_idle_unticked`, which counts them. Check that it is not a corpse (a `BSF_DEAD` NPC moved out of `Dead` is counted too)".
  8. `docs/operations/signoz/npc-ai-views.md:31`: the description cell "Idle NPCs the AI tick does not admit". Do not rename the view id `idle-unticked` or the panel title in any dashboard JSON.
- Leave `docs/analysis/npc-ai-restoration/` alone (another campaign's record; its line 49 already says "Idle NPCs not admitted").
- **Lane set (R3):** fmt and clippy `-D warnings` on `cimmeria-cell-world` and `cimmeria-cell-combat`; `nextest run -p cimmeria-cell-world detectors`; full `nextest run -p cimmeria-cell-world` and full `nextest run -p cimmeria-cell-combat`; sentinel_lint and target_scan; `python tools/docs-gen/regen.py --check --skip-crate-graph` (report its result; do not hand-fix a generated block). Check the four docs files have 0 bare LF.
- **Stop conditions:** a test asserts the DEBUG row's message text (`git grep -n "never visits" -- crates`); one of the docs lines sits inside a `<!-- gen:` block.
- **Acceptance.** S04c-1: the eight places say the same thing and match `before_tick`. S04c-2: no code line other than comments and the one log string changes.

### NM-S04d Corpse despawn test: one test per guarded line (review follow-up F3)

- `Host: windows`. Agent: packet-coder. Wave A6-6. Commit subject: `test(npc): split the corpse despawn test so each half names its revert (NM-S04d)`. Test type: unit (in-memory cell, tokio, nextest). Rules: R1-R5, R7-R10. Budget: about 25k working tokens.
- **Why.** `corpse_set_despawning_is_removed` in `crates/cell/src/cell/service/tests/npc_ai/corpse_no_turn.rs` (159 lines; lines 111-158) has two halves that guard different lines of `npc_is_incapacitated` (`crates/cell-combat/src/cell/service/npc_ai/dispatch.rs:43-90`), and its doc names one revert for both. On the pre-S04b code (`f86bfccc0^`, HEALTH checked first) the first half passes, because a corpse with HEALTH left returned `false` at `if !zeroed`; only the second half (HEALTH 0) fails there.
- **Change (test file only).** Replace the one test with two `#[tokio::test]`s, using the file's own helpers (`fixture()`, `kill_out_of_band`, `tick`):
  1. `corpse_with_health_left_set_despawning_is_removed`: the first half as it is. Before the tick, also assert `npc_is_incapacitated(&mut mgr, NPC, Instant::now())` is `false` with the state Despawning. Doc: "Guards the Despawning carve-out (`return e.ai_state() != AiState::Despawning;`). Replacing it with `return true;` makes this fail: the corpse is never removed. It passes on the pre-S04b order too, where HEALTH > 0 returned `false` first."
  2. `zero_health_corpse_set_despawning_is_removed`: the second half (NPC 201, HEALTH set to 0 before the kill). Doc: "Guards the S04b order: the dead check runs before the HEALTH check. Restoring the pre-S04b order (`if !zeroed { return false; }` first, then `if is_dead_state { return true; }`) makes this fail: a corpse at 0 HEALTH in Despawning is never removed. `return true;` fails it too."
- **Revert proofs (R4, two).** (a) In `dispatch.rs`, change the carve-out line to `return true;`; run `nextest run -p cimmeria-cell corpse_no_turn`; both new tests fail; copy both names and assertions. (b) Restore, then restore the pre-S04b order (read it with `git show f86bfccc0^:crates/cell-combat/src/cell/service/npc_ai/dispatch.rs`, lines 50-58); only `zero_health_corpse_set_despawning_is_removed` fails, plus `corpse_with_health_left_is_incapacitated` and `revived_corpse_does_not_move` (record whatever fails). Restore and rerun green. `dispatch.rs` is not committed changed: `git diff --stat` before the commit shows only `corpse_no_turn.rs`.
- **Lane set (R3, package `cimmeria-cell`):** fmt; clippy `-D warnings`; `nextest run -p cimmeria-cell corpse_no_turn`; full `nextest run -p cimmeria-cell`; sentinel_lint and target_scan.
- **Stop conditions:** revert (b) leaves `zero_health_corpse_set_despawning_is_removed` green; the file would pass 220 lines.
- **Acceptance.** S04d-1: two tests, each doc naming its own revert. S04d-2: both revert proofs recorded with the failing names.

### NM-B16c Roster tests: one make-room rewind helper (review follow-up, low priority)

- `Host: windows`. Agent: packet-coder. Wave A6-6, any time. Commit subject: `test(npc): share the make-room rewind between the roster harnesses (NM-B16c)`. Test type: live-DB investigation tests (existing; no new test). Rules: R1-R5, R7, R9, R10. Budget: about 20k working tokens.
- **Why.** `run_ticks` in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/collision_edges_2.rs` (297 lines; lines 52-96) repeats the make-room cooldown rewind of `ai_step` in `separation.rs` (181 lines; lines 28-35).
- **Change.**
  - In `separation.rs`, add `pub(super) fn rewind_make_room(mgr: &mut SpaceManager, ids: &[u32])` holding the loop (`e.leash.separate_at = e.leash.separate_at.and_then(|t| t.checked_sub(Duration::from_secs(1)))` for each id) with a one-line doc ("one AI step stands for one second of the 3 s make-room cooldown"). `ai_step` calls it after `decide`.
  - In `collision_edges_2.rs`, `run_ticks` calls `super::separation::rewind_make_room(mgr, ids)` in place of its loop; drop the `Duration` import if nothing else uses it; reword the doc line "as `separation.rs` `ai_step` does" to name the helper.
  - Nothing else changes: `run_ticks` keeps its own tick loop (the player step and the per-tick samples differ from `ai_step`).
- **Lane set (R3, package `cimmeria-cell`):** fmt; clippy `-D warnings`; `live-db-test.ps1 separation`, then `live-db-test.ps1 collision_edges` (both files); full `nextest run -p cimmeria-cell`; sentinel_lint and target_scan. The case 4 output of `collision_edges_2` (separation in about 1.5 s, the direction-flip count) must match the numbers in [worknotes/nm-b16b-collision.md](worknotes/nm-b16b-collision.md); copy both into the report.
- **Stop conditions:** a printed table differs from the worknote; the live-DB set skips (no database): return `blocked`.
- **Acceptance.** B16c-1: one rewind loop in the roster module. B16c-2: unchanged outputs, recorded.

### NM-S04e A corpse moved out of `Dead` (gated; finding F2)

- Status: **BlockedDecision (architect)**: the addendum F2 to ruling NM-S04a-R1 ([README § Decisions](README.md#decisions)). Not dispatchable until the architect rules and re-specs it here.
- **Finding F2.** A corpse (`BSF_DEAD`) that a GM or content command moves out of `Dead` (`set_ai_state_on`, `crates/cell-world/src/cell/service/npc_ai/transition.rs:172`, has no dead check) gets no AI turn since NM-S04b, but it never respawns either: `npc_respawn_tick` (`crates/cell/src/cell/service/ticks/npc_respawn/mod.rs:99-107`) picks only `ai_state() == AiState::Dead` with `respawn_at` due. The corpse stays inert and permanent, and while Idle it is counted in `npc_ai_idle_unticked` (NM-S04c).
- **Options at the gate.** (i) A dead-state guard in `set_ai_state_on`: a `BSF_DEAD` NPC may move only to `Dead` or `Despawning`; refused moves log one `npc_ai.transition` row, and a GM command that is refused tells the GM so (visible feedback on the first press). This also removes the S04c count for a corpse moved out of `Dead` after the guard; an NPC at 0 HEALTH that is Idle stays counted. The death path and the respawn path must still pass (check the order of the `BSF_DEAD` clear and the state change in respawn). (ii) The respawn tick selects on `BSF_DEAD` plus `respawn_at` whatever the `ai_state`. (iii) Accept and document. RECOMMENDED by the architect: (i). Tests at the re-spec: a corpse set to Idle, Follow and Fighting stays `Dead` (fails without the guard); a killed NPC still respawns; `.kill` then a GM state command answers with feedback. The re-spec also names the recovery for a corpse already outside `Dead` before the guard is installed (a one-time cleanup or a recovery path, chosen by the architect), so that it resumes the respawn flow instead of staying inert and counted.