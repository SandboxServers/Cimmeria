# Straegis Beacon: red circles and beam, owners and end events (NM-A22)

Packet NM-A22. Findings NF-03 (beam stays on the player after the Beacon dies) and NF-11 (red circles where the player walks).

Status: **TEST ONLY / NOT TESTED LIVE.** Everything below is static analysis of the shipped client data and the Cimmeria source. No lab, no x64dbg, no client run.

Prior state: [beacon-effect-ownership.md](beacon-effect-ownership.md) (NM-A09). This doc corrects three of its points (section 6).

## 1. Summary

- **The beam and the red circles most likely come from one particle system.** `Straegis-VFX.Str-StraegisBeacon00` has a beam emitter and a circle-sprite emitter. Sequence 2834 spawns that system on the player at `Center` each time the Beacon's ability 3510 reaches `Ability_End`. The circles are most likely its `streaks_Dup` emitter, not a separate ground effect (STRONGLY INFERRED for the identity with the reported circles). `Str-BeaconDeath` is not excluded as the circles' owner: UNRESOLVED (item 7).
- **Nothing ends it.** The shipped cooked sequence 2834 sets no `pfx1LifeSpan`. The Kismet graph has no node that stops or destroys an emitter. (authored absence: ORIGINAL CLIENT VERIFIED) The system sets no loop count, so it loops forever (STRONGLY INFERRED: engine default, item 2 and 3 of section 5). The server has no message that stops a client-spawned emitter. (RECONSTRUCTED from the NM-A05 message lists)
- **Owner is the player, not the Beacon.** The emitter is attached to the cast's target (the player). (STRONGLY INFERRED, see section 3.4) The Beacon dying, leashing or despawning does not touch it. That matches the UAT report.
- **Each cast adds another one.** Every `Ability_End` of 3510 spawns a new emitter on the player. None are removed, so they accumulate (STRONGLY INFERRED, section 4).
- **Each circle dies by itself 1.5 to 2.0 s after it spawns, but the system keeps spawning new ones while it lives.**
- **The only known ends** are engine teardown of the emitter actor (a world change, logout, or possibly the carrier pawn's destruction on a witness client). Whether destroying the attach base also destroys the emitter is UNRESOLVED (section 5, next sources).

## 2. Step 1: the Beacon package (`ComponentKismetData`, BodySet)

Already decoded by NR-41c, [straegis-fighter-beacon-hostile.md](../../../reverse-engineering/findings/straegis-fighter-beacon-hostile.md). Not re-read here (C15: repeat only with a new source).

| Fact | Evidence | Class / status |
|---|---|---|
| `MOB_StraegisBeacon.upk` BodyComponent #23 has BodyParticles 0, BodySounds 0, BodySockets 0 | NR-41c | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Its only `ComponentKismetData` is `Death_MOB_StraegisBeacon` (#25): SequenceEvent 15, KeyName `Death`, `Straegis-VFX.Str-BeaconDeath`, 1.0, `Bone_Heart` | NR-41c | ORIGINAL CLIENT VERIFIED / Original asset verified |
| BodySet #24 has one stance (`Beacon_Anim`, Combat 0) and no effect entries | NR-41c | ORIGINAL CLIENT VERIFIED / Original asset verified |
| The only socket is `Loot` on `Origin` | NR-41c | ORIGINAL CLIENT VERIFIED / Original asset verified |

Result: **the Beacon body owns neither visual.** Its package has no beam, no circle and no looping particle. The only Beacon-owned effect is the one-shot death burst. Both reported visuals must come from the ability's event set.

## 3. Step 2: what spawns each visual

### 3.1 The spawn chain

| Link | Value | Evidence | Class / status |
|---|---|---|---|
| Template 77 → ability 3510 → event set 1509 | seeds | `beacon-effect-ownership.md` §2 | CURRENT CIMMERIA IMPLEMENTATION / Not tested |
| Event set 1509 holds seq 2834 (`KIS-abilities_human.KIS-SA_Effect_Target`, EventID 1001) and seq 2944 (`KIS-SA_Effect_Source`, EventID 1002, `sfx1` = `abil_hum/statecast/interupt`) | cooked `CookedDataKismetSetEvent.pak` entry `_1509` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Seq 2834 NVPs: `pfx1` = `Straegis-VFX.Str-StraegisBeacon00`, `pfx1Socket` = `Center`. **No `pfx1LifeSpan`.** | cooked `CookedDataKismetSeqEvent.pak` entry `_2834`; matches `db/resources/Events/Seed/sequences_nvp.sql:3311,3313` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Contrast: seq 2835 (`Str-GroundCrystalHold`) does set `pfx1LifeSpan` = `30.0` | cooked `_2835` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Event 1001 = `Ability_End`, 1002 = `Ability_Interrupt` | `beacon-effect-ownership.md` line 49 | RECONSTRUCTED / Reconstructed |
| Cimmeria sends 3510's `Ability_End` sequence with `target_id` = the NPC AI's selected target (`fight.rs:474` passes the top-threat `target_id` to `handle_use_ability`; `sequence_target` forwards it unless the caster-only fallback applies). That target is the player only when threat selection picks the player; this packet does not trace that selection, so the emitter owner depends on which entity is selected (the UAT report of a beam on the player supports the player case) | `crates/cell-combat/src/cell/abilities/use_ability/fire.rs:165-190` (`sequence_target`, `PhaseSequence { phase: AbilityPhase::End, target_id }`), `crates/cell-combat/src/cell/service/npc_ai/fight.rs:474` | CURRENT CIMMERIA IMPLEMENTATION / Not tested |

### 3.2 The Kismet graph `KIS-SA_Effect_Target` (#2611, `KIS-abilities_human.upk`)

Node inventory of the non-redirector exports whose name starts `KIS-SA_Effect_Target.` (155 in the `--exports 0` listing, of which 24 frames and 61 variables):
Delay 7, FreezeThaw 1, Interp 1, Log 5, PlayBIE 4, PlayOneShot 3, PlaySound 2, SetObject 3, SetParticleSysParam 2, SetString 14, ToggleHidden 1 (#2149), **SpawnEmitter 4**, Switch 1, CompareBool 5, CompareObject 4, events `ActionEnd` 1, `Designer` 2, `EffectInit` 1, `EffectPulse` 2, **`EffectRemoved` 1 (#2526)**, `SGWSeqAct_ApplyDSP` 1, `SGWSeqAct_DSPEffect` 2, plus variables and frames.

| Fact | Evidence | Class / status |
|---|---|---|
| Start events: `EffectInit` #2469, `EffectPulse` #2495/#2496, `ActionEnd` #2422 | this dump; NY-54g in [straegis-titan-beam-heart.md](../../../reverse-engineering/findings/straegis-titan-beam-heart.md) line 156 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Everything plays on the target; frame comment "Effects do not need to grab anything from weapons" | [straegis-titan-vfx-and-tasker.md](../../../reverse-engineering/findings/straegis-titan-vfx-and-tasker.md) §4.3 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `SpawnEmitter` #2022 spawns `pfx1` at `pfx1Socket` (#3298, default `Center`), AttachTarget = the carrier, `EmitterLifeSpan` from `pfx1LifeSpan` (#4033) | NY-54g line 158-162 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| #2022 has no tagged `EmitterLifeSpan` of its own (only `bCheckSpawnCollision` False and its links) | this dump | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `pfx1LifeSpan` #4033 is a `SeqVar_String` with no `StrValue` (empty default) | this dump | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `EffectRemoved` #2526 drives PlayBIE, Log "EFFECT REMOVED" and `pfxEnd` at `Origin` (#2021) | NY-54g line 166; NX §4.3 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| **No node class in the graph stops or destroys an emitter.** There is no `SeqAct_Toggle`, `SeqAct_Destroy` or particle deactivate; `SetObject` only clears a variable. One `SeqAct_ToggleHidden` (#2149) exists; it hides actors, it does not stop an emitter, but what it targets was not decoded (section 5 item 8) | node inventory above | ORIGINAL CLIENT VERIFIED (node classes) / STRONGLY INFERRED (that `ToggleHidden` does not target the emitter) |
| With `pfx1LifeSpan` empty, the emitter gets lifespan 0, which UE3 treats as "no lifespan" | UE3 `SeqAct_SpawnEmitter` sets the actor `LifeSpan` only when `EmitterLifeSpan > 0`; not decompiled here | STRONGLY INFERRED / Strongly inferred |

### 3.3 The particle system `Str-StraegisBeacon00` (#35165, `Straegis-VFX.upk`)

`UpdateTime_Delta` 0.0167, FloorMesh `STR-Props.STR-Beacon00`, four sprite emitters with two LODs each.

| Emitter | Export | Facts | Class / status |
|---|---|---|---|
| `main_beam` | #34889 | Beam2 type, `GLB-LaserGradient_MI`; source Z -160, target Z 4000 (a sky beam); first colour key about (2.97, 0.04, 0.33), red | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `streaks` | #34890 | `GLB-AsgardBeam00_MI`, Location module, spawn rate 5 | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `widebeam` | #34891 | `bEnabled` False in both LODs (disabled) | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `streaks_Dup` | #34892 | **`GLB-circleParticle02_DaO_DBA_MI`**; spawn rate 2.0/s (#4320); lifetime uniform 1.5-2.0 s (#9512); StartSize X 145-225, Y/Z 25 (#18461); StartVelocity Z 80-125 (#18465); no Location module; first colour key about (8.98, 0.80, 1.82), red/pink | ORIGINAL CLIENT VERIFIED / Original asset verified |
| All four `ParticleModuleRequired` | | None sets `EmitterLoops`, `EmitterDuration`, `bUseLocalSpace`, `bKillOnDeactivate` or `bKillOnCompleted` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Contrast: `Str-GroundCrystal` | | Every emitter sets `bUseLocalSpace` True and `EmitterLoops` 1; materials include `GLB-circleParticle_MI` | ORIGINAL CLIENT VERIFIED / Original asset verified |

The contrast shows the parser does read these flags when a package sets them. So the Beacon system runs on the UE3 defaults: `EmitterLoops` 0 (loop forever), `bUseLocalSpace` False (world-space particles), `PSA_Square` sprites. Class: STRONGLY INFERRED (the `Default__ParticleModuleRequired` class default in `Engine.u` was not read).

### 3.4 Owner and end, per visual (A22-1)

| Visual | Emitter | Spawned by | Owner (attach) | What ends it | Needs a server event? | Class / status |
|---|---|---|---|---|---|---|
| Beam | `main_beam` (+ `streaks`) of `Str-StraegisBeacon00` | Seq 2834, `SpawnEmitter` #2022, on `Ability_End` (1001) of 3510 | The cast's target, the player, at `Center` | **Nothing authored.** Lifespan 0, loops forever, no stop node. Only engine teardown of the emitter actor | No server event exists that ends it | Spawn and attach-to-carrier: ORIGINAL CLIENT VERIFIED / Original asset verified. Carrier = the player: STRONGLY INFERRED / Strongly inferred (the UAT report of a beam on the player supports it; `straegis-fighter-beacon-hostile.md:176` reads set 1509 as a caster pillar). "Never ends": STRONGLY INFERRED / Strongly inferred |
| Red circles | `streaks_Dup` of the **same** system | Same spawn | Same emitter actor; each particle is left in world space where it spawned | Each circle fades by itself in 1.5-2.0 s. New circles stop only when the system stops | No; they follow the beam | Emitter facts: ORIGINAL CLIENT VERIFIED / Original asset verified. Identity with the reported circles: STRONGLY INFERRED / Strongly inferred |

Why the circles appear "where I walk": the system is attached to the moving player, emits two upward-drifting circle sprites a second from the player's `Center`, and leaves them in world space. A walking player trails red circles about 145-225 units across. This matches both reports (`evidence/uat-row-map-1.md:94`, `evidence/lomiada-master-handoff-2026-11-29.txt:211-213`). STRONGLY INFERRED; a lab screenshot of a standing versus walking player would confirm it.

**C15 status for an authored end of 2834:** `absent-verified`. Searched: cooked seq `_2834` and set `_1509` (`CookedDataKismetSeqEvent.pak`, `CookedDataKismetSetEvent.pak`; terms `pfx1LifeSpan`, NVP names), the node classes of `KIS-SA_Effect_Target` (not the `ToggleHidden` target, item 8), and the four `ParticleModuleRequired` objects (`EmitterLoops`, `EmitterDuration`, `bKill*`).

**C15 status for an engine end (base destruction):** `not-searched-exhaustively`. Not searched: the `SeqAct_SpawnEmitter` attach path and the actor destroy path in `SGW.exe` (section 5).

## 4. Step 3: the eleven lifecycle events (A22-2)

"Server today" is what Cimmeria sends, from NM-A05 ([worknotes/nm-a05-effect-lifecycle.md](../worknotes/nm-a05-effect-lifecycle.md)), CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (live-DB tests, no client). The circles column follows from section 3.4: circles stop at most 2.0 s after the beam's system stops.

| # | Event | Server today | Beam | Red circles |
|---|---|---|---|---|
| 1 | NPC (Beacon) death | Kill messages only, no effect end (NM-A05 case 1) | **No server action ends it; the client does not end it itself.** The Beacon is not the owner; the emitter is on the player. Matches the UAT report. STRONGLY INFERRED | Same: keep spawning while the beam lives; each fades by itself in 2 s. STRONGLY INFERRED. `Str-BeaconDeath` is not excluded: UNRESOLVED (item 7) |
| 2 | Player death | Death messages, `onBeginAidWait`, no effect end (case 2) | **No server action.** The client keeps the same pawn on death (in-place `BSF_Dead` toggle, `respawn-lifecycle.md:66-79`, ORIGINAL CLIENT VERIFIED), and the BSF_Dead handlers 0x00e6e330 and 0x00e791d0 show no call that touches the emitter (NM-A23, [beacon-emitter-end.md](beacon-emitter-end.md) § 6; Original behavior verified (static) for the calls read, the vtable calls inside 0x00e6e330 were not followed). Beam persists: STRONGLY INFERRED. Not tested: a lab death with a beam on | Follows the beam. Circles left in the world fade in 2 s |
| 3 | Target loss (player out of range) | Nothing (case 3) | **No server action; client does not end it.** STRONGLY INFERRED | Follows the beam; keeps trailing |
| 4 | Disengage | No NM-A05 case; the nearest, case 4 (leash), sends `onStateFieldUpdate`/`onTargetUpdate`/`onStatUpdate` and no effect end. Not tested for a plain disengage | **No server action; client does not end it.** No message in the 2834 graph reacts to combat state. STRONGLY INFERRED | Follows the beam |
| 5 | Leash reset | `onStateFieldUpdate`, `onTargetUpdate`, `onStatUpdate`; no effect end (case 4) | **No server action; client does not end it.** STRONGLY INFERRED | Follows the beam |
| 6 | Beacon despawn | `LeftAoI` for the Beacon only (case 5) | **No server action.** `LeftAoI` destroys the Beacon actor, not the player the emitter is attached to. STRONGLY INFERRED | Follows the beam. `Str-BeaconDeath` is not excluded: UNRESOLVED (item 7) |
| 7a | Beacon respawn | New casts (case 6) | **No server action; each new cast adds another emitter.** STRONGLY INFERRED | More circle emitters; each circle still fades in 2 s |
| 7b | Player respawn (Release) | `onEndAidWait`, HEALTH/FOCUS reset, `clear_all_state_flags`, `clear_all_cooldowns`, position update, `onStatUpdate`, `onStateFieldUpdate(0)`, then `CREATE_BASE_PLAYER` (the client destroys the ragdolled pawn and builds a new one), `CREATE_CELL_PLAYER`, `FORCED_POSITION` (`respawn-lifecycle.md:253-270`); no effect end. CURRENT CIMMERIA IMPLEMENTATION / Not tested (NM-A05 has no player-respawn case) | **Not ended; left behind.** Destroying the pawn detaches the emitter (`DestroyActor` `0x00875290`, Original behavior verified (static)); lifespan 0 and a never-finishing system keep it looping where the pawn was, not on the new pawn (NM-A23, [beacon-emitter-end.md](beacon-emitter-end.md) § 7). STRONGLY INFERRED. Not tested: a lab Release with a beam on | Follow the beam. UNRESOLVED with it |
| 8 | Ability interruption | Seq 2944 on 1002 plays only an interrupt sound on the caster | **Before `Ability_End`: no beam was spawned, nothing to end. After: no server action** (2944 is a sound on the source, ORIGINAL CLIENT VERIFIED) | Same as the beam |
| 9 | Effect cancellation | No effect instance exists for 9180 (case 7) | **No server action.** 2834 is fired by the ability event set, not an effect, so `EffectRemoved` #2526 never fires for it; and its branch has no stop node anyway (section 3.2). ORIGINAL CLIENT VERIFIED (graph) / STRONGLY INFERRED (firing) | Same as the beam |
| 10 | Effect expiry | Nothing to expire (case 7) | **No server action.** Same reason as row 9. Not tested | Same as the beam |

Ends that do exist, outside the eleven events (STRONGLY INFERRED, not tested):

- **World change or logout.** Level teardown destroys every actor, including the emitter. Server action: a space change. Not a fix for a single fight.
- **A witness watching another player.** When the carrier leaves the witness's area of interest, the witness client destroys that pawn. Whether its attached emitters go with it is UNRESOLVED (section 5).

## 5. Open items and next sources

| # | Question | Next source | C15 / status |
|---|---|---|---|
| 1 | Does destroying the attach base (pawn) destroy a spawned emitter actor? This also decides row 7b (Release recreates the pawn). | Decompile `USeqAct_SpawnEmitter__vfunc_84` at `0x006ba5c0` and the actor destroy path for `Attached` children in `SGW.exe` (Ghidra); then a lab row | Answered by NM-A23 ([beacon-emitter-end.md](beacon-emitter-end.md) § 3.4): `DestroyActor` detaches attached children, it does not destroy them. Original behavior verified (static); the emitter's own reaction `not-searched-exhaustively`, so survival is STRONGLY INFERRED |
| 2 | Is a lifespan of 0 "infinite" in this build? | Same decompile: the `EmitterLifeSpan > 0` branch | Answered by NM-A23 ([beacon-emitter-end.md](beacon-emitter-end.md) § 3.2-3.3): 0 never destroys (Original behavior verified (static)). The node default is 5.0; 0 arrives through `SeqVar_Union` #4361, STRONGLY INFERRED (union conversion `not-searched-exhaustively`) |
| 3 | Do the UE3 defaults hold (`EmitterLoops` 0, `bUseLocalSpace` False)? | `Default__ParticleModuleRequired` in `SGWGame\Content\FRScript\Engine.u` | Answered by NM-A23 ([beacon-emitter-end.md](beacon-emitter-end.md) § 4): neither is tagged in `Default__ParticleModuleRequired` (ORIGINAL CLIENT VERIFIED), so both are zero (STRONGLY INFERRED) |
| 4 | Are the reported circles the `streaks_Dup` trail? | Lab: one 3510 cast on a standing, then walking, player; screenshot | Not tested |
| 5 | Does the emitter survive a death (same pawn) and a Release (pawn destroyed and recreated, `respawn-lifecycle.md:266-270`)? | decompile 0x00e6e330 and 0x00e791d0 (twilla-upper-half.md Q5), then a lab death and Release with a beam on | NM-A23 ([beacon-emitter-end.md](beacon-emitter-end.md) § 6, § 7): death handlers do not touch the emitter (Original behavior verified (static), vtable calls in 0x00e6e330 `not-searched-exhaustively`); Release detaches, does not destroy (STRONGLY INFERRED). Lab: Not tested |
| 6 | Do beams stack per cast? | Lab: count `spawn_actor` emitter rows over several casts (client telemetry) | Not tested |
| 7 | Does `Str-BeaconDeath` (`Straegis-VFX` export #35105, seq 2830, set 1505; NM-A09's `#672` is not an export number) hold circle sprites or a looping emitter? | Decode its `ParticleModuleRequired` and material per emitter with `tools/upk_parser.py` | Answered by NM-A23 ([beacon-emitter-end.md](beacon-emitter-end.md) § 5): circle sprites and a short beam, but all 19 emitters `EmitterLoops` 1; a one-shot, not the persisting circles. ORIGINAL CLIENT VERIFIED / Original asset verified |
| 8 | What does `SeqAct_ToggleHidden` #2149 of `KIS-SA_Effect_Target` target, and can it hide the `pfx1` emitter or end it? | Decode its `Targets` variable link and the graph wiring (`InputLinks`, `OutputLinks`, `VariableLinks`) of #2149 with `tools/upk_parser.py` or a dumper | Answered by NM-A23 ([beacon-emitter-end.md](beacon-emitter-end.md) § 2): #2149 is in `KIS-SA_Deployable_Target`; this graph's node is #2150 (0-based 2149), with no links. Cannot hide or end `pfx1`. ORIGINAL CLIENT VERIFIED / Original asset verified |

For NM-A12: the witness case and the player-respawn case (row 7b) are `UNRESOLVED`, so their work stays BlockedDependency until item 1 is answered. Every other row has an inferred negative (no authored end, section 3.4); it stays STRONGLY INFERRED until items 2, 3 and 8 are read. NM-A12 may rely on it for the server side but must not claim a verified client behaviour. Items 1 to 3, 7 and 8 go to NM-A23.

Server-only options for NM-A12 to weigh (RECONSTRUCTED; nothing changed here):

- **A finite `pfx1LifeSpan` on seq 2834** (seed change). The client would then end the beam itself after N seconds, and the circles 2 s later. It departs from the cooked data, which sets none, and N has no original value (C15 `needs-new-reconstruction`). Seq 2835's 30.0 is the only sibling value.
- **Stop sending seq 2834 at all.** Removes the beam and the circles entirely. Departs from the original presentation.

Neither needs a client patch. A real "end on Beacon death" needs a client change (a stop node or a Beacon-owned attach), so it belongs to NM-C12.

## 6. Corrections to NM-A09

| NM-A09 said | This packet found | Evidence |
|---|---|---|
| §4: no `SeqEvent_EffectRemoved` instance in `KIS-abilities_human` | One exists, #2526 in `KIS-SA_Effect_Target`; it does not stop `pfx1` and does not fire for 2834 | Section 3.2; NY-54g line 166 |
| NM-A09 §5: `Str-BeaconDeath` is a circles candidate | Not excluded. Its emitters were not decoded here. The `streaks_Dup` identity is STRONGLY INFERRED from circle material and walking trail, not proven | `straegis-fighter-beacon-hostile.md:156` |
| §3/§5: circles owner UNRESOLVED, candidates `GroundCrystalHold` / `GroundCrystal` / `GroundFrost` | Circles are most likely `streaks_Dup` of the beam's own system (STRONGLY INFERRED; `Str-BeaconDeath` stays an unexamined alternative, item 7). The ground-crystal systems are local-space, play once (`EmitterLoops` 1) and are not linked to ability 3510 | Section 3.3 |
| §5: `LeftAoI` on Beacon despawn is the only server candidate end | `LeftAoI` destroys the Beacon, not the player carrying the emitter, so it does not end it | Section 4 row 6 |

## 7. Method and limits

- Packages read: `Straegis-VFX.upk`, `KIS-abilities_human.upk` with `tools/upk_parser.py` (scratch dumpers, not committed). Cooked paks read in memory with Python `zipfile` (entries `_2834`, `_2835`, `_1509`). Nothing from the client tree was copied or committed.
- Reproduce the reads (`<client root>` is the read-only SGW client tree; run from the worktree root):
  - `KIS-abilities_human.upk`: `python -I tools/upk_parser.py "<client root>\Working\SGWGame\CookedPC\Packages\KIS-abilities_human.upk" --exports 0`, then read export #2611 (listing index 2610: the listing is 0-based, export numbers here are 1-based).
  - `Straegis-VFX.upk`: `python -I tools/upk_parser.py "<client root>\Working\SGWGame\CookedPC\Packages\Character\Straegis-VFX.upk" --exports 0`, then read export #35165 (listing index 35164).
  - Cooked entries (the first command prints the entry size; the second prints the entry text so you can check `pfx1`, `pfx1Socket` and the absence of `pfx1LifeSpan`; the entry encoding was not verified, so the decode uses replacement characters): `python -I -c "import zipfile,sys; print(len(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2])))" "<client root>\Working\SGWGame\SourceCache.en-us\CookedDataKismetSeqEvent.pak" _2834`; for contents, `python -I -c "import zipfile,sys; print(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]).decode('utf-8','replace'))"` with the same arguments; the same with `_2835`; for `_1509` use `CookedDataKismetSetEvent.pak`.
- No Ghidra, x64dbg or lab session. Every engine-behaviour claim is STRONGLY INFERRED from UE3 defaults.
- The Kismet link wiring (`InputLinks`, `OutputLinks`, `VariableLinks`) was not decoded here; the per-node wiring is cited from NY-54g and NX.
