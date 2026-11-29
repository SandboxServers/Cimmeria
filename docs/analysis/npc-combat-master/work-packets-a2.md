# NPC combat master: Waves A2 and A3: client timing RE and lifecycle fixes

> Handoff 14 Wave A: client timing, target frame and effect ownership RE, then the gated fixes. Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

## Wave A2

### NM-A07 Client combat timing and the original AI cadence (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: A2. Status: Ready. Depends: none.
- Branch `npc-combat-master/a07-client-combat-timing`, worktree `nm-a07` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a07-client-combat-timing nm-a07`), integration branch `npc-combat-master/a2-integration`.
- Commit subject: `docs(re): client combat presentation timing (NM-A07)`.
- Test type: none (docs). Findings: NF-01, NF-10, NF-11. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/client-combat-timing.md` (new); RE: one row in `docs/reverse-engineering/findings/README.md`.

**Goal.** Tell the fix packets when the client plays what, so a server change aims at the real cause of "animation, sound and damage not synchronous" (handoff 4).

**Files.**

- New `docs/analysis/npc-combat-master/re/client-combat-timing.md` (under 450 lines).
- `docs/reverse-engineering/findings/README.md`: one row, appended after the last NY-54 row.

**Steps.**

1. Answer, each with evidence class and address or asset path: (Q1) when a Source `onSequence` arrives, does the client play the attack animation at once or queue it behind a running one; (Q2) what fires the impact and the projectile (an AnimNotify in the sequence, a timer NVP such as `abilityDelay`, or the target hit sequence); (Q3) when FMOD sound triggers (sequence start, AnimNotify, or impact); (Q4) when the combat log line is written (on damage, on sequence, on a queue); (Q5) does a new `onSequence` cancel the running one; (Q6) does the client rotate an actor that receives a facing update mid-sequence, or only between sequences.
2. From the legacy server scripts (find them through `docs/` and agent memory; EARLIEST LEGACY DATA), record the original NPC AI think interval and how it relates to ability cooldowns.
3. End with a table: hypothesis H1-H7 of `docs/analysis/npc-combat-v1-2/worknotes/sync-hiccup-packets-2026-11-29.md` and what Q1-Q6 say about each.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Q1-Q6 each have an answer or an UNRESOLVED with where you looked.
- The H1-H7 table exists.
- Original AI cadence recorded with its source, or UNRESOLVED.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a07`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a07;`. First step: `git merge --ff-only npc-combat-master/a2-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a07\.claude\reports\npc-combat-master\NM-A07-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A07 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-A08 Target-frame portrait native path and a pcall proposal (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: A2. Status: Ready. Depends: none.
- Branch `npc-combat-master/a08-portrait-native-re`, worktree `nm-a08` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a08-portrait-native-re nm-a08`), integration branch `npc-combat-master/a2-integration`.
- Commit subject: `docs(re): target-frame portrait failure path (NM-A08)`.
- Test type: none (docs). Findings: NF-02. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/target-frame-portrait.md` (new).

**Goal.** The portrait, Health and Focus show "sometimes" (Bull Jaffa; Fighter and Beacon rows FAIL). NY-54a found the portrait call has no pcall (Ghidra 0x00ae2b20, 0x00e6b890). Find what input makes it fail and whether a server send can avoid it.

**Files.**

- New `docs/analysis/npc-combat-master/re/target-frame-portrait.md` (under 400 lines).

**Steps.**

1. Start from the NY-54a report in `docs/analysis/npc-combat-v1-2/` (grep NY-54a).
2. Trace which entity properties and which order the target frame reads (portrait, Health, Focus), what happens when one is missing or arrives late, and whether a Lua error aborts the rest of the frame update.
3. List the server-side conditions that would avoid the failure (order of the enter cascade, a property that must exist, a resend on select). These are inputs for NM-A13.
4. Write the client-side fix as a proposal only (a pcall wrapper or equivalent): what it changes, how it is reversible, and that D-NM11 is approved (build and distribution; separate, versioned, reversible). Do not author a patch.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- The failure path is named with addresses, or UNRESOLVED.
- At least one server-side avoidance is proposed or ruled out with reasons.
- The client proposal is marked approved (D-NM11).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a08`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a08;`. First step: `git merge --ff-only npc-combat-master/a2-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a08\.claude\reports\npc-combat-master\NM-A08-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A08 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-A09 Beacon beam and red-circle effect ownership (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: A2. Status: Ready. Depends: none.
- Branch `npc-combat-master/a09-beacon-effect-ownership`, worktree `nm-a09` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a09-beacon-effect-ownership nm-a09`), integration branch `npc-combat-master/a2-integration`.
- Commit subject: `docs(re): what draws and ends the Beacon beam (NM-A09)`.
- Test type: none (docs). Findings: NF-03, NF-11. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/beacon-effect-ownership.md` (new).

**Goal.** Name the client assets that draw the red-white beam and the red circles at the player, and what message stops each, so NM-A12 ends them correctly.

**Files.**

- New `docs/analysis/npc-combat-master/re/beacon-effect-ownership.md` (under 350 lines).

**Steps.**

1. From the seeds: template 77, ability 3510, its effect ids and event sets (`db/resources/Abilities/Seed/`, `Effects/Seed/`, `Events/Seed/`).
2. In the client: the sequences those event sets name, the particle systems and whether each is attached to the caster, the target, or the ground; whether each is looped; and which event ends it (effect remove, sequence end, `Ability_End`, actor destroy).
3. State for each visual: "ends when the server sends X" or "has no end path from the server" (then a client limitation).

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Beam and circles each have an owner asset and an end event, or UNRESOLVED.
- A list of the server messages NM-A12 must send, in order.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a09`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a09;`. First step: `git merge --ff-only npc-combat-master/a2-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a09\.claude\reports\npc-combat-master\NM-A09-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A09 <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave A3

### NM-A10 NPC faces its target before the Source onSequence

- `Host: windows`. Agent: packet-coder. Wave: A3. Status: BlockedDependency. Depends: NM-A02, NM-A07, NM-B02 merged.
- Branch `npc-combat-master/a10-facing-before-sequence`, worktree `nm-a10` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a10-facing-before-sequence nm-a10`), integration branch `npc-combat-master/a3-integration`.
- Commit subject: `fix(npc-ai): NPC facing reaches witnesses before its attack sequence (NM-A10)`.
- Test type: integration (cell service) + updated NM-A02 pins. Findings: NF-01, NF-05. Docs rows: Gameplay: `docs/gameplay/npc-ai.md`.

**Goal.** The armed human fires before it faces the player (handoff 9.4, row 7 reading) and effects leave the wrong way. D-NM4: an NPC caster's facing reaches witnesses before its Source `onSequence`.

**Gate.** Spec at gate: the architect fixes the exact seam when NM-A02 (which pass the facing goes out in), NM-A07 Q6 (does the client rotate mid-sequence) and NM-B02 (turn rate) are merged. Candidate shape (Reconstructed): new `crates/cell-combat/src/cell/abilities/use_ability/facing_flush.rs` with `pub(in crate::cell::abilities) fn flush_npc_facing(space_mgr: &mut SpaceManager, npc_id: <entity id type>)`, called from `sequence.rs::play_ability_sequence` when `is_npc` (line 132) before the send; it sends the caster's current position/direction update to its witnesses through the existing single-entity send. If no single-entity send seam exists, the packet returns `blocked` and the gate re-slices.

**Files.**

- Named at gate (candidate: new `crates/cell-combat/src/cell/abilities/use_ability/facing_flush.rs`, `crates/cell-combat/src/cell/abilities/use_ability/sequence.rs`, `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/sync_by_attack_class.rs` pins, `docs/gameplay/npc-ai.md`).

**Steps.**

1. Spec at gate.

**Test.** A test that the witness receives the caster's facing update before the Source `onSequence` in the same pass; reverting the call fails it.

**Lane, in order.** `-p cimmeria-cell-combat` and `-p cimmeria-cell` (filters named at gate).

**Acceptance.**

- For every NM-A02 attack class, the facing update precedes the Source `onSequence` for witnesses.
- No change to damage timing, cooldowns or AI selection.
- NM-A02 pins updated with the new order and a note.

**Rules.** The architect inlines the code rule block of `work-packets.md` § Dispatch rules when it writes the gate spec.

### NM-A11 Player melee fix (reserved)

- `Host: windows`. Agent: packet-coder. Wave: A3. Status: BlockedDependency. Depends: NM-A03 merged.
- Branch `npc-combat-master/a11-player-melee-fix`, worktree `nm-a11` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a11-player-melee-fix nm-a11`), integration branch `npc-combat-master/a3-integration`.
- Commit subject: `fix(abilities): player melee lands (NM-A11)`.
- Test type: integration (named at gate). Findings: NF-04. Docs rows: Gameplay: the combat doc NM-A03 names.

**Goal.** Fix the gate NM-A03 names. If NM-A03 proves the server accepts melee and the gap is client-side, this packet becomes a client-patch requirement in NM-C12 and closes as "accepted with follow-up".

**Gate.** Spec at gate from the NM-A03 worknote's fix-shape paragraph.

**Files.**

- Named at gate.

**Steps.**

1. Spec at gate.

**Test.** The NM-A03 investigation test for the failing case turns into a real assertion that the melee lands; reverting the fix fails it. The ranged guard still passes.

**Lane, in order.** Named at gate.

**Acceptance.**

- Player melee at 1.5 m and 2.5 m lands with the weapon equipped.
- Ranged guard green.
- No damage-value change.

**Rules.** The architect inlines the code rule block of `work-packets.md` § Dispatch rules when it writes the gate spec.

### NM-A12 Persistent-effect cleanup fix (reserved)

- `Host: windows`. Agent: packet-coder. Wave: A3. Status: BlockedDependency. Depends: NM-A05, NM-A09 merged.
- Branch `npc-combat-master/a12-effect-cleanup-fix`, worktree `nm-a12` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a12-effect-cleanup-fix nm-a12`), integration branch `npc-combat-master/a3-integration`.
- Commit subject: `fix(abilities): effects end with their caster (NM-A12)`.
- Test type: live-DB (NM-A05 cases become assertions). Findings: NF-03. Docs rows: Architecture: `docs/architecture/abilities-and-effects-system.md`.

**Goal.** End every effect, its visuals and its damage when NM-A05 shows they outlive their cause, by sending the end messages NM-A09 names.

**Gate.** Spec at gate from NM-A05 (cases and functions) and NM-A09 (end messages). If a visual has no server end path, it goes to NM-C12 as a client requirement.

**Files.**

- Named at gate.

**Steps.**

1. Spec at gate.

**Test.** Each failing NM-A05 case becomes an assertion that the effect is gone and its end message sent; reverting fails it.

**Lane, in order.** Named at gate.

**Acceptance.**

- No effect damage after the Beacon dies, the player dies, the target is lost or the Beacon resets.
- End messages sent to the player and witnesses.
- Visual-only leftovers listed in NM-C12.

**Rules.** The architect inlines the code rule block of `work-packets.md` § Dispatch rules when it writes the gate spec.

### NM-A13 Target-frame server fix (reserved)

- `Host: windows`. Agent: packet-coder. Wave: A3. Status: BlockedDependency. Depends: NM-A04, NM-A08 merged.
- Branch `npc-combat-master/a13-target-frame-fix`, worktree `nm-a13` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a13-target-frame-fix nm-a13`), integration branch `npc-combat-master/a3-integration`.
- Commit subject: `fix(entity): target frame gets what it needs on every select (NM-A13)`.
- Test type: live-DB (NM-A04 pins become assertions). Findings: NF-02. Docs rows: Protocol or gameplay doc named at gate.

**Goal.** Apply the server-side avoidance NM-A08 proposes for the difference NM-A04 finds. Server-only; the client pcall stays D-NM11.

**Gate.** Spec at gate. If NM-A04 finds the sends identical and NM-A08 finds no server avoidance, close this packet as "client-side, D-NM11" with a NM-C12 entry.

**Files.**

- Named at gate.

**Steps.**

1. Spec at gate.

**Test.** The NM-A04 pin for the failing template becomes an assertion of the corrected cascade; reverting fails it.

**Lane, in order.** Named at gate.

**Acceptance.**

- The cascade difference is gone for every roster template.
- No new opcode, no wire-format change (that would need a maintainer decision).

**Rules.** The architect inlines the code rule block of `work-packets.md` § Dispatch rules when it writes the gate spec.

### NM-A14 Shared combat pipeline and timing doc

- `Host: windows`. Agent: documentation-writer. Wave: A3. Status: BlockedDependency. Depends: NM-A01, NM-A02, NM-A07 merged.
- Branch `npc-combat-master/a14-combat-pipeline-doc`, worktree `nm-a14` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a14-combat-pipeline-doc nm-a14`), integration branch `npc-combat-master/a3-integration`.
- Commit subject: `docs(architecture): the NPC combat presentation pipeline and its timing (NM-A14)`.
- Test type: none (docs). Findings: NF-01. Docs rows: Architecture: new `docs/architecture/npc-combat-presentation.md`; a link from `docs/architecture/abilities-and-effects-system.md`.

**Goal.** Deliverables 17.5 and 17.6: one explanation doc of how an NPC attack becomes animation, effect, sound, hit reaction, damage and log line, with the measured timing.

**Files.**

- New `docs/architecture/npc-combat-presentation.md` (under 450 lines).
- `docs/architecture/abilities-and-effects-system.md`: one link line in its "See also" or nearest equivalent.

**Steps.**

1. Audience: a server developer new to combat. Type: explanation, with one sequence diagram in Mermaid.
2. Sources only: the NM-A01 trace contract, the NM-A02 tables, the NM-A07 answers. Link them; label every timing claim.
3. Sections: the cast phases (C4), which message the client acts on for each visual, the AoI and AI cadence and what it quantizes, the known gaps with their packets.

**Test.** None (docs-only).

**Lane, in order.** None. CRLF check; links resolve.

**Acceptance.**

- Every claim links its source packet and carries its labels.
- The doc names each open gap with its packet id.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a14`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a14;`. First step: `git merge --ff-only npc-combat-master/a3-integration`; if it is not a fast-forward, return `blocked`.
2. Edit only the files listed under **Files**. Documentation only: no code, no seed.
3. Check `docs/` first and link, do not restate. Walk `docs/agents/doc-update-map.md` and list the rows you touched in the report.
4. Write for the named audience; one topic per file; relative links; every link and anchor must resolve (check them before you commit).
5. Do not run `tools/docs-gen/regen.py`; the close-out (NM-G07) runs it once.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a14\.claude\reports\npc-combat-master\NM-A14-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A14 <done|blocked|failed> <commit-sha|-> <report-path>`.
