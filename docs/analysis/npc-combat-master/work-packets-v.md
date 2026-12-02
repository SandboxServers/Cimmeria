# NPC combat master: Waves V1-V4: lab checkpoints

> D-NM23 point 7: four smaller lab runs between the waves, so a regression shows up next to the wave that caused it instead of at the end. NM-G03 stays the final integrated run. Contract (C2, C12) and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

How the checkpoints work:

- **Approval.** The owner approved the checkpoint plan on 2026-11-29 (D-NM25). Every run still needs the user's yes to "may I use the lab now?" at the time (D-NY11); the orchestrator asks it, the packet never asks.
- **Each checkpoint is a wave of one.** `ops` cuts `npc-combat-master/v<n>-integration` (worktree `nm-v<n>-int`) from `origin/main` when the checkpoint's waves have merged, and the packet worktree `nm-v0<n>` from it. The results file ships as one docs PR per checkpoint; a wave of one has no wave review loop.
- **What a run records** (contract C12): the server commit and host; the client build; every client patch applied to the lab client with its id, version and zip SHA-256, or "stock client, no campaign patch".
- **A failing row** becomes a finding with its evidence. The architect cuts its fix as an NM-G05 packet, and that fix's mandatory retest row goes into the next checkpoint or NM-G03 (NM-G05 rule). A fix cut from a failed row names its retest row in the next checkpoint listed here, not only in NM-G03.
- **Row format** in the results file: `| V0<n>-<k> | step | expected | observed | evidence | status label |`. Evidence is the NM-A01 trace rows of the same cast, the server log lines and the packet-tap window (`lab_timeline`). No screenshot is committed (it can show account names); cite its file name in the report instead.

## Wave V1

### NM-V01 Lab checkpoint: cast scheduling, aim, projectile timing and player melee

- `Host: windows`. Agent: orchestrator-run lab session (lab-uat skill). Wave: V1. Status: BlockedDependency (D-NM25 approved; the user's yes at run time). Depends: waves A3 and A4 merged.
- Branch `npc-combat-master/v01-lab-checkpoint`, worktree `nm-v01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/v01-lab-checkpoint nm-v01`), integration branch `npc-combat-master/v1-integration`.
- Commit subject: `docs(analysis): lab checkpoint V01, timing and melee (NM-V01)`.
- Test type: lab (live client). Findings: NF-01, NF-02, NF-03, NF-04. Docs rows: Analysis: `docs/analysis/npc-combat-master/lab/nm-v01-results.md` (new).

**Goal.** Confirm in the real client what waves A3 and A4 changed: an NPC fires only once it faces its target (NM-A10, A18), relaunches at its seeded cooldown (NM-A15), its projectile damage lands on impact (NM-A16, A17), the player's melee lands (NM-A11), the Beacon's effects end with it (NM-A12), and the target frame shows portrait and Health (NM-A13 server part; the Lua part is NM-K06, checked in NM-V03).

**Files.**

- New `docs/analysis/npc-combat-master/lab/nm-v01-results.md` (under 300 lines).

**Steps.**

1. Stock client, no campaign patch. In the Debug Area (world 1300), one row per check, each correlated with its NM-A01 trace rows:
   - V01-1: stand behind the armed human 1395 and pull it -> it turns, then fires; no effect leaves before it faces you.
   - V01-2: circle the armed human at 6 m -> it keeps turning; every shot leaves while facing you (NM-A18's orbit case).
   - V01-3: fight the Bull Jaffa 82 for 30 s -> the gap between casts matches the seeded cooldown within one 100 ms tick (read the `npc_cast_scheduled` rows).
   - V01-4: let a staff Jaffa (34) fire at 20 m -> damage and the hit reaction come when the bolt arrives, not at launch (only if NM-A16 seeded a row for it; otherwise `Test blocked`, no row).
   - V01-4b: an Ashrak (211) ribbon shot lands at once (no travel row, D-A16-1).
   - V01-5: melee an NPC from 2 m -> the hit lands and the combat log shows it.
   - V01-6: kill the Straegis Beacon 77 -> its beam and red circle end with it.
   - V01-7: target three different NPCs -> the frame shows portrait, Health and Focus each time.

**Test.** Live client, graded against the server log and the packet tap.

**Lane, in order.** Lab tools only.

**Acceptance.**

- V01-A: every row graded with evidence; a skipped row is `Test blocked` with the reason.
- V01-B: the header records the server commit, host, client build and "stock client, no campaign patch".

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-v01`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-v01;`. First step: `git merge --ff-only npc-combat-master/v1-integration`; if it is not a fast-forward, return `blocked`.
2. This packet drives the lab. The orchestrator asks the user "may I use the lab now?" and dispatches it only after a yes; the brief must quote that yes with its time. Without it, return `blocked lab-not-approved`. The owner approved the lab checkpoints on 2026-11-29 (README § Decisions, D-NM25); that approval does not replace the run-time yes.
3. Load the `lab-uat` skill. Take the lab lease, use a Haiku `lab-driver` with an exact step list, front-load the gotchas (stand 4-6 m off targets, clear dialogs first) and verify every driver claim against the server log and the packet tap.
4. No code, seed or patch changes. A failing row becomes a finding with its evidence, not a fix; the architect cuts the fix as a NM-G05 packet.
5. A row is live-verified only with live-client evidence. Every run records the server commit and host, and every client patch applied to the lab client with its id, version and zip SHA-256 (or "stock client, no campaign patch").
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Mark a result `TEST ONLY / NOT TESTED LIVE` unless live-client evidence for it exists (rule 5); a row that was run live carries its actual status and evidence.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-v01\.claude\reports\npc-combat-master\NM-V01-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-V01 <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave V2

### NM-V02 Lab checkpoint: turning, spacing, cover and disengage

- `Host: windows`. Agent: orchestrator-run lab session (lab-uat skill). Wave: V2. Status: BlockedDependency (D-NM25 approved; the user's yes at run time). Depends: waves B2 and A3 merged.
- Branch `npc-combat-master/v02-lab-checkpoint`, worktree `nm-v02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/v02-lab-checkpoint nm-v02`), integration branch `npc-combat-master/v2-integration`.
- Commit subject: `docs(analysis): lab checkpoint V02, movement and spacing (NM-V02)`.
- Test type: lab (live client). Findings: NF-05, NF-06, NF-14, NF-21. Docs rows: Analysis: `docs/analysis/npc-combat-master/lab/nm-v02-results.md` (new).

**Goal.** Confirm the movement fixes: NPCs turn smoothly at the engine rate (NM-B01, B02), stop at their body radius instead of inside the player (NM-B04), the NID guards choose cover and distance as D-NM7 says (NM-B07), and disengage, reset, re-aggro and the two-player switch still work (NM-B08 rows).

**Files.**

- New `docs/analysis/npc-combat-master/lab/nm-v02-results.md` (under 300 lines).

**Steps.**

1. Stock client. One row per check:
   - V02-1: walk a half circle around a melee NPC -> it rotates through the turn, with no snap.
   - V02-2: let three melee bodies of different sizes reach you -> each stops at its reach plus body radius, none inside you.
   - V02-3: pull a NID guard -> it takes cover or holds distance and fires while walking only when facing you.
   - V02-4: run out of leash range, then return -> the NPC resets, heals and re-aggros normally.
   - V02-5: with a second client, switch aggro between two players (lab parallel clients) -> the NPC turns to the new target before it fires (NM-A18's target-switch case).

**Test.** Live client, graded against the server log and the packet tap.

**Lane, in order.** Lab tools only.

**Acceptance.**

- V02-A: every row graded with evidence; a skipped row is `Test blocked` with the reason.
- V02-B: the header records the server commit, host, client build and "stock client, no campaign patch".

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-v02`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-v02;`. First step: `git merge --ff-only npc-combat-master/v2-integration`; if it is not a fast-forward, return `blocked`.
2. This packet drives the lab. The orchestrator asks the user "may I use the lab now?" and dispatches it only after a yes; the brief must quote that yes with its time. Without it, return `blocked lab-not-approved`. The owner approved the lab checkpoints on 2026-11-29 (README § Decisions, D-NM25); that approval does not replace the run-time yes.
3. Load the `lab-uat` skill. Take the lab lease, use a Haiku `lab-driver` with an exact step list, front-load the gotchas (stand 4-6 m off targets, clear dialogs first) and verify every driver claim against the server log and the packet tap.
4. No code, seed or patch changes. A failing row becomes a finding with its evidence, not a fix; the architect cuts the fix as a NM-G05 packet.
5. A row is live-verified only with live-client evidence. Every run records the server commit and host, and every client patch applied to the lab client with its id, version and zip SHA-256 (or "stock client, no campaign patch").
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Mark a result `TEST ONLY / NOT TESTED LIVE` unless live-client evidence for it exists (rule 5); a row that was run live carries its actual status and evidence.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-v02\.claude\reports\npc-combat-master\NM-V02-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-V02 <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave V3

### NM-V03 Lab checkpoint: client patches and presentation rows

- `Host: windows`. Agent: orchestrator-run lab session (lab-uat skill). Wave: V3. Status: BlockedDependency (D-NM25 approved; the user's yes at run time). Depends: waves K1a and C3 merged.
- Branch `npc-combat-master/v03-lab-checkpoint`, worktree `nm-v03` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/v03-lab-checkpoint nm-v03`), integration branch `npc-combat-master/v3-integration`.
- Commit subject: `docs(analysis): lab checkpoint V03, client patches and presentation (NM-V03)`.
- Test type: lab (live client, patched). Findings: NF-02, NF-07, NF-08, NF-09, NF-17. Docs rows: Analysis: `docs/analysis/npc-combat-master/lab/nm-v03-results.md` (new).

**Goal.** The lab-load of the wave K1a patches before any of them is published (NM-K10 depends on it), and the presentation rows of wave C3 on top of them: the target-frame pcall (NM-K06) and the creature CachedNodeNames (NM-K05). The wave K1b patches (Titan Heart and base NM-K04, and NM-K02, K03 under D-NM24) are lab-loaded in NM-V04.

**Files.**

- New `docs/analysis/npc-combat-master/lab/nm-v03-results.md` (under 350 lines).

**Steps.**

1. Read `worknotes/k-plan-coordination.md` for each merged K1a patch's id and `after` chain. Apply the committed zips to the lab client in chain order, the CT-58 step 2 way (`docs/analysis/client-tls-oidc/packets-wave5.md` § CT-58). Record each id, version and SHA-256 in the header.
2. Rows, stock client first, then patched, so each patch has a before and an after:
   - V03-1: start the patched client and enter the world -> no crash, no missing-package error, the login and target frame work.
   - V03-2: target an NPC whose portrait call fails -> the frame shows the fallback portrait and Health and Focus keep updating (NM-K06 does not repair the call; it must not require the NPC portrait to appear).
   - V03-3: fight each creature body NM-K05 patched -> its attack, hit and death one-shots play (with the NM-C14 rows).
   - V03-4: fight the bodies NM-C13 covered -> their rows play their own sequences.
3. Per patch, one verdict line `lab-load <id> <pass|fail>`; NM-K10 reads it.

**Test.** Live client, graded against the server log and the packet tap.

**Lane, in order.** Lab tools only.

**Acceptance.**

- V03-A: every merged K1a patch -> a `lab-load` verdict line with its id, version and SHA-256.
- V03-B: every row graded with evidence; a skipped row is `Test blocked` with the reason.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-v03`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-v03;`. First step: `git merge --ff-only npc-combat-master/v3-integration`; if it is not a fast-forward, return `blocked`.
2. This packet drives the lab. The orchestrator asks the user "may I use the lab now?" and dispatches it only after a yes; the brief must quote that yes with its time. Without it, return `blocked lab-not-approved`. The owner approved the lab checkpoints on 2026-11-29 (README § Decisions, D-NM25); that approval does not replace the run-time yes.
3. Load the `lab-uat` skill. Take the lab lease, use a Haiku `lab-driver` with an exact step list, front-load the gotchas (stand 4-6 m off targets, clear dialogs first) and verify every driver claim against the server log and the packet tap.
4. No code, seed or patch changes. A failing row becomes a finding with its evidence, not a fix; the architect cuts the fix as a NM-G05 packet.
5. A row is live-verified only with live-client evidence. Every run records the server commit and host, and every client patch applied to the lab client with its id, version and zip SHA-256 (or "stock client, no campaign patch").
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Mark a result `TEST ONLY / NOT TESTED LIVE` unless live-client evidence for it exists (rule 5); a row that was run live carries its actual status and evidence.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-v03\.claude\reports\npc-combat-master\NM-V03-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-V03 <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave V4

### NM-V04 Lab checkpoint: individual NPC corrections before the roster rollout

- `Host: windows`. Agent: orchestrator-run lab session (lab-uat skill). Wave: V4. Status: BlockedDependency (D-NM25 approved; the user's yes at run time). Depends: waves D2, D3, K1b and K2 merged; NM-V03 done.
- Branch `npc-combat-master/v04-lab-checkpoint`, worktree `nm-v04` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/v04-lab-checkpoint nm-v04`), integration branch `npc-combat-master/v4-integration`.
- Commit subject: `docs(analysis): lab checkpoint V04, per-NPC corrections (NM-V04)`.
- Test type: lab (live client, patched). Findings: NF-10, NF-11, NF-12, NF-17, NF-19, NF-20. Docs rows: Analysis: `docs/analysis/npc-combat-master/lab/nm-v04-results.md` (new).

**Goal.** Confirm the per-NPC fixes of waves D2 and D3 before wave E3 applies the same patterns to the whole roster, and lab-load the wave K1b and K2 patches (NM-K04 Titan Heart and base, NM-K02 and K03 (D-NM24), NM-K07 Twilla, NM-K08 Ancient Drone, and any merged NM-K09 cut).

**Files.**

- New `docs/analysis/npc-combat-master/lab/nm-v04-results.md` (under 350 lines).

**Steps.**

1. Apply the K1a patches as in NM-V03, then the merged K1b and K2 patches and any merged NM-K09 cut in chain order; record each id, version and SHA-256.
2. One row per merged D-wave packet (NM-D07..D19, skipping a reserved one that was never cut), from its acceptance lines. At least:
   - V04-1: Straegis Fighter 78 and Beacon 77 -> their attacks, sounds and deaths play (NM-D07, D08).
   - V04-2: the armed human 1395 and the staff Jaffa 34 -> shot, bolt, sound and hit line up (NM-D09, D10).
   - V04-3: the Ashrak test variant 1397 at its spot -> it can be killed, nothing else aggroes, and its ribbon and hits look as NM-D15 left them (NM-D11, D15).
   - V04-4: kill the Twilla Tree -> its upper half stops turning (NM-D12 with NM-K07).
   - V04-5: the Ancient Drone 81 -> it activates and animates (NM-D17 with NM-K08).
   - V04-6: the Titan beam -> it leaves the generic beam source and the Heart and base effects show as NM-D06 describes (NM-D13, K04).
   - V04-7: NM-K02 and K03 only if merged -> the Titan's idle, movement, attacks, hit, death and phases play; otherwise `Test blocked (NM-K02/K03 not merged)`.
3. Per K1b, K2 or K09 patch, one verdict line `lab-load <id> <pass|fail>`.

**Test.** Live client, graded against the server log and the packet tap.

**Lane, in order.** Lab tools only.

**Acceptance.**

- V04-A: every merged K1b, K2 and K09 patch -> a `lab-load` verdict line with its id, version and SHA-256.
- V04-B: every merged D-wave packet -> at least one graded row.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-v04`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-v04;`. First step: `git merge --ff-only npc-combat-master/v4-integration`; if it is not a fast-forward, return `blocked`.
2. This packet drives the lab. The orchestrator asks the user "may I use the lab now?" and dispatches it only after a yes; the brief must quote that yes with its time. Without it, return `blocked lab-not-approved`. The owner approved the lab checkpoints on 2026-11-29 (README § Decisions, D-NM25); that approval does not replace the run-time yes.
3. Load the `lab-uat` skill. Take the lab lease, use a Haiku `lab-driver` with an exact step list, front-load the gotchas (stand 4-6 m off targets, clear dialogs first) and verify every driver claim against the server log and the packet tap.
4. No code, seed or patch changes. A failing row becomes a finding with its evidence, not a fix; the architect cuts the fix as a NM-G05 packet.
5. A row is live-verified only with live-client evidence. Every run records the server commit and host, and every client patch applied to the lab client with its id, version and zip SHA-256 (or "stock client, no campaign patch").
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
9. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Mark a result `TEST ONLY / NOT TESTED LIVE` unless live-client evidence for it exists (rule 5); a row that was run live carries its actual status and evidence.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-v04\.claude\reports\npc-combat-master\NM-V04-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-V04 <done|blocked|failed> <commit-sha|-> <report-path>`.
