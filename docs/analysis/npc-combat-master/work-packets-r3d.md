# NPC combat master: Lomiada's three scope points (r3d): roster source, synchronization, known limitations

> Parts 1-3 of the review-3 amendment: [work-packets-r3a.md](work-packets-r3a.md), [work-packets-r3b.md](work-packets-r3b.md), [work-packets-r3c.md](work-packets-r3c.md). This part answers Lomiada's three scope points of 2026-12-01: (1) reconcile the original 312-template inventory with the roster, (2) unassigned combat synchronization findings, (3) exhaust original assets and alternative bindings before anything is called a known limitation. The asset-search wave C4 is in [work-packets-c4.md](work-packets-c4.md). The 33-claim audit is [worknotes/known-limitation-audit.md](worknotes/known-limitation-audit.md). Dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md). Owner decisions: [owner-decisions.md](owner-decisions.md).

## Summary

| Packet | Wave | Agent | Size | Status | Depends | What (scope point) |
|---|---|---|---|---|---|---|
| NM-E20 | E2 | packet-coder | ~30k | Ready | none | Search for the 312-template inventory and diff it against the register (1) |
| NM-A24 | A6 | packet-coder | ~35k | Done (#2159) | none | Tick-burst evidence and a pinning test; gate for A25 (2, H1) |
| NM-A25 | A6 | packet-coder | ~30k | Ready | NM-A24 merged (#2159), gate open | Missed-tick behaviour fix, conditional (2, H1) |
| NM-A26a | A6 | game-archaeology-specialist | ~40k | Done (#2172) | none | Client sequence replay, cancellation and drop thresholds (RE) (2, S3, S6) |
| NM-A26b | A6 | game-archaeology-specialist | ~40k | Done (#2175) | none | CombatQueue drain, mid-sequence facing, the unread NPC scripts, U1 (RE) (2, S4, S5) |
| NM-A27 | A6 | packet-coder | ~35k | Done (#2181) | wave A4 merged | Exactly one Source sequence per witness per launch (test) (2, S6) |
| NM-A31 | A6 | packet-coder | not stated | Done (#2183) | NM-A27 merged (#2181) | Drop an NPC projectile whose caster died in flight (2, S6; NM-A27 ruling) |
| NM-C15a | C4 | packet-coder | ~30k | Done (#2170) | none | Census of the Editor-download asset tree ([work-packets-c4.md](work-packets-c4.md)) (3) |
| NM-C09b | C4 | packet-coder | ~40k | Done (#2179) | NM-C15a merged | Alternative sound sources for the absent rows (3) |
| NM-C13c | C4 | packet-coder | ~40k | Done (#2180) | NM-C15a merged | Animation donors, hit keys, ability-id candidates (3) |

Plus the amendments at the end of this file (NM-V01, E13, D18, G07, client-patch-requirements § 3, contract C15), which meet dispatch rule 11 for those packets. Totals after this file: 167 packets (168 with NM-A31, added at A6 after #2181).

Not a packet: the H6 first-use hitch fix. If NM-A24 or NM-G03 confirms that first-use effect loading causes a hitch, the fix is a client-side preload, routed to BD-L6, not to a packet. Suppressing EntityMoved when nothing changed is rejected, not deferred: avatar updates are unreliable and self-correcting (`crates/base-world-entry/src/base/world_entry/cell_dispatch/aoi.rs` lines 312-314, the NM-D12 note).

## Wave changes

- **A6** is new: NM-A26a, A26b, A24, A27, A25, on `npc-combat-master/a6-integration` (`nm-a6-int`), shipped as one PR (D-NM18). Merge order: A26a, A26b, A24, A27, then A25 only if A24's gate is `open` (a closed gate closes A25 with no change). A24, A26a and A26b touch no wave-A4 file and start at once; the integration branch is cut from main when the first of them ships. A27 starts when the A4 PR has merged (it tests A17's in-flight drop) and the integration branch has fast-forwarded to main. A25 starts after A24 has merged into `a6-integration`.
- **C4** is new (the scope report called it C3; that name belongs to the merged wave C3, #2132): NM-C15a, C09b, C13c, on `npc-combat-master/c4-integration` (`nm-c4-int`), shipped as one PR. Merge order: C15a, C09b, C13c. C15a starts at once; C09b and C13c start when C15a has merged into `c4-integration` and run in parallel. It is offline docs work; its outputs are gate input for NM-E13, E13b and D18, which already wait on other packets.
- **E2** gains NM-E20 on the existing `npc-combat-master/e2-integration`. E20 touches no NM-E07 file and merges before or after E07, in either order.
- Wave-boundary review: one packet-reviewer holds A6 (five packets, one conditional fix) and one holds C4 (three docs packets). Neither wave stalls a running one.

## Owner answers that shape these packets

| Id | Question | Answer | Effect here |
|---|---|---|---|
| BD-L1 | Where is the 312-template inventory? | Owner 2026-12-01: asking Lomiada for the source | NM-E20 still runs its search. If nothing is found, G10 names BD-L1 and the 570-row register stays the roster of record |
| BD-L2 | Does the Editor-download tree count as original evidence? | Owner 2026-12-01: **YES** | C15a, C09b and C13c cite editor-tree finds with the same evidence class as the QA tree, provenance "community 64-bit editor distribution, source stated per use". Assets found only there may be bound in seeds |
| BD-L4 | May a same-function donor asset be bound and labelled RECONSTRUCTED? | Owner 2026-12-01: **YES**, after original sources are exhausted; each use listed for review | `rebind` outcomes in C09b and C13c proceed; NM-E13 and E13b take them; every use is listed in the packet's "Donor uses for review" table |
| BD-L3, BD-L5, BD-L6, BD-L7 | U5 school mapping; server remap of `<Unknown Ability>` ids; H6 preload; pet event-set ownership | Open, conditional; raised at their gates ([owner-decisions.md](owner-decisions.md#bd-l-items-lomiadas-scope-points-2026-12-01)) | The packets record candidates and the outcome `owner decision (BD-L<n>)` |

D-NY17 (which server Lomiada's UAT ran on) is answered by D-NM21: the PR #2100 UAT ran on the colo at build 3f87b7e1. NM-A24's colo numbers are from that host.

## Rules block D (docs and RE packets)

Paste verbatim into every brief for NM-E20, A26a, A26b, C15a, C09b and C13c. These replace CLAUDE.md for this packet.

1. Work only in your worktree. Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>;`. Use absolute paths. PowerShell only, never Bash.
2. Edit only the files the packet names. Docs live under `docs/analysis/npc-combat-master/`. Do not edit any other campaign's files or any status doc.
3. Files under `docs/` are CRLF. After writing, convert with `$p='<abs path>'; $t=[IO.File]::ReadAllText($p) -replace "(?<!\r)\n","`r`n"; [IO.File]::WriteAllText($p,$t)`.
4. Files have a soft cap of 500 lines and a hard cap of 700. Split along a natural seam.
5. Every claim carries an evidence class and a status label from contract C2 (e.g. ORIGINAL ASSET VERIFIED, CURRENT CIMMERIA IMPLEMENTATION, RECONSTRUCTED, UNRESOLVED). Every search carries a C15 status and names the tree read.
6. Never copy client bytes, extracted audio or meshes into the repo. Cite paths, names, sizes and hashes only. Never patch or launch the client.
7. Never run cargo. A docs-only packet runs no lane.
8. Commit with an explicit path list and the given subject. No stash, amend, push, rebase or `git worktree prune`.
9. Write the report to the given report path and return one line: `<packet> <done|blocked|failed> <sha|-> <report-path>`.

## Rules block R (Rust and test packets)

Paste verbatim into every brief for NM-A24, A25 and A27, with rules D1, D2 (code files as named), D4, D7, D8 and D9 of block D, plus:

1. Every compiling cargo call goes through `pwsh tools/build-lane/lane.ps1 cargo <cmd> -p cimmeria-cell`. Run it in the foreground, then check `logs/<wt>/` for the test count.
2. Lane order: `cargo fmt` check, then clippy on `-p cimmeria-cell`, then nextest on the named test.
3. A behaviour change needs a test that fails when the fix is reverted. Record the revert proof in the commit body.
4. Seeds change only in `db/resources/`. Never add a `db/scripts` migration. Live-DB tests run through `pwsh tools/build-lane/live-db-test.ps1 <filter>`.
5. Do not change wire opcodes, `TICK_PERIOD` or the client.

Common to every packet in this file and in [work-packets-c4.md](work-packets-c4.md):

- First step in the worktree: `git merge --ff-only npc-combat-master/<int>`; if it is not a fast-forward, return `blocked`.
- Report path: `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>\.claude\reports\npc-combat-master\<ID>-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items).
- Commit attribution: the two trailer lines from the brief, no blank line between them.
- Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, the files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
- Nothing here is live-verified: mark every result `TEST ONLY / NOT TESTED LIVE`.

## Wave E2 addition

### NM-E20 Locate and reconcile the 312-template inventory

- `Host: windows`. Agent: packet-coder. Wave: E2. Status: Ready. Depends: none.
- Branch `npc-combat-master/e20-312-inventory`, worktree `nm-e20` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/e20-312-inventory nm-e20`), integration branch `npc-combat-master/e2-integration`. `<wt>` = `nm-e20`, `<int>` = `e2-integration`, `<ID>` = `NM-E20`.
- Commit subject: `docs(npc): locate and reconcile the 312-template inventory (NM-E20)`.
- Test type: docs-only. Docs row: Analysis, `registry/roster-sources.md` § 2.
- Rules: Rules block D.

**Goal.** Lomiada's point 1: the review message names an original 312-template NPC and creature inventory. The handoff never says "312"; it says "the previously established NPC and creature master inventory" and asks to "include [it] as an input, but revalidate it" (`evidence/lomiada-master-handoff-2026-11-29.txt` line 831). NM-E16 (#2128) recorded it as gap G10, `not-found-by-search` (`registry/roster-sources.md` § 2). The register has 570 rows (239 `audit` + 241 `preserve-passive` + 88 `not-npc` + 2 `removed (D-NM12)`). The owner has asked Lomiada for the source (BD-L1, 2026-12-01); this packet runs its own search regardless.

**Files.**

- Edit `docs/analysis/npc-combat-master/registry/roster-sources.md` § 2 and its G10 row only.
- New `docs/analysis/npc-combat-master/registry/roster-312-diff.md` (under 500 lines), only if the list is found.

**Steps.**

1. Search each source below. Do not repeat the searches already listed in `roster-sources.md` § 2 (its lines 34-37). Record one row per source in § 2: the path or command, the terms (`312`, `three hundred`, `template inventory`, `master inventory`, `creature inventory`), and the result. Sources:
   - every `docs/gap-analysis*` file (read only; never edit it)
   - the sgw-handoff-pack v1.2 Phase 0 material (#674): `git log --all --oneline --grep "handoff pack"` and the files it names
   - `docs/analysis/npc-combat-v1-2/` (the 2026-11-29 reconcile notes and the NY-52 notes; `git grep -n -i "312\|inventory" -- docs/analysis/npc-combat-v1-2`)
   - the history: `git log --all -S"312 templates" --oneline` and `git log --all -S"312 NPC" --oneline` (a file that is gone now)
   - the client `entities.xml` creature rows and the `.def` counts, from the QA tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame` (name and count only)
   - template counts in the legacy server's DB dumps under `external/` (if `external/` is not populated, record `not-searched: external/ absent`)
2. Test each hypothesis for where 312 comes from and record its count, whether or not it is 312:
   - the `entity_templates*.sql` rows with an ability set at the NY-52 baseline commit (`git log --oneline --grep NY-52` gives the commit; `git show <sha>:<path>`)
   - the creature rows in the client `entities.xml`
   - the earlier NPC-campaign completion matrices summed with the placeholder inventory
   - the 570 register minus `not-npc`, minus the Debug Area lineup
3. **If found:** in `roster-312-diff.md`, one row per listed template: id, name, present in the register (yes/no), register class, owner packet, and a "Routed" column: NM-E07 (an old matrix disagrees) or NM-E17 (a new row is needed). Every listed template with no register row, or a different register class, gets a route. Do not edit the register.
4. **If not found:** set G10 to `not-found-by-search` with the full term and source list, name BD-L1 ("asked of Lomiada by the owner, 2026-12-01") and state that the 570-row register stays the roster of record until BD-L1 is answered.

**Acceptance.**

- E20-1: every source in step 1 has a row.
- E20-2: if found, every listed id has exactly one diff row with a route.
- E20-3: if not found, G10 names BD-L1 and the roster of record.

## Wave A6: combat synchronization follow-ups

### NM-A24 Tick-burst evidence and a pinning test

- `Host: windows`. Agent: packet-coder. Wave: A6. Status: Ready. Depends: none.
- Branch `npc-combat-master/a24-tick-burst`, worktree `nm-a24` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a24-tick-burst nm-a24`), integration branch `npc-combat-master/a6-integration`. `<wt>` = `nm-a24`, `<int>` = `a6-integration`, `<ID>` = `NM-A24`.
- Commit subject: `test(cell): pin tick catch-up behaviour after a slow tick (NM-A24)`.
- Test type: unit (tokio paused time). Docs row: Analysis, new `worknotes/nm-a24-tick.md`.
- Rules: Rules block R.

**Goal.** Finding H1 (`docs/analysis/npc-combat-v1-2/worknotes/sync-hiccup-packets-2026-11-29.md`): the cell loop builds `tokio::time::interval(super::tick_timing::TICK_PERIOD)` at `crates/cell/src/cell/service/message_loop.rs` line 38 and never sets a missed-tick behaviour, so tokio's default `Burst` applies: after a slow tick the missed ticks fire back to back, and the AoI pass sends EntityMoved for every entity each time. CURRENT CIMMERIA IMPLEMENTATION; the effect on the client is UNRESOLVED. Pin today's behaviour and read the colo telemetry, so NM-A25 is decided on evidence.

**Files.**

- `crates/cell/src/cell/service/tick_timing.rs` (258 lines): add one function, `pub(super) fn tick_interval() -> tokio::time::Interval { tokio::time::interval(TICK_PERIOD) }`, with a doc comment saying the loop and the tests share it. Change nothing else.
- `crates/cell/src/cell/service/message_loop.rs` (381 lines): line 38 becomes `let mut tick_interval = super::tick_timing::tick_interval();`. A pure refactor; nothing else changes.
- New `crates/cell/src/cell/service/tests/tick_burst.rs` (under 200 lines) and its `mod tick_burst;` line in `crates/cell/src/cell/service/tests/mod.rs` (between `spawn_batch_loop` and `startup_order`).
- New `docs/analysis/npc-combat-master/worknotes/nm-a24-tick.md`.

**Steps.**

1. Test `a_slow_tick_is_followed_by_a_burst_of_missed_ticks` with `#[tokio::test(start_paused = true)]` (the crate's dev-dependency enables tokio `test-util`). Build the interval with `super::super::tick_timing::tick_interval()`; tick once; record `tokio::time::Instant::now()` after each `tick().await`; simulate one 600 ms stall with `tokio::time::advance(Duration::from_millis(600))`; then tick 8 more times. Assert today's `Burst` behaviour: at least 4 of the ticks after the stall return without the clock advancing (equal instants), and the schedule then resumes at `TICK_PERIOD` spacing. The doc comment opens `/// Pins current behaviour (NM-A24): tokio's default Burst; NM-A25 flips it.`
2. Record whether each tick consumer integrates a fixed `TICK_PERIOD` step or the measured elapsed time. Read the tick body called from `message_loop.rs` and cite file:line for movement, NPC AI and cooldowns. One table in the worknote: consumer, file:line, `fixed step` or `elapsed`, evidence class. This decides NM-A25's option.
3. Colo read (read-only). The orchestrator has `ops` run one read-only colo check with the query below over ssh `<colo-ssh-alias>` (the telemetry-triage skill, § ClickHouse over ssh) and write its output to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a24\.claude\reports\npc-combat-master\NM-A24-colo.txt` before or during this packet. Copy the numbers into the worknote: per day, the slow-WARN row count, p50, p99 and max of `elapsed_ms` and `late_ms`, and the max of the window rows' `max_elapsed_ms` and `max_late_ms`. Write no address, credential or account name. If the file is absent, record `Test blocked: colo read not supplied` and decide the gate on steps 1 and 2 only.

   ```sql
   SELECT toDate(toDateTime(intDiv(timestamp, 1000000000))) AS day,
          countIf(body LIKE '%cell tick was slow%') AS slow_rows,
          quantileIf(0.5)(attributes_number['elapsed_ms'], body LIKE '%cell tick was slow%') AS slow_elapsed_p50,
          quantileIf(0.99)(attributes_number['elapsed_ms'], body LIKE '%cell tick was slow%') AS slow_elapsed_p99,
          maxIf(attributes_number['elapsed_ms'], body LIKE '%cell tick was slow%') AS slow_elapsed_max,
          maxIf(attributes_number['late_ms'], body LIKE '%cell tick was slow%') AS slow_late_max,
          maxIf(attributes_number['max_elapsed_ms'], body LIKE '%cell tick window%') AS window_elapsed_max,
          maxIf(attributes_number['max_late_ms'], body LIKE '%cell tick window%') AS window_late_max
   FROM signoz_logs.distributed_logs_v2
   WHERE timestamp >= toUnixTimestamp(now() - INTERVAL 14 DAY) * 1000000000
     AND (body LIKE '%cell tick was slow%' OR body LIKE '%cell tick window%')
   GROUP BY day ORDER BY day
   ```

   If the numeric columns come back 0 or empty, the fields are strings: `ops` reruns with `toFloat64OrNull(attributes_string['<field>'])`. The slow WARN is throttled to one row per window (`tick_timing.rs` header), so `slow_rows` counts windows with a slow tick, not slow ticks.
4. Host: the colo is the host of the PR #2100 UAT (D-NM21, which answers D-NY17). State it in the worknote.
5. Gate for NM-A25, stated in the worknote as `A25 gate: open` or `A25 gate: closed` with the reason. **Open** if any slow tick or window row exceeds 2x `TICK_PERIOD` (200 ms elapsed or late) in the 14 days, or if step 2 finds a fixed-step consumer (a burst then runs that consumer several times in under 1 ms). **Closed** otherwise.

**Test.** The step-1 test passes today and asserts the burst. NM-A25 inverts it; that inversion is its revert proof. The `message_loop.rs` refactor is covered by the existing cell suite.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell`; `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`; `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell tick_burst`; then the whole crate once: `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell`.

**Acceptance.**

- A24-1: the test passes today and asserts the burst.
- A24-2: the worknote has the step-2 table and the step-3 counts (or `Test blocked` with the reason).
- A24-3: the A25 gate is stated as open or closed, with the reason.

### NM-A25 Missed-tick behaviour (conditional)

- `Host: windows`. Agent: packet-coder. Wave: A6. Status: Done (#2187). Depends: NM-A24 merged (#2159) with `A25 gate: open` (met, per the #2159 commit message; code reading only, the colo read was not run). A closed gate closes this packet with no change (Done, no PR content).
- Branch `npc-combat-master/a25-missed-tick`, worktree `nm-a25` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a25-missed-tick nm-a25`), integration branch `npc-combat-master/a6-integration`. `<wt>` = `nm-a25`, `<int>` = `a6-integration`, `<ID>` = `NM-A25`.
- Commit subject: `fix(cell): do not burst missed ticks after a slow tick (NM-A25)`.
- Test type: unit, plus a revert proof. Docs row: the cell tick section of `docs/architecture/` if one exists (`git grep -n -i "TICK_PERIOD\|tick loop" -- docs/architecture`), otherwise `worknotes/nm-a24-tick.md` (append a § NM-A25 paragraph).
- Rules: Rules block R.

**Change, decided here.** Option (a) applies when A24's step-2 table shows every consumer integrating measured elapsed time:

- In `tick_interval()` in `crates/cell/src/cell/service/tick_timing.rs`, build the interval, call `interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Delay);` and return it. Nothing else changes in runtime code.

Option (b) applies when any consumer uses a fixed step: the same line, and the one tick after a stall must carry the elapsed time, capped at 4x `TICK_PERIOD`, through that consumer's existing step input. Its files are not known before A24, so option (b) goes back to the architect first (spec at gate, dispatch rule 11); do not start it from this section.

Do not change `TICK_PERIOD`. Do not add a second timer.

**Test.** In `crates/cell/src/cell/service/tests/tick_burst.rs`, rename A24's test to `a_slow_tick_is_not_followed_by_a_burst` and flip its assertion: after the 600 ms stall, every following tick comes at least `TICK_PERIOD` after the previous one. Revert proof: remove the `set_missed_tick_behavior` line locally, run the test, see it fail, restore; record the failing assertion text in the commit body.

**Lane, in order.** As NM-A24, with the filter `tick_burst`, then the whole `-p cimmeria-cell` suite.

**Acceptance.**

- A25-1: the test passes and the revert proof is recorded.
- A25-2: the full cell suite is green through the lane.

### NM-A26a Client sequence replay, cancellation and drop thresholds (RE)

- `Host: windows`. Agent: game-archaeology-specialist (the agent that ran NM-A07; re-lookup skill; Ghidra MCP or headless Ghidra, offline). Wave: A6. Status: Ready. Depends: none.
- Branch `npc-combat-master/a26a-sequence-lifecycle`, worktree `nm-a26a` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a26a-sequence-lifecycle nm-a26a`), integration branch `npc-combat-master/a6-integration`. `<wt>` = `nm-a26a`, `<int>` = `a6-integration`, `<ID>` = `NM-A26a`.
- Commit subject: `docs(npc): client sequence replay, cancel and drop rules (NM-A26a)`.
- Test type: docs-only (RE). Docs row: Analysis, new `re/client-sequence-lifecycle.md`.
- Rules: Rules block D, plus: Ghidra read-only; never patch the client; no client bytes in the repo.

**Goal.** NM-A07 (`re/client-combat-timing.md`) left Q1 and Q5 UNRESOLVED, and the handoff § 4 item "duplicate, delayed or dropped presentation events" has no owner. The client drops a sequence when its Source has no pawn (FUN_00d06f30) and culls by view distance (FUN_00d06dd0); both are candidate causes of "damage without animation".

**Files.** New `docs/analysis/npc-combat-master/re/client-sequence-lifecycle.md` (under 500 lines).

**Questions.** Cite each answer to an address; mark it UNRESOLVED when it cannot be answered, with the next step.

1. Q1: does the one-shot priority gate at 0x00dcc570 replay a refused one-shot from the +0x128 queue, or drop it?
2. Q5: does a new sequence on the same Source cancel, queue behind, or layer over the running one?
3. The no-pawn drop (FUN_00d06f30): is the event lost, or kept until the pawn exists?
4. The view-distance cull (FUN_00d06dd0): the threshold value and where it comes from (an ini key or a constant).

**Server consequence.** For each answer, one line: "server must ..." or "nothing". Read `re/client-combat-timing.md` first and do not repeat its reads.

**Acceptance.** A26a-1: four answered rows, each with an address, a C2 evidence class and a consequence line.

### NM-A26b CombatQueue drain, mid-sequence facing and the unread NPC scripts (RE)

- `Host: windows`. Agent: game-archaeology-specialist (as NM-A26a). Wave: A6. Status: Ready. Depends: none.
- Branch `npc-combat-master/a26b-combat-timing-2`, worktree `nm-a26b` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a26b-combat-timing-2 nm-a26b`), integration branch `npc-combat-master/a6-integration`. `<wt>` = `nm-a26b`, `<int>` = `a6-integration`, `<ID>` = `NM-A26b`.
- Commit subject: `docs(npc): combat queue drain, facing and NPC script timing (NM-A26b)`.
- Test type: docs-only (RE). Docs row: Analysis, new `re/client-combat-timing-2.md`.
- Rules: as NM-A26a.

**Goal.** NM-A07 read only the Sing, Burst and Melee scripts and left Q4, Q6 and U1 (the SpeedSound value, Q3) open. NM-D18 needs U1. "Damage numbers ahead of or behind the animation" points at the CombatQueue drain.

**Files.** New `docs/analysis/npc-combat-master/re/client-combat-timing-2.md` (under 500 lines).

**Questions.**

1. Q4: the CombatQueue to Event_UI_UnitCombat drain cadence and the `playerOnlySCT` gate.
2. Q6: does a facing update during a running sequence rotate the pawn at once, blend, or wait?
3. For every NPC attack Kismet script NM-A07 did not read: the AnimNotify use, `Delay`, `ImpactTime` and `SpeedSoundDelay`. The script list is the sequences the roster event sets name (`registry/bindings-*.md`), minus Sing, Burst and Melee. Read the packages offline from the QA tree; the Editor-download tree counts as original evidence (BD-L2, owner 2026-12-01; state the tree per use). If the list passes 15 scripts, read the 15 the most roster rows use and list the rest as `not-searched-exhaustively`.
4. U1: the SpeedSound value: an ini key, a default, or a per-sound value.

**Acceptance.**

- A26b-1: each item answered or UNRESOLVED, with an address or package path.
- A26b-2: U1 is closed, or carries its next step.

### NM-A27 Exactly one Source sequence per witness per launch

- `Host: windows`. Agent: packet-coder. Wave: A6. Status: BlockedDependency. Depends: the wave A4 PR merged (NM-A15, A16, A17 on main) and `a6-integration` fast-forwarded to it.
- Branch `npc-combat-master/a27-one-sequence`, worktree `nm-a27` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a27-one-sequence nm-a27`), integration branch `npc-combat-master/a6-integration`. `<wt>` = `nm-a27`, `<int>` = `a6-integration`, `<ID>` = `NM-A27`.
- Commit subject: `test(cell): one source sequence per witness per NPC launch (NM-A27)`.
- Test type: cell unit test on the existing `tests/npc_ai` harness. Docs row: none (test only).
- Rules: Rules block R.

**Goal.** No server guard asserts that each witness gets exactly one Source `onSequence` per NPC launch, ordered after its entity enter. Duplicated or early sequences are a handoff § 4 candidate cause of "animation without damage" and doubled sounds.

**Files.** New `crates/cell/src/cell/service/tests/npc_ai/presentation_once.rs` (under 300 lines) and its `mod presentation_once;` line in `crates/cell/src/cell/service/tests/npc_ai/mod.rs`. Model the setup on `crates/cell/src/cell/service/tests/npc_ai/attack_sequence.rs` (`an_npc_fight_tick_sends_each_witness_the_ability_end_sequence`, `ON_SEQUENCE`); do not edit it.

**Test cases.**

1. An NPC ranged launch with two witnesses: each witness gets exactly one Source `onSequence` and one target-hit sequence per launch, and the facing update comes before the onSequence (D-NM4 order).
2. A witness that enters AoI during the cast: its entity enter is sent before any sequence for that NPC.
3. The NPC dies mid-cast: no hit sequence after the death (NM-A17's in-flight drop).

**If a case is red:** do not fix code. Keep the case, mark it `#[ignore = "NM-A27 red: <case>; ruling owed"]`, and return `failed` naming the case. The fix becomes an architect re-spec ruling.

**Lane, in order.** fmt, clippy on `-p cimmeria-cell`; `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell presentation_once`.

**Acceptance.** A27-1: three cases green, or a `failed` report naming each red case.

## Amended by the NM-A27 ruling

NM-A27 (#2181) merged test-only. Its case 3 (the NPC dies mid-cast, nothing lands after) was red for an NPC projectile whose caster died in flight, so under the red-case rule above the fix became a ruling (D-NM46) and a new packet, NM-A31. The A6 merge order is now A26a, A26b, A24, A27, A31, then A25 (conditional on A24, now merged; its gate state is read from the A24 evidence).

### NM-A31 Drop an NPC projectile whose caster died in flight

- `Host: windows`. Agent: packet-coder. Wave: A6. Status: Done (#2183, merged; not tried in the game or the lab). Depends: NM-A27 (#2181) merged, so the BlockedDependency on A27 is cleared.
- Ruling (D-NM46): a projectile in flight whose NPC caster died is dropped with reason `caster_dead`, the same as a despawned caster. Accepted edge: an NPC respawning under the same entity id before the bolt lands.
- As merged: the in-flight drop path treats a dead caster like a missing one; three tests pin it: a4_checks::a_hit_in_flight_when_the_caster_dies_is_dropped, projectile_travel::hit_is_dropped_when_the_caster_died_in_flight, and the un-ignored NM-A27 case presentation_once::a_caster_dying_mid_flight_sends_no_hit_sequence. Server-only; no client patch, no seed change.
- Companions: [NM-A27](#nm-a27-exactly-one-source-sequence-per-witness-per-launch), [README § Decisions](README.md#decisions) (D-NM46).

## Contract C15 amendment (asset trees)

This amends the r3c C15 amendment, which assumed only the QA build was available. Three original-era trees are on the host, listed with their roots and roles in `re/asset-trees.md` (NM-C15a): the QA build, the launcher install, and the Editor-download tree (the community 64-bit editor distribution; owner 2026-12-01, BD-L2: counts as original evidence, source stated per use). Every C15 search names each tree it read. `absent-verified` means absent in every tree `re/asset-trees.md` lists, and in every route C09b or C13c tried. A row that searched only the QA tree is `not-searched-exhaustively` until NM-C15a gives its editor-tree column.

## Amendments to existing packets

Each item is part of that packet's spec. A brief cites the packet's own section and this row; where they differ, this row wins. Rows for the same packet in r3b and r3c still apply.

| Packet | Amendment |
|---|---|
| NM-V01 | Three more rows, read from the NM-A01 correlated trace of the runs that rows 1-11 already make (no new lab steps): V01-12 (M3, turn vs attack), V01-13 (M6, cast to hit), V01-14 (M7, arrival to presentation). Each row is a number plus its pass/fail band from `docs/analysis/npc-combat-v1-2/worknotes/sync-hiccup-packets-2026-11-29.md` § 4 (Measurement plan). M1, M2, M8 and M9 stay with NM-G03. |
| NM-E13 | Depends also on NM-C09b merged. Scope adds: M4 (bind the `melee_gen` punch), M5 (the interrupt string fix for 4 and 77), M6 and M9 (bind the present banks), the human half of M2, and every C09b row with outcome `recover` or `rebind` (BD-L4 YES, owner 2026-12-01: a `rebind` row is labelled RECONSTRUCTED and listed in the "Donor uses for review" table). E13-2 becomes: "a missing resource gets no row; the defect row cites the C09b route trail; Known limitation only when C09b's outcome is Known limitation." Seed fixes that NM-C13c routes (animation donors, hit keys) go to a follow-up packet NM-E13b, which the architect specs at the E13 gate from C13c; it is not sized or counted here. |
| NM-D18 | Owns U1 (the SpeedSound value) explicitly. Depends also on NM-A26b merged (the U1 answer). No other change. |
| NM-G07 | Entry rule for `limitations.md`: every row carries (1) a C15 status per asset tree listed in `re/asset-trees.md`; (2) the C09b or C13c route trail, each route tried with the reason it was rejected; (3) the D-NM27 condition that applies. A row without all three stays open. `limitations.md` also lists each BD-L4 donor use (RECONSTRUCTED) for review, and the row-26 owner check of [worknotes/known-limitation-audit.md](worknotes/known-limitation-audit.md). |
| client-patch-requirements § 3 | The same three-part entry rule applies to every CP-L row. CP-L1 and CP-L2 change from "no patch proposed" to "pending NM-C09b" (written in [client-patch-requirements.md § 3](client-patch-requirements.md#3-known-limitations-no-patch-proposed)). |
| NM-E07 | Takes known-limitation audit row 20 (Straegis pet abilities deal no damage: a gameplay defect, not presentation) and checks the owner of row 26 at its gate. No other change; it does not wait on NM-E20. |
