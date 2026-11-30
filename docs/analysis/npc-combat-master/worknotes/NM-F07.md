# NM-F07 ruling (architect, after review pass 3)

Ruling: **accept-with-followup**. Date 2026-11-30. Inputs: `.claude/reports/npc-combat-master/NM-F07-coder.md`, `NM-F07-review-1..3.md`, `NM-F07-fix-1..2.md`; spec `work-packets-r3b.md` § NM-F07.

## Why

- Acceptance F07-1 and F07-2 have passed since pass 1, and every reviewer re-checked CRLF, file caps, scope (only `debug-area/terrain-survey.md`) and evidence labels.
- Passes 2 and 3 each found one more miscount of a sub-0.3 m cut in a hand-copied cut list (review-2 N1 at T:81, review-3 N1 at T:82). The reviewers re-checked every other row against the lane logs and found them correct. Another review pass would keep finding transcription slips in cuts that no consumer uses.
- NM-F03 uses the clear runs and the blocks of 1 m or more. It treats any placement not covered by these rows as "obstacles unverified" (r3b § Amendments, NM-F03 row). Cuts of 0.3 m or less are informational only.

## Fix to apply now (one packet-coder pass, no review pass 4)

1. Apply review-3 N1 verbatim: in `debug-area/terrain-survey.md` T:82, replace `z -928.3 to -928.1` with `z -928.65 to -928.6 (0.05 m); z -928.3 to -928.1`. Keep CRLF. Verify with a grep for `-928.65`. No other edit.
2. Add one sentence after the Command 5 line table: `Cut lists of 0.3 m or less are transcribed from the lane logs and are informational; layout work uses the clear runs and the blocks of 1 m or more.` This sentence is the tolerance rule for this table. Later reviews do not raise counts of sub-0.3 m cuts as fix notes.
3. The coordinator checks items 1-2 by grep and diff, with no reviewer pass. The packet is then Reviewed-ship.

## Accepted deviations (no change in the worktree)

- Branch `npc-combat-master/nm-f07-chunk-obj-obstacles`, cut from main `228cab1cc`, stands. Do not rename it.
- `npc-combat-master/f1-integration` does not exist. NM-F01 and NM-F02 already reached main in the wave 1 PR. The coordinator (via `ops`) cuts `f1-integration` (worktree `nm-f1-int`) from the current main and merges `nm-f07-chunk-obj-obstacles` into it with `--no-ff`. NM-F03 then branches from or merges into `f1-integration` in the README order (F07, then F03). The wave ships as one PR. If NM-F03 is not ready within this session, ship NM-F07 alone as its own PR to main. Either way is acceptable.

## Follow-ups (coordinator ledger edits at the next amendment or close-out; not this worktree)

- FU-1, spec text: in `work-packets-r3b.md:132`, replace the step 1 command with the real interface: `extract_map extract --cooked-root <CookedPC> --map Ihpet_Crater_Light --out target\nm-f07-obj --index ...`, as in terrain-survey Command 5. Fix the branch name on r3b:127 to the branch actually used.
- FU-2, ledger: README row 218 goes from BlockedDependency to Reviewed-ship once fix items 1-2 land. Row 219 (NM-F03) drops the F07 dependency once F07 is merged into `f1-integration`.
- FU-3, open evidence gaps carried to NM-F03 as constraints, with no new packet: blocking volumes (`BrushComponent`) are not decoded, 113 mesh actors are skipped, and the 28 m of solid at z -1001 to -973 on the x 211 line is UNRESOLVED. NM-F03 marks placements there "obstacles unverified", and a V02 walk confirms them. If NM-F03 needs that strip, the next source is the mesh-actor list for chunks `fff60001`/`fff60002`, as a new R-wave RE packet the coordinator may add. That is not an owner decision.

No BlockedDecision.
