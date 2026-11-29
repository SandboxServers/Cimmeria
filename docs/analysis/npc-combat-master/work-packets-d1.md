# NPC combat master: Wave D1: individual NPC investigations

> Handoff 14 Wave D and section 9: the investigations the per-NPC fixes need. Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

## Wave D1

### NM-D01 Goa'uld Ashrak Assassin restoration (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: D1. Status: Ready. Depends: none.
- Branch `npc-combat-master/d01-ashrak-re`, worktree `nm-d01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d01-ashrak-re nm-d01`), integration branch `npc-combat-master/d1-integration`.
- Commit subject: `docs(re): what the Ashrak Assassin should wear, cast and play (NM-D01)`.
- Test type: none (docs). Findings: NF-07, NF-11, NF-12, NF-13, NF-20. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/ashrak.md` (new).

**Goal.** Ashrak (template 211, spawn 14362): naked with the hand device, T-pose on hit, no effects, no melee, and the log says it attacks with a staff (handoff 9.6).

**Files.**

- New `docs/analysis/npc-combat-master/re/ashrak.md` (under 400 lines).

**Steps.**

1. Seed facts: template 211 body, components, weapon, ability set; abilities 584 and 710 (set 4; ribbon EventIDs 6/7); `WP_Ribbon_Elec_1A` also sits on 210, 1404, 1535, 1536, 1545.
2. Answer: (1) the original Ashrak body set and components (armour, mask) and why the seed renders naked; (2) why a hit T-poses (missing hit node or AnimSet for this body); (3) whether 584/710 are the original Ashrak abilities and which ribbon cast animation and effect they should play; (4) where the "staff" log name comes from (ability name or weapon name); (5) whether the Ashrak had melee.
3. For each fix, say server-row-possible or client-patch.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Five answers or UNRESOLVED.
- A fix list for NM-D15 with ids and evidence class.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d01`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d01;`. First step: `git merge --ff-only npc-combat-master/d1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d01\.claude\reports\npc-combat-master\NM-D01-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D01 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D02 Combat-log names for BattleWalker and ScavDog (investigation)

- `Host: windows`. Agent: packet-coder. Wave: D1. Status: Ready. Depends: none.
- Branch `npc-combat-master/d02-log-names`, worktree `nm-d02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d02-log-names nm-d02`), integration branch `npc-combat-master/d1-integration`.
- Commit subject: `test(npc-ai): pin the combat-log attacker name per roster NPC (NM-D02)`.
- Test type: live-DB investigation. Findings: NF-12. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/nm-d02-log-names.md` (new).

**Goal.** BattleWalker 70 and ScavDog 76 show a wrong or empty name in the combat log. Pin what name each roster NPC sends and where the client reads it.

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/log_names_investigation.rs` (under 300 lines) and its `mod` line.
- New `docs/analysis/npc-combat-master/worknotes/nm-d02-log-names.md`.

**Steps.**

1. Reuse helpers from `corrective/names.rs`; do not edit it.
2. For every roster template: `name`, `name_id`, the text the `name_id` resolves to in the seeded text tables, and the field the combat-log message carries.
3. Original-name research (D-NM15, feeds NM-D19): search the client text packages and the original-server data (re-lookup order) for the original names of 70 and 76. The worknote records, per template, `found (name, source, evidence class)` or `none found (places searched)`.
4. Record D-NY5 (70, 72, 76 have no client text): the name stays UNRESOLVED unless D-NM15 decides otherwise. Invent no names.

**Test.** Live-DB investigation tests; no revert proof.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 log_names_investigation`.

**Acceptance.**

- A table template x name source.
- The worknote states the original-name research result for 70 and 76 (NM-D19 gates on it) and what D-NM15 must decide.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d02`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d02;`. First step: `git merge --ff-only npc-combat-master/d1-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. Investigation tests pin today's behaviour and change no runtime code. Name them `live_db_investigation_<what>` (live DB) or `investigation_<what>` (no DB). A live-DB test starts with `let pool = require_db_or_skip!();` and its doc comment opens `/// Investigation (NM-D02): pins current behaviour; TEST ONLY, not a fix.`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass, so record whether the DB ran.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_d02`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d02\.claude\reports\npc-combat-master\NM-D02-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D02 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D03 PRU melee: ability 221 or the 592 fallback (investigation)

- `Host: windows`. Agent: packet-coder. Wave: D1. Status: Ready. Depends: none.
- Branch `npc-combat-master/d03-pru-melee`, worktree `nm-d03` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d03-pru-melee nm-d03`), integration branch `npc-combat-master/d1-integration`.
- Commit subject: `test(npc-ai): pin which melee the PRU casts (NM-D03)`.
- Test type: live-DB investigation. Findings: NF-07, NF-12. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/nm-d03-pru.md` (new).

**Goal.** PRU (template 4, spawn 14301): the attack runs and shows in the log, but no melee animation plays. Find which ability it casts (set 2 = 221, or the `NPC_DEFAULT_ABILITY` 592 fallback) and which sequence goes out.

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/reference/pru_melee_investigation.rs` (under 250 lines) and its `mod` line.
- New `docs/analysis/npc-combat-master/worknotes/nm-d03-pru.md`.

**Steps.**

1. Aggro the PRU on a player at melee range; record each cast's ability id and name, event set, and Source `onSequence` id.
2. If it casts 592, record why the bucket was empty. Any change is D-NM20.

**Test.** Live-DB investigation; no revert proof.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 pru_melee_investigation`.

**Acceptance.**

- Ability, event set and sequence per cast recorded.
- The worknote states the D-NM20 question in one sentence.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d03`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d03;`. First step: `git merge --ff-only npc-combat-master/d1-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. Investigation tests pin today's behaviour and change no runtime code. Name them `live_db_investigation_<what>` (live DB) or `investigation_<what>` (no DB). A live-DB test starts with `let pool = require_db_or_skip!();` and its doc comment opens `/// Investigation (NM-D03): pins current behaviour; TEST ONLY, not a fix.`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass, so record whether the DB ran.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_d03`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d03\.claude\reports\npc-combat-master\NM-D03-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D03 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D04 Horden dependency audit

- `Host: windows`. Agent: packet-coder. Wave: D1. Status: Reviewed-ship. Depends: none.
- Branch `npc-combat-master/d04-horden-audit`, worktree `nm-d04` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d04-horden-audit nm-d04`), integration branch `npc-combat-master/d1-integration`.
- Commit subject: `docs(analysis): what depends on the Horden (NM-D04)`.
- Test type: none (docs). Findings: NF-18. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/nm-d04-horden-audit.md` (new).

**Goal.** Before NM-D14 removes the Horden spawns (D-NM12), list everything that references templates 72 and 1558 or spawns 14321 and 13310.

**Files.**

- New `docs/analysis/npc-combat-master/worknotes/nm-d04-horden-audit.md` (under 200 lines).

**Steps.**

1. Grep `db/resources/` (missions, content chains, loot, spawn sets, dialogs, scripts) and `crates/` (tests, constants) for 72, 1558, 14321, 13310 and the template names. Grep with word boundaries and check each hit by hand.
2. Table: reference, file:line, kind (mission, loot, test, doc), what breaks if the spawns go.
3. Name every test that asserts the Horden spawns (for example `creatures/horden.rs`) so NM-D14 updates it.

**Test.** None (docs-only).

**Lane, in order.** None. CRLF check.

**Acceptance.**

- Every reference listed with file:line.
- A go/no-go line for NM-D14.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d04`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d04;`. First step: `git merge --ff-only npc-combat-master/d1-integration`; if it is not a fast-forward, return `blocked`.
2. Edit only the files listed under **Files**. Documentation only: no code, no seed.
3. Check `docs/` first and link, do not restate. Walk `docs/agents/doc-update-map.md` and list the rows you touched in the report.
4. Write for the named audience; one topic per file; relative links; every link and anchor must resolve (check them before you commit).
5. Do not run `tools/docs-gen/regen.py`; the close-out (NM-G07) runs it once.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d04\.claude\reports\npc-combat-master\NM-D04-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D04 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D05 Peaceful NPCs stay peaceful (guard), and the hostile drone pin

- `Host: windows`. Agent: packet-coder. Wave: D1. Status: Ready. Depends: none.
- Branch `npc-combat-master/d05-peaceful-guard`, worktree `nm-d05` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d05-peaceful-guard nm-d05`), integration branch `npc-combat-master/d1-integration`.
- Commit subject: `test(npc-ai): guard that peaceful NPCs never attack (NM-D05)`.
- Test type: live-DB guard + investigation. Findings: NF-16, NF-21. Docs rows: none.

**Goal.** D-NM13: template 69 (peaceful Malfunctioning Drone, spawn 14347) stays peaceful. Regression row "Peaceful NPCs stay peaceful" PASSed; guard it before waves D and E change abilities. Include the Union Omega ambient template 63861 (handoff 15).

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/peaceful_guard.rs` (under 300 lines) and its `mod` line.
- Temporary, for the revert proof only: the template 69 ability-set row in its seed under `db/resources/` (restore it; `git diff` of the seed must be empty at commit; rule 3 is relaxed for this one edit).

**Steps.**

1. Guards: 69 and 63861 near a player for 10 AI passes and after the player attacks a neighbour: no cast, no aggro, no `aiState` change. A player attacking 69 directly: record what happens (investigation).
2. Investigation: 1396 (hostile drone) aggroes and casts; record its ability and sequence.

**Test.** A direct assertion that templates 69 and 63861 have no ability bucket (the casts, aggro and `aiState` checks stay idle for a peaceful NPC, so they alone would not catch a new bucket). Prove it: give 69 set 6 in a temporary seed edit, run, see the bucket assertion fail, restore.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 peaceful_guard`.

**Acceptance.**

- Guards green with a revert proof.
- 1396 behaviour recorded.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d05`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d05;`. First step: `git merge --ff-only npc-combat-master/d1-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. Investigation tests pin today's behaviour and change no runtime code. Name them `live_db_investigation_<what>` (live DB) or `investigation_<what>` (no DB). A live-DB test starts with `let pool = require_db_or_skip!();` and its doc comment opens `/// Investigation (NM-D05): pins current behaviour; TEST ONLY, not a fix.`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass, so record whether the DB ran.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_d05`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d05\.claude\reports\npc-combat-master\NM-D05-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D05 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D06 Straegis Titan restoration (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: D1. Status: Ready. Depends: none.
- Branch `npc-combat-master/d06-titan-re`, worktree `nm-d06` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d06-titan-re nm-d06`), integration branch `npc-combat-master/d1-integration`.
- Commit subject: `docs(re): what the Titan needs to fight as designed (NM-D06)`.
- Test type: none (docs). Findings: NF-17, NF-07, NF-11, NF-14. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/titan-restoration.md` (new).

**Goal.** Titan 79 (spawn 14320): all 25 rows NOT TESTED this round, but the earlier findings stand (handoff 9.1): ranged at range, melee near 7 m, phase change below 50 %, explosion attack, beam, Heart and glow.

**Files.**

- New `docs/analysis/npc-combat-master/re/titan-restoration.md` (under 450 lines).

**Steps.**

1. Start from NY-54g (the beam route `KIS-abilities_human.KIS-SA_Beam_Source_Generic`, NVPs `pfxBeam` and `abilityDelay`) and the Titan tests in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/titan*.rs`.
2. Answer: the AnimSet and AnimTree the Titan body uses and its BodyStances; the original phase trigger and the explosion ability; the tasker or AI hooks; what the Heart and glow are and which need the client (D-NM8).
3. A row per behaviour: server-row-possible (spec it for NM-D13), client-patch (NM-C12 row), or UNRESOLVED.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Every handoff 9.1 behaviour has a verdict.
- The beam rows give NM-D13 exact sequence and NVP values.
- Every row marked client-patch carries, per edit: package path (name only), export path or index, property name, array index, the value read from the client and the value wanted, and the K packet that builds it (NM-K02, K03 or K04); the Heart and base effects (NM-K04, D-NM8) are separated from the body animation (NM-K02, K03, D-NM24).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d06`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d06;`. First step: `git merge --ff-only npc-combat-master/d1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d06\.claude\reports\npc-combat-master\NM-D06-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D06 <done|blocked|failed> <commit-sha|-> <report-path>`.
