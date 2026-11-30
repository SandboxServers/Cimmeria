# Lomiada review 3 (2026-11-30): point-by-point answer

> Type: ruling note (architect). Review: "NPC Combat Master Campaign, Updated Progress Review and Recommendations", against main 0c2a641ec (PR #2105). Decision: D-NM30 in [README.md](../README.md#decisions). Packets: [work-packets-r3a.md](../work-packets-r3a.md), [work-packets-r3b.md](../work-packets-r3b.md).

Verdicts: **accepted** (taken as written), **amended** (taken with a correction or a different mechanism), **rejected** (the evidence contradicts it). Nothing is rejected outright; two points are amended.

| § | Point | Verdict | Where it lands |
|---|---|---|---|
| 1 | Overall assessment: foundation good, combat not yet complete | accepted | No packet. Status docs stay unchanged until NM-G07 (dispatch rule 9). |
| 2.1-2.2 | Campaign structure and shared infrastructure | accepted | No change. |
| 2.3 | Alternative creature animation route is "a tree-searching one-shot operation" | **amended** | Op 1412 (`Sing_Target`) has `bSearchAnimTree` False and does not search. The route is op #1444 of `KIS-abilities_human.KIS-superAbilityGeneral`, fed by `animMode=1` plus `oneShotAnim=<clip>`; #1444 itself has `bSearchAnimTree` True. The route is STRONGLY INFERRED (the Switch link and `FUN_00d02140` are not decompiled; nothing has run live). Source: `re/oneshot-route.md` § 2 notes, § 3a, § 4. NM-C06a corrects `hit-reaction-pipeline.md` § NY-53a. |
| 2.4-2.7 | Patch tooling, inventory, per-NPC RE, evidence discipline | accepted | No change. |
| 3 | P0: patcher beyond its current capabilities; D-NM27 must not close as "clone exports" | accepted | D-NM27 stays Open and widened, ruled per operation (r3a § D-NM27 ruling rule). Wave K0: NM-K11 audit (her six questions are its columns), K14 `verify`, K12 string and object arrays, K15 structs, K13 export creation without a `Level`. K1b and K2 wait on K0. |
| 4 | P0: per-class timing; prioritise A15-A18; ten verification items; keep seeded values | accepted | Dispatch rule 12 (priority). r3b § Amendments rows NM-A15..A18 (cancellation, attacker death, repeats, simultaneous NPCs, movement during preparation, no value changes); NM-V01 rows 8-11 (several NPCs, a second observing client, cancellation, movement). |
| 5 | P0: validate the creature route early with a focused test | accepted | Wave V0: NM-C14a (ScavDog and Lenny rows), NM-V00 lab probe with her checklist (V00-1..V00-12). Lab run outside D-NM25: **BlockedDecision D-NM28 (owner)**. NM-C14 waits on V00 or on the decline. |
| 6 | P0: target frame follows the findings; "do not implement K06" as the fix | **amended** | Agreed that K06 cannot fix P1-P4 and must not close NF-02. K06 is still built (D-NM11 approved) as a guard that logs every caught error. NM-A19 names each cause per body; NM-A20 fixes them; NM-V03 grades TF-1..TF-9. Fixes outside D-NM11: **BlockedDecision D-NM29 (owner)**. |
| 7 | P1: collision radius not equal across bodies; reach and chase per body | accepted | NM-B10 (per-body dimensions, RE); B04 depends on it and never uses 34 UU per body; NM-V02 rows V02-R (live radius per body) and V02-T (smooth turns). |
| 8 | P1: player melee still fails; trace the full path; test through the client | accepted | NM-A21 (full path, the UAT weapon); NM-A11 depends on it, keeps the ranged guard, tests the real request path; NM-V01-5a..5d. |
| 9 | P1: Beacon cleanup across all lifecycle events; circles separate from the beam | accepted | NM-A22 (circles' owner and end events, ten-event table); NM-A12 covers ten events, beam and circles separately; NM-V04 grades them. |
| 10 | P1: Ashrak items (armour, weapon, ribbon, hits, T-pose, log, death) | accepted | NM-D20 (weapon item, 584/710 pairing, hit names, log source, armour tier); NM-D15 takes her eight items; 1397 parity kept. If the armour tier stays UNRESOLVED, the D15 gate raises it as a **BlockedDecision (owner)**. |
| 11 | P1: Twilla TopPlayback; repeated unchanged rows; frozen transform is not frozen animation | accepted | NM-D21 (TopPlayback, facing source, repeated-row handling, NM-K07 edit list); K07 depends on it; D12a stays conditional; NM-V04 watches the upper half for 30 s. |
| 12 | P1: roster complete beyond today's seeds; passive is not proven passive | accepted | Wave E0b: NM-E16 (reconcile against the 312 inventory, old matrices, scripts, summons, pets, unassigned bodies), NM-E17 (six passive sub-dispositions), NM-E18 (coverage check). NM-E07 waits on E0b. |
| 13 | P1: original names and missing resources need a search taxonomy | accepted | Contract C15 (six statuses; `limitations.md` only takes `absent-verified` or owner-decided items). NM-C03 (AMBRat exhaustive search), NM-D19, NM-G07 amended. |
| 14 | P1: Debug Area obstacles unverified; layout content list | accepted | NM-F07 (chunk OBJs into a git-ignored dir, `obj_slab` per area; `Test blocked` if no client copy); NM-F03 takes her content list and depends on F07. |
| 15 | P1: testing quality and milestone separation | accepted | Contract C16 (eight rules, milestone ladder); NM-G01 columns follow it. |
| 16 | CI: confirm the Desktop Launcher rerun; record versions; merged is not deployed | accepted | Contract C14. The rerun confirmation is an `ops` CI read for the orchestrator (RESUME next step), not a packet. |
| 17 | Priority order | accepted | Dispatch rule 12 follows her order; independent work still runs in parallel. |
| 18 | Conclusion | accepted | No packet. |

## Owner decisions raised

- D-NM28: APPROVED 2026-11-30 (owner): the extra NM-V00 lab run; each run still needs the user's yes.
- D-NM29: YES 2026-11-30 (owner): target-frame fixes beyond D-NM11 as separate, versioned, reversible patches where they touch the client, each reported to the owner before shipping.
- Conditional: the Ashrak armour tier, only if NM-D20 finds no evidence (raised at the NM-D15 gate).

## What is tested

Nothing in this note or the amendment is live-verified. The route correction in § 2.3 rests on the export census and static reads in `re/oneshot-route.md`: TEST ONLY / NOT TESTED LIVE.
