# NPC ranged weapon effects: the weapon-source Kismet inputs (NY-04)

> **Packet**: NY-04 of campaign npc-combat-v1-2
> **Status**: complete for the Kismet layer; the native side is NY-05's
> **Confidence**: HIGH on the graphs and KD keys (decoded from the client packages); MEDIUM on the ranked cause of the Sing-vs-Melee gap (no client run); LOW on the `getAmmoType` NVP lever until a lab run confirms it

## Summary

Four weapon-source scripts in `KIS-abilities_human.upk` draw an NPC's attack:
`KIS-SA_Sing_Source` (sequence 3, ability 584), `KIS-SA_Burst_Source` (15, 559),
`KIS-SA_Melee_Source` (346, 710) and `KIS-SA_Beam_Source` (1866, 221). All four
start on `SeqEvent_ActionEnd`, the client half of event 1001 (Ability_End), which
the server already sends. Each one reads the Source's `Weapon` slot through a chain
of `SeqAct_ComponentSlotData` nodes. A node's `Loaded` pin fires only when the
key it asks for exists, and every effect hangs off that pin.

The Sing and Burst chains differ from Melee in one input that comes before every
gate: the first slot-data key is the **ammo type**, which `SeqAct_GetAmmoType`
reads from the Source when the named variable `getAmmoType` is `'true'` (its
default). Melee never asks for an ammo type. Both the staff and the SMG KD carry
every key the Sing chain needs (`Standard`, `RecoilLoc`, `RecoilRot`, `sing`), so
a missing key on those weapons is ruled out. The top hypothesis for "Melee renders,
Sing does not" is that `SeqAct_GetAmmoType` returns something other than
`Standard` for an NPC that has no ammo item, so the first node fails and nothing
after it runs.

The graph also shows a server-side lever: if the server sends the NVP
`getAmmoType=false`, the script skips `SeqAct_GetAmmoType` and uses its default
`'Standard'`. That this override works the way the PRU `beamWeapon` NVP does is
STRONGLY INFERRED; a lab run is needed to prove it.

## Method and conventions

- Packages, read from `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`:
  `Packages\KIS-abilities_human.upk`, `Packages\Character\KD_WP-Jaffa.upk`,
  `WP-Jaffa.upk`, `KD_WP-Human.upk`, `WP-Human.upk`. No client file is copied here.
- The dump came from a throwaway `cimmeria-upk` example. It printed each Kismet
  node with its links (through `cimmeria_upk::objects::kismet::extract_kismet_nodes`)
  and its simple tagged properties. The example was not committed.
- **Node numbers** (`#785` and so on) are 1-based export numbers, one more than the
  0-based index `upk_info` prints. The KD export numbers use the same 1-based count,
  so they run one higher than the 0-based numbers in
  [reference-npc-presentation.md](reference-npc-presentation.md) (for example
  `JF-Sing_Staff_Plasma_4A` is 468 here and 467 there).
- "Named var" means a `SeqVar_*` with a `VarName`. Those are what a sequence NVP can
  set (STRONGLY INFERRED from the PRU `beamWeapon=EnergyShock` NVP on sequence 1866,
  `sequences_nvp.sql:1139`, overriding Beam's `beamWeapon` var #3881).
- All four graphs are ORIGINAL CLIENT VERIFIED unless a line says otherwise.

## 1. The four graphs

### `KIS-SA_Sing_Source` (sequence 3; Sequence export #2614)

**Start event:** `SeqEvent_ActionEnd` #2425 (Source #3625, Primary Target #3615,
Impact Time #3052).

| Step | Node | Reads | On success |
|---|---|---|---|
| 1 | CompareFloat #2277 on Impact Time | impact time | `A<=B`: GetDistance #1054 (source to target), then MathOperations #1296 (distance / velocity #3049 = 10000); `A>B`: straight on |
| 2 | SetString #1869, CompareBool #2203 | named var **`getAmmoType`** #4086 (`'true'`) | True: `SeqAct_GetAmmoType` #1023 (Target = source, writes `AmmoTypeStr` into named var `ammoType` #4101, default `'Standard'`; `PIEAmmoType=1`). False: skip |
| 3 | ComponentSlotData #785 | slot `'Weapon'`, KeyName = `ammoType` | Object #3619 `tracer`. **`bLogFailed` left at its default** (every other slot node sets it false) |
| 4 | ComponentSlotData #788 | KeyName `'RecoilLoc'` | Recoil #3627 |
| 5 | ComponentSlotData #787 | KeyName `'RecoilRot'` | Recoil #3621 |
| 6 | ComponentSlotData #786 | KeyName `'sing'` | Object #3616 muzzle flash, Float #3051 sfx lead, String #4091 weapon sfx |
| 7 | ComponentSlotAttachment #726 | slot `'Weapon'` | Mesh #3628 "Equiped Weapon Mesh"; fans out to #886, #1868, #2363, #789 |

Each step's `Loaded` pin triggers the next step. A failure at steps 3 to 6 stops the chain.

Branches after #726:

- **Muzzle flash.** CompareObject #2363 (flash != Null) leads to SpawnEmitter #2032
  (ParticleSystem #3616, `BoneName=Muzzle`, hard attach, AttachTarget = weapon mesh).
- **Sound.** SetString #1868 and CompareBool #2202 (is there a weapon sfx?) lead to:
  - CompareFloat #2279 and PlaySound #1552, the brass drop `alertXBR/brass/sing`;
  - the `SpeedSoundDelay` subsequence #2615 (distance / named var `SpeedSound`) and
    PlaySound #1554, the weapon sfx.
- **Recoil and tracer.** Delay #886 (0.04 s) and Delay #888 (Duration = sfx lead)
  fan out to the following:
  - PlayRecoil #1457 (Loc) and #1458 (Rot), then PlayOneShot #1402
    `sRecoilBlend` and #1400 `cRecoilBlend`;
  - named var `coneTracer` #4087 (`'false'`). When it is true it spawns
    `PFX-abilities.PFX-ConeAttack` at `Muzzle` and plays the accent
    `abil_hum/unique/ConeAccent1`;
  - SetObject #1713, tracer = named var `pfxDart` #3620. Then CompareObject #2362
    (tracer != Null), then SpawnEmitter #2033 (tracer #3619, default
    `VFX-Weapons.SGC.WFX-tracersust`, `Muzzle`, weapon mesh). Then CompareFloat
    #2278 against a 0.04 s minimum life, SetParticleSysParam #1752 (impact time),
    GetDirection #1035 (TargetBoneName = named var `hitSocket` #3321, default
    `Center`) and SetParticleSysParam #1751 (direction).
- **Shotgun pump.** ComponentSlotData #789 reads KeyName `'chamber'` with
  `bLogFailed=false`. On success it runs Delay #885, PlayOneShot #1403 and #1401,
  and PlaySound #1555. Neither weapon here has a `chamber` key, so this branch is silent.
- **Unwired named vars.** `useBeam` #4090 (`'true'`) and `pfxCharge` #4096 are not wired.

### `KIS-SA_Burst_Source` (sequence 15; #2594)

**Start event:** `SeqEvent_ActionEnd` #2413 (Source #3488, Primary Target #3486,
Impact Time #3001). The script also contains `ActionBegin` #2395, `ChannelBegin`
#2445, `ChannelEnd` #2449, `ChannelFail` #2453 and `EffectPulse` #2474 and #2475,
none of which has an output link. For this script, only 1001 does anything.

| Step | Node | Reads | On success |
|---|---|---|---|
| 1 | SetString #1787, CompareBool #2168 | named var **`getAmmoType`** #3908 (`'true'`) | True: `SeqAct_GetAmmoType` #1021 (`PIEAmmoType=1`) writes #3910 (default `'Standard'`). False: skip |
| 2 | ComponentSlotData #751 | KeyName = ammo type | Object #3482 `tracer` |
| 3 | GetVariable #1092 | `'pfxAutoMuzzleSustained'` on source | either pin goes on to step 4; Succeeded sets Bool #2912 first |
| 4 | SetString #1786 and MathOperations #1277 "Compute tracers" | named var `burstLength` #3890 (`'0.43'`) / firing rate #3000 | tracer count |
| 5 | ComponentSlotData #754 | KeyName `'RecoilLocBurst'` | Float #2987, Recoil #3478 |
| 6 | ComponentSlotData #753 | KeyName `'RecoilRotBurst'` | Recoil #3477 |
| 7 | ComponentSlotData #752 | KeyName `'burstASR'` | Object #3485 muzzle flash, Float #3000 firing rate, String #3909 sfx |
| 8 | ComponentSlotAttachment #716 | slot `'Weapon'` | Mesh #3490; goes on to Gate #1002 and Delays #833 and #830 |

Branches:

- **Muzzle flash.** CompareObject #2337 (flash != Null) spawns #1990, lifespan = burst length.
  This runs only when the Bool from step 3 is false, that is when no sustained
  muzzle pfx is already playing.
- **Sound.** The sfx string, the `SpeedSoundDelay` subsequences #2595 and #2596, and
  PlaySound #1529. CompareFloat #2268 (firing rate > ?) plays the brass drop
  `alertXBR/brass/burstF` (#1530).
- **Recoil.** PlayRecoil #1455 and #1456, then the `sRecoil` and `cRecoil` one-shots
  #1382 and #1381.
- **Tracer.** It goes through `coneTracer` #3896 (`'false'`) and the "Fire cone
  once" switch #2108. Then CompareObject #2336 (tracer != Null), SpawnEmitter #1992
  (default `WFX-tracersust`, `Muzzle`), and the impact-time and direction
  parameters through GetDistance, MathOperations (velocity 10000) and GetDirection
  (`hitSocket`, `Center`).
- **Ground target.** Named var `useGroundTarget` #3895 (`'false'`) selects a blank
  emitter at `TargetLocation` instead of the target.

### `KIS-SA_Melee_Source` (sequence 346; #2612)

**Start event:** `SeqEvent_ActionEnd` #2423 (**Source only**: no target or impact
time var is linked).

| Step | Node | Reads | On success |
|---|---|---|---|
| 1 | SetString #1863, CompareBool #2196 | named var `randMelee` #4059 (`'true'`) | True: #777; False: #775 |
| 2a | ComponentSlotData #777 (`bLogFailed=false`) | KeyName `'singmelee'` | Float #4369 = melee-key count, String #4054 sfx. Switch #2119 on the count: 1 gives `Melee1`; 2 gives Switch #2118 (random 1-2); 3 gives #2121 (random 1-3); 4 gives #2120 (random 1-4). Each sets named var `meleeKeyName` #4063 to `Melee1`..`Melee4` |
| 2b | ComponentSlotData #775 (`bLogFailed=false`) | KeyName `'singmelee'` | Object #3602, String #4054; SetString #1862 sets `meleeKeyName = 'Melee1'` |
| 3 | ComponentSlotData #778 (`bLogFailed=false`) | slot `'Weapon'`, KeyName = `meleeKeyName` | Object #3602 pfx, Name #3315 animation, Float #3043 delay |

Branches after #778 `Loaded`:

- **Animation.** PlayOneShot #1397 plays the KD animation (`sMAttack1` or `sMAttack2`)
  on the Source.
- **Sound and pfx.** Delay #882 (KD float) leads to PlaySound #1549 (the `singmelee`
  sfx) and to named var `meleePFX` #4055 (`'false'`). When that var is true,
  SpawnEmitter #2025 spawns the KD pfx on the Source at named var `pfx1Socket`
  (`Top`).
- **Spec-suite pfx.** CompareObject #2359 (named var `pfx1` != Null) fires on
  `Loaded` and on `Failed`. It leads to Delay #881 (`pfx1Delay`), SpawnEmitter
  #2026 (`pfx1` at `Center` on the Source) and SetObject #1709, the "TTP 7478"
  cleanup.

Melee has **no `SeqAct_GetAmmoType`, no `ComponentSlotAttachment` and no
`Muzzle` bone**. Everything spawns on the Source pawn itself.

### `KIS-SA_Beam_Source` (sequence 1866; #2592)

**Start events:** `ActionEnd` #2411, `EffectInit` #2462 and `EffectPulse` #2473
(type 6). All three link to SetString #1780. `EffectRemoved` #2522 goes to
CompareBool #2163, the beam teardown.

| Step | Node | Reads | On success |
|---|---|---|---|
| 1 | SetString #1780, CompareBool #2161 | named var `disableBeam` #3876 (`'false'`) | False goes on to step 2 |
| 2 | SetString #1782, CompareBool #2162 | named var `streamBeam` #3878 (`'false'`) | True: SetFloat #1610 and GetVariable #1090 (`'pfxBeam'`); Failed goes to #748. False goes straight to #748 |
| 3 | ComponentSlotData #748 | slot `'Weapon'`, KeyName = named var **`beamWeapon`** #3881 (`'singBeam'`) | Object #3457 beam pfx, Name #3244 and #3243 animation, Float #2983 delay, String #3880 sfx, Name2 #3240 bone |

Branches after #748 `Loaded`:

- **Animation.** PlayOneShot #1377 plays the KD animation.
- **Beam.** Delay #820 (0.38 s, or the KD float) and CompareObject #2334 (beam pfx
  != Null) lead to:
  - a blank emitter at the target's `Center` (#1984);
  - the beam pfx at the Source's KD bone (#1987, lifespan 2);
  - SetParticleSysParam #1732, which aims the beam at the target;
  - PlaySound #1528.
- **Second muzzle flash.** `ActionEnd` also leads to CompareObject #2335 (named var
  `MuzzleFlash2` != Null) and SpawnEmitter #1985 at `Muzzle` on the Source.
- **Drone path.** ComponentSlotAttachment #714 reads slot **`'Drone'`**, not
  `'Weapon'`. It hangs behind Gate #1000, which no event links to in this dump.

The PRU (ability 221) works because sequence 1866's NVP `beamWeapon=EnergyShock`
points #748 at a key the PRU **body** component carries. This matches the
reference pipeline in [reference-npc-presentation.md](reference-npc-presentation.md).

## 2. Melee renders, Sing does not: the ranked difference

All four scripts start on the same event (`ActionEnd`, event 1001) and read
the same slot name (`'Weapon'`). The differences that can stop the Sing chain
before its first effect:

| Rank | Hypothesis | Verdict | Evidence |
|---|---|---|---|
| 1 | **Ammo type from a player item** | **Most likely.** It is the only Sing-only input upstream of every gate. `getAmmoType` defaults to `'true'`, so the client always asks `SeqAct_GetAmmoType` for the Source's ammo. If that returns anything but a KD tracer key (`Standard`), #785 fails. Its `Loaded` pin never fires, and the recoil, `sing`, attachment, flash, tracer and sound nodes never run. Melee never calls it. The KD comment on `HM-Tracer_Flame` (export 851, "since FTs don't have ammo types") confirms the tracer KeyName is the ammo-type string. STRONGLY INFERRED; what the native node returns for a pawn with no ammo item is UNRESOLVED (NY-05 q3) | Sing #1869/#2203/#1023/#785; Burst #1787/#2168/#1021/#751; KD_WP-Human 851, 854, 856 |
| 2 | The weapon component on the pawn is not the staff | **Ruled out for the seeds.** Templates 160 and 159 both carry `WP-Jaffa.WP_Staff_Plasma_4A` (RECONSTRUCTED by NC-22, CURRENT CIMMERIA IMPLEMENTATION); the "Unarmed Jaffa" section of [reference-npc-presentation.md](reference-npc-presentation.md) predates that. The staff KD carries every Sing key (§3), so a fallback to the hand-to-hand component does not explain the gap. What BeingAppearance actually sends for a spawned Jaffa is UNRESOLVED (NY-05) | `entity_templates.sql:323-324,334-335` |
| 3 | Weapon mesh not returned by `ComponentSlotAttachment` | Lower. It sits after the four slot-data gates, so it cannot explain a missing sound or recoil. What the native attach does with a null mesh is UNRESOLVED (NY-05), as in row 4 | Sing #726, #2032, #2033 |
| 4 | Missing `Muzzle` socket on the staff | Lower, not ruled out. Native attach behaviour for a missing socket is UNRESOLVED (NY-05). The emitters ask for bone `Muzzle` on the weapon mesh. The staff mesh has a `Muzzle` bone name but no socket (STRONGLY INFERRED, reference-npc-presentation.md:152-153). If the attach fails the emitter may not draw at all. | Sing #2032, #2033 |
| 5 | Stance bytes (`pawn+0x3d0..0x3d2`, `BSF_InCombat`) | No Kismet gate reads them. They choose the AnimSet, so they change which recoil or attack animation plays, not whether `Loaded` fires. They may still matter natively (NY-05 q2) | no stance input in any of the four graphs |
| 6 | KD key absent on `WP_Staff_Plasma_4A` | **Ruled out.** The staff KD has `Standard` (546), `RecoilLoc` (596), `RecoilRot` (597) and `sing` (468) | §3 table |
| 7 | Missing event (1000, 1003+) | **Ruled out for the shot.** Sing, Burst and Melee start on `ActionEnd` (1001), which the server sends for every ability. The 1000, 1004, 1006 and 1007 events feed other scripts in the set (§4) | start events above; `sequence.rs` `AbilityPhase` |
| 8 | Weapon slot index | **Ruled out.** All four scripts address the slot by the literal name `'Weapon'`, not an index (Beam's drone path uses `'Drone'`) | SlotName vars #4093, #3907, #4053/#4057, #3882 |

**Testable signal.** #785 is the only Sing slot node that keeps `bLogFailed` at its
default. If that default is true, which is STRONGLY INFERRED because every other
node turns it off, the client log line written when #785 fails is the direct
proof of hypothesis 1. It is worth a lab probe after NY-05.

## 3. Weapon KD keys

### `WP-Jaffa.WP_Staff_Plasma_4A` (BodyComponent 436, `Weapon=3`, `AimProfileIndex=4`)

The entries come from `KD_WP-Jaffa.upk`. Which entries the component lists is
taken from [reference-npc-presentation.md](reference-npc-presentation.md); the
`BodyVisuals` array was not decoded again here.

| Export | Entry | Event | Key | pfx | Float | sfx | Name vars |
|---|---|---|---|---|---|---|---|
| 31 | `JF-ChargeStart_Staff_Plasma_4A` | 1 | ChargeStart | `VFX-Weapons.Jaffa.WFX-StaffCharge` | - | `staff_plasma_1a/hand/chargeASR` | `Muzzle` |
| 468 | `JF-Sing_Staff_Plasma_4A` | 2 | sing | `VFX-Weapons.Jaffa.WFX-SerpentStaffMuzzleFlash` | 0.15 | `staff_plasma_4a/atk/sing` | - |
| 546 | `JF-Tracer_Staff_Plasma_4A` | - | Standard | `VFX-Weapons.Jaffa.WFX-SerpentStaffTracer` | - | - | - |
| 596 | `Rec_StaffSing_Heavy_Loc` | - | RecoilLoc | - | 0.75 | - | `xRecoilBlend` |
| 597 | `Rec_StaffSing_Heavy_Rot` | - | RecoilRot | - | - | - | - |
| 77 | `JF-Hit_Staff_Plasma_4A` | 7 | Hit | `VFX-Weapons.Explosions.WFX-ExploPlasmaSmall` | 0.222 | `staff_plasma_4a/atk/hit` | `cHit`, `sHit` |
| 233 | `JF-HitCrit_Staff_Plasma_4A` | 8 | Hit | `WFX-ExploPlasmaSmall` | 0.222 | `staff_plasma_4a/atk/hitCrit` | `cHitC`, `sHitC` |
| 156 | `JF-HitCrit2x_Staff_Plasma_4A` | 9 | Hit | `WFX-ExploPlasmaSmall` | 0.222 | `staff_plasma_4a/atk/hitCrit` | `cHitC`, `sHitC` |
| 311 | `JF-HitGlance_Staff_Plasma_4A` | 10 | Hit | `WFX-ExploPlasmaSmall` | - | `staff_plasma_4a/atk/hitGlance` | - |
| 389 | `JF-Miss_Staff_Plasma_4A` | 11 | Hit | - | - | `staff_plasma_4a/atk/miss` | - |
| 444 | `JF-Sing_MELSM` | 2 | singmelee | - | 2 | `melee_gen/h2h/miss` | - |
| 515 | `JF-Staff_Melee_01` | 2 | Melee1 | `VFX-Weapons.Jaffa.WFX-Archmelee02` | 0.13 | `melee_punch/atk/miss` | `sMAttack1` |
| 516 | `JF-Staff_Melee_02` | 2 | Melee2 | `VFX-Weapons.Jaffa.WFX-Archmelee01` | 0.15 | `melee_punch/atk/miss` | `sMAttack2` |
| 53 | `JF-Hit_MELSM_Sing` | 7 | Hitmelee | `VFX-Weapons.SGC.WFX-melee` | - | `melee_gen/sm/hit` | `cHit`, `sHit` |
| 209 / 132 | `JF-HitCrit_MELSM_Sing` / `HitCrit2x` | 8 / 9 | Hitmelee | `WFX-melee` | - | `melee_gen/sm/hitcrit` | `cHitC`, `sHitC` |
| 287 | `JF-HitGlance_MELSM_Sing` | 10 | Hitmelee | - | - | `melee_gen/sm/hitglance` | - |
| 365 | `JF-Miss_MELSM_Sing` | 11 | Hitmelee | - | - | - | - |
| 45 | `JF-Equip_SX` | 24 | equip | - | 11 | - | `cRXtoSM`, `sRXtoSM` |

Readings (ORIGINAL CLIENT VERIFIED values, STRONGLY INFERRED meaning):

- **Melee.** `singmelee` has Float 2, so Melee's Switch #2119 takes link 2, which picks
  Melee1 or Melee2 at random. Both keys exist, which matches "Melee renders".
- **Burst.** The staff has no `burstASR`, `RecoilLocBurst` or `RecoilRotBurst`, so
  Burst on a staff would stop at step 5. Ability 584 uses set 3 (Sing), so this
  does not matter.
- **Sockets.** Only ChargeStart names a socket (`Muzzle`). The Sing and Melee scripts
  supply their own bones: `Muzzle` on the weapon mesh for Sing, and `Top` and `Center`
  on the pawn for Melee.

### `WP-Human.WP_SMG_1A` (BodyComponent 138, `Weapon=2`)

The entries come from `KD_WP-Human.upk`.

| Export | Entry | Event | Key | pfx | Float | sfx |
|---|---|---|---|---|---|---|
| 816 | `HM-Sing_SMG_1A` | 2 | sing | `VFX-Weapons.SGC.WFX-autoBurst` | - | `smg_1a/atk/sing` |
| 57 | `HM-BurstASR_SMG_1A` | 2 | burstASR | `VFX-Weapons.SGC.WFX-autosust` | 0.067 | `smg_1a/atk/burstASR` |
| 182 | `HM-Empty_SMG_1A` | 4 | empty | - | - | `smg_1a/hand/empty` |
| 691 | `HM-Reload_SMG_1A` | 26 | reload | - | - | `smg_1a/hand/reload` (`cReload1`, `sReload1`) |
| 856 | `HM-Tracer_Standard` | 2 | Standard | `VFX-Weapons.SGC.WFX-tracer` | - | - |
| 837-853 | ammo tracers | 2 | `ArmorPiercing`, `HollowPoint`, `Incendiary`, `Explosive`, `EMP`, `Dart*`, `tracerContagion` | `WFX-tracer*` | - | - |
| 581 / 583 | `HM-Rec_2HRepeat_Heavy_Loc` / `Light_Loc` | - | recoillocburst | - | 0.4 / 0.3 | - |
| 582 / 584 | `HM-Rec_2HRepeat_Heavy_Rot` / `Light_Rot` | - | RecoilRotBurst | - | - | - |
| 589 / 591 | `HM-Rec_2HSingle_Heavy_Loc` / `Light_Loc` | - | RecoilLoc | - | 1 / 0.5 | - |
| 590 / 592 | `HM-Rec_2HSingle_Heavy_Rot` / `Light_Rot` | - | RecoilRot | - | - | - |
| 290 / 562 | `HM-Hit_SBR_burstASR` / `HitMiss` | 7 / 11 | HitBurst | `WFX-bulletburst` / - | - | `alertXBR/sbr/burst/hit` / `miss` |
| 858 | `HM-TwoHanded_Melee_01` | 2 | Melee1 | - | 0.1 | `sMAttack1` (name var) |
| 84 | `HM-ChargeStart_Generic` | 1 | ChargeStart | `PFX-abilities.PFX-AimWarmup` | - | `Muzzle` (name var) |

- **Matching.** The Burst script asks for `'RecoilLocBurst'` and the KD key is
  `recoillocburst`. UE3 compares FNames without regard to case, so the two match
  (STRONGLY INFERRED).
- **Recoil set.** Which Light or Heavy recoil entry the SMG component lists is taken
  from the reference doc (Light). Either way, every key the Sing and Burst chains need
  exists for the SMG.

## 4. Event set 15: the 559 charge loop

Seed rows (EARLIEST LEGACY DATA): `event_sets_sequences.sql:1271-1281`,
`sequences.sql` lines 785, 2283, 2285, 2287, 2303 and 2989, and
`sequences_nvp.sql:3655`. The event names come from
`crates/entity/src/abilities/defs.rs:66` (`sequence_event_name`).

| Event | Name | Sequence | Script | What the script does |
|---|---|---|---|---|
| 1000 | Ability_Begin | 2608 | `KIS-SA_Charge_Source` | `ActionBegin` #2397 checks named var `getChargePfx` (`'true'`). It reads KD `ChargeStart` (pfx, socket `pfxSocket` default `Muzzle`, Float). It spawns the charge pfx on the weapon mesh (#2001, lifespan 2.2) and plays `sfxCharge` (#1536). |
| 1004 | Ability_ChannelBegin | 2606 | `KIS-SA_Channel_Source` | `ChannelBegin` #2446 leads to ComponentSlotData #762, KeyName `'Equip'` (Float = weapon type). A 13-way "Weapon Type" switch #2111 picks `PFX-Channeled` or `PFX-ChanneledLarge` (on `Failed`, it uses `PFX-Channeled`). It spawns the result at `Muzzle` (lifespan 30). With named var `fullAuto` (`'false'`) true, it also spawns `WFX-autosust`. |
| 1001 | Ability_End | 15 | `KIS-SA_Burst_Source` | The burst (§1). |
| 1006 / 1007 | ChannelFail / ChannelEnd | 2616 / 2607 | `KIS-SA_Channel_Source` | `ChannelFail` #2454 and `ChannelEnd` #2450 lead to #1004, which tears down the channel pfx. |
| 1003 | Ability_Failed | 2963 | `KIS-SA_Effect_Source` | NVP `sfx1=abil_hum/statecast/interupt`. Failure only. |

What the server must send for an NPC 559 shot:

1. **1001 is required.** Only `Burst_Source` makes the shot visible.
2. **1000** is sent only when the ability has a warmup. The charge pfx expires by
   itself (lifespan 2.2), so no matching "end" is needed (STRONGLY INFERRED).
3. **1004, then 1007 (or 1006)** only for a channelled cast. Every 1004 needs a
   closing 1007 or 1006, otherwise a 30-second channel pfx is left behind. A plain
   NPC auto-attack needs neither.
4. **NVPs.** None are required by the seed. Optional ones:
   - `getAmmoType=false`, the §2 lever;
   - `burstLength`, which defaults to 0.43;
   - `fullAuto`, for channels.
5. **Order:** 1000, then [1004], then 1001, then [1007 or 1006]. Whether one script
   instance receives several events, so that `Charge_Source`'s `ActionEnd` #2416
   cleanup would see 1001, is UNRESOLVED: the 1001 sequence for set 15 names a
   different script.

## Open questions

- What `SeqAct_GetAmmoType` (native) returns for a Source with no ammo item, and
  what `PIEAmmoType=1` means outside the editor (NY-05 q3).
- Whether a sequence NVP really overrides a Kismet named var on the client, for
  `getAmmoType` in particular. The PRU `beamWeapon` pattern says yes; this is unproven
  for a String-to-Bool var through `SetString` and `CompareBool`.
- Whether the BeingAppearance sent for a spawned Jaffa actually lists `WP-Jaffa.WP_Staff_Plasma_4A` (NY-05; the seeds carry it).
- Whether `bLogFailed` defaults to true, so that #785 failures show in the client log.

## Server inputs

| Input | What the client needs | What the server sends today | Class |
|---|---|---|---|
| Ability_End sequence (1001) | One `onSequence` per shot for sequence 3, 15, 346 or 1866; every weapon-source script starts on `ActionEnd` | Always sent (`AbilityPhase::End`; packed by `ability_sequence_args`, `sequence.rs:62-78`) | CURRENT CIMMERIA IMPLEMENTATION; client side ORIGINAL CLIENT VERIFIED |
| Source pawn with a `Weapon` slot component | A component in slot `'Weapon'` whose KD carries the script's keys (Sing: `Standard`, `RecoilLoc`, `RecoilRot`, `sing`; Burst: adds `burstASR`, `RecoilLocBurst`, `RecoilRotBurst`; Melee: `singmelee`, `Melee1`..`n`) | Appearance from the template; Jaffa templates 159 and 160 carry `WP-Jaffa.WP_Staff_Plasma_4A` (`entity_templates.sql:324,335`) | CURRENT CIMMERIA IMPLEMENTATION (seed); keys ORIGINAL CLIENT VERIFIED |
| Ammo type | `SeqAct_GetAmmoType` must yield a KD tracer key (`Standard`), or the server must send `getAmmoType=false` | Nothing: no NPC ammo, NVP count 0 (`sequence.rs:74`) | UNRESOLVED (native, NY-05); lever STRONGLY INFERRED |
| NVP `getAmmoType` | `'false'` skips `GetAmmoType` and uses `'Standard'` (Sing #1869, Burst #1787) | Not sent | STRONGLY INFERRED |
| Primary target | Target id plus PrimaryTarget, for distance, tracer direction and `hitSocket` | Sent: target id, `PrimaryTarget=1` (`sequence.rs:71-72`) | CURRENT CIMMERIA IMPLEMENTATION |
| Impact time | Float; when it is at or below the threshold the client derives it from distance / 10000 | `0.0` (`sequence.rs:73`); the client computes its own | CURRENT CIMMERIA IMPLEMENTATION; client side ORIGINAL CLIENT VERIFIED |
| Ability_Begin (1000) | Only for warmup casts (charge pfx via KD `ChargeStart`) | Sent only with a warmup | CURRENT CIMMERIA IMPLEMENTATION |
| Channel events (1004, 1006/1007) | Only for channelled casts, always paired | Never sent | CURRENT CIMMERIA IMPLEMENTATION; need ORIGINAL CLIENT VERIFIED |
| Stance bytes / `BSF_InCombat` | Not read by any of the four scripts; chooses the AnimSet | Set while Fighting (npc-attack-presentation.md) | ORIGINAL CLIENT VERIFIED (Kismet); native effect UNRESOLVED (NY-05) |
| Beam key NVP `beamWeapon` | A key the Source's `Weapon` component carries | Seed NVP `EnergyShock` on 1866 is not sent (count 0) | EARLIEST LEGACY DATA (`sequences_nvp.sql:1139`) |
