# NPC combat master: Wave D3: individual NPC corrections, gated

> Handoff 14 Wave D and section 9: per-NPC fixes, most spec at gate. Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

## Wave D3

### NM-D13 Titan beam through the generic beam source (carried NY-54n)

- `Host: windows`. Agent: packet-coder. Wave: D3. Status: Done (#2195; TEST ONLY / NOT TESTED LIVE; beam presentation lab rows owed). Depends: NM-D06 merged (met).

**Rule-11 amendment (architect cut 2026-12-01; later amendment wins).**

> **NM-D13 (cut 2026-12-01).** Status Ready (NM-D06 merged). Route: the `npc_ability_presentation` row `(79, 3501, 1615)`; ability 3501 stays on set 1551. Files grow to seven: `db/resources/Events/Seed/creature_v2_events.sql`, `db/resources/Entities/Seed/npc_ability_presentation.sql` (NM-D13 block), `crates/resources/src/base/sequence_overrides.rs`, `crates/resources/src/base/sequence_overrides_tests.rs`, and three tests in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/` (`creatures/titan_presentation.rs`, `corrective/presentation_binding.rs`, `roster/presentation.rs`). Spec: `.claude/reports-scratch/NM-D13-cut.md`. (a scratch file, not in git; the paragraph is the spec). After the merge it unblocks NM-K04 (Titan Heart client patch).

- Branch `npc-combat-master/d13-titan-beam`, worktree `nm-d13` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d13-titan-beam nm-d13`), integration branch `npc-combat-master/d3-integration`.
- Commit subject: `feat(seeds): Titan energy beam reaches the player (NM-D13, NY-54n)`.
- Test type: live-DB. Findings: NF-17, NF-11. Docs rows: Seeds: row comments; Gameplay: `docs/gameplay/npc-ai.md` if behaviour changes.

**Goal.** The Titan's energy beam should visibly hit the player. NY-54g found a server-only route: `KIS-abilities_human.KIS-SA_Beam_Source_Generic` with NVPs `pfxBeam` and `abilityDelay`. The Titan Heart and its base are the D-NM8 client patch NM-K04 ([work-packets-k1.md](work-packets-k1.md)); the AnimTree phases are NM-K02 and NM-K03 (D-NM24). This packet stays server-only and must not wait for them.

**Gate.** Spec at gate from NM-D06. Rows in `db/resources/Events/Seed/creature_v2_events.sql` (the NY-reserved block).

**Files.**

- `db/resources/Events/Seed/creature_v2_events.sql` (event set 1615, sequence 3125); `db/resources/Entities/Seed/npc_ability_presentation.sql` under `-- NM-D13`; a live-DB test in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/titan_presentation.rs` (extend).

**Steps.**

1. Spec at gate. Ids from contract C3: 1615 and 3125.

**Test.** Each new row loads and is returned for its (template, ability); each behaviour change has a revert proof.

**Lane, in order.** Named at gate (at least `-p cimmeria-cell` fmt, clippy and the live-DB filter).

**Acceptance.**

- Only bindings the registry marks `server-row-possible` get rows.
- Every UAT row the finding lists is either fixed (test-only, awaiting NM-G04) or recorded as client-patch or UNRESOLVED.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d13`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d13;`. First step: `git merge --ff-only npc-combat-master/d3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_d13`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d13\.claude\reports\npc-combat-master\NM-D13-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D13 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D14 Remove the Horden spawns (D-NM12)

- `Host: windows`. Agent: packet-coder. Wave: D3. Status: Done (#2195, D14a and D14b; not tested live). Depends: NM-D04 merged and go (met).

**Rule-11 amendment (architect cut 2026-12-01; later amendment wins).**

> **NM-D14 (cut 2026-12-01) into NM-D14a and NM-D14b**, serial on one branch `npc-combat-master/d14-horden-disable` (worktree `nm-d14`). D14a: the two seed rows, `worknotes/removed-spawns.md` (C7), and the tests in `creatures/horden.rs`, `creatures/mod.rs`, `layout_guard.rs` (missed by NM-D04), `debug_area/mod.rs`, `debug_area/isolation.rs` and `cell-catalog/.../live_db_debug_area_npcs.rs`. D14b: `docs/content/debug-area.md`, `debug-area/spawn-registry.md`, `debug-area/layout-proposal.md`, `completion-matrix.md`, `completion-matrix-world.md`, `docs/reverse-engineering/findings/horden-assets.md`. Templates 72 and 1558, set 361, ability 983 and lineup spawn 14018 stay. Spec: `.claude/reports-scratch/NM-D14-cut.md`. (a scratch file, not in git; the paragraph is the spec).

- Branch `npc-combat-master/d14-horden-disable`, worktree `nm-d14` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d14-horden-disable nm-d14`), integration branch `npc-combat-master/d3-integration`.
- Commit subject: `feat(seeds): remove the Horden spawns until its client assets exist (NM-D14)`.
- Test type: live-DB. Findings: NF-18. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/removed-spawns.md` (new; contract C7).

**Goal.** The handoff decides: the Horden has no complete client assets (NY-54i: mesh only), so its spawns go. Templates 72 and 1558 stay. Spawns can only be removed (spawnlist has no enable flag), so the rows are recorded verbatim for restoration.

**Files.**

- `db/resources/Worlds/Seed/spawnlist_debug_area_creatures.sql` (spawn 14321) and `db/resources/Worlds/Seed/spawnlist_debug_area_npcs.sql` (spawn 13310): delete each row.
- New `docs/analysis/npc-combat-master/worknotes/removed-spawns.md` (C7).
- The tests NM-D04 names (for example `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/horden.rs`): change the spawn assertions to assert absence.

**Steps.**

1. Before deleting, copy each row verbatim into `removed-spawns.md` per C7.
2. Anything else NM-D04 lists (a mission or loot reference) is out of scope: return `blocked` naming it.

**Test.** Live-DB: spawns 14321 and 13310 absent; templates 72 and 1558 present. Revert proof: restore one row and the absence test fails.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 horden`.

**Acceptance.**

- Both rows recorded verbatim, then removed.
- Templates kept.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d14`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d14;`. First step: `git merge --ff-only npc-combat-master/d3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_d14`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d14\.claude\reports\npc-combat-master\NM-D14-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D14 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D15 Ashrak fixes (reserved)

- `Host: windows`. Agent: packet-coder. Wave: D3. Status: BlockedDependency. Depends: NM-D01 merged.
- Branch `npc-combat-master/d15-ashrak-fix`, worktree `nm-d15` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d15-ashrak-fix nm-d15`), integration branch `npc-combat-master/d3-integration`.
- Commit subject: `fix(seeds): Ashrak appearance, ribbon cast and log name (NM-D15)`.
- Test type: live-DB. Findings: NF-07, NF-11, NF-12, NF-13, NF-20. Docs rows: Seeds: row comments; Gameplay: `docs/gameplay/npc-ai.md` if behaviour changes.

**Goal.** Apply the NM-D01 server-row-possible fixes; client-patch items go to NM-C12 (and from there to NM-K09). Every fix to template 211 is mirrored onto the test variant 1397 (NM-D11) in the same change, except 1397's `level`; `live_db_ashrak_variant_parity` must stay green.

**Gate.** Spec at gate from NM-D01.

**Files.**

- the seed file that holds template 211 and its 1397 variant (NM-D11 put 1397 under 211; `entity_templates.sql`), for the `body_set` and `components` fields, mirrored onto 1397 in the same commit; `db/resources/Events/Seed/npc_master_events.sql` under `-- NM-D15`; `db/resources/Entities/Seed/npc_ability_presentation.sql` under `-- NM-D15`; a live-DB test in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/presentation.rs` or the template's roster file.

**Steps.**

1. Spec at gate. Ids from contract C3: 1648-1651 and 3158-3161.

**Test.** Each new row loads and is returned for its (template, ability); each behaviour change has a revert proof.

**Lane, in order.** Named at gate (at least `-p cimmeria-cell` fmt, clippy and the live-DB filter).

**Acceptance.**

- Only bindings the registry marks `server-row-possible` get rows.
- Every UAT row the finding lists is either fixed (test-only, awaiting NM-G04) or recorded as client-patch or UNRESOLVED.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d15`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d15;`. First step: `git merge --ff-only npc-combat-master/d3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_d15`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d15\.claude\reports\npc-combat-master\NM-D15-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D15 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D16 Lenny family: adult, baby and pets

- `Host: windows`. Agent: packet-coder. Wave: D3. Status: BlockedDependency. Depends: NM-C03 merged.
- Branch `npc-combat-master/d16-lenny-family`, worktree `nm-d16` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d16-lenny-family nm-d16`), integration branch `npc-combat-master/d3-integration`.
- Commit subject: `feat(seeds): Lenny family presentation parity (NM-D16)`.
- Test type: live-DB. Findings: NF-07, NF-10, NF-11. Docs rows: Seeds: row comments; Gameplay: `docs/gameplay/npc-ai.md` if behaviour changes.

**Goal.** Extend the Lenny rows (event set 1612) to every template sharing the body (baby Lenny, pets in sets 350-353 if they use it), per NM-C03.

**Gate.** Spec at gate from NM-C03.

**Files.**

- `db/resources/Events/Seed/npc_master_events.sql` under `-- NM-D16`; `db/resources/Entities/Seed/npc_ability_presentation.sql` under `-- NM-D16`; a live-DB test in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/presentation.rs` or the template's roster file.

**Steps.**

1. Spec at gate. Ids from contract C3: 1656-1659 and 3166-3169.

**Test.** Each new row loads and is returned for its (template, ability); each behaviour change has a revert proof.

**Lane, in order.** Named at gate (at least `-p cimmeria-cell` fmt, clippy and the live-DB filter).

**Acceptance.**

- Only bindings the registry marks `server-row-possible` get rows.
- Every UAT row the finding lists is either fixed (test-only, awaiting NM-G04) or recorded as client-patch or UNRESOLVED.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d16`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d16;`. First step: `git merge --ff-only npc-combat-master/d3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_d16`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d16\.claude\reports\npc-combat-master\NM-D16-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D16 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D17 Ancient Drone 81 (gated)

- `Host: windows`. Agent: packet-coder. Wave: D3. Status: BlockedDependency. Depends: NM-C02, NM-C10 merged; NM-K08 merged (the D-NM10 Ancient Drone patch) if no server route.
- Branch `npc-combat-master/d17-ancient-drone`, worktree `nm-d17` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d17-ancient-drone nm-d17`), integration branch `npc-combat-master/d3-integration`.
- Commit subject: `feat(seeds): Ancient Drone attack and death presentation (NM-D17)`.
- Test type: live-DB. Findings: NF-07, NF-09, NF-10, NF-11. Docs rows: Seeds: row comments; Gameplay: `docs/gameplay/npc-ai.md` if behaviour changes.

**Goal.** Ancient Drone: no attack animation, effect, sound or death; body 81 has no SequenceListPlayer (NY-54c).

**Gate.** Ruled 2026-12-01 ([work-packets-gate2.md § NM-D17](work-packets-gate2.md#nm-d17-ancient-drone-81)): no server route, so no spec until NM-K08 merges. D-NM10 is approved; unless NM-C02/NM-C10 find a server route, NM-K08 ([work-packets-k2.md](work-packets-k2.md)) builds the client patch and this packet adds the server rows that drive it.

**Files.**

- `db/resources/Events/Seed/npc_master_events.sql` under `-- NM-D17`; `db/resources/Entities/Seed/npc_ability_presentation.sql` under `-- NM-D17`; a live-DB test in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/presentation.rs` or the template's roster file.

**Steps.**

1. Spec at gate. Ids from contract C3: 1652-1655 and 3162-3165.

**Test.** Each new row loads and is returned for its (template, ability); each behaviour change has a revert proof.

**Lane, in order.** Named at gate (at least `-p cimmeria-cell` fmt, clippy and the live-DB filter).

**Acceptance.**

- Only bindings the registry marks `server-row-possible` get rows.
- Every UAT row the finding lists is either fixed (test-only, awaiting NM-G04) or recorded as client-patch or UNRESOLVED.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d17`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d17;`. First step: `git merge --ff-only npc-combat-master/d3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_d17`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d17\.claude\reports\npc-combat-master\NM-D17-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D17 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D18 NID Guard sound timing and impact (reserved)

- `Host: windows`. Agent: packet-coder. Wave: D3. Status: BlockedDecision (D-NM49, owner; NM-D18-RE merged in #2200). Depends: NM-C09, NM-C11 merged.
- Branch `npc-combat-master/d18-nid-sound-impact`, worktree `nm-d18` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d18-nid-sound-impact nm-d18`), integration branch `npc-combat-master/d3-integration`.
- Commit subject: `fix(seeds): NID shot sound and impact on time (NM-D18)`.
- Test type: live-DB. Findings: NF-10, NF-11, NF-08. Docs rows: Seeds: row comments; Gameplay: `docs/gameplay/npc-ai.md` if behaviour changes.

**Goal.** NID 24 (spawn 14300): sound comes too late; hit effects not reliable.

**Gate.** Spec at gate from NM-C09 (sound trigger) and NM-C11 (hit coverage). Rows go under `-- NM-D18` in the C10 files; ids are assigned at gate after NM-C02's check: event sets from 1660-1669, sequences from 3200 upward (contract C3; 1670-1699 and 3170-3199 belong to the K and E3 packets).

**Files.**

- `db/resources/Events/Seed/npc_master_events.sql` under `-- NM-D18`; `db/resources/Entities/Seed/npc_ability_presentation.sql` under `-- NM-D18`; a live-DB test in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/presentation.rs` or the template's roster file.

**Steps.**

1. Spec at gate.

**Test.** Each new row loads and is returned for its (template, ability); each behaviour change has a revert proof.

**Lane, in order.** Named at gate (at least `-p cimmeria-cell` fmt, clippy and the live-DB filter).

**Acceptance.**

- Only bindings the registry marks `server-row-possible` get rows.
- Every UAT row the finding lists is either fixed (test-only, awaiting NM-G04) or recorded as client-patch or UNRESOLVED.

**Rules.** The architect inlines the seed rule block of `work-packets.md` § Dispatch rules when it writes the gate spec.

### NM-D19 BattleWalker and ScavDog log names (gated)

- `Host: windows`. Agent: packet-coder. Wave: D3. Status: BlockedDependency. Depends: NM-D02 merged; D-NM15 decided.
- Branch `npc-combat-master/d19-log-names-fix`, worktree `nm-d19` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d19-log-names-fix nm-d19`), integration branch `npc-combat-master/d3-integration`.
- Commit subject: `fix(seeds): combat-log names for BattleWalker and ScavDog (NM-D19)`.
- Test type: live-DB. Findings: NF-12. Docs rows: Seeds: row comments; Gameplay: `docs/gameplay/npc-ai.md` if behaviour changes.

**Goal.** Apply D-NM15 to 70 and 76: find the original names by RE first; if none exists the names stay UNRESOLVED (D-NY5). Invent nothing.

**Gate.** Spec at gate after the NM-D02 worknote's original-name result (found, or none found with the places searched).

**Files.**

- `db/resources/Events/Seed/npc_master_events.sql` under `-- NM-D19`; `db/resources/Entities/Seed/npc_ability_presentation.sql` under `-- NM-D19`; a live-DB test in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/presentation.rs` or the template's roster file.

**Steps.**

1. Spec at gate.

**Test.** Each new row loads and is returned for its (template, ability); each behaviour change has a revert proof.

**Lane, in order.** Named at gate (at least `-p cimmeria-cell` fmt, clippy and the live-DB filter).

**Acceptance.**

- Only bindings the registry marks `server-row-possible` get rows.
- Every UAT row the finding lists is either fixed (test-only, awaiting NM-G04) or recorded as client-patch or UNRESOLVED.

**Rules.** The architect inlines the seed rule block of `work-packets.md` § Dispatch rules when it writes the gate spec.
