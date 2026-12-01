# NPC combat master: Waves E0 and E3: roster ownership and family-level roster fixes

> D-NM23 points 4 and 5. Wave E0 gives every template exactly one owner and a mechanical check that none is missing; wave E3 turns the audits' defects into fixes per category, applied per family and verified per template. Contract (C3, C10, C11, C13) and dispatch rules: [work-packets.md](work-packets.md). The audits themselves: [work-packets-e.md](work-packets-e.md). Ledger: [README.md](README.md).

## Wave E0

Integration branch `npc-combat-master/e0-integration`, worktree `nm-e0-int`. Starts once the campaign docs PR has merged; nothing else blocks it. Merge order: NM-E09, then NM-E10. One PR for the wave. Wave E1's NM-E02..E06 start only after it has merged (they read the register).

### NM-E09 Roster reconciliation: one owner per template

- `Host: windows`. Agent: game-archaeology-specialist. Wave: E0. Status: Ready. Depends: none.
- Branch `npc-combat-master/e09-roster-owners`, worktree `nm-e09` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e09-roster-owners nm-e09`), integration branch `npc-combat-master/e0-integration`.
- Commit subject: `docs(analysis): roster owner register, one audit owner per template (NM-E09)`.
- Test type: none (docs; NM-E10 checks it mechanically). Findings: NF-13, NF-16. Docs rows: Analysis: `docs/analysis/npc-combat-master/registry/roster-owners.md` (new).

**Goal.** Lomiada's review (D-NM23 point 4): the audit packets overlap (set 390 is both humans and Jaffa; NM-E05's range 1331-1343 holds 1341; NM-E06's lineup 1410-1570 holds 1429 and 1430), and the completion matrix may miss combat templates that its class filter skipped. This packet writes the register that decides, for every template in the seeds, who audits it. Where the register and an audit packet's template list disagree, the register wins (contract C13).

**Files.**

- New `docs/analysis/npc-combat-master/registry/roster-owners.md` (under 450 lines): the rules, then the rows with disposition `audit`.
- New `docs/analysis/npc-combat-master/registry/roster-owners-excluded.md` (under 450 lines): the rows with any other disposition. If either file would pass 450 lines, split it as `roster-owners-<n>.md`; NM-E10 reads `registry/roster-owners*.md`.
- `docs/analysis/npc-combat-master/completion-matrix-world.md` and `completion-matrix-debug-area.md`: only the last column (`Audit, bindings`) of a row whose owner the register changes, and one new row per `audit` template the matrix lacks (seed-derived cells, `UNRESOLVED (<packet>)` where unknown). If the new rows would push a file past 450 lines, put them in a new `completion-matrix-additions.md` with the same columns.

**Contract C13 (the row format NM-E10 parses).** One table row per template id, the id first and bare:

```
| Tid | Name | Seed file | Category | Owner | Disposition | Tags | Evidence |
|---|---|---|---|---|---|---|---|
| 151 | Lucian - Blue Faction Scientist | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
```

- **Category** is one of the handoff's roster categories: hostile humanoids, armed and unarmed humans, Jaffa, Goa'uld, Asgard, organic creatures, mechanical, bosses, stationary, turrets and deployables, companions and pets, summoned, encounter-specific, mission-specific, friendly assisters, passive variants, or `not an NPC`.
- **Owner** by category: NM-E02 for hostile humanoids, armed and unarmed humans and Asgard; NM-E03 for Jaffa; NM-E04 for Goa'uld; NM-E05 for organic creatures, mechanical, bosses, stationary, turrets and deployables; NM-E06 for companions and pets, summoned, friendly assisters and passive variants. Encounter-specific and mission-specific templates take the owner of their body family and the tag `encounter` or `mission`. `-` only for disposition `not-npc`.
- **Disposition**: `audit` (the owner audits it), `preserve-passive` (the owner audits only that it stays passive), `removed (D-NM12)` (a Horden template), or `not-npc` (no combat body: a vendor terminal, an object, a placeholder with no body).
- **Tags**, comma-separated, may be empty: `set-<id>`, `encounter`, `mission`, `scripted-spawn`, `summoned-by <ability id>`, `added-E09` (not in the matrix before this packet), `test-variant-of <tid>`.
- **Fixed owners from the review:** 151, 152, 1341, 1429 and 1430 (set 390, `BS_HumanMale`, no weapon) are NM-E02. Every other set-390 template on a Jaffa body is NM-E03.

**Steps.**

1. List every template id in `db/resources/Entities/Seed/entity_templates*.sql` (16 files, 569 `INSERT INTO entity_templates` rows at campaign start): one register row each.
2. Reconcile against, and cite: the completion matrix (247 rows); `docs/analysis/npc-combat-reference/placeholder-inventory.md` (566 templates, 506 with a null ability set), `roster-followup.md` and `evidence-registry.md` in the same folder; `docs/analysis/npc-combat-v2/backlog-humans.md`, `backlog-jaffa.md` and `backlog-other.md`.
3. Find templates outside the matrix's class filter that can still fight: any template with an `ability_set_id`, a hostile faction, a spawn in `db/resources/Worlds/Seed/spawnlist*.sql` or `spawn_sets*.sql`, a pet summon in `db/resources/Entities/Seed/pet_summons.sql`, a deployable in `deployables.sql`, or a scripted spawn (grep `spawn_npc` and spawn steps under `db/resources/Content/` and `crates/`). Tag them and give them an owner.
4. Write the matrix column changes and additions. List every change in the report as `<tid>: <old owner> -> <new owner> (<reason>)`.
5. In `roster-owners.md`, state the rule "the register wins over an audit packet's template list" and the owner map above, then a count per owner and per disposition.

**Test.** None (docs-only). NM-E10's `test_repo_register_is_complete` runs against this register.

**Lane, in order.** None (docs-only). CRLF check; links resolve.

**Acceptance.**

- E09-1: every template id in the seeds -> exactly one register row (a count per seed file in the report matches the `INSERT` count).
- E09-2: 151, 152, 1341, 1429, 1430 -> owner NM-E02; no set-390 human is NM-E03.
- E09-3: every `audit` row -> a matrix row whose `Audit, bindings` column names the same owner first.
- E09-4: the report lists every id present in `placeholder-inventory.md` and not in the seeds, and every seed id not in it (the 566 against 569 difference), each with its register row.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e09`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e09;`. First step: `git merge --ff-only npc-combat-master/e0-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask. Ghidra: the MCP first; never delete a lock file you did not create.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation, effect or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e09\.claude\reports\npc-combat-master\NM-E09-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E09 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E10 Roster coverage check tool

- `Host: windows`. Agent: packet-coder. Wave: E0. Status: BlockedDependency. Depends: NM-E09 merged into `npc-combat-master/e0-integration`.
- Branch `npc-combat-master/e10-roster-check`, worktree `nm-e10` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e10-roster-check nm-e10`), integration branch `npc-combat-master/e0-integration`.
- Commit subject: `feat(tools): npc-roster coverage check, one owner per template (NM-E10)`.
- Test type: unit (Python `unittest`, fixture files in a temp dir) + one repo test against the real register. Findings: NF-13. Docs rows: Tools: the module docstring of `coverage_check.py` (the generated tools catalog picks up its first line; never edit `tools/README.md`).

**Goal.** D-NM23 point 4: a mechanical completeness check, so no combat NPC drops out between the register, the matrix and the audits. It runs in CI from this packet on, and the E1 wave review and NM-E07 run it with `--require-audits`.

**Files.**

- New `tools/npc-roster/coverage_check.py` (under 350 lines). First docstring line: `Check that every NPC template has exactly one roster owner, a matrix row and an audit entry.`
- New `tools/npc-roster/test_coverage_check.py` (under 350 lines).
- `.github/workflows/test.yml`: one step in the "Python contracts" job, directly after the token-profile step (about line 157), with the same shape: `python3 -m unittest discover -s tools/npc-roster -p "test_*.py"`.

**Contract.**

```
python -I tools/npc-roster/coverage_check.py [--root <repo>] [--require-audits] [--json]
exit 0: no finding; exit 1: one or more findings (one line each, `<kind> <tid> <detail>`); exit 2: an input file is missing or unparseable
```

Finding kinds, in the order they are checked:

1. `missing-template`: a template id in `db/resources/Entities/Seed/entity_templates*.sql` (the first integer after `VALUES (` of each `INSERT INTO entity_templates` statement) has no register row.
2. `duplicate-owner`: a template id has more than one row across `docs/analysis/npc-combat-master/registry/roster-owners*.md` (a row is a table line whose first cell is a bare integer).
3. `bad-owner`: disposition `audit` or `preserve-passive` without an owner in NM-E02..NM-E06, or `not-npc` with one.
4. `matrix-missing`: an `audit` row with no row in `completion-matrix-*.md` (first cell the same integer).
5. `matrix-owner`: the first `NM-E0n` in the matrix row's last cell is not the register's owner (the register wins; fix the matrix).
6. `unknown-tid`: a matrix row whose id is not in the seeds.
7. With `--require-audits` only, `audit-missing`: an `audit` or `preserve-passive` row with no `### <tid> ` heading in its owner's audit file (`audit/humanoid-ranged.md` for NM-E02, `jaffa.md` E03, `goauld.md` E04, `creatures-mechanicals.md` E05, `pets-dummies.md` E06).
8. When `registry/roster-defects*.md` exists (one file, or split as `roster-defects-<n>.md`), `defect-route`: a defect row (first cell an integer) whose `Fix packet` cell does not match its `Category` cell by the C13 route table (appearance, equipment: NM-E11; animation, event binding: NM-E12; effect, sound: NM-E13; movement, targeting: NM-E14; lifecycle: NM-E15; ability: NM-E08; client only: NM-K09).
9. `not-npc-in-use`: a register row with disposition `not-npc` whose id appears as `template_id` in `db/resources/Worlds/Seed/spawnlist*.sql` or `spawn_sets*.sql`, or in `db/resources/Entities/Seed/pet_summons.sql` or `deployables.sql`.

- Pure functions the tests call: `seed_template_ids(root) -> set[int]`, `register_rows(root) -> list[Row]`, `matrix_rows(root) -> dict[int, str]` (id to owner cell), `check(root, require_audits) -> list[Finding]`. `Finding` is a dataclass `(kind, tid, detail)`.
- Reads only files under `--root` (default: the repo root two levels up from the script); no network, no database; writes nothing.

**Steps.**

1. Write the parser and the checks to the contract; `--json` prints the findings as a list of objects.
2. Write the tests: one per finding kind, each building the smallest fixture tree in `tempfile.TemporaryDirectory()` that triggers it, plus `test_clean_tree_has_no_findings`.
3. Add `test_repo_register_is_complete`: run `check(<repo root>, require_audits=False)` on the real tree and assert no findings. If it finds any, do not edit the register: return `blocked` and list the findings in the report (the architect sends them back to NM-E09).
4. Add the test.yml step.

**Test.** `test_duplicate_owner_is_reported`, `test_missing_template_is_reported`, `test_not_npc_in_use_is_reported` (a fixture register row `not-npc` for a template that has a spawnlist row), and one test per other kind; `test_repo_register_is_complete`. Revert proof: delete the duplicate check from `check()`; `test_duplicate_owner_is_reported` fails.

**Lane, in order.** `python -m unittest discover -s tools/npc-roster -p "test_*.py"`; then `python -I tools/npc-roster/coverage_check.py` (exit 0 on the real tree). No cargo.

**Acceptance.**

- E10-1: a fixture with template 151 owned twice -> `duplicate-owner 151` and exit 1.
- E10-2: the real tree at the end of wave E0 -> exit 0.
- E10-3: CI's Python contracts job runs the new tests -> the step appears after token-profile.
- E10-4: a fixture with a `not-npc` template that has a spawn -> `not-npc-in-use <tid>` and exit 1.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e10`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e10;`. First step: `git merge --ff-only npc-combat-master/e0-integration`; if it is not a fast-forward, return `blocked`.
2. Python runs as `python -I <script>` and tests as `python -m unittest <module path>`; no cargo is needed. If a check needs cargo, it goes through `pwsh tools/build-lane/lane.ps1` only. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `.github/workflows/test.yml` takes only the step named.
4. The tool reads repo files only (seeds and the campaign docs); it writes nothing unless a flag says so, needs no network and no database, and exits non-zero on any failure it reports.
5. A runtime or patch change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e10\.claude\reports\npc-combat-master\NM-E10-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E10 <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave E3

Integration branch `npc-combat-master/e3-integration`, worktree `nm-e3-int`. Starts once waves E2, C3 and D2 have merged (it reads `registry/roster-defects*.md` from NM-E07b..f and appends to the presentation files NM-C13 creates). Merge order: NM-E11, E12, E13, E14, E15. One PR for the wave.

How every E3 packet works (D-NM23 point 5):

- **Spec at gate.** Before dispatch the architect reads the rows of `registry/roster-defects*.md` routed to the packet (C13) and rewrites its **Files**, **Families** and test lists with the exact rows. A packet with more than about eight families splits at gate into `NM-E11a`, `b`, ... with the same shape and a share of the id block. For each routed row whose Evidence says Known limitation, whose `Original asset (C15)` is not `absent-verified`, or whose `Alternative binding` is `owed`, the gate spec's first step is the C15 original-asset search and the alternative-binding search (C13a, [work-packets-e2.md](work-packets-e2.md#contract-c13a-defect-registers-amends-c13)). Record both results in the row before any fix. A row reaches limitations.md only as `absent-verified` + `none-found`, or by owner decision.
- **Fixes are family-level.** One seed change per family (a body family, a weapon class or an ability set), applied to every template the register lists for it, never one template at a time. A family with no evidence-backed fix keeps its defect row open with the packet that would resolve it.
- **Verification is per template.** For every template the family fix touches, one live-DB assertion names that template id, so a template that drops out of the family fails by name.
- **No overlap.** The gate gives each seed file to one E3 packet. If two packets must touch the same file, the later one in merge order depends on the earlier one being Integrated and starts from the integration branch after it. Rows in the presentation files stay inside the packet's own C10 marker block, appended at the end of the file (NM-C13 created no block for E3 packets).
- **Client-only defects** go to NM-K09; ability defects go to NM-E08. Neither is fixed here.

### NM-E11 Roster appearance and equipment fixes

- `Host: windows`. Agent: packet-coder. Wave: E3. Status: BlockedDependency. Depends: the E2 PR (NM-E07a..f) merged and its rows routed to NM-E11; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate.
- Branch `npc-combat-master/e11-roster-appearance`, worktree `nm-e11` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e11-roster-appearance nm-e11`), integration branch `npc-combat-master/e3-integration`.
- Commit subject: `fix(seeds): roster appearance and equipment, per family (NM-E11)`.
- Test type: live-DB. Findings: NF-13, NF-16. Docs rows: Seeds: row comments citing the audit row; Analysis: the closed rows in `registry/roster-defects*.md`.

**Goal.** The audited templates look and hold what the original did: body set, body components, colours, and the equipped weapon or tool, for every `appearance` and `equipment` row of the defect register.

**Gate.** Spec at gate from NM-E07 (rows routed to NM-E11).

**Files.** Named at gate. The candidates: `db/resources/Entities/Seed/entity_templates*.sql` (`body_set`, `components`, `primary_color_id`, `secondary_color_id`, the weapon columns), `db/resources/Visuals/Seed/body_sets.sql`, `body_components.sql`, `body_component_visuals.sql`; new `crates/cell/src/cell/service/tests/npc_ai/roster_appearance.rs` (under 300 lines) and its `mod` line in `crates/cell/src/cell/service/tests/npc_ai/mod.rs`. Ids: event sets 1680-1683, sequences 3180-3183 if a row needs one (contract C3).

**Test.** `live_db_roster_appearance_<family>`, one per family: load every template the register lists for it and assert the fixed field per template id. Revert proof per family: restore one seed row; its test fails naming the template.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell`; `... cargo clippy -p cimmeria-cell --all-targets -- -D warnings`; `pwsh tools/build-lane/live-db-test.ps1 roster_appearance`.

**Acceptance.**

- E11-1: each fixed family -> every listed template carries the evidenced body and weapon (one assertion per template id).
- E11-2: no damage, Health, level or ability change -> the seed diff touches only appearance and equipment columns.
- E11-3: every closed defect row -> links this commit's test.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e11`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e11;`. First step: `git merge --ff-only npc-combat-master/e3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane (that includes `cargo run`). Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime or patch change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_e11`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e11\.claude\reports\npc-combat-master\NM-E11-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E11 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E12 Roster animation and event-binding fixes

- `Host: windows`. Agent: packet-coder. Wave: E3. Status: BlockedDependency. Depends: the E2 PR (NM-E07a..f) merged and its rows routed to NM-E12; NM-C13 merged; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate.
- Branch `npc-combat-master/e12-roster-animation`, worktree `nm-e12` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e12-roster-animation nm-e12`), integration branch `npc-combat-master/e3-integration`.
- Commit subject: `fix(seeds): roster attack, hit and death bindings, per family (NM-E12)`.
- Test type: live-DB. Findings: NF-07, NF-08, NF-09, NF-13. Docs rows: Seeds: row comments citing the binding registry (C5); Analysis: the closed rows in `registry/roster-defects*.md`.

**Goal.** Every audited template plays its own attack, hit and death sequences: `animation` and `event binding` rows (a template's `event_set_id`, its sequences, and its `npc_ability_presentation` rows), only where the C5 binding registry says `server-row-possible`.

**Gate.** Spec at gate from NM-E07 and the C5 registry rows.

**Files.** Named at gate. The candidates: `db/resources/Entities/Seed/entity_templates*.sql` (`event_set_id` only); `db/resources/Events/Seed/npc_master_events.sql` and `db/resources/Entities/Seed/npc_ability_presentation.sql`, inside a new block `-- NM-E12 begin (owner NM-E12; ids per contract C3)` / `-- NM-E12 end` at the end of each file; new `crates/cell/src/cell/service/tests/npc_ai/roster_animation.rs` (under 300 lines) and its `mod` line. Ids: event sets 1684-1687, sequences 3184-3187 (C3).

**Test.** `live_db_roster_animation_<family>`: per template id, every combat ability resolves to an event set whose sequences exist and whose presentation row is returned for (template, ability), the NM-C11 coverage shape. Revert proof per family: drop the block's rows; the test fails naming the template.

**Lane, in order.** fmt and clippy on `-p cimmeria-cell` as in NM-E11; `pwsh tools/build-lane/live-db-test.ps1 roster_animation`; then `pwsh tools/build-lane/live-db-test.ps1 hit_react_coverage` (the NM-C11 test stays green).

**Acceptance.**

- E12-1: each fixed family -> every listed template's attacks, hit and death resolve to its own body's sequences (no borrowed animation).
- E12-2: every new row -> inside the NM-E12 block, ids inside 1684-1687 and 3184-3187.
- E12-3: a `client-patch` registry row -> not here; its defect row names NM-K09.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e12`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e12;`. First step: `git merge --ff-only npc-combat-master/e3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane (that includes `cargo run`). Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime or patch change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_e12`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e12\.claude\reports\npc-combat-master\NM-E12-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E12 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E13 Roster effect and sound fixes

- `Host: windows`. Agent: packet-coder. Wave: E3. Status: BlockedDependency. Depends: the E2 PR (NM-E07a..f) merged and its rows routed to NM-E13; NM-C09 merged; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate.
- Branch `npc-combat-master/e13-roster-effects`, worktree `nm-e13` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e13-roster-effects nm-e13`), integration branch `npc-combat-master/e3-integration`.
- Commit subject: `fix(seeds): roster combat effects and sounds, per family (NM-E13)`.
- Test type: live-DB. Findings: NF-10, NF-11, NF-13. Docs rows: Seeds: row comments citing NM-C09 and the binding registry; Analysis: the closed rows in `registry/roster-defects*.md`.

**Goal.** `effect` and `sound` rows: the projectile, impact and persistent effects and the combat sounds each family's original resources provide (NM-C09 inventory), and nothing where the resource is missing (it stays on NM-C09's missing list).

**Gate.** Spec at gate from NM-E07 and NM-C09.

**Files.** Named at gate. The candidates: `db/resources/Effects/Seed/effects*.sql` and `effect_nvps*.sql`; `db/resources/Events/Seed/sequences_nvp.sql` (sound parameters); `npc_master_events.sql` inside a new NM-E13 block at the end of the file; new `crates/cell/src/cell/service/tests/npc_ai/roster_effects.rs` (under 300 lines) and its `mod` line. Ids: event sets 1688-1691, sequences 3188-3191 (C3).

**Test.** `live_db_roster_effects_<family>`: per template id, each fixed ability's effect and sound rows load and point at the evidenced resource names. Revert proof per family.

**Lane, in order.** fmt and clippy on `-p cimmeria-cell`; `pwsh tools/build-lane/live-db-test.ps1 roster_effects`.

**Acceptance.**

- E13-1: each fixed family -> every listed template's effects and sounds are its own (NM-C09 cites the resource).
- E13-2: a missing resource -> no row; the defect row stays open as Known limitation.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e13`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e13;`. First step: `git merge --ff-only npc-combat-master/e3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane (that includes `cargo run`). Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime or patch change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_e13`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e13\.claude\reports\npc-combat-master\NM-E13-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E13 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E14 Roster movement and targeting fixes

- `Host: windows`. Agent: packet-coder. Wave: E3. Status: BlockedDependency. Depends: the E2 PR (NM-E07a..f) merged and its rows routed to NM-E14; NM-B04 merged; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate.
- Branch `npc-combat-master/e14-roster-movement`, worktree `nm-e14` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e14-roster-movement nm-e14`), integration branch `npc-combat-master/e3-integration`.
- Commit subject: `fix(seeds): roster reach, cover, patrol and aggro, per family (NM-E14)`.
- Test type: live-DB. Findings: NF-06, NF-14, NF-13. Docs rows: Seeds: row comments; Gameplay: `docs/gameplay/npc-ai.md` only if a family default changes; Analysis: the closed rows in `registry/roster-defects*.md`.

**Goal.** `movement` and `targeting` rows: melee reach and body radius (contract C8), cover use, patrol path, wander, and aggro and assist radii per family, from evidence (NM-B03, B05, B06 rows or the audits).

**Gate.** Spec at gate from NM-E07.

**Files.** Named at gate. The candidates: `db/resources/Entities/Seed/npc_melee_reach.sql` (C8 columns); `entity_templates*.sql` (`use_cover`, `patrol_path_id`, `patrol_point_delay` and the aggro columns the gate names); new `crates/cell/src/cell/service/tests/npc_ai/roster_movement.rs` (under 300 lines) and its `mod` line. Ids: event sets 1692-1695, sequences 3192-3195 if a row needs one (C3).

**Test.** `live_db_roster_movement_<family>`: per template id, the loaded reach, cover flag and radii equal the evidenced values; one integration assertion per family that the chase stops at `melee_reach_m` (the NM-B04 helper). Revert proof per family.

**Lane, in order.** fmt and clippy on `-p cimmeria-cell`; `pwsh tools/build-lane/live-db-test.ps1 roster_movement`; then `pwsh tools/build-lane/live-db-test.ps1 peaceful_guard` (NM-D05 stays green).

**Acceptance.**

- E14-1: each fixed family -> every listed template's reach, cover and radii match the evidence.
- E14-2: a spawn whose new aggro radius overlaps another's in the Debug Area -> reported, not shipped: the packet's own `live_db_roster_movement_<family>` overlap assertion fails, and the NM-F05 guard stays green if it has merged (E14 does not wait for wave F).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e14`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e14;`. First step: `git merge --ff-only npc-combat-master/e3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane (that includes `cargo run`). Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime or patch change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_e14`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e14\.claude\reports\npc-combat-master\NM-E14-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E14 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-E15 Roster combat lifecycle fixes

- `Host: windows`. Agent: packet-coder. Wave: E3. Status: BlockedDependency. Depends: the E2 PR (NM-E07a..f) merged and its rows routed to NM-E15; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate.
- Branch `npc-combat-master/e15-roster-lifecycle`, worktree `nm-e15` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e15-roster-lifecycle nm-e15`), integration branch `npc-combat-master/e3-integration`.
- Commit subject: `fix(seeds): roster hostility, respawn, reset and corpse rows, per family (NM-E15)`.
- Test type: live-DB. Findings: NF-15, NF-16, NF-21. Docs rows: Seeds: row comments; Analysis: the closed rows in `registry/roster-defects*.md`.

**Goal.** `lifecycle` rows: hostility and faction, respawn timers and respawners, reset and leash, corpse and loot hand-off, and peaceful variants that must stay passive, per family.

**Gate.** Spec at gate from NM-E07.

**Files.** Named at gate. The candidates: `entity_templates*.sql` (`faction`, `alignment`, `flags`); `db/resources/Worlds/Seed/respawners*.sql`, `spawn_sets*.sql`; new `crates/cell/src/cell/service/tests/npc_ai/roster_lifecycle.rs` (under 300 lines) and its `mod` line. Ids: event sets 1696-1699, sequences 3196-3199 if a row needs one (C3).

**Test.** `live_db_roster_lifecycle_<family>`: per template id, the loaded faction, respawn and reset values equal the evidence; peaceful variants assert they stay passive (the NM-D05 guard shape). Revert proof per family.

**Lane, in order.** fmt and clippy on `-p cimmeria-cell`; `pwsh tools/build-lane/live-db-test.ps1 roster_lifecycle`; then `pwsh tools/build-lane/live-db-test.ps1 peaceful_guard`.

**Acceptance.**

- E15-1: each fixed family -> every listed template's hostility and respawn match the evidence.
- E15-2: no peaceful template becomes hostile -> NM-D05's guard is green.
- E15-3: no Horden spawn returns (D-NM12) -> the NM-D14 removed-spawn record is unchanged.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e15`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e15;`. First step: `git merge --ff-only npc-combat-master/e3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane (that includes `cargo run`). Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime or patch change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_e15`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e15\.claude\reports\npc-combat-master\NM-E15-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-E15 <done|blocked|failed> <commit-sha|-> <report-path>`.
