# How a creature AnimTree plays an Effect_Source one-shot

**TEST ONLY / NOT TESTED LIVE.** Everything here comes from static reads: headless Ghidra on `SGW.exe` and the cooked client packages. No lab run, no x64dbg, no live client. Lab row H-SD-AB (L3-H) tests the prediction in § 6.

> **Packet:** NY-54c (npc-combat v1-2), 2026-11-29. Settles NR-41b U1, U2 and U4 ([pru-scavdog-attack-anims.md](pru-scavdog-attack-anims.md) § 6).
> **Question:** how does `KIS-SA_Effect_Source` reach a creature's AnimTree? Can sequence 3100 (ScavDog) or 3120-3124 (V2 creatures) play its attack one-shot with server rows alone?
> **Method:** headless Ghidra 12.0.4 (`tools/re/ghidra-headless/Probe.java`, read-only) on `SGW.exe`. Python reads of the cooked packages with `tools/upk_parser.py`: 14 `KIS-*.upk`, the creature `MOB_*.upk` and `BS_*.upk` body sets, and the shipped script package `SGWGame\Content\FRScript\Engine.u`. This doc cites packages, exports, addresses and counts only. It copies no client file and no decompiled body.
> **Labels.** Every claim carries a campaign class and Lomiada's label:
> - A cooked export read is ORIGINAL CLIENT VERIFIED / Original asset verified.
> - A static decompile is ORIGINAL CLIENT VERIFIED (static) / Strongly inferred, because runtime behaviour needs a live trace before it is Original behavior verified.
> - A conclusion from both is STRONGLY INFERRED / Strongly inferred.

## TL;DR

- **The one-shot finds its node in a per-pawn name cache, and the BodySet fills that cache.** The PlayOneShot node lookup `FUN_00dcf220` checks the pawn's node cache at pawn+0x3fc first. It searches the AnimTree by name only when the op's `bSearchAnimTree` is set. `FUN_00e7b7c0` fills the cache, and only with the names in the pawn BodySet's `CachedNodeNames`. ORIGINAL CLIENT VERIFIED (static) / Strongly inferred.
- **Every `KIS-SA_Effect_Source` one-shot has `bSearchAnimTree` False.** The four ops #1389-#1392 leave it unset, and the class default is False. ORIGINAL CLIENT VERIFIED / Original asset verified.
- **ScavDog, Carnosaur, Rhinolion, Lenny and AMBRat cannot play the one-shot.** Their BodySets carry no `CachedNodeNames`, so their `Playback` node is never cached. The op finds no node, and with no node it plays nothing. No NVP changes the node name or the search flag. The fix is a client patch (D-NY9): add `CachedNodeNames = (Playback)` to the BodySet. A server-side script swap to a tree-searching one-shot is not ruled out (O5). STRONGLY INFERRED / Strongly inferred.
- **Twilla Tree (3123, 3124) can play it from server rows alone.** Its BodySet caches `PlaybackChooser` and `Playback`, but not `TopPlayback`, so only the lower half animates. STRONGLY INFERRED / Strongly inferred. **Superseded in part (NM-D21):** the socket component's own `CachedNodeNames` already caches `TopPlayback`; the block is the tree filter in the play op `FUN_00dcc570`/`FUN_00dcf220`. See [twilla-upper-half.md](../../analysis/npc-combat-master/re/twilla-upper-half.md) Step 1.
- **BattleWalker (70) could play a one-shot**, because it caches `Playback`. No sequence is seeded for it.
- **Ancient Drone (81) has no SequenceListPlayer at all**, so it needs a client patch.
- **H1 is refuted.** Missing mask nodes do not stop the one-shot. The mask pass runs after play starts and silently skips any node it cannot find. ORIGINAL CLIENT VERIFIED (static) / Strongly inferred.
- **U2 is resolved.** `SeqVar_Union` turns the string `'1'` into the int 1 with `_wtoi`. `SeqAct_Switch` then fires output link 0, which is "Link 1". ORIGINAL CLIENT VERIFIED (static) / Strongly inferred.
- **U4 is answered.** No cooked op has an empty mask list or a list that names only `PlaybackChooser`. The 691 ops that omit the property inherit the class default `(MaskChooser, TorsoBlender)`. ORIGINAL CLIENT VERIFIED / Original asset verified.
- **The corroboration matches the cache rule.** The Straegis Fighter and Beacon BodySets cache `Playback`, and the original Effect_Source one-shot rows target humanoid or Straegis trees. Every humanoid BodySet caches `Playback`. The Straegis Titan BodySet caches nothing, and its one-shot also shows nothing. ORIGINAL CLIENT VERIFIED / Original asset verified for the BodySet facts; STRONGLY INFERRED for the link.

## 1. Activation chain

`USeqAct_PlayOneShot` vtable `0x019ccfe4` (`PlayRecoil` follows at `0x019cd15c`). ORIGINAL CLIENT VERIFIED (static) / Strongly inferred.

| Slot | Address | Role |
|---|---|---|
| 0 | `0x00dc8b80` | stub, returns 1 (NX-07 U5 read only this one) |
| 81 | `0x00dcd0b0` | restart: when the node already plays this op's anim, restarts it through `FUN_00dcc470` |
| 84 | `0x00dcc570` | latent update / activation; returns 1 (done) when the timer at op+0x118 reaches 0 or below |
| 85 | `0x00dc8de0` | sets the finished flag (op+0x114 \|= 4) |
| 86 | `0x00dcc8c0` | fires an output link (array at op+0x98) |

### 1.1 Target resolve, `FUN_00dca410`

It reads the op's `Target` variable link.

- If the target object's class chain contains `ASGWGamePawn` (class getter `FUN_00e7bf80`, asserting in `SGWGamePawn.cpp`), the mesh is pawn+0x34c.
- Otherwise it takes the mesh through `FUN_0055c820` and `FUN_00d404b0`.

The mesh must have a non-null `Animations` tree (mesh+0x2a0). ORIGINAL CLIENT VERIFIED (static) / Strongly inferred.

### 1.2 Node lookup, `FUN_00dcf220`

The call is `FUN_00dcf220(pawn+0x3fc, NodeName, tree, bSearchAnimTree)`. NodeName is op+0xf0/0xf4 (`SequencePlayerNode`), and the search flag is op+0xf8 bit 0.

1. It looks the name up in the pawn's node cache (`FUN_00dcefc0`) and keeps only entries whose tree id (+0x3c) matches the tree.
2. Only if `bSearchAnimTree` is set does it search the tree by name (`FUN_00687680`; `UAnimNode.NodeName` at +0x4c/+0x50).
3. It casts the result to `SGWAnim_SequenceListPlayer` with `FUN_00dceaf0` (class getter `FUN_00e963b0`, asserting in `SGWAnim_SequenceListPlayer.cpp`).

The callers are `0x00dcc470`, `0x00dcc570`, `0x00dcc930`, `0x00dccfb0`, `0x00dcd160`, `0x00dcd630` and `0x00dcd0b0`. ORIGINAL CLIENT VERIFIED (static) / Strongly inferred.

The field layout matches the declaration order of `SeqAct_PlayAnimationBase` in `Engine.u` (#13220-#13227):

| Offset | Field |
|---|---|
| 0xdc | `MaskBlendNodes` |
| 0xe8 | `BeginTargetOverride` |
| 0xec | `EndTimeOverride` |
| 0xf0 | `SequencePlayerNode` |
| 0xf8 bit 0 | `bSearchAnimTree` |
| 0xf8 bit 1 | `bOverridePriority` |
| 0xfc | `PriorityOverride` |

`SeqAct_PlayOneShot` (#13275-#13282) starts with `AnimationName` at 0x100. ORIGINAL CLIENT VERIFIED / Original asset verified.

### 1.3 Who fills the cache: `FUN_00e7b7c0` and `FUN_00e7b690`

The `ASGWGamePawn` constructor `FUN_00e7d000` sets up five maps: 0x3d4, 0x3e8, 0x3fc, 0x410 and 0x430. Its destructor is `FUN_00e7d130`. Three of the maps are node caches:

| Pawn offset | Holds | Insert helper |
|---|---|---|
| 0x3d4 | crossfader nodes (class test `FUN_00dce7c0`) | `FUN_00e7c4d0` |
| 1000 (0x3e8) | the second blend class (`FUN_00dce820`) | `FUN_00e7c580` |
| 0x3fc | `SGWAnim_SequenceListPlayer` (`FUN_00dceaf0`) | `FUN_00e7c630` |

`FUN_00e7b690(pawn, tree, names)` works through a name array. It finds each name in the tree (`FUN_00687680`) and files the node in whichever of the three maps matches its class. An instruction scan for `ADD r32,0x3fc` finds only the lookup sites and `0x00e7b780`, the insert inside `FUN_00e7b690`. Nothing else writes the cache.

`FUN_00e7b7c0` is the only caller of `FUN_00e7b690`. It runs from `GameEntity__unknown_00ec0840`.

1. It asserts `Mesh` and `BodySet` (`SGWGamePawn.cpp` lines 0x107 and 0x108).
2. It clears the three maps.
3. It calls `FUN_00e7b690(pawn, Mesh.Animations, BodySet+0x3c)`.
4. It repeats step 3 for each attached mesh in the 0x430 map, using that mesh's tree and that component's BodySet+0x3c.
5. It walks BodySet+0x48 into a list at pawn+0x424.

ORIGINAL CLIENT VERIFIED (static) / Strongly inferred.

The BodySet offsets come from the declaration order of `BodySet` in `Engine.u` (#3244-#3255; exports list in reverse order of declaration). `CachedNodeNames` (#3255) is the first property, at 0x3c, just past the `UObject` header. `PreJumpNodeNames` (#3254) follows at 0x48. ORIGINAL CLIENT VERIFIED / Original asset verified for the order; STRONGLY INFERRED / Strongly inferred for the byte offsets.

**Consequence.** A `SequencePlayerNode` the BodySet does not name in `CachedNodeNames` is found only when the op sets `bSearchAnimTree`. STRONGLY INFERRED / Strongly inferred.

### 1.4 Play gates in `0x00dcc570`

The function goes through these steps in order. ORIGINAL CLIENT VERIFIED (static) / Strongly inferred.

1. **Abort if the mesh is suppressed.** Mesh flag +0x380 & 0x40000 aborts the update.
2. **Read the input links.** They sit at op+0x8c with stride 0x28. Link 0 (Play) has its impulse at +0xc, and link 1 at +0x34.
3. **Require a node.** All play work sits under a non-null check on the node from `FUN_00dcf220`. **With no node, nothing plays.**
4. **Require a valid anim.** `AnimationName` (op+0x100/0x104) must not be `None` (`FUN_00497fa0`). `FUN_00608f60(mesh, name)` must find the sequence in the mesh's AnimSets (+0x2f8, count +0x2fc, searched last to first).
5. **Pass the priority gate.** This applies when the node has an AnimSeq (+0xcc) that is playing (+0xc0 bit 2) or has a queue (+0x128 > 0). The op's priority must then be at least that AnimSeq's +100. The op's priority is `PriorityOverride` when `bOverridePriority` is set, otherwise the found sequence's +100.
6. **Start play.** It clears node+0x120, pushes a 12-byte entry (`FUN_00dced00`), and calls node vfunc +0x10c `(0, 1.0, 0)` or +0x180 `(0, 1.0, 0, priority)`.
7. **Apply masks and set the timer.** Only now does `FUN_00dcc3b0` apply the masks. The timer is set to the AnimSeq length (+0x54).

### 1.5 Masks are optional (H1 refuted)

`FUN_00dcc100` walks the crossfader cache (pawn+0x3d4: `FUN_00dcf080`, `UAnimNodeCrossfader__unknown_00684170`). `FUN_00dcc1b0` walks the second cache (pawn+1000: `FUN_00dcf150`, vfunc +0x17c).

Both loop over `MaskBlendNodes`: op+0xdc, count +0xe0, stride 0x20. Each element holds `bSearchAnimTree` (+0), `MaskNodeName` (+4/+8), `BeginTarget` (+0xc), a time (+0x14) and an override flag (+0x1c). Both skip any mask node they cannot find, with no error.

`FUN_00dcc400` with `FUN_00dcc250` and `FUN_00dcc300` handles the blend-out.

So a tree with no `MaskChooser` or `MaskStyleChooser` still plays the one-shot. It just gets no mask blend. ORIGINAL CLIENT VERIFIED (static) / Strongly inferred.

## 2. SequenceListPlayer natives

The `SGWAnim_SequenceListPlayer` vtable is at `0x019e6d9c`. Slot 0 is `USGWAnim_SequenceListPlayer__vfunc_0`, slot 67 (+0x10c) is `FUN_00e96140`, and slot 96 (+0x180) is `FUN_00e96200`. ORIGINAL CLIENT VERIFIED (static) / Strongly inferred.

- Both assert `Sequences.Num()>0` (`SGWAnim_SequenceListPlayer.cpp`, lines 0x25 and 0x38).
- Both call SetAnim: vfunc +0x13c, or `UAnimNodeSequence__unknown_008027d0` for the priority form.
- Both then call `UAnimNodeSequence__vfunc_67` (PlayAnim) with loop = entry bit 1, rate 1.0 and start 0. They do this only when the node's `AnimSeqName` (+0xb4/+0xb8) now matches the requested name. **A name missing from the mesh AnimSets leaves the node idle.**

## 3. The `useAnims` Union to Switch read (U2, H4)

`SeqVar_Union` has its vtable at `0x018703b4`. Its fields are an int at +0x9c, a bool at +0xa0, a float at +0xa4, a string at +0xa8, an object at +0xb4 and a vector at +0xb8. ORIGINAL CLIENT VERIFIED (static) / Strongly inferred.

- **vfunc_94 (`0x006ac730`) copies between the slots.** On the string branch it fills the int with `_wtoi` and the float with `_wtof`. vfunc_92 and vfunc_93 pass int and float references to the linked variable through vfuncs +0x170 and +0x174.
- **`'1'` reads as 1.**
- **`'true'` would read as int 0** under `_wtoi`. Six original rows send `useAnims=true`. UNRESOLVED / Unresolved whether the bool slot covers them; this does not affect 3100.

`SeqAct_Switch` has its vtable at `0x01875874`. ORIGINAL CLIENT VERIFIED (static) / Strongly inferred.

- **vfunc_85 (`0x006d1430`) fires output link `Indices[i]-1`.** `Indices` sits at +0xe8 (count +0xec). The output links sit at +0x98 (count +0x9c, stride 0x34, impulse at +0x18).
- **Other fields.** `IncrementAmount` is at +0xe0 (0 here), and the `bLooping` / `bAutoDisableLinks` bits are at +0xe4.
- **vfunc_19 (`0x006d14e0`) sizes the outputs to `LinkCount` (+0xdc).**

So `useAnims=1` fires "Link 1", which runs ops #1391 (`Playback`) and #1392 (`cPlayback`). H2 and H4 are ruled out. STRONGLY INFERRED / Strongly inferred.

## 4. Cooked one-shot census (U4)

Scope: 14 `KIS-*.upk`, 895 `SeqAct_PlayOneShot` ops. All ORIGINAL CLIENT VERIFIED / Original asset verified.

The class default is `Default__SeqAct_PlayOneShot`, `Engine.u` #13284. It sets `SequencePlayerNode = Playback` and `MaskBlendNodes = (MaskChooser, TorsoBlender)`, and leaves `bSearchAnimTree` unset, so it is False. `Default__SeqAct_PlayAnimationBase` (#13229) sets nothing.

| Count | Mask list | `SequencePlayerNode` | `bSearchAnimTree` | Example |
|---|---|---|---|---|
| 689 | omitted (class default) | default `Playback` | False | `KIS-Abilities.upk` #11962 |
| 2 | omitted (class default) | `sPlayback` | False | `KIS-abilities_tests.upk` #1032 |
| 84 | explicit | default `Playback` | False | `KIS-abilities_asgard.upk` #67 |
| 20 | explicit | default `Playback` | **True** | `KIS-abilities_human.upk` #1360 |
| 15 | explicit | `cPlayback` | False | `KIS-abilities_human.upk` #1373 |
| 8 | explicit | `cPlayback` | **True** | `KIS-abilities_human.upk` #1359 |
| 35 | explicit | `RecoilPlayer` | False | `KIS-abilities_commando_m16.upk` #709 |
| 21 | explicit | `cRecoilPlayer` | False | `KIS-abilities_human.upk` #1378 |
| 21 | explicit | `sRecoilPlayer` | False | `KIS-abilities_human.upk` #1379 |

- **No op has an empty mask list or a `PlaybackChooser`-only list.** The 691 ops that omit the property are not empty: the cooked format stores only differences from the class default, so they inherit `(MaskChooser, TorsoBlender)`.
- **By § 1.5, mask lists do not decide whether a one-shot plays.** The cache rule in § 1.3 does.

The 28 ops with `bSearchAnimTree` True sit in these sequences:

| Package | Sequences |
|---|---|
| `KIS-abilities_human` | `Death` (#1359-#1370), `KIS-SA_Beam_Source` #1377, `KIS-SA_Burst_Target` #1382/#1383, `KIS-SA_Effect_Target` #1395, `KIS-SA_Melee_Target` #1397/#1398, `KIS-superAbilityCDEffectSource` #1420, `KIS-superAbilityGeneral` #1440/#1441/#1443, `KIS-superAbilityGeneralEffect` #1445 |
| `KIS-abilities_asgard` | `KIS-SA_Beam_Source` #74, `KIS-SA_Melee_Target` #75/#76, `KIS-SA_Sing_Source` #78 |
| `KIS-abilities_tests` | `KIS-15_CA_DroneTankDeath` #967 |

These are the scripts that reach an uncached node. That is why creature deaths play ([death-kismet-graph.md](death-kismet-graph.md)). STRONGLY INFERRED / Strongly inferred.

`KIS-SA_Effect_Source` in `KIS-abilities_human` has these one-shots (parent #2610):

| Export | Switch link | Node | `bSearchAnimTree` | Masks | Overrides |
|---|---|---|---|---|---|
| #1391 | 1 | default `Playback` | False | `PlaybackChooser`, `MaskStyleChooser`, `MaskChooser` | none |
| #1392 | 1 | `cPlayback` | False | `MaskChooser`, `PlaybackChooser`, `MaskStyleChooser` | none |
| #1389 | 3 | `cPlayback` | False | `MaskChooser`, `PlaybackChooser` | BeginTarget 1.0, EndTime 0.3 |
| #1390 | 3 | default `Playback` | False | `PlaybackChooser`, `MaskChooser` | BeginTarget 1.0, EndTime 0.3 |

#1390 and #1391 carry the ObjComment "note the sequence player node remained with the name 'Playback' to avoid breaking things". The 2009 authors relied on the cached name `Playback`. STRONGLY INFERRED / Strongly inferred.

## 5. Per creature verdicts

The BodySet facts are ORIGINAL CLIENT VERIFIED / Original asset verified. They come from the body set named in `db/resources/Entities/Seed/entity_templates.sql` and the BodySet export in that package. The verdicts are STRONGLY INFERRED / Strongly inferred.

| Template | Creature | BodySet (export) | `CachedNodeNames` | Sequence-list players | Seeded one-shot | Verdict |
|---|---|---|---|---|---|---|
| 76 | ScavDog | `BS_MOB_ScavDog` (#26) | none | `Playback` #171 | 3100 `sAttack1` | **Client patch (D-NY9) (script swap UNRESOLVED, O5).** No NVP set works with `KIS-SA_Effect_Source`. |
| 71 | Carnosaur | `BS_MOB_Carnosaur` (#44) | none | `Playback` #303 | 3120 `Attack1` | **Client patch (D-NY9) (script swap UNRESOLVED, O5).** |
| 75 | Rhinolion | `BS_MOB_Rhinolion00` (#30) | none | `Playback` #165 | 3121 `Attack1` | **Client patch (D-NY9) (script swap UNRESOLVED, O5).** |
| 73 | Lenny | `BS_MOB_Lenny` (#77; `BS_MOB_LennyBaby` #78 also none) | none | `Playback` #342 | 3122 `sMAttack1` | **Client patch (D-NY9) (script swap UNRESOLVED, O5).** |
| 74 | AMBRat | `BS_MOB_Rat` (#19) | none | `Playback` #26 | none | **Client patch (D-NY9)** (script swap UNRESOLVED, O5) for any one-shot. |
| 80 | Twilla Tree | `BS_MOB_TwillaTree` (#44) | `PlaybackChooser`, `Playback` | `Playback` #188 (Bottom tree), `TopPlayback` #189 (Top tree) | 3123 `sMAttack1`, 3124 `sRAttack1` | **Server-only, as seeded**, lower body only. |
| 70 | BattleWalker | `BS_MOB_BattleWalker` (#55) | `Playback` | `Playback` #240 | none | **Server-only possible.** A row must name a clip in its AnimSets (not read here). |
| 81 | Ancient Drone | `MOB_AncientDrone_BS` (#35) | none | none (`MOB_AncientDrone_AnimTree` #33) | none | **Client patch (D-NY9)**, and the tree change is larger than a BodySet line. |

Reasoning, per row:

- **No `CachedNodeNames` (76, 71, 75, 73, 74).** The pawn+0x3fc cache stays empty. The BodySets also set no archetype other than `Default__BodySet`, and that default (`Engine.u` #3257) has no `CachedNodeNames`. Ops #1389-#1392 do not search the tree, so `FUN_00dcf220` returns null and `0x00dcc570` plays nothing. The NVPs set only the anim names (`sAnimOneShot`, `cAnimOneShot`), `useAnims` and the FX. None of them reaches `SequencePlayerNode` or `bSearchAnimTree`, so no server-only NVP set exists.
- **The smallest client patch** is a cooked BodySet edit that adds `CachedNodeNames = (Playback)`. That is exactly what the Straegis Fighter, Straegis Beacon, BattleWalker, drone tank (`MOB_CA_DroneTank` #48) and Goa'uld drone BodySets carry. It uses shipped data only (G3). STRONGLY INFERRED / Strongly inferred (the BodySet facts are ORIGINAL CLIENT VERIFIED / Original asset verified).
- **Twilla (80).** `Playback` is cached, so 3123 and 3124 resolve their node. They still need two conditions:
  1. `sMAttack1` and `sRAttack1` must be in the Bottom mesh's AnimSets. NR-06 names them in `MOB_TwillaTree_Animset_Bottom/_Top`: STRONGLY INFERRED.
  2. The server must fire 1433 or 1216: NY-54e question 3.

  `TopPlayback` is not cached. The 0x430 attached-mesh pass caches only the names in an attached component's own BodySet. So the top half shows no one-shot through these ops. That ties to NY-54f. STRONGLY INFERRED / Strongly inferred. **Superseded in part (NM-D21):** the socket component's own `CachedNodeNames` already caches `TopPlayback`; the block is the tree filter in the play op `FUN_00dcc570`/`FUN_00dcf220`, not the attached-mesh cache pass. See [twilla-upper-half.md](../../analysis/npc-combat-master/re/twilla-upper-half.md) Step 1.
- **Exact NVP set for Twilla (as seeded, unchanged).**
  - 3123: `sAnimOneShot=sMAttack1`, `useAnims=1`.
  - 3124: `sAnimOneShot=sRAttack1`, `useAnims=1`.

  CURRENT CIMMERIA IMPLEMENTATION / Not tested.
- **The script-swap alternative.** A server-only alternative for the no-cache creatures would be a different `kismet_script_name` whose source one-shot searches the tree, for example `KIS-abilities_human.KIS-SA_Beam_Source` #1377 or `KIS-superAbilityGeneral` #1440. UNRESOLVED / Unresolved whether those scripts take their anim name from an NVP and what else they draw. Settling evidence: read those sequences' variable links and Union names. It is not offered as a variant here.

## 6. Seed variants of 3100 for lab row H-SD-AB

Each variant is the complete NVP list of sequence 3100. The event set stays 1600 and the script stays `KIS-abilities_human.KIS-SA_Effect_Source`. Apply each by changing the `nvps` of the sequence 3100 entry in `SEQUENCE_OVERRIDES` (`crates/resources/src/base/sequence_overrides.rs`) in a lab-only build, and keep the `scavdog_events.sql` rows equal to it for the run. The server's `sequences_nvp` table is not what the client plays, so a DB edit alone changes nothing. Revert the override edit after the run; the changed override bumps the category metadata, so the client resyncs on connect (check the 'Cimmeria Kismet sequence overrides applied' log line shows the new bumped_metadata). RECONSTRUCTED / Reconstructed (rows); the prediction is STRONGLY INFERRED / Strongly inferred.

**Variant A (as seeded):**

```
sAnimOneShot=sAttack1
useAnims=1
pfx1=VFX-ScavDog.VFX-Attack
pfx1Socket=Top
sfx1=mob_scav/s/attack
```

**Variant B (the original row shape, H3):**

```
sAnimOneShot=sAttack1
cAnimOneShot=sAttack1
useAnims=1
maskStyle=0.0
pfx1=VFX-ScavDog.VFX-Attack
pfx1Socket=Top
sfx1=mob_scav/s/attack
```

**Variant C (Switch link 3, ops #1389 and #1390):**

```
sAnimOneShot=sAttack1
cAnimOneShot=sAttack1
useAnims=3
pfx1=VFX-ScavDog.VFX-Attack
pfx1Socket=Top
sfx1=mob_scav/s/attack
```

**Prediction from this finding:** none of A, B or C shows the bite. The particle and sound are not changed by the anim branch. If any variant shows `sAttack1`, the cache rule in § 1.3 is wrong or incomplete, and NY-54p can use that variant. If all three fail, NY-54p has no server-only NVP fix, and the ScavDog bite goes to D-NY9 (the BodySet patch in § 5). Grade per row: a screenshot, the server log line for event set 1600, and the `bumped_metadata` value, to prove the variant reached the client. A second lab row could compare the Twilla `sMAttack1` (3123) as a positive control.

## 7. Open questions and the evidence that settles them

Every row is UNRESOLVED / Unresolved until its settling evidence is read.

| ID | Question | Settling evidence |
|---|---|---|
| O1 | Is the cache rule what runs live: does `FUN_00dcf220` return null for a ScavDog? | x64dbg logging breakpoint (non-freezing) at `0x00dcc570` after the `FUN_00dcf220` call, logging EAX while 3100 fires; or lab row H-SD-AB (§ 6) |
| O2 | When does `GameEntity__unknown_00ec0840` run (spawn, body change, tree rebuild)? | Decompile `0x00ec0840` and its callers |
| O3 | Is `sMAttack1` in the Twilla Bottom mesh AnimSets, so 3123 passes `FUN_00608f60`? | Read `MOB_TwillaTree` AnimSet sequence names against the Bottom mesh's `AnimSets` |
| O4 | Does `useAnims=true` read as 0 and skip the anim links on the six original rows? | Decompile the bool branch of `0x006ac730`, or a logging breakpoint on `0x006d1430` |
| O5 | Do `KIS-SA_Beam_Source` or `KIS-superAbilityGeneral` take their one-shot name from an NVP (a server-only route for creatures)? | Read those sequences' `SeqVar_Union` / `SetString` links in `KIS-abilities_human.upk` |
| O6 | Which BattleWalker clip would an attack row name? | Read the `MOB_BattleWalker` AnimSets |

## 8. Caveats

- **The `.uc` files are a reconstruction.** The sources under `SGW\Src` are an Infinity Blade port, not the 2009 scripts: RECONSTRUCTED / Reconstructed. NR-41b called the Engine classes "as shipped". This packet takes class layout and defaults from the shipped `Engine.u` instead.
- **The script package path is assumed.** `Engine.u` here is `SGWGame\Content\FRScript\Engine.u`, the only script package in the client tree. That it is the package the client loads (`FRScriptPaths` in `BaseEngine.ini`) is STRONGLY INFERRED / Strongly inferred; the loader was not traced.
- **What was not done.** No live run (O1). No change to damage, timing, other creatures' anims or generic substitution (Q8).

## Related

- [pru-scavdog-attack-anims.md](pru-scavdog-attack-anims.md) (NR-41b): H1-H5, U1-U5; this doc supersedes U1, U2 and U4.
- [scavdog-attack-binding.md](scavdog-attack-binding.md) (NY-06): the 3100 binding.
- [creature-animation-path.md](creature-animation-path.md) (NX-07): U5, the vfunc_0 stub.
- [death-kismet-graph.md](death-kismet-graph.md): the death one-shots that search the tree.
- [straegis-titan-vfx-and-tasker.md](straegis-titan-vfx-and-tasker.md): the Titan BodySet, which caches nothing.
- Spec: `docs/analysis/npc-combat-v1-2/worknotes/lomiada-handoff-2026-11-29-reconcile.md`, NY-54c.
