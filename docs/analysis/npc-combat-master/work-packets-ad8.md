# Work packets, Addendum 8: Jaffa faction master completion (waves J0-J8)

The plan for Addendum 8. Section map and conflicts: [addendum-8-disposition.md](addendum-8-disposition.md). Decisions: [addendum-8-gate.md](addendum-8-gate.md). Registry: [registry/jaffa-master-registry.md](registry/jaffa-master-registry.md). This file holds the waves, the rules, the shared contract, and the J0 and J1 packets. The J2 code packets are in [work-packets-ad8-j2.md](work-packets-ad8-j2.md).

Ids: `NM-J<phase><n>`. Worktrees: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/j<phase>-<id> nm-<id>` (ops creates them). `mk-worktree.ps1` always branches from `origin/main`, so a stacked packet (J22, J23, J25, J27) gets its worktree from its parent branch (`git worktree add -b <branch> <path> <parent-branch>` under `.claude/worktrees/`, then junction `external/` to the main checkout's `external/` as `mk-worktree.ps1` does) or starts only after the parent PR merges. Reports: `<worktree>\.claude\reports\npc-combat-master\<packet>-<role>.md`. Baseline: main `bba7606c0`.

## 1. Waves, PR mode, merge order

| Wave | Packets | Gate | PR mode | Merge order |
|---|---|---|---|---|
| J0 Baseline | NM-J01 (ops), J01b (conditional), J02, J04a, J04b, then J03 | **Ready now** | J01: no PR. J01b, J02, J04a, J04b: one PR each. J03: one PR | J01 first (its verdict decides J01b). J02, J04a, J04b in any order. J03 last: it records every J row and the J0 results |
| J1a Evidence, presentation and weapon mode | NM-J11, J12, J13, J14, J17, J19 | **Ready now**; may run beside J0 and J2 | **one PR** from integration branch `npc-combat-master/j1a-research` (worktree `nm-j1a`); each packet works in its own worktree, ops merges each with `merge-noff.ps1` | any order (each writes only its own new file, plus J14's one existing registry file) |
| J1b Evidence, catalogues | NM-J15, J16, J18 | **Ready now** | **one PR** from `npc-combat-master/j1b-research` (worktree `nm-j1b`) | any order |
| J2 Shared foundation | NM-J21, J22, J23, J24, J25, J27 | **Ready now** (J21 first) | one PR per packet | **J21, then J22, then J27, J23 and J25 (stack on J22)**. J24 any time (touches only the turn files) |
| J2b Weapon mode | NM-J26 | BlockedDependency on NM-J11 (the four answers in its § 5.1) | one PR | after J22 |
| J3 Male and female Staff slice | presentation contract (charge to impact, one cast id, no duplicates), hit reaction, posture gating, lab V-rows | J2 and J2b merged; J11-J13 notes; lab: owner's fresh yes (OD-9) and a lease | sliced at the J2 wave boundary | — |
| J4 Cover and group | role-aware cover weights, encounter coordinator, `mobGroup` assist | D-NM104 answered; J22 and J27 merged | sliced after D-NM104 | — |
| J5 Weapon profiles | Hand2Hand, alternative Staff, Zat, specials | J14, J15; D-NM106, D-NM110, D-NM111 | sliced after those decisions | — |
| J6 Faction configuration | seeds for kits, armour, roles | D-NM105, D-NM107 | seed packets (`seed-change` skill) | — |
| J7 Per-template verification and C17 | one V-row per template, at least 10 runs per presentation variant (§ 27); C17 cells | J3-J6 merged; lab yes per run | docs PR per batch | — |
| J8 Release candidate | RC build, owner UAT | owner | owner | — |

Each wave with more than one packet gets one packet-reviewer at its boundary (campaign-packet § 4). J1a and J1b are reviewed on their integration branches.

**Dispatch now:** J0 (J01 first), J1a, J1b, and J2 starting with J21. That is the "do not stop at planning" instruction of Addendum 8 § 30.

## 2. Rules (copy into every brief; packet-coder skips CLAUDE.md)

- **R1 Host and shell.** `Host: windows`. PowerShell 7 only, never Bash. Begin every command with `Set-Location <worktree>;`. Absolute paths everywhere; `[IO.File]` with a relative path hits the main checkout.
- **R2 Build lane.** Never run `cargo` directly. Compiles: `pwsh tools/build-lane/lane.ps1 cargo <args>`. Live-DB tests: `pwsh tools/build-lane/live-db-test.ps1 <filter>`. Run every lane call in the foreground; read the output, do not rerun to read it.
- **R3 Lane order (code packets).** 1 `lane.ps1 cargo fmt -p <crate>`; 2 `lane.ps1 cargo clippy -p <crate> --all-targets -- -D warnings`; 3 `lane.ps1 cargo nextest run -p <crate> <filter>`; 4 the live-DB set the packet names; 5 `lane.ps1 cargo nextest run -p cimmeria-test-support sentinel_lint` and `lane.ps1 cargo nextest run -p cimmeria-server target_scan`. At most 5 fix rounds per check, then stop and report `failed`. Docs and research packets run no lane.
- **R4 Tests.** Unit tests in a sibling `<name>_tests.rs` or the named test file. Each test's doc comment says what reverting the change does to it. Revert proof: edit the runtime change out by hand (never `git stash`), run, copy the failing name and assertion into the report, restore, rerun green. A no-behaviour-change packet says so and pins its mechanism instead.
- **R5 File caps.** Soft cap 500 lines, hard cap 700; a new file is at most 400. `fight.rs` is 700 lines on `bba7606c0` and may not grow until NM-J21 lands.
- **R6 Seeds only.** Rows go in `db/resources/<Area>/Seed/`; no `db/scripts/*.sql`, no one-off UPDATE. Waves J0-J2 change **no seed**.
- **R7 Docs.** Files under `docs/` are CRLF: write with `[IO.File]::WriteAllText('<abs>', ($text -replace "`r?`n", "`r`n"), [Text.UTF8Encoding]::new($false))` or Edit a file that is already CRLF. Never hand-edit a `<!-- gen:NAME -->` block. `docs/gameplay/npc-ai.md` changes net 0. No IPs, credentials, account or character names; use template, entity and spawn ids.
- **R7b Client files.** No client bytes, images, audio, meshes, workbook content or extracted string dumps in git; identifiers, export indices, clip names, durations and hashes only. A client modification needs its own owner decision (D-NM109 pattern): hashes, a reproducible generator, an offline check, a rollback and a load proof, then the existing signing gate.
- **R8 Labels.** Every stated rule or cause carries one: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED, TEST ONLY / NOT TESTED LIVE, ARCHITECT RULING (id), OWNER DECISION (id, date), RECOMMENDED, PROPOSAL. A December 7 observation is player-reported evidence. A candidate cause is never written as the cause. "Server sent" is never written as "client played".
- **R9 Git.** Edit only the files the packet names. Commit locally with the packet's subject and the attribution lines your brief gives. No push, no `git stash`, no `git worktree prune`, no rebase.
- **R10 Report and return.** The report lists files changed (net lines), every lane call and result, the revert proof (code), sources read with hashes (research), open questions, and the Addendum 8 § 30 lines that apply: what is research, implemented, tested, patch loaded, observed, accepted. Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`. A stop condition returns `blocked` with the reason.
- **R11 Lab.** No J0, J1 or J2 packet touches the lab, a lease, a running client or the colo. Lab rows (J3, J7) each need the owner's fresh yes and a lease.
- **R12 Settled decisions.** Do not reopen D-NM58, D-NM59, D-NM60, D-NM63, OD-8, D-NM89, D-NM91 or D-NM95. Do not change reach 4.07 or leash 50 + 5 (D-NM73). ScavDog server speed follows the NM-D46b answer (raise to the run reference, [addendum-8-gate.md](addendum-8-gate.md) § 2.2), which supersedes the old 0.8125; it is outside Jaffa scope, and no Jaffa packet changes it. Do not raise `NPC_TURN_RATE_UNITS_PER_SEC` (D-NM90). Do not restore Beacon Pulse (D-NM62 (c)).
- **R13 Research packets** (J1, J04). Read the existing note first (each packet names it) and add only what it lacks. Local client copy only: the cooked tree the `re/` notes cite (`SGWGame\CookedPC`), or `game\sgw\` when populated; absent → return `blocked no client copy` (packets that read client files; the seeds-only J04a and J04b do not stop on it). Read-only: copy each package you parse to `$env:TEMP\<packet>\` and parse the copy; write nothing in the client tree. Record `<path relative to the client root>  <SHA-256>` (`Get-FileHash -Algorithm SHA256`) for every client file read. Check the [tools catalog](../../../tools/README.md#tools-catalog) and `crates/*/src/bin/` before writing a parser; a throwaway script lives in `$env:TEMP`, never in git. Ghidra MCP or headless Ghidra is allowed; x64dbg and the live client are not. Stop after the questions listed; no code changes.

## 3. Shared contract

- **Registry ids.** Every Jaffa template has one row in `registry/jaffa-roster-a.md` or `registry/jaffa-roster-b.md`, keyed by `template_id`, with the field numbers F1-F30 of [jaffa-master-registry.md § 2](registry/jaffa-master-registry.md). Profile records (F8-F28) are shared by template groups and keyed `JP-<name>`.
- **C17 hook.** A registry row links its C17 row (`registry/npc-completion.md`). The registry never holds stage cells. Jaffa C17 counts are counted over registry ids only.
- **Tactical layer (J22).** `npc_ai/tactical_profile.rs`: `EngageMode {None, Ranged, Melee, Hybrid}`, `TacticalIntent {RangedEngage, MeleeEngage}`, `TacticalProfile {mode, engage_range, melee_reach}`, `CoverBand {intent, attack_range, in_range, skip_cover, keeps_band}`; `tactical_profile(npc_id, &SpaceManager, npc_attack_range) -> TacticalProfile`; `cover_band(&TacticalProfile, dist, is_pet, chosen_max_range, melee_only, ranged_only) -> CoverBand`. Full shapes in [work-packets-ad8-j2.md § 1](work-packets-ad8-j2.md).
- **Ability role (J23).** `AbilityRole {AttackRanged, AttackMelee, Support, Passive, Unknown}` and `ability_role(Option<&AbilityDef>, &SpaceManager) -> AbilityRole`, in `tactical_profile.rs`.
- **Cast link (J25).** One DEBUG row per fired AI launch: target `npc_ai`, `event = "ai_cast_link"`, fields `npc_id`, `npc_name`, `target_id`, `target_name`, `ability_id`, `ability_name`, `cast_id`, `tactical_intent`. `cast_id` equals the `cast_id` of that launch's `abilities.lifecycle` `cast_phase` rows. Join key: `(npc_id, cast_id)`.
- **Turn profile (J24).** `npc_ai/turn_profile.rs`: `TurnProfile {body, rate_rad_per_sec, pre_turn_hold_rad, rate_label, hold_label}` and `turn_profile(&CellEntity) -> TurnProfile`.

## 4. J0 packets: baseline

### 4.1 NM-J01 Wireclient failure triage (ops)

- **Host:** windows. **Agent:** ops. **No worktree, no commit.**
- **Steps:** 1 `gh run view 47985323336 --log-failed` and save the panic of `script_session_live_db_sees_the_arrival_dialog` (the assert line and the 30 lines before it) to the report. 2 `gh run list --workflow wireclient.yml --branch main --limit 5` and record each conclusion and sha. 3 `gh run rerun 47985323336 --failed`, wait for it, record the conclusion.
- **Verdict (write one in the report):** `flake-ack-window` when the panic is the `keep-alives left {owed} ACKs owed` assert and the rerun passes; `regression` when the rerun fails the same way; `dialog-timeout` when the panic is the 30 s wait for dialog 2982; `infra` for a runner or database error.
- **Next:** `flake-ack-window` or `regression` on the ACK assert: dispatch NM-J01b. `dialog-timeout`: stop; the orchestrator opens an issue outside the Jaffa scope (it is not a Jaffa defect). `infra`: none.
- **Report:** `<root>\.claude\reports\npc-combat-master\NM-J01-ops.md`. Return `NM-J01 done - <report-path>` with the verdict in the report.

### 4.2 NM-J01b Bounded ACK pump in the arrival-dialog test (conditional)

- **Host:** windows. **Agent:** packet-coder. **Gate:** NM-J01 verdict `flake-ack-window` or `regression` on the ACK assert. **Worktree:** `mk-worktree.ps1 npc-combat-master/j0-j01b nm-j01b`. **Commit subject:** `test(wireclient): give the arrival-dialog ACK check up to five seconds (NM-J01b)`.
- **Rules:** R1, R2, R3 (crate `cimmeria-wireclient`), R4, R5, R9, R10.
- **Code:** `crates/wireclient/tests/it/script_session_live_db.rs`. Replace the single `script.pump(Duration::from_secs(1))` after the dialog wait with a loop of at most five one-second pumps that breaks as soon as `script.session.pending_acks_len() <= 4`, then keep the existing `owed <= 4` assert unchanged (the threshold is the contract; only the wait grows). Update the test's doc comment: why five seconds, and that a real keep-alive regression still fails it.
- **Test:** the same test. Live: `pwsh tools/build-lane/live-db-test.ps1 --wireclient script_session`, three consecutive green runs. Revert proof: not applicable (a test-only change); say so.
- **Stop:** if `pending_acks_len` does not exist under that name, use the accessor the existing assert reads; if none is public, return `blocked`.
- **Docs:** none. Report `NM-J01b-coder.md`.

### 4.3 NM-J02 Build and client identity record (absorbs NM-U70)

- **Host:** windows. **Agent:** packet-coder (docs only). **Worktree:** `mk-worktree.ps1 npc-combat-master/j0-j02 nm-j02`. **Commit subject:** `docs(npc): build and client identity for the Jaffa campaign (NM-J02)`.
- **Rules:** R1, R7, R7b, R8, R9, R10, R13 (read-only hashing).
- **Read first:** `worknotes/nm-u00.md` (deployment identity, Dec 7) and the NM-U70 row in [work-packets-ad7.md](work-packets-ad7.md).
- **Write:** new `docs/analysis/npc-combat-master/worknotes/nm-j02-build-identity.md` (at most 150 lines) with: (a) main sha at the time of writing and the last release tag with its sha (`git tag --list 'v2026-12-*' --sort=-creatordate`, `git rev-list -n1 <tag>`); (b) the client executable and every package the J1 notes will read (`SGW.exe`, `SGWAnimTrees.upk`, `WP-Jaffa*.upk`, `KD_WP-Jaffa*.upk`, `KIS-abilities_human*.upk`, `KIS-abilities_jaffa*.upk`, `BS_JaffaMale*`, `BS_JaffaFemale*`, the Jaffa FEV/FSB banks, plus every client file named in the Read first or Questions lines of NM-J11 to NM-J19 (open each packet and list the files; expect `JM_Animation*`, `JF_Animation*`, `AnimMap.xml`, `NPC_Jaffa*`, `KD_WP-Human*`, the armour packages, `PFX-abilities*` and `VFX-Weapons*` where those packets name them), each as `<relative path>  <size>  <SHA-256>`; (c) a "how to reproduce" line giving the command; (d) what is not known (the colo client build, the player's client build), labelled UNRESOLVED.
- **Stop:** no client copy → write (a) and (d) only and return `done` with the note saying so.
- Report `NM-J02-coder.md`.

### 4.4 NM-J04a Jaffa roster, armed and named templates

- **Host:** windows. **Agent:** game-archaeology-specialist (docs). **Worktree:** `mk-worktree.ps1 npc-combat-master/j0-j04a nm-j04a`. **Commit subject:** `docs(npc): Jaffa roster rows, armed and named templates (NM-J04a)`.
- **Rules:** R1, R7, R7b, R8, R9, R10, R13 (seeds and docs only; no client read needed).
- **Scope:** every template of `npc/jaffa-family.md` variants V1-V6 and V12 (34, 35, 82, 92, 159, 160, 189, 200-209, 221, 440, 442, 444, 1333, 1371, 1380, 1381, 1406), plus any `entity_templates*.sql` row whose body set is `BS_JaffaMale.*` or `BS_JaffaFemale.*` and which is not in V7-V15 (list each found).
- **Write:** new `docs/analysis/npc-combat-master/registry/jaffa-roster-a.md` (at most 400 lines): one row per template with F1-F8, F12, F13, F14, F16, F26 from the seeds (`db/resources/Entities/Seed/entity_templates*.sql`, `ability_set_abilities`, spawn seeds), the § 6 category (rules in [jaffa-master-registry.md § 3](registry/jaffa-master-registry.md)), the profile key (`JP-*`, PROPOSAL), placed spawns (count, world), and the C17 row link (or "no C17 row" when absent). Fields not in seeds: UNRESOLVED, never guessed.
- **Read first:** `npc/jaffa-family.md`, `audit/jaffa.md`, `registry/roster-312-reconciliation.md`, `registry/roster-defects-jaffa.md`, `registry/npc-completion.md`.
- **Do not** touch `jaffa-master-registry.md` or C17. Report `NM-J04a-coder.md`.

### 4.5 NM-J04b Jaffa roster, unarmed, female, Unas, clones, pets

- As NM-J04a, with scope V7-V11 and V13-V15 (83-91, 93-102, 111, 112-131, 138, 139, 142-144, 105-110, 132-137, 1340, 1342, 1343, the V13 lineup clones, V14 passive, pets 351 and 352). Writes `registry/jaffa-roster-b.md` (at most 400 lines). Unas are their own family: rows get category "Unas (separate family)" and no Jaffa profile. Lineup clones and debug templates get "visual reference" or "debug clone" unless a placed spawn says otherwise. Worktree `npc-combat-master/j0-j04b nm-j04b`. Commit subject `docs(npc): Jaffa roster rows, unarmed, female, Unas and clones (NM-J04b)`. Report `NM-J04b-coder.md`.

### 4.6 NM-J03 Ledger reconciliation (last in J0)

- **Host:** windows. **Agent:** documentation-writer. **Worktree:** `mk-worktree.ps1 npc-combat-master/j0-j03 nm-j03`. **Commit subject:** `docs(npc): Addendum 8 ledger rows and J0 results (NM-J03)`.
- **Rules:** R1, R7, R8, R9, R10.
- **Edit `docs/analysis/npc-combat-master/`:** `README.md`: an "Addendum 8 update (date)" paragraph after the Addendum 7 one (merged PRs, J0 results, the wireclient verdict); NM-U03 Done (#2317); NM-U16a Done (#2313); NM-U17 row → "Superseded by NM-J24 for Jaffa templates; open for the other families"; NM-U70 → "Absorbed by NM-J02"; D-NM99-D-NM111 rows in the Decisions table with the status the gate gives; one ledger row per NM-J packet. `owner-decisions.md`: add D-NM102-D-NM111 to the open list with links to [addendum-8-gate.md](addendum-8-gate.md). `waves.md`: one row per J wave. `registry/implementation-matrix.md`: the Jaffa row's "next" column points at J2 and J3. `re/group-tactics-spec.md` § 6: one line saying D-NM45 answered the direction (2026-12-05) and the rules are asked as D-NM104.
- **Do not** edit a generated block or any status doc (`docs/gap-analysis*`, `docs/project-status.md`). Report `NM-J03-coder.md`.

## 5. J1 packets: evidence closure (research, R13)

Each J1 packet: **Host:** windows. **Agent:** game-archaeology-specialist. **Rules:** R1, R7, R7b, R8, R9, R10, R13. Worktree `mk-worktree.ps1 npc-combat-master/j1-<id> nm-<id>`; commit subject `docs(npc): <topic> (NM-J1n)`; report `<packet>-coder.md`. Each writes one new file of at most 300 lines that starts with a sources-and-hashes table and ends with "Answers" (one line per question, labelled) and "What this does not settle".

### 5.1 NM-J11 Staff weapon mode route (StaffMelee or StaffRanged)

- **Read first:** `re/player-melee-path.md` (3c, Cause 4), `worknotes/nm-d09a-smg-stance.md`, `re/humanoid-turn-in-place.md`, `docs/analysis/npc-combat-v1-1/worknotes/NX-07.md`, `docs/protocol/*-dispatch-table.md` (method 22).
- **Questions (Ghidra):** Q1 Which code writes `pawn+0x3D1` (MeleeDistance) for a remote NPC pawn, and from what input? Q2 Callers of `GameBeing_IsTargetInMeleeRange 0x00dff880` and of the poll `FUN_00dff930`: does a remote NPC's state drive either? Q3 Method 22 `onMeleeRangeUpdate` (handler `FUN_00e01b80`, stores range ×100 at `gb+0x150`): unit and owner (the being it is sent to, or the observer?), and whether it changes a remote NPC's `pawn+0x3D1`. Q4 Does any other input (`BSF_IN_COMBAT`, a weapon change, a sequence) switch StaffMelee and StaffRanged; JaffaAnimTree exports 586/587 TransitionByStance semantics (what triggers a transition and which clip plays).
- **Write:** `re/jaffa-weapon-mode.md`. Its Answers feed NM-J26 directly: what value to send, to whom, when, and whether the client switches posture from it.

### 5.2 NM-J12 Staff melee presentation (710)

- **Read first:** `worknotes/nm-u01-jaffa-melee.md`, `worknotes/nm-u02-jaffa-melee-mix.md`, `npc/jaffa-family.md` (melee Kismet 346, 348-352).
- **Questions:** Q1 KD_WP-Jaffa export 1 (MeleeInfo) and exports 515/516 (Melee1, Melee2): clip, effect, sound, socket and timing fields. Q2 Which of the 76 WP-Jaffa body components reference which of the three. Q3 KIS-abilities_human 2612/2613 and the random selectors 3793-3796: which selector 710's event set reaches, and whether it can pick a variant (Melee3, Melee4) that the component lacks. Q4 Does any package define Melee3/Melee4 for the Staff components. Q5 Which seed rows (event set, sequences) Cimmeria sends for 710 today.
- **Write:** `re/jaffa-staff-melee-presentation.md`. The "missing variant" hypothesis stays a hypothesis until Q3 and Q4 answer it.

### 5.3 NM-J13 Staff ranged presentation (584)

- **Read first:** `npc/jaffa-family.md` (H2 `pfxDart`), `worknotes/nm-u01-jaffa-melee.md`, the 1644 / 3154 seed rows.
- **Questions:** Q1 KD_WP-Jaffa exports 31, 468, 546, 77, 156, 233, 311, 389: role, clip or effect, sound, timing. Q2 Muzzle socket: where the client resolves it when the socket array lacks it (BodyComponent, weapon mesh, AnimTree attachment). Q3 Does sequence 3154 name `pfxDart`, and what draws the visible projectile today (one send or two). Q4 Projectile speed (10000 UU/s claimed) and whether the hit is timed to it client-side. Q5 Weapon placement in OtoC/CtoO transitions (WP-Jaffa exports 405/406; StaffActive, StaffAttachment, LHandJaffa, LHand7Rig).
- **Write:** `re/jaffa-staff-ranged-presentation.md`. Any duplicate projectile, damage or impact found is listed as a defect candidate.

### 5.4 NM-J14 Unarmed and odd Jaffa variants

- **Read first:** `worknotes/nm-u14-bull-jaffa.md`, `npc/jaffa-family.md` (V3, V5, V6, V9), `registry/assignment-proposals-jaffa.md`, `registry/aggro-donors.md` § 5.
- **Questions:** Q1 Hand2Hand: the four attack variants (clip names and lengths) in the Jaffa body sets. Q2 Template 82 (Bull): which clip set 390 / ability 733 / sequence 346 resolves to on that body; whether the one-time aggro cue `xSignalRally` (set 792) is the rally gesture. Q3 Template 92 (Hyena, HandToHand), 189 (staff set, no staff), 143 (Ra Officer on fists), 144 (Ra Jaffa on fists): body set, weapon component, kit, and what the original data says each should hold.
- **Write:** `re/jaffa-unarmed-variants.md`, and fill `registry/assignment-proposals-jaffa-set390.md` (today 571 bytes) with the set 390 evidence, labelled PROPOSAL.

### 5.5 NM-J17 Jaffa ability candidates

- **Read first:** `registry/ability-evidence.md`, `registry/assignment-proposals-jaffa.md`.
- **Questions:** for each of 1482, 1652, 1654, 1676, 1679, 1691, 1695, 1724, 1833, 1859, 2327, 2329, 2330, 2332, 2333, 2445, 2449: definition (seed row), weapon, target type, range, cooldown, warmup, Health/Focus cost, threat, event set, Kismet, animation, audio, VFX, interrupt, counterplay, and a proposed role (§ 18 ladder) labelled PROPOSAL. Also KIS-abilities_jaffa exports 40/41 (PFX-leadership, PFX-IntimidateTarget) and why they sit under a Death sequence.
- **Write:** `registry/jaffa-ability-candidates.md`. No assignment; it is the input to D-NM105.

### 5.6 NM-J19 Stepped humanoid turn: root cause

- **Read first:** `worknotes/nm-u16-rotation.md`, `worknotes/nm-u16-ruling.md`, `registry/turning-humanoid.md`, `re/humanoid-turn-in-place.md`, `crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs` (`facing_tick`, `pre_turn_hold`).
- **Questions:** Q1 Server: how often an NPC's yaw reaches the client (the 100 ms facing tick, the 2 s AI cadence, the movement update cadence and what gates a send); cite the send path. Q2 Client: the remote yaw filter (NM-T01 four-tick ramp), its rate, and whether a 100 ms step with no velocity plays TurnInPlace or snaps. Q3 Which of these produces a visible step (a hold, a pause, overshoot, foot slide), labelled; the AnimTree `DirDegreesPerSecond` 900 is a client blend rate, not a server rate. Q4 What a lab run must measure to tell them apart (input to a J3 V-row).
- **Write:** `re/humanoid-stepped-turn.md`. No code; no global AI frequency change is proposed (Addendum 8 § 14).

### 5.7 NM-J15 Zat and Cannon completeness (wave J1b)

- **Questions:** the 35 Zat and 5 Cannon WP-Jaffa components: meshes (Cannon 2A-5A are null), firing objects, effects (`WFX-SecurityZatTracer`, `ExploElectricSmall`, `xShocked`), sounds (`zat_elec_1a`), and whether the Zat firing object references the staff muzzle. Which 1A-5A variants are complete enough to assign; 1A-5A are not level brackets (STRONGLY INFERRED, Addendum 8 § 13).
- **Write:** `re/jaffa-zat-cannon.md`. Input to D-NM106.

### 5.8 NM-J16 Jaffa armour catalogue (wave J1b)

- **Questions:** the 27 armour packages (§ 17 list) and the three material-only sets (Apophis, Horus, Morgan): components, materials, which templates use each today, which combinations exist in the original data and which would be RECONSTRUCTED, and the named-character components in `NPC_Jaffa*` (which templates use each, which are Jaffa-only). Text only: no images in git.
- **Write:** `registry/jaffa-armour-catalogue.md`. Input to D-NM107.

### 5.9 NM-J18 Jaffa audio inventory (wave J1b)

- **Questions:** the Jaffa entries of the 70 FEV projects and 140 FSB4 banks: staff (490 samples) and Zat (455) events, `rx/rxtosr`, `sr/death`, `rx/death`, `foot_w2`; which event each ability and transition would use; confirm there is no Jaffa voice bank (Addendum 8 § 19) and list what a player hears today instead.
- **Write:** `registry/jaffa-audio-inventory.md`. Input to D-NM108. Names and event paths only; no audio in git.
