# NPC combat master: disposition of the final combat master directive

> Input: the owner's "Final Combat Master Directive" (2026-12-01, 25 sections), relayed by the orchestrator. It adds to the Master Handoff (`evidence/lomiada-master-handoff-2026-11-29.txt`), the reviews and Addendum 4 ([addendum-4-disposition.md](addendum-4-disposition.md), #2139), and replaces nothing. The directive itself is not committed: it links third-party oral-history sources, and this file keeps only the requirements and where each one lands. New packets: [work-packets-final.md](work-packets-final.md). Ledger: [README.md](README.md). Owner decisions: [owner-decisions.md](owner-decisions.md).

Written by the architect, 2026-12-01, at origin/main 4cc628a62 (#2142). Its § 24 asks for a concise disposition and targeted amendments, not a new plan: no packet is redesigned here. Nothing in this file is live-verified.

## 1. Baseline reconciled (its § 2, § 24 item 1)

The directive's review anchors (main 24ac6b0a4, the #2139 head) are historical. Since then:

| PR | Packets | State at 4cc628a62 |
|---|---|---|
| #2135 | Wave A4: NM-A15, A16, A17 (per-ability scheduling, projectile travel) | merged |
| #2136 | NM-K06 (target frame survives a failing portrait call) | merged; the patch is not client-loaded or published |
| #2137 | Wave E2: NM-E07a..f, E20 | merged |
| #2138 | Wave B2c part: NM-B07a, B07b (cover pick, fire while walking when facing) | merged |
| #2139 | Addendum 4 ledger (40 packets) | merged |
| #2140 | NM-D32 Jaffa family dossier | merged |
| #2142 | NM-A29 execution model and timing source per NPC ability | merged |
| #2143 | Wave H0: NM-P01, T01, T02, T03a, T03b, T04 | open |
| #2141 | Wave H1: NM-T05, D29 | merged |
| #2144 | NM-A28 (A4 synchronization tests) | open, review fix pass 1 committed |

Nothing merged since #2100 has been graded in the game client by a tester; merged is not deployed, and deployed is not tested (its § 20, § 22).

## 2. Policies adopted (D-NM42, architect)

These are operating rules, not packets. They apply from now on and are repeated in [RESUME.md](RESUME.md).

1. **Autonomous operation (its § 18).** Already the campaign's model: the orchestrator keeps dispatching while any packet is Ready. It asks the owner only at an established gate, on an unresolved design call, on new client-patch scope, for a lab or deployment action, on a serious regression, or when no independent work remains. Non-urgent decisions are collected and asked together, normally with the daily checkpoint.
2. **Batched gameplay testing (its § 19).** A tester session on the test server is requested only for a meaningful batch: a complete NPC proof, several related NPC improvements, a shared foundation change across attack types, a complete ownership/UI feature, a turning and locomotion reconstruction, or an encounter reconstruction. There is no minimum PR count. Every candidate is a row of the test-readiness queue (`registry/test-readiness.md`, NM-Q01) with the 15 fields its § 19 lists, plus retest triggers and state.
3. **Technical lab gates (its § 19 exception).** These lab runs are not gameplay batches; each still needs the user's yes and a lease (D-NM25, D-NM28, D-NY11): NM-V00 (first one-shot route), NM-A12b-4 and every other patch lab-load (original-client package loading, D-NM26), the NM-V07 baseline (turning baseline before NM-T07), and any shared client patch that could break others. When the orchestrator asks for one, it says which work it unblocks and why it cannot wait for the next batch.
4. **Test release versus integration (its § 20).** Routine reviewed PRs keep merging. A gameplay test batch is handed off only after the 16-step release check in the handoff template (NM-Q01): it names the release, the confirmed running server commit, the seed revision, the client build and the signed manifest. Published is not deployed and deployed is not tested. Whether colo releases themselves wait for a batch is D-NM43 (owner); until it is answered, D-NM22 and D-NM26 stand.
5. **Test handoff (its § 21).** One consolidated handoff per batch from `templates/test-handoff.md` (NM-Q01). Stable ids: batch `TB-<yyyymmdd>-<n>`, case `TC-<subject>-<nnn>` (subject is `T<template id>` for one NPC, or a shared area: `TURN`, `AGGRO`, `SYNC`, `SOUND`, `COVER`, `OWN`, `MUSIC`, `REG`). Ids are never reused. Results: PASS, FAIL, PARTIAL, NOT TESTED, NOT APPLICABLE, BLOCKED; PARTIAL is not a pass. A previous PASS stands unless one of the case's listed dependencies changed; a shared-system change lists the cases it invalidates.
6. **Completion reporting (its § 22).** Contract C17 stays mandatory. Every status report leads with the per-NPC C17 matrix (NM-M02, `registry/npc-completion.md`); until M02 merges, the report says so and gives no completion percentage. Packet completion is ledger work, never gameplay completion: an implementation packet can be Done while its NPC stays open at stages 7-10. A negative UAT result reopens the issue whatever the packet status (the addendum-4 § 5 reopen list mechanism).
7. **24-hour checkpoint (its § 23).** About every 24 hours the orchestrator has a checkpoint record written to `checkpoints/<yyyy-mm-dd>.md` from `checkpoints/TEMPLATE.md` (NM-Q02). With no batch ready it says exactly: "No meaningful new gameplay test batch is ready yet. Development is continuing." No test request is manufactured for a checkpoint, and no new plan is written for one.

## 3. Section-by-section disposition (its § 3-23)

"Existing" names the packet and how its acceptance covers the point. "Amended" means the acceptance changes in [work-packets-final.md § Amendments](work-packets-final.md#amendments-to-existing-packets) (dispatch rule 11: the later amendment wins). "New" names the new packet. "Policy" refers to § 2 above.

| § | Requirement | Disposition | Packet(s) and how acceptance covers it |
|---|---|---|---|
| 3 | Six 2026 oral-history sources (SGW-H01..H06): speaker, chapter timestamps, findings | New | NM-H01: `registry/historical-evidence.md`, one row per source chapter used, link validated, concise finding in the campaign's words, no transcript. Cross-references `docs/analysis/four-zone-planning/story-research.md`, which already uses the narrative episode |
| 4 | Contemporary interviews, archives, Wayback captures; validate each link | New | NM-H01 step 3: each of the four starting links fetched or marked `dead`/`moved`, with a Wayback capture where one exists |
| 5 | Evidence classes; interviews are not implementation evidence | New contract C18 | [work-packets-final.md § Contract C18](work-packets-final.md#contract-c18-historical-evidence-classes): 15 source classes, recorded beside the C2 label; a recollection, design intention or concept-art class alone caps the C2 label at STRONGLY INFERRED and never sets a number, formula, binding or timing |
| 6.1 | Coordinated group behaviour, roles, flanking, assist, suppression, cover denial, retreat | Existing + New | NM-B14 (per-role data: `minIdealRange`, `useCover`, `bCoverFromTarget`); B07a/B07b (merged #2138: cover pick, fire while walking); B04, B11, B12, B13 (spacing). Missing: any group-level coordination. New NM-H04a looks for explicit role assignment, encounter coordination or shared state in the client, the `.def` files, the legacy server and the seeds, and states that independent target or cover choice is not coordination |
| 6.2 | Directional cover, cover rays, modifiers, the client cover indicator, posture, entry and exit | Existing + New | `docs/architecture/cover-system.md`, `crates/cell-cover/`, `fight_cover.rs` (current); B07a. Missing: direction-relative protection, cover in hit resolution and the client indicator. New NM-H04b. Implementation is cut at the NM-H04c gate (D-NM45 only where no original data exists) |
| 6.3 | The role of Focus in combat; no invented second health bar | New | NM-H05 from `docs/reverse-engineering/findings/combat-formulas-*.md`, `stat-scaling-formulas.md`, the effects and the `.def` files. NM-A04, A08, K06 only cover displaying Focus |
| 6.4 | Encounter diversity: roles must play differently | Existing | B14 (roles), T03a and T03b (body classes), each dossier (D24, D26, D30..D34) and M02. The handoff template (NM-Q01) gets a per-NPC "differs from" expectation row. No new packet |
| 7 | Speed-of-sound propagation, planetary atmosphere, attenuation; seven-way timing split; no double delay; four observers | Existing + New | NM-A26b owns U1 (the SpeedSound value) and per-script `SpeedSoundDelay`; `re/sound-inventory.md` U1; `re/client-combat-timing.md`; NM-D18. New NM-H02: world and planet parameters, attenuation and filtering, the seven-way taxonomy, a double-delay audit of the merged server timing (A15..A17, #2135) against the client's own delays, and a four-observer measurement plan that NM-V01 runs (amended) |
| 8 | Combat Engagement Music (Engage Grey, Engage Blue), escalation inputs, client system present but undriven? | New | NM-H03. Lead: the 28 sequences 2694-2716 and 2718-2722 (there is no 2717; 2723 is a different script) all run `KIS-abilities_human.EngageMusicSystem_Default` on event ids 5005-5018, held by event set 570 (2694-2707) and 1025 "Mob event set" (2708-2716 and 2718-2722) (`db/resources/Events/Seed/sequences.sql:2451-2505`); no server code names it. NM-H03b (gate) cuts the server-driven restoration; D-NM44 only if it needs a client patch or any non-original music. Lower priority than turning and synchronization (its § 8) |
| 9 | Straegis articulation per Straegis NPC; mechanical unfold robot identity | Existing + New | D26 (Beacon), D13, K02, K03 (Titan), D07 (Fighter row), T03b (hover and mechanical turning). Missing: the component-level body study and the unfold search. New NM-H06a (Straegis articulation) and NM-H06b (mechanical unfold identification). Neither assigns immunity, penetration or the unfold to an NPC without evidence |
| 10 | Every dossier generates follow-ups; mechanically checked template-to-dossier-to-verification mapping | Amended + New | D34 amended: each dossier ends with a deficiency table, every row one of the five dispositions; the architect cuts the packets on return. M02 amended: a `follow-up` column. New NM-Q03 (gate: M02 merged): a `coverage_check.py` mode that fails when a combat-capable template lacks a matrix row, a dossier link or reason, or a disposition |
| 11 | Natural animated turning, body-specific locomotion models | Existing | T01..T04 (#2143), T05 (#2141), T06, T07, V07; T03a and T03b cover humans, Jaffa, Goa'uld, Asgard, quadrupeds, large and small creatures, walkers, hover, flying, stationary and rooted bodies. D-NM34 asked at the T06 gate |
| 12 | Recognizable aggro, not replayed per tick | Existing | S01, S02, S03 (S03-2: never per tick; S03-3: not on a target move) |
| 13 | ScavDog complete proof | Existing | D24, D25, V00, V05, C14a, K05; one bite is not the proof (V05's acceptance) |
| 14 | Beacon, Twilla, Ancient Drone, Jaffa, Horden, remaining roster | Existing | D26..D28 and A12b; D29 (#2141), D30, K07; D31, K08, D17; D32 (merged #2140), C08, D10; D33; D34 in its P4 order |
| 15 | Ability execution and synchronization per attack | Existing | A14, A15..A17 (merged), A24..A27, A28 (#2144), A29 (merged #2142), A30. The sound-propagation split comes from NM-H02; Focus changes from NM-H05 |
| 16 | First-hit ownership, per-observer UI, two clients | Existing | O01 (reads `tappedEntity`, `tappedSquad`), O02..O05, V06; D-NM36..D-NM38 |
| 17 | Census beyond the QA install; build identity; historical leads | Amended | C15a (Editor tree), C15b amended: record the build identity from the files for each of the five historical version leads it can find locally; read the public betaarchive thread and the Naquadah project's public notes as leads only (no downloads of client files, nothing committed); list any local original PacketLogs |
| 18 | Autonomous operating model | Policy 1 | dispatch rules unchanged |
| 19 | Batched testing, the test-readiness queue, technical lab gates | Policy 2, 3; New | NM-Q01 |
| 20 | Merge versus test-release, 16-step procedure | Policy 4; D-NM43 | NM-Q01 handoff template carries the 16 steps |
| 21 | Consolidated handoff, stable ids, result vocabulary | Policy 5; New | NM-Q01 |
| 22 | C17 completion policy, report the matrix first | Policy 6 | NM-M02 (amended), RESUME rule |
| 23 | 24-hour checkpoint | Policy 7; New | NM-Q02 |

Its § 25 (phase completion) is the campaign's existing close-out (waves G1..G3) plus engagement music "where recoverable" (NM-H03, H03b). The player-character combat phase stays out of scope.

## 4. Genuinely missing items

Everything else maps to an existing packet. These had no owner:

| # | Item | New packet | Wave |
|---|---|---|---|
| M1 | The test-readiness queue and the gameplay test-handoff template | NM-Q01 | J0 |
| M2 | The 24-hour checkpoint template and first record | NM-Q02 | J0 |
| M3 | A historical developer evidence registry with the C18 classes | NM-H01 | J0 |
| M4 | Sound propagation beyond the SpeedSound value; the double-delay audit | NM-H02 | J0 |
| M5 | Group coordination evidence | NM-H04a | J0 |
| M6 | Directional cover, cover modifiers and the cover indicator | NM-H04b | J0 |
| M7 | Combat Engagement Music | NM-H03, then H03b (gate) | J1, J2 |
| M8 | The role of Focus | NM-H05 | J1 |
| M9 | Straegis articulation per Straegis NPC | NM-H06a | J1 |
| M10 | The mechanical unfold robot's identity | NM-H06b | J1 |
| M11 | Implementation of group tactics and directional cover | NM-H04c (gate) | J2 |
| M12 | The mechanical completion-mapping check | NM-Q03 (gate) | J2 |

## 5. New decisions

| Id | Question | Who | Status | Recommendation |
|---|---|---|---|---|
| D-NM42 | Adopt the operating policies of § 2 (batched testing, technical lab gates, handoff ids and vocabulary, C17-first reporting, the 24-hour checkpoint) | architect | Decided | They restate the directive inside the existing gates; no owner approval is changed |
| D-NM43 | Do colo releases keep the wave-boundary cadence (D-NM22, D-NM26), or does the campaign hold NPC-visible changes back from the colo until a test batch is ready? | owner | BlockedDecision, non-blocking | Keep the cadence: main stays deployable, other campaigns release on the same colo, and holding back would need feature flags. The batch is a handoff that names an already deployed, confirmed release; client patches still enter the signed manifest only after their lab-load and the owner's signature |
| D-NM44 | Engagement music: if restoring it needs a client patch, or any non-original music, approve it or record a limitation | owner | Conditional, BlockedDecision | Raised at the NM-H03b gate only if NM-H03 finds the client system cannot be driven by server events alone. Server-only restoration with original assets needs no decision |
| D-NM45 | Where NM-H04a and H04b find no original coordination or cover-modifier data: reconstruct coordinated tactics and directional cover modifiers (labelled RECONSTRUCTED, tunable per template), or keep independent NPC behaviour as a Known limitation | owner | Conditional, BlockedDecision | Raised at the NM-H04c gate. Recommend a small reconstructed set (one frontline, flankers, ranged support) only for templates whose role data (B14) supports it; never change the RPG hit resolution without evidence |

Standing gates unchanged: lab use needs the user's yes per run and a lease (D-NY11, D-NM25, D-NM28); a patch is lab-loaded before the signed manifest (D-NM26); target-frame and health-bar patches are shown to the owner first (D-NM29); real-package UPK work stays offline on copies (D-NM33); a client patch outside the approved set needs OD-5; seeds only, no `db/scripts` migration; no client bytes, extracted audio or third-party transcripts in the repo.
