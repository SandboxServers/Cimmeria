# NPC combat master: Wave E2: roster defects and ability proposals (NM-E07 re-slice)

> Re-slice of NM-E07 ([work-packets-e.md](work-packets-e.md#nm-e07-placeholder-revalidation-and-missing-assignment-proposals-carried-nc-15)), architect ruling 2026-12-01. Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md). Scripts: [work-packets-e2-scripts.md](work-packets-e2-scripts.md). Owner gate: [OD-8](owner-decisions.md#od-8-reconstructed-ability-assignments-nm-e07).

## Wave E2 shape

- Six packet-coder packets on `npc-combat-master/e2-integration`, **one PR**. NM-E07a..e write disjoint files and run in parallel; merge them into e2-integration in any order as each returns `done`, then dispatch NM-E07f, which merges last. Wave review after NM-E07f, then `ship`.
- NM-E20 ([work-packets-r3d.md](work-packets-r3d.md#nm-e20-locate-and-reconcile-the-312-template-inventory), r3d) also rides the E2 PR; it shares no file with NM-E07a..f and merges in any order before the wave review. Ledger note, 2026-12-01: the worktrees run on the branches `ops` actually cut (for example NM-E07a on `npc-combat-master/e07a-nc15-revalidate`); the ledger status cells name them.
- NM-E08 moves to wave **E2b** (its own PR, spec at gate) after the E2 PR merges and OD-8a..c are answered. Wave E3 waits for E2, not E2b.
- Base: origin/main at or after `77856b5d4` (wave E1 #2130 and NM-E19 #2131). e2-integration's first commit carries this file and the scripts file.
- Dispatch brief: the packet section plus § Contract C13a, § Common family packet parts (NM-E07b..e) and § Common rules of this file; the packet-coder reads all four, since rules 1-10 replace CLAUDE.md.

## Contract C13a: defect registers (amends C13)

- **Files.** One defect register and one proposal register per family packet: `registry/roster-defects-<family>.md` and `registry/assignment-proposals-<family>.md`. Split as `-2.md` past 450 lines. NM-E07f writes the indexes `roster-defects.md` and `assignment-proposals.md`. `coverage_check.py --require-audits` reads `roster-defects*.md` and finds the header by its `Category` and `Fix packet` cells.
- **Flagged line.** An audit line that matches `Known limitation|UNRESOLVED|\bdefect|wrong in seed|\bFAIL|proposal|NM-E07`. Every flagged line is cited once as `` `audit/<file>:<line>` ``, in a defect row, a proposal row or the triage table. `e07_citation_check.py` fails on an uncited line.
- **Audit defect.** A flagged line that says a template's current state differs from the intended state, whatever its label: defect, wrong in seed, FAIL, Known limitation, or an UNRESOLVED behaviour gap. It gets one defect row per (template, defect).
- **Known limitation is a status, not an exemption.** A Known limitation line (other than the evidence-class legend) is cited only in a defect row; the check enforces this. The row's `Original asset (C15)` and `Alternative binding` cells record what the audit says. Its fix packet's gate spec starts with the C15 original-asset search and the alternative-binding search (other shipped animsets, sequences, Kismet paths, sound cues, emitters). It reaches `limitations.md` (NM-G07) only as `absent-verified` + `none-found`, or by owner decision. A needed client patch never ends the search; that work routes to `client only` (NM-K09).
- **Defect header** (exact): `| Tid | Family | Category | Defect | Evidence | Original asset (C15) | Alternative binding | Fix packet |`.
- **Triage header** (exact): `| Audit line | Kind | Note |`. Kind is one of `proposal` (cited again in the proposals file), `resolved` (the line records a fix, PASS or verified state), `evidence-only` (an open question that claims no behaviour gap: who supplies a fixture, where an assignment came from, whether a role is intended; a line saying a behaviour or presentation is untraced, UNRESOLVED or failing is a defect), `narrative` (legend, method, heading or cross-reference), `duplicate of audit/<file>:<line>`.
- **Proposal header** (exact): `| Tid | Name | Family | Current set | Proposed set | Evidence | Source | Placed in | Decision |`. Decision is `architect` (the proposed set is named and its class is ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA or STRONGLY INFERRED), `no-change: audit/<file>:<line>` (only when that line says the template must not fight), or `BlockedDecision (OD-8<x> G<p><n>)` for everything else. A group `G<p><n>` (`<p>` = packet letter, `<n>` from 1 in order of first appearance) is every row with the same `Family` and the same `Proposed set`.
- **OD-8 batches.** OD-8a = NM-E07b, NM-E07c (Jaffa and Unas); OD-8b = NM-E07d (humanoid ranged and Goa'uld); OD-8c = NM-E07e (creatures, mechanicals, pets, dummies, deployables).

### Category by wording (first match wins)

Read only the part of the line that says what is wrong, and take the first category whose words appear there.

| # | Category | Fix packet cell | Words |
|---|---|---|---|
| 1 | client only | `NM-K09`, plus `(planned: NM-K<nn>)` if the line names an `NM-K` packet | an `NM-K<nn>` packet id, client patch, client Lua, client-side binding, UI |
| 2 | ability | `NM-E08` | ability, ability set, `set <n>`, cooldown, damage, heal, cast, 592, never attacks |
| 3 | event binding | `NM-E12` | Kismet, `KIS-`, event set, notify, sequence event, activation, activated |
| 4 | animation | `NM-E12` | animation, anim, animset, clip, pose, T-pose, flinch |
| 5 | effect | `NM-E13` | VFX, FX, particle, emitter, beam, muzzle, impact, visuals |
| 6 | sound | `NM-E13` | sound, audio, SoundCue, cue, FMOD, listen |
| 7 | equipment | `NM-E11` | weapon, staff, component, held, socket, holster, device |
| 8 | appearance | `NM-E11` | body, BodySet, `BS_`, mesh, head, hair, armour, material, skin, scale |
| 9 | movement | `NM-E14` | speed, path, navmesh, leash, patrol, gait, turn, flee, stuck |
| 10 | targeting | `NM-E14` | target, range, line of sight, aim, faction, hostil, aggro |
| 11 | lifecycle | `NM-E15` | spawn, respawn, despawn, death, corpse, phase, reset |

No match: category `ability`, and note `category by default` in the Defect cell.

### Cell rules (defect and proposal rows)

- `Tid`: the template id, bare. A line under `### <tid> <name>` belongs to that tid. A line that names several templates gets one row per template, each citing the same line.
- Section row: a defect line that names no template but covers a section (a `## ` group or the whole file) gets one row: `Tid` = the first `### <tid>` in scope; `Family` = `section: <scope>`; `Defect` starts `Section-wide, <n> templates (lines <a>-<b>):` (outside the 15-word cap; no `audit/` prefix on the range); `Fix packet` may add `(audit names <packet>)`. Section rows go after the template rows, in audit line order. A fix packet applies the row to every `### <tid>` in the range. Per-template rows already written for such a line stay valid.
- `Family`: the output of the family lookup (rule 4), e.g. `BS_JaffaMale / set 4`.
- `Defect`: at most 15 words that paraphrase the wrong part. No new claims.
- `Evidence`: `` `audit/<file>:<line>` ``, the evidence class and the status label as the line or its template section states them (default `UNRESOLVED`; label `Known limitation` if the line says so, else `Unresolved` or `Not tested`), then `TEST ONLY / NOT TESTED LIVE`.
- `Original asset (C15)`: the C15 status the line states (`absent-verified`, `not-found-by-search`, `not-searched-exhaustively`, `exists-misreferenced`, `exists-needs-binding`, `needs-new-reconstruction`), else `not-searched-exhaustively`.
- `Alternative binding`: the shipped alternative the line names, or `none-found (<places the line says were searched>)`, else `owed`.
- `Current set`, `Proposed set`: `set <n>` or `none`; Proposed is `none named` when the audit names none. `Placed in`: the output of the placement lookup (rule 4). `Source`: the cited audit line, or `placeholder-revalidation.md` for an NC-15 candidate with no audit line.

## Wave E2

### NM-E07a NC-15 placeholder revalidation (scripted)

- `Host: windows`. Agent: packet-coder. Wave: E2. Status: Ready. Depends: e2-integration cut (carries this file).
- Branch `npc-combat-master/e07a-nc15-revalidation`, worktree `nm-e07a` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e07a-nc15-revalidation nm-e07a`), integration branch `npc-combat-master/e2-integration`.
- Commit subject: `docs(analysis): NC-15 placeholder revalidation by script (NM-E07a)`.
- Test type: none (docs; generated). Findings: NF-13, NF-14. Docs rows: Analysis: `docs/analysis/npc-combat-master/registry/placeholder-revalidation.md` (new).

**Goal.** Carried NC-15: give every NULL-set template in `docs/analysis/npc-combat-reference/placeholder-inventory.md` § 1 a status (still-placeholder, replaced, retired) against today's seeds and register, and list the proposal candidates NM-E07b and NM-E07e own.

**Files.** New `docs/analysis/npc-combat-master/registry/placeholder-revalidation.md`, written whole by `nc15_revalidate.py`. Never hand-edit it.

**Steps.**

1. Extract the scripts (rule 3) to `$env:TEMP\nm-e07a`.
2. `python -I $env:TEMP\nm-e07a\nc15_revalidate.py C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e07a`. It prints the line count and the candidate count. On `77856b5d4` it prints 230 lines and 17 candidates, with 161 replaced, 345 still-placeholder, 0 retired and 2 new NULL-set rows (420, 421). On another base, report the counts it prints.
3. Run the checks under **Lane**, then commit.

**Test.** None (docs-only, generated).

**Lane, in order.** No cargo. (1) `python -I $env:TEMP\nm-e07a\e07_link_check.py docs/analysis/npc-combat-master/registry/placeholder-revalidation.md` exit 0. (2) `python -I tools/npc-roster/coverage_check.py --require-audits` exit 0. (3) `git add` the file, then `git ls-files --eol <file>` shows `w/crlf`.

**Acceptance.**

- The file is the script's unedited output. The Summary status counts add up to the NC-15 row count.
- The candidate table lists every still-placeholder row on an `audit` template.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-10 of § Common rules, with `<x>` = `a`.

### NM-E07b Jaffa and Unas defects and proposals

- `Host: windows`. Agent: packet-coder. Wave: E2. Status: Ready. Depends: e2-integration cut.
- Branch `npc-combat-master/e07b-jaffa-defects`, worktree `nm-e07b` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e07b-jaffa-defects nm-e07b`), integration branch `npc-combat-master/e2-integration`.
- Commit subject: `docs(analysis): Jaffa and Unas roster defects and ability proposals (NM-E07b)`.
- Test type: none (docs; `coverage_check.py` checks the routes). Findings: NF-13, NF-14. Docs rows: Analysis: `registry/roster-defects-jaffa.md`, `registry/assignment-proposals-jaffa.md` (new).

**Goal.** Route every flagged line of `audit/jaffa.md` (39 on `77856b5d4`) per C13a, and write the proposals for its templates plus the NC-15 candidates 105-110, 132-137 (Unas) and 1333. OD-8 batch `OD-8a`, groups `Gb<n>`.

**Files.** New `docs/analysis/npc-combat-master/registry/roster-defects-jaffa.md` and `docs/analysis/npc-combat-master/registry/assignment-proposals-jaffa.md`, each under 450 lines. Layout: § Common layout.

**Steps.** § Common family steps, with audit files `jaffa.md`. `registry/ability-evidence.md` line 200 (defect H-B8, set 4 on the Harset rows) is context for `jaffa.md` lines 77 and 153; cite the audit lines, not it.

**Test.** None (docs-only).

**Lane, in order.** § Common family lane, with audit files `jaffa.md`.

**Acceptance.** § Common family acceptance; candidates 105-110, 132-137 and 1333 each have one proposal row.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-10 of § Common rules, with `<x>` = `b`.

### NM-E07c Set-390 Jaffa defects and proposals

- `Host: windows`. Agent: packet-coder. Wave: E2. Status: Ready. Depends: e2-integration cut.
- Branch `npc-combat-master/e07c-jaffa-set390-defects`, worktree `nm-e07c` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e07c-jaffa-set390-defects nm-e07c`), integration branch `npc-combat-master/e2-integration`.
- Commit subject: `docs(analysis): set-390 Jaffa roster defects and ability proposals (NM-E07c)`.
- Test type: none (docs). Findings: NF-13, NF-14. Docs rows: Analysis: `registry/roster-defects-jaffa-set390.md`, `registry/assignment-proposals-jaffa-set390.md` (new).

**Goal.** Route every flagged line of `audit/jaffa-set390.md` (37 on `77856b5d4`) per C13a and write its proposals. OD-8 batch `OD-8a`, groups `Gc<n>`.

**Files.** New `docs/analysis/npc-combat-master/registry/roster-defects-jaffa-set390.md` and `docs/analysis/npc-combat-master/registry/assignment-proposals-jaffa-set390.md`, each under 450 lines. Layout: § Common layout.

**Steps.** § Common family steps, with audit files `jaffa-set390.md`.

**Test.** None (docs-only).

**Lane, in order.** § Common family lane, with audit files `jaffa-set390.md`.

**Acceptance.** § Common family acceptance.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-10 of § Common rules, with `<x>` = `c`.

### NM-E07d Humanoid ranged and Goa'uld defects and proposals

- `Host: windows`. Agent: packet-coder. Wave: E2. Status: Ready. Depends: e2-integration cut.
- Branch `npc-combat-master/e07d-humanoid-goauld-defects`, worktree `nm-e07d` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e07d-humanoid-goauld-defects nm-e07d`), integration branch `npc-combat-master/e2-integration`.
- Commit subject: `docs(analysis): humanoid and Goa'uld roster defects and ability proposals (NM-E07d)`.
- Test type: none (docs). Findings: NF-13, NF-14. Docs rows: Analysis: `registry/roster-defects-humanoid-goauld.md`, `registry/assignment-proposals-humanoid-goauld.md` (new).

**Goal.** Route every flagged line of `audit/humanoid-ranged.md` and `audit/goauld.md` (30 on `77856b5d4`) per C13a and write their proposals. That includes the block-guard placeholder at `humanoid-ranged.md:283` and the missing interaction set at `humanoid-ranged.md:391`. OD-8 batch `OD-8b`, groups `Gd<n>`.

**Files.** New `docs/analysis/npc-combat-master/registry/roster-defects-humanoid-goauld.md` and `docs/analysis/npc-combat-master/registry/assignment-proposals-humanoid-goauld.md`, each under 450 lines. Layout: § Common layout.

**Steps.** § Common family steps, with audit files `humanoid-ranged.md goauld.md`.

**Test.** None (docs-only).

**Lane, in order.** § Common family lane, with audit files `humanoid-ranged.md goauld.md`.

**Acceptance.** § Common family acceptance.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-10 of § Common rules, with `<x>` = `d`.

### NM-E07e Creature, mechanical, pet and dummy defects and proposals

- `Host: windows`. Agent: packet-coder. Wave: E2. Status: Ready. Depends: e2-integration cut.
- Branch `npc-combat-master/e07e-creatures-pets-defects`, worktree `nm-e07e` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e07e-creatures-pets-defects nm-e07e`), integration branch `npc-combat-master/e2-integration`.
- Commit subject: `docs(analysis): creature, mechanical and pet roster defects and ability proposals (NM-E07e)`.
- Test type: none (docs). Findings: NF-13, NF-14. Docs rows: Analysis: `registry/roster-defects-creatures-pets.md`, `registry/assignment-proposals-creatures-pets.md` (new).

**Goal.** Route every flagged line of `audit/creatures-mechanicals.md` and `audit/pets-dummies.md` (45 on `77856b5d4`) per C13a. Most are Known limitation rows (sound, animation, phase visuals); each becomes a defect row with its C15 and binding cells. Write their proposals plus the NC-15 candidates 400, 1557, 1562 and 1563. OD-8 batch `OD-8c`, groups `Ge<n>`.

**Files.** New `docs/analysis/npc-combat-master/registry/roster-defects-creatures-pets.md` and `docs/analysis/npc-combat-master/registry/assignment-proposals-creatures-pets.md`, each under 450 lines. Layout: § Common layout.

**Steps.** § Common family steps, with audit files `creatures-mechanicals.md pets-dummies.md`.

**Test.** None (docs-only).

**Lane, in order.** § Common family lane, with audit files `creatures-mechanicals.md pets-dummies.md`.

**Acceptance.** § Common family acceptance; candidates 400, 1557, 1562 and 1563 each have one proposal row.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-10 of § Common rules, with `<x>` = `e`.

### NM-E07f Roster defect and proposal register index

- `Host: windows`. Agent: packet-coder. Wave: E2. Status: BlockedDependency. Depends: NM-E07a..e merged into e2-integration.
- Branch `npc-combat-master/e07f-register-index`, worktree `nm-e07f` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e07f-register-index nm-e07f`), integration branch `npc-combat-master/e2-integration`.
- Commit subject: `docs(analysis): roster defect and ability proposal indexes with OD-8 batches (NM-E07f)`.
- Test type: none (docs; the four checks below gate it). Findings: NF-13, NF-14. Docs rows: Analysis: `registry/roster-defects.md`, `registry/assignment-proposals.md` (new).

**Goal.** Deliverable 17.9 (corrective backlog, roster part): one entry point per register, and the OD-8 batch table the orchestrator asks from. Prove that nothing flagged in any audit file is unrouted.

**Files.** New `docs/analysis/npc-combat-master/registry/roster-defects.md` and `docs/analysis/npc-combat-master/registry/assignment-proposals.md`, each under 200 lines. Exception to "never edit a family file" (ruling NM-E07 ruling 1, ledger note L2): in each of the eight `roster-defects-<family>.md` and `assignment-proposals-<family>.md` files, replace the Type-line sentence that names C13a as plain text with a link (target `../work-packets-e2.md#contract-c13a-defect-registers-amends-c13`), and change nothing else.

**Steps.**

1. Extract the scripts (rule 3) to `$env:TEMP\nm-e07f`.
2. `python -I $env:TEMP\nm-e07f\e07_index_facts.py C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e07f > $env:TEMP\nm-e07f\facts.md`. It must exit 0. If it exits 1, return `blocked` with the problem lines; never edit a family file (one named exception: step 4b).
3. `roster-defects.md`:
   - Title `# NPC combat master: roster defects (index)`, then a `Type: registry (analysis). Packet NM-E07f.` line.
   - One sentence that links the four `roster-defects-<family>.md` files and C13a (link target `../work-packets-e2.md#contract-c13a-defect-registers-amends-c13`).
   - `## Routes`: the first table of facts.md, verbatim. Its header has the `Category` and `Fix packet` cells `coverage_check.py` needs.
   - `## Known limitation rows owing the search`: the second table, verbatim. Add one sentence: these rows open their fix packet's gate spec with the C15 and alternative-binding searches (C13a).
4. `assignment-proposals.md`:
   - Title `# NPC combat master: ability assignment proposals (index)`, then the Type line.
   - One sentence that links the four `assignment-proposals-<family>.md` files and `placeholder-revalidation.md`.
   - `## Decisions`: the third table, verbatim.
   - `## OD-8 batches`: the fourth table, verbatim. Then the batch legend (OD-8a Jaffa and Unas; OD-8b humanoid ranged and Goa'uld; OD-8c creatures, mechanicals, pets, dummies and deployables).
   - Then two sentences copied from `owner-decisions.md` § OD-8 (link target `../owner-decisions.md#od-8-reconstructed-ability-assignments-nm-e07`): the question, and the recommendation. The owner answers approve or refuse once per group.
5. Family Type lines: apply the exception named under **Files**. The link sentence is `Contract: ` + a markdown link with the text `C13a` and `<target>` + ` (defect registers, amends C13).` for E07b, E07c and E07d; for E07e it is `amended by ` + the same link + ` (defect registers).` where `<target>` is the link target named under **Files**. Lane check 4 (the link check) then proves every link.
6. Run the checks under **Lane**, then commit.

**Test.** None (docs-only).

**Lane, in order.** No cargo.

1. `python -I $env:TEMP\nm-e07f\e07_citation_check.py C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e07f @(Get-ChildItem docs/analysis/npc-combat-master/audit -Name)` exits 0. This covers all 17 audit files.
2. `python -I tools/npc-roster/coverage_check.py --require-audits` exits 0 (no `defect-route` finding).
3. `python -I $env:TEMP\nm-e07f\e07_index_facts.py C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e07f` exits 0.
4. `python -I $env:TEMP\nm-e07f\e07_link_check.py @(Get-ChildItem docs/analysis/npc-combat-master/registry -Name -Include roster-defects*.md,assignment-proposals*.md,placeholder-revalidation.md | % { "docs/analysis/npc-combat-master/registry/$_" })` exits 0.
5. `git add` both files, then `git ls-files --eol` on each shows `w/crlf`.

**Acceptance.**

- All four checks exit 0.
- Both indexes reproduce the facts tables verbatim.
- Every OD-8 group appears once in the batch table.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-10 of § Common rules, with `<x>` = `f`.

## Common family packet parts (NM-E07b..e)

### Common layout

`roster-defects-<family>.md`:

1. `# NPC combat master: roster defects, <family title>`
2. A `Type: registry (analysis). Packet NM-E07<x>.` line naming the source audit files as links (`../audit/<file>`) and C13a (link target `../work-packets-e2.md#contract-c13a-defect-registers-amends-c13`), plus the sentence: "Evidence classes and status labels are copied from the cited audit lines; TEST ONLY / NOT TESTED LIVE."
3. `## Defects`: the C13a defect header and its rows, sorted by Family, then Tid.
4. `## Flagged lines that are not defects`: the C13a triage header and its rows, in audit line order.

`assignment-proposals-<family>.md`:

1. `# NPC combat master: ability assignment proposals, <family title>`
2. The Type line, plus `OD-8 batch OD-8<batch>.`
3. `## Proposals`: the C13a proposal header and its rows, sorted by Decision, then Tid. If there are no proposals, keep the header and write `None.` under the table.

### Common family steps

1. Extract the scripts (rule 3) to `$env:TEMP\nm-e07<x>`.
2. Get the flagged list: `python -I $env:TEMP\nm-e07<x>\e07_citation_check.py C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e07<x> <audit files>`. Before you write anything, every flagged line is listed as `uncited`.
3. Read each audit file once in full with the Read tool. Do not read other audit files.
4. For each flagged line, in order, apply C13a:
   - a defect: one defect row per template, category from the wording table, cells per the cell rules;
   - a proposal: one proposal row per template;
   - anything else: one triage row.
   A Known limitation line is always a defect row; it may also have a proposal row.
5. Add a proposal row for each NC-15 candidate the packet names, if no flagged line already gave it one. `Source` is then `placeholder-revalidation.md`.
6. Number the OD-8 groups (C13a) and fill `Decision`.
7. Write both files (§ Common layout), convert them to CRLF (rule 6), run the lane checks, fix your own rows until they pass, and commit.

### Common family lane (in order; no cargo)

1. `python -I $env:TEMP\nm-e07<x>\e07_citation_check.py C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e07<x> <audit files>` exits 0.
2. `python -I tools/npc-roster/coverage_check.py --require-audits` exits 0 (no `defect-route` finding).
3. `python -I $env:TEMP\nm-e07<x>\e07_link_check.py <both new files>` exits 0.
4. `git add` both files, then `git ls-files --eol` on each shows `w/crlf`.

### Common family acceptance

- All four lane checks exit 0. Each file has the exact C13a headers.
- Every Known limitation line is a defect row with both its C15 and binding cells filled.
- No template id has proposal rows in two files.

## Common rules

Rules 1-10, inlined in every E2 packet (they replace CLAUDE.md). `<x>` is the packet letter.

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e07<x>`. Use PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e07<x>;`. First step: `git merge --ff-only npc-combat-master/e2-integration`; if it is not a fast-forward, return `blocked`.
2. Edit only the files listed under **Files**. Documentation only: no code, no seed. Never edit `audit/*.md`, `registry/roster-owners*.md`, `registry/ability-evidence.md` or another packet's file. Do not run `tools/docs-gen/regen.py`. Never run `cargo` or the build lane; this packet compiles nothing.
3. Scripts: extract them once with `$d="$env:TEMP\nm-e07<x>"; New-Item -ItemType Directory -Force $d | Out-Null; python -I -c "import pathlib,re,sys; t=pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'); [pathlib.Path(sys.argv[2],m.group(1)).write_text(m.group(2),encoding='utf-8') for m in re.finditer(r'~~~python\n# file: (\S+)\n(.*?)~~~',t,re.S)]; print(sorted(p.name for p in pathlib.Path(sys.argv[2]).glob('*.py')))" docs/analysis/npc-combat-master/work-packets-e2-scripts.md $d`. It must print four names. Never edit or commit a script. If a script errors (a traceback, not a check failure), return `blocked` with its output.
4. Lookups: family `python -I -c "import sys; sys.path.insert(0,'tools/npc-roster'); import coverage_check as c; s=c.seed_templates('.'); [print(t, s[t]['body_set'].strip(chr(39)).split('.')[-1] + ' / set ' + s[t].get('ability_set_id','NULL').replace('NULL','none')) for t in map(int, sys.argv[1:])]" <tid>...`; placement `python -I -c "import sys; sys.path.insert(0,'tools/npc-roster'); import coverage_check as c; p,s=c._reference_ids('.'); [print(t, p.get(t) or s.get(t) or 'unplaced') for t in map(int, sys.argv[1:])]" <tid>...`.
5. No invented assets, names, abilities or sets: copy them from the audit line, the NC-15 table or the lookups. Never raise an audit's evidence class. Every claim carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: `TEST ONLY / NOT TESTED LIVE`.
6. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))` (absolute path). Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, this campaign's README, RESUME or work-packets files, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
7. File caps: each new file stays under 450 lines. Past that, split it as `<name>-2.md` along a Family boundary.
8. Relative links only; every link and anchor must resolve (`e07_link_check.py`). Walk `docs/agents/doc-update-map.md` and list the rows you touched in the report (Analysis only).
9. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e07<x>\.claude\reports\npc-combat-master\NM-E07<x>-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof (write "none: docs only"), Open items). Return exactly one line: `NM-E07<x> <done|blocked|failed> <commit-sha|-> <report-path>`.
