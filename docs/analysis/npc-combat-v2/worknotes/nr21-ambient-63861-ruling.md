# Ruling: ambient template 63861 in NR-21

Option **(a)**: drop 63861 from NR-21. Template 63861 goes back to `ability_set_id` NULL, and the Omega ambient guard stays as it is. This is not an owner decision.

## Context

- Failing test: `live_db_omega_ambient_templates_are_inert`, in `crates/cell-world/src/cell/spawner_tests/union_omega/ambient.rs:36` (crate `cimmeria-cell-world`, not cell-combat). It fails at line 80 with "template 63861 sets ability_set_id".
- Branch `npc-combat-v1-1/integration-nx-nr`, head `497f05ccd`.

## Evidence

1. **The guard is deliberate.** UO-14 (commit `b4bf29b18`, #1911) added it to keep the Omega ambient population inert. Its spec, `docs/analysis/union-zone-planning/omega-packets/UO-14.md:141`, requires every id column on 63860 and 63861 to be `None`, `ability_set_id` included. The seed block header at `entity_templates_union_omega.sql:129-131` says the same: "Inert: interaction_type 0, no sets, no loot." D-UO12 labels the block CIMMERIA_AUTHORING, and the block can be dropped.
2. **63861 is only ambient.** All of its spawns are UO-14 ambient rows in `spawnlist_union_omega.sql`: 63892-63894 (`jaffa_market`) and 63895-63897 (`arena`) in world 18, plus 63902-63903 (`bridge_e/w`) in world 80. No Debug Area, Z14 roster or lineup spawn uses 63861. Spawn id 63861 (`UnionOmega_JaffaArmorT3`, template 63837) is a different thing and is not affected.
3. **V2's own scope excludes it.** 63861 is faction 1, the friendly faction, like 63860 Airman. `README.md` § Batches says: "Friendly, interactive, vendor and trainer NPCs are out of scope. They keep holding fire". `backlog-humans.md:141` tags 63860 `out of scope` for the same reason, `batch-spec.md` S8 notes that 63861 is faction 1, and `npc-combat-reference/placeholder-inventory.md:545` records 63861 as "holds fire". NR-01 put it in B2 only because of its staff component (`backlog-jaffa.md:19`). That was a slip in the slicing.
4. **No evidence says the ambient Jaffa were meant to fight.** Option (c) has nothing to stand on, so the guard stays.
5. **Option (b) is not needed.** Template 34 (SGC Jaffa, faction 10) already carries set 4 into the fight test, and nothing in Debug Area needs a friendly staff Jaffa. A clone would take a new C2 id and a new pen for no gain.

## Changes (one packet-coder fix pass on the integration branch)

### Seed

`db/resources/Entities/Seed/entity_templates_union_omega.sql`, in the `[UO-14]` block:

- Delete the NR-21 C5 comment line above the 63861 INSERT: `-- STRONGLY INFERRED (NR-21): WP-Jaffa staff -> set 4 (584 + 710), weapon-map.md`.
- On the 63861 INSERT, change `ability_set_id` (the value after the fourth `NULL` that follows `'mob'`) from `4` back to `NULL`. Leave the rest of the row untouched.
- Check: `git diff origin/main -- db/resources/Entities/Seed/entity_templates_union_omega.sql` prints nothing. NR-21 made the only branch change to this file.

### Tests

`crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/jaffa.rs`:

- Delete `(63861, 4),` from `jaffa_templates_carry_their_set`.
- Module doc, lines 1-2: drop "Free Jaffa Warrior (63861)". Add one line: "63861 Free Jaffa Warrior is Omega ambient (faction 1, UO-14) and stays inert; `live_db_omega_ambient_templates_are_inert` guards it."
- Test doc, lines 9-10: "eleven" becomes "ten" (twice).
- `crates/cell-world/src/cell/spawner_tests/union_omega/ambient.rs` stays as it is. That test is the regression guard: it fails if set 4 comes back on 63861.

### Docs (CRLF, R6)

All paths are under `docs/analysis/npc-combat-v2/`:

- `README.md:51` (B2 row): "34, 35, 1406, 63861 and 7 lineup rows" becomes "34, 35, 1406 and 7 lineup rows".
- `batch-spec.md:75`: drop "; uo: 63861:136".
- `work-packets-batches.md`, NR-21: delete the `entity_templates_union_omega.sql | 63861 (136)` table row (line 258). In test 1 (line 262), "the eleven pairs" becomes "the ten pairs".
- `evidence-registry.md`:
  - Row `:48`: keep the raw-parse list of 11 staff templates, because it is a fact. Change "NULL-set before NR-21 (set 4 since ...)" to say that set 4 is on ten of them since NR-21, and that 63861 stays NULL as Omega ambient (UO-14, this ruling).
  - Row `:58`: "the four world rows ... (34, 35, 1406, 63861)" becomes "the three world rows (34, 35, 1406)". Drop `entity_templates_union_omega.sql:137` from its sources.
  - Row `:61`: "11 rows, all set 4: 34, 35, 1406, 63861, ..." becomes "10 rows ..." without 63861. Replace the old pass counts with the counts from this re-run.
- `backlog-jaffa.md:19`: Batch `B2` becomes `out of scope`. The reason becomes "friendly (faction 1), Omega ambient, inert (UO-14)".
- Leave `backlog.md:63` unchanged. It indexes weapon components, and 63861 still carries the staff.
- Touch nothing under `docs/analysis/union-zone-planning/` or `docs/analysis/npc-combat-reference/` (R9).

## Lane (R2, foreground, from the worktree)

1. `pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-cell`
2. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`
3. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell roster`
4. Reload the worktree test database from the seeds, then run `pwsh tools/build-lane/live-db-test.ps1 live_db_omega_ambient_templates_are_inert` (it must pass) and `pwsh tools/build-lane/live-db-test.ps1 roster` (all must pass).

Revert proof: set 63861's `ability_set_id` back to 4 and `live_db_omega_ambient_templates_are_inert` fails at "sets ability_set_id". The test is unchanged, so the proof stands as written.

## Commit

`fix(seeds): keep Omega ambient Free Jaffa inert (NR-21 ruling)`. Stage by explicit paths: the seed file, `jaffa.rs` and the five docs above.
