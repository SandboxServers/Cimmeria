# NM-A05 ruling note

Packet: NM-A05 (Beacon effect lifecycle test plus worknote, no product change). Branch head at ruling: `8d0c3c09d`. Review: `.claude/reports/npc-combat-master/NM-A05-review-3.md` (pass 3 of 3, verdict `fix`).

## Ruling pass 3

Ruling: **re-spec, apply-fix.** A Sonnet implementer (`documentation-writer`) applies R1-R4 below, then one fresh packet-reviewer runs a ruling check. The ruling check sits outside the 3-pass count. A ruling check that is not `ship` is BlockedDecision.

Why apply rather than accept with a follow-up: all three review notes are true, and all are in the worknote only. The worknote is the evidence NM-A12 will rule from. Row 6 contradicts the run it cites, and the Status line claims more than the tests assert. A follow-up packet would ship wrong evidence and cost more than the fix. The test file and its `mod` line are accepted as they are. Review 3 found nothing in them to fix, and this ruling reopens nothing there.

Checked by the architect before ruling:

- N1: `crates/cell-combat/src/cell/abilities/damage_apply/hit_wire.rs` sends `ON_EFFECT_RESULTS` through `wire_ledger::send` at line 65 (attacker, `SelfAndWitnesses`) and at line 82 (inside `if target_is_player`, keyed on `target_eid`). Both sends are in `send_hit_results` (line 31). The sender is known, so UNRESOLVED is wrong.
- N2: the worknote's own Outlive and case 4 wording define the column as the Beacon's cast state after the passes. The reviewer read `beacon_casting: false` for case 6 in the lane log. "Yes" contradicts that.
- N3: rows 6 and 7 and the Outlive findings already say that `lost` 372 and 496 and `beacon_casting` in cases 4 and 6 are not asserted. The Status sentence contradicts them.

### Fixes (file: `docs/analysis/npc-combat-master/worknotes/nm-a05-effect-lifecycle.md`)

R1 (review N1). Make three replacements:
- In `## Visuals`, replace the whole `onEffectResults` bullet (it starts "- `onEffectResults` (cases 6 and 7") with exactly: "- `onEffectResults` (cases 6 and 7, damage on the player): sent per landed hit by `send_hit_results` at `abilities/damage_apply/hit_wire.rs:65` (attacker, self and witnesses) and `hit_wire.rs:82` (a player target). A damage result, not an effect visual or an end message; it is not sent on the kill (case 1), so it needs no kill-time counterpart."
- In `## Visuals`, replace the last bullet (it starts "- No cast-start visual") with exactly: "- No cast-start visual is paired or unpaired on the kill path for the names above; every sender is traced and none is an effect-start visual with a missing end, so no NM-A12 candidate is established from the visuals."
- In `## Open items`, delete the line "- Visuals: the `onEffectResults` sender is UNRESOLVED (see Visuals)." Keep the case 7 line.

R2 (review N2). In the row 6 table row, replace the "Beacon cast active" cell `Yes, the new Beacon own cast` with exactly: "No at the end of the passes (`beacon_casting` false, not asserted); the respawned Beacon cast during the passes (`lost` 372)". Leave every other cell in the row as it is, and keep the cell count at nine.

R3 (review N3). In the Status paragraph (line 5), replace the sentence "Observed values below are the ones the passing assertions pin, and the per-message method names are the ones the `--no-capture` run prints (see the End/remove column)." with exactly: "Observed values below come from the `--no-capture` run; the ones the tests assert are marked `asserted` or are stated as asserted in Outlive findings. The per-message method names are the ones that run prints (see the End/remove column)."

R4 (adjacent, the same paragraph as R3). In the Status paragraph, "all seven cases are pinned by live-DB investigation tests" overclaims for case 7, which invokes no cancel or expiry (row 7 says Strongly inferred). Replace "Status: all seven cases are pinned by live-DB investigation tests." with exactly: "Status: all seven cases have live-DB investigation tests; case 7 invokes no cancel or expiry, so its row is Strongly inferred."

### Rules for the implementer

- Host: windows. Use PowerShell only, never Bash. Use absolute paths under `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a05`.
- Edit only `docs/analysis/npc-combat-master/worknotes/nm-a05-effect-lifecycle.md`. Do not change this ruling note, the test file, its `mod` line or any runtime or seed file.
- Use the replacement text exactly as given. Do not reword other lines.
- Files under `docs/` are CRLF. After editing, convert to CRLF with absolute paths, using `[IO.File]::ReadAllText` / `WriteAllText` and `-replace "(?<!\r)\n", "`r`n"`.
- No lane run is needed: the diff is docs only. Never run `cargo` directly.
- Commit with explicit paths: `git -C <wt> add <worknote> docs/analysis/npc-combat-master/worknotes/nm-a05.md`, then `git -C <wt> commit -m "NM-A05 ruling fixes, pass 3"`. Use a new commit, never an amend, never `--no-verify`. End the message with the session's `Co-Authored-By` trailer.
- Write the report to `.claude/reports/npc-combat-master/NM-A05-ruling-1.md` in the worktree (untracked). Return one line: `NM-A05 <done|blocked|failed> <sha|-> <report-path>`.

### Verify (implementer runs these; the ruling check re-runs them)

- `Grep "UNRESOLVED|no call site was traced"` on the worknote: no hits.
- `Grep "assertions pin"` on the worknote: no hits.
- `Grep "are pinned by live-DB"` on the worknote: no hits.
- Row 6, column "Beacon cast active", starts with `No at the end of the passes`.
- `Grep "hit_wire.rs:65"` on the worknote: exactly one hit, in `## Visuals`.
- `git -C <wt> ls-files --eol docs/analysis/npc-combat-master/worknotes/nm-a05-effect-lifecycle.md docs/analysis/npc-combat-master/worknotes/nm-a05.md`: both show `w/crlf`.
- `git -C <wt> diff --stat HEAD~1..HEAD` lists only the two worknote files.

### Ruling check (fresh packet-reviewer, report `.claude/reports/npc-combat-master/NM-A05-ruling-check.md`)

Scope: the ruling commit only, checked against R1-R4 and the Verify list above. Also confirm that each replacement text is true of the code and of lane log `20261129-161803-27220.log`. Verdict `ship` ends the loop. Any other verdict is BlockedDecision for the orchestrator to raise with the owner. There is no further ruling.
