# NM-A19 worknote (target-frame failure causes per body, RE, docs only)

Branch `npc-combat-master/nm-a19-target-frame-failures`, worktree `nm-a19`. Packet commit c05952544, fix passes 5807a9315 (pass 1) and 6499b4307 (pass 2). One file: `docs/analysis/npc-combat-master/re/target-frame-causes.md` (184 lines, CRLF).

## Ruling

Architect ruling on review 3 (`.claude/reports/npc-combat-master/NM-A19-review-3.md`, verdict `fix` after pass 3). Ruling: **re-spec** of the closing fix set. The packet meets its spec (Q1-Q5, A19-1, A19-2, A19-3 all present; every pass-1 and pass-2 note applied; none rejected). What is left is two consistency defects that pass-1 N4 and N3(c) introduced, plus one more of the same kind the reviewer missed. All three are exact string replacements in one file. No re-slice, no follow-up packet, no owner call.

Checked by the architect before ruling (file at 6499b4307):

- Row 7 (Ashrak 211, L116) now names `Candidate (weak): P1 or P2 timing` and `UNRESOLVED`, but its Fix class cell still reads `seed fix under NM-D15 first, then re-run TF-2`. F-S4 (L137) says the seed fix "is not a proposed portrait fix". The row contradicts both. Review-3 N1 is right. NM-A13 and NM-A20 read this table to cut fixes, so the contradiction must not merge.
- F-L2 (L139) lists its cause rows as `rows 3, 4, 6, 8`. Once row 7 points at F-L2, row 7 must be in that list too (added note A1).
- L126 has two adjacent parentheses (`... and PASS) (82 PASSed ...`). Review-3 N2 is right; cosmetic but in a sentence other packets quote.
- No other mention of 211, Ashrak or NM-D15 (L15, L17, L57, L150, L152, L160, L180) conflicts with the new row 7.

### Fix notes, as ruled

| Note | Ruling | Exact change |
|---|---|---|
| Review-3 N1 | Accept as written | L116, last cell of row 7: replace `seed fix under NM-D15 first, then re-run TF-2` with `per TF result: Lua (F-L2) or native (F-N2); the 211 seed fix is F-S4 (appearance only, not a portrait fix)`. |
| Review-3 N2 | Accept as written | L126: replace `(70 and 82 lack it and PASS) (82 PASSed only intermittently, so only 70 is a clean PASS for this)` with `(70 and 82 lack it and PASS; 82 PASSed only intermittently, so only 70 is a clean PASS for this)`. |
| A1 (architect) | Add | L139, F-L2 Cause cell: replace `P1 or P2 timing (rows 3, 4, 6, 8)` with `P1 or P2 timing (rows 3, 4, 6, 7, 8)`. |

### Not fixed items (stand as the reviewers left them)

1. Native addresses (`0x00ab9bb0`, `0x00aec4d0`, `0x00aec290`, `0x00d2d050`, `0x00e6b480`/`0x00e6b180`, `0x019d3428`) were not re-run in Ghidra by any reviewer. They are labelled read from the binary, never observed running, and agree with A08. No independent RE pass is ordered; NM-V03 TF rows are the real test.
2. FAIL causes for 78, 34, 211 and the Beacon Health and Focus stay UNRESOLVED until TF-2, TF-7 and TF-9 run. The doc says so. Not a defect.
3. The missing `npc-combat-master/r1-integration` branch (coder's ff-only merge failed) is process only. The orchestrator creates or names the R1 integration branch at the wave gate; the implementer does not.

### Brief for the implementer (Sonnet `documentation-writer`)

1. Work in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a19`, branch `npc-combat-master/nm-a19-target-frame-failures`, on top of 6499b4307 plus this ruling commit. PowerShell only. No Bash, stash, prune, push, amend or rebase.
2. Edit only `docs/analysis/npc-combat-master/re/target-frame-causes.md`. Apply the three changes in the table above, exactly as written, and nothing else.
3. Keep CRLF: after editing, normalize with `[IO.File]::WriteAllText(<absolute path>, ($text -replace '\r?\n',"`r`n"))`, using the absolute path (a relative path hits the main checkout). Do not use Get-Content or Select-String on the file.
4. Verify with `git -C <worktree> grep -n` on the file: `seed fix under NM-D15 first` returns nothing; `\) \(82 PASSed` returns nothing; `rows 3, 4, 6, 7, 8` returns L139; `per TF result: Lua (F-L2) or native (F-N2); the 211 seed fix is F-S4` returns L116. Then `git -C <worktree> ls-files --eol docs/analysis/npc-combat-master/re/target-frame-causes.md` shows `w/crlf`, and the file is still 184 lines.
5. No lane run: the packet touches no crate.
6. One commit, files added by explicit path, subject `docs(re): apply NM-A19 ruling to target-frame causes`. Write the report to `.claude/reports/npc-combat-master/NM-A19-ruling-1.md`.
7. Ruling check: needed (campaign-packet § 4 step 3). One fresh packet-reviewer checks only the ruling commit against this section and writes `NM-A19-ruling-check.md`. A result other than `ship` is BlockedDecision. On `ship`, NM-A19 is done and unblocks NM-A13 and NM-A20.
