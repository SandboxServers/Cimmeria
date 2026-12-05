# NPC combat master: wave X6 gate specs (NM-T06, NM-S03, NM-D27, NM-O02)

> **Type:** work packets. **Audience:** the orchestrator, ops, packet-coder, the domain agents and packet-reviewer. **Written:** 2026-12-05 by the architect at the X6 gates. **Ledger:** [README.md](README.md). **Binding amendments:** [work-packets-add5b.md § Wave X6](work-packets-add5b.md#wave-x6-gated-packets-re-specified-at-their-gates-rule-11-amendments). **Owner decisions applied:** D-NM34, D-NM36, D-NM37, D-NM39, D-NM40 (answered 2026-12-05, [addendum-5-disposition.md § 3](addendum-5-disposition.md#3-the-20-decisions)).

This file replaces the gate placeholders of NM-T06, NM-S03, NM-D27 and NM-O02 in [work-packets-ad4c.md § Gated packets](work-packets-ad4c.md#gated-packets-h5-cut-or-re-specced-at-their-gate). Nothing here was tried in the game or the lab.

## 1. What each gate became

| Gate | Becomes | Kind | Why split |
|---|---|---|---|
| NM-T06 (D-NM34) | **NM-T06a** pre-turn hold; **NM-T06b** per-body turning matrix and registry rows | T06a runtime (code + test); T06b tests + docs, no behaviour change | the fix and the seven-body acceptance matrix do not fit one 40k packet |
| NM-T07 | stays BlockedDependency: dispatched only if the NM-V07 lab run shows visible stepping or sliding after T06a | client patch proposal only | D-NM34: a patch only when demonstrably necessary |
| NM-S03 (D-NM39) | **NM-S03a** donor record (research); **NM-S03b** aggro presentation runtime; **NM-S03c** seed rows | S03a docs; S03b runtime (code + test, no rows); S03c seed + live-DB pin | the rows need research first; the runtime is generic and needs no rows to test |
| NM-D27 (D-NM40) | **NM-D27a** remove the unevidenced Beacon attack; **NM-D27b** evidenced-function design | D27a runtime (seed + tests); D27b docs | the seed change has test fallout in five files; the design is research |
| NM-D28 | re-scoped: owner proposals D-NM62 written by D27b; no build until the owner answers | none now | D-NM40: extra functions are proposals |
| NM-O02 (D-NM36, D-NM37) | **NM-O02** design doc with the owner batch | docs only | fits one packet |

Runtime behaviour changes: **NM-T06a** (NPCs turn in place before walking a leg more than 35 degrees off their facing), **NM-D27a** (the Straegis Beacon no longer attacks), **NM-S03b** (no visible change until S03c adds a row; then an NPC with a row plays one cue on entering combat). Everything else is tests or docs.

## 2. Rules every X6 packet inlines (R1..R10)

packet-coder skips CLAUDE.md; these are the repo rules each packet below carries.

- **R1 Shell and lane.** PowerShell 7 only, never Bash. Every compiling cargo call goes through the lane, prefixed with the worktree: `Set-Location <wt>; pwsh tools/build-lane/lane.ps1 cargo <cmd>`. Never call `cargo` directly. Run lane checks in the foreground and commit as soon as they pass.
- **R2 Lane order.** (1) `cargo fmt --all -- --check`; (2) `cargo clippy -p <crate> --all-targets -- -D warnings` per crate touched; (3) `cargo nextest run -p <crate> <new test filter>`; (4) `cargo nextest run -p <crate>` per crate touched; (5) `cargo nextest run -p cimmeria-test-support sentinel_lint`; (6) `cargo nextest run -p cimmeria-server target_scan`. Live-DB tests: `pwsh tools/build-lane/live-db-test.ps1 <filter>` (reloads this worktree's own `sgw_<name>` database). Read failures from the lane log under `logs/<wt>/`; do not rerun to read output.
- **R3 Forbidden changes.** No new or changed wire opcode, method index or message layout; no change to `TICK_PERIOD`, `NPC_TURN_RATE_UNITS_PER_SEC`, the AoI period or any client file. A packet that finds it needs one stops and returns `blocked` with the reason.
- **R4 Tests.** A runtime change ships with a test that fails when the change is reverted; the report states the revert proof (what fails and why). Unit tests in the crate's existing test modules; live-DB tests use `require_db_or_skip!()` and the live-DB tier. Sentinel ids only in `0x7000_0000..0x8000_0000` (the sentinel lint).
- **R5 File caps.** Test files under 300 lines; source files soft 500, hard 700 lines. Never grow a file that is already over 700 (`crates/cell/src/cell/service/startup.rs` is 902: add one call line at most). `mod` lines stay alphabetical.
- **R6 Seeds.** Game data changes only in `db/resources/` seeds; no `db/scripts/*.sql` migration and no one-off `UPDATE`. A new table needs its `Tables/` file, its `Seed/` file, its rows in `db/resources/_primary_keys.sql` and `_foreign_keys.sql`, and its `\ir` lines in `db/database.sql`.
- **R7 Git.** Start with `git -C <wt> fetch origin; git -C <wt> merge --ff-only origin/main`. No `git stash`, no `git worktree prune`, no push, no PR. Commit locally with an explicit path list. Commit messages end with the two attribution lines the dispatch brief gives, no blank line between them.
- **R8 Docs.** Files under `docs/` are CRLF, UTF-8 without BOM; write them with `[IO.File]::WriteAllText(<absolute path>, $text, [Text.UTF8Encoding]::new($false))` after joining lines with "`r`n", or keep CRLF when editing. Never hand-edit a `<!-- gen:NAME -->` block. Walk [doc-update-map.md](../../agents/doc-update-map.md) and list the rows touched in the report.
- **R9 Labels.** Code and test claims carry "TEST ONLY / NOT TESTED LIVE"; doc claims carry the C2 labels (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a docs packet's report says "Not tested in the game". No lab, no client launch, no signing, publishing or deployment.
- **R10 Report.** At `<wt>\.claude\reports\npc-combat-master\<packet>-<role>.md` with sections Summary, Changes, Checks run (each command and its result), Revert proof, Tested vs not tested, Open items. Return one line: `<packet> <done|blocked|failed> <sha|-> <report-path>`. Doc-adding packets also update `registry/npc-completion.md` where named below and run `python -m unittest discover -s tools/npc-roster -p "test_*.py"`.

## 3. Waves, PR shape and merge order

| Wave | Packets | Start | PR shape | Merge order |
|---|---|---|---|---|
| X6a | NM-T06a, NM-D27a, NM-D27b, NM-O02, NM-S03a | all now, in parallel (no shared file) | one PR per packet | any; D27b after D27a if both are ready (D27b cites D27a's state) |
| X6b | NM-T06b, NM-S03b, NM-S03c | T06b after T06a merges; S03b after S03a merges **and** S03a lists at least one `send` row; S03c after S03b | one PR per packet | T06b; S03b then S03c |

Wave X6a is five packets and X6b three, so one packet-reviewer holds either wave at the wave review. If S03a lists no `send` row, S03b and S03c are not dispatched: S03 closes as "stance-only for every family" and its open rows go to the owner as D-NM61.

### Shared files and conflicts

| File | Packets | Handling |
|---|---|---|
| `crates/cell/src/cell/service/ticks/npc_movement.rs`, `crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs` | T06a only (T06b reads them) | T06b starts from main after T06a merges |
| `crates/cell-combat/src/cell/service/npc_ai/mod.rs` (re-export list) | T06a, S03b | different lines; S03b rebases on main |
| `crates/cell-combat/src/cell/service/npc_ai/target_update.rs` (`forget_encounter_extensions`) | T06a, S03b | each adds one `remove` line; S03b rebases |
| `crates/cell/src/cell/service/tests/npc_ai/mod.rs` (`mod` lines) | T06b, S03b | alphabetical lines; second to merge rebases |
| Beacon tests and seeds | D27a only | none |
| `docs/gameplay/npc-ai.md` | T06a (Turn rate), S03b (combat stance), O02 (Tapping lines 414-424, 738) | different paragraphs; later packet rebases |
| `registry/npc-completion.md` | D27b, S03a | different rows |

## 4. NM-T06a: pre-turn hold

- `Host: windows`. Agent: packet-coder. Wave: X6a. Kind: **runtime (code + test)**. Status: Ready. Depends: none.
- Branch `npc-combat-master/t06a-pre-turn`, worktree `nm-t06a` (`pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/t06a-pre-turn nm-t06a`). Commit subject: `NM-T06a: NPCs turn in place before walking a sharp leg`.

**Problem (evidence).** The movement tick moves the NPC along the new leg at once and only then asks `turn_toward` for the leg's heading, so for up to 17 ticks (a half turn at 0.19 rad per 100 ms) the body runs sideways or backwards while its yaw catches up ([re/movement-rotation-integration.md § 5, § 6.1](re/movement-rotation-integration.md#61-pursuit-start), CURRENT CIMMERIA IMPLEMENTATION). The client draws locomotion from the filter velocity: the ScavDog has only BlendBySpeed (it runs sideways), the Jaffa's BlendByDirection has `DirTolerance` 40 degrees (ORIGINAL CLIENT VERIFIED, same doc § 1.2, § 1.3).

**The rule (D-NM55, decided by the architect; RECONSTRUCTED).** While a non-rooted NPC's yaw is more than `PRE_TURN_HOLD_RAD` (35 degrees, under the 40-degree `DirTolerance`) off the heading of the leg to its next waypoint, it does not move: its velocity is zero and its yaw steps toward the leg at the existing cap (`NPC_TURN_RATE_RAD_PER_SEC` x 0.1 s, not scaled by the NM-A25 step scale, per D-NM47). Within 35 degrees it walks as today and `turn_toward` + `facing_tick` finish the turn while it moves. Same rate, same tick, no wire change. This covers pursuit start, sharp path corners, leash reversal and the walk home; arrival and the stop-then-face order are unchanged ([§ 6.3](re/movement-rotation-integration.md#63-pursuit-stop) already holds today).

**Files and code shapes.**

1. `crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs` (200 lines). Add after `turn_toward`:

```rust
/// NM-T06a (D-NM55): the largest heading error an NPC walks with. RECONSTRUCTED:
/// under the Jaffa BlendByDirection DirTolerance (40 degrees, NM-T04 § 1.3).
pub const PRE_TURN_HOLD_RAD: f32 = 0.610_865_2; // 35 degrees

/// Present while an NPC stands turning toward its next leg (NM-T06a).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct PreTurnHold { pub leg_yaw: f32, pub ticks: u32 }

/// What the movement tick does with this NPC this tick.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PreTurn { Walk, Holding { ticks: u32 }, Released { ticks: u32 } }

/// True when `npc` must turn in place before walking a leg of heading `leg_yaw`.
pub fn needs_pre_turn(npc: &CellEntity, leg_yaw: f32) -> bool {
    !npc.is_rooted_body() && wrap_angle(leg_yaw - npc.direction.y).abs() > PRE_TURN_HOLD_RAD
}

/// NM-T06a: hold `npc` and step its yaw one cap step toward `leg_yaw`, or let it walk.
pub fn pre_turn_hold(npc: &mut CellEntity, leg_yaw: f32) -> PreTurn {
    if !needs_pre_turn(npc, leg_yaw) {
        return match npc.extensions.remove::<PreTurnHold>() {
            Some(h) => PreTurn::Released { ticks: h.ticks },
            None => PreTurn::Walk,
        };
    }
    npc.extensions.remove::<FacingGoal>();
    let next = step_yaw(npc.direction.y, leg_yaw, NPC_TURN_RATE_RAD_PER_SEC * FACING_TICK_SECS);
    npc.direction = Vector3::new(0.0, next, 0.0);
    npc.velocity = [0.0; 3];
    let ticks = npc.extensions.get::<PreTurnHold>().map_or(0, |h| h.ticks) + 1;
    npc.extensions.insert(PreTurnHold { leg_yaw, ticks });
    PreTurn::Holding { ticks }
}

/// Tests only: face the first leg of `npc`'s path, so a fixture that is not
/// about turning walks on its first tick.
#[doc(hidden)]
pub fn face_first_leg(npc: &mut CellEntity) { /* yaw = atan2(dx, dz) to nav_path.front(); remove FacingGoal and PreTurnHold */ }
```

   Match the real `extensions.remove` return type (if it returns `()`, read with `get` first). Add unit tests in the file's `tests` module: `needs_pre_turn` is false for the Twilla body set (`MOB_TwillaTree.BS_MOB_TwillaTree`) at a half turn and true for `BS_JaffaMale.BS_JaffaMale`; `pre_turn_hold` at a half turn returns `Holding { ticks: 1 }`, zero velocity, yaw 0.19 and no `FacingGoal`.
2. `crates/cell-combat/src/cell/service/npc_ai/mod.rs` lines 144-147: add `face_first_leg, needs_pre_turn, pre_turn_hold, PreTurn, PreTurnHold, PRE_TURN_HOLD_RAD` to the `pub use turn_rate::{...}` list (alphabetical inside the braces as rustfmt orders them).
3. `crates/cell-combat/src/cell/service/npc_ai/target_update.rs` `forget_encounter_extensions` (about line 97): add `npc.extensions.remove::<super::turn_rate::PreTurnHold>();` so a respawn under the same id inherits no hold (D-NM54).
4. `crates/cell/src/cell/service/ticks/npc_movement.rs` (357 lines), in `npc_movement_tick_scaled`, right after `let dist = (dx * dx + dz * dz).sqrt();` (line 161):

```rust
// NM-T06a (D-NM55): turn in place before walking a leg more than 35 degrees off.
if dist > FINAL_WAYPOINT_FACING_EPSILON {
    let leg_yaw = dx.atan2(dz);
    let outcome = space_mgr.get_entity_mut(npc_id).map(|npc| npc_ai::pre_turn_hold(npc, leg_yaw));
    match outcome {
        Some(npc_ai::PreTurn::Holding { ticks }) => {
            if ticks == 1 { /* debug!(target: "movement.npc", event = "pre_turn_hold", npc_id, npc_name, leg_yaw, yaw_error_deg) */ }
            continue;
        }
        Some(npc_ai::PreTurn::Released { ticks }) => { /* debug!(target: "movement.npc", event = "pre_turn_done", npc_id, npc_name, ticks) */ }
        _ => {}
    }
}
```

   Use the module path the file already uses for `turn_toward` (`crate::cell::service::npc_ai::...`). In the `dist <= step` branch, when `heading` is `Some(h)` and the NPC `needs_pre_turn(h)`, write the snap with velocity `[0.0; 3]` instead of the next-leg velocity, so a stop at a sharp corner never sends one row of sideways velocity. The `stale_velocity` detector ignores zero velocity, so it needs no change.
5. New test file `crates/cell/src/cell/service/ticks/npc_movement_pre_turn_tests.rs` (under 300 lines), wired at the end of `npc_movement.rs` like the others: `#[cfg(test)] #[path = "npc_movement_pre_turn_tests.rs"] mod pre_turn_tests;` (alphabetical among the four existing `mod` blocks). Model the fixture on `npc_movement_facing_tests.rs`. Tests, each one movement tick plus one `facing_tick` per 100 ms:
   - `holds_position_while_the_leg_is_behind`: NPC at the origin, yaw 0, path to (0, 0, -10). After tick 1: position unchanged, velocity `[0,0,0]`, yaw = one cap step. **Revert proof:** without the hold the NPC has moved 0.6 m and its velocity points south.
   - `walks_once_within_the_gate`: same NPC; it holds for exactly `n = ceil((PI - PRE_TURN_HOLD_RAD) / STEP)` ticks (compute it in the test, `STEP = NPC_TURN_RATE_RAD_PER_SEC * 0.1`), then moves on tick n + 1, and its yaw reaches the leg heading by tick 17.
   - `small_turn_walks_at_once`: leg 30 degrees off: the NPC moves on tick 1 and holds a `FacingGoal`.
   - `sharp_corner_stops_then_turns`: path (0,0,0.5) then (10,0,0.5): the NPC snaps to the corner with zero velocity, then holds until within the gate.
   - `movement_lock_wins_over_the_hold`: `BSF_MOVEMENT_LOCK` set: yaw and position unchanged (the lock `continue` comes first).
   - `rooted_body_is_never_held`: Twilla body set with a path behind it: no `PreTurnHold` is inserted.
6. `crates/cell/src/cell/service/tests/npc_ai/turn_yaw_trace.rs` test (h) `pursuit_start_turns_onto_the_new_leg_at_the_cap`: keep its assertions (it still settles on tick 17) and add one: the position stays at the origin through tick n (the same n as above). Update the module doc's last sentence: (h) now pins the NM-T06a hold.

**Fallout in other tests.** 34 files call `npc_movement_tick`. Run `-p cimmeria-cell` whole. A test that fails only because its NPC now pauses before walking (an arrival count or a position after k ticks) gets one line before its first tick: `npc_ai::face_first_leg(npc)`, with a comment `// NM-T06a: not a turning test`. Never loosen an assertion instead. If more than 8 test files need it, or any failure is not a timing failure, stop and return `blocked` with the list.

**Docs owed.** `docs/gameplay/npc-ai.md` § Turn rate (line 346): add two sentences on the pre-turn hold (rule, 35 degrees RECONSTRUCTED, `pre_turn_hold` and `pre_turn_done` debug events, TEST ONLY / NOT TESTED LIVE). `docs/architecture/observability-target-catalog.md`: the two new `movement.npc` events if the catalog lists that target's events. Doc-update-map rows per R8.

**Checks (R2).** Crates `cimmeria-cell-combat` and `cimmeria-cell`; filter `pre_turn`, then `turn_yaw_trace`; then both crates whole; sentinel_lint; target_scan. No live-DB test.

## 5. NM-T06b: per-body turning matrix and registry rows

- `Host: windows`. Agent: packet-coder. Wave: X6b. Kind: **tests + docs, no behaviour change**. Status: BlockedDependency (NM-T06a merged). Depends: NM-T06a.
- Branch `npc-combat-master/t06b-body-matrix`, worktree `nm-t06b`. Commit subject: `NM-T06b: per-body turning matrix and registry rows`.

**Goal.** Pin the add5b amendment's scenarios per body (NM-B15 rows), so a later change that treats one body differently fails a named row.

**Test file.** New `crates/cell/src/cell/service/tests/npc_ai/turn_body_matrix.rs` (under 300 lines; `mod turn_body_matrix;` in `tests/npc_ai/mod.rs`, alphabetical). Reuse the helpers `turn_yaw_trace.rs` uses from `super::*` (`make_ai_fixture`, `seed_target_with_threat`, `seed_default_ability`, `aim_npc_at`) and its `short_way` and `bearing_of` shapes (copy the two small functions; they are private there). One table:

```rust
const BODIES: &[(i32, &str)] = &[
    (34, "BS_JaffaMale.BS_JaffaMale"), (76, "<ScavDog body set from B15>"),
    (71, "<Carnosaur>"), (70, "<BattleWalker>"), (4, "MOB_CA_DroneTank.BS_MOB_DroneFlyer"),
    (81, "MOB_AncientDrone.MOB_AncientDrone_BS"), (80, "MOB_TwillaTree.BS_MOB_TwillaTree"),
];
```

Copy the ScavDog, Carnosaur and BattleWalker body-set strings from `registry/body-dimensions.md` or the `entity_templates.sql` rows of templates 76, 71 and 70. For each body, set `npc.body_set` and run the scenarios; a failing row names the template:

| Scenario | Drive | Non-rooted expectation | Rooted (80) expectation |
|---|---|---|---|
| idle turn | `FacingGoal(PI)`, `facing_tick` x 17 | each step at most the cap; lands on tick 17 | `turn_toward` inserts no goal; yaw unchanged |
| moving turn | path behind, movement + facing ticks | holds n ticks (T06a), then walks | not run (a rooted body has no path) |
| combat facing | pinned NPC, target at 90 degrees, AI pass + facing tick | yaw reaches the bearing within ceil(FRAC_PI_2 / STEP) ticks | yaw unchanged |
| target switch | threat moves to a target behind at tick 4 | reverses the short way, never more than one cap step per tick | yaw unchanged |
| attack preparation | target behind, ability in range | no `ON_SEQUENCE` before the yaw is within `NPC_AIM_TOLERANCE_RAD` (NM-A10) | fires on the first pass (NM-D29) |
| leash and return home | walking away, path reversed to spawn | position unchanged on the reversal tick; holds, then walks home; arrival keeps the last leg's heading | not driven |

The Beacon (77) is **not** a row: its rotation rule is UNRESOLVED (D-NM60). This packet changes no runtime code: if a row fails on main after T06a, stop and return `blocked` with the row (the architect rules). Revert proof: revert T06a's `npc_movement.rs` hunk locally and confirm the moving-turn and leash rows fail; say so in the report, do not commit the revert.

**Docs owed.** `registry/turning-creatures.md` § 3: add a column or sentence per class "server rule after NM-T06a: pre-turn hold over 35 degrees, then walk and finish the turn (RECONSTRUCTED, TEST ONLY / NOT TESTED LIVE)"; § 4 item 8 now reads that D-NM34 chose server first and T06a implements it. `registry/turning-humanoid.md`: the same sentence for humanoid bodies. Add the NM-V07 acceptance rows below to `registry/scenario-matrix.md` if it has a turning section, else to `turning-creatures.md` § 5 (new). Run the npc-roster unittest (R10).

**NM-V07 acceptance rows (lab, the user's yes; not run by this packet).** Per body above: (1) pursuit start from behind: the body pivots in place, then runs forward, with no sideways or backward run; (2) a sharp corner: stop, pivot, go; (3) target switch: one smooth reversal, no snap; (4) attack preparation: no shot leaves before the body faces the target; (5) leash: pivot, then walk home forward; (6) Twilla: never turns. Any row that still shows stepping or sliding opens NM-T07 (a client patch proposal under D-NM29/OD-6).

**Checks (R2).** Crate `cimmeria-cell`; filter `turn_body_matrix`; crate whole; sentinel_lint; target_scan; npc-roster unittest.

## 6. NM-S03a: aggro presentation donor record

- `Host: windows`. Agent: game-archaeology-specialist. Wave: X6a. Kind: **docs only (research)**. Status: Ready. Depends: none. Ghidra and the cooked client tree may be read; no lab, no client launch.
- Branch `npc-combat-master/s03a-donor-record`, worktree `nm-s03a`. Commit subject: `NM-S03a: aggro presentation donor record`.

**Inputs.** [registry/aggro-presentation.md](registry/aggro-presentation.md) (NM-S02: § 1 family rows, § 2 must-stay-peaceful, § 3 the 14 no-evidence families, open items), the S01 note it cites, `crates/cell-combat/src/cell/service/npc_ai/combat_stance.rs` (the `BSF_InCombat` edge, already sent), `db/resources/Events/Seed/` (event sets and sequences).

**Rules (D-NM39).** Prefer the NPC's own clip or sound. A donor must be functionally and anatomically suitable; no human sound and no humanoid clip on an unrelated creature. It plays at the transition only. A row is `send` only when **an existing cooked (event set, event) pair** already plays the cue on the Source pawn and nothing else (no projectile, muzzle flash, damage text or tracer): the server can then send that pair's sequence with `onSequence`. A cue that needs a new cooked sequence, a new Kismet script, an edited UPK, or a server sequence row whose route is not established (the `KIS-superAbilityGeneral` one-shot route is still open until the NM-V00 rerun) is `patch` or `wait-V00`, never `send`. Do not reuse set 1025 events 5005, 5012-5014 (Engage Music, player only).

**Output.** New `registry/aggro-donors.md` (under 400 lines):

1. One row per family of aggro-presentation § 1 and § 3 (and per template where a family's bodies differ): template ids; chosen presentation `own`, `donor`, `stance-only`; for `own`/`donor`: event set id, event id, the sequence id it resolves to (C3 data from `event_sets_sequences.sql`), the clip and/or sound it plays, donor NPC and template, source package, compatibility (skeleton, body class, size), rationale; route `send`, `patch` or `wait-V00`; C2 label per claim.
2. The open S01 § 2 item: does the client play the weapon-owned equip cue (`HM-/JF-/GA-Equip_*`, ComponentKismetData) on the `BSF_InCombat` stance edge for humans, Jaffa and Goa'uld? Trace from `UpdateCombatStanceWeaponSet` (`0x00e7b4c0`) with the re-lookup order (docs, then Ghidra MCP, then headless). If yes (ORIGINAL CLIENT VERIFIED), those families are `own` with route `already sent` and need no row.
3. The must-stay-peaceful list copied from aggro-presentation § 2, plus Kaerlia 260 (its missing guard test is an open item): S03c pins that none has a row.
4. A section "Owner batch D-NM61": every `patch` row, one line each, with what the patch would change.

Update `registry/npc-completion.md`: link `aggro-donors.md` in the evidence column of each template that gets a `send` row. Update `registry/aggro-presentation.md` open items with the equip-cue answer. Run the npc-roster unittest. Report says "Not tested in the game".

## 7. NM-S03b: aggro presentation runtime

- `Host: windows`. Agent: packet-coder. Wave: X6b. Kind: **runtime (code + test)**; ships no rows, so nothing changes in the game until S03c. Status: BlockedDependency (NM-S03a merged with at least one `send` row). Depends: NM-S03a.
- Branch `npc-combat-master/s03b-aggro-runtime`, worktree `nm-s03b`. Commit subject: `NM-S03b: one aggro cue when an NPC enters combat`.

**Contract (D-NM57, decided by the architect).** Table `resources.npc_aggro_presentation (template_id integer NOT NULL PRIMARY KEY, event_set_id integer NOT NULL, event_id integer NOT NULL)`. At the moment an NPC's witnesses are told it entered combat, the server sends that template's sequence once, with `onSequence` (existing method, no wire change), Source and Target the NPC, route self and witnesses. Never per tick, never on a target change, again only after the NPC left combat and re-entered.

**Files.**

1. `db/resources/Entities/Tables/npc_aggro_presentation.sql`: `CREATE TABLE npc_aggro_presentation (template_id integer NOT NULL, event_set_id integer NOT NULL, event_id integer NOT NULL);` with a header comment like `npc_ability_presentation.sql`.
2. `db/resources/Entities/Seed/npc_aggro_presentation.sql`: header comment only (NM-S03b; rows come from NM-S03c per `registry/aggro-donors.md`), no rows.
3. `db/resources/_primary_keys.sql` (near lines 518-522): PK on `template_id`. `db/resources/_foreign_keys.sql` (near 568-586): `template_id` → `entity_templates(template_id)`, `event_set_id` → `event_sets(event_set_id)`. `db/database.sql`: `\ir` lines next to the `npc_ability_presentation` ones (lines 224 and 351).
4. `crates/cell-catalog/src/cell/spawner/aggro_presentation.rs` (new, model `ability_presentation.rs`): `pub async fn load_npc_aggro_presentation(pool: &PgPool) -> Result<HashMap<i32, (i32, i32)>, sqlx::Error>` selecting `template_id, event_set_id, event_id`, with the same info log shape ("Loaded NPC aggro presentation", row count). `pub use` it in `spawner/mod.rs` next to `load_npc_ability_presentation`.
5. `crates/cell-combat/src/cell/service/npc_ai/aggro_presentation.rs` (new, under 150 lines):

```rust
/// template_id -> (event_set_id, event_id), loaded at startup (NM-S03b).
#[derive(Debug, Default, Clone)]
pub struct NpcAggroPresentation(pub HashMap<i32, (i32, i32)>);

/// Send `npc_id`'s aggro cue, if its template has one and the sequence resolves.
pub(super) async fn send_aggro_presentation(npc_id: u32, template_id: Option<i32>, tx: &mpsc::Sender<CellToBaseMsg>, space_mgr: &mut SpaceManager) {
    // lookup: space_mgr.resources.get::<NpcAggroPresentation>() -> row; space_mgr.sequence_map.get(&row) -> seq
    // missing row: return silently; missing sequence: debug!(event = "aggro_presentation_unresolved") and return
    // args: cimmeria_wire::cell::kismet::build_on_sequence_args_pair(seq, npc_id, npc_id, 0)
    // wire_ledger::send(npc_id, ON_SEQUENCE, args, WireRoute::SelfAndWitnesses,
    //     WireCtx::new("aggro_presentation").reason("enter_combat"), tx, space_mgr).await  (as death/side_effects.rs:55)
    // debug!(target: "npc_ai.stance", event = "aggro_presentation", npc_id, npc_name, template_id, event_set_id, event_id, sequence_id)
}
```

   Register `mod aggro_presentation;` and `pub use aggro_presentation::NpcAggroPresentation;` in `npc_ai/mod.rs`.
6. `crates/cell-combat/src/cell/service/npc_ai/combat_stance.rs` `sync_combat_stance`: after the `onStateFieldUpdate` send, when `fighting` is true (the announce branch already means witnesses did not hold "in combat"), call `super::aggro_presentation::send_aggro_presentation(npc_id, template_id, tx, space_mgr).await;`. The cue follows the stance, so the stance re-key precedes it. Do not change when the stance is announced.
7. Startup: new `crates/cell/src/cell/service/aggro_presentation_load.rs` with `pub(super) async fn load(pool, space_mgr, failed_caches)` holding the `match` (copy the `npc_ability_presentation` arm in `startup.rs` lines 461-472, insert into `space_mgr.resources`), and **one** call line in `startup.rs` after that arm (R5). Register the module in `service/mod.rs`.

**Tests.** New `crates/cell/src/cell/service/tests/npc_ai/aggro_presentation.rs` (under 300 lines; `mod` line alphabetical). Model the fixture on `tests/npc_ai/combat_stance.rs` (copy its `add_player`, `fixture`, `tick` and `npc_methods_to`; they are private): set `npc.template_id = Some(T)` with `T = 0x7000_0310`, insert `NpcAggroPresentation` with `T -> (SET, EVENT)`, and `sequence_map[(SET, EVENT)] = SEQ` (sentinel ids). Count witness `ON_SEQUENCE` messages whose first 4 bytes are `SEQ`:

- S03-1 `fires_once_on_entering_combat`: first Fighting tick sends exactly one, after the `ON_STATE_FIELD_UPDATE`. **Revert proof:** without the call in `sync_combat_stance` the count is 0.
- S03-2 `never_repeats_per_tick`: 10 more Fighting ticks: still one.
- S03-3 `not_on_a_target_change`: switch the threat to a second player mid-fight: still one.
- S03-4 `resets_when_combat_ends`: clear the threat, tick until the clear is announced, re-add the threat: a second one.
- S03-5 `already_in_combat_sends_nothing`: an NPC whose `NpcCombatStance` already says in combat with the bit set: zero.
- S03-6 `no_row_no_cue`: the template has no row: zero, and the stance update is still sent.

**Docs owed.** `docs/gameplay/npc-ai.md`, the combat stance text: one paragraph on the aggro cue (table, once per entry, TEST ONLY / NOT TESTED LIVE). `docs/architecture/npc-combat-presentation.md`: one row for the aggro cue. The database docs row of doc-update-map for a new resources table. R8.

**Checks (R2).** Crates `cimmeria-cell-catalog`, `cimmeria-cell-combat`, `cimmeria-cell`; filter `aggro_presentation`; crates whole; then `pwsh tools/build-lane/live-db-test.ps1 aggro_presentation` (the schema loads; the existing seed pins pass); sentinel_lint; target_scan.

## 8. NM-S03c: aggro presentation rows

- `Host: windows`. Agent: packet-coder. Wave: X6b. Kind: **seed + live-DB pin (runtime: the rows switch the cue on)**. Status: BlockedDependency (NM-S03b merged). Depends: NM-S03a, NM-S03b.
- Branch `npc-combat-master/s03c-aggro-rows`, worktree `nm-s03c`. Commit subject: `NM-S03c: aggro presentation rows from the donor record`.

**Do.** Copy every `send` row of `registry/aggro-donors.md` into `db/resources/Entities/Seed/npc_aggro_presentation.sql` as `INSERT INTO npc_aggro_presentation (template_id, event_set_id, event_id) VALUES (...);`, one line per template, each preceded by a comment naming the donor-record row and its label. Add no event set or sequence row: `send` rows use existing pairs only (a row that would need one is not `send`; return `blocked`).

**Test.** New live-DB test `crates/cell-catalog/src/cell/spawner/tests/live_db_aggro_presentation.rs` (register it like `live_db_npc_seed_pins.rs`):
- `live_db_aggro_rows_resolve`: every row's `(event_set_id, event_id)` has a row in `event_sets_sequences` joined to `sequences` with that `event_id`. Revert proof: a row pointing at a missing pair fails.
- `live_db_peaceful_templates_have_no_aggro_row`: no row for a faction-1 template, templates 445-448, 2320-2335 or 260. Revert proof: adding a row for template 445 fails it.
- `live_db_aggro_rows_match_the_donor_record`: the set of template ids equals the list in the test (copied from the donor record), so a silent drop fails.

**Docs owed.** `registry/aggro-donors.md`: mark each `send` row "seeded by NM-S03c". `docs/content/debug-area.md` only if a debug-area template gets a row.

**Checks (R2).** `cimmeria-cell-catalog`: fmt, clippy, `pwsh tools/build-lane/live-db-test.ps1 live_db_aggro`, crate whole; sentinel_lint; target_scan.

## 9. NM-D27a: remove the unevidenced Beacon attack

- `Host: windows`. Agent: packet-coder. Wave: X6a. Kind: **runtime (seed + tests)**. Status: Ready. Depends: none.
- Branch `npc-combat-master/d27a-beacon-no-attack`, worktree `nm-d27a`. Commit subject: `NM-D27a: the Straegis Beacon no longer attacks (D-NM40)`.

**Why (D-NM56, the architect applying D-NM40).** The Beacon's only attack, Beacon Pulse 3510 (set 386, `abilities_npc_v2_beacon.sql`, effect 9180: 16 health and 80 focus damage), is a Cimmeria reconstruction with no original evidence: the body owns no beam, circles or attack, and its only Kismet hook is the death burst ([re/beacon-circles.md § 2](re/beacon-circles.md), [re/beacon-encounter.md § 4](re/beacon-encounter.md)). 3510's `Ability_End` sequence 2834 spawns `Str-StraegisBeacon00` (the beam) on the target, where it loops forever and accumulates (beacon-circles TL;DR, STRONGLY INFERRED). D-NM40: no damage, telegraph or offensive ability from a particle effect; any extra attack is a separate proposal. So the templates lose the set; the ability, effect and set rows stay for the patch 019 path and a future proposal. The NM-V10 lab run re-arms a selected Beacon in memory with `/gmsetmobabilityset 386` (`crates/cell-console/src/cell/console/gm/mob_ability_set.rs`), so V10 is not blocked.

**Seeds.**
1. `db/resources/Entities/Seed/entity_templates.sql` lines 165-166 (template 77): `ability_set_id` 386 → `NULL`, with a comment `-- NM-D27a (D-NM40): no evidenced attack; set 386 kept for /gmsetmobabilityset and the D28 proposals`.
2. `db/resources/Entities/Seed/entity_templates_debug_area_lineup.sql` line 453 (template 1568): the same (the lineup mirrors its source, `live_db_debug_area_lineup_sets.rs`).
3. `abilities_npc_v2_beacon.sql`, `effects_npc_v2_beacon.sql`, `ability_sets_npc_v2_straegis.sql`: rows unchanged; add one header comment line each: `-- Unassigned from templates 77 and 1568 by NM-D27a (D-NM40); kept for the patch 019 path and a future proposal.`

**Tests.**
1. `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/beacon.rs` (129 lines):
   - `beacon_templates_carry_set_386` → rename `beacon_templates_carry_no_ability_set`, asserting `(77, None), (1568, None)`.
   - `live_db_beacon_fights_without_moving` → `live_db_beacon_never_attacks`: same fixture (`fight_space`, `set_pools`, `spawn`, `PLAYER`, `load_spawn_templates`), 10 passes; the Beacon knows no ability, the player's health is unchanged, and the Beacon's position is unchanged. **Revert proof:** with set 386 restored the Beacon knows `[3510]` and damages the player by pass 4 (the old test's claim), so the health assertion fails.
   - `beacon_pen_is_stationary` and `live_db_beacon_pulse_resolves` stay as they are.
2. Tests that use template 77 to exercise 3510 re-arm it explicitly after loading templates, with the comment `// NM-D27a: 77 has no set; re-arm 3510 to test its presentation`: `corrective/beacon_effect_lifecycle.rs` (394 lines, `open(pool)`), `corrective/beacon_cleanup_rows.rs` (`BEACON_ABILITY = 3510`), `corrective/sync_by_attack_class.rs` (Beacon row), `roster/presentation.rs` (about line 228). Re-arm by setting the loaded template's ability set to 386, or the spawned NPC's known abilities to `[3510]`, whichever the fixture's loader exposes (grep `ability_set_id` in `crates/cell-catalog/src/cell/spawner/`). Keep each edit under 10 lines; if a fixture cannot be re-armed that way, stop and return `blocked`.
3. Run the whole `-p cimmeria-cell` and the live-DB tier filter `beacon`; any other failure that names 77, 1568 or 3510 gets the same re-arm or, for a pure expectation of "77 has set 386", the new expectation. `npc_v2_seed_live_db_tests.rs` (386 → 3510) is unaffected.

**Expected log change.** Templates 77 and 1568 now log one `combat_profile_unresolved` WARN each at spawn (the documented signal for a template that holds fire, `combat_profile/report.rs`). Leave it; D-NM62 item 4 asks whether a passive-by-design flag should silence it.

**Docs owed.** `docs/content/debug-area.md` lines 746 and 972: "No attack (NM-D27a, D-NM40; set 386 unassigned); does not move". Line 365 unchanged. `docs/architecture/npc-combat-presentation.md` line 102: 3510 "unassigned from the Beacon by NM-D27a; applies only to a re-armed caster". `registry/npc-completion.md` rows 77 and 1568: note "attack removed (NM-D27a)" in the open-items column. R8, R10 unittest.

**Checks (R2).** `cimmeria-cell`: fmt, clippy, filter `beacon`, crate whole; `pwsh tools/build-lane/live-db-test.ps1 beacon`; `pwsh tools/build-lane/live-db-test.ps1 debug_area_lineup`; sentinel_lint; target_scan; npc-roster unittest.

## 10. NM-D27b: Beacon evidenced-function design

- `Host: windows`. Agent: documentation-writer. Wave: X6a. Kind: **docs only**. Status: Ready. Depends: none (cites D27a's state as "pending" if D27a has not merged; the orchestrator merges D27a first when both are ready).
- Branch `npc-combat-master/d27b-beacon-design`, worktree `nm-d27b`. Commit subject: `NM-D27b: Beacon evidenced functions and proposals`.

**Inputs.** `re/beacon-encounter.md` (§ 4 and lines 264-274), `re/beacon-circles.md`, `re/beacon-emitter-end.md` § 5, `re/beacon-effect-ownership.md`, `docs/reverse-engineering/findings/death-kismet-graph.md` (line 99 and the Death script), `re/death-presentation.md` line 26, `registry/turning-creatures.md` § 3 (Beacon row), the D27a section above.

**Output.** New `design/beacon-reconstruction.md` (under 300 lines). Sections:
1. **Rule (D-NM40).** Evidenced functions first; the beam is not an attack; extra functions are proposals.
2. **Evidenced-function table**, one row each: function, evidence, label, server state today, action.

| Function | Evidence and label | Action |
|---|---|---|
| Death burst `Str-BeaconDeath` at `Bone_Heart` (QA4046 hook) | death-kismet-graph line 99: `Death_MOB_StraegisBeacon`, `MOB_StraegisBeacon.upk`; ORIGINAL CLIENT VERIFIED (asset); 19 one-shot emitters (beacon-emitter-end § 5) | already reached by the server's death send (set 1025 event 5001 → seq 2140 with the Beacon as Source, `death/side_effects.rs:33`): reachability STRONGLY INFERRED; lab row in NM-V10. Do not also send set 1505 / seq 2830 (a double burst) |
| Stationary, killable | template and spawn rows; no locomotion (ORIGINAL CLIENT VERIFIED, turning-creatures § 3) | kept (`is_stationary` on spawns 13304, 14346, 14028) |
| Attack | none evidenced | removed by NM-D27a |
| Beam and circles (`Str-StraegisBeacon00`) | the system exists (ORIGINAL CLIENT VERIFIED); what triggered it originally: UNRESOLVED | no server trigger; the patch 019 lifespan path stays (NM-V10) |
| Wake, pillar, sky summon, link to Fighters, deactivate (beacon-encounter § 4) | sets 1502-1506 and 1519 exist; no trigger evidence; relay and link STRONGLY INFERRED from names | proposals, D-NM62 |
| Rotation | UNRESOLVED (turning-creatures § 3) | owner, D-NM60 |
| `Center` and `Heart` sockets | missing on the body (beacon-encounter UNRESOLVED) | recorded; any proposal using them needs a client patch |

3. **Proposals for the owner (D-NM62)**, one subsection each, written as options, none built: (a) relay or link: the Beacon empowers nearby Straegis Fighters while alive (server-only buff, RECONSTRUCTED); (b) wake on aggro: play set 1502-1506's sequence on entering combat (needs NM-S03b's mechanism and an established route); (c) an attack proposal, if the owner wants one, with a readable telegraph; (d) a passive-by-design template flag that silences `combat_profile_unresolved` for 77 and 1568. For each: evidence, label, what it changes, client patch yes or no.
4. **NM-D28 re-scope.** D28 builds only proposals the owner approves; until then BlockedDecision (D-NM62).
5. **NM-V10 note.** V10 re-arms a Beacon with `/gmsetmobabilityset 386` to see the beam rows.

Update `registry/npc-completion.md` rows 77 and 1568: link `design/beacon-reconstruction.md` in the evidence column. Run the npc-roster unittest. Report says "Not tested in the game".

## 11. NM-O02: encounter ownership design

- `Host: windows`. Agent: documentation-writer. Wave: X6a. Kind: **docs only; no code**. Status: Ready. Depends: none.
- Branch `npc-combat-master/o02-ownership-design`, worktree `nm-o02`. Commit subject: `NM-O02: first-hit encounter ownership design`.

**Inputs.** [re/encounter-ownership.md](re/encounter-ownership.md) (NM-O01: steps 1-6 and the open items), `docs/gameplay/npc-ai.md` § Tapping System (lines 414-424) and line 738, D-NM36 and D-NM37 rows of [addendum-5-disposition.md § 3](addendum-5-disposition.md#3-the-20-decisions).

**Output.** New `design/encounter-ownership.md` (under 400 lines). Every rule carries a label: the owner's answer is "OWNER DECISION D-NM36/37 (2026-12-05)"; anything else is ORIGINAL CLIENT VERIFIED, STRONGLY INFERRED or RECONSTRUCTED as O01 gives it. Sections, in order:

1. **The rule.** The first successful eligible damaging hit owns the encounter. Others may keep attacking. Damage share or the last hit never steals ownership, kill credit or loot.
2. **Eligibility.** An eligible attacker is a player (or the player owning a pet, summon or deployable, following today's pet-owner credit, CURRENT CIMMERIA IMPLEMENTATION). "Successful damaging hit": an ability or effect that applied a health or focus change greater than zero to the NPC (`addToDamageTracking` carries health and focus amounts, STRONGLY INFERRED). Misses, full resists, heals and buffs do not own (proposal; listed in the batch for the owner since O01 marks them UNRESOLVED).
3. **State.** `tappedEntity` (the owner), `tappedSquad` (the owner's squad at the tap, or 0) and `tappedSquadMembers`, the SGWMob CELL_PUBLIC properties (O01 step 1); never sent to a client. Id kind: entity id at the tap, character DBID for loot eligibility (proposal; batch item).
4. **Four separate things.** A table: threat (who the NPC attacks: `threat/aggro.rs`), current target, damage contribution (`addToDamageTracking`), ownership (`tappedEntity`/`tappedSquad`). What each drives, and that no one of them writes another.
5. **What ownership gates.** Kill credit (`kill_credit.rs` `credited_player` becomes the owner or a squad member), XP (`side_effects.rs` 95, 302-340: owner, or the squad via `awardSquadXP`), loot (`loot_lists.rs`, the take at `cell-interactions/.../loot/mod.rs` 118-148: eligibility lists), quest credit (feedback 136/137), the tapper's aggression override (`onOverrideAggressionToTappedEntities`). For each: today's behaviour (final blow, O01 step 5) and the target behaviour, so NM-O03 has one row per change.
6. **Exceptions (D-NM37).** Explicit per encounter, never by power. Shape: a seed table `resources.encounter_ownership_exception (template_id PK, mode, evidence)` with modes `shared` (every eligible attacker is credited) and `scripted` (the encounter script names the credit), each row with an evidence citation and a test. Ordinary enemies keep first-hit. No row exists until the owner approves one.
7. **Edge cases (her § 10.3).** One row per O01 step 6 row (answered and open): the case, the proposed rule, label, and whether it needs the owner (the open ones do).
8. **Docs drift.** `docs/gameplay/npc-ai.md:738` says "Tapping (kill credit) DONE"; the code has no tap state (O01 step 5). This packet corrects line 738 to "Not implemented; design in `docs/analysis/npc-combat-master/design/encounter-ownership.md` (NM-O02), implementation NM-O03" and line 424's sentence stays.
9. **Owner sub-decision batch (D-NM63), last section.** One numbered question each, with options and a recommendation: group join after the tap; group leave after the tap; quest credit for non-owners; XP split; owner death; owner out of range; disconnect; leash reset; ownership expiry time; plus the O01 open rows the design could not settle (simultaneous first hits, misses and zero damage, heals and buffs, damage over time and area, NPC-versus-NPC, id kind, tag-and-run abuse). No rule the original does not support is implemented before these are answered (addendum 5 § 2.7).

No `registry/npc-completion.md` row changes (ownership applies to every row; say so in the report). Run the npc-roster unittest. Report says "Not tested in the game".

## 12. Decisions raised at the X6 gates

| Id | Decision | Status | Where |
|---|---|---|---|
| D-NM55 | Turning: stop-turn-go with a 35-degree gate at the engine rate (T04 § 6.1); no curved path off the nav route (§ 6.2), no faster creature rate | Decided (architect) | NM-T06a |
| D-NM56 | Beacon: unassign set 386 from templates 77 and 1568 (applies D-NM40); keep the rows; V10 re-arms by GM command | Decided (architect); the orchestrator may veto before dispatch | NM-D27a |
| D-NM57 | Aggro cue: per-template table, sent once at the stance edge to self and witnesses, existing cooked pairs only | Decided (architect) | NM-S03b |
| D-NM58 | ScavDog foot sliding (run clip 975 UU/s against 600 UU/s): accept, a client patch to its tree, or a seed speed change | BlockedDecision (owner) | T04 § 6.4; no packet until answered |
| D-NM59 | Ancient Drone 81 placeholder `Walk`/`run` clips (0.033 s): Known limitation, or a client asset change | BlockedDecision (owner) | turning-creatures § 4 item 3 |
| D-NM60 | Straegis Beacon rotation: turns at the cap (today), or never turns (add to `ROOTED_BODY_SETS`, RECONSTRUCTED) | BlockedDecision (owner) | turning-creatures § 3 |
| D-NM61 | Aggro rows that need a client patch or wait on the V00 route | BlockedDecision (owner), batch written by NM-S03a | `registry/aggro-donors.md` |
| D-NM62 | Beacon proposals: relay or link, wake on aggro, an attack, a passive-by-design flag | BlockedDecision (owner), written by NM-D27b; gates NM-D28 | `design/beacon-reconstruction.md` |
| D-NM63 | Ownership sub-decision batch (D-NM36 follow-up, AD5-1) | BlockedDecision (owner), written by NM-O02; gates NM-O03 | `design/encounter-ownership.md` § 9 |

NM-T07 (a client patch for turning) is not a decision now: it opens only if the NM-V07 rows in § 5 fail after T06a.
