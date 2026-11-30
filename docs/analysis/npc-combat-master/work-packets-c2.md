# NPC combat master: Waves C2 and C3: hit, death, projectile, sound, client patches

> Handoff 14 Wave C: hit and death, projectile, sound, client-patch register. Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

## Wave C2

### NM-C07 Address-map rows and NX-32a findings index (carried NX-32e)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C2. Status: Ready. Depends: none.
- Branch `npc-combat-master/c07-nx32e-address-map`, worktree `nm-c07` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c07-nx32e-address-map nm-c07`), integration branch `npc-combat-master/c2-integration`.
- Commit subject: `docs(re): reconcile damage-pipeline address rows (NM-C07, NX-32e)`.
- Test type: none (docs). Findings: NF-08. Docs rows: RE: the address map and findings index the NX-32a ruling names.

**Goal.** Carried NX-32e. Only the address-map rows and the memory note remain; the findings-index rows landed in the v1-1 close-out.

**Files.**

- The files the NX-32e section of `docs/analysis/npc-combat-v1-1/worknotes/nx-32a-ruling.md` names, except the findings index.

**Steps.**

1. Read the NX-32e part of `docs/analysis/npc-combat-v1-1/worknotes/nx-32a-ruling.md` and do it. Skip `regen.py`.

**Test.** None (docs-only).

**Lane, in order.** None. CRLF check.

**Acceptance.**

- Address-map rows reconciled; memory note committed in `.claude/agent-memory/game-archaeology-specialist/`.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c07`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c07;`. First step: `git merge --ff-only npc-combat-master/c2-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c07\.claude\reports\npc-combat-master\NM-C07-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C07 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C08 Jaffa staff projectile pipeline (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C2. Status: Ready. Depends: none.
- Branch `npc-combat-master/c08-staff-projectile`, worktree `nm-c08` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c08-staff-projectile nm-c08`), integration branch `npc-combat-master/c2-integration`.
- Commit subject: `docs(re): how the client draws a staff-weapon bolt (NM-C08)`.
- Test type: none (docs). Findings: NF-11, NF-01. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/staff-projectile.md` (new).

**Goal.** No projectile leaves the staff weapon (staff Jaffa rows 10, 11 FAIL; Praxis Guard and Lieutenant rows). Find how the client draws a staff bolt and what the server must send.

**Files.**

- New `docs/analysis/npc-combat-master/re/staff-projectile.md` (under 400 lines).

**Steps.**

1. Start from NY-22a (`getAmmoType` NVP; grep NY-22a under `docs/analysis/npc-combat-v1-2/`) and the staff weapon template on 34, 1380, 1381.
2. Trace: the weapon's fire event set and sequence, the socket the bolt spawns from, the projectile class or particle, what decides its travel and impact (a timer NVP, the target hit sequence), and whether the ammo type comes from an item property the server must set.
3. List what Cimmeria sends today for a staff cast (from `crates/cell-combat/src/cell/abilities/use_ability/fire.rs` and the seeds) against what the client needs.
4. For NM-A16 (D-NM6): a projectile travel table, one row per NPC projectile weapon or ability the audits name (staff bolt, Ashrak ribbon if it travels, grenade arcs): the travel speed in m/s or a fixed impact delay in ms, with where the value comes from (client property, sequence timing, legacy data). A value with no evidence stays `UNRESOLVED`; NM-A16 then uses its documented default and marks the row.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- The bolt's asset chain is named end to end, or the first missing link is named.
- A server-side change list for NM-D10, or a client requirement for NM-C12.
- The travel table exists, every row with a value and source or `UNRESOLVED`.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c08`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c08;`. First step: `git merge --ff-only npc-combat-master/c2-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c08\.claude\reports\npc-combat-master\NM-C08-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C08 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C09 Combat sound inventory and the missing-asset list (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C2. Status: Ready. Depends: none.
- Branch `npc-combat-master/c09-sound-inventory`, worktree `nm-c09` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c09-sound-inventory nm-c09`), integration branch `npc-combat-master/c2-integration`.
- Commit subject: `docs(re): combat sound inventory per roster NPC (NM-C09)`.
- Test type: none (docs). Findings: NF-10. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/sound-inventory.md` (new).

**Goal.** Deliverable 17.8 (sound part): which roster NPC has which attack, hit and death sounds in the client, how each is triggered, and which are missing. Covers the NID late sound.

**Files.**

- New `docs/analysis/npc-combat-master/re/sound-inventory.md` (under 400 lines).

**Steps.**

1. Sources: FMOD event files (`.fev`, `.fsb`) and the sequences the event sets name. NY-54h found `abil_strae.fev` unreferenced: say what would reference it.
2. Per roster template: sound event, trigger (sequence start, AnimNotify, impact), evidence class. NID 24: when its fire sound triggers relative to the shot (the comment says too late).
3. A missing-asset table: template, sound expected, where you looked, verdict `absent in client` or `present but not activated`.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Every roster template has a sound row or a missing-asset row.
- The NID timing question has an answer or UNRESOLVED.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c09`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c09;`. First step: `git merge --ff-only npc-combat-master/c2-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c09\.claude\reports\npc-combat-master\NM-C09-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C09 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C10 Death presentation for bodies 74, 75, 81 against 71 and 73 (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C2. Status: Ready. Depends: none.
- Branch `npc-combat-master/c10-death-presentation`, worktree `nm-c10` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c10-death-presentation nm-c10`), integration branch `npc-combat-master/c2-integration`.
- Commit subject: `docs(re): why some combat bodies have no death animation (NM-C10)`.
- Test type: none (docs). Findings: NF-09. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/death-presentation.md` (new).

**Goal.** AMBRat, Rhinolion and Ancient Drone show no death animation; Carnosaur and Lenny do. Find the difference.

**Files.**

- New `docs/analysis/npc-combat-master/re/death-presentation.md` (under 400 lines).

**Steps.**

1. Compare the death sequences, event sets and AnimSets of 74, 75 and 81 against 71 and 73. Link NY-53e (the `Death1`/`Death2` prefix finding) and NY-53i.
2. Per body: death sequence name, whether the server sends it (`death/side_effects.rs:33` `send_death_sequence`), whether the client can play it.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- A verdict per body: server row fix, client patch, or asset absent.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c10`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c10;`. First step: `git merge --ff-only npc-combat-master/c2-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c10\.claude\reports\npc-combat-master\NM-C10-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C10 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C11 Hit-reaction coverage per event set (server test)

- `Host: windows`. Agent: packet-coder. Wave: C2. Status: BlockedDependency. Depends: NM-A06 merged.
- Branch `npc-combat-master/c11-hit-react-coverage`, worktree `nm-c11` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c11-hit-react-coverage nm-c11`), integration branch `npc-combat-master/c2-integration`.
- Commit subject: `test(abilities): hit-reaction coverage per combat event set (NM-C11)`.
- Test type: live-DB investigation. Findings: NF-08. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/nm-c11-hit-coverage.md` (new).

**Goal.** "Hit animation not on every hit" (Bull Jaffa, armed human, NID). Pin for every roster NPC's event sets which result codes (2002-2006) map to a hit sequence and which send nothing.

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/presentation/hit_react_coverage.rs` (under 400 lines) and its `mod` line (create the `presentation` module with a `mod.rs` if it does not exist, and add it to `debug_area_combat/mod.rs`).
- New `docs/analysis/npc-combat-master/worknotes/nm-c11-hit-coverage.md`.

**Steps.**

1. For each roster template (the spawns of `spawnlist_debug_area_roster.sql` and `_reference.sql`, plus the player body) and each result code 2002-2006: call the code path behind `send_target_hit_sequences` (`crates/cell-combat/src/cell/abilities/damage_apply/hit_sequence.rs:137`) and record whether a sequence is sent and which; use NM-A06's rows to see `no_event_for_result_code` and `no_hit_sequence`.
2. Table in the worknote: template x result code -> sequence id or the NM-A06 row name.

**Test.** Live-DB investigation tests; no revert proof.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 hit_react_coverage`.

**Acceptance.**

- Full template x result-code table.
- Every empty cell names the reason (no event set, no sequence for the code).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c11`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c11;`. First step: `git merge --ff-only npc-combat-master/c2-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. Investigation tests pin today's behaviour and change no runtime code. Name them `live_db_investigation_<what>` (live DB) or `investigation_<what>` (no DB). A live-DB test starts with `let pool = require_db_or_skip!();` and its doc comment opens `/// Investigation (NM-C11): pins current behaviour; TEST ONLY, not a fix.`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass, so record whether the DB ran.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_c11`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c11\.claude\reports\npc-combat-master\NM-C11-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C11 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C12 Client patch requirements register

- `Host: windows`. Agent: documentation-writer. Wave: C2. Status: BlockedDependency. Depends: NM-C01..C04, NM-A08, NM-A09, NM-C08..C10 merged.
- Branch `npc-combat-master/c12-client-patch-register`, worktree `nm-c12` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c12-client-patch-register nm-c12`), integration branch `npc-combat-master/c2-integration`.
- Commit subject: `docs(analysis): client patch requirements register (NM-C12)`.
- Test type: none (docs). Findings: NF-02, NF-07, NF-17, NF-18, NF-19. Docs rows: Analysis: `docs/analysis/npc-combat-master/client-patch-requirements.md` (new).

**Goal.** Deliverable 17.7. One place listing every fix that needs the client, as a versioned, reversible requirement (D-NM8, D-NM9, D-NM10, D-NM11, D-NM24). This register is the input of the K track ([work-packets-k1.md](work-packets-k1.md), [work-packets-k2.md](work-packets-k2.md)): every approved row names the K packet that builds it, and a row with no approved decision stays `BlockedDecision`. This packet authors no patch.

**Files.**

- New `docs/analysis/npc-combat-master/client-patch-requirements.md` (under 400 lines).

**Steps.**

1. One row per requirement: id `CP-nn`, what it fixes (finding and UAT rows), the client asset or code it changes, why no server-only route exists (link the RE doc), reversibility, distribution (signed manifest, NM-K10), decision id, the K packet that builds it (NM-K02..K08, or `NM-K09` for a later client defect), and status (`approved`, or `BlockedDecision` when its decision is open; the Titan animation rows are `approved` under D-NM24, owner 2026-11-29).
2. Sources: NM-A08, NM-A09, NM-C01-C04, NM-C08-C10, and the D-NY18/D-NY19 history. Append later rows (NM-A11, NM-A12, NM-A13, NM-D15, NM-D17) as `pending <packet>`.

**Test.** None (docs-only).

**Lane, in order.** None. CRLF check; links resolve.

**Acceptance.**

- Every row links its evidence and its decision id.
- No row claims a fix is done; every approved row names its K packet.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c12`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c12;`. First step: `git merge --ff-only npc-combat-master/c2-integration`; if it is not a fast-forward, return `blocked`.
2. Edit only the files listed under **Files**. Documentation only: no code, no seed.
3. Check `docs/` first and link, do not restate. Walk `docs/agents/doc-update-map.md` and list the rows you touched in the report.
4. Write for the named audience; one topic per file; relative links; every link and anchor must resolve (check them before you commit).
5. Do not run `tools/docs-gen/regen.py`; the close-out (NM-G07) runs it once.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c12\.claude\reports\npc-combat-master\NM-C12-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C12 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C06b Player body Abilities Hit entry (RE, optional)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C2. Status: BlockedDependency (optional: the orchestrator schedules it only if the player self-flinch question still matters to the completion matrix (`completion-matrix.md`); a scheduling call, not an owner decision). Depends: wave C1 merged (NM-C06 integrated).
- Branch `npc-combat-master/c06b-player-hit-abilities`, worktree `nm-c06b` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c06b-player-hit-abilities nm-c06b`), integration branch `npc-combat-master/c2-integration`.
- Commit subject: `docs(re): the player body's Abilities KD entries (NM-C06b)`.
- Test type: none (docs). Findings: NF-08. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/player-hit-abilities.md` (new). About 25k working tokens.

**Goal.** The NM-C06 ruling (`worknotes/NM-C06.md`, follow-up NM-C06b): ny-53a-ruling F5 part 3 is still open. Dump the player body's `Abilities` KD entries and say whether any of them carries a `Hit` sequence the client would play on the local player.

**Files.**

- New `docs/analysis/npc-combat-master/re/player-hit-abilities.md` (under 300 lines), a sibling of `re/player-hit-slot.md`. Nothing else.

**Steps.**

1. Read `re/player-hit-slot.md` (NM-C06) and F5 in `docs/analysis/npc-combat-v1-2/worknotes/ny-53a-ruling.md`; take the player body package names from them.
2. Under `CookedPC\Packages\Character`, list every `Abilities` KD entry of the player body: entry name, the sequence or AnimSet it points to, and whether a `Hit` (or `Hit*`) slot is present. Reuse `tools/kismet_extractor.py` or the `cimmeria-upk` readers; do not write a new parser.
3. Verdict: does the client have a self-flinch `Hit` entry for the player body, yes, no, or UNRESOLVED with where you looked.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Every `Abilities` entry of the player body is listed with its evidence class, and F5 part 3 has a verdict.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06b`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06b;`. First step: `git merge --ff-only npc-combat-master/c2-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06b\.claude\reports\npc-combat-master\NM-C06b-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C06b <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave C3

### NM-C13 Presentation rows for bodies that already have CachedNodeNames

- `Host: windows`. Agent: packet-coder. Wave: C3. Status: BlockedDependency. Depends: NM-C02 merged.
- Branch `npc-combat-master/c13-cnn-body-rows`, worktree `nm-c13` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c13-cnn-body-rows nm-c13`), integration branch `npc-combat-master/c3-integration`.
- Commit subject: `feat(seeds): attack presentation rows for BattleWalker, drone and PRU (NM-C13)`.
- Test type: live-DB. Findings: NF-07, NF-10, NF-11. Docs rows: Seeds: the row comment; Gameplay: `docs/gameplay/npc-ai.md` presentation table if it has one.

**Goal.** Part of carried NY-54p: author `npc_ability_presentation` rows and event sets for BattleWalker 70, hostile Malfunctioning Drone 1396 and PRU 4, whose bodies have CachedNodeNames, from the NM-C02 rows marked `server-row-possible`. Also create the shared seed file the D-wave packets append to (contract C10).

**Gate.** Spec at gate for the values: the architect copies the NM-C02 rows (sequence names, NVPs) into this section before dispatch. The file and marker work below is fixed.

**Files.**

- New `db/resources/Events/Seed/npc_master_events.sql` with one marker block per later packet (C10), and its `\ir resources/Events/Seed/npc_master_events.sql` include in `db/database.sql` directly after the `creature_v2_events.sql` include.
- `db/resources/Entities/Seed/npc_ability_presentation.sql`: the same marker blocks, then this packet's rows under `-- NM-C13`.
- A live-DB test in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/presentation.rs` (extend; it exists).

**Steps.**

1. Ids from contract C3 (1618-1623, 3128-3133) only.
2. Every row carries a comment with its NM-C02 registry row and evidence class.
3. Do not touch template 69 (D-NM13).

**Test.** Live-DB: each new row loads and `presentation_override` returns it for (template, ability). Revert proof: drop one row, the test fails.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 presentation`.

**Acceptance.**

- Rows only for `server-row-possible` bindings; others stay UNRESOLVED in the registry.
- The marker blocks of C10 exist in both files.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c13`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c13;`. First step: `git merge --ff-only npc-combat-master/c3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_c13`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c13\.claude\reports\npc-combat-master\NM-C13-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C13 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C14 Presentation rows for creatures without CachedNodeNames (gated)

- `Host: windows`. Agent: packet-coder. Wave: C3. Status: BlockedDependency. Depends: NM-C01, NM-C03 merged; a server route from NM-C01, or wave K1a merged (NM-K05, the D-NM10 creature CachedNodeNames patch).
- Branch `npc-combat-master/c14-non-cnn-creature-rows`, worktree `nm-c14` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c14-non-cnn-creature-rows nm-c14`), integration branch `npc-combat-master/c3-integration`.
- Commit subject: `feat(seeds): attack presentation for creature bodies via the one-shot route (NM-C14)`.
- Test type: live-DB. Findings: NF-07, NF-08, NF-09. Docs rows: Seeds: row comments.

**Goal.** Carried NY-54p for 71, 73, 74, 75, 76: rows that reach their attack, hit and death nodes, through the NM-C01 server route if one exists. If NM-C01 says client patch, NM-K05 ([work-packets-k1.md](work-packets-k1.md)) builds the D-NM10 patch and this packet adds the server rows that drive it.

**Gate.** Spec at gate. D-NM10 is approved; the client patch applies unless NM-C01 finds a server route.

**Files.**

- `db/resources/Events/Seed/npc_master_events.sql` under `-- NM-C14`; `npc_ability_presentation.sql` under `-- NM-C14`; the live-DB test.

**Steps.**

1. Spec at gate. Ids 1624-1631 and 3134-3141.

**Test.** Live-DB row-load test with a revert proof.

**Lane, in order.** As NM-C13.

**Acceptance.**

- Per body, the NM-C01 route rows exist, or the packet closes as client-patch with a NM-C12 row.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c14`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c14;`. First step: `git merge --ff-only npc-combat-master/c3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_c14`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c14\.claude\reports\npc-combat-master\NM-C14-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C14 <done|blocked|failed> <commit-sha|-> <report-path>`.
