# NPC combat master campaign

> Ledger. Packets: [work-packets.md](work-packets.md); review-3 amendment (2026-11-30): [work-packets-r3a.md](work-packets-r3a.md), [work-packets-r3b.md](work-packets-r3b.md), [work-packets-r3c.md](work-packets-r3c.md) (follow-up), weighed in [worknotes/lomiada-review-3.md](worknotes/lomiada-review-3.md) and [worknotes/lomiada-review-3-subpoints.md](worknotes/lomiada-review-3-subpoints.md). Owner decisions, one list: [owner-decisions.md](owner-decisions.md). Resume card: [RESUME.md](RESUME.md). Prior items: [prior-items-reconciliation.md](prior-items-reconciliation.md). Roster: [completion-matrix.md](completion-matrix.md). UAT evidence: [evidence/uat-row-reconciliation.md](evidence/uat-row-reconciliation.md).

## Purpose

The PR #2100 live UAT (2026-11-29, 334 rows) shows that NPC combat deals damage but often without matching presentation: animations, effects, sounds, hit and death reactions, facing and spacing are missing, late or intermittent. The master handoff ([lomiada-master-handoff-2026-11-29.txt](evidence/lomiada-master-handoff-2026-11-29.txt)) asks for a shared combat foundation first (P0, handoff 4-7), then movement and tactics, the client presentation pipeline, the per-NPC fixes, the whole combat roster, the Debug Area and an integrated live retest (waves A-G, handoff 14).

This campaign keeps investigation, implementation, client-patch approval, technical verification and live UAT apart (handoff 19). Nothing here is marked done on automated tests alone: a row is Done only after NM-G03 (lab) or NM-G04 (tester) confirms it live, or when an approved limitation is recorded.

- Base: main 3f87b7e1f (PR #2100 merged). Host: Windows. 127 packets in 34 waves (Lomiada's PR #2101 review added waves A4, E0, E3, K1, K2 and V1-V4, D-NM23; the amendment review split K1 into K1a and K1b, added the rolling wave K3 and the follow-up packets NM-B09, C06a and C06b; the NM-D05 pass-3 ruling added the follow-up NM-D05-F1 to wave D1; Lomiada's review 3 (2026-11-30, D-NM30) added waves K0, V0, R1 and E0b, NM-F07 to F1 and NM-A20 to K3: 18 packets; her follow-up the same day added NM-B11, B12 and B13 to B2 and the new wave G0 with NM-G08: 4 packets).
- What is tested: nothing in this folder is live-verified. The UAT rows are the tester's observations on the build the raw header names (D-NM21).

## Deliverables (handoff 17)

| Deliverable | Where | Packet |
|---|---|---|
| Master combat NPC inventory | [completion-matrix-world.md](completion-matrix-world.md), [completion-matrix-debug-area.md](completion-matrix-debug-area.md) (seed-derived) | this PR; revalidated by NM-E01 |
| Per-template completion matrix | [completion-matrix.md](completion-matrix.md) | this PR; NM-E02..E06, G01, G04 |
| Original animation and presentation binding registry | `registry/bindings-*.md` | NM-C02, C03, C04 |
| Ability assignment evidence registry | `registry/ability-evidence.md`, `registry/assignment-proposals.md` | NM-E01, E07 |
| Roster owner register and coverage check | `registry/roster-owners.md`, `tools/npc-roster/coverage_check.py` | NM-E09, E10 |
| Roster defect routing | `registry/roster-defects*.md` | NM-E07; fixed by NM-E11..E15 |
| Shared combat pipeline documentation | `docs/architecture/npc-combat-presentation.md` | NM-A14 |
| Synchronization and timing findings | `worknotes/nm-a02-sync.md`, `re/client-combat-timing.md` | NM-A02, A07 |
| Client patch requirements | `client-patch-requirements.md` | NM-C12 |
| Client patches (versioned, reversible) | `data/client-patches/<id>/`, the `.upk` property writer in `crates/upk/` | NM-K01..K09 |
| UPK patcher capability audit and tooling | [docs/engine/upk-patcher-capabilities.md](../../engine/upk-patcher-capabilities.md) (campaign-neutral, reusable); `re/upk-patcher-capability-audit.md` (body-specific); `upk_patch verify`, `create-exports`, string, struct and object-array writes | NM-K11..K17 (wave K0) |
| Patch publishing records | `worknotes/publish-<id>.md` | NM-K10 (the owner signs) |
| Missing original asset inventory | `re/sound-inventory.md` (missing list), `worknotes/nm-d04-horden-audit.md`, `limitations.md`; reconstruction proposals kept apart in `reconstruction-proposals.md` | NM-C09, D04, G07 |
| Corrective implementation backlog | [§ Packets](#packets) and the work-packet files | this PR |
| Debug Area spawn and encounter registry | `debug-area/spawn-registry.md` | NM-F01, F04 |
| Automated and integrated test coverage matrix | `test-coverage-matrix.md` | NM-G01 |
| Manual UAT results | [evidence/uat-row-reconciliation.md](evidence/uat-row-reconciliation.md); `lab/nm-v0<n>-results.md` checkpoints; `uat/` retest results | this PR; NM-V01..V04, G03, G04 |
| Open maintainer decisions | [owner-decisions.md](owner-decisions.md) (one list); full rows in [§ Decisions](#decisions) | this PR |
| Explicit unresolved limitations | `limitations.md` | NM-G07 |
| Final changelog | `changelog.md` | NM-G07 |
| Wave reports | `worknotes/wave-<W>-report.md` (C11 headings) | each wave boundary |

## Findings

Counts are UAT rows per finding (a row can carry one finding). Row-level mapping: [evidence/uat-row-map-1.md](evidence/uat-row-map-1.md), [-2](evidence/uat-row-map-2.md), [-3](evidence/uat-row-map-3.md). Totals: 334 rows, 215 PASS, 92 FAIL, 27 not tested.

| Id | Finding | Handoff | UAT rows PASS / FAIL / NT | Packets |
|---|---|---|---|---|
| NF-01 | Animation, effect, sound and damage are not synchronous | 4 | 13 / 8 / 0 | NM-A01, A02, A07 -> A10, A14, A15..A18; per NPC D09, D10, D18 |
| NF-02 | Target frame: portrait, Health and Focus missing or intermittent | 6 | 7 / 4 / 2 | NM-A04, A08, A19 -> A13, A20, K06 (D-NM11; logs only, does not close NF-02); TF-1..TF-9 in V03 |
| NF-03 | Persistent effects and attacks after death (Beacon beam, red circles) | 7 | 12 / 1 / 1 | NM-A05, A09, A22 -> A12 (10 cleanup events), D08 |
| NF-04 | Player melee does not land | 5 | 6 / 1 / 0 | NM-A03, A21 -> A11 |
| NF-05 | Turning snaps instead of rotating | 8 | 4 / 7 / 0 | NM-B01 -> B02, A10, A18 |
| NF-06 | Spacing and collision: NPCs stand inside the player or too far | 8 | 11 / 4 / 1 | NM-B03, B09, B10, B05 -> B04; B11, B13 -> B12 (D-NM31 conditional); roster E14 |
| NF-07 | Attack, idle and move animations missing; T-pose | 9, 10 | 23 / 12 / 3 | NM-C01..C04 -> C14a, V00, C13, C14, D07..D17, K0, K05; roster E12 |
| NF-08 | Hit reactions missing or intermittent | 10 | 2 / 17 / 1 | NM-C05, C06, C06a, C06b, C11 -> C13, C14; roster E12 |
| NF-09 | Death animations missing | 10 | 16 / 3 / 1 | NM-C10 -> C14, D17, K08 |
| NF-10 | Attack sounds missing or late | 10 | 10 / 9 / 0 | NM-C09 -> D07..D18; roster E13 |
| NF-11 | Attack effects, projectiles and beams missing | 10 | 12 / 16 / 1 | NM-C02, C08 -> D07..D13, A16, A17; roster E13 |
| NF-12 | Combat-log names and entries wrong or missing | 9 | 16 / 1 / 4 | NM-D02 -> D19 (D-NM15) |
| NF-13 | Model, armour and weapon display | 9, 11 | 20 / 1 / 1 | NM-E09, E10, E16..E18, E02..E06 -> E11; D01, D20, D06 |
| NF-14 | Attack behaviour, cadence, cover and damage presence | 8 | 33 / 1 / 0 | NM-B06 -> B07 (D-NM7); A02 -> A15 (D-NM5); roster E14 |
| NF-15 | Loot, respawn and death state | 9 | 19 / 0 / 3 | NM-B08; D11; roster E15 |
| NF-16 | Peaceful NPCs must stay peaceful | 9.8, 11 | 4 / 0 / 0 | NM-D05, D05-F1 |
| NF-17 | Straegis Titan boss behaviour and presentation | 9.1 | 0 / 0 / 8 | NM-D06 -> K0, D13, K04 (D-NM8), K02, K03 (D-NM24) |
| NF-18 | Horden has no complete client assets (no UAT row) | 9.20 | no row | NM-D04 -> D14 (D-NM12, D-NM9) |
| NF-19 | Twilla Tree upper half keeps turning, also after death | 9.13 | 0 / 4 / 0 | NM-D12, D21 -> K0, K07 (D-NM10) |
| NF-20 | Ashrak Assassin ribbon, T-pose on hit, cannot be killed | 9.6 | 1 / 3 / 0 | NM-D01, D20 -> D15; D11 |
| NF-21 | Regression: disengage, return, re-aggro, target clear, two-player switch | 15 | 6 / 0 / 1 | NM-B08, G08; V01..V04 § 15 smoke rows, G03, G04 |
| NF-22 | Debug Area test layout (no UAT row) | 12 | no row | NM-F01..F07 (D-NM19) |

NF-21 and NF-16 have no FAIL rows: their PASS rows need guards before waves B-D change the code paths they cover.

## Decisions

| Id | Decision | Status | Reason |
|---|---|---|---|
| D-NM1 | The PR #2100 UAT is the symptom evidence. It supersedes the L3 symptom rows of npc-combat-v1-2, not their technical capture (timings, packets). | Decided (architect) | Live tester rows outrank lab predictions for "is it broken"; numbers still need capture (NM-G03). |
| D-NM2 | Remove the L3-R lab gate from the turn-rate packets (NY-53d-a/b). | Decided (architect) | Six FAIL rows show snapping; the rate comes from the engine pawn default, not from the lab. |
| D-NM3 | Remove the spacing gate: melee reach = reach + body radius, chase stop never below `COMBINED_RADII`, radius only from client collision evidence (C8). | Decided (architect) | UAT spacing FAILs; supersedes NY-54k D1 and NR-41d. |
| D-NM4 | An NPC faces its target before the Source onSequence is sent (NM-A10). | Decided (architect) | Firearm human fires before it faces the player; server-only change. "Faces" means within an angle tolerance, with scenario tests (NM-A18, D-NM23 point 3). |
| D-NM5 | Change the 2 s AI cadence (per-ability timing instead of the AI pass). | Decided (owner) | Owner 2026-11-29: "YES, change the 2 s AI cadence to per-ability timing". NM-A02 and NM-A07 supply the numbers; implement behind the no-universal-delay rule, no blind tick-rate bump. Implemented by NM-A15 (wave A4). |
| D-NM6 | Projectile travel delay between shot and damage (= D-NY16). | Decided (owner) | Owner 2026-11-29: "YES, add a delay between shot and damage". NM-C08 supplies client evidence for per-projectile travel time; no universal constant. Implemented by NM-A16 and A17 (wave A4). |
| D-NM7 | NPCs fire while walking to cover. | Decided (owner) | Owner 2026-11-29: ranged NPCs may fire while repositioning ONLY when facing the target; facing away means no shot (line-of-sight and facing gate). NM-B07 is unblocked on that rule; NM-B06 still measures. |
| D-NM8 | Titan Heart presentation needs a client patch (= D-NY18). | Decided (owner) | Owner 2026-11-29: APPROVED for build and distribution. The patch stays separate, versioned and reversible; new opcodes and wire crypto still need their own decision. Built by NM-K04. Widened by D-NM24 (owner 2026-11-29) to the whole Titan animation patch, built by NM-K02 and K03. |
| D-NM9 | Reconstruct the Horden from partial assets (= D-NY19). | Decided (owner) | Owner 2026-11-29: disable only after the dependency audit, NO reconstruction (never invent assets); keep templates and evidence. |
| D-NM10 | Client patch for creature CachedNodeNames (Twilla, Ancient Drone, bodies without one-shot nodes). | Decided (owner) | Owner 2026-11-29: APPROVED for build and distribution; separate, versioned, reversible. Built by NM-K05, K07 and K08 once their RE packets (NM-C01, C02, C03, C10) name the exact edits; NM-C14 and NM-D17 use them where no server route exists. |
| D-NM11 | Target-frame portrait pcall patch (client Lua). | Decided (owner) | Owner 2026-11-29: APPROVED for build and distribution; separate, versioned, reversible. NM-A08 writes the proposal; NM-K06 builds it. |
| D-NM12 | Disable the Horden spawns after the dependency audit. | Decided (handoff 9.20) | The handoff decides; NM-D14 records the rows for restoration (C7). |
| D-NM13 | Template 69 stays peaceful. | Decided (handoff 9.8) | Peaceful variants must stay peaceful; NM-D05 guards it. |
| D-NM14 | A test-only Ashrak variant (template 1397, spawn 14365) the tester can kill. | Decided (architect) | Template 211 keeps its original level; the variant only changes level for testing. Its spot comes from the aggro radii and the navmesh, the level is its only recorded exemption, and every later fix to 211 is mirrored onto 1397 with a parity test (NM-D11, D15; D-NM23 point 6). |
| D-NM15 | Combat-log name for nameless creatures (BattleWalker, ScavDog). | Decided (owner) | Owner 2026-11-29: find the original names via RE first; if none exists leave UNRESOLVED, invent nothing. NM-D19 stays RE-first. |
| D-NM16 | Keep the Beacon placeholder damage. | Decided (NR-34r Q2) | Already decided; no damage changes in this campaign. |
| D-NM17 | Id blocks per packet (C3). | Decided (architect) | Parallel seed packets must not collide. |
| D-NM18 | Release shape: one PR per wave from an integration branch. | Decided (architect) | Waves land whole; one wave review per PR. |
| D-NM19 | Approve the Debug Area layout (NM-F03) before spawns move. | Decided (owner) | Owner 2026-11-29: PRE-APPROVED, no review gate; move the spawns per the NM-F03 plan. Testers get the new coordinates in the checklist. |
| D-NM20 | PRU melee fallback ability 592 if 221 is not original. | Decided (owner) | Owner 2026-11-29: investigate first (NM-D03); no fallback ability is assigned without original evidence. |
| D-NM21 | Which server build and host the UAT ran on (= D-NY17). The raw header names commit 3f87b7e1; the host is unknown. | Decided (user) | User 2026-11-29: the PR #2100 UAT ran on the COLO server at build 3f87b7e1. Its telemetry is in colo SigNoz; never point the lab-server MCP at the colo. |
| D-NM22 | Release cadence across waves. | Decided (user) | User 2026-11-29: at EACH WAVE BOUNDARY open a PR (full-ci label) from that wave's integration branch and release after merge (/release via PowerShell, never Git Bash; the merge queue requires green CI). The next wave starts at once and does NOT wait for the PR or CI. Waves in flight together ship as ONE PR and ONE release. |
| D-NM23 | How the campaign answers Lomiada's PR #2101 review. (1) A client patch track K01..K10 builds the approved patches instead of only listing them. (2) D-NM5 and D-NM6 get implementation packets NM-A15..A17. (3) The aim gate gets an angle tolerance (NM-A10) and scenario tests (NM-A18). (4) Every template has exactly one audit owner, checked mechanically (NM-E09, E10). (5) The audits' non-ability defects get category fix packets NM-E11..E15, routed by NM-E07. (6) The Ashrak test spot is chosen from radii and the navmesh, its level is an explicit exemption, and 1397 stays at parity with 211 (NM-D11, D15). (7) Lab checkpoints NM-V01..V04 run between waves; NM-G03 stays the final run; every NM-G05 cut has a mandatory retest row. | Decided (architect) | Collaborator review, weighed against the evidence; every point holds and costs no owner approval except the two below. The owner decisions D-NM5..D-NM22 stand unchanged. |
| D-NM24 | Widen D-NM8 from the Titan Heart to the whole Titan animation patch: AnimTree, BodyStances, idle, movement, attacks, hit reactions, death and phases (NM-K02, K03). | Decided (owner) | Owner 2026-11-29 (AskUserQuestion): "YES", widen D-NM8 to the whole Titan animation patch: AnimTree, BodyStances, movement, attacks, hit reactions, death and phase presentation. NM-K02 and K03 leave BlockedDecision and wait only on their dependencies; the patches stay separate, versioned and reversible, and new opcodes and wire crypto still need their own decision. |
| D-NM25 | Approve the lab checkpoint plan NM-V01..V04: four lab runs between the waves, before the final NM-G03. | Decided (owner) | Owner 2026-11-29 (AskUserQuestion): "YES", the checkpoints NM-V01..V04 are approved. Each run still needs the user's yes at the time (D-NY11), asked by the orchestrator. NM-G03 keeps its V01..V04 dependency and wave E3 keeps NM-V03 and V04. |
| D-NM26 | Colo releases and client-update publishing across waves. (1) Colo releases happen between waves, as well as the repo release per D-NM22. (2) After watchtower, Daniel Jackson posts a plain-text Discord message for each release; a release is live when watchtower posts in the server coding channel, and the server-up card goes in server notifications. (3) Any client-update manifest a release needs is signed and published with it (NM-K10; only the owner signs, no agent reads the signing key). (4) A map or `.upk` patch is lab-loaded before it enters the signed manifest, and that lab-load needs the owner's lab yes. (5) The colo DEVELOPER_MODE step at release is pre-approved. | Decided (points 1-4 user, point 5 owner) | Points 1-4: user 2026-11-29, relayed in the amendment-fix brief. Point 5: owner 2026-11-29 (AskUserQuestion), PRE-APPROVED: the release flow does the colo DEVELOPER_MODE step at each wave boundary without asking. |
| D-NM27 | Ancient Drone 81 and the Titan have no sequence-list player or slot node, and NM-K01 only edits tagged properties of existing exports: extend K01 to create a node export (the patcher has `crates/upk/src/patcher/object_clone.rs`), or record a Known limitation for those one-shots. | Open (architect), widened by review 3 | Rule-11 review, Not fixed 1. Review 3 (2026-11-30) widened it: the Titan, Drone and Twilla edits also need string, struct, struct-array and object-array writes, new AnimTree node and socket exports wired into parents in packages without a `Level`, and a validation step. Wave K0 audits every edit (NM-K11) and builds the missing operations (NM-K12..K15). Ruled per operation, never wholesale, under the rule in [work-packets-r3a.md § D-NM27 ruling rule](work-packets-r3a.md#d-nm27-ruling-rule-architect): a Known limitation only on `no donor layout and no evidence` or a second failed lab-load; original clips are always kept. Not an owner decision: every operation stays inside D-NM10 and D-NM24. |
| D-NM28 | Run an extra focused lab probe (NM-V00) of the one-shot route on ScavDog 76 and Lenny 73 right after NM-C14a, before NM-C14 applies the route to the roster. | Decided (owner) | Review 3 § 5. The route is STRONGLY INFERRED only; an early failure saves a C14 rewrite and moves the bodies to NM-K05's Standby edits. It is a lab run outside the four D-NM25 checkpoints, Owner 2026-11-30: APPROVED. Each lab run still needs the user's yes at the time. |
| D-NM29 | Target-frame fixes outside D-NM11: a `.upk` portrait socket or framing edit (outside D-NM24's Titan animation scope) or a native client change, if NM-A19 names one. | Decided (owner) | Review 3 § 6. Owner 2026-11-30: YES. Target-frame fixes beyond D-NM11 ship as separate, versioned, reversible patches where they touch the client, each reported to the owner before shipping. D-NM11 covers the Lua pcall patch only. Raised now so NM-A20 cuts of that kind wait on the owner; Lua and server fixes go ahead without it. |
| D-NM30 | How the campaign answers Lomiada's review 3 (2026-11-30): accepted points become wave K0, V0, R1, E0b, NM-F07, NM-A20, contracts C14-C16, dispatch rule 12 and the packet amendments in [work-packets-r3b.md](work-packets-r3b.md). Two points are amended: the NM-C01 route is op #1444 of `KIS-superAbilityGeneral` with `animMode=1` and `oneShotAnim`, STRONGLY INFERRED (op 1412 does not search the tree); and NM-K06 is still built, as a logging guard that does not close NF-02. | Decided (architect) | Point-by-point weighing in [worknotes/lomiada-review-3.md](worknotes/lomiada-review-3.md). |
| D-NM31 | NPC-to-NPC separation: if NM-B10 finds no original pawn-pawn blocking, does the server space several NPCs around one player (RECONSTRUCTED, tunable per template), or do they keep stacking as a Known limitation? | Conditional, BlockedDecision (owner; Lomiada advises), raised at the NM-B12 gate | Review-3 follow-up § 7.8. Architect recommends the server-only, labelled separation; options and consequences in [owner-decisions.md § OD-3](owner-decisions.md#od-3-d-nm31-npc-to-npc-separation). Not raised only if B09/B10 find original blocking and original evidence for the separation mechanism itself exists. NM-B10: script default blocks (verified); runtime override UNRESOLVED; settled at the NM-B12 gate with NM-B09. |
| D-NM32 | Wave-R1 ruling: close NM-A13, re-spec NM-A11 and NM-K07, add wave R2 (NM-A23, NM-D22). | Decided (architect) | [worknotes/waveR1.md](worknotes/waveR1.md). NM-A13 closes client-side (NM-K06, NM-A20): A19 leaves no server fix. NM-A11 tests follow A21 § 4, not the UAT weapon (A21-3 UNRESOLVED). NM-K07's edit list follows NM-D22's verdict: O11b, a FUN_00dcf220 route, or OD-5. NM-A12 counts eleven rows; rows 2, 7b and the witness case wait on NM-A23. |

Lab use always needs the user's yes first (inherits D-NY11). Owner decisions D-NM28 and D-NM29 were answered 2026-11-30 (rows above); none is open now. Every open, conditional and answered decision, each with the question, the recommended answer and the consequence of each option, is in one list: [owner-decisions.md](owner-decisions.md) (OD-1..OD-9: D-NM27, the Ashrak armour tier, D-NM31, the NM-B04 radius source, K09 cuts, per-patch signatures, reconstruction proposals, reconstructed ability sets, lab use per run).

## Packets

Status values: Ready / BlockedDependency / BlockedDecision / Writing / Review / Reviewed-ship / Integrated / UATPending / Done. Reviewed-ship: the packet loop said `ship`; the commit is local on the packet branch and not yet merged into the wave branch (dispatch rule 4).

Specs changed by the amendment review (2026-11-29, dispatch rule 11): NM-A08, C01, C02, D06 (branches exist with no commit; the rule-11 review rated A08 ready and C01, C02 and D06 respec; those three were respecified the same day, and their briefs read the spec from `origin/main`, because the packet worktrees fast-forward to integration branches that hold the older text), NM-B04, C14, D11, E02..E06, E09, E10, E11..E15, F03, F04, F05, G03, K02, K04, K07, K08, K09, K10, V03 and V04. NM-A05, B06 and D05 ran on unchanged specs and closed their loops (Reviewed-ship).

Specs changed by review 3 (2026-11-30, D-NM30): NM-A11, A12, A13, A15..A18, B04, B09, C03, C06a, C14, D12a, D15, D19, E06, E07, F03, K02..K08, V01..V04, G01 and G07. Their amendments are written ([work-packets-r3b.md § Amendments to existing packets](work-packets-r3b.md#amendments-to-existing-packets)), so dispatch rule 11 is met; a brief for one of them cites the packet section and its amendment row, and the amendment wins. The 18 new packets are dispatchable once the amendment PR merges; dispatch rule 12 orders them.

Specs changed by the review-3 follow-up (2026-11-30): NM-B10, D21, F03, F04, F05, G01, G02, G03, G05, G07, K11..K15, V01..V04 and contract C15 ([work-packets-r3c.md § Amendments to existing packets](work-packets-r3c.md#amendments-to-existing-packets)); dispatch rule 11 is met for them. The 4 new packets (NM-B11, B12, B13, G08) are in the same file; every review-3 point has a disposition in [worknotes/lomiada-review-3.md](worknotes/lomiada-review-3.md).

First wave (2026-11-29): 17 packets have a closed packet loop (Reviewed-ship): NM-A01, A03, A04, A05, A06, B01, B03, B05, B06, B08, C05, C06, D03, D04, D05, F01 and F02. They are being merged into their wave integration worktrees (`int-a1`, `int-a2`, `int-b1`, `int-c1`, `int-d1`, `int-f1`); a row turns Integrated when `ops` reports its merge. The answers to D-NM24 and D-NM25 move NM-K02, K03 and V01..V04 from BlockedDecision to BlockedDependency: none is dispatchable until its waves merge.

Attribution: the NM-A04 commits 1bf76beda and 4c10bc727 (review fixes, passes 1 and 2) and the NM-B06 commits b8384ed6d (the packet commit) and 2078684b8 (pass-1 worknote) carry `Co-Authored-By: Claude Haiku 5.5`. Those sessions ran on Haiku, so the trailer is truthful attribution; the commits are not reworded.

| Packet | Title | Wave | Status | Depends | Findings |
|---|---|---|---|---|---|
| [NM-A01](work-packets-a1.md#nm-a01-combat-lifecycle-trace-rows) | Combat lifecycle trace rows | A1 | Reviewed-ship | none | NF-01 |
| [NM-A02](work-packets-a1.md#nm-a02-sync-and-cadence-per-attack-class-investigation) | Sync and cadence per attack class (investigation) | A1 | Ready | none | NF-01, NF-14 |
| [NM-A03](work-packets-a1.md#nm-a03-player-melee-repro-and-ranged-guard) | Player melee repro and ranged guard | A1 | Reviewed-ship | none | NF-04 |
| [NM-A04](work-packets-a1.md#nm-a04-target-frame-server-audit-across-the-roster) | Target-frame server audit across the roster | A1 | Reviewed-ship | none | NF-02 |
| [NM-A05](work-packets-a1.md#nm-a05-persistent-effect-lifecycle-audit-beacon-3510) | Persistent-effect lifecycle audit: Beacon 3510 | A1 | Reviewed-ship | none | NF-03 |
| [NM-A06](work-packets-a1.md#nm-a06-hit-sequences-that-send-nothing-write-a-row-carried-ny-53h) | Hit sequences that send nothing write a row (carried NY-53h) | A1 | Reviewed-ship | none | NF-08 |
| [NM-A07](work-packets-a2.md#nm-a07-client-combat-timing-and-the-original-ai-cadence-re) | Client combat timing and the original AI cadence (RE) | A2 | Ready | none | NF-01, NF-10, NF-11 |
| [NM-A08](work-packets-a2.md#nm-a08-target-frame-portrait-native-path-and-a-pcall-proposal-re) | Target-frame portrait native path and a pcall proposal (RE) | A2 | Ready | none | NF-02 |
| [NM-A09](work-packets-a2.md#nm-a09-beacon-beam-and-red-circle-effect-ownership-re) | Beacon beam and red-circle effect ownership (RE) | A2 | Ready | none | NF-03, NF-11 |
| [NM-A10](work-packets-a2.md#nm-a10-npc-launches-only-when-it-actually-faces-its-target-aim-gate) | NPC launches only when it actually faces its target (aim gate) | A3 | BlockedDependency | NM-A02, NM-A07, NM-B02 merged | NF-01, NF-05 |
| [NM-A11](work-packets-a2.md#nm-a11-player-melee-fix-reserved) | Player melee fix (reserved) | A3 | BlockedDependency | NM-A03, NM-A21 merged (r3b amendment, re-specced by the wave-R1 ruling) | NF-04 |
| [NM-A12](work-packets-a2.md#nm-a12-persistent-effect-cleanup-fix-reserved) | Persistent-effect cleanup fix (reserved) | A3 | BlockedDependency | NM-A05, NM-A09, NM-A22 merged (r3b amendment); rows 2, 7b and the witness case also NM-A23 (wave R2) | NF-03 |
| [NM-A13](work-packets-a2.md#nm-a13-target-frame-server-fix-reserved) | Target-frame server fix (reserved) | A3 | Done | closed at gate: client-side, NM-K06 and NM-A20 (wave-R1 ruling) | NF-02 |
| [NM-A14](work-packets-a2.md#nm-a14-shared-combat-pipeline-and-timing-doc) | Shared combat pipeline and timing doc | A3 | BlockedDependency | NM-A01, NM-A02, NM-A07 merged | NF-01 |
| [NM-A18](work-packets-a2.md#nm-a18-aim-gate-scenarios-orbiting-target-target-switch-repositioning-smooth-turn) | Aim gate scenarios: orbiting target, target switch, repositioning, smooth turn | A3 | BlockedDependency | NM-A10 merged into the A3 integration branch | NF-01, NF-05 |
| [NM-A15](work-packets-a3.md#nm-a15-per-ability-npc-cast-scheduling-d-nm5) | Per-ability NPC cast scheduling (D-NM5) | A4 | BlockedDependency | NM-A02, NM-A07, NM-A10 merged | NF-01, NF-14 |
| [NM-A16](work-packets-a3.md#nm-a16-projectile-travel-data-table-seed-rows-and-loader-d-nm6-part-1) | Projectile travel data: table, seed rows and loader (D-NM6, part 1) | A4 | BlockedDependency | NM-C08, NM-A07 merged | NF-01, NF-11 |
| [NM-A17](work-packets-a3.md#nm-a17-projectile-travel-runtime-damage-lands-on-impact-d-nm6-part-2) | Projectile travel runtime: damage lands on impact (D-NM6, part 2) | A4 | BlockedDependency | NM-A16 merged | NF-01, NF-11 |
| [NM-A21](work-packets-r3b.md#nm-a21-player-melee-the-full-client-and-server-path-re) | Player melee: the full client and server path (RE) | R1 | BlockedDependency | review-3 amendment merged | NF-04 |
| [NM-A19](work-packets-r3b.md#nm-a19-target-frame-each-silent-failure-path-per-body-re) | Target frame: each silent failure path, per body (RE) | R1 | BlockedDependency | review-3 amendment merged | NF-02 |
| [NM-A22](work-packets-r3b.md#nm-a22-beacon-red-circles-owner-and-end-event-separate-from-the-beam-re) | Beacon red circles: owner and end event, separate from the beam (RE) | R1 | BlockedDependency | review-3 amendment merged | NF-03, NF-11 |
| [NM-B10](work-packets-r3b.md#nm-b10-body-dimensions-per-combat-body-re) | Body dimensions per combat body (RE) | R1 | BlockedDependency | review-3 amendment merged | NF-06 |
| [NM-D20](work-packets-r3b.md#nm-d20-ashrak-weapon-abilities-hit-names-and-armour-tier-re) | Ashrak weapon, abilities, hit names and armour tier (RE) | R1 | BlockedDependency | review-3 amendment merged | NF-07, NF-12, NF-13, NF-20 |
| [NM-D21](work-packets-r3b.md#nm-d21-twilla-tree-upper-half-topplayback-facing-and-repeated-movement-rows-re) | Twilla Tree upper half: TopPlayback, facing and repeated movement rows (RE) | R1 | BlockedDependency | review-3 amendment merged | NF-19, NF-05, NF-09 |
| [NM-A23](work-packets-r3b.md#nm-a23-beacon-emitter-end-and-bsf_dead-handlers-engine-side-re) | Beacon emitter end and BSF_Dead handlers, engine side (RE) | R2 | BlockedDependency | wave R1 merged | NF-03, NF-11, NF-19 |
| [NM-D22](work-packets-r3b.md#nm-d22-twilla-top-tree-fun_00dcf220-callers-bone-names-and-the-anim-tick-call-re) | Twilla top tree: FUN_00dcf220 callers, bone names and the anim-tick call (RE) | R2 | BlockedDependency | NM-A23 merged into r2-integration | NF-19 |
| [NM-B01](work-packets-b.md#nm-b01-npc-turn-rate-core-and-tick-carried-ny-53d-a) | NPC turn rate: core and tick (carried NY-53d-a) | B1 | Reviewed-ship | none (D-NM2 removes the L3-R gate) | NF-05 |
| [NM-B03](work-packets-b.md#nm-b03-client-collision-radii-per-combat-body-re) | Client collision radii per combat body (RE) | B1 | Reviewed-ship | none | NF-06 |
| [NM-B05](work-packets-b.md#nm-b05-humanoid-and-creature-melee-spacing-investigation) | Humanoid and creature melee spacing (investigation) | B1 | Reviewed-ship | none | NF-06 |
| [NM-B06](work-packets-b.md#nm-b06-nid-distance-and-cover-selection-investigation) | NID distance and cover selection (investigation) | B1 | Reviewed-ship | none | NF-14 |
| [NM-B08](work-packets-b.md#nm-b08-disengage-reset-re-aggro-and-two-player-target-switch) | Disengage, reset, re-aggro and two-player target switch | B1 | Reviewed-ship | none | NF-21, NF-14, NF-15 |
| [NM-B02](work-packets-b.md#nm-b02-npc-turn-rate-route-the-facing-writes-carried-ny-53d-b) | NPC turn rate: route the facing writes (carried NY-53d-b) | B2 | BlockedDependency | NM-B01 merged | NF-05 |
| [NM-B04](work-packets-b.md#nm-b04-per-template-body-radius-in-melee-reach-and-chase-stop-ny-54l) | Per-template body radius in melee reach and chase stop (NY-54l) | B2 | BlockedDependency | NM-B09, NM-B05, NM-B10 merged (r3b amendment) | NF-06 |
| [NM-B09](work-packets-b.md#nm-b09-pawnappearanceproxy-collision-size-source-re) | PawnAppearanceProxy collision-size source (RE) | B2 | BlockedDependency | wave B1 merged (NM-B03 integrated; `b2-integration` cut) | NF-06 |
| [NM-B07](work-packets-b.md#nm-b07-nid-cover-and-distance-fix-reserved) | NID cover and distance fix (reserved) | B2 | BlockedDependency | NM-B06 merged; D-NM7 decided (fire while walking only when facing the target) | NF-14 |
| [NM-B11](work-packets-r3c.md#nm-b11-several-melee-npcs-converging-on-one-player-investigation) | Several melee NPCs converging on one player (investigation) | B2 | BlockedDependency | wave B1 merged (`b2-integration` cut) | NF-06 |
| [NM-B13](work-packets-r3c.md#nm-b13-ranged-hold-distance-per-family-stationary-and-flying-bodies-investigation) | Ranged hold distance per family, stationary and flying bodies (investigation) | B2 | BlockedDependency | wave B1 merged (`b2-integration` cut) | NF-06, NF-14 |
| [NM-B12](work-packets-r3c.md#nm-b12-spacing-fix-separation-hold-distance-and-body-height-reserved) | Spacing fix: separation, hold distance and body height (reserved) | B2 | BlockedDependency | NM-B04, B10, B11, B13 merged; a separation cut with no original evidence also D-NM31 | NF-06, NF-14 |
| [NM-C01](work-packets-c1.md#nm-c01-server-only-one-shot-route-for-bodies-without-cachednodenames-re) | Server-only one-shot route for bodies without CachedNodeNames (RE) | C1 | Ready (respecified 2026-11-29 after the rule-11 review) | none | NF-07, NF-08, NF-09 |
| [NM-C02](work-packets-c1.md#nm-c02-binding-registry-mechanical-bodies-and-the-id-block-check-re) | Binding registry: mechanical bodies, and the id-block check (RE) | C1 | Ready (respecified 2026-11-29 after the rule-11 review) | none | NF-07, NF-10, NF-11, NF-08 |
| [NM-C03](work-packets-c1.md#nm-c03-binding-registry-organic-creatures-re) | Binding registry: organic creatures (RE) | C1 | BlockedDependency | NM-C01 merged | NF-07, NF-08, NF-09 |
| [NM-C04](work-packets-c1.md#nm-c04-binding-registry-humanoids-by-weapon-class-re) | Binding registry: humanoids by weapon class (RE) | C1 | Ready | none | NF-07, NF-11, NF-13 |
| [NM-C05](work-packets-c1.md#nm-c05-hit-sequencenames-for-bodies-74-78-81-carried-ny-53l) | Hit SequenceNames for bodies 74, 78, 81 (carried NY-53l) | C1 | Reviewed-ship | none | NF-08 |
| [NM-C06](work-packets-c1.md#nm-c06-sing_target-playoneshot-2368-and-the-player-hit-slot-carried-ny-53m) | Sing_Target PlayOneShot 2368 and the player Hit slot (carried NY-53m) | C1 | Reviewed-ship | none | NF-08 |
| [NM-C06a](work-packets-c1.md#nm-c06a-hit-reaction-pipeline-rows-53-and-272-in-1-based-numbering) | Hit-reaction pipeline rows 53 and 272 in 1-based numbering | C1 | BlockedDependency | NM-C06 merged into the C1 integration branch | NF-08 |
| [NM-C07](work-packets-c2.md#nm-c07-address-map-rows-and-nx-32a-findings-index-carried-nx-32e) | Address-map rows and NX-32a findings index (carried NX-32e) | C2 | Ready | none | NF-08 |
| [NM-C08](work-packets-c2.md#nm-c08-jaffa-staff-projectile-pipeline-re) | Jaffa staff projectile pipeline (RE) | C2 | Ready | none | NF-11, NF-01 |
| [NM-C09](work-packets-c2.md#nm-c09-combat-sound-inventory-and-the-missing-asset-list-re) | Combat sound inventory and the missing-asset list (RE) | C2 | Ready | none | NF-10 |
| [NM-C10](work-packets-c2.md#nm-c10-death-presentation-for-bodies-74-75-81-against-71-and-73-re) | Death presentation for bodies 74, 75, 81 against 71 and 73 (RE) | C2 | Ready | none | NF-09 |
| [NM-C11](work-packets-c2.md#nm-c11-hit-reaction-coverage-per-event-set-server-test) | Hit-reaction coverage per event set (server test) | C2 | BlockedDependency | NM-A06 merged | NF-08 |
| [NM-C12](work-packets-c2.md#nm-c12-client-patch-requirements-register) | Client patch requirements register | C2 | BlockedDependency | NM-C01..C04, NM-A08, NM-A09, NM-C08..C10 merged; it feeds the K track | NF-02, NF-07, NF-17, NF-18, NF-19 |
| [NM-C06b](work-packets-c2.md#nm-c06b-player-body-abilities-hit-entry-re-optional) | Player body Abilities Hit entry (RE, optional) | C2 | BlockedDependency | wave C1 merged; optional, the orchestrator schedules it | NF-08 |
| [NM-C13](work-packets-c2.md#nm-c13-presentation-rows-for-bodies-that-already-have-cachednodenames) | Presentation rows for bodies that already have CachedNodeNames | C3 | BlockedDependency | NM-C02 merged | NF-07, NF-10, NF-11 |
| [NM-C14](work-packets-c2.md#nm-c14-presentation-rows-for-creatures-without-cachednodenames-gated) | Presentation rows for creatures without CachedNodeNames (gated) | C3 | BlockedDependency | NM-C01, NM-C03 merged; a server route from NM-C01, or wave K1a merged (NM-K05); NM-V00 graded (D-NM28 approved 2026-11-30; r3b amendment) | NF-07, NF-08, NF-09 |
| [NM-C14a](work-packets-r3a.md#nm-c14a-one-shot-route-rows-for-scavdog-and-lenny-probe) | One-shot route rows for ScavDog and Lenny (probe) | V0 | BlockedDependency | NM-C01 merged (wave C1); review-3 amendment merged | NF-07 |
| [NM-D01](work-packets-d1.md#nm-d01-goauld-ashrak-assassin-restoration-re) | Goa'uld Ashrak Assassin restoration (RE) | D1 | Ready | none | NF-07, NF-11, NF-12, NF-13, NF-20 |
| [NM-D02](work-packets-d1.md#nm-d02-combat-log-names-for-battlewalker-and-scavdog-investigation) | Combat-log names for BattleWalker and ScavDog (investigation) | D1 | Ready | none | NF-12 |
| [NM-D03](work-packets-d1.md#nm-d03-pru-melee-ability-221-or-the-592-fallback-investigation) | PRU melee: ability 221 or the 592 fallback (investigation) | D1 | Reviewed-ship | none | NF-07, NF-12 |
| [NM-D04](work-packets-d1.md#nm-d04-horden-dependency-audit) | Horden dependency audit | D1 | Reviewed-ship | none | NF-18 |
| [NM-D05](work-packets-d1.md#nm-d05-peaceful-npcs-stay-peaceful-guard-and-the-hostile-drone-pin) | Peaceful NPCs stay peaceful (guard), and the hostile drone pin | D1 | Reviewed-ship | none | NF-16, NF-21 |
| [NM-D06](work-packets-d1.md#nm-d06-straegis-titan-restoration-re) | Straegis Titan restoration (RE) | D1 | Ready (respecified 2026-11-29 after the rule-11 review) | none | NF-17, NF-07, NF-11, NF-14 |
| [NM-D05-F1](work-packets-d1.md#nm-d05-f1-hostile-drone-1396-name-its-cast-ability-and-sequence-follow-up) | Hostile drone 1396: name its cast ability and sequence (follow-up) | D1 | BlockedDependency | NM-D05 merged into the D1 integration branch | NF-16, NF-21 |
| [NM-D07](work-packets-d2.md#nm-d07-straegis-fighter-78-presentation-rows) | Straegis Fighter 78 presentation rows | D2 | BlockedDependency | NM-C02, NM-C05, NM-C09 merged | NF-07, NF-08, NF-10, NF-11 |
| [NM-D08](work-packets-d2.md#nm-d08-straegis-beacon-77-presentation-and-sound) | Straegis Beacon 77 presentation and sound | D2 | BlockedDependency | NM-A12, NM-C02, NM-C09 merged | NF-03, NF-07, NF-10, NF-11 |
| [NM-D09](work-packets-d2.md#nm-d09-armed-human-1395-shot-animation-aim-and-hit-reliability) | Armed human 1395: shot animation, aim and hit reliability | D2 | BlockedDependency | NM-A02, NM-A10, NM-C04, NM-C11 merged | NF-01, NF-07, NF-08, NF-10, NF-11 |
| [NM-D10](work-packets-d2.md#nm-d10-staff-jaffa-family-34-1380-1381-bolt-sound-and-hit) | Staff Jaffa family 34, 1380, 1381: bolt, sound and hit | D2 | BlockedDependency | NM-C04, NM-C08, NM-C09, NM-A16, NM-A17 merged | NF-01, NF-07, NF-10, NF-11 |
| [NM-D11](work-packets-d2.md#nm-d11-ashrak-test-only-variant-the-tester-can-kill) | Ashrak test-only variant the tester can kill (spot from radii and navmesh) | D2 | BlockedDependency | wave E0 merged (NM-E09, NM-E10) | NF-15, NF-14 |
| [NM-D12](work-packets-d2.md#nm-d12-twilla-tree-the-upper-half-after-death-and-its-rows) | Twilla Tree: the upper half after death, and its rows | D2 | Ready | none (the rows are NM-K07) | NF-19, NF-05, NF-09 |
| [NM-D13](work-packets-d3.md#nm-d13-titan-beam-through-the-generic-beam-source-carried-ny-54n) | Titan beam through the generic beam source (carried NY-54n) | D3 | BlockedDependency | NM-D06 merged | NF-17, NF-11 |
| [NM-D14](work-packets-d3.md#nm-d14-remove-the-horden-spawns-d-nm12) | Remove the Horden spawns (D-NM12) | D3 | BlockedDependency | NM-D04 merged and go | NF-18 |
| [NM-D15](work-packets-d3.md#nm-d15-ashrak-fixes-reserved) | Ashrak fixes (reserved) | D3 | BlockedDependency | NM-D01, NM-D20 merged (r3b amendment) | NF-07, NF-11, NF-12, NF-13, NF-20 |
| [NM-D16](work-packets-d3.md#nm-d16-lenny-family-adult-baby-and-pets) | Lenny family: adult, baby and pets | D3 | BlockedDependency | NM-C03 merged | NF-07, NF-10, NF-11 |
| [NM-D17](work-packets-d3.md#nm-d17-ancient-drone-81-gated) | Ancient Drone 81 (gated) | D3 | BlockedDependency | NM-C02, NM-C10 merged; NM-K08 merged if no server route | NF-07, NF-09, NF-10, NF-11 |
| [NM-D18](work-packets-d3.md#nm-d18-nid-guard-sound-timing-and-impact-reserved) | NID Guard sound timing and impact (reserved) | D3 | BlockedDependency | NM-C09, NM-C11 merged | NF-10, NF-11, NF-08 |
| [NM-D19](work-packets-d3.md#nm-d19-battlewalker-and-scavdog-log-names-gated) | BattleWalker and ScavDog log names (gated) | D3 | BlockedDependency | NM-D02 merged; D-NM15 decided: RE first, else UNRESOLVED | NF-12 |
| [NM-E09](work-packets-e3.md#nm-e09-roster-reconciliation-one-owner-per-template) | Roster reconciliation: one owner per template | E0 | Ready | none | NF-13, NF-14 |
| [NM-E10](work-packets-e3.md#nm-e10-roster-coverage-check-tool) | Roster coverage check tool | E0 | BlockedDependency | NM-E09 merged into the E0 integration branch | NF-13 |
| [NM-E16](work-packets-r3b.md#nm-e16-roster-source-reconciliation) | Roster source reconciliation | E0b | BlockedDependency | wave E0 merged; review-3 amendment merged | NF-13, NF-14 |
| [NM-E17](work-packets-r3b.md#nm-e17-passive-sub-dispositions-for-the-241-preserve-passive-rows) | Passive sub-dispositions for the 241 preserve-passive rows | E0b | BlockedDependency | NM-E16 merged into the E0b integration branch | NF-13, NF-16 |
| [NM-E18](work-packets-r3b.md#nm-e18-coverage-check-the-new-dispositions) | Coverage check: the new dispositions | E0b | BlockedDependency | NM-E17 merged into the E0b integration branch | NF-13 |
| [NM-E01](work-packets-e.md#nm-e01-inventory-revalidation-and-the-ability-evidence-registry) | Inventory revalidation and the ability evidence registry | E1 | BlockedDependency | NM-C02, NM-C03, NM-C04 merged | NF-13, NF-14 |
| [NM-E02](work-packets-e.md#nm-e02-humanoid-ranged-and-unarmed-audit-sets-1-3-366-and-the-set-390-humans) | Humanoid ranged and unarmed audit (sets 1, 3, 366 and the set-390 humans) | E1 | BlockedDependency | NM-E01 merged; wave E0 merged | NF-13, NF-14, NF-11 |
| [NM-E03](work-packets-e.md#nm-e03-jaffa-audit-staff-hand-to-hand-set-390) | Jaffa audit (staff, hand-to-hand, set 390) | E1 | BlockedDependency | NM-E01 merged; wave E0 merged | NF-13, NF-14, NF-07 |
| [NM-E04](work-packets-e.md#nm-e04-goauld-and-lords-audit-ribbon) | Goa'uld and lords audit (ribbon) | E1 | BlockedDependency | NM-E01 merged; wave E0 merged | NF-20, NF-13 |
| [NM-E05](work-packets-e.md#nm-e05-creatures-and-mechanicals-audit) | Creatures and mechanicals audit | E1 | BlockedDependency | NM-E01 merged; wave E0 merged | NF-07, NF-13, NF-16 |
| [NM-E06](work-packets-e.md#nm-e06-pets-children-dummies-and-peaceful-variants-audit) | Pets, children, dummies and peaceful variants audit | E1 | BlockedDependency | NM-E01 merged; wave E0 merged | NF-16, NF-13 |
| [NM-E07](work-packets-e.md#nm-e07-placeholder-revalidation-and-missing-assignment-proposals-carried-nc-15) | Placeholder revalidation and missing-assignment proposals (carried NC-15) | E2 | BlockedDependency | NM-E02..E06 merged; wave E0b merged (r3b amendment) | NF-13, NF-14 |
| [NM-E08](work-packets-e.md#nm-e08-apply-the-evidence-backed-roster-fixes-reserved) | Apply the evidence-backed roster fixes (reserved) | E2 | BlockedDependency | NM-E07 merged and its architect rows | NF-13, NF-14 |
| [NM-E11](work-packets-e3.md#nm-e11-roster-appearance-and-equipment-fixes) | Roster appearance and equipment fixes | E3 | BlockedDependency | NM-E07 merged; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate | NF-13 |
| [NM-E12](work-packets-e3.md#nm-e12-roster-animation-and-event-binding-fixes) | Roster animation and event-binding fixes | E3 | BlockedDependency | NM-E07, NM-C13 merged; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate | NF-07, NF-08, NF-09 |
| [NM-E13](work-packets-e3.md#nm-e13-roster-effect-and-sound-fixes) | Roster effect and sound fixes | E3 | BlockedDependency | NM-E07, NM-C09 merged; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate | NF-10, NF-11 |
| [NM-E14](work-packets-e3.md#nm-e14-roster-movement-and-targeting-fixes) | Roster movement and targeting fixes | E3 | BlockedDependency | NM-E07, NM-B04 merged; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate | NF-05, NF-06, NF-14 |
| [NM-E15](work-packets-e3.md#nm-e15-roster-combat-lifecycle-fixes) | Roster combat lifecycle fixes | E3 | BlockedDependency | NM-E07 merged; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate | NF-09, NF-15, NF-21 |
| [NM-F01](work-packets-f.md#nm-f01-debug-area-combat-spawn-registry) | Debug Area combat spawn registry | F1 | Reviewed-ship | none | NF-22 |
| [NM-F02](work-packets-f.md#nm-f02-terrain-navmesh-and-cover-survey-of-candidate-test-areas) | Terrain, navmesh and cover survey of candidate test areas | F1 | Reviewed-ship | none | NF-22, NF-14 |
| [NM-F07](work-packets-r3b.md#nm-f07-debug-area-chunk-objs-and-the-obstacle-pass) | Debug Area chunk OBJs and the obstacle pass | F1 | BlockedDependency | review-3 amendment merged | NF-22 |
| [NM-F03](work-packets-f.md#nm-f03-debug-area-layout-proposal-for-d-nm19) | Debug Area layout proposal (for D-NM19) | F1 | BlockedDependency | NM-F01, NM-F02, NM-F07 merged (r3b amendment) | NF-22 |
| [NM-F04](work-packets-f.md#nm-f04-move-the-debug-area-spawns-gated-on-d-nm19) | Move the Debug Area spawns (gated on D-NM19) | F2 | BlockedDependency | NM-F03 merged; D-NM19 pre-approved | NF-22 |
| [NM-F05](work-packets-f.md#nm-f05-aggro-overlap-and-on-navmesh-guard-for-debug-area-combat-spawns) | Aggro-overlap and on-navmesh guard for Debug Area combat spawns | F2 | BlockedDependency | NM-F04 merged | NF-22 |
| [NM-F06](work-packets-f.md#nm-f06-teleport-commands-and-the-manual-test-route) | Teleport commands and the manual test route | F2 | BlockedDependency | NM-F04 merged | NF-22 |
| [NM-G08](work-packets-r3c.md#nm-g08-regression-guards-player-death-and-release-several-attackers-seeded-cooldowns) | Regression guards: player death and Release, several attackers, seeded cooldowns | G0 | BlockedDependency | review-3 follow-up merged | NF-21 |
| [NM-G01](work-packets-g.md#nm-g01-test-coverage-matrix) | Test coverage matrix | G1 | BlockedDependency | waves A-E, K1a, K1b, K2 merged | all |
| [NM-G02](work-packets-g.md#nm-g02-tester-checklist-handoff-18) | Tester checklist (handoff 18) | G1 | BlockedDependency | waves A-F, K1a, K1b, K2 merged | all |
| [NM-G03](work-packets-g.md#nm-g03-lab-run-integrated-client-measurements-l3-and-carried-lab-rows) | Lab run: integrated client measurements (L3 and carried lab rows) | G2 | BlockedDependency | waves A-E, K1a, K1b, K2 merged; NM-V01..V04 run; the user's yes at run time | all |
| [NM-G04](work-packets-g.md#nm-g04-tester-retest-carried-ny-52) | Tester retest (carried NY-52) | G2 | BlockedDependency | NM-G02 merged; a colo deploy with the campaign | all |
| [NM-G05](work-packets-g.md#nm-g05-lab-and-retest-fix-packets-reserved) | Lab and retest fix packets (reserved) | G2 | BlockedDependency | findings from NM-V01..V04, NM-G03 or NM-G04; each cut names its retest row | per finding |
| [NM-G06](work-packets-g.md#nm-g06-campaign-review) | Campaign review | G3 | BlockedDependency | every code wave merged | all |
| [NM-G07](work-packets-g.md#nm-g07-close-out) | Close-out | G3 | BlockedDependency | NM-G06 `ship` or an accepted ruling | all |
| [NM-K11](work-packets-r3a.md#nm-k11-upk-patcher-capability-audit-re) | UPK patcher capability audit (RE) | K0 | BlockedDependency | review-3 amendment merged | NF-07, NF-17, NF-19 |
| [NM-K14](work-packets-r3a.md#nm-k14-upk_patch-verify-patch-validation-command) | `upk_patch verify`: patch validation command | K0 | BlockedDependency | review-3 amendment merged | NF-07, NF-17 |
| [NM-K12](work-packets-r3a.md#nm-k12-string-and-object-array-property-writes) | String and object-array property writes | K0 | BlockedDependency | review-3 amendment merged | NF-07, NF-17 |
| [NM-K15](work-packets-r3a.md#nm-k15-struct-and-struct-array-property-writes) | Struct and struct-array property writes | K0 | BlockedDependency | NM-K11, NM-K12 merged into the K0 integration branch | NF-07, NF-17 |
| [NM-K16](work-packets-r3a.md#nm-k16-depends-table-rewrite-for-packages-with-real-depends-lists) | Depends-table rewrite for packages with real depends lists | K0 | BlockedDependency | NM-K11 merged into the K0 integration branch | NF-07, NF-17, NF-19 |
| [NM-K13](work-packets-r3a.md#nm-k13-export-creation-and-subtree-clone-in-packages-without-a-level) | Export creation and subtree clone in packages without a Level | K0 | BlockedDependency | NM-K11, NM-K15, NM-K16 merged into the K0 integration branch | NF-07, NF-17, NF-19 |
| [NM-K17](work-packets-r3a.md#nm-k17-verify-check-7-the-depends-table) | `verify` check 7: the depends table (wave K0 ruling D1) | K0 | BlockedDependency | wave K0 review pass-1 fix commit (N1-N4) on the K0 integration branch | NF-07, NF-17, NF-19 |
| [NM-K01](work-packets-k1.md#nm-k01-upk-property-writer-and-upk_patch-set-properties) | upk property writer and `upk_patch set-properties` | K1a | Integrated (on main via #2105, 0c2a641ec) | none | NF-07, NF-17 |
| [NM-K06](work-packets-k1.md#nm-k06-target-frame-pcall-lua-patch-d-nm11) | Target-frame pcall Lua patch (D-NM11) | K1a | BlockedDependency | NM-A08 merged; NM-A13 closed (wave-R1 ruling); patch id assigned | NF-02 |
| [NM-K04](work-packets-k1.md#nm-k04-titan-heart-and-base-effects-patch-d-nm8) | Titan Heart and base effects patch (D-NM8) | K1b | BlockedDependency | waves K1a, K0 merged; NM-D06, NM-D13 merged; patch id assigned | NF-17 |
| [NM-K05](work-packets-k1.md#nm-k05-creature-cachednodenames-and-one-shot-activation-d-nm10) | Creature CachedNodeNames and one-shot activation (D-NM10) | K1a | BlockedDependency | NM-K01, NM-C01, NM-C03, NM-C12, NM-K14 merged; patch id assigned | NF-07, NF-08, NF-09 |
| [NM-K02](work-packets-k1.md#nm-k02-titan-animtree-bodystances-idle-movement-and-attack-playback-d-nm24) | Titan AnimTree, BodyStances, idle, movement and attack playback (D-NM24) | K1b | BlockedDependency | waves K1a, K0 merged; NM-D06, NM-C12 merged; patch id assigned (D-NM24 approved) | NF-17, NF-07 |
| [NM-K03](work-packets-k1.md#nm-k03-titan-hit-reactions-death-and-phase-presentation-d-nm24) | Titan hit reactions, death and phase presentation (D-NM24) | K1b | BlockedDependency | NM-K02, NM-D06 merged; wave K0 merged (D-NM24 approved) | NF-17, NF-08, NF-09 |
| [NM-K07](work-packets-k2.md#nm-k07-twilla-tree-topplayback-and-multipart-lifecycle-d-nm10) | Twilla Tree TopPlayback and multipart lifecycle (D-NM10) | K2 | BlockedDependency | waves K1a, K0 merged; NM-D12, NM-D21, NM-D22, NM-C03 merged; patch id assigned | NF-19 |
| [NM-K08](work-packets-k2.md#nm-k08-ancient-drone-81-animation-activation-d-nm10) | Ancient Drone 81 animation activation (D-NM10) | K2 | BlockedDependency | waves K1a, K0 merged; NM-C02, NM-C10 merged; patch id assigned | NF-07, NF-09 |
| [NM-K09](work-packets-k2.md#nm-k09-later-client-defects-reserved-cut-per-patch) | Later client defects (reserved, cut per patch) | K3 | BlockedDependency | a new NM-C12 row, a client finding from NM-V01..V04 or NM-G03, or a `client only` roster defect | per finding |
| [NM-K10](work-packets-k2.md#nm-k10-publish-a-campaign-patch-owner-signs-per-patch) | Publish a campaign patch (owner signs; per patch) | K3 | BlockedDecision | the patch merged and its lab-load (NM-V03, V04 or G03) passed; D-NM26 | per patch |
| [NM-A20](work-packets-r3b.md#nm-a20-target-frame-cause-fixes-reserved-cut-per-cause) | Target-frame cause fixes (reserved, cut per cause) | K3 | BlockedDependency | NM-A19 merged; a cut outside D-NM11 ships under D-NM29 (YES 2026-11-30) as a separate, versioned, reversible patch, reported to the owner before shipping | NF-02 |
| [NM-V00](work-packets-r3a.md#nm-v00-focused-lab-probe-the-one-shot-route-on-scavdog-and-lenny) | Focused lab probe: the one-shot route on ScavDog and Lenny | V0 | BlockedDependency | D-NM28 approved 2026-11-30; NM-C14a merged into the V0 integration branch; the user's yes at run time | NF-07, NF-08 |
| [NM-V01](work-packets-v.md#nm-v01-lab-checkpoint-cast-scheduling-aim-projectile-timing-and-player-melee) | Lab checkpoint: cast scheduling, aim, projectile timing and player melee | V1 | BlockedDependency | waves A3, A4 merged; the user's yes at run time (D-NM25 approved) | NF-01, NF-04, NF-11, NF-14 |
| [NM-V02](work-packets-v.md#nm-v02-lab-checkpoint-turning-spacing-cover-and-disengage) | Lab checkpoint: turning, spacing, cover and disengage | V2 | BlockedDependency | waves B2, A3 merged; the user's yes at run time (D-NM25 approved) | NF-05, NF-06, NF-14, NF-21 |
| [NM-V03](work-packets-v.md#nm-v03-lab-checkpoint-client-patches-and-presentation-rows) | Lab checkpoint: client patches and presentation rows | V3 | BlockedDependency | waves K1a, C3 merged; the user's yes at run time (D-NM25 approved) | NF-02, NF-07, NF-08, NF-17 |
| [NM-V04](work-packets-v.md#nm-v04-lab-checkpoint-individual-npc-corrections-before-the-roster-rollout) | Lab checkpoint: individual NPC corrections before the roster rollout | V4 | BlockedDependency | waves D2, D3, K1b, K2 merged; NM-V03 done; the user's yes at run time (D-NM25 approved) | NF-15, NF-17, NF-19, NF-20 |

## Waves

Each wave ships as one PR from its integration branch (D-NM18); details in [work-packets.md § Waves and shipping](work-packets.md#waves-and-shipping). The first-wave integration worktrees `ops` cut are named `int-a1`, `int-a2`, `int-b1`, `int-c1`, `int-d1` and `int-f1` (the branch names below are unchanged); later waves may keep the `nm-<wave>-int` names below.

| Wave | Packets | Scope | Starts after | Integration branch (worktree) | Merge order into it |
|---|---|---|---|---|---|
| A1 | 6 | P0 investigations and shared trace | campaign docs PR merged | `npc-combat-master/a1-integration` (`nm-a1-int`) | NM-A06, then NM-A01..A05 |
| A2 | 3 | P0 client RE (docs only) | campaign docs PR merged | `npc-combat-master/a2-integration` (`nm-a2-int`) | NM-A07..A09 |
| A3 | 5 | P0 fixes, aim-gate scenarios and the pipeline doc | A1, A2, B2 and R1 merged (R1 feeds A11 and A12; A12 rows 2, 7b and the witness case also wait on R2); G0 merged; each reserved fix spec written at gate | `npc-combat-master/a3-integration` (`nm-a3-int`) | NM-A10, A11, A12, A14, then A18 |
| R1 | 6 | Review-3 investigations: player melee path, target-frame causes, Beacon circles, body dimensions, Ashrak weapon, Twilla upper half (docs only) | review-3 amendment merged | `npc-combat-master/r1-integration` (`nm-r1-int`) | NM-A21, A19, A22, B10, D20, D21 |
| R2 | 2 | Wave-R1 follow-ups: Beacon emitter end and BSF_Dead handlers, Twilla top-tree callers and bone names (docs only; Ghidra, one at a time) | R1 merged | `npc-combat-master/r2-integration` (`nm-r2-int`) | NM-A23, then D22 |
| A4 | 3 | Per-ability cast scheduling and projectile travel (D-NM5, D-NM6) | A3 merged; NM-C08 merged (A16) | `npc-combat-master/a4-integration` (`nm-a4-int`) | NM-A15, A16, A17 |
| B1 | 5 | Turn-rate core, collision RE, movement investigations | campaign docs PR merged | `npc-combat-master/b1-integration` (`nm-b1-int`) | NM-B01, B03, B05, B06, B08 |
| B2 | 7 | Turn-rate callers, appearance-proxy size RE, body radius, NID cover fix, convergence and hold-distance investigations, spacing fix | B1 and G0 merged (B04 also NM-B10, wave R1; B12 also B04, B10, B11, B13 and its gate) | `npc-combat-master/b2-integration` (`nm-b2-int`) | NM-B02, B09, B11, B13, B04, B07, then B12 |
| C1 | 7 | One-shot route and binding registry (docs only) | campaign docs PR merged | `npc-combat-master/c1-integration` (`nm-c1-int`) | NM-C01..C06, then C06a |
| C2 | 7 | Projectile, sound, death RE; hit coverage; patch register; player Abilities RE (optional) | C1 merged (C12, C06b); A1 merged (C11) | `npc-combat-master/c2-integration` (`nm-c2-int`) | NM-C07..C12, then C06b if scheduled |
| V0 | 2 | Early one-shot route rows and lab probe (D-NM28) | C1 merged (NM-C01); review-3 amendment merged; V00 also lab yes (D-NM28 approved 2026-11-30) | `npc-combat-master/v0-integration` (`nm-v0-int`) | NM-C14a, then V00 |
| C3 | 2 | Presentation rows | C1 merged; C14 also a C01 route or wave K1a merged, and V0 graded | `npc-combat-master/c3-integration` (`nm-c3-int`) | NM-C13, then C14 |
| D1 | 7 | Per-NPC investigations, and the NM-D05 follow-up | campaign docs PR merged (D05-F1: NM-D05 merged into it) | `npc-combat-master/d1-integration` (`nm-d1-int`) | NM-D01..D06, then D05-F1 |
| D2 | 6 | Per-NPC fixes, severe first | C2 and C3 merged; A3 merged (D08, D09); A4 merged (D10); E0 merged (D11) | `npc-combat-master/d2-integration` (`nm-d2-int`) | NM-D07..D12 |
| D3 | 7 | Per-NPC fixes, gated | D1 and D2 merged (D15 also NM-D20, wave R1) | `npc-combat-master/d3-integration` (`nm-d3-int`) | NM-D13..D19 |
| E0 | 2 | Roster owner register and its coverage check | campaign docs PR merged | `npc-combat-master/e0-integration` (`nm-e0-int`) | NM-E09, then E10 |
| E0b | 3 | Roster source reconciliation, passive sub-dispositions, coverage check | E0 merged; review-3 amendment merged | `npc-combat-master/e0b-integration` (`nm-e0b-int`) | NM-E16, E17, E18 |
| E1 | 6 | Roster audit (docs only) | C1 and E0 merged | `npc-combat-master/e1-integration` (`nm-e1-int`) | NM-E01, then E02..E06 |
| E2 | 2 | Placeholder proposals, defect routing and ability fixes | E1 and E0b merged | `npc-combat-master/e2-integration` (`nm-e2-int`) | NM-E07, then E08 |
| E3 | 5 | Roster fixes per category, applied per family | E2, C3 and D2 merged; NM-V03 and NM-V04 done or recorded `Test blocked`; each spec written at gate | `npc-combat-master/e3-integration` (`nm-e3-int`) | NM-E11..E15 |
| F1 | 4 | Debug Area registry, survey, chunk-OBJ obstacle pass, layout proposal | campaign docs PR merged (F07: review-3 amendment merged) | `npc-combat-master/f1-integration` (`nm-f1-int`) | NM-F01, F02, F07, F03 |
| F2 | 3 | Debug Area moves, guard, test route | F1 merged and D-NM19 | `npc-combat-master/f2-integration` (`nm-f2-int`) | NM-F04..F06 |
| K0 | 6 | UPK patcher capability audit, `verify`, string, struct and object-array writes, depends-table rewrite, export creation (D-NM27) | review-3 amendment merged | `npc-combat-master/k0-integration` (`nm-k0-int`) | NM-K11, K14, K12, K15, K16, K13 |
| K1a | 3 | `.upk` property writer; target-frame and creature patches (D-NM10, D-NM11) | campaign docs PR merged (K01); K06 and K05 as their dependencies merge | `npc-combat-master/k1a-integration` (`nm-k1a-int`) | NM-K01, K06, K05 |
| K1b | 3 | Titan patches (D-NM8, D-NM24) | K1a, K0 and D3 merged (K04 needs NM-D13); K02, K03 approved by D-NM24 | `npc-combat-master/k1b-integration` (`nm-k1b-int`) | NM-K04, K02, K03 |
| K2 | 2 | Twilla and Ancient Drone patches | K1a and K0 merged; NM-D12, NM-D21 and NM-D22 merged (K07) | `npc-combat-master/k2-integration` (`nm-k2-int`) | NM-K07, K08 |
| K3 | 3 (rolling) | Later client defects, target-frame cause fixes and publishing | each K09 cut when its finding is approved; each A20 cut after NM-A19 (a cut outside D-NM11 ships under D-NM29, YES 2026-11-30); K10 per patch, after its lab-load (NM-V03, V04 or G03) | none of its own: a K09 or A20 cut merges into the integration branch of the wave in flight, named at gate; K10 has no branch | each K09 or A20 cut; K10 per patch |
| V1 | 1 | Lab checkpoint: scheduling, aim, projectile timing, melee (D-NM25) | A3 and A4 merged; lab yes | `npc-combat-master/v1-integration` (`nm-v1-int`) | NM-V01 |
| V2 | 1 | Lab checkpoint: turning, spacing, cover, disengage (D-NM25) | B2 and A3 merged; lab yes | `npc-combat-master/v2-integration` (`nm-v2-int`) | NM-V02 |
| V3 | 1 | Lab checkpoint: client patches and presentation rows (D-NM25) | K1a and C3 merged; lab yes | `npc-combat-master/v3-integration` (`nm-v3-int`) | NM-V03 |
| V4 | 1 | Lab checkpoint: per-NPC corrections before the roster rollout (D-NM25) | D2, D3, K1b and K2 merged; NM-V03 done; lab yes | `npc-combat-master/v4-integration` (`nm-v4-int`) | NM-V04 |
| G0 | 1 | § 15 regression guards: player death and Release, several attackers, seeded cooldowns | review-3 follow-up merged; A3 and B2 wait for it | `npc-combat-master/g0-integration` (`nm-g0-int`) | NM-G08 |
| G1 | 2 | Coverage matrix and tester checklist | waves A-F, G0, K1a, K1b and K2 merged | `npc-combat-master/g1-integration` (`nm-g1-int`) | NM-G01, G02 |
| G2 | 3 | Final lab run, tester retest, fix packets | G1, E3, K1b and K2 merged; V1-V4 run (D-NM25 approved); lab yes; colo deploy | `npc-combat-master/g2-integration` (`nm-g2-int`) | NM-G03, G04, then G05 |
| G3 | 2 | Campaign review and close-out | G2 done | `npc-combat-master/g3-integration` (`nm-g3-int`) | NM-G06, then G07 |
