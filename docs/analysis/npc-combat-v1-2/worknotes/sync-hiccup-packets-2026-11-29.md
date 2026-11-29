# Sync hiccups and quick reactions: investigation packets (2026-11-29)

Architect note. Docs only. It cuts three investigation packets, NY-53n, NY-53o and NY-53p (wave S1). None of them is a fix: each fix is cut later from the evidence these packets return.

## 1. Input and verdict

Lomiada (owner relay, 2026-11-29): "Jaffa and NID are nearly complete; the others need their animation and sounds; we need to figure out the server-client lag issues, or whatever gives those hiccups or quick reactions."

- **"The others need their animation and sounds"** is already covered: the Z14 bindings are NR-27a/b, the RE is NY-53l and NY-53m, and the lab check is L3-Z. No packet is cut for it here.
- **"Hiccups or quick reactions"** is only **partly covered**. L3-S measures one thing, the time from an `onSequence` send to the client's emitter and sound rows on NID and Jaffa. NY-53d covers abrupt turns, gated on L3-R. Nothing yet measures the server tick, the order of facing against attack sends, the 2 s AI cadence, or the client's own hitches and stalls. § 2 lists what is covered; § 3 lists the open causes and their evidence.

## 2. What is already covered

| His symptom | Covered by | What it measures | Gap left |
|---|---|---|---|
| NID and Jaffa not synchronized (reconcile row 1a, row 2) | L3-S (NY-53b) | `onSequence` send time against `client.engine.spawn_actor` and `client.audio.event` in `lab_timeline` | Measures only the method-call path. It has no position or facing timing, no tick health and no client hitch rows |
| Abrupt rotation (row 7b) | NY-53d-a/b, gated on L3-R | `face_target` sets yaw in one step (`fight.rs`, `npc_movement.rs:245`) | The turn is a single snap, and it is sent about 100 ms after the attack it belongs to (H2, below). L3-R does not record the order |
| Jaffa reactions intermittent (row 1d) | NY-53h, L3-H | Hit sequences that send nothing; reaction per hit | Not a timing measure |
| Jaffa ranged FX in melee | NY-53c (integrated), D-NY15 = A, L3-J | Which ability fires inside reach | None (decided) |

## 3. Open causes (hypotheses)

Each row says what the code does today and what tells the causes apart. "Pass" means one 100 ms cell tick.

| Id | Hypothesis | Evidence today | Label | Told apart by |
|---|---|---|---|---|
| H1 | **Server tick stalls and burst catch-up.** The cell loop uses `tokio::time::interval(100 ms)` with no `set_missed_tick_behavior` (`crates/cell/src/cell/service/message_loop.rs:38`), so tokio's default `Burst` applies: after a slow tick body, the missed ticks run back to back. `run_aoi_tick` sends an `EntityMoved` for every entity in each witness's AoI on every pass, with no diff (`space_manager/aoi.rs:365-376`). A burst therefore sends near-duplicate updates a few ms apart. The client discards a same-timestamp update, and a tiny non-zero dt can inflate the speed into a snap (`docs/client/limits/timing.md`). No tick-duration telemetry exists; the only timing row is the base's `cell_dispatch_slow` (250 ms, `crates/base/src/base/dispatch_timing.rs`). | code read | CURRENT CIMMERIA IMPLEMENTATION (server side); STRONGLY INFERRED (client effect, static RE) | M1, M2 (NY-53o adds M1) |
| H2 | **The attack reaches the client before the turn.** In one pass, `run_aoi_tick` runs **first** (`message_loop.rs:98`) and `npc_ai_tick` runs later in the same pass (`:238-239`). The AI's `face_target` and the launch both happen in the AI tick, and the launch sends `onSequence` at once (reliable, `ChannelBundle`). The new yaw is only sent by the next pass's AoI tick, about 100 ms later, as an UNRELIABLE avatar update (base `cell_dispatch/aoi.rs:286-327`). Whether both go out in one datagram is UNRESOLVED. | code read | CURRENT CIMMERIA IMPLEMENTATION; UNRESOLVED (datagram) | NY-53n O1; M3 |
| H3 | **The 2 s AI cadence.** `npc_ai_tick` runs only when `aoi_tick_counter.is_multiple_of(20)`, and every NPC acts on that same pass. A reaction to aggro or to a hit waits 0-2 s, then several NPCs act at once. Cast-to-cast spacing is rounded up to a multiple of 2 s unless `npc_ai_retry_sweep` (500 ms, launch failure only) catches it. The original cadence is UNRESOLVED. | code read | CURRENT CIMMERIA IMPLEMENTATION; UNRESOLVED (original) | NY-53n O2, O3; M4, M5. **Measured only: no balancing** |
| H4 | **Quick reactions: the hit lands in the same pass as the cast.** With zero warmup, `handle_use_ability` runs `fire_cast` in the same pass: `Ability_End`, target resolution, damage, the target hit sequence and the effect results (`use_ability/fire.rs`, `handle.rs:37-46`). Projectile travel is not modelled. This follows Python's `afterWarmup` (`AbilityManager.py:663-684`). Whether the client's `*_Target` Kismet scripts add their own delay is UNRESOLVED. | code read | CURRENT CIMMERIA IMPLEMENTATION; EARLIEST LEGACY DATA (same pass); UNRESOLVED (client delay nodes) | NY-53n O4; M6 |
| H5 | **Render-delay asymmetry.** The client avatar filter renders a remote entity 0.1-1.0 s behind (`clamp(now - T, 0.1, 1.0)`, converging at 0.3 s per s), while reliable method calls apply at once. After a hitch the lag grows to up to 1 s and recovers slowly, so the sound and the FX lead the visible pose. | `docs/client/limits/timing.md` (static RE) | STRONGLY INFERRED | M3 with M7 (lab); Lomiada's eye |
| H6 | **Client hitches on first use.** The first fight with a creature loads its packages (`client.engine.static_load_object`, `client.io.pak_open`). A frame of 200 ms or more writes `client.engine.hitch` (`HITCH_MS = 200.0`, `crates/client-telemetry/src/hooks/seams/frame_health.rs:41`). | telemetry exists, not looked at | UNRESOLVED | M8 (first fight against the repeat) |
| H7 | **Reliable-channel stalls.** A lost datagram holds back every later reliable message (`client.mercury.rx_gap_open`, `rx_gap_stall`, `rx_gap_closed`). This matters if his UAT ran on the colo over the internet. Which server he played on is UNRESOLVED. | telemetry exists, not looked at | UNRESOLVED | M9 |

H1 and H2 are server-side and cheap to pin, so NY-53n and NY-53o come first. H5, H6 and H7 need the live client, so NY-53p measures them. H3 and H4 touch behaviour: NY-53n and NY-53p only report them, and any change waits for evidence and, for H4, an owner call (D-NY16, § 9).

## 4. Measurement plan (thresholds; telemetry first)

The lab and the server logs measure technical events only (D-NY8, G1). Lomiada grades feel, audio and visual sync at NY-52. A threshold here flags a row for a fix packet; it never grades sync PASS.

| Id | Measure | Source | Flag when | Points at |
|---|---|---|---|---|
| M1 | Cell tick health: tick body time (`elapsed_ms`) and start lateness (`late_ms`) | NY-53o rows `cell_tick_slow` (WARN) and `cell_tick_window` (INFO, one per 60 s) | any tick with `elapsed_ms` or `late_ms` of 100 or more; or `max_elapsed_ms` of 50 or more in a window during the fight | H1 |
| M2 | Avatar-update spacing per (witness, NPC) | `wire.firehose.aoi_position` rows in the server's `logs/` world-entry file (full fidelity, files only). SigNoz holds only the 1-in-101 `wire.out.avatar_update` DEBUG sample, too sparse for spacing | more than 1 % of gaps outside 70-130 ms, or any gap under 20 ms | H1 |
| M3 | Turn against attack order: per launch, the first outbound `onSequence` (tap row) to the first position row whose yaw is within 10 degrees of the bearing to the player | tap and `wire.firehose.aoi_position` | the attack row comes first while the NPC started more than 45 degrees off | H2 (and H5 on screen) |
| M4 | Reaction latency: trigger (the player arrives, or the player's first hit) to the NPC's first `onSequence` | tap; the debug log's `npc_ai` rows | report the distribution; flag over 2100 ms | H3 (report only) |
| M5 | Launch-to-launch interval per ability against its cooldown | tap; ability rows in the debug log | report the rounding only | H3 (report only, no balancing) |
| M6 | Cast to hit: Source sequence, `Ability_End`, target hit sequence (2002-2006, Source = NPC) and effect results, per cast | tap | a ranged cast whose hit sequence lands within 100 ms of its Source sequence | H4 (report only) |
| M7 | Client arrival to presentation: `client.mercury.entity_method` for the `onSequence`, then `client.engine.spawn_actor` and `client.audio.event` | `lab_timeline` (this is L3-S's measure; L3-Q reuses it) | spawn or audio more than 150 ms after arrival | H5, H6 |
| M8 | Client hitches: `client.engine.hitch`, with `client.engine.static_load_object`, `client.io.pak_open` and `client.engine.level_stream_slow` within 500 ms | `lab_timeline` | any hitch during the fight; mark first fight against repeat | H6 |
| M9 | Reliable stalls: `client.mercury.rx_gap_open` and `rx_gap_stall` | `lab_timeline`; for a colo session, ClickHouse over ssh (the `telemetry-triage` skill; the SigNoz MCP is down) | any stall during the fight | H7 |

Capture rules:

- Start the packet tap with capacity 10000 (`MAX_CAPACITY`; the default 500 fills in seconds) and read `dropped` after each step. A non-zero `dropped` voids that step's M3-M6. The tap records decoded entity methods (`wire_log/tap.rs`, the `log_outbound_entity_method` seam); avatar updates are STRONGLY INFERRED to be absent from it, so position timing comes from the firehose file, on the same server clock.
- `TapRow.ts_ms` and the firehose rows are server-clock times; `lab_timeline` aligns the client rows. Report deltas, not absolute times.
- The server log level is L3's (`RUST_LOG=info,cimmeria_cell_combat=debug,abilities=debug,npc_ai=debug,threat=debug`); the world-entry file layer keeps `wire.firehose.aoi_position`.

## 5. Rules every packet carries (from Q1-Q10)

The packets below repeat the rules they need, because packet-coder and the domain agents do not read CLAUDE.md:

- **R1 Host and shell.** `Host: windows`. PowerShell only. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<worktree>` and start every call with `Set-Location <that path>;`. First step: `git merge --ff-only npc-combat-all/pr2-integration`; if that is not a fast-forward, return `blocked - not a fast-forward`.
- **R2 Lane, foreground.** Never run `cargo` directly. In order: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, `pwsh tools/build-lane/lane.ps1 cargo clippy -p <crate> --all-targets -- -D warnings`, `pwsh tools/build-lane/lane.ps1 cargo nextest run -p <crate> <filter>`. Live-DB tests: `pwsh tools/build-lane/live-db-test.ps1 <filter>`. At most 5 reruns per check. Check that the lane log is under `logs/<worktree>/`.
- **R3 Scope and git.** Edit only the files the packet names. No `git stash`, no `git worktree prune`, no push, no amend, no reset. One local commit, files added by explicit path, the packet's subject and the attribution lines from the brief.
- **R4 File caps.** Soft cap 500 lines, hard cap 700. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (590 lines on 2026-11-29) and `crates/cell-combat/src/cell/abilities/death/mod.rs` (686) take no edits at all here.
- **R5 CRLF docs.** Every `docs/**/*.md` file is CRLF. After editing one, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))` with an absolute path.
- **R6 Tests.** A test fails when the behaviour it pins changes. Live-DB tests have `live_db` in their module or name and start with `let pool = require_db_or_skip!();`.
- **R7 No balancing.** No change to a cooldown, a warmup, the AI cadence, damage or ranges. Report numbers only.
- **R8** Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md` or any `<!-- gen:NAME -->` block; do not run `regen.py`.
- **R9 Evidence labels.** Every finding carries one of ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED.
- **R10 Return.** Write the report to the path in the brief (inside the worktree: `<wt>\.claude\reports\npc-combat-v1-2\<packet>-<role>.md`) and return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`.

## 6. Packets

### NY-53n: pin the NPC attack send order against the AoI and AI ticks (TEST ONLY)

- **Agent:** `npc-ai-spawn-advisor` (as NY-53c). **Host: windows.** About 40k working tokens.
- **Worktree:** `ny-53n-sync-cadence`. **Branch:** `npc-combat-v1-2/ny-53n-sync-cadence-audit`, cut by `ops` at the integration head.
- **Commit subject:** `test(npc-combat): NY-53n pin NPC attack send order against the AoI and AI ticks`
- **TEST ONLY.** No production code changes. Rules R1-R10.
- **Files:**
  - new `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/sync_cadence.rs` (at most 400 lines);
  - `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/mod.rs`: one `mod sync_cadence;` line, and `sync_cadence` (NY-53n) added to the module doc's file list.
- **Pattern to copy:** `corrective/jaffa_melee_casts.rs` (NY-53c): `fight_space`, `spawn`, `set_pools`, `load_spawn_templates`, `load_event_set_sequences`, `connect_entity`, the `mpsc` drain and `ON_SEQUENCE`. Template ids: NID 24, Jaffa Guard 1380, ScavDog 76 (the constants in `corrective/mod.rs`).
- **The loop to mirror.** NY-53c calls `npc_ai_tick` every pass; this test must keep the real order. Per pass, in the order of `message_loop.rs:98-251`:
  1. `crate::cell::service::ticks::run_aoi_tick(&tx, &mut mgr).await`;
  2. `counter = counter.wrapping_add(1)`;
  3. `crate::cell::abilities::warmup_tick(&tx, &mut mgr, &events).await`, using real time and no forced `fire_at`;
  4. `crate::cell::service::ticks::npc_movement_tick(&mut mgr)`;
  5. `if counter.is_multiple_of(20)`: `npc_ai_tick(&tx, &mut mgr, &events).await`;
  6. `npc_ai_retry_sweep(&tx, &mut mgr, &events).await`;
  7. drain `rx` and record each row with its pass index;
  8. `tokio::time::sleep(100 ms)`.

  Leave out the other ticks, and add a comment that names them and the `message_loop.rs` line range the order was copied from. Both `ticks` functions are `pub(in crate::cell::service)`, which is visible from this test module.
- **Rows to record:**
  - `CellToBaseMsg::EntityMoved` for `witness_id == PLAYER`, `entity_id == NPC` (position and the facing field; confirm the field name by grep);
  - `CellToBaseMsg::WitnessEntityMethod` to `PLAYER` for `entity_id` NPC or PLAYER, keeping `method_index` (name `ON_SEQUENCE`, and any other `crate::mercury::method_idx` constant that matches) and, for `onSequence`, the sequence id (args 0-3) and the cast (last 4 bytes);
  - the launch, seen as the ability's cooldown starting, as in NY-53c.
- **Scenarios** (each at most 12 s of passes):
  - **S1 facing.** NID at 8 m, and Jaffa at 2 m and at 15 m. Set the NPC's yaw to face directly away from the player before the first pass. Measure **O1**: the pass of each launch's first `onSequence` against the first `EntityMoved` whose yaw is within 10 degrees of the bearing to the player.
  - **S2 cast to hit.** On the same runs, measure **O4**: per cast, the passes between the Source sequence, the target hit sequence (2002-2006 to the PLAYER entity) and the effect-result and stat rows. Also record the ability's warmup from the loaded definition.
  - **S3 reaction latency.** NID, with the player out of aggro range. Move the player to 8 m at pass k for k in {1, 5, 10, 15} of the 20-pass cycle, in a fresh space each time. Measure **O2**, the passes from the move to the first launch. Also measure **O3**, launch-to-launch passes over 12 s, against the cooldown.
  - **S4 no diff.** NID idle, no state change. Call `run_aoi_tick` twice with no sleep between. Count the `EntityMoved` rows for (PLAYER, NPC): two rows with identical position pin "every pass, no diff", which is H1's precondition.
- **Assertions.** Pin what the run shows, as NY-53c did. If a result contradicts § 3 (for example the turn is sent first in S1), pin the observed order and say so in the report. Don't fix anything. One pure (non-DB) test checks the row classifier, such as "first facing row within 10 degrees", on hand-built rows.
- **Static questions** (report only, no code; at most 3 greps each, otherwise UNRESOLVED):
  - **Q-a:** In the base, do an `EntityMoved` (unreliable avatar update) and a `WitnessEntityMethod` (reliable) from the same cell pass go out in one datagram, and in which order? Read `crates/base-world-entry/src/base/world_entry/cell_dispatch/aoi.rs:286-340` and the channel flush.
  - **Q-b:** Confirm that `message_loop.rs:38` uses the default `MissedTickBehavior` (Burst), and confirm the `tokio::time::Interval::tick` return value (the scheduled instant).
  - **Q-c:** The legacy server's NPC AI think interval, if a Python AI source is in `external/`.
- **Revert proof.** Each pinned order and count fails when the behaviour changes: sending the facing before `onSequence` flips O1; a per-NPC phase or a faster AI cadence changes O2 and O3; a diffing AoI tick fails S4. Say so in the report.
- **Lane (R2):** `pwsh tools/build-lane/live-db-test.ps1 sync_cadence`, then fmt and clippy on `cimmeria-cell`, then `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell sync_cadence`.
- **Docs:** none. The report carries the O1-O4 tables and Q-a to Q-c.
- **Report:** `<wt>\.claude\reports\npc-combat-v1-2\NY-53n-coder.md`. Sections: per-scenario tables, the class of each of H1-H4 with an evidence label, and the fix candidates it supports or rules out (named only; no code).
- **Return:** `NY-53n <done|blocked|failed> <sha|-> <report-path>`.

### NY-53o: cell tick timing telemetry (`cell_tick_slow`, `cell_tick_window`)

- **Agent:** `packet-coder`. **Host: windows.** About 40k working tokens.
- **Worktree:** `ny-53o-tick-timing`. **Branch:** `npc-combat-v1-2/ny-53o-cell-tick-timing`.
- **Commit subject:** `feat(cell): NY-53o log slow and late cell ticks`
- **Not TEST ONLY:** it adds telemetry. Behaviour is unchanged: no change to the interval, its `MissedTickBehavior`, the tick order or any cadence (R7). Rules R1-R10.
- **Why:** H1 cannot be confirmed or ruled out today because no tick-duration row exists (M1). This is measurement, not a fix.
- **Files:**
  - new `crates/cell/src/cell/service/tick_timing.rs` (at most 200 lines with tests), modelled on `crates/base/src/base/dispatch_timing.rs` (139 lines: the constants, the Pattern D throttle, `note_dispatch` and the tracing-capture tests);
  - `crates/cell/src/cell/service/mod.rs`: one `mod tick_timing;` line;
  - `crates/cell/src/cell/service/message_loop.rs` (370 lines): at most 12 added lines;
  - `docs/architecture/negative-logging-convention.md`: one new section after "Cell-to-base dispatch slow WARN (TG-DB-05)". The file is over the cap (1306 lines). The NY-53a ruling F9 allows small growth, and the split stays F9's own issue.
- **Contract:**

  ```rust
  pub(super) const TICK_PERIOD: Duration = Duration::from_millis(100);
  /// A tick body or start lateness at or over this is a slow tick.
  pub(super) const SLOW_TICK: Duration = Duration::from_millis(100);
  /// Window for the slow-tick WARN (Pattern D, one key).
  const SLOW_WINDOW: Duration = Duration::from_secs(10);
  /// Ticks per summary row (60 s).
  pub(super) const WINDOW_TICKS: u32 = 600;

  #[derive(Default)]
  pub(super) struct TickTiming { /* last WARN time, swallowed count, window max_elapsed, max_late, over_50ms count, ticks */ }

  impl TickTiming {
      /// Record one finished tick. `late` = start - scheduled instant, `elapsed` = body time.
      pub(super) fn note_tick(&mut self, tick: u32, ai_tick: bool, late: Duration, elapsed: Duration, now: Instant);
  }
  ```

  - **WARN** `event = "cell_tick_slow"`, with fields `tick`, `ai_tick`, `elapsed_ms`, `late_ms` and `suppressed`, and the fixed message `"cell tick was slow"`. It is written when `elapsed >= SLOW_TICK` or `late >= SLOW_TICK`: the first row at once, then at most one per 10 s.
  - **INFO** `event = "cell_tick_window"`, with fields `ticks`, `max_elapsed_ms`, `max_late_ms`, `over_50ms` and `ai_tick_max_elapsed_ms`, every `WINDOW_TICKS` ticks; then the window resets.
- **Change in `message_loop.rs`:**
  - Change `_ = tick_interval.tick() =>` to `scheduled = tick_interval.tick() =>`. Take `let started = tokio::time::Instant::now();` before the instrumented body, and after `.instrument(tick_span).await` call `timing.note_tick(tick, ai_tick, started.saturating_duration_since(scheduled), started.elapsed(), std::time::Instant::now())`.
  - Here `tick` is the counter value line 238 tests, and `ai_tick` is `tick.is_multiple_of(20)`. Compute both after the body (the body increments the counter).
  - `let mut timing = tick_timing::TickTiming::default();` goes next to `aoi_tick_counter`.
  - If `tick()` does not return the scheduled `tokio::time::Instant` on the pinned tokio version, use `late = 0` and say so in the report (Deviations).
- **Tests** (unit, in `tick_timing.rs`, using the tracing-capture helper `dispatch_timing.rs` uses):
  - `slow_tick_burst_writes_one_row_per_window`: 50 slow ticks inside 10 s give one WARN with `suppressed = 0`; a slow tick after the window gives `suppressed = 49`;
  - `late_tick_alone_is_slow`: `late = 120 ms`, `elapsed = 5 ms` gives a WARN;
  - `fast_tick_writes_no_warn`;
  - `window_row_after_600_ticks`: carries the max values and resets.

  Revert proof: removing the WARN or the INFO call fails the capture tests.
- **Export check:** confirm in `crates/server/src/logging/filters.rs` that `OTEL_FILTER` exports `cimmeria_cell` INFO and WARN. If it doesn't, don't edit filters.rs; write it under Deviations.
- **Lane (R2):** fmt, clippy, then `nextest run -p cimmeria-cell tick_timing`, all on `cimmeria-cell`. Then R5 on the docs file.
- **Docs row:** the new section names the two rows, their fields and thresholds, and the guard tests, in the same shape as the TG-DB-05 section. The doc-update-map rows touched are listed in the report.
- **Report:** `<wt>\.claude\reports\npc-combat-v1-2\NY-53o-coder.md`.
- **Return:** `NY-53o <done|blocked|failed> <sha|-> <report-path>`.

### NY-53p: lab row L3-Q, sync measurement (inside the NY-53b lease)

- **Agent:** orchestrator with Haiku `lab-driver`s, as the rest of L3. **Ask "may I use the lab now?" first (D-NY11).** **Host: windows.** One probe per driver. About 40k tokens per driver brief, plus the server-side extraction.
- **Worktree:** none for the lab. The results file is written in the integration worktree `npc-pr2`, or in a `ny-53p-l3q-results` worktree if `ops` prefers one. **Branch:** `npc-combat-v1-2/ny-53p-l3q-results`. **Commit subject:** `docs(npc-combat): NY-53p L3-Q sync measurement results` (`ops` commits).
- **TEST ONLY** in the lab sense: it observes and changes nothing. The lab never grades a sync or sound row PASS (G1, D-NY8); every row reads "within" or "outside" the § 4 threshold. Lomiada grades feel at NY-52.
- **Depends:** NY-53n merged, so its O1-O4 classes narrow the steps. NY-53o should be merged and in the server build. If L3 runs before NY-53o lands, run L3-Q anyway and mark M1 "not instrumented". A rerun is then owed only if M2 or M3 points at H1.
- **Setup:** the L3 log level; `server_packet_tap_start` with capacity 10000 for the player; the world-entry file layer on. Stand 4-6 m off the target unless a step says otherwise; use `.gotolocation 1300 x y z`, clear dialogs first, and refill health by dying (G4).
- **Steps:**
  1. **Q1 idle baseline:** 30 s next to NID 14300, out of aggro. Collects M1, M2, M8 and M9.
  2. **Q2 NID fight:** 60 s against NID 14300, with the player standing still. Collects M1-M9.
  3. **Q3 turn:** place the player 5 m **behind** NID 14300 (it faces away), wait 10 s. Collects M3 and M4, the H2 check.
  4. **Q4 Jaffa fight:** 60 s against Jaffa 14303 at 5 m, then 20 s at 2 m. Collects M1-M9.
  5. **Q5 control creature:** 30 s against ScavDog 14302 (melee). Collects M2, M3, M6 and M8.
  6. **Q6 repeat:** run Q2 again in the same client session. Comparing M8 between Q2 and Q6 tells H6 (first-use load) apart.
- **Per step:** read the tap (record `dropped`); export `lab_timeline` for the step window; pull the firehose rows for the NPC from the server log; pull `cell_tick_slow` and `cell_tick_window` (NY-53o). Verify the driver's claims against the server log (lab-uat skill).
- **Optional step 0, no lab:** if Lomiada's 2026-11-28 UAT ran on the colo, a read-only agent loads `telemetry-triage` and runs M8 and M9 (and `cell_dispatch_slow`) for his time window, using ClickHouse over ssh. The orchestrator gets the window through the owner relay. No account name, address or credential goes in any file.
- **Results file:** `docs/analysis/npc-combat-v1-2/lab/l3-q-sync.md` (CRLF, R5). It holds one table per step (M1-M9 against their thresholds, within or outside), the H1-H7 class per row with an evidence label, and the fix candidates the evidence supports (§ 8).
- **Return:** `NY-53p <done|blocked|failed> <sha|-> <results-path>`.

## 7. Wave S1 and merge order

- **Wave S1:** NY-53n and NY-53o run in parallel; they share no file. Each packet gets its own review loop. The wave review checks for one cross-packet hazard: NY-53n mirrors the `message_loop.rs` order, and NY-53o edits that file. If NY-53o merges first, NY-53n's comment line range must still match. That is a one-line comment fix, and it goes into the wave review notes.
- **Merge:** both go into `npc-combat-all/pr2-integration` with `merge-noff.ps1`, in the order **NY-53o, then NY-53n**. They ship inside PR 2, with no PR of their own (D-NY7).
- **Then NY-53p:** it runs in the L3 lease (NY-53b), after S1 merges and the server is rebuilt. Its results file merges the same way.
- **The fixes come after NY-53p.** Each one is cut from a flagged row into the NY-53 block. NY-52 (Lomiada) waits for those fixes, as now.

## 8. Fix candidates (named only; none is cut)

| If the evidence shows | Candidate fix | Class |
|---|---|---|
| H1 (M1 or M2 flagged) | `set_missed_tick_behavior(Delay)` or `Skip` on the cell interval; coalesce `EntityMoved` per entity per pass; or find and fix the slow tick body | server-only |
| H2 (O1 and M3) | send the facing `EntityMoved` before the launch's `onSequence`, either by running the AoI send after the AI tick or by an immediate facing update on launch. It pairs with NY-53d-a (turn rate) | server-only |
| H3 (O2, M4) | spread NPCs over the 20 AI phases, or give combat its own cadence | server-only; touches the feel of combat, so Lomiada checks it at NY-52 |
| H4 (O4, M6) | delay the target hit sequence and damage by the projectile travel time | **D-NY16, owner** (it changes when damage lands) |
| H5 | none server-side beyond H1 and H2; the filter itself is client code | G3 (client patch, maintainer call) |
| H6, H7 | preload packages on area entry; colo network | separate issue |

## 9. Decisions

| Id | Question | Status | Note |
|---|---|---|---|
| D-NY16 | If H4 is confirmed, should the server delay a ranged NPC's target hit sequence and damage by a projectile travel time? | **BlockedDecision** (it does not block S1 or NY-53p) | It changes when damage lands, which is close to balancing, and the original behaviour is EARLIEST LEGACY DATA "same pass". Raise it only if NY-53n O4 and NY-53p M6 confirm H4 |
| D-NY17 | Which server did Lomiada's 2026-11-28 UAT run on (local PR build or the colo), and in what time window? | Open question for the owner relay (fact, not a decision) | It decides whether NY-53p step 0 runs. No account name is recorded |

## 10. Ledger rows

For the README packet table (after NY-53m):

```
| NY-53n | Pin the NPC attack send order against the AoI and AI ticks (TEST ONLY; worknotes/sync-hiccup-packets-2026-11-29.md) | S1 | npc-ai-spawn-advisor | none | Ready |
| NY-53o | Cell tick timing telemetry: `cell_tick_slow`, `cell_tick_window` (measurement, no behaviour change) | S1 | packet-coder | none | Ready |
| NY-53p | Lab L3-Q: sync measurement M1-M9 (inside the NY-53b lease) | lab | orchestrator with a lab-driver | NY-53n merged; NY-53o preferred; ask first | BlockedDependency |
```

For RESUME.md (Ready now): "Sync hiccups (worknotes/sync-hiccup-packets-2026-11-29.md): NY-53n and NY-53o are Ready (wave S1); NY-53p (L3-Q) rides the L3 lease. D-NY16 is BlockedDecision, raised only if H4 is confirmed."

## 11. NY-53n result (2026-11-29, TEST ONLY / NOT TESTED LIVE)

`corrective/sync_cadence.rs` (live-DB tests, server order only) pins: O1, the first attack `onSequence` leaves in the launch pass and the facing `Moved` row one pass (100 ms) later (NID at 8 m, Jaffa at 2 m and 15 m), so H2 holds server-side; O3, the launch passes are 39, 59, 79 for the NID (1.5 s cooldown rounded up to the 2 s AI cadence) and 39, 79, 119 for Jaffa 584 (3 s rounded up to 4 s); O4, the player's effect rows go out in the launch pass, so the server half of H4 holds. NY-53p M6 (lab) is still owed and was not run for PR 2; no client behaviour is claimed. D-NY16 stays BlockedDecision until M6 reports.
