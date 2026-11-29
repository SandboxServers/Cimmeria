# NPC combat master: Wave C1: presentation route and binding registry

> Handoff 14 Wave C: one-shot route and the binding registry. Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

## Wave C1

### NM-C01 Server-only one-shot route for bodies without CachedNodeNames (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C1. Status: Ready. Depends: none.
- Branch `npc-combat-master/c01-oneshot-route`, worktree `nm-c01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c01-oneshot-route nm-c01`), integration branch `npc-combat-master/c1-integration`.
- Commit subject: `docs(re): is there a server-only one-shot route for creature bodies (NM-C01)`.
- Test type: none (docs). Findings: NF-07, NF-08, NF-09. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/oneshot-route.md` (new).

**Goal.** NY-54c found that bodies 71, 73, 74, 75 and 76 lack CachedNodeNames, so the normal sequence route cannot reach their attack, hit and death nodes. Rule a server-only route in or out; where it is out, the D-NM10 client patch (approved, built by NM-K05) is specified here.

**Files.**

- New `docs/analysis/npc-combat-master/re/oneshot-route.md` (under 400 lines).

**Steps.**

1. Read the NY-54c report (grep NY-54c under `docs/analysis/npc-combat-v1-2/`).
2. Look for any route that plays a named AnimSequence on a pawn without CachedNodeNames: an `AnimNodeSequence` reached through `bSearchAnimTree`, a Kismet action that searches the tree by name, a `PlayOneShot`-style NVP in an existing event set, or a sequence the body set already binds.
3. For each candidate: the client class or Kismet object, how a server `onSequence` reaches it, and whether it exists in the cooked packages these bodies load.
4. Verdict per body (71, 73, 74, 75, 76): `server route exists (name it)`, `client patch required (D-NM10)` or `UNRESOLVED` (the route is neither proven nor excluded; list the places inspected; the body stays gated and NM-C14 does not author rows for it).

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- A verdict per body with evidence class.
- Any server route is specified so NM-C14 can author rows from it without further RE.
- For each body marked client patch required: the AnimTree export, the CachedNodeNames now present, the node names to add and the one-shot activation edit, in the same per-edit form as NM-D06 (NM-K05 gate).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c01`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c01;`. First step: `git merge --ff-only npc-combat-master/c1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c01\.claude\reports\npc-combat-master\NM-C01-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C01 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C02 Binding registry: mechanical bodies, and the id-block check (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C1. Status: Ready. Depends: none.
- Branch `npc-combat-master/c02-registry-mechanical`, worktree `nm-c02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c02-registry-mechanical nm-c02`), integration branch `npc-combat-master/c1-integration`.
- Commit subject: `docs(re): binding registry for the mechanical combat bodies (NM-C02)`.
- Test type: none (docs). Findings: NF-07, NF-10, NF-11, NF-08. Docs rows: Analysis: `docs/analysis/npc-combat-master/registry/bindings-mechanical.md` (new).

**Goal.** Deliverable 17.3 for the mechanical bodies: Fighter 78, Beacon 77, Titan 79, BattleWalker 70, Malfunctioning Drones 69 and 1396, Ancient Drone 81, PRU 4.

**Files.**

- New `docs/analysis/npc-combat-master/registry/bindings-mechanical.md` (under 450 lines).
- New `docs/analysis/npc-combat-master/registry/id-block-check.md` (under 150 lines).

**Steps.**

1. Use the binding-registry format of contract C5 exactly: one row per (template, attack or reaction), the ten fields of handoff 10 plus `verdict` (`server-row-possible`, `client-patch`, `unresolved`) and the evidence class per field.
2. Sources in this order: the client packages (ORIGINAL CLIENT VERIFIED), the legacy data, then the seeds. Start from NR-27a/b and NY-54c in `docs/analysis/npc-combat-v1-2/` and `db/resources/Events/Seed/creature_v2_events.sql`.
3. Second file: `docs/analysis/npc-combat-master/registry/id-block-check.md`. Grep `db/resources/` for every event-set id 1615-1699 and every sequence id 3125-3299 (contract C3, including the NM-D18 range from 3200) and confirm each is unused; list any collision with its file and line.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Every attack, hit and death of the eight templates has a row or an UNRESOLVED.
- The id check lists every id block in C3 (1615-1699, 3125-3299) as free or colliding.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c02`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c02;`. First step: `git merge --ff-only npc-combat-master/c1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c02\.claude\reports\npc-combat-master\NM-C02-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C02 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C03 Binding registry: organic creatures (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C1. Status: BlockedDependency. Depends: NM-C01 merged (step 2 reads its route result).
- Branch `npc-combat-master/c03-registry-organic`, worktree `nm-c03` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c03-registry-organic nm-c03`), integration branch `npc-combat-master/c1-integration`.
- Commit subject: `docs(re): binding registry for the organic combat creatures (NM-C03)`.
- Test type: none (docs). Findings: NF-07, NF-08, NF-09. Docs rows: Analysis: `docs/analysis/npc-combat-master/registry/bindings-organic.md` (new).

**Goal.** Deliverable 17.3 for the organics: Carnosaur 71, Lenny 73, AMBRat 74, Rhinolion 75, ScavDog 76, Twilla Tree 80, and the Lenny pets and children that share their bodies.

**Files.**

- New `docs/analysis/npc-combat-master/registry/bindings-organic.md` (under 450 lines).

**Steps.**

1. Use the binding-registry format of contract C5 exactly: one row per (template, attack or reaction), the ten fields of handoff 10 plus `verdict` (`server-row-possible`, `client-patch`, `unresolved`) and the evidence class per field.
2. Record per body whether CachedNodeNames exist (NY-54c) and whether NM-C01 finds a server route. Do not repeat NR-05: link it for the absent VFX and audio.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Every organic attack, hit and death has a row or an UNRESOLVED.
- Twilla upper and lower halves have separate rows (NY-54f).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c03`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c03;`. First step: `git merge --ff-only npc-combat-master/c1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c03\.claude\reports\npc-combat-master\NM-C03-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C03 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C04 Binding registry: humanoids by weapon class (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C1. Status: Ready. Depends: none.
- Branch `npc-combat-master/c04-registry-humanoid`, worktree `nm-c04` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c04-registry-humanoid nm-c04`), integration branch `npc-combat-master/c1-integration`.
- Commit subject: `docs(re): binding registry for humanoid combat by weapon class (NM-C04)`.
- Test type: none (docs). Findings: NF-07, NF-11, NF-13. Docs rows: Analysis: `docs/analysis/npc-combat-master/registry/bindings-humanoid.md` (new).

**Goal.** Deliverable 17.3 for humanoids: staff Jaffa (34, 1380, 1381), SMG human (1395), unarmed Bull Jaffa (82), ribbon (211, 210, 1404), NID (24), and the summoned Straegis Fighter pet template 350 (body `MOB_StraegisFighter`; the matrix binds it here) with the other four pet templates the families table binds to this packet.

**Files.**

- New `docs/analysis/npc-combat-master/registry/bindings-humanoid.md` (under 450 lines).

**Steps.**

1. Use the binding-registry format of contract C5 exactly: one row per (template, attack or reaction), the ten fields of handoff 10 plus `verdict` (`server-row-possible`, `client-patch`, `unresolved`) and the evidence class per field.
2. Key by weapon class (staff, SMG, pistol, unarmed, ribbon) and body set (`BS_HumanMale`, Jaffa, Goa'uld). Name the AnimSet that holds the staff melee and the ribbon cast animations.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Every weapon class has attack, hit and death rows.
- The ribbon rows say whether a cast animation exists for `BS_` bodies (input for NM-D15).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c04`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c04;`. First step: `git merge --ff-only npc-combat-master/c1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c04\.claude\reports\npc-combat-master\NM-C04-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C04 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C05 Hit SequenceNames for bodies 74, 78, 81 (carried NY-53l)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C1. Status: Reviewed-ship. Depends: none.
- Branch `npc-combat-master/c05-hit-sequence-names`, worktree `nm-c05` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c05-hit-sequence-names nm-c05`), integration branch `npc-combat-master/c1-integration`.
- Commit subject: `docs(re): hit sequence names for bodies 74, 78 and 81 (NM-C05, NY-53l)`.
- Test type: none (docs). Findings: NF-08. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/hit-sequence-names.md` (new).

**Goal.** Carried NY-53l (ny-53a-ruling F4): find the hit SequenceNames and SequenceListPlayer node names for bodies 74, 78 and 81.

**Files.**

- New `docs/analysis/npc-combat-master/re/hit-sequence-names.md` (under 400 lines).

**Steps.**

1. Read finding F4 in `docs/analysis/npc-combat-v1-2/worknotes/ny-53a-ruling.md` and answer it exactly. This packet's rules replace the original's.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Each body has its hit SequenceNames and node names, or UNRESOLVED with where you looked.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c05`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c05;`. First step: `git merge --ff-only npc-combat-master/c1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c05\.claude\reports\npc-combat-master\NM-C05-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C05 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C06 Sing_Target PlayOneShot 2368 and the player Hit slot (carried NY-53m)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C1. Status: Reviewed-ship. Depends: none.
- Branch `npc-combat-master/c06-player-hit-slot`, worktree `nm-c06` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c06-player-hit-slot nm-c06`), integration branch `npc-combat-master/c1-integration`.
- Commit subject: `docs(re): Sing_Target one-shot 2368 and the player Hit slot (NM-C06, NY-53m)`.
- Test type: none (docs). Findings: NF-08. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/player-hit-slot.md` (new).

**Goal.** Carried NY-53m (ny-53a-ruling F5).

**Files.**

- New `docs/analysis/npc-combat-master/re/player-hit-slot.md` (under 300 lines).

**Steps.**

1. Read finding F5 in `docs/analysis/npc-combat-v1-2/worknotes/ny-53a-ruling.md` and answer it exactly. This packet's rules replace the original's.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- F5 answered or UNRESOLVED with where you looked.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06;`. First step: `git merge --ff-only npc-combat-master/c1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06\.claude\reports\npc-combat-master\NM-C06-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C06 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C06a Hit-reaction pipeline rows 53 and 272 in 1-based numbering

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C1. Status: BlockedDependency. Depends: NM-C06 merged into `npc-combat-master/c1-integration` (this packet cites its `re/player-hit-slot.md`).
- Branch `npc-combat-master/c06a-hit-pipeline-rows`, worktree `nm-c06a` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c06a-hit-pipeline-rows nm-c06a`), integration branch `npc-combat-master/c1-integration`.
- Commit subject: `docs(re): correct the Sing_Target rows of the hit-reaction pipeline (NM-C06a)`.
- Test type: none (docs). Findings: NF-08. Docs rows: RE: `docs/reverse-engineering/findings/hit-reaction-pipeline.md` (rows 53 and 272). About 15k working tokens.

**Goal.** The NM-C06 ruling (`worknotes/NM-C06.md`, follow-up NM-C06a): the findings doc calls Kismet object 2368 a `PlayOneShot`, but it is a `SeqCond_CompareObject` (the local-player compare), and its line-53 `Sing_Target` row looks off by one in places (`hitDamage` 4124 where NM-C06 reads `Key Name <- 4125`; `hitSocket` = `Center` on 3338, which NM-C06 reads as the `Name2` variable of 802). Fix both rows from the extractor, not by relabelling.

**Files.**

- `docs/reverse-engineering/findings/hit-reaction-pipeline.md` only (437 lines, CRLF, no gen block): the line-53 `Sing_Target` row and the line-272 sentence. Nothing else in the file.

**Steps.**

1. Read `docs/analysis/npc-combat-master/re/player-hit-slot.md` (NM-C06) for the package and the export numbers it uses.
2. Run `python -I tools/kismet_extractor.py <that package> --graph` (its `extract_kismet_node` output; export indices are 1-based) and re-derive every export number in the line-53 row from that output: each Kismet object, each variable link and its value.
3. Line 53: replace each number that does not match with the extractor's number; a number the output cannot settle becomes `UNRESOLVED (NM-C06a: <where you looked>)`. Add one sentence after the table naming the convention: export numbers are 1-based as `tools/kismet_extractor.py` prints them, and variable-link direction is inferred (as `re/player-hit-slot.md` states).
4. Line 272: replace "`PlayOneShot` 2368" with "`SeqCond_CompareObject` 2368 (the local-player compare)" and cite `docs/analysis/npc-combat-master/re/player-hit-slot.md`.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check; `(Get-Content` is blocked, so count lines with `[IO.File]::ReadAllLines(<abs path>).Count`: still 437 plus at most 2.

**Acceptance.**

- Every number in rows 53 and 272 matches the 1-based extractor output, or is marked UNRESOLVED with where you looked.
- No line of the file outside rows 53 and 272 (and the one convention sentence) changes: `git diff --stat` shows one file.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06a`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06a;`. First step: `git merge --ff-only npc-combat-master/c1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed; edit only the two rows named under **Files**. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06a\.claude\reports\npc-combat-master\NM-C06a-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C06a <done|blocked|failed> <commit-sha|-> <report-path>`.
