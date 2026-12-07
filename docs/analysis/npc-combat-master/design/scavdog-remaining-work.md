# NM-D25: ScavDog 76, remaining work (route-independent) and what waits for the V00 rerun

> Type: design (work list). Packet NM-D25. Base: origin/main `d19440fda`. Inputs: [npc/scavdog-76.md](../npc/scavdog-76.md) (D24) and the registries named per row. Not tested in the game. This file sets no C17 stage and decides nothing for the owner.

Label rule: this packet does no new research and never raises a label. The "Current label" cells quote the source file's label as "source label: ...". Paths are relative to `docs/analysis/npc-combat-master/` unless they start with `docs/`, `db/` or `crates/`. "Dossier" means `npc/scavdog-76.md`; its issues are I1..I16 (Issues section) and its gaps (§ 13 at base `d19440fda`, removed by NM-D24b).

## 1. The route question

"The route" is the ScavDog presentation row (76, 1433) to event set 1624 to sequence 3134 on event 1001, with `KIS-abilities_human.KIS-superAbilityGeneral` and `oneShotAnim=sAttack1` (`db/resources/Entities/Seed/npc_ability_presentation.sql:7-8`, `db/resources/Events/Seed/creature_v2_events.sql:72-101`; NM-C14a, #2132 and #2204). Rule RS-7 (V00 keep rule): the route is kept only if V00-1, 2, 6, 7, 8 and 9 all pass. At #2209 ([lab/nm-v00-results.md:38-48](../lab/nm-v00-results.md)): V00-1 Unresolved, V00-2 Unresolved, V00-3/4 Test blocked, V00-5 Pass, V00-6, 7 and 8 Pass with limitation, V00-9 Unresolved, V00-10/11/12 Not tested. The verdict is **Route not established** (`lab/nm-v00-results.md:65`). The V00 rerun (V00-1, 2, 3, 4, 9, 10, 11, 12; needs NM-V08, NM-Q05 and NM-V09, merged as #2209, #2206 and #2211) needs the user's lab yes (OD-9).

Classification rule (architect's cut for this packet). An item **waits for the V00 rerun** when its fix or its verification goes through event set 1624 or sequence 3134, through NM-C14 (gated on the V00 grade), or through NM-K05 (after V00). That includes its sound or effect payload and its cleanup. Every other item is **route-independent**. One item can split into two rows: death route 570 to 1104 is independent (W05), and the kill evidence comes from V00-10 (R07).

Dispositions use the NM-D34 vocabulary: `existing packet <id>`, `new packet (proposed: <title>)`, `approved reconstruction <decision id>`, `excluded: <evidence>` or `blocked: <blocker>`. A "new packet" here is a proposal for the orchestrator; this packet cuts none.

## 2. Route-independent work

| Row | Dossier item | What remains | Disposition | Gate | Verification | Current label | Source |
|---|---|---|---|---|---|---|---|
| W01 | I1, I2, I14 turning (dossier Turning and locomotion section) | The server pre-turn hold is shipped (NM-T06a, #2246). The body matrix and registry rows are shipped (NM-T06b, #2253). The quadruped rule is to rotate the whole pawn; there is no turn clip. What remains is the client-visible grade. | `existing packet NM-V07`; `existing packet NM-T07` (opens only if V07 fails) | OD-9 | V07 rows for 76 (turning-creatures § 5, rows 1 to 5); V05-2 | Absence of a turn node or clip: source label ORIGINAL CLIENT VERIFIED. Quadruped: STRONGLY INFERRED. Server hold: CURRENT CIMMERIA IMPLEMENTATION, TEST ONLY / NOT TESTED LIVE | `registry/turning-creatures.md:116, 121, 260, 287-298`; `npc/scavdog-76.md`, Issues section, rows I1 and I2; `README.md` (NM-T07 row: opens only if V07 fails, D-NM34) |
| W02 | I3 run clip 975 UU/s against server 600 UU/s | Done by NM-D45 (D-NM58): speed changed to 0.8125 (8.125 m/s, D-NM65). Lab check V05-3 pending; the wire `runSpeed` 6.0 against the seed 8.125 is UNRESOLVED. | `approved reconstruction D-NM58` | D-NM58 (decided 2026-12-06) | V05-3 | RECONSTRUCTED / OWNER DECISION / NOT TESTED LIVE | `npc/scavdog-76.md`, Turning and locomotion section, row Walk-run thresholds; Contract C17 stages section; `re/movement-rotation-integration.md:19, 104, 119` (as cited by the dossier) |
| W03 | I5 hit and death sound (dossier Sound section) | Exists-needs-binding. The bank `mob_scav` has hit (5 waves) and death (3); no cooked row names it. It binds through the hit and death event sets, not 1624: that part is STRONGLY INFERRED by this cut. Checked: `roster-defects-creatures-pets.md:30` names NM-E13 and no 1624 dependency. | `existing packet NM-E13` | E13's own gate (NM-V03, V04, NM-C09b) | V05-5 and V05-6, sound half | Exists-needs-binding: source label ORIGINAL CLIENT VERIFIED (static read; NM-C16 batch 1). Route independence: STRONGLY INFERRED | `worknotes/known-limitation-audit.md:23, 93`; `registry/roster-defects-creatures-pets.md:30`; `npc/scavdog-76.md`, Sound section, rows Hit and death sounds and the NM-C16 paragraph; Contract C17 stages section |
| W04 | I7 ranged hit reaction (op 1412) | Lab probe: the op 1412 path has no cache; standby edit (a) is the fallback. | `existing packet NM-V03` | OD-9 | NM-V03 row per `re/oneshot-route.md:117` | UNRESOLVED (the reaction is "not shown to play") | `npc/scavdog-76.md`, Animation inventory section, row Hit one-shot; Abilities section, row Hit route; Contract C17 stages section; `re/oneshot-route.md:106, 117` |
| W05 | I8 death effects and pose; dossier Effects section, hit and death effects | The death route 570 to 1104 is independent of 1624. Death animation was observed in UAT (NF-09 PASS, tester's note); effects and pose were not. The client side is listed: six `KD_MOBs` hooks (MOB-Hit, HitCrit, HitCrit2x, HitGlance, HitMiss, Death) and four local `Mul_MOB_ScavDog_*` exports. **What the hooks play is not read**, and `re/effect-source-routes.md` (NM-A32) has no ScavDog hit or death row. NM-C08 is "Jaffa staff projectile pipeline (RE)", so it does not own these effects (see § 6). | `new packet (proposed: ScavDog hit and death effect payloads behind the KD_MOBs hooks)` | none | V05-6 | Hooks: source label ORIGINAL CLIENT VERIFIED (findings § 3). Payloads: Not researched. Animation observed: tester's note | `docs/reverse-engineering/findings/scavdog-combat-assets.md:55-72`; `npc/scavdog-76.md`, Abilities section, row Death route; Effects section, rows Hit effect, Death presentation and Hit and death hooks; Contract C17 stages section; `evidence/uat-row-map-3.md:62`; `README.md` (NM-C08 row) |
| W06 | I9 name; I16 combat-log name | No client text names the body. Candidate 6971 "Guard Dog" is not tied to it. | `blocked: D-NM15 owner literal` (NM-D19 is BlockedEvidence) | Owner (D-NM15, D-NY5) | V05-4 log line | UNRESOLVED (candidate only) | `npc/scavdog-76.md`, Identity and original role section, row Client name; Contract C17 stages section; the gaps list; `README.md` (NM-D19 row) |
| W07 | I10 role; dossier Identity and original role section, cover and ranges | NM-B14 is Done (#2161) but has **no ScavDog row**. Its creature row is generic: "no evidence beyond the 0-35 default", no evidence a creature took cover. The original ScavDog range and role stay open. | `new packet (proposed: ScavDog tactical role row)` | none | none (research) | UNRESOLVED (generic creature row only) | `re/tactical-roles.md:123, 161, 172, 196`; `npc/scavdog-76.md`, Identity and original role section, rows Original role and Use cover; Contract C17 stages section |
| W08 | I11 aggro recognition (stance part); dossier Aggro presentation section, entering combat; aggro and threat sounds (Sound section) | The inspected original build has no alert clip, sound or effect for the ScavDog (NM-S02). NM-S03a: `stance-only` now, and the `BSF_InCombat` edge is already sent. Nothing more is independent of the route. Music on engage stays an NM-S02 row. | `excluded: no original aggro cue (aggro-presentation.md:40)` | none | V05-1, stance half | Absence: source label ORIGINAL CLIENT VERIFIED, C15 "not found by the searches performed" | `registry/aggro-presentation.md:40`; `registry/aggro-donors.md:12, 49`; `npc/scavdog-76.md`, Sound section, rows Aggro and threat sounds and Music on engage; Issues section, row I16; Contract C17 stages section |
| W09 | I11 leash and return (dossier Turning and locomotion section) | Generic server tests exist in `crates/cell/src/cell/service/tests/npc_ai/leash_reset.rs`: `leash_is_measured_on_the_npc_not_the_player`, `template_leash_distance_overrides_the_default`, `leash_drains_player_combat_and_regen_resumes`, `no_route_home_snaps_heals_and_idles`, `reaggro_is_suppressed_just_after_a_reset`, `aggro_leash_loop_is_gone_over_sixty_seconds` and others. There is no ScavDog-specific original leash evidence. | `existing packet NM-V05` | OD-9 | V05-7 | Tests: CURRENT CIMMERIA IMPLEMENTATION, TEST ONLY / NOT TESTED LIVE. Original leash: Not researched | `crates/cell/src/cell/service/tests/npc_ai/leash_reset.rs:67-318` (names only); `npc/scavdog-76.md`, Turning and locomotion section, row Leash and return; Contract C17 stages section |
| W10 | Respawn (dossier Turning and locomotion section) | UAT NF-15 PASS (tester's note). Stale state after respawn is covered by NM-D38 (D-NM54). | `existing packet NM-D38` | none | V05-8 | CURRENT CIMMERIA IMPLEMENTATION; class: runtime observed (tester's note) | `npc/scavdog-76.md`, Turning and locomotion section, row Respawn; `evidence/uat-row-map-3.md:63`; `README.md` (NM-D38 row: Ready) |
| W11 | I11 multiplayer ownership presentation | NM-O02 design is merged (#2251). The proposal sits in NM-O05 (AD5-2). Pointer only; nothing is decided here. | `existing packet NM-O05` | AD5-2 (owner) | NM-V06 | Not researched here (a proposal) | `npc/scavdog-76.md`, Contract C17 stages section; `README.md` (NM-O05, NM-V06 rows) |
| W12 | Body size, reach, separation | Row 76 of the per-body table exists (NM-B15, #2216). Applying it is NM-B04 and NM-B12. | `existing packet NM-B04`; `existing packet NM-B12` | NM-B04's gate (B15 merged; OD-4 answered 2026-12-05) | none in V05 | Mixed per cell: O (original), S, R (reconstructed), C (current), U (unknown); the original value is U | `registry/body-dimensions.md:37`; `README.md` (NM-B04, NM-B12 rows) |
| W13 | Dossier Stats section, original stats, test variants | Not researched. | `new packet (proposed: ScavDog original stats and test variant)` | none | none | Not researched | `npc/scavdog-76.md`, Stats section, rows Test variants and Original statistics |
| W14 | Dossier Abilities section, full ability list (983 Bite and 984 Infected Bite unassigned) | Cooked data only; no client link of 983 to the ScavDog. | `new packet (proposed: ScavDog ability list from cooked data)` | none | none | STRONGLY INFERRED; source label ORIGINAL CLIENT VERIFIED (findings § 6) | `npc/scavdog-76.md`, Abilities section, rows Unassigned ability, Cooked ability data, 1433 and 983 event set 300 and Other abilities; `docs/reverse-engineering/findings/scavdog-combat-assets.md:121-137` |
| W15 | Dossier Effects section, idle drool VFX trigger | `VFX-Idle1Drool` and `VFX-Idle2Drool` exist; the trigger is not recorded. | `new packet (proposed: ScavDog idle drool VFX trigger RE)` | none | V05-1, idle half | STRONGLY INFERRED; source label ORIGINAL CLIENT VERIFIED | `npc/scavdog-76.md`, Effects section, row Idle effects; `docs/reverse-engineering/findings/scavdog-combat-assets.md` § 1 |
| W16 | Dossier Animation inventory section, per-clip 14 fields; template order | The dossier header names follow-up "NM-D24b", which has no ledger row. | `new packet (proposed: NM-D24b realign scavdog-76.md to npc/audit-template.md)` | none | none | n/a (documentation) | `npc/scavdog-76.md`, opening paragraph; Animation inventory section, row Per-clip fields |
| W17 | No combat idle and no turn clip | Absent in the original. OD-7's default is no reconstruction. | `excluded: no original clip (scavdog-combat-assets.md § 2)` | OD-7, only if raised | none | Absence: source label ORIGINAL CLIENT VERIFIED | `npc/scavdog-76.md`, Animation inventory section, rows Turn and Combat idle; `docs/reverse-engineering/findings/scavdog-combat-assets.md:37-53` |

### Issue and gap index

Every dossier issue and gap is in exactly one row, except death (W05 and R07).

| Dossier item | Row | Dossier item | Row |
|---|---|---|---|
| I1, I2, I14 | W01 | I12 | R01 |
| I3 | W02 | I13 | R02 |
| I4 | R01 | I15 | R05 |
| I5 | W03 | I16 | W06 |
| I6 | R03 | § 13 role | W07 |
| I7 | W04 | § 13 per-clip fields | W16 |
| I8 | W05 and R07 | § 13 full ability list | W14 |
| I9 | W06 | § 13 aggro, hit and death sounds | W08 (aggro), W03 (hit, death) |
| I10 | W07 | § 13 hit and death effects | W05 (hooks), R04 (attack effect) |
| I11 | W08, W09, W11 | § 13 stats and test variants | W13 |
| § 13 leash and return | W09 | § 13 entering-combat | W08 |
| § 13 cause for I6 to I8 | R03, W04, W05 | § 13 C17 stages | none: this packet sets no stage (see § 7) |

`§ 13` cells name the gaps list of `npc/scavdog-76.md` at base `d19440fda`; NM-D24b removed that section and its items live in the Issues and Open items sections.

## 3. Waits for the V00 rerun

"RS-7 six" means V00-1, 2, 6, 7, 8 and 9. Every cell says what is planned; none says what happened.

| Row | Dossier item | V00 rows it needs | If the route keeps (RS-7 pass) | If it fails | Verification after |
|---|---|---|---|---|---|
| R01 | I4, I12 bite animation | V00-1, V00-9 (and the RS-7 six) | NM-C14 applies the route to the roster | NM-K05 standby edits on `BS_MOB_ScavDog` (D-NM10) | V05-4 |
| R02 | I13 bite, sound and damage not in sync | V00-11 (gap, recv to `onEffectResults`) | timing goes to NM-C14 | NM-K05 | V05-4 |
| R03 | I6 `pfx1` and `sfx1` carry-over (the old sequence 3100 carried `VFX-ScavDog.VFX-Attack` at socket `Top` and `mob_scav/s/attack`; 3134 is unproven) | V00-8 sound half, V00-1 | NM-C14 decides the carry-over | NM-K05 | V05-4 |
| R04 | Attack effect end and cleanup on 3134 | V00-9 | NM-C14 | NM-K05 | V05-6, effect half |
| R05 | I15 hit animation (fix packet NM-C11, then NM-C14) | V00 grade (the NM-C14 gate) | NM-C14 | NM-K05 | V05-5 |
| R06 | Aggro one-shot from the `mob_scav` shake clip (aggro-donors `wait-V00`) | V00-1, V00-9 | a new sequence row in a later packet, then `blocked: D-NM61` | a client patch row, then `blocked: D-NM61` | V05-1 |
| R07 | Death clip evidence (the route 570 to 1104 is independent; evidence only) | V00-10 | nothing to fix; it confirms W05 | nothing to fix | V05-6 |
| R08 | V00-3 and V00-4 x64dbg reads | the breakpoint list; `blocked`: owner decision on non-freezing breakpoints | none | none | none |
| R09 | V00-2 shown events (pair the 139 server sends with `lab_timeline`) | V00-2 | none | none | none |

Sources: R01 `npc/scavdog-76.md`, Contract C17 stages section, `lab/nm-v00-results.md:38, 45`; R02 `npc/scavdog-76.md`, the gaps list, `lab/nm-v00-results.md:47`; R03 `npc/scavdog-76.md`, Abilities section, row Old binding; Sound section, row Attack sound; Contract C17 stages section; R04 `lab/nm-v00-results.md:45`; R05 `npc/scavdog-76.md`, the gaps list, `README.md` (NM-C11 Done #2117, NM-C14 BlockedDependency); R06 `registry/aggro-donors.md:12, 49, 104-108`; R07 `lab/nm-v00-results.md:46`; R08 `lab/nm-v00-results.md:40, 61`; R09 `lab/nm-v00-results.md:39, 59`. Labels are the sources' own: the route is STRONGLY INFERRED (`npc/scavdog-76.md`, Abilities section, row One-shot route); the shake clip is STRONGLY INFERRED, "use as aggro untested" (`aggro-donors.md:49`); R01 to R05 are open issues with runtime class "tester's note" (UAT #2100 rows 1, 4, 7).

V00-12 (AMBRat) is in the rerun but is not a ScavDog row.

## 4. NM-V05 readiness

NM-V05 rows are defined in `work-packets-ad4c.md:183`. "Ready" means the route-independent part has nothing left to build or decide in the docs; it does not mean tested.

| V05 row | Route-independent part ready? | Needs | Rows above |
|---|---|---|---|
| V05-1 idle to aggro, reaction once | Stance half: yes (stance-only; there is no original cue). Idle drool half: no. Aggro one-shot: no. | Drool trigger RE; the shake-clip route and D-NM61 | W08, W15, R06 |
| V05-2 standing turn, 90 and 180 degrees | Yes, after the NM-V07 baseline | OD-9 | W01 |
| V05-3 pursuit start, turn while running, stop | Turning part: yes. Foot sliding: no | OD-9; D-NM58 | W01, W02 |
| V05-4 every attack: animation, sound, effect, damage | No | V00 rerun graded (V00-1, 8, 9, 11); NM-C14 or NM-K05; the owner's name literal for the log line | R01, R02, R03, W06 |
| V05-5 hit reaction | No | Hit and death sound binding (NM-E13 gate); ranged probe (NM-V03); hit animation after the V00 grade | W03, W04, R05 |
| V05-6 death and effect cleanup | Death route and animation: yes. Effects, pose and cleanup: no | Effect payload research; V00-9 and V00-10; NM-E13 sound gate | W05, W03, R04, R07 |
| V05-7 leash and reset | Yes | OD-9 | W09 |
| V05-8 respawn | Yes | OD-9 (the run); NM-D38 for stale state | W10 |

NM-V05 runs after the V00 rerun is graded and the user says yes (OD-9); its route-independent rows (V05-2, 3, 7, 8) may run earlier only if the orchestrator splits the run.

## 5. Owner and user gates

Listed, not decided. Each is `BlockedDecision` or a user approval.

- **D-NM58** (owner, decided 2026-12-06): ScavDog foot sliding, run clip 975 UU/s against server 600 UU/s. The owner chose the speed change; done by NM-D45 (0.8125, D-NM65). Lab check V05-3 pending. Shows in W02 and V05-3.
- **D-NM61** (owner, batch written by NM-S03a): aggro rows that need a client patch or wait on the V00 route. The ScavDog row is `wait-V00` (shake clip as an aggro one-shot). Shows in R06 and V05-1 (`registry/aggro-donors.md:102-108`).
- **OD-9** (the user, once per run): the lab yes for the NM-V00 rerun, the NM-V07 baseline and NM-V05.
- **V00-3 and V00-4 breakpoints** (owner): `lab/nm-v00-results.md:61` says an owner decision on non-freezing breakpoints is needed before any run. Shows in R08.
- **D-NM15 and D-NY5** (owner): the ScavDog name. Research found none; it stays UNRESOLVED unless the owner supplies a literal (NM-D19 is BlockedEvidence). Shows in W06.
- **AD5-2** (owner): ownership presentation, from NM-O05. Pointer only (W11).

## 6. Corrections for NM-D24b (the dossier is not edited here)

Stale cells in `npc/scavdog-76.md` (line numbers at base `d19440fda`): Applied by NM-D24b.

- **I1 and I2** (lines 150-151): "NM-T06 (spec), NM-T07" is stale. NM-T06a (#2246) and NM-T06b (#2253) are merged; NM-T07 opens only if the NM-V07 rows fail.
- **I8** (line 157): "NM-C08 for effects" is wrong. NM-C08 is the Jaffa staff projectile pipeline (RE). The effect owner is open: W05.
- **I11** (line 160): "NM-S02 row" and the aggro half are answered. NM-S02 and NM-S03a are merged (`aggro-presentation.md:40`, `aggro-donors.md:49`). Leash and ownership are W09 and W11.
- **Section 10** (line 140): "No ScavDog row in the NM-S02 table was read" is stale; the row exists at `registry/aggro-presentation.md:40`.
- **Section 13** (line 189): "§ 2 original role (NM-B14)" is stale. NM-B14 is Done (#2161) and has no ScavDog row: W07.
- **Sections 2 and 14** (lines 31, 193): "NM-D25 to list" and "NM-D25 lists what remains" now point here; § 14 and Open items were updated by this packet.
- **Header** (line 3): "NM-D24b" has no ledger row: W16.
- **Section 9** (line 133): "Leash and return ... no leash evidence recorded" omits the generic tests in W09.

## 7. Not tested

Not tested in the game. A synthesis of merged files; no new search; no C17 stage set. A work list is not acceptance evidence. The merges named above were checked against `git log origin/main`: #2246, #2253, #2252, #2216, #2210, #2233, #2212, #2209, #2206, #2211, #2251 and #2161 are all there.
