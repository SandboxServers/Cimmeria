# Client combat timing, part 2: queue drain, facing and NPC script timing (NM-A26b)

Packet NM-A26b, spec `work-packets-r3d.md` lines 215-237. This doc follows on from [client-combat-timing.md](client-combat-timing.md) (NM-A07) and does not repeat it. It answers Q4 (the CombatQueue drain and the playerOnlySCT gate), Q6 (facing during a running sequence), the per-script timing table for the NPC attack Kismet scripts NM-A07 did not read, and U1 (the SpeedSound value).

**Status: TEST ONLY / NOT TESTED LIVE.** Everything here is a static read of `SGW.exe` (headless Ghidra, a private project copy) and of cooked packages. Nothing was observed in a running client.

Every finding carries a C18 class, a C2 label and a C15 status. The trees read:

- **Binary:** `SGW.exe` from the QA client, in a private headless Ghidra project (read-only, no analysis changes saved).
- **Assets:** the QA client tree `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` (5488 packages and maps). No other tree, including the Editor-download tree, was read. No client bytes are copied here: only paths, names, export numbers and values.
- **Seeds:** `db/resources/` (a later reconstruction, used only to pick scripts).

Export numbers are 1-based. Package names below are under `CookedPC\Packages\` unless they are maps.

## 1. Q4: CombatQueue drain cadence and the playerOnlySCT gate

### 1.1 Functions

| Address | Role | Evidence |
|---|---|---|
| `0x00eb1630` | `onEffectResults` handler. Builds a queue entry and runs the drain. | asserts cite `.\Src\CombatQueue.cpp` lines 0x2b-0x3d (SourceID, TargetID, AbilityID, EffectID, ResultCode, ClientEffectResultList) |
| `0x00eb14d0` | Drain. | callers `0x00eb1630`, `0x00eb1590`, `0x00eb15a0` |
| `0x00eb1590` / `0x00eb15a0` | ElementReady / ElementError callbacks. Each re-runs the drain. | xrefs |
| `0x00eb11a0` | Readiness test on the head entry. | decompile |
| `0x00eb1230` | Copies a 0x14-byte entry and hands it to the emitter. | decompile |
| `0x00eb0a70` | Emitter: builds a `TypedEmitInfo<Event_UI_UnitCombat>` and appends it to a list on the CME EventSignal system. Its only caller is `0x00eb1230`. | decompile, xrefs |
| `0x00eb0470` | `TypedEmitInfo<Event_UI_UnitCombat>` constructor (vftable and RTTI descriptor `Event_UI_UnitCombat`). | decompile |
| `0x0054c900` / `0x0054c870` / `0x00a37710` | CME EventSignal system singleton accessor, its constructor, and the body that initialises the list at `+0x14`. Singleton global `DAT_01ee2678`. | decompile, xrefs |

### 1.2 The drain is event-driven and in order

`0x00eb14d0` loops while the queue count (`queue+8`) is non-zero. For the head entry it calls `0x00eb11a0`, which resolves the entry's id at `entry+8` through a lookup (`0x00ae6b50` on the object from `0x004786f0`) and returns true only when the lookup yields an object. If the head is ready, the drain pops it and calls `0x00eb1230` (emit). If the head is not ready, the loop **breaks**: later entries wait behind it, even if they are ready.

The drain has three callers and no timer or tick caller: a new `onEffectResults`, and the ElementReady and ElementError callbacks. So a combat result that arrives for an ability already in the client's category-2 cache drains in the same call that received it. A result whose ability is not yet in the cache waits until that ability's ElementReady fires, or is dropped when ElementError (`0x00eb15a0`) fires, and it holds back every result queued after it.

- C18: Original executable behaviour statically verified. C2: ORIGINAL CLIENT VERIFIED. C15 `found` (binary: `SGW.exe`, functions above).
- `entry+8` is the ability id: [combat-log-missing-ability.md](../../../reverse-engineering/findings/combat-log-missing-ability.md) lines 33 and 78. C18: Original executable behaviour statically verified. C2: ORIGINAL CLIENT VERIFIED. C15 `found`.

The head-of-line block is documented in [combat-log-missing-ability.md](../../../reverse-engineering/findings/combat-log-missing-ability.md) (lines 38 and 78): a server that never serves the ability keeps the whole queue blocked (the server consequence of Q4).

### 1.3 The emit is deferred again inside the CME system

`0x00eb0a70` does not call the UI listeners. It allocates 0x18 bytes, builds a `TypedEmitInfo<Event_UI_UnitCombat>` with `0x00eb0470`, appends it to the list at `system+0x14` with `0x00e6beb0`, and bumps a counter at `system+0x10`. The constructor `0x00a37710` creates that list head with `0x00570310` and zeroes `system+0x18`. So `Event_UI_UnitCombat` (the floating combat text and the combat log) is posted to a pending-emit list, and someone else delivers it.

- C18: Original executable behaviour statically verified. C2: ORIGINAL CLIENT VERIFIED for the append. C15 `found`.
- Who drains `system+0x14`, and how often (per frame, or at the end of the network read): C2 UNRESOLVED. The singleton global `DAT_01ee2678` has only four xrefs, all inside the accessor and constructors, so the drainer reaches the system through the accessor `0x0054c900`. Next step: list the xrefs of `0x0054c900` (or of `thunk_FUN_0054c900`) and find the one that walks `+0x14`; or set a non-freezing x64dbg logging breakpoint on the TypedEmitInfo vfunc that delivers. C15 `not-searched-exhaustively`.
- STRONGLY INFERRED (C18 Strongly inferred): if that list is flushed once per frame, an on-screen combat number lags the packet by at most one frame, which is below anything a player would call late. A drain blocked behind an ability the cache has not delivered (1.2) is the only path found that can delay a number by more than a frame.

### 1.4 The playerOnlySCT gate

Inside `0x00eb1630`, after SourceID and TargetID are read, the handler picks one byte flag on its settings object (reached as `*(local_98+0xc)`):

1. If `0x005757f0()` then `0x00574430(...)` returns true, the flag at `+0xb1`.
2. Otherwise, if `+0x61` is set, the flag at `+0xb2`.
3. Otherwise the flag at `+0xb3`.

When the chosen flag is set, the handler gets the local player and the player's pet from `0x00c66ad0()+0x8c` (`+4`, then `+0xc`; and `+8`, then `+0xc`) and drops the result unless the source or the target is one of them. When the flag is clear, every result goes on.

- C18: Original executable behaviour statically verified. C2: ORIGINAL CLIENT VERIFIED for the three-way choice and the player-or-pet filter. C15 `found`.
- Reconciliation: [hit-reaction-pipeline.md § D-NY9b](../../../reverse-engineering/findings/hit-reaction-pipeline.md#d-ny9b-combatqueue-oneffectresults) places playerOnlySCT at queue `+0xc`. The read here is consistent with `+0xc` being a pointer to the settings object, and the three bytes being one playerOnlySCT setting per context. Which context each byte is (for example in a group, in PvP, or solo) depends on what `0x00574430` and `+0x61` test. C2 for the context names: UNRESOLVED. Next step: decompile `0x005757f0`, `0x00574430` and find the writer of `+0x61`. C15 `not-searched-exhaustively`. [combat-log-missing-ability.md](../../../reverse-engineering/findings/combat-log-missing-ability.md) line 59 says 'tracked target' where this read says pet; the second slot of the `0x00c66ad0()+0x8c` object is UNRESOLVED (next step: name the field at `+8` of that object).
- Server consequence (STRONGLY INFERRED): with the gate on, results between two NPCs never reach this client's floating text, whatever the server sends. A result that names the player or the pet as source or target passes the gate.
- The gate drops results before AbilityID is read. The handler then continues only when AbilityID > 0 and walks the per-stat list (StatID, Delta, DamageCode). C2 ORIGINAL CLIENT VERIFIED.

## 2. Q6: facing updates during a running sequence

The remote entity filter's output function `0x00e81dc0` (USGWAvatarFilter, BWFilter.cpp assert at line 0x213) runs per output tick with the current time:

- It runs when the newest sample (slot 0) is newer than the previous (slot 1) and `now` is later than the newest sample's time. It writes the previous sample's position and yaw plus the output frame's damped rates times `now - slot0.Time`, per [remote-yaw-filter.md](remote-yaw-filter.md) lines 46 and 54-63 (the damping is in its Q2).
- It writes position to `entity+0xdc`, velocity to `+0xf4`, yaw to `+0xec`, pitch to `+0xe8` and the physics byte to `+0x58`, bracketed by entity vfuncs `+0x170` and `+0x174` (offsets as in [remote-yaw-filter.md](remote-yaw-filter.md) lines 54-63; the AActor layout is STRONGLY INFERRED there).
- It reads no animation, Kismet or ability state. There is no branch that holds the yaw while a sequence runs.

Answer to Q6, filter layer: a facing update shows in the entity's yaw one row later (the drawn yaw is the previous row's yaw plus rate times elapsed time) and is not held while a Kismet sequence or an animation is running. The filter does not wait.

- C18: Original executable behaviour statically verified. C2: ORIGINAL CLIENT VERIFIED (filter layer only). C15 `found` (binary: `0x00e81dc0`; the input side `0x00e81970` is covered in [remote-yaw-filter.md](remote-yaw-filter.md)).
- Whether the **visible pawn** snaps or blends after the entity's direction changes is decided downstream of the filter, in the pawn's rotation and turn-in-place code: see [humanoid-turn-in-place.md](humanoid-turn-in-place.md) (`0x00e8dd40`) and [movement-rotation-integration.md](movement-rotation-integration.md). There, the `SGWAnim_TurnInPlace` node plays a turn clip only when the yaw accumulated while stationary passes 90 degrees, the `SGWAnim_AimOffset` nodes twist the upper body, and every cooked TurnInPlace node has `bDelayBlendOutToPlayAnim = True`, so a playing one-shot delays the turn node's blend-out rather than the yaw itself. C2 for "blends, does not wait": STRONGLY INFERRED (C18 Strongly inferred, joining this read with those docs). What `+0x170` and `+0x174` do is UNRESOLVED; next step: resolve them on the entity vtable with Ghidra `VT:`. C15 `not-searched-exhaustively`.
- A `SeqAct_Interp` (matinee) inside a script, such as #1107 in Effect_Target or #1103 in Death, could own the pawn's rotation while it plays. None of the scripts read in section 3 binds the pawn's rotation in an Interp track as far as the parser shows; this was not checked track by track. C2 UNRESOLVED; next step: dump the InterpData groups of #1103 and #1107. C15 `not-searched-exhaustively`.

## 3. NPC attack script timing

### 3.1 Which scripts

The seed join (`db/resources/`: `entity_templates` to ability sets, `abilities`, `npc_ability_presentation`, `items_event_sets`, `event_sets_sequences`, `sequences`) found only four scripts reachable from the 223 combat templates: `EngageMusicSystem_Default` (140), `Death` (140), `KIS-SA_Effect_Target` (1) and `KIS-SA_Effect_Source` (1). `EngageMusicSystem_Default` is a music script, not an attack script; it is read in [engage-music.md](engage-music.md) (export #2587) and has no row in 3.2. The seeds are a later reconstruction, so the bindings tables (`bindings-*.md`) were used as well. Together they name fewer than 15 attack-related scripts, so the ten below were read. Not read, bound in `sequences.sql` but not shown to be reached by an NPC attack set: `KIS-SA_Deployable_Source`, `KIS-SA_Deployable_Target`, `KIS-SA_Charge_Source`, `KIS-SA_Channel_Source`, `KIS-SA_Buff_Target`, `KIS-SA_Beam_Source_Generic`. C15 `not-searched-exhaustively`. NM-A07 already read `Sing_Source`, `Burst_Source` and `Melee_Source`; this doc reads the targets and the rest.

C18 for the roster: Current Cimmeria implementation (seeds). C2: CURRENT CIMMERIA IMPLEMENTATION. Scripts used by retail NPCs but not bound in the seeds cannot be listed from this tree: C15 `not-searched-exhaustively` for the retail roster.

### 3.2 Per-script table

All in `KIS-abilities_human.upk` unless noted. "Delay" lists `SeqAct_Delay` exports and their `Duration` (unset means fed by a variable or the 1.0 s default). Every row: C18 Original client asset verified, C2 ORIGINAL CLIENT VERIFIED, C15 `found` for the values, tree = QA CookedPC.

| Script (export) | Delay | ImpactTime | SpeedSoundDelay | AnimNotify | Other timing |
|---|---|---|---|---|---|
| `KIS-SA_Effect_Source` (#2610) | #868 3.0, #869 0, #870 2.0, #871 0.01, #872 0, #873 0 | output exposed, not connected (#2421, #2468) | none | none | PlayOneShot #1390, #1391 EndTimeOverride 0.3, BeginTargetOverride 1.0; #1392, #1393 |
| `KIS-SA_Effect_Target` (#2611) | #874-#880 all 0.0 | output exposed, not connected | none | none | Interp #1107; PlayOneShot #1394-#1396 (#1396 bSearchAnimTree); EffectPulse, EffectRemoved |
| `KIS-SA_Beam_Source` (#2592) | #820 0.38, #821 0.10, #822 unset | output exposed, not connected (#2411, #2462) | none | none | PlayOneShot #1377, #1378; SeqVar_Float #2981 20.0, #2982 2.0, #2984 2.0 |
| `KIS-SA_Melee_Target` (#2613) | #884 unset | output exposed, not connected | none | none | PlayOneShot #1398, #1399 (bSearchAnimTree); 5 EffectPulse events; SeqVar_Float #3047 2.0 |
| `KIS-SA_Sing_Target` (#2620) | #899-#901 0.01, #902 0.8, #903 0.15, #904 0.0 | output exposed, not connected | yes: subsequence #2621 (GetDistance #1060, MathOperations #1306 Divide, Delay #905, SeqVar_Named #3423 `SpeedSound`) | none | CompareFloat #2285 (ValueB 1.0), #2286; PlayOneShot #1411, #1412 |
| `KIS-SA_Burst_Target` (#2597) | #836 0.15, #837 unset, #838 0.01, #839 unset | output exposed, not connected | yes, twice: #2598 and #2599 (Delays #840, #841; GetDistance #1048, #1049; MathOperations #1285, #1286 Divide; SeqVar_Named #3414, #3415) | none | CompareFloat #2270 (ValueB 1.0); PlayOneShot #1383-#1385; SeqVar_Float #3006 0.5, #3007 4.0 |
| `Death` (#2585) | #818 0.1, #819 2.4 | output exposed, not connected | none | none | Interp #1103; PlayOneShot #1360-#1371 (bSearchAnimTree; #1365, #1370 PriorityOverride 200); EntityDeath #2533, #2534 |
| `KIS-superAbilityGeneral` (#2623) | 18 Delays #923-#940, mostly 0 or 0.01; #929 0.33, #930 0.25 | yes (connected output, per [sound-propagation.md](sound-propagation.md) line 84) | none | none | PlayOneShot #1425-#1445; PlayRecoil #1475-#1492; GetDistance #1062; CompareFloat #2299 (2.0), #2300 (1.0) |
| `KIS-test_mob_lenny_attack1` (`KIS-abilities_tests.upk`) | none | none | none | none | PlayOneShot #1017; ActionEnd #1724 |
| `KIS-test_mob_lenny_death` (`KIS-abilities_tests.upk`) | none | none | none | none | PlayOneShot #1018; ActionEnd #1725; SeqEvent_Death #1764 |

`SpeedSoundDelay` reads the distance once when the subsequence starts, divides it by `SpeedSound`, waits that long, and then finishes. It does not track a moving listener. MathOperations reads as Divide only when the parser treats the package as version 444 (see [engage-music.md](engage-music.md) for the ByteProperty gotcha).

### 3.3 ImpactTime and AnimNotify

- **ImpactTime:** the name is in the name tables of `KIS-abilities_human`, `KIS-abilities_tests`, `KIS-Abilities`, and the asgard, commando, scientist and soldier ability packages. Of the scripts above, only `KIS-superAbilityGeneral` connects an Impact Time output (#2430; [sound-propagation.md](sound-propagation.md) line 84 lists the connected scripts). `Effect_Source`, `Beam_Source`, `Death` and every Target script above expose the output with no connection. C18 Original client asset verified; C2 ORIGINAL CLIENT VERIFIED; C15 `found`.
- **AnimNotify:** the name `animnotify` is absent from the name tables of `KIS-abilities_human`, `KIS-LogicModules`, `KIS-abilities_tests`, `KIS-Abilities` and the global package, and no AnimNotify class appears in any script's class histogram. No NPC attack script times anything off an animation notify; timing is Delay nodes and the ImpactTime output. C18 Not implemented in the inspected original build; C2 ORIGINAL CLIENT VERIFIED (absence); C15 `not-searched-exhaustively` (QA CookedPC only; absent in those five packages). Whether AnimSets in the character packages carry notifies used by native code was not searched: C15 `not-searched-exhaustively`.

## 4. U1: the SpeedSound value

### 4.1 Where it is defined

In the KIS packages, `SpeedSound` appears only as `SeqVar_Named` consumers:

- `KIS-LogicModules.upk` #1016 (WeatherSystem_Default) and #1039 (WeatherSystem_InteriorOnly).
- `KIS-abilities_tests.upk` #3655, #3656.
- `KIS-abilities_human.upk` #3412-#3427 (Sing, Burst, Deployable, GrenadeLauncher, Ground and work-in-progress ability scripts).

No ini file in the tree has `speedsound` or `speedofsound`. C15 `not-searched-exhaustively` (QA tree only). A name-table scan of all 5488 packages and maps (38 hits) found the definer: a `SeqVar_Float` with `VarName` `SpeedSound`, `FloatValue` **345.7080078125** and comment `UM/sec`, in each persistent map's `TheWorld.<Map>.Main_Sequence` (for example `Castle_CellBlock.umap` #161 and #170, `Harset.umap` #715).

| Defines SpeedSound = 345.708 (23 maps) | Consumers only, no definer (7 maps) |
|---|---|
| Beta_Site_Evo_1, C43485_CellBlock, C55124_CellBlock, C57050_CellBlock, C58674_CellBlock, C60130_CellBlock, C62429_CellBlock (2 vars), C63682_CellBlock (2), Castle, Castle_CellBlock (2), Dakara_E1, Harset, Harset_CmdCenter, Ihpet_Crater_Dark, Ihpet_Crater_Light, Lucia, Menfa_Dark, Menfa_Light, Omega_Site, Omega_Site_CmdCenter, Sewer_Falls, SGC_W1, Tollana | Cimmeria_Lab1, Dakara_E1_StoryRm, Harset_Market, Harset_StorageRm, SGC, SGC_W1-00000002 (6 consumers), Tollana_Curia |

The consumers on the 7 maps come from the WeatherSystem_Default_Seq prefab.

- **U1 finding:** the only definition of SpeedSound in the QA tree is a per-map Kismet level variable, 345.708 on every map that defines it; that ability sequences read it is STRONGLY INFERRED (same name), not shown. It is not an ini key and not set per sound or per ability. C18 Original client asset verified; C2 ORIGINAL CLIENT VERIFIED for the definition; C15 `found` for the map variable; `not-searched-exhaustively` for the 'not an ini key, not per sound' negatives (QA CookedPC only).

### 4.2 What the value means

The comment says `UM/sec` (Unreal units per second). At 100 UU to the metre ([collision-radii.md](collision-radii.md) convention, also used in `navmesh-build-pipeline.md`), 345.708 UU/s is about 3.46 m/s. The SpeedSoundDelay therefore waits distance / 345.708 seconds: about 2.89 s for a target 10 m away. 345.708 is close to the speed of sound in metres per second (about 343 m/s), so the designer most likely typed m/s into a UU/s field, which makes sound 100 times slower than meant (the intended delay at 10 m would be about 0.029 s).

- C18 Strongly inferred; C2 STRONGLY INFERRED. This is a candidate cause for NID 24 ("sound too late") on Sing and Burst hits at range. The candidate holds only if the ability sequences resolve to 345.708.

### 4.3 What is still open

- Whether ability sequences, which the client instantiates from packages at runtime, resolve `SeqVar_Named` against the level's `Main_Sequence`. If they do not, the Divide reads 0 and the result depends on how MathOperations handles a zero divisor. C2 UNRESOLVED. Next step: in Ghidra, find the ability-sequence instantiation and the named-variable resolver (`SeqVar_Named` lookup); or, in the lab, read the Delay's duration on a Sing hit at a known distance. C15 `not-searched-exhaustively`.
- What happens on the 7 maps with no definer (divide by zero or unset). C2 UNRESOLVED; same next step.
- The Editor-download tree was not read; it may hold the uncooked maps with the same variable. C15 `not-searched-exhaustively` for that tree.

### 4.4 NM-D18-RE: the named-variable resolver in SGW.exe

Read with headless Ghidra (`tools/re/ghidra-headless/Probe.java`, `IF:` and `X:` tokens; the decompiler gave no usable output here, so this is from disassembly).

- **No native SpeedSound.** The string `SpeedSound` is absent from `SGW.exe` as ASCII and as UTF-16, so native code does not set or override the value; the map variable of § 4.1 is the only source. C18 Original client asset verified; C2 ORIGINAL CLIENT VERIFIED; C15 `found` (whole-binary string scan).
- **The resolver is `0x006c92f0`.** Ghidra names it `USequenceVariable_StaticClass`; that name is wrong. Given a `SeqVar_Named` (class cached at `0x01ee32a4`, registered by `0x006a6d00`; `FindVarName` at `+0x94`/`+0x98`, expected type at `+0x90`), it returns at once if the expected type or the name is unset. Otherwise it takes the variable's `ParentSequence` (`+0x44`) and calls `0x006c7850` on it with the name and a non-recursive flag. If that sequence holds a variable of that name, the first one found is added to the link (`0x005602a0`) and the search stops. If not, it moves to that sequence's own `ParentSequence` and repeats until the chain ends. C18 Original client asset verified; C2 ORIGINAL CLIENT VERIFIED (instruction read `0x006c92f0`..`0x006c9401`).
- **So a named variable resolves only through its own ancestors.** The lookup climbs `+0x44`; it never searches sibling sequences, other packages or the level unless the level's `Main_Sequence` is an ancestor. `GetRootSequence` (`0x006c57d0`, the same `+0x44` walk) is not used by the resolver.
- **Who calls it.** Only `USequence__vfunc_96` (`0x006c95d0`, call at `0x006c9b95`; slot 96 of the `USequence` vtable `0x01854a84`, data ref `0x01854c04`; `UUISequence__vfunc_96` `0x0062e8c0` chains to it). The pass collects every `SeqVar_Named` and every variable of the class cached at `0x01ee3294` (probably `SeqVar_External`, which goes to `0x006ac4a0` instead) from the sequence's objects (`+0xc8`/`+0xcc`), removes them from every op's variable links (`+0xa4`/`+0xa8`, 0x40-byte entries), and resolves each again. C2 ORIGINAL CLIENT VERIFIED for the call shape; that slot 96 is the stock UE3 named-variable relink pass is STRONGLY INFERRED (behaviour matches; no symbol).
- **What this means for SpeedSound.** The KIS ability packages hold `SpeedSound` consumers only (§ 4.1). A `SpeedSoundDelay` subsequence therefore links to 345.708 only if, when slot 96 runs on it, its `ParentSequence` chain reaches a sequence that holds the map variable, that is, if the client parents the runtime ability-script instance under the level's `Main_Sequence` (or a sequence below it that the level owns). Whether it does was not found. C2 UNRESOLVED. If it does not, the Divide's `SpeedSound` link stays empty and MathOperations uses its own default for that operand (not read). C2 UNRESOLVED.
- **Lead, not a finding.** `0x00f86f60` (SGW-range code, referenced only as data from `0x01a268ac` and `0x01a315ac`, both probably vtable slots) tests objects against the `SeqVar_Named` class and reads `FindVarName` (`+0x94`) before calling `0x00f86e40`. It may be where SGW copies or instances ability sequences and fixes up their named variables. Not read further. C2 UNRESOLVED; C15 `not-searched-exhaustively`.
- **Where the death script stands.** `Death` (#2585) has no `SpeedSoundDelay` (§ 3.2 table): its sounds (`PlaySound` #1499 with the cue taken from the hook's string #3815, and `PlaySound` #1496 `VOX Hit`, per `docs/reverse-engineering/findings/death-kismet-graph.md`) fire with the death one-shots on `Switch` #2100. The script's only Delays are #818 and #819 (section 3.2 lists 0.1 s and 2.4 s; `death-kismet-graph.md` item 4 gives #818 = 2.4 s; the sources disagree, UNRESOLVED); where they sit relative to the two `PlaySound` nodes was not re-read here. Distance does not delay the death sound. C18 Original client asset verified; C2 ORIGINAL CLIENT VERIFIED (structure, cited finding).

**U1 after NM-D18-RE:** SpeedSound is 345.708 UU/s wherever it is defined (§ 4.1), no native code sets it, and the resolver can only find it through the ability sequence's parent chain. Whether the ability sequences reach the map's `Main_Sequence` is still open, so "the late NID 24 sound is the 345.708 delay" stays STRONGLY INFERRED at most. The cheapest test is lab row D18-L1 ([sound-propagation.md](sound-propagation.md) § 5) or a logging breakpoint on `0x006c93cf` (the found branch) and `0x006c93be` (chain exhausted) while a Burst NPC fires.

## 5. Open items and next steps

| Item | C2 | Next step |
|---|---|---|
| Who flushes the CME pending-emit list at `system+0x14`, and how often | UNRESOLVED | xrefs of `0x0054c900`; or an x64dbg logging breakpoint on the delivering vfunc |
| Which context each playerOnlySCT byte (`+0xb1`, `+0xb2`, `+0xb3`) belongs to | UNRESOLVED | decompile `0x005757f0`, `0x00574430`; find the `+0x61` writer |
| Pawn snap or blend after a filter yaw write; vfuncs `+0x170`, `+0x174` | STRONGLY INFERRED (blend) | resolve the vtable slots; lab check of a remote NPC turning mid-attack |
| Interp tracks in #1103 and #1107 owning rotation | UNRESOLVED | dump the InterpData groups |
| Named-variable resolution of `SpeedSound` from ability sequences; the 7 maps with no definer | UNRESOLVED (resolver read: it climbs `ParentSequence` only, § 4.4) | whether the ability-script instance is parented under the level: read `0x00f86f60`/`0x00f86e40`, or a logging breakpoint on `0x006c93cf`/`0x006c93be`, or lab row D18-L1 |
| Retail NPC script roster beyond the seeds | UNRESOLVED | another client build, or retail captures if any are found |

## Acceptance

- **A26b-1:** each item is answered or left UNRESOLVED with an address or a package path (sections 1-3 and the table in section 5).
- **A26b-2:** U1 carries its next step: the QA tree defines SpeedSound as 345.708 UU/s per map (section 4.1); whether ability sequences resolve it is open (section 4.3).
