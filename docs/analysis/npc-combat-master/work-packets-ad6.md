# NPC combat master: work packets, addendum 6

> Type: reference (work packets). Audience: packet-coder, packet-reviewer, orchestrator. Last updated 2026-12-07 at `ecb15108a` (wave states: A6-1..A6-4 Done; the review follow-ups are wave A6-6 in [work-packets-ad6b.md](work-packets-ad6b.md)). Companions: [README.md](README.md) (ledger), [addendum-6-disposition.md](addendum-6-disposition.md), [owner-decisions.md](owner-decisions.md), [RESUME.md](RESUME.md). The draft lab scope sheets for NM-V05-3 and NM-V06 (cut section 3) are not created by NM-L06a; they are written when the owner asks for those runs (OD-9), and nothing here authorizes a lab run, signing or deployment.

The rules block R below is stated once and applies to every packet.

### 2.0 Waves, PR mode, merge order

| Wave | Packets | Gate | PR mode | Merge order |
|---|---|---|---|---|
| A6-1 Ledger | NM-L06a, L06b, L06c | now (first) | **one PR** from integration branch `npc-combat-master/a6-ledger` (worktree `nm-a6-ledger`); the three run serially on it | L06a, then L06b, then L06c; the PR merges before any other A6 PR touches README rows |
| A6-2 RE and records | NM-O07, D47, D48, D49, D24b, H12; tail NM-L06d | now; after A6-1 merges for the README rows; L06d after all six merge (met, #2275-#2280) | one PR per packet | any order; D24b after L06b (it edits `npc/scavdog-76.md` after L06b's cell fix); L06d last; all Done (#2275-#2280, #2294) |
| A6-3 Ownership and chase | NM-D46a, O06h, O06c, O06d, O06e, O06f | now | one PR per packet | O06h, then O06c, then O06d, then O06e, then O06f; D46a any time; all Done (#2281, #2287, #2289, #2293, #2295, #2282), wave fixes #2296 |
| A6-4 Server investigations | NM-S04a, S04b, B16a, B16b, E25 | now; S04b after S04a merges (met, #2284) | one PR per packet | S04a before S04b (both edit `aggro_cue_lifecycle.rs`); B16a before B16b (shared test module); otherwise any order; all Done (#2284, #2290, #2283, #2292, #2285), wave fixes #2296 |
| A6-5 Gated | NM-D46b, O06a, O06b, O06g, D28 (re-spec), E08 | each at its gate | each ships alone | D46b after D46a; O06a and O06b after the owner answers (O06b before O06a if both are approved: both edit `loot_rights.rs`) |
| Lab | NM-V05 (row V05-3 per § 3.1), V06 (§ 3.2), V14, V15 | the owner's yes per run (OD-9), then a lease | one docs PR per run | after session 2's result files merge |

Each wave gets one packet-reviewer at its boundary; A6-1 is reviewed as one PR.

### 2.1 Rules block R (copy above every packet section in `work-packets-ad6.md`; packet-coder skips CLAUDE.md)

- **R1 Host and shell.**
  - `Host: windows`. PowerShell 7 only, never Bash.
  - Begin every command with `Set-Location <worktree>;`.
  - Use absolute paths. `[IO.File]` calls take absolute paths; relative ones hit the main checkout.
- **R2 Build lane.**
  - Never run `cargo` directly; a hook refuses it.
  - Compiles: `pwsh tools/build-lane/lane.ps1 cargo <args>`.
  - Live-DB tests: `pwsh tools/build-lane/live-db-test.ps1 <filter>` (it reloads `sgw_<worktree>` from the seeds).
  - Run every lane call in the foreground and read its output. Do not rerun just to read.
- **R3 Lane order.**
  1. `lane.ps1 cargo fmt -p <crate>`
  2. `lane.ps1 cargo clippy -p <crate> --all-targets -- -D warnings`
  3. `lane.ps1 cargo nextest run -p <crate> <filter>`
  4. `lane.ps1 cargo nextest run -p <crate>`
  5. The live-DB set the packet names
  6. `lane.ps1 cargo nextest run -p cimmeria-test-support sentinel_lint` and `lane.ps1 cargo nextest run -p cimmeria-server target_scan`

  At most 5 fix rounds per check; then stop and report `failed`.
- **R4 Tests.**
  - Unit tests go in a sibling `tests.rs` or `<name>_tests.rs` (`#[cfg(test)] mod ...;`).
  - Live-DB tests are named `live_db_*` and start `let pool = require_db_or_skip!();` (`crate::test_support::require_db_or_skip`).
  - Every new test's doc comment says what reverting the change does to it.
  - **Revert proof:** edit the runtime change out (never `git stash`), run the test, copy the failing name and assertion into the report, then restore and rerun green.
  - Investigation-only tests say "TEST ONLY / investigation" and assert only harness facts, never the defect under study.
- **R5 File caps.** Soft cap 500 lines, hard cap 700. New files at most 400. The per-packet budgets are binding. Split along a natural seam (`mod.rs`, `policy.rs`, `tests.rs`).
- **R6 Seeds only.** Tables go in `db/resources/<Area>/Tables/`, rows in `db/resources/<Area>/Seed/`, with an `\ir` line in `db/database.sql`. No `db/scripts/*.sql` migration and no one-off UPDATE.
- **R7 Logging.**
  - Targets: `npc.ownership` for ownership; `npc_ai` for chase and separation.
  - Each row carries `event = "..."` and both entities with names (`entity_label`, `player_name`).
  - Levels: INFO for decisions, DEBUG for per-tick rows, WARN only for data faults.
  - NPC-only outcomes log at DEBUG.
- **R8 Docs.**
  - Files under `docs/` are CRLF. Write them with `[IO.File]::WriteAllText('<abs>', ($text -replace "`r?`n", "`r`n"), [Text.UTF8Encoding]::new($false))`, or Edit a file that is already CRLF.
  - Never hand-edit a `<!-- gen:NAME -->` block.
  - `docs/gameplay/npc-ai.md` changes net 0 (it is over the cap).
  - No client bytes, images or workbook content in git.
- **R9 Git.** Edit only the named files. Commit locally with the packet subject and these lines:

  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_015Wz3WhYcKj3JMefK5GHCXr
  ```

  No push, no `git stash`, no `git worktree prune`, no rebase.
- **R10 Labels.** Every doc or comment that states a rule carries a label: OWNER DECISION (id, date), RECOMMENDED (Lomiada, not confirmed), ARCHITECT RULING (id), PROPOSAL, RECONSTRUCTED, STRONGLY INFERRED, UNRESOLVED, or TEST ONLY / NOT TESTED LIVE. "Server send" is never written as "client played".
- **R11 Ownership separation.** Ownership never writes threat, target, assist or group-AI state. No `npc_ai` decision reads `EncounterOwnership`. Nothing about ownership is sent to a client except `CHAN_FEEDBACK` lines (D-NM38). No anti-tagging beyond D-NM63 (D-NM81).
- **R12 Report and return.**
  - Report path: `<worktree>\.claude\reports\npc-combat-master\<packet>-coder.md`. It holds the files changed with net lines, every lane call and its result, the revert proof, and anything left over.
  - Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`.
  - A stop condition returns `blocked` with the reason.
- **R13 Lab.** No packet in waves A6-1..A6-5 touches the lab, a lease, a client or the colo.

Worktrees: for each packet, ops runs `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a6-<id> nm-<id>`, where `<id>` is lowercase without `NM-`. The exception is wave A6-1, which uses `nm-a6-ledger`.

### Wave A6-1 Ledger reconciliation (server-only; docs)

#### NM-L06a README, RESUME, owner decisions

- `Host: windows`. Agent: documentation-writer. Wave: A6-1 (first). Commit subject: `docs(npc): reconcile the ledger with main after addendum 6 (NM-L06a)`. Test type: none (docs). Rules: R1, R8, R9, R10, R12, R13. Budget: README stays under its current length plus 60 lines (the packet table grows by 25 rows; move any prose a row replaces). RESUME at most 40 lines.
- **Server-only:** yes. **Lab:** no.

**Files**
- `docs/analysis/npc-combat-master/README.md`
- `RESUME.md`
- `owner-decisions.md`
- new `addendum-6-disposition.md` (at most 200 lines)
- new `work-packets-ad6.md` (this cut's § 2 packets, verbatim, with rules block R above each)

**Steps**
1. Apply § 4.1 (status changes) and § 4.4 (counts) to the README packet table and the count block (L29-41).
2. Add decision rows D-NM73..D-NM88 from § 1.2, plus RECOMMENDED rows for AD5-2.1-2.6, D-NM62 (a)-(d), D-NM61 and the ten OD-8 rows.
   - Each RECOMMENDED row's status reads "RECOMMENDED by Lomiada 2026-12-06; owner confirmation pending (BlockedDecision)".
   - Mark D-NM66 and D-NM71 "architect parameter (not an owner rule)".
3. Rewrite these README sections from § 4.2 and § 5:
   - "Remaining PRs" becomes "Remaining work": list it by category, not as a packet count;
   - "Critical path";
   - "Owner decisions ranked";
   - "Client patches owed".
4. `owner-decisions.md`:
   - header date 2026-12-06;
   - AD5-1 answered as D-NM63;
   - D-NM60 answered;
   - OD-9 records the 2026-12-06 grant for session 2 only;
   - add the § 5 ranked list.
5. `RESUME.md`: state at `152707c15`; the five waves; next actions; and the owner-decision batch from § 5.
6. `addendum-6-disposition.md`: one row per addendum paragraph (§§ 2-14), giving the decision id or packet, and the § 15 checkpoint items as a list owned by NM-L06c.

**Acceptance**
- L06a-1: every row in § 4.1 shows its new status with the PR number.
- L06a-2: the count block equals § 4.4.
- L06a-3: no README line calls ownership, tactics, cover or any NPC "complete" or "finished".
- L06a-4: every RECOMMENDED item names who must confirm it.

#### NM-L06b C17 registry, dossier cells, test-readiness

- `Host: windows`. Agent: documentation-writer. Wave: A6-1, after L06a, on the same branch. Commit subject: `docs(npc): C17 cells and test-readiness against main (NM-L06b)`. Test type: run `python tools/npc-roster/coverage_check.py --completion` before and after; it must pass. Rules: R1, R8, R9, R10, R12, R13.
- **Server-only:** yes. **Lab:** no.

**Files**
- `registry/npc-completion.md`
- `registry/test-readiness.md`
- `npc/straegis-fighter-78.md` § 11
- `npc/straegis-titan-79.md` § 11

**Steps**
1. `npc-completion.md`:
   - The stage counts stay 0 of 239 (§ 4.3).
   - Rename "Stage candidates (not filled)" (L284-292) to "Stage candidates and what each lacks" and copy the § 4.3 table into it.
   - Set "Last updated" to 2026-12-06 at `152707c15`.
2. Dossiers 78 and 79, § 11:
   - Replace "stage 1 filled at merge by the orchestrator" with: "Stage 1 blank: open research items <list>, per C17 rule 2 (NM-L06b, 2026-12-06)."
   - Build the list with Grep over the dossier for `not searched exhaustively|BD-L3|rolling|UNRESOLVED; same searches` and name each section that hits.
3. `test-readiness.md`:
   - Set "Last updated" to 2026-12-06 against `152707c15`.
   - Lines 129 and 134 stay as they are; they are correct: C14a's seed rows are on main through #2132.
   - Add: "#2204 is the V00 results record."
   - Move the rows of every packet merged since `af47a9ada` from waiting to merged (the § 4.1 list).
   - PB-3 (ScavDog proof, L417) stays waiting. Its blocker becomes "NM-D46a verdict; the owner's yes for V05 (OD-9)".

**Stop condition.** If a dossier section shows every item with a terminal C15 class (`not found by the searches performed` or `confirmed missing`) and no open packet, do not fill stage 1. Report it, and the architect rules on it.

**Acceptance**
- L06b-1: no C17 cell is filled.
- L06b-2: the two dossier lines are corrected.
- L06b-3: `coverage_check.py --completion` passes.

#### NM-L06c Scenario matrix, Worldforge crosswalk, checkpoint 2026-12-06

- `Host: windows`. Agent: documentation-writer. Wave: A6-1, after L06b. Commit subject: `docs(npc): scenario matrix, crosswalk and checkpoint 2026-12-06 (NM-L06c)`. Test type: none. Rules: R1, R8, R9, R10, R12, R13.
- **Server-only:** yes. **Lab:** no.

**Files**
- `registry/scenario-matrix.md`
- `registry/worldforge-crosswalk.md`
- new `checkpoints/2026-12-06.md` (at most 250 lines)

**Steps**
1. Scenario matrix:
   - Row 2 (aggro animation): automated column `NM-S03b` (#2262) and `NM-S03c` (#2267) test names (find them with `git grep -n "fn .*aggro_cue" crates`); lab column `NM-V14`.
   - Every row naming a packet merged in § 4.1 gets the PR number.
   - Stages stay blank.
2. Crosswalk:
   - Packet column: D25, D36, D37, D38, D39, A32, H08 and B15 become `Done (#PR)`; D34 stays rolling.
   - Every case stays UNTESTED. No runtime pass exists.
   - Add WF-SCAVDOG-001 → NM-D46a, NM-V05.
3. Checkpoint 2026-12-06: the § 15 template of the addendum, filled from this cut:
   - main `152707c15`;
   - release `v2026-12-01.2` (no campaign work since 2026-12-01 is released);
   - C17 counts (all 0, with the § 4.3 reasons);
   - reconciled counts (§ 4.4);
   - merged since `41ba304ee`, separated into automated and client-visible (client-visible: none merged; session 2 is running);
   - every unresolved addendum item, with its packet;
   - owner decisions (§ 5);
   - blockers to the first complete reference NPC (ScavDog: D46a, V00 route, KD_MOB payloads D48, V05, name D-NM15);
   - lab progress: session 2 briefs 01-06a have results files outside git; later ones are pending.

**Acceptance**
- L06c-1: the checkpoint leads with the C17 block (P6).
- L06c-2: no client-visible claim lacks a lab results file.

### Wave A6-2 RE and records (server-only; docs)

Shared for this wave:
- Agent: game-archaeology-specialist, unless named otherwise.
- Use the re-lookup skill order: repo docs, then the Ghidra MCP, then headless Ghidra. x64dbg only on the lab client, and that is out of scope here, so x64dbg is not used.
- The cooked client tree is the user's local copy, `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`. It is read-only, and no bytes leave it.
- Every search result takes a C15 class.

#### NM-O07 C2 property channel trace (AD5-2.4)

- `Host: windows`. Wave A6-2. Commit subject: `docs(re): trace the C2 property channel for an ownership indicator (NM-O07)`. Test type: none (RE). Rules: R1, R8, R9, R10, R12, R13.
- **Server-only:** yes (static RE). **Lab:** no. If a step can only be answered live, it is written as a proposed lab row and not run.

**Inputs**
- `design/ownership-presentation.md` (option B)
- `design/ownership-channels.md`
- `re/healthbar-colour.md` (NM-O04)
- `re/target-frame-causes.md`

**Output:** new `re/c2-property-channel.md`, at most 300 lines. It answers:
1. Where the client stores a property update whose key is not named (the handler, its container, and whether unknown keys are kept or dropped).
2. Whether Lua `getUnitProperty` (or its equivalent) reads that container for any key, with the function address.
3. Which keys at or above 10 are free in the client's own tables. Keys 5 and 6 are excluded: they feed hostility.
4. Whether the stock `onPropertyUpdated` is reachable. Note its misspelt variable, and say what a patch would need to replace.
5. Whether `Locked_Idle` and `Locked_Hover` (`CoreWidgets_2.imageset`) can be bound from Lua without a layout change.
6. A verdict line: `no-patch-possible`, `patch-needed: <function, change>` or `UNRESOLVED: <searches>`.

**Rule.** It allocates no key and gives no key any meaning; that is the maintainer's call (AD5-2.4).

**Acceptance.** Steps 1-5 are each answered with an address or a C15 class, and step 6 gives one verdict.

#### NM-D47 Beacon evidence review and map Kismet search (D-NM62)

- `Host: windows`. Wave A6-2. Commit subject: `docs(re): Straegis Beacon map Kismet and evidence review for D-NM62 (NM-D47)`. Test type: none. Rules: R1, R8, R9, R10, R12, R13.
- **Server-only:** yes. **Lab:** no.

**Inputs**
- `design/beacon-reconstruction.md` (§§ 3, 4, 7)
- `re/beacon-encounter.md` (its UNRESOLVED table)
- `re/beacon-circles.md`
- `re/beacon-emitter-end.md`
- `docs/reverse-engineering/findings/death-kismet-graph.md`
- Spawns 13304, 14346 and 14028, and the worlds they sit in

**Steps**
1. List the cooked maps that place a Straegis Beacon, or reference `MOB_StraegisBeacon`, `Str-Beaconactivate`, `Str-BeaconCall`, `sSkySummon`, `Str-StraegisBeacon00` or sets 1502-1506 and 1519. Search the decompressed map packages for those names (use the existing decompress tool from the tools catalog; do not write a new one unless none exists).
2. For each hit, record the Kismet sequence: event, conditions, actions, linked actors and any range or timer values.
3. Classify the trigger for wake, pillar, summon, link and deactivate (one C15 class each).
4. Write the input proposals (a) and (b) need, each field with a label: trigger, range, buff (a), lifecycle, the set to send (1502 only for (b)), and its end.
5. Say what the NM-V10 results (session 2) add when they are on main. If they are not, write "pending V10".

**Output:** new `re/beacon-map-kismet.md`, at most 300 lines, and one line in `design/beacon-reconstruction.md` § 7 that points to it. Net +1 line.

**Acceptance**
- D47-1: every map in the client's `CookedPC` maps folder is either searched or listed as not searched, with the reason.
- D47-2: each of the five functions has a trigger class.
- D47-3: no proposal is upgraded without evidence.

#### NM-D48 ScavDog KD_MOB hit and death payloads

- `Host: windows`. Wave A6-2. Commit subject: `docs(re): ScavDog KD_MOB hit and death payloads (NM-D48)`. Test type: none. Rules: R1, R8, R9, R10, R12, R13.
- **Server-only:** yes. **Lab:** no.

**Inputs**
- `npc/scavdog-76.md` §§ 4-7
- `docs/reverse-engineering/findings/scavdog-combat-assets.md`
- `death-kismet-graph.md`
- `re/oneshot-route.md`
- `design/scavdog-remaining-work.md` (rows W03, W05, R04, R05)

**Steps.** For each `KD_MOB*` hook that names the ScavDog body (`MOB_ScavDog`, `mob_scav`), record:
1. the Kismet graph: key, event and linked sequence;
2. the payload: particle system, socket, sound cue and lifespan;
3. the server event or set that reaches it, if any;
4. whether set 1624 or sequence 3134 already carries it.

**Output:** new `re/scavdog-kd-mob-payloads.md`, at most 250 lines. Give every row a C15 class.

**Acceptance**
- D48-1: each hook has payload fields or a C15 class.
- D48-2: the file says which W/R rows of D25 it unblocks.
- D48-3: no stage cell is filled.

#### NM-D49 ScavDog ability list, original stats and idle drool trigger (D25 W13, W14, W15)

- `Host: windows`. Wave A6-2. Commit subject: `docs(re): ScavDog ability list, stats and drool trigger from cooked data (NM-D49)`. Test type: none. Rules: R1, R8, R9, R10, R12, R13.
- **Server-only:** yes. **Lab:** no.

**Steps**
1. Abilities 983 (Bite) and 984 (Infected Bite): every cooked reference, and whether any links them to template 76 or body `MOB_ScavDog`.
2. Original stats for the ScavDog body in cooked data (level, health and damage fields). Unknown fields take a C15 class.
3. The triggers for `VFX-Idle1Drool` and `VFX-Idle2Drool`: the anim notify, the Kismet node or the AnimTree node.

**Output:** new `re/scavdog-abilities-stats.md`, at most 250 lines.

**Acceptance.** Each of the three topics has a verdict with a C15 class. No seed change is proposed beyond a PROPOSAL line.

#### NM-D24b ScavDog dossier realign

- `Host: windows`. Agent: documentation-writer. Wave A6-2, after L06b merges. Commit subject: `docs(npc): realign the ScavDog dossier to the audit template (NM-D24b)`. Test type: `coverage_check.py --completion` passes. Rules: R1, R8, R9, R10, R12, R13.
- **Server-only:** yes. **Lab:** no.

**File:** `npc/scavdog-76.md` (net at most +40).

**Steps**
1. Apply the corrections in `design/scavdog-remaining-work.md` § 6 (I1, I2, I8, I11 and § 10).
2. Reorder the sections to `npc/audit-template.md`.
3. § 12, stage 5 cell. It currently reads "2026-11-30 (commit 6fe760963) ... merged in #2132". Blank the cell. Below the table add the note: "Partial automated evidence, not a C17 stage: C14a seed rows `59dfbabc0` (#2132, 2026-12-01; pre-squash `6fe760963`); V00 record #2204; speed #2271. Stage 4 is open (route unresolved, KD_MOB payloads NM-D48), so stage 5 is not claimed."
4. Link NM-D46a, D48 and D49.

**Acceptance**
- D24b-1: every § 6 correction is applied.
- D24b-2: the § 12 table holds no filled cell.

#### NM-H12 AD5-3 listening sheet for C1 and C2

- `Host: windows`. Agent: game-archaeology-specialist. Wave A6-2. Commit subject: `docs(npc): AD5-3 listening comparison sheet for impact candidates C1 and C2 (NM-H12)`. Test type: none. Rules: R1, R8, R9, R10, R12, R13.
- **Server-only:** yes. **Lab:** no. The listening is the owner's (or Lomiada's), offline from their own client copy.

**Inputs**
- `design/smg-impact-candidates.md`
- `NM-H09` (`re/` ballistic and SMG hit-sound path, #2224)

**Output:** new `design/ad5-3-listening-sheet.md`, at most 200 lines. For C1 and C2 it gives:
- the FEV event path, the FSB bank and the sample name and index;
- duration;
- single or burst;
- which weapons and presentation routes reach each candidate (from H09), so the choice can follow the weapon and the route, not the event name;
- how to play each sample offline from the user's client copy with an existing tool, or "no tool: listen in game", which would then be a proposed lab row;
- a blank score table for the listener: candidate, weapon, matches (yes / no / unsure), notes.

**Rule.** No sound file or excerpt enters git, and the sheet recommends nothing.

**Acceptance**
- H12-1: both candidates have every field or a C15 class.
- H12-2: the score table is blank.

#### NM-L06d A6-2 record sweep

- `Host: windows`. Agent: packet-coder. Wave A6-2 tail. Commit subject: `docs(npc): point answered questions at the A6-2 records (NM-L06d)`. Test type: none (docs). Rules: R1, R8, R9, R10, R12, R13. Size: about 15k working tokens. Source: ARCHITECT RULING A6-2-R1, D2 and D3 ([worknotes/wave-a6-2.md](worknotes/wave-a6-2.md)).
- **Gate:** all six A6-2 PRs merged (met: #2275-#2280). One docs PR. Worktree `nm-l06d`, branch `npc-combat-master/a6-l06d`.
- **Rule.** Each edit is a pointer or a one-line fact. No new research. No label goes beyond what the target RE doc states. No C17 stage cell is filled.

**Files and edits** (under `docs/analysis/npc-combat-master/`; line numbers are at `82b3eb180`, so find each by its text; links are relative to the file edited)
1. `re/beacon-encounter.md`: the bullet "Map Kismet ... was not read" (about :160), the open-question rows on map Kismet, the wake-cycle start and `sSkySummon` (about :256-258), and search row S9 (about :292). Link the Kismet search as evidence (`[beacon-map-kismet.md](beacon-map-kismet.md)`, NM-D47; the link as written there, relative to `re/`) on every one of these. Write "Answered by" only on a row that D47 explicitly settles, with the C15 class D47 gives it; do not mark the wake-cycle-start and `sSkySummon` rows answered unless D47 states their class.
2. `re/ownership-channels.md`, the row "Does `getUnitProperty` ... store an unnamed key (10+)?" (about :86), and `design/ownership-presentation.md`, row C2 (about :44): replace UNRESOLVED with O07's verdict, linked to `re/c2-property-channel.md`.
3. `npc/scavdog-76.md`, rows Hit effect, Death presentation, Idle effects, Original statistics and Other abilities, where they still say "Not researched: NM-D48" or "NM-D25": replace with the D48 or D49 C15 class and a link to `re/scavdog-kd-mob-payloads.md` or `re/scavdog-abilities-stats.md`. Leave every C17 stage cell alone.
4. `re/smg-impact-candidates.md` line 5: "templates 15 and 24, `WP-Human.WP_SMG_1A`" becomes "template 24 (`WP-Human.WP_SMG_1A`); template 15 (Cellblock Guard) carries `WP_Pistol_1A` (seed; see `design/ad5-3-listening-sheet.md` § 4)". First confirm it in `db/resources/Entities/Seed/entity_templates.sql` (the `VALUES (15,` row lists `WP-Human.WP_Pistol_1A` at `82b3eb180`).

**Limits.** Net at most +3 lines per file (`git diff --numstat`). CRLF (R8); the last byte stays 0x0A. Every link and anchor you add resolves.

**Check.** `python tools/npc-roster/coverage_check.py --completion` passes before and after the edits.

**Acceptance**
- L06d-1: every item above is edited, or named in the commit body as already current on main, with its line.
- L06d-2: no C17 stage cell changes (the check passes before and after).

### Wave A6-3 Ownership correctives and the ScavDog chase (server-only; code and tests)

#### NM-D46a ScavDog chase mechanism (controlled arena)

- `Host: windows`. Agent: rust-gameserver-dev. This is an investigation packet; Haiku stalls on investigations. Wave A6-3. Commit subject: `test(npc): ScavDog chase mechanism in a controlled arena (NM-D46a)`. Test type: live-DB investigation (cell). Rules: R1-R5, R7, R8 (worknote), R9, R10, R12, R13.
- **Server-only:** yes. **Lab:** no. If session 2's `lab/nm-d45-chase-results.md` (brief 13) is on main, read it and cite it. Otherwise write "lab half pending session 2".
- **Contract (STRONGLY INFERRED; not established).**
  - Constants: `chase/policy.rs` gives `REPATH_HORIZONTAL` 5.0, `ROUTE_END_REACHED` 1.0 and `COMBINED_RADII` 1.0. `leash/policy.rs` gives `LEASH_DISTANCE` 50.0 and `LEASH_HYSTERESIS` 5.0, measured as the **NPC's** horizontal distance from **its spawn**, and the `ChaseOutward` trigger.
  - **H-cadence:** the chase goal is refreshed only on the 1 s AI tick (`chase/mod.rs:76-111`, `goal_moved`). Between ticks the dog walks to the stale goal and stops within 1 m of it. Against 6.0 m/s that gives a gap of about 6 + 1 = 7 m.
  - **H-leash:** `place_dog` (`scavdog_speed_investigation.rs:41-54`) makes the dog's start its spawn. At a 7 m gap the dog is about 3 + 6t m from spawn and passes 50 m at t ≈ 7.8 s, so `ChaseOutward` fires and the gap opens to 23.88 m.
  - **Others to rule out:** route termination (partial routes), target updates (the AI reading the player position late), and the movement tick order.
- **Budget**
  - New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/scavdog_chase_mechanism.rs`, at most 400 lines.
  - `roster/mod.rs` +1 line.
  - `scavdog_speed_investigation.rs`: helpers `place_dog`, `pit`, `dog_gap`, `ai_tick` and the consts become `pub(super)`. Net 0 lines; visibility only.
  - New worknote `docs/analysis/npc-combat-master/worknotes/nm-d46a-chase-mechanism.md`, at most 200 lines.
  - **No production file changes.**

**Experiments.** One `live_db_investigation_scavdog_chase_*` test per experiment. Each logs one `eprintln!` row per movement tick: `t`, the dog position, the dog's distance to spawn, the gap, the chase goal or route end (read from the entity's chase record; find the field next to `goal_moved` in `chase/mod.rs`), `replanned` (goal changed since the last row), `ai_state`, and `leash_trigger(...)` evaluated with the entity's spawn and `leash_radius(rec.leash_distance)`.
- **E1 baseline.** Reproduce the D45a 6.0 kite from 10 m for 10 s. Assert only that the run completes and that the gap at 10 s is within 0.5 m of 23.88. This is a harness fact; if it fails, stop and report the new number.
- **E2 circular track.** The player runs a circle of radius 20 m around the dog's spawn at 6.0 m/s for 20 s. Assert that `leash_trigger` is never `Some` during the run (the geometry guarantees it). Record the gap series.
- **E3 long straight, leash out of reach.** The same as E1 for 20 s, with `rec.leash_distance = Some(500.0)` on the **cloned record only** (test geometry, not a fix; the seed is untouched). Record the gap series.
- **E4 cadence probe.** The same as E3, but with `ai_tick` every 5 movement ticks (2 Hz), as a harness variant. Record the gap series.
- **E5 target-update probe.** The same as E3, but before each AI tick log the position the chase code reads for the target alongside the player's actual position, to show whether the AI reads the target late.

**Verdict table.** The worknote gives each hypothesis CONFIRMED, REFUTED or UNRESOLVED by this rule:
- **H-cadence CONFIRMED** if the E2 and E3 steady gaps lie within 6.0 ± 1.5 m of 7 m, **and** the E4 steady gap drops by at least 2 m. **REFUTED** if E3 closes to within 4.07 m.
- **H-leash CONFIRMED** if, in E1, the first tick where the gap grows by more than 0.6 m in 1 s coincides (within 1 s) with `leash_trigger == Some(ChaseOutward)` or `BeyondBand`, **and** E3 shows no opening.
- **Route termination** is UNRESOLVED unless a `replanned=false` stall occurs with a route end more than 1 m from the goal.
- **Target update** is CONFIRMED if E5 shows the read position lagging the actual position by more than 1 m at the AI tick.
- **Client movement processing** is always UNRESOLVED here; it is the lab half.

The worknote ends with "Mechanism:" followed by the CONFIRMED items, and "Intended behaviour: undecided (architect, at the NM-D46b gate)".

**Revert proof.** Not applicable: no runtime change. Instead, show that the E2 leash assertion fails when the circle radius is set to 60 m. Run it once, record the result, and restore 20 m.

**Stop conditions**
- E1 does not reproduce 23.88 ± 0.5. Report the number and stop.
- The chase record field cannot be found. Log the route waypoints instead and say so.

**Acceptance**
- D46a-1: E1-E5 rows are in the worknote.
- D46a-2: every hypothesis has a verdict under the rule.
- D46a-3: no constant or seed changed.

#### NM-O06h Separate loot reservation setting (D-NM78)

- `Host: windows`. Agent: packet-coder. Wave A6-3, first of the O06 packets. Commit subject: `feat(npc): loot reservation has its own setting, default 30 s (NM-O06h)`. Test type: unit plus live-DB (cell-world, cell-catalog, cell). Rules: R1-R12.
- **Server-only:** yes. **Lab:** no. **Behaviour change:** none (the default equals today's expiry).

**Files**
- `db/resources/Entities/Tables/encounter_ownership_settings.sql`: add `loot_reservation_secs real NOT NULL DEFAULT 30 CHECK (loot_reservation_secs > 0)`.
- `db/resources/Entities/Seed/encounter_ownership_settings.sql`: write it as `(id, expiry_secs, range_m, loot_reservation_secs) VALUES (1, 30, 150, 30)`.
- `crates/cell-catalog/src/cell/spawner/encounter_ownership.rs` `load_encounter_ownership_settings`: return `(f32, f32, f32)` and select the new column.
- `crates/cell/src/cell/service/ownership_load.rs:52`: destructure three values.
- `crates/cell-world/src/cell/ownership/mod.rs`:
  - `OwnershipSettings` gains `pub loot_reservation: Duration`;
  - `Default` sets it to 30 s;
  - add a doc line: "ARCHITECT RULING D-NM78: an architect parameter, not an owner rule".
- `loot_rights.rs:73-78`: `open_after` reads `.loot_reservation`.
- Tests:
  - `crates/cell-catalog/src/cell/spawner/tests/live_db_encounter_ownership.rs`: assert the seeded value is 30.
  - `crates/cell/src/cell/service/tests/ownership_load.rs`: assert that a changed `loot_reservation_secs` reaches `OwnershipSettings` (use the file's existing UPDATE-in-test pattern at L103).
  - `loot_rights_tests.rs`: add `reservation_is_independent_of_expiry` (expiry 30 s, reservation 5 s; an assigned item opens at 5 s).

**Budget.** `mod.rs` 268 → at most 280; `loot_rights.rs` net 0; the test files at most +40 each.

**Lane.** R3 on `cimmeria-cell-world`, `cimmeria-cell-catalog` and `cimmeria-cell` (filter `ownership`), then `pwsh tools/build-lane/live-db-test.ps1 -E 'test(/encounter_ownership|ownership_load/)'`.

**Revert proof.** Point `open_after` back at `.expiry`; `reservation_is_independent_of_expiry` must fail.

**Acceptance.** O06h-1: with the seed as shipped, every existing ownership test passes unchanged.

#### NM-O06c Empty Round Robin window feedback (D-NM76)

- `Host: windows`. Agent: packet-coder. Wave A6-3, after O06h. Commit subject: `feat(npc): say why a Round Robin corpse has nothing for you (NM-O06c)`. Test type: unit (cell-interactions). Rules: R1-R12.
- **Server-only:** yes. **Lab:** no.

**Files**
- `crates/cell-interactions/src/cell/interactions/loot/rights_gate.rs` (88 lines, at most 120):
  - add `pub(in crate::cell::interactions) const RESERVED_FOR_OTHERS_LINE: &str = "The rest of this corpse's loot is reserved for your squad for now.";` with the doc comment "PROPOSAL text, D-NM76".
  - `refusal(.., None)`: when `may_see` is true, `space_mgr.loot_view(target_eid, Some(player_id))` is empty and `space_mgr.corpse_loot_remaining(target_eid)` is true, return `Some("reserved_for_others")`.
- `crates/cell-interactions/src/cell/interactions/dispatch/interact.rs` L320-335: choose the line by reason. `not_eligible` → `REFUSED_CORPSE_LINE`; `reserved_for_others` → `RESERVED_FOR_OTHERS_LINE`. At most +6 lines.
- Tests, in the existing rights-gate or loot test module (find it with `git grep -n "REFUSED_CORPSE_LINE" crates/cell-interactions`):
  - `an_eligible_looter_with_nothing_left_is_told_why`: Round Robin, two eligible players, one item dealt to the other, open within the reservation; expect exactly one `CHAN_FEEDBACK` line equal to `RESERVED_FOR_OTHERS_LINE` and no loot display.
  - `after_the_reservation_the_item_opens_normally`.

**Lane.** R3 on `cimmeria-cell-interactions` (filter `loot`), then the crate, then `pwsh tools/build-lane/live-db-test.ps1 -E 'package(cimmeria-cell)'`.

**Revert proof.** Remove the new `refusal` branch; `an_eligible_looter_with_nothing_left_is_told_why` must fail.

**Acceptance.** Every press on such a corpse gives one line on the first press (project rule).

#### NM-O06d Ownership edge cases (§ 4 item 5)

- `Host: windows`. Agent: packet-coder. Wave A6-3, after O06c. Commit subject: `test(npc): encounter ownership edge cases (NM-O06d)`. Test type: unit (cell-world ownership) plus cell-combat death. Rules: R1-R12.
- **Server-only:** yes. **Lab:** no. **Behaviour change:** none. A test that fails on today's code is **not** fixed: mark it `#[ignore = "NM-O06d finding: <one line>"]`, record it in the report, and return `done` with the findings listed. The architect cuts the fix.

**Files**
- New `crates/cell-world/src/cell/ownership/edge_tests.rs`, at most 400 lines, registered in `ownership/mod.rs` (+2 lines).
- If needed, new `crates/cell-combat/src/cell/abilities/death/owner_credit_edge_tests.rs`, at most 300 lines, registered in the death module (+2 lines).

**Tests.** Reuse the fixtures in `tap_tests.rs`, `sweep_tests.rs` and `owner_credit_tests.rs`.
- `expiry_releases_an_idle_encounter_at_the_setting`
- `owner_presence_in_space_keeps_credit_out_of_range` (D-NM63 item 5, as built)
- `squad_member_out_of_range_is_not_credited`
- `owner_disconnect_then_kill_credits_members_only`
- `owner_relog_new_entity_id_keeps_ownership` (role lookup by `player_id`, N1)
- `owner_death_keeps_ownership_while_npc_fights`
- `tag_and_run_owner_leaves_space_then_other_kills` (records what happens; no anti-tagging, D-NM81)
- `round_robin_restarts_each_corpse`: three corpses of one item each, three eligible players, the lowest `player_id` gets all three. This pins today's behaviour (D-NM74 evidence). Its doc says that O06a, if approved, flips it.
- `owner_absent_no_squad_stamps_empty_eligible`: pins D-NM75 case (ii); its doc says O06b flips it.

**Revert proof.** Each test names, in its doc comment, which production line it guards. Run one: delete the `squad_mate_ids` range filter (`owner_credit.rs:77`), show that `squad_member_out_of_range_is_not_credited` fails, then restore.

**Acceptance**
- O06d-1: nine tests run (some may be `#[ignore]` with a finding).
- O06d-2: the findings are listed in the report.

#### NM-O06e Reward attribution paths (§ 4 item 6)

- `Host: windows`. Agent: packet-coder. Wave A6-3, after O06d. Commit subject: `test(npc): ownership tap and credit through every damage path (NM-O06e)`. Test type: unit (cell-combat) plus a live-DB test for a seeded DoT and AoE ability. Rules: R1-R12.
- **Server-only:** yes. **Lab:** no. **Behaviour change:** none. Failing tests follow the O06d `#[ignore = "NM-O06e finding"]` rule.

**Files.** New `crates/cell-combat/src/cell/abilities/death/attribution_tests.rs`, at most 400 lines, registered (+2 lines).

**Tests.** For each damage path, assert who taps, and who gets the XP and the loot rights:
- `direct_hit_taps_and_credits_the_hitter`
- `aoe_hit_taps_the_caster_once`
- `dot_tick_after_caster_left_range_still_credits_owner`
- `pet_hit_taps_its_owner_player`
- `orphaned_pet_hit_taps_nobody` (exists? then reference it, do not duplicate)
- `deployable_hit_taps_its_owner_player`. If deployables carry no owner link, `#[ignore]` with the finding.
- `npc_killing_blow_on_player_owned_npc_still_credits_owner`

Find the AoE and DoT entry points with `git grep -n "fn apply_aoe\|fn dot_tick\|periodic" crates/cell-combat/src`. Use a seeded DoT and AoE ability id found with read-only SQL in the live-DB test.

**Revert proof.** Remove the tap call from the DoT path; `dot_tick_after_caster_left_range_still_credits_owner` must fail. If the DoT path has no tap call, that test is a finding, and the revert proof moves to the direct path.

**Acceptance.** O06e-1: one test per path, or a recorded finding.

#### NM-O06f XP split, pet scaling and the range review (§ 4 items 4 and 9)

- `Host: windows`. Agent: packet-coder. Wave A6-3, last. Commit subject: `test(npc): pin the XP split and pet scaling; record the ownership parameter review (NM-O06f)`. Test type: unit (cell-world policy, cell-combat death). Rules: R1-R12.
- **Server-only:** yes. **Lab:** no. **Behaviour change:** none.

**Files**
- `crates/cell-world/src/cell/ownership/tests.rs` (286 lines, at most 330):
  - `xp_split_floors_and_drops_the_remainder` (base 100, three recipients, 33 each, 1 dropped);
  - `xp_split_owner_first_then_members`.
- `owner_credit_tests.rs` (345 lines, at most 400):
  - `pet_scale_applies_only_to_the_killing_blow_share`;
  - `pet_owner_who_is_not_killer_gets_an_unscaled_share`.
- New `docs/analysis/npc-combat-master/design/ownership-parameter-review.md`, at most 120 lines. A table of each value: the remainder rule, pet scaling, the 150 m range (D-NM66), owner credit anywhere in the space (`owner_in_space`), the 30 s expiry (D-NM71) and the 30 s reservation (D-NM78). For each it gives:
  - whether it is an owner rule (D-NM63 item number) or an architect parameter;
  - the code line;
  - the test;
  - "PROPOSAL: keep" or "PROPOSAL: change to X" with a reason.

  Any "change" line is marked "owner decision needed" and changes no code.

**Revert proof.** Change `xp_shares` to round up; `xp_split_floors_and_drops_the_remainder` must fail.

**Acceptance**
- O06f-1: four tests.
- O06f-2: the review table covers all six values.

### Wave A6-4 Server investigations (server-only; tests and records)

#### NM-S04a Aggro cue lifecycle on Human and Jaffa bodies (D-NM61, server half)

- `Host: windows`. Agent: packet-coder. Wave A6-4. Commit subject: `test(npc): the aggro cue plays once per combat entry across leash, re-engage, death and respawn (NM-S04a)`. Test type: live-DB (cell). Rules: R1-R12.
- **Server-only:** yes. Its lab half is NM-V14 (OD-9). Session 2's brief 10 (S03c G3) results are cited if they are on main.

**Files.** New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/aggro_cue_lifecycle.rs`, at most 400 lines, plus `roster/mod.rs` +1.

**Contract**
- Set 792, event 1001, the S03b and S03c send path (`git grep -n "aggro_cue" crates/cell-combat/src`).
- Pick four templates, each a single body, from `db/resources/Events/Seed/` S03c rows by read-only SQL in the test: Human male, Human female, Jaffa male and Jaffa female. Use the gender column or the body-set name, and record the ids in the report.

**Tests.** For each of the four:
- `live_db_aggro_cue_once_on_combat_entry` (exactly one send per entry);
- `..._not_resent_while_fighting` (10 AI ticks);
- `..._leash_then_reengage_sends_once_more`;
- `..._death_sends_none_after`;
- `..._respawn_then_aggro_sends_once`.

**Revert proof.** Remove the once-per-entry guard (find it in the S03b code); `live_db_aggro_cue_once_on_combat_entry` must fail.

**Stop conditions**
- No female Jaffa template carries set 792. Record it as a finding (OD-8 or D-NM61 evidence) and test three bodies.
- A test fails on today's code. Use `#[ignore]` with the finding, as O06d does.

**Acceptance.** S04a-1: 4 bodies × 5 tests, or recorded findings.

#### NM-S04b A corpse gets no AI turn, whatever its HEALTH (ruling NM-S04a-R1)

- `Host: windows`. Agent: packet-coder. Wave A6-4, after NM-S04a (merged #2284). Commit subject: `fix(npc): a corpse gets no AI turn whatever its HEALTH, except to despawn (NM-S04b)`. Test type: unit (in-memory cell, nextest) plus the live-DB set below. Rules: R1-R13 (no lab). Size: S, about 30k working tokens. Source: ARCHITECT RULING NM-S04a-R1 (2026-12-06).
- **Worktree:** `nm-s04b`, branch `npc-combat-master/a6-s04b`, cut at `82b3eb180` after S04a merged. One PR.
- **Server-only:** yes. No wire, client, seed or content change.

**Why.** `kill_npc_out_of_band` (`crates/cell-combat/src/cell/abilities/death/mod.rs:626`; GM `.kill`, the DoT pulse) leaves HEALTH positive on a `BSF_DEAD` NPC (250 on template 15). GM `.debug_follow`, the GM patrol commands, content `SetNpcAiState` and content follow-target can then move the corpse out of `AiState::Dead`, because `set_ai_state_on` has no dead check. `npc_is_incapacitated` returns false while HEALTH > 0, so the corpse walks, auto-aggroes, attacks and gets the aggro cue. The admit filter is the one choke point. A corpse set to Despawning must still get its turn, because `npc_ai_despawn` removes it.

**Files (only these)**
- `crates/cell-combat/src/cell/service/npc_ai/dispatch.rs` (582 lines): `npc_is_incapacitated` (line 42) and its doc comment. Net at most +20 lines.
- New `crates/cell/src/cell/service/tests/npc_ai/corpse_no_turn.rs`, at most 220 lines. Add `mod corpse_no_turn;` to `tests/npc_ai/mod.rs` in alphabetical order, plus one line in that file's `//!` module index.
- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/aggro_cue_lifecycle.rs` (317 lines): delete the single `#[ignore = "NM-S04a finding: ..."]` line inside `body_suite!` (line 296; it covers all four bodies) and reword the "Ignored finding" doc lines above it. Rewrite the doc comment on `corpse_forced_to_fighting_sends_none` (lines 196-209) to say it guards NM-S04b and fails when the early return is removed. Net at most +5 lines.
- `docs/gameplay/npc-ai.md`: only if it describes the admit filter as "0 HEALTH" (look near line 480). If it does, reword that sentence in place to "a corpse (`BSF_DEAD`) or an NPC at 0 HEALTH gets no turn, except a corpse in Despawning", net 0 lines (R8). Otherwise leave the file alone and say so in the report.

**Contract (the change).** In `npc_is_incapacitated`, after the `get_entity` early return and before the `zeroed` computation:

```rust
if crate::cell::combat::is_dead_state(e.state_field) {
    // A corpse gets no turn, whatever its HEALTH (out-of-band kills leave
    // it positive), except to be removed (ARCHITECT RULING NM-S04a-R1).
    return e.ai_state() != cimmeria_entity::cell_entity::AiState::Despawning;
}
```

Remove the later `if crate::cell::combat::is_dead_state(e.state_field) { return true; }` branch, which can no longer be reached. The 0-HEALTH-without-`BSF_DEAD` WARN path stays exactly as it is. Doc comment: "a proper corpse carries the bit and is silently skipped, whatever its HEALTH, unless it is Despawning". Do not touch the `Dead | Spawning` skip (`dispatch.rs:170`), `set_ai_state_on`, the threat code or the death path. Add no log row: the revival is already an `npc_ai.transition` row. Out of scope (UNRESOLVED, no packet): a dead-state guard in `set_ai_state_on` or the threat-add preempt.

**Tests** (in `corpse_no_turn.rs`, `#[tokio::test]`, no DB). Build the in-memory `SpaceManager` the way `zero_health_guard.rs` does (`super::make_ai_fixture`, NPC id 200). Use `crate::cell::service::npc_ai::{set_ai_state, AiTransitionReason, npc_ai_tick, npc_is_incapacitated}`; `npc_is_incapacitated` is the test wrapper at `npc_ai/mod.rs:247`.
1. `corpse_with_health_left_is_incapacitated`: kill with `crate::cell::abilities::kill_npc_out_of_band(npc, player, true, false, &tx, &mut mgr)`. Assert `BSF_DEAD` is set and HEALTH `cur > 0`; this pins the precondition. Then for each of `Idle`, `Follow`, `Patrol` and `Fighting`, set the state with `set_ai_state(&mut mgr, npc, s, AiTransitionReason::GmCommand)` and assert `npc_is_incapacitated(&mut mgr, npc, Instant::now())` is `true`. Revert: without the early return it is `false` for all four.
2. `revived_corpse_does_not_move`: as test 1, then set `follow_target_id = Some(player)` with the player 20 m away and `set_ai_state(.., Follow, GmCommand)` (the `.debug_follow` shape). Run `npc_ai_tick` 3 times. Assert the position is unchanged and `nav_path` is empty. Revert: the Follow handler moves it.
3. `corpse_set_despawning_is_removed`: kill out of band, `set_ai_state(.., Despawning, AiTransitionReason::Content)`, run one `npc_ai_tick`, assert `mgr.get_entity(npc).is_none()`. Repeat on a second NPC whose HEALTH is set to 0 before the kill (the damage-kill shape). Revert: with `return true;` and no carve-out the corpse stays; say so in the doc comment.
4. `aggro_cue_lifecycle.rs`: the four un-ignored `live_db_aggro_cue_corpse_forced_fighting_sends_none` tests pass.

Revert proof (R4): edit the early return out, run tests 1, 2 and 4, and copy the failing names and assertions. Then change it to `return true;` with no carve-out, run test 3 and copy its failure. Restore and rerun green. Never `git stash`.

**Lane set** (R3; packages `cimmeria-cell-combat` and `cimmeria-cell`)
1. fmt, then clippy `-D warnings`, on both crates.
2. `lane.ps1 cargo nextest run -p cimmeria-cell corpse_no_turn`, then `zero_health_guard`; the zero-health WARN tests stay green unchanged.
3. Full `nextest run` on both crates.
4. `live-db-test.ps1 aggro_cue_lifecycle`: expect 24 passed and 0 ignored (on `82b3eb180` it is 20 passed and 4 ignored).
5. `live-db-test.ps1 loot_and_respawn`, then `live-db-test.ps1 disengage_and_switch` (both drive out-of-band kills).
6. sentinel_lint and target_scan.

**Stop conditions** (return `blocked` with the reason; edit nothing more)
- An existing test asserts that a `BSF_DEAD` NPC with HEALTH > 0 gets an AI turn in a state other than Despawning. Name the test; do not edit it.
- An existing test fails because a corpse in Despawning is now removed.
- `dispatch.rs` would go over 700 lines.

**Acceptance.** S04b-1: the corpse admit rule holds for all four states and both kill shapes (tests 1-3). S04b-2: the four corpse cue tests pass un-ignored. S04b-3: both revert proofs are recorded. PR body labels: ARCHITECT RULING NM-S04a-R1; TEST ONLY / NOT TESTED LIVE (NM-V14 still owns client playback).

#### NM-B16a Collision: cornered NPCs, cover-slot overlap, large bodies, pets and extra players

- `Host: windows`. Agent: packet-coder. Wave A6-4. Commit subject: `test(npc): separation and collision edge cases, part 1 (NM-B16a)`. Test type: live-DB investigation (cell). Rules: R1-R12.
- **Server-only:** yes. **Lab:** no. **Behaviour change:** none. Assertions follow the O06d finding rule.

**Files.** New `roster/collision_edges.rs`, at most 400 lines, plus `roster/mod.rs` +1. Reuse the `separation.rs` and `separation_crowd.rs` fixtures.

**Cases**
1. Three melee NPCs on a player in a navmesh corner of the pit. Measure the minimum pair distance against `COMBINED_RADII` and record any overlap.
2. A cover-slot holder (`chase/cover_slot.rs`) plus two melee NPCs. Record whether separation pushes the holder off its slot.
3. A large body (the Titan, 79, from `body_radius.rs`) plus two Jaffa. Record the pair distances against the per-body radii.
4. A player's pet plus a second player in the melee ring. Record whether NPCs separate from the pet and the second player.

**Output.** One `eprintln!` table per case, plus a worknote `worknotes/nm-b16a-collision.md` (at most 150 lines) with each case: observed, expected (per D-NM31 and B04), and a verdict (OK, finding or UNRESOLVED).

**Acceptance.** B16a-1: four cases recorded. B16a-2: findings listed for the architect, not fixed.

#### NM-B16b Collision: nav clearance, Titan radius against reach, moving-target pursuit, separation timing

- `Host: windows`. Agent: packet-coder. Wave A6-4, after B16a. Commit subject: `test(npc): separation and collision edge cases, part 2 (NM-B16b)`. Test type: live-DB investigation (cell). Rules: R1-R12.
- **Server-only:** yes. **Lab:** no. **Behaviour change:** none.

**Files.** New `roster/collision_edges_2.rs`, at most 400 lines, plus `roster/mod.rs` +1, plus worknote `worknotes/nm-b16b-collision.md`.

**Cases**
1. Per-body nav clearance: route a Titan and a ScavDog through the same doorway-width gap. Record whether the route ignores the body radius.
2. Titan collision radius against melee reach (`body_radius.rs` row 79). Can the Titan hit from outside its own body, and does the player stand inside it?
3. Moving-target pursuit for a Jaffa at the seed speed against a 6.0 m/s player. Compare the result with NM-D46a's E1 to see whether the cadence stall is general. Read D46a's worknote if it is merged; otherwise record it standalone.
4. Separation timing: the ticks between overlap and separation, and whether a cooldown causes jitter. Count direction flips per 10 s.

**Acceptance.** Four cases recorded with verdicts, and no fix.

#### NM-E25 OD-8 per-template record and three investigations

- `Host: windows`. Agent: documentation-writer with read-only SQL (`database-persistence` read pass optional). Wave A6-4. Commit subject: `docs(npc): OD-8 per-template dispositions and the 260, 425 and 132-137 checks (NM-E25)`. Test type: none. Rules: R1, R8, R9, R10, R12, R13.
- **Server-only:** yes. **Lab:** no.
- **Status:** Done (#2285, `a939956d9`). The owner confirmed OD-8 on 2026-12-06, after this packet was cut, so every row carries the OWNER DECISION label. Template 260 verdict: `no dependency found by the searches performed`; the set 3 removal is a PROPOSAL that waits for the owner's yes (NM-E08).

**Files**
- New `registry/od8-dispositions.md` (at most 200 lines).
- One line in `owner-decisions.md` § OD-8 that points to it.

**Steps**
1. One row per template, with the disposition text from § 1.2 verbatim and the status "OWNER DECISION (OD-8, 2026-12-06): CONFIRMED" (OD-8 is OWNER CONFIRMED; it was RECOMMENDED by Lomiada when the packet was cut). Templates: 105, 106, 107, 108, 109, 110, 132, 133, 134, 135, 136, 137, 1333, 260, 425, 10, 400, 1557, 1562 and 1563.
2. Add the line "Missing evidence is not proof of historical absence" at the top.
3. **Template 260, set 3.** List every seed reference to ability set 3 and to template 260 (`git grep -n` across `db/resources`), every content chain or mission that spawns 260, and every code path that reads its ability set. Verdict: `legitimate dependency: <ref>` or `no dependency found by the searches performed`. Add a PROPOSAL to remove the set only in the second case.
4. **Template 425, set 366.** Record the set's abilities, the template's faction and spawns, and its runtime behaviour as the code predicts it (`combat_profile/report.rs`). No change.
5. **Templates 132-137.** Compare body set and components against 105-110 and the NM-E22a appearance notes. Record the female discrepancy with its C15 class.

**Acceptance**
- E25-1: 20 rows.
- E25-2: three investigation verdicts.
- E25-3: every row carries "OWNER DECISION (OD-8, 2026-12-06): CONFIRMED"; the template 260 set 3 removal stays a PROPOSAL until the owner says yes.

### Wave A6-5 Gated (each ships alone at its gate)

| Packet | Gate | What it is | Server-only or lab |
|---|---|---|---|
| NM-D46b ScavDog chase regression test (plus a fix if the mechanism is a defect) | NM-D46a merged. The architect writes the intended-behaviour ruling and re-specs the packet. Hard rule: no change to speed, reach or leash (D-NM73). | If H-leash alone is confirmed: one regression test pins "the dog leashes at 50 + 5 m from spawn, and the gap opening is the leash", and nothing is fixed. If H-cadence is confirmed: the architect chooses between keeping the 1 Hz goal (documented) and refreshing the goal on movement ticks when the target moves more than X, then cuts a test that fails on today's stall. | server-only |
| NM-O06a Persistent Round Robin rotation | The owner confirms D-NM74 | A per-squad cursor on the squad resource (`crates/cell-world/src/cell/squad/`), advanced by the items dealt. `stamp_loot_rights` starts at the cursor. O06d's `round_robin_restarts_each_corpse` flips to `round_robin_continues_across_corpses`. | server-only |
| NM-O06b No eligible looter | The owner picks D-NM75 A, B or C | A: when `KillCredit::Owned(set)` pays no player, treat it as `kill_pays_nobody` (no loot roll) and log `loot_not_rolled`. B and C as described in § 1.2. O06d's `owner_absent_no_squad_stamps_empty_eligible` flips. | server-only |
| NM-O06g Mission-only loot | The owner's design (D-NM80) | A row only, kept as an explicit follow-up. | n/a |
| NM-D28 Beacon reconstruction | The owner confirms D-NM62. Part (d) can go first; (a) and (b) need NM-D47 and the V10 results. | Re-spec at the gate. (d): a template flag column plus a check in `combat_profile/report.rs` that still WARNs when a flagged template **has** an ability set. | server-only |
| NM-E08 Roster fixes | OD-8 confirmed (2026-12-06) and NM-E25 merged (#2285, template 260: `no dependency found by the searches performed`). Waits only for the owner's yes on the 260 set 3 PROPOSAL (`registry/od8-dispositions.md`); BlockedDecision. | Re-spec at the gate. Applies the confirmed rows. Template 260 set 3 is removed only with the owner's yes. | server-only |

### Lab packets (each needs the owner's yes per run (OD-9), a lease, and C19 headers; none runs under the session 2 grant)

| Packet | Rows | Depends |
|---|---|---|
| NM-V05 (with row V05-3 rewritten per § 3.1) | V05-1..8 | NM-D46a merged (so leash is not graded as a speed fault); V00 rerun graded for V05-4..6 |
| NM-V06 (rows per § 3.2) | V06-1..15 | O06c, O06d, O06e, O06f and O06h merged. Colour rows wait on AD5-2. |
| NM-V14 Aggro bodies (new) | Human male, Human female, Jaffa male and Jaffa female. For each: one cue per combat entry, leash, re-engage, death and respawn, seen by one observer. Graded CLIENT PASS or FAIL. Server send is not playback. | NM-S04a merged; cite session 2's brief 10 |
| NM-V15 Engagement music (new) | #2182 with the setting on: entry, exit and two NPCs. Original music only (D-NM44). | NM-H07 plan (#2222). **Drop V15** if the H07 plan already names a lab row; L06a checks this. |

## Wave table rows and cross-references (moved from the README)

| Wave | Packets | Scope | Starts after | Integration branch (worktree) | Merge order into it | State (2026-12-07) |
|---|---|---|---|---|---|---|
| A6-1 | 3 | Ledger reconciliation against main (addendum 6 § 12; docs) | now | `npc-combat-master/a6-ledger` (`nm-a6-ledger`) | NM-L06a, L06b, L06c, serially; one PR | Done (#2274) |
| A6-2 | 7 | RE and records: C2 trace, Beacon evidence, KD_MOB payloads, ScavDog abilities, dossier realign, listening sheet; tail: record sweep | A6-1 merged for the README rows | one PR per packet | NM-O07, D47, D48, D49, D24b (after L06b), H12; then L06d | Done (#2275-#2280, L06d #2294) |
| A6-3 | 6 | Ownership correctives and the ScavDog chase mechanism (code and tests) | now | one PR per packet | O06h, O06c, O06d, O06e, O06f; D46a any time | Done (O06h #2281, O06c #2287, D46a #2282, O06d #2289, O06e #2293, O06f #2295; wave fixes #2296) |
| A6-4 | 5 | Server investigations: aggro cue lifecycle and the corpse fix, collision, OD-8 record | now | one PR per packet | S04a before S04b, B16a before B16b, E25 | Done (S04a #2284, B16a #2283, E25 #2285, S04b #2290, B16b #2292; wave fixes #2296); follow-ups in wave A6-6 ([work-packets-ad6b.md](work-packets-ad6b.md)) |
| A6-5 | 6 | Gated: D46b, O06a, O06b, O06g; D28 and E08 re-specs | each at its gate | each ships alone | per gate | BlockedDecision or BlockedDependency |

Wave C4 also took NM-C15b (addendum 4). Recorded merges, in order: NM-C15a (#2170), NM-C09b (#2179), NM-C13c (#2180), NM-C15b (#2185). Waves H0-H5 and V5-V7: [work-packets-ad4a.md § Priorities and waves](work-packets-ad4a.md#priorities-and-waves). Waves J0-J2: [work-packets-final.md § Waves](work-packets-final.md#waves). Waves X1-X6 and the addendum-5 lab packets: [work-packets-add5a.md § Waves](work-packets-add5a.md#waves). Wave X6 as cut at the gates (X6a, X6b): [work-packets-x6.md § 3](work-packets-x6.md#3-waves-pr-shape-and-merge-order).

## A6 ledger sweep (2026-12-01, moved from the README)

**A6 ledger sweep (2026-12-01, origin/main after #2183).** Merged, not tried in the game or the lab: wave J0 (Q01 #2147, H01 #2148, H04a #2149, H04b #2150, H02 #2151, Q02 #2152), J1 (H06a #2153, H05 #2154, H06b #2155, H03 #2156, H01b, H01c, H01d #2158), T08 #2157 and wave H1..H4 and C4 packets (A24 #2159 .. A27 #2181, H03b #2182, A31 #2183) as marked in the packet table. NM-A31 is new (wave A6, D-NM46). No per-NPC C17 row is verified by these merges.
