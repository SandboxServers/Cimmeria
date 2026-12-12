# NPC combat master: Jaffa ability candidates (NM-J17)

Packet NM-J17, campaign npc-combat-master, Addendum 8 § 5.5 (disposition rows 7J and 18). Research only: no code, seed or client file changed. **This file makes no assignment.** It is the input to D-NM105 ([addendum-8-gate.md](../addendum-8-gate.md)); every role below is a PROPOSAL.

**Status of every row: TEST ONLY / NOT TESTED LIVE.** Seeds, enums and Rust source were read at worktree base `93fd81794`; four cooked packages were copied to `%TEMP%\NM-J17\` and parsed with `tools/upk_parser.py` (`PackageReader`). No lab, live client, x64dbg or Ghidra pass. Nothing here says what the client plays; "event set present" means only that the server would send `onSequence`.

## Sources and hashes

Client root: the local QA client copy `Stargate Worlds-QA\Working`. Read-only; each file was copied first and the copy parsed.

| Client file (relative to client root) | Bytes | SHA-256 |
|---|---|---|
| `SGWGame\CookedPC\Packages\KIS-abilities_jaffa.upk` | 151,174 | `AF8431DDF88723AC4251D55AD8344F82D3E774B3519594B2B6B43A7E7B012866` |
| `SGWGame\CookedPC\Packages\KIS-abilities_goauld.upk` | 151,227 | `47E5547EBDA0A7851F47C62B76294FAEF1976C80618810139A8EF8645EB4A131` |
| `SGWGame\CookedPC\Packages\KIS-abilities_human.upk` | 5,788,178 | `EEA0AD485F0B7D3D5734B78B6E02CC303416DB1A95323785EC0F8EBA543C7971` |
| `SGWGame\CookedPC\Packages\Character\PFX-abilities.upk` | 63,670,695 | `5D1C3D43529CCC786D6C763C95335466E2EF9D1EF22C870215BC1F06C8345F0E` |

Every client hash above except `KIS-abilities_goauld.upk` equals the row for the same file in [../worknotes/nm-j02-build-identity.md](../worknotes/nm-j02-build-identity.md); J02 has no row for `KIS-abilities_goauld.upk`, so that hash is this note's own.

| Repo source (at `93fd81794`) | Used for |
|---|---|
| `db/resources/Abilities/Seed/abilities.sql` (lines in the tables) | ability rows |
| `db/resources/Effects/Seed/effects.sql`, `effect_nvps.sql`, `effect_nvps_npc_v2.sql`, `effect_nvps_straegis_titan.sql` | effects and damage values |
| `db/resources/Events/Seed/event_sets.sql`, `event_sets_sequences.sql`, `sequences.sql`, `sequences_nvp.sql` | presentation chain |
| `db/resources/Abilities/Seed/ability_sets.sql`, `ability_set_abilities.sql`; `db/resources/Entities/Seed/monikers.sql` | set membership, item monikers |
| `entities/defs/enumerations.xml` (`EAbilityFlags` :33, `ETargetType` :64, `EEffectFlag` :1094) | flag decoding |
| `crates/cell-combat/src/cell/abilities/use_ability/warmup/interrupt.rs:25-41` | warmup interrupt reasons |
| `crates/cell-combat/src/cell/abilities/use_ability/presentation.rs:18-51`, `crates/cell-combat/src/cell/abilities/use_ability/sequence.rs:205-219`, `db/resources/Entities/Seed/npc_ability_presentation.sql` | per-template event-set override and the no-event-set gate |
| [ability-evidence.md](ability-evidence.md), [assignment-proposals-jaffa.md](assignment-proposals-jaffa.md), `docs/reverse-engineering/findings/reference-npc-presentation.md`, `.../goauld-and-unas-combat-evidence.md`, [../re/sound-inventory.md](../re/sound-inventory.md), [../re/sound-propagation.md](../re/sound-propagation.md) | prior evidence, not re-derived |

Neither read-first note covers these 17 abilities beyond 1652 and 1654 (pet sets 351 and 352, RECONSTRUCTED PT-11); `assignment-proposals-jaffa.md` holds only the Unas and 1333 rows. Everything below is new.

## Decoding keys

- **Export numbers.** `KD_WP-Jaffa` numbers in square brackets are 0-based `upk_parser` indexes (the 1-based number is one higher: [467] is export 468 in [../re/jaffa-staff-ranged-presentation.md](../re/jaffa-staff-ranged-presentation.md)).
- `EAbilityFlags` values seen: **21** = WeaponBar 1 + UseWeaponRange 4 + Response 16. **117** = 21 + PetToggled 32 + PetTrained 64. **84** = UseWeaponRange + Response + PetTrained. **273** = WeaponBar + Response + ForceStanding 256. **1557** = 21 + DoNotActivate_AutoCycle 512 + Deactivate_AutoCycle 1024. **0** = none (ORIGINAL CLIENT VERIFIED enum names via the shipped `.def` enum; values on rows are EARLIEST LEGACY DATA).
- `ETargetType`: 1 Self, 2 Target, 3 Ground.
- `EEffectFlag` values seen: 512 SequenceOnStart; 64 SequenceOnFinish; 70 = 64 + ClearOnDeath 4 + Offline_Time_Counts 2; 21 = Beneficial 1 + ClearOnDeath + DontUseQR 16. Also 4194304 CalculateQRFromTarget (effect 2140 only).
- **Cost.** The seed has no caster-cost column. "-500F / -50H" in a description is damage to the target's Focus and Health. No candidate has a Health or Focus cost to the caster (EARLIEST LEGACY DATA, by absence).
- **Damage values.** Of the 34 candidate effects, only 2140 has `effect_nvps` rows (`FocusDamage 300`, `HealthDamage 30`, `effect_nvps.sql:584-585`). Every other "-xF/-yH" exists only as description text (EARLIEST LEGACY DATA). What the server does with an NVP-less damage effect is UNRESOLVED here; `ability_set_abilities.sql:89` records that 1652 "deals nothing" for this reason (CURRENT CIMMERIA IMPLEMENTATION per that comment).
- **Item monikers** (`monikers.sql`): 1383013887 `ITEM_Staff`, 2035259765 `ITEM_Shotgun`, 3212632871 `Soldier_Command`. The other moniker hashes on these rows (61434600, 1470900795, 2684233211, 3747947334, 3748251909, 1995443945) have no `monikers.sql` row: UNRESOLVED.
- **Selection.** The NPC AI picks the lowest-id off-cooldown ability in its set (CURRENT CIMMERIA IMPLEMENTATION, per ability-evidence.md). A cooldown-0 ability placed below a staff auto-attack id would therefore be chosen every time.

## Facts that hold for all 17

- Every candidate effect has `event_set_id` NULL and `script_name` NULL (EARLIEST LEGACY DATA). Presentation comes from the ability's own `event_set_id`, or from a per-template override row in `npc_ability_presentation` (`template_id`, `ability_id`, `event_set_id`; CURRENT CIMMERIA IMPLEMENTATION, `presentation.rs:18-51`). No override row exists for any of the 17 abilities. The only Jaffa override rows are `(34, 584, 1644)`, `(1380, 584, 1644)` and `(1381, 584, 1644)` (`npc_ability_presentation.sql:45-47`; set 1644 swaps sequence 3 for 3154, see [../re/jaffa-staff-ranged-presentation.md](../re/jaffa-staff-ranged-presentation.md) section 4).
- Only five candidates have an event set: 1482, 1652, 1691, 1695 and 1833, all **event set 3** "Generic single-shot weapon use (channelable)" (EARLIEST LEGACY DATA). Set 3 resolves to `KIS-abilities_human.KIS-SA_Sing_Source` (sequences 3, 2182, 2617, 2618, 2619) plus `KIS-SA_Effect_Source` (2969) per reference-npc-presentation.md. The other twelve have no event set: by the H11 rule they would play nothing (CURRENT CIMMERIA IMPLEMENTATION, `use_ability/sequence.rs:205-219`; the seed comment `ability_sets.sql:26-28` still cites the old `handle.rs:524`).
- With set 3 on a staff Jaffa, the animation and sound come from the wearer's weapon Kismet, `KD_WP-Jaffa` [467] `JF-Sing_Staff_Plasma_4A`, sound `staff_plasma_4a/atk/sing`, hits [76], [155], [232], [310], [388] (ORIGINAL CLIENT VERIFIED for ability 584, `sound-inventory.md:69-71`). That the same KD entry serves 1482/1652/1691/1695 is STRONGLY INFERRED: set 3 is weapon-generic, so they would play the same muzzle flash, recoil and fire sound as the auto-attack but, without the `pfxDart` override that set 1644 gives 584 on templates 34, 1380 and 1381, no visible bolt (NM-J13 section 4; STRONGLY INFERRED, NOT TESTED LIVE).
- `KIS-SA_Sing_Source_Ground` exists in `KIS-abilities_human` (export 2618) but no candidate's event set uses it (ORIGINAL CLIENT VERIFIED asset; usage EARLIEST LEGACY DATA). Ground-target 1482 therefore uses the plain single-shot template.
- Seed comment drift: `ability_sets.sql:29-30` says 1482 has a NULL `event_set_id` and that only 35 rows have one. The 1482 row has carried `event_set_id = 3` since the 2026-03-02 schema split (`git blame` → `4b8dea9f2`), and 260 rows have a non-NULL value today. The comment is stale; R9 forbids fixing it here (open item O6).
- No candidate is in any ability set except 1652 (set 351) and 1654 (set 352). Sequence ids 1724, 2327, 2329 and 2330 also exist in `sequences.sql`; they are id collisions, unrelated to these abilities.
- Effect flags 512/64/70 on 2068, 2364, 3325, 3330, 3331, 3332, 3333, 3335, 3336, 3348, 3560, 3561, 3562, 3563, 2727 ask for an effect sequence, but every such effect has a NULL event set, so there is nothing to play (STRONGLY INFERRED from the data; client behaviour UNRESOLVED).
- `MS018_063008`, `MS019`, `MS020_080829`, `MS020_080818` prefixes, `training_cost 0` and `IconMissing` mark 1679-2449 as a separate authoring batch with no trainer. Reading the digits as 2008 dates (06/30/08, 08/29/08) is a guess: UNRESOLVED.
- Interrupt: no candidate effect has `EF_ClearOnDamage`. Cimmeria's warmup interrupts on caster death, bandolier slot or weapon change, caster movement, target lost, out of range, no line of sight (`interrupt.rs:25-41`, CURRENT CIMMERIA IMPLEMENTATION). Whether the NPC AI cast path honours the same warmup interrupts was not checked: UNRESOLVED. The 2009 server's interrupt rules for these rows: UNRESOLVED.

## Table A: definitions (all EARLIEST LEGACY DATA unless marked)

Range: `0` with UseWeaponRange (flag 4) means the weapon's range. Damage: description text, NVP-backed only where noted.

| Id | Name (`abilities.sql` line) | Type | Weapon (item moniker) | Target / TCM | Range | Cooldown s | Warmup s | Target damage (Focus / Health) | Threat / taunt | Flags | Effects |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1482 | Ground Blast (L261) | DD | Staff (`ITEM_Staff`) | 3 Ground / AERadius Short, Narrow | 3000 | 3 | 2 | -500/-50 primary; secondary 2140 -300/-30 (**NVP-backed**) | Undefined / 0 | 21 | 2140 damage, 1778 Explosion VFX |
| 1652 | Jaffa: Double Blast (L381) | DD | none on row; Jaffa pet's staff | 2 Target / Single | 3000 | 4 | 0 | 2015: 2 pulses -250/-25, delay 1 (no NVP); ability desc -300/-30 | Undefined / 0 | 117 | 2015 |
| 1654 | Prime: Focus Degeneration (L388) | Undefined | none | 2 Target / Single | weapon | 4 | 0 | 4086: -10% Focus, 8 ticks, 1 s (no NVP) | Undefined / 0 | 84 | 4086 |
| 1676 | MS018_063008_Leadership (L405) | Heal | none | 1 Self / AERadius Short | 0 | 0 | 2 | none; +50% Focus regen 20 s | **High** / 0 | 0 | 2061 AE buff 20 s, 2062 self buff 20 s |
| 1679 | MS018_063008_Double Blast (L413) | DD | none on row (desc "Staff") | 2 / Single | weapon | 0 | 0 | 2068: -300/-30 (desc: 2 × -150/-15) | Undefined / 0 | 1557 | 2068 |
| 1691 | MS018_062008_Radiated Blasts (L417) | DD | Staff | 2 / Single | weapon | 0 | 0 | 2096: 5 pulses, 0.8 s, channeled; -200/-20 | Undefined / 0 | 21 | 2096 |
| 1695 | MS018_062008_Reign Of Chaos (L439) | DD | Staff | 2 / Single | weapon | 0 | 0 | 2101: 5 pulses, 0.8 s, channeled; -200/-20 | Undefined / 0 | 21 | 2101 |
| 1724 | Intimidation (L2313) | Debuff | none | 2 / Single | 2000 | 45 | 0 | none; 2727 Fear 10 s | Undefined / **100** | 273 | 2727 Fear, 2726 Mental Resist |
| 1833 | MS019_DoublePump (L486) | DD | **Shotgun** (`ITEM_Shotgun`) | 2 / Single | weapon | 0 | 0 | 2319: 2 pulses, 1.5 s, channeled; -200/-20 | Undefined / 0 | 21 | 2319 |
| 1859 | MS019_Rapid Blasts (L489) | DD | none on row (desc "Staff") | 2 / Single | weapon | 0 | 0 | 2364: -200/-20 | Undefined / 0 | 1557 | 2364 |
| 2327 | MS020_080829_ChargedBlast (L861) | DD | none (desc "Staff") | 2 / AECone, Weapon, Beam | weapon | 0 | 2 | 3321 single, 3320 cone; -400/-40 each per effect desc (row desc -200/-20) | Undefined / 0 | 1557 | 3321, 3320 |
| 2329 | MS020_080829_Starburst (L865) | DD | none on row (desc "Staff") | 3 Ground / AERadius Medium | 3000 | 0 | 2 | 3325: -500/-50 | Undefined / 0 | 1557 | 3326 VFX, 3325 |
| 2330 | MS020_080829_Stormburst (L868) | DD | none on row (desc "Staff") | 3 Ground / AERadius Medium | 3000 | 0 | 2 | 3327: -500/-50 | Undefined / 0 | 1557 | 3348 "Add Staff Rain Effect to Mob" 10 s, 3328 VFX, 3327 |
| 2332 | MS020_080829_MaximumBlast (L871) | DD | none on row (desc "Staff") | 3 Ground / AERadius Medium | 3000 | 0 | 2 | 3330: -1000/-100 | Undefined / 0 | 1557 | 3331 "Staff Blast", 3330 |
| 2333 | MS020_080829_WeaponofTerror (L874) | DD | none on row (desc "Staff") | 2 / AECone, Weapon, Beam | weapon | 0 | 2 | 3336 single, 3335 cone -400/-40; 3332/3333 Fear 10 s, delay 1 | Undefined / 0 | 1557 | 3333, 3336, 3332, 3335 |
| 2445 | MS020_080818_MultiPump (L939) | DD | none on row (desc "Staff") | 2 / Single | weapon | 0 | 0 | 3560 single -200/-20; 3563 secondary cone (Short, Medium) | Undefined / 0 | 1557 | 3563, 3562/3561 KnockBack, 3560 |
| 2449 | MS020_080818_IncinerateArea (L942) | DD | none on row (desc "Staff") | 3 Ground / AERadius Short | 3000 | 0 | 2 | 3610 -500/-50; 3570 Flame DOT 30 s, delay 1 | Undefined / 0 | 1557 | 3610, 3609 fire VFX 30 s, 3571 Flame BC 30 s, 3570 Flame DOT 30 s |

Player access (EARLIEST LEGACY DATA): 1482 is a Sholva (Heritage, L10, prereq 1481) and Goa'uld Battle Lord (L15, prereq 1481) tree ability; 1652 and 1654 are Goa'uld Servant Lord L20 pet commands (trainer list 350 offers 1643/1644/1645/1652/1654, `entity_templates.sql:1269` comment); 1724 is Sholva Tactics L10 (prereq 1723). The other 13 are on no tree.

## Table B: presentation, play and proposed role

"VFX asset" names a `PFX-abilities.upk` ParticleSystem export that matches by name (ORIGINAL CLIENT VERIFIED that the asset exists; that the original game used it for this ability is a PROPOSAL unless a seed row binds it).

| Id | Event set / Kismet | Animation and audio | VFX | Interrupt | Counterplay | Role (PROPOSAL) |
|---|---|---|---|---|---|---|
| 1482 | 3 / `KIS-SA_Sing_Source` | staff sing clip and `staff_plasma_4a/atk/sing` via `KD_WP-Jaffa` [467] (STRONGLY INFERRED); no bolt without a per-template set 1644 style override | effect 1778 "Explosion VFX" has no event set: none sent. Name match `PFX-BlastRadius5m..40m` | 2 s warmup (movement, LOS, range, death) | leave the radius during the 2 s warmup | **heavy** (AE denial; only candidate with real damage values and a presentation) |
| 1652 | 3 / `KIS-SA_Sing_Source` | as 1482 | none | none (no warmup) | none specific | **not for the ladder**: a PetTrained, PetToggled pet command already in pet set 351; an NPC copy would need its own row. Fallback soldier |
| 1654 | none | none | none | none | none | **not for the ladder** (pet command, set 352, no presentation) |
| 1676 | none (event set 308 "Leadership ability" exists, unwired) | none today; set 308 → sequence 392 would carry `sfx1 abil_hum/unique/Leadership` (EARLIEST LEGACY DATA, unwired) | 308 → sequence 392 `KIS-SA_Effect_Target`, pfx1 `PFX-abilities.PFX-leadership`; also `PFX-LeadershipAOE_med` and the `PFX-LeadershipAOE_med_BC` body component on BS_JaffaMale/BS_JaffaFemale | 2 s warmup | kill or interrupt the buffer first | **captain** (group buff, High threat) |
| 1679 | none | none | none | none | none | not proposed (mission one-off, no presentation, no damage values) |
| 1691 | 3 / `KIS-SA_Sing_Source` | as 1482; no bolt without a per-template set 1644 style override | none | channel: 5 × 0.8 s; Cimmeria cancels a channel on caster movement | break line of sight, or close in to force movement | **ranged specialist** |
| 1695 | 3 / `KIS-SA_Sing_Source` | as 1482; no bolt without a per-template set 1644 style override | none | as 1691 | as 1691 | **elite** (same shape as 1691; name suggests a stronger variant, numbers equal) |
| 1724 | none (event set 623 "Intimidate ability target" exists, unwired) | none today; set 623 → sequence 1164 would carry `sfx1 abil_hum/unique/intimidationE` (EARLIEST LEGACY DATA, unwired) | 623 → sequence 1164 `KIS-SA_Effect_Target`, pfx1 `PFX-abilities.PFX-IntimidateTarget`; also `PFX-Intimidate`, `PFX-attentionFear`, `PFX-PriorityStateFear*` | none (instant) | Mental Resist effect 2726 suggests a resist check: UNRESOLVED | **officer** (45 s fear, taunt 100) |
| 1833 | 3 / `KIS-SA_Sing_Source` | resolves through the wearer's shotgun KD, not the staff | none | channel 2 × 1.5 s | as 1691 | **not for staff Jaffa**: needs `ITEM_Shotgun`. Fits a shotgun-armed human |
| 1859 | none | none | none | none | none | not proposed (no presentation) |
| 2327 | none | none | `PFX-BlastCone*` by name only | 2 s warmup | step out of the cone | **heavy** (after an event set is chosen) |
| 2329 | none | none | 3326 VFX effect, no event set | 2 s warmup | leave the radius | **heavy** (alternate to 1482) |
| 2330 | none | none | 3348 "Staff Rain" on the caster, 3328 VFX; no event set | 2 s warmup | leave the radius | **elite** |
| 2332 | none | none | 3331 "Staff Blast", no event set | 2 s warmup | leave the radius; 1000/100 is the largest number in the list | **boss** |
| 2333 | none | none | Fear: `PFX-attentionAoEFear` by name only | 2 s warmup | step out of the cone | **royal guard** |
| 2445 | none | none | none | none | KnockBack (3561/3562): keep distance | **guard** |
| 2449 | none | none | 3609 fire VFX 30 s; `PFX-DOTflame`, `PFX-StanceIncinerate` by name only | 2 s warmup | leave the burning area (30 s) | **elite** |

Twelve of the seventeen would be invisible on the client today: no event set, so no `onSequence` (CURRENT CIMMERIA IMPLEMENTATION, H11). Assigning any of them to a ladder role needs an event set, either set on the ability row or, per template, in `npc_ability_presentation`; that choice would be RECONSTRUCTED under its own decision id.

## KIS-abilities_jaffa exports 40 and 41

ORIGINAL CLIENT VERIFIED (parsed from the copy, `KIS-abilities_jaffa.upk` above):

- Package shape: 150 names, 35 imports, 123 exports, uncompressed. Export numbers in this section are 1-based: `upk_parser` prints the first export as index 0, so Export 1 is its `[0]` ObjectRedirector `Test`. Top-level sequences: `Death` (56), `KIS-death` (61) and `KIS-reload` (62); the last two are 12-byte empty stubs.
- `Death` (56) holds 11 objects: `SeqEvent_EntityDeath` (47), `SeqEvent_ActionBegin` (44), `SeqEvent_ActionInterrupt` (46), `SeqEvent_ActionEnd` (45), two sub-sequences `KIS-Sub-AbilityTemplate_0` (57) and `KIS-Sub-AbilityTemplate_4` (59), both with `ObjComment` "seq version - 000", two `SeqVar_Bool` (74, 75, both true), a `SeqVar_Object` (121), and `SeqVar_Name` (118) with `NameValue` `sDeath`.
- Each template copy holds the generic sub-ability graph: Delay, Destroy, FinishSequence, six Gates, GetDistance, MathOperations, PlayBIE, PlayOneShot, two PlayRecoil, PlaySound, SetFloat, CompareBool and a `Speed_Sound_Delay_0` sub-sequence (58, 60). That spelling is why `sound-propagation.md:70` finds no `SpeedSoundDelay` name here: the two notes agree.
- **Export 40** = `SeqAct_SpawnEmitter` in `KIS-Sub-AbilityTemplate_0`: `ParticleSystem` = import -35 `PFX-abilities.PFX-leadership`, `BoneName` `Origin`, `RelativeOffset` (0, 0, 120), `RelativeRotation` (0, 16384, 0), hard-attached.
- **Export 41** = the same node in `KIS-Sub-AbilityTemplate_4`: import -34 `PFX-abilities.PFX-IntimidateTarget`, offset (0, 25, 120), same bone and rotation.
- The package imports no SoundCue, AnimSet or AnimSequence. PlaySound, PlayOneShot and PlayBIE have no asset of their own; their names come from variables.
- `KIS-abilities_goauld.upk` holds a structurally identical `Death` graph (same object names; bytes not compared, and its `Death` export is 140 bytes against 168 here): the same import list ending in `PFX-abilities`, `PFX-IntimidateTarget`, `PFX-leadership`, and the emitters at exports 41 and 42 (both 3,974 bytes, as in the Jaffa package). `KIS-abilities_human.upk` has its own `Death` (export 2585, 528 bytes) and imports `PFX-Intimidate` and `PFX-IntimidateTarget` but not `PFX-leadership`.

**Why they sit under `Death`** (STRONGLY INFERRED; the cause is not proven): `Death` is a scratch or scaffold sequence, not death logic. Evidence: (1) the same graph appears in the Goa'uld package, so it is a per-race package scaffold, not Jaffa design; (2) its children are two pasted copies of the generic ability template at version 000, which run on ActionBegin/End/Interrupt, not only on EntityDeath; (3) the emitters sit 120 units above the `Origin` bone, the placement of a head-top status marker, and the two particle systems are the leadership and intimidate markers that seed sequences 392 and 1164 use through `KIS-SA_Effect_Target`; (4) the package's other sequences are empty stubs and its first export is named `Test`. The likely reading is that an author tested the leadership and intimidate markers inside a template copy that sat in a sequence named `Death`, and the package was cooked as-is.

Reachability: no seed row references any `KIS-abilities_jaffa.*` sequence (reference-npc-presentation.md; EARLIEST LEGACY DATA), so the server never asks for it (CURRENT CIMMERIA IMPLEMENTATION). Whether the client binds a sequence named `Death` natively on entity death: UNRESOLVED (no Ghidra pass).

## Answers

- Q1 Definitions, weapon, target, range, cooldown, warmup: Table A. EARLIEST LEGACY DATA.
- Q2 Health/Focus cost: none on any row; the F/H numbers are target damage, and only effect 2140 (1482) has NVP-backed values. EARLIEST LEGACY DATA.
- Q3 Threat: Undefined on all but 1676 (High); taunt 100 only on 1724. EARLIEST LEGACY DATA.
- Q4 Event set and Kismet: event set 3 → `KIS-abilities_human.KIS-SA_Sing_Source` on 1482, 1652, 1691, 1695, 1833; the other twelve have none. EARLIEST LEGACY DATA.
- Q5 Animation and audio: on a staff Jaffa, set 3 would play the staff sing clip and `staff_plasma_4a/atk/sing` from `KD_WP-Jaffa` [467]. STRONGLY INFERRED (verified for 584 only). The rest: none.
- Q6 VFX: no candidate binds a VFX through the seed; event sets 308 (`PFX-leadership`) and 623 (`PFX-IntimidateTarget`) exist but no ability uses them; their sequences 392 and 1164 also name the sounds `abil_hum/unique/Leadership` and `abil_hum/unique/intimidationE`. Name-matched assets are listed in Table B. ORIGINAL CLIENT VERIFIED (assets) / PROPOSAL (pairing).
- Q7 Interrupt: warmup and channel interrupts are Cimmeria's (`interrupt.rs:25-41`), CURRENT CIMMERIA IMPLEMENTATION; the 2009 rules for these rows are UNRESOLVED.
- Q8 Counterplay: implied by shape only (radius, cone, warmup, knockback, fear): PROPOSAL.
- Q9 Roles: Table B. PROPOSAL. Presentation partly ready (flash and sound, no bolt without an override row): 1482 (heavy), 1691 (ranged specialist), 1695 (elite). Usable after an event set is chosen: 1676 (captain, set 308 is the obvious candidate), 1724 (officer, set 623), 2327/2329 (heavy), 2330/2449 (elite), 2332 (boss), 2333 (royal guard), 2445 (guard). Not for staff Jaffa: 1652, 1654 (pet commands), 1833 (shotgun), 1679, 1859 (no presentation, no data).
- Q10 Exports 40/41: `SeqAct_SpawnEmitter` nodes spawning `PFX-leadership` (40) and `PFX-IntimidateTarget` (41) above the `Origin` bone, inside two copies of the generic ability template. ORIGINAL CLIENT VERIFIED.
- Q11 Why under `Death`: a cooked scratch scaffold shared with the Goa'uld package, not death logic. STRONGLY INFERRED.

## What this does not settle

- O1 Whether the original game gave any of these abilities to a Jaffa NPC. No client table maps templates to abilities (ability-evidence.md headline): UNRESOLVED, and D-NM105 decides.
- O2 Damage for the sixteen effects without NVP rows; any number chosen is RECONSTRUCTED.
- O3 Which event set each presentation-less ability should get (308 and 623 are candidates for 1676 and 1724, nothing obvious for the MS020 batch); and whether set 3 on a ground-target ability looks right on the client (NOT TESTED LIVE).
- O4 Whether NPC casts honour the warmup interrupts, and what the 2009 server did.
- O5 Whether the client runs the `Death` sequence natively on entity death (needs a Ghidra pass on sequence binding).
- O6 `ability_sets.sql:29-30` is stale (1482 has event set 3; 260 rows have one, not 35). A seed-comment fix belongs to a later packet.
- O7 The meaning of the `MS0xx_mmddyy` prefixes and of the six unnamed moniker hashes.
- O8 What effect 2726 "Mental Resist" does, and whether it gates the fear.
