# NM-C09: combat sound inventory per roster NPC

> Packet NM-C09 of the NPC combat master campaign ([work-packets-c2.md](../work-packets-c2.md)). For each of the 22 templates in the PR #2100 roster ([completion-matrix.md](../completion-matrix.md#the-tested-roster)), this lists the attack, hit and death sound, how each one is triggered, and the evidence. It also answers the NID 24 timing question, says what would reference `abil_strae.fev`, and lists every sound the roster needs but cannot get. **TEST ONLY / NOT TESTED LIVE.** This is a static read of the client data. No lab run and no debugger was used.

## Sources and method

| Source | What was read | Evidence class |
|---|---|---|
| `Engine\Config\GameplayEngine.ini`, `[FMODAudio.Projects]` (line 64 on) | which `.fev` projects the client registers by name | ORIGINAL CLIENT VERIFIED |
| `SGWGame\Content\audio\**\*.fev` (281 files) | whether a project file exists, and its group and event names | ORIGINAL CLIENT VERIFIED |
| Cooked packages under `SGWGame\CookedPC\Packages\Character\`: `MOB_*` (14 roster bodies), `KD_MOBs`, `KD_WP-Jaffa`, `KD_WP-Human`, `KD_WP-Goauld`, `KD_WP-Asgard`, `KD_VOX-Human`, `BS_HumanMale`, `BS_JaffaMale`, `BS_GoauldMale`, `BS_Drones`; and `KIS-abilities_straegis` | every FMOD path string (`project/group/event`) in every export's serial data, with the export index, class and name | ORIGINAL CLIENT VERIFIED |
| [client-combat-timing.md §Q3](client-combat-timing.md#q3-when-does-the-fmod-sound-trigger) and [npc-ranged-weapon-fx-kismet.md](../../../reverse-engineering/findings/npc-ranged-weapon-fx-kismet.md) | which Kismet node plays the weapon sound, and its delay | ORIGINAL CLIENT VERIFIED (script structure) |
| [straegis-sound-evidence.md](../../../reverse-engineering/findings/straegis-sound-evidence.md) (NY-54h), [scavdog-attack-binding.md](../../../reverse-engineering/findings/scavdog-attack-binding.md) (NY-06) | Straegis and ScavDog sound evidence | ORIGINAL CLIENT VERIFIED where those docs say so |
| `db/resources/Events/Seed/scavdog_events.sql` | the one roster sound Cimmeria binds itself | CURRENT CIMMERIA IMPLEMENTATION |

The package scan used `tools/upk_parser.py` to decompress each package and read each export's serial data, then matched NUL-terminated strings of the form `a/b/c`. No client data was copied into the repository. Only names, export indices and path strings are quoted here.

Two notes on how to read the tables:

- **Who owns the sound.** In this client a weapon sound comes from the attacker's weapon KismetData (KD), not from the body. The Source scripts read the weapon's ComponentKismetData under a key (`sing`, `burstASR`, `singmelee`, `beamWeapon`) and play the string they find there ([client-combat-timing.md §Q3](client-combat-timing.md#q3-when-does-the-fmod-sound-trigger)). The "hit" column is therefore the sound played when *this* NPC's attack lands on a target. The death sound and pain vocals belong to the body.
- **Case.** Several KD strings differ from the bank only in letter case (`hitcrit` in KD against `hitCrit` in the bank). Whether FMOD Ex event lookup ignores case is **UNRESOLVED**. Such rows are marked "case".

## Triggers

| Trigger | Mechanism | When it fires | Evidence |
|---|---|---|---|
| **Seq-ranged** | `KIS-SA_Sing_Source` or `KIS-SA_Burst_Source` on the Source pawn, started by the ActionEnd (1001) sequence. The weapon sound passes `SpeedSoundDelay` (#2615, or #2595 and #2596), which is the distance divided by the named variable `SpeedSound`. | At sequence arrival plus distance / `SpeedSound` | ORIGINAL CLIENT VERIFIED (structure); the `SpeedSound` value is UNRESOLVED |
| **Seq-beam** | `KIS-SA_Beam_Source`, key `beamWeapon`; sfx String #3880 and delay Float #2983, then PlaySound #1528 | At sequence arrival plus a KD float | ORIGINAL CLIENT VERIFIED (structure); the delay value is not recorded |
| **Seq-melee** | `KIS-SA_Melee_Source`, key `singmelee`; `Delay #882` (a KD float), then PlaySound #1549 | At sequence arrival plus a per-weapon KD delay | ORIGINAL CLIENT VERIFIED (structure); the value is not recorded |
| **Seq-effect** | `KIS-SA_Effect_Source`, NVP `sfx1` (and optionally `sfx1Delay`), then PlaySound #1545 | At sequence arrival plus `sfx1Delay` | ORIGINAL CLIENT VERIFIED ([scavdog-attack-binding.md](../../../reverse-engineering/findings/scavdog-attack-binding.md)) |
| **Hit-seq** | The target hit sequence (2002 to 2006) runs the hit script, which reads the attacker's weapon KD hit entry (`*-Hit_*`, `*-HitCrit_*`, `*-HitGlance_*`, `*-Miss_*`) | On the server's hit message, not on a client timer | ORIGINAL CLIENT VERIFIED (script structure, [oneshot-route.md](oneshot-route.md)); per-template binding STRONGLY INFERRED |
| **Notify** | `AnimNotify_SGWSound` inside an animation | When that animation reaches the notify | ORIGINAL CLIENT VERIFIED (asset present) |
| **Death-KD** | A `Death_*` ComponentKismetData on the body, played by the death script (`KIS-abilities_human` Death #2585) | On the death sequence | ORIGINAL CLIENT VERIFIED (asset); binding STRONGLY INFERRED |

## Weapon and body projects the roster needs

| FMOD project | Registered in the ini | `.fev` file present | Events in the bank |
|---|---|---|---|
| `staff_plasma_4a` | yes, line 184 | `weapJaf\staff\staff_plasma_4a.fev` | `atk`: sing, hit, hitCrit, hitGlance, miss; `hand`: arm, away, chargeASR |
| `staff_plasma_1a` | yes, line 181 | yes | (charge sound for the 4A staff; not opened) |
| `smg_1a` | yes, line 322 | `weapTau\smg\SMG_1A.fev` | `atk`: sing, burstASR; `hand`: empty, reload. **No hit event.** |
| `ribbon_elec_1a` | yes, line 121 | `weapGoa\ribbon\ribbon_elec_1a.fev` | `atk`: sing, burstASR, hit, hitCrit, hitGlance; `hand`: arm, away |
| `ribbon_plasma_1a` | yes, line 141 | `weapGoa\ribbon\ribbon_plasma_1a.fev` | `atk`: sing, burstASR, hit, hitCrit, hitGlance |
| `zat_elec_1a` | yes, line 196 | `weapJaf\zat\zat_elec_1a.fev` | `atk`: sing, hit, hitCrit, hitGlance, miss |
| `melee_gen` | yes, line 231 | `weapMisc\melee_gen.fev` | groups `1h`, `2h`, `h2h`, `sm`; events hit, hitCrit, hitGlance, miss |
| `melee_punch` | **no** | **none** | the `m_melee_punch_atk_*` waves sit inside `melee_gen.fev`; no project of this name exists |
| `ashrakblade_1a` to `_5a` | **malformed**: lines 116 to 120 have no `=` | `weapGoa\melee\ashrakblade_1a.fev` (and `_2a` to `_5a`) | `atk`: sing, hit, hitCrit, hitGlance |
| `alertXBR` | yes, line 233 | yes | `brass/sing` (the brass drop in `KIS-SA_Sing_Source`) |
| `animSFX_avatar` | yes, line 80 | `avatars\animSFX_avatar.fev` | `vox`: hm1..hm4 `_death`, `_hit`, `_hitC` |
| `mob_scav` | yes, line 92 | `mobs\mob_scav.fev` | group `s`: attack, breathe, death, hit, shake |
| `mob_caDroneFlyer` | yes, line 91 | `mobs\mob_caDroneFlyer.fev` | group `s`: death1, death2, hit, idle, hover, hitch |
| `abil_strae` | yes, line 66 | `abilities\abil_strae.fev` | group `beam`: 9 school events (NY-54h) |
| `abil_hum` | yes, line 65 | yes | `statecast/interrupt` (KD and seeds spell it `interupt`) |

All rows: ORIGINAL CLIENT VERIFIED (ini line, file and bank strings). Group-to-event pairing inside a bank is read from the string order and is STRONGLY INFERRED; NY-06 decoded `mob_scav` fully.

## Per-template inventory

Status labels: **OAV** = Original asset verified; **SI** = Strongly inferred; **U** = Unresolved; **KL** = Known limitation. "Missing" points to the [missing-asset table](#missing-asset-table).

### Armed humanoids

| Template | Sound | Path | Trigger | Where found | Class / status |
|---|---|---|---|---|---|
| 24 NID Guard (`BS_HumanMale`, `WP_SMG_1A`, ability 559) | attack | `smg_1a/atk/sing` or `smg_1a/atk/burstASR` | Seq-ranged | `KD_WP-Human` [815] `HM-Sing_SMG_1A`, [56] `HM-BurstASR_SMG_1A` | ORIGINAL CLIENT VERIFIED / OAV. Which of the two keys ability 559 uses: SI (Burst, from the guard telemetry in [client-combat-timing.md](client-combat-timing.md#q3-when-does-the-fmod-sound-trigger)) |
| | hit | none | - | no `HM-Hit_SMG_1A` export; `SMG_1A.fev` has no hit event | ORIGINAL CLIENT VERIFIED / KL. Missing M1 |
| | pain, death | `animsfx_avatar/vox/hm1..4_hit`, `_hitC`, `_death` | Hit-seq, Death-KD | `KD_VOX-Human` [6..29] `Death_HM1..4`, `Hit_HM1..4`, `HitCrit_HM1..4` | ORIGINAL CLIENT VERIFIED (asset) / OAV. That an NPC body selects a `HMn` voice: U |
| 1395 NR Firearm Human (`WP_SMG_1A`, abilities 559, 595) | all | same as template 24 | same | same | same |
| 34 Staff Jaffa (`WP_Staff_Plasma_4A`, abilities 584, 710) | attack | `staff_plasma_4a/atk/sing` | Seq-ranged (`KIS-SA_Sing_Source`, KD lead 0.15) | `KD_WP-Jaffa` [467] `JF-Sing_Staff_Plasma_4A` | ORIGINAL CLIENT VERIFIED / OAV |
| | charge | `staff_plasma_1a/hand/chargeASR` | Seq (charge start) | `KD_WP-Jaffa` [30] `JF-ChargeStart_Staff_Plasma_4A` | ORIGINAL CLIENT VERIFIED / OAV. The 4A staff borrows the 1A charge in the original data |
| | hit | `staff_plasma_4a/atk/hit`, `hitCrit`, `hitGlance`, `miss` | Hit-seq | `KD_WP-Jaffa` [76], [155], [232], [310], [388] | ORIGINAL CLIENT VERIFIED / OAV |
| | pain, death | none | - | no `KD_VOX-Jaffa` package; `BS_JaffaMale` has no FMOD path | ORIGINAL CLIENT VERIFIED / KL. Missing M2 |
| 1380 Praxis Jaffa Guard, 1381 Praxis Jaffa Lieutenant (staff, set 4) | all | same as template 34 | same | same | same; the staff item for each: SI from the set |
| 211 Ashrak Assassin (`WP_Ribbon_Elec_1A`) | attack (ranged) | `ribbon_elec_1a/atk/sing`, `burstASR` | Seq-ranged | `KD_WP-Goauld` [288] `GA-Sing_Ribbon_Elec_1A`, [5] `GA-BurstASR_Ribbon_Elec_1A` | ORIGINAL CLIENT VERIFIED / OAV |
| | hit | `ribbon_elec_1a/atk/hit`, `hitCrit`, `hitGlance` | Hit-seq | `KD_WP-Goauld` [81], [123], [163], [204] | ORIGINAL CLIENT VERIFIED / OAV |
| | equip | `ribbon_elec_1a/hand/arm`, `hand/away` | weapon equip | `KD_WP-Goauld` [40], [324] | ORIGINAL CLIENT VERIFIED / OAV |
| | attack (blade melee) | `ashrakblade_1a/atk/sing` and the hit set | Seq-melee | `KD_WP-Goauld` [283..287], [76..80] | ORIGINAL CLIENT VERIFIED / KL: the project is not registered. Missing M3 |
| | melee (unarmed) | `melee_punch` per [ashrak-weapon.md](ashrak-weapon.md) | Seq-melee | KD_WP-Goauld [280] GA-Ribbon_Melee_01, [281] GA-Ribbon_Melee_Info (melee_punch/atk/hit); [0..2] Anm_Hand2Hand_Knife_* (melee_punch/atk/miss) | ORIGINAL CLIENT VERIFIED / KL: strings present, project not registered. Missing M4 |
| | pain, death | none | - | `BS_GoauldMale`: no FMOD path; no Goa'uld VOX KD | ORIGINAL CLIENT VERIFIED / KL. Missing M2 |

### Unarmed humanoid

| Template | Sound | Path | Trigger | Where found | Class / status |
|---|---|---|---|---|---|
| 82 Bull Jaffa (no weapon; ability 733) | attack | none found | - | no Jaffa Hand2Hand KD in `KD_WP-Jaffa`; only `KD_WP-Human` `HM-Hand2Hand_*` [216..223] exists ([bindings-humanoid.md](../registry/bindings-humanoid.md) rows for 82); the MEL1H and MELSM KDs are for melee-weapon items, not fists | ORIGINAL CLIENT VERIFIED (absence in `KD_WP-Jaffa`) / KL; whether item 2699 "Fists" reaches any sound: U3 |
| | hit | none found | - | no Jaffa Hand2Hand KD in `KD_WP-Jaffa`; only `KD_WP-Human` `HM-Hand2Hand_*` [216..223] exists ([bindings-humanoid.md](../registry/bindings-humanoid.md) rows for 82); the MEL1H and MELSM KDs are for melee-weapon items, not fists | ORIGINAL CLIENT VERIFIED (absence in `KD_WP-Jaffa`) / KL; whether item 2699 "Fists" reaches any sound: U3 |
| | pain, death | none | - | as for Jaffa | KL. Missing M2 |

### Mechanical

| Template | Sound | Path | Trigger | Where found | Class / status |
|---|---|---|---|---|---|
| 4 Prisoner Retrieval Unit (`MOB_CA_DroneTank`, set 2 ability 221, event set 802) | attack | `zat_elec_1a/atk/sing` | Seq-beam (`beamWeapon=EnergyShock`, sequence 1866) | `MOB_CA_DroneTank` [50] `Mul_CA-DroneFlyerEnergyShock`; [51] `Mul_CA-DroneFlyerStatsisBeam` holds the same string | ORIGINAL CLIENT VERIFIED / OAV |
| | hit | `zat_elec_1a/atk/hit`, `hitcrit`, `hitglance` | Hit-seq | [52] `Mul_CA-Hit_EnergyShock`, [53], [54], [55] | ORIGINAL CLIENT VERIFIED / OAV; "case" on `hitcrit` and `hitglance` |
| | death | `mob_caDroneFlyer/s/death1`, `death2` | Notify | [24], [25] `AnimNotify_SGWSound` | ORIGINAL CLIENT VERIFIED / OAV |
| | pain, idle | `mob_caDroneFlyer/s/hit`, `s/idle` | Notify | [26], [27] `AnimNotify_SGWSound` | ORIGINAL CLIENT VERIFIED / OAV |
| | interrupt | `abil_hum/statecast/interupt` | Seq-effect (sequence 2894) | [bindings-mechanical.md](../registry/bindings-mechanical.md) | ORIGINAL CLIENT VERIFIED (string) / KL: names no event ([scavdog-attack-binding.md](../../../reverse-engineering/findings/scavdog-attack-binding.md)). Missing M5 |
| 69 Friendly / 1396 Hostile Malfunctioning Drone (`MOB_Goauld_Drone`, ability 1216) | attack | `ribbon_plasma_1a/atk/sing`, `burstASR` | Seq-ranged | `MOB_Goauld_Drone` [48] `MOB_Goauld_Drone_Sing_Plasma`, [47] `MOB_Goauld_Drone_BurstASR_Plasma` | ORIGINAL CLIENT VERIFIED / OAV |
| | hit | none in the body package | - | no `Hit_*` KD in `MOB_Goauld_Drone`; the bank has `ribbon_plasma_1a/atk/hit` | ORIGINAL CLIENT VERIFIED / KL. Missing M6 |
| | death | `mob_caDroneFlyer/s/death1` | Death-KD | [46] `Death_MOB_Goauld_Drone` | ORIGINAL CLIENT VERIFIED / OAV. The original data reuses the flyer death; this packet adds no borrowing |
| 70 BattleWalker | all | none | - | `MOB_BattleWalker`: no FMOD path; `KD_MOBs`: none; no mob FEV | ORIGINAL CLIENT VERIFIED / KL. Missing M7 |
| 81 Ancient Drone | all | none | - | `MOB_AncientDrone`: no FMOD path, no KD | ORIGINAL CLIENT VERIFIED / KL. Missing M7 |
| 77 Straegis Beacon | attack, hit, death | none | - | `MOB_StraegisBeacon`: no FMOD path; BodySounds 0 (NY-54h) | ORIGINAL CLIENT VERIFIED / KL. Missing M8 |
| | interrupt | `abil_hum/statecast/interupt` | Seq-effect (sequence 2944, event 1002) | [beacon-effect-ownership.md](beacon-effect-ownership.md) | KL. Missing M5 |
| 78 Straegis Fighter | attack, hit, death | none | - | `MOB_StraegisFighter`: no FMOD path in any export, including `STR-Sing_Beam_*` (68..72) and `Death_MOB_StraegisFighter` (62) | ORIGINAL CLIENT VERIFIED / KL. Missing M8 |
| 79 Straegis Titan | attack, hit, death | none | - | `MOB_StraegisTitan`: no FMOD path; `KIS-abilities_straegis`: no FMOD path | ORIGINAL CLIENT VERIFIED / KL. Missing M8 |

### Organic creatures

| Template | Sound | Path | Trigger | Where found | Class / status |
|---|---|---|---|---|---|
| 76 ScavDog (set 6, ability 1433) | attack | `mob_scav/s/attack` | Seq-effect, `sfx1` on sequence 3100 | the bank; Cimmeria's `scavdog_events.sql` row | Bank: ORIGINAL CLIENT VERIFIED. Binding: RECONSTRUCTED (NY-31), CURRENT CIMMERIA IMPLEMENTATION. Runtime resolution: U |
| | hit, death | `mob_scav/s/hit`, `s/death` | none in the cooked data | no cooked row names any `mob_scav/` path (NC-05); `MOB_ScavDog`: no FMOD path | ORIGINAL CLIENT VERIFIED / KL: present but not activated. Missing M9 |
| 71 Carnosaur, 75 Rhinolion, 73 Lenny | all | none | - | body package: no FMOD path; no AnimNotify; BodySounds empty (NR-05); no mob FEV | ORIGINAL CLIENT VERIFIED / KL. Missing M10 |
| 74 AMBRat | all | none | - | `MOB_AMBRat`: no FMOD path; no mob FEV | ORIGINAL CLIENT VERIFIED / KL. Missing M10 |
| 80 Twilla Tree | all | none | - | `MOB_TwillaTree`: no FMOD path; no mob FEV | ORIGINAL CLIENT VERIFIED / KL. Missing M10 |
| 72 Horden | all | none | - | `MOB_Horden`: no FMOD path; no AnimSet (NX-06); no mob FEV | ORIGINAL CLIENT VERIFIED / KL. Missing M10 |

Count check: 24, 1395, 34, 1380, 1381, 211, 82, 4, 69, 1396, 70, 81, 77, 78, 79, 76, 71, 75, 73, 74, 80, 72. All 22 roster templates have a sound row, a missing row, or both.

## NID 24: when does the fire sound play?

The tester reports that the NID Guard's gunfire is heard too late.

**Answer: the delay is in the original script by design, and its size is UNRESOLVED.**

1. **Server side (CURRENT CIMMERIA IMPLEMENTATION).** Cimmeria sends the Ability_End (1001) sequence "when the cast fires" (`crates/cell-combat/src/cell/abilities/use_ability/sequence.rs`, the `1001` doc comment). The damage and the target hit sequence go out in the same pass.
2. **Client side (ORIGINAL CLIENT VERIFIED, structure).** The SMG attack is a Sing or Burst Source script. Neither plays the weapon sound when the sequence arrives. Both run it through `SpeedSoundDelay`, which waits for the source-to-listener distance divided by the named variable `SpeedSound` ([client-combat-timing.md §Q3](client-combat-timing.md#q3-when-does-the-fmod-sound-trigger)). The brass drop (`alertXBR/brass/sing`) is the only part that plays at once. The muzzle flash and tracer run on their own timing. So at range the gunfire is meant to arrive after the flash and after the damage number. **STRONGLY INFERRED**: this models the speed of sound.
3. **Remote render delay (ORIGINAL CLIENT VERIFIED).** There is none for remote pawns: the client builds only `USGWAvatarFilter`, which has no render delay and draws a turn about one row (100 ms) late ([remote-yaw-filter.md Q3](remote-yaw-filter.md#q3-render-delay-cadence-and-a-worked-60-fps-example)). So the delay here is not a render buffer.
4. **What is not known.** The value of `SpeedSound` is not recorded, nor whether the KD lead float (Float #3051 on the Sing path; 0.15 on the staff) shortens the wait or lengthens it. Without them, "too late" cannot be split into "original design" and "Cimmeria sends 1001 late". **UNRESOLVED.** Where looked: `client-combat-timing.md`, `npc-ranged-weapon-fx-kismet.md`. To resolve it, read the `SpeedSound` SeqVar default in `KIS-abilities_human`, or break on `FUN_009035f0` in an offline client session and compare the play time with the 1001 arrival time.

Recommendation for the sound fix packet: do not move the 1001 sequence earlier to "fix" the sound until `SpeedSound` is known. If the gap at about 10 m is near 30 ms, it is the original design. If it is hundreds of milliseconds, look at the server's 1001 timing.

## What would reference `abil_strae.fev`

NY-54h found that the ini registers `abil_strae` (line 66) and the bank holds group `beam` with nine school events, but nothing else names it. This scan confirms that: no export in `MOB_StraegisTitan`, `MOB_StraegisFighter`, `MOB_StraegisBeacon` or `KIS-abilities_straegis` holds any FMOD path. **ORIGINAL CLIENT VERIFIED.**

A reference could come from one of two places. Both are **STRONGLY INFERRED** from how the other banks are bound:

1. **A Straegis weapon KD string.** `KIS-SA_Beam_Source` reads the `beamWeapon` key and its sfx String (#3880). If the Fighter's `STR-Sing_Beam_*` KD (exports 68 to 72) held `abil_strae/beam/<school>`, the beam would sound. Today those exports hold no FMOD string. This is how the PRU's `Mul_CA-DroneFlyerEnergyShock` reaches `zat_elec_1a`.
2. **An `sfx1` NVP on an Effect_Source sequence.** A Straegis sequence row with `sfx1=abil_strae/beam/<school>` would play it through `KIS-SA_Effect_Source`. That is a seed change, needing no client patch. No cooked `.pak` row was found doing this (NY-54h).

Which school event belongs to which Straegis attack is **UNRESOLVED**. The bank does not say. Binding it would be RECONSTRUCTED and needs an owner decision (D-row). Verdict for the table: present but not activated.

## Missing-asset table

Outcome per row (NM-C09b, alternative sources and donor uses): [sound-alternatives.md](sound-alternatives.md).

| # | Template | Sound expected | Where looked | Verdict |
|---|---|---|---|---|
| M1 | 24, 1395 | SMG hit on target | `KD_WP-Human` (no `HM-Hit_SMG_1A`); `SMG_1A.fev` (no hit event) | absent in client; C09b: reconstruction-proposal |
| M2 | 24, 1395 (Jaffa and Goa'uld: 34, 1380, 1381, 211, 82) | pain and death vocals | Human: `KD_VOX-Human` has `Hit_HM*` and `Death_HM*`, bank `animSFX_avatar/vox` has them, but no NPC binding was found. Jaffa and Goa'uld: no VOX KD package; `BS_JaffaMale`, `BS_GoauldMale` hold no FMOD path | Human: present but not activated. Jaffa and Goa'uld: absent in client; C09b: recover (human), rebind (Jaffa and Goa'uld) |
| M3 | 211 | Ashrak blade attack and hit | `KD_WP-Goauld` [76..80], [118..122], [158..162], [199..203], [283..287]; `weapGoa\melee\ashrakblade_1a..5a.fev` exist; ini lines 116 to 120 have no `=` | present but not activated (a client patch to the ini) |
| M4 | 211 (the Ashrak punch) | `melee_punch/atk/miss`, `melee_punch/atk/hit` | `KD_WP-Goauld` [0..2], [280], [281]; `KD_WP-Jaffa` [0], [514], [515]; `KD_WP-Human` [216], [217]; no `melee_punch` project in the ini or the audio folder; the waves sit inside `melee_gen.fev` | absent in client (no project of that name) |
| M5 | 4, 77 | `abil_hum/statecast/interupt` | the seed and 132 cooked `.pak` rows; `abil_hum.fev` spells it `interrupt` | present but not activated (misspelled path; fix is a seed string change, owner call) |
| M6 | 69, 1396 | Goa'uld drone hit on target | `MOB_Goauld_Drone` (no `Hit_*` KD); bank `ribbon_plasma_1a/atk/hit` exists | present but not activated |
| M7 | 70, 81 | attack, hit, death | `MOB_BattleWalker`, `MOB_AncientDrone`, `KD_MOBs`: no FMOD path; the ini has only two mob projects | absent in client; C09b: rebind (70 and 81 attack and hit), reconstruction-proposal (death) |
| M8 | 77, 78, 79 | Straegis attack and death | three `MOB_Straegis*` bodies and `KIS-abilities_straegis`: no FMOD path; no Straegis mob FEV | absent in client for body sounds; the beam family is `abil_strae`: present but not activated; C09b: owner decision (BD-L3) for the beam family, reconstruction-proposal for body sounds |
| M9 | 76 | ScavDog hit, death, breathe, shake | `mob_scav.fev` has them; no cooked row names `mob_scav/` (NC-05); `MOB_ScavDog`: no FMOD path | present but not activated |
| M10 | 71, 72, 73, 74, 75, 80 | attack, hit, death | body packages: no FMOD path; no AnimNotify; no mob FEV for any of them | absent in client; C09b: reconstruction-proposal |
| M11 | 82 | attack and hit sounds for unarmed melee | `KD_WP-Jaffa` (no Hand2Hand export; Staff_Melee and MEL* KDs are weapon items); `KD_WP-Human` `HM-Hand2Hand_*` are the only unarmed set | absent in client; C09b: rebind |

## Corrections to earlier docs

- [audio-voice-inventory.md](../../../client/audio-voice-inventory.md) says the `weapAsg` `drone_attack_*` banks are referenced. The ini has no line for them; they are present but not activated (not on the roster).
- That inventory says notifies trigger the mob sounds. That holds for the PRU (`MOB_CA_DroneTank` has four `AnimNotify_SGWSound`). It does not hold for the ScavDog, whose package names no `mob_scav` path.
- The `mob_caDroneFlyer` event names are `death1`, `death2`, `hit`, `idle`, `hover`, `hitch`. `deathA` and `deathB` are wave names.

## Open items

| # | Question | Evidence that would close it |
|---|---|---|
| U1 | The `SpeedSound` value, and so the size of the NID delay | the SeqVar default in `KIS-abilities_human`, or a `FUN_009035f0` breakpoint in an offline client |
| U2 | Is FMOD event lookup case-insensitive (`hitcrit` vs `hitCrit`)? | a logged `getEvent` result |
| U3 | Which KD the Bull Jaffa's fists item binds | the item's `ComponentSlotData` in the item package |
| U4 | Does an NPC human body choose an `HMn` voice? | the body's KismetData slot list |
| U5 | Which `abil_strae` school belongs to which Straegis attack | none in the client; an owner decision |
