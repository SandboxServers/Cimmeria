# Client creature animation and stance path (NX-07)

> **Campaign**: [npc-combat-v1-1](../../analysis/npc-combat-v1-1/README.md), packet NX-07
> **Date**: 2026-11-28
> **Sources**: `SGW.exe` from the owner's QA client (`..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is the matching cooked tree), static analysis only. No client file was copied into the repo, and no debugger was attached to a running client.
> **Tools**: headless Ghidra 12.0.4 with [`tools/re/ghidra-headless/Probe.java`](../../../tools/re/ghidra-headless/README.md) (`D:`, `X:`, `S:`, `FNSUB:`, `RE:` and `PREVFN:` tokens) against the analyzed `SGW` project, read-only.
> **Related**: [npc-attack-presentation.md](npc-attack-presentation.md) (`BSF_InCombat` and the `onSequence` path), [animation-system.md](animation-system.md) (the CME anim node classes), [reference-npc-presentation.md](reference-npc-presentation.md) (the BodyComponent model and the Jaffa stance table), [scavdog-combat-assets.md](scavdog-combat-assets.md) (the ScavDog AnimTree and its one stance), [state-flag-broadcast.md](state-flag-broadcast.md).

## Summary

The client does not choose one AnimSet per stance. `UpdateCombatStanceWeaponSet` (`FUN_00e7b4c0`) empties the pawn mesh's AnimSets and then adds the AnimSet of **every** `BodyStances[]` entry whose three keys match the pawn's three stance bytes, where 0 on either side is a wildcard. The three bytes are: in combat or not (from `BSF_InCombat`), within melee range of the current target or not (from `onMeleeRangeUpdate` and the target distance), and the weapon category (from `BeingAppearance`; the meaning is STRONGLY INFERRED, U9). So `BSF_InCombat` does switch an NPC's stance, but only if its BodySet has entries keyed on `Combat`. A body with one stance entry gets the same AnimSet either way.

A stance only decides which AnimSets are loaded. It never renames the sequence an AnimTree node plays. README F5 lists one AnimSet for the Straegis Titan, holding both its `s` and `D` sequences (STRONGLY INFERRED, U8), so `BSF_InCombat` cannot swap `sIdle1` for `DIdle1` on it. README F11 (a), "the `D` set is the client's combat stance selected by `BSF_InCombat`", is therefore not supported by the native stance code unless the BodySet references a second AnimSet (U8). Hypothesis (b) is not proven either: the exe has no prefix or health-phase logic, and whatever selects the `D` names lives in the Titan's AnimTree, its KIS or script data.

`SGWAnim_SequenceListPlayer` plays the full FNames in its own `Sequences` list through the engine `SetAnim` path. It has no prefix logic, so an `s`-prefixed name plays whenever it is in a loaded AnimSet. The native class behind the generic KIS `PlayOneShot` action is a stub; its behaviour is UnrealScript and was not traced here. BlendBySpeed reads the owner actor's `Velocity`. Whether the client's server-driven NPC movement writes that `Velocity` was not found statically.

## Evidence classes

Every row below carries one of the six classes from the campaign spec: ORIGINAL CLIENT VERIFIED (`SGW.exe`, function address cited), EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED and UNRESOLVED.

## 1. How the client picks AnimSets from `BodyStances[]` (question 1)

### 1.1 The three stance bytes on the pawn

| Byte | Written by | Value | BodyStances key it is matched against | Class |
|---|---|---|---|---|
| `pawn+0x3d0` | `FUN_00e79fc0` | `1` when `FUN_00dff430(gameBeing)` is true, else `2`; `2` when there is no GameBeing | `Combat` | ORIGINAL CLIENT VERIFIED |
| `pawn+0x3d1` | `FUN_00e79fc0` | `1` when `FUN_00dff880(gameBeing)` is true, else `2` | `MeleeDistance` | ORIGINAL CLIENT VERIFIED |
| `pawn+0x3d2` | `CompositedAppearanceProxy::ApplyToPawn` (`FUN_00ec0840`), from proxy `+0x34` (default 4), driven by `BeingAppearance` ([animation-system.md](animation-system.md)) | weapon category | `Weapon` | ORIGINAL CLIENT VERIFIED (the write from proxy `+0x34`); the meaning "weapon category" is STRONGLY INFERRED (U9) |

- **`FUN_00dff430`** returns `(gameBeing+0x158 & 0x08) != 0`. `gameBeing+0x158` is `bStateField`, and `0x08` is `BSF_InCombat` ([state-flag-broadcast.md](state-flag-broadcast.md)). So `pawn+0x3d0` is 1 in combat and 2 out of combat. That matches the Jaffa table, where `Hand2Hand` has `Combat = 1` and `Relaxed` has `Combat = 2` ([reference-npc-presentation.md](reference-npc-presentation.md)). **ORIGINAL CLIENT VERIFIED.**
- **`FUN_00dff880`** takes the pawn (`gameBeing+8`). It returns 1 only when `pawn+0x3b4 == 0`, an actor at `pawn+0x3b0` (or else `pawn+0x3ac`) exists and is not the pawn itself, and the squared distance between their locations (`+0xdc..+0xe4`) is at most `gameBeing+0x150` squared. Otherwise it returns 0. **ORIGINAL CLIENT VERIFIED.** What `pawn+0x3ac`, `+0x3b0` and `+0x3b4` hold (target, focus or interaction actor) is **UNRESOLVED**; target or focus is STRONGLY INFERRED from the distance test.
- **`gameBeing+0x150` is the melee range.** `onMeleeRangeUpdate` (client method 22, `INT32 range`, [client-method-dispatch-table.md](../../protocol/client-method-dispatch-table.md)) is handled by `FUN_00e01b80`. It reads the `range` property (assert text `aEvent->getProperty( "range", meleeRange )`, `.\Src\GameBeing.cpp` line `0x2a4`) and stores `(int)(range * 100.0)` (`DAT_018cad90`, `BW_TO_UE3_SCALE`) as a float at `this+0x150`. **ORIGINAL CLIENT VERIFIED.** This resolves the meaning of `MeleeDistance`, which [scavdog-combat-assets.md](scavdog-combat-assets.md) left UNRESOLVED: `1` = the target is inside the server-sent melee range, `2` = it is outside, `0` = either.
- The RE scan found no other writers of `pawn+0x3d0` or `+0x3d1`. **ORIGINAL CLIENT VERIFIED** (instruction scan; a computed-offset write would not show).

**Correction to [animation-system.md](animation-system.md).** That doc calls `entity+0x3D0` a "3-char stance code" from `AnimMap.xml`. It is three independent bytes (combat, melee distance, weapon), and each one is matched separately against the three `BodyStances` keys. The TransitionByStance tick's read of `+0x3D0` is consistent with this, but its lookup table was not re-traced here. The chapter needs a reconciliation note; this packet does not edit it. address-map.md:1030 (`0x00e968d0`) carries the same "3+3 char code" reading of `+0x3d0` and needs the same reconciliation. address-map.md:1063 (`0x00e92350`) calls `+0x3d2` a posture enum, which conflicts with address-map.md:944 (U9). This packet edits neither.

### 1.2 The filter

`FUN_00e7b4c0` (`UpdateCombatStanceWeaponSet`, named `GameBeing_UpdateCombatStanceWeaponSet` in address-map.md:944, `this` = pawn) does the following. **ORIGINAL CLIENT VERIFIED.**

1. It returns at once unless `pawn+0x34c` (the main `SkeletalMeshComponent`) and `pawn+0x3c0` (the BodySet) are both set.
2. It calls `FUN_00e79fc0(pawn, gameBeing)` to refresh bytes `0x3d0` and `0x3d1`.
3. It empties the mesh's AnimSets array (`mesh+0x2f8`, count at `mesh+0x2fc` set to 0).
4. It walks the BodySet's stance array (`bodyset+0x54`, count `+0x58`, 8-byte entries `{Combat, MeleeDistance, Weapon, pad, AnimSet*}`). For each entry it checks `pawn[0x3d0+i] == entry[i]`, or that either value is 0, for i = 0..2. If all three keys match, it adds the entry's AnimSet with a TArray AddUnique (`FUN_005602a0`). **Every matching entry is added.** This is a union, not a single choice.
5. It repeats steps 3-4 for each component mesh in `pawn+0x444` (count `+0x448`), resolved through `FUN_01101e40(pawn+0x430, …)` and `FUN_0055c820`. Their stance arrays are at `+0x24`, with the count at `+0x28`.
6. Unless `mesh+0x380 & 0x40000` is set, it calls `FUN_00608320(mesh)`. That function bumps `mesh+0x364` and makes a virtual call (`+0x118`) on the AnimTree at `mesh+0x2a0`. This is STRONGLY INFERRED to be the AnimSets-changed re-resolve, which rebinds each sequence node's `AnimSeqName` against the new AnimSets.

### 1.3 What triggers a re-filter

| Caller | When | Class |
|---|---|---|
| `GameBeing::onStateFieldUpdate` (`FUN_00e01c90`, address-map.md:456, call at `0x00e01df5`) | only when bit `0x08` (`BSF_InCombat`) changed and the pawn exists | ORIGINAL CLIENT VERIFIED |
| `FUN_00dff930` (call at `0x00dff969`) | polled; it recomputes `FUN_00dff880` and re-filters only when the result differs from the cached byte at `gameBeing+0x154`. It is registered as a handler in the GameBeing event-registration function `FUN_00e02ab0` (via `FUN_00e04360`) and is also referenced from `FUN_00e02c00` | ORIGINAL CLIENT VERIFIED (the handler's event and tick rate are UNRESOLVED) |
| `CompositedAppearanceProxy::ApplyToPawn` (`FUN_00ec0840`, call at `0x00ec097a`) | when a `BeingAppearance` is applied | ORIGINAL CLIENT VERIFIED |
| Two calls at `0x00d3ecd9` and `0x00d3ecff` | they sit after `FUN_00d3eba0`, a Flash UI helper; the containing function is not defined in the project | UNRESOLVED |

**Answer to question 1.** The server selects the stance with three inputs: `BSF_InCombat` in `onStateFieldUpdate` (method 19), the melee range in `onMeleeRangeUpdate` (method 22) combined with the client's own target distance, and the weapon category from `BeingAppearance` (meaning STRONGLY INFERRED, U9). `BSF_InCombat` switches an NPC between stances only when its BodySet has stance entries with a non-zero `Combat` key. With a single `Combat = 0` entry (the ScavDog's `BodyStances[0] = {0, 0, 0}`), the same AnimSet is loaded in both states. **ORIGINAL CLIENT VERIFIED** (mechanism); per-creature results depend on each BodySet's stance rows.

### 1.4 Consequences for Cimmeria

- **CURRENT CIMMERIA IMPLEMENTATION.** The server never sends `onMeleeRangeUpdate`. The name appears only in `crates/wire/src/names/defs/client.rs` and the generated wire-log decoder, and [player-ghost-aoi-cascade.md](../../architecture/player-ghost-aoi-cascade.md) records that the cascade omits it. So `gameBeing+0x150` keeps its constructor default, and that default is **UNRESOLVED**. If it is 0, `FUN_00dff880` is true only at zero distance, so `pawn+0x3d1` stays 2. A stance entry with `MeleeDistance = 1` (for example Jaffa `StaffMelee`) would then never load on an NPC, and a `MeleeDistance = 2` entry would always load. STRONGLY INFERRED; a lab memory read of `gameBeing+0x150` on an NPC would settle it. EARLIEST LEGACY DATA: `SGWBeing.createOnClient` sent `onMeleeRangeUpdate` when `meleeRange != 0` (`deprecated/python/cell/SGWBeing.py:509-510`, quoted in player-ghost-aoi-cascade.md:418-421); whether any mob template carried a non-zero `meleeRange` was not checked.
- **CURRENT CIMMERIA IMPLEMENTATION.** `crates/cell-combat/src/cell/service/npc_ai/combat_stance.rs` sets `BSF_InCombat` while an NPC is Fighting ([npc-attack-presentation.md](npc-attack-presentation.md)), so byte `0x3d0` does reach 1 on witnesses.

## 2. One-shot animations and `SGWAnim_SequenceListPlayer` (question 2)

| Fact | Evidence | Class |
|---|---|---|
| `SGWAnim_SequenceListPlayer` keeps a `Sequences` array of 12-byte entries `{flags, FName}` at `this+0x11c` (count `+0x120`) | `FUN_00e96140` asserts `Sequences.Num()>0` (`.\Src\SGWAnim_SequenceListPlayer.cpp` line `0x25`); `FUN_00e96200` asserts the same at line `0x38` | ORIGINAL CLIENT VERIFIED |
| `FUN_00e96140` (`SGWAnimSequenceListPlayer_PlayNextSequence`, address-map.md:1105; its only reference is a data pointer at `0x019e6ea8`, a vtable or native table) calls the node's virtual `+0x13c` with `Sequences[0]`'s FName (the AnimNodeSequence `SetAnim` slot) and then starts play with `UAnimNodeSequence__vfunc_67` (`PlayAnim`, loop flag = entry bit 1, rate 1.0) when the bound name equals the requested one. The address map says this function advances the index and loop counter; re-check whether it plays `Sequences[0]` only on the first call (UNRESOLVED). | decompile | ORIGINAL CLIENT VERIFIED (the call sequence); STRONGLY INFERRED (slot names, from UE3 3004 layout); UNRESOLVED (that the played entry is always `Sequences[0]`, see the address-map.md:1105 wording) |
| `FUN_00e96200` (`SGWAnimSequenceListPlayer_StartSequenceList`, address-map.md:1106; data pointer at `0x019e6f1c`; it reads a stack argument, so it is STRONGLY INFERRED to be an `exec` native) does the same through `UAnimNodeSequence__unknown_008027d0` with the first entry's FName | decompile | ORIGINAL CLIENT VERIFIED |
| Neither function inspects the name's characters. A name plays if `SetAnim` finds it in the mesh's loaded AnimSets; the `s` or `D` prefix has no meaning to the node | decompile of both functions | ORIGINAL CLIENT VERIFIED |
| What fills `Sequences` (the KIS action, UnrealScript or the AnimTree default) | the native code only reads it | UNRESOLVED |
| `USeqAct_PlayOneShot` has no native behaviour: its `vfunc_0` (`0x00dc8b80`, vtable slot at `0x019ccfe4`) is a stub, and no native `exec` function for it exists. The class name string (`0x019cb708`) and RTTI (`0x01e51954`) have no code references | `FNSUB:OneShot`, `X:` | ORIGINAL CLIENT VERIFIED |
| So the node that plays a KIS one-shot is chosen in UnrealScript (`SGWGame.u` `SeqAct_PlayOneShot`), not in `SGW.exe` | follows from the row above | STRONGLY INFERRED |
| The engine's by-name one-shot natives each need a matching node in the AnimTree: `UAnimNodeSlot_execPlayCustomAnim` (`0x00524c80`) needs an `AnimNodeSlot`, and `UAnimNodeCrossfader_execPlayOneShotAnim` (`0x00686010`) needs an `AnimNodeCrossfader` with two children (it checks the child count `== 2` before it plays) | decompile | ORIGINAL CLIENT VERIFIED |
| The ScavDog tree has no `AnimNodeSlot` or Crossfader, but it has a `SequenceListPlayer` named `Playback` ([scavdog-combat-assets.md](scavdog-combat-assets.md)). This suggests CME routed one-shots through `SequenceListPlayer`, not through slots | asset structure plus the natives above | STRONGLY INFERRED |

**Answer to question 2.** The native side decides only this much: `SequenceListPlayer` plays whatever full names are in its `Sequences` list (it does play `s`-prefixed names, as it plays any name in a loaded AnimSet), and it needs no `AnimNodeSlot`. Which node the generic KIS `cAnimOneShot` or `sAnimOneShot` targets is decided in script, and it is **UNRESOLVED** from the exe. The next step is a `cimmeria-upk` dump of `SeqAct_PlayOneShot` in `SGWGame.u`, which would show whether it searches the tree for a `SequenceListPlayer`, a slot, or a node by `NodeName`.

## 3. A skeletal mesh with no AnimSet (question 3, for NX-06)

| Fact | Class |
|---|---|
| For a body like Horden (no AnimSet and no AnimTree, README F2), `FUN_00e7b4c0` still empties `mesh+0x2f8` and then adds nothing. Its stance entries can carry no AnimSet. Nothing in the stance path faults on that | ORIGINAL CLIENT VERIFIED (the path); the Horden BodySet's stance rows were not read here |
| With no AnimTree (`mesh+0x2a0 == 0`) and no AnimSets, the engine skins the mesh in its reference pose (the bind pose stored in the SkeletalMesh). No code in the stance path substitutes a fallback animation | STRONGLY INFERRED (UE3 3004 `USkeletalMeshComponent` semantics; the mesh tick's null-tree branch was not decompiled) |
| No CME code was found that hides, skips or replaces a mesh that has no animation | UNRESOLVED (absence of a search hit, not a proof) |

**Answer to question 3.** The mesh renders, static, in its reference pose. STRONGLY INFERRED; a lab screenshot of a spawned Horden would confirm it.

## 4. BlendBySpeed and NPC velocity (question 4)

| Fact | Evidence | Class |
|---|---|---|
| `UAnimNodeBlendBySpeed` gets its speed from `vfunc_96` (`0x00684c90`): through `node+0x3c` (SkelComponent) and `+0x4c` (Owner), it returns the length of the owner's `Velocity` (`actor+0xf4..+0xfc`), or of `Acceleration` (`+0x100..+0x108`) when `node+0xfc` bit 0 (`bUseAcceleration`) is set. With no owner it returns the cached `node+0xdc` | decompile | ORIGINAL CLIENT VERIFIED |
| `vfunc_72` (`0x00684b50`, TickAnim) picks the child from the constraint array at `node+0xf0` with hysteresis `node+0xec`, switches with `SetActiveChild` (virtual `+0x17c`) using the blend-up and blend-down times at `+0xe4` and `+0xe8`, then ticks the BlendList base | decompile | ORIGINAL CLIENT VERIFIED |
| So the Idle, Walking and Running children follow the NPC pawn's `Velocity` magnitude, and nothing reads the server's movement messages directly | follows from the rows above | ORIGINAL CLIENT VERIFIED |
| Whether the client's handling of server position updates for an NPC writes the pawn's `Velocity` (UE3 physics deriving it from the move, or a CME interpolator setting it), or leaves it at 0 | no writer of `+0xf4` on an SGW pawn was identified in this pass | UNRESOLVED |

**Answer to question 4.** Yes, when the pawn's `Velocity` is non-zero: the node does not care where the velocity comes from. Whether server-driven NPC movement produces a non-zero `Velocity` is **UNRESOLVED**. A lab `client_mem_read` of `pawn+0xf4` on a walking NPC, or a colo observation of whether walking NPCs blend into their walk loop, would settle it.

## 5. Verdict on README F11 (question 5)

| Point | Class |
|---|---|
| The Titan's `s` and `D` sequences are all in one AnimSet, `StraegisTitan_Anim` (README F5) | STRONGLY INFERRED (README F5 lists one AnimSet export; the sequence names come from the name table and the BodySet's stance rows were not read, U8) |
| The stance code loads or unloads whole AnimSets and never rewrites a node's sequence name (§1.2). With one AnimSet, every stance the Titan's BodySet can match loads the same set, so `BSF_InCombat` cannot turn `sIdle1` into `DIdle1` | ORIGINAL CLIENT VERIFIED (mechanism); the single-AnimSet premise is STRONGLY INFERRED |
| The Titan AnimTree's three sequence nodes (Idle, Walking, Running) each hold one fixed `AnimSeqName`; they do not swap names when the stance changes. Which names they hold decides whether the Titan idles in `s` or in `D` | STRONGLY INFERRED (per-node names not read in this packet; NX-04 reads them) |
| No prefix, health-threshold or phase logic for `D` names exists in the native anim code read here (`FUN_00e7b4c0`, the SequenceListPlayer natives, BlendBySpeed, BlendByPosture `FUN_00e92350`) | ORIGINAL CLIENT VERIFIED (for these functions) |

**Verdict.** Hypothesis (a) as stated, "`D` is the combat stance selected by `BSF_InCombat` and needs no server mechanic", is **not supported unless the BodySet references a second AnimSet (U8)**. It would require two stance entries with different AnimSets, and README F5 lists one AnimSet for the Titan (STRONGLY INFERRED, U8). Hypothesis (b) is **not confirmed** either. Whatever plays the `D` sequences (`DTransition`, `DMelee_FINAL`, `DRAttack_FINAL`) must name them explicitly: a KIS or `SequenceListPlayer` entry, a tree node, or script. The trigger is therefore a server-driven event, such as a sequence, a state change or a health-driven phase, not the passive stance. F11's meaning stays **UNRESOLVED**, with (a) unlikely in its passive form, pending U8. Two readings would settle it: NX-04's read of `BS_MOB_StraegisTitan`'s stance rows and AnimTree node names, and NX-05's read of the Straegis KIS for what names `DTransition`.

## 6. BlendByPosture cross-check

`FUN_00e92350` (`SGWAnimBlendByPosture_TickAnim`, address-map.md:1063; `node+0xf0` = pawn) maps `pawn+0x3d2` to a child: 1→2, 2→1, 3→3 or 4 (4 when `pawn+0x3d1 != 1`, so the staff splits on melee distance), 5→5, 6→6, 7→7, 8→8, any other value→0. It then calls `SetActiveChild` with a blend time from `FUN_00e90910` and ticks the BlendList base. **ORIGINAL CLIENT VERIFIED** for the child mapping. The address map names this function BlendByPosture and calls `+0x3d2` a posture enum (address-map.md:1063), while address-map.md:944 calls the same byte the weapon category written by `FUN_00ec0840`; the two entries disagree and this packet did not settle it. The staff reading is **STRONGLY INFERRED**: if `0x3d1` means melee and ranged, the staff weapon (3) is the one Jaffa category with both `StaffMelee` (`MeleeDistance = 1`) and `StaffRanged` (`MeleeDistance = 2`) stances.

## Unresolved

| # | Question | What would resolve it |
|---|---|---|
| U1 | What `pawn+0x3ac`, `+0x3b0` and `+0x3b4` hold in the melee test | decompile their writers on the SGW pawn class; or a lab memory read with an NPC targeting the player |
| U2 | The default of `gameBeing+0x150` when no `onMeleeRangeUpdate` arrives | the GameBeing constructor; or a lab memory read on a Cimmeria-spawned NPC |
| U3 | The event and rate that drive `FUN_00dff930` | decompile `FUN_00e04360` and the dispatcher it registers with |
| U4 | The two calls to `FUN_00e7b4c0` at `0x00d3ecd9` and `0x00d3ecff` | define the function there (`F:`) and decompile it |
| U5 | Which node `SeqAct_PlayOneShot` targets, and what fills `SequenceListPlayer.Sequences` | a `cimmeria-upk` dump of the script classes in `SGWGame.u` |
| U6 | Whether server-driven NPC movement sets the pawn's `Velocity` | a lab memory read of `pawn+0xf4` while an NPC walks; or trace the CME movement interpolator |
| U7 | The mesh tick's behaviour with a null AnimTree | decompile the `USkeletalMeshComponent` tick or update-skeleton path |
| U8 | The Titan's BodySet stance rows and AnimTree node names | NX-04 |
| U9 | Whether `pawn+0x3d2` is a weapon category or a posture enum (address-map.md:944 versus address-map.md:1063) | decompile `FUN_00e92350` children and the writer `FUN_00ec0840` consumers; or a lab read |

## Evidence trail

| Claim | Source |
|---|---|
| Stance filter and union | `FUN_00e7b4c0`, `FUN_005602a0` (AddUnique), `FUN_00608320` |
| Stance bytes | `FUN_00e79fc0`, `FUN_00dff430`, `FUN_00dff880`; `FUN_00ec0840` for `+0x3d2` |
| Melee range storage | `FUN_00e01b80`, `.\Src\GameBeing.cpp:0x2a4`, `DAT_018cad90`; method 22 in [client-method-dispatch-table.md](../../protocol/client-method-dispatch-table.md) |
| Re-filter triggers | `FUN_00e01c90` @ `0x00e01df5`, `FUN_00dff930` @ `0x00dff969`, `FUN_00ec0840` @ `0x00ec097a`, registration in `FUN_00e02ab0` |
| SequenceListPlayer | `FUN_00e96140` (`SGWAnimSequenceListPlayer_PlayNextSequence`, address-map.md:1105), `FUN_00e96200` (`SGWAnimSequenceListPlayer_StartSequenceList`, address-map.md:1106), `FUN_00e963b0` (StaticClass, `.\Src\SGWAnim_SequenceListPlayer.cpp`), `USGWAnim_SequenceListPlayer__vfunc_0` `0x00e960b0` |
| One-shot natives | `USeqAct_PlayOneShot__vfunc_0` `0x00dc8b80`; `UAnimNodeSlot_execPlayCustomAnim` `0x00524c80`; `UAnimNodeCrossfader_execPlayOneShotAnim` `0x00686010` |
| BlendBySpeed | `UAnimNodeBlendBySpeed` `vfunc_96` `0x00684c90`, `vfunc_72` `0x00684b50` |
| BlendByPosture | `FUN_00e92350` (address-map.md:1063) |
| Cimmeria never sends `onMeleeRangeUpdate` | grep of `crates/` (names table and generated decoder only); [player-ghost-aoi-cascade.md](../../architecture/player-ghost-aoi-cascade.md) |
