# NPC combat V2: the remaining roster

Type: campaign ledger. Audience: the orchestrator, the owner and packet agents. Last updated: 2026-11-28 (wave 2, NR-11..NR-15, integrated; wave 2 ruling in [worknotes/wave2.md](worknotes/wave2.md)).
Companions: [work-packets.md](work-packets.md) (rules, contract, waves 0-1), [work-packets-batches.md](work-packets-batches.md) (waves 2-3), [work-packets-w4-w6.md](work-packets-w4-w6.md) (waves 4-6), [batch-spec.md](batch-spec.md) (rows and ids), [RESUME.md](RESUME.md). Sister campaign: [npc-combat-v1-1](../npc-combat-v1-1/README.md) (Horden and the Straegis Titan).

## Purpose

V1 ([npc-combat-reference](../npc-combat-reference/README.md)) gave five reference NPCs their own attacks and put `PlaceholderPolicy::RequireWeaponEvidence` in force (D-NC1). Every other NPC with no ability set now holds fire. The V1 lab session logged the backlog:

- 21 `combat_profile_placeholder` rows: firearm humans that still fire 592 Pistol Shot;
- 266 `combat_profile_unresolved` rows: NPCs with no set and no weapon evidence.

V2 gives each hostile NPC family an attack backed by evidence. It reuses V1's resolver, reference-test shape, evidence registry and Debug Area pens, and works in batches ordered by how much evidence each family has. An NPC with no evidence keeps holding fire, and its registry row says why. V2 never gives an NPC a generic attack in place of its own.

The six evidence classes are V1's: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED and UNRESOLVED.

V2 depends on V1.1 in two places:

- the `SequenceOverride` NVP field (NX-02), used only if a batch needs a new sequence;
- D-NX4, the ability-override category, used only if a batch needs a new ability id.

The plan avoids new ability ids where a seeded ability already fits.

## Findings (architect research, 2026-11-27)

| # | Finding | Class | Source | Acts in |
|---|---|---|---|---|
| R1 | The V1 placeholder inventory counts 566 templates, 506 of them with a NULL `ability_set_id`; 31 keep 592 under the firearm whitelist (D-NC13). The 287 lab-logged rows (21 + 266) are the NULL-set templates that actually spawn. NR-01 refreshes the inventory with a batch column and reconciles the counts. | CURRENT CIMMERIA IMPLEMENTATION | `npc-combat-reference/placeholder-inventory.md`; `w4-lab-results.md` § NC-44 | NR-01 |
| R2 | The NULL-set non-interactive mobs by body family (architect scan; NR-01 confirms the counts): <ul><li>Jaffa body: 154 templates and 176 spawns, including Unas 105-110 and 132-137;</li><li>human body: 69 that hold fire (101 spawns, mostly friendly quest NPCs) and 18 that keep 592;</li><li>Goa'uld body: 39 templates and 29 spawns (bosses such as Ra and Ba'al, plus lineup rows);</li><li>mechanical: 8 (69 Malfunctioning Drone, 70 BattleWalker, 81 Ancient Drone, lineup 1563-1566 and 1569);</li><li>other: 21 (Asgard, Nox children and the like).</li></ul> | CURRENT CIMMERIA IMPLEMENTATION | seed parse | NR-01, NR-10 |
| R3 | The seeds hold a full weapon auto-attack family (EARLIEST LEGACY DATA names): <ul><li>579 Pistol, 581 Rifle, 582 LMG, 580 HMG, 583 Shotgun and 559 Automatic Weapon Auto Attack;</li><li>the melee AAs 708 Pistol, 739 Rifle, 738 LMG, 709 Shotgun and 595 Automatic Weapon;</li><li>584 Staff with 710 Staff Melee AA (V1 set 4), 1414 Zat with 1415 Zat Melee AA;</li><li>712 Ribbon Device with 711 Ribbon Device Melee AA;</li><li>733 Fists Melee AA and 740 Blade Melee AA;</li><li>1216 Drone Ranged AA and 1209 Drone Melee AA.</li></ul>V1 proved the pattern on the NID Guard (set 3, ability 559, effect 5310). | EARLIEST LEGACY DATA (rows); CURRENT CIMMERIA IMPLEMENTATION (the NID path) | `Abilities/Seed/abilities.sql` | NR-04, B1, B2, B6 |
| R4 | The firearm whitelist is `HUMAN_FIREARM_PREFIXES` (`WP-Human.WP_Pistol_`, `_SMG_`, `_AR_`, `_LMG_`, `_HMG_`, `_Rifle_` and others). Each prefix names a weapon class, so a weapon-class-to-auto-attack map retires the 592 placeholder without inventing an attack. | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/combat_profile/mod.rs:41` | NR-04, NR-11 |
| R5 | These creature packages ship an AnimSet: AMBRat, Carnosaur, Rhinolion, Lenny, TwillaTree, StraegisFighter, StraegisBeacon, ScavDog and CA_DroneTank. `AN_Android` has no AnimSequence of its own: an empty 44-byte `AnimSet` stub, and one BodyStance that borrows the non-combat `HF_Animation.Relaxed` (NR-06). `MOB_Horden` has none (V1.1 G1). | ORIGINAL CLIENT VERIFIED (export tables); STRONGLY INFERRED (the borrowed stance) | `tools/upk_parser.py` over the QA CookedPC; [mechanical-and-other-creature-assets.md](../../reverse-engineering/findings/mechanical-and-other-creature-assets.md) | NR-05, NR-06 |
| R6 | The drone ability family (1174 Drone Shot, 1186 Drone Strike, 1216 Drone Ranged AA, 3283 DroneShot) and the `mob_caDroneFlyer` audio bank exist. They make the mechanical batch the best-evidenced one after the firearms. | EARLIEST LEGACY DATA (abilities); ORIGINAL CLIENT VERIFIED (bank) | `abilities.sql`; `Content\audio\mobs` | NR-06, B3 |
| R7 | Creature candidates from NC-34: 983 Bite (effect 1092 `-125F -15H`, no script yet), 984 Infected Bite and 1433 Mob Strike (set 6, the ScavDog set, RECONSTRUCTED). No client record pairs any of them with a specific creature. | EARLIEST LEGACY DATA; RECONSTRUCTED (set 6) | `npc-combat-reference/roster-followup.md` | B4, D-NR2 |
| R8 | The Straegis Fighter has pet abilities 1156, 2847 and 1240 with presentation event sets (`sEmitAura`), and the summon family 2826 and 3491-3497. Hostile Fighter (78) and Beacon (77) templates can reuse the pet abilities, which is evidence the Titan lacks. | EARLIEST LEGACY DATA | `abilities.sql`; V1.1 README F7 | NR-08, B5 |
| R9 | Unas have no ability and no weapon component (NC-34). The pets content inventory records that no Unas ability exists. | EARLIEST LEGACY DATA (absence) | `roster-followup.md` | D-NR1 |
| R10 | The V1 combat anomaly K26 (blank attacker name on templates 4 and 76) applies to any template with no `name_id`. V1.1 NX-08 finds the cause. | CURRENT CIMMERIA IMPLEMENTATION | `w4-lab-results.md` | registry rows |
| S1-S9 | NR-10's findings, in [batch-spec.md § 1](batch-spec.md#1-findings-that-change-the-plan): the V1 lineup guard forbids lineup sets (NR-11 relaxes it to a mirror rule, so V1.1 NX-13 waits for NR-11); the reused auto-attack effects deal no damage until NR-11 seeds their NVPs; the B1 world templates, drone 69 and several Goa'uld are friendly (faction 1, 3 or 9), so their fight tests use a probe and NR-36 adds a hostile B1 copy for the lab; D-NR7 breaks the Harset set-5 probe (NR-32b rebases it); the Beacon has no attack (D-NR13); a lineup row merges with or after its source. | CURRENT CIMMERIA IMPLEMENTATION | seeds and tests at 61b6aa273 | NR-11..36 |

## Batches (ordered by evidence)

| Batch | Family | Templates (NR-01 confirms) | Attack source | Evidence | Wave |
|---|---|---|---|---|---|
Exact rows, sets and packets: [batch-spec.md § 2 and § 4](batch-spec.md#4-template-rows-by-packet).

| Batch | Family | Templates | Attack | Evidence | Wave |
|---|---|---|---|---|---|
| B1 | Firearm humans | 10, 174, 175, 178, 187, 188, 419, 425, 1331 and lineup 1410, 1433, 1434, 1436 (set 366, 9 templates and 4 lineup rows); lineup 1412, 1426, 1438, 1448 (set 3, mirrors); lineup 1411, 1450 (set 1) | set 366 = 559 + 595 | STRONGLY INFERRED (weapon-map.md) | 2 (NR-12, NR-15) |
| B3 | Mechanical | 69, 70, 81 and lineup 1563-1566, 1569 | sets 373-375 (drone family) | STRONGLY INFERRED (NR-06) | 2 (NR-13) |
| B4a | AMBRat | 74, lineup 1554 | set 380 = 983 Bite | RECONSTRUCTED | 2 (NR-14) |
| B2 | Jaffa with a staff | 34, 35, 1406, 63861 and 7 lineup rows | V1 set 4 (584 + 710) | STRONGLY INFERRED | 3 (NR-21) |
| B4b | Organic creatures | Carnosaur 71/1559 (381), Rhinolion 75/1560 (382), Lenny 73/1556 (383; 1557 NULL, D-NR3), Twilla 80/1561 (384, stationary) | 983 Bite or 1433 Mob Strike; Twilla adds 1216 | RECONSTRUCTED | 3 (NR-22..25) |
| B5 | Straegis Fighter | 78/1567 | set 385 = 221 | RECONSTRUCTED (NR-08) | 4a (NR-31) |
| B6 | Elec-ribbon Goa'uld | 210, 211, 1404 and lineup 1535, 1536, 1545 | V1 set 4 (D-NR7) | EARLIEST LEGACY DATA | 4a/4b (NR-32a, NR-32b) |
| B7 | Unarmed hostile humanoids | 49 Jaffa and human rows, 1340-1343, and 48 lineup rows | set 390 = 733 Fists (D-NR6) | STRONGLY INFERRED | 4a/4b (NR-33a, NR-33b, NR-26a, NR-26b) |
| B8 | Hold fire | Unas, Android, the other family, dummies, neutrals, the Beacon (D-NR13) | none | absence | 4a (NR-34 pins) |

Friendly, interactive, vendor and trainer NPCs are out of scope. They keep holding fire, and NR-01 tags them `out of scope`.

## Decisions

| ID | Decision | Status | Recommendation and reason |
|---|---|---|---|
| D-NR1 | Unas | **Decided (owner, 2026-11-28)** | **Hold fire** until NR-07 evidence shows a client attack for them (R9). Pinned by a test (NR-34), with the gate in the registry. NR-07 found no Unas attack asset of their own; the Jaffa Hand2Hand animation and 733 on item 2699 "Fists" exist, but whether 733 plays on an NPC is a lab question, so hold fire stands. |
| D-NR2 | Creature sets: one per creature, or shared | **Decided (owner, 2026-11-28)** | **One set per creature** (the NC-34 default), each RECONSTRUCTED, using 983 Bite or 1433 Mob Strike as NR-10 assigns from the NR-05 and NR-06 findings. Sharing set 6 is quicker, but it shows six creatures with an attack the client never paired with them. |
| D-NR3 | Lenny's baby (1557, lineup only) | **Decided (owner, 2026-11-28)** | Leave it NULL: it is a lineup-only row with no world template, so a set changes nothing in play. |
| D-NR4 | Lineup rows | Decided (architect) | A lineup template takes its world template's set when V1.1 NX-09 confirms the lineup flag keeps it passive. The V1 Jaffa lineup actors 1380 and 1381 already work this way. NX-09 (runtime-trace.md § 4): there is no lineup flag; a lineup row stays passive through faction 1 (all friendly) plus `is_stationary = true`, so a set on it does not make it fight. The condition holds for any lineup row with faction 1 and `is_stationary`; NR-26 checks both per row. |
| D-NR5 | Retiring the 592 placeholder | **Decided (owner, 2026-11-28)** | **Yes.** Once B1 gives every whitelist template its own weapon set, set `PLACEHOLDER_POLICY` so that no NPC receives 592 implicitly (NR-15), and keep the policy enum for tests. This changes the V1 C1 contract, so the owner approves it. Alternative: keep 592 for unmapped firearm prefixes. |
| D-NR6 | Unarmed hostile humanoids | **Decided (owner, 2026-11-28)** | **733 Fists Melee AA** for hostile unarmed human and Jaffa mobs (set 390), labelled STRONGLY INFERRED: it is the player's unarmed attack on the same body and animations. Friendly NPCs keep holding fire. NR-33a, NR-33b, NR-26a and NR-26b. |
| D-NR7 | Goa'uld combat | **Decided (owner, 2026-11-28)** | **Set 4** (584 + 710) for the six Elec-ribbon Goa'uld 210, 211, 1404, 1535, 1536 and 1545, labelled EARLIEST LEGACY DATA: the only seeded Goa'uld weapon, `WP_Ribbon_Elec_1A`, binds 710/584 in the client (NR-07). Set 5 stays seeded but unused. Any Goa'uld boss special waits for its own evidence. NR-32a, NR-32b. |
| D-NR8 | Damage values | Decided (inherits D-NC2) | Reused abilities keep their seeded effects. A new effect payload is RECONSTRUCTED from the ability or effect text, and the C5 comment says so. |
| D-NR9 | Android | Decided (architect) | Hold fire: `AN_Android` has no AnimSet (R5), which is an external gate like V1.1 G1. |
| D-NR10 | Twilla Tree | **Decided (owner, 2026-11-28)** | A **RECONSTRUCTED stationary** Twilla: set 384 = 1433 Mob Strike + 1216 Drone Ranged AA, with `is_stationary` on its Z14 spawn (NR-25). NR-06 found attack animations (`sMAttack1`, `sRAttack1-3`, STRONGLY INFERRED) and text calling it a hostile infestation. |
| D-NR11 | Lab use | Decided (inherits D-NC7) | Each run asks "may I use the lab now?" and waits for a yes. |
| D-NR12 | Release shape | Decided (architect; amended 2026-11-28) | V2 ships inside **one combined PR** with V1.1, from the integration branch `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`). Every remaining NR packet branches from the integration head (`ops` "branch at SHA"; `mk-worktree.ps1` alone cuts from `origin/main`) and `ops` merges it back with `merge-noff.ps1` after its review returns `ship`. Waves 2, 3 and 4 still merge in wave order, because their packets edit disjoint rows of the same template seed files. This replaces `nr-w2`, `nr-w3`, `nr-w4` and the one-PR-per-packet rule. |
| D-NR13 | Straegis Beacon (77, lineup 1568) | **BlockedDecision** (new, 2026-11-28) | **Hold fire** (recommended): NR-08 found only pet and aura abilities, no attack of its own (batch-spec S6). NR-34 pins 77 and 1568 NULL meanwhile, and set 386 stays reserved. Alternative: arm it with a RECONSTRUCTED set 386 from the pet abilities, in a follow-up packet that also removes it from NR-34's table. |

> **Architect note (NY-20, 2026-11-28).** The owner decided D-NR13 on 2026-11-28: the Straegis Beacon (template 77, lineup 1568) **attacks**. The row above still reads BlockedDecision; that status is superseded, and the next NR architect step updates it. NR-34 therefore needs a research step that finds the Beacon's attack ability (client evidence first; RECONSTRUCTED from its pet and aura abilities only if none exists, labelled as such) before any seed or code, and it is no longer a hold-fire pin for 77 and 1568. Set 386 stays reserved for it.
>
> NY dependency map (V1.2 ledger `docs/analysis/npc-combat-v1-2/README.md` § Coordination, gate ruling `worknotes/NY-20.md`):
>
> - NR-21 and NR-32a/b (Jaffa set 4, 584/710) **wait for** NY-22a (`getAmmoType=false` on every NPC phase `onSequence`) and NY-26 (D-NY3: hold the ranged band while the ranged ability cools). NY-32 is cancelled.
> - NR-22..25 (creature melee 983/1433 on set 300) **wait for** NY-24b (the `npc_ability_presentation` lookup) and copy NY-31 (ScavDog: set 1600, sequence 3100). Their rows use event sets 1610-1619; sequences come from 3101-3129, assigned by the NR architect.
> - NR-31, NR-33a/b, NR-26a/b and NR-36 **reuse** NY-11 (target hit sequences 2002-2006, integrated); no wait.
> - NR-35 **reuses** the NY-25 name checks and the NY-41 presentation checks.
> - NR-34 waits for nothing in NY; it may reuse NY-22a if the Beacon's ability is a `WP-*` Source.
> - NR-40 and NR-41 run after NY-50, in the same lab lease if possible; NR-50 and NR-51 run with NY-60 and NY-61.

## Packets

Statuses: Ready / BlockedDependency / BlockedDecision / Writing / Review / Integrated / UATPending / Done.

**Integration model (2026-11-28, D-NR12).** Every packet from here on branches from the head of `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`) and merges back into it; "merged" in a Depends cell means merged into the integration branch. NR-01, 02 and 04-07 are integrated, and wave 0 passed its wave review (`wave0-review-1`: ship). NR-03 and NR-08 lost their merge-on-main dependencies: V1.1 NX-03, NX-04 and NX-05 are on the integration branch.

| Packet | Title | Wave | Agent | Depends | Status |
|---|---|---|---|---|---|
| NR-01 | Backlog classification | 0 | packet-coder | none | Integrated (reviewed ship) |
| NR-02 | V2 evidence registry skeleton | 0 | packet-coder | none | Integrated (reviewed ship) |
| NR-03 | Debug Area Z14 roster range and test stubs | 0 | rust-gameserver-dev | V1.1 NX-03 (on the integration branch) | Integrated |
| NR-04 | Weapon class to auto-attack map | 1 | combat-systems-advisor | none | Integrated (reviewed ship) |
| NR-05 | AMBRat, Carnosaur and Rhinolion assets | 1 | game-archaeology-specialist | client tree | Integrated (reviewed ship) |
| NR-06 | Lenny, Twilla, drones, BattleWalker and Android assets | 1 | game-archaeology-specialist | client tree | Integrated (reviewed ship) |
| NR-07 | Goa'uld and Unas client evidence | 1 | game-archaeology-specialist | client tree | Integrated (reviewed ship) |
| NR-08 | Straegis Fighter and Beacon as hostiles | 1 | game-archaeology-specialist | V1.1 NX-04, NX-05 (on the integration branch); client tree | Integrated |
| NR-10 | Batch spec (re-slice checkpoint) | gate | architect | NR-01, NR-04..07; D-NR6, 7, 10 | Done 2026-11-28 ([batch-spec.md](batch-spec.md)) |
| NR-11 | V2 ability sets, damage NVPs and the lineup guard | 2 | packet-coder | none | Integrated (wave 2 ruling, [worknotes/wave2.md](worknotes/wave2.md)) |
| NR-12 | B1 firearm humans take set 366 | 2 | packet-coder | NR-11, NR-03 | Integrated (wave 2 ruling, [worknotes/wave2.md](worknotes/wave2.md)) |
| NR-13 | B3 mechanical | 2 | packet-coder | NR-11, NR-03 | Integrated (wave 2 ruling, [worknotes/wave2.md](worknotes/wave2.md)) |
| NR-14 | B4a AMBRat | 2 | packet-coder | NR-11, NR-03, V1.1 NX-17 | Integrated (wave 2 ruling, [worknotes/wave2.md](worknotes/wave2.md)) |
| NR-15 | Retire the 592 placeholder | 2 | packet-coder | NR-12 | Integrated (wave 2 ruling, [worknotes/wave2.md](worknotes/wave2.md)) |
| NR-21 | B2 Jaffa take set 4 | 3 | packet-coder | wave 2 | BlockedDependency |
| NR-22 | B4b Carnosaur | 3 | packet-coder | wave 2, V1.1 NX-17 | BlockedDependency |
| NR-23 | B4b Rhinolion | 3 | packet-coder | wave 2 | BlockedDependency |
| NR-24 | B4b Lenny | 3 | packet-coder | wave 2 | BlockedDependency |
| NR-25 | B4b Twilla Tree (stationary) | 3 | packet-coder | wave 2 | BlockedDependency |
| NR-31 | B5 Straegis Fighter | 4a | packet-coder | wave 3, NR-08 | BlockedDependency |
| NR-32a | B6 Goa'uld lord Morrigan | 4a | packet-coder | wave 3 | BlockedDependency |
| NR-33a | B7 unarmed, world rows | 4a | packet-coder | wave 3 | BlockedDependency |
| NR-34 | B8 hold-fire pins | 4a | packet-coder | wave 3 (D-NR13 open: the Beacon stays pinned) | BlockedDependency |
| NR-36 | Z14 roster rows for B1, B2, B6, B7 (template 1395) | 4a | rust-gameserver-dev | wave 3 | BlockedDependency |
| NR-32b | B6 Harset Goa'uld and the set-5 probe rebase | 4b | rust-gameserver-dev | NR-32a | BlockedDependency |
| NR-33b | B7 unarmed Debug Area NPCs | 4b | packet-coder | NR-33a | BlockedDependency |
| NR-26a | Lineup rows, first half (D-NR4) | 4b | packet-coder | NR-33a | BlockedDependency |
| NR-26b | Lineup rows, second half (D-NR4) | 4b | packet-coder | NR-26a | BlockedDependency |
| NR-35 | Backlog recount and V1/V1.1 regression | 4b | packet-coder | every other wave 4 packet | BlockedDependency |
| NR-40 | Lab UAT by batch | 5 | orchestrator with a lab-driver | wave 4 merged, ask first | BlockedDecision |
| NR-41 | Lab fix packets (reserved) | 5 | packet-coder | NR-40 | BlockedDependency |
| NR-50 | Campaign review loop | 6 | packet-reviewer | wave 5 | BlockedDependency |
| NR-51 | Close-out | 6 | documentation-writer | NR-50 | BlockedDependency |

NR-09 is not a packet: the lineup-flag question it would answer is in V1.1 NX-09.

## Client-asset gates

| Gate | Blocks | Effect |
|---|---|---|
| A1 | `AN_Android` has no AnimSet | Android holds fire (D-NR9) |
| A2 | No audio bank except `mob_caDroneFlyer` and `mob_scav` | Sound rows UNRESOLVED for every family except drones and ScavDog |
| A3 | The lab has no audio | Sound NOT VERIFIED everywhere |
| A4 | Research needs the owner's client tree (not in git) | NR-05..08 return `blocked - no client tree` without it |
| A5 | Any new ability id needs V1.1 D-NX4 | Resolved (NR-10): every batch reuses a seeded ability; no new ability id |

## ETA (wall clock, wide fan-out)

| Phase | Parallel width | Wall clock | Gated by |
|---|---|---|---|
| Waves 0 and 1 | 8 agents | done except NR-03 and NR-08 (Review 2026-11-28) | their reviews |
| NR-10 | 1 agent | done 2026-11-28 | n/a |
| Wave 2 (on the integration branch) | 1, then 3, then 1 | 4-5 h | NR-11 first; NR-03; V1.1 NX-17 for NR-14 |
| Wave 3 (on the integration branch) | 5 agents | 3-4 h | wave 2 in (shared seed files) |
| Wave 4a, then 4b | 5, then up to 3 at a time | 5-7 h | wave 3 in; NR-08; the 4b chains |
| Wave 5 lab | 1 session at a time, 2-3 sessions | 4-6 h, plus fix packets | the lab being free, and a yes |
| Wave 6 review and close-out | 2 | 2 h | wave 5 |
| **Total** | | **19-26 h of wall clock**, plus owner and lab waits | |

## Cost-aware note

- 33 packet rows: 23 Haiku packets (3 foundation, 20 batch) at about 40k working tokens each, 5 research packets and NR-32b and NR-36 on their domain agents, the NR-10 gate, the lab, and the review and close-out.
- At about two Sonnet review passes per packet and $0.68 a pass, packet reviews cost about $30. Add three wave reviews and the campaign review.
- The five research packets and the lab sessions are the main cost.
- To save money:
  - reuse seeded abilities, which avoids D-NX4 and NX-18;
  - batch by family, so one reference-test shape serves a whole batch;
  - pin hold-fire NPCs with one table-driven test (NR-34), not one test each;
  - run the lab by batch, several NPCs per session.
- Opus only rules (NR-10 and review rulings). It never codes.

## Status docs

`docs/gap-analysis*`, `docs/project-status.md` and `docs/guides/unified-uat.md` change once, in NR-51.
