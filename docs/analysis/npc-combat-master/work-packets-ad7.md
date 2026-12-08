# NPC combat master: work packets, addendum 7

> Type: reference (work packets). Audience: orchestrator, ops, packet-coder, domain agents, packet-reviewer. Last updated 2026-12-07 at `ecb15108a` (release v2026-12-07.1). Source: Lomiada's final consolidated addendum 7 (2026-12-07), read as data. Companions: [addendum-7-disposition.md](addendum-7-disposition.md) (every section and every December 7 finding mapped), [addendum-7-gate.md](addendum-7-gate.md) (owner batch and the § 30 gate checklist), [work-packets-ad6b.md](work-packets-ad6b.md) (wave A6-6; the file lands with PR #2297), [README.md](README.md) (ledger).

Nothing here authorizes a lab run, a lease, a client patch signature, a publication, a release or a deployment. The addendum grants none of these. C17 stays at 0 of 239 cells in every stage; no packet below fills a cell (D-NM86). PR #2297 (merged, with #2314) carries the 322-row tally, which is merged ledger data; it is still ledger bookkeeping, not gameplay completion, and no packet here counts it as a C17 cell.

Packet ids: the `NM-U` series (December 7 UAT response) is new; `NM-L07*` are ledger packets; `NM-O06l` extends the ownership series; lab packets continue at `NM-V16`. New decisions start at D-NM89 (list in [addendum-7-gate.md](addendum-7-gate.md#owner-decision-batch)).

## 1. Waves, PR mode, merge order

| Wave | Packets | Gate | PR mode | Merge order |
|---|---|---|---|---|
| A7-0 Ledger intake | NM-L07a, L07b, L07c | #2297 and #2314 merged (met 2026-12-07) | **one PR** from integration branch `npc-combat-master/a7-ledger` (worktree `nm-a7-ledger`), serial on it | L07a, then L07b, then L07c |
| A7-A1 Release-critical investigations, first half | NM-U00, U01, U02, U04, U05, U06 | **Ready now** (no dependency on #2297: each writes only its own new worknote and, for U02, one test file) | one PR per packet | any order; U02 after U01 only if both are ready at once (U02's report cites U01's hypothesis ids) |
| A7-A2 Release-critical investigations, second half | NM-U07, U09, U10, U14, U16, U18 | **Ready now**; may run in parallel with A7-A1 if workers are free | one PR per packet | U14 before U16 (both add one `mod` line to `corrective/mod.rs`; ops rebases the second); otherwise any order |
| A7-A3 Release-critical fixes (gated) | NM-U03, U08, U11, U12, U13, U15, U17, U19, U20, U22 | each at its gate (§ 4) | **each ships alone** | per gate; U03 before U17 (both touch `npc_ai`, U17 only after U03 is on main) |
| A7-A4 Wave A client check | NM-V16 (LabRequired), then NM-L07d (checkpoint) | the A7-A3 fixes it grades are merged; **the owner's fresh yes for that run (OD-9), then a lease** | one docs PR for the results file; L07d its own PR | V16, then L07d |
| A6-6 Cleanup (from [work-packets-ad6b.md](work-packets-ad6b.md)) | NM-O06j, O06i, S04c, S04d, B16c; O06k after O06j | Ready (unchanged) | as ad6b says | **Ranked below A7-A1 and A7-A2.** Dispatch them only on worker slots that A7-A1/A7-A2 leave idle; never ahead of a Wave A packet. Order inside: O06j, O06i, S04c, S04d, B16c last. NM-S04e stays BlockedDecision (architect ruling owed); its ruling input is NM-U32 (wave B) |
| B, C, D, E, F | § 5 | per row | per row | per row |

Each wave with more than one packet gets one packet-reviewer at its boundary (campaign-packet § 4). A7-0 is reviewed as one PR.

Worktrees: for packet `<id>`, ops runs `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a7-<id> nm-<id>` (`<id>` lowercase without `NM-`, so `nm-u01`). The exception is A7-0, which uses `nm-a7-ledger`.

## 2. Rules block R (copy above every packet brief; packet-coder skips CLAUDE.md)

- **R1 Host and shell.** `Host: windows`. PowerShell 7 only, never Bash. Begin every command with `Set-Location <worktree>;`. Absolute paths everywhere; `[IO.File]` with a relative path hits the main checkout.
- **R2 Build lane.** Never run `cargo` directly (a hook refuses it). Compiles: `pwsh tools/build-lane/lane.ps1 cargo <args>`. Live-DB tests: `pwsh tools/build-lane/live-db-test.ps1 <filter>` (reloads `sgw_<worktree>` from the seeds). Run every lane call in the foreground and read its output; do not rerun just to read it.
- **R3 Lane order (code packets).** 1 `lane.ps1 cargo fmt -p <crate>`; 2 `lane.ps1 cargo clippy -p <crate> --all-targets -- -D warnings`; 3 `lane.ps1 cargo nextest run -p <crate> <filter>`; 4 the live-DB set the packet names; 5 `lane.ps1 cargo nextest run -p cimmeria-test-support sentinel_lint` and `lane.ps1 cargo nextest run -p cimmeria-server target_scan`. At most 5 fix rounds per check, then stop and report `failed`. Docs-only packets run no lane.
- **R4 Tests.** Unit tests in a sibling `tests.rs` or `<name>_tests.rs`. Live-DB tests are named `live_db_*` and start `let pool = require_db_or_skip!();`. Every test's doc comment says what reverting the change does to it. **Revert proof:** edit the runtime change out by hand (never `git stash`), run, copy the failing name and assertion into the report, restore, rerun green. **Investigation tests** say `TEST ONLY / investigation` in the module doc, print their rows with `eprintln!` and assert only harness facts (the run completed, the NPC spawned, at least one launch happened), never the defect under study and never today's broken behaviour as correct.
- **R5 File caps.** Soft cap 500 lines, hard cap 700; new files at most 400. Split along a natural seam.
- **R6 Seeds only.** Rows go in `db/resources/<Area>/Seed/`; no `db/scripts/*.sql` migration, no one-off UPDATE. Waves A7-A1 and A7-A2 change **no** seed and **no** runtime code.
- **R7 Docs.** Files under `docs/` are CRLF: write with `[IO.File]::WriteAllText('<abs>', ($text -replace "`r?`n", "`r`n"), [Text.UTF8Encoding]::new($false))` or Edit a file that is already CRLF. Never hand-edit a `<!-- gen:NAME -->` block. `docs/gameplay/npc-ai.md` changes net 0. No client bytes, images, audio or workbook content in git. No IPs, credentials, account or character names; use entity, spawn and template ids.
- **R8 Labels.** Every stated rule or cause carries one: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED, TEST ONLY / NOT TESTED LIVE, ARCHITECT RULING (id), OWNER DECISION (id, date), RECOMMENDED, PROPOSAL. A December 7 observation is quoted as player-reported evidence; a candidate cause is never written as the cause. "Server send" is never written as "client played".
- **R9 Git.** Edit only the files the packet names. Commit locally with the packet's subject and the attribution lines your brief gives. No push, no `git stash`, no `git worktree prune`, no rebase.
- **R10 Report and return.** Report: `<worktree>\.claude\reports\npc-combat-master\<packet>-<role>.md` with files changed (net lines), every lane call and result, the revert proof (code packets), open questions. Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`. A stop condition returns `blocked` with the reason.
- **R11 Lab.** No packet in this file except the `NM-V*` rows touches the lab, a lease, a client or the colo. NM-U00 reads colo logs read-only and nothing else.
- **R12 Settled decisions.** Do not reopen D-NM58, D-NM59, D-NM60, D-NM63 or OD-8. Do not change ScavDog speed 0.8125, reach 4.07 or leash 50 + 5 (D-NM73). Do not raise `NPC_TURN_RATE_UNITS_PER_SEC` (D-NM90). Do not restore Beacon Pulse (D-NM62 (c)). D-NM89, D-NM91 and D-NM95 are OWNER DECISIONS (2026-12-08); do not reopen them.

## 3. Contract C-A7 (what the investigation packets hand to the fix packets)

Every A7-A1/A7-A2 worknote ends with this section, so the architect can re-spec the gated fix without rereading the evidence:

```
## Hand-off
| Finding id | Observation (quoted, § 4 row id) | Candidate cause | Label | Evidence (file:line, commit, test row) | Fix route: seed / server code / client patch / owner decision / none | Proposed packet |
```

Finding ids are `<packet>-F<n>` (e.g. `U01-F2`). A fix route of "client patch" names the package and the existing K packet, if any. A fix route of "owner decision" names the D-NM id.

## 4. Wave A packets

### 4.0 NM-U00 December 7 session evidence pull (read-only logs)

- **Host:** windows. **Agent:** `general-purpose` with the `telemetry-triage` skill (SigNoz MCP is down; use ClickHouse over ssh per that skill). **Status:** Done (#2310, merged 2026-12-07; TEST ONLY / NOT TESTED LIVE). **Worktree:** `nm-u00`. **Output:** `docs/analysis/npc-combat-master/worknotes/nm-u00-dec7-session.md` (new, at most 250 lines). **Commit:** `docs(npc): December 7 UAT session evidence pull (NM-U00)`.
- **Goal:** the server-side facts behind the December 7 player reports, so no packet guesses them.
- **Steps:** (1) the deployed build: release tag, image digest or binary hash, server start time, DB rebuild time, the client patch manifest the launcher served (addendum § 2 "must still be corroborated where available"; write "not available" for any item the logs do not hold). (2) The play window: first and last log row of the tester's session (by entity id, never a name). (3) For each NPC family of addendum § 4, the template ids and spawn ids the tester fought (this settles § 4.15: template 211, 1397 or another; and which Titan spawn, 14320 or the lineup 14030). (4) The rows behind "56 Health" (§ 4.2): every combat-log or damage row for template 76 against the tester in that window. (5) Per Jaffa template (34, 1380, 1381): count of 584 and 710 launches and the distance at launch, if the logs carry it. (6) The Ashrak's leash rows (`leash_begin`, return, re-engage) with positions.
- **Rules:** R1, R7, R8, R9, R10, R11. Read only. No IPs, hostnames, account or character names in the file.
- **Stop:** logs for 2026-12-07 are not retained → write what exists, mark the rest UNRESOLVED, return `done`.

### 4.1 NM-U01 Jaffa staff melee: static release comparison

- **Host:** windows. **Agent:** `rust-gameserver-dev` (docs only, no code). **Status:** Done (#2303, merged 2026-12-07; TEST ONLY / NOT TESTED LIVE). **Worktree:** `nm-u01`. **Output:** `worknotes/nm-u01-jaffa-melee.md` (new, at most 350 lines). **Commit:** `docs(npc): Jaffa staff melee release comparison (NM-U01)`.
- **Goal:** addendum § 4.3 and § 7.2: why "previously visible staff melee attacks are no longer reliably present" between v2026-12-01.2 (`7200913f7`) and v2026-12-07.1 (`ecb15108a`), by static diff only. Release-critical.
- **Read first:** `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/jaffa_melee_casts.rs` (NY-53c: at 2 m the AI launches 584 while 710 cools, "class (a)", allowed by D-NC4 and D-NY3); `docs/analysis/npc-combat-reference/README.md` row D-NC4; `crates/cell-combat/src/cell/service/npc_ai/ability_select.rs` (`choose_npc_ability_within_reach`, line 164); `cast_schedule.rs` (`NPC_CAST_FLOOR` 500 ms, earliest-cooldown wake, #2135); `combat_stance.rs`; `aggro_presentation.rs`.
- **Steps:**
  1. `git log --format='%h %ad %s' --date=short 7200913f7..ecb15108a -- crates/cell-combat/src/cell/service/npc_ai/ crates/cell-combat/src/cell/abilities/use_ability/ crates/cell-world/src/cell/space_manager/npc_combat_timing.rs db/resources/Entities/Seed/ db/resources/Abilities/Seed/abilities.sql db/resources/Events/Seed/` and list the commits that can touch a Jaffa cast.
  2. `git diff 7200913f7 ecb15108a --` the three seeds `npc_ability_presentation.sql`, `npc_melee_reach.sql`, `npc_aggro_presentation.sql`, and the rows for templates 34, 1380, 1381 in `entity_templates.sql`, abilities 584 and 710 in `abilities.sql`, event sets 3, 300 and 1644 with their sequences (3154 and 710's).
  3. For each template 34, 1380, 1381, fill the § 7.2 chain at both commits: ability set, 584, 710, presentation override, weapon component slot, weapon category and stance, animation node (from the sequence name), Kismet sequence, cooldown and availability, hit and damage path. Unknown cells say UNRESOLVED.
  4. Write one row per hypothesis, each with evidence and label, and the question NM-U02's harness answers:
     - **H1 cadence (#2135):** with cooldowns 710 = 2 s and 584 = 3 s, the earliest-cooldown wake (floor 500 ms) now wakes the AI while 710 cools, and D-NC4 falls through to 584 inside reach. Write the predicted 20 s launch timeline at 2 m under both commits (old: 2 s AI pass). STRONGLY INFERRED until U02 measures it.
     - **H2 584 presentation (NM-D10, #2190):** 584 now sends set 1644 / sequence 3154 (staff ranged one-shot) for 34, 1380, 1381. Whether a 584 send cancels a playing 710 swing on the client is UNRESOLVED (client side; name it for V16).
     - **H3 reach (#2266):** 34 has reach 3.23 m; 1380 and 1381 have no `npc_melee_reach` row (3.0 m default). Does the chase stop inside each reach?
     - **H4 separation (#2269):** can the separation step move a Jaffa out of melee reach between swings?
     - **H5 aggro cue (#2262, #2267):** does the xSignalRally cue (set 792, event 1001, sequence 1845) on these templates fire near the first 710?
     - **H6 facing and turn holds (#2246, #2253):** does a facing hold delay 710 into a window where it cools?
  5. Close with the C-A7 hand-off table.
- **Rules:** R1, R7, R8, R9, R10, R12. No code, no seed, no lane.
- **Stop:** more than 40 commits in step 1 touch these paths → list them, analyse H1 to H3 only, return `done` with "H4 to H6 not analysed".

### 4.2 NM-U02 Jaffa melee mix harness (TEST ONLY / investigation)

- **Host:** windows. **Agent:** `packet-coder`. **Status:** Done (#2308, merged 2026-12-07; TEST ONLY / NOT TESTED LIVE). **Worktree:** `nm-u02`. **Commit:** `test(npc): Jaffa melee and ranged launch mix at 2 m (NM-U02)`.
- **Goal:** measure, per Jaffa template, what the server launches and sends at melee range today, as the rows that NM-U03 later turns into a regression guard.
- **File:** `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/jaffa_melee_casts.rs` only (251 lines now; budget +130, stays under 400).
- **Change:**
  1. Give `run` a `template: i32` parameter in place of the hard-coded `1380` at the `spawn(...)` call; the three existing tests pass `1380`. Nothing else in `run` changes.
  2. Add a `Row::Send` consumer that also counts sequence 1845 (aggro cue) sends: a helper `fn count_sequence(rows: &[Row], sequence: i32) -> usize` in the outer module, with a unit test on hand-made rows.
  3. Add `#[tokio::test] async fn live_db_jaffa_melee_mix_at_2m_per_template()` in `mod live_db`: for each template in `[34, 1380, 1381]`, `run(&pool, template, 2.0, 30, false)`, then `eprintln!` one line per template: `NM-U02 template=<t> launches_710=<n> launches_584=<n> first=<id> seq1845=<n> seq3154=<n> max_dist=<m>` and the full launch list. Assert harness facts only: each template launched at least once, and every launch was at most 4.0 m away. Doc comment: `TEST ONLY / investigation (NM-U02); asserts no ratio; NM-U03 turns the rows into a guard after D-NM89.`
- **Lane:** R3 with `-p cimmeria-cell`, filter `jaffa_melee`; live-DB: `pwsh tools/build-lane/live-db-test.ps1 jaffa_melee`. Copy the three `NM-U02` lines into the report verbatim.
- **Revert proof:** none (no runtime change); say so.
- **Rules:** R1 to R5, R8 to R10, R12.
- **Stop:** `run` cannot take the template without touching another file → `blocked`.

### 4.3 NM-U04 ScavDog server presentation trace (bite, hit, combat log, "56 Health")

- **Host:** windows. **Agent:** `rust-gameserver-dev` (docs only). **Status:** Done (#2304, merged 2026-12-07; TEST ONLY / NOT TESTED LIVE). **Worktree:** `nm-u04`. **Output:** `worknotes/nm-u04-scavdog-server.md` (new, at most 300 lines). **Commit:** `docs(npc): ScavDog server presentation trace (NM-U04)`.
- **Goal:** addendum § 4.2 server half. (a) Correlate the reported bite with ability 1433, event set 1624, sequence 3134: what the server sends per bite, in what order, with which source and target; do not claim the V00 route passed. (b) Hit reaction: what the server sends to the ScavDog's observers when the player hits it, against `docs/analysis/npc-combat-master/re/hit-sequence-names.md` and `re/death-presentation.md`; why no sHit could play (server send missing, or client route). (c) Combat-log name: how the client gets an NPC's name for combat-log lines, and what template 76 supplies (`name_id`, `name`). (d) "56 Health": which message form prints an amount followed by "Health"; set it against NM-U00's rows if merged, else mark UNRESOLVED. (e) Which ability the player called "Melee Mob Strike": its id, its record, and its RECONSTRUCTED status (D49 found 983 and 984 unlinked).
- **Read first:** `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/scavdog.rs`, `hit_reaction.rs`, `log_names_investigation.rs`, `names.rs`, `presentation_binding.rs`; `re/scavdog-abilities-stats.md`, `re/scavdog-kd-mob-payloads.md`, `npc/scavdog-76.md`.
- **Rules:** R1, R7 to R10, R12. **Stop:** the trace needs a live run → write the question for NM-V16 and return `done`.

### 4.4 NM-U05 ScavDog drool regression and creature sound binding (client assets)

- **Host:** windows. **Agent:** `game-archaeology-specialist`. **Status:** Done (#2306, merged 2026-12-07; TEST ONLY / NOT TESTED LIVE). **Worktree:** `nm-u05`. **Output:** `worknotes/nm-u05-scavdog-drool-sound.md` (new, at most 300 lines). **Commit:** `docs(npc): ScavDog drool and sound binding (NM-U05)`.
- **Goal:** addendum § 4.2 "previously visible saliva/drool is no longer visible" and § 14.1/14.2. NM-D49 found `VFX-Idle1Drool` and `VFX-Idle2Drool` particle systems that nothing binds ("available but not activated") and a `drool` byte hit in `Lucia-00010004.umap`. Establish: (1) what could have shown drool before v2026-12-07.1 (a map actor, an idle node, a stance), and whether any change in `7200913f7..ecb15108a` touching template 76 (set 1600 to 1624, `move_speed` 0.8125, idle or stance rows) can hide it; (2) the compressed maps named by D49, decompressed with the repo's existing tools (tools catalog first), searched for the drool emitters' owner; (3) a drool trigger PROPOSAL with provenance (server route if one exists; else the smallest client correction, named for OD-5); (4) the `mob_scav` hit and death sounds (KD_MOB, D-NM88): which sound cue each needs and which route can fire it.
- **Rules:** R1, R7 to R10. No client bytes in git. **Stop:** decompression tooling missing → record the exact search scope (addendum § 14.2 "report the exact search scope"), return `done`.

### 4.5 NM-U06 Titan motionless: lifecycle trace

- **Host:** windows. **Agent:** `rust-gameserver-dev`. **Status:** Done (#2307, merged 2026-12-07; TEST ONLY / NOT TESTED LIVE). **Worktree:** `nm-u06`. **Output:** `worknotes/nm-u06-titan-lifecycle.md` (new, at most 300 lines) and, if needed, one TEST ONLY harness `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/titan_lifecycle_investigation.rs` (new, at most 250 lines) plus its `mod` line in `creatures/mod.rs`. **Commit:** `test(npc): Titan lifecycle investigation (NM-U06)`.
- **Goal:** addendum § 4.12: "The Titan remained completely motionless during the observed test." Determine whether it is AI inactivity, range or LOS gating, data, animation presentation, client package loading, or a mix. **Do not assume patch 020 caused it.**
- **Steps:** (1) Which Titan: spawn 14320 (`DebugArea_NT_Titan`, (540, 16.62, -710), respawn 30) or the stationary lineup spawn 14030 (lineup 1570) — NM-U00 settles it if merged; else trace both. (2) Static: template 79's `move_speed` (NULL, default), aggro radius, ability set and 3501 / set 1615 / sequence 3125, the phase hold (`titan/phase.rs`), rooted handling (#2141, #2188), facing gate, the reach 7.2 m (3.0 + 4.2) against the client collision 9.25 m (§ 17). (3) If static reading cannot settle AI activity: the harness spawns 79 in `fight_space` with the player at 8, 20 and 40 m for 20 s each and prints one row per AI pass: ai state, target, launches, position delta, yaw delta, phase. Assert harness facts only. Reuse `creatures/titan.rs` helpers if they fit.
- **Lane (if the harness is written):** R3 with `-p cimmeria-cell`, filter `titan_lifecycle`; live-DB `pwsh tools/build-lane/live-db-test.ps1 titan_lifecycle`.
- **Rules:** R1 to R5, R7 to R10, R12. **Stop:** a server fix is obvious → do not write it; record it in the hand-off for NM-U22.

### 4.6 NM-U07 Ancient Drone 81 and Straegis Fighter 78: death and animation chain

- **Host:** windows. **Agent:** `game-archaeology-specialist`. **Status:** Done (#2302, merged 2026-12-07; TEST ONLY / NOT TESTED LIVE). **Worktree:** `nm-u07`. **Output:** `worknotes/nm-u07-drone-fighter-death.md` (new, at most 300 lines). **Commit:** `docs(npc): Drone 81 and Fighter 78 death chain (NM-U07)`.
- **Goal:** addendum § 4.1 and § 4.6: Drone "remains standing after death", "no visible animations observed"; Fighter "continues idling after death", "a possible melee attack animation was observed". The #2290 corpse guard is not a fix (§ 4.1).
- **Steps:** per NPC, the death chain at `ecb15108a`: server death send (packet, state flags, event set and sequence: Fighter set 570 / sequence 1104 `KIS-abilities_human.Death` names no clip), what the client tree can play (`re/death-presentation.md`: Drone tree has no Playback or PlaybackChooser and its AnimSet has Death1/Death2, not sDeath1 → NM-K08; `npc/straegis-fighter-78-animation.md`: sDeath1 export 34, 5.333 s). For the Drone: legitimate hover versus broken locomotion (§ 4.1; `re/hover-bodies.md`). For the Fighter: which attack the player most likely saw (set 1632 / sequence 3142 Energy Shock, or another), as a candidate list. For each: is there a **server-only** route to a visible death (a different event set or sequence the tree already plays)? If yes, name the seed rows for NM-U08; if no, name the client patch (K08 for the Drone) and its OD-5 gate.
- **Rules:** R1, R7 to R10, R12.

### 4.7 NM-U09 Ashrak leash and template identity

- **Host:** windows. **Agent:** `rust-gameserver-dev`. **Status:** Done (#2299, merged 2026-12-07; TEST ONLY / NOT TESTED LIVE). **Worktree:** `nm-u09`. **Output:** `worknotes/nm-u09-ashrak-leash.md` (new, at most 300 lines) and, if needed, TEST ONLY `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/ashrak_leash_investigation.rs` (new, at most 250 lines) plus its `mod` line in `roster/mod.rs`. **Commit:** `test(npc): Ashrak leash investigation (NM-U09)`.
- **Goal:** addendum § 4.15 and § 11.2: "Pursues the player to the spawn area without properly disengaging." Settle which template (211 roster pen `DebugArea_NR_Goauld_Ribbon`, 1397 test variant `ashrak_test_variant.rs`, or other; NM-U00 if merged), then for that template: configured leash, any leash override, spawn anchor, the two leash paths in the fighting code (`leash/begin.rs`, the outward-chase decision), target state, return path, re-engage after reset. Measure the pen-to-player-spawn distance in world 1300. Do **not** propose a global leash reduction (§ 11.2).
- **Harness (if needed):** the player kites from the pen toward the Debug Area arrival point; one row per movement tick: distance from spawn, leash trigger, ai state. Harness facts only.
- **Lane:** as NM-U06 with filter `ashrak_leash`. **Rules:** R1 to R5, R7 to R10, R12.

### 4.8 NM-U10 Ashrak appearance and balance proposal

- **Host:** windows. **Agent:** `game-archaeology-specialist`. **Status:** Done (#2301, merged 2026-12-07; TEST ONLY / NOT TESTED LIVE). **Worktree:** `nm-u10`. **Output:** `docs/analysis/npc-combat-master/design/ashrak-reconstruction-proposal.md` (new, at most 250 lines). **Commit:** `docs(npc): Ashrak appearance and balance proposal (NM-U10)`.
- **Goal:** the owner papers for D-NM92 (appearance) and D-NM93 (Health). Addendum § 4.15: "A documented reconstruction using compatible original Ashrak assets is preferable to a permanent underwear placeholder." OD-2 (2026-12-05) chose "research first, keep the look"; this paper asks the owner to revisit it with the research done (NM-D44: `AR_G_Ashrak.upk` is a complete male armour package; no source ties a tier to template 211).
- **Content:** (1) today's components for 211 and 1397 (`BS_GM_*_00` base parts, STRONGLY INFERRED as the underwear look). (2) Two or three candidate component lists from `AR_G_Ashrak`, each checked for skeleton and body-set compatibility, with the sources. (3) The A-pose and "mainly raises the right hand" reports: whether set 4 (584 Staff Auto Attack and 710 Staff Melee AA, staff abilities) on a Ribbon Device body can resolve to nodes the Goa'uld tree lacks (a hypothesis to test in V16, not a diagnosis). (4) Health: template 211 level 43 versus 1397 level 1, the stat source for each, and two balance options labelled RECONSTRUCTED. (5) The recommendation, labelled RECOMMENDED (architect) or PROPOSAL.
- **Rules:** R1, R7 to R10. No seed change.

### 4.9 NM-U14 Bull Jaffa 82 attack presentation trace

- **Host:** windows. **Agent:** `rust-gameserver-dev`. **Status:** Done (#2309, merged 2026-12-07; TEST ONLY / NOT TESTED LIVE). **Worktree:** `nm-u14`. **Output:** `worknotes/nm-u14-bull-jaffa.md` (new, at most 200 lines) and TEST ONLY `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/bull_jaffa_sends.rs` (new, at most 200 lines) plus its `mod` line in `corrective/mod.rs`. **Commit:** `test(npc): Bull Jaffa attack send trace (NM-U14)`.
- **Goal:** addendum § 4.4: "raises its right hand in a gesture resembling a rally or gathering signal when attacking." Decide which of the four classes the server sends support: one-time aggro cue, repeated aggro cue, incorrectly bound attack, unrelated animation replacing the attack. Template 82 has an aggro row (set 792, event 1001 → sequence 1845 xSignalRally) and set 390 (733 Fists). **Do not conclude from the visual description alone** (§ 4.4).
- **Harness:** spawn 82 at 2 m for 20 s, then leash it (move the player past its leash) and re-engage; print every `onSequence` send to the player with its sequence id and the launch it follows. Model on `jaffa_melee_casts.rs::run`. Assert harness facts only.
- **Static:** what sequence 733's event set binds and the clip name; whether a humanoid fist attack exists in the client tree (`re/hit-sequence-names.md`, `npc/jaffa-family.md`).
- **Lane:** R3 `-p cimmeria-cell`, filter `bull_jaffa`; live-DB `pwsh tools/build-lane/live-db-test.ps1 bull_jaffa`. **Rules:** R1 to R5, R7 to R10, R12.

### 4.10 NM-U16 Rotation: row-shape measurement and per-body profile proposal

- **Host:** windows. **Agent:** `rust-gameserver-dev`. **Status:** Done (#2312, merged 2026-12-07; TEST ONLY / NOT TESTED LIVE). **Worktree:** `nm-u16`. **Output:** `worknotes/nm-u16-rotation.md` (new, at most 350 lines) and TEST ONLY `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/turn_rows.rs` (new, at most 250 lines) plus its `mod` line in `corrective/mod.rs` (after NM-U14 merges, or ops rebases). **Commit:** `test(npc): NPC turn row shapes per body (NM-U16)`.
- **Goal:** addendum § 6 and D-NM90: rotation that is both faster and smooth, without raising the global constant. Today: 20000 units/s (about 109.9 deg/s), 0.1 s facing tick (about 11 deg per tick), `PRE_TURN_HOLD_RAD` 35 deg, aim tolerance about 15 deg, 100 ms aim retry; 180 deg in about 1.64 s plus holds.
- **Harness:** for bodies 1380 (humanoid), 76 (ScavDog), 79 (Titan) and 81 (Drone), record the yaw the server sends per tick for (a) a standing 180 deg turn to face the player, (b) a walking leg change of 90 deg, (c) an attack-facing turn while chasing. Print one row per tick: t, sent yaw, delta, position delta, hold flag.
- **Analysis:** feed each row series through the client filter model of `re/remote-yaw-filter.md` (NM-T01: `w = (2*dyaw/dt + w_old)/3`, no clamp, no render delay) and predict time to face and visible steps (ramp start, overshoot end). From `re/movement-rotation-integration.md` (NM-T04: humanoid tree has turn-in-place nodes, the ScavDog tree has none): couple yaw to travel heading in the movement rows. Propose a per-body profile table (turn rate, hold, ramp) with a source or RECONSTRUCTED label per cell, for D-NM91. Compare what navigation yaw and attack yaw each want (§ 6.2).
- **Lane:** R3 `-p cimmeria-cell`, filter `turn_rows`. **Rules:** R1 to R5, R7 to R10, R12.

### 4.11 NM-U18 Wave A execution model: damage against presentation timing

- **Host:** windows. **Agent:** `rust-gameserver-dev` (docs only). **Status:** Done (#2305, merged 2026-12-07; TEST ONLY / NOT TESTED LIVE). **Worktree:** `nm-u18`. **Output:** `worknotes/nm-u18-execution-model.md` (new, at most 300 lines). **Commit:** `docs(npc): execution model for the Wave A attacks (NM-U18)`.
- **Goal:** addendum § 4.3 "attack animation, sound and damage remain unsynchronized" and § 10.1, for the Wave A attacks only: 710, 584 (34, 1380, 1381), 1433 (76), 733 (82), 3501 (79), 221 (78). For each: cast start, warmup, Ability_End send, projectile launch and travel (`projectile_travel.rs`, `npc_projectile_travel.sql`), damage application, hit reaction send, cooldown, in server time from `fire.rs`, `npc_combat_timing.rs`, `cast_schedule.rs`. Where the clip's strike moment is known (existing RE docs only), state the offset; else UNRESOLVED. Read `corrective/sync_by_attack_class.rs` and `sync_cadence.rs` first; cite their rows rather than re-deriving them.
- **Rules:** R1, R7 to R10, R12.

### 4.12 Gated fixes (wave A7-A3; each ships alone; the architect re-specs each at its gate)

| Packet | What it is | Gate | Status | Agent |
|---|---|---|---|---|
| NM-U03 Jaffa staff melee fix | D-NM89 answered (OWNER DECISION 2026-12-08, melee only inside reach): a Jaffa inside its melee reach waits for its melee swing instead of falling through to ranged; the 584 projectile is kept at range. Full spec: [§ 4.14](#414-nm-u03-a-jaffa-in-melee-reach-waits-for-its-melee-swing-d-nm89). | NM-U01 and U02 merged (met); D-NM89 answered (met) | Ready (spec § 4.14; not started) | packet-coder |
| NM-U08 Drone and Fighter visible death (server half) | The seed rows NM-U07 names, if a server-only route exists. Else the Drone stays on NM-K08 and this packet closes "no server route". | NM-U07 merged | Ready at gate (gating packet merged; architect re-specs) | packet-coder |
| NM-U11 Ashrak appearance | Component list change for the template(s) the owner names. | D-NM92 | BlockedDecision | packet-coder |
| NM-U12 Ashrak Health | Stat change per the chosen option. | D-NM93 | BlockedDecision | packet-coder |
| NM-U13 Ashrak leash | Per-template disengage fix per NM-U09's cause; no global leash change. | NM-U09 merged; architect ruling on the fix | Ready at gate (gating packet merged; architect re-specs) | packet-coder |
| NM-U15 Bull Jaffa attack presentation | If the gesture is the aggro cue: the template 82 row is an input to D-NM61 (owner pending), not removed by a worker. If the attack binding is wrong: the seed rows U14 names. | NM-U14 merged; D-NM61 if the aggro route | Ready at gate (gating packet merged; architect re-specs) | packet-coder |
| NM-U16a Chase-turn rows and tick-11 confirmation | TEST ONLY harness `roster/turn_rows_chase.rs` and worknote section (d) of [nm-u16-rotation.md](worknotes/nm-u16-rotation.md) (spec in [nm-u16-ruling.md](worknotes/nm-u16-ruling.md)); gates NM-U17. | NM-U16 merged | Done (#2313, merged 2026-12-07; TEST ONLY / NOT TESTED LIVE) | packet-coder |
| NM-U17 Rotation implementation | Per-body turn profiles and yaw coupled to travel heading in the movement rows (D-NM90); no global constant raise. Values per body from the NM-U16 and U16a turn rows (OWNER DECISION D-NM91, 2026-12-08); a value without a client source is labelled RECONSTRUCTED. Tests pin each body's row shape from NM-U16. | NM-U16 and U16a merged (met); D-NM91 answered (met); NM-U03 on main (open) | BlockedDependency (NM-U03); the architect re-specs it once U03 merges | rust-gameserver-dev |
| NM-U19 ScavDog server fixes (rolling, one cut per U04 finding) | Combat-log name, hit-reaction send, "56 Health" wording, as U04 finds. Bite route preserved. | NM-U04 merged | Ready at gate (gating packet merged; architect re-specs) | packet-coder |
| NM-U20 ScavDog drool trigger | The trigger U05 proposes. A server route ships after D-NM94; a client route also needs OD-5 and, to publish, OD-6. | NM-U05 merged; D-NM94 | BlockedDecision | per route |
| NM-U22 Titan fixes (rolling, one cut per U06 finding) | Server cuts only; client causes go to NM-K02, K03 and the patch 020 investigation. | NM-U06 merged | Ready at gate (gating packet merged; architect re-specs) | per cut |

### 4.13 Wave A client check (A7-A4)

| Packet | Rows | Gate | Status |
|---|---|---|---|
| NM-V16 Wave A client-visible regression run | Per Jaffa template 34, 1380, 1381: ten consecutive eligible attacks at 2 m (staff melee visible, sound, hit) and ten at 15 m (projectile visible); ScavDog bite, hit reaction, drool, combat-log name; Titan activation and movement; Drone and Fighter death pose; Ashrak leash back from the arrival side; Bull Jaffa attack against its aggro cue; NID Guard hit reactions (regression). Each row records the § 25.2 evidence fields. Graded CLIENT PASS or FAIL; a server send is not playback. | The A7-A3 fixes it grades merged; **the owner's fresh yes for this run (OD-9), then a lease**; C19 headers | LabRequired |
| NM-L07d Checkpoint after Wave A | The § 31 field list against main, C17 counts as they stand (0 of 239 unless a contract is met), Wave A regressions resolved or open, readiness against the § 30 gate. | NM-V16 results merged, or the owner defers V16 | BlockedDependency |

### 4.14 NM-U03 A Jaffa in melee reach waits for its melee swing (D-NM89)

- **Host:** windows. **Agent:** packet-coder. **Wave:** A7-A3; ships alone (one PR), and merges before NM-U17. **Worktree:** `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a7-u03 nm-u03` (ops creates it). **Commit subject:** `fix(npc): a Jaffa in melee reach waits for its melee swing (NM-U03, D-NM89)`.
- **Contract (copy into the brief).**
  - OWNER DECISION (D-NM89, 2026-12-08): "melee only inside reach". Inside its melee reach a Jaffa uses melee even while the melee ability cools, and it does not fire ranged. This amends D-NC4. The Jaffa projectile (584, presentation 1644 / 3154) is kept at range.
  - ARCHITECT RULING (scope): "Jaffa" is a non-pet NPC whose `body_set` is `BS_JaffaMale.BS_JaffaMale` or `BS_JaffaFemale.BS_JaffaFemale`. It waits for the cooldown; no cooldown is bypassed.
  - Unchanged: Goa'uld bodies (`BS_GoauldMale.BS_GoauldMale`) on sets 4 and 5, every other body (D-NC4 fall-through), pets (lowest-id walk), and D-NY3 beyond reach.
- **Evidence:** U02 measured six 584 launches inside reach in 30 s at 2 m for templates 34, 1380 and 1381 (class (a); CURRENT CIMMERIA IMPLEMENTATION, [nm-u02](worknotes/nm-u02-jaffa-melee-mix.md)). Its 710 count of one is an undercount: the harness saw a launch only as an off-to-on cooldown edge, and a wake at the 710 expiry relaunches 710 in the same pass, so it never sees the edge (STRONGLY INFERRED, a code read in review a7-owner-1 pass 1; step 0 of the live-DB tests measures the true count). 584 has a 3 s cooldown, 710 a 2 s one.
- **Rules (inline; packet-coder skips CLAUDE.md):**
  1. PowerShell 7 only, never Bash. Begin every command with `Set-Location <worktree>;`. Use absolute paths.
  2. Never call `cargo` directly. Run every lane call in the foreground.
  3. Unit tests go in the named sibling tests file. Live-DB tests are `live_db_*` and start with `let pool = require_db_or_skip!();`. Each test's doc comment says what a revert does to it.
  4. File caps: soft 500 lines, hard 700; a new file is at most 400 lines. `fight.rs` is 649 lines now and must stay at or under 700.
  5. Docs under `docs/` are CRLF: Edit an existing CRLF file, or write with `[IO.File]::WriteAllText('<abs>', ($text -replace "`r?`n", "`r`n"), [Text.UTF8Encoding]::new($false))`. Never hand-edit a `<!-- gen:NAME -->` block. `docs/gameplay/npc-ai.md` is not touched.
  6. Labels (R8): OWNER DECISION (D-NM89, 2026-12-08), TEST ONLY / NOT TESTED LIVE. A server send is never written as "client played".
  7. Edit only the files named below. Commit locally. No push, no `git stash`, no `git worktree prune`, no rebase.
  8. Do not raise `NPC_TURN_RATE_UNITS_PER_SEC`. Do not change any seed or any cooldown.
  9. Report to `<worktree>\.claude\reports\npc-combat-master\NM-U03-coder.md`: files changed (net lines), the step 0 baseline lines, every lane call and its result, the revert proof, open questions. Return one line: `NM-U03 <done|blocked|failed> <sha|-> <report-path>`.
- **Code (all under `crates/cell-combat/src/cell/service/npc_ai/`):**
  1. New `melee_wait.rs` (at most 80 lines). The module doc cites D-NM89 and says Goa'uld bodies keep D-NC4.
     ```rust
     pub(crate) const JAFFA_BODY_SETS: &[&str] =
         &["BS_JaffaMale.BS_JaffaMale", "BS_JaffaFemale.BS_JaffaFemale"];

     /// D-NM89: a non-pet Jaffa-bodied NPC whose target is inside its melee reach and
     /// that knows a usable melee ability, cooling or not, waits for that swing.
     pub(super) fn jaffa_waits_for_melee(npc_id: u32, space_mgr: &SpaceManager,
                                         target_dist: f32, npc_attack_range: f32) -> bool
     ```
     Body, in order:
     - Return `false` when there is no entity (`space_mgr.get_entity(npc_id)`).
     - Return `false` when `super::pet::is_pet(space_mgr, npc_id)`.
     - Return `false` when `npc.body_set.as_deref()` is not in `JAFFA_BODY_SETS`.
     - Let `reach = super::melee_reach::melee_reach_m(space_mgr, npc_id)`; return `false` when `target_dist > reach`.
     - Otherwise return `npc.abilities.known_ability_ids().into_iter().any(|id| ...)`. The closure tests the same conditions as the melee-first pass in `ability_select.rs` (lines 178-191) **without** `!is_on_cooldown`: `super::pet::ability_allowed`, `super::titan::ability_allowed`, a def with `!d.is_ranged`, and `super::ability_select::effective_max_range(def, npc_attack_range, reach) >= target_dist`.
  2. `mod.rs`: add `mod melee_wait;` beside `mod melee_reach;`.
  3. `ability_select.rs`, `choose_npc_ability_within_reach`: directly after the closing brace of the `if !is_pet && target_dist <= melee_reach { ... }` block (today line 195), insert:
     ```rust
     // D-NM89 (OWNER DECISION 2026-12-08): a Jaffa inside reach whose melee
     // swing is cooling waits for it; no ranged fall-through (amends D-NC4).
     if super::melee_wait::jaffa_waits_for_melee(npc_id, space_mgr, target_dist, npc_attack_range) {
         return None;
     }
     ```
     Add one sentence to the `# Melee first inside reach (NC-20, D-NC4)` doc section: "Since D-NM89 a Jaffa body inside reach whose melee ability cools returns `None` and waits for it (`melee_wait`); other bodies still fall through."
  4. `fight.rs`, the `None =>` arm of `let chosen_ability = match chosen_ability` (today lines 459-473). Replace `super::note_outcome("no_ability");` with the lines below; the `tracing::debug!` takes `decision_outcome = outcome` and is otherwise unchanged: When `melee_wait` is true, emit the same `tracing::debug!` with the message `NPC AI: Jaffa in melee reach, waiting for its melee swing (D-NM89)`; otherwise the existing message. A `tracing` message must be a literal, so use `if melee_wait { tracing::debug!(...) } else { tracing::debug!(...) }`.
     ```rust
     let melee_wait = super::melee_wait::jaffa_waits_for_melee(
         npc_id, space_mgr, dist_to_target, combat::NPC_ATTACK_RANGE);
     let outcome = if melee_wait { "melee_wait" } else { "no_ability" };
     if melee_wait {
         // wake at the earliest cooldown expiry, not the 2 s AI pass (NM-A15)
         super::cast_schedule::schedule_next_cast(space_mgr, npc_id, std::time::Instant::now());
     }
     super::note_outcome(outcome);
     ```
- **Unit tests** go in `crates/cell-combat/src/cell/service/npc_ai/pet/tests/ability.rs` (214 lines; reuse `mob_with_jaffa_set`, `def_swing`, `world_with_pet`). Add `fn jaffa_mob()`: `mob_with_jaffa_set()` plus `body_set = Some(JAFFA_BODY_SETS[0].to_string())`, with the path `crate::cell::service::npc_ai::melee_wait::JAFFA_BODY_SETS`. Add:
  1. `a_jaffa_waits_for_its_melee_swing_inside_reach`: 710 cooling 60 s, at 2.0 m → `None`. Revert: `Some(584)`.
  2. `a_jaffa_swings_melee_when_ready_inside_reach`: at 2.0 m → `Some(710)`.
  3. `a_jaffa_fires_its_projectile_beyond_reach`: 710 cooling, at 15.0 m → `Some(584)` (the projectile is kept).
  4. `a_goauld_body_still_falls_through_to_ranged`: `body_set = Some("BS_GoauldMale.BS_GoauldMale")`, 710 cooling, at 2.0 m → `Some(584)` (D-NC4 kept).
  5. `a_jaffa_bodied_pet_keeps_the_lowest_id`: a pet with the Jaffa body set, at 2.0 m → `Some(584)`.
  6. `jaffa_waits_for_melee_only_inside_reach`: the predicate is `true` at 2.0 m and `false` at 15.0 m.

  Keep `a_mob_fires_ranged_when_the_melee_swing_is_cooling` unchanged. It has no body set, so it now pins "D-NC4 holds for a non-Jaffa body"; say so in its doc comment.
- **Live-DB tests** go in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/jaffa_melee_casts.rs`:
  0. **Count launches from the cooldown expiry, then take a baseline. Do this first, before any edit under `crates/cell-combat/`.** In `run`:
     - Replace `let mut was_cooling: std::collections::HashSet<i32> = Default::default();` with `let mut last_expiry: std::collections::HashMap<i32, std::time::Instant> = Default::default();`.
     - In the `for ability in [584, 710]` loop, replace the `let cooling = ...;` statement with `let expiry = mgr.get_entity(NPC).and_then(|e| e.abilities.ability_cooldowns().find(|(id, _)| *id == ability).map(|(_, c)| c.expires_at));`. Replace `if cooling && !was_cooling.contains(&ability) {` with `if let Some(x) = expiry.filter(|x| last_expiry.get(&ability) != Some(x)) {`. Keep the body of that `if` unchanged (the `p`, `n` and `dist` lines, `last_launch`, the `Row::Launch` push and the step-in block), and add `last_expiry.insert(ability, x);` as its last statement.
     - Delete the `if cooling { was_cooling.insert(ability); } else { was_cooling.remove(&ability); }` block.
     - Replace the two comment lines above the loop with: `// A launch is a new cooldown expiry for that ability. A refunded or swept entry reads as None and is skipped. NM-U03 (review a7-owner-1): the old off-to-on edge missed a 710 relaunched in the pass where its cooldown expired.`
     - **Baseline:** with only this change made, run `pwsh tools/build-lane/live-db-test.ps1 jaffa_melee`. Copy the three `NM-U02 template=...` lines into the report under "Baseline (expiry counting, before the fix)". All four existing tests must still pass, since none of them asserts a 710 count. If one fails, stop and report `blocked` with the rows.
  1. Rename `live_db_jaffa_melee_casts_at_2m_class_a_584_while_710_cools` to `live_db_jaffa_melee_casts_at_2m_waits_for_710` (template 1380, 2.0 m, 20 s). Assert:
     - the first launch is 710;
     - there is no 584 launch;
     - there are at least 4 launches of 710;
     - there are at most 11 launches of 710 (one per 2 s cooldown in 20 s; guards the counting);
     - `count_sequence(&rows, 3154) == 0`.
     Revert: the step 0 baseline rows (584 launches at 2 m) fail it.
  2. Turn `live_db_jaffa_melee_mix_at_2m_per_template` into the guard and rename it `live_db_jaffa_melee_mix_at_2m_is_staff_melee_only`. For each of 34, 1380 and 1381 (30 s), assert:
     - no 584 launch;
     - at least 6 launches of 710;
     - at most 16 launches of 710 (one per 2 s cooldown in 30 s);
     - `count_sequence(&rows, 3154) == 0`;
     - `max_dist <= 4.0`.
     Keep its `eprintln!` lines. Delete the `count_sequence(&rows, 3154) > 0` assertion; it held only because of the fall-through.
  3. Add one assertion to `live_db_jaffa_melee_casts_at_15m_launch_only_584`: `count_sequence(&rows, 3154) > 0` (the projectile's presentation still sends at range). Change nothing else in that test, and leave the step-in test untouched.
  4. Rewrite the module doc lines 5-8: NM-U03 (D-NM89) removes class (a).
  - **Thresholds:** the bounds (710: at least 4 and at most 11 in 20 s; at least 6 and at most 16 in 30 s) are counted with the step 0 expiry counting. If a green run is outside them, do not change a bound or the counting. Stop, and report `blocked` with the rows and the baseline.
- **Docs:**
  1. In `docs/architecture/observability-target-catalog.md`, add a row after the `no_ability` row: `` | `melee_wait` | NM-U03, D-NM89 (OWNER DECISION 2026-12-08): a Jaffa inside its melee reach holds while its melee swing cools instead of firing ranged; it wakes at the earliest cooldown expiry | ``.
  2. In `docs/gameplay/npc-combat-references.md`, after line 60 ("keep the lowest-id walk."), add the sentence "Since D-NM89 (OWNER DECISION 2026-12-08) a Jaffa body inside reach whose melee ability cools waits for it and never fires 584 there; a Goa'uld body still falls through (D-NC4)."
  3. In the same file, row "Praxis Jaffa", change "Melee first in reach, 584 elsewhere (NC-20)" to "Melee only in reach (NC-20, D-NM89), 584 elsewhere".
- **Revert proof:** comment out the `return None;` block in `ability_select.rs` and run the unit filter: test 1 fails with `Some(584)`. Copy the failing name and the assertion into the report, then restore the block and rerun green.
- **Lane, in order:**
  0. The step 0 baseline (`pwsh tools/build-lane/live-db-test.ps1 jaffa_melee`, before any edit under `crates/cell-combat/`).
  1. `pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-cell-combat -p cimmeria-cell`.
  2. `lane.ps1 cargo clippy -p cimmeria-cell-combat -p cimmeria-cell --all-targets -- -D warnings`.
  3. `lane.ps1 cargo nextest run -p cimmeria-cell-combat ability`, then `... -p cimmeria-cell-combat harset`, then `... -p cimmeria-cell-combat titan`.
  4. `pwsh tools/build-lane/live-db-test.ps1 jaffa_melee`, then `live-db-test.ps1 tactical_range`, then `live-db-test.ps1 placeholder_policy`, then `live-db-test.ps1 cover_peek`.
  5. `lane.ps1 cargo nextest run -p cimmeria-test-support sentinel_lint`, then `lane.ps1 cargo nextest run -p cimmeria-server target_scan`.
  - At most 5 fix rounds per check, then report `failed`.
  - If `placeholder_policy` or `cover_peek` fails only because a Jaffa now records `melee_wait` where `no_ability` was expected, accept either value in that assertion and say why in the report.
- **Stop (`blocked`):**
  - `fight.rs` would pass 700 lines;
  - a selector test outside the files named here fails;
  - a 710 count is outside its bounds (expiry counting, step 0);
  - the step 0 baseline fails an existing test;
  - `known_ability_ids`, `effective_max_range` or `schedule_next_cast` is not reachable as described.
- **Not tested:** client playback of the staff swing, its sound and its hit. NM-V16 grades those with the owner's yes (OD-9).

## 5. Waves B to F (slices; each is re-specced to the § 4 level when its gate opens)

| Wave | Packet | Scope (addendum section) | Gate | Status | Agent |
|---|---|---|---|---|---|
| A7-0 | NM-L07a | README rows for every packet here, decisions D-NM89..D-NM97, waves.md row, RESUME rewrite, `owner-decisions.md` open list (from addendum-7-gate.md) | #2297 merged (met) | Done (NM-L07, 2026-12-07; [addendum-7-ledger.md](addendum-7-ledger.md)) | documentation-writer |
| A7-0 | NM-L07b | `registry/implementation-matrix.md` (D-NM96, § 26 field list) seeded with the 15 December 7 NPCs, one cell per observation, citing addendum-7-disposition.md; `registry/regression-register.md` (§ 24 list, each with its guard or "none yet"); client-patch register rows (018, 019, 020, K05, K07, K08). C17 untouched. | L07a | Partly done (NM-L07, 2026-12-07): matrix seeded in registry/implementation-matrix.md; regression-register.md, client-patch register rows and the section 26 fields remain | documentation-writer |
| A7-0 | NM-L07c | Dossier rows: one "December 7 UAT (player-reported)" line per finding in each `npc/*.md` the 15 NPCs have; no stage promoted | L07b | BlockedDependency | documentation-writer |
| B1 | NM-U30 | End-to-end presentation contract (§ 23 areas 9, 13) and an audit of the eight § 10.2 one-shot routes (76/1624/3134, 73/1625/3135, 70/1618-1619/3128-3129, 1396/1620/3130, 80/1613-1614, 78/1632/3142, Jaffa/1644/3154, 79/1615/3125), keeping body-specific names such as `mAttack1` | after A7-A2 | Ready at gate | game-archaeology-specialist |
| B1 | NM-U31 | Hit reactions: source and target paths traced separately (§ 9); NID Guard improvement preserved | after NM-U04 | BlockedDependency | rust-gameserver-dev |
| B1 | NM-U32 | Death lifecycle separation (§ 11.1 list) across every kill path (ability, DoT, NPC versus NPC, GM, scripted); input to the NM-S04e ruling | after NM-U07 | BlockedDependency | rust-gameserver-dev |
| B1 | NM-U33 | Persistent-effect state, replacing repeated resends (§ 12, § 23 area 10): Titan 3035/3036, Beacon (patch 019); overlap and lifetime measured | after NM-U06 | BlockedDependency | rust-gameserver-dev |
| B2 | NM-U34 | Tactical stance versus presentation stance and the weapon-stance model (§ 7.1, § 23 area 4) | after NM-U03 | BlockedDependency | rust-gameserver-dev |
| B2 | NM-U35 | Independent aim and locomotion: humanoid AnimTree aim offsets, blend and directional nodes (§ 8.2, § 23 area 2); humanoid only | after NM-U16 | BlockedDependency | game-archaeology-specialist |
| B2 | NM-U36 | Sound routing audit per body (§ 14.1): KD_MOB, `mob_scav`, the AD5-3 listening result, the SMG donor; no propagation constant change before measurement (D-NM83) | after NM-U05; AD5-3 for donor choices | BlockedDependency | game-archaeology-specialist |
| B2 | NM-U37 | VFX lifecycle audit (§ 14.2 list) | after NM-U33 | BlockedDependency | rust-gameserver-dev |
| B | NM-K05, K07, K08; patches 018, 019, 020 | Unchanged existing packets and gates (OD-5 per package, OD-6 to sign and publish) | as the ledger says | unchanged | per packet |
| C1 | NM-U40 | Tactical profile schema and selection policy (§ 7.3, § 16; areas 3, 5, 7): role, ideal range, use cover, stance, LOS, cooldowns, phase; RECONSTRUCTED values flagged; owner sees consequential defaults | after NM-U03 | BlockedDependency | rust-gameserver-dev, then architect review |
| C1 | NM-D46b | ScavDog chase (existing; owner chase options) | unchanged | BlockedDependency | as ad6 |
| C1 | NM-U41 | AI cadence separation (§ 6.3): pursuit replanning, movement, attack scheduling and strategic decisions on their own clocks, with cost under many encounters | after NM-D46b | BlockedDependency | rust-gameserver-dev |
| C1 | NM-U42 | Ranged cover validation scenarios (§ 8.3 list), on real obstacles where they exist (§ 25.3) | after NM-U40 | BlockedDependency | packet-coder |
| C2 | NM-U43 | Hybrid combat (§ 16.3), Jaffa first | after NM-U03, U40 | BlockedDependency | packet-coder |
| C2 | NM-U44 | Group intelligence plan (§ 16.5); separation alone is not group AI | after NM-U40 | BlockedDependency | rust-gameserver-dev |
| C2 | NM-U45 | Per-template leash and disengage rules (§ 11.2) | after NM-U13 | BlockedDependency | packet-coder |
| C2 | NM-U46 | Body distance profiles (§ 17): mesh, client collision, server collision, nav radius, target radius, reach, hover; Titan 9.25 / 4.2 / 7.2 m reconciled | after NM-U06 | BlockedDependency | rust-gameserver-dev |
| D | NM-U50..U58 | One per family (§ 29 Wave D): humans, Jaffa, Goa'uld (Ribbon Device attacks), organic creatures, mechanical, rooted, Straegis, special encounters, combat-capable pets. Each fills its implementation-matrix rows from existing research (§ 13 twelve fields; no new inventory, § 22), lists every gap with an exclusion reason or a fix route, and cuts fix packets (Rolling) | NM-L07b merged | BlockedDependency | game-archaeology-specialist per family |
| E | NM-U60 | Portraits and unit frames (§ 18): own character, target, Top socket fallback to Origin for large bodies (Titan); patch 018 publication waits for OD-6 | after NM-U30 | BlockedDependency | game-archaeology-specialist |
| E | NM-U61 | Name colour event path (§ 18.2): five aggression values kept, no sixth enum, C2 key only via the maintainer | C2 key (maintainer) for any channel change | BlockedDecision (maintainer) | rust-gameserver-dev |
| E | NM-U62 | Combat-log identity across families (generalises NM-U19) | after NM-U19 | BlockedDependency | packet-coder |
| E | NM-U63 | Engagement music completion (§ 19 list: entry, add, remove, intensity, difficulty, HealthLow, FocusLow, exit, leash, death, reset), original music only (D-NM44; no invented music, D-NM95) | the NM-H07 plan (#2222, met); D-NM95 answered 2026-12-08 (met); D-NM98 (d) (owner: later events on by default, or one by one); architect re-spec § 4.15 (not written) | BlockedDecision (D-NM98 (d)); then BlockedDependency (architect re-spec § 4.15); do not dispatch | rust-gameserver-dev |
| E | NM-U63a | Engagement music default on (OWNER DECISION D-NM95, 2026-12-08): the music sends (#2156, #2182, #2222) are on unless switched off, with the off setting the owner picks; original assets only. Shape depends on D-NM98 (which setting, where, V15 first or not). | D-NM98 | BlockedDecision (D-NM98) | packet-coder |
| E | NM-U64 | Encounter balance review (§ 17.1): stat sources versus RECONSTRUCTED choices; no fabricated values | after NM-U12 | BlockedDependency | rust-gameserver-dev |
| E | NM-O06l | **Round Robin rotation policy proposal** (§ 20.1; § 6 below) | none | Ready | rust-gameserver-dev (docs only) |
| E | NM-O06a, O06b, O06g | Existing gated packets (D-NM74, D-NM75, D-NM80) | unchanged | BlockedDecision | as ad6 |
| F | NM-U70 | Deployment identity record (§ 2, § 25.2): server commit, release, image digest, DB revision, client build, patch hashes, captured per test session; check the tools catalog first | none | Ready | rust-gameserver-dev |
| F | NM-V17.. | Per-NPC client verification runs (§ 25.1 list; ten consecutive eligible attempts per ordinary attack; each variant separately) | per run: the owner's fresh yes (OD-9), then a lease | LabRequired | lab-uat |
| F | NM-L07z | Evidence-backed C17 update: a cell only when its contract is met (D-NM86) | lab results merged | BlockedDependency | documentation-writer |
| F | NM-U73, U74 | Release candidate and the prepared owner acceptance session (`docs/guides/unified-uat.md`) | every § 30 gate item met or given an explicit owner disposition (D-NM97); release, signing and publication are owner calls | BlockedDecision | orchestrator via ops |

## 6. Round Robin per-corpse index (addendum § 20.1)

**Finding (CURRENT CIMMERIA IMPLEMENTATION, confirmed by reading `crates/cell-world/src/cell/ownership/loot_rights.rs` at `ecb15108a`):** `stamp_loot_rights` builds `eligible` as a `BTreeSet` (sorted by player id) and, in Round Robin mode, assigns the corpse's items with `order[n % order.len()]` where `n` restarts at 0 for every corpse. With a stable group and one item per corpse, the lowest player id is assigned every item. NM-O06d pins this as `round_robin_restarts_each_corpse` (#2289). The original algorithm is not recovered; `onSquadLooterResponse` suggests the squad takes part (STRONGLY INFERRED).

**Decision:** D-NM74, persistent squad-level rotation, RECOMMENDED (Lomiada and the architect); owner confirmation pending. **No behaviour change until the owner approves** (addendum § 20.1).

### NM-O06l Round Robin rotation policy proposal

- **Host:** windows. **Agent:** `rust-gameserver-dev` (docs only). **Status:** Done (#2300, merged 2026-12-07; TEST ONLY / NOT TESTED LIVE). **Worktree:** `nm-o06l`. **Output:** `docs/analysis/npc-combat-master/design/round-robin-rotation.md` (new, at most 200 lines). **Commit:** `docs(npc): Round Robin rotation policy proposal (NM-O06l)`.
- **Content:** the cursor's home (the squad resource in `crates/cell-world/src/cell/squad/`), its key (squad id), how `stamp_loot_rights` reads and advances it, and one rule per case of § 20.1, each labelled PROPOSAL:
  1. **Join:** the joiner enters the order at its sorted place; the cursor keeps pointing at the same next player.
  2. **Leave:** the leaver is skipped; the cursor moves to the next present player if it pointed at the leaver.
  3. **Absent member** (not in the credit set for this kill): skipped for this corpse without consuming a turn.
  4. **Disconnection:** treated as absent; the turn is kept for the rejoin within the reservation window (D-NM71 30 s parameter stays as it is).
  5. **Multiple items:** items are dealt in list order from the cursor; the cursor advances by the number of items dealt.
  6. **Different eligibility sets:** the cursor is a player id, not an index, so a smaller set deals from the first eligible player at or after it.
  7. **Loot mode change:** leaving Round Robin keeps the cursor; returning resumes from it (or resets; both options shown for the owner).
  8. **Corpse expiry:** an item whose corpse expires unlooted does not refund the turn (option) or does (option); the paper names the RECOMMENDED one.
  It also names the tests: O06d's `round_robin_restarts_each_corpse` flips to `round_robin_continues_across_corpses`, plus one test per case above, and the logging (`npc.ownership`, `event = "round_robin_dealt"`, squad id, cursor before and after).
- **Rules:** R1, R7 to R10. No code. This paper is the D-NM74 owner question; NM-O06a is re-specced from it after the owner answers.

### NM-O06a Persistent Round Robin rotation (amendment)

Status unchanged: BlockedDecision (D-NM74). Amendment: the spec at the gate is NM-O06l's paper as the owner approves it, including all eight cases; O06b (D-NM75) still merges first if both are approved (both edit `loot_rights.rs`).

## 7. Architecture areas of addendum § 23

| # | Area | Where it is handled |
|---|---|---|
| 1 | Fixed-step whole-body rotation | NM-U16, U17 (D-NM90, D-NM91) |
| 2 | Navigation yaw against aim yaw | NM-U16 (analysis), U35 |
| 3 | Numeric ability-priority selection | NM-U40 |
| 4 | Tactical versus presentation stance | NM-U34 |
| 5 | Melee and ranged cooldown fallback | NM-U01..U03 (D-NM89), U40 |
| 6 | Generic cover policy | NM-U40, U42 |
| 7 | Per-role tactical profiles | NM-U40 |
| 8 | Chase update cadence | NM-D46b, U41 |
| 9 | Client dispatch versus playback | NM-U30, every V row |
| 10 | Repeated persistent-effect sends | NM-U33 |
| 11 | Logical versus visible death | NM-U07, U08, U32 |
| 12 | Corpse-based Round Robin | NM-O06l, O06a (D-NM74) |
| 13 | End-to-end presentation contracts | NM-U30 |
