# NPC combat master: addendum 7 disposition

> Type: reference (disposition table). Audience: orchestrator, packet-coder, domain agents, reviewers. Last updated 2026-12-07 at `ecb15108a` (release v2026-12-07.1). Source: Lomiada's final consolidated addendum 7 (2026-12-07; baseline v2026-12-01.2 `7200913f7`, head v2026-12-07.1 `ecb15108a`, last reviewed PR #2296), read as data. Companions: [work-packets-ad7.md](work-packets-ad7.md), [addendum-7-gate.md](addendum-7-gate.md), [addendum-6-disposition.md](addendum-6-disposition.md), [owner-decisions.md](owner-decisions.md), [README.md](README.md).

The addendum reopens no settled decision and grants **no** deployment, release, unsigned publication, patch signing, lab or infrastructure authority (its § 1). Every December 7 observation below is **player-reported UAT evidence**, quoted as written; none is a confirmed diagnosis, and no automated test replaces a failed client-visible observation (§ 3). Working observations are credited and preserved; **no NPC is promoted** in C17 or any registry by this file. C17 stays at 0 of 239 cells in every stage (D-NM86).

Labels as in [addendum-6-disposition.md](addendum-6-disposition.md): OWNER DECISION, RECOMMENDED (Lomiada or architect, not confirmed), ARCHITECT RULING, PROPOSAL, STRONGLY INFERRED, UNRESOLVED, TEST ONLY / NOT TESTED LIVE. New decision ids D-NM89..D-NM97 are defined in [addendum-7-gate.md](addendum-7-gate.md#decisions-raised-by-addendum-7). PR #2297 (ledger tally of 322 rows) is still in the merge queue; its counts are proposed, not merged.

## 1. Dispositions by section

| Section | Subject | Disposition | Status | Packets |
|---|---|---|---|---|
| 1 | Directive status and authority | Continue under the existing campaign rules. No new deployment, release, publication, signing, lab or infrastructure authority. Lab steps need the owner's fresh yes per run (OD-9) and a lease; workers never drive the lab. | DECIDED | none |
| 2 | Baseline and git review (2.1 CI, 2.2 changes, 2.3 research) | The credited PR list stands as development progress, not gameplay acceptance (D-NM82 pattern). The deployed process, database and client patch hashes are not corroborated in the repo; NM-U00 pulls what the December 7 logs hold, and NM-U70 makes the identity record routine. | ARCHITECT RULING | NM-U00, U70 |
| 3 | Overall verdict FAIL | Accepted as the player's verdict. Observations are quoted, never upgraded into diagnoses (§ 2 below). | DECIDED | none |
| 4.1-4.15 | Per-NPC findings | One row per observation in § 2 below. | per row | per row |
| 5 | General failures and music | One row per bullet in § 2 below. Music: default-off (`CIMMERIA_ENGAGE_MUSIC` unset) is not a regression; the next prepared consolidated UAT needs it on (D-NM95). | per row | per row |
| 6.1 | Rotation facts | CURRENT CIMMERIA IMPLEMENTATION confirmed: `NPC_TURN_RATE_UNITS_PER_SEC = 20000.0` (about 109.9 deg/s), `FACING_TICK_SECS = 0.1` (about 11 deg per tick), `PRE_TURN_HOLD_RAD` 35 deg, `crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs`. | confirmed | NM-U16 |
| 6.2 | Rotation corrective work | Do **not** just raise the global constant. Measure the row shape first, then per-body turn profiles and yaw coupled to travel heading (NM-T01 filter model, NM-T04 node inventory); navigation yaw and aim yaw separated only where the humanoid tree supports it. | ARCHITECT RULING D-NM90; profile values D-NM91 (owner) | NM-U16, U17, U35; NM-V07 |
| 6.3 | ScavDog pursuit | D-NM73 values stay (8.125 m/s, reach 4.07 m, leash 50 + 5). Complete NM-D46b on the owner's chase option; measure the cost of a faster cadence before adopting it (NM-U41). | BlockedDecision (chase option, § 27) | NM-D46b, U41, V05 |
| 7.1 | Ability selection observations | Confirmed: `choose_npc_ability_within_reach` orders by numeric id and falls through to ranged inside reach (D-NC4, OWNER DECISION 2026-11-27); `sync_combat_stance` sends `BSF_IN_COMBAT`. | confirmed | NM-U01 |
| 7.2 | Jaffa regression investigation | Release-critical. Static bisect of `7200913f7..ecb15108a` with six hypotheses (H1 cadence #2135, H2 584 presentation #2190, H3 reach #2266, H4 separation #2269, H5 aggro cue #2262/#2267, H6 facing holds #2246/#2253), all hypotheses only; then a per-template launch-mix harness; the fix waits for D-NM89 because D-NC4 is an owner decision. The projectile improvement is preserved. | BlockedDecision D-NM89 for the fix | NM-U01, U02, U03 |
| 7.3 | Combat policy, not numeric priority | Tactical profile schema and selection policy (role, ideal range, cover, stance, LOS, cooldowns, phase). Consequential defaults go to the owner. | Wave C | NM-U40, U43 |
| 8.1-8.3 | Cover and independent aim | `route_via_cover` with default weights is not role-aware cover; directional cover scenarios on real obstacles; independent aim only where the humanoid AnimTree supports it. D-NM45 still holds for tactics. | Wave B/C | NM-U35, U40, U42; NM-V02 |
| 9 | Aggro and hit presentation | Trace the source and target hit-reaction paths separately; keep the NID Guard improvement; set 792 / event 1001 / sequence 1845 `xSignalRally` across 83 templates stays provisional under D-NM61 (owner pending); the Bull Jaffa row (§ 4.4) is traced first. | RECOMMENDED (D-NM61 owner pending) | NM-U14, U31; NM-V14 |
| 10.1 | Execution model | Per-ability timeline (cast, warmup, end, projectile, damage, hit reaction, cooldown) for the Wave A attacks first. | Ready | NM-U18 |
| 10.2 | Original one-shot routes | The eight routes (76/1624/3134, 73/1625/3135, 70/1618-1619/3128-3129, 1396/1620/3130, 80/1613-1614, 78/1632/3142, Jaffa/1644/3154, 79/1615/3125) are audited end to end; body-specific names such as `mAttack1` are kept. A server send is not client playback; the V00 route is not "passed" until client rows say so. | Wave B | NM-U30; NM-K05 |
| 11.1 | Death and reset lifecycle | One lifecycle across every kill path; the #2290 corpse guard is AI hygiene, not death presentation. The NM-S04e ruling (corpse moved out of `Dead`) takes NM-U32 as input. | Wave B | NM-U07, U08, U32; NM-S04e |
| 11.2 | Ashrak leash | Answer the seven questions for the template actually fought; no global leash reduction. | Ready | NM-U09, U13, U45 |
| 12 | Straegis presentation | Persistent-effect state instead of 4 s resends of 3035/3036 with an 8 s lifetime; the 3125 beam route audited; the patch 020 purple-cube failure investigated, not assumed to cause the motionless Titan. Patch gates kept. | Wave A (Titan), B | NM-U06, U22, U33; NM-K02, K03, K04; NM-V11, V12 |
| 13 | Animation inventory (mandatory scope) | The twelve fields per body come from existing research into the implementation matrix (D-NM96); no new inventory pass (§ 22). | Wave D | NM-L07b, U50..U58 |
| 14.1 | Audio | Per-body routing audit; `mob_scav` and KD_MOB (D-NM88); SMG donor only after AD5-3 listening; the speed-of-sound hypothesis stays a hypothesis; no propagation change before measurement (D-NM83). | Wave A (ScavDog), B | NM-U05, U36; NM-V13 |
| 14.2 | VFX | Lifecycle audit; ScavDog drool trigger reconstructed with provenance and the exact search scope recorded. | Wave A (drool), B | NM-U05, U20, U37 |
| 15 | Complete ability reconstruction | Per family in wave D; historically unsupported assignments go to the owner batch (§ 27). | Wave D | NM-U50..U58 |
| 16 | AI (roles, ranges, cover, stances, groups, threat, hearing, healing, behaviour sets; 16.1-16.5) | Schema first (NM-U40), then hybrid (U43) and group (U44). Separation is not group AI (D-NM84). | Wave C | NM-U40, U43, U44 |
| 17 | Movement, distance, collision, balance | Body distance profiles (Titan 9.25 m client collision, 4.2 m, 7.2 m reach reconciled); balance review against stat sources; Ashrak Health to the owner. | Wave C/E; D-NM93 | NM-U46, U12, U64 |
| 18, 18.1 | Portraits and target frame | Top socket falls back to Origin for large bodies; patch 018 stays unpublished until OD-6. | Wave E | NM-U60; NM-K06, A20 |
| 18.2 | Name colours | Five aggression values kept, no sixth enum; the C2 property key needs the maintainer; engagement is not hostility (§ 4.5). | BlockedDecision (maintainer) | NM-U61 |
| 19 | Engagement music | Original music only (D-NM44). Complete the cue list; enable for the next prepared UAT only on the owner's yes. | D-NM95 (OWNER DECISION 2026-12-08: default on, original music only, a setting turns it off; conflicts with D-NM44 "default off", the owner's answer stands); D-NM98 (owner, configuration) | NM-U63, U63a, V15 |
| 20.1 | Round Robin | CURRENT CIMMERIA IMPLEMENTATION: the deal index restarts at 0 per corpse (`loot_rights.rs`), so with a stable group and one item per corpse the lowest player id gets every item. Policy proposal covering the eight handling cases; **no behaviour change until the owner approves D-NM74**. | RECOMMENDED D-NM74 (owner pending) | NM-O06l, O06a |
| 20.2 | Remaining ownership | 150 m (D-NM66) and 30 s (D-NM71) stay RECONSTRUCTED architect parameters; the six parameters kept provisionally; D-NM75 and D-NM80 still with the owner. | unchanged | NM-O06b, O06g; NM-V06 |
| 21 | Client patches | Patches 018, 019, 020 and packets K05, K07, K08 keep their individual gates (OD-5 per package, OD-6 to sign and publish). The failed Titan patch 020 is investigated in V11 and NM-U06's hand-off. | unchanged gates | NM-K05, K07, K08, V10, V11 |
| 22 | Historical research integration | Luna only for targeted questions; no new inventory; research turns into implementation matrix rows. | ARCHITECT RULING | none |
| 23 | Thirteen architecture areas | Mapped one by one in [work-packets-ad7.md § 7](work-packets-ad7.md#7-architecture-areas-of-addendum--23). | mapped | see there |
| 24 | Regression protection | A regression register lists each protected behaviour with its guard test or "none yet"; Wave A fixes add their guards. | BlockedDependency (#2297) | NM-L07b; every A7-A3 packet |
| 25.1-25.3 | Testing strategy | Ten consecutive eligible attempts per ordinary attack; the § 25.2 evidence fields in every results file; stages separated; real obstacles where they exist. Existing lab grants stay inside their recorded scope. | LabRequired | NM-V16, V17.. |
| 26 | Ledger and completion metrics | An implementation matrix sits beside C17, not in place of it (D-NM96). #2297's tally is proposed until merged. | BlockedDependency (#2297) | NM-L07a, L07b |
| 27 | Owner decisions and gates | Settled decisions not reopened (D-NM58, D-NM59, D-NM60, D-NM63, OD-8). The accepted Drone limitation is temporary, not final acceptance. One concise owner batch: [addendum-7-gate.md](addendum-7-gate.md#owner-decision-batch). | batch | see there |
| 28 | Wiki and repository restructuring | Secondary to NPC combat; the review recommendations carry forward; restructuring must not remove campaign evidence, resource references, test contracts, packet history, patch procedures, tooling or Worldforge dependencies (D-NM87). | preserve, no action | none |
| 29 | Waves A-F | Adopted as priority, not scope reduction: [work-packets-ad7.md](work-packets-ad7.md). | ARCHITECT RULING | all |
| 30 | Gate for the next consolidated UAT | Adopted (D-NM97). Status per item: [addendum-7-gate.md](addendum-7-gate.md#addendum-30-gate-checklist). | all items open | NM-U73, U74 |
| 31 | Checkpoint fields | The next checkpoint (NM-L07d) reports every § 31 field and keeps research, static checks, implementation, automated tests, client tests and player acceptance apart. | BlockedDependency | NM-L07d |
| 32 | Final objective | Recorded. | preserve, no action | none |

## 2. December 7 findings, one row each

Kinds: **Working** and **Improvement** are credited and kept (a regression guard or a V16 row protects them); they promote nothing. **Failure** is a player-reported defect; its cause is unknown until a packet reports one.

### 2.1 Ancient Drone 81 (§ 4.1)

| Id | Player-reported | Kind | Disposition | Packets | Status |
|---|---|---|---|---|---|
| 4.1a | "Aggro." | Working | Preserve. | V16 row | credited |
| 4.1b | "Ranged combat." | Working | Preserve. | V16 row | credited |
| 4.1c | "No visible animations observed." | Failure | Animation activation; hover against broken locomotion to be told apart (`re/hover-bodies.md`). Existing client route NM-K08. | NM-U07, K08, U54 | Ready (U07) |
| 4.1d | "No visible death animation." | Failure | Death chain at `ecb15108a`; the tree has no Playback node (NM-C10, `re/death-presentation.md`). | NM-U07, U08, K08 | Ready (U07) |
| 4.1e | "Remains standing after death." | Failure | Same chain; the #2290 corpse guard is not a fix (§ 4.1). | NM-U07, U08, U32 | Ready (U07) |

### 2.2 ScavDog 76 (§ 4.2)

| Id | Player-reported | Kind | Disposition | Packets | Status |
|---|---|---|---|---|---|
| 4.2a | "Idle animation." | Working | Preserve. | V16 row | credited |
| 4.2b | "Aggro behaviour." | Working | Preserve. | V16 row | credited |
| 4.2c | "Bite animation." | Working | Positive evidence; correlate with 1433 / 1624 / 3134 before saying the V00 route passed. | NM-U04, V16 | credited; correlation Ready |
| 4.2d | "Death animation." | Working | Preserve. | V16 row | credited |
| 4.2e | "No visible hit reaction." | Failure | Server send against client route, traced. | NM-U04, U19, U31 | Ready (U04) |
| 4.2f | "Previously visible saliva/drool is no longer visible." | Failure (possible regression) | D49 found the drool emitters unbound; what showed drool before is unknown. Trace and a trigger proposal with provenance. | NM-U05, U20 (D-NM94) | Ready (U05) |
| 4.2g | "Missing NPC name in the combat log." | Failure | Name source for combat-log lines traced. | NM-U04, U19, U62 | Ready (U04) |
| 4.2h | "Uses the reconstructed Melee Mob Strike ability." | Failure | Identify the ability and its RECONSTRUCTED status (983, 984 unlinked per D49). | NM-U04 | Ready |
| 4.2i | Player reported "56 Health" with that attack | Failure (meaning unknown) | Establish from logs, not assumed (§ 4.2). | NM-U00, U04 | Ready |
| 4.2j | "Slow, visibly stepped rotation." | Failure | Rotation row shape; the ScavDog tree has no turn-in-place nodes (NM-T04). | NM-U16, U17 | Ready (U16) |

### 2.3 Praxis Jaffa and staff Jaffa (§ 4.3)

| Id | Player-reported | Kind | Disposition | Packets | Status |
|---|---|---|---|---|---|
| 4.3a | "A visible projectile is now present." | Improvement | Preserve; the U03 fix keeps the 15 m test unchanged. | NM-U03, V16 | credited |
| 4.3b | "Attack animation, sound and damage remain unsynchronized." | Failure | Execution model first. | NM-U18, then U30 | Ready (U18) |
| 4.3c | "Attack sounds sometimes fail to play." | Failure | Sound routing per body. | NM-U36, U51 | BlockedDependency |
| 4.3d | "Attack animations sometimes fail to play." | Failure | Candidate links to H1 and H2 (more casts per second, one-shot overlap); hypothesis only. | NM-U01, U02 | Ready |
| 4.3e | "NPC hit reactions activate rarely or not at all." | Failure | Source and target paths traced. | NM-U31 | BlockedDependency |
| 4.3f | "NPCs do not properly use cover, or do not use cover at all." | Failure | Role-aware cover. | NM-U40, U42; NM-V02 | Wave C |
| 4.3g | "Jaffa continue firing while in apparent melee stance." | Failure | Matches NY-53c class (a) pinned by `jaffa_melee_casts.rs` (584 inside reach while 710 cools; D-NC4). | NM-U01, U02, U03 (D-NM89), U34 | U01, U02 merged; D-NM89 answered 2026-12-08 (melee only inside reach); NM-U03 Ready |
| 4.3h | "Previously visible staff melee attacks are no longer reliably present." | Failure (release-critical regression) | Static bisect `7200913f7..ecb15108a`, H1-H6. | NM-U01, U02, U03 | Ready; fix BlockedDecision |
| 4.3i | "The combat log reports hits without corresponding visible melee attack animations." | Failure | Damage against presentation timeline. | NM-U18, U01 | Ready |
| 4.3j | "The player character displays a hit reaction in some circumstances, while the expected reaction or presentation associated with a shot is absent." | Failure | Target-side hit path; shot presentation (1644 / 3154) against the hit send. | NM-U18, U31 | Ready (U18) |

### 2.4 Bull Jaffa 82 (§ 4.4)

| Id | Player-reported | Kind | Disposition | Packets | Status |
|---|---|---|---|---|---|
| 4.4a | "raises its right hand in a gesture resembling a rally or gathering signal when attacking" | Failure | Classify from server sends (one-time cue, repeated cue, wrong attack binding, unrelated animation); not from the visual alone. Template 82 has the 792 / 1001 / 1845 aggro row; a cue fix routes through D-NM61. | NM-U14, U15 | Ready (U14) |

### 2.5 NID Guard (§ 4.5)

| Id | Player-reported | Kind | Disposition | Packets | Status |
|---|---|---|---|---|---|
| 4.5a | "Hit reactions now activate relatively reliably." | Improvement | Preserve; regression register row. | NM-L07b, V16 | credited |
| 4.5b | "Rotation remains too slow." | Failure | As 4.2j. | NM-U16, U17 | Ready (U16) |
| 4.5c | "No recognizable passive-to-combat animation was observed." | Failure | Actual `xSignalRally` playback is a V14 row (OD-9). | NM-V14 | BlockedDecision (OD-9) |
| 4.5d | "No visible change in aggression-related name colour was observed." | Failure (maybe by design) | An already hostile NPC need not change colour when combat begins (§ 4.5); trace the event path. | NM-U61 | BlockedDecision (maintainer, C2 key) |

### 2.6 Straegis Fighter 78 (§ 4.6)

| Id | Player-reported | Kind | Disposition | Packets | Status |
|---|---|---|---|---|---|
| 4.6a | "A possible melee attack animation was observed." | Improvement | Identify which attack (candidate list). | NM-U07 | credited |
| 4.6b | "No audible combat sounds." | Failure | Sound routing. | NM-U36, U56 | BlockedDependency |
| 4.6c | "No visible combat effects." | Failure | VFX lifecycle. | NM-U37, U56 | BlockedDependency |
| 4.6d | "No hit reactions observed." | Failure | Hit paths. | NM-U31, U56 | BlockedDependency |
| 4.6e | "Continues idling after death." | Failure | Death chain (set 570 / sequence 1104 names no clip; sDeath1 export 34). | NM-U07, U08 | Ready (U07) |

### 2.7 Twilla Tree 80 (§ 4.7)

| Id | Player-reported | Kind | Disposition | Packets | Status |
|---|---|---|---|---|---|
| 4.7a | "No upper-body animation." | Failure | Playback and TopPlayback; rooted body kept. | NM-K07, U30, U55 | BlockedDecision (K07: OD-5) |
| 4.7b | "No sounds." | Failure | Sound routing. | NM-U36, U55 | BlockedDependency |
| 4.7c | "No combat effects." | Failure | VFX lifecycle. | NM-U37, U55 | BlockedDependency |
| 4.7d | "No death animation." | Failure | Death lifecycle. | NM-U32, K07, U55 | BlockedDependency |

### 2.8 Lenny 73 (§ 4.8)

| Id | Player-reported | Kind | Disposition | Packets | Status |
|---|---|---|---|---|---|
| 4.8a | "Attack animation." | Working | Preserve (route 1625 / 3135). | V16 row, U30 | credited |
| 4.8b | "Death animation." | Working | Preserve. | V16 row | credited |
| 4.8c | "No sounds." | Failure | Sound routing. | NM-U36, U53 | BlockedDependency |
| 4.8d | "No hit reactions." | Failure | Hit paths. | NM-U31, U53 | BlockedDependency |

### 2.9 AMBRat 74, Carnosaur 71, Rhinolion 75 (§ 4.9-4.11)

| Id | Player-reported | Kind | Disposition | Packets | Status |
|---|---|---|---|---|---|
| 4.9a | AMBRat: "Running animation." | Working | Preserve. | V16 row | credited |
| 4.9b | AMBRat: "No attack animation." | Failure | Organic family integration. | NM-U53, U30 | BlockedDependency |
| 4.9c | AMBRat: "No death animation." | Failure | Death lifecycle (NM-C10 covered 74). | NM-U32, U53 | BlockedDependency |
| 4.9d | AMBRat: "No sounds." | Failure | Sound routing. | NM-U36, U53 | BlockedDependency |
| 4.10a | Carnosaur: "Death animation." | Working | Preserve. | V16 row | credited |
| 4.10b | Carnosaur: "No attack animation observed." | Failure | Organic family. | NM-U53, U30 | BlockedDependency |
| 4.10c | Carnosaur: "No hit reactions." | Failure | Hit paths. | NM-U31, U53 | BlockedDependency |
| 4.10d | Carnosaur: "No sounds." | Failure | Sound routing. | NM-U36, U53 | BlockedDependency |
| 4.11a | Rhinolion: "No attack animation." | Failure | Organic family. | NM-U53, U30 | BlockedDependency |
| 4.11b | Rhinolion: "No death animation." | Failure | Death lifecycle (NM-C10 covered 75). | NM-U32, U53 | BlockedDependency |
| 4.11c | Rhinolion: "No sounds." | Failure | Sound routing. | NM-U36, U53 | BlockedDependency |

### 2.10 Straegis Titan 79 (§ 4.12)

| Id | Player-reported | Kind | Disposition | Packets | Status |
|---|---|---|---|---|---|
| 4.12a | "The Titan remained completely motionless during the observed test." | Failure (critical) | Lifecycle trace; which spawn was fought (14320 or the stationary lineup spawn 14030, a STRONGLY INFERRED candidate). Not assumed to be patch 020. | NM-U00, U06, U22 | Ready (U06) |
| 4.12b | "Its intended combat presentation was not visible." | Failure | The sixteen-step lifecycle list; client causes go to K02, K03, K04 and V11, V12. | NM-U06, U33, K02, K03 | Ready (U06) |

### 2.11 Straegis Beacon 77 (§ 4.13)

| Id | Player-reported | Kind | Disposition | Packets | Status |
|---|---|---|---|---|---|
| 4.13a | "Idle animation." | Working | Preserve. | V16 row | credited |
| 4.13b | "Death animation." | Working | Preserve. | V16 row | credited |
| 4.13c | "No observed combat animation." | Failure (partly by design) | Beacon Pulse stays removed (D-NM62 (c)); no invented attack. | NM-D28, U56 | BlockedDecision (D-NM62 conditions) |
| 4.13d | "No observed combat effects." | Failure | As 4.13c. | NM-D28, V10 | BlockedDecision |
| 4.13e | "No convincing activation or special presentation." | Failure | Activation and relay or support under D-NM62 (a), (b). | NM-D28, U56 | BlockedDecision |

### 2.12 BattleWalker 70 (§ 4.14)

| Id | Player-reported | Kind | Disposition | Packets | Status |
|---|---|---|---|---|---|
| 4.14a | "A possible rocket-launch animation." | Working (possible) | Identify the animation and ability (route 1618 / 1619 / 3128 / 3129). | NM-U30, U54 | credited |
| 4.14b | "Death animation." | Working | Preserve. | V16 row | credited |
| 4.14c | "No visible projectile or corresponding attack effect." | Failure | Projectile and effect binding. | NM-U30, U37, U54 | BlockedDependency |
| 4.14d | "No sounds." | Failure | Sound routing. | NM-U36, U54 | BlockedDependency |
| 4.14e | "No hit reactions." | Failure | Hit paths. | NM-U31, U54 | BlockedDependency |

### 2.13 Ashrak Assassin (§ 4.15; template 211, 1397 or another, settled by NM-U00 / U09)

| Id | Player-reported | Kind | Disposition | Packets | Status |
|---|---|---|---|---|---|
| 4.15a | "Death animation was observed later in the session." | Working | Preserve. | V16 row | credited |
| 4.15b | "Still appears in underwear." | Failure | Reconstruction proposal from `AR_G_Ashrak`; owner decides (revisits OD-2 of 2026-12-05). | NM-U10, U11 (D-NM92) | Ready (U10); fix BlockedDecision |
| 4.15c | "Enters an A-pose instead of showing the correct hit reaction." | Failure | Candidate: staff set 4 on a Ribbon body resolving to missing nodes; hypothesis only. | NM-U10, U31, U52 | Ready (U10) |
| 4.15d | "Mainly raises the right hand containing the Ribbon Device." | Failure | Ribbon Device attacks per family. | NM-U52 | BlockedDependency |
| 4.15e | "No convincing additional attack animation observed." | Failure | As 4.15d. | NM-U52 | BlockedDependency |
| 4.15f | "No visible attack effects." | Failure | VFX lifecycle. | NM-U37, U52 | BlockedDependency |
| 4.15g | "Excessive Health for the tested encounter." | Failure | Balance options to the owner. | NM-U10, U12 (D-NM93) | Ready (U10); fix BlockedDecision |
| 4.15h | "Pursues the player to the spawn area without properly disengaging." | Failure | Per-template leash trace; no global reduction. | NM-U09, U13 | Ready (U09) |

### 2.14 General failures (§ 5)

| Id | Player-reported | Disposition | Packets | Status |
|---|---|---|---|---|
| 5a | "NPC rotation is too slow." | D-NM90 method; per-body values D-NM91. | NM-U16, U17 | Ready (U16) |
| 5b | "Rotation is visibly stepped rather than smooth." | As 5a; client filter model NM-T01. | NM-U16, U17, V07 | Ready (U16) |
| 5c | "Missing or unreliable hit reactions." | Wave B. | NM-U31 | BlockedDependency |
| 5d | "Missing original creature sounds." | Wave B. | NM-U36 | BlockedDependency |
| 5e | "Missing attack sounds and effects." | Wave B. | NM-U36, U37 | BlockedDependency |
| 5f | "Missing or inappropriate attack animations." | Wave B and D. | NM-U30, U50..U58 | BlockedDependency |
| 5g | "Damage and animation synchronization failures." | Wave A audit. | NM-U18 | Ready |
| 5h | "Incorrect melee and ranged stance behaviour." | Wave A then B. | NM-U01..U03, U34 | Ready (U01, U02) |
| 5i | "Inadequate tactical cover use." | Wave C. | NM-U40, U42 | BlockedDependency |
| 5j | "Insufficiently convincing enemy AI." | Wave C. | NM-U40, U43, U44 | BlockedDependency |
| 5k | "Dead NPCs visually remaining in idle states." | Wave A (78, 81) then B. | NM-U07, U08, U32 | Ready (U07) |
| 5l | "Incorrect or excessive pursuit distances." | Ashrak first, then per template. | NM-U09, U13, U45, D46b | Ready (U09) |
| 5m | "Unreliable portrait and target-frame presentation." | Wave E. | NM-U60, A20, K06 | BlockedDependency |
| 5n | "Missing combat-log identity." | ScavDog first, then all families. | NM-U04, U19, U62 | Ready (U04) |
| 5o | "Insufficient combat responsiveness and enjoyment." | Outcome of waves A to E; graded only in the prepared acceptance session. | NM-U74 | BlockedDecision |
| 5p | "No combat music was heard." | Not a regression (default off); required on for the next prepared UAT. | NM-U63, U63a, V15 (D-NM95, D-NM98) | D-NM95 answered 2026-12-08 (default on); configuration BlockedDecision (D-NM98) |

## 3. Credited, not promoted

Working or improved on December 7 (player-reported): Drone aggro and ranged combat; ScavDog idle, aggro, bite and death; Jaffa projectile visible; NID Guard hit reactions; Fighter possible melee animation; Lenny attack and death; AMBRat run; Carnosaur death; Beacon idle and death; BattleWalker possible rocket animation and death; Ashrak death. Each becomes a regression-register row (NM-L07b) and a V16 or later V row. None fills a C17 cell: each cell needs its contract met with cited client evidence and build identity (D-NM86).
