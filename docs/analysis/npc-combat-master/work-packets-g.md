# NPC combat master: Wave G: integrated verification and live UAT

> Handoff 14 Wave G, 15, 16 and 18. Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

## Wave G1

### NM-G01 Test coverage matrix

- `Host: windows`. Agent: documentation-writer. Wave: G1. Status: BlockedDependency. Depends: waves A-E merged.
- Branch `npc-combat-master/g01-coverage-matrix`, worktree `nm-g01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/g01-coverage-matrix nm-g01`), integration branch `npc-combat-master/g1-integration`.
- Commit subject: `docs(analysis): NPC combat test coverage matrix (NM-G01)`.
- Test type: none (docs). Findings: all. Docs rows: Analysis: `docs/analysis/npc-combat-master/test-coverage-matrix.md` (new).

**Goal.** Deliverable 17.11: per template and behaviour, which automated test covers it, which lab row, which manual row, and what is untested.

**Files.**

- New `docs/analysis/npc-combat-master/test-coverage-matrix.md` (under 450 lines; split by family if longer) and, if split, `docs/analysis/npc-combat-master/test-coverage-matrix-*.md` linked from it.

**Steps.**

1. Sources: the packet reports and the test names they list; the completion matrix; `evidence/uat-row-map-*.md`.
2. Mark every behaviour `automated`, `lab`, `manual`, or `not covered`.

**Test.** None (docs-only).

**Lane, in order.** None. CRLF check.

**Acceptance.**

- No `LIVE VERIFIED` without live-client evidence (handoff 15).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-g01`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-g01;`. First step: `git merge --ff-only npc-combat-master/g1-integration`; if it is not a fast-forward, return `blocked`.
2. Edit only the files listed under **Files**. Documentation only: no code, no seed.
3. Check `docs/` first and link, do not restate. Walk `docs/agents/doc-update-map.md` and list the rows you touched in the report.
4. Write for the named audience; one topic per file; relative links; every link and anchor must resolve (check them before you commit).
5. Do not run `tools/docs-gen/regen.py`; the close-out (NM-G07) runs it once.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Mark a result `TEST ONLY / NOT TESTED LIVE` unless live-client evidence for it exists (rule 5); a row that was run live carries its actual status and evidence.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-g01\.claude\reports\npc-combat-master\NM-G01-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-G01 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-G02 Tester checklist (handoff 18)

- `Host: windows`. Agent: documentation-writer. Wave: G1. Status: BlockedDependency. Depends: waves A-F merged.
- Branch `npc-combat-master/g02-tester-checklist`, worktree `nm-g02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/g02-tester-checklist nm-g02`), integration branch `npc-combat-master/g1-integration`.
- Commit subject: `docs(guides): NPC combat tester checklist (NM-G02)`.
- Test type: none (docs). Findings: all. Docs rows: Analysis: `docs/analysis/npc-combat-master/uat/tester-checklist.md` (new); `uat/tester-checklist-de.md` only if the owner asks.

**Goal.** Handoff 18: a checklist the tester fills in. New fixes are kept apart from retests; conclusive earlier rows are not repeated.

**Files.**

- New `docs/analysis/npc-combat-master/uat/tester-checklist.md` (split by zone if over 450 lines) and, if split, `docs/analysis/npc-combat-master/uat/tester-checklist-*.md` linked from it.

**Steps.**

1. Per NPC: name, spawn and template, exact teleport command (from NM-F06), simple steps, one criterion per row, expected behaviour, `PASS / FAIL / N/A / NOT TESTED` fields, space for observations.
2. Section A: rows for changes made this campaign (name the packet in a hidden comment, not in the row text). Section B: retests of `intermittent`, `uncertain` and `needs-retest` rows from `evidence/uat-row-reconciliation.md` section 4. Do not repeat a row that PASSed with no contradicting comment. Split combined rows (for example "Shot, sound, effect and damage synchronized") into one row each.
3. No packet dumps, ids beyond spawn and template, or source code. Plain English.

**Test.** None (docs-only).

**Lane, in order.** None. CRLF check.

**Acceptance.**

- Every section 4 row of the reconciliation has a retest row.
- No conclusive PASS row repeated.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-g02`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-g02;`. First step: `git merge --ff-only npc-combat-master/g1-integration`; if it is not a fast-forward, return `blocked`.
2. Edit only the files listed under **Files**. Documentation only: no code, no seed.
3. Check `docs/` first and link, do not restate. Walk `docs/agents/doc-update-map.md` and list the rows you touched in the report.
4. Write for the named audience; one topic per file; relative links; every link and anchor must resolve (check them before you commit).
5. Do not run `tools/docs-gen/regen.py`; the close-out (NM-G07) runs it once.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Mark a result `TEST ONLY / NOT TESTED LIVE` unless live-client evidence for it exists (rule 5); a row that was run live carries its actual status and evidence.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-g02\.claude\reports\npc-combat-master\NM-G02-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-G02 <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave G2

### NM-G03 Lab run: integrated client measurements (L3 and carried lab rows)

- `Host: windows`. Agent: orchestrator-run lab session (lab-uat skill). Wave: G2. Status: BlockedDecision. Depends: waves A-D merged; the user's yes.
- Test type: lab (live client). Findings: all. Docs rows: Analysis: `docs/analysis/npc-combat-master/lab/nm-g03-results.md` (new).

**Goal.** Handoff 15: verify the presentation pipeline in the real client. Folds in the carried lab rows NY-53b (L3), NY-53p (L3-Q sync), NY-50, NY-51, NR-40, NX-32f and NY-53i-c.

**Files.**

- New `docs/analysis/npc-combat-master/lab/nm-g03-results.md`.

**Steps.**

1. The orchestrator asks the user before any lab use (D-NY11).
2. Row specs: NY-50 and NY-51 in `docs/analysis/npc-combat-v1-2/work-packets-w3-w7.md` (from line 288); NY-53i-c in `.../worknotes/followup-packets-2026-11-28.md` line 140; NY-53p in `.../worknotes/sync-hiccup-packets-2026-11-29.md` line 169. Add one row per NM-A10, NM-A12, NM-B02, NM-B04 and NM-D-wave fix.
3. Correlate every visual row with the NM-A01 trace rows of the same cast.

**Test.** Live client, graded against the server log and packet tap.

**Lane, in order.** Lab tools only.

**Acceptance.**

- Every row graded with evidence; skipped rows tracked as `Test blocked`.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-g03`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-g03;`. First step: `git merge --ff-only npc-combat-master/g2-integration`; if it is not a fast-forward, return `blocked`.
2. This packet drives the lab. The orchestrator asks the user "may I use the lab now?" and dispatches it only after a yes; the brief must quote that yes with its time. Without it, return `blocked lab-not-approved`.
3. Load the `lab-uat` skill. Take the lab lease, use a Haiku `lab-driver` with an exact step list, front-load the gotchas (stand 4-6 m off targets, clear dialogs first) and verify every driver claim against the server log and the packet tap.
4. No code or seed changes. A failing row becomes a finding with its evidence, not a fix.
5. A row is live-verified only with live-client evidence; record the server build (commit) and host for every run.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Mark a result `TEST ONLY / NOT TESTED LIVE` unless live-client evidence for it exists (rule 5); a row that was run live carries its actual status and evidence.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-g03\.claude\reports\npc-combat-master\NM-G03-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-G03 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-G04 Tester retest (carried NY-52)

- `Host: windows`. Agent: owner or tester (manual). Wave: G2. Status: BlockedDependency. Depends: NM-G02 merged; a colo deploy with the campaign.
- Test type: manual UAT. Findings: all. Docs rows: Analysis: `docs/analysis/npc-combat-master/uat/` results file (raw kept as evidence, LF, unedited).

**Goal.** The tester runs the NM-G02 checklist on a deployed build. Visual and audio sign-off stays with the tester (handoff 15).

**Files.**

- The raw results go to `docs/analysis/npc-combat-master/evidence/` unedited; a new reconciliation like `uat-row-reconciliation.md` is a fresh architect task.

**Steps.**

1. The orchestrator posts the checklist and the build commit and host (D-NM21 lesson: record both).

**Test.** Manual.

**Lane, in order.** None.

**Acceptance.**

- Results recorded with build commit and host.

### NM-G05 Lab and retest fix packets (reserved)

- `Host: windows`. Agent: at gate. Wave: G2. Status: BlockedDependency. Depends: NM-G03 or NM-G04 findings.
- Test type: per packet. Findings: per finding. Docs rows: per packet.

**Goal.** Reserved for fixes the lab run or the retest finds, and for the conditional NY-53i-d (corpse InCombat clear before the DEAD delta; spec in `docs/analysis/npc-combat-v1-2/worknotes/followup-packets-2026-11-28.md` line 303) and NR-41.

**Gate.** The architect cuts NM-G05a, b, ... from the results.

**Files.**

- At gate.

**Steps.**

1. Spec at gate.

**Test.** Per packet.

**Lane, in order.** Per packet.

**Acceptance.**

- Per packet.

## Wave G3

### NM-G06 Campaign review

- `Host: windows`. Agent: packet-reviewer. Wave: G3. Status: BlockedDependency. Depends: every code wave merged.
- Test type: review. Findings: all. Docs rows: none.

**Goal.** The campaign review loop of the campaign-packet skill section 4 over everything merged to `origin/main`.

**Files.**

- Report `<wt>\.claude\reports\npc-combat-master\campaign-review-<N>.md`.

**Steps.**

1. Per the skill.

**Test.** n/a

**Lane, in order.** n/a

**Acceptance.**

- `ship` from the reviewer, or an accepted ruling in `worknotes/campaign-review.md` that accepts the remaining findings. Either outcome satisfies NM-G07's dependency.

### NM-G07 Close-out

- `Host: windows`. Agent: documentation-writer. Wave: G3. Status: BlockedDependency. Depends: NM-G06 `ship` or an accepted ruling.
- Branch `npc-combat-master/g07-close-out`, worktree `nm-g07` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/g07-close-out nm-g07`), integration branch `npc-combat-master/g3-integration`.
- Commit subject: `docs: close out the NPC combat master campaign (NM-G07)`.
- Test type: none (docs). Findings: all. Docs rows: Status: `docs/gap-analysis*`, `docs/project-status.md` (once); Guide: `docs/guides/unified-uat.md`; Analysis: this folder.

**Goal.** Deliverables 17.12-17.15 and the status-doc pass, once.

**Files.**

- `docs/gap-analysis.md` or `docs/gap-analysis/` rows for NPC combat; `docs/project-status.md`; `docs/guides/unified-uat.md` (the owed manual UAT); `docs/analysis/npc-combat-master/README.md`, `RESUME.md`; new `docs/analysis/npc-combat-master/limitations.md` and `docs/analysis/npc-combat-master/changelog.md`; new `docs/analysis/npc-combat-master/worknotes/fight-rs-split-issue.md` (the issue draft).

**Steps.**

1. Write the known-limitations list (client-patch items, UNRESOLVED names and assets) and the final changelog per packet.
2. Record the `fight.rs` split follow-up (622 lines, over the soft cap) as an issue draft in `worknotes/`.
3. Ask `ops` to run `tools/docs-gen/regen.py` once after this commit (stale generated blocks); never hand-edit a generated block.

**Test.** None (docs-only).

**Lane, in order.** None. CRLF check; links resolve.

**Acceptance.**

- Status docs changed once.
- Every open decision and lab gate listed as open.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-g07`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-g07;`. First step: `git merge --ff-only npc-combat-master/g3-integration`; if it is not a fast-forward, return `blocked`.
2. Edit only the files listed under **Files**. Documentation only: no code, no seed.
3. Check `docs/` first and link, do not restate. Walk `docs/agents/doc-update-map.md` and list the rows you touched in the report.
4. Write for the named audience; one topic per file; relative links; every link and anchor must resolve (check them before you commit).
5. Do not run `tools/docs-gen/regen.py`; the close-out (NM-G07) runs it once.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. This packet is the one that may edit `docs/gap-analysis*`, `docs/project-status.md` and `docs/guides/unified-uat.md` (once, per **Files**). Never touch another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Mark a result `TEST ONLY / NOT TESTED LIVE` unless live-client evidence for it exists (rule 5); a row that was run live carries its actual status and evidence.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-g07\.claude\reports\npc-combat-master\NM-G07-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-G07 <done|blocked|failed> <commit-sha|-> <report-path>`.
