# Wave R1 ruling (wave review pass 1, verdict decision)

Architect ruling, 2026-11-30. Reviewed head `93db13ee5` on `npc-combat-master/r1-integration` (base `228cab1cc`). Inputs: `.claude/reports/npc-combat-master/waveR1-review-1.md`, `work-packets-r3b.md`, `README.md`, `owner-decisions.md`, `worknotes/NM-A19.md`, `NM-A22.md`, `NM-B10.md`, and the six R1 docs.

## Ruling summary

| Packet | Review said | Ruling | Kind |
|---|---|---|---|
| NM-A21 | fix (N3) | Apply N3 as written. NM-A11 is re-specced around A21's causes (D2). | accept as written + re-spec (A11, V01) |
| NM-A19 | ship | Ships. NM-A13 is closed (D3). | re-spec (A13, A20) |
| NM-A22 | fix (N5) | Apply N5 as written. NM-A23 enters the ledger in a new wave R2. The event count becomes eleven rows (D4). | accept-with-followup (NM-A23) + re-spec (A12, V04) |
| NM-B10 | fix (N6) | Apply N6 (a) to (f) as written. Do not wait for the coordinator: the ledger must match the evidence on the branch that ships it. | accept as written |
| NM-D20 | fix (N2, N4, N7) | Apply all three as written. OD-5 is the right owner decision for the AnimSet addition (checked: `## OD-5 A client patch outside the approved set (NM-K09 cuts)`). | accept as written |
| NM-D21 | decision (N1, D1) | Apply N1 as written. D21-2 is met as "no edit list proven sufficient, settling evidence named". The settling evidence goes to a new packet, NM-D22. NM-K07's edit list comes from D22's verdict (D1). | accept-with-followup (NM-D22) + re-spec (K07) |

No owner decision is raised now. OD-5 may be raised later at the NM-K07 gate, only if NM-D22 finds no data route (case (c) below).

## Cross-packet contradictions: which claim wins

1. **Status label for a seed or code read.** A21 writes `Current Cimmeria runtime observed` and D20 writes `Current Cimmeria implementation` for the same kind of read that B10 and A22 call `Not tested`. **B10 and A22 win.** C2 is a closed list. "Runtime observed" claims a run, and "Current Cimmeria implementation" is an evidence class, not a status. A read of a seed or code without running it is `Not tested (<seed|code> read)`. N2 and N3 apply this.
2. **Status label for a static decompile read.** D21 writes `Original client code verified (static)`. D20 and A19 write `Original behavior verified (static)`. **D20 and A19 win.** Their label is in the C2 list; D21's label is not. N1 applies this.
3. **Export index base.** D20 counts 0-based (`upk_info`); B10 counts 1-based (the B10 spec says "source export (1-based)"). **Both are valid when the base is stated.** Every export number must say its base. D21 already gives both bases. N7 fixes the memory note, which gave none. NM-A23, NM-D22 and the K07 gate give both bases.
4. **Does the beam survive player death?** A22 row 2 says the beam persists, because death toggles `BSF_Dead` on the same pawn. D21 Q5 lists the BSF_Dead handlers as unread. **D21 wins on the evidence:** the handlers that decide it were not read. A22's row stays STRONGLY INFERRED, with the unread source named (N5). NM-A23 reads the handlers once for both docs.
5. **D-NM27 as an approval.** D20 says the Ribbon AnimSet addition is "a K-packet patch under D-NM27". **README D-NM27 wins.** It is the architect's patcher-operation ruling, not an owner approval of a new client edit. N4 routes the edit to OD-5.
6. **D-NM31 condition.** The ledger says D-NM31 and OD-3 fall away "if B10 finds original blocking". **The NM-B10 ruling wins.** B10 verified the script default only, so the condition is neither met nor cleared. N6 applies the three-case rule.
7. **OD-4 label against B10's RECONSTRUCTED (review D5).** Both stand, for different values. A radius read from a body's own physics asset and used as its gameplay radius may be offered as STRONGLY INFERRED under OD-4. A value B10 derived (spacing, scaled extent) stays RECONSTRUCTED. The NM-B04 gate applies this; there is no doc edit now.

## Rulings on the review's Not-fixed items

- **D1 (NM-K07 edit list): accept-with-followup + re-spec.** D21's step 6 leaves one candidate inside the patcher, O11b: set `bShareParentAnimTree` true in export #43's BodySocket (0-based; 1-based 44). Two questions stand behind it: Q2, whether the top and bottom skeletons share bone names, and Q5, whether a BSF_Dead or tick path already stops the top mesh. A cheaper route may also exist (Q1, the six other `FUN_00dcf220` callers). These are static reads, so K07 waits on a new packet, NM-D22 (wave R2), not on the owner. O11b is a data edit to the Twilla package. It stays inside D-NM10 under the D-NM27 operation rule (README:101: "every operation stays inside D-NM10 and D-NM24"). O11c is a client code change; it goes to OD-5 only if D22 finds no data route. O11a and O11d stay dropped. NM-D12a stays conditional, as the NM-D12 ruling says.
- **D2 (NM-A11 with the UAT weapon): re-spec.** A21-3 is UNRESOLVED, and A11 must not wait on it. A11's tests follow A21 § 4 (the test map) with named seed items. The UAT weapon becomes optional input for V01-5a only. If the orchestrator wants it, ask the tester or read the colo telemetry for build 3f87b7e1 (A21 § 5). That does not block A11. Cause 1 (594 has no event set) is not fixed in A11: there is no evidence for which set to bind (A21 open item 3), and an evidence-free binding is a reconstruction for the owner. If V01-5b then shows no swing, the orchestrator raises the binding as an owner item. Cause 3 (body-radius reach) belongs to NM-B04. A21 open item 1 (client melee selection, Ghidra) is not cut now. If V01-5a still fails after A11, the architect cuts it as NM-A24.
- **D3 (NM-A13 has no fix left): re-spec to close.** A13's own gate rule applies (work-packets-a2.md § NM-A13 Gate): A04's differences do not separate PASS from FAIL (A19 L126), and A19 leaves no server avoidance:
  - F-S1 (overrides only 1..5) already holds. The type enforces it: `AggroProfile.override_level: Option<MobAggression>`, and `MobAggression::from_level` rejects values outside 1..=5. Every send site uses `.level()`. The test `levels_round_trip_and_follow_the_enum_direction` in `crates/entity/src/cell_entity/aggression.rs` pins it.
  - F-S2 and F-S3 are dropped.
  - F-S5 rules out S4-S6.
  - F-S4 belongs to NM-D15.

  A19 is the client-side finding that `work-packets-a1.md:181` requires before the server candidate may close. NM-A13 is therefore Done, as "client-side, NM-K06 and NM-A20". A server cause that a later NM-V03 TF row shows becomes its own NM-A20 cut, done by rust-gameserver-dev.
- **D4 (NM-A23 not in the ledger; ten vs eleven events): accept-with-followup.** NM-A23 enters the ledger as the NM-A22 ruling defined it, with one addition: it also reads the BSF_Dead handlers `0x00e6e330` and `0x00e791d0`, which decide A22 row 2 and D21 Q5 alike. A23 and D22 both need the SGW Ghidra project, so they form wave R2 and run in sequence (A23, then D22). D22 cites A23's BSF_Dead answer. A21 open item 1 is not folded in (see D2). The count becomes eleven rows: "respawn" splits into 7a (Beacon) and 7b (player). Rows 2 (player death), 7b and the witness case of NM-A12 wait on NM-A23. The other nine rows may go ahead server-side as STRONGLY INFERRED.
- **D5:** ruled in contradiction 7; there is no edit now.
- **D6 (R1 row statuses):** the coordinator's job at wave close-out. This ruling adds only the new rows (NM-A23, NM-D22, D-NM32) and the A13 status, because both are ruling outcomes.
- **D7:** stands as the NM-B10 ruling left it. Ops files the two issues (`upk_parser.py` bool tags, NameBook test race); nothing goes on this branch.

## Implementer: one fresh documentation-writer, worktree r1-integration

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\r1-integration`, branch `npc-combat-master/r1-integration`, on top of this ruling commit. PowerShell only, never Bash. Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\r1-integration;`. No stash, prune, push, amend or rebase. No lane run: no crate is touched.
2. Apply review-1 notes N1, N2, N3, N4, N5 and N7 exactly as written in `.claude/reports/npc-combat-master/waveR1-review-1.md`, and run each note's verify.
3. Apply N6 (a) to (f) as written. For (e), add the row to the NM-B09 Acceptance list as a new item after (b).
4. Apply the edits in "Ledger and spec edits" below, exactly as written. Line numbers are at head `93db13ee5`; match on the quoted text, not on the number.
5. Keep CRLF on every `docs/` file. After editing, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))` with the absolute path. Do not use Get-Content or Select-String on the files; use `git grep`. The agent-memory file (N7) keeps the line ending it has now.
6. Run every verify listed under "Verify" and paste the output into the report.
7. Make one commit and add files by explicit path. Subject: `docs(npc-combat-master): wave R1 review fixes and ruling edits`. End with the attribution lines from your brief. Report: `.claude/reports/npc-combat-master/waveR1-fix-1.md` (sections: Summary, Changes, Checks run with results, Open items). Return one line: `waveR1-fix-1 <done|blocked|failed> <sha|-> <report-path>`.

### Ledger and spec edits

**E1. `work-packets-r3b.md` line 5:** replace `(NM-A19, A21, A22, B10, D20, D21, F07, E16, E17)` with `(NM-A19, A21, A22, B10, D20, D21, A23, D22, F07, E16, E17)`.

**E2. `work-packets-r3b.md`:** insert the block in § "Wave R2 text" below after the line `**Rules.** The shared block above, with `<ID>` = `NM-D21`.` (line 120), before the next `## ` heading, with one blank line on each side.

**E3. `work-packets-r3b.md` line 200 (NM-A20):** replace `Server avoidances go to NM-A13's gate instead.` with `A server cause gets its own A20 cut (agent rust-gameserver-dev); NM-A13 is closed (wave-R1 ruling, worknotes/waveR1.md).`

**E4. `work-packets-r3b.md`, amendment rows.** Replace the second cell of each row:

- NM-A11 (line 208): `Depends also on NM-A21 merged. The fix follows A21's ranked causes (re/player-melee-path.md § 3), not a range change alone; NM-A03's ranged guard test stays and must still pass. Scope at gate: cause 2, right-click on a target in melee reach with an item that has an event-6 binding fires that binding, as the legacy fallback A21 cites (SGWPlayer.py:1169-1171) gives it; the gate quotes those lines, labels the rule EARLIEST LEGACY DATA / Reconstructed, and keeps today's behaviour, marked UNRESOLVED, for any case the lines do not decide (a ranged item in contact, a melee item out of reach). Not in scope: cause 1 (no event set is bound to 594: no evidence, A21 open item 3; if V01-5b shows no swing the orchestrator raises the binding as an owner item), cause 3 (body-radius reach is NM-B04's), cause 4 (lab, after client RE). Tests through the real use-ability request handler (the hostile_attack.rs right-click path), from A21 § 4: item 55 (708) and item 21 (595) right-click in reach fire their event-6 ability; item 2699 (733) likewise; a ranged item in contact and a melee item out of reach per the rule above; unarmed 594 accepted; two presses 0.5 s apart, the second refused. Revert proof: with the fix reverted, the item-55 test gets NoRangedAttack and fails. No UAT-weapon test: A21-3 is UNRESOLVED and does not block A11.`
- NM-A12 (line 209): `Depends also on NM-A22 merged; rows 2 (player death) and 7b (player respawn) and the witness case also on NM-A23 merged (wave R2). Acceptance covers the beam and the circles separately, for the eleven rows of re/beacon-circles.md § 4: NPC death, player death, target loss, disengage, leash reset, despawn, Beacon respawn (7a), player respawn (7b), interruption, cancellation, expiry. Each row is exercised by a test (C16 rule 4). Ending the server effect is not enough: the row needs the client end packet or event A22 names. Until A23 merges, the other nine rows may proceed server-side as STRONGLY INFERRED and claim no verified client behaviour.`
- NM-A13 (line 210): `Closed by the wave-R1 ruling (worknotes/waveR1.md) under its own gate rule: client-side, NM-K06 and NM-A20. A19 leaves no server fix: F-S1 (overrides only 1..5) already holds by type (MobAggression::from_level rejects values outside 1..=5) and is pinned by levels_round_trip_and_follow_the_enum_direction in crates/entity/src/cell_entity/aggression.rs; F-S2 and F-S3 are dropped; F-S5 rules out S4-S6; F-S4 (Ashrak seed) is NM-D15's. NM-C12's pending NM-A13 row reads "client-side, NM-K06 / NM-A20". A server cause a later NM-V03 TF row shows becomes an NM-A20 cut.`
- NM-K07 (line 226): `Depends also on wave K0 (NM-K15 for the U6/U7 struct-array write), NM-D21 and NM-D22 merged. Edit list at the gate from NM-D22's verdict on re/twilla-upper-half.md step 6: (a) O11b, bShareParentAnimTree true in export #43's BodySocket element 0 (0-based upk_info; 1-based 44); (b) the data-only edits of a FUN_00dcf220 route D22 found; (c) no data route: the gate raises OD-5 as a BlockedDecision (client code change, O11c) and NF-19's upper half stays a Known limitation until the owner rules. O11a and O11d are not used. (a) and (b) are data edits to the Twilla package, inside D-NM10 (D-NM27 operation rule). K07-1 reads "every edit of the gate's edit list is present in the patched export". Acceptance adds: upper-half idle, melee, ranged and death; cancellation; both halves in sync; effect cleanup.`
- NM-V01 (line 228): replace `V01-5a (the UAT weapon, A21-3, by right-click through the client)` with `V01-5a (a melee weapon by right-click through the client, in contact with the NPC: item 55 (ability 708) or item 21 (595); the tester's own weapon instead if the orchestrator has learned it before the run, A21-3)`, and append to the cell: ` NM-A13 has no server part (closed, wave-R1 ruling); the target-frame rows are V03's.`
- NM-V04 (line 231): replace `the ten cleanup events of NM-A12` with `the eleven cleanup rows of NM-A12 (re/beacon-circles.md § 4)`.

**E5. `work-packets-a2.md` line 140:** replace `NM-A12, NM-A13, NM-A14, NM-A18 (NM-A18 tests NM-A10's gate)` with `NM-A12, NM-A14, NM-A18 (NM-A18 tests NM-A10's gate; NM-A13 was closed by the wave-R1 ruling)`.

**E6. `work-packets-k1.md` line 90:** replace `NM-A13 cut (so the server half and this client half do not overlap)` with `NM-A13 closed by the wave-R1 ruling (no server half; K06 and NM-A20 carry the fix)`.

**E7. `README.md`:**

- Row NM-A11 (line 135), Depends cell: `NM-A03, NM-A21 merged (r3b amendment, re-specced by the wave-R1 ruling)`.
- Row NM-A12 (line 136), Depends cell: `NM-A05, NM-A09, NM-A22 merged (r3b amendment); rows 2, 7b and the witness case also NM-A23 (wave R2)`.
- Row NM-A13 (line 137): Status `Done`; Depends cell `closed at gate: client-side, NM-K06 and NM-A20 (wave-R1 ruling)`.
- After row NM-D21 (line 148), insert two rows:
  - `| [NM-A23](work-packets-r3b.md#nm-a23-beacon-emitter-end-and-bsf_dead-handlers-engine-side-re) | Beacon emitter end and BSF_Dead handlers, engine side (RE) | R2 | BlockedDependency | wave R1 merged | NF-03, NF-11, NF-19 |`
  - `| [NM-D22](work-packets-r3b.md#nm-d22-twilla-top-tree-fun_00dcf220-callers-bone-names-and-the-anim-tick-call-re) | Twilla top tree: FUN_00dcf220 callers, bone names and the anim-tick call (RE) | R2 | BlockedDependency | NM-A23 merged into r2-integration | NF-19 |`
- Row NM-K06 (line 237), Depends cell: replace `NM-A13 cut` with `NM-A13 closed (wave-R1 ruling)`.
- Row NM-K07 (line 242), Depends cell: replace `NM-D12, NM-D21, NM-C03 merged` with `NM-D12, NM-D21, NM-D22, NM-C03 merged`.
- After decision row D-NM31 (line 105), insert: `| D-NM32 | Wave-R1 ruling: close NM-A13, re-spec NM-A11 and NM-K07, add wave R2 (NM-A23, NM-D22). | Decided (architect) | [worknotes/waveR1.md](worknotes/waveR1.md). NM-A13 closes client-side (NM-K06, NM-A20): A19 leaves no server fix. NM-A11 tests follow A21 § 4, not the UAT weapon (A21-3 UNRESOLVED). NM-K07's edit list follows NM-D22's verdict: O11b, a FUN_00dcf220 route, or OD-5. NM-A12 counts eleven rows; rows 2, 7b and the witness case wait on NM-A23. |`
- Waves table, row A3 (line 261): Packets `5`; Starts after `A1, A2, B2 and R1 merged (R1 feeds A11 and A12; A12 rows 2, 7b and the witness case also wait on R2); G0 merged; each reserved fix spec written at gate`; Merge order `NM-A10, A11, A12, A14, then A18`.
- Waves table, after row R1 (line 262), insert: `| R2 | 2 | Wave-R1 follow-ups: Beacon emitter end and BSF_Dead handlers, Twilla top-tree callers and bone names (docs only; Ghidra, one at a time) | R1 merged | `npc-combat-master/r2-integration` (`nm-r2-int`) | NM-A23, then D22 |`. The branch and worktree names keep their own backticks, as in the R1 row.
- Waves table, row K2 (line 283), Starts after: `K1a and K0 merged; NM-D12, NM-D21 and NM-D22 merged (K07)`.

**E8. `work-packets.md`:** the same changes in its tables.

- Waves: A3 (line 176), insert R2 after R1 (line 177), K2 (line 198). Same cells as E7.
- Packets: NM-A11 (223), NM-A12 (224) and NM-A13 (225), with the same Depends and Status as E7 (Agent unchanged). NM-K06 (325) and NM-K07 (330), with the same Depends edits.
- After row NM-D21 (236), insert:
  - `| [NM-A23](work-packets-r3b.md#nm-a23-beacon-emitter-end-and-bsf_dead-handlers-engine-side-re) | Beacon emitter end and BSF_Dead handlers, engine side (RE) | R2 | game-archaeology-specialist | BlockedDependency | wave R1 merged |`
  - `| [NM-D22](work-packets-r3b.md#nm-d22-twilla-top-tree-fun_00dcf220-callers-bone-names-and-the-anim-tick-call-re) | Twilla top tree: FUN_00dcf220 callers, bone names and the anim-tick call (RE) | R2 | game-archaeology-specialist | BlockedDependency | NM-A23 merged into r2-integration |`

### Wave R2 text (E2, insert verbatim)

```markdown
## Wave R2: wave-R1 follow-ups (RE, docs only)

Two RE packets from the wave-R1 ruling ([worknotes/waveR1.md](worknotes/waveR1.md)). Integration branch `npc-combat-master/r2-integration`, worktree `nm-r2-int`, cut from `origin/main` once the wave-R1 PR merges. NM-A23 runs first. NM-D22 starts after NM-A23 is merged into the integration branch, because both use the SGW Ghidra project (one session at a time) and D22 cites A23. Merge order: NM-A23, D22. One PR. The outputs feed the NM-A12 gate (rows 2, 7b and the witness case) and the NM-K07 gate.

Ghidra lock rule for both packets: before the first Ghidra step, check that the SGW project is free, per the `re-lookup` skill. If `SGW.lock` is held, never delete it. Finish the steps that need no Ghidra, commit, and return `<ID> blocked <sha> <report-path> reason=ghidra-locked at=step <n>`.

### NM-A23 Beacon emitter end and BSF_Dead handlers, engine side (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: R2. Status: BlockedDependency until wave R1 merges, then Ready. Depends: wave R1 merged. `<wt>` `nm-a23`, `<int>` `r2-integration`.
- Branch `npc-combat-master/a23-beacon-emitter-end` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a23-beacon-emitter-end nm-a23`).
- Commit subject: `docs(re): Beacon emitter end and BSF_Dead handlers (NM-A23)`. Findings: NF-03, NF-11, NF-19. Docs rows: Analysis: `re/beacon-emitter-end.md` (new, under 250 lines), and status cells in `re/beacon-circles.md` (step 6).

**Goal.** `re/beacon-circles.md` (NM-A22) leaves the beam's end open for row 2 (player death), row 7b (Release) and the witness case: nobody has read how a spawned emitter attached to a pawn ends. `re/twilla-upper-half.md` (NM-D21) Q5 needs the same BSF_Dead handlers. One read answers both.

**Steps.** The steps that need no Ghidra come first.

1. Item 8: with `tools/upk_parser.py`, decode `Targets` and the link wiring (`InputLinks`, `OutputLinks`, `VariableLinks`) of `SeqAct_ToggleHidden` #2149 in `KIS-SA_Effect_Target`.
2. Item 7: decode the `Str-BeaconDeath` emitters (`Straegis-VFX` export #35105): `ParticleModuleRequired` (`EmitterLoops`, `EmitterDuration`) and the material of each emitter.
3. Item 3: read the `EmitterLoops` and `bUseLocalSpace` defaults of `Default__ParticleModuleRequired` in `SGWGame\Content\FRScript\Engine.u`. Known defect: `read_export_properties` loses sync on inline-value bool tags (NM-B10 ruling). Read bool values from the raw tag bytes and say so.
4. Items 1 and 2 (Ghidra, SGW.exe): read `USeqAct_SpawnEmitter__vfunc_84` at `0x006ba5c0` (the `EmitterLifeSpan > 0` branch and the attach call) and the destroy path for actors attached to a destroyed base.
5. Ghidra: read the BSF_Dead handlers `0x00e6e330` and `0x00e791d0`. Does either stop or detach an attached emitter, or stop an attached skeletal mesh component's animation?
6. In `re/beacon-circles.md`, update the status cell of each answered item in § 5, linking the new doc. Change the Beam cell of § 4 rows 2 and 7b only if step 4 or 5 settles it. Change no other cell.

**Acceptance.**

- A23-1: items 1, 2, 3, 7 and 8 and the BSF_Dead question each have an answer with an evidence class and a status label, or are UNRESOLVED with a C15 status and the next source. Every export number states its base.
- A23-2: a paragraph headed "For NM-A12" says which of row 2, row 7b and the witness case are now decided, and which stay BlockedDependency.
- A23-3: a paragraph headed "For NM-D21 Q5" gives the BSF_Dead answer, for NM-D22 to cite.

**Rules.** The shared block above, with `<ID>` = `NM-A23`, plus the Ghidra lock rule of this wave. No lab.

### NM-D22 Twilla top tree: FUN_00dcf220 callers, bone names and the anim-tick call (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: R2. Status: BlockedDependency until NM-A23 is merged into `r2-integration`, then Ready. Depends: NM-A23 merged into `r2-integration`. `<wt>` `nm-d22`, `<int>` `r2-integration`.
- Branch `npc-combat-master/d22-twilla-top-tree` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d22-twilla-top-tree nm-d22`).
- Commit subject: `docs(re): Twilla top tree callers and bone names (NM-D22)`. Findings: NF-19. Docs rows: Analysis: `re/twilla-top-tree.md` (new, under 250 lines), and cells in `re/twilla-upper-half.md` (step 5).

**Goal.** NM-D21 found no K0-tool edit list proven sufficient for NM-K07 (`re/twilla-upper-half.md` step 6). The only candidate inside the patcher is O11b: `bShareParentAnimTree` true in export #43's BodySocket (0-based; 1-based 44). O11b depends on two questions: Q2, whether the two skeletons share bone names, and Q5, whether a BSF_Dead path already stops the top mesh. A cheaper route exists if another caller of `FUN_00dcf220` passes an attached tree (Q1). This packet settles these questions for the K07 gate.

**Steps.**

1. Q2 (no Ghidra): read the bone tables of the top and bottom skeletal meshes in `MOB_TwillaTree.upk` through the lane (`upk_info` or `cimmeria-upk-objects inspect-export`). List the bones that the top tree's nodes and the top mesh's skin use, and say whether each exists by name in the bottom skeleton.
2. Q5: cite NM-A23's "For NM-D21 Q5" paragraph in `re/beacon-emitter-end.md`. Re-read the handlers only if A23 left them UNRESOLVED for a reason this packet can fix.
3. Q1 (Ghidra): read the six other callers of `FUN_00dcf220`: `0x00dcc470`, `0x00dcc930`, `0x00dccfb0`, `0x00dcd0b0`, `0x00dcd160` and `0x00dcd630`. For each, record which tree it passes (the main tree or an attached component's tree), what triggers it (a script op or a native event), and whether a data-only edit can reach it.
4. Q4 (Ghidra): read `0x00608320`. Is it the anim tick or the component refresh, and do frozen meshes skip it?
5. Write one verdict for the NM-K07 gate:
   - (a) O11b holds: the bones match and Q5 finds no stop. The edit list is O11b.
   - (b) A Q1 route exists. The edit list is the data-only edits that use it.
   - (c) Neither holds: there is no data route.

   Then update the Q1, Q2, Q4 and Q5 cells of `re/twilla-upper-half.md` § Open questions, and the last cell of its O11b row, with a link to the new doc.

**Acceptance.**

- D22-1: Q1, Q2 and Q4 each have an answer with an evidence class and a status label, or are UNRESOLVED with a C15 status and the next source. Q5 is cited from NM-A23.
- D22-2: the verdict (a), (b) or (c), with its evidence. For (a) and (b), the edit list is in the K11 row format, with export numbers in both bases.

**Rules.** The shared block above, with `<ID>` = `NM-D22`, plus the Ghidra lock rule of this wave. No lab.
```

### Verify (run from the worktree root; paste the output)

- The verifies of N1 to N7 in the review.
- `git grep -n "ten events\|ten cleanup events" -- docs/analysis/npc-combat-master/work-packets-r3b.md` returns nothing.
- `git grep -n "UAT weapon's item" -- docs/analysis/npc-combat-master/work-packets-r3b.md` returns nothing.
- `git grep -n "NM-A13's gate\|NM-A13 cut" -- docs/analysis/npc-combat-master/work-packets-r3b.md docs/analysis/npc-combat-master/README.md docs/analysis/npc-combat-master/work-packets.md docs/analysis/npc-combat-master/work-packets-k1.md` returns nothing.
- `git grep -c "NM-A23" -- docs/analysis/npc-combat-master/README.md docs/analysis/npc-combat-master/work-packets.md docs/analysis/npc-combat-master/work-packets-r3b.md`: each file has at least 2.
- `git grep -n "^### NM-A23 \|^### NM-D22 \|^## Wave R2" -- docs/analysis/npc-combat-master/work-packets-r3b.md` returns 3 lines.
- `git grep -n "^| D-NM32 \|^| R2 " -- docs/analysis/npc-combat-master/README.md` returns 2 lines. `git grep -n "^| R2 " -- docs/analysis/npc-combat-master/work-packets.md` returns 1.
- `git grep -n "NM-D22" -- docs/analysis/npc-combat-master/work-packets-r3b.md`: the K07 amendment row is among the hits.
- `git ls-files --eol` shows `w/crlf` for every edited `docs/` file. Each file has 0 bare LF: `([regex]::Matches([IO.File]::ReadAllText('<abs path>'), '(?<!\r)\n')).Count`.
- `git diff --stat HEAD~1` lists only README.md, owner-decisions.md and the work-packets files a2, b, k1, r3b, r3c and work-packets.md, plus the four `re/` docs (twilla-upper-half, ashrak-weapon, player-melee-path, beacon-circles) and the agent-memory note. The file count is 13.
- `work-packets-r3b.md` is under 500 lines.

## Ruling check

Yes, a light one. One fresh packet-reviewer checks only the fix commit against this note (the E1 to E8 texts, N1 to N7, and the verify list). It writes `.claude/reports/npc-combat-master/waveR1-ruling-check.md` and returns `ship` or `fix`. No new findings are accepted. On `ship`, the coordinator sets the R1 row statuses (D6) and ops opens the wave-R1 PR from `npc-combat-master/r1-integration` (one PR). On `fix`, the note goes back to the architect, not to a second review pass.

## Implementer type

documentation-writer: the work is docs and ledger edits only, with no code or tests. Wave R2's packets go to game-archaeology-specialist, one after the other, after the wave-R1 PR merges.

## Correction (architect, 2026-12-01)

The NM-A11 and NM-V01 replacement texts above name items 55 (708) and 21 (595) as melee weapons that fire their event-6 ability in reach, with "item 55 gets NoRangedAttack" as the revert proof. The A11 gate found that both items also bind a ranged ability on event 7 (`items_event_sets.sql:3995,3997` and lines 17, 19) and fire RANGED today and after the fix. The melee-only seed items are 2699 Fists (733) and 3325 Combat Knife (740); A11's tests, its revert proof and V01-5a use those. The ruling text above is kept as written; the live rows are [work-packets-r3b.md](../work-packets-r3b.md) (corrected) and [work-packets-gate1.md § NM-A11](../work-packets-gate1.md#nm-a11-right-click-fires-the-weapons-melee-binding).
