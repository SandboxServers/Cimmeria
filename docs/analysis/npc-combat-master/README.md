# NPC combat master campaign

> Ledger. Packets: [work-packets.md](work-packets.md); review-3 amendment (2026-11-30): [work-packets-r3a.md](work-packets-r3a.md), [work-packets-r3b.md](work-packets-r3b.md), [work-packets-r3c.md](work-packets-r3c.md) (follow-up), real-copy gate (D-NM33): [work-packets-k18.md](work-packets-k18.md), weighed in [worknotes/lomiada-review-3.md](worknotes/lomiada-review-3.md) and [worknotes/lomiada-review-3-subpoints.md](worknotes/lomiada-review-3-subpoints.md). Gate specs (2026-12-01): [work-packets-gate1.md](work-packets-gate1.md) (A11, A12a, A12b, C13a, C13b, D09a, D09b), [work-packets-gate2.md](work-packets-gate2.md) (E1, E19, D07, D08, D10, D17), [work-packets-a12b.md](work-packets-a12b.md) (wave A12b, OD-10). Lomiada's three scope points (r3d, 2026-12-01): [work-packets-r3d.md](work-packets-r3d.md) (NM-E20, wave A6, amendments), [work-packets-c4.md](work-packets-c4.md) (wave C4), [worknotes/known-limitation-audit.md](worknotes/known-limitation-audit.md) (33 claims). Re-slices (2026-12-01): [work-packets-e2.md](work-packets-e2.md) (NM-E07a..f, contract C13a; scripts [work-packets-e2-scripts.md](work-packets-e2-scripts.md)), [work-packets-b2c.md](work-packets-b2c.md) (NM-B07a, B07b), [worknotes/NM-A12b.md](worknotes/NM-A12b.md) (A12b ruling 1: NM-A12b-1a, A12b-1b). Owner decisions, one list: [owner-decisions.md](owner-decisions.md). Resume card: [RESUME.md](RESUME.md). Prior items: [prior-items-reconciliation.md](prior-items-reconciliation.md). Roster: [completion-matrix.md](completion-matrix.md). UAT evidence: [evidence/uat-row-reconciliation.md](evidence/uat-row-reconciliation.md). Lessons and follow-ups: [worknotes/lessons-2026-12-01.md](worknotes/lessons-2026-12-01.md). Addendum 4 (2026-12-01): [addendum-4-disposition.md](addendum-4-disposition.md); packets [work-packets-ad4a.md](work-packets-ad4a.md), [-ad4b](work-packets-ad4b.md), [-ad4c](work-packets-ad4c.md). Final combat master directive (2026-12-01): [directive-final-disposition.md](directive-final-disposition.md); packets [work-packets-final.md](work-packets-final.md).

## End-to-end position (2026-12-01, main a659e5295)

Every status below comes from git and gh at origin/main a659e5295 (#2130) and the local packet and integration branches, not from the briefs. Where git cannot settle a point, it says **unverified**.

**r3d update (2026-12-01, main 77856b5d4).** Since a659e5295, #2133 (ledger refresh), #2132 (wave C3: NM-C13a, C13b) and #2131 (wave E1c: NM-E19) merged; the counts, remaining PRs and rows below include them and the nine r3d packets. No other status was re-derived.

**Re-slice and status update (2026-12-01, same base).** NM-E07 is re-sliced into NM-E07a..f (wave E2, one PR with NM-E20) and NM-E08 moves to wave E2b; NM-B07 is split into NM-B07a and B07b (wave B2c); the A12b ruling-1 rows (NM-A12b-1a, A12b-1b) are added. Packet statuses in this update come from the local branch heads: NM-E07a..f and NM-E20 are integrated into `e2-integration` (wave review 3 `ship`, head 32785ec50); the E2 PR is not merged yet; D07 is coded (513d91f00, in review); A12b-2 is coded (68198a3eb, patch 019, in review); `a12b-integration` (4f2e69db7) holds A12b-1, 1a, 1b and 3; `a4-integration` is at fb6181b03 (wave review pass 1 fixes; pass 2 running); B07a is in coding in `nm-b07` (branch `b07-npc-b07`, no commit yet). `b2c-integration` is not in any local or origin ref yet: **unverified**.

**Tested live: nothing.** Every merged packet is tested offline only: unit tests, live-DB tests against a local test database, RE documents, and the NM-K18 real-copy patcher runs on copies of stock packages. No campaign change has been graded in the lab or by a tester, no campaign client patch has been loaded by a client (U22 never tested), and whether any merged wave is deployed on the colo is unverified from git (merged is not deployed). Every result is TEST ONLY / NOT TESTED LIVE until NM-V00..V04, G03 or G04 grade it.

**Final directive update (2026-12-01, origin/main after #2144).** Merged since 77856b5d4: #2134, #2135 (wave A4), #2136 (NM-K06), #2137 (wave E2), #2138 (NM-B07a, B07b), #2139 (addendum 4), #2140 (NM-D32), #2141 (NM-T05, D29), #2142 (NM-A29), #2143 (wave H0), #2144 (NM-A28). Wave H0 (#2143) and NM-A28 (#2144) have merged; nothing is open. The packet rows, the counts and the Remaining PRs table below are re-derived from the packet table. The directive adds 13 packets (waves J0..J2) and D-NM42..D-NM45. **Reporting rule (D-NM42):** every status report and checkpoint leads with the per-NPC C17 matrix (NM-M02, `registry/npc-completion.md`); until M02 merges it says so and gives no completion figure. Packet completion is ledger work, not gameplay completion: a Done packet leaves its NPC open until stages 7-10 are met, and a negative UAT result reopens it.

**Ledger update (2026-12-02, origin/main 8a54f87a1).** Merged since #2144: #2178 (NM-A30 batch 1), #2185 (NM-C15b), #2186 (NM-M03), #2187 (NM-A25, option b, D-NM47), #2188 (NM-D35, D-NM48), #2189 (wave B2b: NM-B11, B13), #2190 (wave D2: NM-D07, D09a, D09b, D10, D11), #2191 (NM-D34 Titan 79 dossier), #2192 (wave TF1: NM-D34-79a, 79b, 79c, 79e-1, 79f), #2193 (NM-D34b Fighter 78 dossier), #2194 (NM-D34-79d), #2195 (wave D3: NM-D13 and NM-D14), #2196 (NM-D34-79e-2), #2197 (completion-check fix for template 1397). **Tested versus not.** The code and seed PRs passed CI (unit, seed and live-DB tests), and the dossiers and RE notes are document reads. **Nothing in these was tried in the game or the lab.** Owed: the beam presentation lab rows for NM-D13 (the Titan ranged beam reaching the player; sound and the DRAttack carrier 3031, which no longer plays on Ranged Attack for template 79, stay open); lab rows L1-L9 for NM-D34-79e-2 (damaged-phase effects: start at 50%, swap, end on reset, death, despawn, AoI leave and return); every lab row needs the user's yes. Open and not blocking: the two D-NM12 questions in [owner-decisions.md](owner-decisions.md#d-nm12-open-questions-non-blocking).

**A6 ledger sweep (2026-12-01, origin/main after #2183).** Merged, not tried in the game or the lab: wave J0 (Q01 #2147, H01 #2148, H04a #2149, H04b #2150, H02 #2151, Q02 #2152), J1 (H06a #2153, H05 #2154, H06b #2155, H03 #2156, H01b, H01c, H01d #2158), T08 #2157 and wave H1..H4 and C4 packets (A24 #2159 .. A27 #2181, H03b #2182, A31 #2183) as marked in the packet table. NM-A31 is new (wave A6, D-NM46). No per-NPC C17 row is verified by these merges.

### Counts by status (230 packets)

| Status | Count | Packets |
|---|---|---|
| Done (merged, or closed with no change) | 181 | see the packet table (Status Done) |
| Shipped-unmerged (loop said `ship`; on a packet or integration branch, not on main) | 5 | NM-C14a, NM-A12b-1 (run record), NM-A12b-1a, NM-A12b-1b, NM-A12b-3 |
| In flight (coding, review or fix) | 1 | NM-A12b-2 (review) |
| Ready | 0 | none |
| BlockedDecision | 10 | NM-A12b-4, NM-B04, NM-B12, NM-V00, NM-D15, NM-E08, NM-K07, NM-K10, NM-V01, NM-V07 |
| BlockedEvidence | 1 | NM-D19 (no original name found; stays UNRESOLVED under D-NM15) |
| BlockedDependency | 36 | NM-A12b-5, NM-C14, NM-D08, NM-D17, NM-D18, NM-E11, NM-E12, NM-E13, NM-E14, NM-E15, NM-G01, NM-G02, NM-G03, NM-G04, NM-G05, NM-G06, NM-G07, NM-K05, NM-K04, NM-K02, NM-K03, NM-K08, NM-V02, NM-V03, NM-V04, NM-T06, NM-T07, NM-S03, NM-D25, NM-D27, NM-D28, NM-O02, NM-O03, NM-O05, NM-V05, NM-V06 |
| Rolling (cut per finding) | 4 | NM-K09, NM-A20, NM-A30, NM-D34 |
| Optional | 1 | NM-C06b |

239 = the packet table's NM- rows (245) less the five split parents (A12, B07, C13, D09, E03) and the superseded E07. The 2026-12-02 update added nine rows (NM-D35, NM-D34-79a, 79b, 79c, 79e-1, 79f, 79d, 79e-2, NM-D34b-F1..F4), all Done; nothing in them was tried in the game or the lab.

### Remaining PRs, in merge order

| # | PR | Contents | Branch (head) | What is left before it opens |
|---|---|---|---|---|
| 1 | V0 | NM-C14a | `npc-combat-master/v0-integration` (16fab1d9c) | nothing: review 3 `ship`; open it |
| 2 | A4 | NM-A15, A16, A17 (D-NM5, D-NM6) | `npc-combat-master/a4-integration` (fb6181b03: wave review pass 1 fixes) | merged #2135 |
| 3 | B2b | NM-B11, B13 | `b2b-integration` (ec154176b) | merged #2189 (B11 and B13 in one PR) |
| 4 | D2 | NM-D11, D09a, D07, D10 (D09b closes with no rows when D09a merges) | `d2-integration` | merged #2190 (D11, D09a, D07, D10 in one PR; D09b closed with no rows) |
| 5 | A12b | NM-A12b-1, A12b-1a, A12b-3, A12b-1b, A12b-2, A12b-5 | `npc-combat-master/a12b-integration` (4f2e69db7: A12b-1, 1a, 1b and 3 merged) | A12b-2 review (68198a3eb, patch 019), merge it, the wave review, then the A12b-4 lab-load (BD-3) and A12b-5; NM-D08 follows in the next D branch open |
| 6 | A6 (r3d) | NM-A26a, A26b, A24, A27, A31, then A25 if its gate opens | merged one PR per packet (#2172, #2175, #2159, #2181, #2183) | merged (A25 Ready, gate open per #2159) |
| 7 | C4 (r3d) | NM-C15a, then C09b and C13c (docs only) | one PR per packet | merged (C15a #2170, C09b #2179, C13c #2180) |
| 8 | E2 | NM-E07a..f, E20 (docs only) | `npc-combat-master/e2-integration` (head 32785ec50; work-packets-e2*.md is on it) | merged #2137; then ask OD-8a, b, c |
| 9 | H0 | NM-P01, T01, T02, T03a, T03b, T04 | `npc-combat-master/h0-integration` | merged (#2143) |
| 10 | A28 | NM-A28 | its own PR | merged (#2144) |

C3 (#2132) and E1c (#2131) merged on 2026-12-01. NM-E20 rides the E2 PR with NM-E07a..f; NM-E08 is wave E2b, its own PR after the E2 PR merges and OD-8a..c are answered.

Then, as dependencies and decisions clear: K1a (NM-K05; NM-K06 merged in #2136), D3 (D13, D14, D18, D15, D17, D19), K1b (K04, K02, K03), K2 (K07, K08), B2c (B04, B12; B07a and B07b merged in #2138), E2b (E08), the V checkpoints, E3, and G1..G3.

### Critical path

The campaign ends at NM-G07, which needs NM-G03 (final lab run) and G04 (tester retest), which need waves A-E, K1a, K1b and K2 merged and V01..V04 run. Three chains meet there:

1. **Patch chain (longest).** V0 PR -> NM-V00 (lab yes) -> NM-K05 and C14 -> K1a and C3 complete -> NM-V03. In parallel D2 -> D3 (NM-D13) -> K1b (K04, K02, K03) and K2 (K07 needs OD-5 if its edit list leaves the Twilla package; K08) -> NM-V04.
2. **Roster chain.** NM-E07a..e -> E07f -> E2 PR -> OD-8a..c -> NM-E08 (E2b); E3 (E11..E15) after E2, V03 and V04 -> G1.
3. **Movement chain.** OD-4 -> NM-B04 -> (B11, B13 merged; OD-3) -> NM-B12 -> NM-V02.

Every lab step needs the user's yes at run time; every client patch also needs its own lab-load before the owner signs it (NM-K10, D-NM26).

### Owner decisions, ranked by packets unblocked

| Rank | Decision | Asked of | Unblocks | When it is reached |
|---|---|---|---|---|
| 1 | OD-8 reconstructed ability sets | owner | NM-E08 (E2b) -> E11..E15 -> G01..G07 (13 packets) | NM-E07f wrote the OD-8 batch table ([registry/assignment-proposals.md](registry/assignment-proposals.md)); asked as OD-8a, b, c after the E2 PR merges and the proposed sets are named |
| 2 | Answered: BD-1 yes, BD-2 K = 3 ([worknotes/NM-A12b.md](worknotes/NM-A12b.md)); BD-5 settled at dispatch as patch id 019 | owner (BD-1, BD-2), user (BD-5) | NM-A12b-2 (now in review) -> A12b-4, A12b-5, D08 (4) | done; A12b-4 now waits on BD-3 (lab-load) |
| 3 | OD-4 large-body radius source | owner | NM-B04 -> B12, E14, V02 (4) | now: B04's dependencies (B05, B09, B10) are merged |
| 4 | Lab yes for NM-V00 (D-NM28 approved) | user | NM-V00 -> C14, K05 (3), then V03 | after the V0 PR merges |
| 5 | OD-3 (D-NM31) NPC-to-NPC separation | owner | NM-B12 -> V02 (2) | at the B12 gate (B04, B11, B13 merged) |
| 6 | BD-3 lab yes for the A12b-4 lab-load | user | NM-A12b-4 -> A12b-5 (2) | after A12b-2 |
| 7 | OD-5 K09 cuts and K07 scope | owner | NM-K07 if its edit list leaves `MOB_TwillaTree.upk`; each `.upk` K09 cut | at the K07 gate |
| 8 | OD-6 per-patch signature (BD-4 for A12b) | owner | each NM-K10 publish | after each patch's lab-load |
| 9 | OD-2 Ashrak armour tier | owner | NM-D15 (1) | at the D15 gate (wave D3) |
| 10 | OD-7 reconstruction proposals | owner | NM-G07's limitation list | raised by NM-G07 |
| 11 | BD-L1 source of the 312-template inventory (partly answered: the owner is asking Lomiada) | owner, Lomiada | NM-E20's diff, if found | now; NM-E20 searched: not found (see [worknotes/NM-E20-312-source.md](worknotes/NM-E20-312-source.md)) |
| 12 | BD-L3 `abil_strae` school (U5), BD-L5 server remap of `<Unknown Ability>` ids, BD-L7 pet event-set owner | owner | NM-C09b row M8; NM-E13b; the pet rows | at the NM-C09b and NM-E13b gates |
| 13 | BD-L6 client preload patch for a first-use hitch (H6) | owner | a K09 cut | only if NM-A24 or G03 confirms the hitch |

Answered: D-NM5..11, 15, 19..22, 24..26, 28, 29, D-NR7, **OD-10** (owner 2026-12-01: "Approved for client patch"; built by wave A12b), and **BD-L2** and **BD-L4** (owner 2026-12-01: YES; [§ Decisions](#decisions)).

### Client patches and lab items owed

| Item | Kind | Packet | State |
|---|---|---|---|
| Beacon beam end: `EmitterLoops = 3` on 8 ParticleModuleRequired exports in `Straegis-VFX.upk` (`0NN-nm-beacon-beam-end`) | `.upk` patch (OD-10) | NM-A12b-2, lab-load A12b-4 | dry run done on a copy (A12b-1): readback correct, `verify` check 5 false positive, patched copy +3,025,781 bytes UNRESOLVED |
| Target-frame pcall | Lua patch (D-NM11) | NM-K06 | Ready |
| Creature CachedNodeNames and one-shot activation | `.upk` patch (D-NM10) | NM-K05 | after NM-V00 |
| Titan AnimTree, BodyStances, hit, death, phases; Titan Heart | `.upk` patches (D-NM24, D-NM8) | NM-K02, K03, K04 | after D3 |
| Twilla TopPlayback; Ancient Drone 81 activation | `.upk` patches (D-NM10) | NM-K07, K08 | wave K2 |
| Later client defects; target-frame cause fixes | per cut | NM-K09, A20 | rolling |
| Publishing (owner signs) | manifest | NM-K10 | per patch, after its lab-load |
| Lab runs | lab, user's yes each time | NM-V00, A12b-4, V01..V04, G03 | none run |
| Tester retest | colo | NM-G04 | after G02 and a colo deploy |

Register edits owed outside this folder's packets: CP-10 in client-patch-requirements.md is not updated for the A12b target ([worknotes/lessons-2026-12-01.md](worknotes/lessons-2026-12-01.md)). OD-10 is entered in owner-decisions.md since r3d.

### Status disagreements with the 2026-12-01 brief

- NM-B07, D13, D14 and E07 were listed as owner-gated; the ledger shows no owner gate. B07: B06 merged and D-NM7 decided (spec at gate owed). D13: server-row route in titan-restoration.md § 4, wave D3. D14: GO in the NM-D04 worknote for spawns 14321 and 13310, wave D3. E07: its own output raises OD-8, so only E08 waits on it.
- NM-B13 (c0a0d45f4) is not in `b2b-integration` (ec154176b); only NM-B11 is.
- NM-D19 is BlockedEvidence, not owner-gated: NM-D02 found no original name, so under D-NM15 it stays UNRESOLVED unless the owner supplies a literal (D-NY5).
- NM-E19 and NM-A12b-1 moved during this update: E19 has its ruling-1 commit 7faa1ae18 with a `ship` check; A12b-1 returned blocked at 34148564f.
- Re-slice update (2026-12-01): the brief said NM-E07b..e were "coded or in review"; git agrees for all four (E07e committed f7cec0f36). It said B07a is in coding: `nm-b07` is on `b07-npc-b07` at 77856b5d4 with no commit, consistent. It said A4 is in wave review pass 2: `a4-integration` holds the pass-1 fixes (fb6181b03); pass 2 itself is not visible in git. NM-E19 was already Done (#2131) in the r3d update.

## Purpose

The PR #2100 live UAT (2026-11-29, 334 rows) shows that NPC combat deals damage but often without matching presentation: animations, effects, sounds, hit and death reactions, facing and spacing are missing, late or intermittent. The master handoff ([lomiada-master-handoff-2026-11-29.txt](evidence/lomiada-master-handoff-2026-11-29.txt)) asks for a shared combat foundation first (P0, handoff 4-7), then movement and tactics, the client presentation pipeline, the per-NPC fixes, the whole combat roster, the Debug Area and an integrated live retest (waves A-G, handoff 14).

This campaign keeps investigation, implementation, client-patch approval, technical verification and live UAT apart (handoff 19). Nothing here is marked done on automated tests alone: a row is Done only after NM-G03 (lab) or NM-G04 (tester) confirms it live, or when an approved limitation is recorded.

- Base: main 3f87b7e1f (PR #2100 merged). Host: Windows. 139 packets in 37 waves (Lomiada's PR #2101 review added waves A4, E0, E3, K1, K2 and V1-V4, D-NM23; the amendment review split K1 into K1a and K1b, added the rolling wave K3 and the follow-up packets NM-B09, C06a and C06b; the NM-D05 pass-3 ruling added the follow-up NM-D05-F1 to wave D1; Lomiada's review 3 (2026-11-30, D-NM30) added waves K0, V0, R1 and E0b, NM-F07 to F1 and NM-A20 to K3: 18 packets; her follow-up the same day added NM-B11, B12 and B13 to B2 and the new wave G0 with NM-G08: 4 packets; the wave-R1 ruling (D-NM32) added wave R2 with NM-A23 and NM-D22: 2 packets; the NM-D22 ruling added wave R3 with NM-D23: 1 packet; the NM-K11 ruling added NM-K16 and the wave K0 ruling D1 added NM-K17; Lomiada's real-copy request (2026-11-30, D-NM33) added wave KV with NM-K18a..g: 7 packets, and the reserved fix wave KVF). Since then (to 2026-12-01): the NM-A10 ruling added NM-A10b and A10c, the NM-C06a loop added C06a-FU1, the wave-KV ruling filled KVF with seven packets, the gate specs split A12, C13, D09 and E03 and added NM-E19 (wave E1c), and OD-10 split A12b into wave A12b (five packets): 158 packets now.
- What is tested: nothing in this folder is live-verified. The UAT rows are the tester's observations on the build the raw header names (D-NM21). The NM-K18 gate is closed (#2119, #2122) on offline copy evidence only.

## Deliverables (handoff 17)

| Deliverable | Where | Packet |
|---|---|---|
| Master combat NPC inventory | [completion-matrix-world.md](completion-matrix-world.md), [completion-matrix-debug-area.md](completion-matrix-debug-area.md) (seed-derived) | this PR; revalidated by NM-E01 |
| Per-template completion matrix | [completion-matrix.md](completion-matrix.md) | this PR; NM-E02..E06, G01, G04 |
| Original animation and presentation binding registry | `registry/bindings-*.md` | NM-C02, C03, C04 |
| Ability assignment evidence registry | `registry/ability-evidence.md`, `registry/placeholder-revalidation.md`, `registry/assignment-proposals*.md` | NM-E01, E07a..f |
| Roster owner register and coverage check | `registry/roster-owners.md`, `tools/npc-roster/coverage_check.py` | NM-E09, E10 |
| Roster defect routing | `registry/roster-defects*.md` | NM-E07b..f (C13a); fixed by NM-E11..E15, K09 |
| Historical developer evidence registry | [registry/historical-evidence.md](registry/historical-evidence.md) | NM-H01 |
| Shared combat pipeline documentation | `docs/architecture/npc-combat-presentation.md` | NM-A14 |
| Synchronization and timing findings | `worknotes/nm-a02-sync.md`, `re/client-combat-timing.md` | NM-A02, A07 |
| Client patch requirements | `client-patch-requirements.md` | NM-C12 |
| Client patches (versioned, reversible) | `data/client-patches/<id>/`, the `.upk` property writer in `crates/upk/` | NM-K01..K09 |
| UPK patcher capability audit and tooling | [docs/engine/upk-patcher-capabilities.md](../../engine/upk-patcher-capabilities.md) (campaign-neutral, reusable); `re/upk-patcher-capability-audit.md` (body-specific); `upk_patch verify`, `create-exports`, `clone-subtree`, string, struct and object-array writes; the real-client-copy result per operation (`re/upk-real-validation/`) | NM-K11..K17 (wave K0); NM-K18a..g (wave KV, D-NM33) |
| Patch publishing records | `worknotes/publish-<id>.md` | NM-K10 (the owner signs) |
| Missing original asset inventory | `re/sound-inventory.md` (missing list), `worknotes/nm-d04-horden-audit.md`, `limitations.md`; reconstruction proposals kept apart in `reconstruction-proposals.md` | NM-C09, D04, G07 |
| Encounter improvements and suitable terrain beyond the Debug Area test positions (Lomiada 2026-11-30) | in scope, no packet yet: handoff § 12 (open terrain, large-creature terrain, the Unas camp, cover structures, boss, multi-NPC and two-player encounter spots, isolated test ranges) and the remaining Master Handoff encounter-quality items | cut by the architect after wave F2 and NM-G01 (see § Kept in scope) |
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
| NF-03 | Persistent effects and attacks after death (Beacon beam, red circles) | 7 | 12 / 1 / 1 | NM-A05, A09, A22, A23 -> A12 (11 cleanup events), D08 |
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
| NF-19 | Twilla Tree upper half keeps turning, also after death | 9.13 | 0 / 4 / 0 | NM-D12, D21, A23, D22, D23 -> K0, K07 (D-NM10) |
| NF-20 | Ashrak Assassin ribbon, T-pose on hit, cannot be killed | 9.6 | 1 / 3 / 0 | NM-D01, D20 -> D15; D11 |
| NF-21 | Regression: disengage, return, re-aggro, target clear, two-player switch | 15 | 6 / 0 / 1 | NM-B08, G08; V01..V04 § 15 smoke rows, G03, G04 |
| NF-22 | Debug Area test layout (no UAT row) | 12 | no row | NM-F01..F07 (D-NM19) |

NF-21 and NF-16 have no FAIL rows: their PASS rows need guards before waves B-D change the code paths they cover.

**Kept in scope (Lomiada, 2026-11-30).** The remaining Master Handoff encounter improvements stay in this campaign, as does the eventual use of suitable terrain beyond the Debug Area test positions (handoff § 12: open terrain, large-creature terrain, the Unas camp, cover structures, isolated test ranges, boss, multi-NPC and two-player encounters). Waves F1 and F2 only fix the Debug Area test layout (NF-22). Once F2 and NM-G01 have merged, the architect cuts the encounter and terrain packets from the coverage matrix and the handoff, each one inspecting the real terrain, navmesh, spawn heights, collision and cover nodes before an NPC moves (handoff § 12). Until then they are a Deliverables row with no packet, not a dropped item. A spawn moved outside the Debug Area is a normal seed change; a new area that needs a client map edit is a client patch under the D-NM26 lab-load rule.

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
| D-NM14 | A test-only Ashrak variant (template 1397, spawn 14365) the tester can kill. | Decided (architect) | Template 211 keeps its original level; the variant only changes level for testing. Its spot comes from the aggro radii and the navmesh, the level and the UNIQUE `template_name` are its only recorded differences, and every later fix to 211 is mirrored onto 1397 with a parity test (NM-D11, D15; D-NM23 point 6). |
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
| D-NM32 | Wave-R1 ruling: close NM-A13, re-spec NM-A11 and NM-K07, add wave R2 (NM-A23, NM-D22). | Decided (architect) | [worknotes/waveR1.md](worknotes/waveR1.md). NM-A13 closes client-side (NM-K06, NM-A20): A19 leaves no server fix. NM-A11 tests follow A21 § 4, not the UAT weapon (A21-3 UNRESOLVED). NM-K07's edit list follows NM-D22's verdict: O11b, a FUN_00dcf220 route, or OD-5. NM-A12 counts eleven rows; rows 2, 7b and the witness case wait on NM-A23. Amended by the NM-D22 ruling ([worknotes/NM-D22.md](worknotes/NM-D22.md)): NM-D22's verdict is (d), UNRESOLVED, with one candidate route O11e in the shared KIS-abilities_human.upk death sequence; NM-D23 (wave R3) reads its three unread links; O11b is not used; an edit outside MOB_TwillaTree.upk is outside D-NM10 and raises OD-5 at the NM-K07 gate (D-NM27 does not decide scope). |
| D-NM33 | Validate the corrected UPK patcher on real original client packages before any Titan, Ancient Drone, Twilla or other large `.upk` modification is built (Lomiada, 2026-11-30). Gate NM-K18 (wave KV, [work-packets-k18.md](work-packets-k18.md)): offline only, on copies of three stock 2009 packages (`MOB_TwillaTree.upk`, `MOB_AMBRat.upk`, `Castle_CellBlock-fffffffd.umap`), an unpatched round-trip, one trivial real edit per operation row that claims support, `verify` and `audit-names --strict` on each, and a `Real client copy (NM-K18)` cell per row in `docs/engine/upk-patcher-capabilities.md`. Failures become `NM-K18-F<op>` fix packets (wave KVF). NM-K02, K03, K04, K05, K07, K08 and every K09 cut that edits a `.upk` or `.umap` wait on the gate. | Decided (architect; Lomiada's request) | The K0 operations were proven on synthetic fixtures only, and PR #2114 corrects them after review; real packages carry depends lists, native tails and AnimTree layouts the fixtures do not. The gate is offline and edits no client install, so it needs no owner call and stays inside D-NM10 and D-NM24. It does not replace the lab-load (ladder step 5, U22) each patch still needs. Starts after #2114 merges. Refined by the architect (`worknotes/waveKV.md`): a consumer is clear of the gate when every U row its edit list uses is verified on copies, re-verified by its KVF packet, or a ruled Known limitation it avoids (U15 Sockets: never clone a SkeletalMesh); the full gate closes when the KVF PR has merged. Offline copy evidence only, never a client or lab load. |
| BD-L1 | Where the 312-template inventory Lomiada cites comes from (scope point 1). | Partly answered (owner) | Owner 2026-12-01: the owner is asking Lomiada for the source. NM-E20 searched the repo, the evidence and the client trees: not found. The 570-row register stays the roster of record; grouping `class = 'mob'` with `event_set_id` not null gives 312 (unconfirmed). [worknotes/NM-E20-312-source.md](worknotes/NM-E20-312-source.md). [owner-decisions.md § BD-L1](owner-decisions.md#bd-l1-the-312-template-inventory-partly-answered). |
| BD-L2 | Does the Editor-download tree count as original evidence? | Decided (owner) | Owner 2026-12-01: YES. Provenance label "community 64-bit editor distribution, source stated per use"; an asset found only there may be bound in seeds. Census by NM-C15a (wave C4). |
| BD-L3 | U5: which school `abil_strae` maps to for the Straegis bodies (sound row M8). | Conditional, BlockedDecision (owner) | Raised by NM-C09b only if row M8's outcome hangs on the mapping. |
| BD-L4 | May a same-function donor asset be bound, labelled RECONSTRUCTED, once original sources are exhausted? | Decided (owner) | Owner 2026-12-01: YES. Each use is listed for review in the NM-C09b and C13c "Donor uses for review" tables. |
| BD-L5 | Server remap of `<Unknown Ability>` ids 77, 3500-3503 and 3510 to client-known ids with the same effect (no client patch). | Conditional, BlockedDecision (owner) | NM-C13c records the candidate ids; raised at the NM-E13b gate. |
| BD-L6 | A client-side preload patch for a first-use load hitch (H6). | Conditional, BlockedDecision (owner) | Raised only if NM-A24 or NM-G03 confirms the hitch; suppressing EntityMoved was rejected (r3d). |
| BD-L7 | Does this campaign or the pets follow-up own the Lo'taur and Prime pet event sets? | Conditional, BlockedDecision (owner) | NM-C13c lists candidates; raised at the NM-E13b gate. |
| D-NM34 | Fix the stepped NPC turn server-side (yaw rows the client filter smooths) or by a client patch (enable the remote-pawn turn path). | BlockedDecision (owner) | Addendum 4 § 7; asked at the NM-T06 gate with the T01..T04 results. Recommendation and context: [addendum-4-disposition.md § 6](addendum-4-disposition.md#6-new-owner-decisions-blockeddecision-asked-by-the-orchestrator-at-each-gate). |
| D-NM35 | Rooted bodies (Twilla 80): attack in every direction, or only in a front arc. | BlockedDecision (owner); default shipped | NM-D29 ships every direction, RECONSTRUCTED; asked again when NM-D30 reports. |
| D-NM36 | First-hit ownership: who owns (player or group) and what releases it. | BlockedDecision (owner) | Addendum 4 § 10; asked at the NM-O02 gate after NM-O01. |
| D-NM37 | Encounters excluded from first-hit ownership (bosses, scripted groups, world events). | BlockedDecision (owner) | Addendum 4 § 10.3; asked at the NM-O02 gate. |
| D-NM38 | Per-observer health-bar colour through a client patch, if the server cannot select it. | BlockedDecision (owner) | Addendum 4 § 11; only if NM-O04 says `patch needed`; D-NM29 applies. |
| D-NM39 | Aggro presentation where no original asset exists: reconstruct from a donor, or show only the stance change. | BlockedDecision (owner) | Addendum 4 § 8; asked at the NM-S03 gate per listed NPC. |
| D-NM40 | Beacon: reconstruct a readable mechanic, or keep only the evidenced parts. | BlockedDecision (owner) | Addendum 4 § 13; asked at the NM-D27 gate after NM-D26. |
| D-NM41 | Horden: D-NM12 (remove the spawns) stands, or reconstruct if NM-D33 finds partial assets. | BlockedDecision (owner) | Addendum 4 § 17; asked only if NM-D33 finds the missing set. |
| D-NM42 | Operating policies of the final directive: batched gameplay testing with a test-readiness queue, technical lab gates outside batches, one handoff per batch with stable ids and the PASS..BLOCKED vocabulary, C17-first reporting, a 24-hour checkpoint. | Decided (architect) | [directive-final-disposition.md § 2](directive-final-disposition.md#2-policies-adopted-d-nm42-architect). Restates the directive inside the existing gates; every lab run still needs the user's yes and a lease. |
| D-NM43 | Do colo releases keep the D-NM22/D-NM26 wave-boundary cadence, or wait for a test batch? | BlockedDecision (owner), non-blocking | Recommend keeping the cadence; a batch names an already deployed release. Until answered, D-NM22 and D-NM26 stand. |
| D-NM44 | Engagement music: approve a client patch or any non-original music, or record a limitation. | Conditional, BlockedDecision (owner) | Raised at the NM-H03b gate only if NM-H03 finds the server cannot drive the client system alone. |
| D-NM45 | Where no original data exists: reconstruct group tactics and directional cover modifiers (RECONSTRUCTED, per template), or keep independent NPC behaviour. | Conditional, BlockedDecision (owner) | Raised at the NM-H04c gate after NM-H04a, H04b and B14. |
| D-NM46 | A projectile in flight whose NPC caster died is dropped (reason `caster_dead`), the same as a despawned caster. Accepted edge: an NPC respawning under the same entity id before the bolt lands. | Decided (architect), no owner decision needed | Implemented by NM-A31 (#2183) after the NM-A27 ruling; a bolt must not damage or present after its caster is gone. |
| D-NM47 | Missed-tick behaviour, option (b): the interval uses MissedTickBehavior::Delay; NPC movement scales its step by the elapsed periods (1.0 up to one period plus 5 ms, then the elapsed periods, capped at 4.0); counter-based cadences (AI turn, regen, respawn, vitals) stay counted in ticks; facing is not scaled. | Decided (architect), no owner decision needed | Implemented by NM-A25 (#2187); detail in [worknotes/nm-a24-tick.md](worknotes/nm-a24-tick.md). |
| D-NM48 | A rooted body (is_rooted_body(), ROOTED_BODY_SETS) is treated like a stationary body at the two cover sites: the spawn hold reserves no cover slot and the coverage count does not count it as cover-seeking. No new helper. | Decided (architect), no owner decision needed | Implemented by NM-D35 (#2188). |

Lab use always needs the user's yes first (inherits D-NY11). Owner decisions D-NM28 and D-NM29 were answered 2026-11-30 (rows above) and OD-10 (the Beacon beam-end client patch) on 2026-12-01: "Approved for client patch"; BD-L2 and BD-L4 on 2026-12-01: YES. Open now: BD-1..BD-5 of wave A12b ([work-packets-a12b.md](work-packets-a12b.md)), OD-4 (its NM-B04 gate is reached) and BD-L1 (the owner is asking Lomiada); BD-L3, L5, L6 and L7 are conditional; OD-2, OD-3, OD-5..OD-8 stay conditional until their gates (ranked in [§ End-to-end position](#owner-decisions-ranked-by-packets-unblocked)). Every open, conditional and answered decision, each with the question, the recommended answer and the consequence of each option, is in one list: [owner-decisions.md](owner-decisions.md) (OD-1..OD-9: D-NM27, the Ashrak armour tier, D-NM31, the NM-B04 radius source, K09 cuts, per-patch signatures, reconstruction proposals, reconstructed ability sets, lab use per run; OD-10, the Beacon beam end; BD-L1..L7, Lomiada's scope points).

## Packets

Status values (2026-12-01): **Done (#PR)** merged on main, or closed with no change; **Shipped-unmerged** the packet loop said `ship` and the commit sits on a packet or integration branch, not on main; **Review / Fix pass N** in a review loop; **Ready** dispatchable now; **BlockedDependency**; **BlockedDecision** (an owner, user or architect call, named); **BlockedEvidence** (no evidence exists to act on); **Rolling** (cut per finding); **Optional**. A split packet's row says `Split` and its parts have their own rows. Statuses are derived from git and gh at origin/main a659e5295 and the local branches; "unverified" marks what git cannot settle.

Specs changed by the amendment review (2026-11-29, dispatch rule 11): NM-A08, C01, C02, D06 (branches exist with no commit; the rule-11 review rated A08 ready and C01, C02 and D06 respec; those three were respecified the same day, and their briefs read the spec from `origin/main`, because the packet worktrees fast-forward to integration branches that hold the older text), NM-B04, C14, D11, E02..E06, E09, E10, E11..E15, F03, F04, F05, G03, K02, K04, K07, K08, K09, K10, V03 and V04. NM-A05, B06 and D05 ran on unchanged specs and closed their loops.

Specs changed by review 3 (2026-11-30, D-NM30): NM-A11, A12, A13, A15..A18, B04, B09, C03, C06a, C14, D12a, D15, D19, E06, E07, F03, K02..K08, V01..V04, G01 and G07. Their amendments are written ([work-packets-r3b.md § Amendments to existing packets](work-packets-r3b.md#amendments-to-existing-packets)), so dispatch rule 11 is met; a brief for one of them cites the packet section and its amendment row, and the amendment wins.

Specs changed by the review-3 follow-up (2026-11-30): NM-B10, D21, F03, F04, F05, G01, G02, G03, G05, G07, K11..K15, V01..V04 and contract C15 ([work-packets-r3c.md § Amendments to existing packets](work-packets-r3c.md#amendments-to-existing-packets)); dispatch rule 11 is met for them. The 4 new packets (NM-B11, B12, B13, G08) are in the same file; every review-3 point has a disposition in [worknotes/lomiada-review-3.md](worknotes/lomiada-review-3.md).

Gate specs written 2026-12-01: [work-packets-gate1.md](work-packets-gate1.md), [work-packets-gate2.md](work-packets-gate2.md) and [work-packets-a12b.md](work-packets-a12b.md). Where a gate spec and an older packet section differ, the gate spec wins; the older sections carry a pointer. The NM-A11 weapon correction ([worknotes/waveR1.md § Correction](worknotes/waveR1.md#correction-architect-2026-12-01)) and the NM-E19 ruling ([worknotes/NM-E19.md](worknotes/NM-E19.md)) amend their packets.

Specs changed by r3d (2026-12-01, Lomiada's three scope points): NM-V01, E13, D18, G07, E07 and client-patch-requirements § 3, plus contract C15 (asset trees) ([work-packets-r3d.md § Amendments to existing packets](work-packets-r3d.md#amendments-to-existing-packets)); dispatch rule 11 is met for them. The nine new packets are in [work-packets-r3d.md](work-packets-r3d.md) (NM-E20, A24..A27) and [work-packets-c4.md](work-packets-c4.md) (NM-C15a, C09b, C13c).

Re-slices and rulings written 2026-12-01 after r3d: NM-E07 into NM-E07a..f and contract C13a, which amends C13 (defect registers per family, the Known-limitation search rule) and NM-E08, E11..E15 and K09 (`roster-defects*.md`; the C15 and alternative-binding search first) ([work-packets-e2.md](work-packets-e2.md), scripts in [work-packets-e2-scripts.md](work-packets-e2-scripts.md)); NM-E08 moves to wave E2b and OD-8 is asked in batches OD-8a..c. NM-B07 into NM-B07a and B07b ([work-packets-b2c.md](work-packets-b2c.md)); the engagement floor (0.5 x reach, RECONSTRUCTED) is on the OD-7 list. The A12b ruling 1 ([worknotes/NM-A12b.md](worknotes/NM-A12b.md)) adds NM-A12b-1a and A12b-1b and amends A12b-2 and A12b-5. Dispatch rule 11 is met for all of them; the new section wins over the older one, which carries a pointer.

Specs changed by the final directive (2026-12-01): NM-D34, M02, C15b, V01, D18, A30, T06 and B14 ([work-packets-final.md § Amendments to existing packets](work-packets-final.md#amendments-to-existing-packets)); dispatch rule 11 is met for them.

Attribution: the NM-A04 commits 1bf76beda and 4c10bc727 (review fixes, passes 1 and 2) and the NM-B06 commits b8384ed6d (the packet commit) and 2078684b8 (pass-1 worknote) carry `Co-Authored-By: Claude Haiku 5.5`. Those sessions ran on Haiku, so the trailer is truthful attribution; the commits are not reworded.

| Packet | Title | Wave | Status | Depends | Findings |
|---|---|---|---|---|---|
| [NM-A01](work-packets-a1.md#nm-a01-combat-lifecycle-trace-rows) | Combat lifecycle trace rows | A1 | Done (#2103) | met | NF-01 |
| [NM-A02](work-packets-a1.md#nm-a02-sync-and-cadence-per-attack-class-investigation) | Sync and cadence per attack class (investigation) | A1 | Done (#2105) | met | NF-01, NF-14 |
| [NM-A03](work-packets-a1.md#nm-a03-player-melee-repro-and-ranged-guard) | Player melee repro and ranged guard | A1 | Done (#2103) | met | NF-04 |
| [NM-A04](work-packets-a1.md#nm-a04-target-frame-server-audit-across-the-roster) | Target-frame server audit across the roster | A1 | Done (#2103) | met | NF-02 |
| [NM-A05](work-packets-a1.md#nm-a05-persistent-effect-lifecycle-audit-beacon-3510) | Persistent-effect lifecycle audit: Beacon 3510 | A1 | Done (#2103) | met | NF-03 |
| [NM-A06](work-packets-a1.md#nm-a06-hit-sequences-that-send-nothing-write-a-row-carried-ny-53h) | Hit sequences that send nothing write a row (carried NY-53h) | A1 | Done (#2103) | met | NF-08 |
| [NM-A07](work-packets-a2.md#nm-a07-client-combat-timing-and-the-original-ai-cadence-re) | Client combat timing and the original AI cadence (RE) | A2 | Done (#2105) | met | NF-01, NF-10, NF-11 |
| [NM-A08](work-packets-a2.md#nm-a08-target-frame-portrait-native-path-and-a-pcall-proposal-re) | Target-frame portrait native path and a pcall proposal (RE) | A2 | Done (#2105) | met | NF-02 |
| [NM-A09](work-packets-a2.md#nm-a09-beacon-beam-and-red-circle-effect-ownership-re) | Beacon beam and red-circle effect ownership (RE) | A2 | Done (#2105) | met | NF-03, NF-11 |
| [NM-A10](work-packets-a2.md#nm-a10-npc-launches-only-when-it-actually-faces-its-target-aim-gate) | NPC launches only when it actually faces its target (aim gate) | A3 | Done (#2120) | met | NF-01, NF-05 |
| [NM-A10b](worknotes/NM-A10.md#a10-2-ruling-accept-with-follow-up-nm-a10b) | Aim gate follow-up (A10 ruling) | A3 | Done (#2120) | met | NF-01, NF-05 |
| [NM-A10c](worknotes/NM-A10.md#nm-a10c-a-held-npc-vs-npc-fighter-keeps-its-target-through-the-retry-sweep) | A held NPC-vs-NPC fighter keeps its target through the retry sweep | A3 | Done (#2120) | met | NF-01, NF-14 |
| [NM-A18](work-packets-a2.md#nm-a18-aim-gate-scenarios-orbiting-target-target-switch-repositioning-smooth-turn) | Aim gate scenarios: orbiting target, target switch, repositioning, smooth turn | A3 | Done (#2120) | met | NF-01, NF-05 |
| [NM-A11](work-packets-gate1.md#nm-a11-right-click-fires-the-weapons-melee-binding) | Right-click fires the weapon's melee binding (corrected 2026-12-01: items 2699, 3325 are melee-only) | A5 | Done (#2127) | met | NF-04 |
| [NM-A12](work-packets-a2.md#nm-a12-persistent-effect-cleanup-fix-reserved) | Persistent-effect cleanup fix | A5 | Split: NM-A12a, A12b-1..5 | - | NF-03 |
| [NM-A12a](work-packets-gate1.md#nm-a12a-beacon-cleanup-rows-as-server-side-tests) | Beacon cleanup rows as server-side tests | A5 | Done (#2127) | met | NF-03 |
| [NM-A12b-1](work-packets-a12b.md#nm-a12b-1-recon-and-dry-run-on-a-straegis-vfx-copy) | Recon and dry run on a Straegis-VFX copy | A12b | Shipped-unmerged: run record (34148564f), merged into a12b-integration (e9a267175); gate not met at check 5, superseded by A12b-1b ([ruling](worknotes/NM-A12b.md)) | OD-10 approved | NF-03, NF-11 |
| [NM-A12b-1a](worknotes/NM-A12b.md#nm-a12b-1a-verify-check-5-and-the-remapper-read-lookuptable-as-floats) | `verify` check 5 and the remapper read `LookupTable` as floats | A12b | Shipped-unmerged (8578b1b0f, merged into a12b-integration 26046cd07) | met | NF-03, NF-11 |
| [NM-A12b-1b](worknotes/NM-A12b.md#nm-a12b-1b-rerun-the-dry-run-on-a-copy-with-the-fixed-checker) | Rerun the dry run on a copy with the fixed checker | A12b | Shipped-unmerged (0050a8aea, `verify` 7/7; review fixes 00ddf8f84; merged into a12b-integration 4f2e69db7) | met | NF-03, NF-11 |
| [NM-A12b-2](work-packets-a12b.md#nm-a12b-2-build-client-patch-0nn-nm-beacon-beam-end) | Build client patch `0NN-nm-beacon-beam-end` | A12b | Review: coded as patch `019-nm-beacon-beam-end` (68198a3eb on `a12b2-beacon-patch-build`); BD-1 yes, BD-2 K = 3, BD-5 = 019 | NM-A12b-1b merged with `verify` 7/7 (met) | NF-03, NF-11 |
| [NM-A12b-3](work-packets-a12b.md#nm-a12b-3-seed-guard-the-beacon-beam-is-the-patched-system) | Seed guard: the Beacon beam is the patched system | A12b | Shipped-unmerged (b20ef7d4d, merged into a12b-integration 5de764a50) | none | NF-03 |
| [NM-A12b-4](work-packets-a12b.md#nm-a12b-4-lab-load-orchestrator-run-lab-uat-skill) | Lab-load (orchestrator-run) | A12b | BlockedDecision (BD-3 lab yes) | NM-A12b-2 merged into a12b-integration | NF-03 |
| [NM-A12b-5](work-packets-a12b.md#nm-a12b-5-owner-report-d-nm29) | Owner report (D-NM29) | A12b | BlockedDependency | NM-A12b-4 passed | NF-03 |
| [NM-A13](work-packets-a2.md#nm-a13-target-frame-server-fix-reserved) | Target-frame server fix (reserved) | A3 | Done (closed at gate: client-side, NM-K06 and A20) | - | NF-02 |
| [NM-A14](work-packets-a2.md#nm-a14-shared-combat-pipeline-and-timing-doc) | Shared combat pipeline and timing doc | A3 | Done (#2126) | met | NF-01 |
| [NM-A15](work-packets-a3.md#nm-a15-per-ability-npc-cast-scheduling-d-nm5) | Per-ability NPC cast scheduling (D-NM5) | A4 | Done (#2135) | met | NF-01, NF-14 |
| [NM-A16](work-packets-a3.md#nm-a16-projectile-travel-data-table-seed-rows-and-loader-d-nm6-part-1) | Projectile travel data: table, seed rows and loader (D-NM6, part 1) | A4 | Done (#2135) | met | NF-01, NF-11 |
| [NM-A17](work-packets-a3.md#nm-a17-projectile-travel-runtime-damage-lands-on-impact-d-nm6-part-2) | Projectile travel runtime: damage lands on impact (D-NM6, part 2) | A4 | Done (#2135) | met | NF-01, NF-11 |
| [NM-A21](work-packets-r3b.md#nm-a21-player-melee-the-full-client-and-server-path-re) | Player melee: the full client and server path (RE) | R1 | Done (#2107) | met | NF-04 |
| [NM-A19](work-packets-r3b.md#nm-a19-target-frame-each-silent-failure-path-per-body-re) | Target frame: each silent failure path, per body (RE) | R1 | Done (#2107) | met | NF-02 |
| [NM-A22](work-packets-r3b.md#nm-a22-beacon-red-circles-owner-and-end-event-separate-from-the-beam-re) | Beacon red circles: owner and end event, separate from the beam (RE) | R1 | Done (#2107) | met | NF-03, NF-11 |
| [NM-B10](work-packets-r3b.md#nm-b10-body-dimensions-per-combat-body-re) | Body dimensions per combat body (RE) | R1 | Done (#2107) | met | NF-06 |
| [NM-D20](work-packets-r3b.md#nm-d20-ashrak-weapon-abilities-hit-names-and-armour-tier-re) | Ashrak weapon, abilities, hit names and armour tier (RE) | R1 | Done (#2107) | met | NF-07, NF-12, NF-13, NF-20 |
| [NM-D21](work-packets-r3b.md#nm-d21-twilla-tree-upper-half-topplayback-facing-and-repeated-movement-rows-re) | Twilla Tree upper half: TopPlayback, facing and repeated movement rows (RE) | R1 | Done (#2107) | met | NF-19, NF-05, NF-09 |
| [NM-A23](work-packets-r3b.md#nm-a23-beacon-emitter-end-and-bsf_dead-handlers-engine-side-re) | Beacon emitter end and BSF_Dead handlers, engine side (RE) | R2 | Done (#2110) | met | NF-03, NF-11, NF-19 |
| [NM-D22](work-packets-r3b.md#nm-d22-twilla-top-tree-fun_00dcf220-callers-bone-names-and-the-anim-tick-call-re) | Twilla top tree: FUN_00dcf220 callers, bone names and the anim-tick call (RE) | R2 | Done (#2110) | met | NF-19 |
| [NM-D23](work-packets-r3b.md#nm-d23-twilla-top-tree-the-three-componentslotattachment-links-re) | Twilla top tree: the three ComponentSlotAttachment links (RE) | R3 | Done (#2113) | met | NF-19 |
| [NM-B01](work-packets-b.md#nm-b01-npc-turn-rate-core-and-tick-carried-ny-53d-a) | NPC turn rate: core and tick (carried NY-53d-a) | B1 | Done (#2103) | met | NF-05 |
| [NM-B03](work-packets-b.md#nm-b03-client-collision-radii-per-combat-body-re) | Client collision radii per combat body (RE) | B1 | Done (#2103) | met | NF-06 |
| [NM-B05](work-packets-b.md#nm-b05-humanoid-and-creature-melee-spacing-investigation) | Humanoid and creature melee spacing (investigation) | B1 | Done (#2103) | met | NF-06 |
| [NM-B06](work-packets-b.md#nm-b06-nid-distance-and-cover-selection-investigation) | NID distance and cover selection (investigation) | B1 | Done (#2103) | met | NF-14 |
| [NM-B08](work-packets-b.md#nm-b08-disengage-reset-re-aggro-and-two-player-target-switch) | Disengage, reset, re-aggro and two-player target switch | B1 | Done (#2103) | met | NF-21, NF-14, NF-15 |
| [NM-B02](work-packets-b.md#nm-b02-npc-turn-rate-route-the-facing-writes-carried-ny-53d-b) | NPC turn rate: route the facing writes (carried NY-53d-b) | B2 | Done (#2116) | met | NF-05 |
| [NM-B09](work-packets-b.md#nm-b09-pawnappearanceproxy-collision-size-source-re) | PawnAppearanceProxy collision-size source (RE) | B2 | Done (#2116) | met | NF-06 |
| [NM-B11](work-packets-r3c.md#nm-b11-several-melee-npcs-converging-on-one-player-investigation) | Several melee NPCs converging on one player (investigation) | B2b | Done (#2189, one PR with B13; investigation tests, no runtime change; TEST ONLY / NOT TESTED LIVE) | met | NF-06 |
| [NM-B13](work-packets-r3c.md#nm-b13-ranged-hold-distance-per-family-stationary-and-flying-bodies-investigation) | Ranged hold distance per family, stationary and flying bodies (investigation) | B2b | Done (#2189, one PR with B11; investigation tests, no runtime change; TEST ONLY / NOT TESTED LIVE) | met | NF-06, NF-14 |
| [NM-B04](work-packets-b.md#nm-b04-per-template-body-radius-in-melee-reach-and-chase-stop-ny-54l) | Per-template body radius in melee reach and chase stop (NY-54l) | B2c | BlockedDecision (OD-4, gate reached) | NM-B05, B09, B10 merged (met) | NF-06 |
| [NM-B07](work-packets-b.md#nm-b07-nid-cover-and-distance-fix-reserved) | NID cover and distance fix (reserved) | B2c | Split: NM-B07a, B07b (gate spec 2026-12-01) | - | NF-14 |
| [NM-B07a](work-packets-b2c.md#nm-b07a-ranged-cover-users-keep-their-distance-engagement-band-cover-pick) | Ranged cover users keep their distance: engagement-band cover pick | B2c | Done (#2138) | met | NF-14 |
| [NM-B07b](work-packets-b2c.md#nm-b07b-ranged-npcs-fire-while-walking-to-cover-only-when-facing-the-target-d-nm7) | Ranged NPCs fire while walking to cover, only when facing the target (D-NM7) | B2c | Done (#2138) | met | NF-14 |
| [NM-B12](work-packets-r3c.md#nm-b12-spacing-fix-separation-hold-distance-and-body-height-reserved) | Spacing fix: separation, hold distance and body height (reserved) | B2c | BlockedDecision (OD-3 at its gate) and BlockedDependency | NM-B04, B11, B13 merged | NF-06, NF-14 |
| [NM-C01](work-packets-c1.md#nm-c01-server-only-one-shot-route-for-bodies-without-cachednodenames-re) | Server-only one-shot route for bodies without CachedNodeNames (RE) | C1 | Done (#2105) | met | NF-07, NF-08, NF-09 |
| [NM-C02](work-packets-c1.md#nm-c02-binding-registry-mechanical-bodies-and-the-id-block-check-re) | Binding registry: mechanical bodies, and the id-block check (RE) | C1 | Done (#2105) | met | NF-07, NF-10, NF-11, NF-08 |
| [NM-C03](work-packets-c1.md#nm-c03-binding-registry-organic-creatures-re) | Binding registry: organic creatures (RE) | C1 | Done (#2124) | met | NF-07, NF-08, NF-09 |
| [NM-C04](work-packets-c1.md#nm-c04-binding-registry-humanoids-by-weapon-class-re) | Binding registry: humanoids by weapon class (RE) | C1 | Done (#2105) | met | NF-07, NF-11, NF-13 |
| [NM-C05](work-packets-c1.md#nm-c05-hit-sequencenames-for-bodies-74-78-81-carried-ny-53l) | Hit SequenceNames for bodies 74, 78, 81 (carried NY-53l) | C1 | Done (#2103) | met | NF-08 |
| [NM-C06](work-packets-c1.md#nm-c06-sing_target-playoneshot-2368-and-the-player-hit-slot-carried-ny-53m) | Sing_Target PlayOneShot 2368 and the player Hit slot (carried NY-53m) | C1 | Done (#2103) | met | NF-08 |
| [NM-C06a](work-packets-c1.md#nm-c06a-hit-reaction-pipeline-rows-53-and-272-in-1-based-numbering) | Hit-reaction pipeline rows 53 and 272 in 1-based numbering | C1 | Done (#2124) | met | NF-08 |
| [NM-C06a-FU1](worknotes/NM-C06a.md) | C06a follow-up 1 | C1 | Done (#2124) | met | NF-08 |
| [NM-C07](work-packets-c2.md#nm-c07-address-map-rows-and-nx-32a-findings-index-carried-nx-32e) | Address-map rows and NX-32a findings index (carried NX-32e) | C2 | Done (#2125) | met | NF-08 |
| [NM-C08](work-packets-c2.md#nm-c08-jaffa-staff-projectile-pipeline-re) | Jaffa staff projectile pipeline (RE) | C2 | Done (#2117) | met | NF-11, NF-01 |
| [NM-C09](work-packets-c2.md#nm-c09-combat-sound-inventory-and-the-missing-asset-list-re) | Combat sound inventory and the missing-asset list (RE) | C2 | Done (#2125) | met | NF-10 |
| [NM-C10](work-packets-c2.md#nm-c10-death-presentation-for-bodies-74-75-81-against-71-and-73-re) | Death presentation for bodies 74, 75, 81 against 71 and 73 (RE) | C2 | Done (#2125) | met | NF-09 |
| [NM-C11](work-packets-c2.md#nm-c11-hit-reaction-coverage-per-event-set-server-test) | Hit-reaction coverage per event set (server test) | C2 | Done (#2117) | met | NF-08 |
| [NM-C12](work-packets-c2.md#nm-c12-client-patch-requirements-register) | Client patch requirements register | C2 | Done (#2129) | met | NF-02, NF-07, NF-17, NF-18, NF-19 |
| [NM-C06b](work-packets-c2.md#nm-c06b-player-body-abilities-hit-entry-re-optional) | Player body Abilities Hit entry (RE, optional) | C2 | Optional (schedule last, if at all) | wave C1 merged (met) | NF-08 |
| [NM-C13](work-packets-c2.md#nm-c13-presentation-rows-for-bodies-that-already-have-cachednodenames) | Presentation rows for bodies that already have CachedNodeNames | C3 | Split: NM-C13a, C13b | - | NF-07, NF-10, NF-11 |
| [NM-C13a](work-packets-gate1.md#nm-c13a-presentation-rows-for-battlewalker-70-and-hostile-drone-1396) | Presentation rows for BattleWalker 70 and hostile drone 1396 | C3 | Done (#2132) | met | NF-07, NF-10, NF-11 |
| [NM-C13b](work-packets-gate1.md#nm-c13b-sequence-overrides-for-3128-3130) | Sequence overrides for 3128-3130 | C3 | Done (#2132) | met | NF-07, NF-11 |
| [NM-C14](work-packets-c2.md#nm-c14-presentation-rows-for-creatures-without-cachednodenames-gated) | Presentation rows for creatures without CachedNodeNames (gated) | C3 | BlockedDependency | NM-V00 graded; a server route from NM-C01, or wave K1a merged (NM-K05) | NF-07, NF-08, NF-09 |
| [NM-C14a](work-packets-r3a.md#nm-c14a-one-shot-route-rows-for-scavdog-and-lenny-probe) | One-shot route rows for ScavDog and Lenny (probe) | V0 | Shipped-unmerged (review 3 `ship`; v0-integration 16fab1d9c) | met | NF-07 |
| [NM-V00](work-packets-r3a.md#nm-v00-focused-lab-probe-the-one-shot-route-on-scavdog-and-lenny) | Focused lab probe: the one-shot route on ScavDog and Lenny | V0 | BlockedDecision (user's lab yes; V00-3/4 also need agreed non-freezing x64dbg breakpoints) | NM-C14a merged (V0 PR) | NF-07, NF-08 |
| [NM-D01](work-packets-d1.md#nm-d01-goauld-ashrak-assassin-restoration-re) | Goa'uld Ashrak Assassin restoration (RE) | D1 | Done (#2105) | met | NF-07, NF-11, NF-12, NF-13, NF-20 |
| [NM-D02](work-packets-d1.md#nm-d02-combat-log-names-for-battlewalker-and-scavdog-investigation) | Combat-log names for BattleWalker and ScavDog (investigation) | D1 | Done (#2105) | met | NF-12 |
| [NM-D03](work-packets-d1.md#nm-d03-pru-melee-ability-221-or-the-592-fallback-investigation) | PRU melee: ability 221 or the 592 fallback (investigation) | D1 | Done (#2103) | met | NF-07, NF-12 |
| [NM-D04](work-packets-d1.md#nm-d04-horden-dependency-audit) | Horden dependency audit | D1 | Done (#2103) | met | NF-18 |
| [NM-D05](work-packets-d1.md#nm-d05-peaceful-npcs-stay-peaceful-guard-and-the-hostile-drone-pin) | Peaceful NPCs stay peaceful (guard), and the hostile drone pin | D1 | Done (#2103) | met | NF-16, NF-21 |
| [NM-D06](work-packets-d1.md#nm-d06-straegis-titan-restoration-re) | Straegis Titan restoration (RE) | D1 | Done (#2105) | met | NF-17, NF-07, NF-11, NF-14 |
| [NM-D05-F1](work-packets-d1.md#nm-d05-f1-hostile-drone-1396-name-its-cast-ability-and-sequence-follow-up) | Hostile drone 1396: name its cast ability and sequence (follow-up) | D1 | Done (#2121) | met | NF-16, NF-21 |
| [NM-D07](work-packets-gate2.md#nm-d07-straegis-fighter-78-attack-presentation-row) | Straegis Fighter 78 attack presentation row | D2 | Done (#2190, wave D2 PR; seed presentation row; TEST ONLY / NOT TESTED LIVE; the row was never played) | met (NM-C13b on main, #2132) | NF-07, NF-08, NF-10, NF-11 |
| [NM-D08](work-packets-gate2.md#nm-d08-straegis-beacon-77) | Straegis Beacon 77 presentation and sound | D2 (lands in the next D branch open) | BlockedDependency (through BD-1, BD-2, BD-5) | NM-A12b-2 merged | NF-03, NF-07, NF-10, NF-11 |
| [NM-D09](work-packets-d2.md#nm-d09-armed-human-1395-shot-animation-aim-and-hit-reliability) | Armed human 1395: shot animation, aim and hit reliability | D2 | Split: NM-D09a, D09b | - | NF-01, NF-07, NF-08, NF-10, NF-11 |
| [NM-D09a](work-packets-gate1.md#nm-d09a-smg-stance-and-shot-trace-for-bs_humanmale-1395-24-10) | SMG stance and shot trace for BS_HumanMale 1395, 24, 10 | D2 | Done (#2190, wave D2 PR; static package reads, exists-plays-today; not tested live) | met | NF-01, NF-07, NF-11 |
| [NM-D09b](work-packets-gate1.md#nm-d09b-armed-human-presentation-rows-blockedevidence-on-nm-d09a) | Armed human presentation rows | D2 | Done (#2190: closed with no rows when D09a merged; residual audio to NM-D18, live check to V04) | met (NM-D09a, #2190) | NF-07, NF-10 |
| [NM-D10](work-packets-gate2.md#nm-d10-staff-jaffa-family-34-1380-1381-the-pfxdart-bolt-row) | Staff Jaffa family 34, 1380, 1381: the PFXDart bolt row | D2 | Done (#2190, wave D2 PR; seed row; TEST ONLY / NOT TESTED LIVE) | met (NM-D07, same PR #2190) | NF-01, NF-07, NF-10, NF-11 |
| [NM-D11](work-packets-d2.md#nm-d11-ashrak-test-only-variant-the-tester-can-kill) | Ashrak test-only variant the tester can kill (spot from radii and navmesh) | D2 | Done (#2190, wave D2 PR; template 1397, spawn 14365; TEST ONLY / NOT TESTED LIVE) | met | NF-15, NF-14 |
| [NM-D12](work-packets-d2.md#nm-d12-twilla-tree-the-upper-half-after-death-and-its-rows) | Twilla Tree: the upper half after death, and its rows | D2 | Done (#2105) | met | NF-19, NF-05, NF-09 |
| [NM-D13](work-packets-d3.md#nm-d13-titan-beam-through-the-generic-beam-source-carried-ny-54n) | Titan beam through the generic beam source (carried NY-54n) | D3 | Done (#2195, wave D3; presentation route: `npc_ability_presentation` row (79, 3501, 1615), set 1615, sequence 3125 and its override; merged, NOT tested live; beam presentation lab rows owed) | NM-D06 merged (met) | NF-17, NF-11 |
| [NM-D14](work-packets-d3.md#nm-d14-remove-the-horden-spawns-d-nm12) | Remove the Horden spawns (D-NM12) | D3 | Done (#2195, wave D3; D14a seeds and tests, D14b docs; spawns 14321 and 13310 removed; merged, NOT tested live) | NM-D04 merged and go (met) | NF-18 |
| [NM-D15](work-packets-d3.md#nm-d15-ashrak-fixes-reserved) | Ashrak fixes (reserved) | D3 | BlockedDecision (OD-2 at its gate) | NM-D01, D20 merged (met) | NF-07, NF-11, NF-12, NF-13, NF-20 |
| [NM-D16](work-packets-d3.md#nm-d16-lenny-family-adult-baby-and-pets) | Lenny family: adult, baby and pets | D3 | Done (no-op: zero rows; BabyLenny 1557 stays UNRESOLVED) | met | NF-07, NF-10, NF-11 |
| [NM-D17](work-packets-gate2.md#nm-d17-ancient-drone-81) | Ancient Drone 81 | D3 | BlockedDependency (ruled 2026-12-01: no server route; no spec until K08 merges) | NM-K08 merged | NF-07, NF-09, NF-10, NF-11 |
| [NM-D18](work-packets-d3.md#nm-d18-nid-guard-sound-timing-and-impact-reserved) | NID Guard sound timing and impact (reserved) | D3 | BlockedDependency (wave D3 after D2; packet deps met; spec at gate) | NM-C09, C11 merged (met); NM-A26b merged (r3d) | NF-10, NF-11, NF-08 |
| [NM-D19](work-packets-d3.md#nm-d19-battlewalker-and-scavdog-log-names-gated) | BattleWalker and ScavDog log names (gated) | D3 | BlockedEvidence (NM-D02 found no original name; UNRESOLVED under D-NM15 unless the owner supplies a literal, D-NY5) | NM-D02 merged (met) | NF-12 |
| [NM-E09](work-packets-e3.md#nm-e09-roster-reconciliation-one-owner-per-template) | Roster reconciliation: one owner per template | E0 | Done (#2105) | met | NF-13, NF-14 |
| [NM-E10](work-packets-e3.md#nm-e10-roster-coverage-check-tool) | Roster coverage check tool | E0 | Done (#2118) | met | NF-13 |
| [NM-E16](work-packets-r3b.md#nm-e16-roster-source-reconciliation) | Roster source reconciliation | E0b | Done (#2128) | met | NF-13, NF-14 |
| [NM-E17](work-packets-r3b.md#nm-e17-passive-sub-dispositions-for-the-241-preserve-passive-rows) | Passive sub-dispositions for the 241 preserve-passive rows | E0b | Done (#2128) | met | NF-13, NF-16 |
| [NM-E18](work-packets-r3b.md#nm-e18-coverage-check-the-new-dispositions) | Coverage check: the new dispositions | E0b | Done (#2128) | met | NF-13 |
| [NM-E01](work-packets-e.md#nm-e01-inventory-revalidation-and-the-ability-evidence-registry) | Inventory revalidation and the ability evidence registry | E1 | Done (#2124) | met | NF-13, NF-14 |
| [NM-E02](work-packets-e.md#nm-e02-humanoid-ranged-and-unarmed-audit-sets-1-3-366-and-the-set-390-humans) | Humanoid ranged and unarmed audit | E1 | Done (#2130) | met | NF-13, NF-14, NF-11 |
| [NM-E03](work-packets-e.md#nm-e03-jaffa-audit-staff-hand-to-hand-set-390) | Jaffa audit | E1 | Split: NM-E03a, E03b | - | NF-13, NF-14, NF-07 |
| [NM-E03a](work-packets-gate2.md#nm-e03a-jaffa-audit-set-4-the-staff-family-and-the-no-set-jaffa) | Jaffa audit: set 4, the staff family and the no-set Jaffa | E1 | Done (#2130) | met | NF-13, NF-14, NF-07 |
| [NM-E03b](work-packets-gate2.md#nm-e03b-jaffa-audit-set-390) | Jaffa audit: set 390 | E1 | Done (#2130) | met | NF-13, NF-14 |
| [NM-E04](work-packets-e.md#nm-e04-goauld-and-lords-audit-ribbon) | Goa'uld and lords audit (ribbon) | E1 | Done (#2130) | met | NF-20, NF-13 |
| [NM-E05](work-packets-e.md#nm-e05-creatures-and-mechanicals-audit) | Creatures and mechanicals audit | E1 | Done (#2130) | met | NF-07, NF-13, NF-16 |
| [NM-E06](work-packets-e.md#nm-e06-pets-children-dummies-and-peaceful-variants-audit) | Pets, children, dummies and peaceful variants audit | E1 | Done (#2130) | met | NF-16, NF-13 |
| [NM-E19](work-packets-gate2.md#nm-e19-generated-headings-for-passive-and-lineup-rows-new) | Generated headings for passive and lineup rows (amended by [ruling 1](worknotes/NM-E19.md)) | E1c | Done (#2131; 241 passive and 82 lineup headings, 1410 the one (b2) row) | met | NF-13, NF-14 |
| [NM-E07](work-packets-e.md#nm-e07-placeholder-revalidation-and-missing-assignment-proposals-carried-nc-15) | Placeholder revalidation and missing-assignment proposals (carried NC-15) | E2 | Superseded 2026-12-01: re-sliced into NM-E07a..f ([work-packets-e2.md](work-packets-e2.md)) | - | NF-13, NF-14 |
| [NM-E07a](work-packets-e2.md#nm-e07a-nc-15-placeholder-revalidation-scripted) | NC-15 placeholder revalidation (scripted) | E2 | Done (#2137) | e2-integration cut (met) | NF-13, NF-14 |
| [NM-E07b](work-packets-e2.md#nm-e07b-jaffa-and-unas-defects-and-proposals) | Jaffa and Unas defects and proposals | E2 | Done (#2137) | e2-integration cut (met) | NF-13, NF-14 |
| [NM-E07c](work-packets-e2.md#nm-e07c-set-390-jaffa-defects-and-proposals) | Set-390 Jaffa defects and proposals | E2 | Done (#2137) | e2-integration cut (met) | NF-13, NF-14 |
| [NM-E07d](work-packets-e2.md#nm-e07d-humanoid-ranged-and-goauld-defects-and-proposals) | Humanoid ranged and Goa'uld defects and proposals | E2 | Done (#2137) | e2-integration cut (met) | NF-13, NF-14 |
| [NM-E07e](work-packets-e2.md#nm-e07e-creature-mechanical-pet-and-dummy-defects-and-proposals) | Creature, mechanical, pet and dummy defects and proposals | E2 | Done (#2137) | e2-integration cut (met) | NF-13, NF-14 |
| [NM-E07f](work-packets-e2.md#nm-e07f-roster-defect-and-proposal-register-index) | Roster defect and proposal register index | E2 | Done (#2137) | NM-E07a..e merged into e2-integration (met) | NF-13, NF-14 |
| [NM-E08](work-packets-e.md#nm-e08-apply-the-evidence-backed-roster-fixes-reserved) | Apply the evidence-backed roster fixes (reserved) | E2b | BlockedDecision (OD-8a..c) | E2 PR merged (met, #2137); OD-8a..c answered; spec at gate | NF-13, NF-14 |
| [NM-E11](work-packets-e3.md#nm-e11-roster-appearance-and-equipment-fixes) | Roster appearance and equipment fixes | E3 | BlockedDependency | E2 PR merged; NM-V03 and V04 done or recorded `Test blocked`; spec at gate | NF-13 |
| [NM-E12](work-packets-e3.md#nm-e12-roster-animation-and-event-binding-fixes) | Roster animation and event-binding fixes | E3 | BlockedDependency | E2 PR, C13a, C13b merged; NM-V03 and V04; spec at gate | NF-07, NF-08, NF-09 |
| [NM-E13](work-packets-e3.md#nm-e13-roster-effect-and-sound-fixes) | Roster effect and sound fixes | E3 | BlockedDependency | E2 PR merged; NM-V03 and V04; NM-C09b merged (r3d); spec at gate | NF-10, NF-11 |
| [NM-E14](work-packets-e3.md#nm-e14-roster-movement-and-targeting-fixes) | Roster movement and targeting fixes | E3 | BlockedDependency | E2 PR, B04 merged; NM-V03 and V04; spec at gate | NF-05, NF-06, NF-14 |
| [NM-E15](work-packets-e3.md#nm-e15-roster-combat-lifecycle-fixes) | Roster combat lifecycle fixes | E3 | BlockedDependency | E2 PR merged; NM-V03 and V04; spec at gate | NF-09, NF-15, NF-21 |
| [NM-F01](work-packets-f.md#nm-f01-debug-area-combat-spawn-registry) | Debug Area combat spawn registry | F1 | Done (#2103) | met | NF-22 |
| [NM-F02](work-packets-f.md#nm-f02-terrain-navmesh-and-cover-survey-of-candidate-test-areas) | Terrain, navmesh and cover survey of candidate test areas | F1 | Done (#2103) | met | NF-22, NF-14 |
| [NM-F07](work-packets-r3b.md#nm-f07-debug-area-chunk-objs-and-the-obstacle-pass) | Debug Area chunk OBJs and the obstacle pass | F1 | Done (#2108) | met | NF-22 |
| [NM-F03](work-packets-f.md#nm-f03-debug-area-layout-proposal-for-d-nm19) | Debug Area layout proposal (for D-NM19) | F1 | Done (#2112) | met | NF-22 |
| [NM-F04](work-packets-f.md#nm-f04-move-the-debug-area-spawns-gated-on-d-nm19) | Move the Debug Area spawns | F2 | Done (#2112) | met | NF-22 |
| [NM-F05](work-packets-f.md#nm-f05-aggro-overlap-and-on-navmesh-guard-for-debug-area-combat-spawns) | Aggro-overlap and on-navmesh guard for Debug Area combat spawns | F2 | Done (#2112) | met | NF-22 |
| [NM-F06](work-packets-f.md#nm-f06-teleport-commands-and-the-manual-test-route) | Teleport commands and the manual test route | F2 | Done (#2112) | met | NF-22 |
| [NM-G08](work-packets-r3c.md#nm-g08-regression-guards-player-death-and-release-several-attackers-seeded-cooldowns) | Regression guards: player death and Release, several attackers, seeded cooldowns | G0 | Done (#2109) | met | NF-21 |
| [NM-G01](work-packets-g.md#nm-g01-test-coverage-matrix) | Test coverage matrix | G1 | BlockedDependency | waves A-E, K1a, K1b, K2 merged | all |
| [NM-G02](work-packets-g.md#nm-g02-tester-checklist-handoff-18) | Tester checklist (handoff 18) | G1 | BlockedDependency | waves A-F, K1a, K1b, K2 merged | all |
| [NM-G03](work-packets-g.md#nm-g03-lab-run-integrated-client-measurements-l3-and-carried-lab-rows) | Lab run: integrated client measurements (L3 and carried lab rows) | G2 | BlockedDependency | waves A-E, K1a, K1b, K2 merged; NM-V01..V04 run; the user's yes at run time | all |
| [NM-G04](work-packets-g.md#nm-g04-tester-retest-carried-ny-52) | Tester retest (carried NY-52) | G2 | BlockedDependency | NM-G02 merged; a colo deploy with the campaign | all |
| [NM-G05](work-packets-g.md#nm-g05-lab-and-retest-fix-packets-reserved) | Lab and retest fix packets (reserved) | G2 | BlockedDependency | findings from NM-V01..V04, G03 or G04; each cut names its retest row | per finding |
| [NM-G06](work-packets-g.md#nm-g06-campaign-review) | Campaign review | G3 | BlockedDependency | every code wave merged | all |
| [NM-G07](work-packets-g.md#nm-g07-close-out) | Close-out (raises OD-7; status docs change here only) | G3 | BlockedDependency | NM-G06 `ship` or an accepted ruling | all |
| [NM-K11](work-packets-r3a.md#nm-k11-upk-patcher-capability-audit-re) | UPK patcher capability audit (RE) | K0 | Done (#2111, fixes #2114) | met | NF-07, NF-17, NF-19 |
| [NM-K14](work-packets-r3a.md#nm-k14-upk_patch-verify-patch-validation-command) | `upk_patch verify`: patch validation command | K0 | Done (#2111, fixes #2114) | met | NF-07, NF-17 |
| [NM-K12](work-packets-r3a.md#nm-k12-string-and-object-array-property-writes) | String and object-array property writes | K0 | Done (#2111, fixes #2114) | met | NF-07, NF-17 |
| [NM-K15](work-packets-r3a.md#nm-k15-struct-and-struct-array-property-writes) | Struct and struct-array property writes | K0 | Done (#2111, fixes #2114) | met | NF-07, NF-17 |
| [NM-K16](work-packets-r3a.md#nm-k16-depends-table-rewrite-for-packages-with-real-depends-lists) | Depends-table rewrite for packages with real depends lists | K0 | Done (#2111, fixes #2114) | met | NF-07, NF-17, NF-19 |
| [NM-K13](work-packets-r3a.md#nm-k13-export-creation-and-subtree-clone-in-packages-without-a-level) | Export creation and subtree clone in packages without a Level | K0 | Done (#2111, fixes #2114) | met | NF-07, NF-17, NF-19 |
| [NM-K17](work-packets-r3a.md#nm-k17-verify-check-7-the-depends-table) | `verify` check 7: the depends table | K0 | Done (#2111, fixes #2114) | met | NF-07, NF-17, NF-19 |
| [NM-K18a](work-packets-k18.md#nm-k18a-real-copies-round-trip-through-the-patcher) | Real copies round-trip through the patcher (D-NM33) | KV | Done (#2119) | met | NF-07, NF-17, NF-19 |
| [NM-K18d](work-packets-k18.md#nm-k18d-upk_patch-clone-subtree-a-verified-subtree-clone-from-the-command-line) | `upk_patch clone-subtree` from the command line | KV | Done (#2119) | met | NF-07, NF-17, NF-19 |
| [NM-K18b](work-packets-k18.md#nm-k18b-scalar-name-and-string-writes-on-a-real-twilla-copy) | Scalar, name and string writes on a real Twilla copy | KV | Done (#2119) | met | NF-07, NF-17, NF-19 |
| [NM-K18c](work-packets-k18.md#nm-k18c-array-struct-and-tail-writes-on-real-copies) | Array, struct and tail writes on real copies | KV | Done (#2119) | met | NF-07, NF-17, NF-19 |
| [NM-K18f](work-packets-k18.md#nm-k18f-actor-clone-and-host-splice-on-a-real-level-copy) | Actor clone and host splice on a real level copy | KV | Done (#2119) | met | NF-22 |
| [NM-K18e](work-packets-k18.md#nm-k18e-export-creation-and-subtree-clone-on-a-real-twilla-copy) | Export creation and subtree clone on a real Twilla copy | KV | Done (#2119) | met | NF-07, NF-17, NF-19 |
| [NM-K18g](work-packets-k18.md#nm-k18g-record-each-rows-real-copy-result-in-the-capability-table) | Record each row's real-copy result in the capability table | KV | Done (#2119) | met | NF-07, NF-17, NF-19 |
| [NM-K18-FU2](worknotes/waveKV.md#nm-k18-fu2-byte-write-on-a-real-twilla-copy) | Byte write on a real Twilla copy | KVF | Done (#2122) | met | NF-07, NF-17 |
| [NM-K18-FU6](worknotes/waveKV.md#nm-k18-fu6-changed-value-struct-write-on-a-real-cell-copy) | Changed-value struct write on a real cell copy | KVF | Done (#2122) | met | NF-07, NF-17 |
| [NM-K18-FU10](worknotes/waveKV.md#nm-k18-fu10-clone-objects-registers-every-cloned-root-kismet-object-with-its-parent-sequence) | clone-objects registers every cloned root Kismet object with its parent sequence | KVF | Done (#2122) | met | NF-22 |
| [NM-K18-FU12](worknotes/waveKV.md#nm-k18-fu12-clone-subtree---map) | `clone-subtree --map` | KVF | Done (#2122) | met | NF-07, NF-17, NF-19 |
| [NM-K18-FU14](worknotes/waveKV.md#nm-k18-fu14-verify-accepts-a-level-actor-list-splice) | `verify` accepts a Level actor-list splice | KVF | Done (#2122) | met | NF-22 |
| [NM-K18-FU15](worknotes/waveKV.md#nm-k18-fu15-the-remapper-passes-named-scalar-arrays) | The remapper passes named scalar arrays | KVF | Done (#2122) | met | NF-07, NF-17 |
| [NM-K18h](worknotes/waveKV.md#nm-k18h-record-the-kvf-results) | Record the KVF results (gate closed; U15 Sockets a Known limitation; U22 never tested) | KVF | Done (#2122) | met | NF-07, NF-17, NF-19 |
| [NM-K01](work-packets-k1.md#nm-k01-upk-property-writer-and-upk_patch-set-properties) | upk property writer and `upk_patch set-properties` | K1a | Done (#2105) | met | NF-07, NF-17 |
| [NM-K06](work-packets-k1.md#nm-k06-target-frame-pcall-lua-patch-d-nm11) | Target-frame pcall Lua patch (D-NM11) | K1a | Done (#2136; patch not lab-loaded or published) | met | NF-02 |
| [NM-K05](work-packets-k1.md#nm-k05-creature-cachednodenames-and-one-shot-activation-d-nm10) | Creature CachedNodeNames and one-shot activation (D-NM10) | K1a | BlockedDependency | NM-V00 result; patch id assigned (K01, C01, C03, C12, K14 merged and the K18 gate closed: met) | NF-07, NF-08, NF-09 |
| [NM-K04](work-packets-k1.md#nm-k04-titan-heart-and-base-effects-patch-d-nm8) | Titan Heart and base effects patch (D-NM8) | K1b | BlockedDependency | NM-D13 merged (met, #2195); patch id assigned | NF-17 |
| [NM-K02](work-packets-k1.md#nm-k02-titan-animtree-bodystances-idle-movement-and-attack-playback-d-nm24) | Titan AnimTree, BodyStances, idle, movement and attack playback (D-NM24) | K1b | BlockedDependency | wave K1a and D3 merged; patch id assigned | NF-17, NF-07 |
| [NM-K03](work-packets-k1.md#nm-k03-titan-hit-reactions-death-and-phase-presentation-d-nm24) | Titan hit reactions, death and phase presentation (D-NM24) | K1b | BlockedDependency | NM-K02 merged | NF-17, NF-08, NF-09 |
| [NM-K07](work-packets-k2.md#nm-k07-twilla-tree-topplayback-and-multipart-lifecycle-d-nm10) | Twilla Tree TopPlayback and multipart lifecycle (D-NM10) | K2 | BlockedDecision (OD-5 if its edit list leaves `MOB_TwillaTree.upk`; D22 candidate route O11e is outside it) and BlockedDependency | wave K1a merged; patch id assigned | NF-19 |
| [NM-K08](work-packets-k2.md#nm-k08-ancient-drone-81-animation-activation-d-nm10) | Ancient Drone 81 animation activation (D-NM10) | K2 | BlockedDependency | wave K1a merged; patch id assigned | NF-07, NF-09 |
| [NM-K09](work-packets-k2.md#nm-k09-later-client-defects-reserved-cut-per-patch) | Later client defects (reserved, cut per patch) | K3 | Rolling (OD-5 per `.upk` cut) | a new NM-C12 row or a client finding | per finding |
| [NM-K10](work-packets-k2.md#nm-k10-publish-a-campaign-patch-owner-signs-per-patch) | Publish a campaign patch (owner signs; per patch) | K3 | BlockedDecision (OD-6 per patch) | the patch merged and its lab-load passed; D-NM26 | per patch |
| [NM-A20](work-packets-r3b.md#nm-a20-target-frame-cause-fixes-reserved-cut-per-cause) | Target-frame cause fixes (reserved, cut per cause) | K3 | Rolling (each cut reported to the owner before shipping, D-NM29) | NM-A19 merged (met) | NF-02 |
| [NM-V01](work-packets-v.md#nm-v01-lab-checkpoint-cast-scheduling-aim-projectile-timing-and-player-melee) | Lab checkpoint: cast scheduling, aim, projectile timing and player melee (V01-5a uses item 2699 or 3325) | V1 | BlockedDecision (the user's lab yes; schedule with a test batch where possible, D-NM42) | wave A4 merged (met, #2135) | NF-01, NF-04, NF-11, NF-14 |
| [NM-V02](work-packets-v.md#nm-v02-lab-checkpoint-turning-spacing-cover-and-disengage) | Lab checkpoint: turning, spacing, cover and disengage | V2 | BlockedDependency | waves B2b and B2c merged; the user's yes at run time | NF-05, NF-06, NF-14, NF-21 |
| [NM-V03](work-packets-v.md#nm-v03-lab-checkpoint-client-patches-and-presentation-rows) | Lab checkpoint: client patches and presentation rows | V3 | BlockedDependency | waves K1a, C3 merged; the user's yes at run time | NF-02, NF-07, NF-08, NF-17 |
| [NM-V04](work-packets-v.md#nm-v04-lab-checkpoint-individual-npc-corrections-before-the-roster-rollout) | Lab checkpoint: individual NPC corrections before the roster rollout | V4 | BlockedDependency | waves D2, D3, K1b, K2 merged; NM-V03 done; the user's yes at run time | NF-15, NF-17, NF-19, NF-20 |
| [NM-E20](work-packets-r3d.md#nm-e20-locate-and-reconcile-the-312-template-inventory) | Locate and reconcile the 312-template inventory (r3d) | E2 | Done (#2137) | none | NF-13 |
| [NM-A24](work-packets-r3d.md#nm-a24-tick-burst-evidence-and-a-pinning-test) | Tick-burst evidence and a pinning test (r3d) | A6 | Done (#2159) | met | NF-01 |
| [NM-A25](work-packets-r3d.md#nm-a25-missed-tick-behaviour-conditional) | Missed-tick behaviour (conditional, r3d) | A6 | Done (#2187; option b, D-NM47; unit test; TEST ONLY / NOT TESTED LIVE) | NM-A24 merged (#2159), gate `open` (code reading only; colo read not run) | NF-01 |
| [NM-A26a](work-packets-r3d.md#nm-a26a-client-sequence-replay-cancellation-and-drop-thresholds-re) | Client sequence replay, cancellation and drop thresholds (RE, r3d) | A6 | Done (#2172) | met | NF-01, NF-08 |
| [NM-A26b](work-packets-r3d.md#nm-a26b-combatqueue-drain-mid-sequence-facing-and-the-unread-npc-scripts-re) | CombatQueue drain, mid-sequence facing and the unread NPC scripts (RE, r3d) | A6 | Done (#2175) | met | NF-01, NF-10 |
| [NM-A27](work-packets-r3d.md#nm-a27-exactly-one-source-sequence-per-witness-per-launch) | Exactly one Source sequence per witness per launch (r3d) | A6 | Done (#2181, test-only; case 3 picked up by A31) | met | NF-01, NF-08 |
| [NM-A31](work-packets-r3d.md#nm-a31-drop-an-npc-projectile-whose-caster-died-in-flight) | Drop an NPC projectile whose caster died in flight (r3d, NM-A27 ruling) | A6 | Done (#2183) | met (A27 #2181) | NF-01, NF-08 |
| [NM-C15a](work-packets-c4.md#nm-c15a-census-of-the-editor-download-asset-tree) | Census of the Editor-download asset tree (r3d) | C4 | Done (#2170) | met | NF-07, NF-10, NF-11 |
| [NM-C09b](work-packets-c4.md#nm-c09b-alternative-sound-sources-for-the-absent-rows) | Alternative sound sources for the absent rows (r3d) | C4 | Done (#2179) | met | NF-10, NF-11 |
| [NM-C13c](work-packets-c4.md#nm-c13c-animation-donors-hit-keys-and-ability-id-candidates) | Animation donors, hit keys and ability-id candidates (r3d) | C4 | Done (#2180) | met | NF-07, NF-11 |
| [NM-P01](work-packets-ad4a.md#nm-p01-deployment-provenance-of-the-2026-12-01-uat) | Deployment provenance of the 2026-12-01 UAT (ad4) | H0 | Done (#2143) | none | addendum 4 § 2-3 (provenance) |
| [NM-T01](work-packets-ad4a.md#nm-t01-client-remote-npc-yaw-path-filter-damping-clamp-and-cadence-re) | Client remote-NPC yaw path: filter, damping, clamp and cadence (RE) (ad4) | H0 | Done (#2143) | none | addendum 4 § 7 |
| [NM-T02](work-packets-ad4a.md#nm-t02-humanoid-turn-in-place-upper-body-lower-body-thresholds-re) | Humanoid turn-in-place: upper body, lower body, thresholds (RE) (ad4) | H0 | Done (#2143) | none | addendum 4 § 7.1 |
| [NM-T03a](work-packets-ad4a.md#nm-t03a-turning-capabilities-per-humanoid-species-registry) | Turning capabilities per humanoid species (registry) (ad4) | H0 | Done (#2143) | none | addendum 4 § 7.2 |
| [NM-T03b](work-packets-ad4a.md#nm-t03b-turning-capabilities-for-creatures-mechanicals-and-rooted-bodies-registry) | Turning capabilities for creatures, mechanicals and rooted bodies (registry) (ad4) | H0 | Done (#2143) | none | addendum 4 § 7.2 |
| [NM-T04](work-packets-ad4a.md#nm-t04-movement-and-rotation-integration-for-remote-pawns-re) | Movement and rotation integration for remote pawns (RE) (ad4) | H0 | Done (#2143) | none | addendum 4 § 7.3, § 9 |
| [NM-T05](work-packets-ad4a.md#nm-t05-yaw-trace-for-the-turning-scenarios-pinning-test) | Yaw trace for the turning scenarios (pinning test) (ad4) | H1 | Done (#2141) | none | addendum 4 § 7.4 |
| [NM-D29](work-packets-ad4a.md#nm-d29-rooted-bodies-never-turn-or-move-and-fire-in-any-direction-twilla) | Rooted bodies never turn or move, and fire in any direction (Twilla) (ad4) | H1 | Done (#2141) | none (D-NM35 default shipped) | addendum 4 § 2, § 14 |
| [NM-T08](work-packets-ad4a.md#nm-t08-older-yaw-path-docs-agree-with-nm-t01-and-nm-t04-docs) | Older yaw-path docs agree with NM-T01 and NM-T04 (docs) (ad4) | H1 | Done (#2157) | met | addendum 4 § 7 (wave-H0 ruling) |
| [NM-A28](work-packets-ad4a.md#nm-a28-tests-for-the-a4-synchronization-checks-her--92) | Tests for the A4 synchronization checks (her § 9.2) (ad4) | H1 | Done (#2144) | met (#2135) | addendum 4 § 9.2 |
| [NM-S01](work-packets-ad4b.md#nm-s01-original-state-transitions-and-aggro-presentation-re) | Original state transitions and aggro presentation (RE) (ad4) | H2 | Done (#2169) | met | addendum 4 § 8 |
| [NM-S02](work-packets-ad4b.md#nm-s02-aggro-presentation-registry) | Aggro presentation registry (ad4) | H2 | Done (#2174) | met | addendum 4 § 8 |
| [NM-A29](work-packets-ad4b.md#nm-a29-per-ability-execution-model-and-timing-source) | Per-ability execution model and timing source (ad4) | H2 | Done (#2142) | met | addendum 4 § 9 |
| [NM-A30](work-packets-ad4b.md#nm-a30-remaining-npc-abilities-and-scripts-rolling-batches) | Remaining NPC abilities and scripts (rolling batches) (ad4) | H2 | Rolling (cut per batch); batch A30-1 Done (#2178, docs only, read not run; next batches cut at their gate) | NM-A26b (met, #2175; A29 met); first batch A30-1 merged (#2178), rolling | addendum 4 § 9, § 16 |
| [NM-B14](work-packets-ad4b.md#nm-b14-tactical-roles-and-cover-per-role-research-continuation) | Tactical roles and cover, per role (research continuation) (ad4) | H2 | Done (#2161) | met | addendum 4 § 18 |
| [NM-D24](work-packets-ad4b.md#nm-d24-scavdog-76-dossier) | ScavDog 76 dossier (ad4) | H2 | Done (#2164) | met | addendum 4 § 12 |
| [NM-D26](work-packets-ad4b.md#nm-d26-beacon-the-intended-encounter-re) | Beacon: the intended encounter (RE) (ad4) | H3 | Done (#2162) | met | addendum 4 § 13 |
| [NM-D30](work-packets-ad4b.md#nm-d30-twilla-upper-body-and-vines-in-combat-re) | Twilla upper body and vines in combat (RE) (ad4) | H3 | Done (#2168) | met | addendum 4 § 14 |
| [NM-D31](work-packets-ad4b.md#nm-d31-ancient-drone-81-hover-locomotion-and-turning-re) | Ancient Drone 81: hover, locomotion and turning (RE) (ad4) | H3 | Done (#2167) | met | addendum 4 § 15 |
| [NM-D32](work-packets-ad4b.md#nm-d32-jaffa-family-dossier) | Jaffa family dossier (ad4) | H3 | Done (#2140) | met | addendum 4 § 16 |
| [NM-D33](work-packets-ad4b.md#nm-d33-horden-bounded-multi-tree-search) | Horden: bounded multi-tree search (ad4) | H3 | Done (#2163) | met | addendum 4 § 17 |
| [NM-O01](work-packets-ad4b.md#nm-o01-original-tagging-kill-credit-and-loot-re) | Original tagging, kill credit and loot (RE) (ad4) | H3 | Done (#2166) | met | addendum 4 § 10 |
| [NM-O04](work-packets-ad4c.md#nm-o04-per-observer-health-bar-colour-in-the-client-re) | Per-observer health-bar colour in the client (RE) (ad4) | H4 | Done (#2176) | met | addendum 4 § 11 |
| [NM-M01](work-packets-ad4c.md#nm-m01-per-npc-audit-method-template-and-contract-c17-adoption) | Per-NPC audit method, template and contract C17 adoption (ad4) | H4 | Done (#2160) | met | addendum 4 § 5, § 20 |
| [NM-M02](work-packets-ad4c.md#nm-m02-integrated-per-npc-completion-matrix) | Integrated per-NPC completion matrix (ad4) | H4 | Done (#2171) | met | addendum 4 § 20, § 21 |
| [NM-M03](work-packets-ad4c.md#nm-m03-mandatory-scenario-matrix-her--201) | Mandatory scenario matrix (her § 20.1) (ad4) | H4 | Done (#2186; docs only) | NM-M01 merged (#2160, met) | addendum 4 § 20.1 |
| [NM-F08](work-packets-ad4c.md#nm-f08-realistic-encounter-site-registry) | Realistic encounter site registry (ad4) | H4 | Done (#2165) | met | addendum 4 § 19 |
| [NM-C15b](work-packets-ad4c.md#nm-c15b-historical-client-census-beyond-the-editor-download-tree) | Historical-client census beyond the Editor-download tree (ad4) | C4 | Done (#2185; docs only, read only) | NM-C15a merged (#2170, met) | addendum 4 § 6 |
| [NM-T06](work-packets-ad4c.md#gated-packets-h5-cut-or-re-specced-at-their-gate) | Turning fix specification (gate) (ad4) | H5 | BlockedDependency | NM-P01, T01..T04, T08 merged; D-NM34 | addendum 4 § 7 |
| [NM-T07](work-packets-ad4c.md#gated-packets-h5-cut-or-re-specced-at-their-gate) | Turning implementation (gate) (ad4) | H5 | BlockedDependency | NM-T06; D-NM34 | addendum 4 § 7 |
| [NM-S03](work-packets-ad4c.md#gated-packets-h5-cut-or-re-specced-at-their-gate) | Aggro presentation implementation (gate) (ad4) | H5 | BlockedDependency | NM-S02; D-NM39 | addendum 4 § 8 |
| [NM-D25](work-packets-ad4c.md#gated-packets-h5-cut-or-re-specced-at-their-gate) | ScavDog implementation list (gate) (ad4) | H5 | BlockedDependency | NM-D24, T04, V00 | addendum 4 § 12 |
| [NM-D27](work-packets-ad4c.md#gated-packets-h5-cut-or-re-specced-at-their-gate) | Beacon reconstruction specification (gate) (ad4) | H5 | BlockedDependency | NM-D26, A12b-4; D-NM40 | addendum 4 § 13 |
| [NM-D28](work-packets-ad4c.md#gated-packets-h5-cut-or-re-specced-at-their-gate) | Beacon reconstruction (gate) (ad4) | H5 | BlockedDependency | NM-D27 | addendum 4 § 13 |
| [NM-D34](work-packets-ad4c.md#gated-packets-h5-cut-or-re-specced-at-their-gate) | Per-NPC audits, rolling (gate) (ad4) | H5 | Rolling (one NPC per packet): Titan 79 Done (#2191), Fighter 78 Done (#2193); next Ashrak; follow-ups below. Docs only, nothing tested in the game or lab | NM-M01 | addendum 4 § 5, § 22 P4 |
| NM-D35 | A rooted body holds no cover slot at spawn (D-NM48) | H5 | Done (#2188; unit test in `detector_tests/cover.rs`; TEST ONLY / NOT TESTED LIVE) | none | NF-14 |
| [NM-D34-79a](work-packets-ad4c.md#nm-d34-follow-ups-rule-11-amendments) | The Titan dossier matches the server code | TF1 | Done (#2192, wave TF1 PR; docs only) | NM-D34 Titan merged (#2191) | NF-17 |
| [NM-D34-79b](work-packets-ad4c.md#nm-d34-follow-ups-rule-11-amendments) | Titan client-data scan | TF1 | Done (#2192; docs only, `re/titan-client-data-scan.md`) | NM-D34 Titan merged | NF-17 |
| [NM-D34-79c](work-packets-ad4c.md#nm-d34-follow-ups-rule-11-amendments) | Titan asset re-verify | TF1 | Done (#2192; docs only, `re/titan-asset-reverify.md`) | NM-D34 Titan merged | NF-17 |
| [NM-D34-79e-1](work-packets-ad4c.md#nm-d34-follow-ups-rule-11-amendments) | Titan phase-effect carrier (RE; verdict R2, server-only) | TF1 | Done (#2192; docs only, `re/titan-phase-effects.md`) | NM-D34 Titan merged | NF-17 |
| [NM-D34-79f](work-packets-ad4c.md#nm-d34-follow-ups-rule-11-amendments) | Titan dossier sync | TF1 | Done (#2192; docs only) | 79a, 79b, 79c, 79e-1 merged (met) | NF-17 |
| [NM-D34-79d](work-packets-ad4c.md#nm-d34-follow-ups-rule-11-amendments) | Straegis original data re-verify (Titan and Fighter) | TF2 | Done (#2194; docs only, `re/straegis-original-data.md`) | NM-C15b merged (met, #2185) | NF-17 |
| [NM-D34-79e-2](work-packets-ad4c.md#nm-d34-follow-ups-rule-11-amendments) | Titan damaged-phase effects, implementation (route R2, server-only; 79e-2a data, 79e-2b server) | TF2 | Done (#2196, merged server-only; TEST ONLY / NOT TESTED LIVE; lab rows L1-L9 owed, need the user's yes) | 79e-1 merged (met) | NF-17 |
| [NM-D34b-F1..F4](work-packets-ad4c.md#nm-d34-follow-ups-rule-11-amendments) | Straegis Fighter 78 dossier | D34-Fighter | Done (#2193; docs only) | NM-D34 Titan merged (met) | NF-07 |
| [NM-O02](work-packets-ad4c.md#gated-packets-h5-cut-or-re-specced-at-their-gate) | Encounter ownership design (gate) (ad4) | H5 | BlockedDependency | NM-O01; D-NM36, D-NM37 | addendum 4 § 10 |
| [NM-O03](work-packets-ad4c.md#gated-packets-h5-cut-or-re-specced-at-their-gate) | Ownership implementation (gate) (ad4) | H5 | BlockedDependency | NM-O02; D-NM36, D-NM37 | addendum 4 § 10 |
| [NM-O05](work-packets-ad4c.md#gated-packets-h5-cut-or-re-specced-at-their-gate) | Health-bar colour implementation (gate) (ad4) | H5 | BlockedDependency | NM-O04, O03; D-NM38, D-NM29 | addendum 4 § 11 |
| [NM-V05](work-packets-ad4c.md#nm-v05-scavdog-proof-run) | ScavDog proof run (ad4) | V5 | BlockedDependency | NM-D25 packets, V00; the user's lab yes | addendum 4 § 12 |
| [NM-V06](work-packets-ad4c.md#nm-v06-two-client-ownership-and-health-bar-run) | Two-client ownership and health-bar run (ad4) | V6 | BlockedDependency | NM-O03, O05; the user's lab yes | addendum 4 § 10, § 11 |
| [NM-V07](work-packets-ad4c.md#nm-v07-client-visible-turning-grid) | Client-visible turning grid (ad4) | V7 | BlockedDecision | the user's lab yes (baseline); NM-T07 (after-run) | addendum 4 § 7.4 |
| [NM-Q01](work-packets-final.md#nm-q01-test-readiness-queue-and-the-gameplay-test-handoff-template) | Test-readiness queue and the gameplay test-handoff template (final) | J0 | Done (#2147) | met | directive § 19-21 |
| [NM-Q02](work-packets-final.md#nm-q02-the-24-hour-checkpoint-template-and-the-first-record) | The 24-hour checkpoint template and the first record; then rolling (final) | J0 | Done (#2152) | met | directive § 23 |
| [NM-H01](work-packets-final.md#nm-h01-historical-developer-evidence-registry) | Historical developer evidence registry (final) | J0 | Done (#2148; follow-ups H01b, H01c, H01d #2158) | met | directive § 3-5 |
| [NM-H02](work-packets-final.md#nm-h02-sound-propagation-observer-timing-and-the-double-delay-audit-re) | Sound propagation, observer timing and the double-delay audit (RE, final) | J0 | Done (#2151) | met | directive § 7 |
| [NM-H04a](work-packets-final.md#nm-h04a-group-tactics-and-encounter-coordination-re) | Group tactics and encounter coordination (RE, final) | J0 | Done (#2149) | met | directive § 6.1 |
| [NM-H04b](work-packets-final.md#nm-h04b-directional-cover-cover-modifiers-and-the-cover-indicator-re) | Directional cover, cover modifiers and the cover indicator (RE, final) | J0 | Done (#2150) | met | directive § 6.2 |
| [NM-H03](work-packets-final.md#nm-h03-combat-engagement-music-system-re) | Combat Engagement Music system (RE, final) | J1 | Done (#2156) | met | directive § 8 |
| [NM-H05](work-packets-final.md#nm-h05-the-role-of-focus-in-combat-re) | The role of Focus in combat (RE, final) | J1 | Done (#2154) | met | directive § 6.3 |
| [NM-H06a](work-packets-final.md#nm-h06a-straegis-articulation-per-npc-re) | Straegis articulation per NPC (RE, final) | J1 | Done (#2153) | met | directive § 9 |
| [NM-H06b](work-packets-final.md#nm-h06b-identify-the-mechanical-unfolding-robot-re) | Identify the mechanical unfolding robot (RE, final) | J1 | Done (#2155) | met | directive § 9 |
| [NM-H03b](work-packets-final.md#wave-j2-gated) | Engagement music restoration (gate, final) | J2 | Done (#2182, server-only engagement music, default off) | met | directive § 8 |
| [NM-H04c](work-packets-final.md#wave-j2-gated) | Group tactics and directional cover specification (gate, final) | J2 | Done (#2173) | met | directive § 6.1, 6.2 |
| [NM-Q03](work-packets-final.md#wave-j2-gated) | Mechanical completion-mapping check (gate, final) | J2 | Done (#2177) | met | directive § 10 |

## Waves

Each wave ships as one PR from its integration branch (D-NM18); details in [work-packets.md § Waves and shipping](work-packets.md#waves-and-shipping). Several early waves shipped together in one PR (#2103, #2105), and some waves shipped in parts as their packets closed; the State column names the PRs. Branch names below are the ones git shows; the `nm-<wave>-int` worktree names of the design were not always used.

| Wave | Packets | Scope | Starts after | Integration branch (worktree) | Merge order into it | State (2026-12-01) |
|---|---|---|---|---|---|---|
| A1 | 6 | P0 investigations and shared trace | campaign docs PR merged | `npc-combat-master/a1-integration` (`int-a1`) | NM-A06, then NM-A01..A05 | Done: #2103 (A01, A03..A06), #2105 (A02) |
| A2 | 3 | P0 client RE (docs only) | campaign docs PR merged | `npc-combat-master/a2-integration` (`int-a2`) | NM-A07..A09 | Done: #2105 |
| A3 | 6 | Aim gate, its follow-ups and scenarios; the pipeline doc | A1, A2, B2 and R1 merged; G0 merged | `npc-combat-master/a3-integration` | NM-A10, A10b, A10c, A18; A14 | Done: #2120 (A10, A10b, A10c, A18), #2126 (A14); A13 closed at gate |
| A5 | 2 | Player melee fix and the Beacon cleanup rows (gate specs 1) | R1 and R2 merged | per gate-specs-1 | NM-A11, A12a | Done: #2127 |
| A12b | 7 | Beacon beam end: dry run, checker fix, rerun, client patch, seed guard, lab-load, owner report (OD-10) | OD-10 approved (2026-12-01) | `npc-combat-master/a12b-integration` (`a12b-integration`, 4f2e69db7); packet branches `a12b1-beacon-patch-recon`, `a12b1a-lookuptable-scalar`, `a12b1b-beacon-patch-rerun`, `a12b2-beacon-patch-build`, `a12b3-beacon-beam-guard` | NM-A12b-1, A12b-1a, A12b-3, A12b-1b, A12b-2, then A12b-5 (A12b-4 is a lab run, no commit) | In flight: A12b-1, 1a, 1b, 3 merged into it; A12b-2 in review (68198a3eb); wave review, then A12b-4 (BD-3); one PR after A12b-4 passes |
| R1 | 6 | Review-3 investigations (docs only) | review-3 amendment merged | `npc-combat-master/r1-integration` | NM-A21, A19, A22, B10, D20, D21 | Done: #2107 |
| R2 | 2 | Beacon emitter end, Twilla top-tree callers (docs only) | R1 merged | `npc-combat-master/r2-integration` | NM-A23, then D22 | Done: #2110 |
| R3 | 1 | The three Twilla ComponentSlotAttachment links (docs only) | R2 merged | branch `npc-combat-master/d23-twilla-slot-links` (`nm-d23`) | NM-D23 | Done: #2113 |
| A4 | 3 | Per-ability cast scheduling and projectile travel (D-NM5, D-NM6) | A3 merged; NM-C08 merged | `npc-combat-master/a4-integration` (`a4-integration`, fb6181b03) | NM-A16, A17, A15 (all merged into it) | Done: #2135 |
| A6 | 5 | Synchronization follow-ups (r3d): tick-burst evidence and conditional fix, client sequence RE, one sequence per witness | none (A24, A26a, A26b); A27 after the A4 PR; A25 after A24's gate opens | `npc-combat-master/a6-integration` (`nm-a6-int`, not cut) | NM-A26a, A26b, A24, A27, A31, then A25 | A24 #2159, A26a #2172, A26b #2175, A27 #2181, A31 #2183 Done; A25 Ready (gate open per #2159) |
| B1 | 5 | Turn-rate core, collision RE, movement investigations | campaign docs PR merged | `npc-combat-master/b1-integration` (`int-b1`) | NM-B01, B03, B05, B06, B08 | Done: #2103 |
| B2 | 2 | Turn-rate callers, appearance-proxy size RE | B1 and G0 merged | `npc-combat-master/b2-integration` | NM-B02, B09 | Done: #2116 |
| B2b | 2 | Convergence and hold-distance investigations | B1 merged | `b2b-integration` (`b2b-integration`, ec154176b) | NM-B11, B13 | Done (#2189) |
| B2c | 4 | Body radius, NID cover fix (engagement band; fire while walking when facing, D-NM7), spacing fix | B2 merged; B04 OD-4; B12 also B04, B11, B13 and OD-3 at its gate | `npc-combat-master/b2c-integration`, cut by `ops` from origin/main, not the stale `b2-integration` (not in any ref yet: unverified) | NM-B07a, B07b, then B04, then B12; one PR | B07a, B07b Done: #2138; B04 OD-4; B12 after B04 and OD-3 |
| C1 | 9 | One-shot route and binding registry (docs only); C06a and its follow-up | campaign docs PR merged | `npc-combat-master/c1-integration` (`c1-integration`) | NM-C01..C06, then C06a, C06a-FU1 | Done: #2103 (C05, C06), #2105 (C01, C02, C04), #2124 (C03, C06a, C06a-FU1, with E01) |
| C2 | 7 | Projectile, sound, death RE; hit coverage; patch register; optional player Abilities RE | C1 merged (C12, C06b); A1 merged (C11) | `npc-combat-master/c2-integration`, then `c2b-integration` | NM-C08, C11; C07, C09, C10; C12; C06b if scheduled | Done: #2117 (C08, C11), #2125 (C07, C09, C10), #2129 (C12); C06b Optional |
| V0 | 2 | Early one-shot route rows and lab probe (D-NM28) | C1 merged | `npc-combat-master/v0-integration` (`v0-integration`, 16fab1d9c) | NM-C14a, then V00 (lab run) | Shipped-unmerged: PR 1, open now; V00 after it merges and the user's yes |
| C3 | 3 | Presentation rows (C13 split into C13a and C13b); C14 | C1 merged; C14 also a C01 route or wave K1a, and V0 graded | `npc-combat-master/c3-integration` (`nm-c3-int`, f9a72f426) | NM-C13a, C13b; C14 later | Done: #2132 (C13a, C13b); C14 rides a later C3b PR |
| C4 | 3 | Editor-download census, alternative sound sources, animation donors and hit keys (r3d; docs only) | none (C15a); C09b and C13c after C15a | `npc-combat-master/c4-integration` (`nm-c4-int`, not cut) | NM-C15a, then C09b and C13c | C15a #2170, C09b #2179, C13c #2180 Done; C15b Ready |
| D1 | 7 | Per-NPC investigations and the NM-D05 follow-up | campaign docs PR merged | `npc-combat-master/d1-integration` (`int-d1`) | NM-D01..D06, then D05-F1 | Done: #2103 (D03..D05), #2105 (D01, D02, D06), #2121 (D05-F1) |
| D2 | 6 | Per-NPC fixes: D11, D09a, D07, D10 (D09b closes with no rows; D08 follows A12b-2) | C3 PR on main (D07; met, #2132); A4 PR merged before the D2 PR (D10 timing) | `npc-combat-master/d2-integration` (not cut) | NM-D11, D09a, D07, then D10 | D12 done in #2105; D11, D09a, D07, D10, D09b Done in #2190 (NOT tested live) |
| D3 | 7 | Per-NPC fixes, gated | D1 and D2 merged | `npc-combat-master/d3-integration` (not cut) | NM-D13, D14, D18, D15, D17, D19 (D16 closed no-op; D08 joins if A12b-2 merged by then) | D13 and D14 Done in #2195 (NOT tested live; D13 beam presentation lab rows owed); D18 blocked (evidence, lab gate); D15 OD-2; D17 after K08; D19 BlockedEvidence |
| E0 | 2 | Roster owner register and its coverage check | campaign docs PR merged | `npc-combat-master/e0-integration` | NM-E09, then E10 | Done: #2105 (E09), #2118 (E10) |
| E0b | 3 | Roster source reconciliation, passive sub-dispositions, coverage check | E0 merged | `npc-combat-master/e0b-integration` | NM-E16, E17, E18 | Done: #2128 |
| E1 | 7 | Roster audit (docs only; E03 split) | C1 and E0 merged | `npc-combat-master/e1-integration` (remote only now) | NM-E01, then E02, E03a, E03b, E04..E06 | Done: #2124 (E01), #2130 (E02..E06) |
| E1c | 1 | Generated passive and lineup headings (`--require-audits` exits 0) | E0b and E1 PRs merged | none: branch `npc-combat-master/e19-lineup-passive-headings` (`nm-e19`, 7faa1ae18) is the PR | NM-E19 | Done: #2131 |
| E2 | 7 | NC-15 revalidation, roster defect routing and ability proposals (NM-E07a..f); the 312-inventory search (NM-E20, r3d) | E1 and E0b merged | `npc-combat-master/e2-integration` (cut, 77856b5d4; `ops` commits work-packets-e2*.md on it) | NM-E07a..e and E20 (any order), then E07f; one PR | Done: #2137 |
| E2b | 1 | Evidence-backed ability fixes | E2 merged; OD-8a..c answered | own branch, own PR | NM-E08 (spec at gate) | BlockedDecision |
| E3 | 5 | Roster fixes per category | E2, C3 and D2 merged (does not wait for E2b); NM-V03 and V04 done or `Test blocked`; each spec at gate | `npc-combat-master/e3-integration` (not cut) | NM-E11..E15 | BlockedDependency |
| F1 | 4 | Debug Area registry, survey, chunk-OBJ obstacle pass, layout proposal | campaign docs PR merged | `npc-combat-master/f1-integration` (`int-f1`) | NM-F01, F02, F07, F03 | Done: #2103 (F01, F02), #2108 (F07), #2112 (F03) |
| F2 | 3 | Debug Area moves, guard, test route | F1 merged and D-NM19 | `npc-combat-master/f2-integration` | NM-F04..F06 | Done: #2112 |
| K0 | 7 | UPK patcher capability audit and operations (D-NM27) | review-3 amendment merged | `npc-combat-master/k0-integration` (`k0-integration`) | NM-K11, K14, K12, K15, K16, K13, K17 | Done: #2111, review fixes #2114 |
| KV | 7 | The patcher on real client copies (D-NM33; offline) | PR #2114 merged | `npc-combat-master/kv2-integration` | NM-K18a, K18d, K18b, K18c, K18f, K18e, K18g | Done: #2119 |
| KVF | 7 | Fix packets for the KV `failed` rows (`worknotes/waveKV.md`) | the KV PR merged and the ruling written | `kvf-integration` (remote only) | NM-K18-FU14, FU10, FU15, FU12, FU2, FU6, then K18h | Done: #2122; **gate NM-K18 closed** (U15 Sockets a Known limitation; f-actor checks need `--expect`; U22 never tested) |
| K1a | 3 | `.upk` property writer; target-frame and creature patches (D-NM10, D-NM11) | K01 done; K06 now; K05 after NM-V00 | `npc-combat-master/k1a-integration` (not cut) | NM-K01, K06, K05 | K01 done (#2105); K06 done (#2136; not lab-loaded); K05 after V00 |
| K1b | 3 | Titan patches (D-NM8, D-NM24) | K1a and D3 merged (K04 needs NM-D13) | `npc-combat-master/k1b-integration` (not cut) | NM-K04, K02, K03 | BlockedDependency |
| K2 | 2 | Twilla and Ancient Drone patches | K1a merged; OD-5 if K07's edit list leaves the Twilla package | `npc-combat-master/k2-integration` (not cut) | NM-K07, K08 | BlockedDependency; K07 may need OD-5 |
| K3 | 3 (rolling) | Later client defects, target-frame cause fixes and publishing | per cut; K10 per patch after its lab-load | none of its own | each K09 or A20 cut; K10 per patch | Rolling; nothing cut yet |
| V1 | 1 | Lab checkpoint: scheduling, aim, projectile timing, melee (D-NM25) | A3 and A4 merged; lab yes | `npc-combat-master/v1-integration` | NM-V01 | after the A4 PR |
| V2 | 1 | Lab checkpoint: turning, spacing, cover, disengage | B2b and B2c merged; lab yes | `npc-combat-master/v2-integration` | NM-V02 | BlockedDependency |
| V3 | 1 | Lab checkpoint: client patches and presentation rows | K1a and C3 merged; lab yes | `npc-combat-master/v3-integration` | NM-V03 | BlockedDependency |
| V4 | 1 | Lab checkpoint: per-NPC corrections | D2, D3, K1b and K2 merged; NM-V03 done; lab yes | `npc-combat-master/v4-integration` | NM-V04 | BlockedDependency |
| G0 | 1 | § 15 regression guards | review-3 follow-up merged | `npc-combat-master/g0-integration` | NM-G08 | Done: #2109 |
| G1 | 2 | Coverage matrix and tester checklist | waves A-F, G0, K1a, K1b and K2 merged | `npc-combat-master/g1-integration` | NM-G01, G02 | BlockedDependency |
| G2 | 3 | Final lab run, tester retest, fix packets | G1, E3, K1b and K2 merged; V1-V4 run; lab yes; colo deploy | `npc-combat-master/g2-integration` | NM-G03, G04, then G05 | BlockedDependency |
| G3 | 2 | Campaign review and close-out | G2 done | `npc-combat-master/g3-integration` | NM-G06, then G07 | BlockedDependency |
| H0 | 6 | Provenance and turning research (addendum 4, P0; docs and RE) | now | `npc-combat-master/h0-integration` | NM-P01, T01, T02, T03a, T03b, T04 | Done: PR #2143 |
| H1 | 4 | Yaw trace pins, rooted bodies, A4 synchronization tests | T05, D29 now; A28 after #2135; T08 after H0 merges | `npc-combat-master/h1-integration` (T05, D29); A28 and T08 each their own PR | NM-T05, D29; A28; T08 | T05, D29 Done: #2141; A28 Done: #2144; T08 Done: #2157 |
| H2 | 6 | State and aggro presentation, ability execution registry, tactics, ScavDog dossier | S01, B14, D24 now | one PR per packet | NM-S01, S02, A29, A30, B14, D24 | A29 Done (#2142); S01 #2169, S02 #2174, B14 #2161, D24 #2164 Done; A30 rolling (A30-1 #2178) |
| H3 | 6 | Beacon, Twilla, Drone, Jaffa, Horden, ownership evidence | D32 after #2137 | one PR per packet | NM-D26, D30, D31, D32, D33, O01 | D32 Done (#2140); D26 #2162, D30 #2168, D31 #2167, D33 #2163, O01 #2166 Done |
| H4 | 5 | Audit method, completion and scenario matrices, health-bar RE, realistic sites | M02 after M01 and #2137; M03 after M01 | one PR per packet | NM-O04, M01, M02, M03, F08 | O04 #2176, M01 #2160, M02 #2171, F08 #2165 Done; M03 Ready |
| H5 | 10 | Gated: turning fix, aggro presentation, ScavDog, Beacon, rolling audits, ownership, health bars | each at its gate | each ships alone | NM-T06, T07, S03, D25, D27, D28, D34, O02, O03, O05 | BlockedDependency |
| V5-V7 | 3 | Lab runs: ScavDog proof, two-client ownership and health bars, turning grid | the user's yes per run, a lease, and each run's inputs | results PR per run | NM-V05, V06, V07 | BlockedDependency / BlockedDecision |
| J0 | 6 | Test-readiness queue, checkpoints, historical evidence, sound propagation, group tactics, directional cover (final directive; docs and RE) | now (Q02 after Q01) | one PR per packet | NM-Q01, then Q02; H01, H02, H04a, H04b any order | Done (#2147..#2152) |
| J1 | 4 | Engagement music, Focus, Straegis articulation, the unfold robot (RE) | now, as slots free after J0; behind the T and A tracks | one PR per packet | any order | Done (#2153..#2156, H01b+c+d #2158) |
| J2 | 3 | Gated: music restoration, tactics and cover specification, completion-mapping check | each at its gate | each ships alone | NM-H03b, H04c, Q03 | Done (H03b #2182, H04c #2173, Q03 #2177) |

Wave C4 also takes NM-C15b (addendum 4); its merge order becomes C15a, C15b, C09b, C13c. Waves H0-H5 and V5-V7: [work-packets-ad4a.md § Priorities and waves](work-packets-ad4a.md#priorities-and-waves). Waves J0-J2: [work-packets-final.md § Waves](work-packets-final.md#waves).

## Cleanup (listed only; nothing was removed)

Each item goes to `ops` with the user's or orchestrator's go; retire with `rm-worktree.ps1`, never `git worktree prune`. **Do not touch `nm-b06` or `nm-f07` without approval.**

- Worktrees whose work is merged and not retired: `c1-integration`, `c2b-integration`, `int-a2`, `k0-integration`, `nm-a11`, `nm-a12a`, `nm-a14`, `nm-c03`, `nm-c06a`, `nm-c07`, `nm-c09`, `nm-c10`, `nm-d16`, `nm-d23`, `nm-e01`, `nm-gate-specs` (detached at 4a2a98e99), and since #2131 and #2132 `nm-c13a`, `nm-c13b`, `nm-c3-int` and `nm-e19`.
- Retire after their PRs merge: `nm-c14a`, `v0-integration` (V0); `nm-a15`, `nm-a16`, `nm-a17`, `a4-integration` (A4); `nm-b11`, `nm-b13`, `b2b-integration` (B2b); `nm-d11`, `nm-d09a` (D2); `a12b-integration`, `nm-a12b1`, `nm-a12b1a`, `nm-a12b1b`, `nm-a12b2`, `nm-a12b3` (A12b); `e2-integration`, `nm-e07a`..`nm-e07f` and `nm-e20` with their branches (E2); `nm-b07` and later `nm-b07b` (B2c); `nm-d07` (D2); this ledger worktree `nm-ledger3` after its commit ships (`nm-ledger2` too, if #2133's worktree is still registered; unverified).
- Retire now (superseded by the E07 re-slice): worktree `nm-e07` and its local branch `npc-combat-master/e07-npc-e07` (at 77856b5d4, clean, no commits), with `ops` rm-worktree on the user's go.
- Folders under `.claude/worktrees/` that git does not list: `a3-integration`, `nm-f03` (unverified whether they hold anything).
- Local branches with no open work: `b2-integration-6ac8c4a5a`, `nm-d05f1-sync-main`, `ops-origin-main-sync`, `npc-combat-master/e0-integration`, `npc-combat-master/k18b-scalar-name-string-writes`, `npc-combat-master/k18c-array-struct-tail-writes`.
- Remote branches of merged waves: `origin/kvf-integration`, `origin/npc-combat-master/kv2-integration`, `origin/npc-combat-master/wave1-integration`, `origin/npc-combat-master/c12-client-patch-register`, `origin/npc-combat-master/e1-integration`.
- Worker reports committed on main (should have been dropped before their PRs): `.claude/reports/npc-combat-master/NM-A10c-coder.md`, `NM-D05-F1-queuefix.md`, `NM-E10-ruling-1.md`, `NM-K16-coder.md`.
