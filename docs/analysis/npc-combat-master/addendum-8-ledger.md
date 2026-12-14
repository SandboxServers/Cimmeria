# NPC combat master: Addendum 8 ledger (NM-J packets)

> **Type:** reference (packet status). **Audience:** the orchestrator, packet coders, the owner. **Last updated:** 2026-12-14 (NM-J40, V17 S2 interim results). **Companions:** [addendum-8-disposition.md](addendum-8-disposition.md), [addendum-8-gate.md](addendum-8-gate.md), [work-packets-ad8.md](work-packets-ad8.md) (J0, J1), [work-packets-ad8-j2.md](work-packets-ad8-j2.md) (J2), [work-packets-ad8-j3.md](work-packets-ad8-j3.md) (J3), [work-packets-ad8-j4.md](work-packets-ad8-j4.md) (J4-J8), [README.md](README.md) (decisions), [RESUME.md](RESUME.md).

Every Addendum 8 packet has one row here; the README's packet table points at this file (it would pass the 700-line cap otherwise). Statuses: Ready / BlockedDependency / BlockedDecision / Writing / Review / Integrated / UATPending / Done. PR numbers are from `origin/main` at `3e480fb7f`. Nothing here is a gameplay percentage (C17 rule 5).

## Owner priority and reporting (Lomiada, 2026-12-12)

Order: P0 runtime infrastructure; P1 Jaffa combat foundation (J22-J27); P2 first runtime checkpoint (V16 plus the J3 Staff Jaffa slice); P3 J4 cover and group tactics; P4 J5 weapon profiles and specials; P5 J6 faction configuration; P6 J7 and J8. Reports: short, on completed functionality, runtime results, reproducible defects, C17 progress, blockers and decisions that are genuinely needed; no exhaustive per-wave packet tables. **C17 is still 0 of 239; nothing is client-verified.**

## J0 Baseline

| Packet | Title | Status | Dependency | PR |
|---|---|---|---|---|
| NM-J01 | Wireclient failure triage (ops) | Done (ops, no PR). Verdict: run 47985323336 NOT reproduced locally, 5 of 5 passes; keep watching | — | — |
| NM-J01b | Bounded ACK pump in the arrival-dialog test (conditional) | Not needed (J01 verdict) | J01 verdict | — |
| NM-J02 | Build and client identity record (absorbs NM-U70) | Done | — | #2319 |
| NM-J04a | Jaffa roster, armed and named templates | Done | — | #2321 |
| NM-J04b | Jaffa roster, unarmed, female, Unas, clones, pets | Done | — | #2327 |
| NM-J03 | Ledger reconciliation (last in J0) | Done (this change; re-scoped: this ledger replaces the per-packet README rows) | — | — |

## J1 Evidence

| Packet | Title | Status | PR |
|---|---|---|---|
| NM-J11 | Staff weapon mode route | Done (J1a) | #2322 |
| NM-J12 | Staff melee presentation (710) | Done (J1a) | #2322 |
| NM-J13 | Staff ranged presentation (584) | Done (J1a) | #2322 |
| NM-J14 | Unarmed and odd Jaffa variants | Done (J1a) | #2322 |
| NM-J17 | Jaffa ability candidates | Done (J1a) | #2322 |
| NM-J19 | Stepped humanoid turn: root cause | Done (J1a) | #2322 |
| NM-J15 | Zat and Cannon completeness | Done (J1b) | #2325 |
| NM-J16 | Jaffa armour catalogue | Done (J1b) | #2325 |
| NM-J18 | Jaffa audio inventory | Done (J1b) | #2325 |

## J2 Shared foundation

| Packet | Title | Status | PR |
|---|---|---|---|
| NM-J21 | Not-fired warning out of `fight.rs` | Done | #2320 |
| NM-J22 | Tactical profile: cover reads the intent band (D-NM99) | Done | #2324 |
| NM-J24 | Per-body turn profile (D-NM91) | Done | #2323 |
| NM-J27 | Hybrid gives up its cover slot on melee intent | Done | #2328 |
| NM-J25 | AI attack row names its cast id | Done | #2330 |
| NM-J23 | Ability roles in the tactical profile | Done | #2329 |
| NM-J26 | Send the NPC melee reach to the client (D-NM101) | Done | #2331 |

## J3 Male and female Staff slice (first runtime checkpoint, P2)

| Packet | Title | Status | Dependency |
|---|---|---|---|
| NM-J31 | Female Staff Jaffa and cover Staff Jaffa fixtures (D-NM112) | Done (#2340) | — |
| NM-J32 | Player stops for the J3 fixtures | Done (#2347) | stacks on J31 |
| NM-J33 | Hybrid walk-fire behind `CIMMERIA_HYBRID_WALK_FIRE` (D-NM102, D-NM113) | Done (#2348) | — |
| NM-J38 | Pawn address recipe for lab memory reads | Done (#2334) | — |
| NM-J34 | Lab run V17 (J3 rows plus V16) | S1 ran 2026-12-14 (results in lab/nm-v17-results.md); S1 rerun, S2 and S3 BlockedDecision | owner yes and lease per session (OD-9) |
| NM-J35 | V17 S1 results (2026-12-14): no PASS row; [results](lab/nm-v17-results.md); S2, S3 not run | Done (S1 only) | J34 S1 |
| NM-J36-&lt;row&gt; | Defect fixes, one per FAIL row. S1 slicing (D-NM118): no cut; conditional cuts CB-1..CB-4 in [work-packets-ad8-j36.md § 5](work-packets-ad8-j36.md#5-conditional-cuts-sliced-only-if-the-rerun-shows-the-trigger) | None from S1; BlockedDependency on the rerun | J35 |
| NM-J39 | Rerun stops: 3.5 m, 3.12 m (34) and 8 m turn ring (D-NM118) | Ready | — |
| NM-J37 | Enable D-NM102 generally | BlockedDependency | L12 PASS |
| NM-J35-C1 | Defect candidate: 7 ranged casts (584) at 3.1-4.3 m by 1380 against D-NM89; reach is 3.0 m (no npc_melee_reach row), so not a violation by logged distance; UNRESOLVED, decision distance may lag; rerun with cast position | Closed by D-NM118: not a defect (server and client melee lines coincide at 3.0 m); the S1 rerun closes it live at the 3.5 m stop | J35 |
| NM-J35-C2 | Defect candidate: no sSRtoSM/sSMtoSR send; the client plays them itself from method 22 (re/jaffa-weapon-mode.md Q4); not a server defect; NOT TESTED LIVE | Closed by D-NM118: not a defect; live check in the S1 rerun (L01, L02); CB-2 if the clip is missing | J35; method 22 read |
| NM-J40 | V17 S2 interim results (2026-12-14, template 34 only): no PASS row; [results](lab/nm-v17-s2-results.md); A5-A7, B, C, D not run (owner lab hold) | Done (interim) | J34 S2 |
| NM-J35-H | Lab-harness items (chat focus, stale event cursor, posted-only Enter, PhysX 2.6.3 prerequisite): tooling notes, not NPC defects | Done (tooling notes, no NPC defect) | J35 |

## J4-J8

| Packet | Title | Status | Dependency |
|---|---|---|---|
| NM-J41 | `spawn_mob_group` table, seed, loader (D-NM115) | BlockedDependency | J3 checkpoint |
| NM-J42 | Assist and threat transfer by group (O-6) | BlockedDependency | J41 |
| NM-J43 | Squad spread within the own group (O-12) | BlockedDependency | J41 |
| NM-J44 | Group perception sharing (O-9) | BlockedDependency | J4a |
| NM-J45 | Frontline and flanker roles (O-1, O-2) | BlockedDependency | J4a |
| NM-J46 | Castle trio group fixture tests | BlockedDependency | J45, J51 |
| NM-J47 | Lab run V18, group behaviour | BlockedDecision + BlockedDependency | OD-9; J4b, J51 |
| NM-J51 | Template 189 Praxis Staff (D-NM110) | BlockedDependency | J3 checkpoint |
| NM-J52 | Classify 143 and 144 (D-NM110) | Done (#2343) | — |
| NM-J53 | Configure 143 and 144 if trained combatants | BlockedDependency | J52; J3 checkpoint |
| NM-J54 | Unarmed attack uses Hand2Hand (D-NM111) | BlockedDependency | L13 result |
| NM-J55 | Zat and Cannon historical evidence (D-NM106) | Done (#2344) | — |
| NM-J56 | Role ladder and kit proposal (D-NM105) | Done (#2342) | — |
| NM-J61 | Armour by client inspection (D-NM107) | Done (#2345) | — |
| NM-J62 | Jaffa sound identity (D-NM108) | Done (#2341) | — |
| NM-J63-&lt;group&gt; | Faction configuration seed cuts | BlockedDecision | owner batch 4 after J55, J56, J61, J62 |
| NM-J71/J72-&lt;batch&gt; | Per-template lab rows and C17 results | BlockedDependency + BlockedDecision | J3-J6; OD-9 per session |
| NM-J81, J82 | Regression run and RC record | BlockedDependency | J7 |
