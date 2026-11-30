# NM-D22 ruling (review pass 1, verdict decision)

Architect ruling, 2026-11-30. Reviewed commit `ea46de3db` on `npc-combat-master/r2-integration`. Inputs: `.claude/reports/npc-combat-master/NM-D22-review-1.md` (N1-N6, Not fixed), `NM-D22-coder.md`, `re/twilla-top-tree.md`, `re/twilla-upper-half.md`, `work-packets-r3b.md` (NM-D22, NM-K07 amendment), `worknotes/waveR1.md`, `owner-decisions.md`, README D-NM10, D-NM27 and D-NM32, and `docs/reverse-engineering/findings/npc-ranged-weapon-fx-native.md` § Q1.

**Kind: accept-with-followup.** D22 is accepted with fixes. Its verdict is recorded as **(d) UNRESOLVED, with one candidate data route (O11e)**. A new RE packet, **NM-D23** (wave R3), reads the three unread links. NM-K07 stays BlockedDependency on D23. No owner decision is raised now; OD-5 is a conditional gate at NM-K07.

## Ruling 1: (d), not (b); what gates NM-K07

**(d) wins.** The D22 spec defines (b) as "a Q1 route exists" and (d) as "neither a data route nor its absence is established, so the K07 decision stays gated on the named missing evidence". D22 verified the play-op half statically: every `FUN_00dcf220` caller uses the tree of the mesh its Kismet `Target` resolves to (`FUN_00dca410`). The other half, a Kismet variable that holds Twilla's top component, rests on three links nobody has read:

1. whether `variant+0x2c` (stride 0x50) is the BodySocket array of `MOB_TwillaTree` #43 (0-based; 1-based 44);
2. whether Twilla's top component sits in a `pawn+0x3c4` record whose active variant (selected by `pawn+0x3c0`, writer UNRESOLVED in `npc-ranged-weapon-fx-native.md` § Q1) carries that entry;
3. which value `FUN_00dca220` writes to `Mesh` inside `FUN_00dcb710`.

`npc-ranged-weapon-fx-native.md` § "What this means for an NPC" says a slot node sees the appearance's `WP-*` component, "nothing else". Until link 2 is read, Twilla's `Weapon`/`TopSocket` entry reaching that list is an inference against a recorded finding. A route that hangs on three unread links has not been shown, so it is not (b). It is not (c) either: nothing shows the route fails. The O11e rows stay in the doc as a **candidate** edit list, not as the gate's list.

**What gates K07: a new packet, not an indefinite BlockedDependency.** All three links are static reads (one call site, one appearance-apply path, one package struct), so they need a short RE packet, not the owner and not the lab. NM-D23 is written in `work-packets-r3b.md` § Wave R3 by this ruling. Ghidra is allowed for that packet only. It also reads the three export numbers D22 left for K07 (O11e-2's donor, the source op of #1362, #1362's `Target` variable) and checks two cheap alternatives: a Kismet placement inside the Twilla package, and any other op that writes an attached component into an object variable (xrefs of `FUN_0060ae80`).

D23 is a one-packet wave R3, cut from `origin/main` after the wave-R2 PR merges: one PR. It is not appended to wave R2, because the NM-A12 gate is waiting on NM-A23, and R2 should ship without waiting on a third Ghidra session. NM-K07 also waits on wave K0 (NM-K12, K13, K15), so D23 adds no delay to K07.

**The K07 gate after D23:**

- (b): the O11e rows with every export number in both bases. Scope rule below.
- (c): no data route. OD-5 is raised for O11c (client code), as before.
- (d): if a link is still UNRESOLVED after D23, only a runtime check is left. The gate may build O11e as a **lab candidate only**. It must pass a lab-load, V04-4, and one humanoid and one creature control death before it enters any manifest. A failed grade turns the verdict into (c). There is no third RE packet on these links.

## Ruling 2: the shared-package edit is outside D-NM10 and raises OD-5 (conditional)

D-NM10 (owner, 2026-11-29) approves "client patch for creature CachedNodeNames (Twilla, Ancient Drone, bodies without one-shot nodes)". The wave-R1 ruling read it as covering data edits to the Twilla package (O11b), under the D-NM27 operation rule. O11e edits `KIS-abilities_human.upk`, the shared death sequence that runs on every humanoid and creature death. That is a different package with a campaign-wide blast radius. It is not a Twilla patch. D-NM27 is the architect's patcher-operation ruling. Its premise is "every operation stays inside D-NM10 and D-NM24", so it cannot widen a package's scope (waveR1.md contradiction 5). OD-5, "a client patch outside the approved set", is the owner decision that applies.

**Gate rule (conditional):** at the NM-K07 gate, if the final edit list touches any package other than `MOB_TwillaTree.upk`, the gate raises OD-5 as a BlockedDecision for that package before K07 starts. On a refusal, NF-19's upper half stays a Known limitation, and O11e is recorded in `client-patch-requirements.md`. If D23 finds a Twilla-package-only placement, OD-5 is not raised for it. OD-5 is raised for O11c in case (c) as already ruled. Nothing is raised now. D-NM27 is not treated as an owner approval anywhere in this ruling.

## Ruling 3: review notes

| Note | Ruling |
|---|---|
| N1 | **Amend** to verdict (d) and point to NM-D23. Text in § Fix text, N1. |
| N2 | **Apply verbatim.** |
| N3 | **Apply verbatim.** Run its verify with `git grep`, not Select-String. |
| N4 | **Apply verbatim.** |
| N5 | **Amend**: the inserted paragraph and the O11c row say verdict (d) and NM-D23. Text in § Fix text, N5. |
| N6 | **Amend**: OD-5 is stated as the K07 gate rule. Text in § Fix text, N6. |
| N7 (new) | The agent-memory note says D22 "settles the NM-K07 gate route". Correct it (§ Fix text, N7). |

## Implementer: one fresh documentation-writer (Sonnet), worktree r2-integration

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\r2-integration`, on `npc-combat-master/r2-integration`, on top of this ruling commit. PowerShell only, never Bash. Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\r2-integration;`. No stash, prune, push, amend or rebase. No lane run: no crate is touched.
2. Another worker may be committing NM-A23 fixes here (`re/beacon-emitter-end.md`, `spawned-emitter-end-paths.md`). Never touch, stage or revert those files. Add your files by explicit path, never `git add -A` or `git add .`.
3. Apply N2, N3 and N4 exactly as written in `.claude/reports/npc-combat-master/NM-D22-review-1.md`. Apply N1, N5, N6 and N7 as given below, and E1 to E6. Match on the quoted text, not on line numbers (they are at `ea46de3db`).
4. CRLF on every `docs/` file. After editing a file, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))` with the **absolute** path. Use `git grep` for checks, never Get-Content or Select-String. The agent-memory file keeps its LF.
5. One commit. Subject: `docs(npc-combat-master): NM-D22 review fixes and ruling edits`. End it with the attribution lines from your brief. Report: `.claude/reports/npc-combat-master/NM-D22-fix-1.md` (sections: Summary, Changes, Checks run with results, Open items). Return one line: `NM-D22-fix-1 <done|blocked|failed> <sha|-> <report-path>`.

### Fix text

**N1 (amended), `re/twilla-top-tree.md`.**

- (a) Replace the line `**(b) A Q1 route exists. STRONGLY INFERRED, not tested live.**` with `**(d) UNRESOLVED, with one candidate data route (O11e). The play ops can reach TopPlayback when Target is the top component (Original behavior verified (static)). Whether ComponentSlotAttachment can hand that component to a Kismet variable for Twilla is UNRESOLVED (STRONGLY INFERRED at best). Not tested live.**`. Then add this new paragraph after it, with a blank line on each side: `Unread links that gate NM-K07: (1) whether variant+0x2c (stride 0x50) is the BodySocket array of MOB_TwillaTree #43 [44]; (2) the pawn+0x3c4 record and the pawn+0x3c0 selector that make Twilla's variant active, per npc-ranged-weapon-fx-native.md Q1 (the pawn+0x3c0 writer is UNRESOLVED there); (3) the value FUN_00dca220 writes to Mesh. C15: not-searched-exhaustively; next source: #43's BodySocket element bytes against the variant layout, and the FUN_00dca220 call site in FUN_00dcb710. [NM-D23](../work-packets-r3b.md#nm-d23-twilla-top-tree-the-three-componentslotattachment-links-re) reads them. Until NM-D23 merges, the O11e rows below are a candidate list, not the K07 gate's edit list; do not start K07 from them.`
- (b) Replace `Edit list, in the K11 op-row format.` with `Candidate edit list (not the gate's list until NM-D23 merges), in the K11 op-row format.`
- (c) Short answer item 5: replace the four lines from `5. **Verdict (b): a Kismet data route exists, STRONGLY INFERRED.** It is a` to `§ Verdict for the scope note the gate must rule on.` with:

  ```
  5. **Verdict (d): UNRESOLVED, with one candidate Kismet data route (O11e).**
     Three links are unread (§ Verdict); NM-D23 reads them. The candidate is a
     package edit with no client code change, but it lives in the shared
     `KIS-abilities_human.upk` death sequence, not in the Twilla package, so it
     needs OD-5 (§ Verdict, condition 1).
  ```

- (d) In the Q1 answer paragraph, replace `The route needs only Kismet data.` with `The route needs only Kismet data if the unread links in § Verdict hold (NM-D23).`
- (e) Replace condition 3, from `3. **The unread links** (O11e-2's donor` to `variable) are numbers to read at K07, not open design questions.`, with:

  ```
  3. **The unread export numbers** (O11e-2's donor, O11e-4's source op, #1362's
     `Target` variable) are read by NM-D23 with the three links above.
  ```

- (f) In `re/twilla-upper-half.md` § Open questions, Q1 cell: replace `the Kismet route is STRONGLY INFERRED.` with `the Kismet route is a candidate, conditional, links unread (verdict (d); NM-D23 reads them).`
- Verify: `git grep -n "3c4\|3c0" -- docs/analysis/npc-combat-master/re/twilla-top-tree.md` shows the new paragraph. `git grep -n "(b) A Q1 route\|Verdict (b)" -- docs/analysis/npc-combat-master/re/twilla-top-tree.md` returns nothing. `git grep -n "NM-D23" -- docs/analysis/npc-combat-master/re/` returns at least 4 lines.

**N5 (amended), `re/twilla-upper-half.md`.**

- O11c row: replace ``or a caller of `FUN_00dcf220` that passes an attached tree, not yet found)`` with ``or a caller of `FUN_00dcf220` that passes an attached tree: every caller does when its Kismet `Target` is the top component (NM-D22); whether data can bind it is open (NM-D23); see [twilla-top-tree.md § Verdict](twilla-top-tree.md#verdict-for-the-nm-k07-gate-step-5))``. In the same row, replace the last cell `owner decision (client code change)` with `OD-5, only if NM-D23 finds no data route (client code change)`.
- After the paragraph ending `cheaper route is a decompile of the six other `FUN_00dcf220` callers.`, insert with a blank line on each side: `NM-D22 update: the six callers were read. They reach TopPlayback only through a Kismet Target bound to the top component. The candidate edit list O11e-1..5 is in [twilla-top-tree.md § Verdict](twilla-top-tree.md#verdict-for-the-nm-k07-gate-step-5); its verdict is (d), UNRESOLVED, until NM-D23 reads three links. O11b is not to be used. The statements above that the callers are unread are superseded.`
- Short answer item 1: after `so a route is not excluded` insert ` (callers since read: NM-D22)`. Step 1: after `were not decompiled` insert ` (callers since read: NM-D22)`.
- Verify: `git grep -n "not yet found" -- docs/analysis/npc-combat-master/re/twilla-upper-half.md` returns nothing. `git grep -c "callers since read: NM-D22" -- docs/analysis/npc-combat-master/re/twilla-upper-half.md` is 2.

**N6 (amended), `re/twilla-top-tree.md` § Verdict, condition 1.** Replace the six lines from `1. **Scope.** The K07 gate text expects (a) and (b) to be data edits to the` to `edit, not O11c.` with:

```
1. **Scope.** The K07 gate text expected (a) and (b) to be data edits to the
   Twilla package. O11e edits `KIS-abilities_human.upk`, the shared death
   sequence used by every body. D-NM10 covers patches to the Twilla package,
   not this one, and D-NM27 does not decide scope. So an O11e edit list raises
   OD-5 (owner, "a client patch outside the approved set") at the K07 gate, as
   a BlockedDecision, before K07 starts. It is still a data edit, not O11c.
```

Verify: `git grep -n "architect ruling" -- docs/analysis/npc-combat-master/re/twilla-top-tree.md` returns nothing. `git grep -n "OD-5" -- docs/analysis/npc-combat-master/re/twilla-top-tree.md` returns at least 2 lines.

**N7 (new), `.claude/agent-memory/game-archaeology-specialist/twilla-top-tree-nm-d22.md`.** Replace `**Why:** settles the NM-K07 gate route; death Kismet lives in shared KIS-abilities_human, so any top-half death edit is outside the Twilla package (scope ruling needed).` with `**Why:** a candidate NM-K07 route only: verdict (d) per the NM-D22 ruling, with three links unread (variant+0x2c = BodySocket list, Twilla's pawn+0x3c4/0x3c0 variant, the value written to Mesh); NM-D23 reads them. The death Kismet lives in shared KIS-abilities_human, so a top-half death edit there is outside D-NM10: OD-5 at the K07 gate.` Keep LF.

### Ledger edits

**E1. `work-packets-r3b.md`, NM-K07 amendment row:** replace the whole second cell with:

`Depends also on wave K0 (NM-K15 for the U7 struct-array append; NM-K12 and NM-K13 for O11e's U4, U10 and U12), NM-D21, NM-D22 and NM-D23 merged. Edit list at the gate from the verdict in re/twilla-top-tree.md § Verdict (NM-D22, completed by NM-D23): O11b is not used (NM-D22: the skeletons share only SOCKET); (b) the O11e rows, with every export number read by NM-D23 in both bases; (c) no data route: the gate raises OD-5 as a BlockedDecision (client code change, O11c) and NF-19's upper half stays a Known limitation until the owner rules; (d) a link NM-D23 leaves UNRESOLVED: the gate builds O11e as a lab candidate only, which must pass a lab-load, V04-4 and one humanoid and one creature control death before it enters any manifest; a failed grade turns the verdict into (c). Package scope: an edit to MOB_TwillaTree.upk is inside D-NM10 (D-NM27 operation rule). An edit to any other package is outside D-NM10, and D-NM27 does not decide it. O11e as NM-D22 wrote it edits the shared KIS-abilities_human.upk death sequence, so in cases (b) and (d) the gate raises OD-5 as a BlockedDecision for that package before K07 starts; on a refusal NF-19's upper half stays a Known limitation, with O11e recorded in client-patch-requirements.md. O11a and O11d are not used. K07-1 reads "every edit of the gate's edit list is present in the patched export". Acceptance adds: upper-half idle, melee, ranged and death; cancellation; both halves in sync; effect cleanup; for an edit outside the Twilla package, one humanoid death and one creature death graded unchanged with the patch loaded.`

**E2. `README.md` D-NM32 row:** append to the third cell, after `rows 2, 7b and the witness case wait on NM-A23.`: ` Amended by the NM-D22 ruling ([worknotes/NM-D22.md](worknotes/NM-D22.md)): NM-D22's verdict is (d), UNRESOLVED, with one candidate route O11e in the shared KIS-abilities_human.upk death sequence; NM-D23 (wave R3) reads its three unread links; O11b is not used; an edit outside MOB_TwillaTree.upk is outside D-NM10 and raises OD-5 at the NM-K07 gate (D-NM27 does not decide scope).`

**E3. `README.md` tables.**

- After the NM-D22 packet row, insert: `| [NM-D23](work-packets-r3b.md#nm-d23-twilla-top-tree-the-three-componentslotattachment-links-re) | Twilla top tree: the three ComponentSlotAttachment links (RE) | R3 | BlockedDependency | wave R2 merged | NF-19 |`
- NM-K07 packet row, Depends cell: replace `NM-D12, NM-D21, NM-D22, NM-C03 merged` with `NM-D12, NM-D21, NM-D22, NM-D23, NM-C03 merged; OD-5 answered if the gate's edit list leaves MOB_TwillaTree.upk`.
- Waves table, after the R2 row, insert: ``| R3 | 1 | Wave-R2 follow-up: the three Twilla ComponentSlotAttachment links (docs only; Ghidra) | R2 merged | none: one packet, one PR, branch `npc-combat-master/d23-twilla-slot-links` (`nm-d23`) | NM-D23 |``
- Waves table, K2 row, Starts after: `K1a and K0 merged; NM-D12, NM-D21, NM-D22 and NM-D23 merged, and OD-5 answered if K07's edit list leaves the Twilla package (K07)`.

**E4. `work-packets.md`:** the same changes in its tables.

- After the NM-D22 packet row, insert: `| [NM-D23](work-packets-r3b.md#nm-d23-twilla-top-tree-the-three-componentslotattachment-links-re) | Twilla top tree: the three ComponentSlotAttachment links (RE) | R3 | game-archaeology-specialist | BlockedDependency | wave R2 merged |`
- NM-K07 row, Depends: the same replacement as E3.
- Waves: R3 after R2, and K2 Starts after, with the same cells as E3.

**E5. `owner-decisions.md`.**

- Summary row OD-5, last cell: replace `each NM-K09 cut` with `each NM-K09 cut; the NM-K07 gate when its edit list leaves MOB_TwillaTree.upk or needs client code (NM-D22 ruling)`.
- § OD-5, after the Recommendation bullet, insert: `- **NM-K07 case (NM-D22 ruling).** NM-D22's candidate route O11e edits the shared `KIS-abilities_human.upk` death sequence, which runs on every humanoid and creature death. It is raised only if NM-D23 leaves it the K07 route. The recommendation stays per patch; for this one, approve only with one humanoid and one creature control death graded unchanged with the patch loaded.`

**E6. Status cells:** none. The coordinator sets the NM-D22 status at wave close (waveR1.md D6).

### Verify (run from the worktree root; paste the output)

- The verifies of N1 to N6 above (N2, N3 and N4 as written in the review, with `git grep`).
- `git grep -n "NM-D23" -- docs/analysis/npc-combat-master/README.md docs/analysis/npc-combat-master/work-packets.md docs/analysis/npc-combat-master/work-packets-r3b.md docs/analysis/npc-combat-master/owner-decisions.md` shows the new rows in README.md and work-packets.md (packet, R3 wave, K07, K2), the K07 amendment row in work-packets-r3b.md, and the OD-5 row.
- `git grep -n "^| R3 " -- docs/analysis/npc-combat-master/README.md docs/analysis/npc-combat-master/work-packets.md` returns 2 lines.
- `git ls-files --eol` shows `w/crlf` for every edited `docs/` file. Each has 0 bare LF: `([regex]::Matches([IO.File]::ReadAllText('<abs path>'), '(?<!\r)\n')).Count`.
- `git diff --stat HEAD~1` lists only `re/twilla-top-tree.md`, `re/twilla-upper-half.md`, `README.md`, `work-packets.md`, `work-packets-r3b.md`, `owner-decisions.md` and the agent-memory note: 7 files.
- `re/twilla-top-tree.md` is under 250 lines; `work-packets-r3b.md` is under 500.

## Ruling check

A light one. A fresh packet-reviewer checks only the fix commit against this note: N1-N7, E1-E5 and the verify list. It writes `.claude/reports/npc-combat-master/NM-D22-ruling-check.md` and returns `ship` or `fix`, accepting no new findings. On `ship`, NM-D22 is Done (verdict (d)) and wave R2 proceeds to its wave review. On `fix`, the note comes back to the architect, not to a second review pass.

## Owner items

None raised now. **OD-5 is conditional (BlockedDecision only if reached).** It is raised at the NM-K07 gate if the edit list leaves `MOB_TwillaTree.upk` (cases (b) and (d)) or needs client code (case (c)). D-NM27 stays the architect's operation ruling; it is not an approval of any package scope.
