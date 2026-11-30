# NM-E10 ruling: roster coverage check, the 80 `not-npc-in-use` findings and template 421

> Type: ruling. Audience: the orchestrator and the packet-coder that applies it. Date: 2026-11-30. Packet: [NM-E10](../work-packets-e3.md#nm-e10-roster-coverage-check-tool). Input: the coder report `.claude/reports/npc-combat-master/NM-E10-coder.md` and the uncommitted `tools/npc-roster/coverage_check.py`, `test_coverage_check.py` and `.github/workflows/test.yml` in worktree `nm-e10`.

## Ruling: re-spec

The register is right. The spec is wrong in two places, and the tool follows the spec. NM-E09 is not reopened and the register takes no edit. The fix is a rule change, a parser fix and one new finding kind, applied by a packet-coder in the same worktree to the same three files. No owner decision is involved (none of OD-2/3/4/5/7/8).

## Evidence (CURRENT CIMMERIA IMPLEMENTATION, read from the seeds; TEST ONLY / NOT TESTED LIVE)

1. **The 80 findings are all world objects.** Every one of the 80 ids has `body_set` `GLB_Components.WorldObject_Small`, `_WallTerminal` or `_StandingTerminal_*`, `ability_set_id` NULL and `faction` NULL or 1 (class `being` or `spawnable`). Across the whole register, the 88 `not-npc` rows are 86 world-object bodies plus 26 `TestAvatar` and 28 `test avatar set - DO NOT USE` (`BS_HumanMale`, not placed anywhere). No world-object template carries an ability set or faction 10, and no world-object template has a disposition other than `not-npc`. The register's own rule ("`not-npc`: no combat body (terminals, crates, corpses, tent flaps, test-avatar placeholders)", `registry/roster-owners.md` § Dispositions) matches the seeds exactly.
2. **`spawnlist` places every kind of entity, not only NPCs.** `db/resources/Worlds/Tables/spawnlist.sql` has no class or kind column. The DHD, the crates and the terminals are placed by the same rows as the mobs. Contract kind 9 ("a `not-npc` id that appears as `template_id` in `spawnlist*.sql` ...") therefore flags every placed prop. NM-E09 step 3 uses a spawn only as a reason to look ("find templates ... that can still fight: any template with ... a spawn"), not as proof of a combat body. Kind 9 turned that hint into a rule. That is the spec defect.
3. **421 is in the seeds; the parser misses it.** `db/resources/Entities/Seed/entity_templates_tollana.sql` is one `INSERT INTO entity_templates (...) VALUES (420, ...), (421, ...);` statement with two tuples. Contract kind 1 says "the first integer after `VALUES (` of each statement", so the tool reads 569 ids. The seeds hold 570 templates in 569 statements, and the register holds the same 570 ids (no id only on one side). 421 (`Tollana - Food Duplication Unit`, `GLB_Components.WorldObject_Small`, placed by spawns 19002-19004) is a correct `not-npc` row. The coder's note that 421 is a `blueprints_components` id is wrong.
4. **The missing kind is real.** A register row whose id is not in the seeds produces no finding today. With the parser bug above, that silence is what kept 421 out of the report. The check needs the reverse of kind 1.
5. Reference seeds today: `spawnlist*.sql` 844 rows, `pet_summons.sql` 4, `deployables.sql` 1, all one tuple per statement. `spawn_sets*.sql` has no `template_id` column (its members are spawnlist rows by `set_name`), so the tool already skips it correctly.

## Amended contract (replaces kinds 1 and 9 and adds kind 10 for NM-E10; the orchestrator folds it into work-packets-e3.md at the next ledger pass)

- **Kind 1 `missing-template`**: a template id in `entity_templates*.sql` has no register row. A template id is the first value of **every** tuple of every `INSERT INTO entity_templates (...) VALUES (...), (...);` statement.
- **Kind 9 `not-npc-in-use`**: a `not-npc` register row whose id is (a) a `template_id` in `pet_summons.sql` or `deployables.sql`, or (b) a `template_id` in `spawnlist*.sql` or `spawn_sets*.sql` **and** its seed row is combat-capable. Combat-capable means: `body_set` does not start with `GLB_Components.WorldObject`, or `ability_set_id` is not NULL, or `faction` is 10. A placed world object with no ability set and no hostile faction is a prop, not an NPC.
- **Kind 10 `register-unknown-tid`** (new, checked last): a register row whose id is not a template id in the seeds. Detail: the register file name.
- The pure-function list grows by one: `seed_templates(root) -> dict[int, dict[str, str]]` (id to column name to raw SQL value). `seed_template_ids(root)` stays and returns its keys.

## Re-spec for the packet-coder (Sonnet)

Same worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e10`, same branch (`npc-combat-master/e10-coverage-check`; the deviation from the spec's `e10-roster-check` is accepted), same commit subject, same rules block as the NM-E10 spec. Edit only `tools/npc-roster/coverage_check.py` (cap raised to under 450 lines), `tools/npc-roster/test_coverage_check.py` (under 350) and keep the existing `.github/workflows/test.yml` step. Do not touch `registry/*`, the matrix or this note.

**Steps.**

1. `_split_values(text, start)` returns `(values, end)`, where `end` is the index just past the closing `)`. Add `_tuples(text, start)`, which yields every tuple of one VALUES list: parse a tuple, skip whitespace, and if the next character is `,`, skip whitespace, expect `(` and repeat. Otherwise stop. Anything other than `(` after a comma raises `InputError`.
2. Replace `_INSERT_TEMPLATE` with `_INSERT_ANY` (filtered on table `entity_templates`) plus `_tuples`. `seed_templates(root)` maps each tuple's first value (`template_id`) to `dict(zip(columns, values))`. `seed_template_ids` returns `set(seed_templates(root))`. A tuple shorter than its column list raises `InputError`.
3. `_reference_ids` also uses `_tuples`, so it reads every tuple. Split it into two sets: `placed` (spawnlist, spawn_sets) and `summoned` (pet_summons, deployables).
4. Add `_combat_capable(cols)`: True when `cols.get("body_set", "")` with the quotes stripped does not start with `GLB_Components.WorldObject`, or `cols.get("ability_set_id", "NULL").upper() != "NULL"`, or `cols.get("faction") == "10"`. A missing `body_set` column counts as combat-capable.
5. Kind 9: report a `not-npc` row when its tid is in `summoned`, or it is in `placed` and `_combat_capable(seed_templates[tid])`. Detail: `placed by spawnlist, combat-capable (<reason>)` or `summoned by <file>`.
6. Kind 10: after kind 9, report each register tid that is not in the seeds.
7. Update the module docstring's finding list (keep the first line unchanged; the tools catalog reads it).

**Tests.**

- `make_tree` writes `INSERT INTO entity_templates (template_id, body_set, ability_set_id, faction, name) VALUES (...)`, with a new keyword `bodies: dict[int, tuple[str, str, str]]` (body_set, ability_set_id, faction). The default for an unlisted tid is `('BS_HumanMale.BS_HumanMale', 'NULL', '10')`. Existing tests keep passing unchanged.
- `test_not_npc_world_object_placed_is_clean`: tid 13, body `'GLB_Components.WorldObject_Small'`, set NULL, faction 1, register `not-npc`, one spawnlist row. Expect no findings.
- `test_not_npc_in_use_is_reported` (existing): keep it, with the default human body. Expect `not-npc-in-use`.
- `test_not_npc_world_object_with_ability_set_is_reported`: a world-object body with `ability_set_id` 4, placed. Expect `not-npc-in-use`.
- `test_not_npc_summoned_is_reported`: a world-object `not-npc` tid in a `pet_summons.sql` fixture row. Expect `not-npc-in-use`.
- `test_multi_row_insert_reads_every_tuple`: one INSERT with tuples 420 and 421, register only 420. Expect `missing-template 421`.
- `test_register_unknown_tid_is_reported`: seeds 151, register 151 and 999. Expect `register-unknown-tid 999`, exit 1.
- `test_repo_register_is_complete` (existing, unchanged): no findings on the real tree.

**Lane, in order.** `python -m unittest discover -s tools/npc-roster -p "test_*.py"` (all OK); `python -I tools/npc-roster/coverage_check.py` (exit 0, no output lines); `python -I tools/npc-roster/coverage_check.py --json` (prints `[]`). No cargo.

**Revert proofs (name each failing test in the report).**

1. As specified: disable the duplicate check, and `test_duplicate_owner_is_reported` fails.
2. Make `_combat_capable` return True always. `test_not_npc_world_object_placed_is_clean` and `test_repo_register_is_complete` fail, and the real tree is back to 80 findings.
3. Make `_tuples` stop after the first tuple. `test_multi_row_insert_reads_every_tuple` fails, and the real tree reports `register-unknown-tid 421`.

Restore each change and confirm it is byte-identical before the commit.

**Acceptance (replaces E10-2, adds E10-5..E10-7).**

- E10-2: the real tree at the end of wave E0 gives exit 0 (570 seed templates, 570 register rows).
- E10-5: a placed world-object `not-npc` gives no finding. A placed combat-capable or summoned `not-npc` gives `not-npc-in-use <tid>`.
- E10-6: a two-tuple INSERT gives both ids as seed templates.
- E10-7: a register id absent from the seeds gives `register-unknown-tid <tid>` and exit 1.

## Knock-on

- NM-E18 (wave E0b) edits the same two files: it starts from this version, and its "real register exits 0" check inherits kinds 9 and 10 as amended here.
- The spec's "569 rows at campaign start" (NM-E09 step 1) counts statements; the template count is 570. No action for E09.
- The check proves that each template has an owner and a disposition, not that the disposition is right (NM-E17 E17-2). A world object that the original game used as a combatant would need evidence in an audit, not a check rule.

## Ruling 2 (review pass 1, decision D1): widen, narrowed to the files CI reads

> Date: 2026-11-30. Input: `.claude/reports/npc-combat-master/NM-E10-review-1.md` (verdict `decision`) and `.github/workflows/test.yml` at head 0c41fa95b. Evidence class: CURRENT CIMMERIA IMPLEMENTATION (workflow and checker read from the tree); TEST ONLY / NOT TESTED LIVE.

**Decision: widen this packet** with one path-filter exclusion. Not a follow-up packet and not a BlockedDecision: the change is a shared-CI edit of the same shape as two existing exceptions (`tools/token-profile/`, the weapon-requirement audit doc), and without it the packet's goal (no template drops out between seeds, register and matrix) does not hold for the edits most likely to break it.

**Why narrower than the review proposed.** CI runs the unit suite, and `test_repo_register_is_complete` calls `check(root, require_audits=False)`. With that flag off the checker reads only the seeds, `registry/roster-owners*.md`, `registry/roster-defects*.md` and `completion-matrix-*.md` in the campaign root (`coverage_check.py` lines 205, 221, 242). The `audit/` files are read only under `--require-audits`, which CI never passes. So the exclusion covers `registry/` and `completion-matrix-` only. Worknotes, `RESUME.md`, `README.md`, `work-packets*.md`, `audit/`, `evidence/` and `re/` stay docs-only.

**Why it cannot slow other docs-only PRs or break the merge queue.**

- The new condition is `! echo "$files" | grep -Eq '<pattern>'`. For a file list with no match it is true, so the `&&` chain gives `code=false` exactly as today. Only a PR or merge group that touches the register or a matrix changes outcome.
- No job is added, renamed or re-gated. `changes`, `fmt`, `clippy`, `contracts`, `build-and-test` and `gate` keep their names, `needs` and `if`. The ruleset's required check is `ci gate` (`pre-pr-checks.md` line 16), and `gate` already accepts `success` or `skipped` from every job, so a run that now executes the jobs passes `ci gate` the same way a code PR does.
- `test_workflow_policy.py` pins `contracts.if == build-and-test.if`. A separate cheaper `roster` output that ran only `contracts` would break that guard, so the one-line filter is the only option that keeps the policy suite unchanged.
- The cap logic (3000 files on a PR, 300 in a merge group) and the "any doubt runs everything" fallback are untouched.

**Cost, stated correctly** (the review understated it). `code=true` turns on every Rust job, not only `contracts`. A docs-only PR that edits the register or a matrix runs `fmt` and `clippy` on each push, and `contracts` plus `build-and-test` with the `full-ci` label. In the merge group it runs the full pipeline (the enforcement point: the roster check runs there on the merged tree). This matches the `tools/token-profile/` precedent. It is rare: register and matrix edits ship mostly inside wave integration PRs that already carry code, so they pay nothing extra.

**N1-N4 are applicable within the packet.**

- N1, N2: same two files, caps hold (`coverage_check.py` 405 of 450, the test file 183 + about 6 of 350).
- N3: doc-update-map line 20 requires a README for a new `tools/` subdirectory. A new file of about 20 lines, no generated block. `tools/README.md` stays untouched (its `gen:tools-catalog` block is regenerated on `main`).
- N4: doc-update-map line 22 (CI gating) names `pre-pr-checks.md` and the CI section of `TESTING.md`. Both edits replace text inside an existing line, so the line counts (`TESTING.md` 495, `pre-pr-checks.md` 189) do not change. The widening adds the same row's `build-system.md` (296 lines, edit in place). `tools/ci-runners/README.md` (job routing) and the `ship-pr` and `campaign-packet` skills do not describe the docs-only exceptions, so they take no edit.
- `.github/workflows/test.yml` grows from 671 to 673 lines. It is already over the 500 soft cap (not caused by this packet) and stays under the 700 hard cap, so no split.

## Fix list for the packet-coder (one pass, same worktree and branch, new commit)

Worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e10`, branch `npc-combat-master/e10-coverage-check`. Shell: PowerShell 7 only, and every command runs as `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e10; <cmd>` in the foreground. No cargo. Edit only the files below. Do not touch `tools/README.md`, `registry/*`, any matrix or this note. Line endings: `docs/**/*.md` and `TESTING.md` are CRLF in the working tree. Edit them in place with the Edit tool and keep CRLF. `.github/workflows/test.yml` is `eol=lf`. The new README is LF in the index, like every tracked file. Commit subject `NM-E10 review fixes: faction-10 test, help text, README, CI docs and roster path filter`, with the `Co-Authored-By` and `Claude-Session` trailers.

1. **N1** `tools/npc-roster/test_coverage_check.py`: after `test_not_npc_world_object_with_ability_set_is_reported`, add `test_not_npc_world_object_hostile_faction_is_reported` exactly as review note N1 gives it (body `("'GLB_Components.WorldObject_Small'", "NULL", "10")`, tid 13, `NOT_NPC`, one spawn, expect `[("not-npc-in-use", 13)]`). Revert proof: change `if cols.get("faction") == "10":` in `coverage_check.py` to `if False:`, and only this test fails. Restore it and confirm the file hash matches the hash taken before the change.
2. **N2** `tools/npc-roster/coverage_check.py`: change the `--require-audits` help from `"also check audit headings and defect routes"` to `"also check audit headings"`.
3. **N3** create `tools/npc-roster/README.md` as review note N3 specifies (title `# NPC roster tools`, one paragraph, a two-row table with `coverage_check.py` and `test_coverage_check.py`). Add one sentence: "CI runs the tests in the `contracts` job; a PR that edits `registry/` or a `completion-matrix-*.md` under `docs/analysis/npc-combat-master/` counts as code, so the check runs on it." Use relative links only. `git add` it.
4. **N4** `TESTING.md` line 463: replace `the build-lane, docs-gen, token-profile and CI runner/workflow Python suites` with `the build-lane, docs-gen, token-profile, npc-roster and CI runner/workflow Python suites`. In `docs/agents/pre-pr-checks.md` line 52, replace `Python suites for build-lane, docs-gen, token-profile and CI runner/workflow policy` with `Python suites for build-lane, docs-gen, token-profile, npc-roster and CI runner/workflow policy`.
5. **D1 filter** `.github/workflows/test.yml`, in the `changes` job `filter` step. Replace the line
   `              && ! echo "$files" | grep -q '^tools/token-profile/'; then`
   with the two lines
   `              && ! echo "$files" | grep -q '^tools/token-profile/' \`
   `              && ! echo "$files" | grep -Eq '^docs/analysis/npc-combat-master/(registry/|completion-matrix-)'; then`
   Use `-Eq`, not `-q`: basic grep treats `(` and `|` as literals.
6. **D1 comment** `.github/workflows/test.yml`. Replace the line `  # and so does tools/token-profile/, whose contract tests read its Markdown.` with the two lines `  # and so does tools/token-profile/, whose contract tests read its Markdown, and` and `  # the NPC roster register and completion matrices, which tools/npc-roster reads.`
7. **D1 docs** (doc-update-map line 22, each an in-place edit of one line):
   - `TESTING.md` line 461: after `` `docs/protocol/` always runs because tests read the dispatch tables`` insert `` , and so do the NPC roster register and completion matrices under `docs/analysis/npc-combat-master/` (`tools/npc-roster` reads them)``. Keep the full stop that follows.
   - `docs/agents/pre-pr-checks.md` line 16: after `` `docs/protocol/` always runs`` insert `` , and so do the NPC roster register and completion matrices under `docs/analysis/npc-combat-master/` ``.
   - `docs/architecture/build-system.md` line 157: append the sentence `` The NPC roster register and completion matrices under `docs/analysis/npc-combat-master/` count as code too, because `tools/npc-roster` reads them. ``
8. **Policy guard** `tools/ci-runners/test_workflow_policy.py` line 28: change `["build-lane", "docs-gen", "token-profile", "ci-runners"]` to `["build-lane", "docs-gen", "token-profile", "npc-roster", "ci-runners"]`. Revert proof: delete the `npc-roster coverage check tests` step from `test.yml`, and `test_contracts_run_in_parallel_and_remain_gating` fails. Restore the step and confirm the hash.

**Lane, in order** (all must pass):

1. `python -m unittest discover -s tools/npc-roster -p "test_*.py"` gives 19 tests OK.
2. `python -I tools/npc-roster/coverage_check.py` exits 0 with no output, and `--json` prints `[]`.
3. `python -I tools/npc-roster/coverage_check.py --help` shows the new help text.
4. `python -m unittest discover -s tools/ci-runners -p "test_*.py"` passes (needs PyYAML 6.0.3).
5. Pattern check: `python -c "import re;p=re.compile(r'^docs/analysis/npc-combat-master/(registry/|completion-matrix-)');print([bool(p.search(s)) for s in ['docs/analysis/npc-combat-master/registry/roster-owners.md','docs/analysis/npc-combat-master/completion-matrix-world.md','docs/analysis/npc-combat-master/worknotes/NM-E10.md','docs/analysis/npc-combat-master/completion-matrix.md','docs/guides/unified-uat.md']])"` prints `[True, True, False, False, False]`.
6. `python tools/docs-gen/regen.py --check --skip-crate-graph` shows no new stale block apart from `gen:tools-catalog`, which is expected and not committed.
7. `git diff --stat HEAD~1` shows `TESTING.md` 2, `pre-pr-checks.md` 2, `build-system.md` 1 and `test.yml` about 4 changed lines, and no CRLF-to-LF churn.

**Report**: name the failing test of each revert proof and the restored hashes. State that the filter change is verified only by the pattern check and was not exercised in a real CI run (TEST ONLY / NOT TESTED LIVE). The first PR or merge group that touches the register confirms it.