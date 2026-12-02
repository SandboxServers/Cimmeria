# NPC combat master: Wave E: master roster audit

> Handoff 14 Wave E. Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

> **Re-sliced 2026-12-01 (architect gate).** NM-E02..E06 below are superseded by [work-packets-gate2.md § Wave E1](work-packets-gate2.md#wave-e1-npc-combat-mastere1-integration): E02, E04, E05 and E06 re-scoped to their non-lineup `audit` rows, E03 split into NM-E03a (set 4, staff family, no-set Jaffa) and NM-E03b (set 390), and the 85 lineup clone rows and 241 `preserve-passive` rows moved to the new NM-E19 (generated headings, its own PR, [§ NM-E19](work-packets-gate2.md#nm-e19-generated-headings-for-passive-and-lineup-rows-new)). Why: `--require-audits` needs a heading for every `audit` and `preserve-passive` row, so the old one-file specs were several times the 40k budget. Wave E1 merged as #2130 (E02, E03a, E03b, E04, E05, E06); NM-E01 merged in #2124. NM-E07 re-sliced 2026-12-01 into NM-E07a..f ([work-packets-e2.md](work-packets-e2.md)); NM-E08 moved to wave E2b.

## Wave E1

### NM-E01 Inventory revalidation and the ability evidence registry

- `Host: windows`. Agent: game-archaeology-specialist. Wave: E1. Status: BlockedDependency. Depends: NM-C02, NM-C03, NM-C04 merged.
- Branch `npc-combat-master/e01-ability-evidence`, worktree `nm-e01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e01-ability-evidence nm-e01`), integration branch `npc-combat-master/e1-integration`.
- Commit subject: `docs(analysis): ability evidence registry for every combat template (NM-E01)`.
- Test type: none (docs). Findings: NF-13, NF-14. Docs rows: Analysis: `docs/analysis/npc-combat-master/registry/ability-evidence.md` (new).

**Goal.** Deliverables 17.1 and 17.4: confirm the completion-matrix inventory against the seeds (add the rows for the seed files it does not name yet: see the scope-gap note in [completion-matrix.md](completion-matrix.md)), and record for every ability on a combat template where the assignment comes from.

**Files.**

- New `docs/analysis/npc-combat-master/registry/ability-evidence.md` (under 450 lines).

**Steps.**

1. Recount the combat templates (`cls` = `mob` or a hostile faction, `HOSTILE_FACTION` = 10) from `db/resources/Entities/Seed/` and compare with the matrix: list additions and removals.
2. Per ability set in use (sets 1-6, 350-353, 360, 361, 366, 373-375, 380-386, 390): its abilities, their names, the templates using it, and the evidence class of the assignment.
3. Empty buckets that fall back to `NPC_DEFAULT_ABILITY` 592: list them.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Inventory diff listed.
- Every ability set has an evidence row.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e01`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e01;`. First step: `git merge --ff-only npc-combat-master/e1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e01\.claude\reports\npc-combat-master\NM-E01-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E01 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E02 Humanoid ranged and unarmed audit (sets 1, 3, 366 and the set-390 humans)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: E1. Status: BlockedDependency. Depends: NM-E01 merged; wave E0 merged (NM-E09 register, NM-E10 check).
- Branch `npc-combat-master/e02-humanoid-ranged`, worktree `nm-e02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e02-humanoid-ranged nm-e02`), integration branch `npc-combat-master/e1-integration`.
- Commit subject: `docs(analysis): humanoid ranged combat audit (NM-E02)`.
- Test type: none (docs). Findings: NF-13, NF-14, NF-11. Docs rows: Analysis: `docs/analysis/npc-combat-master/audit/humanoid-ranged.md` (new).

**Goal.** Wave E: apply the verified systems to the whole intended roster. Audit every humanoid ranged combat template and write its per-template acceptance criteria. Templates: every template on sets 1, 3 or 366 (SMG and pistol humans, NID 24, 1395, the Castle OpCore soldiers), the unarmed set-390 humans 151, 152, 1341, 1429 and 1430, Asgard and every other humanoid the register gives NM-E02. The register `registry/roster-owners.md` (NM-E09, contract C13) wins over this list: audit exactly the templates it gives NM-E02, each under a heading `### <tid> <name>`.

**Files.**

- New `docs/analysis/npc-combat-master/audit/humanoid-ranged.md` (under 450 lines).

**Steps.**

1. Per template: the completion-matrix fields of contract C11 that the seeds and the client can prove; ability assignment evidence (original client, legacy data, or `Reconstructed` with its source); passive and noncombat behaviour to preserve; and 3-6 acceptance criteria the tester can check (C11 format). Missing assignments are proposals only (NM-E07 collects them); write no seed.
2. Start from `completion-matrix-world.md` and `completion-matrix-debug-area.md` in `docs/analysis/npc-combat-master/` (the rows for these templates) and the NM-E01 ability registry.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Every listed template has a row with acceptance criteria.
- Every field the audit cannot prove stays UNRESOLVED with the packet that would resolve it.
- `python -I tools/npc-roster/coverage_check.py --require-audits` prints no `audit-missing` line for a template the register gives NM-E02.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e02`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e02;`. First step: `git merge --ff-only npc-combat-master/e1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e02\.claude\reports\npc-combat-master\NM-E02-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E02 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E03 Jaffa audit (staff, hand-to-hand, set 390)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: E1. Status: BlockedDependency. Depends: NM-E01 merged; wave E0 merged (NM-E09 register, NM-E10 check).
- Branch `npc-combat-master/e03-jaffa`, worktree `nm-e03` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e03-jaffa nm-e03`), integration branch `npc-combat-master/e1-integration`.
- Commit subject: `docs(analysis): Jaffa combat audit (NM-E03)`.
- Test type: none (docs). Findings: NF-13, NF-14, NF-07. Docs rows: Analysis: `docs/analysis/npc-combat-master/audit/jaffa.md` (new).

**Goal.** Wave E: apply the verified systems to the whole intended roster. Audit every Jaffa combat template and write its per-template acceptance criteria. Templates: every Jaffa template (set 4, the set-390 templates on a Jaffa body, the staff family 34/1380/1381, Bull Jaffa 82, the HandToHand template 92); confirm that sets 105-110 and 132-137 are absent. The set-390 humans (151, 152, 1341, 1429, 1430) are NM-E02's. The register `registry/roster-owners.md` (NM-E09, contract C13) wins over this list: audit exactly the templates it gives NM-E03, each under a heading `### <tid> <name>`.

**Files.**

- New `docs/analysis/npc-combat-master/audit/jaffa.md` (under 450 lines).

**Steps.**

1. Per template: the completion-matrix fields of contract C11 that the seeds and the client can prove; ability assignment evidence (original client, legacy data, or `Reconstructed` with its source); passive and noncombat behaviour to preserve; and 3-6 acceptance criteria the tester can check (C11 format). Missing assignments are proposals only (NM-E07 collects them); write no seed.
2. Start from `completion-matrix-world.md` and `completion-matrix-debug-area.md` in `docs/analysis/npc-combat-master/` (the rows for these templates) and the NM-E01 ability registry.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Every listed template has a row with acceptance criteria.
- Every field the audit cannot prove stays UNRESOLVED with the packet that would resolve it.
- `python -I tools/npc-roster/coverage_check.py --require-audits` prints no `audit-missing` line for a template the register gives NM-E03.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e03`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e03;`. First step: `git merge --ff-only npc-combat-master/e1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e03\.claude\reports\npc-combat-master\NM-E03-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E03 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E04 Goa'uld and lords audit (ribbon)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: E1. Status: BlockedDependency. Depends: NM-E01 merged; wave E0 merged (NM-E09 register, NM-E10 check).
- Branch `npc-combat-master/e04-goauld`, worktree `nm-e04` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e04-goauld nm-e04`), integration branch `npc-combat-master/e1-integration`.
- Commit subject: `docs(analysis): Goa'uld combat audit (NM-E04)`.
- Test type: none (docs). Findings: NF-20, NF-13. Docs rows: Analysis: `docs/analysis/npc-combat-master/audit/goauld.md` (new).

**Goal.** Wave E: apply the verified systems to the whole intended roster. Audit every Goa'uld combat template and write its per-template acceptance criteria. Templates: 210, 211, 1404, 1406, 1535, 1536, 1545 and every other template with `WP_Ribbon_Elec_1A`. The register `registry/roster-owners.md` (NM-E09, contract C13) wins over this list: audit exactly the templates it gives NM-E04, each under a heading `### <tid> <name>`. The Ashrak test variant 1397 (NM-D11) is audited with 211 and inherits its rows; its audit file has a `### 1397` heading that points to the 211 heading.

**Files.**

- New `docs/analysis/npc-combat-master/audit/goauld.md` (under 450 lines).

**Steps.**

1. Per template: the completion-matrix fields of contract C11 that the seeds and the client can prove; ability assignment evidence (original client, legacy data, or `Reconstructed` with its source); passive and noncombat behaviour to preserve; and 3-6 acceptance criteria the tester can check (C11 format). Missing assignments are proposals only (NM-E07 collects them); write no seed.
2. Start from `completion-matrix-world.md` and `completion-matrix-debug-area.md` in `docs/analysis/npc-combat-master/` (the rows for these templates) and the NM-E01 ability registry.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Every listed template has a row with acceptance criteria.
- Every field the audit cannot prove stays UNRESOLVED with the packet that would resolve it.
- `python -I tools/npc-roster/coverage_check.py --require-audits` prints no `audit-missing` line for a template the register gives NM-E04.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e04`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e04;`. First step: `git merge --ff-only npc-combat-master/e1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e04\.claude\reports\npc-combat-master\NM-E04-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E04 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E05 Creatures and mechanicals audit

- `Host: windows`. Agent: game-archaeology-specialist. Wave: E1. Status: BlockedDependency. Depends: NM-E01 merged; wave E0 merged (NM-E09 register, NM-E10 check).
- Branch `npc-combat-master/e05-creatures-mechanicals`, worktree `nm-e05` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e05-creatures-mechanicals nm-e05`), integration branch `npc-combat-master/e1-integration`.
- Commit subject: `docs(analysis): creature and mechanical combat audit (NM-E05)`.
- Test type: none (docs). Findings: NF-07, NF-13, NF-16. Docs rows: Analysis: `docs/analysis/npc-combat-master/audit/creatures-mechanicals.md` (new).

**Goal.** Wave E: apply the verified systems to the whole intended roster. Audit every creature and mechanical combat template and write its per-template acceptance criteria. Templates: 4, 145, 69-81, 1370-1377, 1331-1343 except the human 1341 (NM-E02), the Dakara templates 440, 442, 444, and the bosses, stationary bodies, turrets and deployables the register gives NM-E05. The register `registry/roster-owners.md` (NM-E09, contract C13) wins over this list: audit exactly the templates it gives NM-E05, each under a heading `### <tid> <name>`.

**Files.**

- New `docs/analysis/npc-combat-master/audit/creatures-mechanicals.md` (under 450 lines).

**Steps.**

1. Per template: the completion-matrix fields of contract C11 that the seeds and the client can prove; ability assignment evidence (original client, legacy data, or `Reconstructed` with its source); passive and noncombat behaviour to preserve; and 3-6 acceptance criteria the tester can check (C11 format). Missing assignments are proposals only (NM-E07 collects them); write no seed.
2. Start from `completion-matrix-world.md` and `completion-matrix-debug-area.md` in `docs/analysis/npc-combat-master/` (the rows for these templates) and the NM-E01 ability registry.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Every listed template has a row with acceptance criteria.
- Every field the audit cannot prove stays UNRESOLVED with the packet that would resolve it.
- `python -I tools/npc-roster/coverage_check.py --require-audits` prints no `audit-missing` line for a template the register gives NM-E05.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e05`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e05;`. First step: `git merge --ff-only npc-combat-master/e1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e05\.claude\reports\npc-combat-master\NM-E05-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E05 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E06 Pets, children, dummies and peaceful variants audit

- `Host: windows`. Agent: game-archaeology-specialist. Wave: E1. Status: BlockedDependency. Depends: NM-E01 merged; wave E0 merged (NM-E09 register, NM-E10 check).
- Branch `npc-combat-master/e06-pets-dummies`, worktree `nm-e06` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e06-pets-dummies nm-e06`), integration branch `npc-combat-master/e1-integration`.
- Commit subject: `docs(analysis): pet, child, dummy and peaceful combat audit (NM-E06)`.
- Test type: none (docs). Findings: NF-16, NF-13. Docs rows: Analysis: `docs/analysis/npc-combat-master/audit/pets-dummies.md` (new).

**Goal.** Wave E: apply the verified systems to the whole intended roster. Audit every pet, child, dummy and peaceful combat template and write its per-template acceptance criteria. Templates: pets 350-353 (summoned by 2826, 1643, 1645, 1644), children 140 and 141, dummies 1310-1313, the lineup 1410-1570 except 1429 and 1430 (NM-E02), every summoned template and friendly assister, and every peaceful clone of a combat body (for example 63861). The register `registry/roster-owners.md` (NM-E09, contract C13) wins over this list: audit exactly the templates it gives NM-E06, each under a heading `### <tid> <name>`.

**Files.**

- New `docs/analysis/npc-combat-master/audit/pets-dummies.md` (under 450 lines).

**Steps.**

1. Per template: the completion-matrix fields of contract C11 that the seeds and the client can prove; ability assignment evidence (original client, legacy data, or `Reconstructed` with its source); passive and noncombat behaviour to preserve; and 3-6 acceptance criteria the tester can check (C11 format). Missing assignments are proposals only (NM-E07 collects them); write no seed.
2. Start from `completion-matrix-world.md` and `completion-matrix-debug-area.md` in `docs/analysis/npc-combat-master/` (the rows for these templates) and the NM-E01 ability registry.
3. Peaceful and dummy templates get "stays passive" criteria; do not propose abilities for them.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Every listed template has a row with acceptance criteria.
- Every field the audit cannot prove stays UNRESOLVED with the packet that would resolve it.
- `python -I tools/npc-roster/coverage_check.py --require-audits` prints no `audit-missing` line for a template the register gives NM-E06.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e06`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e06;`. First step: `git merge --ff-only npc-combat-master/e1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e06\.claude\reports\npc-combat-master\NM-E06-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E06 <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave E2

### NM-E07 Placeholder revalidation and missing-assignment proposals (carried NC-15)

> Superseded by [work-packets-e2.md](work-packets-e2.md).

- `Host: windows`. Agent: documentation-writer. Wave: E2. Status: BlockedDependency. Depends: NM-E02..E06 merged.
- Branch `npc-combat-master/e07-assignment-proposals`, worktree `nm-e07` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e07-assignment-proposals nm-e07`), integration branch `npc-combat-master/e2-integration`.
- Commit subject: `docs(analysis): placeholder and missing ability proposals (NM-E07)`.
- Test type: none (docs; NM-E10 checks the defect routes). Findings: NF-13, NF-14. Docs rows: Analysis: `docs/analysis/npc-combat-master/registry/assignment-proposals.md` and `registry/roster-defects.md` (new).

**Goal.** Collect the E-wave proposals and the NC-15 placeholder list into one register the owner can rule on; deliverable 17.9 (corrective backlog, roster part). Also route every non-ability defect the audits found to the wave E3 packet that fixes its category (D-NM23 point 5), so nothing the audits found is left without an owner.

**Files.**

- New `docs/analysis/npc-combat-master/registry/assignment-proposals.md` (under 400 lines).
- New `docs/analysis/npc-combat-master/registry/roster-defects.md` (under 450 lines; if longer, split as `roster-defects-<n>.md`, which NM-E10 also reads).

**Steps.**

1. One row per proposal: template, current set, proposed change, evidence class, source audit, decision needed (`architect` for evidence-backed, `BlockedDecision` for Reconstructed).
2. Revalidate each NC-15 placeholder (grep NC-15 under `docs/analysis/`): still a placeholder, replaced, or retired.
3. `roster-defects.md`: one row per (template, defect) from the audits, columns `| Tid | Family | Category | Defect | Evidence | Fix packet |`, the template id first and bare. Category is one of appearance, equipment, animation, event binding, effect, sound, movement, targeting, lifecycle, ability, client only; the fix packet follows contract C13's route table (appearance and equipment NM-E11; animation and event binding NM-E12; effect and sound NM-E13; movement and targeting NM-E14; lifecycle NM-E15; ability NM-E08; client only NM-K09). Group the rows by family, so each E3 packet fixes a family at once.
4. Run `python -I tools/npc-roster/coverage_check.py --require-audits`; it must exit 0.

**Test.** None (docs-only).

**Lane, in order.** None. CRLF check; links resolve.

**Acceptance.**

- Every audit proposal appears once.
- NC-15 rows each have a status.
- Every audit defect -> one `roster-defects.md` row whose fix packet matches its category (no `defect-route` finding).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e07`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e07;`. First step: `git merge --ff-only npc-combat-master/e2-integration`; if it is not a fast-forward, return `blocked`.
2. Edit only the files listed under **Files**. Documentation only: no code, no seed.
3. Check `docs/` first and link, do not restate. Walk `docs/agents/doc-update-map.md` and list the rows you touched in the report.
4. Write for the named audience; one topic per file; relative links; every link and anchor must resolve (check them before you commit).
5. Do not run `tools/docs-gen/regen.py`; the close-out (NM-G07) runs it once.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e07\.claude\reports\npc-combat-master\NM-E07-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E07 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E08 Apply the evidence-backed roster fixes (reserved)

- `Host: windows`. Agent: packet-coder. Wave: E2b. Status: BlockedDecision (OD-8a..c) and BlockedDependency. Depends: the E2 PR (NM-E07a..f) merged; OD-8a..c answered; spec at gate.
- Branch `npc-combat-master/e08-roster-fixes`, worktree `nm-e08` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e08-roster-fixes nm-e08`), cut from `origin/main` after the E2 PR merges; wave E2b ships as its own PR (no integration branch unless the gate splits it).
- Commit subject: `fix(seeds): evidence-backed roster ability corrections (NM-E08)`.
- Test type: live-DB. Findings: NF-13, NF-14. Docs rows: Seeds: row comments.

**Goal.** Apply the `architect` rows of `registry/assignment-proposals*.md` (evidence-backed) and the OD-8 groups the owner approved, and the `ability` rows of `registry/roster-defects*.md`. Every other defect category goes to wave E3 (NM-E11..E15, [work-packets-e3.md](work-packets-e3.md)). Split into several packets at gate if more than about eight templates change.

**Gate.** Spec at gate from NM-E07. Rows whose Defect says `category by default` (including section rows for untraced sequences) are rerouted at this gate to the category the trace shows; NM-E08 makes no ability-set change for them.

**Files.**

- Named at gate.

**Steps.**

1. Spec at gate.

**Test.** A live-DB test per changed template asserting its new set; revert proof per row.

**Lane, in order.** Named at gate.

**Acceptance.**

- Only `architect` rows applied, and `ability` defect rows only where an approved, evidence-backed assignment exists for them (a reconstructed one is a `BlockedDecision` proposal and is not applied from the defect row); no appearance, binding, effect, movement or lifecycle row.
- Peaceful templates untouched (NM-D05 guards green).

**Rules.** The architect inlines the seed rule block of `work-packets.md` § Dispatch rules when it writes the gate spec.
