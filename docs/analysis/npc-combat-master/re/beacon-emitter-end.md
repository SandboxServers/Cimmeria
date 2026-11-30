# Beacon beam: how a spawned emitter ends, and the BSF_Dead handlers (NM-A23)

Packet NM-A23. Follows [beacon-circles.md](beacon-circles.md) (NM-A22) § 5 items 1, 2, 3, 5, 7 and 8, and answers [twilla-upper-half.md](twilla-upper-half.md) (NM-D21) Q5.

Status: **TEST ONLY / NOT TESTED LIVE.** Static analysis only: headless Ghidra on `SGW.exe` (read-only, no analysis run) and tagged-property reads of `KIS-abilities_human.upk`, `Straegis-VFX.upk` and `Engine.u`. No lab, no x64dbg, no client run. Nothing from the client tree was copied or committed.

Export numbers are **1-based** unless marked; the 0-based index (the `--exports 0` listing position) is given next to each.

## 1. Summary

| # | Question | Answer | Class / status |
|---|---|---|---|
| 1 | Does destroying the attach base destroy the emitter? | **No.** `UWorld::DestroyActor` detaches every attached child with `SetBase(NULL)`; it does not destroy them. The emitter stays in the world where its base was. | Detach: ORIGINAL CLIENT VERIFIED / Original behavior verified (static). Emitter script reaction to the detach: not read, so "survives": STRONGLY INFERRED |
| 2 | Is lifespan 0 infinite? | **Yes.** The actor tick only counts the lifespan down when it is non-zero. But the node's own default is **5.0**, not 0; it becomes 0 only through the `EmitterLifeSpan` variable link (section 3.2). | Tick on `+0x94`: Original behavior verified (static); that `+0x94` is `LifeSpan` and `+0x128` is `EmitterLifeSpan`: STRONGLY INFERRED (section 3.1). Value reaching the actor for seq 2834: STRONGLY INFERRED |
| 3 | `Default__ParticleModuleRequired`: `EmitterLoops` 0, `bUseLocalSpace` False? | **Yes.** Neither property is tagged in the class default object, so both are zero. Its `EmitterDuration` is 1.0. | Absence of the tags: STRONGLY INFERRED (sync not confirmed, section 4). Zero value: STRONGLY INFERRED (UE3 delta serialization) |
| 5 | Does death or Release end the beam? | **Death: no.** The two `BSF_Dead` handlers do not touch emitters, components or animation. **Release: the beam is detached, not destroyed** (item 1). | Handler bodies: Original behavior verified (static). Net result: STRONGLY INFERRED |
| 7 | Does `Str-BeaconDeath` hold circles or a looping emitter? | It holds circle sprites and a short beam, but **every emitter plays once** (`EmitterLoops` 1). It cannot be the persisting circles. | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 8 | What does `ToggleHidden` #2149 target? | #2149 (0-based 2148) is in `KIS-SA_Deployable_Target`, not the Beacon graph. The `KIS-SA_Effect_Target` node is **#2150** (0-based 2149) and has **no links at all**. It cannot hide or end `pfx1`. | ORIGINAL CLIENT VERIFIED / Original asset verified |

Correction to NM-A22: "#2149" in `beacon-circles.md` § 3.2 was the 0-based listing index. The Beacon graph's node is #2150.

## 2. Item 8: `SeqAct_ToggleHidden`

`KIS-abilities_human.upk`, tagged-property read of each export.

| Export (1-based / 0-based) | Path | Parent | Links | Class / status |
|---|---|---|---|---|
| #2149 / 2148 | `KIS-SA_Deployable_Target.SeqAct_ToggleHidden` | #2607 `KIS-SA_Deployable_Target` | Inputs Hide / UnHide / Toggle (LinkedOp None); Out with 0 links; Target → `SeqVar_Object` #3571 (`PropertyName` Targets); Bool with 0 vars | ORIGINAL CLIENT VERIFIED / Original asset verified |
| #2150 / 2149 | `KIS-SA_Effect_Target.SeqAct_ToggleHidden` | #2611 `KIS-SA_Effect_Target` | `InputLinks`, `OutputLinks`, `VariableLinks` all count 0 (size 446). A disconnected stub | ORIGINAL CLIENT VERIFIED / Original asset verified |
| #482 / 481 | `ObjectRedirector` named `KIS-SA_Effect_Target.SeqAct_ToggleHidden` | | Points at export 0x866 = #2150 | ORIGINAL CLIENT VERIFIED / Original asset verified |

#2150 is listed in #2611's `SequenceObjects`. The other `ToggleHidden` exports, #2143 to #2148, are in the `Deployable(_Mine)_Target` sequences. A node with no input link is never activated and has no target, so it cannot hide or end the beam. C15 for an authored end of 2834 stays `absent-verified`, now including the `ToggleHidden` target.

## 3. Items 1 and 2: the spawn helper, lifespan and destroy

### 3.1 `SeqAct_SpawnEmitter` in `SGW.exe`

| Address | What it does | Class / status |
|---|---|---|
| vtable `0x0187396c` slot 84 → `0x006ba5c0` | Latent update loop: spawns and attaches | Original behavior verified (static) |
| slot 85 → `0x006a24a0` | If input 0 is impulsed: set flag 2 at `+0xf0`, zero `+0x134` / `+0x130`; else `FUN_006cac10` | Original behavior verified (static) |
| slot 86 → `0x006a0fe0` | Clears flag 2 | Original behavior verified (static) |
| slot 94 → `0x006ba990` | Writes the spawned actor to the `Spawned` variable links, sets output 0 (`+0x98+0x18 \|= 1`) | Original behavior verified (static) |
| `FUN_006a2510` | Spawn helper. `FUN_00876970(g_pGLevel, class at SeqAct+0x13c, …, loc, rot)` (SpawnActor). If `ParticleSystem` (`+0xec`) is set: template onto component `this[0x6c]+0x288`, then **`actor+0x94 = SeqAct+0x128`, unconditionally**. Outside level mode 3 it also sets `+0x1c \|= 0x10000`, `+0x59 = 1`, `+0x84 = 0.1f` (`DAT_01819a00`) and calls `FUN_006ca710` (script `SetTemplate` via vtable `+0xe8`) | Original behavior verified (static) |
| attach | slot 84 → `FUN_006a3df0(this, emitter, base, mesh)`. With a socket: `0x006a0d70`; without: `FUN_006a2610`. Both call emitter vtable `+0x19c` (`SetBase`, the slot `AActor_execSetBase` `0x006e1020` uses) with the base and the socket name from `+0xf4/+0xf8` | Original behavior verified (static) |

No slot stops, kills or destroys the spawned emitter. Reading `+0x94` as `LifeSpan` and `+0x128` as `EmitterLifeSpan`, and `+0x13c` as `GameplayActorClass`, is STRONGLY INFERRED from the UE3 layout idiom; no name string for them was found in the binary (`DestroyActor`, `EmitterLifeSpan`: not present as ASCII or UTF-16).

Note: UE3 stock code sets `LifeSpan` only when `EmitterLifeSpan > 0`. This build copies it unconditionally, so a 0 overwrites any lifespan the class set.

### 3.2 What lifespan seq 2834 delivers

| Fact | Evidence | Class / status |
|---|---|---|
| `Default__SeqAct_SpawnEmitter` (`Engine.u` #13490 / 13489): `EmitterLifeSpan` **5.0**, `GameplayActorClass` = `EmitterSpawnable`, `bAttachToTarget` True, `SpawnDelay` 0.5, `SpawnCount` 1, `ObjCategory` "SGW" | tagged read | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Node #2022 (0-based 2021) tags no `EmitterLifeSpan` and no `GameplayActorClass`, so it starts from 5.0 and spawns `EmitterSpawnable` | tagged read | ORIGINAL CLIENT VERIFIED (absence) / STRONGLY INFERRED (archetype inheritance) |
| #2022's `EmitterLifeSpan` variable link (ExpectedType `SeqVar_Float`) is linked to **`SeqVar_Union` #4361** (0-based 4360), not to `pfx1LifeSpan` directly | tagged read of #2022 `VariableLinks[6]` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `SeqAct_SetString` #1857 (0-based 1856) writes Target = #4361 from Value = `pfx1LifeSpan` #4033 (`SeqVar_String`, comment "spec suite float", no `StrValue`). #1857 is triggered from `SeqCond_CompareObject` #2355 | tagged read; byte xref over `KIS-SA_Effect_Target.*` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| #4361 tags no value | tagged read | ORIGINAL CLIENT VERIFIED / Original asset verified |

So with no `pfx1LifeSpan` NVP the union holds an empty string or nothing, and its float is 0. Kismet copies that 0 over the 5.0, and `FUN_006a2510` copies it to the actor: **no lifespan**. STRONGLY INFERRED: how `SeqVar_Union` turns a string into a float, and that Kismet copies a linked float of 0, were not decompiled. The alternative (the union contributes nothing and 5.0 stands) would end the beam after 5 s; the UAT report of a beam that stays argues against it. C15 for the union conversion: `not-searched-exhaustively`. Next source: `SeqVar_Union` `GetFloatRef` and `PopulateLinkedVariableValues` in `SGW.exe`.

### 3.3 Lifespan tick

`AActor__vfunc_104` at `0x005e39e0`, the same slot in the `AActor` vtable `0x0183c40c` and the `AEmitter` vtable `0x01869b6c` (slot pointer `0x01869d0c`):

```
if (actor+0x94 != 0.0f)            // constant PTR_017f94b8 = 00000000
    actor+0x94 -= dt;
    if (actor+0x94 <= 1e-4f)       // 0x018fde24
        DestroyActor(actor);
```

`AActor__Tick` `0x005e4200` dispatches on Role (byte `+0x5a`): 1 → vtable `+0x1a4`, 2 or more → vtable `+0x1a0` (slot 104). **Field `+0x94` at 0 never destroys.** Original behavior verified (static); `+0x94` = `LifeSpan` is STRONGLY INFERRED (section 3.1).

### 3.4 Destroying the base

`FUN_00875290` asserts `"ThisActor"` in `".\\Src\\UnLevAct.cpp"` (line 0x1ac): it is `UWorld::DestroyActor`. Callers include `AActor_execDestroy` `0x006e1870` and the lifespan path above. It copies the `Attached` array (`actor+0x118`, count `+0x11c`). For each child whose `Base` (`+0x60`) is the destroyed actor and which is not `bDeleteMe` (`+0x70 & 8`), it calls child vtable `+0x19c` (`SetBase(NULL, …)`). **Children are detached, not destroyed.** Original behavior verified (static).

An `EmitterSpawnable` script reaction to losing its base (`BaseChange`) was not read. C15: `not-searched-exhaustively`.

### 3.5 Self-destroy when the system finishes

`Default__EmitterSpawnable` (`Engine.u` #5860 / 5859): `bDestroyOnSystemFinish` **True**, `bNoDelete` False, `bNetTemporary` True; its component (#17983 / 17982) has `SecondsBeforeInactive` 0.0. So a spawned emitter destroys itself when its particle system finishes. ORIGINAL CLIENT VERIFIED (flags) / STRONGLY INFERRED (the finish path was not decompiled). A system finishes only when every emitter has a finite loop count. `Str-StraegisBeacon00` sets none (default 0, item 3), so it **never finishes**; `Str-BeaconDeath` sets 1 everywhere (item 7), so it ends by itself.

## 4. Item 3: `Engine.u` defaults

`Default__ParticleModuleRequired`, `Engine.u` #9410 (0-based 9409), size 476. Tags present: `bUseMaxDrawCount` True, `EmitterDuration` 1.0, `MaxDrawCount` 500, `SpawnRate` (constant, #17800), `SubImages_Horizontal` 1, `SubImages_Vertical` 1, `bSpawnModule` True, `bUpdateModule` True. Bools are 4-byte values in this build (raw `01000000`). `read_export_properties` loses sync on inline-value bool tags (NM-B10 ruling), so the bool values were read from the raw tag bytes with a scratch walker. Sync not confirmed: the walker's end on the `None` tag was not re-run for this note.

**Not tagged:** `EmitterLoops`, `bUseLocalSpace`, `EmitterDelay`, `bKillOnDeactivate`, `bKillOnCompleted`. STRONGLY INFERRED (the bool tag reads came from a walker whose sync on the `None` tag was not confirmed; section 9). A class default object stores only values that differ from its parent's; `ParticleModule` does not declare these, so they are zero: `EmitterLoops` 0 (loop forever), `bUseLocalSpace` False (world space). STRONGLY INFERRED (UE3 serialization rule, not decompiled). The `beacon-circles.md` § 3.3 reading holds, with each `Str-StraegisBeacon00` loop lasting the default 1.0 s.

## 5. Item 7: `Str-BeaconDeath`

`Straegis-VFX.upk` #35105 (0-based 35104), `ParticleSystem`, 19 emitters (sprite emitters; `Beam_Dup_Dup` has Beam2 type data, `dome` and `orbit_chunks_Dup_Dup` have mesh type data), `FloorMesh` `StraegisTempPose.StraegisBeaconDeath`, `LODDistances` 2 (0 and 2500). LOD 0 `ParticleModuleRequired` per emitter:

| Emitter (export) | Required | Material | Duration / delay (s) | Loops | Local |
|---|---|---|---|---|---|
| `flame_Dup` #34312 | #26247 | `Str-StraegisNebula01_MI` | 3.0 / 1.15 | 1 | |
| `leader2` #34313 | #26248 | `GLB-roundglow_MI` | 0.1 / 1.15 (burst) | 1 | |
| `flame` #34314 | #26212 | `Str-StraegisNebula01_MI` | 4.0 / 1.15 | 1 | |
| `embers` #34315 | #26219 | `GLB-sparkcluster02` | default 1.0 / 1.15 (burst) | 1 | |
| `leader` #34316 | #26213 | `GLB-roundglow_MI` | 0.1 / 1.15 (burst) | 1 | |
| `Sparks` #34317 | #26214 | `GLB-StretchSpark01_MI` | default 1.0 / 0 | 1 | yes |
| `heart1` #34318 | #26222 | `Str-StraegisHeart02_MI` | 1.15 / 0 | 1 | |
| `Distortion` #34319 | #26211 | `GLB-ElectricitySpark04_MI` | 1.15 / 0 | 1 | yes |
| `heart2` #34320 | #26223 | `Str-StraegisHeart01_MI` | 1.15 / 0 | 1 | |
| `lead2` #34321 | #26216 | `GLB-StretchSpark00_MI` | 0.9 / 0 | 1 | yes |
| `follow2` #34322 | #26217 | **`GLB-circleParticle_MI`** | 1.15 / 0 (burst) | 1 | yes |
| `twinkle2` #34323 | #26220 | `GLB-roundglow_MI` | 2.0 / 1.5 (burst) | 1 | yes |
| `energyglow_Dup` #34324 | #26243 | **`GLB-circleParticle4_MI`** | 0.1 / 1.15 (burst) | 1 | yes |
| `dome` #34325 | #26244 | `GLB-evapCloud01_DB_MI` (mesh type data #32229) | 0.1 / 1.15 (burst) | 1 | yes |
| `Distortion_Dup` #34326 | #26245 | `GLB-distortionBubble_MI` | default 1.0 / 1.3 | 1 | yes |
| `groundHit1_Dup` #34327 | #26218 | `GLB-grainysmoke_DaO_MI` | default 1.0 / 1.15 (burst) | 1 | |
| `orbit_chunks_Dup_Dup` #34328 | #26215 | `Str-StraegisShard01_MI` (mesh #32230) | 0.2 / 1.15 (burst) | 1 | yes |
| `Beam_Dup_Dup` #34329 | #26221 | `GLB-electricbeam00_MI` (**Beam2** #32005) | 0.8 / 0 | 1 | |
| `leader1` #34330 | #26246 | `GLB-roundglow_MI` | 0.1 / 1.15 (burst) | 1 | |

Each emitter export number above is 1-based (0-based = number − 1). The "LOD 0" row is the first entry of each emitter's `LODLevels`.

Result: **it has circle sprites (`follow2`, `energyglow_Dup`) and a short beam, but all 19 emitters set `EmitterLoops` 1.** The longest emitter cycle is `flame` (1.15 + 4.0 s); particle lifetimes were not decoded. ORIGINAL CLIENT VERIFIED / Original asset verified. It is a one-shot death burst on the Beacon, so it **cannot** be the circles that persist after the Beacon is gone. It may add a brief circle burst at the Beacon's death (STRONGLY INFERRED). Its circle materials differ from the trail's `GLB-circleParticle02_DaO_DBA_MI` (`beacon-circles.md` § 3.3). This strengthens, but does not prove, the `streaks_Dup` identity (item 4 stays Not tested).

## 6. Item 5 and D21 Q5: the BSF_Dead handlers

Dispatcher `FUN_00e01c90` XORs old and new state (`GameBeing+0x158`). At `0x00e01dfa` `TEST BL,0x1` (the `BSF_Dead` delta bit), then at `0x00e01e03` `PUSH 0; MOV ECX,ESI; CALL 0x00e6e330`. Then, if `entity+0x8` (actor) and `actor+0x398` are set, `CALL 0x00dff610` (colour) and `CALL 0x00e791d0` at `0x00e01e28` with ECX = `actor+0x398`. Other delta bits go elsewhere (`0x2` → `FUN_00e05fb0`, `0x8` → `FUN_00e7b4c0`, `0xc4` → `FUN_00dfff70`, `0x10` → `FUN_00e31aa0`, `0x20` → `FUN_00e060b0`; always `FUN_00e05db0`).

| Handler | Body | Touches emitters, components or animation? | Class / status |
|---|---|---|---|
| `0x00e6e330` (`GameBeing_OnDeadStateChanged`, address-map) | Toggles interaction flags `0x200000`, `0x400000`, `0x800000`, `0x20000000` at `+0x54`; swaps the client-component string via `GameEntity_remove/addClientComponent` (`+0x7c`); fires `Event_Entity_InteractionUpdate` through `FUN_00a372f0` | No call into particle, detach, `SetBase`, destroy or animation code | Original behavior verified (static) for the calls read; the unfollowed vtable calls and the component swap are open (section 6 note) |
| `0x00e791d0` (`GameBeing_ApplyDeadInteraction`, address-map) | Looks up the `CharacterName` UI widget (`FUN_00e78f10`) and sets its colour (vtable `+0x158`, "Color") | No; UI only | Original behavior verified (static) |

UNRESOLVED inside `0x00e6e330`: the indirect calls through vtable `+0x20`, `+0x24`, `+0x2c` and `+0x34`, and the side effects of the client-component swap, were not followed. C15: `not-searched-exhaustively`. Other tick paths that could stop a component: not searched. Earlier notes describe this function as a 'pawn actor update' (`findings_state_flags_s4.md`) and a 'visual refresh' (`address-map.md:1635`), and `address-map.md:1691` lists a second caller. This read finds the interaction flags, the client-component swap and the interaction event; the swap and the vtable calls are where a 'visual refresh' could hide, which is why the 'does not touch components' answer stays STRONGLY INFERRED, not verified.

## 7. For NM-A12

- **Row 2 (player death): decided, negative.** The pawn is kept, and neither `BSF_Dead` handler touches the attached emitter (section 6). The client death Kismet (`Entity_Death`, event 5001, `respawn-lifecycle.md:71`) was not read here for a stop of an attached emitter. C15 `not-searched-exhaustively`; next source: `death-kismet-graph.md` and the `Entity_Death` graph. The beam persists through death. STRONGLY INFERRED (handler bodies Original behavior verified (static); the unfollowed vtable calls in `0x00e6e330` keep it short of verified). Not tested live.
- **Row 7b (Release): decided.** The beam is **not** ended. When the client destroys the ragdolled pawn, `DestroyActor` detaches the emitter (verified static), its lifespan is 0 (sections 3.2, 3.3) and its system never finishes (section 3.5), so it stays as a world actor where the pawn was, looping, and is not moved to the new pawn. STRONGLY INFERRED (`EmitterSpawnable` `BaseChange` and the union conversion not read). Not tested live. Not read: the client entity-destroy path used on Release and on AoI leave; that it reaches `UWorld::DestroyActor` (`0x00875290`) is assumed. C15 `not-searched-exhaustively`. Next source: callers of `0x00875290` and the `GameEntity` destroy handler.
- **Witness case: decided, same as 7b.** A witness that drops the carrier pawn on AoI leave keeps a detached, looping emitter where the pawn was last seen. STRONGLY INFERRED. Not tested live. Not read: the client entity-destroy path used on Release and on AoI leave; that it reaches `UWorld::DestroyActor` (`0x00875290`) is assumed. C15 `not-searched-exhaustively`. Next source: callers of `0x00875290` and the `GameEntity` destroy handler.
- **Stays BlockedDependency:** none of the three for the server-side design. A claim of verified client behaviour for any of them stays blocked on a lab row (death, Release and AoI leave with a beam on). D-NM27 stays open.

Consequence for NM-A12's options: STRONGLY INFERRED: no client-side event ends this emitter except level teardown (`EmitterSpawnable` `BaseChange` and `OnParticleSystemFinished` not read). A finite `pfx1LifeSpan` on seq 2834 would end it through the tick in section 3.3, and through the same path after a Release or AoI leave, because lifespan is per actor and survives the detach (STRONGLY INFERRED).

## 8. For NM-D21 Q5

The `BSF_Dead` handlers `0x00e6e330` and `0x00e791d0` show no call that stops, pauses or detaches attached components or touches their animation (STRONGLY INFERRED, not verified): the first updates interaction flags, the client-component string and an interaction event; the second recolours the `CharacterName` widget. Original behavior verified (static) for the calls read in both bodies. Two limits remain: the vtable calls `+0x20/+0x24/+0x2c/+0x34` inside `0x00e6e330` and the component-swap side effects were not followed, and no other tick path was searched. Both C15 `not-searched-exhaustively`. NM-D22 may treat "Q5 finds no stop" as STRONGLY INFERRED, not verified.

## 9. Method and limits

- Ghidra: `analyzeHeadless.bat '<client root>\Working\binaries' SGW -process SGW.exe -noanalysis -readOnly -scriptPath tools\re\ghidra-headless -postScript Probe.java <tokens>` with `D:` (decompile), `IF:` (instructions in a function), `VT:` (vtable slot), `PTR:`, `FNSUB:`, `S:` and `U16:` (string search) tokens.
- Packages: a scratch tagged-property walker on top of `tools/upk_parser.py` (not committed). Bool values in these packages are 4 bytes; the walker detects the width from the next tag. `read_export_properties` loses sync on inline-value bool tags (NM-B10 ruling), so the bool values were read from the raw tag bytes with a scratch walker. Sync not confirmed: the walker's end on the `None` tag was not re-run for this note. Byte xrefs inside `KIS-SA_Effect_Target.*` were a search for the little-endian export number.
- Reproduce the package reads (from the worktree root): `python -I tools/upk_parser.py "<package>" --exports 0`, then read the export numbers above (listing index = number − 1). Packages: `<client root>\Working\SGWGame\CookedPC\Packages\KIS-abilities_human.upk`, `...\Packages\Character\Straegis-VFX.upk`, `<client root>\Working\SGWGame\Content\FRScript\Engine.u`.
- Not read: `SeqVar_Union` float conversion, `PopulateLinkedVariableValues`, `EmitterSpawnable` / `Emitter` script (`BaseChange`, `OnParticleSystemFinished`), particle lifetimes of `Str-BeaconDeath`, the vtable targets inside `0x00e6e330`.
