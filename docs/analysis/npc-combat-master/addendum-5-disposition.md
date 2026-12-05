# NPC combat master: addendum 5 disposition (the 2026-12-05 consolidated review)

> **Type:** ledger amendment. **Source:** the owner's consolidated 24-hour review addendum, final revision 2026-12-05 (a full replacement for the unsent 2026-12-02 draft), delivered with Luna's December 5 revision collection. **Baseline:** origin/main `10823816f` (2026-12-03, docs regeneration after #2203), the same commit Luna pinned. **Written by:** the architect, 2026-12-05, on branch `npc-combat-master/addendum-5-integration`.
>
> This file records the 20 decisions, the caveats that bind them, what each changes in the existing ledger, and the § 12.2 corrections. Packets: [work-packets-add5a.md](work-packets-add5a.md) (waves X1, X2) and [work-packets-add5b.md](work-packets-add5b.md) (waves X3..X5, the gated re-specs and the lab packets). Evidence intake (§ 5, § 12.1, § 12.4): [intake-add5.md](intake-add5.md). Worldforge (§ 13): [worldforge-crosswalk.md](worldforge-crosswalk.md). Nothing here restarts the campaign or replaces a packet; § 1 of the addendum forbids both.

## 1. What did and did not arrive

| Item | Arrived | Consequence |
|---|---|---|
| The addendum text | yes | this file |
| Luna's `_revisions` collection (one zip, 23 revision folders, 496 files, about 21.6 MB) | yes | [intake-add5.md](intake-add5.md) |
| `20261205_master_npc_research_consolidation` and `20261205_zat_item_cimmeria_reconciliation` | yes (folders and zips; the master zip matches its folder file for file) | intake § 2 |
| `SGW_24h_Review_Evidence_Paket.zip` (§ 5) and its six members, including the 734-image archive and the two workbooks | **no** at first; **yes**, complete (corrected 2026-12-05, NM-C16; registered in `intake-add5.md` § 5) | NM-H11b and NM-E21b are BlockedEvidence; the decisions that cite them (2.9, 2.13, § 6, § 7) proceed on the repository and the pinned snapshots, and say so (the package is now received; the unblock is the orchestrator's call) |
| The raw sources Luna cites (clients, UPKs, FEV/FSB banks, the 114 GB archive) | no, by design (§ 12.1) | narrow requests to Luna per § 12.5, only when a packet is blocked |

The two § 7 snapshots `21329df89` and `4b8dea9f2` are commits in this repository, so the 312 reconciliation (NM-E21) runs without the workbooks; the workbook columns (body sets, ordered components, weapon associations) wait for NM-E21b.

## 2. Baseline reconciliation (§ 1, § 14 startup)

- Main at `10823816f` contains #2203 (lab session 1 results). Nothing campaign-related merged after it.
- Local, not on main: `npc-combat-master/a12b-integration` (head `df3668402`, holds NM-A12b-1, 1a, 1b, 2, 3; patch 019), `npc-combat-master/v0-integration` (head `2dc619442`, holds NM-C14a and the NM-V00 results `lab/nm-v00-results.md` at `208100c0a`).
- The V00 results exist but are not on main; § 4 says the prerequisite is not satisfied until they are published. NM-V08 publishes them.
- Lab session 1 (`lab/nm-lab-s1-results.md`) ran the A12b-4 lab-load (019 `pass-with-gaps`) and the K04 rows (020 `unresolved`). Client logs were 0 bytes; the client build was not recorded.

## 3. The 20 decisions

Provenance for every row: **owner, addendum 2026-12-05** (section given). "Unblocks" names existing packets whose status changes and the new packets that carry the work. No row grants lab, signing, publishing or deployment authority (§ 11, § 13).

| Id | § | Decision | Scope and binding caveats | Unblocks or changes |
|---|---|---|---|---|
| D-NM34 | 2.1 | Natural NPC turning: server first; a targeted client patch only if demonstrably necessary | Investigate the original remote-pawn animation and facing paths. No visible stepping, sliding or snapping. NM-A25's missed-tick fix is **not** proof. Validate idle turn, moving turn, combat facing, target switch, attack preparation, leash movement and return to spawn. Keep body differences. A client patch is an evidence-backed proposal under D-NM29/OD-6, never a default | NM-T06 Ready (spec at gate); NM-T07 after T06; NM-V07 unchanged (lab yes) |
| OD-4 | 2.2 | Body dimensions: original mesh physics extents where the effective collision radius is not recoverable | Per body, never universal. Seven separate quantities: visual dimensions, collision extents, effective melee reach, attack origin, navigation clearance, stop distance, NPC-to-NPC spacing. Derived values labelled `RECONSTRUCTED (physics extent)`. Verify in the client; replace on stronger evidence | NM-B15 (new table); NM-B04 BlockedDecision → BlockedDependency (B15) |
| D-NM31 (OD-3) | 2.3 | Server-authoritative NPC separation where the original cannot be recovered | Per-body dimensions, reachable positions round the target. No stacking in each other or the player. No oscillation, deadlock, constant attack interruption or needless pathfinding. Keep melee range, ranged positions, cover and NPC differences. Label RECONSTRUCTED | NM-B12 BlockedDecision → BlockedDependency (B04) with the acceptance in work-packets-add5b.md |
| D-NM35 | 2.4 | Twilla Tree: keep the provisional 360-degree attack | Rooted; the trunk never turns, walks, chases or rotates. Use original attack clips, sockets and the independently animated components (lower `Playback`, upper `TopPlayback`). Keep researching directional limits. **Provisional reconstruction, not original behaviour** | NM-D29's default confirmed; NM-D40 (new); NM-K07 informed by D40 (OD-5 still applies) |
| D-NM50 | 2.5 | Hovering and flying NPCs: reconstruct per body | No universal hover offset. Separate animation-baked hover from server vertical movement. Smallest justified mechanism. Verify turning, pursuit, attack, hit reaction, death, reset, respawn. (Recorded against packets NM-D31 and NM-B13; it had no D-NM id before) | NM-D41 (new RE), NM-D42 (new gate) |
| D-NM45 | 2.6 | Tactical group AI and directional cover: gradual, per-NPC reconstruction | Recover the original mechanisms first (group membership, shared threat, assist and heal requests, roles, flanking, cover selection and reservation, encounter coordination, directional cover, suppression and repositioning). Per identity: animals, soldiers, mechanicals, stationary and support bodies differ. RPG model kept; no snap-to-cover; no invented damage or cover formula presented as original | NM-H04c's spec (#2173) is the base; implementation packets are cut per family after NM-B12 (listed in work-packets-add5b.md § Deferred cuts) |
| D-NM36 | 2.7 | First-hit encounter ownership for an eligible player or group | The first successful eligible damaging hit owns the encounter. Others may keep attacking. Damage share or the last hit never steals ownership, kill credit or loot. Threat, current target, damage contribution and ownership stay separate. Use `tappedEntity`, `tappedSquad`. **Before any unsupported rule, present the open sub-decisions** (group change, quest credit, XP, owner death, range, disconnect, leash, expiry) as one owner batch | NM-O02 Ready (spec at gate, includes the sub-decision batch); NM-O03 after O02 and the batch |
| D-NM37 | 2.8 | Ownership exceptions for named bosses, scripted group encounters and public events | Explicit per encounter, with evidence and tests. Power alone never makes an exception. Ordinary enemies keep first-hit | NM-O02 (the exception mechanism is part of its design) |
| D-NM38 | 2.9 | Keep the five original aggression colours; show ownership separately | Hostile red, Suspicious orange, Neutral yellow, Friendly green, Default green. **Never a sixth aggression value in stock Lua**, never a faction or AI-hostility change for a visual. Grey-for-claimed is desirable but must not overwrite hostility. Separate target-frame name, overhead name, Health/Focus meters, aggression, engagement, ownership, loot entitlement. `UnitFrames.lua` does not establish the overhead nameplate. Present the UI and any client patch before publication; validate with two clients | NM-O05 re-scoped to a proposal (UI and patch proposal only); NM-V06 later |
| D-NM39 | 2.10 | Aggro animations and sounds: original donors allowed when the NPC's own asset is lost | Prefer the NPC's own clips and sounds. A donor must be functionally and anatomically suitable; record donor, source package, compatibility and rationale. No human sounds or humanoid clips on unrelated creatures. Plays at the state transition only, never repeatedly | NM-S03 Ready (spec at gate, with the donor record) |
| D-NM40 | 2.11 | Straegis Beacon: evidenced functions first | The permanent beam is not assumed to be an attack; no damage, telegraph or offensive ability from a particle effect. Relay, support, activation, linking and encounter functions are researched. The QA4046 death hook (`Str-BeaconDeath` at `Bone_Heart`) is evidenced and restorable. Any extra attack is a separate proposal | NM-D27 Ready (spec at gate; no longer waits on A12b-4 for the evidenced functions); NM-D28 after D27 |
| D-NM41 (with D-NM12) | 2.12 | Horden: keep the data and the visual demonstration model | Combat spawns stay disabled; templates, appearance, ability records, removed spawn definitions and resources are preserved. The passive lineup may show it as an explicitly incomplete model. No speculative combat clips. Never claim its assets are unrecoverable | NM-D43 (new: passive fixtures cannot fall back to an attack); the two D-NM12 questions in owner-decisions.md stay open, non-blocking |
| OD-2 | 2.13 | Ashrak appearance: more original research before any change | Use the concept references and both workbooks (received 2026-12-05, intake-add5.md § 5; third-party research evidence, C18). A similar concept is not proof for template 211. Keep the current appearance | NM-D15 BlockedDecision → BlockedDependency (NM-D44, D44b); NM-D44 (new) |
| D-NM44 | 2.14 | Combat engagement music: original SGW music only | Validate #2182 (NM-H03b) first. Investigate events, transitions, escalation states, map requirements, FMOD parameters, including full intensity and escalation. A client patch is a proposal. **Default off** until technical validation passes. No external music | NM-H07 (new) |
| D-NM49a | 2.15 | Speed of sound: measure, and correct a demonstrated unit defect | Keep the original system and research planetary differences. Neither keep `345.708` as UU/s blindly nor change it without proving how the runtime resolves it. Measure server event, client receipt, animation, muzzle, audible shot, impact, audible impact, distance for several observers. Separate a factor-100 mismatch from ability timing and FMOD buffering. No double delay | NM-H08 (new), NM-V13 (lab); NM-D18 BlockedDecision → BlockedDependency (H08, H09) |
| D-NM49b | 2.16 | SMG impact sound: reconstruct from original SGW audio if the intended sound is lost | Listen and compare; a filename is not acoustic evidence. No unrelated weapon, explosion or melee sound. Record the resource; label RECONSTRUCTED | NM-H09 (new); NM-D18 |
| D-NM51 | 3.1 | Titan damaged-phase `RESEND_PERIOD` 5 s → 4 s, measured | Provisional implementation choice, not original timing. Find why the real gap exceeds the period; do not relax acceptance. No flicker, gap, popping, duplicated or accumulating particles; correct with several witnesses | NM-D36 (new), NM-V12 (lab) |
| D-NM52 | 3.2 | Titan damaged-phase effects last until the actual reset, death or despawn | Not removed when the walk home starts; visual state follows the authoritative state | NM-D37 (new), NM-V12 |
| D-NM53 | 3.3 | Titan initial damaged-phase timing is not accepted as measured (0.85 to 2.205 s) | Investigate the transition clip (2.7 s DTransition per Luna VFX-013), particle lifecycle and client sequence timing; the acceptance window needs a documented technical or visual reason | NM-D39 (new), NM-V12 |
| D-NM54 | 3.4 | Respawn under the same entity id is correct evidence; fix the spec | Prove that a reused id inherits no ownership, delayed effect, projectile or lifecycle state | NM-D38 (new; its step 5 corrects the L6 wording in `lab/nm-lab-s1-results.md`) |

**Reaffirmed, not counted among the 20:** D-NM43 (§ 11, batched gameplay validation; "No meaningful new gameplay test batch is ready yet. Development is continuing."), D-NM29 (owner sees a presentation patch before it ships), D-NM26 (lab-load before the signed manifest), D-NM33 (real-package steps offline on copies).

**Not granted (said once, binding on every packet):**

- **OD-8 (§ 8):** no blanket approval for OD-8a, b or c. NM-E08 stays BlockedDecision until NM-E22a..c deliver per-template proposals with the twelve § 8 fields and the owner answers that batch.
- **§ 11 and § 13:** no new lab lease, signing, publication, deployment or manual gameplay session. Every lab packet below stays BlockedDecision (lab yes) and is written ready to run on the user's yes.
- **2.9:** no sixth aggression value; no faction or AI change for ownership display.
- **2.7:** the ownership sub-decisions are presented before any rule the original does not support.

## 4. What changes in the existing ledger

| Packet | Was | Now | Why |
|---|---|---|---|
| NM-T06 | BlockedDependency (D-NM34) | Ready (spec at gate, architect) | D-NM34 answered; every dependency merged |
| NM-T07 | BlockedDependency | unchanged (NM-T06) | |
| NM-S03 | BlockedDependency (D-NM39) | Ready (spec at gate, architect) | D-NM39 answered; S02 merged |
| NM-O02 | BlockedDependency (D-NM36, 37) | Ready (spec at gate, architect) | both answered; its output includes the sub-decision batch |
| NM-O03 | BlockedDependency | unchanged (NM-O02 and the sub-decision batch) | |
| NM-O05 | BlockedDependency (O04, O03; D-NM38) | BlockedDependency (NM-O02), re-scoped to a UI and client-patch **proposal** | D-NM38 forbids reusing the aggression colours; implementation waits on the owner's look at the proposal (D-NM29) |
| NM-D25 | BlockedDependency (D24, T04, V00) | BlockedDependency (NM-V08) | the V00 results must be on main first (§ 4) |
| NM-D27 | BlockedDependency (D26, A12b-4; D-NM40) | Ready (spec at gate, architect) | evidenced functions do not need the beam lab-load; the cleanup rows ride NM-V10 |
| NM-D28 | BlockedDependency (D27) | unchanged | |
| NM-B04 | BlockedDecision (OD-4) | BlockedDependency (NM-B15) | OD-4 answered; the per-body table comes first |
| NM-B12 | BlockedDecision (OD-3, B04) | BlockedDependency (NM-B04) | D-NM31 answered |
| NM-D15 | BlockedDecision (OD-2) | BlockedDependency (NM-D44, D44b) | OD-2 answered as "research first, keep the look" |
| NM-D18 | BlockedDecision (D-NM49) | BlockedDependency (NM-H08, H09) | D-NM49a, b answered |
| NM-E08 | BlockedDecision (OD-8a..c) | unchanged, now waits on the NM-E22a..c batch | § 8 |
| NM-E20 | Done (#2137) | Done; **reopened by amendment** as NM-E21 (+ E21b) | § 7; the original search result stands, the reconciliation is new work |
| NM-A12b-4 | BlockedDecision (BD-3) | **Superseded** by lab session 1 (`pass-with-gaps`) and NM-V10 (the remaining rows) | it ran; the gaps are new rows, not a rerun of the same packet |
| NM-A12b-5 | BlockedDependency (A12b-4) | BlockedDependency (NM-V10) | |
| NM-A12b-2 | In flight (review) | Shipped-unmerged (in `a12b-integration`, `df3668402`) | git |
| NM-V00 | BlockedDecision (lab yes) | BlockedDecision (lab yes) for the **rerun** of V00-1, 2, 3, 4, 9, 10, 11, 12; the first run's results are published by NM-V08 | RS-7 keeps the route only when V00-1, 2, 6, 7, 8, 9 pass; three are Unresolved |
| NM-K05, NM-C14 | BlockedDependency (V00) | unchanged: V00 is not satisfied | |
| NM-K07 | BlockedDecision (OD-5) | unchanged; its edit list is re-cut from NM-D40 | |
| NM-K10 (019) | BlockedDecision | unchanged; 019 may be offered for signature only after NM-V10 passes; 020 never before NM-V11 passes | § 4 |
| NM-H03b | Done (#2182) | unchanged; validated by NM-H07; music stays default off | |
| NM-D29, D30, D31, D33, D34-79e-2, H04c, O01, O04, S01, S02, B13, T01..T05, T08, A25 | Done | unchanged | their findings are the inputs of the new packets |

Superseded rows leave the packet count the way NM-E07 did.

## 5. § 12.2 corrections (pinned source wins over Luna's summaries)

Each row is checked against the pinned seed by NM-E24 (live-DB pins) and corrected in repository text by NM-E23. Nothing here edits a seed.

| Subject | Current effective source (claim to pin) | Known drift to correct | Packet |
|---|---|---|---|
| 69 Malfunctioning Drone | faction 1, set 373, ability 1216; friendly. 1396 is the separate hostile variant. Debug Area spawns 69 → 14347, 1396 → 14364 (verify applied rows) | none found in the repo yet; E23 greps | E24 pins; E23 |
| 70 BattleWalker, 71 Carnosaur | 70: set 375 → 1186, 1216. 71: set 381 → 983 (reconstructed). The NULL buckets of older snapshots are not current; never substitute 592 | any doc that calls 70 or 71 "no ability set" | E24; E23 |
| 210 Haughty Goa'uld, 211 Ashrak Assassin | 210 faction 1, 211 faction 10, both set 4 → 584, 710; `WP-Goauld.WP_Ribbon_Elec_1A` on both (the original ownership remains unproven). 1397 is the hostile level-1 fixture | `docs/content/debug-area.md` says spawn 14362 / template 211 uses set 5 (Luna's drift note); correct the text to set 4 without changing the binding | E24; E23 |
| Staff Jaffa 34, 1380, 1381 | `pfxDart=VFX-Weapons.Jaffa.WFX-SerpentStaffTracer` exists for sequence 3154, event 1001, EventSet 1644 (`npc_master_events.sql`, `sequence_overrides.rs`, NM-D10). Do not duplicate. Ability 710 melee and the target-side impact stay separate; rendering unverified | none; E24 pins that the route is selected | E24 |
| Horden 72 and its display variants | visual only; set 361 / Bite 983 kept as data; NULL is not proof of safety | the guard that passive fixtures cannot fall back to an attack is untested | NM-D43 |
| PRU 4/145, Malfunctioning Drone 69/1396, Ancient Drone 81, BattleWalker 70 | separate bodies; nothing interchangeable | packets must not share hover, clip or binding assumptions across them | binding rule in NM-D41, B15 |

## 6. § 12.3 priorities mapped to packets (no duplicates)

| Item | Existing packet that owns it | New packet only where none exists |
|---|---|---|
| ScavDog 76 (reactions, locomotion, bite onset and contact, sound and visual sync; route 1624/3134 vs stock) | NM-D25 (cut after V08), NM-V05, NM-V00 rerun, NM-K05 | NM-V08 (publish V00) |
| Beacon 77 (QA4046 death hook; patch 019 isolation and cleanup) | NM-D27, D28; NM-A12b-5 | NM-V10 |
| Titan 79 (beam endpoints, tasker, phase, death, hit) | NM-D13 lab rows, NM-D34 rolling, NM-K04 | NM-D36..D39, NM-V11, V12 |
| Straegis Fighter 78 beam keys and sound provider | NM-D34 rolling (Fighter dossier #2193) | NM-D34-78a (rolling cut) |
| Shared Effect_Source, hit and interrupt paths | none covers ActionFailed/ActionInterrupt emitter 2020 | NM-A32 |
| Jaffa Staff route | NM-D10 (merged) | pinned by NM-E24; lab rows in NM-V04 |
| NID guards 15/24 (559/621 vs 5310; shot, recoil, impact, propagation) | NM-D18 | NM-H08, H09, V13 |
| Twilla 80/1561 two components | NM-D29, D30, K07 | NM-D40 |
| Ancient Drone 81, BattleWalker 70, PRU 4/145, Drone 69/1396 | NM-D31, B13, K08, D17 | NM-D41, D42, B15 |
| Carnosaur 71, Lenny 73, Rhinolion 75, AMBRat 74 | NM-B04 | NM-B15 |
| Unarmed Jaffa, Goa'uld/Ashrak, Ribbon | NM-D32, D15, D11 | NM-D44 |
| Unas | OD-8a | NM-E22a |
| Zat, Serrakin, Asgard, Android, child, Harset | deferred (§ 12.3) | registered only (NM-H11a) |

## 7. Documentation deficiencies (§ 10) and their owners

| Deficiency | Owner |
|---|---|
| C17 disconnected from dossiers and evidence | NM-M04 (links; no stage filled without acceptance evidence) |
| RESUME stale | this amendment (rewritten) |
| Test-readiness queue missing the recent work and lab results | NM-Q04 |
| 2026-12-02 checkpoint absent | NM-Q02 run 2026-12-05 (records the gap; never backdated) |
| NM-V00 results absent from main | NM-V08 |
| Inconsistent packet totals | this amendment (README counts re-derived) |
| Name-level-only searches | NM-C16 (rolling content-level re-search) |
| Lab evidence quality, empty client logs, "queued to base is not receipt" | NM-Q05, NM-V09 |

## 8. Consequential owner questions this amendment raises (one batch)

Asked by the orchestrator, together, when the packets that need them reach their gates. None blocks a packet that is Ready now.

1. **Ownership sub-decisions (D-NM36, § 2.7)**, produced by NM-O02: group join/leave after the tap, quest credit for non-owners, XP split, owner death, owner out of range, disconnect, leash reset, ownership expiry time.
2. **OD-8a, b, c**: the per-template proposals from NM-E22a..c, answered per template, never in blanket.
3. **Ownership presentation (D-NM38)**: the UI proposal from NM-O05 and whether its client patch may be built.
4. **SMG impact sound (D-NM49b)**: a human listening comparison of NM-H09's shortlist; the owner or the user picks.
5. **Patch 019 signature (OD-6)** after NM-V10, and **patch 020 signature** only after NM-V11.
6. **Lab yes** per run: NM-V00 rerun, V10, V11, V12, V13, V07 baseline.
7. **The Evidence Package** (§ 5): it did not arrive; ask for `SGW_24h_Review_Evidence_Paket.zip` again (NM-H11b, E21b, D44b wait on it). **Corrected 2026-12-05 (NM-C16):** it arrived complete. The package is registered in [intake-add5.md § 5](intake-add5.md#5-the-evidence-package--5-received-correction-nm-c16-2026-12-05), so there is no need to ask for it again.
