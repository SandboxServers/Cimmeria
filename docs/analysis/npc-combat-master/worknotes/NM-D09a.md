# NM-D09a ruling after review pass 3

Ruling kind: **accept with one mechanical fix** (no pass 4, no re-spec, no owner decision). Head reviewed: 12a7bf7ef on `npc-combat-master/d09a-smg-stance-re`. Inputs: NM-D09a-review-1/2/3.md, NM-D09a-fix-1/2.md, gate-specs-1.md § NM-D09a.

## Is the remaining note real?

Yes. `worknotes/nm-d09a-smg-stance.md:88` says "the first four rows of the F4 table" and then names WP_SMG_1A, onSequence, the NVP and the target. In the six-row F4 table (lines 71-76) those are rows 1, 2, 3 and 5; row 4 is `weapon_item_id`, which the same sentence says is not a precondition. NM-D09b reads this sentence as its precondition list, so the ordinal must go. The coder flagged it in NM-D09a-fix-2.md ("Deviation to route").

## Is the loop circling?

Not on substance; it is a cascade from one edit, and it converges. Pass-1 N1 added the `weapon_item_id` row; pass-2 N1 fixed the stale count ("four Current state rows") that row made; pass 3 fixes the ordinal that pass 2's own replacement text introduced. Each pass found fewer notes (5, 3, 1), and none reopened a finding, a verdict or an evidence class. The class of defect is "a sentence that points at table rows by position or count". Naming the rows (below) removes the class, so a fourth review would have nothing left to find in it.

The verdict itself (`exists-plays-today` for 1395, 24 and 10; no f6 for D09b) is sound per all three reviews, with its STRONGLY INFERRED links stated in the verdict table, line 88 and open items 1-2.

## Exact edits for the Sonnet implementer

Worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d09a`. PowerShell only; start every call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d09a;`. Docs only, no lane or cargo run.

1. In `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d09a\docs\analysis\npc-combat-master\worknotes\nm-d09a-smg-stance.md`, line 88, replace exactly `the first four rows of the F4 table (` with `the four F4 rows named here (`. Leave every other character of line 88, and every other line of the file, unchanged.
2. Re-apply CRLF: `$p='C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d09a\docs\analysis\npc-combat-master\worknotes\nm-d09a-smg-stance.md'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`.
3. Verify: `Select-String -Path <worknote> -Pattern 'first four rows of the F4 table'` returns nothing; `Select-String -Path <worknote> -Pattern 'the four F4 rows named here'` hits line 88; `git ls-files --eol docs/analysis/npc-combat-master/worknotes/nm-d09a-smg-stance.md` shows `w/crlf`; the file is still 111 lines.
4. Commit only that file by explicit path, subject `NM-D09a review fixes, pass 3`, with the attribution lines from the brief. No push, no amend, no rebase, no stash.
5. Do nothing else. In particular, do not backtick or reword the `weapon_item_id` row, do not touch `bindings-humanoid.md`, and do not edit registry row 59 or "Missing links" item 2.

## After the fix

- No review pass 4. The coordinator checks the step-3 results in the fix report and then treats NM-D09a as passed for the D2 wave review.
- NM-D09b closes under its `exists-plays-today` branch per gate-specs-1.md: the server state is the four named F4 rows, which hold today. Any later re-spec rides on lab row V04-2, not on a new sequence row.

## Accepted, routed to the ledger (no change in this packet)

- Registry row 59 (24 NID Guard Hit, "which stance set is loaded is not established") and `bindings-humanoid.md` "Missing links" item 2 are stale after row 22. They sit outside D09a's file list. Record as a follow-up on NM-D18 (its Att/Hit part) with NM-E17 as registry owner; no new packet is needed if NM-D18 takes the two cells.
- Worknote open item 5 (the F3 "`sRecoil`/`cRecoil`" wording for Burst) goes to the next npc-combat-master docs packet.
- Branch name `d09a-smg-stance-re` against the spec's `-trace`: accepted as is; ops uses the actual name for the D2 integration merge.
- The `Claude Opus 5.5` trailer on eda26ab4b: accepted; cannot be amended under the rules.

## Status

This ruling note is written uncommitted in the nm-d09a worktree. Commit it together with the step-4 fix, or let ops add it by explicit path.