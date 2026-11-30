# NPC combat master: Wave F: Debug Area layout and test route

> Handoff 14 Wave F. Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

## Wave F1

### NM-F01 Debug Area combat spawn registry

- `Host: windows`. Agent: packet-coder. Wave: F1. Status: Reviewed-ship. Depends: none.
- Branch `npc-combat-master/f01-spawn-registry`, worktree `nm-f01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/f01-spawn-registry nm-f01`), integration branch `npc-combat-master/f1-integration`.
- Commit subject: `docs(analysis): Debug Area combat spawn registry (NM-F01)`.
- Test type: none (docs). Findings: NF-22. Docs rows: Analysis: `docs/analysis/npc-combat-master/debug-area/spawn-registry.md` (new).

**Goal.** Deliverable 17.10: every combat spawn in the Debug Area (world 1300) with what the tester needs.

**Files.**

- New `docs/analysis/npc-combat-master/debug-area/spawn-registry.md` (under 400 lines).

**Steps.**

1. From `db/resources/Worlds/Seed/spawnlist_debug_area_*.sql`: spawn id, template, name, zone (Z12-Z14 by set name), x/y/z, heading, respawn, stationary flag, aggro radius (from the template or the AI constants; cite which).
2. The teleport command for each, in the form the existing Debug Area guide uses (grep `docs/` for the Debug Area teleport syntax; copy it, do not invent one).
3. Flag every pair whose aggro radii overlap.

**Test.** None (docs-only).

**Lane, in order.** None. CRLF check.

**Acceptance.**

- Every combat spawn listed.
- Overlapping pairs flagged.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f01`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f01;`. First step: `git merge --ff-only npc-combat-master/f1-integration`; if it is not a fast-forward, return `blocked`.
2. Edit only the files listed under **Files**. Documentation only: no code, no seed.
3. Check `docs/` first and link, do not restate. Walk `docs/agents/doc-update-map.md` and list the rows you touched in the report.
4. Write for the named audience; one topic per file; relative links; every link and anchor must resolve (check them before you commit).
5. Do not run `tools/docs-gen/regen.py`; the close-out (NM-G07) runs it once.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f01\.claude\reports\npc-combat-master\NM-F01-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-F01 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-F02 Terrain, navmesh and cover survey of candidate test areas

- `Host: windows`. Agent: packet-coder. Wave: F1. Status: Reviewed-ship. Depends: none.
- Branch `npc-combat-master/f02-terrain-survey`, worktree `nm-f02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/f02-terrain-survey nm-f02`), integration branch `npc-combat-master/f1-integration`.
- Commit subject: `docs(analysis): Debug Area terrain and cover survey (NM-F02)`.
- Test type: none (docs; tool runs only). Findings: NF-22, NF-14. Docs rows: Analysis: `docs/analysis/npc-combat-master/debug-area/terrain-survey.md` (new).

**Goal.** Handoff 12: check the Unas camp, the open terrain, the area left of the arrival point and the cover walls for space, navmesh and cover before NM-F03 proposes a layout.

**Files.**

- New `docs/analysis/npc-combat-master/debug-area/terrain-survey.md` (under 400 lines). No code change.

**Steps.**

1. Find each area's bounds from the Debug Area docs and seeds (grep `docs/` for "Unas camp" and the Debug Area guide). No doc or world 1300 seed gives the Unas camp bounds. Define its extent by survey: take the centroid of the world 1300 spawns whose template or gallery label says Unas as the anchor, probe a grid at 5 m spacing out to 40 m, and record the walkable extent that results. State the anchor and grid in the survey.
2. Run, through the lane: `nav_inspect` on the world 1300 navmesh with probe points per area; `cover_extract` (read mode) or the seeded `cover_nodes` for cover in each area; `obj_slab` for obstacles. Commands from `tools/README.md` rows for `cimmeria-navmesh-extractor`; record each command and its summary.
3. Per area: walkable size, connected to the arrival point (yes or no), cover nodes, obstacles, suitable encounter types (melee, ranged, cover, boss, groups).

**Test.** None. Record the tool outputs you relied on.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-navmesh-extractor --bin <tool> -- ...` per tool.

**Acceptance.**

- Each of the four areas has the five survey fields.
- Tool commands and results recorded.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f02`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f02;`. First step: `git merge --ff-only npc-combat-master/f1-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f02\.claude\reports\npc-combat-master\NM-F02-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-F02 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-F03 Debug Area layout proposal (for D-NM19)

- `Host: windows`. Agent: documentation-writer. Wave: F1. Status: BlockedDependency. Depends: NM-F01, NM-F02 merged.
- Branch `npc-combat-master/f03-layout-proposal`, worktree `nm-f03` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/f03-layout-proposal nm-f03`), integration branch `npc-combat-master/f1-integration`.
- Commit subject: `docs(analysis): Debug Area combat layout proposal (NM-F03)`.
- Test type: none (docs). Findings: NF-22. Docs rows: Analysis: `docs/analysis/npc-combat-master/debug-area/layout-proposal.md` (new).

**Goal.** A proposed placement of every combat test NPC so encounters fit their type, aggro does not overlap, and a manual route visits them in order. D-NM19 is pre-approved by the owner (no review gate), so NM-F04 applies the plan as written; the proposal must therefore be complete and self-consistent.

**Files.**

- New `docs/analysis/npc-combat-master/debug-area/layout-proposal.md` (under 400 lines).

**Steps.**

1. Per spawn: current area, proposed area and coordinates (on navmesh per NM-F02), reason (encounter type), and distance to its nearest neighbour against both aggro radii.
2. Keep reference spawns that existing tests pin where they are unless the proposal says why they must move.
3. A route order with a teleport stop per group.

**Test.** None (docs-only).

**Lane, in order.** None. CRLF check.

**Acceptance.**

- No overlapping aggro in the proposal: every non-group pair is at least max(40 m, R(a) + R(b) + 2 m) apart (R as in NM-F05, the NM-D11 rule; 14362 and 14365 included), the same rule and the same intentional-group exceptions as the NM-F05 guard.
- Each move has a reason.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f03`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f03;`. First step: `git merge --ff-only npc-combat-master/f1-integration`; if it is not a fast-forward, return `blocked`.
2. Edit only the files listed under **Files**. Documentation only: no code, no seed.
3. Check `docs/` first and link, do not restate. Walk `docs/agents/doc-update-map.md` and list the rows you touched in the report.
4. Write for the named audience; one topic per file; relative links; every link and anchor must resolve (check them before you commit).
5. Do not run `tools/docs-gen/regen.py`; the close-out (NM-G07) runs it once.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f03\.claude\reports\npc-combat-master\NM-F03-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-F03 <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave F2

### NM-F04 Move the Debug Area spawns (gated on D-NM19)

- `Host: windows`. Agent: packet-coder. Wave: F2. Status: BlockedDependency. Depends: NM-F03 merged; D-NM19 pre-approved (no review gate).
- Branch `npc-combat-master/f04-spawn-moves`, worktree `nm-f04` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/f04-spawn-moves nm-f04`), integration branch `npc-combat-master/f2-integration`.
- Commit subject: `feat(seeds): place the Debug Area combat test spawns by encounter type (NM-F04)`.
- Test type: live-DB. Findings: NF-22. Docs rows: Analysis: update `docs/analysis/npc-combat-master/debug-area/spawn-registry.md`.

**Goal.** Apply the approved layout.

**Gate.** Spec at gate after NM-F03 merges; the new coordinates go into the tester checklist; the architect lists the rows. Split if more than about 20 rows move.

**Files.**

- `db/resources/Worlds/Seed/spawnlist_debug_area_*.sql` rows named at gate; `docs/analysis/npc-combat-master/debug-area/spawn-registry.md` (update the coordinates and areas of every moved row in the same commit; NM-F06 later refreshes only the teleport column); tests that pin moved coordinates. Spawn 14365 (NM-D11, template 1397) is part of world 1300: NM-F04 keeps the NM-D11 spacing rule (work-packets-d2.md NM-D11 step 3) for it and updates `ashrak_test_variant.rs` in the same commit if any spawn moves near it.

**Steps.**

1. Spec at gate.

**Test.** Tests that pin the moved coordinates, plus the pairwise-distance table from the NM-F03 proposal re-checked against the new seed rows in the worknote. NM-F05 depends on this packet and adds the standing guard; its first run is the integrated check of this layout.

**Lane, in order.** Named at gate.

**Acceptance.**

- Only approved rows move.
- Tests that pinned old coordinates updated in the same commit.

**Rules.** The architect inlines the seed rule block of `work-packets.md` § Dispatch rules when it writes the gate spec.

### NM-F05 Aggro-overlap and on-navmesh guard for Debug Area combat spawns

- `Host: windows`. Agent: packet-coder. Wave: F2. Status: BlockedDependency. Depends: NM-F04 merged.
- Branch `npc-combat-master/f05-layout-guard`, worktree `nm-f05` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/f05-layout-guard nm-f05`), integration branch `npc-combat-master/f2-integration`.
- Commit subject: `test(npc-ai): guard Debug Area spawns against aggro overlap (NM-F05)`.
- Test type: live-DB guard. Findings: NF-22. Docs rows: none.

**Goal.** Keep the approved layout from regressing: no two hostile combat spawns in world 1300 closer than max(40 m, R(a) + R(b) + 2 m) with R = max(aggro, assist; 18 m where both are null) + wander radius (the NM-D11 rule), 14362 and 14365 included, except pairs the layout groups on purpose.

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/layout_guard.rs` (under 250 lines) and its `mod` line in `debug_area_combat/mod.rs`.

**Steps.**

1. Load every hostile spawn of world 1300; compute pairwise distances; assert against the radii; an allow-list constant holds the intentional groups from NM-F03, each with a comment.
2. If a navmesh query helper exists for tests (grep `nav_path` or `navmesh` under `crates/cell/src/cell/service/tests/`), assert each spawn snaps to navmesh within 1 m; otherwise write `// nt:` why and skip that half.

**Test.** Guard: moving one spawn onto its neighbour fails it (prove locally, restore).

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 layout_guard`.

**Acceptance.**

- Guard green with a revert proof.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f05`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f05;`. First step: `git merge --ff-only npc-combat-master/f2-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. Investigation tests pin today's behaviour and change no runtime code. Name them `live_db_investigation_<what>` (live DB) or `investigation_<what>` (no DB). A live-DB test starts with `let pool = require_db_or_skip!();` and its doc comment opens `/// Investigation (NM-F05): pins current behaviour; TEST ONLY, not a fix.`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass, so record whether the DB ran.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_f05`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f05\.claude\reports\npc-combat-master\NM-F05-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-F05 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-F06 Teleport commands and the manual test route

- `Host: windows`. Agent: documentation-writer. Wave: F2. Status: BlockedDependency. Depends: NM-F04 merged.
- Branch `npc-combat-master/f06-test-route`, worktree `nm-f06` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/f06-test-route nm-f06`), integration branch `npc-combat-master/f2-integration`.
- Commit subject: `docs(guides): Debug Area combat test route (NM-F06)`.
- Test type: none (docs). Findings: NF-22. Docs rows: Guide: the Debug Area guide `docs/` already has (grep it); Analysis: `docs/analysis/npc-combat-master/debug-area/spawn-registry.md`.

**Goal.** Handoff 12 and 18: an organised manual route with exact teleport commands, so the tester can reach each NPC without searching.

**Files.**

- The existing Debug Area guide (one new section "Combat test route"), and `docs/analysis/npc-combat-master/debug-area/spawn-registry.md` (teleport column refreshed).

**Steps.**

1. Audience: the tester. Type: how-to. One stop per group: teleport command, which NPCs, what to stand where (4-6 m off).

**Test.** None (docs-only).

**Lane, in order.** None. CRLF check.

**Acceptance.**

- Every combat test spawn reachable from one stop.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f06`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f06;`. First step: `git merge --ff-only npc-combat-master/f2-integration`; if it is not a fast-forward, return `blocked`.
2. Edit only the files listed under **Files**. Documentation only: no code, no seed.
3. Check `docs/` first and link, do not restate. Walk `docs/agents/doc-update-map.md` and list the rows you touched in the report.
4. Write for the named audience; one topic per file; relative links; every link and anchor must resolve (check them before you commit).
5. Do not run `tools/docs-gen/regen.py`; the close-out (NM-G07) runs it once.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-f06\.claude\reports\npc-combat-master\NM-F06-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-F06 <done|blocked|failed> <commit-sha|-> <report-path>`.
