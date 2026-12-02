# NPC combat master: Wave D2: individual NPC corrections

> Handoff 14 Wave D and section 9: severe per-NPC fixes first. Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

## Wave D2

### NM-D07 Straegis Fighter 78 presentation rows

- `Host: windows`. Agent: packet-coder. Wave: D2. Status: BlockedDependency. Depends: NM-C02, NM-C05, NM-C09 merged.
- Branch `npc-combat-master/d07-fighter-rows`, worktree `nm-d07` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d07-fighter-rows nm-d07`), integration branch `npc-combat-master/d2-integration`.
- Commit subject: `feat(seeds): Straegis Fighter attack, sound and hit presentation (NM-D07)`.
- Test type: live-DB. Findings: NF-07, NF-08, NF-10, NF-11. Docs rows: Seeds: row comments; Gameplay: `docs/gameplay/npc-ai.md` if behaviour changes.

**Goal.** Fighter: no sounds, no combat animations; hit intermittent; idles after death.

**Gate.** Written 2026-12-01: [work-packets-gate2.md § NM-D07](work-packets-gate2.md#nm-d07-straegis-fighter-78-attack-presentation-row) replaces this section. Starts after NM-C13b reaches `main` (Y4 order: C13b, D07, D10).

**Files.**

- `db/resources/Events/Seed/npc_master_events.sql` under `-- NM-D07`; `db/resources/Entities/Seed/npc_ability_presentation.sql` under `-- NM-D07`; a live-DB test in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/presentation.rs` or the template's roster file.

**Steps.**

1. Spec at gate. Ids from contract C3: 1632-1635 and 3142-3145.

**Test.** Each new row loads and is returned for its (template, ability); each behaviour change has a revert proof.

**Lane, in order.** Named at gate (at least `-p cimmeria-cell` fmt, clippy and the live-DB filter).

**Acceptance.**

- Only bindings the registry marks `server-row-possible` get rows.
- Every UAT row the finding lists is either fixed (test-only, awaiting NM-G04) or recorded as client-patch or UNRESOLVED.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d07`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d07;`. First step: `git merge --ff-only npc-combat-master/d2-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_d07`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d07\.claude\reports\npc-combat-master\NM-D07-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D07 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D08 Straegis Beacon 77 presentation and sound

- `Host: windows`. Agent: packet-coder. Wave: D2. Status: BlockedDependency. Depends: NM-A12, NM-C02, NM-C09 merged.
- Branch `npc-combat-master/d08-beacon-rows`, worktree `nm-d08` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d08-beacon-rows nm-d08`), integration branch `npc-combat-master/d2-integration`.
- Commit subject: `feat(seeds): Straegis Beacon presentation (NM-D08)`.
- Test type: live-DB. Findings: NF-03, NF-07, NF-10, NF-11. Docs rows: Seeds: row comments; Gameplay: `docs/gameplay/npc-ai.md` if behaviour changes.

**Goal.** Beacon: doubtful attack animation, beam stays after death, "must not count as finished". D-NM16 keeps its placeholder damage.

**Gate.** [work-packets-gate2.md § NM-D08](work-packets-gate2.md#nm-d08-straegis-beacon-77): no spec yet. NM-A12a has merged (#2127); NM-D08 waits on NM-A12b-2 merged ([work-packets-a12b.md](work-packets-a12b.md); OD-10 answered 2026-12-01).

**Files.**

- `db/resources/Events/Seed/npc_master_events.sql` under `-- NM-D08`; `db/resources/Entities/Seed/npc_ability_presentation.sql` under `-- NM-D08`; a live-DB test in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/presentation.rs` or the template's roster file.

**Steps.**

1. Spec at gate. Ids from contract C3: 1636-1639 and 3146-3149.

**Test.** Each new row loads and is returned for its (template, ability); each behaviour change has a revert proof.

**Lane, in order.** Named at gate (at least `-p cimmeria-cell` fmt, clippy and the live-DB filter).

**Acceptance.**

- Only bindings the registry marks `server-row-possible` get rows.
- Every UAT row the finding lists is either fixed (test-only, awaiting NM-G04) or recorded as client-patch or UNRESOLVED.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d08`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d08;`. First step: `git merge --ff-only npc-combat-master/d2-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_d08`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d08\.claude\reports\npc-combat-master\NM-D08-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D08 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D09 Armed human 1395: shot animation, aim and hit reliability

- `Host: windows`. Agent: packet-coder. Wave: D2. Status: BlockedDependency. Depends: NM-A02, NM-A10, NM-C04, NM-C11 merged.
- Branch `npc-combat-master/d09-armed-human`, worktree `nm-d09` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d09-armed-human nm-d09`), integration branch `npc-combat-master/d2-integration`.
- Commit subject: `fix(npc-ai): armed human fires only when its shot plays (NM-D09)`.
- Test type: live-DB. Findings: NF-01, NF-07, NF-08, NF-10, NF-11. Docs rows: Seeds: row comments; Gameplay: `docs/gameplay/npc-ai.md` if behaviour changes.

**Goal.** Armed human (spawn 14360): fires without a shot animation, aims late, hit animation intermittent, audio not synchronous.

**Gate.** Written 2026-12-01 and split: [NM-D09a](work-packets-gate1.md#nm-d09a-smg-stance-and-shot-trace-for-bs_humanmale-1395-24-10) (RE trace; done on its branch, verdict exists-plays-today) and [NM-D09b](work-packets-gate1.md#nm-d09b-armed-human-presentation-rows-blockedevidence-on-nm-d09a) (rows). Architect ruling 2026-12-01: NM-D09b closes with no rows when D09a merges; the residual audio goes to NM-D18 and the live check to NM-V04.

**Files.**

- `db/resources/Events/Seed/npc_master_events.sql` under `-- NM-D09`; `db/resources/Entities/Seed/npc_ability_presentation.sql` under `-- NM-D09`; a live-DB test in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/presentation.rs` or the template's roster file.

**Steps.**

1. Spec at gate. Ids from contract C3: 1640-1643 and 3150-3153.

**Test.** Each new row loads and is returned for its (template, ability); each behaviour change has a revert proof.

**Lane, in order.** Named at gate (at least `-p cimmeria-cell` fmt, clippy and the live-DB filter).

**Acceptance.**

- Only bindings the registry marks `server-row-possible` get rows.
- Every UAT row the finding lists is either fixed (test-only, awaiting NM-G04) or recorded as client-patch or UNRESOLVED.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d09`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d09;`. First step: `git merge --ff-only npc-combat-master/d2-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d09\.claude\reports\npc-combat-master\NM-D09-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D09 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D10 Staff Jaffa family 34, 1380, 1381: bolt, sound and hit

- `Host: windows`. Agent: packet-coder. Wave: D2. Status: BlockedDependency. Depends: NM-C04, NM-C08, NM-C09 merged; NM-A16 and NM-A17 merged (wave A4).
- Branch `npc-combat-master/d10-staff-family`, worktree `nm-d10` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d10-staff-family nm-d10`), integration branch `npc-combat-master/d2-integration`.
- Commit subject: `feat(seeds): staff Jaffa bolt and impact presentation (NM-D10)`.
- Test type: live-DB. Findings: NF-01, NF-07, NF-10, NF-11. Docs rows: Seeds: row comments; Gameplay: `docs/gameplay/npc-ai.md` if behaviour changes.

**Goal.** No projectile from the staff, unsynchronised sound and damage, no hit animation; the Guard and Lieutenant differ on ranged sync.

**Gate.** Written 2026-12-01: [work-packets-gate2.md § NM-D10](work-packets-gate2.md#nm-d10-staff-jaffa-family-34-1380-1381-the-pfxdart-bolt-row) replaces this section; it starts after NM-D07 is in `d2-integration`, and the D2 PR merges after the A4 PR. Original gate note: the projectile travel delay is decided (D-NM6, 2026-11-29: per-projectile, no universal constant). NM-A16 (travel table and loader) and NM-A17 (damage lands on impact) implement it in wave A4 ([work-packets-a3.md](work-packets-a3.md)); this packet adds only the presentation rows and relies on them for the impact timing.

**Files.**

- `db/resources/Events/Seed/npc_master_events.sql` under `-- NM-D10`; `db/resources/Entities/Seed/npc_ability_presentation.sql` under `-- NM-D10`; a live-DB test in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/presentation.rs` or the template's roster file.

**Steps.**

1. Spec at gate. Ids from contract C3: 1644-1647 and 3154-3157.

**Test.** Each new row loads and is returned for its (template, ability); each behaviour change has a revert proof.

**Lane, in order.** Named at gate (at least `-p cimmeria-cell` fmt, clippy and the live-DB filter).

**Acceptance.**

- Only bindings the registry marks `server-row-possible` get rows.
- Every UAT row the finding lists is either fixed (test-only, awaiting NM-G04) or recorded as client-patch or UNRESOLVED.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d10`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d10;`. First step: `git merge --ff-only npc-combat-master/d2-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_d10`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d10\.claude\reports\npc-combat-master\NM-D10-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D10 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D11 Ashrak test-only variant the tester can kill

- `Host: windows`. Agent: packet-coder. Wave: D2. Status: BlockedDependency. Depends: wave E0 merged (NM-E09 register, NM-E10 check).
- Branch `npc-combat-master/d11-ashrak-test-variant`, worktree `nm-d11` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d11-ashrak-test-variant nm-d11`), integration branch `npc-combat-master/d2-integration`.
- Commit subject: `feat(seeds): a killable Ashrak test variant in the Debug Area (NM-D11)`.
- Test type: live-DB. Findings: NF-15, NF-14. Docs rows: Seeds: row comments; Guide: the Debug Area spawn table if `docs/` has one (grep 14362).

**Goal.** D-NM14: the tester could not kill the Ashrak (rows 19, 20 needs-retest). Add a test-only copy the tester can kill, so death and respawn can be checked. Template 211 and spawn 14362 stay unchanged. This is a test fixture, not balancing: the original template is not touched.

**Files.**

- The seed file that holds template 211 (grep `(211,` under `db/resources/Entities/Seed/`): add template 1397 under it.
- The seed file that holds spawn 14362 (grep under `db/resources/Worlds/Seed/`): add spawn 14365 under it.
- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/ashrak_test_variant.rs` (under 200 lines) and its `mod` line in `roster/mod.rs`.
- `docs/analysis/npc-combat-master/registry/roster-owners.md`: one row `| 1397 | Ashrak test variant of 211 | <seed file of 211> | Goa'uld | NM-E04 | audit | test-variant-of 211 | CURRENT CIMMERIA IMPLEMENTATION |`.
- `docs/analysis/npc-combat-master/completion-matrix-debug-area.md`: one row for 1397 copied from the row of 211 in `completion-matrix-world.md`, owner cell `NM-E04, NM-D11`.

**Steps.**

1. First confirm 1397 is not a template id and 14365 not a spawn id anywhere in `db/resources/` (grep with word boundaries). If either is taken, return `blocked` naming the row.
2. Template 1397: every column equal to 211 except `template_name` (UNIQUE) and `level`, which equals template 82's level (the Bull Jaffa the tester killed), and the comment `-- NM-D11 test-only variant of 211 (D-NM14); not used outside the Debug Area`.
3. Spawn 14365: same world, set and respawn as 14362. Choose its spot from the radii and the navmesh, not a fixed distance (D-NM23 point 6):
   - For every mob spawn in world 1300, take its template's radius R = max(aggro radius, assist radius; 18 m where both are null) + its wander radius. R(1397) equals R(211).
   - The spot must be at least max(40 m, R(1397) + R(n) + 2 m) from every world-1300 mob spawn n, 14362 included, so neither the variant nor its neighbours pull each other.
   - It must be on the same navmesh component as the Debug Area arrival point (251, 8, -962): `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-navmesh-extractor --bin nav_inspect -- data/spaces/ihpet_crater_light.nav --probe arrival=251,8,-962 --probe ashrak_test=X,Y,Z --quiet` exits 0 (exit 2 is off the mesh, exit 3 is another component). Use the z the probe reports.
   - Write the radii you used, each distance and the nav_inspect exit code into the seed row comment. If no spot fits, return `blocked` with the candidates you tried and their results.
4. Rule 6 exempts this packet's `level` on template 1397; `template_name` also differs because it is UNIQUE (D-NM14 test-only exemption). Every other column, stat, ability, cooldown and damage value stays equal to 211.
5. Later fixes to 211 (NM-D15 and any roster fix of wave E) apply to 1397 too, in the same change; the parity test below keeps them in step.
6. Run `python -I tools/npc-roster/coverage_check.py`; it must exit 0.
7. Tell the F wave: NM-F01's registry lists 14365 once this packet merges (`debug-area/spawn-registry.md`, NM-F04 updates it).

**Test.** Live-DB, two tests in `ashrak_test_variant.rs`: `live_db_ashrak_variant_parity` loads 211 and 1397 and asserts every column equal except `template_name` (UNIQUE) and `level`, which equals 82's, and that the template-specific presentation bindings (the `npc_ability_presentation.sql` and `npc_master_events.sql` rows keyed to 211) have a matching row for 1397 with the same values (so a later fix to 211 that skips 1397 fails it); `live_db_ashrak_variant_spawn` asserts spawn 14365 loads in world 1300 and is at least max(40 m, R(1397) + R(n) + 2 m) from every other world-1300 mob spawn. 14362 and 211 are unchanged. Revert proof: drop the template row and both tests fail; move 14365 to 6 m from 14362 and the spawn test fails.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 ashrak_test_variant`.

**Acceptance.**

- 211 and 14362 byte-identical.
- The test asserts every copied column.
- The spot is chosen from radii and navmesh, with the nav_inspect result in the row comment.
- coverage_check.py exits 0 with 1397 in the register and the matrix.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d11`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d11;`. First step: `git merge --ff-only npc-combat-master/d2-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change, except template 1397's `level` (D-NM14 test-only exemption, step 4). No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_d11`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d11\.claude\reports\npc-combat-master\NM-D11-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D11 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D12 Twilla Tree: the upper half after death, and its rows

- `Host: windows`. Agent: packet-coder. Wave: D2. Status: Ready. Depends: none (rows part: D-NM10).
- Branch `npc-combat-master/d12-twilla`, worktree `nm-d12` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d12-twilla nm-d12`), integration branch `npc-combat-master/d2-integration`.
- Commit subject: `test(npc-ai): Twilla upper half gets no facing after death (NM-D12)`.
- Test type: live-DB guard. Findings: NF-19, NF-05, NF-09. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/nm-d12-twilla.md` (new).

**Goal.** Twilla 80 (spawn 14344): the upper half only idles and "still turns". NY-54f found no route to TopPlayback, so its attack rows need the client (D-NM10, carried NY-54o); NM-K07 ([work-packets-k2.md](work-packets-k2.md)) builds that patch and its rows. The server part: after death the NPC must get no facing writes (row "Upper half no longer moves 10 seconds after death").

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/twilla_after_death.rs` (under 250 lines) and its `mod` line.
- New `docs/analysis/npc-combat-master/worknotes/nm-d12-twilla.md`.

**Steps.**

1. Kill a Twilla in combat with a moving player; run 10 s of AI and movement passes; assert no position or direction update for the corpse reaches the player.
2. If one does, keep the test as an investigation pin, name the writer (file:line) in the worknote and return `done` with "fix needed" in Open items (the architect cuts the fix).
3. Reserved for D-NM10: ids 1616-1617 / 3126-3127 in `db/resources/Events/Seed/creature_v2_events.sql` (NY-reserved block) for the upper-half rows; NM-K07 uses them. This packet writes none.

**Test.** If no update goes out, the test is a guard (prove: write a facing on the corpse in the test, see it fail). Otherwise an investigation pin.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 twilla_after_death`.

**Acceptance.**

- Guard or pin, with the writer named if it fails.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d12`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d12;`. First step: `git merge --ff-only npc-combat-master/d2-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. Investigation tests pin today's behaviour and change no runtime code. Name them `live_db_investigation_<what>` (live DB) or `investigation_<what>` (no DB). A live-DB test starts with `let pool = require_db_or_skip!();` and its doc comment opens `/// Investigation (NM-D12): pins current behaviour; TEST ONLY, not a fix.`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass, so record whether the DB ran.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_d12`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d12\.claude\reports\npc-combat-master\NM-D12-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D12 <done|blocked|failed> <commit-sha|-> <report-path>`.
