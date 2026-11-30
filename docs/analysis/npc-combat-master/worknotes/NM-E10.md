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
