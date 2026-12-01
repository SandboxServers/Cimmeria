# NPC combat master: disposition of Lomiada's December 1 addendum

> Input: Lomiada's "Master Handoff Addendum: Live UAT Regression Review, Complete Per-NPC Reconstruction, Animation Quality and Multiplayer Combat Design" (2026-12-01, 24 sections; committed as [evidence/lomiada-addendum-2026-12-01.txt](evidence/lomiada-addendum-2026-12-01.txt) with trailing spaces removed; recordings `Stargate Worlds 2026-12-01 14-52-40.mp4` and `14-56-20.mp4`). It adds to the Master Handoff (`evidence/lomiada-master-handoff-2026-11-29.txt`) and her reviews and replaces nothing. The new packets are in [work-packets-ad4a.md](work-packets-ad4a.md) (waves H0, H1, the P0 turning work and provenance), [work-packets-ad4b.md](work-packets-ad4b.md) (waves H2, H3: synchronization, aggro, the individual NPCs) and [work-packets-ad4c.md](work-packets-ad4c.md) (waves H4, H5, V5: census, audit method, matrix, ownership, health bars, the lab runs, and the amendments to existing packets). Ledger: [README.md](README.md). Owner decisions: [owner-decisions.md](owner-decisions.md) and § 6 below.

Written by the architect, 2026-12-01, at origin/main 339eda7e8 (#2134). Nothing in this file is live-verified. The campaign's packet counts measure ledger work, not gameplay quality (her § 3); the per-NPC completion matrix (NM-M02) with the ten verification stages (her § 20) is the gameplay measure from now on.

## 1. Deployment provenance of the 2026-12-01 UAT (her § 3; preliminary)

What the architect could read without touching the colo (`gh release list`, `gh pr view`, `git rev-list` on the tags). The deployed build is **not established**: NM-P01 asks `ops` for the colo's own record.

| Release tag | Published (UTC) | Commit | Contains |
|---|---|---|---|
| v2026-11-30.3 | 2026-11-30 18:59 | 20060acdc | #2103 (NM-B01 turn rate core, merged 2026-11-30 01:00) |
| v2026-12-01.1 | 2026-12-01 00:23 | c12694f32 (the #2116 merge) | adds #2117 (staff-projectile research, hit coverage) and #2116 (NM-B02: every facing write routed through the 110 degrees per second cap) |
| v2026-12-01.2 | 2026-12-01 05:06 | 7200913f7 (the #2120 merge) | adds #2120 (NM-A10, A10b, A10c, A18 aim gate) |
| none after .2 when read | - | - | #2127 (merged 10:59), #2132 (11:35), #2134 (12:21) are in no release; #2135 (wave A4) and #2136 (K06) are unmerged |

STRONGLY INFERRED, not established: if the colo ran the newest release at 14:52 local, it ran v2026-12-01.2, so her session had the stepped turning (B01, B02) and the aim gate (A10, A18), and did **not** have the ScavDog and Lenny presentation rows (#2132), the Beacon cleanup rows and melee fallback (#2127), per-ability scheduling or projectile travel (#2135), or any campaign client patch (018 and 019 are unpublished). Her time zone, the colo's container image, its deploy time, its seed revision, the published manifest and the session telemetry are what NM-P01 records. Until NM-P01 merges, no row below is called a confirmed regression.

## 2. Her § 2 observations, classified (§ 3 taxonomy)

Classes: (1) existing defect, (2) confirmed regression, (3) suspected regression, (4) not deployed, (5) incomplete implementation, (6) incorrect original-behaviour assumption, (7) missing client binding, (8) missing original resource, (9) needs reconstruction. A row may carry more than one class. Every row stays tracked.

| Obs | What she saw | Class | Why | Packets |
|---|---|---|---|---|
| 2.1 | Animation, sound, effect and damage feel disconnected | (4), (5) | Per-ability cast timing and projectile travel (NM-A15..A17) are unmerged (#2135); the server still fires on a fixed cadence on the deployed build. The aim gate (deployed) makes an NPC wait for its turn before firing, which adds a visible pause the timing work has not yet measured. | NM-A15..A17 (#2135), A24..A27, new A28, A29; V01 amended |
| 2.2 | NPCs turn in small visible steps instead of snaps | (5), (6) | B01 and B02 (deployed, likely) cap the server yaw at 11 degrees per 100 ms row. The packets assumed the client would render that as a smooth turn; whether the client's remote-entity filter (`SGWAvatarFilter`, `docs/protocol/position-updates.md` lines 359-457) smooths yaw or steps it was never measured (U5 in `re/titan-restoration.md`, unresolved). Not a regression: the old instant snap is gone as intended; the replacement is not good enough. | new NM-T01, T04, T05, T06, T07, V07 |
| 2.3 | ScavDog runs while it rotates; looks unnatural; stepped turn | (4), (5), (7) | The ScavDog rows (#2132, NM-C14a) were not deployed (likely). The body has no `CachedNodeNames` (NM-C01), so its one-shots need a server route or patch NM-K05. Run animation choice against velocity and facing is not investigated. | NM-C14a, V00, K05; new T04, D24, D25, V05 |
| 2.4 | Humanoids have an upper-then-lower-body turn; NPCs should use it | (3), (7) | Suspected only: she reports the behaviour exists; whether NPCs ever used it on Cimmeria, and whether the old large snaps triggered it while 11-degree rows stay under a threshold, is unknown. Client evidence: `USGWAnim_MaskChooser` upper/lower layers (`docs/reverse-engineering/address-map.md` § USGWAnim_MaskChooser), `UAnimNodeAimOffset`. | new NM-T02, T03a, T06, T07, V07 |
| 2.5 | Jaffa attack unsatisfying; no visible staff projectile | (5), (6) | NM-C08 (#2117) traced the staff pipeline; the bolt row NM-D10 is not built. Whether this attack is meant to show a bolt is open (her own caveat). | NM-D10 (amended), new D32 |
| 2.6 | Beacon: red circles where she stood; a beam stays on her | (4), (9) | NM-A22 found one particle system (`Str-StraegisBeacon00`) spawned on the player at each `Ability_End` of 3510, with no end; patch 019 (beam end) is built but never client-loaded or published. What the attack is meant to be was never established. | NM-A12b-2..5, D08; new D26, D27, D28 |
| 2.7 | Ancient Drone barely animated, stiff hover, stepped turn | (7), (5) | NM-C02 and C10: no attack, hit or death route without a patch (NM-K08); hover idle and locomotion never researched; turning shares 2.2. | NM-K08, D17 (amended); new D31, T03b |
| 2.8 | Twilla Tree rotates toward the player | (1), (6) | The server faces every Fighting NPC at its target (`face_target`, since #682; capped by B02). No packet treated rooted bodies differently. | NM-D21..D23 (done), K07; new D29, D30 |

## 3. Disposition of every major requirement (§ 2-22)

"Existing" names the packet and how its acceptance covers the point. "Amended" means its acceptance changes in [work-packets-ad4c.md § Amendments](work-packets-ad4c.md#amendments-to-existing-packets); under dispatch rule 11 the amendment wins over the older section. "New" names the new packet.

| § | Requirement | Disposition | Packet(s) and how acceptance covers it |
|---|---|---|---|
| 2 | Track every UAT observation | New + amended | § 2 above; each row has an owner; NM-M02 carries them per NPC |
| 3 | Record server commit, container, seed, config, client build, patches, manifest, deploy times, telemetry | New | NM-P01: P01-1 one row per item with its source; P01-2 the recording windows matched to telemetry |
| 3 | Compare with #2116, #2120, #2117, #2127, #2132, #2134, #2135 | New | NM-P01: P01-3 one row per PR, deployed or not, with the evidence |
| 3 | Nine-class taxonomy; no regression before provenance | New | NM-P01: P01-4 reclassifies § 2 above; `confirmed regression` needs a deployed commit and a before/after |
| 3 | Packet counts are not a gameplay percentage | Amended | README reporting rule (§ 5 below) and NM-M02 |
| 4 | Original combat design model and role differences | New + existing | NM-B14 (tactical roles, cover); NM-M01 makes "original role" a mandatory audit field (5.1); NM-S01 for state presentation |
| 5.1-5.2 | Identity, role, appearance, equipment per NPC | New | NM-M01 template fields; per-NPC audits NM-D34 (rolling); roster audits E01..E07 are inputs |
| 5.3 | Animation inventory with the 14 fields | New | NM-M01: the 14 fields are columns; NM-C15b supplies packages; T03a/T03b supply turn and locomotion clips |
| 5.4 | Ability and attack audit | Existing + new | `registry/ability-evidence.md`, E07a..f proposals; NM-A29 adds the per-ability execution model and timing source |
| 5.5 | Sound audit | Existing + amended | NM-C09 (inventory), C09b (alternatives); amended: C09b rows also land in the NM-M02 matrix |
| 5.6 | Effect audit with attachment | Existing + new | NM-C08, A22, A23 (per effect); NM-M01 adds "attach point" and "end event" fields |
| 5.7 | Stats from evidence; test variants separate | Existing | D-NM14 (Ashrak test variant 1397) and NM-D11 already keep test variants apart; NM-M01 makes "stats source" a field; no rebalancing packet is cut |
| 5.8 | Per-issue evidence, cause, fix, packet, verification, result; explicit completion disposition per NPC | New | NM-M01 (issue row format), NM-M02 (one row per combat NPC, a disposition cell that cannot be blank) |
| 6 | Historical client asset census, ten asset-status classes, no Known limitation without search | Existing + new | NM-C15a (Editor-download tree); NM-C15b (launcher install, other builds, legacy server sources, DB revisions); contract C15 amended with the ten classes |
| 7.1 | Humanoid turn path: clips, blend, procedural, stance, thresholds, local vs remote, activating messages, server interference, recent degradation | New | NM-T02: T02-1 one answer per question with evidence class |
| 7.2 | Turning per species and body | New | NM-T03a (humanoid species), T03b (creatures, flying, hovering, walkers, stationary, rooted) |
| 7.3 | Movement and rotation integration (interpolation, render delay, root motion, slide, pursuit run, no tick-rate hacks) | New | NM-T01 (yaw filter and cadence), T04 (velocity vs facing vs locomotion clip), T05 (the rows a witness receives, pinned) |
| 7.4 | Client-visible acceptance for 45, 90, 180 degrees, repeated changes, tracking, circling, run-past, pursuit start and stop, target switch, leash | New + amended | NM-V07 (lab, one row per scenario per body class); V02-1 amended to point at V07; T05 is input only, never acceptance |
| 8 | State-transition inventory; aggro presentation; peaceful stays peaceful | Existing + new | Existing: `combat_stance.rs` (BSF_InCombat stance on entering Fighting), NM-D05 (peaceful guard, done). New: NM-S01 (RE), S02 (per-family registry), S03 (implementation, gated) |
| 8.3 | Visible, replicated, no per-tick replay, no overlap, reset, entering vs in combat | New | NM-S03 acceptance S03-1..S03-6 one test each |
| 9 | 23-step pipeline; per-attack execution model | Existing + new | NM-A14 (pipeline doc, done); NM-A29 classifies every NPC ability in use by her ten attack types |
| 9.1 | Timing investigation list | Existing + amended | NM-A24 (tick bursts), A26a (replay, cancel, drop), A26b (CombatQueue, mid-sequence facing); amended V01 correlates one attack per type through cast_trace and effect_seq |
| 9.2 | A4 checks: cooldowns, no cut-off preparation, no overwrite, no early damage, no double projectile hit, interrupts, no post-death effects, responsiveness | New | NM-A28: one test per check against the merged A4 code |
| 9.2 | Minimum interval is not a universal substitute | New | NM-A29: every ability whose schedule falls back to the floor is listed with the evidence it lacks; A29-3 caps the floor's share |
| 9.2 | Continue A24-A27; all NPC scripts | Existing + new | A24, A26a, A26b Ready; A25, A27 gated; NM-A26b reads the unread scripts; NM-A30 (rolling) takes every remaining script batch |
| 10 | First-hit ownership separate from threat; kill credit; loot; edge cases; not universal | New | NM-O01 (original evidence), O02 (design, architect at gate), O03 (implementation, BlockedDecision D-NM36, D-NM37), V06 (two clients) |
| 11 | Green, red, grey per observer; aggro is not ownership; no faction change | New | NM-O04 (does the client support per-observer colour), O05 (implementation, gated; D-NM38 if a client patch), V06 |
| 12 | ScavDog dossier, implementation, proof in the real client; do not block others | Existing + new | Inputs NM-C13b, C14a, V00, K05. New NM-D24 (dossier), D25 (implementation list, at gate), V05 (proof run) |
| 13 | Beacon: intended encounter, beam and circles, full presentation | Existing + new | NM-A22, A23 (done), A12b (patch 019, beam end only), D08. New NM-D26 (encounter RE), D27 (spec at gate), D28 (reconstruction) |
| 14 | Twilla rooted; upper body researched; D21-D23, K07 completed; multi-direction test | Existing + new | D21, D22, D23 done (RE); K07 (client patch) amended. New NM-D29 (server: no translation, no rotation for rooted bodies), D30 (upper body and vines in combat, RE) |
| 15 | Ancient Drone hover, movement, turn, attack | Existing + new | NM-K08, D17 amended (hover idle and turn rows). New NM-D31 (hover and locomotion RE) |
| 16 | Jaffa family; projectile only from evidence | Existing + new | NM-C08 (done), D10 (amended: depends on D32's per-attack answer). New NM-D32 (family dossier) |
| 17 | Horden bounded search; keep evidence; disposition; apply to other incomplete enemies | Existing + new | NM-D04 (audit, done), D14 (amended: waits for D33). New NM-D33; its recipe joins contract C15 for NM-C15b |
| 18 | Tactical, cover, positioning per role | Existing + new | B04, B07a, B07b, B11, B12, B13 continue. New NM-B14 (role and cover research continuation) |
| 19 | Validation beyond the Debug Area: terrain, navmesh, collision, groups | New + amended | NM-F08 (realistic encounter registry); V04 and G03 amended to run at least one F08 site |
| 20 | Ten verification stages as separate statuses | New | NM-M01 defines contract C17 (ten stage columns, never merged into one label; it supersedes the seven milestones of C16 rule 8) |
| 20.1 | Mandatory gameplay scenarios | New | NM-M03 maps every scenario to a test or a lab row |
| 20.2 | Per-NPC evidence | New | NM-M02 links each NPC row to its evidence |
| 20.3 | Keep the safety gates | Existing | D-NM26, D-NM29, D-NM33, OD-5, lab yes per run: unchanged; every new packet repeats them |
| 21 | Registries and deliverables | Mixed | § 4 below names one owner per deliverable |
| 22 | Priorities P0-P5 | New | [work-packets-ad4a.md § Priorities and waves](work-packets-ad4a.md#priorities-and-waves) |

## 4. Her § 21 deliverables: one owner each

| Deliverable | Where it lives | Owner packet |
|---|---|---|
| Individual NPC master inventory | `registry/roster-owners*.md` (E09, E16..E18) | existing; NM-M02 links it |
| Ability evidence | `registry/ability-evidence.md`; `registry/assignment-proposals*.md` (E07f, #2137) | existing; NM-A29 adds `registry/ability-execution.md` |
| Stats audit | per-NPC audits | NM-D34 (rolling), field from NM-M01 |
| Animation registry | `registry/bindings-*.md` (C02..C04) | existing; T03a, T03b add `registry/turning-*.md` |
| Turning and locomotion registry | new `registry/turning-humanoid.md`, `registry/turning-creatures.md` | NM-T03a, T03b |
| Aggro presentation registry | new `registry/aggro-presentation.md` | NM-S02 |
| Sound registry | `re/sound-inventory.md` (C09) | existing; C09b |
| Effect registry | `re/beacon-*.md`, `re/staff-projectile.md`, `re/death-presentation.md` | existing; NM-M01 adds the effect columns |
| Per-ability synchronization records | `registry/ability-execution.md` | NM-A29 |
| Asset census | `registry/asset-census*.md` | NM-C15a, C15b |
| Missing-resource register | `client-patch-requirements.md` § 3 and C15 rows | existing; C15b adds the ten classes |
| Client patch requirements | `client-patch-requirements.md` | existing (C12) |
| Ownership design | new `design/encounter-ownership.md` | NM-O02 |
| Combat-state UI design | new `design/health-bar-colours.md` | NM-O05 (at gate) after O04 |
| Debug Area and encounter registry | `completion-matrix-debug-area.md` (F01); new `registry/encounter-sites.md` | NM-F08 |
| Automated test matrix | NM-G01 | existing (amended to carry the contract C17 columns) |
| Integrated client verification matrix | NM-M02 stage columns 6-10 | NM-M02 |
| Per-NPC completion matrix | new `registry/npc-completion.md` | NM-M02 |
| Manual UAT results | `lab/nm-v0*-results.md` | V00..V07, G04 |
| Open owner decisions | [owner-decisions.md](owner-decisions.md); § 6 below | orchestrator |
| Corrective backlog | this file § 5 and NM-G05 | architect |
| Limitations | `worknotes/known-limitation-audit.md` | existing; C15b re-checks each |
| Changelog | `docs/gameplay/npc-ai.md` rows per packet | each code packet |

## 5. Reopen and follow-up list

No merged packet is reverted. Each item below names its class (§ 2 taxonomy), the follow-up, and what would upgrade or downgrade the class.

| # | Packet (PR) | Item | Class | Follow-up | Upgrades to `confirmed regression` if |
|---|---|---|---|---|---|
| R1 | NM-B01, B02 (#2103, #2116) | The capped yaw is sent as 11-degree rows every 100 ms; she sees steps | (5), (6) | NM-T01, T05, T06, T07, V07 | never: it replaced a snap by design. It becomes (2) only if NM-T02 shows the old snap triggered a turn animation the steps no longer do |
| R2 | NM-B02 (#2116) | Possibly suppressed the humanoid turn-in-place | (3) | NM-T02 (question 10), P01 | NM-P01 shows the deployed build had B02 and NM-T02 shows a size threshold the 11-degree rows fall under |
| R3 | NM-A10, A10b, A18 (#2120) | The aim gate holds a shot until the turn ends; tolerance 15 degrees (RECONSTRUCTED); rooted bodies can never aim behind them | (5) | NM-D29 (rooted bodies skip the gate), T06 (re-derive the tolerance after the turning fix) | n/a |
| R4 | NM-A15 (#2135, not merged) | Minimum scheduling interval could become the default timing | (4), (5) | NM-A29 (floor census), A28 | n/a |
| R5 | NM-A16, A17 (#2135, not merged) | Double hits, post-death impacts, interrupted casts not yet tested | (4), (5) | NM-A28 | n/a |
| R6 | NM-C08 (#2117), D10 (not built) | No staff bolt seen | (5), (6) | NM-D32, then D10 | n/a |
| R7 | NM-A12a (#2127), A12b (019 unpublished) | Beam stays on the player; circles at old positions; encounter intent unknown | (4), (9) | NM-A12b-4, D26..D28 | n/a |
| R8 | NM-C13a, C13b (#2132), C14a (unmerged) | ScavDog and Lenny rows not deployed | (4), (7) | V0 PR, V00, D24, D25, V05 | n/a |
| R9 | `face_target` (#682) with B02 | Twilla rotates; every rooted body would | (1), (6) | NM-D29, D30, K07 | n/a |
| R10 | NM-D17, K08 (not built) | Drone unanimated | (7) | NM-D31, K08, D17 | n/a |
| R11 | NM-D04 (#2103), D14 (not built) | Horden removal decided before a bounded multi-tree search | (8) | NM-D33 before D14 | n/a |
| R12 | NM-F04..F06 (#2112) | Debug Area only; no realistic terrain run | (5) | NM-F08; V04, G03 amended | n/a |
| R13 | `combat_stance.rs` (NA campaign) | The in-combat stance is the only aggro signal; no alert presentation | (5), (9) | NM-S01..S03 | n/a |
| R14 | README "End-to-end position" | Packet counts read as progress | (6) | Reporting rule: from now on every status report leads with NM-M02's stage counts and says "packets are ledger work" | n/a |

## 6. New owner decisions (BlockedDecision; asked by the orchestrator at each gate)

| Id | Question | Recommendation | Gate |
|---|---|---|---|
| D-NM34 | Fix the stepped turn server-side (shape the yaw rows the existing filter smooths) or by a client patch (enable the remote-pawn turn path) | Server-side first if NM-T01 shows the filter can produce a smooth turn from existing rows; a patch only where NM-T02 or T03 shows the remote path is missing. Never a global tick-rate change (her § 7.3) | NM-T06 |
| D-NM35 | Rooted bodies (Twilla 80): attack in every direction, or only in a front arc the player can flank | Every direction, labelled RECONSTRUCTED, until NM-D30 finds the original rule; NM-D29 ships that default and D-NM35 can change it | NM-D29 ships the default; asked when NM-D30 reports |
| D-NM36 | First-hit ownership rule: who owns (first damaging player, or their group), what releases it (leash, owner death, owner out of range, timeout) | Evidence first (NM-O01); otherwise first damaging player or their group, released on reset, owner death or leash | NM-O02 |
| D-NM37 | Which encounters are excluded from first-hit ownership (bosses, scripted group encounters, world events) | Exclude every NPC flagged boss or encounter-scripted; shared credit for those | NM-O02 |
| D-NM38 | Per-observer health-bar colour needs a client patch (target frame or nameplate) | Only if NM-O04 shows the client cannot colour per observer from server data; D-NM29 applies to the patch | NM-O05 |
| D-NM39 | Aggro presentation where no original asset exists: reconstruct (donor one-shot, bark) or show only the stance change | Evidence only; a donor only per NPC on a listed review table (as BD-L4) | NM-S03 |
| D-NM40 | Beacon: if NM-D26 cannot establish the original attack, reconstruct a readable mechanic or keep only the evidenced parts | Keep evidenced parts, end the loop (019), and reconstruct the telegraph only with her review | NM-D27 |
| D-NM41 | Horden: D-NM12 (remove the spawns) stands, or reconstruct from donors if NM-D33 finds partial assets | D-NM12 stands unless NM-D33 finds the missing animation set | NM-D33 result |

Standing gates unchanged: lab use needs the user's yes per run and a lease (D-NY11, D-NM25, D-NM28); a target-frame fix beyond D-NM11 is shown to the owner before shipping (D-NM29); a campaign patch is lab-loaded before the signed manifest (D-NM26); real-package UPK work runs offline on copies (D-NM33); a `.upk` edit outside the Twilla package needs OD-5; seeds only, no `db/scripts` migration.
