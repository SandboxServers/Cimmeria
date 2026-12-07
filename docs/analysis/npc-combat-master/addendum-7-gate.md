# NPC combat master: addendum 7 decisions, owner batch and UAT gate

> Type: reference (decisions and gate status). Audience: orchestrator, owner, reviewers. Last updated 2026-12-07 at `ecb15108a` (release v2026-12-07.1). Source: Lomiada's final consolidated addendum 7, §§ 27 and 30, read as data. Companions: [addendum-7-disposition.md](addendum-7-disposition.md), [work-packets-ad7.md](work-packets-ad7.md), [owner-decisions.md](owner-decisions.md).

Nothing here grants lab, lease, signing, publication, release or deployment authority. The orchestrator asks the owner; the architect does not. NM-L07a copies the decisions below into [README.md](README.md) and [owner-decisions.md](owner-decisions.md) after PR #2297 merges; until then this file is their record.

## Decisions raised by addendum 7

| Id | Question | Status | Reason | Unblocks |
|---|---|---|---|---|
| D-NM89 | Jaffa hybrid policy inside melee reach. D-NC4 (OWNER DECISION 2026-11-27) lets an NPC fall through to a ranged ability while its melee ability cools. Options: (a) keep the fall-through; (b) a non-pet NPC inside reach that knows a melee ability waits for it, no ranged fallback; (c) ranged only after the melee ability has been unavailable longer than X s. | BlockedDecision (owner), asked after NM-U01 and U02 report | D-NC4 is an owner decision, so changing it is the owner's call; the architect's recommendation follows the U01/U02 evidence | NM-U03 |
| D-NM90 | Rotation method. | ARCHITECT RULING (2026-12-07) | No global constant raise (§ 6.2). Measure the row shape per body; per-body turn profiles; yaw coupled to travel heading per NM-T01 and NM-T04; navigation and aim yaw apart only where the humanoid tree supports it. | NM-U16, U17 |
| D-NM91 | Per-body turn and movement profile values (turn rate, hold, ramp per body class). | BlockedDependency (NM-U16), then BlockedDecision (owner, § 27 "body-specific movement") | Values without a client source are RECONSTRUCTED and consequential | NM-U17 |
| D-NM92 | Ashrak appearance: replace the base-part look with a documented `AR_G_Ashrak` reconstruction, for the template(s) named. Revisits OD-2 (2026-12-05, "research first, keep the look") now that the research exists. | BlockedDecision (owner), asked with the NM-U10 paper | Appearance is a consequential reconstructed choice (§ 4.15) | NM-U11 |
| D-NM93 | Ashrak Health and encounter balance. | BlockedDecision (owner), asked with the NM-U10 paper | Balance values are consequential (§ 17.1) | NM-U12 |
| D-NM94 | ScavDog drool trigger. The proposal and its provenance: ARCHITECT RULING after NM-U05. A client-side route also needs OD-5 (package edit) and OD-6 (publication). | BlockedDependency (NM-U05), then per route | Drool emitters exist unbound (NM-D49) | NM-U20 |
| D-NM95 | Engagement music on (`CIMMERIA_ENGAGE_MUSIC=1`) for the next prepared consolidated UAT and for V15. | BlockedDecision (owner) | § 19 requires it for the next UAT; enabling it on a deployed server is an owner call | NM-U63, V15, U74 |
| D-NM96 | Implementation matrix (`registry/implementation-matrix.md`, the § 26 fields) sits beside C17, not in place of it. C17 stays 0 of 239 until each cell's contract is met with client evidence and build identity (D-NM86). | ARCHITECT RULING (2026-12-07) | § 26 asks for both; C17's contract is unchanged | NM-L07b |
| D-NM97 | The § 30 gate is adopted: no consolidated owner UAT is requested until every item below is met or has an explicit owner disposition. | ARCHITECT RULING (2026-12-07) | § 30 | NM-U73, U74 |

Existing decisions this addendum leans on (unchanged): D-NC4, D-NY3, D-NM44, D-NM45, D-NM61, D-NM62, D-NM66, D-NM71, D-NM73, D-NM74, D-NM75, D-NM80, D-NM83, D-NM84, D-NM86, D-NM87, OD-5, OD-6, OD-9. Not reopened: D-NM58, D-NM59, D-NM60, D-NM63, OD-8.

## Owner decision batch

One batch, in the order the owner can answer it. Items marked "after X" are asked only when packet X has reported; the rest can be asked now.

| # | Decision | Ask now or after | Short question | Unblocks |
|---|---|---|---|---|
| 1 | D-NM95 | now | Turn engagement music on for the next prepared UAT and the V15 run? | NM-U63, V15 |
| 2 | D-NM74 | after NM-O06l | Adopt persistent squad-level Round Robin as the paper describes (eight cases)? RECOMMENDED by Lomiada and the architect. | NM-O06a |
| 3 | D-NM75, D-NM80 | now (unchanged) | No eligible looter; mission-only loot. | NM-O06b, O06g |
| 4 | D-NM61 | now (final dispositions); Bull Jaffa part after NM-U14 | Keep the Human and Jaffa `xSignalRally` rollout; what to do for template 82 if the gesture is the cue. | NM-U15, V14 |
| 5 | OD-9 per run | when a run is prepared | A fresh yes and a lease for each of NM-V16, V05, V06, V14, V15. | those runs |
| 6 | Chase option (NM-D46b) | now (unchanged) | Which ScavDog chase correction (§ 6.3, § 27). | NM-D46b |
| 7 | Template 260 set 3 (NM-E08) | now (NM-E25 merged) | Remove ability set 3 from template 260? | NM-E08 |
| 8 | AD5-3 | now (NM-H12 sheet merged) | Sound selection after listening to C1 and C2. | NM-U36 |
| 9 | C2 property key | now, to the maintainer | Approve the C2 key for the ownership and name-colour channel. | NM-U61 |
| 10 | D-NM89 | after NM-U01, U02 | Jaffa inside melee reach: (a), (b) or (c)? | NM-U03 |
| 11 | D-NM91 | after NM-U16 | Per-body turn profile values. | NM-U17 |
| 12 | D-NM92, D-NM93 | after NM-U10 | Ashrak appearance; Ashrak Health. | NM-U11, U12 |
| 13 | D-NM94 (client part), OD-5 | after NM-U05 | Drool trigger route, if it needs a package edit. | NM-U20 |
| 14 | OD-6 per patch | after its lab validation | Sign and publish patches 018, 019, 020 and K05, K07, K08 one by one. | gate items 15-17 |
| 15 | Drone 81 limitation | after NM-U07 | Resolution, or an explicit evidence-based exception for the next UAT (§ 27: the accepted limitation is temporary). | gate item 3 |
| 16 | Unsupported abilities, missing assets | after each wave D family packet | Per item, with its evidence. | NM-U50..U58 |

## Addendum 30 gate checklist

Status at `ecb15108a`, 2026-12-07. "Not met" means the item has not been demonstrated; it does not mean nothing was built. C17 is 0 of 239 in every stage.

| # | Gate item (§ 30) | Status | What stands today | Next packet |
|---|---|---|---|---|
| 1 | Correct the reported critical failures | Not met | Jaffa melee, Titan motionless, Drone and Fighter death, Ashrak appearance and leash: investigations Ready, no fix | NM-U01, U06, U07, U09, U10 |
| 2 | Resolve the identified regressions | Not met | Jaffa staff melee and ScavDog drool reported; no regression register yet | NM-U01..U03, U05; L07b |
| 3 | Animation inventory and integration for every active combat NPC | Not met | Research exists per body; no implementation matrix; several bodies wait on client patches (K02, K03, K05, K07, K08) | NM-L07b, U50..U58 |
| 4 | Available original sound integration | Not met | AD5-3 listening owed; V13 measurement Ready; December 7 heard few creature sounds | NM-U36, V13 |
| 5 | Available original VFX integration | Not met | Drool unbound; several projectiles and effects not seen | NM-U05, U37 |
| 6 | Individually suitable NPC abilities | Not met | Per-family work not started | NM-U50..U58 |
| 7 | NPC tactical profiles implemented and validated | Not met | Numeric-id selection; D-NM45 holds | NM-U40 |
| 8 | Smooth, responsive movement and rotation | Not met | 109.9 deg/s fixed-step yaw; V07 baseline Ready | NM-U16, U17, V07 |
| 9 | Melee, ranged and hybrid combat validated | Not met | Jaffa hybrid reported broken | NM-U03, U43 |
| 10 | Independent aim and locomotion where supported | Not met | Not built | NM-U35 |
| 11 | Directional cover and group behaviour | Not met | Generic cover routing; separation only | NM-U40, U42, U44; V02 |
| 12 | Pursuit, attack distances, leash and reset | Not met | Ashrak leash reported; ScavDog chase waits for the owner's option | NM-U09, D46b, U45, U46 |
| 13 | Portrait, targeting and unit-frame defects | Not met | Patch 018 built, not lab-loaded or published; C2 key with the maintainer | NM-U60, U61, A20 |
| 14 | Original combat music in the approved configuration | Not met | Built, default off; V15 needs OD-9 | D-NM95, NM-U63, V15 |
| 15 | Necessary client patches complete | Not met | K02, K03, K05, K08 BlockedDependency; K07 BlockedDecision | per K packet |
| 16 | Patches validated on the supported client | Not met | 018 not lab-loaded; 019 rows Ready (V10); 020 reported failing, isolation rerun Ready (V11) | NM-V10, V11 |
| 17 | Patch publication and distribution approvals | Not met | No OD-6 approval for any of 018, 019, 020 | owner batch 14 |
| 18 | Actual client-visible gameplay demonstrated | Not met | December 7 verdict FAIL | NM-V16, V17.. |
| 19 | Exact, coherent, validated build | Not met | Deployed image, DB and patch hashes not corroborated | NM-U00, U70 |
| 20 | Completion report for the whole applicable roster | Not met | C17 0 of 239; implementation matrix not built | NM-L07b, L07z |

A blocker caused by missing historical evidence or an unavailable original asset is documented and goes to the owner for an explicit disposition (owner batch 15, 16); the gate is never downgraded silently.
