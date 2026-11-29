# NM-C06 ruling (review loop ended on `fix` after pass 3)

Ruling: **accept**, after one last mechanical fix (R1) and with two follow-up packets (NM-C06a, NM-C06b). No pass 4 review. No owner decision is needed.

Scope read: packet § NM-C06 in `work-packets-c1.md`, the coder report, review-1/2/3, fix-1/2, and the doc `re/player-hit-slot.md` at db9e8f6d8.

## Why findings kept coming back

The reviews did not repeat one finding. Each pass found a different, smaller defect, and all of pass 1's findings were fixed and confirmed. Two of the later findings were caused by the review notes themselves, not by the coder:

1. **Pass-3 N1 is left over from pass-1 N1 (the note was mis-specified).** Pass-1 N1 said "change `Name ← 3341` to keep the arrow direction as the extractor prints it" and gave no replacement text. The extractor prints every variable link as `~ desc -> var` (`tools/kismet_extractor.py:495`), so it shows no direction at all. Read literally, the note would also flip `Target ← 3657` and `Key Name ← 4125`, which review 3 then says must stay. Fix-1 logged that it left this as it was. The cause is that the table's arrow convention was never defined: `←` means "read by the node" and `→` means "written by the node", which is an interpretation, not extractor output.
2. **Pass-2 N1 is a contradiction that pass-1 N1 created.** N1 made line 33 say UNRESOLVED and did not touch the dependent clause on line 32 ("STRONGLY INFERRED ... `sHit`-class"). The coder applied the note exactly as written.
3. **The spec was thin and assumed a wrong premise.** The packet title and F5 call 2368 a `PlayOneShot`, but it is a `SeqCond_CompareObject`. The file list left out `docs/reverse-engineering/findings/hit-reaction-pipeline.md`, the source of that wrong label. So all three reviews had to carry the same "Not fixed" item, and the packet could never close it. That needs a follow-up packet (NM-C06a), not more passes.

The coder did not misread anything. The doc's substance (2368 is the local-player compare; 1411 and 1412 are gated by it; 3338 and 3341 are `Name2` and `Name` of 802; part 3 is UNRESOLVED and says where it looked) was confirmed by the extractor in passes 1 and 2.

## R1: last fix (packet-coder, one commit, no re-review)

File: `docs/analysis/npc-combat-master/re/player-hit-slot.md` only.

1. Line 19, the 802 row. Replace the text `Name ← 3341, Name2 -> 3338, Float <- 3079, String <- 4128` with `Name → 3341, Name2 → 3338, Float → 3079, String → 4128`. Leave `Loaded → 1026`, `Target ← 3657`, `Key Name ← 4125`, `Slot Name ← 4140` and `Object ← 3661` as they are.
2. After the table's last row (the 1412 row, line 23), insert a blank line and then this paragraph, verbatim (the text between the fences):

   ```text
   Arrows: an output link is written `Out → export`. For a variable link, `Var ← n` means the node reads variable n and `Var → n` means it writes n. The extractor prints every variable link as `desc -> var` with no direction, so the read or write direction is STRONGLY INFERRED from the class's role (802's `Float` 3079 is delay 904's `Duration`; 3341 and 3338 are the `AnimationName` inputs of 1411 and 1412).
   ```
3. Change nothing else. Do not touch the memory file or `hit-reaction-pipeline.md`.

Rules: work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06`. PowerShell only, and start each call with `Set-Location` there. Re-apply CRLF with the packet's rule 8 one-liner. No stash, no amend, no rebase, no push. Add the file by explicit path. Commit subject: `NM-C06 review fixes, pass 3`.

Verify, and paste the results into `NM-C06-fix-3.md`:

- `Select-String -Path <doc> -Pattern 'Name ← 3341|<- 3079|<- 4128|-> 3338'` returns nothing.
- `Select-String -Path <doc> -Pattern 'STRONGLY INFERRED from the class'` returns 1 match.
- `git ls-files --eol <doc>` shows `w/crlf`, and the doc has at most 60 lines.

The orchestrator checks those three results. The wave C1 boundary review covers the rest. There is no pass 4.

## Accepted as is (no fix)

- The original commit's `Co-Authored-By` line names Haiku 5.5, not the Sonnet line in the brief. Rule 7 forbids amend, and the trailer is not a defect in the deliverable.
- The branch is `npc-combat-master/NM-C06`, but the packet says `npc-combat-master/c06-player-hit-slot`. The orchestrator merges by the actual branch name, and nothing else changes.
- Part 3 (the player body's `Abilities` slot, key `Hit`) stays UNRESOLVED. That meets the acceptance criterion ("answered or UNRESOLVED with where you looked").

## Follow-up packets (orchestrator to add to the next wave; architect specs on request)

- **NM-C06a: correct the findings doc's `Sing_Target` rows.** Docs only, game-archaeology-specialist, `Host: windows`, about 15k tokens. File: `docs/reverse-engineering/findings/hit-reaction-pipeline.md` only (437 lines, CRLF, no gen block). Fix line 272 ("`PlayOneShot` 2368": 2368 is `SeqCond_CompareObject`, and cite `re/player-hit-slot.md`). Re-derive every export number in the line-53 `Sing_Target` row with `extract_kismet_node` (1-based) rather than just relabelling them. The row looks off by one in places: it has `hitDamage` 4124 where NM-C06 has `Key Name ← 4125`, and `hitSocket` = `Center` on 3338, which NM-C06 reads as an unnamed 'kismet data name' variable. Also state which convention the table uses. Acceptance: every number in rows 53 and 272 matches the 1-based extractor output, or is marked UNRESOLVED.
- **NM-C06b: dump the player body's `Abilities` KD entries (F5 part 3).** Read-only RE on the cooked package under `CookedPC\Packages\Character`, about 25k tokens. Output goes into a new section of `re/player-hit-slot.md` or a sibling doc. It is optional: the orchestrator schedules it if the self-flinch question still matters to the matrix. This is a scheduling call, not an owner decision.

## BlockedDecision

None.
