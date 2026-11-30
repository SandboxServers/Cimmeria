# NM-A22 worknote

## Ruling after review pass 3 (architect, 2026-11-30)

**Ruling: accept-with-followup.**

Why: three review passes found only labelling, numbering and inventory defects in `re/beacon-circles.md`. The packet's acceptance (A22-1 and A22-2) is met. Every negative in the beam column is labelled STRONGLY INFERRED, and every cell without evidence is UNRESOLVED with a next source, which the spec allows. Pass 3's notes are mechanical text edits with grep checks. The questions left open (items 1 to 3, 7 and the new item 8) need Ghidra or a new decode. A fourth review pass cannot answer them, so they go to a follow-up packet and are not fixed here.

### What the implementer does (one packet-coder fix pass, docs only, file `docs/analysis/npc-combat-master/re/beacon-circles.md`)

1. Apply pass-3 notes N1 (a) to (d), N2, N3 and N4 from `.claude/reports/npc-combat-master/NM-A22-review-3.md` verbatim, and run each note's verify step.
2. N5 (architect, an adjacent fix of the same defect as pass-2 N2): table rows 1 and 6 of section 4, the Red circles cell of row 1 and the Beam cell of row 6. Replace ", or `Str-BeaconDeath`, UNRESOLVED (item 7)" with ". `Str-BeaconDeath` is not excluded: UNRESOLVED (item 7)". Verify: `Select-String beacon-circles.md -Pattern ', or .Str-BeaconDeath'` returns nothing.
3. In section 5, add to the paragraph at line 123: "Items 1 to 3, 7 and 8 go to NM-A23." Make no other edits.
4. Run CRLF normalisation (shared rule 6). `git ls-files --eol` must show `w/crlf`. The file stays under 350 lines. Make one commit with the subject `NM-A22 review fixes, pass 3`.
5. No fourth review pass. The coordinator checks the verify greps in the fix report, then merges.

### Branch

Keep `npc-combat-master/nm-a22-beacon-circles`; do not rename it. It is cut from `origin/main` 228cab1cc, which is what `r1-integration` is to be cut from, so it merges into `npc-combat-master/r1-integration` with `merge --no-ff` in the R1 merge order (A21, A19, A22, B10, D20, D21). This is an `ops` matter, not a doc fix.

### Follow-up packet NM-A23 (the architect adds it to the ledger; wave R2 or the next RE wave)

- Title: Beacon emitter end, engine side (RE). Agent: game-archaeology-specialist. `Host: windows`. Docs only. Output: a new section, or `re/beacon-emitter-end.md` (under 250 lines), and an update of the status cells in `beacon-circles.md` section 5.
- Scope, in this order:
  - Item 8: decode the `Targets` and link wiring of `SeqAct_ToggleHidden` #2149 with `tools/upk_parser.py`.
  - Item 7: decode the `Str-BeaconDeath` emitters (export #35105).
  - Item 3: read `Default__ParticleModuleRequired` in `Engine.u`.
  - Items 1 and 2: Ghidra, `USeqAct_SpawnEmitter__vfunc_84` at `0x006ba5c0` and the destroy path for attached actors.
- No lab. Lab items 4 to 6 stay with NM-V0x rows.
- Gate: the NM-A12 rows for player respawn (7b) and the witness case stay BlockedDependency on NM-A23 item 1. The other NM-A12 rows may proceed on the server side now, as STRONGLY INFERRED, and must claim no verified client behaviour.
- NM-A23 is about 25k working tokens and is not a 40k packet.

No owner decision is needed.
