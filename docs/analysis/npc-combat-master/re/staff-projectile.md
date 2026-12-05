# How the client draws a staff-weapon bolt (NM-C08)

> TEST ONLY / NOT TESTED LIVE. Every result here comes from static reads of the
> cooked client packages, the seeds and the Cimmeria source. No lab, x64dbg or
> live client was used.

Packet NM-C08 of the NPC combat master campaign. It answers three questions:

1. Which client assets draw the Jaffa staff bolt, end to end, and where the chain
   could break.
2. What the server must change (input to NM-D10), or what must be proved on the
   client first (input to NM-C12).
3. How fast each NPC projectile travels (the D-NM6 travel table for NM-A16).

Prior work this builds on: [npc-ranged-weapon-fx-kismet.md](../../../reverse-engineering/findings/npc-ranged-weapon-fx-kismet.md)
(NY-04), [client-combat-timing.md](client-combat-timing.md) (NM-A07),
[ashrak-weapon.md](ashrak-weapon.md), [collision-radii.md](collision-radii.md)
(unit scale) and [reference-npc-presentation.md](../../../reverse-engineering/findings/reference-npc-presentation.md).

## Conventions

- Export numbers are **1-based**, as in NY-04. `tools/upk_parser.py` lists exports
  0-based, so add 1 to its index. Kismet links were decoded with
  `tools/kismet_extractor.extract_kismet_node` on a `PackageReader` (its CLI only
  reads `.umap` zone folders). Throwaway driver scripts stayed in the session
  scratchpad.
- 100 UU = 1 m ([collision-radii.md](collision-radii.md) line 31).
- Packages: `KIS` = `<client>\CookedPC\Packages\KIS-abilities_human.upk`;
  `KD` = `KD_WP-Jaffa.upk` (component `WP-Jaffa.WP_Staff_Plasma_4A`).
- Evidence classes: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT
  CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED.

## 1. What the server sends for one staff shot

| # | Fact | Evidence | Status |
|---|---|---|---|
| S1 | NPC staff Jaffa use ability set 4: 584 "Staff Auto Attack" (ranged, event set 3) and 710 "Staff Melee AA" (event set 300). Template 34 "SGC Jaffa" has ammo type `Bullet_Default`; Debug Area templates 1380 and 1381 have ammo NULL. All three carry `WP-Jaffa.WP_Staff_Plasma_4A`. The `ammo_type` column is not selected by `entity_template_select!` (`templates.rs:78-101`), so neither value is sent. The `WP_Staff_Plasma_4A` component on all three is RECONSTRUCTED (seed comment `entity_templates_debug_area_reference.sql:7`, NC-22/D-NC3). | `entity_templates.sql:81`, `entity_templates_debug_area_reference.sql:12,14`, `abilities.sql`, `templates.rs:78-101` | CURRENT CIMMERIA IMPLEMENTATION, Not tested |
| S2 | Event set 3 maps event 1001 (Ability_End) to sequence 3, `KIS-abilities_human.KIS-SA_Sing_Source`. Its other rows (1000, 1004, 1006, 1007, 1002) are sequences 2182, 2617, 2619, 2618 and 2969. | `event_sets_sequences.sql:1495-1505`, `sequences.sql:3063` | EARLIEST LEGACY DATA |
| S3 | Effect 646 (RangedPhysicalDamage) has event set 262: event 2002 (hit) maps to sequence 263 `KIS-SA_Sing_Target`; 2003-2006 map to 309-312; 2008 maps to 1805 (`Sing_Source`). | `event_sets_sequences.sql:1427-1437`, `sequences.sql:2331,3125-3131,1229` | EARLIEST LEGACY DATA |
| S4 | The caster gets `onSequence` for sequence 3 with ImpactTime `0.0` and, for NPCs only, the NVP `getAmmoType=false`. | `use_ability/sequence.rs:74`, `use_ability/npc_weapon_nvps.rs:29` | CURRENT CIMMERIA IMPLEMENTATION, Not tested live |
| S5 | The target gets `onSequence` for sequence 263 (hit) or 309-312, ImpactTime `0`, **no NVPs**, in the same server pass as the damage. | `damage_apply/hit_sequence.rs:107-117` | CURRENT CIMMERIA IMPLEMENTATION, Not tested live |
| S6 | Effect 646 has delay 0 and `use_ability_velocity` false; ability 584 has velocity 100, warmup 0. Cimmeria applies damage with no travel delay. | `effects.sql`, `abilities.sql` | EARLIEST LEGACY DATA / CURRENT CIMMERIA IMPLEMENTATION |
| S7 | The legacy Python server only copied `Velocity` and `Use_Ability_Velocity` into the ability and effect XML it served to the client. No server-side timing use was found. | `deprecated/python/common/defs/Ability.py:44,134`, `Effect.py:32,72` | EARLIEST LEGACY DATA |

## 2. The bolt's asset chain, end to end

Caster side, `KIS-SA_Sing_Source` (KIS export 2614), entered at
`SeqEvent_ActionEnd` (event 1001). Static reads of the export properties:

| Step | Kismet object (KIS export) | What it does | Evidence | Status |
|---|---|---|---|---|
| C1 | CompareFloat #2277 on ImpactTime | `A<=B` (no ValueB set, so 0): compute impact time. `A>B`: use the ImpactTime the server sent. | NY-04 table line 59; export props | ORIGINAL CLIENT VERIFIED, Original behavior verified (static) |
| C2 | GetDistance #1054, MathOperations #1296, SeqVar_Float #3049 | Impact time = source-to-target distance / 10000. #3049 has `FloatValue 10000.0`, `ObjComment 'velocity'` and **no `VarName`**, so no server NVP can change it. | export #3049 props | ORIGINAL CLIENT VERIFIED, Original behavior verified (static) |
| C3 | SeqVar_String #4086 `getAmmoType` (default `true`), GetAmmoType #1023 | When true, read the caster's ammo type (entity property 3, `FUN_00dca660`, `push 3` at `0x00dca75c`). Cimmeria sends `false` for NPCs, so the key stays the `ammoType` default `Standard`. | export #4086 props; NY-05 memory note | ORIGINAL CLIENT VERIFIED (static) |
| C4 | ComponentSlotData #785 (key = ammoType) | Looks up `Standard` in the weapon's slot map (`pawn+0x410`). KD export 546 `JF-Tracer_Staff_Plasma_4A` holds pfx `VFX-Weapons.Jaffa.WFX-SerpentStaffTracer`. | KD export 546; NY-05 | ORIGINAL CLIENT VERIFIED, Original asset verified |
| C5 | #788 RecoilLoc, #787 RecoilRot, #786 `sing` | KD exports 596, 597 and 468 (`WFX-SerpentStaffMuzzleFlash`, sfx lead 0.15, sfx `staff_plasma_4a/atk/sing`). | KD exports | ORIGINAL CLIENT VERIFIED, Original asset verified |
| C6 | ComponentSlotAttachment #726 | Resolves the weapon mesh the emitters attach to. | NY-04 | ORIGINAL CLIENT VERIFIED (static) |
| C7 | SpawnEmitter #2032 (`BoneName 'Muzzle'`, hard attach) | Muzzle flash. | export #2032 props | ORIGINAL CLIENT VERIFIED (static) |
| C8 | PlaySound #1552; SpeedSoundDelay subsequence #2615, PlaySound #1554 | The `sing` sound. | NY-04 | ORIGINAL CLIENT VERIFIED (static) |
| C9 | Delay #886 (0.04 s, "Recoil sync delay"), Delay #888 ("sfx lead delay", 0.0 until set from the KD lead) | Times the tracer to the recoil and sound. | export props | ORIGINAL CLIENT VERIFIED (static) |
| C10 | SetObject #1713: Target = #3619 (`ObjComment 'tracer'`), Value = #3620 (`VarName 'pfxDart'`) | ComponentSlotAttachment #726 → Delay #886 → Delay #888 → SetObject #1713 → CompareObject #2362. ComponentSlotData #785 writes the KD tracer into #3619; #1713 then copies `pfxDart` over it. Nothing in the package writes `pfxDart` (it is the only var with that name), the string `pfxDart` is not in `SGW.exe`, and no seed NVP sets it. | `kismet_extractor.extract_kismet_node` link decode of #785, #886, #888, #1713, #2362; byte search of `SGW.exe`; `sequences_nvp.sql` | ORIGINAL CLIENT VERIFIED (wiring); runtime effect UNRESOLVED |
| C11 | CompareObject #2362: A = #3619 (tracer), B = #3617 (`'Null'`); only `A != B` goes on, to #2033 | Skips the bolt when the tracer var is Null after C10. | link decode | ORIGINAL CLIENT VERIFIED (static) |
| C12 | SpawnEmitter #2033 (ParticleSystem = #3619, Spawn Point = #3625 `'source'`, Spawned = #3614, `BoneName 'Muzzle'`, `SpawnDelay 1.0`) | Spawns the bolt at the weapon mesh's `Muzzle` bone. What the SGW-specific `SpawnDelay` property does at runtime is not known. | link decode, export props | ORIGINAL CLIENT VERIFIED (props); runtime meaning UNRESOLVED |
| C13 | CompareFloat #2278 (#3050 = 0.04 s, "minimum particle life time in secs"), SetParticleSysParam #1752 | Feeds the impact time into the particle system as its life. | export #3050 props | ORIGINAL CLIENT VERIFIED (static) |
| C14 | GetDirection #1035 (`hitSocket`, default `Center`), SetParticleSysParam #1751 (`bOverrideVector`) | Aims the bolt at the target's socket. | export #1751 props; NY-04 | ORIGINAL CLIENT VERIFIED (static) |

Target side, `KIS-SA_Sing_Target` (KIS export 2620), entered on the hit event
(2002-2006):

| Step | Kismet object | What it does | Evidence | Status |
|---|---|---|---|---|
| T1 | GetAmmoType #1026, frame #2857 | Frame comment: "Checks the ammo type of the Source. If it is not Standard, the ammo name is concatenated with Hit, and the ammo effects are overwritten." This script has **no `getAmmoType` gate var**, so the server's NVP cannot switch the read off. | export #2857, var list | ORIGINAL CLIENT VERIFIED (static) |
| T2 | SeqVar_String #4125 `hitDamage` = `Hit`, #4141 `ammoType` = `Standard`, ComponentSlotData #798-#804 | Looks up the hit key in the **source's** weapon slot map. Staff KD export 77: `WFX-ExploPlasmaSmall`, 0.222, `staff_plasma_4a/atk/hit`. | var list; KD export 77 | ORIGINAL CLIENT VERIFIED, Original asset verified |
| T3 | `showHitPfx` (#4129, default `true`), `hitSocket` (#3339, `Center`), SpawnEmitter #2044-#2048 | Spawns the hit pfx on the target; frames #2843/#2851/#2855 detach it afterwards. | var list, frame comments | ORIGINAL CLIENT VERIFIED (static) |
| T4 | SpeedSoundDelay #2621 with named var `SpeedSound` (#3423) | Delays the hit sound by distance / `SpeedSound`. | export #3423 props | ORIGINAL CLIENT VERIFIED (static) |

**Result: no link in the chain is missing as an asset.** The tracer, muzzle
flash, hit pfx and both sounds all exist in the shipped packages. **The first
missing link is a value, not an asset: C10, the `pfxDart` object NVP**, which the
script copies into the tracer var and which Cimmeria never sends. On the target
side the first unproved link is T1, the ammo-name rewrite.

## 3. Why the UAT saw sound but no bolt and no hit

UAT rows: Z14 staff Jaffa rows 10 and 11; Z12 Praxis Guard and Lieutenant rows 2
and 3. They reported ranged sound and the ranged animation, but no bolt and no hit
effect on the player.

| # | Hypothesis | For | Against | Status |
|---|---|---|---|---|
| H1 | **Target side, ammo rewrite (T1).** If the client reads a property 3 that is not `Standard` for an NPC, `Sing_Target` builds a key from that value plus `Hit`. The staff KD has no such key, so the hit pfx is overwritten with nothing. | Frame #2857 text; the staff KD has keys `Standard`, `sing`, `Hit`, `RecoilLoc/Rot`, `ChargeStart`, `singmelee`, `Melee1/2` only; NY-22a fixed only the caster side. The server never sends property 3 for NPCs (`npc_weapon_nvps.rs:5`; `templates.rs:78-101` omits `ammo_type`), so the client's unset default (probably 0 = `AMMO_NONE`, not `Standard`) may trigger the rewrite for every NPC, including 1380/1381. | Template 34's seed `ammo_type` never reaches the client, so `Bullet_Default` is not the cause. What the client's GetAmmoType returns for an unset property 3 was not read. | UNRESOLVED (mechanism); STRONGLY INFERRED that the rewrite is not gated for NPCs |
| H2 | **Caster side, `pfxDart` (C10, C11).** SetObject #1713 copies `pfxDart` into the tracer var. Cimmeria never sends `pfxDart`, so under stock UE3 `SeqAct_SetObject` semantics the tracer becomes Null and #2362 never reaches the bolt emitter. | Wiring decoded (C10, C11). The `sing` sound comes after #785-#726, so the slot gates passed. Object NVPs exist: `KIS-SA_Deployable_Source` has a SeqVar_Object `tracer` (#3552) and seed sequence 1723 sends `tracer` = `VFX-Weapons.Mob.WFX-StickyFireTracer`. | If SGW's SetObject skips a Null value, `pfxDart` would only be an override and the KD tracer would survive. The SetObject native was not read. | STRONGLY INFERRED (prime suspect); runtime UNRESOLVED |
| H3 | The bolt is drawn but too short to see: at 20 m the life is 2000 UU / 10000 = 0.2 s. | C2, C13. | Retail used the same Kismet, so retail bolts had the same life. | STRONGLY INFERRED as a contributing factor only |
| H4 | The `Muzzle` bone is missing on the staff mesh, so the emitter spawns at the origin or not at all. | The mesh has a `Muzzle` name but no socket (reference-npc-presentation.md:152-153). | The muzzle flash (#2032) uses the same bone; whether it showed was not recorded. | UNRESOLVED |

Melee strike with "wrong shot effects" (Praxis row 10): ability 710 uses event set
300 (sequence 346 `KIS-SA_Melee_Source`) and effect 736 event set 301 (sequences
348-352 `KIS-SA_Melee_Target`). The melee target script reads the same source slot
map; whether it also rewrites by ammo was not read. UNRESOLVED.

## 4. NM-D10 server-side change list (proposals, not implemented)

| # | Change | Why | Evidence class | Blocked on |
|---|---|---|---|---|
| D0 | On the caster phase sequence of a staff NPC, send the NVP `pfxDart` = the weapon's `Standard` tracer path, `VFX-Weapons.Jaffa.WFX-SerpentStaffTracer` (KD export 546), next to `getAmmoType=false`. It needs no client patch and is harmless under either SetObject reading. | H2: the only object that reaches the bolt emitter is `pfxDart`. | Fix RECONSTRUCTED: no seed row ever sets `pfxDart`, and the value is taken from the KD, not from legacy data | Lab check that the bolt appears (NM-C12 R1). Rows authored by NM-D10 (set 1644 / sequence 3154); TEST ONLY / NOT TESTED LIVE. |
| D1 | Find what the client returns from `SeqAct_GetAmmoType` when entity property 3 is unset, and whether any value of property 3 leaves the hit key `Standard`. Only then decide between sending property 3 for NPCs and a client patch. No seed edit: the template `ammo_type` column is not loaded (`templates.rs:78-101`). | H1: `Sing_Target` has no `getAmmoType` gate, so only the property value can stop the rewrite. | STRONGLY INFERRED | NM-C12 R2 |
| D2 | Delay the target hit `onSequence` and the damage by the travel time, distance (m) / 100 m/s, or send that value as ImpactTime on both sequences. | The client draws the bolt for distance / 10000 UU/s (C2); today the hit lands before the bolt arrives. | ORIGINAL CLIENT VERIFIED (client speed); server timing RECONSTRUCTED | NM-A16 decision D-NM6. |
| D3 | Keep `getAmmoType=false` on the caster phase sequences (NY-22a). Do not add it to the target sequences: `Sing_Target` has no such var, so it would do nothing. | T1 var list. | ORIGINAL CLIENT VERIFIED (static) | none |
| D4 | Do not send an NVP to change the bolt speed: #3049 has no `VarName`. | C2. | ORIGINAL CLIENT VERIFIED (static) | none |

## 5. NM-C12 client requirements (live proof needed before D1)

| # | Requirement | How |
|---|---|---|
| R1 | Prove whether SetObject #1713 clears the tracer when `pfxDart` is unset, and whether sending `pfxDart` (D0) makes the bolt appear. | Read the `SeqAct_SetObject` native in Ghidra, or a lab run with and without D0; a non-freezing x64dbg break on the SpawnEmitter native is the fallback. |
| R2 | Read what `FUN_00dca660` returns for an NPC pawn whose property 3 is never sent (any template), and the key `Sing_Target` builds from it. | Lab probe or trace at `FUN_00dca660`. |
| R3 | Confirm the staff mesh resolves the `Muzzle` bone for #2032 and #2033. | Lab screenshot of the muzzle flash at close range. |
| R4 | Find whether the client reads ability XML `Velocity` or effect `Use_Ability_Velocity` at all. | Ghidra search for the attribute strings; not done here. |

## 6. Projectile travel table (D-NM6, for NM-A16)

| Weapon or ability | Client presentation | Travel | Source | Evidence class | Status |
|---|---|---|---|---|---|
| Jaffa staff bolt (584 "Staff Auto Attack", event set 3) | Tracer `WFX-SerpentStaffTracer` from `Muzzle` | **100 m/s** (10000 UU/s), when the server sends ImpactTime 0. A positive ImpactTime overrides it. | KIS #3049 `FloatValue 10000.0` `'velocity'`, #2277, #1296 | ORIGINAL CLIENT VERIFIED | Original behavior verified (static), not tested live |
| Same, legacy data | n/a | Ability velocity 100, units not stated | `abilities.sql` (584) | EARLIEST LEGACY DATA | 100 matches 100 m/s if the unit is m/s: STRONGLY INFERRED, not proved |
| Ashrak ribbon (`WP_Ribbon_Elec_1A`, abilities 584/710) | `singBeam` beam from `Muzzle`, no tracer key | No travelling projectile in the assets. Impact delay UNRESOLVED (the shared `Sing_Source` still computes distance / 10000 for any tracer). | [ashrak-weapon.md](ashrak-weapon.md) lines 102, 114 | ORIGINAL CLIENT VERIFIED (assets); delay UNRESOLVED | Unresolved |
| Launch Grenade (985, 1478, 1890; event set 3) | Same `Sing_Source` script; the grenade KD was not read | Legacy velocity 25 (units not stated). Whether the arc uses 100 m/s from #3049 or the XML velocity is UNRESOLVED. | `abilities.sql` | EARLIEST LEGACY DATA | Unresolved |
| Mission grenades (1510, 1692, 2115-2118, 3473, 1092, 731; no event set) | Not read | Legacy velocity 25 | `abilities.sql` | EARLIEST LEGACY DATA | Unresolved |
| Thrown items (1492 Columbus Grenade, 2229/2503 ThrowMastery, 525 TestGrenadeExplode) | Not read | Legacy velocity 100 | `abilities.sql` | EARLIEST LEGACY DATA | Unresolved |

Which NPC templates actually cast a grenade ability was not checked; those rows
matter for NM-A16 only if an NPC ability set contains them.

## 7. Missing-resource list

None. Every asset the staff chain names was found in the shipped packages. Two
facts are missing, not assets: what SetObject #1713 does with an unset `pfxDart`
(R1), and the ammo property value on NPC pawns (R2).

## 8. Open items

- R1-R4 above.
- Melee shot effects (ability 710, `KIS-SA_Melee_Target`) were not traced.
- Grenade KD packages were not read; the grenade rows stay UNRESOLVED.
