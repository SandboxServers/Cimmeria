# NPC combat master: Review 3 amendment (part 2): wave R1, additions and amendments

> Part 1 ([work-packets-r3a.md](work-packets-r3a.md)) holds the summary, contracts C14-C16, wave K0 and wave V0. This part adds wave R1 (six RE packets), NM-F07 to wave F1, wave E0b, the reserved NM-A20, and the amendments to existing packets. Dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

## Shared rules for the RE packets of this file (NM-A19, A21, A22, B10, D20, D21, A23, D22, F07, E16, E17)

Each brief quotes this block with `<wt>`, `<int>` and `<ID>` filled from the packet header.

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>;`. First step: `git merge --ff-only npc-combat-master/<int>`; if it is not a fast-forward, return `blocked`.
2. Tools that compile run only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo run -p <crate> --bin <tool> -- <args>`. Never type `cargo` without the lane. Ghidra MCP per the `re-lookup` skill. No lab and no x64dbg unless the packet says so.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA` is read-only; never copy or commit any part of it. Write only the files the packet lists; change no code, seed or patch.
4. Check `docs/` first (`docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, this campaign's `re/` and `worknotes/`) and grep `.claude/agent-memory/` before any Ghidra session. Repeat an earlier search only with a new source or new terms (contract C15).
5. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the packet's subject and the attribution lines from your brief; add files by explicit path.
6. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the files under `evidence/` named `*Raw*` or `lomiada-*` (read them, never edit them), or a `<!-- gen:NAME -->` block.
7. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
8. Every claim carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Every missing item carries a C15 status. Nothing here is live-verified: `TEST ONLY / NOT TESTED LIVE`.
9. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>\.claude\reports\npc-combat-master\<ID>-coder.md` (sections: Summary, Changes, Checks run with results, Open items). Return exactly one line: `<ID> <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave R1: review-3 investigations

Six RE packets, docs only. Integration branch `npc-combat-master/r1-integration`, worktree `nm-r1-int`, cut from `origin/main` once this amendment merges; all six start together. Merge order: NM-A21, A19, A22, B10, D20, D21. One PR. Each output feeds a gate named under § Amendments.

### NM-A21 Player melee: the full client and server path (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: R1. Status: Ready once this amendment merges. Depends: none. `<wt>` `nm-a21`, `<int>` `r1-integration`.
- Branch `npc-combat-master/a21-player-melee-path` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a21-player-melee-path nm-a21`).
- Commit subject: `docs(re): player melee from key press to hit reaction (NM-A21)`. Findings: NF-04. Docs rows: Analysis: `re/player-melee-path.md` (new, under 400 lines).

**Goal.** NM-A03 proved a server fixture path only (item 4100 is a 2 m placeholder; unarmed fires ability 594, accepted at 2.5 m; `worknotes/nm-a03-player-melee.md`). Trace the live failure end to end so NM-A11 fixes the real cause, not only the range.

**Steps.** For each step record the code site, the evidence class and what can fail:

1. The exact UAT weapon and action: from `evidence/PR2100_Live_UAT_Raw_2026-11-29.txt` and `evidence/uat-row-reconciliation.md`, the item id and name the tester had equipped (or unarmed), the key or right-click used, and what the client showed.
2. Equipped melee weapon and unarmed: which ability each fires (item -> ability set -> ability id and name), and the ability's requirements (weapon type, stance, range, target type, facing).
3. Client side, before the request leaves: the original client's range and facing check for a melee ability (Ghidra; `docs/protocol/` first), the distance it measures (centre to centre, or minus the target radius), and any message it shows on refusal.
4. Server side: the handler that receives the use-ability request, its range validation (constant, and whether the target body radius counts), and every early return with its log row.
5. After acceptance: attack animation (sequence or event set fired), impact, damage application and the hit reaction on the target, with the sequence and clip names.
6. Repeated attacks: cooldown or global cooldown that could swallow the second press.
7. The ranged pipeline that works today: name the shared code it passes through, so NM-A11 can keep it unchanged.

**Acceptance.** A21-1: one table row per step with code site, evidence class, failure modes and a status label. A21-2: a ranked list of candidate causes of the UAT row, each with the test that would tell them apart (fixture, live-DB or lab row V01-5a..5d). A21-3: the UAT weapon's item id and name, or `UNRESOLVED` with the sources read.

**Rules.** The shared block above, with `<ID>` = `NM-A21`.

### NM-A19 Target frame: each silent failure path, per body (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: R1. Status: Ready once this amendment merges. Depends: none. `<wt>` `nm-a19`, `<int>` `r1-integration`.
- Branch `npc-combat-master/a19-target-frame-causes` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a19-target-frame-causes nm-a19`).
- Commit subject: `docs(re): target-frame failure causes per body (NM-A19)`. Findings: NF-02. Docs rows: Analysis: `re/target-frame-causes.md` (new, under 400 lines).

**Goal.** `re/target-frame-portrait.md` (NM-A08) shows most portrait failures return silently (P1 no entity or actor, P2 capture before streaming, P3 no head socket, P4 render target fails) and that `pcall` cannot catch them; raise candidates R3 (`unitName` not a string) and R4 (effect `IconLoc` nil) are UNRESOLVED. Each cause needs its own fix; this packet names them per body.

**Steps.**

1. Answer A08's open questions Q1-Q5 (Q3: the Titan 79 skeleton sockets, read offline from its cooked package).
2. For each UAT row of NF-02 (`evidence/uat-row-reconciliation.md`), name the body, and which of P1-P4, R3, R4 or a cause outside them fits, with evidence. Include at least two working templates as controls.
3. Portrait framing: the socket or bone the capture camera uses, its fallback (`Origin`), and what that frames on a body as large as the Titan; whether framing is per class or per body.
4. Health and Focus: the Lua path that fills them and the max values (`onStatUpdated`), and whether it depends on the portrait call; name-update and effect-update paths likewise.
5. Late streaming: what the frame does when the mesh streams in after targeting (does anything re-capture).
6. For each cause, the fix class: server avoidance (S1-S6 of A08, for NM-A13), Lua patch inside D-NM11 (for NM-K06 or A20), a `.upk` edit (socket or framing; outside D-NM24 unless it is part of the Titan animation patch), or native (client binary).

**Acceptance.** A19-1: a cause table, one row per UAT row and per control template, each with evidence class and fix class. A19-2: the per-cause fix list, marked server, Lua (D-NM11), `.upk`, or native, with the owner decision each needs (D-NM29). A19-3: a lab reproduction list for NM-V03 TF-1..TF-9 (which template shows which cause).

**Rules.** The shared block above, with `<ID>` = `NM-A19`.

### NM-A22 Beacon red circles: owner and end event, separate from the beam (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: R1. Status: Ready once this amendment merges. Depends: none. `<wt>` `nm-a22`, `<int>` `r1-integration`.
- Branch `npc-combat-master/a22-beacon-circles` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a22-beacon-circles nm-a22`).
- Commit subject: `docs(re): Straegis Beacon red circles and beam end events (NM-A22)`. Findings: NF-03, NF-11. Docs rows: Analysis: `re/beacon-circles.md` (new, under 350 lines).

**Goal.** `re/beacon-effect-ownership.md` (NM-A09) ties the beam to `Str-StraegisBeacon00` (sequence 2834, set 1509, STRONGLY INFERRED) but leaves its end event UNRESOLVED, and the red circles' owner UNRESOLVED (candidates `Str-GroundCrystalHold` set 1510 with LifeSpan 30 s, `GroundCrystal`/`GroundFrost` sets 1511 and 1512, `BeaconDeath` #672). The `MOB_StraegisBeacon.upk` `ComponentKismetData` was not read.

**Steps.** 1. Read the Beacon package's `ComponentKismetData` and BodySet effect entries. 2. For the circles and for the beam separately: the emitter, who spawns it (sequence, op, event), what ends it (a stop event, LifeSpan, owner destruction, or nothing), and whether ending it needs a server event. 3. Map each of the ten lifecycle events below to the server event or packet that should end each effect: NPC death, player death, target loss, disengage, leash reset, despawn, respawn, ability interruption, effect cancellation, effect expiry.

**Acceptance.** A22-1: circles and beam each have an owner and an end mechanism, or `UNRESOLVED` with the next source (C15). A22-2: the 10-event table, two columns (beam, circles), each cell a server action or "client ends it itself" with evidence. A beam cell with no evidence may be marked `UNRESOLVED` with the next source to check; the NM-A12 work on that cell then stays BlockedDependency until that evidence exists.

**Rules.** The shared block above, with `<ID>` = `NM-A22`.

### NM-B10 Body dimensions per combat body (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: R1. Status: Ready once this amendment merges. Depends: none. `<wt>` `nm-b10`, `<int>` `r1-integration`.
- Branch `npc-combat-master/b10-body-dimensions` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/b10-body-dimensions nm-b10`).
- Commit subject: `docs(re): combat body dimensions and scale (NM-B10)`. Findings: NF-06. Docs rows: Analysis: `re/body-dimensions.md` (new, under 300 lines).

**Goal.** `re/collision-radii.md` (NM-B03) found the 34 UU (78 UU height) cylinder only as the script default; the runtime radius is UNRESOLVED (no writer of `PawnAppearanceProxy+0x34` found; NM-B09 hunts it). The 34 UU default is not a per-body value. This packet gives the static data per body, so NM-B04 does not guess from meshes.

**Steps.** For Carnosaur 71, Lenny 73, Rhinolion 75, ScavDog 76, Titan 79, and one humanoid control: the skeletal mesh bounds (box and sphere), the `DrawScale` or scale the body or BodySet applies, the physics asset body extents, the attack reach implied by the attack clip (if readable), and the seeded server radius or reach today. Each value with its source export (1-based) and evidence class; derived spacing proposals are RECONSTRUCTED and labelled as such.

**Acceptance.** B10-1: one row per body with all six values or `UNRESOLVED`. B10-2: no value is presented as the runtime collision radius unless NM-B09 found the writer.

**Rules.** The shared block above, with `<ID>` = `NM-B10`.

### NM-D20 Ashrak weapon, abilities, hit names and armour tier (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: R1. Status: Ready once this amendment merges. Depends: none. `<wt>` `nm-d20`, `<int>` `r1-integration`.
- Branch `npc-combat-master/d20-ashrak-weapon` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d20-ashrak-weapon nm-d20`).
- Commit subject: `docs(re): Ashrak weapon, ability pairing and hit names (NM-D20)`. Findings: NF-07, NF-12, NF-13, NF-20. Docs rows: Analysis: `re/ashrak-weapon.md` (new, under 350 lines).

**Goal.** `re/ashrak.md` (NM-D01): template 211 has `weapon_item_id` NULL; ability set 4 holds 584 "Staff Auto Attack" (event set 3) and 710 "Staff Melee AA" (event set 300), which EARLIEST LEGACY DATA pairs with the Electricity Ribbon Device; the T-pose on hit, the combat-log name source and the armour tier (fix D15-F1) are UNRESOLVED. Never rename an ability because its name says "Staff".

**Steps.** 1. The Ribbon Device item id(s) and whether template 211 should carry one as `weapon_item_id` (evidence from items, legacy data and other ribbon NPCs). 2. How 584 and 710 reach the presentation today (event sets 3 and 300: what they draw on this body) and what a ribbon NPC elsewhere uses. 3. The male Goa'uld hit sequence names in the body's AnimSets; why a hit T-poses (missing clip, wrong slot, or a missing `CachedNodeNames`). 4. The combat-log name source (server name row or client resource). 5. The armour tier for D15-F1 from evidence, or `UNRESOLVED` with what was read.

**Acceptance.** D20-1: an answer per step with evidence class, or `UNRESOLVED` with the next source. D20-2: if step 5 stays UNRESOLVED, the report says so; the NM-D15 gate then raises it as a BlockedDecision (owner).

**Rules.** The shared block above, with `<ID>` = `NM-D20`.

### NM-D21 Twilla Tree upper half: TopPlayback, facing and repeated movement rows (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: R1. Status: Ready once this amendment merges. Depends: none. `<wt>` `nm-d21`, `<int>` `r1-integration`.
- Branch `npc-combat-master/d21-twilla-upper-half` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d21-twilla-upper-half nm-d21`).
- Commit subject: `docs(re): Twilla Tree upper half after death (NM-D21)`. Findings: NF-19, NF-05, NF-09. Docs rows: Analysis: `re/twilla-upper-half.md` (new, under 350 lines).

**Goal.** NM-D12 showed the server sends an unchanged `EntityMoved` row for every in-AoI entity every pass (`crates/cell-world/src/cell/space_manager/aoi.rs` 364-382, a Known limitation) and does not rotate the corpse. A frozen server transform does not prove a frozen client animation: the upper half may still turn through its own playback.

**Steps.** 1. The Twilla BodySet and AnimTree: what `TopPlayback` is (node class, parent), what activates it, and whether `CachedNodeNames` lists it. 2. The upper half's idle, melee, ranged and death clips, and which node plays each. 3. What drives the upper half's facing (bone controller, look-at, a separate entity) and whether death stops it. 4. How the client handles a repeated unchanged movement row: does it restart interpolation or re-apply facing (Ghidra; `docs/protocol/` first). 5. Effect cleanup on death for both halves. 6. The edit list for NM-K07 (op O11 of `re/upk-patcher-capability-audit.md`), each edit with its K0 tool, and whether NM-D12a (skip repeated corpse rows) is needed.

**Acceptance.** D21-1: an answer per step with evidence class. D21-2: an NM-K07 edit list in the K11 row format, or `none needed` with evidence.

**Rules.** The shared block above, with `<ID>` = `NM-D21`.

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
   - (c) Neither holds, and the evidence establishes it (Q1, Q2, Q4 and Q5 each answered): there is no data route.
   - (d) UNRESOLVED: any of Q1, Q2, Q4 or Q5 stays unanswered (D22-1 permits this; A23 can leave Q5 open). Neither a data route nor its absence is established, so the K07 decision stays gated on the named missing evidence; do not report (c).

   Then update the Q1, Q2, Q4 and Q5 cells of `re/twilla-upper-half.md` § Open questions, and the last cell of its O11b row, with a link to the new doc.

**Acceptance.**

- D22-1: Q1, Q2 and Q4 each have an answer with an evidence class and a status label, or are UNRESOLVED with a C15 status and the next source. Q5 is cited from NM-A23.
- D22-2: the verdict (a), (b) or (c), with its evidence. For (a) and (b), the edit list is in the K11 row format, with export numbers in both bases.

**Rules.** The shared block above, with `<ID>` = `NM-D22`, plus the Ghidra lock rule of this wave. No lab.

## Wave F1 addition

### NM-F07 Debug Area chunk OBJs and the obstacle pass

- `Host: windows`. Agent: movement-teleport-advisor. Wave: F1 (merge order NM-F01, F02, F07, F03). Status: Ready once this amendment merges. Depends: none. `<wt>` `nm-f07`, `<int>` `f1-integration`.
- Branch `npc-combat-master/f07-debug-area-obstacles` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/f07-debug-area-obstacles nm-f07`).
- Commit subject: `docs(analysis): Debug Area obstacle pass from chunk OBJs (NM-F07)`. Findings: NF-22. Docs rows: Analysis: `debug-area/terrain-survey.md` (its obstacle section only).

**Goal.** `debug-area/terrain-survey.md` (NM-F02) could not run `obj_slab` because no chunk-OBJ directory exists for `ihpet_crater_light`, so obstacles are `Test blocked` for all four areas.

**Steps.** 1. Generate chunk OBJs from the user's client copy into a git-ignored directory under `target\nm-f07-obj\` (never committed): `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-navmesh-extractor --bin extract_map -- <map package> --obj-dir target\nm-f07-obj` (the other flags are in `crates/navmesh-extractor/src/bin/extract_map/args.rs`; read them first). 2. Run `obj_slab` per candidate area as the survey's method says. 3. Replace the four `Test blocked` obstacle rows with measured rows. If the client copy or the map package is missing, record `Test blocked` with the path tried and stop.

**Acceptance.** F07-1: each area has an obstacle row (measured, or `Test blocked` with the reason). F07-2: nothing under `target\` is committed.

**Rules.** The shared block above, with `<ID>` = `NM-F07`; rule 3 also allows writing the git-ignored `target\nm-f07-obj\`.

## Wave E0b: passive dispositions and source reconciliation

Three packets. Integration branch `npc-combat-master/e0b-integration`, worktree `nm-e0b-int`, cut once wave E0 (NM-E09, E10) has merged. Merge order: NM-E16, E17, E18. One PR. Wave E1's audits do not wait on E0b; NM-E07 does (§ Amendments).

### NM-E16 Roster source reconciliation

- `Host: windows`. Agent: npc-ai-spawn-advisor. Wave: E0b. Status: BlockedDependency. Depends: wave E0 merged. `<wt>` `nm-e16`, `<int>` `e0b-integration`.
- Branch `npc-combat-master/e16-roster-sources` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e16-roster-sources nm-e16`).
- Commit subject: `docs(analysis): reconcile the roster register against every source (NM-E16)`. Findings: NF-13, NF-14. Docs rows: Analysis: `registry/roster-sources.md` (new, under 450 lines).

**Goal.** The 570-template register (`registry/roster-owners.md`) is complete for today's seeds, not necessarily for the original combat population.

**Steps.** 1. Locate the earlier 312-template NPC inventory the review cites (grep `docs/analysis/` of earlier NPC campaigns, `docs/gap-analysis*` and the board export; record where it is or `not-found-by-search` with the terms). 2. Diff the register against it, against `completion-matrix*.md` (the 247-row matrices), and against legacy data, client NPC and creature resources (BodySets and character definitions with no template), mission and encounter scripts, scripted spawns, summons, deployables and pets. 3. List each body or template not in the register, and each disagreement between an old matrix and the register, with the register row it should change.

**Acceptance.** E16-1: a diff table per source with counts. E16-2: every gap has a proposed owner packet and a C15 status.

**Rules.** The shared block above, with `<ID>` = `NM-E16`.

### NM-E17 Passive sub-dispositions for the 241 `preserve-passive` rows

- `Host: windows`. Agent: npc-ai-spawn-advisor. Wave: E0b. Status: BlockedDependency. Depends: NM-E16 merged into `e0b-integration`. `<wt>` `nm-e17`, `<int>` `e0b-integration`.
- Branch `npc-combat-master/e17-passive-dispositions` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e17-passive-dispositions nm-e17`).
- Commit subject: `docs(analysis): split preserve-passive by evidence (NM-E17)`. Findings: NF-13, NF-16. Docs rows: Analysis: `registry/roster-owners-excluded.md` (a sub-disposition column on its `preserve-passive` rows) and `registry/roster-owners.md` (the disposition rule text only).

**Goal.** "No ability set and no hostile faction" proves passive today, not passive in the original. Every `preserve-passive` row gets one sub-disposition:

| Sub-disposition | Means | Audit |
|---|---|---|
| `passive-verified-original` | Original evidence shows a non-combat role (vendor, quest giver, ambient) | none |
| `passive-current-unknown` | Passive today; original role unknown. The default when no evidence is found | NM-E07 revalidates |
| `incomplete-assignment` | Combat body, hostile context or legacy data, but no ability set | NM-E07 proposes, E08 fixes |
| `script-controlled` | A mission or encounter script drives its combat | owner packet named |
| `summoned-friendly` | A summon, pet or friendly combat participant | NM-E06 |
| `test-only-passive` | An explicit test variant (`test-variant-of` tag) | NM-E06 |

**Acceptance.** E17-1: all 241 rows carry one sub-disposition with a one-line evidence note. E17-2: the rule text says the coverage check proves an owner and a disposition per template, not that the disposition is right.

**Rules.** The shared block above, with `<ID>` = `NM-E17`.

### NM-E18 Coverage check: the new dispositions

- `Host: windows`. Agent: packet-coder. Wave: E0b. Status: BlockedDependency. Depends: NM-E17 merged into `e0b-integration`.
- Branch `npc-combat-master/e18-coverage-dispositions`, worktree `nm-e18` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e18-coverage-dispositions nm-e18`).
- Commit subject: `feat(tools): roster coverage check knows the passive sub-dispositions (NM-E18)`. Test type: Python unit. Docs rows: none.

**Files.** `tools/npc-roster/coverage_check.py` and `tools/npc-roster/test_coverage_check.py` (both added by NM-E10). No other file.

**Steps.** 1. Accept the six sub-dispositions of NM-E17 for a `preserve-passive` row and fail on a `preserve-passive` row without one. 2. Add tests: `missing_sub_disposition_fails`, `unknown_sub_disposition_fails`, `each_sub_disposition_passes`. 3. Run `python -I tools/npc-roster/coverage_check.py` on the real register (must exit 0) and the tests (`python -m pytest tools/npc-roster/test_coverage_check.py`). Revert proof: remove the new check; `missing_sub_disposition_fails` fails.

**Rules (inlined).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e18`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-e18;`. First step: `git merge --ff-only npc-combat-master/e0b-integration`; if it is not a fast-forward, return `blocked`.
2. Edit only the two files named. No cargo is needed.
3. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
4. File caps: soft 500 lines, hard 700.
5. Return exactly one line: `NM-E18 <done|blocked|failed> <commit-sha|-> -`, with `reason=`, `at=` and `not_run=` suffixes per the packet-coder contract.

## Wave K3 addition

### NM-A20 Target-frame cause fixes (reserved, cut per cause)

- `Host: windows`. Agent: named at gate (packet-coder for a Lua patch; rust-gameserver-dev for a server part). Wave: K3 (rolling; merges into the wave in flight, named at gate). Status: BlockedDependency; any cause whose fix is outside D-NM11 (a `.upk` portrait socket or framing edit, or a native change) ships under D-NM29 (YES 2026-11-30) as a separate, versioned, reversible patch, reported to the owner before shipping. Depends: NM-A19 merged.
- Spec at gate: the architect writes one cut per cause from A19's fix list (files, test, lane, acceptance against TF-1..TF-9). A server cause gets its own A20 cut (agent rust-gameserver-dev); NM-A13 is closed (wave-R1 ruling, worknotes/waveR1.md).

## Amendments to existing packets

Each item below is part of that packet's spec. A brief for one of these packets cites the packet's own section and this item; where they differ, this item wins. With these amendments written, dispatch rule 11 is met for them.

| Packet | Amendment |
|---|---|
| NM-A11 | Depends also on NM-A21 merged. The fix follows A21's ranked causes (re/player-melee-path.md § 3), not a range change alone; NM-A03's ranged guard test stays and must still pass. Scope at gate: cause 2, right-click on a target in melee reach with an item that has an event-6 binding fires that binding, as the legacy fallback A21 cites (SGWPlayer.py:1169-1171) gives it; the gate quotes those lines, labels the rule EARLIEST LEGACY DATA / Reconstructed, and keeps today's behaviour, marked UNRESOLVED, for any case the lines do not decide (a ranged item in contact, a melee item out of reach). Not in scope: cause 1 (no event set is bound to 594: no evidence, A21 open item 3; if V01-5b shows no swing the orchestrator raises the binding as an owner item), cause 3 (body-radius reach is NM-B04's), cause 4 (lab, after client RE). Tests through the real use-ability request handler (the hostile_attack.rs right-click path), from A21 § 4: item 55 (708) and item 21 (595) right-click in reach fire their event-6 ability; item 2699 (733) likewise; a ranged item in contact and a melee item out of reach per the rule above; unarmed 594 accepted; two presses 0.5 s apart, the second refused. Revert proof: with the fix reverted, the item-55 test gets NoRangedAttack and fails. No UAT-weapon test: A21-3 is UNRESOLVED and does not block A11. |
| NM-A12 | Depends also on NM-A22 merged; rows 2 (player death) and 7b (player respawn) and the witness case also on NM-A23 merged (wave R2), and they stay BlockedDependency unless A23 settles them: a merge with an UNRESOLVED outcome for a row (A23-2 lists those rows) does not clear the evidence gate. Acceptance covers the beam and the circles separately, for the eleven rows of re/beacon-circles.md § 4: NPC death, player death, target loss, disengage, leash reset, despawn, Beacon respawn (7a), player respawn (7b), interruption, cancellation, expiry. Each row is exercised by a test (C16 rule 4). Ending the server effect is not enough: the row needs the client end packet or event A22 names. Until A23 merges, the other nine rows may proceed server-side as STRONGLY INFERRED and claim no verified client behaviour. |
| NM-A13 | Closed by the wave-R1 ruling (worknotes/waveR1.md) under its own gate rule: client-side, NM-K06 and NM-A20. A19 leaves no server fix: F-S1 (overrides only 1..5) already holds by type (MobAggression::from_level rejects values outside 1..=5) and is pinned by levels_round_trip_and_follow_the_enum_direction in crates/entity/src/cell_entity/aggression.rs; F-S2 and F-S3 are dropped; F-S5 rules out S4-S6; F-S4 (Ashrak seed) is NM-D15's. NM-C12's pending NM-A13 row reads "client-side, NM-K06 / NM-A20". A server cause a later NM-V03 TF row shows becomes an NM-A20 cut. |
| NM-A15, A16, A17, A18 | Priority per dispatch rule 12. Tests add, where the packet's code path has the case: cooldown measured from the seeded value, not quantized to the AI tick (A15); movement during preparation (A18); cancellation when the target dies or becomes invalid and when the attacker dies, both exercised (A17's `drain_due_hits` drop path, A15's scheduled cast); repeated attacks with no growing drift (A15); two NPCs casting in the same tick (A15, A17). No seeded damage or cooldown value changes. |
| NM-B04 | Depends also on NM-B10 merged. The 34 UU script default is never used as a per-body radius; reach and chase stop come from B09's runtime source or B10's per-body data, each labelled. |
| NM-B09 | Report states that the 34 UU default is not a per-body value; B10 is the static companion. |
| NM-C03 | AMBRat 74: an exhaustive clip search for an attack and a hit clip in every package that references the body (contract C15 status required). |
| NM-C06a | Also correct `docs/reverse-engineering/findings/hit-reaction-pipeline.md` § NY-53a: op 1412 (`Sing_Target`) has `bSearchAnimTree` False (`re/oneshot-route.md` § 2 notes); the searching single-target op is 1399. |
| NM-C14 | Depends also on NM-V00 graded (D-NM28 approved 2026-11-30). Keeps NM-C14a's rows and ids; adds Carnosaur 71 and Rhinolion 75 only if V00 passed; on a V00 failure it writes no route rows and NM-K05 takes the Standby rows. |
| NM-D12a | Stays conditional: only if NM-D21 or V04 shows the repeated rows move the client. |
| NM-D15 | Depends also on NM-D20 merged. Acceptance takes the review's eight items: original armour and mask; weapon representation; ranged and melee behaviour; Ribbon effects and sounds; hit animations; no T-pose; combat-log attribution; death and respawn. NM-D11's variant 1397 mirrors every change (D-NM14). If D20 leaves the armour tier UNRESOLVED, the gate raises it as a BlockedDecision (owner). |
| NM-D19 | The gate lists the sources NM-D02 did not search and searches them before any `UNRESOLVED` (C15). |
| NM-E06 | Covers the `summoned-friendly` and `test-only-passive` rows of NM-E17. |
| NM-E07 | Depends also on wave E0b merged. Revalidates every `passive-current-unknown` and `incomplete-assignment` row; reconciles the old completion matrices with the register (NM-E16's diff). |
| NM-F03 | Depends also on NM-F07 merged. The layout covers open terrain, the Unas camp, isolated melee and ranged encounters, cover, room for large creatures, stationary NPC spots, mechanical encounters, mixed groups and multi-player spots, with no aggro overlap between unrelated encounters. A placement is "obstacles unverified" until F07 measured it or a V02 walk confirmed it. |
| NM-K02, K03, K04 | Depend also on wave K0 merged. Each edit names its K11 op row and tool; every patched package passes `upk_patch verify` (NM-K14) before the zip is built. D-NM27 ruling rule (part 1) applies to any edit that fails. |
| NM-K05 | Depends also on NM-K14 merged; runs `verify` before building. If NM-V00 failed, its main table takes the `oneshot-route.md` § 5 Standby rows. |
| NM-K06 | Built (D-NM11), with two changes: the wrapper logs each caught error with the function name (the stock target-frame logging call A08 names, else `print`), once per distinct error, and never hides it; the README section says K06 does not fix the silent paths P1-P4 and does not close NF-02. NF-02 closes only on NM-V03 TF-1..TF-9. |
| NM-K07 | Depends also on wave K0 (NM-K15 for the U6/U7 struct-array write), NM-D21 and NM-D22 merged. Edit list at the gate from NM-D22's verdict on re/twilla-upper-half.md step 6: (a) O11b, bShareParentAnimTree true in export #43's BodySocket element 0 (0-based upk_info; 1-based 44); (b) the data-only edits of a FUN_00dcf220 route D22 found; (c) no data route: the gate raises OD-5 as a BlockedDecision (client code change, O11c) and NF-19's upper half stays a Known limitation until the owner rules. O11a and O11d are not used. (a) and (b) are data edits to the Twilla package, inside D-NM10 (D-NM27 operation rule). K07-1 reads "every edit of the gate's edit list is present in the patched export". Acceptance adds: upper-half idle, melee, ranged and death; cancellation; both halves in sync; effect cleanup. |
| NM-K08 | Depends also on wave K0 merged. New node via K13, wiring via K15, `verify` via K14. |
| NM-V01 | V01-5 becomes V01-5a (a melee weapon by right-click through the client, in contact with the NPC: item 55 (ability 708) or item 21 (595); the tester's own weapon instead if the orchestrator has learned it before the run, A21-3), 5b (unarmed), 5c (ten repeated attacks), 5d (one ranged shot, unchanged). V01-6 becomes 6a (beam) and 6b (circles), each after the NPC's death. V01-7 moves to V03 (TF rows). New rows: V01-8 two NPCs attacking at once; V01-9 a second lab client observes the same fight (cast and impact times agree within 100 ms); V01-10 the target dies mid-cast and the attacker dies mid-cast (no late damage, no stuck effect); V01-11 the NPC moves while preparing. Header per C14. NM-A13 has no server part (closed, wave-R1 ruling); the target-frame rows are V03's. |
| NM-V02 | New rows: V02-R per body (71, 73, 75, 76, 79): the live collision radius read through the lab (`client_lua_eval` or `client_mem_read` of the pawn's cylinder; `Test blocked` if neither reads it), visual reach against gameplay reach, and the chase stop distance; V02-T: the abrupt turns of the UAT rows are re-run and graded smooth or not. |
| NM-V03 | Target-frame rows TF-1 name, TF-2 portrait, TF-3 Health, TF-4 Focus, TF-5 max values, TF-6 updates during combat, TF-7 target switch, TF-8 death and respawn, TF-9 late streaming; each on a working control and on the failing templates A19 lists (Titan 79 included), with and without NM-K06. |
| NM-V04 | Beacon: the eleven cleanup rows of NM-A12 (re/beacon-circles.md § 4), beam and circles graded separately. Ashrak: the eight NM-D15 items on 211 and 1397. Twilla: the NM-K07 rows plus "a frozen server transform does not mean a frozen client animation" (watch the upper half for 30 s after death). |
| NM-G01 | Matrix columns follow the C16 milestone ladder. |
| NM-G07 | `limitations.md` takes only `absent-verified` items or items with an owner decision (C15). |
