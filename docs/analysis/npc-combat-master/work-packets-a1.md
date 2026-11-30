# NPC combat master: Wave A1: reconciliation and shared foundations

> Handoff 14 Wave A: sync and lifecycle, player melee, target frame, persistent effects. Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

## Wave A1

### NM-A01 Combat lifecycle trace rows

- `Host: windows`. Agent: packet-coder. Wave: A1. Status: Reviewed-ship. Depends: none.
- Branch `npc-combat-master/a01-cast-trace`, worktree `nm-a01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a01-cast-trace nm-a01`), integration branch `npc-combat-master/a1-integration`.
- Commit subject: `feat(abilities): one correlated trace row per cast phase (NM-A01)`.
- Test type: unit (LogCapture). Findings: NF-01. Docs rows: Architecture: `docs/architecture/abilities-and-effects-system.md` (one paragraph); Telemetry: `docs/architecture/negative-logging-convention.md` is not touched.

**Goal.** Make one cast traceable in SigNoz from warmup to stat update with one key, so the sync packets (NM-A02, NM-A10, NM-G03) read timing from logs instead of guessing. No behaviour change.

**Files.**

- New `crates/cell-combat/src/cell/abilities/cast_trace.rs` (under 200 lines, the contract C4 shape, inline `#[cfg(test)] mod tests`).
- `crates/cell-combat/src/cell/abilities/mod.rs`: add `pub(crate) mod cast_trace;` in alphabetical order.
- `crates/cell-combat/src/cell/abilities/use_ability/handle.rs`: one `cast_trace::trace(CastPhase::Warmup, ..)` call where the cast's `InstanceId` (`effect_seq`) is minted.
- `crates/cell-combat/src/cell/abilities/use_ability/fire.rs`: one call `CastPhase::AbilityEnd` directly after the `Ability_End` send (the block under the comment "Send the fire animation (Ability_End)", about line 171).
- `crates/cell-combat/src/cell/abilities/use_ability/sequence.rs`: one call `CastPhase::SourceSequence` in `play_ability_sequence` (line 189) after the send.
- `crates/cell-combat/src/cell/abilities/damage_apply/hit_wire.rs`: one call `CastPhase::StatUpdate` after the ON_STAT_UPDATE send (about line 110).
- New `crates/cell-combat/src/cell/abilities/use_ability/tests/cast_trace_order.rs` (under 200 lines) and its `mod` line in `use_ability/tests/mod.rs` (or wherever the sibling test modules are declared): the order test named under **Test**.
- `docs/architecture/abilities-and-effects-system.md`: one paragraph "Cast trace (NM-A01)" naming the target, the phases and the key.

**Steps.**

1. Write `cast_trace.rs` to contract C4 exactly.
2. At each hook, pass the values already in scope. If `effect_seq` is not in scope at a hook (likely in `hit_wire.rs`), pass `None` and add `// nt:id-only effect_seq not in scope here; row cannot be attributed to one cast`. Never present `caster_id + ability_id` as a cast key: two casts by the same caster with the same ability share it. `hit_wire.rs` already has `effect_seq` through `HitWire`, so pass it there. List every hook that still writes `none` in the report. Change no function signature.
3. Names: use the entity and ability names the surrounding rows already log; where a name is not in scope, pass `"unknown"` with an `nt:` comment, as the existing rows do.
4. Do not touch `hit_sequence.rs` (NM-A06 owns it this wave); its `abilities.sequence` rows give the hit-sequence phase.

**Test.** Unit tests in `cast_trace.rs`: `trace_row_carries_phase_and_key` installs `crate::test_support::LogCapture`, calls `trace` once per phase and asserts each captured row has target `abilities.lifecycle`, the phase string and the key. One integration-style test next to an existing fire test (copy the setup of the nearest test in `crates/cell-combat/src/cell/abilities/use_ability/tests/` that drives `fire_cast`) asserts that one NPC cast writes `warmup`, `ability_end` and `source_sequence` rows with the same `cast_trace` value, in that order. Revert proof: remove the `fire.rs` call and the order test fails.

**Lane, in order.** `-p cimmeria-cell-combat`, filter `cast_trace`; then filter `use_ability` as a regression run.

**Acceptance.**

- Every phase in C4 writes exactly one row per cast; rows of one cast share `cast_trace`.
- No signature, behaviour or wire change; existing `use_ability` and `damage_apply` tests pass unchanged.
- The report lists each hook with file:line and whether `effect_seq` was in scope.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a01`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a01;`. First step: `git merge --ff-only npc-combat-master/a1-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a01\.claude\reports\npc-combat-master\NM-A01-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A01 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-A02 Sync and cadence per attack class (investigation)

- `Host: windows`. Agent: packet-coder. Wave: A1. Status: Ready. Depends: none.
- Branch `npc-combat-master/a02-sync-by-attack-class`, worktree `nm-a02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a02-sync-by-attack-class nm-a02`), integration branch `npc-combat-master/a1-integration`.
- Commit subject: `test(npc-ai): pin cast timing per attack class (NM-A02)`.
- Test type: live-DB investigation. Findings: NF-01, NF-14. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/nm-a02-sync.md` (new).

**Goal.** Measure, per attack class, which messages one NPC cast sends to a witnessing player and in which AI and AoI pass each goes out, plus how the 2 s AI cadence quantizes each cooldown. This replaces guesses about "not synchronous" (the NF-01 rows) with numbers.

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/sync_by_attack_class.rs` (under 400 lines).
- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/mod.rs`: add `mod sync_by_attack_class;` in alphabetical order.
- New `docs/analysis/npc-combat-master/worknotes/nm-a02-sync.md` (the measured tables).

**Steps.**

1. Copy the live-DB setup of `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/regression.rs` (seeded Debug Area NPC, one witnessing player, outbound message capture).
2. Attack classes (ability, seeded template): 559 (set 3 or 366 firearm, template 1395), 584 and 710 (set 4, staff Jaffa 34), 1433 (creature, template 76), 221 (template 4 PRU), 3510 (Beacon 77), 733 (set 390; grep the template), 983 (template 71), 1216 (template 1396). Grep `ability_set_id` in `db/resources/Entities/Seed/` for any template you cannot find; skip an ability whose template is not seeded and say so.
3. For each: aggro the NPC on the player at its usual range, run AoI ticks until the first launch and 3 more casts. Record per cast the AoI pass of warmup, `Ability_End`, Source `onSequence`, target hit sequence, `ON_STAT_UPDATE` and any facing (`EntityMoved` or the position update) for the caster, and the AoI pass of the facing write that preceded it.
4. Cooldown table: for each ability, its seeded cooldown, the observed launch interval in passes and seconds, and the 2 s AI cadence quantization (`ceil(cooldown / 2 s) * 2 s`).
5. Assert what you observe (one `live_db_investigation_*` test per class, table-driven is fine). Write both tables to the worknote with labels `Current Cimmeria runtime observed` / CURRENT CIMMERIA IMPLEMENTATION.

**Test.** Live-DB investigation tests, one per attack class. They pin today's ordering, so they fail if a later packet changes it; that is intended (NM-A10 updates them). No revert proof (no runtime change).

**Lane, in order.** `-p cimmeria-cell` fmt and clippy; `pwsh tools/build-lane/live-db-test.ps1 sync_by_attack_class`.

**Acceptance.**

- The worknote has one row per attack class with the six message passes and the facing pass, and the cooldown table.
- It states, per class, whether the caster's facing reaches witnesses before its Source `onSequence` (input to NM-A10 and D-NM4) and whether the hit and damage go out in the same pass as `Ability_End` (H4).
- Every test ran against the live DB (the report quotes the lane line showing it did not skip).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a02`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a02;`. First step: `git merge --ff-only npc-combat-master/a1-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. Investigation tests pin today's behaviour and change no runtime code. Name them `live_db_investigation_<what>` (live DB) or `investigation_<what>` (no DB). A live-DB test starts with `let pool = require_db_or_skip!();` and its doc comment opens `/// Investigation (NM-A02): pins current behaviour; TEST ONLY, not a fix.`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass, so record whether the DB ran.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_a02`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a02\.claude\reports\npc-combat-master\NM-A02-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A02 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-A03 Player melee repro and ranged guard

- `Host: windows`. Agent: rust-gameserver-dev. Wave: A1. Status: Reviewed-ship. Depends: none.
- Branch `npc-combat-master/a03-player-melee-repro`, worktree `nm-a03` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a03-player-melee-repro nm-a03`), integration branch `npc-combat-master/a1-integration`.
- Commit subject: `test(abilities): reproduce the player melee failure (NM-A03)`.
- Test type: integration investigation + guard test. Findings: NF-04. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/nm-a03-player-melee.md` (new).

**Goal.** Find where the player's own melee fails (regression row 2 FAIL; handoff 5) on the server, or prove the server accepts it and the fault is client-side. Guard the working ranged path (row 1 PASS).

**Files.**

- New `crates/cell-combat/src/cell/abilities/use_ability/tests/player_melee_investigation.rs` (under 300 lines) and its `mod` line in `crates/cell-combat/src/cell/abilities/use_ability/tests/mod.rs` (or wherever the sibling test modules are declared).
- New `docs/analysis/npc-combat-master/worknotes/nm-a03-player-melee.md`.

**Steps.**

1. Find the player melee ability the client sends for a melee strike (grep the archetype default abilities and `weapon_requirement.rs`; the handoff 5 lists what the tester did). Record its id and name.
2. Drive `handle_use_ability` (`crates/cell-combat/src/cell/abilities/use_ability/handle.rs:60`) as a player at 1.5 m and 2.5 m from a hostile NPC, with a melee weapon equipped and with none. For each case record which gate rejects or accepts: `check_cast_range` (`cast_range.rs`), `fire_los.rs`, `weapon_requirement.rs`, cooldown, target validity. Record the outbound messages the player receives (Source `onSequence`, hit sequence, damage).
3. Add `investigation_player_melee_<case>` tests that pin each outcome, and `player_ranged_attack_lands_at_ten_metres` as a guard (a real assertion, not an investigation).
4. Write the worknote: the failing gate with file:line, or "server accepts and sends X; the gap is client-side" with the messages listed. Propose the NM-A11 fix shape in one paragraph (no code).

**Test.** Investigation tests pin today's outcome per case. The ranged guard fails if a later change breaks player ranged damage (prove: temporarily edit `check_cast_range` in `cast_range.rs` to reject everything, run, restore it; this one temporary edit is permitted despite rule 3, and `git diff` of `cast_range.rs` must be empty at commit).

**Lane, in order.** `-p cimmeria-cell-combat`, filter `player_melee_investigation`.

**Acceptance.**

- The worknote names the rejecting gate (file:line) or proves server acceptance with the message list.
- The guard test passes and its revert proof is recorded.
- No runtime change.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a03`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a03;`. First step: `git merge --ff-only npc-combat-master/a1-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. Investigation tests pin today's behaviour and change no runtime code. Name them `live_db_investigation_<what>` (live DB) or `investigation_<what>` (no DB). A live-DB test starts with `let pool = require_db_or_skip!();` and its doc comment opens `/// Investigation (NM-A03): pins current behaviour; TEST ONLY, not a fix.`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass, so record whether the DB ran.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a03\.claude\reports\npc-combat-master\NM-A03-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A03 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-A04 Target-frame server audit across the roster

- `Host: windows`. Agent: packet-coder. Wave: A1. Status: Ready. Depends: none.
- Branch `npc-combat-master/a04-target-frame-roster`, worktree `nm-a04` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a04-target-frame-roster nm-a04`), integration branch `npc-combat-master/a1-integration`.
- Commit subject: `test(npc-ai): pin what the target frame receives per roster NPC (NM-A04)`.
- Test type: live-DB investigation. Findings: NF-02. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/nm-a04-target-frame.md` (new).

**Goal.** Extend NY-54b (Titan vs NID only) to every roster NPC and to select, switch, death and respawn, so NM-A13 knows whether the intermittent portrait/Health/Focus (Bull Jaffa comment, handoff 6) has a server cause.

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/target_frame_roster.rs` (under 450 lines).
- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/mod.rs`: add the `mod` line.
- New `docs/analysis/npc-combat-master/worknotes/nm-a04-target-frame.md`.

**Steps.**

1. Start from `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/target_frame_investigation.rs` (NY-54b). Reuse its helpers; do not edit that file.
2. Templates: every spawn in `db/resources/Worlds/Seed/spawnlist_debug_area_roster.sql` and `..._reference.sql`, plus 79 (Titan, spawn 14320).
3. For each, record the entity-enter property cascade the player receives (property id, name, value), including cascade entries 8 and 16, which NY-54b did not compare, and the count of components.
4. For one humanoid (82) and one creature (71), also record what is sent on: target select, switching target to a second NPC, NPC death, NPC respawn while targeted, and re-entering AoI.
5. Pin each with an investigation test. Write a diff table to the worknote: template, property, value, and a column "differs from NID 24".

**Test.** Live-DB investigation tests; no revert proof.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 target_frame_roster`.

**Acceptance.**

- Every roster template has a cascade row set; entries 8 and 16 are compared.
- The worknote ends with a verdict per template: a named difference (server-side candidate for NM-A13), or "no difference found in this recording". An identical cascade is an observation, not proof of a client-side cause: an intermittent server timing fault can produce it, so NM-A13 keeps the server candidate open unless a repeat recording or a client-side finding closes it.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a04`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a04;`. First step: `git merge --ff-only npc-combat-master/a1-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. Investigation tests pin today's behaviour and change no runtime code. Name them `live_db_investigation_<what>` (live DB) or `investigation_<what>` (no DB). A live-DB test starts with `let pool = require_db_or_skip!();` and its doc comment opens `/// Investigation (NM-A04): pins current behaviour; TEST ONLY, not a fix.`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass, so record whether the DB ran.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_a04`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a04\.claude\reports\npc-combat-master\NM-A04-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A04 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-A05 Persistent-effect lifecycle audit: Beacon 3510

- `Host: windows`. Agent: packet-coder. Wave: A1. Status: Ready. Depends: none.
- Branch `npc-combat-master/a05-beacon-effect-lifecycle`, worktree `nm-a05` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a05-beacon-effect-lifecycle nm-a05`), integration branch `npc-combat-master/a1-integration`.
- Commit subject: `test(abilities): pin the Beacon pulse effect lifecycle (NM-A05)`.
- Test type: live-DB investigation. Findings: NF-03. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/nm-a05-effect-lifecycle.md` (new).

**Goal.** The beam stays on the player after the Beacon dies and red circles keep spawning (Beacon comment; handoff 7). Find which server state outlives which event, keeping continued damage apart from continued visuals.

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/beacon_effect_lifecycle.rs` (under 450 lines) and its `mod` line in `corrective/mod.rs`.
- New `docs/analysis/npc-combat-master/worknotes/nm-a05-effect-lifecycle.md`.

**Steps.**

1. Seed facts: template 77 (Beacon), ability set 386 = ability 3510. Find the effect(s) 3510 applies (`db/resources/Abilities/Seed/`, `db/resources/Effects/Seed/effects.sql`) and their duration, tick and stack rules.
2. Cases (table-driven): (1) Beacon dies mid-effect; (2) the player dies; (3) the player leaves range (target loss); (4) the Beacon leashes or resets; (5) the Beacon despawns; (6) the Beacon respawns; (7) the effect is cancelled or expires.
3. For each, record after the event: is the effect still on the player server-side; was an effect-remove or end message sent to the player and to witnesses (name the message); do damage ticks continue; does the Beacon still hold an active cast.
4. If all seven do not fit in this session, do 1, 2, 3 and 6 and return `blocked context` with a worknote listing the rest.

**Test.** Live-DB investigation tests; no revert proof.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 beacon_effect_lifecycle`.

**Acceptance.**

- The worknote has one row per case with the four observations.
- It names every case where the effect, its visuals or its damage outlive the Beacon, with the server function that should end it (file:line) as a candidate for NM-A12.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a05`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a05;`. First step: `git merge --ff-only npc-combat-master/a1-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. Investigation tests pin today's behaviour and change no runtime code. Name them `live_db_investigation_<what>` (live DB) or `investigation_<what>` (no DB). A live-DB test starts with `let pool = require_db_or_skip!();` and its doc comment opens `/// Investigation (NM-A05): pins current behaviour; TEST ONLY, not a fix.`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass, so record whether the DB ran.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_a05`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a05\.claude\reports\npc-combat-master\NM-A05-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A05 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-A06 Hit sequences that send nothing write a row (carried NY-53h)

- `Host: windows`. Agent: packet-coder. Wave: A1. Status: Reviewed-ship. Depends: none.
- Branch `npc-combat-master/a06-hit-sequence-no-send-rows`, worktree `nm-a06` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a06-hit-sequence-no-send-rows nm-a06`), integration branch `npc-combat-master/a1-integration`.
- Commit subject: `feat(abilities): log the hit sequences that send nothing (NM-A06, NY-53h)`.
- Test type: unit (LogCapture). Findings: NF-08. Docs rows: Architecture: `docs/architecture/negative-logging-convention.md`, `docs/architecture/abilities-and-effects-system.md`.

**Goal.** Carried unchanged from NY-53h: a hit with no flinch must show in SigNoz whether no `onSequence` was sent (`no_event_for_result_code`, `no_hit_sequence`). Needed by NM-C11 and NM-G03.

**Files.**

- `crates/cell-combat/src/cell/abilities/damage_apply/hit_sequence.rs`, `crates/cell-combat/src/cell/abilities/damage_apply/hit_sequence_tests.rs`, `docs/architecture/negative-logging-convention.md`, `docs/architecture/abilities-and-effects-system.md` (the four files of the NY-53h spec).

**Steps.**

1. Read the spec section "NY-53h: report the hit sequences that send nothing" in `docs/analysis/npc-combat-v1-2/worknotes/ny-53a-ruling.md` (from line 57) and implement its **Code**, **Tests** and **Docs** parts exactly.
2. Override only the worktree, branch, commit subject, report path and base: use the values in this packet. Its rules list here replaces the spec's rules list.
3. Merge position 1 in wave A1: `ops` merges NM-A06 first, then NM-A01 (NM-A01 does not touch `hit_sequence.rs`).

**Test.** As the NY-53h spec: two `LogCapture` tests, one per new row; revert each row and the matching test fails.

**Lane, in order.** `-p cimmeria-cell-combat`, filter `hit_sequence`; the CRLF check on both docs.

**Acceptance.**

- Both rows exist with target `abilities.sequence` at `debug`, ids paired or `nt:`-commented.
- Both revert proofs recorded.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a06`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a06;`. First step: `git merge --ff-only npc-combat-master/a1-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit unless this packet names the exact line.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a06\.claude\reports\npc-combat-master\NM-A06-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A06 <done|blocked|failed> <commit-sha|-> <report-path>`.
