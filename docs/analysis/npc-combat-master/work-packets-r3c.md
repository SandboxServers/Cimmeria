# NPC combat master: Review 3 follow-up (part 3): spacing investigations, § 15 guards, amendments

> Part 1 ([work-packets-r3a.md](work-packets-r3a.md)) holds contracts C14-C16, wave K0 and wave V0. Part 2 ([work-packets-r3b.md](work-packets-r3b.md)) holds wave R1 and the first amendments. This part answers Lomiada's follow-up of 2026-11-30, which asked for a disposition of every review-3 point ([worknotes/lomiada-review-3.md](worknotes/lomiada-review-3.md), sub-points in [worknotes/lomiada-review-3-subpoints.md](worknotes/lomiada-review-3-subpoints.md)). Dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md). Owner decisions: [owner-decisions.md](owner-decisions.md).

## Summary

| Packet | Wave | What | Why (review 3) |
|---|---|---|---|
| NM-B11 | B2 | Several melee NPCs converging on one player (investigation) | § 7: NPC-to-NPC separation, sub-point 7.8 |
| NM-B13 | B2 | Ranged hold distance per family, stationary and flying bodies (investigation) | § 7: sub-points 7.9-7.11 |
| NM-B12 | B2 | Spacing fix (reserved, spec at gate) | § 7: fixes what B11 and B13 find |
| NM-G08 | G0 | § 15 regression guards: player death and Release, several attackers, seeded cooldowns | § 15: items 15.2, 15.19, 15.20 |

Plus the amendments at the end of this file. With them written, dispatch rule 11 is met for every packet they touch. Totals after this file: 127 packets in 34 waves.

## Wave changes

- **B2** grows from 4 to 7 packets and stays one integration branch, `npc-combat-master/b2-integration` (`nm-b2-int`), shipped as one PR (D-NM18). Merge order: NM-B02, B09, B11, B13, B04, B07, then B12. B11 and B13 start when wave B1 has merged and `b2-integration` is cut; they need nothing from R1. B12's spec is written at its gate, after B04, B10, B11 and B13 have merged.
- **G0** is new: one packet, NM-G08, on `npc-combat-master/g0-integration` (`nm-g0-int`), shipped as one PR. It starts as soon as this amendment merges, before waves A3, A4 and B2 change the code its guards cover. A wave in flight with it ships in the same PR per D-NM22.
- Wave-boundary review: one packet-reviewer holds B2 (7 small packets; B12 is the only fix) and G0 (one packet) on its own.

## Shared rules for the code packets of this file (NM-B11, B13, G08)

Each brief quotes this block with `<wt>`, `<int>` and `<ID>` filled from the packet header.

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>;`. First step: `git merge --ff-only npc-combat-master/<int>`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `crates/cell-combat/src/cell/abilities/death/mod.rs` (686) take no committed edit. A revert proof that edits runtime code does it locally, runs the test, and restores the file before the commit (`git diff --stat` shows only the listed files).
4. Investigation tests pin today's behaviour and change no runtime code. Name them `live_db_investigation_<what>` (live DB) or `investigation_<what>` (no DB). A live-DB test starts with `let pool = require_db_or_skip!();` and its doc comment opens `/// Investigation (<ID>): pins current behaviour; TEST ONLY, not a fix.`. A guard is named for the behaviour it protects and its doc comment carries its revert proof. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass, so record whether the DB ran.
5. Reuse the Debug Area harness in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/mod.rs` (`scene`, `add_player`, `PLAYER`, `WORLD`, `NPC_BASE`) and the loaders the neighbouring files import (`load_spawn_templates`, `load_ability_defs`, `load_effect_defs`, `load_npc_melee_reach`). Do not edit the harness or any existing test file except the one `mod` line the packet names.
6. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
7. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2). Seeds under `db/resources/` are the source of truth; these packets change no seed. The live-DB lane reloads your worktree database (`sgw_nm_<id>`, e.g. `sgw_nm_b11`) from the seeds.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>\.claude\reports\npc-combat-master\<ID>-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `<ID> <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave B2 additions

### NM-B11 Several melee NPCs converging on one player (investigation)

- `Host: windows`. Agent: packet-coder. Wave: B2. Status: BlockedDependency. Depends: wave B1 merged (`b2-integration` cut).
- Branch `npc-combat-master/b11-convergence-investigation`, worktree `nm-b11` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/b11-convergence-investigation nm-b11`), integration branch `npc-combat-master/b2-integration`. Shared rules: `<wt>` = `nm-b11`, `<int>` = `b2-integration`, `<ID>` = `NM-B11`.
- Commit subject: `test(npc-ai): pin where several melee NPCs stop around one player (NM-B11)`.
- Test type: investigation (no DB if the scene alone answers it; live DB for the seeded reach). Findings: NF-06. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/nm-b11-convergence.md` (new).

**Goal.** Review 3 § 7 asks that NPCs do not stand inside each other or inside the player. Each NPC stops on its own reach and nothing separates two NPCs (CURRENT CIMMERIA IMPLEMENTATION: no separation code under `crates/cell-combat/src/cell/service/npc_ai/`). Measure what happens today when three melee NPCs converge.

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/convergence_investigation.rs` (under 350 lines) and its `mod convergence_investigation;` line in `roster/mod.rs`.
- New `docs/analysis/npc-combat-master/worknotes/nm-b11-convergence.md`.

**Steps.**

1. Read `roster/melee_spacing_investigation.rs` (NM-B05) and `roster/spacing_investigation.rs` (NY-54e) for the setup: a still player on the flat pit floor (`PIT` = 250, -725), NPCs Fighting, ten movement ticks per AI tick. Do not edit either file.
2. Case A: templates 82 (Bull Jaffa), 71 (Carnosaur) and 73 (Lenny), each 15 m from the player at bearings 0°, 120° and 240°, all Fighting the player. Run until each has launched its first melee or 20 AI ticks pass.
3. Case B: three Bull Jaffa (82) from the same bearing, 15 m, 17 m and 19 m out (a queue behind each other).
4. Record per NPC: final position, distance to the player (centre to centre), first launch (tick, distance). Record every pairwise NPC-to-NPC distance. Grep `separation|crowd|avoid|slot|spread` under `crates/cell-combat/src/cell/service/npc_ai/` and record the result in the worknote.
5. Worknote: one table per case, a column "inside another body" filled from NM-B05's per-body radius column where NM-B03 gave a value, else `pending NM-B10`. End with one paragraph proposing the NM-B12 shape (no code), naming whether it needs D-NM31 (it does unless NM-B10 finds pawn-pawn blocking in the original client).

**Test.** Investigation tests; no revert proof (shared rule 4).

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell convergence_investigation`; if a test uses the DB, also `pwsh tools/build-lane/live-db-test.ps1 convergence_investigation`.

**Acceptance.**

- Two cases recorded with every pairwise distance.
- The worknote states, per case, whether any two NPCs end closer than their combined radii (or `pending NM-B10`).
- The B12 proposal paragraph exists and names D-NM31 or the B10 evidence it would rest on.

### NM-B13 Ranged hold distance per family, stationary and flying bodies (investigation)

- `Host: windows`. Agent: packet-coder. Wave: B2. Status: BlockedDependency. Depends: wave B1 merged (`b2-integration` cut).
- Branch `npc-combat-master/b13-hold-distance-investigation`, worktree `nm-b13` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/b13-hold-distance-investigation nm-b13`), integration branch `npc-combat-master/b2-integration`. Shared rules: `<wt>` = `nm-b13`, `<int>` = `b2-integration`, `<ID>` = `NM-B13`.
- Commit subject: `test(npc-ai): pin ranged hold distance, stationary and flying bodies (NM-B13)`.
- Test type: live-DB investigation. Findings: NF-06, NF-14. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/nm-b13-hold-distance.md` (new).

**Goal.** Review 3 § 7 asks for spacing that fits each family: ranged NPCs keep a sensible distance, stationary bodies hold and turn, flying bodies keep their height. Only the NID (NM-B06) and the Jaffa Guard 1380 (NY-26, `corrective/tactical_range.rs`) are pinned today.

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/hold_distance_investigation.rs` (under 400 lines) and its `mod hold_distance_investigation;` line in `roster/mod.rs`.
- New `docs/analysis/npc-combat-master/worknotes/nm-b13-hold-distance.md`.

**Steps.**

1. Read `corrective/tactical_range.rs` (NY-26) and `reference/nid_cover_selection_investigation.rs` (NM-B06) for how a ranged NPC's band is read. Do not edit them.
2. Ranged hold: templates 1395 (NR Firearm Human), 34 (SGC Jaffa, staff), 24 (NID Guard, for comparison) and 1396 (NR Hostile Drone), each Fighting a still player from 30 m on the pit floor. Record per template the distance at which it stops closing, whether it closes to melee, its first launch (tick, distance, ability id and name), and the range it used (the ability's seeded `min_range`/`max_range` and any preferred-range constant the chase uses). Then move the player to 5 m from it and record whether it backs off.
3. Stationary: spawns 14344 (Twilla 80) and 14346 (Beacon 77) from the scene. With the player at 10 m and then at 30 m, run 10 AI ticks: record the position (must it stay put?) and the facing after each tick. Then move the player in a quarter circle around it at 10 m over 5 ticks and record the facing per tick and the turn per tick in degrees.
4. Flying: templates 81 (Ancient Drone) and 1396 (NR Hostile Drone). Chase a player 20 m away over uneven ground (pick two points of `debug-area/terrain-survey.md` at least 2 m apart in height, and record them). Per AI tick record the NPC's z and the navmesh floor z at its x, y (the scene's `NavMesh`; if no floor query is reachable from the test, record z only and mark the comparison `Test blocked` with the reason). Grep `PHYS_Flying|hover|fly` under `crates/cell*/src` and record the result.
5. Worknote: one table per part, the evidence class per row, and one paragraph proposing what NM-B12 should change for each family (no code), or "no change" with the reason.

**Test.** Live-DB investigation tests; no revert proof.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 hold_distance_investigation`.

**Acceptance.**

- Four ranged rows, two stationary rows (with the per-tick facing) and two flying rows.
- Each row says which constant or seed value decided the observed distance or height.
- The B12 proposal paragraph exists.

### NM-B12 Spacing fix: separation, hold distance and body height (reserved)

- `Host: windows`. Agent: named at gate (packet-coder if the cut is under 40k working tokens, else split). Wave: B2. Status: BlockedDependency. Depends: NM-B04, B10, B11 and B13 merged into `b2-integration`.
- Spec at gate: the architect writes the cut from the B11 and B13 worknotes and NM-B10's pawn-pawn and hover rows (r3c amendment). One cut per mechanism if more than one is needed (separation; ranged hold; stationary facing; flying height). Each cut names its V02 row (V02-C, H, S or F).
- Pawn-pawn blocking rule (NM-B10 ruling; the script default blocks, the runtime override is settled by NM-B09's native-override row): if B09 finds no override, the blocking flag counts as original (that verifies the flag only, not how the original spread several attackers); a separation mechanism ships ORIGINAL CLIENT VERIFIED only with evidence for the mechanism itself, otherwise it stays RECONSTRUCTED and the evidence rule below and D-NM31 apply (the distance still takes its label from the radius source, B09/B03); if B09 finds an override that clears blocking, D-NM31 is raised; if the question is still UNRESOLVED, the gate raises D-NM31 as a BlockedDecision and OD-3 states "script default blocks; runtime unresolved".
- Evidence rule: a separation or hold distance taken from the original client or legacy data ships as ORIGINAL CLIENT VERIFIED or EARLIEST LEGACY DATA. If none exists, a separation mechanism is RECONSTRUCTED and waits on **D-NM31** ([owner-decisions.md](owner-decisions.md)); the gate raises it as a BlockedDecision and the other cuts go ahead.
- Every cut: a test that fails when the fix is reverted; no damage, Health or cooldown change; `fight.rs` and `death/mod.rs` edits only at lines the cut names.

## Wave G0: § 15 regression guards

### NM-G08 Regression guards: player death and Release, several attackers, seeded cooldowns

- `Host: windows`. Agent: packet-coder. Wave: G0. Status: BlockedDependency. Depends: this review-3 follow-up merged.
- Branch `npc-combat-master/g08-regression-guards`, worktree `nm-g08` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/g08-regression-guards nm-g08`), integration branch `npc-combat-master/g0-integration`. Shared rules: `<wt>` = `nm-g08`, `<int>` = `g0-integration`, `<ID>` = `NM-G08`.
- Commit subject: `test(npc-ai): guard player death, Release and several attackers (NM-G08, review 3 § 15)`.
- Test type: live-DB guards. Findings: NF-21. Docs rows: none.

**Goal.** Review 3 § 15 makes 21 regression items mandatory. Three have no seeded Debug Area guard yet: player death and Release (15.20), several NPCs attacking one player (15.19), and the seeded cooldowns staying the seeded values (15.2). Waves A3, A4 and B2 change those code paths, so the guards land first.

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/regression_section15.rs` (under 400 lines) and its `mod regression_section15;` line in `corrective/mod.rs`.

**Steps.**

1. Read the existing guards first and do not duplicate them: `crates/cell/src/cell/service/tests/npc_ai/dead_player_drop.rs` (`npc_drops_a_dead_player_and_does_not_reacquire_it_after_respawn`, one fixture NPC), `corrective/disengage_and_switch.rs` (NM-B08) and `corrective/loot_and_respawn.rs`. Use the scene from `debug_area_combat/mod.rs`, with seeded templates and abilities.
2. Guard 1, player death and Release: Bull Jaffa 82 and Carnosaur 71 both Fighting one player at melee range, both with the player on their threat list. Kill the player (Health 0, then the death path the existing test uses: `resolve_death_for_test`). Assert: neither NPC keeps the player on its threat list; no damage event for the player is produced after the death tick across 10 AI ticks; after the player's Release (respawn at a point 30 m away, outside both aggro radii) neither NPC is Fighting the player after 10 more AI ticks.
3. Guard 2, several attackers: Bull Jaffa 82 and Carnosaur 71 Fighting one living player whose Health is high enough to survive 20 AI ticks. Assert both NPCs land at least one hit (a damage event from each). Then kill NPC 71: assert NPC 82 keeps fighting and lands a further hit, and no damage event from 71 is produced after its death tick.
4. Guard 3, seeded cooldowns: for the abilities of 82 and 71 as the scene loads them (`load_ability_defs`), assert each cooldown equals the value in its seed row under `db/resources/` (read the seed row directly in the test; assert the seed, not a constant).
5. If a guard fails on today's code, do not fix it. Turn that case into `live_db_investigation_<what>` recording today's behaviour, and list it under Open items with the failing assertion. The architect cuts an NM-G05 packet for it.

**Test.** Revert proof for guard 1: locally remove the two `purge_dead_target_from_threat` calls in `crates/cell-combat/src/cell/abilities/death/mod.rs` (lines 578 and 587 at main `0c2a641ec`), run, see guard 1 fail, restore (shared rule 3). Revert proof for guard 3: locally change one cooldown in the loaded def inside the test (not the seed), see it fail, remove the change. Guard 2 has no cheap revert; say so in the report.

**Lane, in order.** `-p cimmeria-cell` fmt, clippy; `pwsh tools/build-lane/live-db-test.ps1 regression_section15`.

**Acceptance.**

- Three guards green on the live DB (or each failing case converted to a named investigation and listed).
- Revert proofs for guards 1 and 3 recorded with the failing assertion text.

## Contract C15 amendment (client builds)

Every C15 search records the client build it read (C14 version line). Only the QA client build (`Stargate Worlds-QA`) is available to this campaign. A search that finds nothing in it lists every other known original build as an unsearched source. `absent-verified` then means "absent in every available source", and `limitations.md` (NM-G07) names the builds searched and the ones not available. Finding another build later reopens the item as `not-searched-exhaustively`.

## Amendments to existing packets

Each item is part of that packet's spec. A brief cites the packet's own section and this row; where they differ, this row wins. Rows for the same packet in r3b still apply.

| Packet | Amendment |
|---|---|
| NM-B10 | Two more rows per body. (a) Pawn-pawn blocking: whether the original pawn or body archetype blocks other pawns (collision flags on the pawn class and the body's archetype, e.g. `bBlockActors`, `CollideActors`, `CollisionType`), ORIGINAL CLIENT VERIFIED or UNRESOLVED. (b) For 69, 81 and 1396: whether the body flies or hovers (physics mode, a hover or float height property) and the value. Both feed NM-B12. |
| NM-V02 | New rows. V02-C: three melee NPCs (82, 71, 73) converge on the player; no NPC stands inside another or inside the player. V02-H: the hold distance of 1395, 34, 24 and 1396 graded against NM-B13 and B12. V02-S: the Twilla 14344 and Beacon 14346 hold their spot and turn to face a circling player. V02-F: the drones 81 and 1396 keep the height B10 names, or `Not tested` if B10 left it UNRESOLVED. |
| NM-V01..V04 | Each checkpoint ends with the § 15 smoke rows reachable at that point (V01: 15.1, 15.2, 15.8, 15.19, 15.20; V02: 15.3-15.7, 15.17, 15.18; V03: 15.9, 15.13; V04: 15.10-15.16), plus 15.21: the count of server panics and ERROR log rows, and client disconnects, over the run. A declined or skipped run writes `lab/nm-v0<n>-skipped.md` listing every row that stays blocked and why. |
| NM-G01 | Depends also on wave G0 merged. The matrix gains a § 15 section with the 21 rows of [lomiada-review-3-subpoints.md § 15](worknotes/lomiada-review-3-subpoints.md#-15-mandatory-regression-testing-handoff--15-21-items): per row the guard test (file and test name), the lab row, and the C16 milestone reached. A row with no guard says `not covered`. |
| NM-G02 | The checklist gains Section C, "Regression smoke": the 21 § 15 items as short tester steps. Section C repeats rows of Sections A and B on purpose; it is the one exception to G02's no-repeat rule. |
| NM-G03 | The final run grades all 21 § 15 items and adds the stability row (15.21) over the whole run. Header per C14. |
| NM-G05 | A § 15 item that G01 marks `not covered`, or a G08 case converted to an investigation, becomes a guard cut with its retest row. |
| NM-G07 | Also writes `reconstruction-proposals.md`: one entry per `needs-new-reconstruction` item, with why recovery failed (the C15 search trail), the proposal labelled RECONSTRUCTED, and the owner decision it needs. Nothing in it is built in this campaign, and the Horden stays out (D-NM9). `limitations.md` names the client builds searched (C15 amendment). |
| NM-F03 | (a) A table maps each of the 14 encounter types of handoff § 12 (standard ranged, cover-using firearm, melee humanoid, unarmed, staff and Ribbon, organic melee creature, mechanical ranged, flying, large creature, stationary, boss, multi-NPC, mixed melee and ranged, two-player) to a spot and its spawns, or records why no spot fits. (b) Patrol routes: every patrol path's points are listed with their spawn. (c) Line of sight between unrelated ranged encounters: checked if a test helper or tool reads it (grep `line_of_sight|occlud` under `crates/`), else recorded as not checked, with the reason. |
| NM-F04 | The registry gains the columns `expected behaviour`, `test purpose` and `fixture of` (the world template a test-only template stands in for, e.g. 1397 for 211). It also records, per world-1300 combat spawn, whether its template is used by a spawn outside world 1300 (`shared`). |
| NM-F05 | Two more guards. (a) Patrol points: every patrol path point keeps `max(40 m, R(a)+R(b)+2 m)` from unrelated encounters, as spawn points already do. (b) Shared templates: the set of world-1300 combat templates also used outside world 1300 equals F04's `shared` list, and for each one the level, Health, ability set and faction equal the registry's recorded values. Revert proof: change one shared template's level in a local seed edit, see (b) fail, restore. |
| NM-K11 | The audit maps each O-row to its U-row in [docs/engine/upk-patcher-capabilities.md](../../engine/upk-patcher-capabilities.md) and corrects any neutral row its reads contradict, in the same commit. Body-specific donor reads stay in `re/upk-patcher-capability-audit.md`. |
| NM-K12, K13, K14, K15 | Each adds `docs/engine/upk-patcher-capabilities.md` to its Files and flips its own U-rows (K12: U4, U5, U16; K13: U11, U12, U13, U15; K14: U14; K15: U6, U7, U8; K16: U23) to **yes** in the same commit, with the test names in the Validation column. |
| NM-D21 | Step 6 also names the neutral row U18 when it fills op O11. |
| NM-B04 | No change to its spec. NM-B12 follows it in the merge order, so B04's reach and chase-stop change lands before any separation or hold change. |
