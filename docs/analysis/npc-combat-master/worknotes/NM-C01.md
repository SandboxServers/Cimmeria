# NM-C01 worknote (coder session 2)

Status: deliverable written at `docs/analysis/npc-combat-master/re/oneshot-route.md` (85 lines, CRLF). The packet's checks are docs-only (no lane). Commit made with the subject from the packet.

## Done

- Session 1 facts kept (asgard op layout, 1-based export numbers).
- Decoded the `AnimationName` link of every tree-searching op in all 12 pairs with a scratch script (outside the repo). Results are in § 2 of the doc.
- O5 answered UNRESOLVED: NVP-fed names for `KIS-superAbilityGeneral` (#1441, #1444), `KIS-superAbilityCDEffectSource` (#1421) and `KIS-superAbilityGeneralEffect` (#1446). Human `KIS-SA_Beam_Source` is the only fixed-literal "No"; the other unset names are kismet-data variables fed by `SeqAct_ComponentSlotData`.
- Sections 1-7 written. Section 3 has 5 rows (71, 73, 74, 75, 76). Death cited.
- Review pass 1 (N1-N6): literals of #1442 and #968 read; `SeqAct_ComponentSlotData` feed read; BodySet numbers made 1-based; AnimSets of Carnosaur, Lenny, ScavDog and Rhinolion read; AMBRat attack and hit absent.

## Left

1. The `Playback` node exists in each of the five trees (doc § 3, export numbers there). Trace the client's tree search for it (`creature-oneshot-activation.md` § 5).
2. Kismet-data name feed (`SeqAct_ComponentSlotData` #19-#21 asgard, #758/#759/#779 human): byte-pattern match only; confirm the link direction and the KD field value per body.
3. Hit names: read from `re/hit-sequence-names.md`.

## Next step

Item 1: trace the client's tree search for `Playback` from the ScavDog node first (`SGWAnim_SequenceListPlayer` #172 in `MOB_ScavDog.upk`, `BS_MOB_ScavDog` #27).

## Last check

`status=` not applicable (docs-only packet, no lane check run). Review pass 1: read-only `python -I` reads of the UPK files (scratch script outside the repo).

## Ruling (architect, 2026-11-30): re-spec

Trigger: review pass 3 ended `fix` (`.claude/reports/npc-combat-master/NM-C01-review-3.md`). Ruling under campaign-packet § Sessions, passes and escalation, step 3. The sections above (Status, Done, Left, Next step) are the coder's state at 51a3a293c; where they differ from this ruling, this ruling wins.

### Why re-spec, not accept

- Pass 3's two notes are cosmetic, but the deliverable does not do its job. Every attack verdict and three hit verdicts stay `UNRESOLVED`, § 4 and § 5 are empty, and O5 is `UNRESOLVED`. Acceptance C01-5 allowed that, so all three reviewers passed it, and the loop spent its passes polishing the text instead.
- Accepting it as written pushes the whole decision past NM-V03. NM-K05 (wave K1a) gets no edits for these bodies, NM-C14 (wave C3) writes no rows, and NM-V03 needs K1a and C3 merged. The § 7 probe would run only after both waves, and then a second RE pass, a K09 cut and a C14 rerun would follow. That is a spec defect, so this ruling re-specs the packet.
- The open items rest on two premises that the repo's own findings already answer:
  1. "The client's tree search for `Playback` is not traced" is wrong. `creature-oneshot-activation.md` § 1.2 step 2 traced it statically: `FUN_00dcf220` searches the tree by `NodeName` through `FUN_00687680` when `bSearchAnimTree` is set (ORIGINAL CLIENT VERIFIED (static)). § 4 L147 gives the class default `SequencePlayerNode = Playback`. § 1.5 refutes the mask-node caveat (H1).
  2. "The KD field is not read" (§ 2 rows 3 and 5) and the hit verdicts for 71, 73 and 76 are answered by `docs/reverse-engineering/findings/hit-reaction-pipeline.md` § NY-53a (1-based exports). See D-NY9c and D-NY9f for the target-template wiring, D-NY9g for ScavDog, and the "Player hits NPC" matrix. A player's single-shot or melee hit plays the body's `sHit` on `Playback` through the `bSearchAnimTree` ops 1399 and 1412. The name comes from the attacker weapon's KD (`HitMelee`, `Hit`). § 4.4 of that file gives the NVP binding: `FUN_00d02140` is called with the cooked NVPs, then with the wire NVPs.
- The remaining question is static and bounded: whether `KIS-superAbilityGeneral` (or `CDEffectSource`) can play a creature's own attack clip from one server row without drawing humanoid assets. One RE session can settle it. No owner call is needed: D-NM10 is already approved as the fallback.

### Ruling items (apply in this worktree, in order)

Implementer: one fresh `game-archaeology-specialist` (the packet's own agent, run as defined), "ruling 1 of NM-C01". Report: `.claude\reports\npc-combat-master\NM-C01-ruling-1.md`. The packet's rules 1-11 in `work-packets-c1.md` still apply, with these changes: skip rule 1's fast-forward step (the branch already holds three commits); there is no lane; use the Ghidra MCP only for R3(a); no lab, no x64dbg. Budget: about 40k working tokens. A context stop writes the worknote and continues per the skill.

- R1. Tree search (premise 1). Replace every "search not traced", "client search is not traced" and "not traced in the client" with a citation of baseline § 1.2 step 2, § 4 L147 and § 1.5. Read `NodeName` on the five `SGWAnim_SequenceListPlayer` exports already listed in § 3 (ScavDog #172, Carnosaur #304, Rhinolion #166, Lenny #343, AMBRat #27, 1-based) and record the values. If any is not `Playback`, that body's routes are `not usable (node <name>)`.
- R2. Hit verdicts and § 2 rows 3 and 5 (premise 2). Cite `hit-reaction-pipeline.md` § NY-53a. For 71, 73 and 76, set hit to `server route exists (KIS-abilities_human.KIS-SA_Melee_Target; single shot via op 1412)`. Mark it an existing route, cited like death, with no new server row. Evidence: STRONGLY INFERRED; the bodies' `sHit` is ORIGINAL CLIENT VERIFIED. Add a Known limitation: burst and crit hits find no `sHitS` or `sHitC`. Op 1412 is not among the § 2 sweep's 12 pairs (`Sing_Target` is absent from baseline L168-170). Read its `bSearchAnimTree` and its sequence, and record either the extra pair or the census difference; do not guess. Rows 3 and 5: replace "the KD field and its value per body were not read" with the D-NY9c/f reading (the source weapon KD keys `HitBurst`, `HitMelee`; target `Abilities` key `Hit`), and give the verdict that follows. Rows 9-11 (asgard): note that they are not needed for these five bodies and keep `UNRESOLVED`.
- R3. Attack route for 71, 73, 75 and 76, through § 2 rows 6-8:
  - (a) Binding: cite `hit-reaction-pipeline.md` § 4.4 (`FUN_00d02140`). One Ghidra MCP decompile of `FUN_00d02140` may raise the `VarName` match to ORIGINAL CLIENT VERIFIED (static). If the MCP is down, keep STRONGLY INFERRED; that is acceptable.
  - (b) Path: from `python -I tools/kismet_extractor.py KIS-abilities_human.upk --graph`, for sequence #2623 (and #2622 if (c) rejects #2623), name the Switch or Union that selects the branch, and the NVP and value that reach #1441 (`one_shot_anim`) or #1444 (`oneShotAnim`) and not #1442 (`sShotgunPump`).
  - (c) Side effects (rule 6, no borrowing): on that branch, list each emitter, sound, recoil and PlayBIE op and the default of the variable that feeds it. A named variable with no default draws nothing unless an NVP sets it, which is fine. A literal humanoid or weapon asset is not. When no NVP can clear it, the verdict is `not usable (draws <asset>)`.
  - (d) Per body: if (b) and (c) pass, the attack verdict is `server route exists (KIS-abilities_human.KIS-superAbilityGeneral)` (or `...CDEffectSource`). Evidence: STRONGLY INFERRED. Write § 4: the event the body's attack fires today (event set and event, from the seeds behind sequences 3100 and 3120-3122; assign no ids), `kismet_script_name`, and every NVP. That includes `one_shot_anim` set to the body's own clip from its AnimSet: 71 `Attack1` (and `RAttack1` for its ranged attack), 73 `sMAttack1`, 75 `Attack1`, 76 `sAttack1`, plus the path-selecting NVPs from (b).
- R4. No `UNRESOLVED` attack verdict for 71, 73, 75 or 76. If R3 fails for a body, its verdict is `client patch required (D-NM10)`, with edit (a) in § 5's per-edit form. The edit sets `CachedNodeNames` on the BodySet, read value `absent`, wanted `(Playback)`, variant `NameArray`, K packet NM-K05. Lenny takes two rows (#78 and #79). Give the blast radius as "this body only". Also write a separate § 5 sub-table, "Standby (NM-V03 fallback, not for the NM-K05 gate)", with the same edit (a) rows for every body whose verdict is a server route, so a failed live check needs no new RE pass. AMBRat 74 gets no edit: it has no attack or hit clip, and death already plays.
- R5. Cosmetic and stale text:
  - Apply review-3 N1 (the dangling "(b)" on the old line 66) and N2 (the line count in the Status line above).
  - In § 2 rows 2, 4, 7 and 12, replace "body AnimSet check not made" with the result from § 6 (for example, `sMAttack1` is present only in Lenny).
  - Rewrite the § 7 probe line for an unpatched client: ScavDog `one_shot_anim=sAttack1`, Lenny `one_shot_anim=sMAttack1` as the control. The current line uses `sMAttack1` on ScavDog, which is absent from its AnimSet, so the probe could not tell route failure from a missing clip.
- R6. Answer O5 `yes`, `no` or `UNRESOLVED` per body from R3. Make § 3's status labels and § 7 match. Rewrite the Status, Left and Next step sections above to match. Run the CRLF step (rule 8) and check the line count (under 400).

### Then

- One fresh `packet-reviewer` runs the ruling check: scope this worktree, range `51a3a293c..HEAD`, spec = `work-packets-c1.md` § NM-C01 plus this ruling. Report: `.claude\reports\npc-combat-master\NM-C01-ruling-check.md`. The check is outside the 3-pass count. A result other than `ship` is a BlockedDecision for the owner.
- Ledger, applied by the orchestrator (not in this worktree): set the NM-C01 row to "Re-spec by ruling 2026-11-30". The NM-C14 and NM-K05 dependencies stay as written. NM-K05's gate copies only § 5's main table, never the Standby sub-table.
- No BlockedDecision is raised by this ruling.
