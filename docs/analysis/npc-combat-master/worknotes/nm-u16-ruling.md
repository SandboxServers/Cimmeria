# NM-U16 architect ruling (after review pass 3, verdict fix)

ARCHITECT RULING (NM-U16-R1), 2026-12-07. Branch `npc-combat-master/a7-u16`, head `f77a8633e`. Inputs: `u16-coder.md`, `u16-review-1..3.md`, `u16-fix-1..2.md` and `work-packets-ad7.md` § 4.10.

## Ruling: accept, with one doc-only fix pass and a follow-up packet

The harness and the worknote meet § 4.10 for (a), (b) and the profile table. Both pass-3 notes are mechanical edits to the worknote and change no code, so the packet does not go back to design. What is still open is spec (c), the attack-facing turn while chasing: (c) as built is a turn inside reach with no chase. That gap goes to a new packet, NM-U16a, and does not block U16.

Why not re-spec or re-slice: no pass found a defect in the harness. Passes 2 and 3 corrected how the worknote reads the rows. The chase turn needs the live-DB pit mesh and a different fixture, and `turn_rows.rs` has room for about 15 more lines (235 of 250), so the chase belongs in its own slice.

## Apply now (fix pass 4, packet-coder, worknote only)

Only `docs/analysis/npc-combat-master/worknotes/nm-u16-rotation.md` changes. There is no code change, so cargo does not rerun and the Checks block stays as it is.

1. **Pass-3 N1, as written.** Line 22 becomes two lines: a bare fence line, then `U16 walking id=1380 n=09 t=0.9 yaw=+0.0000 d=+0.0000 step=0.600 hold=0 w=+0.000 launch=0`. Line 34 becomes a bare fence line. **Corrected verify:** the review's "6 lines" was a miscount. The file must have exactly 4 lines that start with three backticks, at lines 22, 35, 38 and 47 (open, close, open, close), and none followed by `n`. It must have 108 CR and 108 LF, with no lone LF.
2. **Pass-3 N2 (a) and (c), as written.** Replace "corner snapped at tick 10" and the "cause is not established" sentence on line 16, and add " (rows 21-27 not pasted)". Keep the INFERRED label from the note. The reading follows from the source (`npc_movement.rs:212-281`: the snap branch calls `turn_toward`; `turn_rate.rs:109-127`: `pre_turn_hold` removes the `FacingGoal` and sets `PreTurnHold`) but is not instrumented.
3. **Pass-3 N2 (b), amended.** Use the review's text, but change the last sentence "To confirm, NM-U17 can print `z` before tick 11." to "To confirm, NM-U16a prints `z` on the (b) rows." The confirmation belongs to the measurement packet; NM-U17 is the implementation.
4. **Verify (both).** Grep `corner snapped at tick 10` returns nothing. Grep `NM-U17 can print` returns nothing. The (b) table cell, the open item and the pasted rows 10 to 12 agree: row 10 `step=0.600` yaw 0, row 11 `step=0.000` `d=+0.1917` `hold=0`, row 12 `hold=1`.

The report goes to `u16-fix-3.md`. Commit subject `NM-U16 review fixes, pass 3`. After that, one **verify-only** packet-reviewer pass checks items 1 to 4 and nothing else. A new finding from that pass goes to NM-U16a or to the wave review, not to a fifth fix pass. Then U16 ships alone (one PR) under its § 4.10 commit subject.

## Keep, drop or defer

- **East-leg stall (b0): keep it RESOLVED.** Do not relabel it UNRESOLVED. The pasted b0 rows show `step=0.600` on every tick from 7 to 12, and `Trace::row` prints the movement of that tick (`turn_rows.rs:140`, `self.pos = p` after each row). The "stall" was a misreading of the old `pos` column, and pass 2 corrected it with the evidence beside it. Calling it UNRESOLVED now would contradict those rows.
- **Tick-11 hold flag:** INFERRED after this pass (item 2). NM-U16a confirms it.
- **True chase turn:** stays UNRESOLVED in the worknote's Open items. Its line changes from "For NM-U17 to add." to "For NM-U16a." This edit is part of item 3.
- **Dropped (nits, no history rewrite):** the commit trailers that name Haiku 5.5, and the helpers copied from `turn_body_matrix.rs` (accepted in pass 1).
- **Not re-run by any reviewer:** the printed rows are the coder's lane output. This is recorded, not fixed.

## Follow-up packet NM-U16a: chase-turn rows and the tick-11 confirmation

- **Host:** windows. **Agent:** packet-coder. **Gate:** NM-U16 merged. It ships alone, one PR. **Status:** Ready once U16 merges. NM-U17 adds "NM-U16a merged" to its gate; U17 is already blocked on D-NM91, so this costs no time. **Size:** about 40k working tokens. **Worktree:** `nm-u16a`. **Commit:** `test(npc): NPC chase-turn rows (NM-U16a)`.
- **Files (only these):**
  1. New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/turn_rows_chase.rs`, at most 250 lines.
  2. `roster/mod.rs`: add one line, `mod turn_rows_chase;`, between `mod straegis;` and `mod twilla;`.
  3. `roster/spacing_investigation.rs`: prefix `fn dist`, `async fn pit` and `fn place` (lines 47, 56, 76) with `pub(super)`, with no other change. Do **not** reuse `ai_step`: it calls `finish_aim`, which completes the turn the aim gate held, and that would corrupt the per-tick yaw.
  4. `corrective/turn_rows.rs`: add ` z={:.4}` to the end of the row format at line 142, with `p[2]` as its argument. The file stays at or below 250 lines.
  5. `worknotes/nm-u16-rotation.md`: append a section "(d) attack-facing turn while chasing (NM-U16a)" of at most 60 lines. Also re-paste the (b) rows for ticks 9 to 12 and 21 to 27 with the `z` column.
- **Harness:** `live_db_turn_rows_chase`, which starts `let pool = require_db_or_skip!();`. For each template in [1380, 76, 79, 81] and each distance in [15.0, 25.0]:
  - Set up with `pit(&pool)`, then `place(&mut mgr, &templates[&id], d)`, then `direction.y += PI` (the NPC faces away), as in `live_db_investigation_spacing_chase_from_facing_away`.
  - Run 60 ticks of 100 ms. On ticks 1, 11, 21 and so on, run one AI pass that is a copy of `turn_rows.rs::ai_pass`, but with NPC `340_540`; a launch is an `ON_SEQUENCE` message from the NPC. On every tick, run `npc_movement_tick`, then `facing_tick`.
  - Print one row per tick: `U16d <id> d=<start m> n= t= yaw= d= step= hold= w= launch= dist=`. Copy the Trace struct from `turn_rows.rs`, adding `dist` (NPC to PLAYER, from `dist`).
  - Assert harness facts only: the NPC spawned, and for 76 at 15 m some row has `step > 0` (the ScavDog chases).
  - Doc comment: "Investigation (NM-U16a): TEST ONLY; reverting the harness removes the rows; no runtime revert changes it."
- **Worknote (d):** for each body and distance, record whether it chased, the first tick with `step > 0`, the hold ticks, the tick the yaw lands on the chase heading, and the launch tick, with the NM-T01 filter `w`. A body that never moves is recorded "no chase at <d> m (inside reach, or a rooted body)" as CURRENT CIMMERIA IMPLEMENTATION, observed. Do not guess the reason. For (b), if `z` is below 6.0 by less than 0.0005 at tick 10 and equals 6.0 at tick 11, change the tick-11 item from INFERRED to observed; otherwise leave it UNRESOLVED with the rows beside it. Move the chase item in Open items to RESOLVED or keep it UNRESOLVED, according to the rows.
- **Rules (inline):**
  - PowerShell 7 only, and every call begins `Set-Location <worktree>;`.
  - Never run cargo directly.
  - Lane: `pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-cell`, then `... cargo clippy -p cimmeria-cell --all-targets -- -D warnings`, then `... cargo nextest run -p cimmeria-cell turn_rows`, then `pwsh tools/build-lane/live-db-test.ps1 live_db_turn_rows_chase`, then `... cargo nextest run -p cimmeria-test-support sentinel_lint` and `... cargo nextest run -p cimmeria-server target_scan`.
  - The live-DB run must print the `U16d` rows. A skip, meaning no rows, is `blocked`, not done.
  - No runtime, seed or constant change: `NPC_TURN_RATE_UNITS_PER_SEC`, `PRE_TURN_HOLD_RAD` and the aim tolerance are untouched (D-NM90).
  - New files are at most 400 lines (this one at most 250).
  - Docs are CRLF: write with `[IO.File]::WriteAllText` on an absolute path, or Edit the existing CRLF file.
  - R8 labels on every claim; no lab use.
  - Commit locally, with no push, no `git stash` and no rebase. Report to `.claude/reports/npc-combat-master/u16a-coder.md`.

## Ledger follow-through (orchestrator)

At its next ledger edit, the orchestrator adds the NM-U16a row to `work-packets-ad7.md` § 4.12 from the section above, and adds "NM-U16a merged" to the NM-U17 gate. No status doc changes.