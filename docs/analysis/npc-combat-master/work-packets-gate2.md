# NPC combat master: gate specs 2 (E-wave audits, E18, C12, D07, D10, D17, D08)

> Ledger copy (2026-12-01) of the architect's gate specs, second set; these sections replace the "Spec at gate" paragraphs of NM-D07, D08, D10 and D17 and re-slice NM-E02..E06. Status on `origin/main` a659e5295: wave E0b (NM-E16..E18) merged (#2128), wave E1 (NM-E02, E03a, E03b, E04, E05, E06) merged (#2130), NM-C12 merged (#2129); NM-E19 is unblocked and dispatched (branch `npc-combat-master/e19-lineup-passive-headings`, worktree `nm-e19`, cut at a659e5295, no packet commit yet); its first return was `blocked` on tid 1410 and [worknotes/NM-E19.md](worknotes/NM-E19.md) amends rule (b); NM-D07 and D10 wait on C13b reaching `main` (the C3 PR); NM-D08 waits on NM-A12b-2 merged ([work-packets-a12b.md](work-packets-a12b.md); OD-10 answered 2026-12-01); NM-D17 waits on NM-K08.

Architect gate, 2026-12-01. Base checked: `origin/main` a33d62060 (C1, C2b and A14 merged). In flight: A11/A12a (`a5-integration`), A15 (`nm-a15`), C13a merged into `c3-integration` 4c7a41be5, C13b (`c13b-cnn-body-rows`, no commit of its own yet), E16 on `e0b-integration` 13cb08bae, E17 (`e17-npc-e17` 7db2b6188, review 2 = ship, not merged into `e0b-integration`), D11 (`d11-npc-d11` 6712f52e3), D09a. The ledger is not edited here; the notes for the coordinator are at the end.

## Summary

| Packet | Result | Agent | Base | Wave / PR | Size |
|---|---|---|---|---|---|
| NM-E18 | **Ready** after ops merges E17 into `e0b-integration` | packet-coder | `e0b-integration` (E16 + E17) | E0b, one PR: E16, E17, E18 | ~20k |
| NM-E02 (re-scoped: 44 non-lineup audit rows) | **Ready** | game-archaeology-specialist | `e1-integration` (new, from `origin/main`) | E1, one PR | ~40k |
| NM-E03a (new: 36 set-4 and no-set Jaffa) | **Ready** | game-archaeology-specialist | `e1-integration` | E1 | ~35k |
| NM-E03b (new: 50 set-390 Jaffa) | **Ready** | game-archaeology-specialist | `e1-integration` | E1 | ~40k |
| NM-E04 (re-scoped: 3 audit rows, plus 1397 if present) | **Ready** | game-archaeology-specialist | `e1-integration` | E1 | ~15k |
| NM-E05 (re-scoped: 19 rows) | **Ready** | game-archaeology-specialist | `e1-integration` | E1 | ~35k |
| NM-E06 (re-scoped: 5 audit rows) | **Ready** | game-archaeology-specialist | `e1-integration` | E1 | ~15k |
| NM-E19 (new: generated passive and lineup headings) | **BlockedDependency**: the E0b PR (E18) and the E1 PR merged | packet-coder | `origin/main` after both | its own PR | ~35k |
| NM-C12 | **Ready** (base fixed) | documentation-writer | `origin/main` | its own PR (no integration branch) | ~35k |
| NM-D07 | **BlockedDependency**: NM-C13b not yet merged into `c3-integration` (shared `sequence_overrides*.rs`). Spec below. | packet-coder | `d2-integration` = `origin/main` + `c3-integration` | D2 | ~30k |
| NM-D10 | **BlockedDependency**: NM-D07 merged into `d2-integration` (shared lines). Spec below. | packet-coder | `d2-integration` | D2 | ~35k |
| NM-D17 | **BlockedDependency**: NM-K08 (no server route; see the verdict) | - | - | D3 | - |
| NM-D08 | **BlockedDependency**: NM-A12a merged (A5 PR) and **BlockedDecision OD-10** for NM-A12b | - | - | D2 | - |

Ready: 8 (E18, E02, E03a, E03b, E04, E05, E06, C12). Blocked: 5 (E19, D07, D10, D17, D08).

**Safe parallel set now:** NM-E18, NM-E02, NM-E03a, NM-E03b, NM-E04, NM-E05, NM-E06, NM-C12. None compiles, none uses Ghidra, none writes agent memory, and no two edit the same file (table below). E18 waits only for the ops merge of E17 into `e0b-integration`.

### Why E02..E06 were re-sliced

The register on `origin/main` gives NM-E02 199 rows (56 audit, 143 preserve-passive) and NM-E03 186 (140 audit, 46 preserve-passive). `--require-audits` asks for a `### <tid> ` heading for every `audit` **and** `preserve-passive` row, so the old "one file under 450 lines" specs could not pass, and each was several times the 40k budget. The re-slice:

- Hand-written audits cover only the **non-lineup `audit` rows** (plus the three lineup rows with no source template, 1557, 1562, 1563, which go to E05).
- The **85 lineup clone rows** (`entity_templates_debug_area_lineup.sql`; 82 match a non-lineup template by name) and the **241 `preserve-passive` rows** get generated headings in NM-E19, which points each at its source audit or at its NM-E17 sub-disposition.
- One owner may spread its audit over several files: NM-E18 changes the check to read `audit/<stem>*.md` (`jaffa.md`, `jaffa-set390.md`, `jaffa-passive-1.md` ...).
- Audits use no Ghidra and write no agent memory (conflict X3); a memory-worthy fact goes in the report's Open items for the coordinator.

## Conflicts

| # | Shared thing | Packets | Rule |
|---|---|---|---|
| Y1 | `tools/npc-roster/coverage_check.py`, `test_coverage_check.py` | NM-E18 only (E10 merged) | E19 and the audits only run it. |
| Y2 | `registry/roster-owners*.md` | NM-E17, NM-D11 (writers); E18, E19 and the audits read only | X4 stands: D11 adds an 8-cell row to `roster-owners.md`, E17 changes `roster-owners-excluded.md`; with E18 both forms parse. |
| Y3 | `audit/*.md` | E02 `humanoid-ranged.md`; E03a `jaffa.md`; E03b `jaffa-set390.md`; E04 `goauld.md`; E05 `creatures-mechanicals.md`; E06 `pets-dummies.md`; E19 only `*-lineup.md` and `*-passive-<n>.md` | No packet edits another packet's file. |
| Y4 | `npc_master_events.sql`, `npc_ability_presentation.sql` (own `-- NM-Dxx` blocks), `presentation_binding.rs` (`map.len()` line), `roster/presentation.rs` (constants, tests at the end), `sequence_overrides.rs` and `_tests.rs` (entries and test at the end) | C13b, D07, D10, D09b | Serial: C13b, then D07, then D10, then D09b. Spawn constants: D09b 340_279-340_284, D07 340_285, D10 340_286-340_288 (all free on every NM branch). |
| Y5 | `registry/bindings-mechanical.md` | C13a (lines 54, 64, 65), D07 (row 90 only) | Different lines. |
| Y6 | `.claude/agent-memory/game-archaeology-specialist/MEMORY.md` index; the SGW Ghidra project (single session) | D09a (in flight) | None of the packets here touches either. |
| Y7 | `client-patch-requirements.md` | NM-C12 only | D10, D17 and A12a add rows later through the coordinator, not by editing it in parallel. |
| Y8 | Generated blocks (`<!-- gen:NAME -->`) | none | No packet here runs `regen.py`. |

---

## Wave E0b: `npc-combat-master/e0b-integration`

- **Ops first:** create a worktree for `e0b-integration` (`nm-e0b-int`), then `git merge --no-ff npc-combat-master/e17-npc-e17` (7db2b6188; E17's branch already contains `e0b-integration` 13cb08bae). Then cut `nm-e18`.
- One PR (E0b), merge order E16, E17, E18. The E0b PR must merge as a unit: E17 alone breaks the coverage check (exit 2, `roster-owners-excluded.md:11: 10 cells, want 8`), and CI's contracts job runs `python3 -m unittest discover -s tools/npc-roster -p "test_*.py"`.

### NM-E18 Coverage check: the passive sub-dispositions and multi-file audits

- `Host: windows`. Agent: packet-coder. Wave: E0b. Status: Ready once ops has merged E17 into `e0b-integration`.
- Branch `npc-combat-master/e18-coverage-dispositions`, worktree `nm-e18` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e18-coverage-dispositions nm-e18`), integration branch `npc-combat-master/e0b-integration`.
- Commit subject: `feat(tools): roster coverage check knows the passive sub-dispositions (NM-E18)`.
- Test type: Python unit (unittest, as CI runs it). Docs rows: none (the C13 contract note is the coordinator's, see the ledger notes).

**Goal.** NM-E17 gave `roster-owners-excluded.md` two more cells (10), and the check now stops with exit 2. Make the check read 8- and 10-cell rows, enforce the six sub-dispositions on `preserve-passive` rows, and let an owner's audit span several files.

**Contract excerpt.**

- C13 register row (8 cells): `| Tid | Name | Seed file | Category | Owner | Disposition | Tags | Evidence |`. NM-E17 (excluded file) adds `| Sub-disposition | Sub-disposition evidence |`; rows that are not `preserve-passive` carry `-` in both.
- The six sub-dispositions (NM-E17 rule text in `roster-owners.md`): `passive-verified-original`, `passive-current-unknown`, `incomplete-assignment`, `script-controlled`, `summoned-friendly`, `test-only-passive`.
- Exit codes: 0 no finding, 1 findings (one `<kind> <tid> <detail>` line each), 2 input error.

**Files.**

- `tools/npc-roster/coverage_check.py` (405 lines on `origin/main`).
- `tools/npc-roster/test_coverage_check.py` (188 lines).

**Steps.**

1. Cells. Replace `REGISTER_CELLS = 8` (line 63) with `REGISTER_CELLS = (8, 10)`. In `register_rows` (lines 203-215): accept `len(cells) in REGISTER_CELLS`, else raise `InputError(f"{path.name}:{number}: {len(cells)} cells, want 8 or 10")`. Build the row as `Row(int(cells[0]), *cells[1:8], source=path.name, sub_disposition=cells[8] if len(cells) == 10 else "-", sub_evidence=cells[9] if len(cells) == 10 else "-")`.
2. `Row` (lines 75-88): add `sub_disposition: str = "-"` and `sub_evidence: str = "-"` after `source`. Docstring: "... owner, disposition, evidence and, for a preserve-passive row, its NM-E17 sub-disposition."
3. Add `SUB_DISPOSITIONS = ("passive-verified-original", "passive-current-unknown", "incomplete-assignment", "script-controlled", "summoned-friendly", "test-only-passive")` after `ROUTES`.
4. In `check()`, right after the `bad-owner` loop, add the kind `sub-disposition`, one finding per row:
   - `preserve-passive` with sub-disposition `-` or empty: `Finding("sub-disposition", tid, "preserve-passive needs one of the six NM-E17 sub-dispositions")`.
   - `preserve-passive` with a value not in `SUB_DISPOSITIONS`: `... f"unknown sub-disposition '{value}'"`.
   - `preserve-passive` with a valid value but evidence `-` or empty: `... "sub-disposition has no evidence"`.
   - any other disposition with a value other than `-`: `... f"{row.disposition} takes no sub-disposition, has '{value}'"`.
5. Multi-file audits. `_audit_headings` (lines 294-299): read every file matching `<stem>*.md` in the folder of `OWNER_FILES[owner]` (`Path(OWNER_FILES[owner])` gives `audit` and the stem `jaffa`), sorted, and return the union of their headings; an empty set if none exists. The `audit-missing` detail (line 354) becomes `f"no '### {tid} ' heading in audit/{stem}*.md"`. Keep `OWNER_FILES` as is.
6. Docstring (lines 1-16): add `sub-disposition` to the finding kinds, and one sentence: "An owner's audit may span `audit/<stem>*.md`."
7. Tests (`unittest`, the file's style). Add a helper `write_excluded(root, rows)` that writes `registry/roster-owners-excluded.md` with the 10-cell header, and a 10-cell row builder. Add:
   - `test_missing_sub_disposition_fails`: a `preserve-passive` row with `-` reports `("sub-disposition", tid)`.
   - `test_unknown_sub_disposition_fails`: value `passive-maybe` reports it.
   - `test_each_sub_disposition_passes`: one row per value (six tids, each in the seeds and matrix), no `sub-disposition` finding.
   - `test_sub_disposition_needs_evidence`: a valid value with evidence `-` reports it.
   - `test_non_passive_row_takes_no_sub_disposition`: an `audit` row with `script-controlled` reports it.
   - `test_eight_and_ten_cell_files_parse_together`: an 8-cell `roster-owners.md` plus a 10-cell excluded file give no input error.
   - `test_nine_cells_is_an_input_error`: a 9-cell row raises `InputError`.
   - `test_audit_headings_span_stem_files`: an `audit` row for `NM-E03` whose heading is only in `audit/jaffa-set390.md` reports no `audit-missing` with `require_audits=True`.
8. Run the checks under **Lane**.

**Stop conditions.** If `python -I tools/npc-roster/coverage_check.py` on the real tree reports any finding other than ones you can tie to a register row that NM-E17 wrote wrongly, return `blocked` with the lines. Never edit the register to make the check pass.

**Test and revert proof.** Delete the new `sub-disposition` block from `check()` and run the tests: `test_missing_sub_disposition_fails` must fail. Restore it. Then set `REGISTER_CELLS = 8` and run the tests: `test_eight_and_ten_cell_files_parse_together` and the repo test (`RepoRegisterTests.test_repo_register_is_complete`) must fail. Restore. Name the failing tests in the report.

**Lane, in order.** No cargo.

1. `python -m unittest discover -s tools/npc-roster -p "test_*.py"` (what CI runs): all pass.
2. `python -I tools/npc-roster/coverage_check.py; $LASTEXITCODE`: prints nothing, exit 0.
3. `python -I tools/npc-roster/coverage_check.py --require-audits | Select-String '^sub-disposition|^Traceback'`: prints nothing (audit-missing lines are expected until wave E1 and NM-E19).

**Acceptance.**

- The real register (8-cell `roster-owners.md`, 10-cell excluded file) exits 0.
- The eight new tests pass, the old ones still pass.
- No other file changed.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e18`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e18;`. First step: `git merge --no-edit npc-combat-master/e0b-integration` (a real merge: the worktree is cut from `origin/main`). If it conflicts, run `git merge --abort` and return `blocked`. Then check that `docs/analysis/npc-combat-master/registry/roster-owners-excluded.md` has 10-cell rows; if not, return `blocked` (E17 is not on the base).
2. No cargo is needed; never type `cargo`. Python runs as `python` (Windows).
3. Edit only the two files listed. Never edit a register, the README of `tools/npc-roster/` or any doc.
4. The change needs tests that fail when it is reverted; prove it (above).
5. Detail strings name the tid and the value; keep the `<kind> <tid> <detail>` output format.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. File caps: soft 500 lines, hard 700. `coverage_check.py` must stay under 500; if it would cross, stop and return `blocked`.
8. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e18\.claude\reports\npc-combat-master\NM-E18-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E18 <done|blocked|failed> <commit-sha|-> <report-path>`.

---

## Wave E1: `npc-combat-master/e1-integration`

- Ops cuts `npc-combat-master/e1-integration` (worktree `nm-e1-int`) from `origin/main` (a33d62060 or later; E01 and wave E0 are on it).
- Six docs-only packets, all parallel: NM-E02, NM-E03a, NM-E03b, NM-E04, NM-E05, NM-E06. One PR. Merge order inside the wave does not matter (disjoint files); use E02, E03a, E03b, E04, E05, E06. The wave reviewer holds all six.
- The E1 PR does not wait for E0b: each packet checks its own headings with the command in its acceptance. Full `--require-audits` exit 0 is NM-E19's job.

**Shared audit format (every E1 packet; copy it into the doc's header).**

- One heading per template: `### <tid> <name>` (the register's name cell, verbatim). The checker matches `^### (\d+) `.
- Under it, at most about 9 lines:
  - **Fields:** body set, weapon or component, ability set and abilities with names, event set, faction; each with an evidence class. Fields you cannot prove: `UNRESOLVED (<packet that would resolve it>)`.
  - **Assignment:** ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, or RECONSTRUCTED with its source (NM-E01 `registry/ability-evidence.md` row). A missing assignment is a proposal for NM-E07; write no seed.
  - **Preserve:** passive and noncombat behaviour to keep (vendor, dialog, patrol), or `none`.
  - **Acceptance:** 3-6 criteria, each `<tid>-<n>: <what to do> -> <what you see>` (contract C11).
- Group templates that share body, weapon and ability set under a `## <group>` heading with one shared paragraph; per template list only what differs. This is how 44-50 templates fit in 450 lines.
- Sources, in order: `completion-matrix-world.md`, `completion-matrix-debug-area.md`, `registry/ability-evidence.md` (NM-E01), the `registry/bindings-*.md` and `re/*.md` files, the seeds under `db/resources/`. Cite, do not restate.
- Heading check (PowerShell; `$t` is the packet's tid list, `$f` its file): `$h = Select-String -Path $f -Pattern '^### (\d+) ' | ForEach-Object { [int]$_.Matches[0].Groups[1].Value }; $t | Where-Object { $_ -notin $h }` prints nothing.

### NM-E02 Humanoid ranged and unarmed audit (re-scoped)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: E1. Status: Ready (Depends NM-E01 and wave E0 merged: both on `origin/main`).
- Branch `npc-combat-master/e02-humanoid-ranged`, worktree `nm-e02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e02-humanoid-ranged nm-e02`), integration branch `npc-combat-master/e1-integration`.
- Commit subject: `docs(analysis): humanoid ranged combat audit (NM-E02)`.
- Test type: none (docs). Findings: NF-13, NF-14, NF-11. Docs rows: Analysis: `docs/analysis/npc-combat-master/audit/humanoid-ranged.md` (new).

**Goal.** Audit the 44 non-lineup humanoid templates the register gives NM-E02 with disposition `audit`, in the shared audit format.

**Templates (44; from the register on `origin/main`).** `$t = 15,24,146,148,151,152,169,170,171,174,175,178,181,182,183,184,185,186,187,188,212,213,214,215,216,217,218,219,220,222,223,260,419,425,1331,1341,1370,1372,1373,1374,1375,1376,1377,1395`. Not here: the 12 lineup clones and the 143 `preserve-passive` rows (NM-E19).

**Files.** New `docs/analysis/npc-combat-master/audit/humanoid-ranged.md` (under 450 lines).

**Steps.** 1. Group by ability set (1, 3, 366, 390) and body. 2. Write each template in the shared format. 3. Run the heading check with `$f = 'docs/analysis/npc-combat-master/audit/humanoid-ranged.md'`. 4. CRLF fix and check. 5. Commit.

**Acceptance.** Every tid above has a heading with 3-6 criteria; every unproved field is UNRESOLVED with a packet; the heading check prints nothing.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e02`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e02;`. First step: `git merge --no-edit npc-combat-master/e1-integration`; if it conflicts, `git merge --abort` and return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-master/` and `.claude/agent-memory/game-archaeology-specialist/` (read only). Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only; read packages only with `python -I tools/upk_parser.py "<package>" --exports 0`. Never copy, rehost or commit client files; quote only names, export numbers, lengths and short property values.
4. **No Ghidra, no lab, no x64dbg, no cargo.** An answer that needs the binary stays UNRESOLVED with the question.
5. Edit only the file listed. Documentation only: no code, no seed, no register, **no agent-memory file** (put memory-worthy facts under Open items in the report).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (D-NY2).
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing, run `$p='C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e02\docs\analysis\npc-combat-master\audit\humanoid-ranged.md'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf` after `git add`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the files under `evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File cap: under 450 lines (hard 700).
10. Every claim carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Mark results `TEST ONLY / NOT TESTED LIVE`.
11. At about 40k working tokens, stop: commit the settled templates and return `blocked` with the remaining tids listed. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e02\.claude\reports\npc-combat-master\NM-E02-coder.md` (sections: Summary, Changes, Checks run with results, Open items). Return exactly one line: `NM-E02 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E03a Jaffa audit: set 4, the staff family and the no-set Jaffa

- `Host: windows`. Agent: game-archaeology-specialist. Wave: E1. Status: Ready (as NM-E02).
- Branch `npc-combat-master/e03a-jaffa`, worktree `nm-e03a` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e03a-jaffa nm-e03a`), integration branch `npc-combat-master/e1-integration`.
- Commit subject: `docs(analysis): Jaffa combat audit, staff and set 4 (NM-E03a)`.
- Test type: none (docs). Findings: NF-13, NF-14, NF-07. Docs rows: Analysis: `docs/analysis/npc-combat-master/audit/jaffa.md` (new).

**Goal.** Audit the 36 Jaffa `audit` rows that are not on set 390 and not lineup clones. Confirm, for 105-110, 132-137 and 1333, that they have no ability set (the old E03 spec's "sets 105-110 and 132-137 are absent" means these template ids), and give the fallback (`NPC_DEFAULT_ABILITY` 592, NM-E01 § empty buckets).

**Templates (36).** `$t = 34,35,105,106,107,108,109,110,132,133,134,135,136,137,159,160,189,200,201,202,203,204,205,206,207,208,209,221,440,442,444,1333,1371,1380,1381,1406`. For the staff family 34/1380/1381 cite `re/staff-projectile.md` (NM-C08) for the bolt, and name NM-D10 as the fixing packet.

**Files.** New `docs/analysis/npc-combat-master/audit/jaffa.md` (under 450 lines). The header says the set-390 Jaffa are in `jaffa-set390.md` (NM-E03b) and the passive and lineup rows in the NM-E19 files.

**Steps, Acceptance.** As NM-E02, with `$f = 'docs/analysis/npc-combat-master/audit/jaffa.md'`.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-11 of NM-E02, with every `nm-e02` replaced by `nm-e03a`, the CRLF path `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e03a\docs\analysis\npc-combat-master\audit\jaffa.md`, the report `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e03a\.claude\reports\npc-combat-master\NM-E03a-coder.md` and the return line `NM-E03a <done|blocked|failed> <commit-sha|-> <report-path>`. (The orchestrator pastes the full NM-E02 rules block with these substitutions into the brief.)

### NM-E03b Jaffa audit: set 390

- `Host: windows`. Agent: game-archaeology-specialist. Wave: E1. Status: Ready (as NM-E02).
- Branch `npc-combat-master/e03b-jaffa-set390`, worktree `nm-e03b` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e03b-jaffa-set390 nm-e03b`), integration branch `npc-combat-master/e1-integration`.
- Commit subject: `docs(analysis): Jaffa combat audit, set 390 (NM-E03b)`.
- Test type: none (docs). Findings: NF-13, NF-14, NF-07. Docs rows: Analysis: `docs/analysis/npc-combat-master/audit/jaffa-set390.md` (new).

**Goal.** Audit the 50 non-lineup Jaffa on ability set 390, including Bull Jaffa 82 and the HandToHand template 92. The set-390 humans (151, 152, 1341) are NM-E02's.

**Templates (50).** `$t = 82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,138,139,142,143,144,1340,1342,1343`.

**Files.** New `docs/analysis/npc-combat-master/audit/jaffa-set390.md` (under 450 lines). Its headings count for NM-E03 once NM-E18 merges (`audit/jaffa*.md`).

**Steps, Acceptance.** As NM-E02, with `$f = 'docs/analysis/npc-combat-master/audit/jaffa-set390.md'`. Do not run `--require-audits` as acceptance: before NM-E18 the check reads `jaffa.md` only.

**Rules (inlined).** Rules 1-11 of NM-E02 with `nm-e02` replaced by `nm-e03b`, the CRLF path `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e03b\docs\analysis\npc-combat-master\audit\jaffa-set390.md`, the report `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e03b\.claude\reports\npc-combat-master\NM-E03b-coder.md` and the return line `NM-E03b <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E04 Goa'uld and lords audit (re-scoped)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: E1. Status: Ready (as NM-E02).
- Branch `npc-combat-master/e04-goauld`, worktree `nm-e04` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e04-goauld nm-e04`), integration branch `npc-combat-master/e1-integration`.
- Commit subject: `docs(analysis): Goa'uld and lords combat audit (NM-E04)`.
- Test type: none (docs). Findings: NF-13, NF-14. Docs rows: Analysis: `docs/analysis/npc-combat-master/audit/goauld.md` (new).

**Templates.** `$t = 210,211,1404`. If `registry/roster-owners.md` on your base has a row for 1397 (NM-D11, "Ashrak test variant of 211"), add `### 1397 Ashrak test variant of 211` with a pointer to 211 and the D11 differences, and add 1397 to `$t`. Cite `re/ashrak-weapon.md` for the ribbon.

**Files.** New `docs/analysis/npc-combat-master/audit/goauld.md` (under 200 lines).

**Steps, Acceptance.** As NM-E02, with `$f = 'docs/analysis/npc-combat-master/audit/goauld.md'`.

**Rules (inlined).** Rules 1-11 of NM-E02 with `nm-e02` replaced by `nm-e04`, the CRLF path `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e04\docs\analysis\npc-combat-master\audit\goauld.md`, the cap "under 200 lines", the report `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e04\.claude\reports\npc-combat-master\NM-E04-coder.md` and the return line `NM-E04 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E05 Creatures and mechanicals audit (re-scoped)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: E1. Status: Ready (as NM-E02).
- Branch `npc-combat-master/e05-creatures-mechanicals`, worktree `nm-e05` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e05-creatures-mechanicals nm-e05`), integration branch `npc-combat-master/e1-integration`.
- Commit subject: `docs(analysis): creature and mechanical combat audit (NM-E05)`.
- Test type: none (docs). Findings: NF-13, NF-14, NF-07, NF-09. Docs rows: Analysis: `docs/analysis/npc-combat-master/audit/creatures-mechanicals.md` (new).

**Templates (19).** `$t = 4,69,70,71,73,74,75,76,77,78,79,80,81,145,400,1396,1557,1562,1563`. The last three are lineup rows with no template of their own (`(no template)` in the name): audit their body only and say there is no source template. The other 13 lineup clones and the one `preserve-passive` row are NM-E19's; the two `removed (D-NM12)` rows need no heading. Lean on `registry/bindings-mechanical.md`, `bindings-organic.md`, `re/death-presentation.md`, `re/sound-inventory.md` and `re/titan-restoration.md`; cite, do not restate.

**Files.** New `docs/analysis/npc-combat-master/audit/creatures-mechanicals.md` (under 450 lines).

**Steps, Acceptance.** As NM-E02, with `$f = 'docs/analysis/npc-combat-master/audit/creatures-mechanicals.md'`.

**Rules (inlined).** Rules 1-11 of NM-E02 with `nm-e02` replaced by `nm-e05`, the CRLF path `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e05\docs\analysis\npc-combat-master\audit\creatures-mechanicals.md`, the report `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e05\.claude\reports\npc-combat-master\NM-E05-coder.md` and the return line `NM-E05 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E06 Pets and dummies audit (re-scoped)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: E1. Status: Ready (as NM-E02).
- Branch `npc-combat-master/e06-pets-dummies`, worktree `nm-e06` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e06-pets-dummies nm-e06`), integration branch `npc-combat-master/e1-integration`.
- Commit subject: `docs(analysis): pet and dummy combat audit (NM-E06)`.
- Test type: none (docs). Findings: NF-13, NF-14. Docs rows: Analysis: `docs/analysis/npc-combat-master/audit/pets-dummies.md` (new).

**Templates (5).** `$t = 10,350,351,352,353`. Amendment from wave E0b: say that NM-E17 (branch `npc-combat-master/e17-npc-e17`, 7db2b6188) records 0 `summoned-friendly` and 0 `test-only-passive` rows; the 14 NM-E06 `preserve-passive` rows get headings from NM-E19.

**Files.** New `docs/analysis/npc-combat-master/audit/pets-dummies.md` (under 200 lines).

**Steps, Acceptance.** As NM-E02, with `$f = 'docs/analysis/npc-combat-master/audit/pets-dummies.md'`.

**Rules (inlined).** Rules 1-11 of NM-E02 with `nm-e02` replaced by `nm-e06`, the CRLF path `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e06\docs\analysis\npc-combat-master\audit\pets-dummies.md`, the cap "under 200 lines", the report `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e06\.claude\reports\npc-combat-master\NM-E06-coder.md` and the return line `NM-E06 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E19 Generated headings for passive and lineup rows (new)

- `Host: windows`. Agent: packet-coder. Wave: E1c (own PR). Status: **BlockedDependency**: the E0b PR (NM-E18's glob and the NM-E17 sub-dispositions) and the E1 PR merged into `main`.
- Branch `npc-combat-master/e19-generated-headings`, worktree `nm-e19` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e19-generated-headings nm-e19`), cut from `origin/main` after both PRs. No integration branch; the packet branch is the PR.
- Commit subject: `docs(analysis): audit headings for passive and lineup templates (NM-E19)`.
- Test type: none (docs); acceptance is the coverage check. Findings: NF-13, NF-14.

**Goal.** Close `--require-audits` to exit 0 without hand-writing 326 near-identical entries.

**Rows.** Read the register (`registry/roster-owners*.md`) and generate a heading for:

- (a) every `preserve-passive` row, into `audit/<stem>-passive-<n>.md` of its owner (stem from `OWNER_FILES`), at most 60 headings per file, in tid order;
- (b) every `audit` row whose seed file is `entity_templates_debug_area_lineup.sql` and whose name, after the prefix `DebugArea Visual Lineup - `, equals the name of exactly one non-lineup register row of the same owner, into `audit/<stem>-lineup.md`;
- (c) a `test-variant-of <tid>` row (tags cell) with no heading yet, into `<stem>-lineup.md` as a pointer to its source.

Any other `audit-missing` row (a hand-audit gap, or a lineup row with no unique match) is **not** generated: stop and return `blocked` listing those tids.

**Entry formats.**

- Passive: `### <tid> <name>`, blank line, then the bullets `- Preserve passive: <sub-disposition> (<sub-disposition evidence>), from roster-owners-excluded.md (NM-E17). Seed: <seed file>.`, `- <tid>-1: stand 5 m from it for 30 s -> it does not start combat.`, `- <tid>-2: walk 40 m away and come back -> it is at its spawn point, idle or on its patrol.`, `- <tid>-3: target it -> its nameplate reads the seeded name.`, then a blank line.
- Lineup: `### <tid> <name>`, blank line, `- Lineup clone of <src tid> <src name> (name match; RECONSTRUCTED). Fields and criteria: see the <src tid> heading in <src file>.`, `- <tid>-1: in the Debug Area lineup, target it -> the same body and weapon as <src tid>.`, `- <tid>-2: let it attack you -> the attack presentation that <src tid>'s criteria name.`, `- <tid>-3: kill it -> the death presentation that <src tid>'s criteria name.`, then a blank line.
- Each file starts with `# <Owner family>: generated headings (NM-E19)` and one paragraph: generated from the register at `<commit sha>`, the rule (a), (b) or (c), and "TEST ONLY / NOT TESTED LIVE".

**Method.** Write the generator in `C:\Users\Steve\AppData\Local\Temp\nm-e19\gen.py` (outside the repo; do not commit it). Run it with `python -I`. Put its source line count and SHA-256 in the report.

**Files.** New files under `docs/analysis/npc-combat-master/audit/` named `*-passive-<n>.md` and `*-lineup.md` only. Expected on today's counts: `humanoid-ranged-passive-1..3.md`, `jaffa-passive-1.md`, `goauld-passive-1.md`, `creatures-mechanicals-passive-1.md`, `pets-dummies-passive-1.md`, and `humanoid-ranged-lineup.md`, `jaffa-lineup.md`, `goauld-lineup.md`, `creatures-mechanicals-lineup.md`.

**Acceptance.**

- `python -I tools/npc-roster/coverage_check.py --require-audits; $LASTEXITCODE` prints nothing and exits 0.
- `python -m unittest discover -s tools/npc-roster -p "test_*.py"` passes.
- No hand-written audit file changed; every file is CRLF and under 450 lines.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e19`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e19;`. First step: `git merge --ff-only origin/main`; then check that `audit/jaffa.md` and `audit/humanoid-ranged.md` exist and that `coverage_check.py` contains `SUB_DISPOSITIONS`; if not, return `blocked`.
2. No cargo. Python as `python -I`.
3. Create only the files named above. Never edit a register, a hand-written audit, `coverage_check.py` or its tests.
4. No invented behaviour beyond the three fixed criteria per format; never generate a heading for a non-lineup `audit` row.
5. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
6. Docs are CRLF: write them with `\r\n` from the generator, then for each file `git ls-files --eol <file>` must show `w/crlf` after `git add`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, a `<!-- gen:NAME -->` block or another campaign's ledger.
7. File cap: each file under 450 lines.
8. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e19\.claude\reports\npc-combat-master\NM-E19-coder.md` (sections: Summary, Changes, Checks run with results, Open items). Return exactly one line: `NM-E19 <done|blocked|failed> <commit-sha|-> <report-path>`.

---

## NM-C12: new base

NM-C12's spec in `work-packets-c2.md` (§ NM-C12) stands as written: agent, file, steps, acceptance and rules 2-10. Its dependencies (C01..C04, A08, A09, C08..C10) are all on `origin/main`. Only the base changes, because wave C2's integration branch is gone (C2b merged as #2125):

- Status: **Ready**. Branch `npc-combat-master/c12-client-patch-register`, worktree `nm-c12` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c12-client-patch-register nm-c12`), cut from `origin/main`. No integration branch: the packet branch is its own docs PR, so the K track is not held by another wave.
- Rule 1 becomes: "Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c12`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c12;`. First step: `git merge --ff-only origin/main`; if it is not a fast-forward, return `blocked`."
- Add to step 1: rows for `re/staff-projectile.md` § 5 R1-R4 (R1 names NM-D10's `pfxDart` row as the server half), `re/death-presentation.md` (body 81 → NM-K08), `registry/bindings-mechanical.md` § 3 row 1 (body 81 sequence-list player; decision D-NM27, open, so `BlockedDecision`), and `re/sound-inventory.md` M7/M8 as `Known limitation` rows (absent in the client; no patch proposed).
- Add to step 2: NM-A12a's pending row is on `npc-combat-master/a5-integration` (not on main): list it as `pending NM-A12a`, do not copy it.
- Agent: documentation-writer, as specified. About 35k working tokens.

---

## Wave D2: NM-D07 and NM-D10 (specs ready, dispatch on the blocker)

- Ops cuts `npc-combat-master/d2-integration` (worktree `nm-d2-int`) from `origin/main`, then `git merge --no-ff npc-combat-master/c3-integration` **after NM-C13b is merged into `c3-integration`**. If the C3 PR has merged by then, cut from `origin/main` alone. (`dispatch-list-1.md:59` also asks for D11 first on this branch; D11 touches none of D07/D10's files.)
- D07 first; D10 starts after D07 is merged into `d2-integration` (Y4). The D2 PR merges after the C3 PR and, for D10's impact timing, after the A4 PR (A16, A17); A4 is a merge-order constraint, not a build dependency: D10's rows and tests do not read A16/A17 code.

### NM-D07 Straegis Fighter 78 attack presentation row

- `Host: windows`. Agent: packet-coder. Wave: D2. Status: **BlockedDependency** on NM-C13b merged into `c3-integration`; then Ready.
- Branch `npc-combat-master/d07-fighter-rows`, worktree `nm-d07` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d07-fighter-rows nm-d07`), integration branch `npc-combat-master/d2-integration`.
- Commit subject: `feat(seeds): Straegis Fighter attack presentation (NM-D07)`.
- Test type: live-DB plus unit. Findings: NF-07, NF-08, NF-10, NF-11. Docs rows: Seeds: row comments; Registry: `registry/bindings-mechanical.md` row 90 (fix-route cell).

**Gate verdict per UAT symptom.**

| Symptom | Verdict | Source |
|---|---|---|
| No attack animation | **Fix here**: one-shot `sBeamShoot` for ability 221 | `bindings-mechanical.md:90` (`server-row-possible`, f6 given) |
| No sounds | Known limitation: no FMOD path in any Fighter export (M8) | `re/sound-inventory.md:105,156` |
| Hit intermittent | Unresolved: the `Playback` list of export 1753 is undecoded | `bindings-mechanical.md:91`, `re/hit-sequence-names.md:54,59` |
| Idles after death | Unresolved: death Kismet not read | `bindings-mechanical.md:92` |

**Contract excerpt.**

- C3: NM-D07 owns sets 1632-1635 and sequences 3142-3145; this packet uses 1632 and 3142 only.
- C10: rows go inside `-- NM-D07 begin (owner NM-D07; ids per contract C3)` / `-- NM-D07 end` in both seed files (C13a created the blocks: `npc_master_events.sql` lines 54-55, `npc_ability_presentation.sql` lines 32-33 on `c3-integration`). No packet edits another block. Every row has a live-DB test.
- Today: template 78 "Straegis Fighter" has ability set 385 = ability 221 "Energy Shock" (ranged, event set 802). Set 802 maps event 1001 to sequence 1866 (`KIS-SA_Beam_Source`, NVP `beamWeapon` = `EnergyShock`) and event 1002 to 2894 (`KIS-SA_Effect_Source`, `sfx1` = `abil_hum/statecast/interupt`).
- `SpaceManager::sequence_map` is `(event_set, event) -> one sequence`, so the override set replaces 1866 for the Fighter. Trade-off, ruled here: the Fighter's `Weapon` KDs are `STR-Sing_Beam_*` (exports 68-72), not `EnergyShock`, so 1866 is STRONGLY INFERRED to draw nothing on this body today; the UAT saw no attack at all. The 1002 interrupt row is kept by linking 2894 into the new set.

**Rows.**

- `npc_master_events.sql`, NM-D07 block, each `INSERT` under a comment line with evidence class and `registry/bindings-mechanical.md:90`:
  - `INSERT INTO event_sets (event_set_id, name) VALUES (1632, 'Straegis Fighter Energy Shock source');`
  - `INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3142, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');`
  - `INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1632, 3142);`
  - `INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1632, 2894);` (comment: the ability's own 1002 interrupt row, kept)
  - `INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3142, 'sAnimOneShot', 'sBeamShoot');`
  - `INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3142, 'useAnims', '1');`
- `npc_ability_presentation.sql`, NM-D07 block: `INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (78, 221, 1632);` with the comment `-- RECONSTRUCTED (NM-D07): Straegis Fighter (t78) Energy Shock plays sBeamShoot (export 33, 2.433 s) through set 1632, not set 802's Beam_Source (D-NY2, D-NY4)`.

**Files.**

- `db/resources/Events/Seed/npc_master_events.sql` (NM-D07 block only).
- `db/resources/Entities/Seed/npc_ability_presentation.sql` (NM-D07 block only).
- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/presentation.rs` (about 300 lines after C13a; stays under 360).
- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/presentation_binding.rs`: `map.len()` 9 → 10, one `assert_eq!`, the doc comments.
- `crates/resources/src/base/sequence_overrides.rs` and `sequence_overrides_tests.rs`: one entry, one test.
- `docs/analysis/npc-combat-master/registry/bindings-mechanical.md`: row 90, fix-route cell only.

**Steps.**

1. Seed rows as above.
2. `presentation.rs`: constant `FIGHTER: u32 = 340_285;`. Extend `live_db_npc_master_sets_resolve` with `(1632, 1001) -> 3142` and `(1632, 1002) -> 2894`. Add `live_db_fighter_energy_shock_sends_sequence_3142`: `first_sequence(&pool, 78, FIGHTER, 8.0, true).await == Some(3142)`, in the shape of `live_db_battlewalker_ranged_sends_sequence_3129`.
3. `presentation_binding.rs`: `map.len()` 10; `assert_eq!(map.get(&(78, 221)), Some(&1632), "Straegis Fighter Energy Shock")`; add NM-D07 to both doc comments.
4. Overrides: after the NM-C13 entries, a comment `// Straegis Fighter attack through SA_Effect_Source (NM-D07): NVPs as seeded in npc_master_events.sql, in seed order.` and `SequenceOverride { sequence_id: 3142, event_id: 1001, kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source", nvps: &[("sAnimOneShot", "sBeamShoot"), ("useAnims", "1")] }`. Test `nm_d07_override_carries_its_seeded_nvps`: copy `nm_c13_overrides_carry_their_seeded_nvps` with ids `[3142]`.
5. Registry row 90, fix-route cell: append ` Authored: NM-D07, set 1632 / sequence 3142 (replaces 1866 Beam_Source for t78; 1002 row 2894 kept); TEST ONLY / NOT TESTED LIVE.` The status cell stays `server-row-possible`.

**Stop conditions.** Return `blocked` with the observed value if: 78 at 8.0 m does not return `Some(3142)` (try 1.5 m once and report both; ability 221 has `min_range` = `max_range` = 0 in the seed); `(1632, 1002)` does not resolve to 2894; any existing presentation test turns red. Do not change a distance or assertion to pass.

**Test and revert proof.** Delete the `(78, 221, 1632)` row and reload through the live-DB lane: `live_db_fighter_energy_shock_sends_sequence_3142` and `live_db_npc_ability_presentation_loads` must fail. Restore. Delete the 3142 override: `nm_d07_override_carries_its_seeded_nvps` must fail. Restore.

**Lane, in order.**

1. `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell`
2. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`
3. `pwsh tools/build-lane/live-db-test.ps1 presentation`
4. `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-resources`
5. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-resources --all-targets -- -D warnings`
6. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-resources sequence_overrides`

**Acceptance.** The row loads and is returned for (78, 221); the override matches the seed; sound, hit and death are recorded in the report as Known limitation / Unresolved with the sources above; the probe line `bindings-mechanical.md:151` is left for NM-V03.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d07`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d07;`. First step: `git merge --no-edit npc-combat-master/d2-integration`; if it conflicts, `git merge --abort` and return `blocked`. Then check that `npc_master_events.sql` has the `-- NM-D07 begin` line and `sequence_overrides.rs` has `sequence_id: 3130`; if not, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground, in the order under **Lane**. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed. Never edit `fight.rs`, `death/mod.rs`, `tests/npc_ai/mod.rs`, `creature_v2_events.sql`, another packet's marker block, or another override.
4. Seeds are the source of truth: no `db/scripts/` migration, no one-off UPDATE. The live-DB lane reloads `sgw_nm_d07` from the seeds. Every seed change has a live-DB test that fails when the row is removed.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. Ids 1632 and 3142 only. No generic substitution (D-NY2): no sound, hit or death row.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After editing the registry, run `$p='C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d07\docs\analysis\npc-combat-master\registry\bindings-mechanical.md'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; `git ls-files --eol` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md` or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700.
10. Every claim and seed comment carries an evidence class and a status label (classes and labels as in NM-E02 rule 10). Mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d07\.claude\reports\npc-combat-master\NM-D07-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-D07 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D10 Staff Jaffa family 34, 1380, 1381: the `pfxDart` bolt row

- `Host: windows`. Agent: packet-coder. Wave: D2. Status: **BlockedDependency** on NM-D07 merged into `d2-integration` (Y4); then Ready.
- Branch `npc-combat-master/d10-staff-family`, worktree `nm-d10` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d10-staff-family nm-d10`), integration branch `npc-combat-master/d2-integration`.
- Commit subject: `feat(seeds): staff Jaffa bolt presentation (NM-D10)`.
- Test type: live-DB plus unit. Findings: NF-01, NF-07, NF-10, NF-11. Docs rows: Seeds: row comments; Analysis: `re/staff-projectile.md` § 4 row D0 (Blocked-on cell).

**Gate verdict (from NM-C08, `re/staff-projectile.md`).**

| Symptom | Verdict |
|---|---|
| No bolt | **Fix here (D0)**: send `pfxDart` = `VFX-Weapons.Jaffa.WFX-SerpentStaffTracer` on the 584 Source sequence. H2, STRONGLY INFERRED prime suspect; harmless under either SetObject reading. Lab proof is NM-C12 R1. |
| No hit effect on the player | Not here: H1 (ammo rewrite, property 3) is UNRESOLVED; D1 waits on NM-C12 R2. No seed edit can change it. |
| Sound and damage not in sync; Guard vs Lieutenant | Not here: travel time is NM-A16/A17 (D-NM6, wave A4). D2 merges after A4. |
| Melee "wrong shot effects" (710) | Unresolved (melee target not traced, § 3); not here. |

**Contract excerpt.**

- C3: NM-D10 owns sets 1644-1647 and sequences 3154-3157; this packet uses 1644 and 3154.
- C10: rows inside `-- NM-D10 begin (owner NM-D10; ids per contract C3)` / `-- NM-D10 end` (lines 63-64 and 41-42 on `c3-integration`).
- Today: 34 "SGC Jaffa", 1380 and 1381 use set 4: 584 "Staff Auto Attack" (event set 3) and 710 "Staff Melee AA" (set 300). Set 3: event 1001 → sequence 3 (`KIS-SA_Sing_Source`, no seed NVP); 1000 → 2182; 1004 → 2617; 1006 → 2619; 1007 → 2618; 1002 → 2969. NPC sends also carry the wire NVP `getAmmoType=false` (`npc_weapon_nvps.rs`, code, unchanged).
- The `pfxDart` value is an object path, sent as a definition NVP exactly as seed sequence 1723 sends `tracer` = `VFX-Weapons.Mob.WFX-StickyFireTracer`. Whether a definition NVP survives next to the wire NVP is part of the NM-C12 R1 lab check.

**Rows.**

- `npc_master_events.sql`, NM-D10 block (evidence comment above each `INSERT`, citing `re/staff-projectile.md` § 2 C10 and § 4 D0):
  - `INSERT INTO event_sets (event_set_id, name) VALUES (1644, 'Staff Jaffa Staff Auto Attack source (pfxDart)');`
  - `INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3154, 1001, 'KIS-abilities_human.KIS-SA_Sing_Source');`
  - `INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3154, 'pfxDart', 'VFX-Weapons.Jaffa.WFX-SerpentStaffTracer');`
  - `event_sets_sequences` for set 1644: 3154, and the five set-3 rows unchanged: 2182, 2617, 2618, 2619, 2969 (one `INSERT` each; comment "set 3's own row, kept").
- `npc_ability_presentation.sql`, NM-D10 block: `(34, 584, 1644)`, `(1380, 584, 1644)`, `(1381, 584, 1644)`, comment `-- RECONSTRUCTED (NM-D10, re/staff-projectile.md D0): staff Jaffa Staff Auto Attack sends pfxDart (KD export 546 tracer) through set 1644`.

**Files.**

- The two seed files (NM-D10 blocks only).
- `roster/presentation.rs`: constants `SGC_JAFFA: u32 = 340_286`, `STAFF_GUARD: u32 = 340_287`, `STAFF_LIEUTENANT: u32 = 340_288` (names for 1380/1381: take the template names from the seed and name the constants after them if they differ).
- `corrective/presentation_binding.rs`: `map.len()` 10 → 13, three `assert_eq!`, doc comments.
- `sequence_overrides.rs` and `sequence_overrides_tests.rs`: one entry, one test.
- `docs/analysis/npc-combat-master/re/staff-projectile.md`: § 4 row D0, last cell, append ` Rows authored by NM-D10 (set 1644 / sequence 3154); TEST ONLY / NOT TESTED LIVE.`

**Steps.**

1. Seed rows as above.
2. `presentation.rs`: extend `live_db_npc_master_sets_resolve` with `(1644, 1001) -> 3154`, `(1644, 1000) -> 2182`, `(1644, 1002) -> 2969`. Add three tests `live_db_<name>_staff_shot_sends_sequence_3154` for 34, 1380 and 1381: `first_sequence(&pool, <tid>, <const>, 8.0, true).await == Some(3154)`.
3. `presentation_binding.rs`: `assert_eq!(map.get(&(34, 584)), Some(&1644), ...)`, same for 1380 and 1381.
4. Override after the NM-D07 entry: comment `// Staff Jaffa bolt through Sing_Source with pfxDart (NM-D10): NVPs as seeded in npc_master_events.sql.`; `SequenceOverride { sequence_id: 3154, event_id: 1001, kismet_script_name: "KIS-abilities_human.KIS-SA_Sing_Source", nvps: &[("pfxDart", "VFX-Weapons.Jaffa.WFX-SerpentStaffTracer")] }`. Test `nm_d10_override_carries_its_seeded_nvps` (ids `[3154]`, `rows.len() == 1`).
5. `staff-projectile.md` cell as listed.

**Stop conditions.** Return `blocked` with the value if: any of the three at 8.0 m returns anything but `Some(3154)` (for example 346, the melee set, or `None`); a set-3 event other than 1001 does not resolve through 1644; an existing presentation or override test turns red.

**Test and revert proof.** Delete the `(1380, 584, 1644)` row: its `..._sends_sequence_3154` test and `live_db_npc_ability_presentation_loads` must fail. Restore. Delete the 3154 override: `nm_d10_override_carries_its_seeded_nvps` must fail. Restore.

**Lane, in order.** As NM-D07 (six steps), with the live-DB filter `presentation`.

**Acceptance.** Three presentation rows load and return 3154; set 1644 keeps every set-3 event; the override matches the seed; hit, timing and melee are recorded in the report as routed above.

**Rules (inlined).** NM-D07 rules 1-11 with `nm-d07` replaced by `nm-d10` (database `sgw_nm_d10`), rule 1's check `-- NM-D10 begin` and `sequence_id: 3142`, rule 6's ids 1644 and 3154 only (no hit, ammo or timing change; never edit `npc_weapon_nvps.rs`), the CRLF path `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d10\docs\analysis\npc-combat-master\re\staff-projectile.md`, the report `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d10\.claude\reports\npc-combat-master\NM-D10-coder.md` and the return line `NM-D10 <done|blocked|failed> <commit-sha|-> <report-path>`. The orchestrator pastes the full block with these substitutions.

---

## Blocked, no spec written

### NM-D17 Ancient Drone 81

**BlockedDependency on NM-K08** (which waits on waves K0 and K1a, the NM-K18 gate, a patch id, and decision D-NM27). C02 and C10 are merged and found **no server route**:

- attack, ranged and hit rows are `client-patch` (no `SGWAnim_SequenceListPlayer`; `bindings-mechanical.md:102-104`);
- death is a client patch (`re/death-presentation.md:19,109`: no `Playback`, no `PlaybackChooser`, clips named `Death1`/`Death2`);
- sound: none in the client (`re/sound-inventory.md:102`, M7), Known limitation.

So the ledger's "NM-K08 merged if no server route" applies. D17's rows can only be specced from K08's export names. Ids stay 1652-1655 / 3162-3165.

### NM-D08 Straegis Beacon 77

**BlockedDependency on NM-A12a** (A5 PR, in flight) and **BlockedDecision OD-10** for NM-A12b (gate-specs-1 ledger note 3: D08's Depends reads NM-A12b). Gate inputs are ready: the Beacon has no attack clip (`bindings-mechanical.md:78`, unresolved), no hit route (`:79`), and its death row already exists (`:80`, set 570 → 1104), so D08 is likely only the "beam stays after death" part, which is A12's cleanup.

---

## Ledger notes for the coordinator

1. **E02..E06 re-slice.** Replace NM-E02..E06 with NM-E02 (44), NM-E03a (36), NM-E03b (50), NM-E04 (3, plus 1397), NM-E05 (19), NM-E06 (5) and the new NM-E19 (generated headings), as above. Audits: no Ghidra, no agent memory (their old rules 4-5 change).
2. **C13 contract amendment.** An owner's audit may span `audit/<stem>*.md` (NM-E18 step 5). The register has 8 or 10 cells; the two NM-E17 cells are required only in the excluded file.
3. **NM-E18 fixes.** First step `git merge --no-edit npc-combat-master/e0b-integration`, not `--ff-only` (the worktree is cut from `origin/main`, which is not an ancestor of `e0b-integration`). Tests run with `python -m unittest discover -s tools/npc-roster -p "test_*.py"` (CI), not pytest. Ops merges E17 into `e0b-integration` first.
4. **NM-C12.** Base `origin/main`, own PR; drop the `c2-integration` reference.
5. **NM-D10 dependency.** A16/A17 become a merge-order constraint for the D2 PR (after A4), not a dispatch blocker.
6. **NM-D07 scope.** One row: sound is M8 (Known limitation); hit and death stay Unresolved until someone decodes export 1753 and the Fighter death Kismet (a candidate RE follow-up; not cut here).
7. **Spawn-constant reservation.** D09b 340_279-340_284, D07 340_285, D10 340_286-340_288.
