# NPC combat V2: the remaining roster

Type: campaign ledger. Audience: the orchestrator, the owner and packet agents. Last updated: 2026-11-28 (R3/F1 integrated at `068f2c7fb`; NR-20 done: NR-27a, NR-27b and NR-37 specified in [work-packets-w4-w6.md § Wave 4c](work-packets-w4-w6.md#wave-4c-creature-bindings-the-beacon-and-the-recount-4-packets-on-the-integration-branch); waves 4a, 4b and 4c, NR-38 and the R1/R2/F1 follow-ups (NR-41a, NR-41b, NR-41c, NR-41e) integrated into the PR 2 integration branch (head `7f528e53d` after the wave H1+H2 review fixes), nothing pushed; TEST ONLY / NOT TESTED LIVE). PR 1 of 2 merged to main as #2098 (`066e4b913`); PR 2 carries the remainder listed here.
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
| S1-S9 | NR-10's findings, in [batch-spec.md § 1](batch-spec.md#1-findings-that-change-the-plan): the V1 lineup guard forbids lineup sets (NR-11 relaxes it to a mirror rule, so V1.1 NX-13 waits for NR-11); the reused auto-attack effects deal no damage until NR-11 seeds their NVPs; the B1 world templates, drone 69 and several Goa'uld are friendly (faction 1, 3 or 9), so their fight tests use a probe and NR-36 adds a hostile B1 copy for the lab; D-NR7 breaks the Harset set-5 probe (NR-32b rebases it); the Beacon has no attack in the client, so NR-37 seeds a RECONSTRUCTED one (D-NR13); a lineup row merges with or after its source. | CURRENT CIMMERIA IMPLEMENTATION | seeds and tests at 61b6aa273 | NR-11..36 |

## Batches (ordered by evidence)

| Batch | Family | Templates (NR-01 confirms) | Attack source | Evidence | Wave |
|---|---|---|---|---|---|
Exact rows, sets and packets: [batch-spec.md § 2 and § 4](batch-spec.md#4-template-rows-by-packet).

| Batch | Family | Templates | Attack | Evidence | Wave |
|---|---|---|---|---|---|
| B1 | Firearm humans | 10, 174, 175, 178, 187, 188, 419, 425, 1331 and lineup 1410, 1433, 1434, 1436 (set 366, 9 templates and 4 lineup rows); lineup 1412, 1426, 1438, 1448 (set 3, mirrors); lineup 1411, 1450 (set 1) | set 366 = 559 + 595 | STRONGLY INFERRED (weapon-map.md) | 2 (NR-12, NR-15) |
| B3 | Mechanical | 69, 70, 81 and lineup 1563-1566, 1569 | sets 373-375 (drone family) | STRONGLY INFERRED (NR-06) | 2 (NR-13) |
| B4a | AMBRat | 74, lineup 1554 | set 380 = 983 Bite | RECONSTRUCTED | 2 (NR-14) |
| B2 | Jaffa with a staff | 34, 35, 1406 and 7 lineup rows | V1 set 4 (584 + 710) | STRONGLY INFERRED | 3 (NR-21) |
| B4b | Organic creatures | Carnosaur 71/1559 (381), Rhinolion 75/1560 (382), Lenny 73/1556 (383; 1557 NULL, D-NR3), Twilla 80/1561 (384, stationary) | 983 Bite or 1433 Mob Strike; Twilla adds 1216 | RECONSTRUCTED | 3 (NR-22..25) |
| B5 | Straegis Fighter | 78/1567 | set 385 = 221 | RECONSTRUCTED (NR-08) | 4a (NR-31) |
| B6 | Elec-ribbon Goa'uld | 210, 211, 1404 and lineup 1535, 1536, 1545 | V1 set 4 (D-NR7) | EARLIEST LEGACY DATA | 4a/4b (NR-32a, NR-32b) |
| B7 | Unarmed hostile humanoids | 49 Jaffa and human rows, 1340-1343, and 48 lineup rows | set 390 = 733 Fists (D-NR6) | STRONGLY INFERRED | 4a/4b (NR-33a, NR-33b, NR-26a, NR-26b) |
| B5b | Straegis Beacon | 77, lineup 1568 | set 386 = 3510 Beacon Pulse (new id, D-NX4; presentation 1509) | RECONSTRUCTED (NR-34r) | 4c (NR-37) |
| B8 | Hold fire | Unas, Android, the other family, dummies, neutrals | none | absence | 4a (NR-34 pins) |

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
| D-NR13 | Straegis Beacon (77, lineup 1568) | **Decided (owner, 2026-11-28)** | **The Beacon attacks.** NR-08 found only pet and aura abilities (batch-spec S6), so NR-34r first looks for the Beacon's own attack (client evidence first). NR-37 (integrated `028b9c8b0`) seeds set 386 = ability 3510 (Beacon Pulse, D-NX4) on 77 and 1568, RECONSTRUCTED (NR-34r), NOT TESTED LIVE (presentation 1509 is a pillar on the target per NR-41c, so the visible effect is UNRESOLVED until lab NR-40). NR-34 no longer pins 77 or 1568; NR-31 and NR-35 no longer assert them NULL (amended in [work-packets-w4-w6.md](work-packets-w4-w6.md)). |

> **Architect note (NY-20, 2026-11-28; row above updated by the reconcile the same day).** The owner decided D-NR13 on 2026-11-28: the Straegis Beacon (template 77, lineup 1568) **attacks**. NR-34 therefore needs a research step that finds the Beacon's attack ability (client evidence first; RECONSTRUCTED from its pet and aura abilities only if none exists, labelled as such) before any seed or code, and it is no longer a hold-fire pin for 77 and 1568. The Beacon attacks via ability 3510 (Beacon Pulse), and set 386 is seeded for it by NR-37 (`028b9c8b0`), NOT TESTED LIVE (presentation 1509 is a pillar on the target per NR-41c, so the visible effect is UNRESOLVED until lab NR-40).
>
> NY dependency map (V1.2 ledger `docs/analysis/npc-combat-v1-2/README.md` § Coordination, gate ruling `worknotes/NY-20.md`):
>
> - NR-21 and NR-32a/b (Jaffa set 4, 584/710) **wait for** NY-22a (`getAmmoType=false` on every NPC phase `onSequence`) and NY-26 (D-NY3: hold the ranged band while the ranged ability cools). NY-32 is cancelled.
> - NR-22..25 (creature melee 983/1433 on set 300) **wait for** NY-24b (the `npc_ability_presentation` lookup) and copy NY-31 (ScavDog: set 1600, sequence 3100). Their rows use event sets 1610-1619 and sequences 3120-3129 (reconcile 2026-11-28: NY-53 keeps 1601-1609 and 3101-3119, so the two ranges do not overlap). The bindings are NR-27a/b, specified by NR-20; NR-22..25 themselves seed only the sets.
> - NR-31, NR-33a/b, NR-26a/b and NR-36 **reuse** NY-11 (target hit sequences 2002-2006, integrated); no wait.
> - NR-35 **reuses** the NY-25 name checks and the NY-41 presentation checks.
> - NR-34 waits for nothing in NY; it may reuse NY-22a if the Beacon's ability is a `WP-*` Source.
> - NR-40 and NR-41 run after NY-50, in the same lab lease if possible; NR-50 and NR-51 run with NY-60 and NY-61.

## Packets

Statuses: Ready / BlockedDependency / BlockedDecision / Writing / Review / Integrated / UATPending / Done.

**Integration model (2026-11-28, D-NR12).** PR 1 of 2 merged to main as #2098 (`066e4b913`). PR 2 packets branch from the integration head the orchestrator names and merge back into it; wave 4a was cut at `066e4b913`. "Merged" or "in" in a Depends cell means merged into that integration branch.

**Reconciled 2026-11-28 against git (history; superseded by the table above for waves 3 onward):** integration head `c0fd5fc00` at the time, not pushed. Waves 0-2 are integrated; the sha in each row is the `merge-noff` commit. Wave reviews: wave 0 `ship` (`wave0-review-1`); wave 2 ended `fix` at pass 3, the architect ruled ([worknotes/wave2.md](worknotes/wave2.md)), the ruling was applied at `27c6c9eb5` and the ruling check returned `ship`. No wave 1 review report exists; NR-50 covers it. Re-slice in this reconcile: D-NR13 is decided (the Beacon attacks), so NR-34r (research) and NR-20 (architect step) are new, NR-37 arms the Beacon, NR-27a/b bind the wave 3 creatures to their own presentation (D-NY4), and NR-35 moves to wave 4c. Current dispatch state: [RESUME.md](RESUME.md).

| Packet | Title | Wave | Agent | Depends | Status |
|---|---|---|---|---|---|
| NR-01 | Backlog classification | 0 | packet-coder | none | Integrated `154f62bdf` |
| NR-02 | V2 evidence registry skeleton | 0 | packet-coder | none | Integrated `cdc4c64b8` |
| NR-03 | Debug Area Z14 roster range and test stubs | 0 | rust-gameserver-dev | V1.1 NX-03 | Integrated `3ad1e91b3` |
| NR-04 | Weapon class to auto-attack map | 1 | combat-systems-advisor | none | Integrated `d58ad46a0` |
| NR-05 | AMBRat, Carnosaur and Rhinolion assets | 1 | game-archaeology-specialist | client tree | Integrated `cb3e8c8bf` |
| NR-06 | Lenny, Twilla, drones, BattleWalker and Android assets | 1 | game-archaeology-specialist | client tree | Integrated `89a32db97` |
| NR-07 | Goa'uld and Unas client evidence | 1 | game-archaeology-specialist | client tree | Integrated `286e4058d` |
| NR-08 | Straegis Fighter and Beacon as hostiles | 1 | game-archaeology-specialist | V1.1 NX-04, NX-05; client tree | Integrated `a99c42810` |
| NR-10 | Batch spec (re-slice checkpoint) | gate | architect | NR-01, NR-04..07; D-NR6, 7, 10 | Done 2026-11-28 ([batch-spec.md](batch-spec.md)) |
| NR-11 | V2 ability sets, damage NVPs and the lineup guard | 2 | packet-coder | none | Integrated `0e1c52dee` (wave 2 ruling) |
| NR-12 | B1 firearm humans take set 366 | 2 | packet-coder | NR-11, NR-03 | Integrated `2dbb7525a` (wave 2 ruling) |
| NR-13 | B3 mechanical | 2 | packet-coder | NR-11, NR-03 | Integrated `35c97d517` (wave 2 ruling) |
| NR-14 | B4a AMBRat | 2 | packet-coder | NR-11, NR-03, V1.1 NX-17 | Integrated `de929f1f8` (wave 2 ruling) |
| NR-15 | Retire the 592 placeholder | 2 | packet-coder | NR-12 | Integrated `b6c137edf` (wave 2 ruling) |
| NR-21 | B2 Jaffa take set 4 | 3 | packet-coder | wave 2; V1.2 NY-22a, NY-26 (both in) | Integrated `7b9269be9` |
| NR-22 | B4b Carnosaur | 3 | packet-coder | wave 2, V1.1 NX-17 (in) | Integrated `212ab7f82` |
| NR-23 | B4b Rhinolion | 3 | packet-coder | wave 2 | Integrated `346958789` |
| NR-24 | B4b Lenny | 3 | packet-coder | wave 2 | Integrated `aa2c33420` |
| NR-25 | B4b Twilla Tree (stationary) | 3 | packet-coder | wave 2 | Integrated `2a6d32e45` |
| NR-34r | Straegis Beacon attack research (D-NR13) | 3r | game-archaeology-specialist | client tree (A4) | Integrated `52e9ac57d` |
| NR-20 | Architect step: creature presentation spec (NR-27a/b) and the Beacon arming spec (NR-37) | gate | architect | NR-34r report, wave 3 in | Done 2026-11-28 (§ Wave 4c) |
| NR-31 | B5 Straegis Fighter | 4a | packet-coder | wave 3, NR-08 | Integrated `e4359306a` |
| NR-32a | B6 Goa'uld lord Morrigan | 4a | packet-coder | wave 3; NY-22a, NY-26 (in) | Integrated `a1c7a08d6` |
| NR-33a | B7 unarmed, world rows | 4a | packet-coder | wave 3 | Integrated `4052a577c` |
| NR-34 | B8 hold-fire pins (the Beacon is no longer pinned) | 4a | packet-coder | wave 3 | Integrated `9daa51034` |
| NR-36 | Z14 roster rows for B1, B2, B6, B7 (template 1395) | 4a | rust-gameserver-dev | wave 3 | Integrated `e8289f4e9` |
| NR-32b | B6 Harset Goa'uld and the set-5 probe rebase | 4b | rust-gameserver-dev | NR-32a | Integrated `3542da93d` |
| NR-33b | B7 unarmed Debug Area NPCs | 4b | packet-coder | NR-33a | Integrated `1fb6eebe7` |
| NR-26a | Lineup rows, first half (D-NR4) | 4b | packet-coder | NR-33a | Integrated `78d656933` |
| NR-26b | Lineup rows, second half (D-NR4) | 4b | packet-coder | NR-26a | Integrated `df8a2f988` |
| NR-27a | Creature presentation bindings, first half (D-NY4; event sets 1610-1619, sequences 3120-3129) | 4c | packet-coder | wave 4b in | Integrated `ac9dc6752` |
| NR-27b | Creature presentation bindings, second half; the Beacon wire test; the Z14 doc rows | 4c | packet-coder | NR-27a and NR-37 in (same seed file, `map.len()` pin and test file) | Integrated `c92e5e619` |
| NR-37 | Arm the Straegis Beacon, set 386 = 3510 (D-NR13) | 4c | packet-coder | wave 4b in (NR-31's sets file, NR-36's roster edits) | Integrated `028b9c8b0` |
| NR-35 | Backlog recount and V1/V1.1 regression | 4c | packet-coder | every other wave 4 packet | Integrated `494424c96` |
| NR-38 | Registry seed cites by template id | 4c | packet-coder | NR-27b, NR-37, NR-35 (all merged) | Integrated `a250beae9` |
| NR-40 | Lab UAT by batch | 5 | orchestrator with a lab-driver | wave 4c merged, V1.2 NY-50, ask first | BlockedDependency (lab-gated, unrun: the lab run was SKIPPED for PR 2 by owner decision; follow-up PR after L3. NOT TESTED LIVE) |
| NR-41 | Lab fix packets (reserved) | 5 | packet-coder | NR-40 | BlockedDependency |
| NR-41a | Hostile Debug Area Malfunctioning Drone (template 1396, spawn 14364) | R2 | packet-coder | none (merges after R1) | Integrated `8d0befd37` |
| NR-41b | PRU and ScavDog attack animations; creature radii and RotationRate (RE) | R1 | game-archaeology-specialist | none | Integrated `aad40876c` |
| NR-41c | Straegis Beacon original visual assets (RE; replaces owner check Q6) | R1 | game-archaeology-specialist | none | Integrated `22a50bd39` |
| NR-41e | Physics-box extents of Carnosaur, Rhinolion and BattleWalker (RE; NR-41b ruling) | F1 | game-archaeology-specialist | R1 merged | Integrated `0fba284df` (packet `03e414771`, review fixes `bde92c313`) |
| NR-41d | Melee reach rows for the other large creatures (`3.0 + h` from NR-41e; Titan row 79 stays 7.2 m) | F2 | packet-coder | NX-32c, NR-41e and NX-32d merged | Held: reviewed ship at bbdef6815 on branch npc-combat-v2/nr-41d-large-creature-reach, NOT merged; superseded by NY-54l (reserved; the NY-54k gate decides after L3; NY-54d/e have landed) |
| NR-50 | Campaign review loop (with NX-40, NY-60) | 6 | packet-reviewer | wave 5 | Review (pass 1: `.claude/reports/npc-combat-all/nr-50-campaign-review-1.md`; fix notes applied in the PR 2 close-out) |
| NR-51 | Close-out (with NX-41, NY-61) | 6 | documentation-writer | NR-50 | Done in PR 2 (status-doc lines and UAT rows added, TEST ONLY / NOT TESTED LIVE; `regen.py` is run by ops after) |

NR-41e and the re-specced NR-41d: [../npc-combat-v1-2/worknotes/followup-packets-2026-11-28.md](../npc-combat-v1-2/worknotes/followup-packets-2026-11-28.md) § 4.

NR-09 is not a packet: the lineup-flag question it would answer is in V1.1 NX-09.

## Client-asset gates

| Gate | Blocks | Effect |
|---|---|---|
| A1 | `AN_Android` has no AnimSet | Android holds fire (D-NR9) |
| A2 | No audio bank except `mob_caDroneFlyer` and `mob_scav` | Sound rows UNRESOLVED for every family except drones and ScavDog |
| A3 | The lab has no audio | Sound NOT VERIFIED everywhere |
| A4 | Research needs the owner's client tree (not in git) | NR-05..08 return `blocked - no client tree` without it |
| A5 | Any new ability id needs V1.1 D-NX4 | Resolved: NR-10 reuses a seeded ability for every batch; NR-37 adds 3510 under D-NX4. V1.1 D-NX13 (owner, 2026-11-28) amends D-NX4: V1.1 NX-32b serves 3510's category-2 definition, after the NX-32a trace confirms the need |

## ETA (remaining, estimate)

| Phase | Packets | Working sessions | Gated by | Basis |
|---|---|---|---|---|
| Waves 0-2 | 15 integrated, NR-10 done | done 2026-11-28 | — | evidence (git) |
| Wave 3 plus NR-34r | 5 packet-coder packets, 1 research packet, 1 wave review | done | none | evidence (git) |
| NR-20 | 1 architect step | done 2026-11-28 | — | evidence |
| Wave 4a | 5 packets, 1 wave review | done | wave 3 in | evidence (git) |
| Waves 4b and 4c | 8 packets (two merge chains), 2 wave reviews | done | wave 4a in; NR-20 for 4c | evidence (git) |
| Wave 5 lab | 2-3 lab sessions, 0-3 fix packets | 1-2, plus lab waits | a yes for each session; NY-50 first | estimate |
| Wave 6 | NR-50, NR-51, shared with the combined close | shared | every campaign's last wave | estimate |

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
