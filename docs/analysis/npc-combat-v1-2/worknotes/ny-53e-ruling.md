# NY-53e ruling (architect, 2026-11-28)

Packet: NY-53e, death sequence audit (docs only). Range `6f96424a1..acbfe0a7f`. Review pass 3 returned `fix`, which is the loop limit.

## Ruling: accept with a follow-up

The audit is accepted. Pass 3 found two cross-reference gaps between section 4 and section 5. Neither changes a cause, a class or a proposed fix row. Every factual claim the reviewers checked holds: the 1025/2140 hardcode, the death order in `death/mod.rs`, the respawn times and the evidence labels. The doc says plainly that no lab run happened (section 7), so the TEST ONLY / NOT TESTED LIVE rule holds. A fourth review pass would cost more than these two edits are worth.

### Shippable as-is

- Sections 1, 2, 3, 6 and 7 in full.
- Section 4 except the row 72 cause cell.
- Section 5 except the C4 and C9 "Affects" cells.

### Follow-up F1/F2 (one packet-coder commit, no fifth review)

A packet-coder applies these two edits to `docs/analysis/npc-combat-v1-2/worknotes/ny-53e-death-audit.md` in one commit on the NY-53e branch. Rules for the coder:
- Edit only that file.
- Keep CRLF. The working file must stay 0 bare LF, and `git ls-files --eol` must still show `i/lf w/crlf`.
- No lane run (docs only).
- No amend and no push.
- Commit subject: `docs(npc-combat): death audit review fixes (NY-53e)`.

The coordinator checks the two greps. The wave-boundary review of R2 (PR 2) reads the result. Neither edit gets its own review pass.

- **F1 (pass-3 N1, as written).** Line 72, C9 "Affects" cell. Old: `ScavDog, Rat, Carnosaur, Rhinolion, Lenny, BattleWalker, Twilla Tree`. New: `PRU flyer, ScavDog, Rat, Carnosaur, Rhinolion, Lenny, BattleWalker, Twilla Tree`. Verify: every section 4 row tagged C9 (templates 4, 76, 74, 71, 75, 73, 70, 80) is named in the cell.
- **F2 (pass-3 N2, changed).** Leave the Horden row's cause as C2 only, and take 72 out of C4 instead. Horden has no AnimSet, AnimTree or PhysicsAsset, so whether the death script reads a body hook cannot change what Horden shows. Tagging it C4 would send a meaningless check to the NY-53i-c lab beat.
  - Line 67, C4 "Affects". Old: `81, 70, 79, 72 vs the hooked creatures (incl. 77, 80)`. New: `81, 70, 79 vs the hooked creatures (incl. 77, 80); not 72, which has no anim at all (C2)`.
  - Same row, description. Old: `(Ancient Drone, BattleWalker, Titan, Horden)`. New: `(Ancient Drone, BattleWalker, Titan)`.
  - Verify: the rows in section 4 that carry C4 are exactly the rows named in the C4 cell, and row 72 still reads `` `C2` ``.

### Process items from the reviews (coordinator, no history rewrite)

- **Commit subject of `a77260130`.** Accepted as `NY-53e death sequence audit`. Do not rewrite history. The F1/F2 commit uses the spec form. The R2 merge commit (`merge-noff.ps1`) names NY-53e in the spec wording.
- **Trailers.** Accepted as committed. The fix commits name the model that ran them (Haiku 5.5), which is the true attribution. Do not amend. In future briefs, take the trailer from the session attribution and do not fix a model name in it.

### Carried items, routed into NY-53i (the architect folds these in when cutting NY-53i)

1. **Humanoid death anims (templates 24, 34, 82, 211, 1380, 1381, 1395).** No separate RE packet. Add the `BS_HumanMale`, `BS_JaffaMale` and `BS_GoauldMale` death sequence names and lengths to the scope of **NY-53i-b**, the RE dump that already reads `KIS-abilities_human.Death`. The NY-53i-c lab beat covers one humanoid as a control.
2. **NR-41a hostile drone (template 1396, spawn 14364).** It shares row 69's body. Once NR-41a merges, NY-53i-a adds it as a section 4 row (causes as row 69), and NY-53i-c includes it in the lab beat.
3. **Reconcile row 7d correction.** Stays in NY-53i-a, as section 6 row 1 already says.
4. **Stale `death/mod.rs` header comment (line 19, "attacker only").** Fix it in NY-53i-d if that packet is cut. If C5 is not confirmed and NY-53i-d is dropped, the next packet that touches `death/mod.rs` fixes it. Keep it out of every docs-only packet.
5. **C8 "reliable" wire claim.** NY-53i-a either cites the wire ledger for it or drops "reliable" from the cell.

## Not decided here

No owner decision is needed. D-NX1 / G1 (Horden) is already decided, and the rest are routing calls the architect makes.

TEST ONLY / NOT TESTED LIVE: this ruling, the audit and F1/F2 rest on seed, code and package-finding reads. No lab run or client observation backs any cause.
