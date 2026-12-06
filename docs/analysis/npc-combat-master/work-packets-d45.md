# NPC combat master: ScavDog speed packets (NM-D45a, b)

> Type: reference (work packets). Audience: packet-coder and the orchestrator. Last updated 2026-12-06. DOCS ONLY / NOT TESTED IN GAME. Companions: [work-packets-o03.md](work-packets-o03.md) (the rules R1-R12 every packet carries, [section 5.1](work-packets-o03.md#51-rules-every-packet-carries-r1-r12), and the shared branch and merge plan), [README.md](README.md) (decisions D-NM58, D-NM65), [npc/scavdog-76.md](npc/scavdog-76.md), [re/movement-rotation-integration.md](re/movement-rotation-integration.md).

Cut 2026-12-06 from OWNER DECISION D-NM58 (change the server speed toward the clip). The contract: `move_speed` 0.8125 (D-NM65), RECONSTRUCTED / TEST ONLY. Branch `npc-combat-master/d45-packet`, worktree `nm-d45`, after NM-B12 merges.

### NM-D45a ScavDog speed: seed, pin and measurement

- `Host: windows`. Agent: packet-coder. Wave: D45. Branch `npc-combat-master/d45-packet`, worktree `nm-d45`, DB `sgw_nm_d45`. Depends: NM-B12 merged (its spacing changes are in the measurement). Commit subject: `feat(npc): ScavDog runs at 8.125 m/s toward its run clip (NM-D45a)`. Test type: live-DB pin plus a live-DB investigation (TEST ONLY). Report `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d45\.claude\reports\npc-combat-master\NM-D45a-coder.md`.
- Rules: R1-R7, R9, R10, R12 (§ 5.1).
- Contract: OWNER DECISION D-NM58 (2026-12-06): change the server speed toward the clip, per template, from a seed. D-NM65: `move_speed` 0.8125 (world units per 100 ms tick; 8.125 m/s; 812.5 UU/s). RECONSTRUCTED / TEST ONLY.

**Files.**
- `db/resources/Entities/Seed/entity_templates.sql` L170 (`VALUES (76, ...`):
  - The row ends `..., true, NULL, NULL);`, and the last value is `move_speed` (column 33 of that row's list). Change that last `NULL` to `0.8125`. Change nothing else.
  - Add a comment line above L170: `-- ScavDog move_speed 0.8125 = 8.125 m/s: worlds.sql run_speed and the Jaffa sRunF clip; run clip 975 UU/s, ratio 1.20 (D-NM58/D-NM65, RECONSTRUCTED)`. If the file has no comment lines between rows, put the note in the D45b docs only.
- Pin test: add `live_db_scavdog_move_speed_is_0_8125` to `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/scavdog.rs` (181 lines; ≤ 210 after). It runs `SELECT move_speed FROM resources.entity_templates WHERE template_id = 76`, asserts `Some(0.8125)` within 1e-6, and its doc comment cites D-NM58 and D-NM65.
- Investigation test: new `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/scavdog_speed_investigation.rs`, at most 250 lines. Register it in `roster/mod.rs`. Base it on `convergence_investigation.rs` and copy the helpers it needs (`pit`, `place`, `pos`, `gap`). Do not edit that file. Header: `//! NM-D45a (TEST ONLY / NOT TESTED LIVE)`. Tests:
  - `live_db_investigation_scavdog_chase_from_10_and_20_m`: a still player. Record the AI tick of the first attack and the final distance. Assert the final distance ≤ the effective reach 4.07 m (`body_radius.rs:30`, `(76, 4.07, 0.46)`) and ≥ the chase stop floor.
  - `live_db_investigation_scavdog_kite_at_6_and_8_125`: the player moves straight away each movement tick at 6.0 m/s, then at 8.125 m/s, for 10 s. Record the gap each second. Assert that at 8.125 the gap after 10 s is ≥ the starting gap − 1.0 m, and record the 6.0 row without asserting reach: measured, the dog holds about 7 m and the gap opens to 23.88 m by second 10 (cause not established, UNRESOLVED; V05-3 records pursuit appearance and tap rows and does not inspect the chase state, so it does not settle the cause; a chase-state inspection of the dog's route, re-plan cadence and leash state each tick would settle it).
  - `live_db_investigation_scavdog_leash_return_steps_below_route_end`: a single-step length of 0.8125 m < `ROUTE_END_REACHED` 1.0 (read the constant from `chase/policy.rs` if it is `pub`, else assert on observed overshoot ≤ 1.0 m at arrival).

  Print each row with `eprintln!`. Write them to `docs/analysis/npc-combat-master/worknotes/nm-d45-speed.md` (CRLF, R8) as a table with the before (0.6, from a run with the seed edit reverted) and after (0.8125) columns. The before run is the revert proof run.

**Lane.**
- R3 on `cimmeria-cell` (fmt, clippy).
- `pwsh tools/build-lane/live-db-test.ps1 scavdog_move_speed`
- `pwsh tools/build-lane/live-db-test.ps1 scavdog_speed_investigation`
- `pwsh tools/build-lane/live-db-test.ps1 -E 'package(cimmeria-cell)'`
- `pwsh tools/build-lane/live-db-test.ps1 -E 'package(cimmeria-cell-catalog)'`
- `python -m unittest discover -s tools/npc-roster -p "test_*.py"`

**Revert proof.** Set the row back to `NULL` (the 0.6 default). `live_db_scavdog_move_speed_is_0_8125` must fail, and the investigation's 6.0 m/s kite row changes from "gap holds at 16.00" (0.6 dog) to "dog closes to about 7 m, then the gap opens to 23.88 m" (0.8125 dog, measured). Record both in the worknote.

**Stop conditions.**
- Any existing live-DB test fails on ScavDog timing (`corrective/`, `roster/` spacing or convergence). Report `blocked` with the test and numbers. Do not retune it.
- A spawn row for template 76 sets its own speed (grep `db/resources` for a spawn-level `move_speed` on 76). Report it.
- The kite assertion at 8.125 fails because the dog overtakes a player at equal speed. Report it as a finding; it means the chase cuts corners. Do not loosen the assertion.

**Acceptance.** Template 76 moves at 0.8125, and the pin and investigations are green. The worknote has the before and after table.

### NM-D45b ScavDog speed docs

- `Host: windows`. Agent: packet-coder. Wave: D45. After D45a, same worktree. Commit subject: `docs(npc): ScavDog speed change and its measured impact (NM-D45b)`. Test type: none (docs) plus the roster unittest. Report `...\nm-d45\.claude\reports\npc-combat-master\NM-D45b-coder.md`.
- Rules: R1, R8, R9, R10, R12.

**Edits (CRLF).**
- `docs/analysis/npc-combat-master/npc/scavdog-76.md` (200 lines):
  - Lines 120, 130 and 153 (the speed and foot-sliding statements): say 0.8125 / 8.125 m/s, ratio 1.20, D-NM58/D-NM65, RECONSTRUCTED / TEST ONLY.
  - Add a subsection "Speed change measured (NM-D45a)" with the worknote table and the UNRESOLVED caveat: the client is told `runSpeed` 6.0 and the seed says 8.125; V05-3 settles it.
- `docs/analysis/npc-combat-master/design/scavdog-remaining-work.md`: W02 (L20) and L97 become "done by NM-D45 (D-NM58); lab check V05-3 pending".
- `docs/analysis/npc-combat-master/registry/npc-completion.md`: the ScavDog row's locomotion cell. Run `python -m unittest discover -s tools/npc-roster -p "test_*.py"` and `python -I tools/npc-roster/coverage_check.py --completion`.
- `docs/analysis/npc-combat-master/re/movement-rotation-integration.md` § 6.4: append one line, "Owner chose the speed change (D-NM58, 2026-12-06); NM-D45 set 0.8125 (D-NM65)." Leave § 4's table unchanged; it is evidence.
- Do not touch `docs/gameplay/npc-ai.md` unless it states the ScavDog speed. If it does, edit with net 0.

**Acceptance.** No doc still states the ScavDog runs at 6.0 m/s as current, and the roster checks are green.
