# Waves R1/R2 ruling (after wave review pass 3)

Tree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\npc-pr2`, branch `npc-combat-all/pr2-integration`, head `ddef73e46`. Inputs: `.claude/reports/npc-combat-all/wave-r1-review-1.md`, `wave-r2-review-1.md`, `wave-fix-1.md`, `wave-review-2.md`, `wave-fix-2.md`, `wave-review-3.md`.

## Ruling

**Accept, with one last docs-only fix pass. No follow-up packet is needed.**

Why:
- The loop is converging. Pass 1 had 13 notes, some of them substance (evidence classes, ledger rows, template ids). Pass 2 had 4, all labels and status cells. Pass 3 has 2, both status words in resume cards and one ledger cell. All earlier notes are applied and none was rejected.
- Pass 3 re-ran the substance checks and they hold: the code and seed pins match the seeds, the cross-packet contract agrees (RotationRate, collision cylinder, U5 wording, Beacon cause), the 168 lane tests pass, and the three live-DB tests pass on a fresh load of this tree's seeds.
- Both pass-3 notes are stale status text ("Ready after NX-32a", "NY-53h is cut", "After R2 merges"). They change no fact, code or seed. They still matter, because a resumer would hold NX-32b and re-run R1/R2 steps. So they go in now, not to the close-out.
- Another full review would most likely just find more wording. **There is no fourth review.** One ruling check follows the fix (§ Ruling check).

## Apply now (one packet-coder, one commit)

Apply pass-3 notes **N1 (a, b, c)** and **N2 (a, b, c)** exactly as written in `.claude/reports/npc-combat-all/wave-review-3.md` § Fix notes, plus architect edit **A1** below. Nothing else.

Rules for the coder:
1. Edit only these three files: `docs/analysis/npc-combat-v1-1/README.md`, `docs/analysis/npc-combat-v1-1/RESUME.md` and `docs/analysis/npc-combat-v1-2/RESUME.md`.
2. Docs are CRLF. After writing, `git ls-files --eol` must show `w/crlf` for all three, and a byte scan must find 0 bare LF. Use absolute paths for any `[IO.File]` call.
3. Change only the cells and lines that are named. Do not touch the D-NX13 row (V1.1 README line 87), the dated architect notes, the generated blocks or any status doc.
4. Each RESUME card stays at 40 lines or fewer.
5. No code, seed or test changes, so no lane run is needed. Never call `cargo` directly.
6. Make one commit on `npc-combat-all/pr2-integration`, subject `NPC wave R1/R2 review fixes, pass 3 (ruling)`, with both trailers. Use PowerShell, not Bash.

**A1 (architect, from pass-3 "Not fixed" item 4).** In `docs/analysis/npc-combat-v1-1/RESUME.md`, find the line `- NX-32a and NX-32d (R1) are merged; NX-32e (finding index and address-map rows, game-archaeology-specialist) is Ready.` and append ` Brief addition: skip `regen.py`; the close-out runs it once (overrides the NX-32e spec in worknotes/nx-32a-ruling.md).` to the end of that line. This puts the rule where a resumer will read it. The dated ruling note stays unedited.

Verify (all must hold):
- `Select-String -Path docs/analysis/npc-combat-v1-1/README.md,docs/analysis/npc-combat-v1-1/RESUME.md,docs/analysis/npc-combat-v1-2/RESUME.md -SimpleMatch -Pattern 'Ready after NX-32a','when NX-32a merges','after NX-32a merges'` returns nothing.
- `Select-String -Path docs/analysis/npc-combat-v1-2/RESUME.md -SimpleMatch -Pattern 'NY-53h is cut','(R1, then R2)','After R2 merges'` returns nothing.
- The NX-32b row's status cell in the V1.1 README starts `Ready (brief additions:`.
- `Select-String -Path docs/analysis/npc-combat-v1-1/RESUME.md -SimpleMatch -Pattern 'skip `regen.py`'` returns one hit.
- In the V1.1 RESUME, "Next action" is numbered 1-2 and step 1 reads `1. Dispatch NX-32b, NX-32c and NX-32e (V1.2 RESUME).`
- `git diff --stat ddef73e46 HEAD` lists only the three files.

## Ruling check

One packet-reviewer pass, scoped to the fix commit only. It checks the verify list above, CRLF and the three-file scope. It does not re-review the wave. Its verdict is `ship` or `blocked`, never another `fix` loop. If a verify line fails, the coordinator re-dispatches the same coder with that one line.

## Close-out items (no packet now)

These go to the PR 2 close-out (NY-60/61 with NX-40/41 and NR-50/51). Its brief should carry them:
- **Generated blocks.** `regen.py` runs once at the close-out (readme counts, doc-update-map, re-findings-count, testing inventory). This covers NX-32e as well (A1).
- **Live-DB proof before pushing PR 2.** Pass 3 passed `live_db_hostile_drone_fixture_fights_with_373`, `live_db_jaffa_melee_casts` (3) and `live_db_debug_area_roster_rows_load`, but on `CIMMERIA_TEST_DB=sgw_npc_pr2_r3`. On `sgw_npc_pr2` the clone step fails while the local server holds sessions. The pre-PR checks re-run these by test-name substring (the `npc_ai::debug_area_combat::(...)` filter form selects no tests through the live-DB tier). They run either with the server stopped by `ops`, or through the same override.
- **File caps.** `docs/content/debug-area.md` (2156 lines) and `docs/architecture/negative-logging-convention.md` (1306 lines; R3's NY-53h adds two bullets) were over the 700-line hard cap before this wave. The close-out records a split follow-up (one packet each, along section seams) in the V1.2 ledger. It does not split them inside PR 2.
- **Accepted as is, no action:** the nine empty merge-commit bodies (PR 2 lands as a squash), the lone trailing CR in `docs/reverse-engineering/findings/README.md` (present at base), the dated architect notes (`followup-packets-2026-11-28.md:49-51`, `lomiada-uat-2026-11-28-reconcile.md`) and the D-NX13 decision row. The ledgers and resume cards are the live status; dated notes and decision records are not.

## BlockedDecision

None from this ruling. D-NY15 (gates NY-53j) is still open from earlier and is unchanged.
