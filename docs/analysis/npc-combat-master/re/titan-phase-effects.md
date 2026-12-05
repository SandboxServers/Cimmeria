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
| `SetObject` #1708 | Wired `#2022 Finished` → `SetParticleSysParam` #1749 → #1708. Target = #3591 (the **template** variable `pfx1`), Value = null. Comment "TTP 7478 - TEMPORARY FIX FOR OBJECTS NOT GOING AWAY AFTER ABILITY HAS BEEN FIRED". |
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

Read from `Q\Packages\Character\Straegis-VFX.upk`. For each system: its `Emitters` array, then each emitter's `LODLevels[0]`, its `RequiredModule` (the Required columns: Material, `EmitterDuration`, `EmitterDelay`, `EmitterLoops`, `bUseLocalSpace`) and its `ParticleModuleLocation*` modules.

- **Export numbers.** 1-based here: `Str-TitanBase` #35170, `Str-TitanHeart` #35179, `Str-TitanHeartD` #35180, `Str-TitanIdle` #35182, `Str-TitanIdleD` #35183. NX-05 § 2 lists them one lower, so its numbers are 0-based.
- **Defaults.** An untagged value takes the `Default__ParticleModuleRequired` value from A23 § 4: `EmitterLoops` 0, `bUseLocalSpace` false, `EmitterDuration` 1.0, `EmitterDelay` 0. The tables show those as "(1.0)", "0" and "no". No emitter tags `EmitterLoops`, so every "0" in the Loops columns is this default.
- **Bools** are read from the raw tag bytes (NM-B10 parser defect): "yes" is a tag whose value bytes are `01000000`.
- **Offsets** come from the tagged `Constant` (StructProperty `Vector`, 12 bytes) of each `DistributionVectorConstant` export. The export has 8 bytes before its first tag, so a walker that starts at byte 4 desyncs; start at byte 8. Units are Unreal units, in the emitter's frame.

C2 for every table: *original asset verified* (cooked package, tagged read). STRONGLY INFERRED for what the client draws only. The cylinder and sphere extents (sucked_in_Dup, lead2) are float distributions read from their lookup tables, layout STRONGLY INFERRED.

**`Str-TitanHeart` #35179** (9 emitters):

| Emitter | Material | Duration / delay (s) | Loops | Local | Location offset |
|---|---|---|---|---|---|
| smoketrail | Str-StraegisNebula02_MI | (1.0) / 0 | 0 | no | none |
| Distortion | GLB-DistortionFlame_MI | (1.0) / 0 | 0 | yes | none |
| flame00 | Str-StraegisNebula03_MI | (1.0) / 0 | 0 | yes | none |
| heart04_Dup | GLB-roundglow_MI | 0.5 / 0 | 0 | yes | none |
| heart03 | Str-StraegisHeart01_MI | 0.5 / 0 | 0 | yes | none |
| orbit_chunks (mesh) | Str-StraegisShard01_MI | 0.4 / 0.5 | 0 | yes | X -200 |
| sucked_in_Dup | GLB-grainysmoke_DaO_MI | 0.8 / 0.2 | 0 | yes | cylinder r 90, Z -250 |
| orbit_chunks_Dup (mesh) | Str-StraegisShard01_MI | 0.4 / 0.3 | 0 | yes | X -225 |
| ground_Dup (mesh) | Str-Vortex01_MI | 0.1 / 1.3 | 0 | yes | Z +10 |

**`Str-TitanHeartD` #35180** (12 emitters). Same layout as Heart, with fire materials and shorter lifetimes, plus:

| Emitter | Material | Duration / delay (s) | Loops | Local | Location offset |
|---|---|---|---|---|---|
| smoketrail | GLB-Fireball04_MI | (1.0) / 0 | 0 | no | none |
| Distortion, flame00, heart04_Dup | as Heart | (1.0) or 0.5 / 0 | 0 | yes | none |
| ash_Dup_Dup (mesh) | Str-StraegisShard01_MI | 0.4 / 0.8 | 0 | no | none |
| heart03 | GLB-Fireball00_DaO_MI | 0.5 / 0 | 0 | yes | none |
| orbit_chunks, orbit_chunks_Dup (mesh) | Str-StraegisShard01_MI | 0.4 / 0.5, 0.3 | 0 | yes | X -200, X -225 |
| ground_Dup (mesh) | Str-Vortex01_MI | 0.1 / 0 | 0 | no | Z +10 |
| center_energy1_Dup | Str-StraegisHeart02_MI | (1.0) / 0 | 0 | yes | none |
| electricalBuild_Dup (Beam2, 3 beams) | GLB-electricbeam00_MI | 0.5 / 0 | 0 | no | none |
| leader_Dup | GLB-circleParticle_MI | 3.0 / 0 | 0 | no | none |

**`Str-TitanIdle` #35182** (11 emitters): smoketrail, Distortion and flame00 at 3.7 / 0.3; heart04_Dup and heart03 at 0.5 / 0; ash_Dup_Dup 0.4 / 0.8; orbit_chunks and orbit_chunks_Dup (X -200, X -225); sucked_in_Dup (cylinder, Z -250); ground_Dup 0.1 / 1.3 (Z +10); lead2 (GLB-StretchSpark00_MI, 3.0 / 1.0, local yes), a sphere surface of radius 600-1000 with inward velocity. Every `EmitterLoops` is 0.

**`Str-TitanIdleD` #35183** (12 emitters): the HeartD set with Idle timings (smoketrail, flame00 and electricalBuild_Dup at 3.7 / 0.3; Beam2 with 2 beams); no lead2 sphere. Every `EmitterLoops` is 0.

**`Str-TitanBase` #35170** (5 emitters):

| Emitter | Material | Duration / delay (s) | Loops | Local | Location offset |
|---|---|---|---|---|---|
| Distortion | GLB-DistortionFlame_MI | (1.0) / 0 | 0 | yes | Z +600 |
| flame00 | GLB-Shockwave01_MI | (1.0) / 0 | 0 | yes | Z +30 |
| sucked_in_Dup | GLB-grainysmoke_DaO_MI | 0.8 / 0.2 | 0 | yes | cylinder r 90, at origin |
| Distortion_Dup | GLB-sparkcluster02 | (1.0) / 0 | 0 | yes | Z +600 |
| end_embers_Dup_Dup | GLB-circleParticle4_MI | (1.0) / 0 | 0 | no | Z +600 |

All five systems also carry an editor `FloorMesh` `StraegisTempPose.StraegisTitanIdle` (Base: `FloorPosition` about (-299, 0, -105)). That is the preview floor in the particle editor, not a runtime offset. C2: STRONGLY INFERRED from the UE3 idiom.

**Answers (OQ7).**

| System | Loops? | Finishes on its own? | Offset away from `Origin`? |
|---|---|---|---|
| Heart | yes, every emitter `EmitterLoops` 0 | no | orbit ring at X -200/-225, intake at Z -250, ground at Z +10; the core (heart03, heart04, flame) sits at the emitter origin |
| HeartD | yes | no | same as Heart |
| Idle | yes | no | same as Heart, plus an inward sphere of radius 6-10 m |
| IdleD | yes | no | same as HeartD |
| Base | yes | no | three emitters at Z +600, flame ring at Z +30 |

So every system loops forever (C2: *original asset verified* that no emitter tags `EmitterLoops`; the value 0 (loop forever) is the A23 § 4 class default, STRONGLY INFERRED; client behaviour STRONGLY INFERRED, with A23 § 3.5). None ends unless its actor is destroyed. Placed at bone `Origin`, the Heart core draws at that bone, not at a chest point: no system carries an offset that lifts the core. Whether `Origin` is the Titan's root (feet) or a body point is not read here and stays open (§ 8). The Base system's Z +600 looks authored for a pawn whose emitter origin is at the feet.

## 4. Lifespan

A23 answers step 4; no Ghidra was needed.

- `FUN_006a2510` copies `SeqAct_SpawnEmitter+0x128` (`EmitterLifeSpan`) into the spawned actor's `LifeSpan` (`+0x94`), unconditionally (A23 § 3.1).
- `AActor__vfunc_104` (`0x005e39e0`) counts a non-zero `LifeSpan` down each tick and calls `DestroyActor` at or below 1e-4 (A23 § 3.3).
- For #2022 the lifespan is union #4361, filled by `SetString` #1857 from the NVP `pfx1LifeSpan` (#4033). No NVP: 0, no lifespan (A23 § 3.2).
- `DestroyActor` (`FUN_00875290`) detaches attached children; it does not destroy them (A23 § 3.4). An emitter attached to the Titan (AttachTarget #3587) therefore survives the Titan's own destroy.
- `EmitterSpawnable` has `bDestroyOnSystemFinish` true (A23 § 3.5), so a system that finishes destroys its actor. A looping system never finishes.

**Answer.** `EmitterLifeSpan > 0` destroys the spawned emitter when it elapses, looping system or not. The countdown runs on the emitter actor itself, so it still runs after the emitter is detached from a destroyed Titan. C2: STRONGLY INFERRED (A23's static read of `SGW.exe`). Status: answered from A23.

**pfx2.** `SpawnEmitter` #2024 (pfx2, ParticleSystem #3588, bone #3305, `bHardAttach` true) has no `EmitterLifeSpan` variable link and no tagged `EmitterLifeSpan`. By A23's archetype reading it starts from the class default 5.0, so a pfx2 emitter is STRONGLY INFERRED to destroy itself after 5 s on every spawn. C2: *original asset verified* (absence); STRONGLY INFERRED (default).

**Per-request NVPs.** NM-A26a's read of `FUN_00d06dd0` sets the NVPs (`FUN_00d02140`) on the instance for every `onSequence` before it starts it. So a re-sent sequence restores `pfx1` after #1708 nulled it, and a re-sent `EffectInit` sequence spawns a fresh pfx1. C2: STRONGLY INFERRED (two static reads joined). This is the basis of R2.

## 5. Routes

All four routes are TEST ONLY / NOT TESTED LIVE. "Ends" means the emitter actor is destroyed on every witness client.

| | R1: server-only persistent effect | R2: server-only, re-sent with a lifespan | R3: the 3034 route | R4: client carrier (NM-K04 + NM-K03) |
|---|---|---|---|---|
| **Start at 50%** | `tick_phase` applies an inert self effect; its `EffectInit` (2000) sequence on `KIS-SA_Effect_Target` carries `pfx1=Straegis-VFX.Str-TitanHeartD`, socket `Origin`, no `pfx1LifeSpan`. | Same, with `pfx1LifeSpan` = L. The server re-sends the 2000 sequence every P seconds (P < L) while the effect is active. `pfx2` (IdleD) would self-destroy at the fixed 5 s, so it needs P < 5 or a second sequence with its own `pfx1LifeSpan`. | Add NVPs to 3034 (`KIS-SA_Effect_Source`, event 1001), or add a second phase sequence. | Always-on `BodyParticles` on the Titan pawn (K04); the D branch (K03) switches S to D on a server-visible state. |
| **Swap S → D** | Overlay only. The server never starts S (K04 owns it), so nothing to stop. | Overlay only, as R1. | Overlay only. | K03 switches the body systems. |
| **Leash reset** | `on_reset` removes the effect; the 2001 sequence runs the end branch, which leaves pfx1 alive (§ 2.2). **Leaks.** | `on_reset` stops the re-sends; the last emitter dies within L. | No end event: ability sequences never get `EffectRemoved` (beacon-circles line 103). Ends only by lifespan. | Needs a D → S switch on a state the server already sends; `on_reset` sends nothing today. |
| **Death** | Same as reset: leaks; the loop stays attached to the corpse. | Ends within L after the last re-send. | As reset. | Stays on the body until despawn; whether a dead Titan should show D is a design call. |
| **Despawn** | `DestroyActor` detaches the emitter (A23 § 3.4): an orphan loop at the last spot, forever. | Orphan dies within L (its own countdown). | Orphan, unless a lifespan is set. | Components die with the pawn: ends. |
| **Witness AoI leave and return** | Leave: pawn destroyed, orphan loop stays. Return: a new pawn and, if the server re-sends, a second loop. | Leave: orphan dies within L. Return: the next re-send (≤ P) draws it again. | One-shot: a returning witness never sees it again. | Leave: ends with the pawn. Return: rebuilt from appearance. |
| **Left unproven** | Nothing: § 2 rules it out. | The restart seam: destroying an emitter at L kills its live particles at once (D orbit chunks live 4-6 s), and P < L doubles density during the overlap. UNRESOLVED until a lab look. Also the Source instance-map replacement (NM-A26a Q5) when 3034 and the phase sequence share the Titan as Source. | Whether `KIS-SA_Effect_Source` has a lifespan input for its pfx (not read). A re-send would replay `DTransition`. | K03 is blocked on U3; the switch state is not chosen. |
| **Client patch** | No | No | No for NVPs only; a new Kismet sequence would be a shared-package edit (`KIS-abilities_human.upk`). | Yes (approved: D-NM8, D-NM24) |
| **C2** | STRONGLY INFERRED: does not end | STRONGLY INFERRED: ends within L | STRONGLY INFERRED: does not end without a lifespan, and the end needs a new sequence | STRONGLY INFERRED: ends with the pawn |

**Seed support.** The `EffectInit` plus `pfx1LifeSpan` pattern is already seeded: 183 `KIS-SA_Effect_Target` sequences use event 2000 and 29 `pfx1LifeSpan` rows exist, while no seeded `KIS-SA_Effect_Target` sequence uses a pulse event (2002-2008). R2 therefore re-sends the 2000 sequence, not an `EffectPulse` one. C15: `sequences.sql`, terms `VALUES (<id>, <event>, 'KIS-abilities_human.KIS-SA_Effect_Target'`, searched for this question (1001: 16, 2000: 183, 2001: 12).

## 6. Verdict for NM-D34-79e-2

**R2.** It is the only server-only route that ends in all four cases, it needs no client patch, and it uses an existing graph and an already-seeded NVP. R1 leaks on every end case (§ 2.2). R3 either leaks or turns into R2 with a replayed transition, and a new Kismet sequence would raise the shared-package BlockedDecision. R4 stays the owner of T79-12 (the S systems) and remains the fallback for D if the R2 seam proves unacceptable in the lab. C2: STRONGLY INFERRED.

What the re-cut should fix, from this read:

- one inert phase-D effect, and one event set with a 2000 sequence on `KIS-abilities_human.KIS-SA_Effect_Target`: `pfx1=Straegis-VFX.Str-TitanHeartD`, `pfx1Socket=Origin` (explicit: the graph default is `Center`, § 8 item 3), `pfx1LifeSpan` = L;
- IdleD either as a second sequence of the same shape, or through `pfx2` with P < 5 s;
- a server re-send every P < L while the phase is D, stopped by `on_reset`; a starting pair to tune in the lab is L = 8, P = 6 (the D orbit chunks live up to 6 s);
- the re-send goes to the Titan's witnesses, like 3034, so an AoI re-entry catches up within P.

**Lab rows owed** (79e-2 adds these to its acceptance; run later under the V-wave rules, with the user's yes):

1. **Start at 50%:** damage the Titan from above 50% to at or below it; HeartD and IdleD appear on the Titan within P, together with the 3034 transition, and not before the switch.
2. **Swap:** the D systems show where the Heart draws; note whether they sit at the feet or the body (§ 8, `Origin`).
3. **Seam:** watch one re-send cycle; record any pop or doubling at each restart.
4. **Leash reset:** pull the Titan past its leash; the D systems are gone within L of the reset and do not come back.
5. **Death:** kill the Titan; the D systems are gone within L of death.
6. **Despawn:** let the corpse despawn (or force it); no orphan effect remains at its spot after L.
7. **Witness AoI:** a second client walks out of the Titan's AoI and back while it is in D; on return it sees the D systems within P, and while away no orphan stayed at the old spot.

## 7. For the Titan dossier

For NM-D34-79f to apply. All TEST ONLY / NOT TESTED LIVE.

| Row | Text |
|---|---|
| T79-13 (damaged-phase effect trigger) | Carrier chosen: R2, a self effect on `KIS-SA_Effect_Target` with `pfx1=Str-TitanHeartD` (and IdleD), `pfx1LifeSpan` L, re-sent every P < L while in D. Evidence: `re/titan-phase-effects.md` § 5-6. Status: route chosen, not implemented (79e-2). |
| T79-18 (reset and cleanup) | OQ6 static part answered: the `EffectRemoved` #2526 branch does not end pfx1 (no `Disable`, `Toggle` or destroy on the spawned actor; #1708 nulls only the template variable). Cleanup is by lifespan: the last emitter dies within L of the last re-send, on reset, death, despawn and AoI leave. Lab check owed (§ 6 rows 4-7). |
| § 6 Body-mounted | Heart, HeartD, Idle, IdleD and Base all loop forever (`EmitterLoops` 0 on every emitter) and never finish on their own. No system lifts its core off the emitter origin; Base puts three emitters at Z +600. The S systems stay with NM-K04. |
| § 6 Ambient | Idle adds a 6-10 m inward spark sphere (`lead2`); IdleD has none. Both loop forever. |

## 8. Open items

1. **Where `Origin` is** on the Titan skeleton (root or body). It decides whether the Heart core draws at the feet. Next source: the Titan skeletal mesh's bone list in its package (`upk_parser.py`), or the lab row 2.
2. **Restart seam** of R2 (§ 5): UNRESOLVED until the lab.
3. **`pfx1Socket` default.** Settled: #3298 is a `SeqVar_Name` with VarName `pfx1Socket` and default `Center`, and seeds already use the key `pfx1Socket`. So a 79e-2 row without that NVP would attach at `Center`, which NY-54g § 4 does not list for the Titan; 79e-2 must seed `pfx1Socket=Origin` explicitly. C2: *original asset verified*.
4. **#2496 event id.** `EventType` 5 with comment `BEGIN` is read as pulse begin (2007); the mapping from `EventType` to event id is not traced. R2 does not depend on it.
5. **NX-05 "#1704" (0-based)** Effect_Source `SetObject` was not dumped; § 2.2 reasons only from the Effect_Target nodes #1706-#1708.
6. **A23's `ToggleHidden` #2150** is described there as a disconnected stub in #2611; this read did not find it among the nodes linked to #2526 or #2022, which agrees with "disconnected".
7. **Instance replacement** (NM-A26a Q5): whether a phase-D re-send on the Titan as Source stops a running 3034 instance. The emitters are separate actors and should survive it; STRONGLY INFERRED.

## 9. NM-D36 resend period (2026-12-05, RECONSTRUCTED, provisional)

> **TEST ONLY / NOT TESTED LIVE.** The re-send period in `phase_effects.rs` moved from 5 s to 4 s (D-NM51). The measured gap was 7.17 to 7.91 s against the 5 s period. The likely cause (STRONGLY INFERRED from the code, not measured) is that `due` runs only on the 2 s fight tick, so a 5 s period fires on the third tick (6 s), plus tick lateness and queueing. A 4 s period is a whole number of ticks, so the nominal gap equals the period. The 8 s lifespan is unchanged, so two client loops overlap for 4 s per re-send; whether that shows as accumulating particles is a lab check (NM-V12). Label: RECONSTRUCTED, provisional.

## 10. NM-D37 hold through the walk home (D-NM52, 2026-12-05)

The damaged-phase pair (3035, 3036) is re-sent every `RESEND_PERIOD` while the Titan is Leashing (reason `phase_effects_hold`, no 3034, no phase switch), so the visuals follow the authoritative state: they stop only at the leash arrival (`leash_reset`), death or despawn (`despawn`, logged by `despawn_npc_releasing_combat`). TEST ONLY / NOT TESTED LIVE; lab check is NM-V12.
