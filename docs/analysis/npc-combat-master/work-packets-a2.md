# NPC combat master: Waves A2 and A3: client timing RE, the aim gate and lifecycle fixes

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
- The proposal names the stock Lua file (path, exact case), the function to wrap and the fallback the frame shows on failure (NM-K06 gate).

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

Integration branch `npc-combat-master/a3-integration`, worktree `nm-a3-int`. Merge order: NM-A10, NM-A10b, NM-A10c, NM-A11, NM-A12, NM-A14, NM-A18 (NM-A18 tests NM-A10's gate as changed by NM-A10b; NM-A13 was closed by the wave-R1 ruling). One PR for the wave. Wave A4 (scheduling and projectile travel) is in [work-packets-a3.md](work-packets-a3.md).

### NM-A10 NPC launches only when it actually faces its target (aim gate)

- `Host: windows`. Agent: packet-coder. Wave: A3. Status: BlockedDependency. Depends: NM-A02, NM-A07, NM-B02 merged.
- Branch `npc-combat-master/a10-aim-gate`, worktree `nm-a10` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a10-aim-gate nm-a10`), integration branch `npc-combat-master/a3-integration`.
- Commit subject: `fix(npc-ai): NPC fires an aimed ability only once it faces its target (NM-A10)`.
- Test type: unit (angle maths) + integration (cell service) + updated NM-A02 pins. Findings: NF-01, NF-05. Docs rows: Gameplay: `docs/gameplay/npc-ai.md`.

**Goal.** The armed human fires before it faces the player (handoff 9.4, row 7 reading) and effects leave the wrong way. D-NM4 says the caster's facing reaches witnesses before its Source `onSequence`; D-NM23 point 3 adds that packet order is not aim. After NM-B02 an NPC turns at the engine pawn rate (`turn_toward`, contract C9), so its yaw can lag its target. This packet checks the real angle: an ability that needs aim launches only when the NPC's current yaw is within `NPC_AIM_TOLERANCE_RAD` of the bearing to its target. Otherwise the NPC keeps turning and the AI retries on the next 100 ms tick. NM-A18 adds the moving-target scenarios.

**Files.**

- New `crates/cell-combat/src/cell/service/npc_ai/facing_gate.rs` (under 200 lines, inline `#[cfg(test)] mod tests`).
- `crates/cell-combat/src/cell/service/npc_ai/mod.rs`: one `mod facing_gate;` line in alphabetical order, and `pub use facing_gate::NPC_AIM_TOLERANCE_RAD;` next to the other `pub use` lines (NM-A18's tests read it).
- `crates/cell-combat/src/cell/service/npc_ai/fight.rs`: at most 6 added lines, directly after the `match chosen_ability` block that returns on `None` (about line 440) and before the `attack_in_place` outcome (about 442). No other line changes.
- New `crates/cell/src/cell/service/tests/npc_ai/facing_gate.rs` (under 200 lines) and its `mod facing_gate;` line in `crates/cell/src/cell/service/tests/npc_ai/mod.rs`, in alphabetical order.
- The NM-A02 pin file `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/sync_by_attack_class.rs`: only the pins this changes, each with a `// NM-A10:` note.
- `docs/gameplay/npc-ai.md`: one paragraph, `Aim gate (NM-A10)`, after the turn-rate paragraph.

**Contract (code shapes).**

```rust
// facing_gate.rs
/// Largest yaw error at which an NPC may launch an aimed ability.
/// Value: an NM-A07 row if it records the client's or the legacy server's
/// aim tolerance (cite it); otherwise RECONSTRUCTED: 15 degrees, about one
/// 100 ms turn step at NPC_TURN_RATE_RAD_PER_SEC (1.92 rad/s x 0.1 s = 0.19 rad)
/// plus margin, so a turning NPC never waits more than one tick past alignment.
pub const NPC_AIM_TOLERANCE_RAD: f32 = 0.2618;

/// Signed smallest difference `wanted - current`, wrapped to [-PI, PI].
pub(super) fn yaw_error(current: f32, wanted: f32) -> f32;

/// True when the cast must wait: the ability needs aim (its target is not the
/// caster) and |yaw_error(npc yaw, bearing to target)| > NPC_AIM_TOLERANCE_RAD.
/// When it returns true it has already called `turn_toward(npc, bearing)`,
/// set `npc.ai_retry_at = Some(now + Duration::from_millis(100))`, inserted
/// `npc_id` into `space_mgr.pending_ai_retries`, and logged one debug row
/// (event="npc_ai_decision", decision_outcome="facing", npc, target and ability
/// ids with names, yaw_error_deg). It never changes cooldowns or the chosen ability.
pub(super) fn defer_until_facing(
    space_mgr: &mut SpaceManager,
    npc_id: u32,
    target_id: u32,
    ability_id: i32,
    now: std::time::Instant,
) -> bool;
```

- Yaw is `direction.y` in the `dx.atan2(dz)` convention of `face_target` (`fight.rs` about line 531). The bearing is computed from the current positions, not cached.
- "Needs aim": the target is another entity. Self-target and ground casts are never gated.
- The fight.rs call: `if super::facing_gate::defer_until_facing(space_mgr, npc_id, target_id, chosen_ability, std::time::Instant::now()) { return; }`.
- Order on the wire stays as D-NM4 says: the facing update reaches witnesses before the Source `onSequence`. The gate only delays the launch; it never sends anything itself.

**Steps.**

1. Read NM-A07 for an aim tolerance; set the constant and its comment from what you find.
2. Write `facing_gate.rs`, the mod lines and the fight.rs call.
3. Write the tests below, then update only the NM-A02 pins that now fail (each with a note).
4. Write the npc-ai.md paragraph (gate, tolerance, its evidence class, the 100 ms retry). Label it CURRENT CIMMERIA IMPLEMENTATION, TEST ONLY / NOT TESTED LIVE.

**Test.**

- Unit, in `facing_gate.rs`: `yaw_error_wraps_across_pi` (from 3.0 to -3.0 is about +0.283, not -6.0); `within_tolerance_does_not_defer`; `outside_tolerance_defers_and_sets_a_retry`; `self_target_is_never_gated`.
- Integration, in `tests/npc_ai/facing_gate.rs`: `npc_facing_away_turns_before_it_fires`: an NPC facing 0 with its target directly behind runs one AI pass; no Source `onSequence` goes out and the NPC has a `FacingGoal`. After `settle_facing` and one `npc_ai_retry_sweep`, exactly one goes out, and the facing update precedes it in the witness's message order (the D-NM4 order check).
- Revert proof: remove the fight.rs call; `npc_facing_away_turns_before_it_fires` fails on "no onSequence".

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell-combat`; `... cargo clippy -p cimmeria-cell-combat --all-targets -- -D warnings`; `... cargo nextest run -p cimmeria-cell-combat facing_gate`. Then fmt and clippy on `-p cimmeria-cell` and `... cargo nextest run -p cimmeria-cell npc_ai`.

**Acceptance.**

- A10-1: an NPC whose yaw is more than the tolerance off its target -> fires nothing that pass, keeps turning, and fires on the first tick within tolerance.
- A10-2: for every NM-A02 attack class the facing update still precedes the Source `onSequence` -> the pin file says so.
- A10-3: no damage value, cooldown value or ability choice changes (the gate only delays) -> no seed diff; the chosen ability in the debug row equals the fired one. When the NPC fires again is NM-A15's job.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a10`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a10;`. First step: `git merge --ff-only npc-combat-master/a3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) takes only the call named above; `death/mod.rs` (686) takes no edit.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a10\.claude\reports\npc-combat-master\NM-A10-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A10 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-A11 Player melee fix (reserved)

- `Host: windows`. Agent: packet-coder. Wave: A3. Status: BlockedDependency. Depends: NM-A03 merged.
- Branch `npc-combat-master/a11-player-melee-fix`, worktree `nm-a11` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a11-player-melee-fix nm-a11`), integration branch `npc-combat-master/a3-integration`.
- Commit subject: `fix(abilities): player melee lands (NM-A11)`.
- Test type: integration (named at gate). Findings: NF-04. Docs rows: Gameplay: the combat doc NM-A03 names.

**Goal.** Fix the gate NM-A03 names. If NM-A03 proves the server accepts melee and the gap is client-side, this packet becomes a client-patch requirement in NM-C12 and closes as "accepted with follow-up".

**Gate.** Written 2026-12-01: [work-packets-gate1.md § NM-A11](work-packets-gate1.md#nm-a11-right-click-fires-the-weapons-melee-binding) replaces this section (including its ruling correction: items 55 and 21 fire RANGED; the melee-only items are 2699 Fists and 3325 Combat Knife). Merged in the wave A5 PR #2127.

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

**Gate.** Written 2026-12-01 and split: [NM-A12a](work-packets-gate1.md#nm-a12a-beacon-cleanup-rows-as-server-side-tests) (the eleven rows as server-side tests; merged in #2127) and [NM-A12b](work-packets-gate1.md#nm-a12b-beacon-beam-end-blockeddecision-od-10) (the beam end). OD-10 was answered 2026-12-01 "Approved for client patch", so NM-A12b becomes a client-patch wave: [work-packets-a12b.md](work-packets-a12b.md) (NM-A12b-1..5, written 2026-12-01).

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

- `Host: windows`. Agent: packet-coder. Wave: A3. Status: **Done (closed at the wave-R1 ruling, worknotes/waveR1.md).** No server fix is cut: A19 leaves none. The work moves client-side to [NM-K06](work-packets-k1.md#nm-k06-target-frame-pcall-lua-patch-d-nm11) and NM-A20 (a server cause a later NM-V03 TF row shows becomes an NM-A20 cut). The original spec below is kept for history and is superseded by the closure. Original status: BlockedDependency; Depends: NM-A04, NM-A08 merged.
- Branch `npc-combat-master/a13-target-frame-fix`, worktree `nm-a13` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a13-target-frame-fix nm-a13`), integration branch `npc-combat-master/a3-integration`.
- Commit subject: `fix(entity): target frame gets what it needs on every select (NM-A13)`.
- Test type: live-DB (NM-A04 pins become assertions). Findings: NF-02. Docs rows: Protocol or gameplay doc named at gate.

**Goal.** Apply the server-side avoidance NM-A08 proposes for the difference NM-A04 finds. Server-only; the client pcall is built by [NM-K06](work-packets-k1.md#nm-k06-target-frame-pcall-lua-patch-d-nm11) (D-NM11), which ships whatever this packet cannot fix from the server.

**Gate.** Spec at gate. If NM-A04 finds the sends identical and NM-A08 finds no server avoidance, close this packet as "client-side, NM-K06" with a NM-C12 entry; NM-K06 then carries the whole fix.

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

### NM-A18 Aim gate scenarios: orbiting target, target switch, repositioning, smooth turn

- `Host: windows`. Agent: packet-coder. Wave: A3. Status: BlockedDependency. Depends: NM-A10 merged into `npc-combat-master/a3-integration` (merge after NM-A10).
- Branch `npc-combat-master/a18-aim-gate-scenarios`, worktree `nm-a18` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a18-aim-gate-scenarios nm-a18`), integration branch `npc-combat-master/a3-integration`.
- Commit subject: `test(npc-ai): aim gate holds for moving and switching targets (NM-A18)`.
- Test type: integration (cell service), regression guards. Findings: NF-01, NF-05. Docs rows: none (tests only).

**Goal.** D-NM23 point 3: prove the NM-A10 gate on the cases where packet order and aim differ. Tests only; if one fails, the packet stops and reports it (the architect cuts the fix).

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/facing_gate_scenarios.rs` (under 350 lines) and its `mod facing_gate_scenarios;` line in `crates/cell/src/cell/service/tests/npc_ai/mod.rs`, in alphabetical order.

**Steps.**

1. Reuse the NPC and witness setup of `tests/npc_ai/facing_gate.rs` (NM-A10) and the tick helpers of `tests/npc_ai/turn_rate.rs` (NM-B02). Drive time only through `facing_tick`, the AI pass and `npc_ai_retry_sweep`; never sleep.
2. Write the four tests below. A helper `launches(&mgr) -> Vec<(yaw_at_launch, target_id)>` reads the Source `onSequence` sends the witness got and the NPC yaw at each send.

**Test.**

- `orbiting_target_never_draws_a_launch_outside_tolerance`: the target moves around the NPC on a 6 m circle at 4 m/s (one step per 100 ms tick) for 10 s. At every launch, |yaw error to the target's position at that tick| <= `NPC_AIM_TOLERANCE_RAD`.
- `rapid_target_switch_never_fires_at_the_old_bearing`: two players 180 degrees apart; the threat top switches every 300 ms for 3 s. Every launch is at the current target, within tolerance of its bearing.
- `repositioned_npc_reaims_before_it_fires`: teleport the NPC 5 m sideways mid-fight (the movement helper the turn-rate tests use); its next launch waits until the yaw error to the target is within tolerance.
- `turn_is_smooth_and_no_launch_happens_mid_turn`: a half turn; each tick's yaw step is at most `NPC_TURN_RATE_RAD_PER_SEC * 0.1 + 1e-4`, no step reverses direction, and no launch happens while the error is above tolerance.
- Revert proof: remove the NM-A10 call in `fight.rs` on a scratch edit (do not commit it); at least the orbit and switch tests fail. Restore it and name the failing tests in the report.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell`; `... cargo clippy -p cimmeria-cell --all-targets -- -D warnings`; `... cargo nextest run -p cimmeria-cell facing_gate`.

**Acceptance.**

- A18-1: the four scenarios pass on the integration branch -> the lane summary lists them.
- A18-2: the revert proof fails at least two of them -> named in the report.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a18`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a18;`. First step: `git merge --ff-only npc-combat-master/a3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. No runtime code changes: a failing scenario is a finding, reported in Open items, not fixed here.
4. Each test must fail when the NM-A10 gate is reverted (prove it as the Test section says).
5. No damage, Health, cooldown, level or difficulty change.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. Docs are CRLF (`git ls-files --eol <file>` shows `w/crlf`). Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
8. File caps: soft 500 lines, hard 700.
9. Results carry evidence classes and status labels; all of them are `TEST ONLY / NOT TESTED LIVE`.
10. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a18\.claude\reports\npc-combat-master\NM-A18-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A18 <done|blocked|failed> <commit-sha|-> <report-path>`.
