# Goa'uld and Unas NPC combat evidence

- **Campaign:** npc-combat-v2, packet NR-07
- **Date:** 2026-11-28
- **Sources:** the user's local client copy (cooked packages under `CookedPC/Packages/`, cooked data paks under `SourceCache.en-us/` (including `CookedDataKismetSeqEvent.pak` and `CookedDataKismetSetEvent.pak`)), read-only; the seeds under `db/resources/`
- **Tools:** `tools/upk_parser.py` (name, import and export tables), throwaway read-only Python over the export bytes (AnimSequence `SequenceName`) and over the cooked paks (ZIP of XML)
- **Related:** [scavdog-combat-assets.md](scavdog-combat-assets.md) (the model for this doc), [../../analysis/npc-combat-v2/README.md](../../analysis/npc-combat-v2/README.md) (decisions D-NR1, D-NR6, D-NR7), [../../analysis/npc-combat-reference/placeholder-inventory.md](../../analysis/npc-combat-reference/placeholder-inventory.md)

## Summary

The client ships a complete Goa'uld ribbon-device kit:

- 35 ribbon BodyComponents (`WP_Ribbon_<Element>_<1..5>A`, seven elements) plus 5 Ashrak blades plus `WP_RoSCStaff`.
- Per-variant ComponentKismetData in `KD_WP-Goauld` (Equip, Unequip, Sing, BurstASR, Hit, HitCrit, HitCrit2x, HitGlance, HitMiss).
- A `RibbonDevice` AnimSet on the Goa'uld male body that has aim poses and two melee attacks.

The cooked item data pairs the non-electric player ribbon items (Radiant, Flame, Star, Boreal, Gelid, Negation and others, about 150 items) with **711 Ribbon Device Melee AA on EventID 6** and **712 Ribbon Device Auto Attack on EventID 7**. The Electricity items (Discharge, Spark, Surge, Bolt, Lightning, one Sun and one Serpent item; about 27 items) bind **710 Staff Melee AA on EventID 6** and **584 Staff Auto Attack on EventID 7**, the Staff abilities. The cooked "Fists" item 2699 carries **733 Fists Melee AA on EventID 6**.

In the seeds, `WP-Goauld.WP_Ribbon_Elec_1A` is the only Goa'uld weapon component. It sits on six templates (210, 211, 1404, 1535, 1536, 1545). Every other Goa'uld template is unarmed.

The Unas have no attack asset of their own. `AR_J_Unas` holds only meshes, materials, textures and armour BodyComponents: no AnimSet, no Kismet, no particle. No cooked ability names the Unas. The Unas ride the Jaffa body. The Jaffa male and female bodies both import a `Hand2Hand` AnimSet that holds four melee attack sequences (`sMAttack1`..`sMAttack4`). So a fist-swing animation for an Unas exists on the client. No Jaffa-body or Goa'uld-body unarmed melee Kismet exists, though; the only unarmed Hand2Hand melee Kismet in the client is the human male's (`KD_WP-Human`).

## Evidence classes

This doc uses the six V1 classes. Nothing here is **ORIGINAL CLIENT VERIFIED**: no claim was confirmed visually in the running client. Rows read straight from a client package table or a cooked pak entry are classed **STRONGLY INFERRED (client package)**: the asset or record exists, but this packet did not observe the client playing it.

| Class | Meaning here |
|---|---|
| ORIGINAL CLIENT VERIFIED | Not used. It needs visual confirmation. |
| EARLIEST LEGACY DATA | The client's cooked data paks (items, abilities, missions, dialogs). |
| CURRENT CIMMERIA IMPLEMENTATION | The seeds and server code as they stand on this branch. |
| STRONGLY INFERRED | Read from a client package's name, import or export table, or from an export's serialized bytes. |
| RECONSTRUCTED | Cimmeria-authored data with no client counterpart. |
| UNRESOLVED | No evidence found. |

## 1. Package inventory

All paths are relative to `CookedPC/Packages/`. Sizes are in bytes.

| Package | Size | Role | Export summary |
|---|---|---|---|
| `Character/WP-Goauld.upk` | 373,747 | Goa'uld weapons | 41 BodyComponent (35 ribbon variants, `WP_AshrakBlade_1A..5A`, `WP_RoSCStaff`), 3 SkeletalMesh (`GA-RoSCStaff00`, `JM_Ash_Knife00`, `RibbionDevice`); imports 346 ComponentKismetData from `KD_WP-Goauld` |
| `Character/KD_WP-Goauld.upk` | 153,370 | Goa'uld weapon Kismet | 369 ComponentKismetData + 369 Recoil; imports 8 ParticleSystem from `VFX-Weapons` |
| `Character/BS_GoauldMale.upk` | 2,083,717 | Goa'uld male body | 1 BodySet, 51 BodyComponent, 20 SkeletalMeshSocket; imports 9 AnimSets from `GM_Animation` |
| `Character/BS_GoauldFemale.upk` | 2,353,724 | Goa'uld female body | 1 BodySet, 41 BodyComponent, 20 SkeletalMeshSocket; imports 9 AnimSets from `GF_Animation` |
| `Character/GM_Animation.upk` | 13,666,996 | Goa'uld male animation | 9 AnimSet, 732 AnimSequence |
| `Character/GF_Animation.upk` | 13,837,716 | Goa'uld female animation | 9 AnimSet, 726 AnimSequence |
| `Character/NPC_Goauld.upk` | 4,064,748 | System Lord costumes | 26 BodyComponent, 27 SkeletalMesh; no weapon, no Kismet |
| `Character/BS_JaffaMale.upk` | 1,988,974 | Jaffa male body (Unas host) | 1 BodySet, 52 BodyComponent, 19 SkeletalMeshSocket; imports 9 AnimSets from `JM_Animation` |
| `Character/BS_JaffaFemale.upk` | 1,284,866 | Jaffa female body | 1 BodySet, 38 BodyComponent, 18 SkeletalMeshSocket |
| `Character/JM_Animation.upk` | 14,278,016 | Jaffa male animation | 9 AnimSet, 738 AnimSequence, 270 AnimNotify_SGWSound |
| `Character/JF_Animation.upk` | 13,617,769 | Jaffa female animation | 9 AnimSet, 738 AnimSequence, 275 AnimNotify_SGWSound |
| `Character/AR_J_Unas.upk` | 2,987,000 | Unas armour parts | 16 BodyComponent, 32 SkeletalMesh, 19 MaterialInstanceConstant, 44 Texture2D, 4 ObjectRedirector; **no AnimSet, Kismet or particle** |
| `Character/KD_WP-Jaffa.upk` | 254,078 | Jaffa weapon Kismet | Staff and Zat melee only (`JF-*_Staff_Melee_*`, `JF-Hit_Zat_Melee_*`); no unarmed or Unas entry |
| `Character/KD_WP-Human.upk` | 355,111 | Human weapon Kismet | holds the only unarmed melee Kismet (`HM-Hand2Hand_Melee_01..04`, `HM-Hand2Hand_Melee_Info`) |
| `KIS-abilities_goauld.upk` | 151,227 | Goa'uld ability Kismet | 124 exports; a generic `KIS-Sub-AbilityTemplate` (gates, delays, 4 SeqAct_PlayRecoil); no ribbon-named or attack-named object |
| `KIS-abilities_jaffa.upk` | 151,174 | Jaffa ability Kismet | 123 exports; the same template shape; no unarmed or Unas object |

## 2. AnimSequences by role

AnimSequence exports are named `AnimSequence` inside their AnimSet. The sequence names below come from each export's `SequenceName` property. Only the attack, aim and reload sequences are listed; every AnimSet also carries idle, locomotion, hit, knockdown, death and loot sequences.

| Body | AnimSet | Attack, aim and reload sequences |
|---|---|---|
| Goa'uld male (`GM_Animation`) | `RibbonDevice` (141) | `sMAttack1`, `sMAttack2`, `sAIM_*` / `cAIM_*` 3x3 aim grid, `sAimIdle`, `cAimIdle` |
| Goa'uld male | `Hand2Hand` (79) | `sMAttack1`, `sMAttack2` |
| Goa'uld male | `Knife` (79) | `sMAttack1`, `sMAttack2` |
| Goa'uld female (`GF_Animation`) | `RibbonDevice` (132) | `sAIM_*` / `cAIM_*` only: **no `sMAttack*` and no `sAimIdle`** |
| Goa'uld female | `Hand2Hand` (80) | `sMAttack1`, `sMAttack2` |
| Jaffa male (`JM_Animation`) | `Hand2Hand` (79) | `sMAttack1`, `sMAttack2`, `sMAttack3`, `sMAttack4` |
| Jaffa female (`JF_Animation`) | `Hand2Hand` (76) | `sMAttack1`, `sMAttack2`, `sMAttack3`, `sMAttack4` |
| Jaffa male and female | `StaffMelee` | `sMAttack1`..`sMAttack3` |

The Jaffa animation packages have no `RibbonDevice` AnimSet. The `GoauldAnimTree` in `SGWAnimTrees.upk` carries its own `SGWAnim_TransitionByStance` nodes.

## 3. Kismet hooks

### 3.1 Ribbon device

`WP-Goauld` imports one ComponentKismetData per variant and role from `KD_WP-Goauld`. For `WP_Ribbon_Elec_1A` these are:

- `GA-Equip_Ribbon_Elec_1A`
- `GA-Unequip_Ribbon_Elec_1A`
- `GA-Sing_Ribbon_Elec_1A`
- `GA-BurstASR_Ribbon_Elec_1A`
- `GA-Hit_Ribbon_Elec_1A`
- `GA-HitCrit_Ribbon_Elec_1A`
- `GA-HitCrit2x_Ribbon_Elec_1A`
- `GA-HitGlance_Ribbon_Elec_1A`
- `GA-HitMiss_Ribbon_Elec_1A`

The ribbon's melee animation hooks are separate:

- `GA-Ribbon_Melee_01` and `GA-Ribbon_Melee_Info` (ComponentKismetData)
- `GM-Ribbon_Melee_01` and `GM-Ribbon_Melee_Info` are ObjectRedirectors in the same package

Every ComponentKismetData export in `KD_WP-Goauld` is paired with a Recoil export.

Elements: Elec, Fire, Ice, Melee, Plasma, Radiation and Sonic. Tiers: 1A to 5A. Plasma has tiers 1A to 4A in the BurstASR set.

`KD_WP-Goauld` imports these ParticleSystems from `VFX-Weapons`:

- `WFX-PlasmaBeam`
- `WFX-PlasmaBeamContinue`
- `WFX-PlasmaHit`
- `WFX-Paralyze`
- `WFX-melee`
- `WFX-blademelee`
- `WFX-backslash`
- `blank`

The cooked Kismet event sequences name the beam particles directly; see §3.4. Seq 2507 uses `WFX-PlasmaBeam` (`pfxBeam`); the attack beams use the other `VFX-Weapons.Goauld.WFX-*` particles.

### 3.2 Weapon-type key

`KIS-abilities_human.upk` holds a Kismet comment that reads "Weapon type Key 1 = Pistol : 2 = SMG : 3 = AR : 4 = LMG : 5 = Rifle : 6 = Shotgun : 7 = Grenade Launcher : 8 = Dart Gun : 9 = Flame Thrower : 10 = Zat : 11 = Staff/Cannon : 13 = Ribbon". So the ribbon is weapon type 13 in the shared ability Kismet.

### 3.3 Unarmed melee

The only Hand2Hand melee ComponentKismetData in the client is the human male's:

- `KD_WP-Human`: `HM-Hand2Hand_Melee_01`..`04` and `HM-Hand2Hand_Melee_Info`, plus `HM-Hand2Hand_Knife_*`.
- `KD_WP-Goauld` has only `Anm_Hand2Hand_Knife_01..03` and `Anm_Hand2HandKnife_Melee_Info` (knife, not fists).
- `KD_WP-Jaffa` has no Hand2Hand entry.

The byte search covered `KIS-Abilities`, `KIS-LogicModules`, `KIS-Global`, `KIS-abilities_human`, `KD_WP-Human` and `KD_MOBs`. It found no Kismet string containing `Unas`, `Fist` or `Unarmed`.

A byte search of every `.upk` under `CookedPC/Packages/` for `Unas` found it only in `AR_J_Unas.upk`, `GP-Props.upk` (corpse props `GP-Unas_Corpse00..04`) and `AN-Arch.upk` (one name, `vUnas`). `CookedDataAbilities`, `CookedDataEffects`, `CookedDataKismetSeqEvent` and `CookedDataKismetSetEvent` contain no `Unas` string.

### 3.4 Cooked Kismet event sequences (EARLIEST LEGACY DATA)

From `CookedDataKismetSeqEvent.pak`: 20 entries name `Goauld`. `KIS-SA_*` is shorthand for `KIS-abilities_human.KIS-SA_*`. Particles are `VFX-Weapons.Goauld.WFX-*` unless shown as `PFX-abilities.PFX-*`.

| Seq | KismetScriptName | EventID | Particle (Kismet NVP) |
|---|---|---|---|
| 1928 | KIS-SA_Effect_Source | 1001 | `PFX-GoauldPet` (pfx1), `PFX-GoauldPetTarget` (pfx2) |
| 1967 | KIS-SA_Beam_Source | 1001 | `WFX-DestructionBeam` (muzzleFlash2) |
| 1985 | KIS-SA_Beam_Source | 1001 | `WFX-KnockDown` (muzzleFlash2) |
| 2184 | KIS-SA_Beam_Source | 1001 | `WFX-DisruptionStream` (muzzleFlash2) |
| 2185 | KIS-SA_Beam_Source | 1001 | `WFX-DisruptionBeam` (muzzleFlash2) |
| 2190 | KIS-SA_Beam_Source | 1001 | `WFX-AnnihilationBeam` (muzzleFlash2) |
| 2198 | KIS-SA_Melee_Source | 1001 | `WFX-WrathofGod` (pfx1) |
| 2199-2203 | KIS-SA_Melee_Target | 2002-2006 | `WFX-WrathofGodHit` (pfx1) |
| 2211 | KIS-SA_Beam_Source | 2008 | `WFX-DisruptionStream` (muzzleFlash2) |
| 2212 | KIS-SA_Beam_Source | 2001 | `WFX-DisruptionStream` (muzzleFlash2) |
| 2291 | KIS-SA_Effect_Target | 2000 | `PFX-GoauldPetTarget` (pfx1) |
| 2292 | KIS-SA_Effect_Source | 1001 | `PFX-GoauldSummon` (pfx1) |
| 2293 | KIS-SA_Effect_Target | 2000 | `PFX-GoauldSummonTarget` (pfx1) |
| 2296 | KIS-SA_Effect_Target | 2000 | `PFX-GoauldMercyTarget` (pfx1) |
| 2297 | KIS-SA_Effect_Source | 1001 | `PFX-GoauldToDeath` (pfx1) |
| 2507 | KIS-SA_Beam_Source_Generic | 2000 | `WFX-PlasmaBeam` (pfxBeam) |

The KismetEventSet entries that carry the beams are `CookedDataKismetSetEvent.pak` sets 1055 (seq 2184, DisruptionStream), 1056 (seq 2185, DisruptionBeam) and 1061 (seq 2190, AnnihilationBeam). Which ability id points at these sets is not mapped.

## 4. Stance, sockets and collision

- **Stance.** `BS_GoauldMale`, `BS_GoauldFemale`, `BS_JaffaMale` and `BS_JaffaFemale` each name `BodyStances` and `MeleeDistance`, and import the `Hand2Hand` AnimSet. Only the Goa'uld bodies import `RibbonDevice`. Only the Jaffa bodies import `TwoHanded`. This packet did not dump the BodyStances property, so the stance-to-AnimSet mapping and the stance an unarmed NPC enters are **UNRESOLVED**.
- **Sockets.** The ribbon mounts on the hand rig: `WP-Goauld` names `LHand`, `LHand7Rig`, `RHand7Rig`, `Muzzle`, `SocketName` and `BodySockets`. The Goa'uld bodies carry 20 SkeletalMeshSocket exports each, the Jaffa bodies 18 to 19. The socket names were not dumped, so which socket takes the ribbon is UNRESOLVED.
- **Collision.** Each body has its own physics asset (`RB_BodySetup` 37 to 42). Nothing is specific to the Goa'uld or the Unas.

## 5. Cooked data

### 5.1 Abilities naming a Goa'uld attack

From `CookedDataAbilities.pak` (EARLIEST LEGACY DATA). Damage shapes are quoted from `AbilityDesc`.

| Ability | Name | Shape |
|---|---|---|
| 711 | Ribbon Device Melee AA | melee auto attack, -100F -10H |
| 712 | Ribbon Device Auto Attack | ranged, -200F -20H, cooldown 2.5, flags 21, MaxRange 0 |
| 1623 | Ribbon Device: Knockdown | -200F -20H |
| 1624 | Ribbon Device: Fear | -200F -20H |
| 1627 | Ribbon Device:Disruption Beam | -200F -20H |
| 1628 | Ribbon Device:Disruption Stream | ticks, -100F -10H |
| 1639 | Ribbon Device:Destruction Beam | -200F -20H |
| 1949 | Ribbon Device: Shot | ranged single target with Fear, -200F -20H, MaxRange 2500, cooldown 3 |
| 2775 | (desc) Ribbon Device: Ranged Single Target Attack w/Suppression | |
| 2846 | Ribbon Device: Lord's Presence | -500F -50H |
| 2717 | Fist of an Angry God | knockdown 8 s; desc names a ribbon ground-target attack |
| 1860, 1930, 1932, 1933 | MS019_Ribbon Device Shot / Knockdown / Fear | mission-scripted variants |
| 2405 | MS020_080905_RibbonDevice:DisruptSould | mission-scripted, 1 ammo |
| 733 | Fists Melee AA | melee auto attack, -100F -10H |
| 1252, 2158 | Dragon Fist, MS020_080817_DragonFist | player fist abilities with stun or knockdown |

711, 712 and 1949 share moniker 4193235610. No cooked ability, effect or event names the Unas.

Other cooked abilities that name the Goa'uld are not attacks: 3002 (Identifying Goa'uld Commander), 687-689 (mini-game abilities). Effect 3472 reads 'Detects Goauld in Dawson, prompts hostility switch'.

### 5.2 Items

From `CookedDataItems.pak` (EARLIEST LEGACY DATA):

- **Item 2699, "Fists".** Description: "These are your fists. There are many like them, but these are yours." It carries `ItemEventSet AbilityID="733" EventID="6"` and `MeleeRanges` 0..3. This is the client's unarmed weapon item.
- **Player ribbon items.** The non-electric Ribbon Device families (Radiant, Flame, Star, Boreal, Gelid, Negation and others, about 150 items, from 4487 onward) each carry two item event sets: **711 on EventID 6** (melee AA) and **712 on EventID 7** (ranged AA).
- **Electricity ribbon items.** The Electricity families (Discharge, Spark, Surge, Bolt, Lightning, one Sun and one Serpent item; about 27 items, 4458 to 4506) bind **710 Staff Melee AA on EventID 6** and **584 Staff Auto Attack on EventID 7**, the Staff abilities.
- **Named System Lord ribbons.** Items 2854 "Zipacna Ribbon Device", 2855 "Amaterasu's Ribbon Device" and 2856 "Morrigan's Ribbon Device" carry no ItemEventSet (container 2).

### 5.3 Mission and dialog text

No mission step describes how a Goa'uld NPC attacks. The Unas text describes the Unas as hostile combatants, but not their attack:

- Mission 941 and 968, "Taming the Unas": "convince him to halt the Unas attacks".
- Missions 808 to 810 and 545: "Defeat the ambushing Unas", "Kill the Unas", "Defeat the Unas guarding the Genetics Lab", "Defeat the Unas Goa'uld rebuilding this area".
- Dialog 2881: "The Unas were chucking some pretty heavy explosives your way". Item 2883, "Unused explosive charge from the modified Unas", says the same. Mission 819 is "Analyze the explosives used by the Unas".
- Mission 1527: "Speak to Lethander to receive a ribbon device".

## 6. Cimmeria seeds (CURRENT CIMMERIA IMPLEMENTATION)

### 6.1 Goa'uld templates

These are the templates on `BS_GoauldMale` or `BS_GoauldFemale`, from `db/resources/Entities/Seed/entity_templates*.sql`. NR-01's census had not landed, so this list comes from the seeds directly.

| Templates | Weapon component | ability_set_id |
|---|---|---|
| 210 Haughty Goa'uld (`entity_templates.sql:790`) | `WP-Goauld.WP_Ribbon_Elec_1A` | 5 |
| 211 Ashrak Assassin (`:800`) | `WP-Goauld.WP_Ribbon_Elec_1A` | 5 |
| 1404 Debug Area Morrigan (`entity_templates_debug_area_lords.sql:28`) | `WP-Goauld.WP_Ribbon_Elec_1A` | NULL |
| 1535, 1536, 1545 lineup twins (`entity_templates_debug_area_lineup.sql:284-323`) | `WP-Goauld.WP_Ribbon_Elec_1A` | NULL |
| 353 Lo'Taur Servant (`entity_templates.sql:1180`) | none | 353 (pet heals and buffs) |
| 17, 41-46, 60-63, 157, 158, 167, 360, 443, 1400-1403, the other lineup twins | none | NULL |

No template uses the Ashrak blade (`WP_AshrakBlade_*`) or another ribbon element.

Ability set 5 (`ability_sets.sql:41`, rows 5→712 and 5→711 in `ability_set_abilities.sql:54,58`) was added by Cimmeria commit 77ca711c9 (Harset H11). It is **RECONSTRUCTED**: the pairing matches the cooked player ribbon items (711 and 712), but no client record ties set 5 to an NPC. Seed ability set 5 (712+711) therefore matches the non-electric ribbon families, not the Elec ribbon the six seed templates carry. RECONSTRUCTED, and in tension with the client pairing.

### 6.2 Unas templates

These are templates 105-110 (male, `BS_JaffaMale`) and 132-137 (female, `BS_JaffaFemale`) in `entity_templates.sql:188-262`, plus lineup twins 1476-1481 and 1517-1522 in `entity_templates_debug_area_lineup.sql:182-275`.

- Every row has a NULL `ability_set_id` and no weapon component.
- The components are `AR_J_Unas.AR_JM_U*` parts plus the base `BS_JM_*` or `BS_JF_*` parts. The female Unas rows also use the male (`AR_JM`) Unas parts.

## 7. Answers

| # | Question | Answer | Class |
|---|---|---|---|
| 1a | Goa'uld template weapon and hand-device components | Only `WP-Goauld.WP_Ribbon_Elec_1A`, on 210, 211, 1404, 1535, 1536 and 1545. Every other Goa'uld template carries none. No template has a hand device (kara'kesh) component; the client has no kara'kesh asset name in `WP-Goauld` or `NPC_Goauld`. The client also ships a Goa'uld staff, `WP-Goauld.WP_RoSCStaff`; no seed template uses it. | CURRENT CIMMERIA IMPLEMENTATION (seeds); STRONGLY INFERRED (client package) for the absence |
| 1b | Ribbon device Kismet | Per-variant `GA-*_Ribbon_<Element>_<n>A` ComponentKismetData in `KD_WP-Goauld` (§3.1), plus `GA-Ribbon_Melee_01` and `GA-Ribbon_Melee_Info` melee hooks (ComponentKismetData); the `GM-Ribbon_Melee_*` pair are ObjectRedirectors | STRONGLY INFERRED (client package) |
| 1c | Ribbon device particles | The cooked Kismet names them: `VFX-Weapons.Goauld.WFX-*` on the beam sequences (§3.4), e.g. `WFX-DestructionBeam` (seq 1967), `WFX-DisruptionStream` (2184) and `WFX-PlasmaBeam` (2507, `pfxBeam`). `KD_WP-Goauld` imports the `VFX-Weapons` particles listed in §3.1. | EARLIEST LEGACY DATA (cooked Kismet paks); STRONGLY INFERRED (client package) for the import list |
| 1d | Ribbon animation on the Goa'uld body | Male: `GM_Animation.RibbonDevice` with an aim grid, `sAimIdle` and `sMAttack1`..`2`. Female: `GF_Animation.RibbonDevice` has the aim grid but **no `sMAttack*` and no `sAimIdle`**. So a female ribbon melee swing has no RibbonDevice sequence. | STRONGLY INFERRED (client package) |
| 1e | Which abilities a ribbon uses | 711 (EventID 6, melee AA) and 712 (EventID 7, ranged AA) from the non-electric cooked ribbon items. The Electricity items (the Elec ribbon the seeds use) bind 710 (Staff Melee AA) and 584 (Staff Auto Attack) instead | EARLIEST LEGACY DATA |
| 2 | Cooked ability, mission text or Kismet naming a Goa'uld NPC attack | Ribbon abilities 1623, 1624, 1627, 1628, 1639, 1949, 2775, 2846 and the MS019/MS020 variants name ribbon attacks, but none names an NPC or carries a caster binding. No mission text describes a Goa'uld NPC attack. The ribbon Kismet is per-weapon, not per-NPC. The Kismet that names the attacks is the beam event sets 1055 (DisruptionStream), 1056 (DisruptionBeam) and 1061 (AnnihilationBeam) (§3.4). | EARLIEST LEGACY DATA; NPC binding UNRESOLVED |
| 3 | Unas attack animation, KIS or ability | None of their own. `AR_J_Unas` has no AnimSet, Kismet or particle. No cooked ability names the Unas. Mission and dialog text says the Unas attack and throw explosives, but no asset or ability encodes it. The Unas inherit the Jaffa body's `Hand2Hand` AnimSet (`sMAttack1`..`4`). The Unas negative covers every `.upk` under `CookedPC/Packages/` (byte search, §3.3) and the four cooked paks named there. | STRONGLY INFERRED (client package); EARLIEST LEGACY DATA for the text; an Unas-specific ability is UNRESOLVED (absent) |
| 4 | Jaffa-body fists animation for an NPC (D-NR6, D-NR1) | The animation exists: `JM_Animation.Hand2Hand` and `JF_Animation.Hand2Hand` each have `sMAttack1`..`4`, and both Jaffa BodySets import `Hand2Hand`. The client's unarmed weapon is item 2699 "Fists" with 733 on EventID 6. No unarmed melee ComponentKismetData exists for the Jaffa (or Goa'uld) body; only `KD_WP-Human` has `HM-Hand2Hand_Melee_*`. Whether an NPC with no weapon component enters the Hand2Hand stance and plays the swing is not shown by the packages. | STRONGLY INFERRED (client package) for the animation; stance entry and swing playback UNRESOLVED (needs a lab look) |

### What this means for the decisions

- **D-NR7 (ribbon where the template or art carries one).** The client pairs the Elec ribbon with 710/584 (staff abilities), not 711/712. Which pair a Goa'uld Elec-ribbon NPC gets is an owner call for D-NR7. This packet makes no change; NR-01 and the coding packets own that.
- **D-NR6 and D-NR1 (733 for unarmed hostiles; Unas hold fire).** The client has the swing animation for the Jaffa body and the 733 ability. It lacks a Jaffa-body unarmed Kismet hook. Whether 733 looks right on an Unas is a lab question. Until it is answered, D-NR1 "hold fire unless evidence is found" still stands: the evidence found is an animation, not an Unas attack record.

## Reproduce

Paths are relative to the client's `SGWGame` folder (read-only).

- Export tables (§1, §4): `PackageReader(path)`, then `p.parse()`, from `tools/upk_parser.py` (or `upk_info --exports`). Histograms count `get_export_class_name(e)`.
- Per-AnimSet sequence names (§2): for each export with `get_export_class_name(e)=='AnimSequence'`, read `p.read_export_properties(e).get('SequenceName')`, grouped by `e.package_index` against the AnimSet export index. This raises on `GF_Animation` and a few `Generic` exports, which are skipped (1 `Generic` sequence in GF, 2 in JM; no attack sequence is affected).
- Cooked paks (§3.4, §5): `zipfile.ZipFile(...CookedData<X>.pak).read('_<id>')` returns XML. Entries used: Abilities `_711 _712 _733 _1623` and the others in §5.1; Items `_2699`, `_2854-6` and `_4458-4540`; Kismet sequences `_1967`, `_2184`, `_2507` and the rest of §3.4.
- Unas byte search (§3.3): `b'Unas' in bytes` over every `.upk` under `CookedPC/Packages/`.

## Open questions

1. Which BodyStance does an NPC enter when its template carries no weapon component? Dump `BodyStances` on `BS_JaffaMale` (`upk_info --properties`), or watch an Unas in the lab.
2. Does 733 on an Unas play `JM_Animation.Hand2Hand.sMAttack*` without a Jaffa-body Hand2Hand ComponentKismetData? This needs a lab look before any ORIGINAL CLIENT VERIFIED claim.
3. Which ability id points at event sets 1055, 1056 and 1061 (§3.4)?
4. A female Goa'uld with a ribbon has no RibbonDevice melee sequence. Does 711 on a female fall back to Hand2Hand, or play nothing? No female template carries a ribbon today, so it matters only if one is added.
5. The Unas explosives in dialog 2881 and item 2883 have no matching ability. They may have been a scripted encounter that never shipped.
