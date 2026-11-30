# NPC combat master: Wave B: movement and tactical behaviour

> Handoff 14 Wave B: rotation, spacing and reach, distance and cover, disengage and reset. Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

## Wave B1

### NM-B01 NPC turn rate: core and tick (carried NY-53d-a)

- `Host: windows`. Agent: packet-coder. Wave: B1. Status: Reviewed-ship. Depends: none (D-NM2 removes the L3-R gate).
- Branch `npc-combat-master/b01-turn-rate-core`, worktree `nm-b01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/b01-turn-rate-core nm-b01`), integration branch `npc-combat-master/b1-integration`.
- Commit subject: `feat(npc-ai): NPC turn-rate core and facing tick (NM-B01, NY-53d-a)`.
- Test type: unit. Findings: NF-05. Docs rows: none in part 1.

**Goal.** Carried NY-53d-a. Turning snaps today (rows "Drehbewegungen flüssig" FAIL on six NPCs; Twilla "still turns"). D-NM2 takes the UAT as the symptom evidence and removes the lab gate.

**Files.**

- New `crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs`; `crates/cell-combat/src/cell/service/npc_ai/mod.rs`; `crates/cell/src/cell/service/message_loop.rs` (one line after `npc_movement_tick`, about line 230).

**Steps.**

1. Read "NY-53d-a NPC turn rate: core and tick" in `docs/analysis/npc-combat-v1-2/worknotes/followup-packets-2026-11-28.md` (from line 175) and implement its contract, files and tests exactly.
2. Ignore its Gate line (D-NM2). Override worktree, branch, commit, report path and base with this packet's values; this rules list replaces the spec's Q-rules.
3. Contract excerpt: `pub const NPC_TURN_RATE_UNITS_PER_SEC: f32 = 20000.0;`, `pub struct FacingGoal(pub f32);`, `pub fn step_yaw(current: f32, wanted: f32, max_step: f32) -> f32;`, `pub fn turn_toward(npc, yaw: f32);`, `pub fn facing_tick(space_mgr: &mut SpaceManager);`, `pub fn settle_facing(space_mgr: &mut SpaceManager);` (tests only).

**Test.** The five unit tests of the spec; revert proof: `step_yaw` returning `wanted` fails the tick-count and cap tests.

**Lane, in order.** `-p cimmeria-cell-combat` filter `turn_rate`; then `-p cimmeria-cell` filter `npc_ai` (regression, nothing changes).

**Acceptance.**

- Spec tests pass; `npc_ai` suites unchanged.
- No caller sets a goal yet.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b01`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b01;`. First step: `git merge --ff-only npc-combat-master/b1-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b01\.claude\reports\npc-combat-master\NM-B01-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-B01 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-B03 Client collision radii per combat body (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: B1. Status: Reviewed-ship. Depends: none.
- Branch `npc-combat-master/b03-collision-radii`, worktree `nm-b03` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/b03-collision-radii nm-b03`), integration branch `npc-combat-master/b1-integration`.
- Commit subject: `docs(re): collision cylinder per combat body set (NM-B03)`.
- Test type: none (docs). Findings: NF-06. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/collision-radii.md` (new).

**Goal.** NM-B04 needs one body radius per template from client evidence (D-NM3), not NY-54d's forward extent. Players walk into large bodies (creature rows 5 FAIL).

**Files.**

- New `docs/analysis/npc-combat-master/re/collision-radii.md` (under 350 lines).

**Steps.**

1. For each combat body set in the seeds (start with templates 69-82, 1395, 1396, 24, 4, 34, 211, 1380, 1381; then the rest of `completion-matrix-*.md` body sets), find the pawn class and its `CylinderComponent` `CollisionRadius` and `CollisionHeight` (or the archetype default it inherits), in Unreal units and metres (divide by 52.5 only if `docs/` gives that scale; otherwise cite the scale you use).
2. Table: template, body set, pawn class or archetype, radius (uu), radius (m), height, evidence class, label.
3. Where a value is inherited, say from what. Where nothing is found, UNRESOLVED.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Every listed template has a radius or UNRESOLVED.
- The unit scale is cited from `docs/` or the client.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b03`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b03;`. First step: `git merge --ff-only npc-combat-master/b1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b03\.claude\reports\npc-combat-master\NM-B03-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-B03 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-B05 Humanoid and creature melee spacing (investigation)

- `Host: windows`. Agent: packet-coder. Wave: B1. Status: Ready. Depends: none.
- Branch `npc-combat-master/b05-melee-spacing-investigation`, worktree `nm-b05` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/b05-melee-spacing-investigation nm-b05`), integration branch `npc-combat-master/b1-integration`.
- Commit subject: `test(npc-ai): pin melee stop distance per roster body (NM-B05)`.
- Test type: live-DB investigation. Findings: NF-06. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/nm-b05-spacing.md` (new).

**Goal.** The Bull Jaffa does not stop at a sensible melee distance (row 8 FAIL) and the player stands inside Carnosaur, Rhinolion and Lenny (row 5 FAIL). Pin where each stops today.

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/melee_spacing_investigation.rs` (under 350 lines) and its `mod` line in `roster/mod.rs`.
- New `docs/analysis/npc-combat-master/worknotes/nm-b05-spacing.md`.

**Steps.**

1. Reuse the setup of `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/spacing_investigation.rs` (NY-54e); do not edit it.
2. Templates 82, 71, 73, 74, 75, 1395, 34: chase a stationary player from 15 m; record the stop distance (centre to centre), whether the first melee launches there, and `melee_reach_m` and `stop_distance` (`chase/policy.rs`) for that template.
3. Worknote: one row per template, with the NM-B03 radius column left `pending NM-B03`.

**Test.** Live-DB investigation tests; no revert proof.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 melee_spacing_investigation`.

**Acceptance.**

- Seven rows with stop distance and reach.
- The Bull Jaffa row says why it overshoots or undershoots (which constant decides).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b05`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b05;`. First step: `git merge --ff-only npc-combat-master/b1-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. Investigation tests pin today's behaviour and change no runtime code. Name them `live_db_investigation_<what>` (live DB) or `investigation_<what>` (no DB). A live-DB test starts with `let pool = require_db_or_skip!();` and its doc comment opens `/// Investigation (NM-B05): pins current behaviour; TEST ONLY, not a fix.`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass, so record whether the DB ran.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_b05`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b05\.claude\reports\npc-combat-master\NM-B05-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-B05 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-B06 NID distance and cover selection (investigation)

- `Host: windows`. Agent: packet-coder. Wave: B1. Status: Ready. Depends: none.
- Branch `npc-combat-master/b06-nid-cover-selection`, worktree `nm-b06` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/b06-nid-cover-selection nm-b06`), integration branch `npc-combat-master/b1-integration`.
- Commit subject: `test(npc-ai): pin the NID Guard cover choice (NM-B06)`.
- Test type: live-DB investigation. Findings: NF-14. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/nm-b06-nid-cover.md` (new).

**Goal.** The NID should keep more distance and use the rear cover wall (NID comment). NY-54j found no defect in cadence. Find why the scorer picks the near node.

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/reference/nid_cover_selection_investigation.rs` (under 350 lines) and its `mod` line in `reference/mod.rs`.
- New `docs/analysis/npc-combat-master/worknotes/nm-b06-nid-cover.md`.

**Steps.**

1. Seeds: spawn 14300 (template 24) and the cover nodes near it in `db/resources/AI/Seed/cover_nodes.sql`. Find the cover scorer (grep `cover` under `crates/cell-combat/src/cell/service/npc_ai/`).
2. With the player at 8, 12 and 18 m, record every candidate node, its score terms and the chosen node. Mark the rear wall node(s).
3. Record the NPC's preferred engagement range (seed or constant) and whether it retreats when the player closes.
4. Note (no change): a cover walk drops launches (`fight.rs` lines 240-244, NY-54j); fire-while-walking is D-NM7.

**Test.** Live-DB investigation tests; no revert proof.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 nid_cover_selection`.

**Acceptance.**

- The worknote names the score term that rejects the rear wall, or shows the node is missing from the seed.
- It proposes the NM-B07 shape in one paragraph (no code).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b06`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b06;`. First step: `git merge --ff-only npc-combat-master/b1-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. Investigation tests pin today's behaviour and change no runtime code. Name them `live_db_investigation_<what>` (live DB) or `investigation_<what>` (no DB). A live-DB test starts with `let pool = require_db_or_skip!();` and its doc comment opens `/// Investigation (NM-B06): pins current behaviour; TEST ONLY, not a fix.`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass, so record whether the DB ran.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_b06`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b06\.claude\reports\npc-combat-master\NM-B06-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-B06 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-B08 Disengage, reset, re-aggro and two-player target switch

- `Host: windows`. Agent: packet-coder. Wave: B1. Status: Ready. Depends: none.
- Branch `npc-combat-master/b08-disengage-and-switch`, worktree `nm-b08` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/b08-disengage-and-switch nm-b08`), integration branch `npc-combat-master/b1-integration`.
- Commit subject: `test(npc-ai): guard disengage and reset, pin two-player switching (NM-B08)`.
- Test type: live-DB guard + investigation. Findings: NF-21, NF-14, NF-15. Docs rows: none.

**Goal.** Regression rows 9-11 PASS (disengage, return, re-aggro) need guards before wave B changes movement; row 15 (switch between two players) was not tested and needs a server-side pin.

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/disengage_and_switch.rs` (under 400 lines) and its `mod` line in `corrective/mod.rs`.

**Steps.**

1. Guards (real assertions): a player runs out of leash range and the NPC ends combat; it returns to its spawn point; it re-aggroes when the player returns; a killed NPC clears from the player's target (row 12); loot drops and the NPC respawns on its timer (seeded value; assert the seed, not a constant).
2. Investigation: two players, A attacks first then B deals more threat; record when and whether the NPC switches, and what each player receives (target, facing).
3. Use one humanoid (82) and one creature (71).

**Test.** The guards fail if a wave B change breaks disengage (prove: set the leash range to infinity locally, run, restore). The switching test is an investigation pin.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 disengage_and_switch`.

**Acceptance.**

- Five guards green with a revert proof.
- Two-player switch behaviour recorded in the report.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b08`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b08;`. First step: `git merge --ff-only npc-combat-master/b1-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. Investigation tests pin today's behaviour and change no runtime code. Name them `live_db_investigation_<what>` (live DB) or `investigation_<what>` (no DB). A live-DB test starts with `let pool = require_db_or_skip!();` and its doc comment opens `/// Investigation (NM-B08): pins current behaviour; TEST ONLY, not a fix.`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass, so record whether the DB ran.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_b08`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b08\.claude\reports\npc-combat-master\NM-B08-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-B08 <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave B2

### NM-B02 NPC turn rate: route the facing writes (carried NY-53d-b)

- `Host: windows`. Agent: packet-coder. Wave: B2. Status: BlockedDependency. Depends: NM-B01 merged.
- Branch `npc-combat-master/b02-turn-rate-callers`, worktree `nm-b02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/b02-turn-rate-callers nm-b02`), integration branch `npc-combat-master/b2-integration`.
- Commit subject: `feat(npc-ai): NPCs turn at the engine pawn rate (NM-B02, NY-53d-b)`.
- Test type: integration (cell service). Findings: NF-05. Docs rows: Gameplay: `docs/gameplay/npc-ai.md` (paragraph "Turn rate").

**Goal.** Carried NY-53d-b: route `face_target` and the movement facing writes through `turn_toward`.

**Files.**

- `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (one-line replace in `face_target`, about line 541; the only fight.rs edit this packet allows; NM-A10 and NM-A15 add their own named lines later); `crates/cell/src/cell/service/ticks/npc_movement.rs`; the test files the spec lists; new `crates/cell/src/cell/service/tests/npc_ai/turn_rate.rs`; `tests/npc_ai/mod.rs`; `docs/gameplay/npc-ai.md`.

**Steps.**

1. Read "NY-53d-b NPC turn rate: route the facing writes" in `docs/analysis/npc-combat-v1-2/worknotes/followup-packets-2026-11-28.md` (from line 221) and implement it exactly.
2. Line numbers in that spec are from 2026-11-28; find each assertion by test name if it moved, and list the lines you changed.
3. In the doc paragraph, replace "UNRESOLVED until lab L3-R" with "the PR 2100 UAT shows the client snaps to server facing (Current Cimmeria runtime observed, D-NM2)".
4. Override worktree, branch, commit, report path and base; this rules list replaces the spec's.

**Test.** The spec's two tests; revert proof: restore the snap in `face_target` and `stationary_npc_turns_at_the_capped_rate` fails.

**Lane, in order.** fmt, clippy on `cimmeria-cell-combat` and `cimmeria-cell`; `nextest -p cimmeria-cell-combat npc_ai`; `nextest -p cimmeria-cell npc_ai`; `nextest -p cimmeria-cell npc_movement`.

**Acceptance.**

- Every test listed in the spec gets its settle call; no asserted value changes.
- `fight.rs` line count unchanged (NM-B02's own diff).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b02`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b02;`. First step: `git merge --ff-only npc-combat-master/b2-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b02\.claude\reports\npc-combat-master\NM-B02-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-B02 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-B04 Per-template body radius in melee reach and chase stop (NY-54l)

- `Host: windows`. Agent: packet-coder. Wave: B2. Status: BlockedDependency. Depends: NM-B09, NM-B05 merged (NM-B03 rows come through B1).
- Branch `npc-combat-master/b04-body-radius`, worktree `nm-b04` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/b04-body-radius nm-b04`), integration branch `npc-combat-master/b2-integration`.
- Commit subject: `feat(npc-ai): melee reach and chase stop include the body radius (NM-B04, NY-54l)`.
- Test type: unit + live-DB. Findings: NF-06. Docs rows: Gameplay: `docs/gameplay/npc-ai.md`; Seeds: `db/resources/` table note.

**Goal.** Contract C8 (D-NM3): large bodies stop at a distance that clears their mesh, and their melee still lands. Values only from NM-B03 or NM-B09 rows labelled ORIGINAL CLIENT VERIFIED.

**Gate.** Spec at gate for the seed values only: the contract and files below are fixed; the architect lists the template rows from NM-B03, NM-B09 and NM-B05 before dispatch. If NM-B09 returns acceptance (b), the orchestrator asks the user for lab time for its live recipe (D-NY11) and the architect rules at this gate whether the reading qualifies for C8. Only if both routes stay UNRESOLVED does the architect raise a BlockedDecision for the owner here: admit STRONGLY INFERRED physics extents for large bodies, or ship NM-B04 as mechanism only with zero seeded rows and NF-06's large-body rows as a Known limitation.

**Files.**

- `db/resources/Entities/Tables/npc_melee_reach.sql` (add the column, C8).
- `db/resources/Entities/Seed/npc_melee_reach.sql` (rows from the gate list).
- `crates/cell-catalog/src/cell/spawner/npc_melee_reach.rs` (load both columns).
- `crates/cell-combat/src/cell/service/npc_ai/melee_reach.rs` and `crates/cell-combat/src/cell/service/npc_ai/melee_reach_tests.rs`.
- `crates/cell-combat/src/cell/service/npc_ai/chase/policy.rs` (`stop_distance`).
- `docs/gameplay/npc-ai.md` (extend the "Reach gate and melee-first" paragraph).

**Steps.**

1. Implement C8 exactly. Keep `COMBINED_RADII` as the floor; a template with no row keeps today's distances.
2. Add a live-DB test that the seeded rows load and that template 79's total reach equals one reconciled value. The existing seed reach_m 7.2 already includes an inferred 4.2 m physics-box half-width (3.0 m + 4.2 m, `npc_melee_reach.sql`, STRONGLY INFERRED). If the gate selects a per-body radius for 79 (the report's 4.17 m), the cut reconciles the seed with it (for example reach_m back to the 3.0 m base with the selected radius in `body_radius_m`) instead of adding both, which would give 11.37 m. A template with no row keeps today's distances.

**Test.** Unit: `melee_reach_m` returns `reach_m + body_radius_m`; `stop_distance` never below `COMBINED_RADII`. Revert proof: drop the radius from `melee_reach_m` and the unit test fails. Live-DB: rows load.

**Lane, in order.** fmt, clippy, nextest on `cimmeria-cell-catalog` and `cimmeria-cell-combat` (filter `melee_reach`); `pwsh tools/build-lane/live-db-test.ps1 npc_melee_reach`; `nextest -p cimmeria-cell npc_ai` as regression.

**Acceptance.**

- C8 holds; templates without a row are unchanged (existing tests pass untouched).
- Every seeded radius cites its NM-B03 or NM-B09 row.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b04`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b04;`. First step: `git merge --ff-only npc-combat-master/b2-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_b04`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b04\.claude\reports\npc-combat-master\NM-B04-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-B04 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-B09 PawnAppearanceProxy collision-size source (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: B2. Status: BlockedDependency (Ready once NM-B03 is merged into `npc-combat-master/b1-integration` and `b2-integration` is cut). Depends: wave B1 merged (NM-B03 integrated).
- Branch `npc-combat-master/b09-appearance-proxy-size`, worktree `nm-b09` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/b09-appearance-proxy-size nm-b09`), integration branch `npc-combat-master/b2-integration`.
- Commit subject: `docs(re): source of the PawnAppearanceProxy collision size (NM-B09)`.
- Test type: none (docs). Findings: NF-06. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/appearance-proxy-size.md` (new).

**Goal.** NM-B03 (`re/collision-radii.md`) found that the client sizes a pawn's collision from `PawnAppearanceProxy` `+0x34..+0x40`, but not what writes those fields. NM-B04 needs radii labelled ORIGINAL CLIENT VERIFIED (contract C8, D-NM3); this packet looks for the writer and its data source by static RE only (ruling `worknotes/NM-B03.md`).

**Files.**

- New `docs/analysis/npc-combat-master/re/appearance-proxy-size.md` (under 300 lines).
- `docs/analysis/npc-combat-master/re/collision-radii.md`: only the Evidence class cells and Open items 1 to 3; nothing else in that file.

**Steps.** Static only: the Ghidra MCP first, then headless by the recipe; no lab, no x64dbg.

1. Find every store to `+0x34`, `+0x38`, `+0x3c` or `+0x40` through a `PawnAppearanceProxy*`. Start with the xrefs to the ctor `0x00ebca70` and to the vtable `0x019f0288`, then the holders of `job+0x48`. Scan only the instructions in `0x00eb0000-0x00ec2000`, in chunks below the probe's 400-result cap, and state the coverage (ranges and functions read).
2. If a writer exists, name its data source: package property, data table, body-set field or wire field. Read the per-body-set values for the NM-B03 priority templates (69-82, 1395, 1396, 24, 4, 34, 211, 1380, 1381). Give every value its evidence class.
3. Settle `collision-radii.md` open item 2 (which argument of `0x0076eb20` is the radius) from its other callers, and open item 3 (whether NPC pawns go through `PawnAppearanceJob`).

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check; `Test-Path` on every path the doc cites.

**Acceptance.** One of:

- (a) a named writer, plus a per-body-set radius table (template, body set, radius uu and m, height, evidence class, label), in which ORIGINAL CLIENT VERIFIED rows are allowed; or
- (b) UNRESOLVED, stating the address ranges and functions covered, plus one exact live recipe: a non-freezing x64dbg breakpoint on `0x00ebcb20` that logs `proxy+0x34..+0x40` per pawn (fast resume off). The recipe is written, not run.

And, in either case, one more row (NM-B10 ruling, `worknotes/NM-B10.md`):

- (c) Native override of pawn-pawn blocking: does native code clear or override `bBlockActors` or `CollisionCylinder.BlockActors` for SGW NPC pawns (the `APawn` native default, `SetCollision` callers on the `PawnAppearanceProxy` path)? ORIGINAL CLIENT VERIFIED or UNRESOLVED, static only. The script default blocks (NM-B10, verified); this row settles the runtime value.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b09`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b09;`. First step: `git merge --ff-only npc-combat-master/b2-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b09\.claude\reports\npc-combat-master\NM-B09-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-B09 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-B07 NID cover and distance fix (reserved)

- `Host: windows`. Agent: packet-coder. Wave: B2. Status: BlockedDependency. Depends: NM-B06 merged; D-NM7 decided.
- Branch `npc-combat-master/b07-nid-cover-fix`, worktree `nm-b07` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/b07-nid-cover-fix nm-b07`), integration branch `npc-combat-master/b2-integration`.
- Commit subject: `fix(npc-ai): ranged cover users keep their distance (NM-B07)`.
- Test type: live-DB (NM-B06 pins become assertions). Findings: NF-14. Docs rows: Gameplay: `docs/gameplay/npc-ai.md` cover section.

**Goal.** Apply the NM-B06 fix shape so a ranged cover user prefers a node at its engagement range. Per D-NM7 (decided 2026-11-29) a ranged NPC may fire while repositioning only when facing the target; facing away means no shot (line-of-sight and facing gate).

**Gate.** Spec at gate from the NM-B06 worknote. A seed-only fix (a missing cover node) is preferred over a scorer change.

**Files.**

- Named at gate.

**Steps.**

1. Spec at gate.

**Test.** The NM-B06 pin at 8 m becomes an assertion that the rear node is chosen; reverting fails it.

**Lane, in order.** Named at gate.

**Acceptance.**

- NID picks the rear wall when the player is closer than its engagement range.
- No change to damage, cooldowns or AI cadence.

**Rules.** The architect inlines the code rule block of `work-packets.md` § Dispatch rules when it writes the gate spec.
