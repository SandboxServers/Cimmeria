# V2 wave 2 ruling (NR-11..NR-15)

Date: 2026-11-28. Author: architect. Trigger: `wave2-review-3.md` returned `fix` on pass 3 of 3 (campaign-packet skill, § Sessions, passes and escalation, step 3). Integrated tree: worktree `npc-combat-all`, branch `npc-combat-v1-1/integration-nx-nr`, head `b70af2d8b`. History: `.claude/reports/npc-combat-v2/wave2-review-1..3.md`, `wave2-fix-1..2.md`.

## Verdict

Re-spec, with one follow-up folded into an existing packet (NR-35). No owner decision is needed, and no new BlockedDecision. The wave has no behaviour defect left. What remains is one stale Rust doc comment, one wrong seed description, and the ledger and spec rows the NR-12 ruling said the architect would fold in at wave close. Rulings W2-1 to W2-7 below close them. W2-8 lists what is rejected and why.

## Who applies it

- **One Sonnet `rust-gameserver-dev`** applies W2-1 to W2-7 in the worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\npc-combat-all`. It writes its report to `.claude/reports/npc-combat-v2/wave2-ruling-1.md` and commits `V2 wave 2 ruling applied` by explicit paths.
- Then **one fresh `packet-reviewer`** runs the ruling check, outside the 3-pass count, against this note. It writes `.claude/reports/npc-combat-v2/wave2-ruling-check.md`.
- If the ruling check does not return `ship`, the wave is BlockedDecision (skill step 3).

### Rules the implementer follows

1. Edit only the files named in W2-1 to W2-7. Change nothing else, and touch no INSERT row except the one named in W2-2.
2. Run every lane call in the foreground with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\npc-combat-all;` in front of it. Never call `cargo` directly.
3. Files under `docs/` are CRLF. Write them through `[IO.File]` with absolute paths. The `.rs` and `.sql` working copies are CRLF too (autocrlf=true).
4. rustfmt can rewrite a file to LF: re-count after `cargo fmt` and restore CRLF before committing. When you finish, every changed file has 0 bare LF.
5. Use no `git stash`, no push and no lab.
6. Leave the tree clean.

## Rulings

**W2-1 [NR-15], pass-3 N1. Apply, re-wrapped.** File: `crates/cell-world/src/cell/combat/aggression.rs`, the doc comment on `NPC_DEFAULT_ABILITY` (lines 14-18).

- Replace the whole five-line `///` block above `pub const NPC_DEFAULT_ABILITY: i32 = 592;` with exactly these lines:

```rust
/// Default NPC attack ability ID: "Pistol Shot" (ability 592, ranged DD).
/// Was incorrectly 597 ("Heal Focus") — a self-heal, not an attack. No record
/// spawn grants it: `PLACEHOLDER_POLICY` is `Never` (NR-15, D-NR5), and the
/// ability selector does not fall back to it. Only the bare-position
/// `SpaceManager::spawn_npc`, which tests use, still adds it. Re-exported as
/// `cell::combat::NPC_DEFAULT_ABILITY`.
```

- This is a comment-only change, and the const line itself stays as it is.
- This is the reviewer's text, wrapped under 80 columns. The pass-2 coder's rejection of "No NPC receives it implicitly" stands: `spawn.rs:38-39` still grants 592 on the test-only path. Leave `spawn_npc` itself alone. Changing it is out of scope.

**W2-2 [NR-11 / NR-13]. Apply: the set 373 wording.** NR-13 left lineup 1563 (DroneTank, tag `DebugArea_VisualLineup_NoTemplate_BS_MOB_DroneTank`) NULL. So set 373 serves template 69 and lineup 1565 only.

- `db/resources/Abilities/Seed/ability_sets_npc_v2.sql`:
  - line 10: replace `-- STRONGLY INFERRED (NR-06): Malfunctioning Drone 69 and DroneTank -> 1216.` with `-- STRONGLY INFERRED (NR-06): Malfunctioning Drone 69 and its lineup 1565 -> 1216 (the DroneTank 1563 has no source, so no set; NR-13).`
  - line 11: in the description string only, replace `'NPC V2 Malfunctioning Drone and DroneTank'` with `'NPC V2 Malfunctioning Drone'`. No crate reads this string (grep checked).
- `docs/analysis/npc-combat-v2/work-packets-batches.md:99`: replace `` `NPC V2 Malfunctioning Drone and DroneTank` `` with `` `NPC V2 Malfunctioning Drone` ``.
- `docs/analysis/npc-combat-v2/batch-spec.md:31` (set 373): replace `Malfunctioning Drone 69, lineup DroneTank 1563 and 1565` with `Malfunctioning Drone 69, lineup 1565 (DroneTank 1563 stays NULL: NoTemplate tag, NR-13)`.

**W2-3 [NR-12, NR-13]. Apply: fold the NR-12 ruling and the NR-13 deviation into `batch-spec.md`.** Batch-spec is the source the reviewers check against, so it has to state what was merged.

- § 4, replace the `NR-12 (B1)` row with: `| NR-12 (B1) | ent: 10:35, 174:560, 175:561, 178:568, 187:587, 188:588, 419:1104, 425:1106; npcs: 1331:31; lineup: 1410:48, 1433:94, 1434:96, 1436:100 | 366 |`
- § 4, replace the `NR-12 (mirror)` row with: `| NR-12 (mirror) | lineup: 1411:50, 1450:129 (1); 1412:52, 1426:80, 1438:104, 1448:125 (3), per [worknotes/NR-12-ruling.md](worknotes/NR-12-ruling.md) | 1, 3 |`
- § 4, `NR-13 (B3)` row: replace `lineup: 1563:363, 1565:367 (373)` with `lineup: 1565:367 (373)`. At the end of the Rows cell, before the `|`, add `; 1563 (DroneTank, NoTemplate tag) stays NULL (NR-13 deviation)`.
- § 2, line 44: replace `V1 sets reused, with no new rows: set 1 (lineup 1411, 1450),` with `V1 sets reused, with no new rows: set 1 (lineup 1411, 1450), set 3 (lineup 1412, 1426, 1438, 1448; NR-12 ruling),`.
- Edit no other line of batch-spec.md.

**W2-4 [NR-12, NR-13]. Apply: mark the dispatched rows as superseded.** File: `work-packets-batches.md`. Keep the dispatched rows as history, and do not edit the tables at lines 144-151 or 167-175.

- Directly under the heading `### NR-12 B1 firearm humans take set 366`, insert one line, followed by a blank line: `- **Superseded in part (2026-11-28):** [worknotes/NR-12-ruling.md](worknotes/NR-12-ruling.md) moved lineup 1412, 1426, 1438 and 1448 to set 3 (they mirror their sources, D-NR4) and added template 178 to set 366. What merged is in [batch-spec.md § 4](batch-spec.md#4-template-rows-by-packet); the rows below are as dispatched.`
- Directly under `### NR-13 B3 mechanical`, insert the same kind of line: `- **Superseded in part (2026-11-28):** lineup 1563 (DroneTank, NoTemplate tag) stays NULL (NR-13 deviation; NR-12 ruling general rule). What merged is in [batch-spec.md § 4](batch-spec.md#4-template-rows-by-packet).`

**W2-5 [NR-12]. Apply: the registry wording.** File: `docs/analysis/npc-combat-v2/evidence-registry.md:36`. Replace `is assigned to 13 B1 templates by NR-12` with `is assigned to 9 B1 templates and 4 lineup rows by NR-12`.

**W2-6. Apply: the README packet rows.** File: `docs/analysis/npc-combat-v2/README.md`. The packets are merged into the integration branch: NR-03 `3ad1e91b3`, NR-08 `a99c42810`, NR-11 `0e1c52dee`, NR-12 `2dbb7525a`, NR-13 `35c97d517`, NR-14 `de929f1f8` and NR-15 `b6c137edf`.

- Line 3: replace `Last updated: 2026-11-28 (NR-10 done: [batch-spec.md](batch-spec.md); owner decisions D-NR6, D-NR7 and D-NR10 recorded; NR-03 and NR-08 in Review).` with `Last updated: 2026-11-28 (wave 2, NR-11..NR-15, integrated; wave 2 ruling in [worknotes/wave2.md](worknotes/wave2.md)).`
- Status cell of NR-03 (line 88) and NR-08 (line 93): set it to `Integrated`.
- Status cell of NR-11, NR-12, NR-13, NR-14 and NR-15 (lines 95-99): set it to `Integrated (wave 2 ruling, [worknotes/wave2.md](worknotes/wave2.md))`.
- Change no other cell. The orchestrator rewrites `RESUME.md` at the wave boundary, after the ruling check. The implementer does not edit it.

**W2-7 [NR-11 guard]. Accept with a follow-up, folded into NR-35.** NR-11 made the guard `debug_area_lineup_live_db_sets_mirror_the_source` one-directional on purpose: its doc says NULL rows pass while the block is still set-free. Tightening it now would fail on rows that later packets still own:

| Rows | Owner |
|---|---|
| 1488-1492, 1494 | NR-21 (batch-spec § 4; the review named NR-26 for them) |
| 1486 | NR-26a |
| 1555 | NR-26b |
| 1535, 1536 | NR-32b |
| 1537, 1558 | NR-34 pins |

So the reverse check lands in NR-35, which runs last. The existing guard stays as it is.

The implementer adds this text to `docs/analysis/npc-combat-v2/work-packets-w4-w6.md`, in § NR-35:

- In **Files**, append `; crates/cell-catalog/src/cell/spawner/tests/live_db_debug_area_lineup_sets.rs (add one test; keep NR-11's)`.
- In **Do**, add step 5 after step 4:
  `5. Add live-DB `debug_area_lineup_live_db_null_sets_mirror_the_source` next to NR-11's guard: the same constants and join, but select lineup rows whose `ability_set_id` IS NULL while their source's is not NULL. Allow only the lineup ids that batch-spec § 4 "Hold fire" pins NULL (1415, 1537, 1557, 1558, 1562, 1568), as a `const HOLD_FIRE_PINS: &[i32]` with one line per id citing its decision. Assert the rest is empty and print any mismatch as (lineup, source, source set). A mismatch outside the list follows step 4. Add one sentence to NR-11's test doc: "The reverse direction is `debug_area_lineup_live_db_null_sets_mirror_the_source` (NR-35)."`
- In **Revert proof**, append `; setting lineup 1486 back to NULL (source 189 holds set 4) fails step 5's test, run once by hand and not committed`.
- In **Lane**, append `, then `pwsh tools/build-lane/live-db-test.ps1 debug_area_lineup``.

This keeps NR-35 within one packet: one test, about 40 lines, in a file of 54.

**W2-8. Rejected, or no action.**

- **Generated blocks** (`README.md`, `docs/readme.md` counts). No action. `regen-docs.yml` reruns `regen.py` on `main` every six hours, and nothing in a PR checks these blocks (pre-pr-checks.md). Never hand-edit a generated block.
- **NR-15's Unresolved count dropping by one for template 178.** No doc records the number: NR-15's test prints it at run time. The drop is already recorded in the NR-12 ruling (§ Effect on other packets, NR-15), and NR-35 step 2 reconciles the count. Nothing to change.
- **README R1 (line 28) and `docs/analysis/npc-combat-reference/**`.** Rejected. They are dated findings and V1 history, not current behaviour.
- **The `combat_profile/mod.rs` header and the `PlaceholderPolicy::RequireWeaponEvidence` docs.** Rejected. They are historical and accurate, and the reviewer agrees.

## Checks to rerun

1. `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\npc-combat-all; pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-cell-world`
2. `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\npc-combat-all; pwsh tools/build-lane/lane.ps1 cargo check -p cimmeria-cell-world` passes with no new warning.
3. `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\npc-combat-all; pwsh tools/build-lane/live-db-test.ps1 npc_v2_seed` passes. It reloads the worktree DB with the W2-2 seed.
4. Grep checks:
   - `Grep "human firearm component" crates/cell-world/src/cell/combat/aggression.rs` finds nothing.
   - `Grep "DroneTank" db/resources/Abilities/Seed/ability_sets_npc_v2.sql` finds only the new line-10 comment.
   - `Grep "13 B1 templates" docs/analysis/npc-combat-v2/evidence-registry.md` finds nothing.
   - In batch-spec.md § 4, the NR-12 (B1) row no longer contains `1412:52`.
5. Every changed file has 0 bare LF:
   - `aggression.rs`
   - `ability_sets_npc_v2.sql`
   - `batch-spec.md`
   - `work-packets-batches.md`
   - `work-packets-w4-w6.md`
   - `evidence-registry.md`
   - `README.md`
6. `git status --porcelain` is empty after the commit.

## Files

| File | Rulings |
|---|---|
| `crates/cell-world/src/cell/combat/aggression.rs` | W2-1 |
| `db/resources/Abilities/Seed/ability_sets_npc_v2.sql` | W2-2 |
| `docs/analysis/npc-combat-v2/batch-spec.md` | W2-2, W2-3 |
| `docs/analysis/npc-combat-v2/work-packets-batches.md` | W2-2, W2-4 |
| `docs/analysis/npc-combat-v2/evidence-registry.md` | W2-5 |
| `docs/analysis/npc-combat-v2/README.md` | W2-6 |
| `docs/analysis/npc-combat-v2/work-packets-w4-w6.md` | W2-7 |

## Open owner decisions

None new. D-NR13 (the Straegis Beacon) stays BlockedDecision, as in the README.
