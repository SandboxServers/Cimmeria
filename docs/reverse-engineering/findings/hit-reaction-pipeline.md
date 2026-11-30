# Client hit-reaction pipeline for NPC targets

> Packet NY-03, campaign npc-combat-v1-2. Research only; no code changed.
> Evidence classes: ORIGINAL CLIENT VERIFIED (client binary, cooked files or packages), EARLIEST LEGACY DATA (seed rows from the legacy server, legacy Python), CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED.
> Client files are cited by package and export path only. The cooked tree is `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`; the cooked Kismet paks sit in its sibling `SourceCache.en-us` folder.

## Summary

A hit reaction (impact particle, hit sound, `sHit` flinch) appears on an NPC only when the server sends `onSequence` for a target-type sequence of the effect's event set.

- The client's `onEffectResults` handler in `SequenceManager` reads only `SourceID` and plays nothing (ORIGINAL CLIENT VERIFIED, `FUN_00d05370`).
- The target templates (`KIS-SA_Sing_Target`, `KIS-SA_Burst_Target`, `KIS-SA_Melee_Target`) are generic. They read a KD key (`Hit`, `HitBurst`, `HitMelee`, or the NVP `hitDamage`) from the *Source's* `Weapon` slot `ComponentKismetData` (ORIGINAL CLIENT VERIFIED for the literal keys; STRONGLY INFERRED for the slot).
- The impact effect and the flinch animation name (`cHit`/`sHit`) therefore come from the attacker's weapon KD, not from the target's body (STRONGLY INFERRED).
- The C7 contract (2002-2006 for RC_HIT..RC_MISS, nothing for RC_NONE) is correct as far as the client shows. Three refinements for NY-21/NY-23 are listed in [§ NY-11 conformance](#ny-11-conformance).
- Root cause: a shared runtime defect (no target hit sequence is sent); see [§ Root cause](#root-cause-runtime-defect-asset-gap-or-both). Superseded in part: NY-11 fixed the send side; see [§ NY-53a](#ny-53a) Summary.

## 1. Event sets for the five abilities (Q1)

The seed rows and the cooked set pak agree on every row: same sequence ids, events, scripts and NVPs, and every sequence id has an entry in `CookedDataKismetSeqEvent.pak` (ORIGINAL CLIENT VERIFIED, `CookedDataKismetSetEvent.pak` entries `_262`, `_289`, `_301`, `_803`, compared row by row; seed EARLIEST LEGACY DATA).

| Ability | Effect | Event set | Effect script | Seed line (`db/resources/Effects/Seed/effects.sql`) |
|---|---|---|---|---|
| 584 | 646 | 262 Generic single-shot weapon target | RangedPhysicalDamage | 1243-1245 |
| 559 | 621 | 289 Generic burst weapon target | RangedPhysicalDamage | 7818-7820 |
| 559 | 5310 | 289 | (NC-25 RECONSTRUCTED row) | 7824-7827 |
| 221 | 264 | 803 Energy shock effect target | RangedEnergyDamage | 7816 |
| 1433 | 1717 | 301 Generic melee weapon target | MeleePhysicalDamage | 3014 |
| 710 | 736 | 301 | MeleePhysicalDamage | 7525 |

Seed rows below are in `db/resources/Events/Seed/` (`event_sets.sql`, `event_sets_sequences.sql`, `sequences.sql`, `sequences_nvp.sql`).

| Set | Event | Seq | Script (`KIS-abilities_human.`) | NVP | Seed rows |
|---|---|---|---|---|---|
| 262 | 2002 | 263 | `KIS-SA_Sing_Target` | — | `event_sets.sql:423`; `event_sets_sequences.sql:1427-1437` |
| 262 | 2003 / 2004 / 2005 | 309 / 310 / 311 | `KIS-SA_Sing_Target` | — | as above |
| 262 | 2006 | 312 | `KIS-SA_Sing_Target` | — | as above |
| 262 | 2008 | 1805 | `KIS-SA_Sing_Source` | — | as above; `sequences.sql:1229` |
| 289 | 2002-2006 | 313-317 | `KIS-SA_Burst_Target` | — | `event_sets.sql:427`; `event_sets_sequences.sql:1457-1467` |
| 289 | 2008 | 1105 | `KIS-SA_Burst_Source` | — | as above; `sequences.sql:211` |
| 301 | 2002-2006 | 348-352 | `KIS-SA_Melee_Target` | — | `event_sets.sql:771`; `event_sets_sequences.sql:1511-1519` |
| 803 | 2002 / 2003 / 2005 / 2006 | 1867 / 1868 / 1870 / 1871 | `KIS-SA_Sing_Target` | `hitDamage=EnergyShock` | `event_sets.sql:913`; `event_sets_sequences.sql:3197-3205`; `sequences_nvp.sql` 1141-1149 |
| 803 | 2004 | 1869 | `KIS-SA_Beam_Source` | `beamWeapon=EnergyShock` | as above |

- In 262 and 289, event *n* maps to sequence 263/309-312 and 313-317 in the order 2002, 2003, 2004, 2005, 2006 (ORIGINAL CLIENT VERIFIED, cooked pak).
- No set has a row for 2000, 2001 or 2007. Set 301 has no 2008 row (ORIGINAL CLIENT VERIFIED).

## 2. What the target templates do (Q2)

All three are in `Packages\KIS-abilities_human.upk`. Values below are the literal `SeqVar` defaults read with `inspect-export --props` (ORIGINAL CLIENT VERIFIED). A named variable (`VarName`) is one a wire or cooked NVP of the same name overrides (STRONGLY INFERRED from `FUN_00d02140` being called with the cooked NVP list and then the wire NVP list, §4).

| Template | Entry events | Named variables (default) | Other literals |
|---|---|---|---|
| `KIS-SA_Sing_Target` | `SeqEvent_EffectPulse` exports 2504-2508, `EventType` 0, 1, 3, 2, 4 | `hitDamage` = `Hit` (SeqVar_String 4125); `hitSocket` = `Center` (SeqVar_Name 3339); `showHitPfx` = `true` (4129); `keepOldSocket` = `false` (4130); `ammoType` = `Standard` (4141) | `Weapon` (4138-4140), `WeaponInfo` (4127), `pfxCharge` (4136), `DroneShield` (4137), `ground`, `face`, `actor`, `actorDefault`; log `+++++++ LOADED THIS KEY NAME: ` (4135) |
| `KIS-SA_Burst_Target` | exports 2476-2480, `EventType` 0, 1, 3, 2, 4 | `hitSocket` = `Center` (3258); `keepOldSocket` = `false` (3916); `burstLength` = `0.4` (3925); `ammoType` = `Standard` (3927); `coneTracer`, `sfx1` (no default) | `HitBurst` (3911), `Hit` (3920), `Weapon` (3913), `weapon` (3915), `Abilities` (3922), `DroneShield` (3923) |
| `KIS-SA_Melee_Target` | exports 2497-2501, `EventType` 0, 1, 3, 2, 4 | `meleeKeyName` = `Melee1` (4067); `hitSocket` = `Top` (3320); `keepOldSocket` = `false` (4071) | `HitMelee` (4078), `Weapon` (4068, 4083), `Attachment` (4075), `DroneShield` (4079); logs `&&&# EMS: Success! Verify passed.` / `Error! Verify failed.` |

Export numbers in the `KIS-SA_Sing_Target` row are 1-based, as `tools/kismet_extractor.py` prints them (`KismetNode.export_index`; NM-C06a re-read, ORIGINAL CLIENT VERIFIED), and variable-link direction is inferred, as [player-hit-slot.md](../../analysis/npc-combat-master/re/player-hit-slot.md) states.

Reading (STRONGLY INFERRED unless marked):

1. **Five entry events, one per hit kind.** Each template has five `SeqEvent_EffectPulse` nodes with distinct `EventType` bytes 0-4 (ORIGINAL CLIENT VERIFIED). The seed gives each target sequence one event of 2002-2006. Which `EventType` each event id fires is UNRESOLVED (the dispatch is `FUN_00d01bd0`, §4, whose handler table `DAT_01ef22fc` was not decoded).
2. **The key the template looks up.** `Sing_Target` uses `hitDamage` (default `Hit`; set 803 overrides it with `EnergyShock`). `Burst_Target` uses `HitBurst`. `Melee_Target` uses `HitMelee`. These match the KD `KeyName`s on the weapons: `JF-Hit_Staff_Plasma_4A` Key `Hit`, `HM-Hit_SBR_burstASR` Key `HitBurst`, `JF-Hit_MELSM_Sing` Key `Hitmelee`, `Mul_CA-Hit_EnergyShock` Key `EnergyShock` (KD values ORIGINAL CLIENT VERIFIED in [reference-npc-presentation.md](reference-npc-presentation.md)). This resolves that doc's "which literal key each node is fed" UNRESOLVED for the target templates (STRONGLY INFERRED: the literals are verified, the variable-link wiring to each `SeqAct_ComponentSlotData` 797-803 / 754-760 / 778-783 was not decoded).
3. **Which slot.** The slot literal is `Weapon`. `Burst_Target` also carries `Abilities`, the slot creature bodies use for `KD_MOBs` entries (see `MOB_AMBRat_00` in [organic-creature-assets.md](organic-creature-assets.md)). Whether `Abilities` is a fallback for the target body is UNRESOLVED.
4. **Which pawn.** The KD entries sit on the attacker's weapon component (the hit entries live in `KD_WP-Jaffa`, `KD_WP-Human` and the drone's own `Weapon` slot), so the template reads the Source pawn's `Weapon` slot. The impact particle spawns at the Target's `hitSocket` (`Center` or `Top`). The KD name vars `cHit`/`sHit` are an animation played on the Target, since `sHit` is a sequence in the target bodies' AnimSets (`MOB_DroneFlyer00` `Flyer_Animset` Hit 31 `sHit`, organic `Animset` `sHit`: [mechanical-and-other-creature-assets.md](mechanical-and-other-creature-assets.md), [organic-creature-assets.md](organic-creature-assets.md)). Both parts STRONGLY INFERRED.
5. **One key, many hit kinds.** Hit and miss entries share a `KeyName` and differ by `SequenceEvent` byte (7 hit, 8 crit, 9 crit2x, 10 glance, 11 miss). Example: `JF-Hit_Staff_Plasma_4A` (7) and `JF-Miss_Staff_Plasma_4A` (11), both Key `Hit` (ORIGINAL CLIENT VERIFIED). So the entry event chooses the hit kind and the key chooses the weapon (STRONGLY INFERRED).

## 3. Hit-reaction KD per reference body (Q3)

| NPC | Abilities | Target script | Key read | KD entry that answers | Target animation | Class |
|---|---|---|---|---|---|---|
| NID guard (template 24, `WP-Human.WP_SMG_1A`) | 559 (set 289) | `Burst_Target` | `HitBurst` | `KD_WP-Human` export 289 `HM-Hit_SBR_burstASR` (SeqEvent 7, `WFX-bulletburst`, `alertXBR/sbr/burst/hit`, `cHitS`/`sHitS`); miss 561 (11) | `sHitS` in the target's stance AnimSet | STRONGLY INFERRED |
| NID guard | 584 (set 262) | `Sing_Target` | `Hit` | `KD_WP-Human` export 290 `HM-Hit_SBR_Sing` (SeqEvent 7, `WFX-bullethit`, `alertXBR/sbr/sing/hit`, `cHit`/`sHit`) | `sHit` | ORIGINAL CLIENT VERIFIED (KD); STRONGLY INFERRED (link) |
| Jaffa (1380, staff) | 1433 / 710 (set 301) | `Melee_Target` | `HitMelee` | `KD_WP-Jaffa` export 52 `JF-Hit_MELSM_Sing` Key `Hitmelee` (7, `WFX-melee`, `melee_gen/sm/hit`, `cHit`/`sHit`); FName compare is case-insensitive | `sHit` | STRONGLY INFERRED |
| Jaffa, unarmed (`WP_HandToHand_1A`) | set 301 | `Melee_Target` | `HitMelee` | `KD_WP-Human` export 287 `HM-Hit_MELH2H_Sing` (SeqEvent 7, Key `Hitmelee`, `WFX-melee`, `melee_gen/h2h/hit`, `cHit`/`sHit`) | `sHit` | ORIGINAL CLIENT VERIFIED (KD); STRONGLY INFERRED (link) |
| PRU drone (`MOB_DroneFlyer00`) | 221 (set 803) | `Sing_Target` (2004: `Beam_Source`) | `EnergyShock` (NVP) | `MOB_CA_DroneTank` exports 52 / 54 / 53 / 55 (`Mul_CA-Hit*_EnergyShock`, SeqEvent 7-10, `WFX-ExploElectricSmall`); no miss entry | none named in the KD | ORIGINAL CLIENT VERIFIED (KD); STRONGLY INFERRED (link) |
| ScavDog (76) | 1433 (set 301) | `Melee_Target` | `HitMelee` | the attacker's weapon `HitMelee` entry (STRONGLY INFERRED); the dog's own `KD_MOBs` `MOB-Hit*` and AnimSet `sHit` not read | not read; superseded by [§ NY-53a D-NY9g](#d-ny9g-scavdog) | UNRESOLVED |

- Templates 1380 and 1381 (Debug Area reference copies of 1371, `entity_templates_debug_area_reference.sql:7`) and the world templates 160 and 159 all wear `WP-Jaffa.WP_Staff_Plasma_4A` (CURRENT CIMMERIA IMPLEMENTATION, `entity_templates_debug_area_reference.sql:12-13`, `entity_templates.sql:324,335`), so the staff row above holds.
- The PRU's hit KD sits in its own `Weapon` slot. On a PRU-vs-player shot, the Source is the drone, so the drone's `EnergyShock` hit entries play on the player. On a player hitting a PRU, the player's weapon KD plays on the drone (STRONGLY INFERRED, from §2 item 4).
- `KD_MOBs` `MOB-Hit`, `MOB-HitCrit`, `MOB-HitCrit2x`, `MOB-HitGlance`, `MOB-HitMiss` on creature bodies are the only hit KD a body owns (ORIGINAL CLIENT VERIFIED, [mechanical-and-other-creature-assets.md](mechanical-and-other-creature-assets.md)). Dumped (ORIGINAL CLIENT VERIFIED, `Character\KD_MOBs.upk` exports 1-5, `--prop-offset 4`): `MOB-Hit`, `MOB-HitCrit`, `MOB-HitCrit2x`, `MOB-HitGlance` and `MOB-HitMiss` have `KeyName` `Hit` and `SequenceEvent` 7-11, and only a `Recoil` reference, no `cHit`/`sHit`. How a target template reaches them is UNRESOLVED (D-NY9c).

## 4. The client handlers (Q4, Q5)

### 4.1 `0x00d07d40` is not the handler

`0x00d07d40` is vfunc 3 (the RTTI accessor) of `CME::EventSignal::MemberCallback<NoSubject, SequenceManager, void (SequenceManager::*)(Event_NetIn_onEffectResults*, void*), Event_NetIn_onEffectResults>`. Its only xref is the vtable slot at `0x019ba678`; the vtable at `0x019ba66c` is `[00e53f00, 00428b60, 00c6a130, 00d07d40, 00429700, 00ccc040]`, with invoke (vfunc 5) at `0x00ccc040` (ORIGINAL CLIENT VERIFIED).

### 4.2 `SequenceManager` subscriptions

The `SequenceManager` constructor `FUN_00d05a50` subscribes, in order (ORIGINAL CLIENT VERIFIED):

| Subscribe helper | Body | Event |
|---|---|---|
| `FUN_00d08920` | `FUN_00d05790` | `onSequence` |
| `FUN_00d089b0` | `FUN_00d05370` | `onEffectResults` |
| `FUN_00d08a40` | `FUN_00d06f30` | sequence-load job completion |
| `FUN_00d08ad0`, `FUN_00d08b60`, `FUN_00d08bf0`, `FUN_00d096d0` | `LAB_00d05780`, `LAB_00d05770`, `FUN_00d024f0`, `FUN_00d055f0` | not identified |

That `FUN_00d089b0` builds the callback whose vtable is `0x019ba66c` is STRONGLY INFERRED (the bound method is the `onEffectResults` body; the vtable link was not read).

### 4.3 `onEffectResults` (`FUN_00d05370`)

- It reads `SourceID` only, gets the entity manager (`FUN_00c66ad0`), looks the id up with `FUN_00dd0de0(mgr, SourceID, 0)` and discards the result (ORIGINAL CLIENT VERIFIED).
- It never reads `ResultCode`, `EffectID` or `TargetID` and starts no Kismet (ORIGINAL CLIENT VERIFIED).
- **So `onEffectResults` does not trigger a hit reaction.** This supports README F1 and D-NY1. The line in [combat-damage-analysis.md](combat-damage-analysis.md) § result codes saying "SequenceManager fires Kismet event by ResultCode" is wrong for this handler (ORIGINAL CLIENT VERIFIED contradiction).
- `FUN_00dd0de0` is the entity lookup by id: it searches the map at `this+0x18`, with `param_2 != 0` also `this+0x24`, returns node `+0x10` or 0 (ORIGINAL CLIENT VERIFIED).

**ResultCode (B-62).** The client ships `EResultCode` as RC_None 0, RC_Hit 1, RC_Miss 2, RC_Critical 3, RC_DoubleCritical 4, RC_Glancing 5 (`Stargate Worlds-QA\Common\res\entities\defs\enumerations.xml:252-262`), and `SGWBeing.def` describes the `onEffectResults` arg `ResultCode` as "How badly you got hit (normal, glancing, immune, Crit, etc)" (ORIGINAL CLIENT VERIFIED). These equal the server's `RC_*` (`crates/entity/src/abilities/defs.rs:198-203`, CURRENT CIMMERIA IMPLEMENTATION). The 0x01e6ce00 table that maps 0..10 to ABILITY_INTERRUPT..PULSE_END belongs to the Kismet console parser `FUN_00be32d0`, not to the wire (ORIGINAL CLIENT VERIFIED). So the wire ResultCode is the `RC_*` value (STRONGLY INFERRED; the other two handlers were not decoded).

**Open: the Lua hit type.** The Lua `UIHitType` order is None 0, Normal 1, Miss 2, Glance 3, Critical 4, CriticalX2 5 ([combat-damage-analysis.md](combat-damage-analysis.md) lines 19-28, from `FUN_00acbb10`), which differs from `RC_*` from 3 up. Whether the CombatQueue handler (`0x00eb1630` area, RTTI `0x01e6d600`) remaps ResultCode before `SCTMod.onUnitCombat(window, abilityId, hitType, statList)` (`Working\SGWGame\Content\UI\Core\SCT\SCT.lua:83`) is UNRESOLVED. If it passes ResultCode through, an `RC_CRITICAL` would show as a glance in the floating text. **Whether the client looks `EffectID` up** is UNRESOLVED for the same reason; `SequenceManager` does not.

### 4.4 `onSequence` (`FUN_00d05790`) and what a target sequence needs

`FUN_00d05790` looks `SourceID` up with `FUN_00dd0de0`. **If the Source is not a client entity, the sequence is dropped silently** (ORIGINAL CLIENT VERIFIED). Otherwise `FUN_00d13780` builds a record and queues it at `this+0x48`.

| Record offset | Field | Used by | Class |
|---|---|---|---|
| +0x00 | `KismetEventSetSeqID` | cooked-sequence lookup | ORIGINAL CLIENT VERIFIED |
| +0x04 | `ImpactTime` (float) | `FUN_00d00cf0`: delay = ImpactTime minus game time, clamped to 0, written to the instance's delay vars | ORIGINAL CLIENT VERIFIED |
| +0x08 | `PrimaryTarget` (int8) | `FUN_00d01c50` third arg (`> 0`) | ORIGINAL CLIENT VERIFIED |
| +0x0C | `SourceID` | lookup, drop rule | ORIGINAL CLIENT VERIFIED |
| +0x10 | `TargetID` | target pawn, distance cull | ORIGINAL CLIENT VERIFIED |
| +0x14 | `_time64` timestamp | — | ORIGINAL CLIENT VERIFIED |
| +0x1C | `ViewType` (int8) | drop and cull exemptions, event dispatch | ORIGINAL CLIENT VERIFIED |
| +0x20 | `InstanceId` | instance hash `FUN_00d00a50(inst, InstanceId, eventId)` (hashes InstanceId, a field at `inst+0xc`, and eventId / 1000) | ORIGINAL CLIENT VERIFIED |
| +0x24 | `NameValuePairs` | `FUN_00d02140` after the cooked NVPs | ORIGINAL CLIENT VERIFIED |

Play path (ORIGINAL CLIENT VERIFIED):

1. `FUN_00d06f30` (job done): if the Source entity is gone or has no pawn (`entity+8 == 0`), the sequence is dropped unless the event id is 5001 (death) or `ViewType` is 1 or 2. Otherwise it calls `FUN_00d06dd0`.
2. `FUN_00d06dd0`: looks the `TargetID` entity up. Unless event 5001 or `ViewType` 1/2, it **returns when the Source-to-Target distance squared exceeds a cull radius** (`mgr+0xb4` spectator, else `+0xb8` or `+0xbc`).
3. `FUN_00d067e0` creates the instance on the Source pawn. It **returns no instance** when a per-mode enable flag (`+0xb1`/`+0xb2`/`+0xb3`) is clear, or when the live-instance count (`FUN_00d01820`) has reached a per-mode cap (`+0xb4`/`+0xb8`/`+0xbc`). It caches instances by script name (`this+0x18`, `this+0x24`).
4. If the Target entity has a pawn: `FUN_00d01c50(inst, targetPawn, PrimaryTarget > 0)` writes the pawn into the instance's object variables (`inst+0x30` list). With `PrimaryTarget` set it also fills the `inst+0x3c` list and calls `FUN_00e00400` on the Source `GameBeing` with the target's id (STRONGLY INFERRED: sets the source's current target).
5. `FUN_00d00cf0` (ImpactTime), `FUN_00d00a50` (instance key), `FUN_00d02140` twice (cooked then wire NVPs), then `FUN_00d01bd0(inst, eventId, ViewType)`, which looks `eventId` up in the handler map `DAT_01ef22fc` and calls the handler's `+0x10` slot.

**Answers to Q5.**

- `TargetID` must name a client entity with a pawn, or the target template has no target object to play on (STRONGLY INFERRED: the instance is still created, with no target var).
- `PrimaryTarget` should be 1 so the target lands in the primary list (STRONGLY INFERRED). Legacy sent 1 (`deprecated/python/cell/AbilityManager.py:890-893`, EARLIEST LEGACY DATA); Cimmeria sends 1 (`crates/cell-combat/src/cell/abilities/use_ability/sequence.rs:72`, CURRENT CIMMERIA IMPLEMENTATION).
- `ImpactTime` 0 plays at once (ORIGINAL CLIENT VERIFIED clamp).
- `ViewType` 0 (Witness) is subject to the Source-pawn drop and the distance cull; 1 and 2 bypass both (ORIGINAL CLIENT VERIFIED).
- **An NPC Source with no weapon is not dropped for lacking a weapon.** The drop rule tests the Source entity and its pawn only (ORIGINAL CLIENT VERIFIED). With no `Weapon`-slot KD under the key, the template's `SeqAct_ComponentSlotData` finds nothing and draws nothing (STRONGLY INFERRED; the `Verify failed` log strings suggest the template checks for it).

## 5. Event 2008 and the order of events (Q6)

- **2008 plays the Source weapon script.** In sets 262 and 289 the 2008 row is `KIS-SA_Sing_Source` / `KIS-SA_Burst_Source` (ORIGINAL CLIENT VERIFIED, cooked pak), and the console table names 2008 `PULSE_END` (`FUN_00be32d0`, ORIGINAL CLIENT VERIFIED). With Source = attacker, it re-fires the weapon's fire effect on the attacker, not a reaction on the target (STRONGLY INFERRED).
- Legacy mapped `RC_None` to `Effect_Pulse_End` (2008) and played it with Source = invoker, Target = the effect owner, InstanceId 0, Witness view (`deprecated/python/cell/AbilityManager.py:255-262`, `472-474`, `879-893`, EARLIEST LEGACY DATA).
- **2000/2001 need not precede 2002.** None of the four sets has a 2000, 2001 or 2007 row, so nothing exists to send (ORIGINAL CLIENT VERIFIED). The client builds each `onSequence` independently; nothing in `FUN_00d05790`..`FUN_00d06dd0` checks for an earlier event of the same instance (ORIGINAL CLIENT VERIFIED for the code read; a check inside the event handler map is UNRESOLVED).
- Set 803 event 2004 (double crit) is `KIS-SA_Beam_Source` with `beamWeapon=EnergyShock`: a double crit re-draws the drone's beam instead of an impact (ORIGINAL CLIENT VERIFIED that the row is so; STRONGLY INFERRED effect). Set 289's 2008 row is the same Source-in-target-set pattern.

## Root cause: runtime defect, asset gap or both

- **Runtime defect: CONFIRMED.** Cimmeria sends no `onSequence` for events 2002-2006 on a hit. `damage_apply/mod.rs:397` calls only `hit_wire::send_hit_results` (`onEffectResults` and `onStatUpdate`), and the damage path has no `200x` literal. `onEffectResults` plays nothing (§4.3). Class: CURRENT CIMMERIA IMPLEMENTATION + ORIGINAL CLIENT VERIFIED (`FUN_00d05370`).
- **Asset bindings present:** the seed sets, cooked sets and weapon KD entries in §2-§3 exist for NID burst (set 289), NID single shot (`HM-Hit_SBR_Sing`, `KD_WP-Human` export 290), Jaffa melee (set 301, `JF-Hit_MELSM_Sing`) and PRU (set 803). Class: ORIGINAL CLIENT VERIFIED.
- **Asset bindings not shown:** ScavDog (D-NY9g) and whether the target templates reach the `KD_MOBs` `MOB-Hit*` entries (D-NY9c). Class: UNRESOLVED.
- **Verdict:** both, with the runtime defect proven and sufficient to explain every reported missing reaction; the asset side is not proven complete. NY-11 fixes the runtime side first; NY-23 UAT decides the rest (D-NY11). NY-11 has since fixed the runtime side (§ NY-53a Summary).

## Hit pipeline registry

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Reaction trigger | `onSequence` only; `onEffectResults` plays nothing | ORIGINAL CLIENT VERIFIED | `FUN_00d05370` | NY-03 |
| Current server hit sequence | none sent (onEffectResults only) | CURRENT CIMMERIA IMPLEMENTATION | `damage_apply/mod.rs:397`; `hit_wire.rs` | NY-03 |
| Wire ResultCode | `RC_*` (0 None .. 5 Glancing) | STRONGLY INFERRED | `enumerations.xml:252-262`; `SGWBeing.def` | NY-03 |
| ResultCode → event | 1→2002, 3→2003, 4→2004, 5→2005, 2→2006 | EARLIEST LEGACY DATA | `AbilityManager.py:255-262` | NY-03 |
| RC_NONE → event | none for a target reaction (legacy 2008 = Source re-fire) | STRONGLY INFERRED | cooked `_262`, `_289` | NY-03 |
| Source | attacker; must be a client entity with a pawn (ViewType 0) | ORIGINAL CLIENT VERIFIED | `FUN_00d05790`, `FUN_00d06f30` | NY-03 |
| Target | struck entity id; pawn attached if present | ORIGINAL CLIENT VERIFIED | `FUN_00d06dd0`, `FUN_00d01c50` | NY-03 |
| PrimaryTarget | 1 | STRONGLY INFERRED | `FUN_00d01c50`; legacy `:890` | NY-03 |
| ImpactTime | 0 (immediate) | ORIGINAL CLIENT VERIFIED | `FUN_00d00cf0` | NY-03 |
| ViewType | 0 Witness (culled by distance) | ORIGINAL CLIENT VERIFIED | `FUN_00d06dd0` | NY-03 |
| InstanceId | 0 accepted; part of the instance key | ORIGINAL CLIENT VERIFIED | `FUN_00d00a50` | NY-03 |
| Hit KD | Source `Weapon` slot, key `Hit` / `HitBurst` / `HitMelee` / NVP `hitDamage` | STRONGLY INFERRED | `KIS-abilities_human` SeqVars 4125, 3911, 4078 | NY-03 |
| EffectID lookup | not in SequenceManager; CombatQueue UNRESOLVED | UNRESOLVED | `FUN_00d05370` | NY-03 |

## NY-11 conformance

C7 is **confirmed** for the target reaction:

1. 2002-2006 for RC_HIT, RC_CRITICAL, RC_DOUBLE_CRITICAL, RC_GLANCING, RC_MISS matches the legacy map and the cooked sets.
2. Sending `onSequence` on the target entity with Source = attacker, TargetID = target, PrimaryTarget 1, ImpactTime 0, no NVPs, ViewType 0, InstanceId 0 (`ability_sequence_args`, `sequence.rs:62-78`) passes every client gate read here, provided the attacker is in the witness's entity table with a pawn and within the cull radius.
3. RC_NONE → nothing is right for the reaction; 2008 is not a reaction.
4. No 2000/2001 is needed before 2002.

Changes for NY-21 / NY-23:

- **NY-21:** if source-side parity matters, send 2008 for RC_NONE like the legacy did; it is a Source weapon re-fire (sets 262, 289), not a target effect. Sets without a 2008 row (301, 803) send nothing.
- **NY-21:** set 803 event 2004 is a Source beam; dedup on `sequence_id` already handles it; do not special-case it as a target reaction.
- **NY-23 (UAT):** expect no reaction when the attacker is outside the witness's cull radius or has no pawn on that client; that is client behaviour, not a server bug. A weaponless or KD-less attacker draws nothing even with a correct send.
- **F1c (EffectID stub):** no change can be justified from this packet; the CombatQueue path is UNRESOLVED (D-NY9 below).

## Asset gaps

| Gap | What would resolve it | Class |
|---|---|---|
| D-NY9a: which `SeqEvent_EffectPulse` `EventType` (0-4) each event id 2002-2006 fires | decode the handler map `DAT_01ef22fc` behind `FUN_00d01bd0` | Answered in [§ NY-53a D-NY9a](#d-ny9a-event-id-to-eventtype) (dispatch ORIGINAL CLIENT VERIFIED; compare STRONGLY INFERRED) |
| D-NY9b: CombatQueue `onEffectResults` (`0x00eb1630` area): ResultCode → Lua `hitType` remap, EffectID lookup | headless decompile of `0x00eb1630`, `0x00eb1230`, `0x00eb0a70`, `0x00eb11a0`; the run this packet queued failed on the Ghidra project lock | Ingress answered in [§ NY-53a D-NY9b](#d-ny9b-combatqueue-oneffectresults); Lua remap still UNRESOLVED |
| D-NY9c: whether any target template reaches the `KD_MOBs` `MOB-Hit*` entries (KeyNames dumped, §3); `Burst_Target`'s `Abilities` literal is the candidate | decode the `VariableLinks` of `Burst_Target` (D-NY9f) | Answered in [§ NY-53a D-NY9c/f](#d-ny9c-and-d-ny9f-target-template-wiring) (wiring ORIGINAL CLIENT VERIFIED; whether Recoil plays by itself UNRESOLVED) |
| D-NY9g: ScavDog (76) AnimSet `sHit` and whether its `KD_MOBs` `MOB-Hit*` entries are reached | inspect-export --props on the ScavDog body package and `Character\KD_MOBs.upk` | Answered in [§ NY-53a D-NY9g](#d-ny9g-scavdog) (ScavDog assets and dead KD links ORIGINAL CLIENT VERIFIED; the resulting flinch rule STRONGLY INFERRED) |
| D-NY9f: the variable-link wiring of `SeqAct_ComponentSlotData` 797-803 / 754-760 / 778-783 to the SeqVars in §2 | decode `VariableLinks` arrays (`extract_kismet` prints counts only) | Answered in [§ NY-53a D-NY9c/f](#d-ny9c-and-d-ny9f-target-template-wiring) (ORIGINAL CLIENT VERIFIED) |

## NY-53a

> Packet NY-53a, campaign npc-combat-v1-2 (V1.2). Research only; no code changed. It answers D-NY9a, b, c, f and g. It builds the reaction matrix for both directions and explains why Jaffa reactions come and go.
> **Export numbering.** Every export number in this section is **1-based**, which is how `upk_parser` and `kisdump`-style dumps count. NY-03 above counts from 0, so its numbers are one lower: NY-03 `HM-Hit_SBR_burstASR` 289 is 290 here, and in [npc-ranged-weapon-fx-kismet.md](npc-ranged-weapon-fx-kismet.md). The same applies to AnimSequence exports: NY-03's `Flyer_Animset` `sHit` 31 is 32 here.

### Summary

- **The server sends the right thing for a player hitting an NPC.** Whether the NPC flinches then depends on the player's weapon KD and on the NPC body's AnimSet and AnimTree. Several bodies cannot flinch at all.
- **An NPC hitting the player gets no flinch on the player's own screen** from the attacker's weapon KD for burst weapons (ORIGINAL CLIENT VERIFIED) and for single-shot weapons (ORIGINAL CLIENT VERIFIED wiring; what 1411 and 1412 play is UNRESOLVED). The `Burst_Target` target-body lookup (758) has no local-player compare; whether the player's own `Abilities` slot adds a flinch is UNRESOLVED. The client's `Burst_Target` skips the animation when the target is the local player (ORIGINAL CLIENT VERIFIED, `SeqCond_CompareObject` 2338). `Sing_Target` skips the same way (ORIGINAL CLIENT VERIFIED wiring: `SeqCond_CompareObject` 2368, `A != B` -> 1411, 1412). Only melee (`Melee_Target`) plays on the local player.
- **The Jaffa reaction is probably intermittent by design (STRONGLY INFERRED; no live run, which weapon and which stance Lomiada used is unknown).** A glance or miss from the Jaffa staff KD names no animation, and the Jaffa body's staff-stance AnimSets have no `sHitS`/`cHitS` for burst hits. The two remaining candidates, the instance cap and the attack animation overriding the flinch, are unproven.
- **The evidence does not support a shared server-only flinch fix.** The proposed NY-53h is a server telemetry field plus corrected UAT expectations, not a wire change. See [§ NY-53h proposal](#ny-53h-proposal).

### SequenceManager options (caps, cull, enable)

The constructor `FUN_00d05a50` binds these `SystemOptions.xml` options into the manager (ORIGINAL CLIENT VERIFIED):

| Manager offset | Option | Default |
|---|---|---|
| `+100` (0x64) | `kismetEnabled` | true |
| `+0x54` | `kismetCleanupAge` | 10 |
| `+0x58` | `kismetSequencesToClean` | — |
| `+0x5c` | `kismetMaxSequences` | 50 |
| `+0x60` | `kismetMaxAvailableSequences` | 50 |
| `+0x68` | `kismetCullDistance` | 7000 (UE units) |
| `+0x6c` | `kismetSequenceTimeout` | 10 |

- The per-mode triplets that §4.4 reads (`+0xb1`/`+0xb2`/`+0xb3` enable, `+0xb4`/`+0xb8`/`+0xbc` cap and cull radius) are filled from these options, one copy per mode. STRONGLY INFERRED; the copy itself was not traced.
- So `FUN_00d067e0` creates no instance when `kismetEnabled` is false or 50 instances are live. `FUN_00d06dd0` drops the sequence when the Source-to-Target distance squared exceeds 7000² (70 m), except for event 5001 or `ViewType` 1/2 (STRONGLY INFERRED from the defaults plus the §4.4 reads).

### D-NY9a: event id to EventType

- `FUN_00d02de0` fills the handler map `DAT_01ef22fc` (event id → handler). It maps **every one of 2002-2008 to the same handler `FUN_00d10500`**. Other events have their own handlers: 1000 `FUN_00d0f930`, 2000 `FUN_00d10260`, 5001 `FUN_00d107a0` (ORIGINAL CLIENT VERIFIED).
- `FUN_00d10500` gets the `SeqEvent_EffectPulse` class (`DAT_01ee3358`, registered by `FUN_006b1410` as "SeqEvent_EffectPulse", package Engine, size 0x178; StaticClass `FUN_006bde70`). It collects every object of that class in the instance with `FUN_006c72a0(inst+4, class, &list, 1)` (ORIGINAL CLIENT VERIFIED). For each object it does the following (ORIGINAL CLIENT VERIFIED):
  1. It skips the node unless bit `+0xdc & 1` is set. That bit is STRONGLY INFERRED to be `bEnabled`.
  2. It writes the raw event id into the node's `+0x5c`.
  3. It zeroes `+0xd4`.
  4. It calls vtable `+0x170` with output index `DAT_01ef2308[ViewType]`.
- The `DAT_01ef2308` table maps ViewType 0→0, 1→1, 2→2, 3→0, 4→1. Every handler from `FUN_00d0f930` to `FUN_00d11f40` uses it (ORIGINAL CLIENT VERIFIED).
- **The handler does not choose the node; every `EffectPulse` node in the instance gets the raw event id.** The node's `+0x170` override must compare the event id with its `EventType`. The natural reading is EventType = event id − 2002: 2002 NORMAL (0), 2003 CRIT (1), 2004 DOUBLE CRIT (2), 2005 GLANCE (3), 2006 MISS (4). That matches the legacy RC map (§1) and the template ObjComments (STRONGLY INFERRED). The address of the `+0x170` override is UNRESOLVED.
- The template nodes carry these comments (ORIGINAL CLIENT VERIFIED, `KIS-abilities_human`):

  | Template | EffectPulse exports | ObjComment and EventType |
  |---|---|---|
  | `Burst_Target` | 2476-2480 | NORMAL (0), CRIT (1), GLANCE (3), DOUBLE CRIT (2), MISS (4) |
  | `Melee_Target` | 2497-2501 | same order and values |
  | `Sing_Target` | 2504-2508 | same order and values |

- None of the nodes sets `MaxTriggerCount`, so the UE3 default of 1 applies. The handler zeroes `+0xd4` on every dispatch. `+0xd4` is STRONGLY INFERRED to be `TriggerCount` or `ActivationTime`, so the one-shot limit is probably reset for each hit rather than starving repeat hits.
- **Instance key.** `FUN_00d00a50` hashes `InstanceId`, `inst+0xc` and event id / 1000 with `FUN_015a53a0` into `inst+0x24` (ORIGINAL CLIENT VERIFIED). With `InstanceId` 0, every 200x hit from one Source on one script produces the same key. Whether that makes a new hit reuse or collide with a still-running instance is UNRESOLVED; Legacy also sent 0 (§4.4).

### D-NY9b: CombatQueue onEffectResults

- The constructor `FUN_00eb2160` subscribes `FUN_00eb1630` (`onEffectResults`), `LAB_00eb1590` and `FUN_00eb15a0`. It also binds the option **`playerOnlySCT`** (category `internal`) at `+0xc` (ORIGINAL CLIENT VERIFIED).
- `FUN_00eb1630` does the following:
  - With `playerOnlySCT` set, it drops a result unless Source or Target is the local player or the player's pet. The gate is ORIGINAL CLIENT VERIFIED; which entities count is STRONGLY INFERRED.
  - It requires `AbilityID > 0` (ORIGINAL CLIENT VERIFIED).
  - It queues a plain copy of the result (`FUN_00eb0ef0`). **There is no ResultCode remap at ingress, and `EffectID` is not looked up** (ORIGINAL CLIENT VERIFIED).
- The queue drains through the ability cache: `FUN_00eb11a0` → `FUN_00eb1230` → `FUN_00eb0a70`. That posts **`Event_UI_UnitCombat`**, whose EmitInfo constructor `FUN_00eb0470` carries three fields and a byte at `+0x14` (ORIGINAL CLIENT VERIFIED).
- The ResultCode to `UIHitType` mapping happens downstream of `Event_UI_UnitCombat`, if anywhere. The values are `UIHitType` None 0, Normal 1, Miss 2, Glance 3, Critical 4, CriticalX2 5 against RC None 0, Hit 1, Miss 2, Crit 3, DoubleCrit 4, Glancing 5. The Lua consumer side is UNRESOLVED: `FUN_00acbb10` timed out in headless decompile, and its only xref is `FUN_0093b900`.
- **None of this affects the flinch.** CombatQueue feeds floating combat text only; the flinch comes only from `onSequence` (§4.3).

### D-NY9c and D-NY9f: target template wiring

Decoded from the `VariableLinks` of the three target templates (ORIGINAL CLIENT VERIFIED, `KIS-abilities_human`; 1-based exports):

- **`ComponentSlotData` input index selects the hit kind.** The EffectPulse outputs feed input links 6-10 (NORMAL .6, CRIT .7, DOUBLE CRIT .8, GLANCE .9, MISS .10) of each KD lookup. Those match `SequenceEvent` 7-11 of the KD entries (§2 item 5). So the same key returns the hit, crit, crit2x, glance or miss entry depending on the event (STRONGLY INFERRED from the index pattern).
- **`Burst_Target`** has two hit lookups:
  - **Target-body lookup.** 758 reads the **Target** pawn's `Abilities` slot, key `Hit`, and feeds `PlayOneShot` 1384 (`bSearchAnimTree`). It is fed by NORMAL, CRIT and DOUBLE CRIT only: there is no GLANCE or MISS link to 758.
  - **Source-weapon lookup.** 759 reads the **Source** `Weapon` slot, key `HitBurst`, and is fed by all five events. It runs through 1794 into `SeqCond_CompareObject` 2338: target `!=` local player. Only then does it reach delay 839 and `PlayOneShot` 1385 (`cPlayback`) and 1383 (no node, `bSearchAnimTree`), each with a KD name variable.
  - **So a burst hit never plays a source-KD flinch on the local player's own screen.**
  - 755's `SlotName` variable is wired to the `0.4` (`burstLength`) string 3925, an authoring slip that makes that ammo-type lookup read a slot named `0.4`.
- **`Melee_Target`.** 779 reads the Source `Weapon` slot, key `HitMelee`, fed by all five events. It leads to 782 (Source `Weapon`, key `Melee1`/`meleeKeyName`), then delay 884, then `PlayOneShot` 1398 (`cPlayback`) and 1399. **There is no local-player compare on this path and no target-body lookup.**
- **`Sing_Target`.** 802 reads the Source `Weapon` slot, key `Hit`/`hitDamage`. It leads to `GetAmmoType`, delay 904 and `SeqCond_CompareObject` 2368 (the local-player compare), then, only if target `!=` local player, to 1411 and 1412. This is the same local-player skip as `Burst_Target` (ORIGINAL CLIENT VERIFIED wiring, NM-C06a: 2368 A ← target 3658, B ← `SeqVar_Player` 3778, `A != B` → 1411, 1412; [player-hit-slot.md](../../analysis/npc-combat-master/re/player-hit-slot.md)). Whether 1411 and 1412 play an animation or a sound stays UNRESOLVED (see Open questions).
- **D-NY9c answer.** Only `Burst_Target` reaches `KD_MOBs`, through 758 (Target `Abilities`, key `Hit`). The `KD_MOBs` `MOB-Hit*` entries carry only a `Recoil` reference and no `ComponentNameVar` (§3), so 1384 gets no animation name. Whether the `Recoil` reference plays a procedural recoil by itself is UNRESOLVED. `Sing_Target` and `Melee_Target` never read the target body.

### D-NY9g: ScavDog

- `MOB_ScavDog` has its own exports 29-31: `Mul_MOB_ScavDog_Hit`, `HitCrit` and `HitCrit2x`, with key `Hit` and `ComponentNameVar` `Hit`. Its KismetData does not link them; it links the `KD_MOBs` imports instead (ORIGINAL CLIENT VERIFIED). The dog's own hit entries are dead data.
- `ScavDog_Anim` has `sHit` at export 19 and no `Hit`, `sHitC` or `sHitS`. Its AnimTree has one `SGWAnim_SequenceListPlayer`, `Playback`, and no `cPlayback` (ORIGINAL CLIENT VERIFIED).
- **So the dog flinches only from a player melee hit (a single-shot flinch is not shown; NM-C06a).** The single-shot and melee paths run `PlayOneShot` with `sHit` and no node name. Only the melee op 1399 sets `bSearchAnimTree`; the single-shot op 1412 (`Sing_Target`) has no `bSearchAnimTree` tag, so it is False (ORIGINAL CLIENT VERIFIED export tags, NM-C06a; [oneshot-route.md](../../analysis/npc-combat-master/re/oneshot-route.md) § 2 notes), and a single-shot flinch on the dog is not shown to play (UNRESOLVED). The `cPlayback`-node variants (1385, 1398) find no node on the dog. A burst hit (`sHitS`) and a crit (`sHitC`) find no sequence. STRONGLY INFERRED: the PlayOneShot search behaviour is not decompiled. NR-41b H1 ([pru-scavdog-attack-anims.md](pru-scavdog-attack-anims.md)) says a one-shot op on the ScavDog tree may need `MaskChooser` and `MaskStyleChooser`, which that tree lacks; if H1 holds, this predicted flinch fails too (UNRESOLVED, NR-41b U1).
- **UAT rows 1b and 1c.** Lomiada saw no flinch on the PRU or the ScavDog. The matrix predicts one for a melee hit only; a single-shot flinch is not shown (op 1412 has no `bSearchAnimTree` tag, see D-NY9g) and a burst or crit hit gives none. The weapon used is not recorded, so a single-shot or burst weapon would fit; a melee weapon would contradict the matrix and point at the `bSearchAnimTree` reading (STRONGLY INFERRED, not decompiled).

### Reaction matrix

**Body facts** (ORIGINAL CLIENT VERIFIED, `SequenceName` of the hit `AnimSequence` exports and the `SGWAnim_SequenceListPlayer` node names, `CookedPC\Packages\Character`):

| Body | Package | Hit sequences (export) | Player node |
|---|---|---|---|
| Human male | `HM_Animation` | `sHit`, `cHit`, `sHitS`, `cHitS` in most stance sets. `sHitC`/`cHitC` in OneHanded, Relaxed, StaffMelee, StaffRanged, TwoHanded. **StaffMelee and StaffRanged have no `sHitS`/`cHitS`**; a separate StaffShared set has them. | AnimTree not in this package |
| Jaffa male | `JM_Animation` | `sHit`, `cHit`, `sHitC`, `cHitC` in every stance. `sHitS`/`cHitS` in Hand2Hand, Knife, OneHanded, Relaxed, TwoHanded. **StaffMelee and StaffRanged have no `sHitS`/`cHitS`, and there is no StaffShared set.** | AnimTree not in this package |
| PRU drone | `MOB_CA_DroneTank` | `Flyer_Animset` `sHit` (32); `Tank_Animset` `sHitC` (39) | `Playback` |
| ScavDog | `MOB_ScavDog` | `sHit` (19) | `Playback` |
| Straegis Titan | `MOB_StraegisTitan` | `sHit` (19) | **none** (only plain `AnimNodeSequence`) |
| Straegis Beacon | `MOB_StraegisBeacon` | `Beacon_Anim` `Hit` (12); no `sHit` in this package | `Playback` |
| Carnosaur | `MOB_Carnosaur` | `sHit` (26 relaxed, 34 combat) | `Playback` |
| Rhinolion | `MOB_Rhinolion` | none | `Playback` |
| Lenny | `MOB_Lenny` | `sHit` (41; test set 69) | `Playback` |
| Twilla tree | `MOB_TwillaTree` | `sHit` (27 bottom, 36 top) | `Playback`, `TopPlayback` |
| AMBRat (74) | `MOB_AMBRat_00` | UNRESOLVED (not examined) | UNRESOLVED (not examined) |
| Straegis Fighter (78) | body package not named here | UNRESOLVED (not examined) | UNRESOLVED (not examined) |
| Ancient Drone (81) | body package not named here | UNRESOLVED (not examined) | UNRESOLVED (not examined) |

- [mechanical-and-other-creature-assets.md](mechanical-and-other-creature-assets.md) names a Beacon "Generic" AnimSet with `sHit`/`sHitC`. That set is not in `MOB_StraegisBeacon.upk`, so which AnimSets the Beacon mesh actually loads is UNRESOLVED. NR-41c ([straegis-fighter-beacon-hostile.md](straegis-fighter-beacon-hostile.md) § 1) decodes the Beacon BodySet: its only stance row names `Beacon_Anim`, and the `Generic` set is the Fighter's. So the Beacon has no `sHit` on its one stance (ORIGINAL CLIENT VERIFIED).
- Which stance AnimSets a Jaffa mesh has loaded at once is UNRESOLVED. If its Relaxed set is loaded alongside the staff set, a name search across all sets would still find `sHitS`.
- Z14 creatures 74 (AMBRat), 78 (Straegis Fighter) and 81 (Ancient Drone) are not examined here, so their rows are UNRESOLVED rather than skipped. Settle them by dumping `SequenceName` of the hit `AnimSequence` exports and the `SGWAnim_SequenceListPlayer` node names of `MOB_AMBRat_00`, the Fighter body and the Ancient Drone body in `CookedPC\Packages\Character`.

**Server sets per attack** (CURRENT CIMMERIA IMPLEMENTATION, `db/resources`):

- 289 is `Burst_Target`, 262 is `Sing_Target` and 301 is `Melee_Target`. Set 300 holds only Source rows (346, 2959).
- Cimmeria sends the target sequence from the effect's own `event_set_id` (`hit_sequence.rs` `plan_effect_sequences`). An effect with no set sends nothing.

| Ability (owner) | Effect | Event set |
|---|---|---|
| 983 Carnosaur bite | 1092 | NULL |
| 1433 melee (Jaffa, ScavDog, Rhinolion, Lenny, Twilla) | 1717 | 301 |
| 1216 Twilla | 1381 | 289 |
| 3500-3503 Titan | 9170-9174 | NULL |
| 3510 Beacon | 9180 | NULL |

- The NR-27 sets 1610-1614 and ScavDog set 1600 hold Source rows only (event 1001 `KIS-SA_Effect_Source`). They play the attacker's swing, not a reaction.

**Player hits NPC.** The Source is the player, so the KD is the player's weapon and the animation plays on the NPC.

| Target | Burst (289) `HitBurst` → `cHitS`/`sHitS` | Single shot (262) `Hit` → `cHit`/`sHit` | Melee (301) `HitMelee` → `cHit`/`sHit` | Crit name `sHitC` | Class |
|---|---|---|---|---|---|
| NID (human) | `sHitS` present except staff stances | yes | yes | yes in most stances | STRONGLY INFERRED (link); bodies ORIGINAL CLIENT VERIFIED |
| PRU | no `sHitS` | `sHit` yes | `sHit` yes | no on the Flyer | STRONGLY INFERRED |
| ScavDog | no | yes (`Playback` search) | yes | no | STRONGLY INFERRED |
| Jaffa Guard / Lieutenant (JM body, staff) | **no `sHitS` in the staff stance sets** | yes | yes | yes | STRONGLY INFERRED |
| Titan | `sHit` exists but no player node: nothing plays | same | same | no | STRONGLY INFERRED |
| Beacon | no | no `sHit` in its package | no | no (stance 0 names `Beacon_Anim` only, NR-41c) | UNRESOLVED |
| Carnosaur, Lenny, Twilla | no | yes | yes | no | STRONGLY INFERRED |
| Rhinolion | no | no | no | no | STRONGLY INFERRED |
| AMBRat (74) | UNRESOLVED (not examined) | UNRESOLVED (not examined) | UNRESOLVED (not examined) | UNRESOLVED (not examined) | UNRESOLVED |
| Straegis Fighter (78) | UNRESOLVED (not examined) | UNRESOLVED (not examined) | UNRESOLVED (not examined) | UNRESOLVED (not examined) | UNRESOLVED |
| Ancient Drone (81) | UNRESOLVED (not examined) | UNRESOLVED (not examined) | UNRESOLVED (not examined) | UNRESOLVED (not examined) | UNRESOLVED |

- The Lieutenant (1381) shares 1371's body (`entity_templates_debug_area_reference.sql:10`), so its row is the Jaffa row.
- A glance or miss plays whatever the player weapon's glance or miss entry names. For `KD_WP-Human` glance entries that is UNRESOLVED; the miss entry 562 is listed there with no animation name ([npc-ranged-weapon-fx-kismet.md](npc-ranged-weapon-fx-kismet.md):267).

**NPC hits player.** The Source is the NPC, so the KD is the NPC's weapon and the animation plays on the player.

| Attacker | Set sent | Key | Animation on the player's own screen | Witnesses' screens | Class |
|---|---|---|---|---|---|
| NID burst (559) | 289 | `HitBurst` → `cHitS`/`sHitS` | none from the weapon KD (2338 local-player skip); 758 on the player's `Abilities` slot UNRESOLVED | `sHitS` on the player | ORIGINAL CLIENT VERIFIED (skip); STRONGLY INFERRED (rest) |
| NID single shot (584) | 262 | `Hit` → `cHit`/`sHit` | none (local-player skip) | `sHit` | ORIGINAL CLIENT VERIFIED (`Sing_Target` skip wiring, 2368); what 1411/1412 play UNRESOLVED |
| PRU (221) | 803 | `EnergyShock` | none: the KD names no animation | none | ORIGINAL CLIENT VERIFIED (`Sing_Target` skip wiring, 2368); STRONGLY INFERRED (KD names no animation) |
| ScavDog (1433) | 301 | `HitMelee` on the dog's `Weapon` slot | none: the dog has no `Weapon`-slot KD | none | STRONGLY INFERRED |
| Jaffa melee (1433 / 710) | 301 | `HitMelee` → `JF-Hit_MELSM_Sing` (53) `cHit`/`sHit` | `sHit` (no local-player skip on melee) | `sHit` | STRONGLY INFERRED |
| Jaffa staff shot | 262 | `Hit` → `JF-Hit_Staff_Plasma_4A` (77) `cHit`/`sHit` | none (local-player skip) | `sHit` | STRONGLY INFERRED |
| Titan (3500-3503) | none (NULL set) | — | none | none | CURRENT CIMMERIA IMPLEMENTATION |
| Beacon (3510) | none (NULL set) | — | none | none | CURRENT CIMMERIA IMPLEMENTATION |
| Carnosaur bite (983) | none (NULL set) | — | none | none | CURRENT CIMMERIA IMPLEMENTATION |
| Rhinolion, Lenny, Twilla melee (1433) | 301 | `HitMelee` on a weaponless creature | none | none | STRONGLY INFERRED |
| Twilla 1216 | 289 | `HitBurst` | none (local skip; no weapon KD) | 758 reads the player body's `Abilities` slot: UNRESOLVED | STRONGLY INFERRED |
| AMBRat (74) | not traced | not traced | UNRESOLVED (not examined) | UNRESOLVED (not examined) | UNRESOLVED |
| Straegis Fighter (78) | 385 (NR-31) | not traced | UNRESOLVED (not examined) | UNRESOLVED (not examined) | UNRESOLVED |
| Ancient Drone (81) | not traced | not traced | UNRESOLVED (not examined) | UNRESOLVED (not examined) | UNRESOLVED |

- A creature's own hit KD (`KD_MOBs` `MOB-Hit*`) is reached only by 758 in `Burst_Target`, and only when the creature is the **target** (D-NY9c). A creature attack supplies a flinch name to the player only if the creature has a `Weapon`-slot KD (the Jaffa does, rows 348-349; the ScavDog, Rhinolion, Lenny and Twilla do not, STRONGLY INFERRED), because the three templates read the Source `Weapon` slot.

### Why Jaffa reactions are intermittent

Ranked by evidence:

1. **Glance and miss carry no flinch (ORIGINAL CLIENT VERIFIED for the Jaffa KD).**
   - `JF-HitGlance_MELSM_Sing` (287) and `JF-Miss_MELSM_Sing` (365) name no animation, nor do `JF-HitGlance_Staff_Plasma_4A` (311) and `JF-Miss_Staff_Plasma_4A` (389) ([npc-ranged-weapon-fx-kismet.md](npc-ranged-weapon-fx-kismet.md):229-237).
   - So for a Jaffa hitting a player, every glance and miss shows no flinch. Every RC_HIT and crit shows one, and only on melee for the struck player's own screen.
   - The rate of "no reaction" therefore tracks the Jaffa's glance-plus-miss rate. Which of items 1-3 matches the UAT depends on the weapon and the Jaffa's stance in the UAT, which the reconcile note does not record; NY-53h's lab A/B must log both.
2. **Burst hits on a staff-stance Jaffa find no `sHitS` (ORIGINAL CLIENT VERIFIED for the AnimSets; STRONGLY INFERRED for the effect).**
   - The JM StaffMelee and StaffRanged sets have no `sHitS`/`cHitS`, and JM has no StaffShared set. So a player's burst weapon can fail to make a Jaffa flinch, while a single shot (`sHit`) works.
   - If the stance changes between relaxed and combat, the same weapon would flinch the Jaffa sometimes. That depends on which sets are loaded, which is UNRESOLVED.
3. **The local-player skip (ORIGINAL CLIENT VERIFIED for Burst_Target and Sing_Target, and for the absence of a skip on Melee_Target).** A Jaffa staff *shot* never flinches the player on their own screen, but a Jaffa *melee* hit does. A Jaffa that mixes 262 and 301 attacks looks intermittent.
4. **Set coverage is not the cause (CURRENT CIMMERIA IMPLEMENTATION plus cooked pak).** Sets 262 (263, 309-312) and 301 (348-352) have a row for every event 2002-2006, so every result code sends a sequence.
5. **The cull is not the cause at reference range.** 70 m is beyond the Debug Area reference spacing (`spawnlist_debug_area_reference.sql`). STRONGLY INFERRED; the per-mode radius copy is not traced.
6. **The instance cap of 50 is a hypothesis (UNRESOLVED).** It can only bite under heavy multi-NPC fire: instances live up to the 10 s timeout, and each hit and swing creates one on the Source pawn.
7. **The attack animation overriding the flinch is a hypothesis (UNRESOLVED).** Creature flinches and attacks share the single `Playback` player node. For JM/HM the `cPlayback` tree is not in the animation package, so whether a swing one-shot cuts off `sHit` is not shown.
8. **The instance-key reuse with `InstanceId` 0 is a hypothesis (UNRESOLVED)**; see D-NY9a.

### NY-53h proposal

**There is no shared server-only change that makes a missing flinch appear**, for these reasons:

- Every gap in the matrix is client-side. The causes are the local-player skips, glance and miss KD entries with no name, AnimSets missing a name, the Titan body having no player node found (NX-32d may revise this), and creature attacks that read a `Weapon` slot the creature does not have.
- A wire change cannot add an animation name or a node, and per-creature substitutions are out of scope.
- Changing `InstanceId`, `ViewType` or `PrimaryTarget` away from the legacy values has no evidence behind it.

NY-53h should instead be cut as:

1. **Server telemetry (server-only).** The per-send row (`abilities.sequence`, `event = "effect_hit"`) already carries `result_code`, `event_id` and `sequence_id` at debug. `OTEL_FILTER` exports `abilities.*` from debug (`crates/server/src/logging/filters.rs`), so SigNoz sees it and no row changes level. What is missing is a row for a hit that sends nothing. When `target_hit_event` returns `None` (`hit_sequence.rs:146-148`), the function returns without a row. When the plan is empty, because no effect has an event set (`hit_sequence.rs:58-64`) or every set lacks the event's row, no per-hit row says so. NY-53h adds two `debug!` rows in `send_target_hit_sequences`, both with `event = "effect_hit"`: `outcome = "no_event_for_result_code"`, and `outcome = "no_hit_sequence"` (once per hit, with `effect_count` and `effects_with_set`). The per-effect `no_sequence_for_event` row (`hit_sequence.rs:65-76`) stays as it is. The outcome name `no_event_set` is not reused, because `abilities.sequence` already uses it for the NPC Ability_End WARN (`use_ability/sequence.rs`). Both new rows keep the `// nt:id-only` markers on numeric ids, as the existing rows do. Then a UAT reviewer can tell "no flinch because glance" from "no flinch because nothing was sent" using SigNoz alone.
2. **UAT expectations.** Regrade the Lomiada rows against the matrix in lab L3-H, which records the weapon kind and the Jaffa stance per hit:
   - Burst hits by NPCs give no weapon-KD self-flinch (ORIGINAL CLIENT VERIFIED, 2338); the ungated 758 target-body lookup on the player's `Abilities` slot is UNRESOLVED, so a live self-flinch on a burst hit is not by itself a contradiction. Single-shot hits by NPCs are expected to give none (ORIGINAL CLIENT VERIFIED skip wiring: `Sing_Target` compare 2368; what 1411/1412 play is UNRESOLVED); a live single-shot self-flinch would falsify that and is itself a finding.
   - Glance and miss give no Jaffa flinch.
   - Burst hits on staff-stance Jaffa give none.
   - Rhinolion never flinches (no hit sequence in its package). Titan: no player node found in `MOB_StraegisTitan` (see NX-32d for the tree). Beacon: no `sHit` on its only stance (NR-41c).
3. **Optional lab A/B (needs approval).** Fire 50+ hits at a Jaffa with a single-shot weapon and log every `onSequence` with its result code. Any RC_HIT without a flinch would point at item 6, 7 or 8 above; only that would justify a code change.

The 983 Carnosaur bite, Titan and Beacon effects have no event set (NULL). Adding set 301 to them would change nothing on screen, because `Melee_Target` reads the Source `Weapon` slot and these creatures have none (STRONGLY INFERRED; the Titan part depends on NX-32d).

### Corrections to NY-03 above

- **Summary, third bullet.** `Burst_Target` also reads the Target's `Abilities` slot (758), so not every flinch name comes from the attacker's weapon. `Burst_Target` skips the source-KD animation when the target is the local player (ORIGINAL CLIENT VERIFIED, 2338); `Sing_Target` does the same (ORIGINAL CLIENT VERIFIED wiring, 2368).
- **§2 item 3.** `Abilities` is not a fallback. It is a separate target-body lookup fed by NORMAL, CRIT and DOUBLE CRIT only.
- **§3 NID row.** `sHitS` exists in the HM stance sets except StaffMelee and StaffRanged. The NY-03 export numbers are 0-based (289 = 1-based 290).
- **§3 ScavDog row.** Answered by D-NY9g above.
- **§4.3 "Open: the Lua hit type".** The ingress does no remap and no EffectID lookup (D-NY9b). The remap question moves downstream of `Event_UI_UnitCombat`.

### NY-53a registry

| Field | Value | Class | Source | Packet |
|---|---|---|---|---|
| Event 2002-2008 handler | `FUN_00d10500`, broadcasts raw event id to every `SeqEvent_EffectPulse` | ORIGINAL CLIENT VERIFIED | `FUN_00d02de0`, `FUN_00d10500` | NY-53a |
| EventType from event id | event id − 2002 | STRONGLY INFERRED | template ObjComments; `+0x170` override not located | NY-53a |
| Output index by ViewType | 0→0, 1→1, 2→2, 3→0, 4→1 | ORIGINAL CLIENT VERIFIED | `DAT_01ef2308` | NY-53a |
| Instance cap / cull | 50 live; 7000 UE units | ORIGINAL CLIENT VERIFIED (defaults); STRONGLY INFERRED (use) | `FUN_00d05a50` | NY-53a |
| CombatQueue ingress | no ResultCode remap, no EffectID lookup, `playerOnlySCT` gate, posts `Event_UI_UnitCombat` | ORIGINAL CLIENT VERIFIED | `FUN_00eb2160`, `FUN_00eb1630`, `FUN_00eb0a70` | NY-53a |
| Local-player skip | `Burst_Target` (2338); `Sing_Target` (2368; compare export named, see § NY-53a); not `Melee_Target` | ORIGINAL CLIENT VERIFIED (`Burst_Target`, `Sing_Target` wiring) | `KIS-abilities_human` 2338, 2368, 1411/1412 | NY-53a |
| Target body KD | `Burst_Target` 758 only, key `Hit`, slot `Abilities` | ORIGINAL CLIENT VERIFIED | `KIS-abilities_human` 758 | NY-53a |
| ScavDog own hit KD | exports 29-31 not linked | ORIGINAL CLIENT VERIFIED | `MOB_ScavDog` | NY-53a |
| Jaffa verdict | intermittent probably by design; no UAT weapon or stance on record | STRONGLY INFERRED | "Why Jaffa reactions are intermittent" items 1-3 | NY-53a |
| NY-53h input | server telemetry (item 1) and UAT expectations only; no wire change | STRONGLY INFERRED | "NY-53h proposal" | NY-53a |

### Adjacent finding: `upk_parser` ByteProperty

`tools/upk_parser.py` reads a `ByteProperty` enum FName whenever the package version is 445 or higher. The SGW packages here are version 486, but their byte properties carry no enum name, so tagged-property parses desync after the first byte property (`EventType`, `SequenceEvent`). The dumps behind this section set `epic_version = 444` in a scratch copy as a workaround. The tool was not edited, because that is out of scope for a docs packet; this needs its own ticket.

### Open questions

- The `SeqEvent_EffectPulse` `+0x170` override address, to settle the EventType compare.
- What `+0xd4` is (`TriggerCount` or `ActivationTime`), and whether `InstanceId` 0 makes overlapping hits share an instance.
- Which stance AnimSets a JM/HM pawn has loaded at once, and its `cPlayback` AnimTree.
- Whether `KD_MOBs` `Recoil` plays a procedural recoil without an animation name.
- The `KD_WP-Human` glance entries' animation names.
- The `Event_UI_UnitCombat` consumer and its hit-type remap (`FUN_00acbb10`, `FUN_0093b900`).
- What `Sing_Target` `PlayOneShot` 1411 and 1412 play (animation or sound, and their `ComponentNameVar`).
- Which of the Jaffa causes above (items 1-3) matches the UAT, which needs the weapon and the Jaffa's stance that Lomiada used.
- The body packages of AMBRat (74), the Straegis Fighter (78) and the Ancient Drone (81): their hit sequences and player nodes.
- What the player body's `Abilities` slot holds for key `Hit`, since `Burst_Target` 758 reads it with no local-player compare.
