# NPC combat master: owner decisions, one list

> Type: decision register (architect). Last updated 2026-12-08 (owner answers D-NM89, D-NM91, D-NM95; D-NM98 raised, see [addendum-7-gate.md](addendum-7-gate.md)); before that 2026-12-06, after Lomiada's addendum 6 ([addendum-6-disposition.md](addendum-6-disposition.md)) and the owner's answers of the same day ([§ Answers of 2026-12-06](#answers-of-2026-12-06-and-the-open-list)); before that 2026-12-05, after the owner's consolidated addendum 5 ([addendum-5-disposition.md](addendum-5-disposition.md); answers in [§ Addendum 5 answers](#addendum-5-answers-2026-12-05)); before that, 2026-12-01, after the final combat master directive ([directive-final-disposition.md](directive-final-disposition.md)); before that, after Lomiada's three scope points (r3d, [work-packets-r3d.md](work-packets-r3d.md)) and the owner's answers to BD-L1, BD-L2 and BD-L4. Every decision this campaign has open, conditional or already answered, in one place. The ledger's [§ Decisions](README.md#decisions) keeps the full decision rows; this file gives, per open or conditional item, the question, the architect's recommendation, and the technical consequence of each option. The orchestrator asks the owner (AskUserQuestion) when the gate named in the item is reached; the architect never asks (dispatch rule 6). Answers go into README § Decisions with the date, and the item here moves to [§ Answered](#answered).

## Summary

| Item | Decision | Who decides | Status | Raised at |
|---|---|---|---|---|
| OD-1 | D-NM27: the patcher operations the client patches need | architect, per operation | Open (architect); listed for visibility | each wave K0 result; each K02, K03, K07, K08 edit |
| OD-2 | Ashrak 211 armour and mask tier, if the original is not found | owner | **Answered 2026-12-05** (§ 2.13): research first (NM-D44, D44b), keep the look; NM-D15 follows | NM-D15 gate, only if NM-D20 step 5 is UNRESOLVED |
| OD-3 | D-NM31: NPC-to-NPC separation, if no original evidence exists | owner (Lomiada advises) | **Answered 2026-12-05** (§ 2.3, D-NM31): server-authoritative separation per body, labelled RECONSTRUCTED | NM-B12 gate, only if NM-B09 finds an override that clears pawn-pawn blocking, or leaves runtime blocking UNRESOLVED (NM-B10 left it UNRESOLVED), or a server separation mechanism has no original evidence of its own |
| OD-4 | Large-body radius source, if no per-body value is found | owner | **Answered 2026-12-05** (§ 2.2): original mesh physics extents, per body, where the collision radius is not recoverable; table NM-B15, then NM-B04 | NM-B04 gate, only if NM-B09 and NM-B10 both stay UNRESOLVED |
| OD-5 | A client patch outside D-NM8, D-NM10, D-NM11, D-NM24 and D-NM29 | owner | Conditional, BlockedDecision per patch | each NM-K09 cut; the NM-K07 gate when its edit list leaves MOB_TwillaTree.upk or needs client code (NM-D22 ruling) |
| OD-6 | Sign and publish each built patch | owner | BlockedDecision per patch (NM-K10) | after the patch's lab-load passes |
| OD-7 | Each reconstruction proposal | owner | Conditional, BlockedDecision per item | NM-G07 `reconstruction-proposals.md` |
| OD-8 | Each RECONSTRUCTED ability assignment | owner | **Ten per-template dispositions CONFIRMED 2026-12-06** (set 3 removal from template 260 waits only for the owner's yes: NM-E25 merged, [registry/od8-dispositions.md § 2](registry/od8-dispositions.md)); the three batches below stay as history. Earlier status: BlockedDecision **per template** (§ 8: no blanket approval); batches from NM-E22a, b, c | `registry/assignment-proposals.md` § OD-8 batches (NM-E07f; [work-packets-e2.md](work-packets-e2.md)) |
| OD-9 | Lab use, per run | user | Asked at run time (D-NY11); the 2026-12-06 grant covered session 2 only. V05-3 and V06 agreed as separate later runs 2026-12-06, each still needing its own prep, a lease check and an owner go | NM-V00, V01..V04, G03 |
| D-NM28 | Extra focused lab probe NM-V00 | owner | **Answered: APPROVED 2026-11-30** | -- |
| D-NM29 | Target-frame fixes outside D-NM11 | owner | **Answered: YES 2026-11-30** | -- |
| OD-10 | Beacon beam-end client patch | owner | **Answered: "Approved for client patch" 2026-12-01** (wave A12b; its BD-1..BD-5 are in [work-packets-a12b.md](work-packets-a12b.md)) | -- |
| BD-L1 | Where the 312-template inventory comes from | owner, asking Lomiada | **Partly answered 2026-12-01**: the owner is asking Lomiada for the source; NM-E20 searched and did not find it ([worknotes/NM-E20-312-source.md](worknotes/NM-E20-312-source.md)) | NM-E20 result |
| BD-L2 | Editor-download tree as original evidence | owner | **Answered: YES 2026-12-01** | -- |
| BD-L3 | U5: the school `abil_strae` maps to for the Straegis bodies (sound row M8) | owner | Conditional, BlockedDecision | NM-C09b row M8, if its outcome hangs on the mapping |
| BD-L4 | Bind a same-function donor asset, labelled RECONSTRUCTED | owner | **Answered: YES 2026-12-01** | -- |
| BD-L5 | Server remap of `<Unknown Ability>` ids 77, 3500-3503, 3510 to client-known ids | owner | Conditional, BlockedDecision | NM-C13c candidates, at the NM-E13b gate |
| BD-L6 | A client-side preload patch for a first-use load hitch (H6) | owner | Conditional, BlockedDecision | only if NM-A24 or NM-G03 confirms the hitch |
| BD-L7 | Whether NM or the pets follow-up owns the Lo'taur and Prime pet event sets | owner | Conditional, BlockedDecision | NM-C13c candidates, at the NM-E13b gate |
| D-NM34..D-NM41 | Addendum 4 decisions | owner | **Answered 2026-12-05** (§ 2.1, 2.4, 2.7..2.12); D-NM36 leaves sub-decisions (NM-O02); [addendum-5-disposition.md § 3](addendum-5-disposition.md#3-the-20-decisions) | each at its own gate |
| D-NM43 | Colo release cadence: wave boundaries (D-NM22, D-NM26) or test batches | owner | **Reaffirmed 2026-12-05** (§ 11): batched gameplay validation; grants no lab, signing or deploy authority | the first test batch NM-Q01 marks ready |
| D-NM44 | Engagement music: a client patch or non-original music, or a limitation | owner | **Answered 2026-12-05** (§ 2.14): original music only, validate #2182 first (NM-H07), default off | NM-H03b gate, only if NM-H03 finds the server cannot drive the client system alone |
| D-NM45 | Group tactics and directional cover with no original data: reconstruct, or keep independent behaviour | owner | **Answered 2026-12-05** (§ 2.6): gradual per-NPC reconstruction, original mechanisms first | NM-H04c gate, after NM-H04a, H04b and B14 |
| D-NM49 | NID Guard shot sound: accept the 345.708 UU/s SpeedSound delay or approve a map or client change; allow the M1 reconstruction for the missing SMG hit sound (D-NY2) | owner | **Answered 2026-12-05** as D-NM49a (§ 2.15: measure, NM-H08, V13) and D-NM49b (§ 2.16: original audio after a listening test, NM-H09) | NM-D18 |
| D-NM50..D-NM54 | Addendum 5: hover per body; Titan resend 4 s, effects through the walk home, onset timing, respawn state | owner | **Answered 2026-12-05** (§ 2.5, § 3.1..3.4) | -- |
| AD5-1 | D-NM36 ownership sub-decisions (group join and leave, quest credit, XP split, owner death, range, disconnect, leash reset, expiry) | owner | **Answered as D-NM63** (2026-12-06); architect parameters D-NM66 and D-NM71 are not owner rules | NM-O02 output: [design/encounter-ownership.md section 9](design/encounter-ownership.md#9-owner-sub-decision-batch-d-nm63-ad5-1) (17 items) |
| AD5-5 | D-NM60 Beacon rotation and D-NM62 Beacon proposals (relay or link, wake on aggro, an attack, a passive-by-design flag) | owner | D-NM60 **answered**; D-NM62 **answered 2026-12-06**: (d) now, (a) and (b) conditional, (c) declined | NM-D27b output: [design/beacon-reconstruction.md section 4](design/beacon-reconstruction.md#4-proposals-and-owner-decisions) |
| AD5-2 | Ownership presentation: the UI proposal and whether its client patch may be built (D-NM38, OD-5) | owner | AD5-2.1..2.6 **CONFIRMED 2026-12-06**; the C2 key allocation still needs the maintainer | NM-O05 proposal |
| AD5-3 | SMG impact sound: pick from the listening sheet (D-NM49b) | owner or user (listening) | Open, BlockedDecision | NM-H09 output |
| AD5-4 | The Evidence Package (`SGW_24h_Review_Evidence_Paket.zip`): arrived complete 2026-12-05 (NM-C16, intake-add5.md § 5); no resend needed | owner | Closed 2026-12-06 (package received) | now |

Nothing is open for the owner now on the Evidence Package (AD5-4 is superseded: the package arrived, orchestrator to close). Raised by addendum 5 and asked as one batch when their packets report: AD5-1 (after NM-O02), AD5-2 (after NM-O05), AD5-3 (after NM-H09), OD-8a..c per template (after NM-E22a..c), OD-6 for patch 019 (after NM-V10 passes) and 020 (after NM-V11 passes), and OD-9 lab yes per run (NM-V00 rerun, V07, V10..V13). The addendum grants no lab, signing, publication or deployment authority and no blanket OD-8. The 2026-12-01 note below is kept for history.

Open for the owner now (2026-12-01): OD-4 (its NM-B04 gate is reached); BD-L1 (the owner is asking Lomiada). Every other item above is conditional on a result that has not come in, or recurs per patch or per run. Wave A12b's BD-1 (yes: the Beacon's own system, `EmitterLoops`) and BD-2 (K = 3) are answered ([worknotes/NM-A12b.md](worknotes/NM-A12b.md)); BD-5 (patch id) was settled at the NM-A12b-2 dispatch as `019-nm-beacon-beam-end` (68198a3eb, in review). OD-8 comes next, in three batches; NM-E07f has written its table ([registry/assignment-proposals.md](registry/assignment-proposals.md)), merged with the E2 PR (#2137). The final directive (2026-12-01) adds D-NM43 (open now, non-blocking: the cadence stands until answered) and the conditional D-NM44 and D-NM45.

## Answers of 2026-12-06 and the open list

Recorded as OWNER DECISION on 2026-12-06 (addendum 6 recommendations, confirmed):

- **OD-8:** all ten per-template dispositions CONFIRMED (105-110, 132-137, 1333, 260, 425, 10, 400, 1557, 1562, 1563). Removing set 3 from template 260 waits only for the owner's yes (NM-E25 merged #2285: `no dependency found by the searches performed`, a PROPOSAL, [registry/od8-dispositions.md § 2](registry/od8-dispositions.md)). Missing evidence is not proof of historical absence.
- **AD5-2.1..2.6:** all six CONFIRMED. Allocating a C2 key or giving it semantics still needs the maintainer (trace first, NM-O07).
- **D-NM62:** (d) passive-by-design approved now; (a) relay or support and (b) activation presentation conditional on the NM-D47 evidence review, the V10 results and a presented design (trigger, range, buff, lifecycle, evidence label); (c) a new offensive ability declined.
- **V05-3 and V06 lab runs:** agreed as separate later runs; each needs its own prep, a lease check and an owner go (OD-9).
- **OD-9 for session 2:** the 2026-12-06 grant covered that session only. Nothing else is granted.
- **Superseded questions:** AD5-1 (answered as D-NM63) and D-NM60 are closed; D-NM66 and D-NM71 are architect parameters, not owner rules.

Still open, ranked by packets unblocked (full table: [README § Owner decisions](README.md#owner-decisions-ranked-by-packets-unblocked)):

1. OD-9 owner go per lab run (V05-3, V06, optionally V14, V15).
2. AD5-2.4 C2 key allocation (maintainer), after NM-O07.
3. D-NM75 no eligible looter, options A, B, C (NM-O06b).
4. D-NM74 persistent Round Robin cursor (NM-O06a).
5. D-NM61 aggro presentation rollout confirmation (NM-V14 scope).
6. D-NM80 mission-only loot (NM-O06g).
7. AD5-3 pick C1 or C2 after listening (NM-H12).
8. OD-6 for patches 019 and 020 (020 drew a placeholder cube in session 2, L6 FAIL as drawn, cause STRONGLY INFERRED; stays unsigned until OD-6).
9. Ownership parameters (150 m, space-wide credit, XP remainder, pet scaling) after NM-O06f.
10. NM-D46b intended behaviour, only if the gate ruling needs a gameplay choice.
11. OD-5, OD-7, BD-L1, BD-L3, BD-L5..L7 unchanged.
12. D-NM98 engagement music configuration under D-NM95: which setting turns it off, where default on applies, whether V15 runs first, whether later events are on by default (owner; NM-U63a; part (d) also blocks NM-U63). Details: [addendum-7-gate.md](addendum-7-gate.md).
13. Answered 2026-12-08 (OWNER DECISION, recorded in [addendum-7-gate.md](addendum-7-gate.md)): D-NM89 melee only inside reach for Jaffa (amends D-NC4; NM-U03 Ready); D-NM91 per-body turn values from the U16/U16a rows, no global constant change (NM-U17 waits on U03); D-NM95 original engagement music in the next test build, default on, a setting turns it off (conflicts with D-NM44 "default off"; the owner's answer stands; NM-U63 BlockedDecision on D-NM98 (d)).
14. D-NM92 and D-NM93 Ashrak appearance and Health (owner, asked with the NM-U10 paper, merged; NM-U11, U12).
15. D-NM94 ScavDog drool trigger route (owner, per route, NM-U05 merged; NM-U20).
16. D-NM90 (rotation method), D-NM96 (matrix beside C17), D-NM97 (the 30 gate) are ARCHITECT RULINGS 2026-12-07, listed for visibility.

## OD-1 D-NM27: patcher operations (architect; for visibility)

- **Question.** The Titan, Ancient Drone and Twilla edits need patcher operations that do not exist yet: string, struct, struct-array and object-array writes, and export creation in packages with no `Level`. Build them, or record a Known limitation for the one-shots they serve?
- **Recommendation.** Build them (wave K0: NM-K11..K15), and rule per operation under [work-packets-r3a.md § D-NM27 ruling rule](work-packets-r3a.md#d-nm27-ruling-rule-architect). Per-operation status is tracked in the campaign-neutral [docs/engine/upk-patcher-capabilities.md](../../engine/upk-patcher-capabilities.md).
- **Options and consequences.**
  - (a) Build the operations. Five packets (about 40k working tokens each) before the Titan, Drone and Twilla patches. The patcher stays generic and the next restoration campaign reuses it. Each patched package passes `upk_patch verify` (NM-K14) and a lab-load before it ships, so a freeze like client patch 010 is caught before testers see it.
  - (b) Known limitation for the operations that are missing. No patcher work. The Drone and Titan one-shots, the Twilla upper half and the Titan phases stay broken. NF-07, NF-17 and NF-19 stay open.
  - (c) Treat "clone exports" as the answer. Rejected: `object_clone.rs` needs a `Level` export, which creature and AnimTree packages lack, and it writes no structs.
- **Why it is not an owner decision.** Every operation stays inside D-NM10 and D-NM24. It becomes one only if an edit needs bulk-data rewriting (row U20 of the capability table), which would be a new OD item.

## OD-2 Ashrak 211 armour and mask tier

- **Question.** If NM-D20 cannot find the Ashrak Assassin's original armour and mask tier, what does template 211 (and its test variant 1397) wear?
- **Recommendation.** Option (a): keep today's appearance, label it UNRESOLVED, and enter it in `reconstruction-proposals.md` (OD-7). Choose (b) only if the tester needs the look to tell the Ashrak apart in combat.
- **Options and consequences.**
  - (a) Keep today's appearance; UNRESOLVED. Nothing is invented (D-NY2). Review-3 item 10.1 stays open in V04 and in `limitations.md` once C15's searches are exhaustive.
  - (b) Use the closest evidenced Goa'uld armour tier, labelled RECONSTRUCTED. The Ashrak looks finished. It may be wrong, the label must stay in the registry and the changelog, and NM-D11 mirrors it onto 1397.
  - (c) Wait for another original client build to be searched (C15 amendment). Nothing changes now; the item reopens when a build is found.

## OD-3 D-NM31: NPC-to-NPC separation

- **Question.** Several melee NPCs on one player stop at the same point today, so they stand inside each other. If the original client and legacy data show no pawn-pawn blocking (NM-B10 verified only the script default; NM-B09 owns the native override), should the server space them apart?
- **Recommendation.** Option (a): a server-only separation, labelled RECONSTRUCTED, with the spacing read per template from the seeds so it can be turned off per body. The handoff asks that NPCs never stand inside each other or the player, and the fix needs no client patch (project rule: prefer server-authoritative changes).
- **Options and consequences.**
  - (a) Server-only separation (RECONSTRUCTED). Each attacker takes a free spot on the ring around the player at its own reach, at least the combined radii from its neighbours. V02-C can pass. Costs: more repositioning when a neighbour dies or the player moves, which interacts with the aim gate (NM-A10: an NPC that moves must face again before it fires) and with cadence (A15). It is one more behaviour that is not original; the label stays in the code comment, the registry and the changelog.
  - (b) No separation; Known limitation. Faithful to the missing evidence. V02-C stays FAIL, and groups of melee NPCs keep stacking.
  - (c) Client-side pawn blocking through a client patch. Outside every approved patch decision, needs RE of the pawn collision path, and moves authority to the client. Not recommended.
- **Not needed if** NM-B09 finds no native override of the script-default blocking (NM-B10: script default blocks, ORIGINAL CLIENT VERIFIED) and original evidence for the separation mechanism itself exists: NM-B12 then ships that mechanism as ORIGINAL CLIENT VERIFIED. No override verifies only the blocking flag, not how the original spread several attackers; a server separation mechanism with no evidence of its own stays RECONSTRUCTED and D-NM31 is raised. If B09 finds an override that clears blocking, D-NM31 is raised. If the question is still UNRESOLVED at the gate, it is raised as a BlockedDecision, and OD-3 states "script default blocks; runtime unresolved".

## OD-4 Large-body radius source (NM-B04 gate)

- **Question.** If neither the runtime writer (NM-B09) nor the static body data (NM-B10) gives per-body collision radii, may NM-B04 use the physics extents of each body's mesh as STRONGLY INFERRED radii?
- **Recommendation.** Option (a), labelled. The UAT shows the player inside the Carnosaur, Rhinolion and Lenny, and the extents come from the client's own mesh data, not from a guess.
- **Options and consequences.**
  - (a) STRONGLY INFERRED physics extents. Large bodies get a sensible reach and chase stop now. A value may be off by some units; each row carries the label, and V02-R grades visual reach against gameplay reach.
  - (b) Mechanism only, with zero seeded rows. Contract C8's formula ships but every body uses `COMBINED_RADII`. The large-body rows of NF-06 stay FAIL as a Known limitation.

## OD-5 A client patch outside the approved set (NM-K09 cuts)

- **Question.** A later finding (an NM-C12 row, a V01..V04 or G03 client finding, or a `client only` roster defect) needs a client patch that D-NM8, D-NM10, D-NM11, D-NM24 and D-NM29 do not cover. Build it?
- **Recommendation.** Decide per patch. Approve one when its RE names the exact edit, the edit uses only **yes** rows of the capability table, and the patch is separate, versioned and reversible. Refuse one that needs new opcodes, wire crypto or client UI beyond those decisions.
- **NM-K07 case (NM-D22 ruling).** NM-D22's candidate route O11e edits the shared `KIS-abilities_human.upk` death sequence, which runs on every humanoid and creature death. It is raised only if NM-D23 leaves it the K07 route. The recommendation stays per patch; for this one, approve only with one humanoid and one creature control death graded unchanged with the patch loaded.
- **Options and consequences.**
  - (a) Approve. One more manifest entry, one more lab-load, one more thing testers must install. The defect is fixed for testers who take the update.
  - (b) Refuse. The row stays a Known limitation with the patch recorded in `client-patch-requirements.md` for later.

## OD-6 Sign and publish each built patch (NM-K10)

- **Question.** A patch has merged and passed its lab-load. Sign it and publish it in the client-update manifest?
- **Recommendation.** Sign each one after its lab-load passes, in the release that ships its server side (D-NM26). Only the owner signs; no agent reads the signing key.
- **Options and consequences.**
  - (a) Sign and publish. Testers receive it on the next launcher update; NM-G04 can retest its rows.
  - (b) Hold. The patch stays in the repo. Its rows stay `Test blocked` for testers, and NM-G04 cannot close them.

## OD-7 Reconstruction proposals (NM-G07)

- **Question.** For each `needs-new-reconstruction` item in `reconstruction-proposals.md` (a missing clip, sound, effect, armour tier or name), build the proposed reconstruction in a later campaign?
- **Recommendation.** Default no. Approve an item only when it blocks a core combat row (an attack, a hit or a death that has no original asset at all) and the proposal reuses only this body's own assets. The Horden stays out (D-NM9).
- **Options and consequences.**
  - (a) Approve an item. A later packet builds it, labelled RECONSTRUCTED in the asset, the registry and the changelog.
  - (b) Refuse. The item stays in `limitations.md` with its C15 search trail.
- **Reconstructed values in code, listed for NM-G07** (no owner gate; NM-G07 carries each into `reconstruction-proposals.md` with its label):
  - NID and other ranged-only cover users: engagement floor `RANGED_ENGAGE_FLOOR_FRACTION` = 0.5 x attack range (NID band [15, 28] m). RECONSTRUCTED; the only legacy trace is `SGWMob.def` `minIdealRange` 0 / `maxIdealRange` 35 (defaults only, EARLIEST LEGACY DATA). NM-B07a ([work-packets-b2c.md](work-packets-b2c.md#nm-b07a-ranged-cover-users-keep-their-distance-engagement-band-cover-pick)).

## OD-8 RECONSTRUCTED ability assignments (NM-E07)

- **Per-template record (NM-E25).** The ten confirmed dispositions, one row per template, and the 260, 425 and 132-137 checks: [registry/od8-dispositions.md](registry/od8-dispositions.md).
- **Question.** For a roster template with no evidenced ability set, assign the proposed RECONSTRUCTED set?
- **Recommendation.** Approve only for templates that sit in a combat zone and otherwise cannot fight; leave others `passive-current-unknown`.
- **Options and consequences.**
  - (a) Approve. NM-E08 applies the set; the template fights, with the label in the seed comment and the registry. No damage or cooldown value is invented (each comes from the ability's own seed row).
  - (b) Refuse. The template stays passive, and NM-E17's sub-disposition explains why.
- **Batches (NM-E07 re-slice, 2026-12-01).** Asked in three batches: OD-8a Jaffa and Unas, OD-8b humanoid ranged and Goa'uld, OD-8c creatures, mechanicals, pets, dummies and deployables. One approve or refuse answer per template group (`G<p><n>`), recorded with its date. NM-E07f wrote the batch table ([registry/assignment-proposals.md](registry/assignment-proposals.md); spec [work-packets-e2.md](work-packets-e2.md#nm-e07f-roster-defect-and-proposal-register-index)). Every group still has `Proposed set = none named`: the architect or owner names a set per group, or rewords the question, before OD-8a..c are asked.

## OD-9 Lab use, per run (user)

- **Question.** May the next lab run (NM-V00, V01, V02, V03, V04 or G03) use the lab now?
- **Recommendation.** Yes at each checkpoint once its waves have merged and the lab is free.
- **Options and consequences.**
  - (a) Yes. The run grades its rows and the § 15 smoke rows (r3c amendment).
  - (b) No or later. The run writes `lab/nm-v0<n>-skipped.md` listing every row that stays `Test blocked`; later waves still proceed (D-NM25), but NM-G03 cannot start until every checkpoint has run.

## D-NM12 open questions (non-blocking)

BlockedDecision style, non-blocking: NM-D14 merged (#2195) with the cut's reading, and the answers only change what is kept inert. Asked of the owner when convenient; no packet waits on them.

- **Question 1.** Are lineup spawn 14018 (template 1558, Horden in the visual lineup) and template 1558 inside D-NM12 (disable the Horden spawns)?
  - **Recommendation.** Leave them: the lineup is a model gallery, not a test fight, and removing it loses a visual row. The lineup rows in docs/content/debug-area.md (the E1 lineup table, spawn 14018) stay as authored.
  - (a) Keep 14018 and 1558 (as merged). (b) Remove them in a small seed packet, with the removed-spawns record in `worknotes/removed-spawns.md`.
- **Question 2.** Keep template 72 (Horden) and ability set 361 inert in the seed, or remove them?
  - **Recommendation.** Keep them inert: NX-17 gave the set to the template, templates are cheap, and a future restoration needs both.
  - (a) Keep inert (as merged). (b) Remove both with their tests.
- Status: both open, nothing tested live, no evidence label above STRONGLY INFERRED applies to either; the merged state is the cut's reading, not a decision.

## BD-L items (Lomiada's scope points, 2026-12-01)

Raised by the r3d amendment ([work-packets-r3d.md](work-packets-r3d.md), [work-packets-c4.md](work-packets-c4.md)). BD-L2 and BD-L4 are answered ([§ Answered](#answered)). The orchestrator asks the rest when the gate named in each item is reached.

### BD-L1 The 312-template inventory (partly answered)

- **Question.** Where is the original 312-template inventory: the file, the message, or the source of the count?
- **State.** Owner 2026-12-01: asking Lomiada for the source. NM-E20 searched: not found.
- **Consequences.** Found (by Lomiada or by NM-E20): NM-E20 diffs it against the 570-row register and routes every unmatched template to NM-E07 or NM-E17. Not found (the realised case: NM-E20 searched and found nothing): G10 stays `not-found-by-search`, names BD-L1, and the 570-row register stays the roster of record.

### BD-L3 U5: the `abil_strae` school for the Straegis bodies

- **Question.** The Straegis 77-79 have no body sound bank; the beam family `abil_strae` is present but not activated. Which school does it map to for these bodies?
- **Recommendation.** Wait for NM-C09b's candidates per school; choose the school whose events the Straegis abilities' own sequences already name (STRONGLY INFERRED), else leave M8 pending.
- **Options and consequences.**
  - (a) Map it to a named school. The Straegis attack sounds play, labelled STRONGLY INFERRED; NM-E13 binds them.
  - (b) Leave M8 pending. The Straegis stay silent; M8 enters `limitations.md` with its route trail.

### BD-L5 Server remap of `<Unknown Ability>` ids

- **Question.** Ability ids 77, 3500-3503 and 3510 show `<Unknown Ability>` on the client (D-NX4). May the server send a client-known ability id with the same effect and event set instead, with no client patch?
- **Recommendation.** Yes, per id, only where NM-C13c finds a client-known id whose effect and event set both match; labelled RECONSTRUCTED in the seed and the registry. Server-authoritative, no client patch (project rule).
- **Options and consequences.**
  - (a) Remap. The client shows a real name and plays the matching presentation. The name may be the donor ability's, not the original's; the label says so.
  - (b) Client patch instead. An OD-5 request per id; needs RE of the client ability table.
  - (c) Keep `<Unknown Ability>`. A Known limitation with its route trail.

### BD-L6 Client-side preload for a first-use hitch (H6)

- **Question.** If NM-A24 or NM-G03 confirms that loading an effect on its first use causes a client hitch, is a client-side preload patch in scope?
- **Recommendation.** Decide only on a measured hitch; then treat it as an OD-5 patch with its own lab-load.
- **Options and consequences.**
  - (a) In scope. A K09 cut builds a preload patch; one more client patch to sign and ship.
  - (b) Out of scope. The hitch is measured and reported only, and recorded in `limitations.md`.

### BD-L7 Who owns the Lo'taur and Prime pet event sets

- **Question.** Lo'taur and Prime pet abilities have no event set (`registry/ability-evidence.md`, "Pets follow-up"). Does NM own the fix, or the pets follow-up?
- **Recommendation.** The pets follow-up: pets have their own lifecycle and tests; NM-C13c hands over its candidates.
- **Options and consequences.**
  - (a) NM owns it. The architect cuts a packet at the NM-E13b gate from NM-C13c's candidates.
  - (b) Pets follow-up. NM records the candidates and the hand-over; nothing changes in this campaign.

## Final directive items (2026-12-01)

Source: [directive-final-disposition.md § 5](directive-final-disposition.md#5-new-decisions). D-NM42 (the operating policies) is an architect decision and is not asked.

### D-NM43 Colo release cadence

- **Question.** The directive batches gameplay testing. Do colo releases still follow the wave-boundary cadence (D-NM22, D-NM26), or wait until a test batch is ready?
- **Recommendation.** Keep the cadence. A test batch names a release that is already deployed; only the handoff and the manifest are batched.
- **Options and consequences.**
  - (a) Keep the cadence. Fixes reach the colo as each wave merges; testers get one handoff per batch (NM-Q01) that points at the running release.
  - (b) Release per batch. Fewer deploys; merged work waits on the colo until the batch is ready, and a defect found in a batch waits for the next one.

### D-NM44 Engagement music

- **Question.** If NM-H03 finds the server cannot start the client's engagement music on its own, approve a client patch or non-original music, or record a limitation?
- **Recommendation.** Decide on NM-H03's result. Prefer a server-only trigger; a patch is an OD-5 item with its own lab-load.
- **Options and consequences.**
  - (a) Client patch. One more patch to build, lab-load, sign and ship.
  - (b) Non-original music. Labelled RECONSTRUCTED; departs from the original client.
  - (c) Limitation. No music change; recorded in `limitations.md`.

### D-NM45 Group tactics and directional cover without original data

- **Question.** Where NM-H04a and H04b find no original data, reconstruct group tactics and directional cover modifiers per template (RECONSTRUCTED), or keep each NPC acting on its own?
- **Recommendation.** Decide at the NM-H04c gate, per template, from what H04a, H04b and B14 found.
- **Options and consequences.**
  - (a) Reconstruct. NM-H04c writes a specification and the architect cuts code packets from it; each result is labelled RECONSTRUCTED.
  - (b) Independent behaviour. No new packets; the gap is recorded in `limitations.md`.

### D-NM49 NID Guard shot sound (NM-D18)

- **Question.** (a) Accept the client's 345.708 UU/s SpeedSound delay as original design, or approve a map or client change to shorten it. (b) Allow the M1 reconstruction, a hit sound for row 59 (the SMG hit has none; D-NY2 forbids a substitute).
- **Recommendation.** None is recorded in the D-NM49 row. The NM-D18-RE finding is that no server row changes the delay; that it is the 345.708 delay is STRONGLY INFERRED, and lab row D18-L1 has not run.
- **Options and consequences.**
  - (a) Accept the delay. The shot sound keeps the client's 345.708 UU/s timing; no change ships and NM-D18 proceeds on that basis. Shortening it needs a map or client change, which is a separate decision and patch.
  - (b) Allow M1. A hit sound for row 59 is reconstructed and labelled RECONSTRUCTED ([re/sound-alternatives.md](re/sound-alternatives.md)). Declining leaves the SMG hit without a sound, since D-NY2 forbids a substitute.

## Addendum 5 answers (2026-12-05)

The owner's consolidated review (Lomiada's points included) answered these on 2026-12-05. The full table, with the packet each answer unblocks, is [addendum-5-disposition.md § 3](addendum-5-disposition.md#3-the-20-decisions); the ledger rows are in [README § Decisions](README.md#decisions). The sections above keep the questions as they were asked.

| Id | Section | Answer | Consequence |
|---|---|---|---|
| D-NM34 | 2.1 | Server-authoritative turning first; a client patch only if demonstrably necessary | NM-T06 Ready (spec at gate) |
| OD-4 | 2.2 | Original mesh physics extents where the collision radius is not recoverable; per body, seven quantities, RECONSTRUCTED (physics extent) | NM-B15, then NM-B04 |
| OD-3 / D-NM31 | 2.3 | Server-authoritative separation per body, RECONSTRUCTED | NM-B12 after NM-B04 |
| D-NM35 | 2.4 | Keep the provisional rooted 360-degree attack; verify the two components | NM-D40 |
| D-NM50 (new) | 2.5 | Hover per body, no universal offset | NM-D41, then NM-D42 |
| D-NM45 | 2.6 | Gradual per-NPC reconstruction, original mechanisms first | cuts deferred to per-NPC packets |
| D-NM36 | 2.7 | First eligible hit owns; the sub-decisions come first | NM-O02 (produces AD5-1) |
| D-NM37 | 2.8 | Explicit per-encounter exceptions only | NM-O02 |
| D-NM38 | 2.9 | Keep the five aggression colours; ownership shown separately; **no sixth aggression value** | NM-O05 re-scoped to a proposal (AD5-2) |
| D-NM39 | 2.10 | Original donors with a donor record; transition only | NM-S03 Ready (spec at gate) |
| D-NM40 | 2.11 | Evidenced functions first; the beam is not an attack | NM-D27 Ready (spec at gate) |
| D-NM41 (with D-NM12) | 2.12 | Horden data kept, combat disabled, passive lineup only | NM-D43 |
| OD-2 | 2.13 | Research first, keep the look | NM-D44, D44b, then NM-D15 |
| D-NM44 | 2.14 | Original music only; validate #2182 first; default off | NM-H07 |
| D-NM49a | 2.15 | Measure the delay; fix only a demonstrated unit defect | NM-H08, lab NM-V13 |
| D-NM49b | 2.16 | SMG impact from original audio, after a listening test | NM-H09 (produces AD5-3) |
| D-NM51 | 3.1 | Titan resend 5 s to 4 s, provisional and measured | NM-D36, lab NM-V12 |
| D-NM52 | 3.2 | Titan effects last until reset, death or despawn, including the walk home | NM-D37 |
| D-NM53 | 3.3 | The 0.85..2.205 s onset is not accepted as measured; investigate | NM-D39 |
| D-NM54 | 3.4 | Respawn under the same id is correct; prove no stale state | NM-D38 |

Reaffirmed, not counted among the 20: D-NM43 (batched validation). **Not granted:** lab use, signing, publication, deployment, a blanket OD-8, or a sixth aggression value.

## Answered

### BD-L2 Editor-download tree as original evidence

- **Question.** May the Editor-download tree (`SGW\Editor-download\extracted\SGWGame`, the community 64-bit editor distribution; 769 file names the QA tree lacks) count as original evidence, and may assets found only there be bound in seeds?
- **Recommendation given.** Census first; count it as original only with its provenance stated.
- **Answer.** Owner 2026-12-01: **YES**. It counts as original evidence; provenance "community 64-bit editor distribution, source stated per use". Assets found only there may be bound in seeds. Applied in NM-C15a, C09b, C13c, A26b and the C15 amendment ([work-packets-r3d.md](work-packets-r3d.md#contract-c15-amendment-asset-trees)).

### BD-L4 Same-function donor assets

- **Question.** May a donor asset of the same function (another body's sound bank or AnimSet) be bound and labelled RECONSTRUCTED, under the handoff's "continue searching available original builds before considering any reconstruction" (line 350)?
- **Recommendation given.** Yes, only after both trees are searched by name, with each use listed.
- **Answer.** Owner 2026-12-01: **YES**, after the original sources are exhausted; each use is listed for review. NM-C09b and C13c list every use in a "Donor uses for review" table; NM-E13 and E13b bind them; NM-G07 lists them in `limitations.md`.

### D-NM28 Extra focused lab probe (NM-V00)

- **Question.** Run a focused lab probe of the one-shot route on ScavDog 76 and Lenny 73 right after NM-C14a, before NM-C14 applies the route to the roster?
- **Recommendation given.** Yes: the route is STRONGLY INFERRED only, and an early failure saves rewriting NM-C14.
- **Consequences.** Yes: one lab run outside the D-NM25 checkpoints; C14 waits on V00's grade; on failure the bodies move to NM-K05's Standby edits. No: C14 would apply an unverified route to every body.
- **Answer.** Owner 2026-11-30: **APPROVED**. The run still needs the user's yes at run time (OD-9).

### D-NM29 Target-frame fixes outside D-NM11

- **Question.** If NM-A19 names a target-frame cause whose fix is a `.upk` portrait socket or framing edit, or a native client change, may it be built?
- **Recommendation given.** Yes, as separate, versioned, reversible patches, each reported to the owner before shipping.
- **Consequences.** Yes: NM-A20 cuts of that kind proceed under the K-track rules. No: those causes would stay Known limitations, and NF-02 could not close.
- **Answer.** Owner 2026-11-30: **YES**.

### Earlier answers

| Id | Question | Answer |
|---|---|---|
| D-NM5 | Change the 2 s AI cadence to per-ability timing | YES (owner 2026-11-29); NM-A15 |
| D-NM6 | Delay between a projectile shot and its damage | YES (owner 2026-11-29); NM-A16, A17 |
| D-NM7 | NPCs fire while walking to cover | Only when facing the target (owner 2026-11-29); NM-B07 |
| D-NM8 | Titan Heart client patch | APPROVED (owner 2026-11-29); widened by D-NM24 |
| D-NM9 | Reconstruct the Horden | NO; disable after the audit (owner 2026-11-29) |
| D-NM10 | Creature `CachedNodeNames` client patches | APPROVED (owner 2026-11-29) |
| D-NM11 | Target-frame pcall Lua patch | APPROVED (owner 2026-11-29) |
| D-NM15 | Names for nameless creatures | RE first, else UNRESOLVED (owner 2026-11-29) |
| D-NM19 | Debug Area layout | PRE-APPROVED (owner 2026-11-29) |
| D-NM20 | PRU melee fallback ability 592 | Investigate first; no fallback without evidence (owner 2026-11-29) |
| D-NM21 | Which build and host the UAT ran on | Colo, build 3f87b7e1 (user 2026-11-29) |
| D-NM22 | Release cadence | A PR and a release at each wave boundary (user 2026-11-29) |
| D-NM24 | Widen D-NM8 to the whole Titan animation patch | YES (owner 2026-11-29) |
| D-NM25 | Lab checkpoints NM-V01..V04 | YES (owner 2026-11-29) |
| D-NM26 | Colo releases and patch publishing across waves | Points 1-4 user, point 5 owner (2026-11-29) |
| OD-10 | Beacon beam-end client patch (`Straegis-VFX.upk`) | "Approved for client patch" (owner 2026-12-01); wave A12b ([work-packets-a12b.md](work-packets-a12b.md)); the chosen write (`EmitterLoops = 3`, not OD-10's literal stop node) is BD-1, answered yes; BD-2 K = 3; patch id 019 (BD-5) |
