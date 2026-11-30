# Lomiada review 3 (2026-11-30): disposition of every point

> Type: ruling note (architect). Review: "NPC Combat Master Campaign, Updated Progress Review and Recommendations", against main 0c2a641ec (PR #2105). Decision: D-NM30 in [README.md](../README.md#decisions). Packets: [work-packets-r3a.md](../work-packets-r3a.md), [work-packets-r3b.md](../work-packets-r3b.md), [work-packets-r3c.md](../work-packets-r3c.md). Sub-point tables for §§ 7, 10, 11, 13, 14 and 15: [lomiada-review-3-subpoints.md](lomiada-review-3-subpoints.md). Owner decisions: [owner-decisions.md](../owner-decisions.md).

## Follow-up of 2026-11-30

Lomiada accepted the NM-C01 correction (§ 2.3): the route stays STRONGLY INFERRED until NM-V00 or NM-C14 verifies it live. She asked for an explicit disposition, with reasoning, for every point, including §§ 7, 10, 11, 13, 14 and 15. This note gives one. Where an existing spec already covers a point, the row names that spec and says why it is enough. Where a spec does not cover it, the row names the new packet or amendment in [work-packets-r3c.md](../work-packets-r3c.md).

The review text itself is not committed in the repo. This map is built from the points as the first answer recorded them, checked against the master handoff (`evidence/lomiada-master-handoff-2026-11-29.txt`, §§ 8, 12, 13 and 15). Those handoff lists are the sub-points the review refers back to.

## Dispositions

- **accepted**: taken as written.
- **amended**: taken with a correction or a different mechanism.
- **covered**: an existing packet or contract already does it; the row names it and says why.
- **new work**: a new packet or a new amendment.
- **rejected**: the evidence contradicts it.

Nothing is rejected. Two points are amended (§§ 2.3 and 6). Review 3 adds 22 packets in total: 18 in the first answer and 4 in this follow-up (NM-B11, B12, B13 and G08).

| § | Point | Disposition | Reasoning | Covered by |
|---|---|---|---|---|
| 1 | Overall: the foundation is good, but combat is not complete | accepted | Agrees with the ledger. Nothing in the folder is live-verified, and 92 of 334 UAT rows FAIL. | No packet. Status docs change once, in NM-G07 (dispatch rule 9). |
| 2.1 | Campaign structure: waves, packets, gates | accepted | No change requested. | [work-packets.md](../work-packets.md) dispatch rules 1-12. |
| 2.2 | Shared infrastructure: trace rows, investigation tests, the Debug Area harness | accepted | No change requested. Wave 1 (#2103) merged it. | NM-A01, A06; `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/`. |
| 2.3 | The creature route is "a tree-searching one-shot operation" | **amended**; follow-up accepted | Op 1412 (`Sing_Target`) has `bSearchAnimTree` False. The route is op #1444 of `KIS-abilities_human.KIS-superAbilityGeneral`, fed by `animMode=1` and `oneShotAnim=<clip>`; #1444 itself has `bSearchAnimTree` True (ORIGINAL CLIENT VERIFIED, export census). The route as a whole is STRONGLY INFERRED: the Switch link and `FUN_00d02140` are not decompiled, and nothing has run live. Lomiada accepted this on 2026-11-30. | `re/oneshot-route.md` §§ 2-4; NM-C06a corrects `hit-reaction-pipeline.md` § NY-53a; NM-V00 tests the route live (D-NM28). |
| 2.4 | Patch tooling exists: the property writer, built patches | accepted | NM-K01 is on main (#2105). The review's caveat is § 3. | NM-K01; wave K0. |
| 2.5 | Inventory and roster are in place | accepted, with the § 12 caveat | The register is complete for today's seeds only; § 12 widens it. | NM-E09, E10; wave E0b. |
| 2.6 | Per-NPC RE is thorough | accepted | No change requested. | Wave D1, R1. |
| 2.7 | Evidence discipline: classes and labels | accepted | Contract C2 keeps it. § 15 adds the milestone ladder. | C2, C15, C16. |
| 3 | P0: the patcher needs more than it can do; D-NM27 must not close as "clone exports" | accepted | The Titan, Drone and Twilla edits need string, struct, struct-array and object-array writes, and export creation without a `Level`. Wave K0 audits and builds these. D-NM27 is ruled per operation, never wholesale. The capability audit is now also a campaign-neutral reference (see the last section). | Wave K0 (NM-K11..K15); r3a § D-NM27 ruling rule; [docs/engine/upk-patcher-capabilities.md](../../../engine/upk-patcher-capabilities.md). |
| 4 | P0: per-class timing; A15-A18 first; ten verification items; keep the seeded values | accepted | D-NM5 is decided. Each of the ten items maps to a test case in A15-A18 or a V01 row. | Dispatch rule 12; r3b amendments NM-A15..A18; NM-V01 rows 8-11. |
| 5 | P0: test the creature route early, with a focused test | accepted | An early failure saves rewriting NM-C14. The owner approved the extra lab run (D-NM28). | Wave V0 (NM-C14a, V00); NM-C14 waits on V00. |
| 6 | P0: target frame follows the findings; "do not implement K06" as the fix | **amended** | K06 cannot fix P1-P4 and does not close NF-02. It is still built, as a guard that logs every caught error, because D-NM11 approved it and it removes one crash path. Each cause is fixed by NM-A20 cuts, and the fixes are graded on TF-1..TF-9. | NM-A19, A20, K06 (r3b amendment); NM-V03 TF rows; D-NM29 (YES). |
| 7 | P1: collision and spacing per body; reach and chase per body | accepted; **new work** for four sub-points | Per-body radius, reach, chase stop, smooth turns, NID cover and large bodies were already covered. Not yet covered: NPC-to-NPC separation when several NPCs converge on one player, ranged hold distance for families other than the NID, stationary bodies, and flying bodies. Detail in the sub-point file. | NM-B03, B09, B10 -> B04 (C8); B05, B06 -> B07; B01, B02, A18; **new** NM-B11, B13 -> B12; B10 and V02 amendments (r3c); conditional D-NM31. |
| 8 | P1: player melee still fails; trace the whole path; test through the client | accepted | NM-A03 proved only a server fixture path. NM-A21 traces the whole path, and NM-A11 fixes the ranked cause through the real request handler. | NM-A21 -> A11 (r3b); NM-V01-5a..5d. |
| 9 | P1: Beacon cleanup for every lifecycle event; circles separate from the beam | accepted | Ending the server effect is not proof; the client end event is. | NM-A22 -> A12 (ten events, r3b); NM-V04. |
| 10 | P1: Ashrak items: armour, weapon, ribbon, hits, T-pose, log, death | accepted; **covered** | Each of the eight items has an owner in NM-D20 (RE) and NM-D15 (fix). The killable variant 1397 mirrors every change. Detail in the sub-point file. | NM-D01, D20 -> D15; D11; NM-V04; conditional armour BlockedDecision ([owner-decisions.md](../owner-decisions.md) OD-2). |
| 11 | P1: Twilla `TopPlayback`; repeated unchanged rows; a frozen transform is not a frozen animation | accepted; **covered** | NM-D21 answers what drives the upper half and how the client treats repeated rows. NM-K07 builds the edit list. NM-V04 watches the upper half for 30 s. Detail in the sub-point file. | NM-D12, D21 -> K0, K07; D12a conditional; NM-V04. |
| 12 | P1: the roster must be complete beyond today's seeds; "passive" is not proven passive | accepted | "No ability set" proves passive today only. | Wave E0b (NM-E16..E18); NM-E07 waits on it. |
| 13 | P1: original names and missing resources need a search taxonomy and a reconstruction policy | accepted; **new work** for one sub-point | C15 gives the taxonomy, and "missing" versus "present but not activated" is two of its statuses. Not yet covered: a reconstruction proposal kept separate from the missing list, and searching every original client build. | C15; NM-C03, C09, D19, E16; **G07 and C15 amendments** (r3c). |
| 14 | P1: Debug Area obstacles unverified; layout quality and content | accepted; **new work** for four sub-points | NM-F07 measures the obstacles. Not yet covered: overlap through patrol routes and line of sight, flying and boss spots and the full list of 14 encounter types, the registry columns "expected behaviour" and "test purpose", and a guard that test fixtures never change world NPC stats. | NM-F01..F07; **F03, F04, F05 amendments** (r3c). |
| 15 | P1: test quality, milestone separation, mandatory regression testing | accepted; **new work** | C16 covers test quality and the milestone ladder. Not yet covered: the 21-item regression list as a standing smoke test at every checkpoint, guards for player death and Release and for several NPCs attacking at once, a server stability row, and a record of what stays blocked when a lab session is skipped. | C16; **new NM-G08** (wave G0); **V01..V04, G01, G02, G03 amendments** (r3c). |
| 16 | CI: confirm the Desktop Launcher rerun; record versions; merged is not deployed | accepted | C14 covers versions. The rerun confirmation is one `ops` CI read, not a packet. | C14; RESUME next action 3. |
| 17 | Priority order | accepted | Dispatch rule 12 follows her order. Independent work still runs in parallel. | work-packets.md rule 12. |
| 18 | Conclusion | accepted | No packet. | -- |

## UPK patcher capability audit as a reusable reference

The per-operation table (supported, reuse, missing, validation, owner packet) is now campaign-neutral, in [docs/engine/upk-patcher-capabilities.md](../../../engine/upk-patcher-capabilities.md). Future client restoration campaigns start from it. NM-K11 keeps the body-specific donor reads in `re/upk-patcher-capability-audit.md` and updates the neutral rows. Each of NM-K12..K15 flips its own row in the same commit (r3c amendment).

## Owner decisions

All open, conditional and answered decisions are in one list: [owner-decisions.md](../owner-decisions.md).

- D-NM28 was APPROVED and D-NM29 was answered YES (owner, 2026-11-30).
- This follow-up adds one conditional decision, D-NM31: NPC-to-NPC separation if no original evidence exists. It is raised at the NM-B12 gate.

## What is tested

Nothing in this note or in the amendments is live-verified. The § 2.3 route correction rests on the export census and on static reads: TEST ONLY / NOT TESTED LIVE. The existing tests cited in the sub-point file are CURRENT CIMMERIA IMPLEMENTATION evidence that the code path has a guard. They are not evidence of in-game behaviour.
