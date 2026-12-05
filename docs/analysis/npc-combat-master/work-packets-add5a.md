# NPC combat master: addendum 5 packets, part A (waves X1, X2)

> **Type:** work packets (campaign-packet skill). **Ledger:** [README.md](README.md). **Decisions:** [addendum-5-disposition.md](addendum-5-disposition.md). **Part B:** [work-packets-add5b.md](work-packets-add5b.md) (X3..X5, gated re-specs, lab packets). Written 2026-12-05 by the architect against origin/main `10823816f`.
>
> Dispatch rules 1..13 of [work-packets.md](work-packets.md#dispatch-rules) apply. Rule 11: where this file and an older packet file disagree, this file wins for the packets it names.

## Waves

| Wave | Packets | PR shape and merge order | Startable |
|---|---|---|---|
| X1 ledger hygiene | NM-V08, Q04, M04, Q05, C16, V09 (+ the NM-Q02 rolling run 2026-12-05) | one PR per packet, in any order; Q04 after V08 merges (it cites the published file) | now |
| X2 Titan follow-up | NM-D36, D37, D38 (code); NM-D39 (RE) | D36, D37, D38 on integration branch `npc-combat-master/x2-integration` (worktree `nm-x2-int`, cut from origin/main), merged in that order, one PR; D39 ships its own docs PR | now |
| X3 bodies and seed truth | NM-B15, D40, D41, E23, E24, D43 | one PR per packet; E23 after E24 merges (E24's pins are the evidence E23 cites) | now (E23 after E24) |
| X4 research and proposals | NM-H07, H08, H09, H10, H11a, D44 | one PR per packet | now |
| X5 roster and shared routes | NM-E21, E22a, E22b, E22c, A32, D34-78a | one PR per packet; E22a..c after E21 | E21, A32, D34-78a now |
| X6 gated cuts (architect at gate) | NM-T06, S03, O02, D27, D25, B04, B12, D18, D42, O05, T07, O03, D28 | specs cut per dispatch rule 5 at each gate | T06, S03, O02, D27 now (spec cut first) |
| Lab (BlockedDecision: the user's yes per run) | NM-V10, V11, V12, V13; NM-V00 rerun; V07 baseline; V05, V06 | one results PR per session | never without the yes |

A wave-boundary packet-reviewer reads each wave whole. X1 and X3..X5 are reviewed as waves even though their packets merge one by one.

## Rules every packet in this file and part B carries

**Rules block D (docs and RE).** Paste verbatim; it replaces CLAUDE.md for the packet.

1. Work only in your worktree. Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>;`. Use absolute paths. PowerShell only, never Bash.
2. Edit only the files the packet names. Do not edit the ledger README, RESUME.md, owner-decisions.md, any status doc (`docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`) or a `<!-- gen:NAME -->` block.
3. Files under `docs/` are CRLF. After writing, convert with `$p='<abs path>'; $t=[IO.File]::ReadAllText($p) -replace "(?<!\r)\n","`r`n"; [IO.File]::WriteAllText($p,$t)`.
4. Files have a soft cap of 500 lines and a hard cap of 700. Split along a natural seam.
5. Every claim carries a C2 status label (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED). Every search carries a C15 status and names the tree read. Historical evidence carries its C18 class.
6. Never copy client bytes, extracted audio, meshes or images into the repo. Cite paths, names, sizes and hashes. Never patch or launch the client; never write to any client `CookedPC` tree.
7. Check `docs/` first (`docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/`, this folder's `re/`, `npc/`, `registry/`), then the Ghidra MCP, then headless Ghidra (the re-lookup skill). Never x64dbg on a live client.
8. Never run cargo. A docs-only packet runs no lane.
9. Commit with an explicit path list and the given subject. No stash, amend, push, rebase or `git worktree prune`. End the commit message with the two trailer lines from the brief, no blank line between them.
10. Write the report to the report path and return one line: `<packet> <done|blocked|failed> <sha|-> <report-path>`.

**Rules block R (Rust and test).** Rules D1, D2 (code files as named), D4, D8 (except through the lane), D9 and D10, plus:

1. Every compiling cargo call goes through `pwsh tools/build-lane/lane.ps1 cargo <cmd> -p <crate>`. Run it in the foreground (never backgrounded), then check `logs/<wt>/` for the test count.
2. Lane order: `cargo fmt --check`, clippy `--all-targets -- -D warnings`, nextest on the named test, then the whole crate once.
3. A behaviour change needs a test that fails when the fix is reverted. Record the revert proof in the commit body.
4. Seeds change only in `db/resources/`. Never a `db/scripts` migration. Live-DB tests run through `pwsh tools/build-lane/live-db-test.ps1 <filter>`.
5. Do not change wire opcodes, `TICK_PERIOD`, `NPC_TURN_RATE_UNITS_PER_SEC` or the client.
6. Test files stay under 300 lines; a new module gets its `mod` line in alphabetical order.
7. **Every code packet also runs** `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-test-support sentinel_lint` and `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-server target_scan`, both green.

**Common to every packet.**

- First step in the worktree: `git merge --ff-only origin/main` (own PR) or `git merge --ff-only npc-combat-master/x2-integration` (X2 code packets). Not a fast-forward: return `blocked`.
- Report path: `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>\.claude\reports\npc-combat-master\<ID>-<role>.md` (`<role>` = `coder`, `re` or `reviewer`). Sections: Summary, Changes, Checks run with results, Revert proof (code), Tested vs not tested, Open items.
- A packet that adds a dossier, registry or audit row for an NPC also updates that NPC's row in `docs/analysis/npc-combat-master/registry/npc-completion.md` (dossier link and evidence column only; a C17 stage is filled only with the acceptance evidence the packet produced) and runs `python -m unittest discover -s tools/npc-roster -p "test_*.py"` green.
- Nothing is live-verified: mark code results `TEST ONLY / NOT TESTED LIVE` and docs results `Not tested in the game`.
- Standing gates: no lab use, signing, publication, deployment or gameplay session (D-NM43, § 11); no client patch built without the owner's decision (D-NM29, OD-6); real-package steps only offline on copies (D-NM33); no client bytes or third-party images in git.

## Wave X1: ledger hygiene (startable now, one PR per packet)

### NM-V08 Publish the NM-V00 results

- `Host: windows`. Agent: packet-coder. Wave: X1. Status: Ready. Depends: none.
- Branch `npc-combat-master/v08-v00-results`, worktree `nm-v08` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/v08-v00-results nm-v08`). `<wt>` = `nm-v08`, `<ID>` = `NM-V08`.
- Commit subject: `docs(npc): publish the NM-V00 ScavDog route results (NM-V08)`.
- Test type: docs-only. Docs row: Analysis. Rules: block D.

**Goal.** § 4 and § 10: the V00 results exist only on the local branch `npc-combat-master/v0-integration` (commit `208100c0a`). Publish them on main with their identity gaps stated, so NM-D25, NM-C14 and NM-K05 can read a merged file.

**Steps.**

1. `git show 208100c0a:docs/analysis/npc-combat-master/lab/nm-v00-results.md` and write it unchanged to `docs/analysis/npc-combat-master/lab/nm-v00-results.md`.
2. Insert after its title a block headed `## Evidence identity (added 2026-12-05, NM-V08)` with one line each for: server commit, database revision, client build, patch state (ids, order, hashes), template and spawn ids, timestamps, log sources. Fill each from the file's own text or from `.claude/reports-scratch/` notes that name the V00 run; write `not recorded` where neither has it. Never invent a value.
3. Add a `## Route verdict (RS-7)` line: the route is kept only when V00-1, 2, 6, 7, 8 and 9 all pass; list each row's label as the file states it and conclude `Route not established` unless all six pass.
4. Do not change any row label. Do not merge `v0-integration` or C14a.

**Acceptance.** V08-1 the file on the branch matches `208100c0a` apart from the two added sections (`git diff 208100c0a -- <path>` shows only additions). V08-2 every identity field is a value or `not recorded`. V08-3 the RS-7 line names all six rows. V08-4 CRLF.

### NM-Q04 Test-readiness reconciliation (2026-12-05)

- `Host: windows`. Agent: packet-coder. Wave: X1. Status: BlockedDependency (NM-V08 merged). Depends: NM-V08.
- Branch `npc-combat-master/q04-readiness`, worktree `nm-q04`. `<ID>` = `NM-Q04`.
- Commit subject: `docs(npc): reconcile the test-readiness queue to 2026-12-05 (NM-Q04)`.
- Test type: docs-only. Docs row: Analysis (`registry/test-readiness.md`). Rules: block D.

**Goal.** § 10: the queue omits recent player-visible work and the lab results. Add one RQ block per item, in the format the file already uses, each stating what is tested, what is not, and what a gameplay check would need. This packet does not schedule a session (D-NM43).

**Steps.**

1. Read `docs/analysis/npc-combat-master/registry/test-readiness.md` (its § 2026-12-05 reconciliation lists the candidates) and its existing RQ block format.
2. For each candidate PR (#2182, #2183, #2187, #2188, #2190, #2195, #2196, #2201) run `gh pr view <n> --json title,mergedAt,files` and read the PR body; write one RQ block with: player-visible change, merged commit, tests that guard it, never-tested items, lab or gameplay prerequisite, `Ready / Not ready` with the reason.
3. Add RQ blocks for lab session 1 (`lab/nm-lab-s1-results.md`: 019 `pass-with-gaps`, 020 `unresolved`) and NM-V00 (`lab/nm-v00-results.md`).
4. End with the batch line: if no block is `Ready`, write `No meaningful new gameplay test batch is ready yet. Development is continuing.`

**Acceptance.** Q04-1 ten RQ blocks, each with all six fields. Q04-2 no block marks anything tested that its PR or results file does not show tested. Q04-3 the batch line is present.

### NM-Q02 rolling run 2026-12-05 (existing packet, new run)

- Run as NM-Q02 is specified ([work-packets-r3a.md](work-packets-r3a.md)), output `checkpoints/2026-12-05.md` from `checkpoints/TEMPLATE.md`. Agent: packet-coder. Status: Ready. Worktree `nm-q02-1205`.
- Addition for this run: a `## Missing checkpoint` section stating that no 2026-12-02 checkpoint was written, that this file does not backdate one, and listing what merged between 2026-12-01 and 2026-12-05 (`git log --oneline --since=2026-12-01 origin/main -- docs/analysis/npc-combat-master crates db/resources`).
- Fill the new evidence-identity fields of the template; `not recorded` where unknown.

### NM-M04 Connect C17 to the dossiers and evidence

- `Host: windows`. Agent: packet-coder. Wave: X1. Status: Ready. Depends: none.
- Branch `npc-combat-master/m04-c17-links`, worktree `nm-m04`. `<ID>` = `NM-M04`.
- Commit subject: `docs(npc): link the completion matrix to dossiers and evidence (NM-M04)`.
- Test type: docs-only plus the npc-roster unit tests. Docs row: Analysis (`registry/npc-completion.md`). Rules: block D.

**Goal.** § 10: C17 has 239 rows and every stage at 0, with no links. Link each P0 and P1 template to its dossier and evidence. **Do not fill a stage column**: a stage is set only by the packet that produced its acceptance evidence.

**Contract excerpt (C17).** One row per template; columns: template, name, family, dossier, evidence, then ten stage columns (researched, specified, seeded, server-tested, lab-loaded, client-observed, two-observer, accepted, documented, closed) holding 0 or the packet id that reached the stage. A link is a relative path.

**Steps.**

1. Templates in scope: 76, 77, 78, 79 (P0); 15, 24, 34, 1380, 1381 (P0 routes); 80, 1561, 81, 1566, 70, 1569, 4, 145, 69, 1396, 71, 73, 74, 75, 72, 210, 211, 1397 and the Unas 105..110, 132..137 (P1).
2. For each, fill the dossier and evidence columns from `npc/`, `re/`, `registry/` and `lab/` files that name the template id (`git grep -l "\b<id>\b" -- docs/analysis/npc-combat-master`). Use `none` where nothing exists.
3. Where a merged, accepted packet already produced the evidence a stage needs (for example a lab row graded Pass), write its packet id in that stage **only if** the results file grades it Pass; otherwise leave 0 and add the item to a `## Stage candidates (not filled)` list at the end with the reason.
4. Run `python -m unittest discover -s tools/npc-roster -p "test_*.py"`.

**Acceptance.** M04-1 every in-scope row has a dossier and evidence cell. M04-2 every filled stage cites a Pass row. M04-3 unit tests green. M04-4 the row count is unchanged (239).

### NM-Q05 Lab evidence-quality contract

- `Host: windows`. Agent: packet-coder. Wave: X1. Status: Ready. Depends: none.
- Branch `npc-combat-master/q05-lab-evidence`, worktree `nm-q05`. `<ID>` = `NM-Q05`.
- Commit subject: `docs(npc): lab evidence-quality contract (NM-Q05)`.
- Test type: docs-only. Docs row: Analysis (new `lab/lab-evidence-contract.md`). Rules: block D.

**Goal.** § 4: every future lab result must identify what was tested. Write the contract every NM lab results file (V00 rerun, V10..V13) must meet. It becomes contract **C19**.

**Steps.** Write `docs/analysis/npc-combat-master/lab/lab-evidence-contract.md` with:

1. A required header: server commit and database revision; client build (`SGW.exe` size and sha256, read by the lab tooling, never copied); patch ids, order and zip hashes; template, spawn and entity ids; session start and end timestamps (UTC).
2. Per row: the server-side record (log line, wire send), the client-receipt record, the visual or audio presentation record, each named separately. `queued_to_base` is a send, never a receipt.
3. Per row: the media reference (screenshot or video path outside git, with its timeline window), crash, hitch and package-load results.
4. Labels: PASS, FAIL, PARTIAL, UNRESOLVED, NOT TESTED; a row is PASS only when the server, receipt and presentation records all agree; a partial result is never promoted.
5. Logs vs observation: a driver claim with no log row is class D and cannot grade a row.
6. A checklist the lab coordinator ticks before the session ends (client logs non-empty, patch hashes read, clean-client state recorded).

**Acceptance.** Q05-1 all six sections. Q05-2 the file states it is C19 and names V00, V10, V11, V12 and V13 as bound. Q05-3 no IPs, accounts or credentials.

### NM-C16 Content-level search audit (rolling)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: X1. Status: Rolling (Ready). Depends: none.
- Branch `npc-combat-master/c16-content-search-<n>`, worktree `nm-c16-<n>`. `<ID>` = `NM-C16-<n>`.
- Commit subject: `docs(npc): content-level re-search, batch <n> (NM-C16)`.
- Test type: docs-only. Docs row: Analysis (`worknotes/known-limitation-audit.md` and the dossiers it names). Rules: block D.

**Goal.** § 10: a search by package or file name does not establish a capability is absent. Re-run, at content level, every `not-found-by-search` in the known-limitation audit for the P0 NPCs first (76, 77, 78, 79, 15/24, 34), then P1.

**Steps.** Per batch of at most eight rows: for each row, search inside the decompressed packages, Kismet sequences, Lua and seed rows offline (copies only, D-NM33), not just names; record the tree read, the query, the result and the new C15 status in the audit row; update the dossier's search line. A content hit that changes a decision is flagged in the report's Open items, never acted on.

**Acceptance.** C16-1 each re-searched row names its tree, its content query and a C15 status. C16-2 no client bytes in git. C16-3 npc-completion rows touched carry the new evidence link and the npc-roster unit tests pass.

### NM-V09 Fix the empty client logs in lab bundles (offline)

- `Host: windows`. Agent: rust-gameserver-dev. Wave: X1. Status: Ready. Depends: none.
- Branch `npc-combat-master/v09-client-logs`, worktree `nm-v09`. `<ID>` = `NM-V09`.
- Commit subject: `fix(lab): keep the client's own log in the lab session bundle (NM-V09)`.
- Test type: unit (stubbed filesystem and process; no live client, no daemon call). Docs row: Analysis (report only) plus the lab runbook row if behaviour changes. Rules: block R.

**Goal.** Lab session 1 graded rows Unresolved because the client log files were 0 bytes (`lab/nm-lab-s1-results.md` line 71). Find why, offline, and fix what is server-side or lab-side.

**Steps.**

1. Read `crates/lab/src/supervisor/instance_profile.rs` (per-instance profile: config, saved vars, logs), `ini_overrides.rs` (client config overrides) and the bundle code that collects `Logs/`. Determine which of these holds: the profile copy truncates or redirects `Logs/`; the client writes elsewhere than the bundle reads; logging is disabled by an ini value the lab overrides or fails to set; the bundle reads before the client flushes.
2. If the cause is in `crates/lab`: fix it with a test in the matching `*_tests.rs` that fails on the old code (revert proof). Stub every process and daemon call (no lab, no client).
3. If the cause needs the client (for example the client only writes the log on clean exit): do not patch anything; document the finding, add the needed step to `lab/lab-evidence-contract.md` only if NM-Q05 has merged (otherwise in the report), and return `done` with the finding.
4. Run the lane on `-p cimmeria-lab` (or the crate that owns the fix) plus the two lint checks.

**Acceptance.** V09-1 the cause is named with file and line. V09-2 a code fix has a failing-on-revert test. V09-3 no daemon or client call in tests. V09-4 sentinel_lint and target_scan green.

## Wave X2: Titan follow-up (D-NM51..54)

Integration branch `npc-combat-master/x2-integration`, worktree `nm-x2-int` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/x2-integration nm-x2-int`, from origin/main). Merge order D36, D37, D38 (`git merge --no-ff`), one PR titled `NPC master X2: Titan resend, leash hold and respawn state`. D37 builds on D36 (same files), so D37 starts after D36 merges into the integration branch; D38 is independent.

**Code facts (CURRENT CIMMERIA IMPLEMENTATION, origin/main `10823816f`).**

- `crates/cell-combat/src/cell/service/npc_ai/titan/phase_effects.rs`: `RESEND_PERIOD = 5 s`, `LIFESPAN = 8 s` (must match the seed's `pfx1LifeSpan 8.0`), `const _: () = assert!(RESEND_PERIOD.as_secs() + 2 < LIFESPAN.as_secs());`, `due(sent_at, now)`, `send(...)` sends sequences 3035 and 3036 to self and witnesses. A stop is "no more sends"; the client loop ends at the lifespan.
- `titan/phase.rs`: `tick_phase` (called only from `npc_ai/fight.rs:76`, the 2 s fight tick) switches S → D at half health, sends 3034, inserts `TitanPhaseFx`, and re-sends when `due`. The first D send waits one tick after 3034. `on_reset(space_mgr, npc_id, cause)` removes `TitanPhaseFx` (logs `titan_phase_effects_stopped`) and sets `TitanState` to S with no tasker.
- `on_reset` callers: `abilities/death/mod.rs:69` (`"death"`), `npc_ai/leash/mod.rs:262` (`"leash_reset"`, on arrival home). The per-tick Leashing handler `npc_ai_leash` (`leash/mod.rs:73`) never sends phase effects, so the effects lapse at most 8 s into the walk home.
- Despawn: `crates/cell-combat/src/cell/combat/threat/release.rs` `despawn_npc_releasing_combat` does not call `on_reset`.
- Respawn: `crates/cell/src/cell/service/ticks/npc_respawn/mod.rs` resets the **same entity in place** (clears loot, threat list, nav path and other fields at lines ~205..225, then `LeftAoI` and re-introduces, event `npc_respawn_recreate`). It does **not** clear `entity.extensions`.

### NM-D36 Titan phase-effect resend at 4 s on the tick grid (D-NM51)

- `Host: windows`. Agent: packet-coder. Wave: X2. Status: Ready. Depends: none.
- Branch `npc-combat-master/d36-titan-resend`, worktree `nm-d36`, `<int>` = `x2-integration`. `<ID>` = `NM-D36`.
- Commit subject: `fix(npc): Titan damaged-phase resend every 4 s (NM-D36)`.
- Test type: unit. Docs row: Analysis (`re/titan-phase-effects.md`, one paragraph). Rules: block R.

**Goal.** The measured resend gap was 7.17 to 7.91 s against a 5 s period. Cause (STRONGLY INFERRED from the code): `due` is evaluated only on the 2 s fight tick, so a 5 s period fires on the third tick (6 s), plus tick lateness and queueing. A 4 s period is a whole number of ticks.

**Files.** `phase_effects.rs`, `phase_effect_tests.rs`, `docs/analysis/npc-combat-master/re/titan-phase-effects.md`.

**Steps.**

1. Set `RESEND_PERIOD` to `Duration::from_secs(4)`. Replace the comment with: the period is a whole number of 2 s fight ticks so the nominal gap equals the period; provisional (D-NM51), not original timing. Keep the compile-time assert.
2. Add test `resend_on_two_second_tick_grid_fires_at_four_seconds` in `phase_effect_tests.rs`: with `sent_at = t0`, evaluate `due` at `t0 + 2 s * k` for k = 1..4 and assert the first `true` is k = 2 (4 s). Revert proof: with 5 s the first `true` is k = 3; record it in the commit body.
3. Add test `resend_overlap_stays_under_lifespan`: `RESEND_PERIOD + 2 s < LIFESPAN` and `LIFESPAN - RESEND_PERIOD` (the overlap of two client loops) is stated in a comment as 4 s. The overlap is a lab question (NM-V12 row "no accumulating particles"); do not change `LIFESPAN`.
4. In `re/titan-phase-effects.md` add a dated paragraph: new period, the tick-grid cause, the overlap the lab must check, label RECONSTRUCTED (provisional).
5. Lane: fmt, clippy, nextest `-p cimmeria-cell-combat titan`, whole crate, plus the two lint checks.

**Acceptance.** D36-1 period 4 s. D36-2 the tick-grid test fails at 5 s. D36-3 doc paragraph labelled. D36-4 `TEST ONLY / NOT TESTED LIVE`.

### NM-D37 Keep the Titan's damaged-phase effects through the walk home and stop them on despawn (D-NM52)

- `Host: windows`. Agent: rust-gameserver-dev. Wave: X2. Status: BlockedDependency (NM-D36 in `x2-integration`). Depends: NM-D36.
- Branch `npc-combat-master/d37-titan-leash-hold`, worktree `nm-d37`, `<int>` = `x2-integration`. `<ID>` = `NM-D37`.
- Commit subject: `fix(npc): hold Titan damaged-phase effects until reset (NM-D37)`.
- Test type: unit (SpaceManager fixture as in `titan/tests.rs`). Docs row: Analysis (`re/titan-phase-effects.md`). Rules: block R.

**Goal.** Effects follow the authoritative state: they last until the actual leash reset (arrival home), death or despawn, never ending because the walk home began.

**Files.** `titan/phase.rs`, `titan/mod.rs` (export only), `leash/mod.rs`, `combat/threat/release.rs`, `titan/phase_effect_tests.rs` (or a new `titan/phase_hold_tests.rs` if the first passes 300 lines), the doc.

**Steps.**

1. In `phase.rs` add `pub(in crate::cell) async fn keep_phase_effects(npc_id, tx, space_mgr)`: if the NPC is a Titan with `TitanPhaseFx` and `due`, set `sent_at` and `send(.., "phase_effects_hold", ..)`. No phase switch, no 3034.
2. Call it from `npc_ai_leash` once per tick, before the arrival check, so the last resend before arrival can still go out; `on_reset(.., "leash_reset")` at arrival stays the stop.
3. In `despawn_npc_releasing_combat`, call `titan::on_reset(space_mgr, npc_id, "despawn")` before the entity is removed, so the stop row is logged.
4. Tests: (a) a Titan in D with `TitanPhaseFx.sent_at` 4 s ago, state Leashing, run the leash tick once: one 3035 and one 3036 send with reason `phase_effects_hold`; revert proof: without the call there are none. (b) leash arrival removes `TitanPhaseFx` and logs `leash_reset`. (c) despawn removes it with cause `despawn`. (d) a non-Titan in Leashing sends nothing.
5. Lane: as NM-D36, crate `cimmeria-cell-combat`.

**Acceptance.** D37-1 effects re-sent during Leashing. D37-2 stop only at arrival, death or despawn. D37-3 revert proof for (a). D37-4 lint checks green.

### NM-D38 Respawned Titan carries no stale state (D-NM54)

- `Host: windows`. Agent: packet-coder. Wave: X2. Status: Ready. Depends: none.
- Branch `npc-combat-master/d38-respawn-state`, worktree `nm-d38`, `<int>` = `x2-integration`. `<ID>` = `NM-D38`.
- Commit subject: `fix(npc): clear per-encounter extensions on respawn (NM-D38)`.
- Test type: unit. Docs row: Analysis (lab results doc note). Rules: block R.

**Goal.** Respawn reuses entity id 100434 in place; that is correct (D-NM54). Prove the reused id inherits no encounter state. Today `npc_respawn` clears named fields but not `entity.extensions`, so any extension a fight inserted (Titan `TitanState`, `TitanPhaseFx`, a tasker) survives if death did not remove it.

**Files.** `crates/cell/src/cell/service/ticks/npc_respawn/mod.rs`, new `crates/cell/src/cell/service/ticks/npc_respawn/tests/respawn_extensions.rs`, `tests/mod.rs` (`mod` line, alphabetical), `docs/analysis/npc-combat-master/lab/nm-lab-s1-results.md` (one line).

**Steps.**

1. Read how `CellEntity.extensions` is typed (a type map) and whether it exposes `clear()`. If it does, clear it in the respawn reset next to `threat_list.clear()`; if any extension must survive respawn (grep `extensions.insert` across crates for spawn-time inserts), clear only encounter extensions by removing that list and document the survivors in a comment. If the API has no clear and the decision is not mechanical, return `blocked` naming the survivors.
2. Test `respawn_clears_encounter_extensions`: build a dead NPC with an inserted test extension and a non-empty threat list, run the respawn tick past `respawn_at`, assert the extension is gone, the threat list is empty, `ai_state` is Idle and the entity id is unchanged. Revert proof: without the clear, the extension survives.
3. Check the other carried state the decision names: pending delayed effects and projectiles keyed by the entity id (grep `pending_` and `projectile` in `crates/cell-combat` and `crates/cell`). Where one is keyed by entity id and not cleared at death or respawn, add an assertion to the same test; where none exists, state it in the report.
4. Ownership (`tappedEntity`) is not implemented (no match in `crates/`); say so in the report.
5. In `lab/nm-lab-s1-results.md` append to item (d): `Resolved 2026-12-05 (D-NM54): the same id re-created in place is the correct behaviour; NM-D38 pins that it carries no encounter state.`
6. Lane: `-p cimmeria-cell` (nextest `respawn`), whole crate, two lint checks.

**Acceptance.** D38-1 extensions cleared or survivors documented. D38-2 revert proof. D38-3 the lab doc note. D38-4 lint checks green.

### NM-D39 Titan damaged-phase onset timing (D-NM53, RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: X2 (own docs PR). Status: Ready. Depends: none.
- Branch `npc-combat-master/d39-titan-onset`, worktree `nm-d39`. `<ID>` = `NM-D39`.
- Commit subject: `docs(npc): Titan damaged-phase onset timing (NM-D39)`.
- Test type: docs-only. Docs row: Analysis (new `re/titan-phase-onset.md`; `npc/straegis-titan-79.md` link; `registry/npc-completion.md` row 79 evidence link). Rules: block D.

**Goal.** Lab session 1 measured 0.85 to 2.205 s between the 3034 transition and the first D effects. Explain it and propose an acceptance window with a documented reason, or report that none can be justified yet.

**Steps.**

1. Server side (CURRENT CIMMERIA IMPLEMENTATION): the first D send waits one fight tick after 3034 (`phase.rs` lines 56..73), so the server delay is one tick (2 s) less the phase of the tick at which half health was reached, plus queueing. Compute the expected range from the code and compare with the lab rows.
2. Client side, offline on copies: the 3034 transition sequence (`Str-TitanTransition`) duration, the `DTransition` clip length (Luna VFX-013 cites 2.7 s: verify it), the HeartD and IdleD particle spawn and warm-up, and whether a second `onSequence` of the same id on the same entity replaces or stacks a running loop (decides the NM-D36 overlap risk). Ghidra MCP for the sequence player; package reads for the clip length.
3. Propose: should the first D send wait for the transition clip end (about 2.7 s, two ticks) rather than one tick? Write it as a proposal with evidence labels; do not change code.
4. Update the dossier link and the npc-completion row 79 evidence column; run the npc-roster unit tests.

**Acceptance.** D39-1 expected server range derived from code. D39-2 clip length and stack-or-replace each carry a label and a C15 status. D39-3 a proposed window with its reason, or `UNRESOLVED` with what is missing.
