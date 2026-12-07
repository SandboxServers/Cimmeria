# NPC combat master: Worldforge crosswalk (§ 13)

> **Type:** register. **Source:** Luna's Worldforge validation register (33 cases, STAGED_MASTER, 2026-12-05) and the owner's station table (§ 13). **Status of every case:** not run in Cimmeria. Worldforge is a future test map: it is **not available** and no packet depends on it. A case runs on the current Debug Area (world 1300) or offline until the map exists; the station column says where it would live.
>
> Stations: 01 Stargate, 02 Terraforming Garden, 03A NPC Lineup, 03B Cover Gallery, 04 Encounter Arena, 05 The Index, 06 Fabrication Lab, 08 Archive and Fixtures, 09 Observation, 10 Movement and Collision, 11 Weapons and Sound Range, 12 Group Combat, 13 Entity Lifecycle Lab, 14 aggro, perception, patrol and stealth, 15 stress. RT = ring transporters.

## 1. Case → packet → C17 row → station

| Case | NPC / templates | Luna status | Packets | C17 rows | Stations |
|---|---|---|---|---|---|
| WF-STRAEGIS-001 | Titan 79, beam source and observers | UNTESTED | NM-D13 (Done #2195) lab rows, NM-V12 | 79 | 11, 12 |
| WF-STRAEGIS-002 | Titan 79, beam interrupt and helper lifetime | UNTESTED | NM-A32 (Done #2237), NM-V12 | 79 | 13, 06 |
| WF-STRAEGIS-003 | Titan 79, `DRAttack_FINAL` route | UNTESTED | NM-D34 rolling | 79 | 11, 12 |
| WF-STRAEGIS-004 | Titan 79, tasker telegraph vs damage (8 m) | UNTESTED | NM-D34 rolling, NM-V12 | 79 | 04, 13 |
| WF-STRAEGIS-005 | Titan 79, phase transition, reset | UNTESTED | NM-D36, D37 (Done #2214), D39 (Done #2213), V12 | 79 | 13, 06 |
| WF-STRAEGIS-006 | Titan 79, death and particle cleanup | UNTESTED | NM-D38 (Done #2214), V11, V12 | 79 | 13, 06 |
| WF-STRAEGIS-007 | Titan 79, combat audio ownership | UNTESTED | NM-H08 (Done #2223), V13 | 79 | 11, 12 |
| WF-STRAEGIS-008 | packages, generic vs 63682 `streamBeam` | UNTESTED | NM-D34 rolling (offline) | 79 | offline first |
| WF-SCAVDOG-001 | ScavDog 76 | UNTESTED | NM-D25 (Done #2256), V00 rerun (UNRESOLVED, session 2), NM-D46a, NM-V05 | 76 | 03A, 10, 11 |
| WF-DRONE-001 | Ancient Drone 81 | UNTESTED | NM-D41, D42, B15 (Done #2216) | 81, 1566 | 10, 11, 13 |
| WF-TWILLA-001 | Twilla 80, two components | UNTESTED | NM-D40, K07 | 80, 1561 | 13, 10, 11 |
| WF-TWILLA-002 | Twilla 80, rooted arc and facing | UNTESTED | NM-D40, D29 | 80, 1561 | 13, 10, 11 |
| WF-JAFFA-001 | Jaffa 82, set 390 female parity | UNTESTED | NM-B15 (Done #2216), B04, E22a | 82 | 03A, 10, 11, 03B |
| WF-JAFFA-002 | Staff Jaffa 34 / 1380 / 1381 | UNTESTED | NM-E24, D10 (done), V04 | 34 | 03A, 10, 11, 03B |
| WF-ORGANIC-001 | Carnosaur 71, Lenny 73, Rhinolion 75 | UNTESTED | NM-B15 (Done #2216), B04 | 71, 73, 75 | 03A, 10, 11, 13 |
| WF-MECH-001 | BattleWalker 70 | UNTESTED | NM-B15 (Done #2216), D41, E24 | 70, 1569 | 03A, 10, 11, 13 |
| WF-AMBRAT-001 | AMBRat 74 | UNTESTED | NM-B15 (Done #2216), E22c | 74 | 03A, 10, 11, 13 |
| WF-HORDEN-001 | Horden 72, passive only | UNTESTED | NM-D43 | 72 | 03A (passive) |
| WF-ASHRAK-001 | 211 passive, 1397 combat; Ribbon | UNTESTED | NM-D44, D15, E24 | 211, 1397 | 03A, then 11 with 1397 |
| WF-UNAS-001 | Unas 105..110, 132..137 | UNTESTED | NM-E22a, D43 report | 105..110, 132..137 | 03A (visual) |
| WF-NID-001 | NID 15 / 24 | UNTESTED | NM-D18, H08 (Done #2223), H09, V13 | 15, 24 | 11, 03B, 12 |
| WF-PRU-001 | PRU 4 / 145 | UNTESTED | NM-D41, B15 (Done #2216) | 4, 145 | 03A, 10, 11, 13 |
| WF-GOAULD-DRONE-001 | 69 passive, 1396 hostile | UNTESTED | NM-D41, B15 (Done #2216), E24 | 69, 1396 | 03A, 10, 11, 13 |
| WF-GOAULD-210-PASSIVE | 210 | UNTESTED | NM-E24 | 210 | 03A, 08 |
| WF-HUMANOID-AUDIO-001 | weapon audio families | UNRUN (FEV graph unresolved) | deferred | none | 11, 06 |
| WF-ZAT-AUDIO-001 | Zat item | UNTESTED (FEV graph unresolved) | deferred | none | 11, 06 |
| WF-HUMANOID-001 | 43 / 44 / 45 | BLOCKED (template crosswalk) | deferred | 43, 44, 45 | offline, then 03A |
| WF-ANDROID-001 | `MOB_AN_Android` (no template) | UNTESTED | deferred | none | offline, then 03A |
| WF-CHILD-001 | 66..68, 140, 141 | UNTESTED | deferred | 66..68, 140, 141 | offline, then 03A |
| WF-SERRAKIN-001 | Warrick 55 | UNTESTED | deferred | 55 | offline, then 03A |
| WF-ASGARD-001 | Thor 64, Modi 65 | UNTESTED | deferred | 64, 65 | offline, then 03A |
| WF-NAMED-DIALOG-001 | speakers 941..945, 1100 | BLOCKED (build and alias) | deferred (external) | 10, 42, 43, 53, 54 | 08 |
| WF-HARSET-882-001 | mission 882 NPCs | BLOCKED (build and bindings) | deferred (external) | none | 08 |

33 cases: 24 map to a packet in this ledger, 9 are deferred (§ 12.3) or blocked. No case is marked run; the C17 stage columns are not touched by this register.

Status note (NM-L06c, 2026-12-06): a `Done (#PR)` mark on a packet means merged on main, TEST ONLY / NOT TESTED LIVE; every case above stays UNTESTED because no Worldforge or Debug Area run has graded it. WF-SCAVDOG-001 now names NM-D46a (chase mechanism) and NM-V05, the first row a lab run would grade.

## 2. Mapper and server interface register

What the map author and the server need to agree on before a station is built. No coordinate is guessed here; each row is filled by the packet that measures it.

| Interface | What the server needs | What the mapper needs | Filled by |
|---|---|---|---|
| Anchors | a named spawn point per station and per lineup slot (world id, position, facing) | the list of templates per station (column 1) | the map author; the server reads it into `db/resources` spawns |
| Isolation | stations far enough apart that AoI does not mix witnesses (AoI radius) and that sound from 11 does not reach 09 | the AoI and audible radius values | NM-H08 (audio), the AoI constant (current code) |
| Collision and navigation | navmesh coverage for 10, 03B, 04 and 12; cover nodes for 03B | the body table (clearance, stop distance) | NM-B15, NM-B04 |
| Transport | Stargate (01) and ring transporter (RT) endpoints | gate address and ring ids | the existing gate and ring seeds |
| Observers | two-observer positions at 09 and 12 with lines of sight to the target | the observer distance list | NM-H08, NM-V12, V13 |
| Lifecycle | despawn, respawn and reset controls for 13 | the GM or content trigger used | NM-D37, D38 |
