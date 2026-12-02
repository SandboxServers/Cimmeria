# Titan phase-effect carrier and loop end (NM-D34-79e-1)

> **TEST ONLY / NOT TESTED LIVE.** Every reading here is static: cooked QA packages read with `tools/upk_parser.py` and a scratch tagged-property walker built on it, plus repo docs and seeds. No client was launched, patched or attached. No Ghidra, no x64dbg, no lab.
> **Packet:** NM-D34-79e-1, wave TF1. **Feeds:** NM-D34-79e-2 (re-cut at its gate) and NM-D34-79f (dossier rows).
> **Label cap:** STRONGLY INFERRED for every behavioural claim. Wiring read from the cooked package is labelled *original asset verified* (C2 class) because it is the shipped data, but what the client does with it is never above STRONGLY INFERRED.
> **Numbering:** `#` is a 1-based export number in `KIS-abilities_human.upk`, as in NY-54g. NX-05 numbers are 0-based and are marked "(0-based)" where quoted.

## 1. Sources and method

| Source | Read for |
|---|---|
| `crates/cell-combat/src/cell/service/npc_ai/titan/phase.rs` | What the server sends at the 50% switch and on reset |
| `db/resources/Events/Seed/straegis_titan_events.sql` | Event sets 1550-1554, sequences 3030-3034 and their NVPs |
| [straegis-titan-beam-heart.md](../../../reverse-engineering/findings/straegis-titan-beam-heart.md) (NY-54g) | § 3 Effect_Target inventory, § 4 sockets, OQ2, OQ6, OQ7 |
| [straegis-titan-vfx-and-tasker.md](../../../reverse-engineering/findings/straegis-titan-vfx-and-tasker.md) (NX-05) | § 2 system exports, § 4.2 Effect_Source cleanup |
| [beacon-emitter-end.md](beacon-emitter-end.md) (NM-A23) | § 3 lifespan, destroy and self-destroy; § 4 module defaults; § 5 table format |
| [titan-restoration.md](titan-restoration.md) | Rows 12, 13, 17 and § 6 |
| [client-sequence-lifecycle.md](client-sequence-lifecycle.md) (NM-A26a) | Q5: instance map replaced per Source |
| `docs/gameplay/cinematic-system.md` § effect events; [hit-reaction-pipeline.md](../../../reverse-engineering/findings/hit-reaction-pipeline.md) | Event ids: Init 2000, Removed 2001, hit 2002-2006, pulse 2007-2008 |
| `Q\Packages\KIS-abilities_human.upk` | Wiring of `KIS-SA_Effect_Target` #2611 |
| `Q\Packages\Character\Straegis-VFX.upk` | The five Titan systems (§ 3) |

`Q` = `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`, read only.

**Method.** A scratch walker (not committed) decodes each export's tagged properties, follows `OutputLinks` breadth-first from a start node, and reverse-looks-up which nodes link a given variable. Bool values are read from the raw tag bytes, because the stock parser mis-sizes `BoolProperty` (the NM-B10 defect). A `ByteProperty` is read with its enum `FName` only when a valid tag follows it; `SeqEvent_EffectPulse.EventType` has none. No client bytes are copied here: the doc quotes property names, export numbers and decoded values only.

**Searches (C15).**

| Tree | Terms | C15 status |
|---|---|---|
| `KIS-abilities_human.upk`, sequence `KIS-SA_Effect_Target` | BFS from #2526, #2469, #2495, #2496, #2422; reverse lookup of #3587, #3591, #3592, #4030, #2022 | searched for this question |
| `db/resources/Events/Seed/*.sql` | `KIS-SA_Effect_Target\|persistentEffects\|pfx1LifeSpan` | searched for this question |
| `docs/` | `EffectRemoved`, `EffectPulse`, `2001`, `InstanceId` | searched for this question |
| `Straegis-VFX.upk` | the five systems' `Emitters`, `LODLevels[0]`, `RequiredModule`, `Modules` | see § 3 |
| `SGW.exe` | not read (A23 § 3.3 answers step 4) | not searched |

**Seed check.** The grep finds 240 hits in 2 files: `sequences.sql` 211 (every `KIS-SA_Effect_Target` sequence row, for example `(1164, 2000, 'KIS-abilities_human.KIS-SA_Effect_Target')` and `(1166, 2001, ...)`), and `sequences_nvp.sql` 29, all `pfx1LifeSpan` (for example `(1171,'pfx1LifeSpan','10.0')`, `(1886,'pfx1LifeSpan','30.0')`). `persistentEffects` is set by no seed row. So the persistent graph is in wide use today, and a finite `pfx1LifeSpan` is an established seed pattern. Class: CURRENT CIMMERIA DATA, searched for this question.

## 2. The end branch (OQ6)

### 2.1 Wiring

All rows: C2 *original asset verified* (cooked `KIS-abilities_human.upk`).

| Node | Wiring |
|---|---|
| `SeqEvent_EffectRemoved` #2526 | One output, `Out` → `Log` #1200 (input 0); `PlayBIE` #1339 input 2 `End`; `PlayBIE` #1337 input 2 `End`. Primary Target var = #3587 (the carrier). Source unlinked. |
| `Log` #1200 | String #4044 "EFFECT REMOVED". `Out` → `SGWSeqAct_ApplyDSP` #4507 input 1 `Remove`; `SeqCond_CompareObject` #2357. |
| `SGWSeqAct_ApplyDSP` #4507 | Category `Client_sfx/sfx`; chain `DSPEffect` #4511 → #4510. Removes an audio filter. |
| `SeqCond_CompareObject` #2357 | A = `pfxEnd` #3594, B = null #3589. `A != B` → `SetString` #1852 (pfxEnd delay) → `Delay` #880 → `SpawnEmitter` #2021 input 0 (`pfxEnd`, bone `Origin`, attach = #3587). |
| `SpawnEmitter` #2022 (pfx1) | Inputs `Spawn Emitter`, `Enable`, `Disable`, `Toggle`. Only incoming link: `SpawnEmitter` #2023 `Finished` → input 0. Spawn Point and AttachTarget = #3587, Spawned = #3592, ParticleSystem = #3591 (`pfx1`), EmitterLifeSpan = union #4361. |
| `SpawnEmitter` #2023 (dummy) | ParticleSystem = import `blank`; `bHardAttach` raw true; `EmitterLifeSpan` 3.0; comment "Buff and DeBuff need a dummy object to draw a line to". Answers NY-54g OQ2: import -135 is `blank`. |
| `SetObject` #1708 | After #2022 → `SetParticleSysParam` #1749. Target = #3591 (the **template** variable `pfx1`), Value = null. Comment "TTP 7478 - TEMPORARY FIX FOR OBJECTS NOT GOING AWAY AFTER ABILITY HAS BEEN FIRED". |
| `SetObject` #1706, #1707 | Same comment. Null `pfx2` #3588 and `pfxEnd` #3594. |

### 2.2 Answers

**Does any node on the end branch destroy, hide or deactivate the pfx1 emitter?** **No.** The BFS from #2526 reaches #1200, #1337, #1339, #4507, #4511, #4510, #2357, #1852, #880 and #2021. None of them links #2022's `Disable` or `Toggle` input, and none takes the Spawned actor #3592 as a target. The only reverse links to #3592 are #2022 (writes it) and #1749 (reads it at spawn). C2: *original asset verified* for the wiring; STRONGLY INFERRED that the emitter keeps playing. Status: answered (static); the lab check stays owed (§ 6).

**Do the TTP 7478 `SetObject` nodes end it?** **No.** #1708 nulls the `pfx1` **template** variable #3591, not the spawned actor #3592. It stops a later run of the graph from spawning `pfx1` again (the guard `CompareObject` #2355 tests `pfx1 != null`), but it does not touch the emitter already spawned. NX-05 § 4.2's `SetObject` "#1704" (0-based) is the Effect_Source node of the same fix; it was not dumped here. C2: *original asset verified*; STRONGLY INFERRED.

**Does `persistentEffects` #4030 change that?** **No.** #4030 (`SeqVar_String`, comment "spec suite bool") is read by one node, `SetString` #1844 (target union #4355), driven by `EffectInit` #2469. Chain: #1844 → `CompareBool` #2195 true → `CompareObject` #2356 (carrier #3587 == `SeqVar_Player` #3773) → `ApplyDSP` #4507 input 0 `Apply`. It applies an audio DSP when the carrier is the local player, and #2526 removes it. It never reaches an emitter. C2: *original asset verified*; STRONGLY INFERRED.

**The EffectRemoved branch adds, it does not remove.** On removal the graph stops the two body-impact sequences (`PlayBIE` `End`), removes the DSP, and spawns the optional `pfxEnd` one-shot. It leaves pfx1 alone. The emitter ends only through its own lifespan (§ 4) or by finishing on its own (§ 3).

### 2.3 The start side, for the routes

Start events, all → `SetString` #1854 → `Delay` #877 → `CompareObject` #2355 (`pfx1 != null`) → `SetString` #1850 → `Delay` #874 → #2023 → #2022, and #1857 fills the lifespan union #4361 from `pfx1LifeSpan` #4033:

| Event | Export | Event id (docs) |
|---|---|---|
| `SeqEvent_EffectInit` | #2469 | 2000 |
| `SeqEvent_EffectPulse`, comment `HIT_NORMAL` | #2495 | 2002 |
| `SeqEvent_EffectPulse`, `EventType` 5, comment `BEGIN` | #2496 | 2007 (pulse begin) |
| `SeqEvent_ActionEnd` | #2422 | n/a |
| `SeqEvent_EffectRemoved` | #2526 | 2001 |

C2: *original asset verified* for the wiring; event ids from `cinematic-system.md` and NY-53a, STRONGLY INFERRED for the #2496 → 2007 mapping (from `EventType` 5 and the comment).

**Re-spawn on pulse is uncertain.** Each start event runs the spawn chain again, so a pulse could spawn a fresh pfx1. But #1708 nulls `pfx1` after the first spawn, so on a **reused** instance the #2355 guard would stop a second spawn. Whether the client re-applies the NVPs (and so restores `pfx1`) on each pulse, or reuses the Kismet instance with its variables, is UNRESOLVED. NM-A26a Q5 shows the instance map entry is replaced per Source but leaves layering open.

## 3. The Heart, Idle and Base systems (OQ7)

Pending: emitter tables.

## 4. Lifespan

A23 answers step 4; no Ghidra was needed.

- `FUN_006a2510` copies `SeqAct_SpawnEmitter+0x128` (`EmitterLifeSpan`) into the spawned actor's `LifeSpan` (`+0x94`), unconditionally (A23 § 3.1).
- `AActor__vfunc_104` (`0x005e39e0`) counts a non-zero `LifeSpan` down each tick and calls `DestroyActor` at or below 1e-4 (A23 § 3.3).
- For #2022 the lifespan is union #4361, filled by `SetString` #1857 from the NVP `pfx1LifeSpan` (#4033). No NVP: 0, no lifespan (A23 § 3.2).
- `DestroyActor` (`FUN_00875290`) detaches attached children; it does not destroy them (A23 § 3.4). An emitter attached to the Titan (AttachTarget #3587) therefore survives the Titan's own destroy.
- `EmitterSpawnable` has `bDestroyOnSystemFinish` true (A23 § 3.5), so a system that finishes destroys its actor. A looping system never finishes.

**Answer.** `EmitterLifeSpan > 0` destroys the spawned emitter when it elapses, looping system or not. C2: STRONGLY INFERRED (A23's static read of `SGW.exe`). Status: answered from A23.

## 5. Routes

Pending.

## 6. Verdict for NM-D34-79e-2

Pending.

## 7. For the Titan dossier

Pending.

## 8. Open items

Pending.
