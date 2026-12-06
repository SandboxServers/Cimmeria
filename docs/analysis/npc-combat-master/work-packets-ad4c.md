# NPC combat master: addendum 4 packets, part 3 (wave H4, C4 addition, gated H5, lab runs, contract C17, amendments)

> Part 1 (summary, priorities, rules blocks D and R, the common rules, waves H0 and H1): [work-packets-ad4a.md](work-packets-ad4a.md). Part 2 (waves H2, H3): [work-packets-ad4b.md](work-packets-ad4b.md). Disposition: [addendum-4-disposition.md](addendum-4-disposition.md). Her text: [evidence/lomiada-addendum-2026-12-01.txt](evidence/lomiada-addendum-2026-12-01.txt) (trailing spaces removed, otherwise verbatim).

## Contract C17: the ten verification stages (her § 20)

C17 supersedes rule 8 of contract C16 (the seven milestones, [work-packets-r3a.md](work-packets-r3a.md)); rules 1-7 of C16 stay.

1. Ten stages, each its own column, in this order: (1) Research complete; (2) Original asset verified; (3) Original behaviour statically verified; (4) Implementation complete; (5) Automated tests passed; (6) Offline package validation passed; (7) Client patch successfully loaded; (8) Deployed to the test environment; (9) Actual gameplay observed; (10) Manual UAT accepted.
2. A cell holds the date and a link to its evidence (a PR, a report, a lab result file, a tester's note), or `n/a` with the reason (for example stage 6 and 7 when no client patch is involved), or is blank. Never one combined label such as "done" or "complete".
3. Stage 8 names the release tag and the NM-P01-style evidence that the build was deployed. Stage 9 needs the original client and a lab result file or a tester's recording; CI, live-DB tests and pinning tests never fill it. Stage 10 needs a tester (Lomiada or the owner) and their words.
4. A row whose stage 9 or 10 found unacceptable gameplay stays open, whatever stages 1-8 say, and its issue becomes an NM-G05 cut.
5. Every wave report, NM-G01, NM-M02 and every per-NPC audit carries the ten columns. Packet counts are reported only as ledger work, never as a gameplay percentage.

## Contract C15 amendment: ten asset-search classes (her § 6)

Every search result in a census, a dossier or a known-limitation row takes exactly one of: `confirmed original asset`; `original asset in another distribution` (name the distribution); `available but incorrectly bound`; `available but not activated`; `incompatible with the current body or client build`; `not found by the searches performed`; `not searched exhaustively`; `confirmed missing from the inspected sources`; `reconstructed`; `unresolved`. The C15 search fields stay (tree, terms, tool). `Known limitation` needs `not found by the searches performed` or `confirmed missing from the inspected sources` with every tree of NM-C15b listed.

## Wave H4: audit method, matrices, health-bar evidence, realistic sites (P3, P5)

Every packet ships its own PR to `main` (`<int>` = `main`). Merge order: NM-M01 before M02 and M03; O04 and F08 any time.

### NM-O04 Per-observer health-bar colour in the client (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: H4. Status: Ready. Depends: none.
- Branch `npc-combat-master/o04-healthbar-colour`, worktree `nm-o04` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/o04-healthbar-colour nm-o04`). `<wt>` = `nm-o04`, `<ID>` = `NM-O04`.
- Commit subject: `docs(re): how the client colours an NPC's health bar per player (NM-O04)`.
- Test type: none (RE, docs). Docs row: Analysis, new `re/healthbar-colour.md`.
- Rules: Rules block D.

**Goal.** Her § 11: green for an NPC I may fight, red for one fighting me or claimed by me, grey for one another player has claimed; aggro is not ownership and faction does not change. Inputs: `re/target-frame-causes.md`, `re/target-frame-portrait.md` (D-NM11), the tap properties of NM-O01.

**Steps.** In `re/healthbar-colour.md`: (1) every client path that picks a health-bar or nameplate colour (target frame, nameplate, party frame), with the inputs it reads (faction, alignment, `tappedEntity`, `tappedSquad`, combat state, a Lua or CEGUI property); (2) whether any input is per observer (differs between two players looking at the same NPC) and how it reaches the client; (3) whether grey (tapped by another) exists as an original state, with the colour constants or image names; (4) the server data that would select each colour without a patch; (5) a verdict for D-NM38: `no patch needed` (name the property) or `patch needed` (name the function and the change, D-NM29 applies).

**Acceptance.** O04-1: steps 1-4 answered or UNRESOLVED with the searches made. O04-2: step 5 gives one verdict.

### NM-M01 Per-NPC audit method, template and contract C17 adoption

- `Host: windows`. Agent: documentation-writer. Wave: H4. Status: Ready. Depends: none.
- Branch `npc-combat-master/m01-audit-method`, worktree `nm-m01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/m01-audit-method nm-m01`). `<wt>` = `nm-m01`, `<ID>` = `NM-M01`.
- Commit subject: `docs(npc): the per-NPC audit method and template (NM-M01)`.
- Test type: docs-only. Docs row: Analysis, new `npc/audit-template.md` and `npc/README.md`.
- Rules: Rules block D.

**Goal.** Her § 5 and § 23 item 7: every combat NPC gets one audit with the same fields, so nothing is skipped and the result is comparable.

**Steps.**

1. `npc/audit-template.md` (under 250 lines): sections and fields for § 5.1 identity and original role; § 5.2 appearance and equipment; § 5.3 animation inventory with her 14 fields per clip (list them from `evidence/lomiada-addendum-2026-12-01.txt` § 5.3 verbatim); § 5.4 abilities (with the NM-A29 execution type and timing source); § 5.5 sound; § 5.6 effects (with attach point and end event); § 5.7 stats and their source (test variants apart, D-NM14); turning and locomotion (NM-T03a, T03b rule); aggro presentation (NM-S02 row); § 5.8 issue rows (evidence, cause, fix, packet, verification, result); the ten C17 columns; a completion disposition that cannot be blank. Each field names its evidence class and C15 class.
2. `npc/README.md` (under 120 lines): the method. Order of work per NPC (dossier, then issue list, then implementation packets, then lab proof); where each input lives (registries, audits, RE files); how a dossier differs from the roster audits E01..E07 (those classify; a dossier completes); the P4 order of NM-D34 (ad4c § NM-D34); naming `npc/<name>-<template>.md`.
3. Map NM-D24's ScavDog dossier onto the template: list each field it lacks in the report's Open items (do not edit `npc/scavdog-76.md`).

**Acceptance.** M01-1: the template covers § 5.1-5.8, the 14 animation fields and the ten C17 columns. M01-2: the README states the method and the order. M01-3: the ScavDog gap list exists.

### NM-M02 Integrated per-NPC completion matrix

- `Host: windows`. Agent: packet-coder. Wave: H4. Status: BlockedDependency (NM-M01 and #2137 merged). Depends: NM-M01, E2 on main.
- Branch `npc-combat-master/m02-npc-completion`, worktree `nm-m02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/m02-npc-completion nm-m02`). `<wt>` = `nm-m02`, `<ID>` = `NM-M02`.
- Commit subject: `docs(npc): one completion row per combat NPC, ten stage columns (NM-M02)`.
- Test type: docs-only. Docs row: Analysis, new `registry/npc-completion.md` (split into `-1`, `-2` at 450 lines).
- Rules: Rules block D.

**Steps.** One row per `audit` row of `registry/roster-owners.md` (and its split files): template id, name, family, owner packet, audit or dossier link (or `none`), the ten C17 columns filled only from linked evidence (most will be stage 1 at most), the § 2 observation ids that concern it, and the disposition (`complete`, `open: <issue>`, `not started`). A header paragraph gives the count per stage, and the sentence "Packets are ledger work; this table is the gameplay measure."

**Acceptance.** M02-1: every `audit` row has exactly one matrix row. M02-2: no cell of stages 8-10 is filled without a release tag, a lab file or a tester's note.

### NM-M03 Mandatory scenario matrix (her § 20.1)

- `Host: windows`. Agent: packet-coder. Wave: H4. Status: Done (#2186). Depends: NM-M01.
- Branch `npc-combat-master/m03-scenarios`, worktree `nm-m03` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/m03-scenarios nm-m03`). `<wt>` = `nm-m03`, `<ID>` = `NM-M03`.
- Commit subject: `docs(npc): map every mandatory gameplay scenario to a test and a lab row (NM-M03)`.
- Test type: docs-only. Docs row: Analysis, new `registry/scenario-matrix.md`.
- Rules: Rules block D.

**Steps.** One row per scenario of her § 20.1 (34 rows, verbatim names from the evidence file): the automated test that covers the server side (file::name from `git grep`, or `none`), the lab row that covers the client (NM-V00..V07, G04 row id, or `none`), the packet that will add a missing one, and the ten C17 columns. A scenario with no lab row gets a proposed V07 or G04 row in an appendix for the orchestrator.

**Acceptance.** M03-1: 34 rows, each with a test or `none` and a lab row or `none`. M03-2: every `none` names the packet or the proposed row.

### NM-F08 Realistic encounter site registry

- `Host: windows`. Agent: packet-coder. Wave: H4. Status: Ready. Depends: none.
- Branch `npc-combat-master/f08-encounter-sites`, worktree `nm-f08` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/f08-encounter-sites nm-f08`). `<wt>` = `nm-f08`, `<ID>` = `NM-F08`.
- Commit subject: `docs(npc): real-world encounter sites for combat validation (NM-F08)`.
- Test type: docs-only. Docs row: Analysis, new `registry/encounter-sites.md`.
- Rules: Rules block D.

**Goal.** Her § 19: the Debug Area proves single NPCs on flat ground; combat must also be validated on real terrain, navmesh, collision and groups.

**Steps.** From the seed spawn files (`db/resources/Worlds/Seed/spawnlist*.sql`, not the `debug_area*` files) pick sites: at least one per family of `registry/roster-owners.md` that has a world spawn; prefer groups of 3 or more, slopes, cover, doors and narrow paths. One row per site: world id and name, spawn ids, templates, why it is realistic (terrain, cover, group size), navmesh present (`data/navmesh` file name), the lab steps to reach it (a `.goto` or teleport command already in `docs/`), and which § 20.1 scenarios it can exercise. No coordinates beyond the seed values.

**Acceptance.** F08-1: at least one site per family with a world spawn, or the family listed as `no world spawn`. F08-2: each site names its scenarios.

## Wave C4 addition

### NM-C15b Historical-client census beyond the Editor-download tree

- `Host: windows`. Agent: packet-coder. Wave: C4. Status: Done (#2185). Depends: NM-C15a.
- Branch `npc-combat-master/c15b-historical-census`, worktree `nm-c15b` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c15b-historical-census nm-c15b`), integration branch `npc-combat-master/c4-integration`. `<wt>` = `nm-c15b`, `<int>` = `c4-integration`, `<ID>` = `NM-C15b`.
- Commit subject: `docs(npc): census of the launcher install and other historical sources (NM-C15b)`.
- Test type: docs-only. Docs row: Analysis, new `registry/asset-census-historical.md`.
- Rules: Rules block D.

**Goal.** Her § 6: search every historical source before any `Known limitation`. NM-C15a covers the Editor-download tree.

**Steps.**

1. One section per source: the launcher install `C:\Users\Steve\source\projects\SGW\Client\game`; any other build under `C:\Users\Steve\source\projects\SGW\` (list the folders; read names only); the legacy Python server (`deprecated/python/`); the legacy DB dumps under `external/` (`not-searched: external/ absent` if empty); the seed history (`git log --all --stat -- db/resources/` for deleted NPC rows). For each: build or distribution identity, provenance, package count, version differences from the QA build (file names and sizes that differ, three examples at most per class), compatibility notes, search coverage, missing or unreadable files.
2. For every row of `worknotes/known-limitation-audit.md` and every `client-patch-requirements.md` § 3 row, re-run the search in each source with the NM-D33 recipe and give the new C15 class (ten classes above).
3. A summary table: rows whose class changed, and the packet that should pick each up.

**Acceptance.** C15b-1: every source has its section. C15b-2: every known-limitation row has a C15 class from the ten. C15b-3: changed rows name a packet.

## Gated packets (H5): cut or re-specced at their gate

Each is a placeholder with a fixed scope, gate and decision. When the gate opens the orchestrator dispatches the architect, who rewrites the section in place with files, steps and tests (rule 11), then the packet runs like any other. Each ships alone.

| Id | Title | Agent at run | Gate | Decision | Acceptance outline |
|---|---|---|---|---|---|
| NM-T06 | Turning fix specification | architect | NM-T01, T02, T03a, T03b, T04 and P01 merged | D-NM34 (server-only or client patch) | names the row shape per body class (T03b rule table), the files, the test that replaces T05's pins, and the V07 rows that accept it |
| NM-T07 | Turning implementation | rust-gameserver-dev (server) or the K-track patch flow (client) | NM-T06 merged; D-NM34 answered | none further | T05 tests updated with a revert proof; V07 after-run; no tick-rate change |
| NM-S03 | Aggro presentation implementation | packet-coder | NM-S02 merged | D-NM39 for rows with no evidence | tests: fires once on entering combat (S03-1), never per tick (S03-2), not on a target move (S03-3), resets on combat end (S03-4), entering versus already in combat (S03-5), peaceful NPCs never present (S03-6); seeds only |
| NM-D25 | ScavDog implementation list | architect | NM-D24, T04, V00 results | none | one packet per remaining ScavDog issue, then V05 |
| NM-D27 | Beacon reconstruction specification | architect | NM-D26 merged; A12b-4 lab-load result | D-NM40 | the beam, circles, telegraph and end events per the D26 design; patch 019 path kept |
| NM-D28 | Beacon reconstruction | packet-coder or the K-track patch flow | NM-D27 merged | none further | tests per D27; lab row in V05-style run |
| NM-D34 | Per-NPC audits, rolling | documentation-writer, one NPC per packet | NM-M01 merged | none | one `npc/<name>-<template>.md` per packet, in the P4 order: Straegis Titan, Straegis Fighter, Ashrak, BattleWalker, NID Guard, Prisoner Retrieval Unit, then by family of `registry/roster-owners.md`; each updates nothing else (the orchestrator updates M02) |
| NM-O02 | Encounter ownership design | architect | NM-O01 merged | D-NM36, D-NM37 | `design/encounter-ownership.md`: the rule, release conditions, threat kept separate, kill credit, loot, groups, the edge cases of her § 10.3 one row each |
| NM-O03 | Ownership implementation | rust-gameserver-dev | NM-O02 merged; D-NM36, D-NM37 answered | none further | re-specced 2026-12-06 into NM-O03a..h ([work-packets-o03.md](work-packets-o03.md)) |
| NM-O05 | Health-bar colour implementation | rust-gameserver-dev (server) or the K-track patch flow | NM-O04, O03 merged | D-NM38 if a patch; D-NM29 owner review before shipping | `design/health-bar-colours.md`; tests per colour and observer; V06 |

### NM-D34 follow-ups (Rule-11 amendments)

Rule 11: a later amendment wins. The architect cuts of 2026-12-01 follow. Merged: first batch Titan 79 (#2191, `npc-combat-master/d34-straegis-titan`); second batch Straegis Fighter 78 as NM-D34b-F1..F4 (#2193); follow-ups 79a, 79b, 79c, 79e-1 and 79f (wave TF1, #2192), 79d (#2194) and 79e-2 (#2196). Docs and RE packets were read, not run; 79e-2 is server code and seeds, TEST ONLY / NOT TESTED LIVE. The `Spec:` paths below name architect cut files that were scratch files and are not in git; the packet content is the paragraph itself and the reports in `.claude/reports/npc-combat-master/`.

**First batch (Titan 79).**

> **NM-D34 (rolling), first batch: Straegis Titan 79.** Cut 2026-12-01 into NM-D34-T1..T4, serial, on one branch `npc-combat-master/d34-straegis-titan` (worktree `nm-d34`), one file `npc/straegis-titan-79.md`, one PR. Spec: `.claude/reports-scratch/NM-D34-cut.md` (copied into `worknotes/nm-d34-titan-cut.md` by the orchestrator if it should be committed). Each later NPC in the P4 order gets its own architect cut on the same pattern. Most NPCs will need two packets, not four, because their evidence is thinner. The orchestrator updates the M02 row and the `npc/README.md` Dossiers index after the merge. D34 packets edit neither.

**Second batch (Fighter 78).**

> **NM-D34 (rolling), second batch: Straegis Fighter 78.** Cut 2026-12-01 into NM-D34b-F1..F4, serial, on one branch `npc-combat-master/d34-straegis-fighter` (worktree `nm-d34-fighter`), two files (`npc/straegis-fighter-78.md` and `npc/straegis-fighter-78-animation.md`), one PR. Spec: `.claude/reports-scratch/NM-D34b-cut.md`. Lineup 1567 and pet 350 (the same body) get pointer rows only. The orchestrator updates the M02 rows for 78, 1567 and 350 and the `npc/README.md` Dossiers index after the merge. D34b packets edit neither.

**Titan follow-ups (wave TF1: 79a, 79b, 79c, 79e-1, 79f; wave TF2: 79d, 79e-2).**

- NM-D34-79a:

> **NM-D34-79a, Titan dossier server-code corrections (docs-only).** Wave TF1, first packet. Branch `npc-combat-master/d34-79a-code-corrections`, worktree `nm-d34-79a`, integration branch `npc-combat-master/d34-titan-followups`. It edits only `npc/straegis-titan-79.md`. Spec: `.claude/reports-scratch/NM-D34-79a-cut.md`.

- NM-D34-79b:

> **NM-D34-79b, Titan client-data scan (RE, docs-only output).** Wave TF1. Branch `npc-combat-master/d34-79b-client-scan`, worktree `nm-d34-79b`, integration branch `npc-combat-master/d34-titan-followups`. It writes a new `re/titan-client-data-scan.md` and edits nothing else. Spec: `.claude/reports-scratch/NM-D34-79b-cut.md`.

- NM-D34-79c:

> **NM-D34-79c, Titan asset re-verify (RE, docs-only output).** Wave TF1. Branch `npc-combat-master/d34-79c-asset-reverify`, worktree `nm-d34-79c`, integration branch `npc-combat-master/d34-titan-followups`. It writes a new `re/titan-asset-reverify.md` and edits nothing else. Spec: `.claude/reports-scratch/NM-D34-79c-cut.md`.

- NM-D34-79e-1:

> **NM-D34-79e, Titan damaged-phase effects and loop cleanup.** Split into 79e-1 (RE, wave TF1, Ready) and 79e-2 (implementation, wave TF2, BlockedDependency on 79e-1; re-cut by the architect at its gate). 79e-1: branch `npc-combat-master/d34-79e1-phase-effects-re`, worktree `nm-d34-79e1`, integration branch `npc-combat-master/d34-titan-followups`; it writes `re/titan-phase-effects.md`. Spec: `.claude/reports-scratch/NM-D34-79e-cut.md`.

- NM-D34-79f:

> **NM-D34-79f, Titan dossier sync (docs-only).** Wave TF1, last packet, BlockedDependency on 79a, 79b, 79c and 79e-1 merged into the integration branch. Branch `npc-combat-master/d34-79f-dossier-sync`, worktree `nm-d34-79f`. It edits `npc/straegis-titan-79.md` and `npc/straegis-titan-79-animation.md`. Spec: `.claude/reports-scratch/NM-D34-79f-cut.md`.

- NM-D34-79d:

> **NM-D34-79d, Straegis original-data re-verify (docs-only).** Wave TF2. Ready: NM-C15b merged (#2185), and TF1 merged (#2192). Agent: game-archaeology-specialist. Branch `npc-combat-master/d34-79d-original-data`, worktree `nm-d34-79d`, from main; it ships alone as one PR. It writes a new `re/straegis-original-data.md` and edits only the Titan dossier rows it settles (§ 1 identity and rank, § 4 selection, § 7 original values, § 10 T79-20/22/23, § 13 T79-20/22/23, Rank and Original template identity). It edits the placement rows only if it finds a server spawn value. Spec: `.claude/reports-scratch/NM-D34-79d-cut-2.md`.

- NM-D34-79e-2:

> **NM-D34-79e-2, Titan damaged-phase effects (route R2, server-only; deviates from the titan-restoration client-patch mapping).** Wave TF2. Ready: 79e-1 merged (#2192) with verdict R2. Split into **79e-2a** (data: event sets 1555 and 1556, sequences 3035 and 3036 on `KIS-SA_Effect_Target` with `pfx1` HeartD and IdleD, `pfx1Socket=Origin` and `pfx1LifeSpan=8.0`; two `SequenceOverride` entries; a live-DB test) and **79e-2b** (server: `titan/phase_effects.rs`, which re-sends both sequences every 5 s while in D and stops on `on_reset`; unit tests; dossier rows T79-13 and T79-18). Both are packet-coder packets, run serially on branch `npc-combat-master/d34-79e2-phase-effects` (worktree `nm-d34-79e2`) from main, and ship as one PR. Lab rows L1-L9 are owed and gated on the user's yes. NM-K04 keeps T79-12, and R4 (K03/K04) is the fallback. Spec: `.claude/reports-scratch/NM-D34-79e2-cut.md`.

**The NM-V07 amendment** is V07-12 in the NM-V07 row list below. The deduped § 13 rows of the Titan dossier name NM-V07 (T79-08), NM-V03 (T79-17), NM-E13 (T79-21) and NM-V02 (T79-25).

## Lab packets (V5, V6, V7)

Common rules for the three, in addition to the Rules block D items 1, 6 and 10: orchestrator-run with the lab-uat skill; the user's yes for this run quoted with its time in the result file, else return `blocked lab-not-approved`; a lab lease for the run; game-driving through a Haiku `lab-driver`; every driver claim verified against the server log and the packet tap; no code changes during the run; never the lab-server MCP against the colo (D-NM21); record the server commit, client build and every loaded patch id in the result file (C14); a failing row becomes an NM-G05 cut with a retest row. Result files go under `docs/analysis/npc-combat-master/lab/` and ship as one docs PR per run. Contract C17: a passing row fills stage 9 only.

### NM-V05 ScavDog proof run

- `Host: windows`. Agent: orchestrator with lab-driver. Wave: V5. Status: BlockedDependency (NM-D25's packets merged) and BlockedDecision (the user's lab yes). Depends: NM-D25, V00, K05 if D25 names it.
- Result file: `lab/nm-v05-results.md`. Commit subject: `docs(npc): ScavDog proof run results (NM-V05)`.

**Rows.** V05-1 idle to aggro, the reaction plays once; V05-2 standing turn of 90 and 180 degrees, graded `natural`, `stepped`, `snap` or `slide`; V05-3 pursuit start, a turn while running, pursuit stop; V05-4 every ScavDog attack: animation, sound, effect and damage land together (packet tap timestamps against the effect row); V05-5 hit reaction; V05-6 death and effect cleanup; V05-7 leash and reset; V05-8 respawn. Each row: what was seen, the evidence (screenshot path, tap rows), grade, C17 stage 9 date.

### NM-V06 Two-client ownership and health-bar run

- `Host: windows`. Agent: orchestrator with two lab-drivers (one per client; the lab runs up to 5 clients per daemon). Wave: V6. Status: BlockedDependency (NM-O03, O05 merged) and BlockedDecision (the user's lab yes). Depends: NM-O03, O05.
- Result file: `lab/nm-v06-results.md`. Commit subject: `docs(npc): two-client ownership and health-bar results (NM-V06)`.

**Rows.** Her § 10.1 and § 11.2 scenario, both views, against OWNER DECISION D-NM63 (2026-12-06): V06-1 player A hits first and owns (server log `encounter_tapped`); the colour half (A red, B grey) waits on AD5-2 and is skipped until it is answered; V06-2 B's damage does not take ownership; V06-3 the final blow by B gives A the kill XP and the loot, and B only mission-step credit (in range, on the step); V06-4 the NPC attacks B (aggro without ownership); V06-5 A dies while the NPC fights on: ownership stays with A (item 5); the NPC leashes: ownership clears for both (item 8); V06-6 A and B in one squad: both credited, XP split, loot per the squad loot mode.

### NM-V07 Client-visible turning grid

- `Host: windows`. Agent: orchestrator with lab-driver. Wave: V7. Status: BlockedDecision (the user's lab yes). Depends: none for the baseline run; NM-T07 for the after-run.
- Result files: `lab/nm-v07-baseline.md` (before T07), `lab/nm-v07-after.md`. Commit subject: `docs(npc): client-visible turning grid, <baseline|after> (NM-V07)`.

**Rows.** For each body class of NM-T03b present in the Debug Area (a Jaffa or human soldier, ScavDog, the Ancient Drone, the Twilla Tree), each of her § 7.4 scenarios: V07-1 45 degrees, V07-2 90, V07-3 180, V07-4 repeated direction changes, V07-5 tracking a moving player, V07-6 circling, V07-7 running past, V07-8 pursuit start, V07-9 pursuit stop, V07-10 target switch, V07-11 leash return. Grade each `natural`, `stepped`, `snap`, `slide` or `no turn` (the Twilla must be `no turn`); add the packet-tap yaw rows for the same seconds so the grade can be compared with NM-T05's trace. The after-run passes only if no row is `stepped`, `snap` or `slide`.

> **V07-12, the Straegis Titan 79 (walker; spawn 14320).** Same procedure as V07-2, -3, -5 and -6: a remote witness watches the Titan turn to a target that moves 90 and 180 degrees around it. Record the yaw from the packet tap against the rendered facing, at the server turn-rate cap. Result: not tested. D-NM34 governs any fix; this row only measures.

## Amendments to existing packets

Rule 11: each amendment below wins over the older section. The orchestrator gives the packet-coder both sections. The files these rows live in are not edited here (several are open in #2135 and #2137).

| Packet | Section | Amendment |
|---|---|---|
| Dispatch rule 7 | `work-packets.md` § Dispatch rules | NM-V05, V06 and V07 join the lab exceptions, each with the user's yes per run and a lease. |
| Dispatch rule 12 | `work-packets.md` § Dispatch rules | Wave H0 and NM-T05, D29 come first among the waves this addendum adds; the existing order stands otherwise. |
| NM-V01 | `work-packets-v.md` | Add V01-7: for one ability of each attack type in `registry/ability-execution.md` present in the Debug Area, correlate the cast animation, sound, effect and damage through `cast_trace` and `effect_seq` rows and record the offsets. |
| NM-V02 | `work-packets-v.md` § NM-V02 | V02-1 ("a half circle rotates with no snap") no longer accepts turning: it records the grade only. Turning acceptance is NM-V07's after-run. |
| NM-V04 | `work-packets-v.md` | Run at least one NM-F08 site as well as the Debug Area. |
| NM-G01 | `work-packets-g.md` § NM-G01 | The coverage matrix carries the ten contract C17 columns instead of the seven C16 milestones. |
| NM-G03 | `work-packets-g.md` § NM-G03 | Include one NM-F08 site per family that has one. |
| NM-G05 | `work-packets-g.md` § NM-G05 | Takes cuts from NM-A28's ignored tests, from V05..V07 failures and from any C17 row whose stage 9 or 10 found unacceptable gameplay. |
| NM-K07 | `work-packets-k2.md` § NM-K07 | Its lab rows run with NM-D29 merged and check the TopPlayback attacks against players at four bearings; the tree must not turn. |
| NM-K08, NM-D17 | `work-packets-k2.md` § NM-K08, `work-packets-gate2.md` § NM-D17 | Add the rows NM-D31 step 6 lists (hover idle, turning, locomotion). |
| NM-D10 | `work-packets-d2.md` § NM-D10 | Depends on NM-D32. A bolt only for abilities its closing table marks `bolt`. |
| NM-D14 | `work-packets-d3.md` § NM-D14 | Depends on NM-D33. Proceeds only if its disposition is `not found`; otherwise wait for D-NM41. |
| NM-A14 | `work-packets-a2.md` (pipeline doc, done) | NM-A29 links its execution types from the pipeline doc; no rework of A14. |
| NM-A27 | `work-packets-r3d.md` § NM-A27 | Test one ability per attack type of `registry/ability-execution.md`, not one generic ability. |
| NM-C09b | `work-packets-c4.md` § NM-C09b | Results also land in the NM-M02 matrix's sound column via the orchestrator. |
| NM-C15a | `work-packets-c4.md` § NM-C15a | Use the ten C15 classes above for every row. |
