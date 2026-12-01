# NPC combat master: addendum 4 packets, part 1 (priorities, rules, waves H0 and H1)

> Lomiada's December 1 addendum (live UAT review, per-NPC reconstruction, animation quality, multiplayer combat). Disposition of every requirement, the § 2 classification and the reopen list: [addendum-4-disposition.md](addendum-4-disposition.md). Part 2 (waves H2, H3): [work-packets-ad4b.md](work-packets-ad4b.md). Part 3 (waves H4, H5, C4 addition, the lab packets, contract C17 and the amendments): [work-packets-ad4c.md](work-packets-ad4c.md). Dispatch rules and contracts C1-C16 stay as in [work-packets.md](work-packets.md); rule 11 (a later amendment wins) applies to this file.

## Summary

40 new packets, all `Host: windows`:

| Group | Packets | Count |
|---|---|---|
| P0 provenance and turning | NM-P01, T01, T02, T03a, T03b, T04, T05, T06, T07, V07 | 10 |
| Rooted bodies, Twilla | NM-D29, D30 | 2 |
| Synchronization after A4 | NM-A28, A29, A30 | 3 |
| State and aggro presentation | NM-S01, S02, S03 | 3 |
| Individual NPCs | NM-D24, D25, V05 (ScavDog); D26, D27, D28 (Beacon); D31 (Drone); D32 (Jaffa); D33 (Horden); D34 (rolling audits) | 10 |
| Tactics and realistic sites | NM-B14, F08 | 2 |
| Census, audit method, matrices | NM-C15b, M01, M02, M03 | 4 |
| Ownership and health bars | NM-O01, O02, O03, O04, O05, V06 | 6 |

13 of them are gated: T06, T07, S03, D25, D27, D28, D34, O02, O03, O05 are cut or re-specced by the architect at their gate, and V05, V06, V07 are lab runs that need the user's yes. The other 27 are prescriptive now.

## Priorities and waves

Her § 22 order maps onto the waves as follows. P0 starts first and is not held for anything else.

| Priority | Her items (§ 22) | Packets | Wave |
|---|---|---|---|
| P0 | Deployed versions of her UAT; the stepped turning; the humanoid turn; whether recent changes regressed anything; reconcile synchronization with the UAT | NM-P01, T01, T02, T05; the disposition § 2 and § 5 | H0, H1 |
| P1 | Per-ability timing; projectile and impact timing; blending and movement integration; body-specific turning; state transitions; aggro presentation | NM-A28, A29, A30 (with A24..A27); T03a, T03b, T04 (pulled into H0 because the turning fix needs them); S01, S02, S03; the turning fix T06, T07, V07 | H0, H1, H2, H5, V7 |
| P2 | ScavDog dossier, one-shot route, complete ScavDog, its client proof | NM-D24, D25, V05; existing C14a, V00, K05 | H2, H5, V5 |
| P3 | Original tagging; first-hit ownership; per-player health-bar colour; two-client validation | NM-O01..O05, V06 | H3, H4, H5, V6 |
| P4 | Beacon, Twilla, Ancient Drone, Jaffa variants, Straegis Titan, Straegis Fighter, Ashrak, BattleWalker, NID Guard, Prisoner Retrieval Unit, then every other NPC and family | NM-D26, D27, D28; D29, D30 (+ K07); D31 (+ K08, D17); D32 (+ D10); D34 batches in that order; D33 (Horden) | H1, H3, H5 |
| P5 | Roster rollout of the verified foundations; per-NPC corrections; tactics and encounters; integrated multiplayer and live verification; final UAT | NM-M01, M02, M03, B14, F08, C15b (the § 6 census, which supports P2-P5); existing G01..G07 | H2, H4, C4, gate G |

NM-D29 (Twilla, P4) ships in H1 because it fixes an existing defect cheaply and server-side; her § 22 says priorities set direction and must not block independent work.

| Wave | Packets | PR shape | Merge order | Starts |
|---|---|---|---|---|
| H0 | NM-P01, T01, T02, T03a, T03b, T04 | one PR from `npc-combat-master/h0-integration` (docs only) | P01, T01, T02, T03a, T03b, T04 | now, all six in parallel |
| H1 | NM-T05, D29, A28 | T05 and D29: one PR from `npc-combat-master/h1-integration`, merge order T05, D29. A28: its own PR (`a28-integration` not needed; branch straight to main) once #2135 has merged | T05, D29; A28 later | T05, D29 now; A28 after #2135 merges |
| H2 | NM-S01, S02, A29, A30, B14, D24 | one PR per packet (each writes its own files) | S01 before S02; A29 before A30; B14 and D24 any time | S01, B14, D24 now; S02 after S01 merges; A29, A30 after #2135 merges |
| H3 | NM-D26, D30, D31, D32, D33, O01 | one PR per packet | any order | D26, D30, D31, D33, O01 now; D32 after #2137 merges |
| H4 | NM-O04, M01, M02, M03, F08 | one PR per packet | M01 before M02 and M03 | O04, M01, F08 now; M02 after M01 and #2137; M03 after M01 |
| C4 (added) | NM-C15b | joins wave C4; merge order C15a, C15b, C09b, C13c | after C15a | after C15a merges |
| H5 | NM-T06, T07, S03, D25, D27, D28, D34, O02, O03, O05 | not a wave: each is cut at its gate and ships alone | gate order | see each packet |
| V5, V6, V7 | NM-V05, V06, V07 | lab runs; results PR per run | - | the user's yes per run, a lab lease, and the inputs each names |

**Ready set now (19, parallel):** H0 (P01, T01, T02, T03a, T03b, T04), H1 (T05, D29), H2 (S01, B14, D24), H3 (D26, D30, D31, D33, O01), H4 (O04, M01, F08). Recommended start: the H0 six plus T05 and D29 (eight workers); fill each freed slot from H2, H3 and H4 in that order. The orchestrator's packets already Ready (K06, A24, A26a, A26b, C15a) keep their slots.

**Waiting on a PR:** A28, A29, A30 on #2135 (wave A4); D32 and M02 on #2137 (E2); S02 on S01; M02, M03 on M01; C15b on C15a.

**Waiting on the owner:** S03 (D-NM39 where no evidence), T07 (D-NM34 when a client patch), O03 (D-NM36, D-NM37), O05 (D-NM38, D-NM29), D27 and D28 (D-NM40), D33's follow-up (D-NM41), D30's result (D-NM35).

**Waiting on the lab (the user's yes per run, lease, never the colo through the lab-server MCP, D-NM21):** V05, V06, V07; plus the existing V00..V04.

**Standing gates, unchanged and repeated in every packet below:** K18 and every real-package UPK step stays offline on copies (D-NM33); lab use needs the user's yes and a lease (D-NM25, D-NM28); a target-frame or health-bar presentation patch is shown to the owner before it ships (D-NM29); a patch is lab-loaded before the signed manifest (D-NM26); seeds only, no `db/scripts` migration; no client bytes in the repo.

## Rules block D (docs and RE packets)

Paste verbatim into every brief for the docs and RE packets in these three files. They replace CLAUDE.md for the packet.

1. Work only in your worktree. Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>;`. Use absolute paths. PowerShell only, never Bash.
2. Edit only the files the packet names. Docs live under `docs/analysis/npc-combat-master/`. Do not edit any other campaign's files, the ledger README, RESUME.md, owner-decisions.md or any status doc.
3. Files under `docs/` are CRLF. After writing, convert with `$p='<abs path>'; $t=[IO.File]::ReadAllText($p) -replace "(?<!\r)\n","`r`n"; [IO.File]::WriteAllText($p,$t)`.
4. Files have a soft cap of 500 lines and a hard cap of 700. Split along a natural seam.
5. Every claim carries an evidence class and a status label from contract C2 (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED). Every search carries a C15 status and names the tree read.
6. Never copy client bytes, extracted audio or meshes into the repo. Cite paths, names, sizes and hashes only. Never patch or launch the client.
7. Check `docs/` first (`docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/`, this folder's `re/`), then the Ghidra MCP, then headless Ghidra (the re-lookup skill). Never x64dbg on a live client in a docs packet.
8. Never run cargo. A docs-only packet runs no lane.
9. Commit with an explicit path list and the given subject. No stash, amend, push, rebase or `git worktree prune`.
10. Write the report to the given report path and return one line: `<packet> <done|blocked|failed> <sha|-> <report-path>`.

## Rules block R (Rust and test packets)

Paste verbatim into every brief for NM-T05, D29 and A28, with rules D1, D2 (code files as named), D4, D8, D9 and D10 of block D, plus:

1. Every compiling cargo call goes through `pwsh tools/build-lane/lane.ps1 cargo <cmd> -p <crate>`. Run it in the foreground, then check `logs/<wt>/` for the test count.
2. Lane order: `cargo fmt --check`, then clippy `--all-targets -- -D warnings`, then nextest on the named test, then the whole crate once.
3. A behaviour change needs a test that fails when the fix is reverted. Record the revert proof in the commit body.
4. Seeds change only in `db/resources/`. Never add a `db/scripts` migration. Live-DB tests run through `pwsh tools/build-lane/live-db-test.ps1 <filter>`.
5. Do not change wire opcodes, `TICK_PERIOD`, `NPC_TURN_RATE_UNITS_PER_SEC` or the client.
6. Test files stay under 300 lines; a new module gets its `mod` line in alphabetical order.

Common to every packet in the three ad4 files:

- First step in the worktree: `git merge --ff-only npc-combat-master/<int>`; if it is not a fast-forward, return `blocked`. A packet that ships its own PR has `<int>` = `main` and runs `git merge --ff-only origin/main`.
- Report path: `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>\.claude\reports\npc-combat-master\<ID>-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items).
- Commit attribution: the two trailer lines from the brief, no blank line between them.
- Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, the files under `evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
- Nothing here is live-verified: mark every result `TEST ONLY / NOT TESTED LIVE` (code) or `Not tested` in the game (docs). Contract C17 stage columns are filled only with the stage the packet reached.

## Wave H0: provenance and turning research (P0)

Integration branch `npc-combat-master/h0-integration`, worktree `nm-h0-int`, cut from `origin/main` once this ledger merges. One PR. The six packets write disjoint files.

### NM-P01 Deployment provenance of the 2026-12-01 UAT

- `Host: windows`. Agent: `ops` (one read-only colo check) then packet-coder. Wave: H0. Status: Ready. Depends: none.
- Branch `npc-combat-master/p01-uat-provenance`, worktree `nm-p01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/p01-uat-provenance nm-p01`), integration branch `npc-combat-master/h0-integration`. `<wt>` = `nm-p01`, `<int>` = `h0-integration`, `<ID>` = `NM-P01`.
- Commit subject: `docs(npc): provenance of the December 1 UAT build (NM-P01)`.
- Test type: docs-only. Docs row: Analysis, new `provenance/uat-2026-12-01.md`.
- Rules: Rules block D.

**Goal.** Her § 3: no observation is called a regression until the build she played is known. [addendum-4-disposition.md § 1](addendum-4-disposition.md#1-deployment-provenance-of-the-2026-12-01-uat-her--3-preliminary) has the release table (STRONGLY INFERRED: v2026-12-01.2, commit 7200913f7). This packet replaces the inference with the colo's own record.

**Steps.**

1. Before the coder starts, the orchestrator has `ops` run one read-only colo check over ssh `<colo-ssh-alias>` and write its output to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-p01\.claude\reports\npc-combat-master\NM-P01-colo.txt`. Never the lab-server MCP against the colo (D-NM21). No addresses, credentials or account names in the file. The check:
   - the game-server container's image tag, image creation time and `org.opencontainers.image.revision` label (`docker inspect`), and the container start time;
   - the watchtower log lines for 2026-11-30 18:00 to 2026-12-02 00:00 UTC (pull and restart times only);
   - the release tag the database was rebuilt from (the colo rebuilds its DB from seeds on each deploy);
   - the published launcher manifest's version and the client patch ids it lists;
   - two ClickHouse queries (the telemetry-triage skill, § ClickHouse over ssh): (a) rows per hour per `service_name` on 2026-12-01; (b) the 50 most frequent `body` values between 2026-12-01 12:00 and 23:59 UTC where `body` contains `npc` or `NPC`, with counts. Counts and message texts only.
2. Write `docs/analysis/npc-combat-master/provenance/uat-2026-12-01.md` (new folder; under 300 lines):
   - § 1, one row per item of step 1 with its value and source; a missing item is `Test blocked: <reason>`;
   - § 2, the recording window: her files are named `14-52-40` and `14-56-20` local; map them to UTC only where the § 1(a) hourly counts show a session (state the time-zone assumption and its evidence class);
   - § 3, one row per PR: #2103, #2116, #2117, #2120, #2127, #2132, #2134, #2135, #2136, with merge commit (`gh pr view <n> --json mergeCommit,mergedAt`), first release tag containing it (`git tag --contains <sha>`), and `deployed` / `not deployed` / `unknown` for her session;
   - § 4, the eight § 2 observations of the disposition file, each with its class re-stated from evidence. `confirmed regression` needs a deployed commit and a before/after; `suspected regression` stays until NM-T02 answers;
   - § 5, the client side she likely ran: the launcher manifest version and patch ids, and `unknown` for her local client build unless the session telemetry names it.
3. Do not edit `addendum-4-disposition.md`; the orchestrator updates its § 1 from this file.

**Acceptance.**

- P01-1: every item of step 1 has a row with a value and source, or `Test blocked` with the reason.
- P01-2: the recording windows are mapped or marked UNRESOLVED with the reason.
- P01-3: every listed PR has its deployed status with evidence.
- P01-4: every § 2 observation has a class; none is `confirmed regression` without a deployed commit and a before/after.

### NM-T01 Client remote-NPC yaw path: filter, damping, clamp and cadence (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: H0. Status: Ready. Depends: none.
- Branch `npc-combat-master/t01-remote-yaw-filter`, worktree `nm-t01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/t01-remote-yaw-filter nm-t01`), integration branch `npc-combat-master/h0-integration`. `<wt>` = `nm-t01`, `<int>` = `h0-integration`, `<ID>` = `NM-T01`.
- Commit subject: `docs(re): how the client turns a remote NPC from yaw rows (NM-T01)`.
- Test type: none (RE, docs). Docs row: Analysis, new `re/remote-yaw-filter.md`.
- Rules: Rules block D.

**Goal.** Observation 2.2: since NM-B01 and B02 the server sends a yaw that moves at most 0.19 rad (11 degrees) per 100 ms row (`crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs`, `NPC_TURN_RATE_UNITS_PER_SEC = 20000.0` = `Default__Pawn` RotationRate, 109.86 degrees per second; CURRENT CIMMERIA IMPLEMENTATION). She sees steps. U5 in `re/titan-restoration.md` (does the client turn a remote pawn at RotationRate) is UNRESOLVED. Inputs: `docs/protocol/position-updates.md` lines 359-457 (`SGWAvatarFilter::Input` 0x00e81970, `Output` 0x00e81dc0: a yaw delta becomes a clamped, damped angular velocity; teleport threshold `DAT_01e69c90`), `.claude/agent-memory/movement-teleport-advisor/npcs-cannot-turn-in-place.md`, and the `yawID` controller property of `SGWMob.def` (`docs/gameplay/npc-ai.md` § Mob Properties Reference: the original server drove yaw through a BigWorld controller).

**Steps.** Answer each question in `re/remote-yaw-filter.md` with function address, evidence class and C15 status:

1. Does `SGWAvatarFilter` interpolate yaw between rows, or set it on arrival? Which fields of the row carry yaw (and pitch, roll)?
2. The damping and clamp: each constant's address and value, and the per-frame formula.
3. The render delay the filter applies and the row cadence it assumes. What it does when rows arrive every 100 ms with an 11-degree delta each: a worked frame-by-frame example at 60 fps.
4. The yaw-delta threshold, if any, above which the filter snaps (or treats the row as a teleport); `DAT_01e69c90`'s value and whether it covers yaw.
5. Whether a remote pawn's yaw also goes through the pawn's `RotationRate` (U5), and where.
6. What row shape the filter would render as one smooth turn: (a) today's capped steps, (b) one row with the final yaw, (c) a different cadence; with the evidence for each. Do not recommend a tick-rate change (her § 7.3).
7. What the original `yawID` controller sent, if the legacy Python (`deprecated/python/`) or the `.def` files show it.

**Acceptance.**

- T01-1: questions 1-7 each have an answer with an address or file:line and an evidence class, or UNRESOLVED with the searches made.
- T01-2: U5 is answered or narrowed, and `re/titan-restoration.md` is not edited (the orchestrator links the result).
- T01-3: question 6 states which of (a), (b), (c) the filter renders smoothly, as input to NM-T06.

### NM-T02 Humanoid turn-in-place: upper body, lower body, thresholds (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: H0. Status: Ready. Depends: none.
- Branch `npc-combat-master/t02-humanoid-turn`, worktree `nm-t02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/t02-humanoid-turn nm-t02`), integration branch `npc-combat-master/h0-integration`. `<wt>` = `nm-t02`, `<int>` = `h0-integration`, `<ID>` = `NM-T02`.
- Commit subject: `docs(re): the humanoid turn-in-place path and its triggers (NM-T02)`.
- Test type: none (RE, docs). Docs row: Analysis, new `re/humanoid-turn-in-place.md`.
- Rules: Rules block D.

**Goal.** Observation 2.4 and her § 7.1: the client has a humanoid turn where the upper body turns first and the lower body follows; NPCs should use it. Inputs: `USGWAnim_MaskChooser` 0x00e93400 (`docs/reverse-engineering/address-map.md` § USGWAnim_MaskChooser: upper-body override when aim is active), `UAnimNodeAimOffset` (`docs/reverse-engineering/decompiled/14_standalone_named.c`), `registry/bindings-humanoid.md`, `re/client-combat-timing.md`.

**Steps.** In `re/humanoid-turn-in-place.md`, one section per question, each with evidence class and C15 status, trees named (QA build `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame`, launcher install `C:\Users\Steve\source\projects\SGW\Client\game`, Editor-download `C:\Users\Steve\source\projects\SGW\Editor-download\extracted\SGWGame`):

1. Which AnimTree nodes produce the upper-then-lower turn (aim offset, mask chooser, a turn-in-place node), per humanoid AnimTree (names from the package name tables; no bytes).
2. Which clips it plays (turn-left and turn-right names, lengths), per humanoid AnimSet.
3. Whether it is procedural (bone rotation) or clip-based, or both.
4. Whether combat stance changes it (stance nodes, `UpdateCombatStanceWeaponSet` 0x00e7b4c0).
5. The thresholds: the yaw difference at which the lower body starts to follow, and the rate.
6. Local player versus remote pawn: does the path run for a remote pawn driven by `SGWAvatarFilter`, or only for the local player's own input?
7. Which input activates it: the yaw delta of a movement row, an aim target (a property or message), or an animation state.
8. Whether anything the server sends today suppresses it (a stance, an aim state, BSF_InCombat via `npc_ai/combat_stance.rs`).
9. Whether NPC pawns (SGWMob classes) have the same nodes as players.
10. Hypothesis H-T1, decided by evidence: before NM-B02 the server sent large yaw snaps; a large delta may have crossed the question-5 threshold and played the turn, while 11-degree rows may stay under it. State `supported`, `refuted` or UNRESOLVED.

**Acceptance.**

- T02-1: questions 1-10 each answered with evidence, or UNRESOLVED with the searches made.
- T02-2: question 10 states whether R2 of the reopen list (suspected regression) can be upgraded or dropped.
- T02-3: a closing table: "what the server must send for a remote humanoid NPC to play this turn", one row per trigger found, as input to NM-T06.

### NM-T03a Turning capabilities per humanoid species (registry)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: H0. Status: Ready. Depends: none (cross-checks NM-T02 at the wave review).
- Branch `npc-combat-master/t03a-turning-humanoid`, worktree `nm-t03a` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/t03a-turning-humanoid nm-t03a`), integration branch `npc-combat-master/h0-integration`. `<wt>` = `nm-t03a`, `<int>` = `h0-integration`, `<ID>` = `NM-T03a`.
- Commit subject: `docs(npc): turning and locomotion registry for humanoid species (NM-T03a)`.
- Test type: docs-only. Docs row: Analysis, new `registry/turning-humanoid.md`.
- Rules: Rules block D.

**Goal.** Her § 7.2: turning differs per species. One row per humanoid body set in `registry/bindings-humanoid.md` (Human male and female, Jaffa, Asgard, Goa'uld, Unas if humanoid-rigged, any other).

**Steps.** For each body set, read its AnimTree and AnimSet names (the trees of NM-T02) and record: body set; species; AnimTree name; turn-in-place node present (yes/no/UNRESOLVED); turn clips (names, lengths); upper-body aim offset present; walk, run and strafe clip names; the class `RotationRate` if it differs from `Default__Pawn` (20000 units); evidence class; C15 status per field. Close with a table of species whose turning differs from Human male, and what differs.

**Acceptance.**

- T03a-1: every humanoid body set of `bindings-humanoid.md` has a row, each field filled or marked with its C15 status.
- T03a-2: the closing table names every difference, or says "none found" with the searches.

### NM-T03b Turning capabilities for creatures, mechanicals and rooted bodies (registry)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: H0. Status: Ready. Depends: none.
- Branch `npc-combat-master/t03b-turning-creatures`, worktree `nm-t03b` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/t03b-turning-creatures nm-t03b`), integration branch `npc-combat-master/h0-integration`. `<wt>` = `nm-t03b`, `<int>` = `h0-integration`, `<ID>` = `NM-T03b`.
- Commit subject: `docs(npc): turning and locomotion registry for creatures and mechanicals (NM-T03b)`.
- Test type: docs-only. Docs row: Analysis, new `registry/turning-creatures.md`.
- Rules: Rules block D.

**Goal.** Her § 7.2 for non-humanoids: quadrupeds (ScavDog), large and small creatures, flying, hovering mechanicals (Ancient Drone 81), walkers (BattleWalker), stationary and rooted bodies (Twilla 80 and 1561, `MOB_TwillaTree.BS_MOB_TwillaTree`). Inputs: `registry/bindings-organic.md`, `registry/bindings-mechanical.md`, `re/twilla-top-tree.md`, `re/twilla-upper-half.md`.

**Steps.** Same row fields as NM-T03a, plus: body class (quadruped, biped creature, flyer, hover, walker, rooted); whether the body can rotate its whole mesh at all (rooted: no); whether a separate part rotates (Twilla top mesh on `TopSocket`: it follows the pawn rotation, `re/twilla-top-tree.md`); hover idle clip names. Close with a "rotation rule per body class" table that NM-T06 and NM-D29 use: rotate whole pawn at RotationRate / rotate part only / never rotate / UNRESOLVED.

**Acceptance.**

- T03b-1: every body set of the two bindings files has a row with its body class.
- T03b-2: the closing table gives one rule per body class with its evidence class; the rooted row cites the Twilla RE files.

### NM-T04 Movement and rotation integration for remote pawns (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: H0. Status: Ready. Depends: none.
- Branch `npc-combat-master/t04-move-rotate`, worktree `nm-t04` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/t04-move-rotate nm-t04`), integration branch `npc-combat-master/h0-integration`. `<wt>` = `nm-t04`, `<int>` = `h0-integration`, `<ID>` = `NM-T04`.
- Commit subject: `docs(re): how the client animates a remote pawn that moves while turning (NM-T04)`.
- Test type: none (RE, docs). Docs row: Analysis, new `re/movement-rotation-integration.md`.
- Rules: Rules block D.

**Goal.** Observation 2.3 and her § 7.3: ScavDog runs while it rotates. Find how the client picks a locomotion clip for a remote pawn from velocity and facing, and what the server must send so a pursuer starts, turns and stops naturally. No tick-rate change.

**Steps.** In `re/movement-rotation-integration.md`:

1. How the client derives a remote pawn's velocity (from successive positions through `SGWAvatarFilter`, or a sent velocity) and which AnimTree node chooses the locomotion clip from it (speed blend, directional blend relative to facing). Name the nodes per body class (humanoid, quadruped).
2. What plays when velocity and facing disagree (strafe, backward run, or a forward run while sliding), and whether that is the ScavDog look.
3. Root motion: used by any NPC locomotion clip or not.
4. Foot sliding: the clip's authored speed versus the server's `move_speed` (seed `entity_templates.move_speed`), for ScavDog and one humanoid.
5. Server side (CURRENT CIMMERIA IMPLEMENTATION): where the server sets facing while moving (`ticks/npc_movement.rs` calls `turn_toward` on each leg; `npc_ai/chase/mod.rs` lines 137, 379, 411 call `face_target`), and in what order position and facing change in one tick. File:line for each.
6. A closing list: for pursuit start, a turn while running, and pursuit stop, what row sequence would read naturally on the client given 1-4, as input to NM-T06.

**Acceptance.**

- T04-1: steps 1-5 answered with evidence or UNRESOLVED with the searches made.
- T04-2: step 6's list exists and cites steps 1-5.

## Wave H1: turning baseline, rooted bodies, A4 checks

Integration branch `npc-combat-master/h1-integration`, worktree `nm-h1-int`, cut from `origin/main` once this ledger merges, for NM-T05 and D29 (one PR, merge order T05, D29). NM-A28 ships its own PR after #2135 merges. NM-T08 (wave-H0 ruling, [worknotes/waveH0.md](worknotes/waveH0.md)) ships its own PR after the H0 PR merges.

### NM-T05 Yaw trace for the turning scenarios (pinning test)

- `Host: windows`. Agent: packet-coder. Wave: H1. Status: Ready. Depends: none.
- Branch `npc-combat-master/t05-yaw-trace`, worktree `nm-t05` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/t05-yaw-trace nm-t05`), integration branch `npc-combat-master/h1-integration`. `<wt>` = `nm-t05`, `<int>` = `h1-integration`, `<ID>` = `NM-T05`.
- Commit subject: `test(cell): pin the NPC yaw trace for the turning scenarios (NM-T05)`.
- Test type: unit (server-side state; pins current behaviour). Docs row: Analysis, new `worknotes/nm-t05-yaw-trace.md`.
- Rules: Rules block R. Crate: `cimmeria-cell`.

**Goal.** Pin, per 100 ms tick, the yaw the server holds (and the AoI tick sends with every position update, `fight.rs` doc on `face_target`) for the her § 7.4 scenarios a unit test can drive, so NM-T07 changes it knowingly. This is the server's input to the client, **not** the client-visible acceptance (that is NM-V07).

**Files.**

- New `crates/cell/src/cell/service/tests/npc_ai/turn_yaw_trace.rs` (under 300 lines) and `mod turn_yaw_trace;` in `crates/cell/src/cell/service/tests/npc_ai/mod.rs`, after `mod turn_rate;`.
- New `docs/analysis/npc-combat-master/worknotes/nm-t05-yaw-trace.md`.

**Steps.**

1. Copy (do not share) the fixture and tick helpers of `crates/cell/src/cell/service/tests/npc_ai/turn_rate.rs` (`pinned_sentry_facing_away`, `tick`, `yaw_gap`). One step is `NPC_TURN_RATE_RAD_PER_SEC * 0.1` (about 0.1917 rad).
2. One `#[tokio::test]` per scenario: (a) 45, (b) 90 and (c) 180 degrees from rest to a fixed target; (d) repeated changes: the target jumps between three bearings every 3 ticks for 12 ticks; (e) circling: the target orbits at 5 m, 30 degrees per tick, for 24 ticks; (f) run-past: the target crosses in front at 6 m/s, 6 m away, for 20 ticks; (g) target switch: two targets 180 degrees apart, switch at tick 4; (h) pursuit start: a moving NPC turning onto a new leg (as `moving_npc_turns_toward_its_leg_over_ticks`).
3. Each test asserts: every per-tick change is at most one step plus `1e-4`; the turn takes the short way; the yaw never overshoots a static bearing; for (a)-(c) the turn ends within `ceil(angle / step)` ticks (5, 9 and 17) and settles within `1e-3` rad.
4. Pursuit stop, leash return and a long-range tracking of a moving player need the movement and leash ticks; they are V07 rows only. Say so in the worknote.
5. Worknote: one table per scenario (a)-(c) with the per-tick yaw (computed from the constants, CURRENT CIMMERIA IMPLEMENTATION) and, for (d)-(h), the max per-tick change and the settle tick seen.

**Test.** The tests pass today. Revert proof (record in the commit body): make `turn_toward` write the wanted yaw directly (an instant snap) in a scratch edit, run `turn_yaw_trace`, see (a)-(c) fail on the per-tick bound, then restore.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell`; `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`; `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell turn_yaw_trace`; `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell`.

**Acceptance.**

- T05-1: eight tests (a)-(h) pass and assert step 3.
- T05-2: the revert proof is in the commit body.
- T05-3: the worknote states that these are server-state traces and names V07 as the acceptance.

### NM-D29 Rooted bodies never turn or move, and fire in any direction (Twilla)

- `Host: windows`. Agent: packet-coder. Wave: H1. Status: Ready. Depends: none. Decision: D-NM35 (ships the recommended default, RECONSTRUCTED; the owner may change the arc after NM-D30).
- Branch `npc-combat-master/d29-rooted-bodies`, worktree `nm-d29` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d29-rooted-bodies nm-d29`), integration branch `npc-combat-master/h1-integration`. `<wt>` = `nm-d29`, `<int>` = `h1-integration`, `<ID>` = `NM-D29`.
- Commit subject: `fix(npc): rooted bodies keep their heading and position and need no aim (NM-D29)`.
- Test type: unit (cell harness). Docs row: Gameplay, `docs/gameplay/npc-ai.md` new subsection "Rooted bodies" under `## AI State Machine` (one paragraph).
- Rules: Rules block R. Crates: `cimmeria-entity`, `cimmeria-cell-combat`, `cimmeria-cell`.

**Goal.** Observation 2.8, reopen R9 (existing defect): `face_target` (`crates/cell-combat/src/cell/service/npc_ai/fight.rs` line 545) turns every Fighting NPC, including the Twilla Tree, whose body is rooted (`re/twilla-top-tree.md`: the top mesh rides `TopSocket` on the bottom mesh, so the whole tree turns). With the NM-A10 aim gate (`facing_gate.rs`, `defer_until_facing`), a rooted body that may not turn could then never fire behind itself, so the gate must skip it too.

**Files.**

- New `crates/entity/src/cell_entity/rooted_body.rs` (under 80 lines): `pub const ROOTED_BODY_SETS: &[&str] = &["MOB_TwillaTree.BS_MOB_TwillaTree"];` with a doc comment (RECONSTRUCTED, D-NM35; NM-T03b may add rows), and `impl CellEntity { pub fn is_rooted_body(&self) -> bool { self.body_set.as_deref().is_some_and(|b| ROOTED_BODY_SETS.contains(&b)) } }`, plus three `#[cfg(test)]` unit tests (Twilla body set, `None`, another body set).
- `crates/entity/src/cell_entity/mod.rs`: `mod rooted_body;` (alphabetical, after `mod phase;`) and `pub use rooted_body::ROOTED_BODY_SETS;`.
- `crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs`, `turn_toward`: first statement `if npc.is_rooted_body() { return; }`, doc line "A rooted body never turns (NM-D29)".
- `crates/cell-combat/src/cell/service/npc_ai/facing_gate.rs`, `defer_until_facing`: right after the `target_id == npc_id` check, `if space_mgr.get_entity(npc_id).is_some_and(|n| n.is_rooted_body()) { return false; }`.
- `crates/cell-combat/src/cell/service/npc_ai/fight_target.rs` line 98: `is_stationary: npc.is_stationary || npc.is_rooted_body(),`.
- Any other read of `.is_stationary` in `crates/cell-combat/src/cell/service/npc_ai/` and `crates/cell-combat/src/cell/service/ticks/` that decides whether the NPC paths or moves: the same `|| is_rooted_body()`. List every site you changed and every read you left, with the reason, in the report.
- New `crates/cell/src/cell/service/tests/npc_ai/rooted_body.rs` (under 250 lines) and `mod rooted_body;` in `tests/npc_ai/mod.rs`.

**Steps.**

1. Copy (do not share) `facing_away_fixture` and `npc_on_sequence` from `crates/cell/src/cell/service/tests/npc_ai/facing_gate.rs`, and set the NPC's `body_set = Some("MOB_TwillaTree.BS_MOB_TwillaTree".into())` and `is_stationary = false` (so the test proves the body set alone roots it).
2. Test `a_rooted_body_keeps_its_heading_and_fires_in_every_direction`: for a player at bearings 0, 90, 180 and 270 degrees from the NPC's heading, run one AI pass and three facing ticks; assert the NPC's yaw and position never change and its ability launches on the first pass (the `npc_on_sequence` helper of `facing_gate.rs`).
3. Test `a_rooted_body_does_not_chase_out_of_range`: player at 40 m; after 10 AI passes and movement ticks the position is unchanged.
4. Control: the same fixture without `body_set` still turns first and defers (proves the test reaches the guarded code).

**Test.** Revert proofs (commit body): remove the `turn_toward` guard, step 2 fails on yaw; remove the `defer_until_facing` guard, step 2 fails on the 180-degree launch; remove the `fight_target.rs` change, step 3 fails.

**Lane, in order.** For each of `cimmeria-entity`, `cimmeria-cell-combat`, `cimmeria-cell`: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`; `pwsh tools/build-lane/lane.ps1 cargo clippy -p <crate> --all-targets -- -D warnings`. Then `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-entity rooted_body`; `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell rooted_body`; then each crate whole once.

**Acceptance.**

- D29-1: a rooted body's yaw and position never change in Fighting, from four directions.
- D29-2: it fires on the first pass in every direction (no aim defer).
- D29-3: non-rooted NPCs are unchanged (control test, and the existing `facing_gate*` and `turn_rate` tests pass).
- D29-4: every `.is_stationary` read is listed in the report as changed or left, with the reason.
- D29-5: the gameplay doc paragraph says rooted, RECONSTRUCTED 360-degree attacks, D-NM35 open.

### NM-A28 Tests for the A4 synchronization checks (her § 9.2)

- `Host: windows`. Agent: testing-validation-engineer. Wave: H1. Status: BlockedDependency (#2135, wave A4, merged). Depends: NM-A15, A16, A17 on main.
- Branch `npc-combat-master/a28-a4-checks`, worktree `nm-a28` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a28-a4-checks nm-a28`), its own PR to `main`. `<wt>` = `nm-a28`, `<int>` = `main`, `<ID>` = `NM-A28`.
- Commit subject: `test(cell): cover the per-ability scheduling checks (NM-A28)`.
- Test type: unit (cell harness, paused time). Docs row: Analysis, new `worknotes/nm-a28-checks.md`.
- Rules: Rules block R. Crate: `cimmeria-cell` (tests only; a defect found is reported, not fixed).

**Goal.** Her § 9.2 lists what A4 must guarantee. For each check, find the test A4 added, or add one. A check with no test is not `Automated tests passed` (contract C17 stage 5).

**Steps.**

1. Read `work-packets-a3.md` § NM-A15, A16, A17 (their acceptance) and the tests #2135 added (`git show --stat <merge sha>`).
2. Worknote table, one row per check: (1) cooldown honoured; (2) a preparation animation is not cut off by the next cast; (3) a new cast does not overwrite one in flight; (4) damage never lands before the hit time; (5) a projectile hit is applied once; (6) an interrupt (stun, target death) cancels the pending hit; (7) no effect or damage after the NPC dies; (8) the NPC does not stall (a cast follows within one floor interval of the cooldown ending). Columns: check, existing test (file::name) or `none`, new test name, evidence class.
3. For each `none`, add a test in new `crates/cell/src/cell/service/tests/npc_ai/a4_checks.rs` (under 300 lines; split to `a4_checks_death.rs` if needed). A test that fails today stays `#[ignore = "NM-A28: <defect>"]`, and the defect goes to the report's Open items for an NM-G05 cut.

**Test.** Each new test that passes must fail when the guard it covers is removed (scratch edit, restore); record each revert proof in the commit body.

**Lane, in order.** fmt, clippy, `cargo nextest run -p cimmeria-cell a4_checks`, then the whole crate, all through `pwsh tools/build-lane/lane.ps1`.

**Acceptance.**

- A28-1: all eight checks have a row with a test or an ignored test and a defect.
- A28-2: every new passing test has a revert proof.

### NM-T08 Older yaw-path docs agree with NM-T01 and NM-T04 (docs)

- `Host: windows`. Agent: documentation-writer. Wave: H1. Status: BlockedDependency until the wave-H0 PR merges, then Ready. Depends: wave H0 merged.
- Branch `npc-combat-master/t08-yaw-doc-sync`, worktree `nm-t08` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/t08-yaw-doc-sync nm-t08`), its own PR to `main`. `<wt>` = `nm-t08`, `<int>` = `main`, `<ID>` = `NM-T08`.
- Commit subject: `docs: older yaw-path docs follow NM-T01 and NM-T04 (NM-T08)`.
- Test type: docs-only. Docs row: Analysis and Protocol (`docs/protocol/position-updates.md`); list the doc-update-map rows touched in the PR body.
- Rules: Rules block D, with rule 2 widened to exactly the eight files of steps 1-8 (five of them outside this folder; in `addendum-4-disposition.md` only the § 1 body) and the one line of T08-4 in `re/remote-yaw-filter.md`.

**Goal.** Wave H0 recorded the client's remote yaw path (NM-T01, `re/remote-yaw-filter.md`) and the remote locomotion path (NM-T04, `re/movement-rotation-integration.md`). Older docs still contradict them; T01 lists them under "Docs that disagree with this record". NM-T06 must not read a contradicting doc. New RE is out of scope: every edit copies a finding, its evidence class and its status label from the H0 record it cites, and links it.

**Steps.** In each file, change only the named claim, add the link, and keep CRLF.

1. `docs/protocol/position-updates.md`: the frame-layout yaw offset `+0x28` (is `+0x24`); "damping factor < 1.0" at `DAT_01816a84` (is 2.0; `DAT_01903cd4` = 0.33333); the yaw "clamp" (is a single fold by 0x4001, no clamp); replace the formula at about line 427 with the one in `re/remote-yaw-filter.md` Q2. Check the summary table row "Direction smoothing" against Q2 and Q3. Cite remote-yaw-filter.md Q2 (and § Frame layout for the offset).
2. `docs/client/limits/timing.md` rows 17-18, and `docs/analysis/npc-combat-master/re/client-combat-timing.md` line 14: the 0.1 to 1.0 s render delay belongs to the unused BW filter, not to remote NPCs (remote-yaw-filter.md Q3). Rows 22-23 already agree; leave them.
3. `docs/reverse-engineering/findings/client-entity-capacity.md`: answer its open question on the filter class: `USGWAvatarFilter` for mobs and players (remote-yaw-filter.md § The classes and who builds them).
4. `docs/reverse-engineering/findings/straegis-titan-animation-path.md`: `RotationRate` occurs in `SGWGame.u` only inside the `PawnRotationRate` AnimNode variable; no `SGWGame.u` class overrides `RotationRate` (remote-yaw-filter.md Q5).
5. `docs/analysis/npc-combat-master/re/titan-restoration.md`: at the NX-32d bullet (line 14), answer (a) (line 100) and U5 (line 127), add: narrowed by NM-T01 Q5, STRONGLY INFERRED that the client does not turn a remote pawn at `RotationRate`; the turn it draws is `SGWAvatarFilter`'s extrapolation of the yaw rows (remote-yaw-filter.md Q3), neither a snap nor a RotationRate turn. U5 stays open until the NM-V07 lab grid confirms it. At U2, link the default-tree conflict: [turning-creatures.md § 2.15](../registry/turning-creatures.md#215-templates-79-and-1570-straegis-titan-walker-multi-legged).
6. `docs/reverse-engineering/findings/horden-assets.md`: H4 is closed for the filter path: `SGWAvatarFilter::Output` writes `Actor.Velocity` every frame, so BlendBySpeed sees the moving speed (movement-rotation-integration.md § 1.1; ORIGINAL CLIENT VERIFIED for Output, the Input side per remote-yaw-filter.md Q2). At H1, add the same § 2.15 default-tree link as step 5.
7. Each of steps 1-6 that names a line number: match on the text; line numbers are from origin/main at `763010efc`.
8. `docs/analysis/npc-combat-master/addendum-4-disposition.md` § 1 body only: replace the preliminary inference with a two- or three-sentence summary of `provenance/uat-2026-12-01.md` and a link to it. Keep the § 1 heading text unchanged: `provenance/uat-2026-12-01.md` links to its anchor.

**Acceptance.**

- T08-1: each of the eight files carries the corrected claim with a link to the H0 record and that record's evidence class and status label. No new evidence and no changed status label beyond what the cited H0 record states.
- T08-2: `git grep -n "damping factor < 1.0\|+0x28  int      yaw" -- docs/protocol/position-updates.md` returns nothing; every `U5` hit in `re/titan-restoration.md` cites NM-T01.
- T08-3: every relative link and anchor in the eight files resolves; the anchor `#1-deployment-provenance-of-the-2026-12-01-uat-her--3-preliminary` still exists; zero bare LF in each file.
- T08-4: the "Docs that disagree with this record" section of `re/remote-yaw-filter.md` gets one line: "Reconciled by NM-T08 (link)." (the ninth file edit, that line only).
