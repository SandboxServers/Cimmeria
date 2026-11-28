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
- Root cause: a shared runtime defect (no target hit sequence is sent); see [§ Root cause](#root-cause-runtime-defect-asset-gap-or-both).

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
| `KIS-SA_Sing_Target` | `SeqEvent_EffectPulse` exports 2503-2507, `EventType` 0, 1, 3, 2, 4 | `hitDamage` = `Hit` (SeqVar_String 4124); `hitSocket` = `Center` (SeqVar_Name 3338); `showHitPfx` = `true` (4128); `keepOldSocket` = `false` (4129); `ammoType` = `Standard` (4140) | `Weapon` (4137-4139), `WeaponInfo` (4126), `pfxCharge` (4135), `DroneShield` (4136), `ground`, `face`, `actor`, `actorDefault`; log `+++++++ LOADED THIS KEY NAME: ` (4134) |
| `KIS-SA_Burst_Target` | exports 2475-2479, `EventType` 0, 1, 3, 2, 4 | `hitSocket` = `Center` (3257); `keepOldSocket` = `false` (3915); `burstLength` = `0.4` (3924); `ammoType` = `Standard` (3926); `coneTracer`, `sfx1` (no default) | `HitBurst` (3910), `Hit` (3919), `Weapon` (3912), `weapon` (3914), `Abilities` (3921), `DroneShield` (3922) |
| `KIS-SA_Melee_Target` | exports 2496-2500, `EventType` 0, 1, 3, 2, 4 | `meleeKeyName` = `Melee1` (4066); `hitSocket` = `Top` (3319); `keepOldSocket` = `false` (4070) | `HitMelee` (4077), `Weapon` (4067, 4082), `Attachment` (4074), `DroneShield` (4078); logs `&&&# EMS: Success! Verify passed.` / `Error! Verify failed.` |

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
| ScavDog (76) | 1433 (set 301) | `Melee_Target` | `HitMelee` | the attacker's weapon `HitMelee` entry (STRONGLY INFERRED); the dog's own `KD_MOBs` `MOB-Hit*` and AnimSet `sHit` not read | not read | UNRESOLVED |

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
- **Verdict:** both, with the runtime defect proven and sufficient to explain every reported missing reaction; the asset side is not proven complete. NY-11 fixes the runtime side first; NY-23 UAT decides the rest (D-NY11).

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
| Hit KD | Source `Weapon` slot, key `Hit` / `HitBurst` / `HitMelee` / NVP `hitDamage` | STRONGLY INFERRED | `KIS-abilities_human` SeqVars 4124, 3910, 4077 | NY-03 |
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
| D-NY9a: which `SeqEvent_EffectPulse` `EventType` (0-4) each event id 2002-2006 fires | decode the handler map `DAT_01ef22fc` behind `FUN_00d01bd0` | UNRESOLVED |
| D-NY9b: CombatQueue `onEffectResults` (`0x00eb1630` area): ResultCode → Lua `hitType` remap, EffectID lookup | headless decompile of `0x00eb1630`, `0x00eb1230`, `0x00eb0a70`, `0x00eb11a0`; the run this packet queued failed on the Ghidra project lock | UNRESOLVED |
| D-NY9c: whether any target template reaches the `KD_MOBs` `MOB-Hit*` entries (KeyNames dumped, §3); `Burst_Target`'s `Abilities` literal is the candidate | decode the `VariableLinks` of `Burst_Target` (D-NY9f) | UNRESOLVED |
| D-NY9g: ScavDog (76) AnimSet `sHit` and whether its `KD_MOBs` `MOB-Hit*` entries are reached | inspect-export --props on the ScavDog body package and `Character\KD_MOBs.upk` | UNRESOLVED |
| D-NY9f: the variable-link wiring of `SeqAct_ComponentSlotData` 797-803 / 754-760 / 778-783 to the SeqVars in §2 | decode `VariableLinks` arrays (`extract_kismet` prints counts only) | UNRESOLVED |
