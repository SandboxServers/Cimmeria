# NPC combat master campaign

> Ledger. Packets: [work-packets.md](work-packets.md). Resume card: [RESUME.md](RESUME.md). Prior items: [prior-items-reconciliation.md](prior-items-reconciliation.md). Roster: [completion-matrix.md](completion-matrix.md). UAT evidence: [evidence/uat-row-reconciliation.md](evidence/uat-row-reconciliation.md).

## Purpose

The PR #2100 live UAT (2026-11-29, 334 rows) shows that NPC combat deals damage but often without matching presentation: animations, effects, sounds, hit and death reactions, facing and spacing are missing, late or intermittent. The master handoff ([lomiada-master-handoff-2026-11-29.txt](evidence/lomiada-master-handoff-2026-11-29.txt)) asks for a shared combat foundation first (P0, handoff 4-7), then movement and tactics, the client presentation pipeline, the per-NPC fixes, the whole combat roster, the Debug Area and an integrated live retest (waves A-G, handoff 14).

This campaign keeps investigation, implementation, client-patch approval, technical verification and live UAT apart (handoff 19). Nothing here is marked done on automated tests alone: a row is Done only after NM-G03 (lab) or NM-G04 (tester) confirms it live, or when an approved limitation is recorded.

- Base: main 3f87b7e1f (PR #2100 merged). Host: Windows. 76 packets in 18 waves.
- What is tested: nothing in this folder is live-verified. The UAT rows are the tester's observations on the build the raw header names (D-NM21).

## Deliverables (handoff 17)

| Deliverable | Where | Packet |
|---|---|---|
| Master combat NPC inventory | [completion-matrix-world.md](completion-matrix-world.md), [completion-matrix-debug-area.md](completion-matrix-debug-area.md) (seed-derived) | this PR; revalidated by NM-E01 |
| Per-template completion matrix | [completion-matrix.md](completion-matrix.md) | this PR; NM-E02..E06, G01, G04 |
| Original animation and presentation binding registry | `registry/bindings-*.md` | NM-C02, C03, C04 |
| Ability assignment evidence registry | `registry/ability-evidence.md`, `registry/assignment-proposals.md` | NM-E01, E07 |
| Shared combat pipeline documentation | `docs/architecture/npc-combat-presentation.md` | NM-A14 |
| Synchronization and timing findings | `worknotes/nm-a02-sync.md`, `re/client-combat-timing.md` | NM-A02, A07 |
| Client patch requirements | `client-patch-requirements.md` | NM-C12 |
| Missing original asset inventory | `re/sound-inventory.md` (missing list), `worknotes/nm-d04-horden-audit.md`, `limitations.md` | NM-C09, D04, G07 |
| Corrective implementation backlog | [§ Packets](#packets) and the work-packet files | this PR |
| Debug Area spawn and encounter registry | `debug-area/spawn-registry.md` | NM-F01, F04 |
| Automated and integrated test coverage matrix | `test-coverage-matrix.md` | NM-G01 |
| Manual UAT results | [evidence/uat-row-reconciliation.md](evidence/uat-row-reconciliation.md); `uat/` retest results | this PR; NM-G04 |
| Open maintainer decisions | [§ Decisions](#decisions) | this PR |
| Explicit unresolved limitations | `limitations.md` | NM-G07 |
| Final changelog | `changelog.md` | NM-G07 |
| Wave reports | `worknotes/wave-<W>-report.md` (C11 headings) | each wave boundary |

## Findings

Counts are UAT rows per finding (a row can carry one finding). Row-level mapping: [evidence/uat-row-map-1.md](evidence/uat-row-map-1.md), [-2](evidence/uat-row-map-2.md), [-3](evidence/uat-row-map-3.md). Totals: 334 rows, 215 PASS, 92 FAIL, 27 not tested.

| Id | Finding | Handoff | UAT rows PASS / FAIL / NT | Packets |
|---|---|---|---|---|
| NF-01 | Animation, effect, sound and damage are not synchronous | 4 | 13 / 8 / 0 | NM-A01, A02, A07 -> A10, A14; per NPC D09, D10, D18 |
| NF-02 | Target frame: portrait, Health and Focus missing or intermittent | 6 | 7 / 4 / 2 | NM-A04, A08 -> A13 (D-NM11) |
| NF-03 | Persistent effects and attacks after death (Beacon beam, red circles) | 7 | 12 / 1 / 1 | NM-A05, A09 -> A12, D08 |
| NF-04 | Player melee does not land | 5 | 6 / 1 / 0 | NM-A03 -> A11 |
| NF-05 | Turning snaps instead of rotating | 8 | 4 / 7 / 0 | NM-B01 -> B02, A10 |
| NF-06 | Spacing and collision: NPCs stand inside the player or too far | 8 | 11 / 4 / 1 | NM-B03, B05 -> B04 |
| NF-07 | Attack, idle and move animations missing; T-pose | 9, 10 | 23 / 12 / 3 | NM-C01..C04 -> C13, C14, D07..D17 |
| NF-08 | Hit reactions missing or intermittent | 10 | 2 / 17 / 1 | NM-C05, C06, C11 -> C13, C14 |
| NF-09 | Death animations missing | 10 | 16 / 3 / 1 | NM-C10 -> C14, D17 |
| NF-10 | Attack sounds missing or late | 10 | 10 / 9 / 0 | NM-C09 -> D07..D18 |
| NF-11 | Attack effects, projectiles and beams missing | 10 | 12 / 16 / 1 | NM-C02, C08 -> D07..D13 |
| NF-12 | Combat-log names and entries wrong or missing | 9 | 16 / 1 / 4 | NM-D02 -> D19 (D-NM15) |
| NF-13 | Model, armour and weapon display | 9, 11 | 20 / 1 / 1 | NM-E02..E06; D01, D06 |
| NF-14 | Attack behaviour, cadence, cover and damage presence | 8 | 33 / 1 / 0 | NM-B06 -> B07 (D-NM7); A02 (D-NM5) |
| NF-15 | Loot, respawn and death state | 9 | 19 / 0 / 3 | NM-B08; D11 |
| NF-16 | Peaceful NPCs must stay peaceful | 9.8, 11 | 4 / 0 / 0 | NM-D05 |
| NF-17 | Straegis Titan boss behaviour and presentation | 9.1 | 0 / 0 / 8 | NM-D06 -> D13 (D-NM8) |
| NF-18 | Horden has no complete client assets (no UAT row) | 9.20 | no row | NM-D04 -> D14 (D-NM12, D-NM9) |
| NF-19 | Twilla Tree upper half keeps turning, also after death | 9.13 | 0 / 4 / 0 | NM-D12 (rows: D-NM10) |
| NF-20 | Ashrak Assassin ribbon, T-pose on hit, cannot be killed | 9.6 | 1 / 3 / 0 | NM-D01 -> D15; D11 |
| NF-21 | Regression: disengage, return, re-aggro, target clear, two-player switch | 15 | 6 / 0 / 1 | NM-B08; G03, G04 |
| NF-22 | Debug Area test layout (no UAT row) | 12 | no row | NM-F01..F06 (D-NM19) |

NF-21 and NF-16 have no FAIL rows: their PASS rows need guards before waves B-D change the code paths they cover.

## Decisions

| Id | Decision | Status | Reason |
|---|---|---|---|
| D-NM1 | The PR #2100 UAT is the symptom evidence. It supersedes the L3 symptom rows of npc-combat-v1-2, not their technical capture (timings, packets). | Decided (architect) | Live tester rows outrank lab predictions for "is it broken"; numbers still need capture (NM-G03). |
| D-NM2 | Remove the L3-R lab gate from the turn-rate packets (NY-53d-a/b). | Decided (architect) | Six FAIL rows show snapping; the rate comes from the engine pawn default, not from the lab. |
| D-NM3 | Remove the spacing gate: melee reach = reach + body radius, chase stop never below `COMBINED_RADII`, radius only from client collision evidence (C8). | Decided (architect) | UAT spacing FAILs; supersedes NY-54k D1 and NR-41d. |
| D-NM4 | An NPC faces its target before the Source onSequence is sent (NM-A10). | Decided (architect) | Firearm human fires before it faces the player; server-only change. |
| D-NM5 | Change the 2 s AI cadence (per-ability timing instead of the AI pass). | Decided (owner) | Owner 2026-11-29: "YES, change the 2 s AI cadence to per-ability timing". NM-A02 and NM-A07 supply the numbers; implement behind the no-universal-delay rule, no blind tick-rate bump. |
| D-NM6 | Projectile travel delay between shot and damage (= D-NY16). | Decided (owner) | Owner 2026-11-29: "YES, add a delay between shot and damage". NM-C08 supplies client evidence for per-projectile travel time; no universal constant. |
| D-NM7 | NPCs fire while walking to cover. | Decided (owner) | Owner 2026-11-29: ranged NPCs may fire while repositioning ONLY when facing the target; facing away means no shot (line-of-sight and facing gate). NM-B07 is unblocked on that rule; NM-B06 still measures. |
| D-NM8 | Titan Heart presentation needs a client patch (= D-NY18). | Decided (owner) | Owner 2026-11-29: APPROVED for build and distribution. The patch stays separate, versioned and reversible; new opcodes and wire crypto still need their own decision. |
| D-NM9 | Reconstruct the Horden from partial assets (= D-NY19). | Decided (owner) | Owner 2026-11-29: disable only after the dependency audit, NO reconstruction (never invent assets); keep templates and evidence. |
| D-NM10 | Client patch for creature CachedNodeNames (Twilla, Ancient Drone, bodies without one-shot nodes). | Decided (owner) | Owner 2026-11-29: APPROVED for build and distribution; separate, versioned, reversible. NM-C14, NM-D17 and the NM-D12 rows still wait on their RE packets (NM-C01, C02, C10) to name the exact patch. |
| D-NM11 | Target-frame portrait pcall patch (client Lua). | Decided (owner) | Owner 2026-11-29: APPROVED for build and distribution; separate, versioned, reversible. NM-A08 writes the proposal; NM-A13 may build it. |
| D-NM12 | Disable the Horden spawns after the dependency audit. | Decided (handoff 9.20) | The handoff decides; NM-D14 records the rows for restoration (C7). |
| D-NM13 | Template 69 stays peaceful. | Decided (handoff 9.8) | Peaceful variants must stay peaceful; NM-D05 guards it. |
| D-NM14 | A test-only Ashrak variant (template 1397, spawn 14365) the tester can kill. | Decided (architect) | Template 211 keeps its original level; the variant only changes level for testing. |
| D-NM15 | Combat-log name for nameless creatures (BattleWalker, ScavDog). | Decided (owner) | Owner 2026-11-29: find the original names via RE first; if none exists leave UNRESOLVED, invent nothing. NM-D19 stays RE-first. |
| D-NM16 | Keep the Beacon placeholder damage. | Decided (NR-34r Q2) | Already decided; no damage changes in this campaign. |
| D-NM17 | Id blocks per packet (C3). | Decided (architect) | Parallel seed packets must not collide. |
| D-NM18 | Release shape: one PR per wave from an integration branch. | Decided (architect) | Waves land whole; one wave review per PR. |
| D-NM19 | Approve the Debug Area layout (NM-F03) before spawns move. | Decided (owner) | Owner 2026-11-29: PRE-APPROVED, no review gate; move the spawns per the NM-F03 plan. Testers get the new coordinates in the checklist. |
| D-NM20 | PRU melee fallback ability 592 if 221 is not original. | Decided (owner) | Owner 2026-11-29: investigate first (NM-D03); no fallback ability is assigned without original evidence. |
| D-NM21 | Which server build and host the UAT ran on (= D-NY17). The raw header names commit 3f87b7e1; the host is unknown. | Decided (user) | User 2026-11-29: the PR #2100 UAT ran on the COLO server at build 3f87b7e1. Its telemetry is in colo SigNoz; never point the lab-server MCP at the colo. |
| D-NM22 | Release cadence across waves. | Decided (user) | User 2026-11-29: at EACH WAVE BOUNDARY open a PR (full-ci label) from that wave's integration branch and release after merge (/release via PowerShell, never Git Bash; the merge queue requires green CI). The next wave starts at once and does NOT wait for the PR or CI. Waves in flight together ship as ONE PR and ONE release. |

Lab use always needs the user's yes first (inherits D-NY11). No open decisions.

## Packets

Status values: Ready / BlockedDependency / BlockedDecision / Writing / Review / Integrated / UATPending / Done.

| Packet | Title | Wave | Status | Depends | Findings |
|---|---|---|---|---|---|
| [NM-A01](work-packets-a1.md#nm-a01-combat-lifecycle-trace-rows) | Combat lifecycle trace rows | A1 | Ready | none | NF-01 |
| [NM-A02](work-packets-a1.md#nm-a02-sync-and-cadence-per-attack-class-investigation) | Sync and cadence per attack class (investigation) | A1 | Ready | none | NF-01, NF-14 |
| [NM-A03](work-packets-a1.md#nm-a03-player-melee-repro-and-ranged-guard) | Player melee repro and ranged guard | A1 | Ready | none | NF-04 |
| [NM-A04](work-packets-a1.md#nm-a04-target-frame-server-audit-across-the-roster) | Target-frame server audit across the roster | A1 | Ready | none | NF-02 |
| [NM-A05](work-packets-a1.md#nm-a05-persistent-effect-lifecycle-audit-beacon-3510) | Persistent-effect lifecycle audit: Beacon 3510 | A1 | Ready | none | NF-03 |
| [NM-A06](work-packets-a1.md#nm-a06-hit-sequences-that-send-nothing-write-a-row-carried-ny-53h) | Hit sequences that send nothing write a row (carried NY-53h) | A1 | Ready | none | NF-08 |
| [NM-A07](work-packets-a2.md#nm-a07-client-combat-timing-and-the-original-ai-cadence-re) | Client combat timing and the original AI cadence (RE) | A2 | Ready | none | NF-01, NF-10, NF-11 |
| [NM-A08](work-packets-a2.md#nm-a08-target-frame-portrait-native-path-and-a-pcall-proposal-re) | Target-frame portrait native path and a pcall proposal (RE) | A2 | Ready | none | NF-02 |
| [NM-A09](work-packets-a2.md#nm-a09-beacon-beam-and-red-circle-effect-ownership-re) | Beacon beam and red-circle effect ownership (RE) | A2 | Ready | none | NF-03, NF-11 |
| [NM-A10](work-packets-a2.md#nm-a10-npc-faces-its-target-before-the-source-onsequence) | NPC faces its target before the Source onSequence | A3 | BlockedDependency | NM-A02, NM-A07, NM-B02 merged | NF-01, NF-05 |
| [NM-A11](work-packets-a2.md#nm-a11-player-melee-fix-reserved) | Player melee fix (reserved) | A3 | BlockedDependency | NM-A03 merged | NF-04 |
| [NM-A12](work-packets-a2.md#nm-a12-persistent-effect-cleanup-fix-reserved) | Persistent-effect cleanup fix (reserved) | A3 | BlockedDependency | NM-A05, NM-A09 merged | NF-03 |
| [NM-A13](work-packets-a2.md#nm-a13-target-frame-server-fix-reserved) | Target-frame server fix (reserved) | A3 | BlockedDependency | NM-A04, NM-A08 merged | NF-02 |
| [NM-A14](work-packets-a2.md#nm-a14-shared-combat-pipeline-and-timing-doc) | Shared combat pipeline and timing doc | A3 | BlockedDependency | NM-A01, NM-A02, NM-A07 merged | NF-01 |
| [NM-B01](work-packets-b.md#nm-b01-npc-turn-rate-core-and-tick-carried-ny-53d-a) | NPC turn rate: core and tick (carried NY-53d-a) | B1 | Ready | none (D-NM2 removes the L3-R gate) | NF-05 |
| [NM-B03](work-packets-b.md#nm-b03-client-collision-radii-per-combat-body-re) | Client collision radii per combat body (RE) | B1 | Ready | none | NF-06 |
| [NM-B05](work-packets-b.md#nm-b05-humanoid-and-creature-melee-spacing-investigation) | Humanoid and creature melee spacing (investigation) | B1 | Ready | none | NF-06 |
| [NM-B06](work-packets-b.md#nm-b06-nid-distance-and-cover-selection-investigation) | NID distance and cover selection (investigation) | B1 | Ready | none | NF-14 |
| [NM-B08](work-packets-b.md#nm-b08-disengage-reset-re-aggro-and-two-player-target-switch) | Disengage, reset, re-aggro and two-player target switch | B1 | Ready | none | NF-21, NF-14, NF-15 |
| [NM-B02](work-packets-b.md#nm-b02-npc-turn-rate-route-the-facing-writes-carried-ny-53d-b) | NPC turn rate: route the facing writes (carried NY-53d-b) | B2 | BlockedDependency | NM-B01 merged | NF-05 |
| [NM-B04](work-packets-b.md#nm-b04-per-template-body-radius-in-melee-reach-and-chase-stop-ny-54l) | Per-template body radius in melee reach and chase stop (NY-54l) | B2 | BlockedDependency | NM-B03, NM-B05 merged | NF-06 |
| [NM-B07](work-packets-b.md#nm-b07-nid-cover-and-distance-fix-reserved) | NID cover and distance fix (reserved) | B2 | BlockedDependency | NM-B06 merged; D-NM7 decided (fire while walking only when facing the target) | NF-14 |
| [NM-C01](work-packets-c1.md#nm-c01-server-only-one-shot-route-for-bodies-without-cachednodenames-re) | Server-only one-shot route for bodies without CachedNodeNames (RE) | C1 | Ready | none | NF-07, NF-08, NF-09 |
| [NM-C02](work-packets-c1.md#nm-c02-binding-registry-mechanical-bodies-and-the-id-block-check-re) | Binding registry: mechanical bodies, and the id-block check (RE) | C1 | Ready | none | NF-07, NF-10, NF-11, NF-08 |
| [NM-C03](work-packets-c1.md#nm-c03-binding-registry-organic-creatures-re) | Binding registry: organic creatures (RE) | C1 | Ready | none | NF-07, NF-08, NF-09 |
| [NM-C04](work-packets-c1.md#nm-c04-binding-registry-humanoids-by-weapon-class-re) | Binding registry: humanoids by weapon class (RE) | C1 | Ready | none | NF-07, NF-11, NF-13 |
| [NM-C05](work-packets-c1.md#nm-c05-hit-sequencenames-for-bodies-74-78-81-carried-ny-53l) | Hit SequenceNames for bodies 74, 78, 81 (carried NY-53l) | C1 | Ready | none | NF-08 |
| [NM-C06](work-packets-c1.md#nm-c06-sing_target-playoneshot-2368-and-the-player-hit-slot-carried-ny-53m) | Sing_Target PlayOneShot 2368 and the player Hit slot (carried NY-53m) | C1 | Ready | none | NF-08 |
| [NM-C07](work-packets-c2.md#nm-c07-address-map-rows-and-nx-32a-findings-index-carried-nx-32e) | Address-map rows and NX-32a findings index (carried NX-32e) | C2 | Ready | none | NF-08 |
| [NM-C08](work-packets-c2.md#nm-c08-jaffa-staff-projectile-pipeline-re) | Jaffa staff projectile pipeline (RE) | C2 | Ready | none | NF-11, NF-01 |
| [NM-C09](work-packets-c2.md#nm-c09-combat-sound-inventory-and-the-missing-asset-list-re) | Combat sound inventory and the missing-asset list (RE) | C2 | Ready | none | NF-10 |
| [NM-C10](work-packets-c2.md#nm-c10-death-presentation-for-bodies-74-75-81-against-71-and-73-re) | Death presentation for bodies 74, 75, 81 against 71 and 73 (RE) | C2 | Ready | none | NF-09 |
| [NM-C11](work-packets-c2.md#nm-c11-hit-reaction-coverage-per-event-set-server-test) | Hit-reaction coverage per event set (server test) | C2 | BlockedDependency | NM-A06 merged | NF-08 |
| [NM-C12](work-packets-c2.md#nm-c12-client-patch-requirements-register) | Client patch requirements register | C2 | BlockedDependency | NM-C01..C04, NM-A08, NM-A09, NM-C08..C10 merged | NF-02, NF-07, NF-17, NF-18, NF-19 |
| [NM-C13](work-packets-c2.md#nm-c13-presentation-rows-for-bodies-that-already-have-cachednodenames) | Presentation rows for bodies that already have CachedNodeNames | C3 | BlockedDependency | NM-C02 merged | NF-07, NF-10, NF-11 |
| [NM-C14](work-packets-c2.md#nm-c14-presentation-rows-for-creatures-without-cachednodenames-gated) | Presentation rows for creatures without CachedNodeNames (gated) | C3 | BlockedDependency | NM-C01, NM-C03 merged; server route from NM-C01 or the D-NM10 client patch (approved) | NF-07, NF-08, NF-09 |
| [NM-D01](work-packets-d1.md#nm-d01-goauld-ashrak-assassin-restoration-re) | Goa'uld Ashrak Assassin restoration (RE) | D1 | Ready | none | NF-07, NF-11, NF-12, NF-13, NF-20 |
| [NM-D02](work-packets-d1.md#nm-d02-combat-log-names-for-battlewalker-and-scavdog-investigation) | Combat-log names for BattleWalker and ScavDog (investigation) | D1 | Ready | none | NF-12 |
| [NM-D03](work-packets-d1.md#nm-d03-pru-melee-ability-221-or-the-592-fallback-investigation) | PRU melee: ability 221 or the 592 fallback (investigation) | D1 | Ready | none | NF-07, NF-12 |
| [NM-D04](work-packets-d1.md#nm-d04-horden-dependency-audit) | Horden dependency audit | D1 | Ready | none | NF-18 |
| [NM-D05](work-packets-d1.md#nm-d05-peaceful-npcs-stay-peaceful-guard-and-the-hostile-drone-pin) | Peaceful NPCs stay peaceful (guard), and the hostile drone pin | D1 | Ready | none | NF-16, NF-21 |
| [NM-D06](work-packets-d1.md#nm-d06-straegis-titan-restoration-re) | Straegis Titan restoration (RE) | D1 | Ready | none | NF-17, NF-07, NF-11, NF-14 |
| [NM-D07](work-packets-d2.md#nm-d07-straegis-fighter-78-presentation-rows) | Straegis Fighter 78 presentation rows | D2 | BlockedDependency | NM-C02, NM-C05, NM-C09 merged | NF-07, NF-08, NF-10, NF-11 |
| [NM-D08](work-packets-d2.md#nm-d08-straegis-beacon-77-presentation-and-sound) | Straegis Beacon 77 presentation and sound | D2 | BlockedDependency | NM-A12, NM-C02, NM-C09 merged | NF-03, NF-07, NF-10, NF-11 |
| [NM-D09](work-packets-d2.md#nm-d09-armed-human-1395-shot-animation-aim-and-hit-reliability) | Armed human 1395: shot animation, aim and hit reliability | D2 | BlockedDependency | NM-A02, NM-A10, NM-C04, NM-C11 merged | NF-01, NF-07, NF-08, NF-10, NF-11 |
| [NM-D10](work-packets-d2.md#nm-d10-staff-jaffa-family-34-1380-1381-bolt-sound-and-hit) | Staff Jaffa family 34, 1380, 1381: bolt, sound and hit | D2 | BlockedDependency | NM-C04, NM-C08, NM-C09 merged | NF-01, NF-07, NF-10, NF-11 |
| [NM-D11](work-packets-d2.md#nm-d11-ashrak-test-only-variant-the-tester-can-kill) | Ashrak test-only variant the tester can kill | D2 | Ready | none | NF-15, NF-14 |
| [NM-D12](work-packets-d2.md#nm-d12-twilla-tree-the-upper-half-after-death-and-its-rows) | Twilla Tree: the upper half after death, and its rows | D2 | Ready | none (rows part: D-NM10) | NF-19, NF-05, NF-09 |
| [NM-D13](work-packets-d3.md#nm-d13-titan-beam-through-the-generic-beam-source-carried-ny-54n) | Titan beam through the generic beam source (carried NY-54n) | D3 | BlockedDependency | NM-D06 merged | NF-17, NF-11 |
| [NM-D14](work-packets-d3.md#nm-d14-remove-the-horden-spawns-d-nm12) | Remove the Horden spawns (D-NM12) | D3 | BlockedDependency | NM-D04 merged and go | NF-18 |
| [NM-D15](work-packets-d3.md#nm-d15-ashrak-fixes-reserved) | Ashrak fixes (reserved) | D3 | BlockedDependency | NM-D01 merged | NF-07, NF-11, NF-12, NF-13, NF-20 |
| [NM-D16](work-packets-d3.md#nm-d16-lenny-family-adult-baby-and-pets) | Lenny family: adult, baby and pets | D3 | BlockedDependency | NM-C03 merged | NF-07, NF-10, NF-11 |
| [NM-D17](work-packets-d3.md#nm-d17-ancient-drone-81-gated) | Ancient Drone 81 (gated) | D3 | BlockedDependency | NM-C02, NM-C10 merged; D-NM10 client patch (approved) if no server route | NF-07, NF-09, NF-10, NF-11 |
| [NM-D18](work-packets-d3.md#nm-d18-nid-guard-sound-timing-and-impact-reserved) | NID Guard sound timing and impact (reserved) | D3 | BlockedDependency | NM-C09, NM-C11 merged | NF-10, NF-11, NF-08 |
| [NM-D19](work-packets-d3.md#nm-d19-battlewalker-and-scavdog-log-names-gated) | BattleWalker and ScavDog log names (gated) | D3 | BlockedDependency | NM-D02 merged; D-NM15 decided: RE first, else UNRESOLVED | NF-12 |
| [NM-E01](work-packets-e.md#nm-e01-inventory-revalidation-and-the-ability-evidence-registry) | Inventory revalidation and the ability evidence registry | E1 | BlockedDependency | NM-C02, NM-C03, NM-C04 merged | NF-13, NF-14 |
| [NM-E02](work-packets-e.md#nm-e02-humanoid-ranged-audit-sets-1-3-366) | Humanoid ranged audit (sets 1, 3, 366) | E1 | BlockedDependency | NM-E01 merged | NF-13, NF-14, NF-11 |
| [NM-E03](work-packets-e.md#nm-e03-jaffa-audit-staff-hand-to-hand-set-390) | Jaffa audit (staff, hand-to-hand, set 390) | E1 | BlockedDependency | NM-E01 merged | NF-13, NF-14, NF-07 |
| [NM-E04](work-packets-e.md#nm-e04-goauld-and-lords-audit-ribbon) | Goa'uld and lords audit (ribbon) | E1 | BlockedDependency | NM-E01 merged | NF-20, NF-13 |
| [NM-E05](work-packets-e.md#nm-e05-creatures-and-mechanicals-audit) | Creatures and mechanicals audit | E1 | BlockedDependency | NM-E01 merged | NF-07, NF-13, NF-16 |
| [NM-E06](work-packets-e.md#nm-e06-pets-children-dummies-and-peaceful-variants-audit) | Pets, children, dummies and peaceful variants audit | E1 | BlockedDependency | NM-E01 merged | NF-16, NF-13 |
| [NM-E07](work-packets-e.md#nm-e07-placeholder-revalidation-and-missing-assignment-proposals-carried-nc-15) | Placeholder revalidation and missing-assignment proposals (carried NC-15) | E2 | BlockedDependency | NM-E02..E06 merged | NF-13, NF-14 |
| [NM-E08](work-packets-e.md#nm-e08-apply-the-evidence-backed-roster-fixes-reserved) | Apply the evidence-backed roster fixes (reserved) | E2 | BlockedDependency | NM-E07 merged and its architect rows | NF-13, NF-14 |
| [NM-F01](work-packets-f.md#nm-f01-debug-area-combat-spawn-registry) | Debug Area combat spawn registry | F1 | Ready | none | NF-22 |
| [NM-F02](work-packets-f.md#nm-f02-terrain-navmesh-and-cover-survey-of-candidate-test-areas) | Terrain, navmesh and cover survey of candidate test areas | F1 | Ready | none | NF-22, NF-14 |
| [NM-F03](work-packets-f.md#nm-f03-debug-area-layout-proposal-for-d-nm19) | Debug Area layout proposal (for D-NM19) | F1 | BlockedDependency | NM-F01, NM-F02 merged | NF-22 |
| [NM-F04](work-packets-f.md#nm-f04-move-the-debug-area-spawns-gated-on-d-nm19) | Move the Debug Area spawns (gated on D-NM19) | F2 | BlockedDependency | NM-F03 merged; D-NM19 pre-approved | NF-22 |
| [NM-F05](work-packets-f.md#nm-f05-aggro-overlap-and-on-navmesh-guard-for-debug-area-combat-spawns) | Aggro-overlap and on-navmesh guard for Debug Area combat spawns | F2 | BlockedDependency | NM-F04 merged | NF-22 |
| [NM-F06](work-packets-f.md#nm-f06-teleport-commands-and-the-manual-test-route) | Teleport commands and the manual test route | F2 | BlockedDependency | NM-F04 merged | NF-22 |
| [NM-G01](work-packets-g.md#nm-g01-test-coverage-matrix) | Test coverage matrix | G1 | BlockedDependency | waves A-E merged | all |
| [NM-G02](work-packets-g.md#nm-g02-tester-checklist-handoff-18) | Tester checklist (handoff 18) | G1 | BlockedDependency | waves A-F merged | all |
| [NM-G03](work-packets-g.md#nm-g03-lab-run-integrated-client-measurements-l3-and-carried-lab-rows) | Lab run: integrated client measurements (L3 and carried lab rows) | G2 | BlockedDecision | waves A-D merged; the user's yes | all |
| [NM-G04](work-packets-g.md#nm-g04-tester-retest-carried-ny-52) | Tester retest (carried NY-52) | G2 | BlockedDependency | NM-G02 merged; a colo deploy with the campaign | all |
| [NM-G05](work-packets-g.md#nm-g05-lab-and-retest-fix-packets-reserved) | Lab and retest fix packets (reserved) | G2 | BlockedDependency | NM-G03 or NM-G04 findings | per finding |
| [NM-G06](work-packets-g.md#nm-g06-campaign-review) | Campaign review | G3 | BlockedDependency | every code wave merged | all |
| [NM-G07](work-packets-g.md#nm-g07-close-out) | Close-out | G3 | BlockedDependency | NM-G06 `ship` or an accepted ruling | all |

## Waves

Each wave ships as one PR from its integration branch (D-NM18); details in [work-packets.md § Waves and shipping](work-packets.md#waves-and-shipping).

| Wave | Packets | Scope | Starts after | Integration branch (worktree) | Merge order into it |
|---|---|---|---|---|---|
| A1 | 6 | P0 investigations and shared trace | campaign docs PR merged | `npc-combat-master/a1-integration` (`nm-a1-int`) | NM-A06, then NM-A01..A05 |
| A2 | 3 | P0 client RE (docs only) | campaign docs PR merged | `npc-combat-master/a2-integration` (`nm-a2-int`) | NM-A07..A09 |
| A3 | 5 | P0 fixes and the pipeline doc | A1, A2 and B2 merged; each reserved fix spec written at gate | `npc-combat-master/a3-integration` (`nm-a3-int`) | NM-A10..A14 |
| B1 | 5 | Turn-rate core, collision RE, movement investigations | campaign docs PR merged | `npc-combat-master/b1-integration` (`nm-b1-int`) | NM-B01, B03, B05, B06, B08 |
| B2 | 3 | Turn-rate callers, body radius, NID cover fix | B1 merged | `npc-combat-master/b2-integration` (`nm-b2-int`) | NM-B02, B04, B07 |
| C1 | 6 | One-shot route and binding registry (docs only) | campaign docs PR merged | `npc-combat-master/c1-integration` (`nm-c1-int`) | NM-C01..C06 |
| C2 | 6 | Projectile, sound, death RE; hit coverage; patch register | C1 merged (C12); A1 merged (C11) | `npc-combat-master/c2-integration` (`nm-c2-int`) | NM-C07..C12 |
| C3 | 2 | Presentation rows | C1 merged; C14 also D-NM10 or a C01 route | `npc-combat-master/c3-integration` (`nm-c3-int`) | NM-C13, then C14 |
| D1 | 6 | Per-NPC investigations | campaign docs PR merged | `npc-combat-master/d1-integration` (`nm-d1-int`) | NM-D01..D06 |
| D2 | 6 | Per-NPC fixes, severe first | C2 and C3 merged; A3 merged (D08, D09) | `npc-combat-master/d2-integration` (`nm-d2-int`) | NM-D07..D12 |
| D3 | 7 | Per-NPC fixes, gated | D1 and D2 merged | `npc-combat-master/d3-integration` (`nm-d3-int`) | NM-D13..D19 |
| E1 | 6 | Roster audit (docs only) | C1 merged | `npc-combat-master/e1-integration` (`nm-e1-int`) | NM-E01, then E02..E06 |
| E2 | 2 | Placeholder proposals and roster fixes | E1 merged | `npc-combat-master/e2-integration` (`nm-e2-int`) | NM-E07, then E08 |
| F1 | 3 | Debug Area registry, survey, layout proposal | campaign docs PR merged | `npc-combat-master/f1-integration` (`nm-f1-int`) | NM-F01..F03 |
| F2 | 3 | Debug Area moves, guard, test route | F1 merged and D-NM19 | `npc-combat-master/f2-integration` (`nm-f2-int`) | NM-F04..F06 |
| G1 | 2 | Coverage matrix and tester checklist | waves A-F merged | `npc-combat-master/g1-integration` (`nm-g1-int`) | NM-G01, G02 |
| G2 | 3 | Lab run, tester retest, fix packets | G1 merged; lab yes; colo deploy | `npc-combat-master/g2-integration` (`nm-g2-int`) | NM-G03, G04, then G05 |
| G3 | 2 | Campaign review and close-out | G2 done | `npc-combat-master/g3-integration` (`nm-g3-int`) | NM-G06, then G07 |
