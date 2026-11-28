# ScavDog attack binding and FMOD path (NY-06)

> **Campaign**: [npc-combat-v1-2](../../analysis/npc-combat-v1-2/README.md), packet NY-06
> **Date**: 2026-11-28
> **Sources**: the owner's QA client under `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`, read-only. Packages are cited by package and export path. The cooked `.pak` data (`CookedDataKismetSetEvent.pak`) and the FMOD banks (`abil_hum.fev`, `mob_scav.fev`) are cited by file name and entry or byte offset. Seeds are cited by file and row.
> **Tools**: scratch Python parsers for the UE3 export table and tagged properties (the same record layout as `crates/upk/src/exports.rs`), Python `zipfile` over the cooked `.pak`, and a scratch FEV1 reader. Ghidra MCP had no running instance; no binary function was decompiled for this packet.
> **Related**: [scavdog-combat-assets.md](scavdog-combat-assets.md) (NC-05, the asset inventory this builds on), [straegis-titan-vfx-and-tasker.md](straegis-titan-vfx-and-tasker.md) §4.2 (NX-05, the first `KIS-SA_Effect_Source` decode), [organic-creature-assets.md](organic-creature-assets.md) (NR-05), [mechanical-and-other-creature-assets.md](mechanical-and-other-creature-assets.md) (NR-06), [horden-assets.md](horden-assets.md) (NX-06).

## Summary

`KIS-abilities_human.KIS-SA_Effect_Source` can carry a ScavDog bite with nothing but data. It reads 20 named variables, plays `sAnimOneShot` on the AnimTree node called `Playback`, spawns `pfx1` at the socket named by `pfx1Socket`, and plays `sfx1` as an FMOD event string. The ScavDog AnimTree has a `Playback` node under a `PlaybackChooser` blend list, and `sAttack1` is in its AnimSet. `VFX-ScavDog.VFX-Attack` is a ParticleSystem; the bite socket is most likely `Top` on `Bip01_Head`.

The FMOD path in the NY-06 brief is wrong. `mob_scav.fev` has one event group, named `s`, which holds `death`, `hit`, `breathe`, `shake` and `attack`. `characters` is a category, not a group. The event path is therefore `mob_scav/s/attack`, not `mob_scav/characters/attack`. The same reading shows that the cooked string `abil_hum/statecast/interupt`, which the current `_300` Effect_Source row and 131 other cooked rows use, names an event that does not exist: the bank spells it `interrupt`.

No cooked entity event set binds a creature attack. Template 76's entity event set is 570, which is 14 music sequences and `Death`, exactly as cooked. No cooked Effect_Source row names an attack or bite animation, `VFX-ScavDog`, or any ScavDog asset. Rows `_1511`-`_1513` and `_1521` do pair creature-side animations (`sAffectGround`, `sSkySummon`) with `Straegis-VFX` at `Heart`, but none is an attack (ORIGINAL CLIENT VERIFIED). The seed for sequence 3100 at the end of this doc is therefore **RECONSTRUCTED**: every asset in it is original, but the pairing is ours.

## Evidence classes

Every claim carries one class: **ORIGINAL CLIENT VERIFIED**, **EARLIEST LEGACY DATA**, **CURRENT CIMMERIA IMPLEMENTATION**, **STRONGLY INFERRED**, **RECONSTRUCTED** or **UNRESOLVED**.

## Export numbering

Export numbers in this doc are **0-based**, the order `upk_info` prints (`crates/upk/src/bin/upk_info.rs` uses `.enumerate()`), and match NX-05. `KIS-SA_Effect_Source` is export #2609 of `KIS-abilities_human.upk` (Sequence, serial size 480). Object references *inside* property data are 1-based UE3 package indices, so a variable link that stores 3290 points at export #3289. NX-05's node numbers and link table (§4.2, line 158) agree with this decode. **ORIGINAL CLIENT VERIFIED.**

## Q1. What `KIS-SA_Effect_Source` reads and plays

### Q1.1 The named variables (the NVPs it reads)

An NVP reaches the sequence by matching a `SeqVar_*` `VarName`. The sequence (#2609) has 112 children. Its named variables are below. **ORIGINAL CLIENT VERIFIED** (`KIS-abilities_human.KIS-SA_Effect_Source`, `SeqVar_Name`, `SeqVar_Object` and `SeqVar_String` children).

| NVP | Variable class | Default | Read by |
| --- | --- | --- | --- |
| `sAnimOneShot` | SeqVar_Name (two copies) | none | PlayOneShot `_1` #1390 and `_2` #1391, `AnimationName` |
| `cAnimOneShot` | SeqVar_Name (two copies) | none | PlayOneShot `_0` #1389 and `_3` #1392, `AnimationName` |
| `sAnimBegin`, `sAnimIdle`, `sAnimEnd` | SeqVar_Name | none | PlayBIE `_1` #1335 |
| `cAnimBegin`, `cAnimIdle`, `cAnimEnd` | SeqVar_Name | none | PlayBIE `_0` #1334 |
| `pfx1` | SeqVar_Object | none | SpawnEmitter `_2` #2018 `ParticleSystem`; CompareObject `_1` #2352 against `null object` |
| `pfx1Socket` | SeqVar_Name | `Origin` | SpawnEmitter `_2` #2018 `BoneName` |
| `pfx1Delay` | SeqVar_String | none | SetString `_9` #1842 → Delay `_1` #868 |
| `pfx1Detatch` (sic) | SeqVar_String | `false` | SetString `_1` #1832 → CompareBool `_1` #2187 → Delay `_2` → AttachToActor `_0` #699 |
| `sfx1` | SeqVar_String | none | SetString `_7` #1840 → CompareBool `_3` #2189; PlaySound `_0` #1545 `PlaySoundEvent` |
| `sfx1Delay` | SeqVar_String | none | SetString `_8` #1841 → Delay `_4` #872 → PlaySound #1545 |
| `useAnims` | SeqVar_String | none | SetString `_2` #1836 → Switch `_0` #2115 `Index` |
| `abilityDelay` | SeqVar_String | none | SetString `_6` #1839 → Delay `_3` #871 |
| `onTargetsOnly` | SeqVar_String | `false` | SetString `_0` #1831 → CompareBool `_0` #2186 |
| `onlyPlayOnTargets` | SeqVar_String | none | no op reads it in this graph |
| `endBlendTime` | SeqVar_String (two) | `0.3` | SetString `_3` / `_10` before the one-shot pairs |
| `maskStyle` | SeqVar_String (two) | `1.0` | SetString `_4` / `_13` before the one-shot pairs |

There is no `pfx2` variable. The two cooked rows that pass `pfx2` and `pfx2Socket` pass names this sequence never reads. **ORIGINAL CLIENT VERIFIED.**

### Q1.2 The graph

Decoded from the `OutputLinks` and `VariableLinks` of each op. **ORIGINAL CLIENT VERIFIED** unless marked.

1. `SeqEvent_ActionBegin_0`, `SeqEvent_ActionEnd_0` and `SeqEvent_EffectInit_0` all start SetString `_0` (`onTargetsOnly`). ActionBegin and ActionEnd bind `Source` to `source` and `Primary Target` to `target`; EffectInit binds both to `target`. `SeqEvent_ActionFailed_0` and `SeqEvent_ActionInterrupt_2` go to SpawnEmitter `_3` #2019, which has no particle system linked.
2. CompareBool `_0`: `onTargetsOnly` false → SetString `_6` (`abilityDelay`); true → CompareObject `_0` (`target` against `source`), whose `A != B` output also reaches `abilityDelay`.
3. Delay `_3` (`abilityDelay`) fans out to three branches: the VFX branch (CompareObject `_1`), the animation branch (SetString `_2` → Switch) and the sound branch (SetString `_7`).
4. **VFX**: if `pfx1` is not `null object`, `pfx1Delay` → SpawnEmitter `_18` #2017 (a `blank` dummy at `Center`, comment "Buff and DeBuff need a dummy object to draw a line to") → SpawnEmitter `_2` #2018, which spawns `pfx1` on `source`, attached to `source`, at `BoneName` = `pfx1Socket`. Then SetParticleSysParam `_0` → SetObject `_2` (clears `pfx1`) → SetString `_1` (`pfx1Detatch`).
5. **Animation**: Switch `_0` #2115 on `useAnims`:
   - Link 1 (`useAnims=1`): `endBlendTime` 0.3, `maskStyle` 1.0, then PlayOneShot #1391 (`sAnimOneShot`) and #1392 (`cAnimOneShot`). Both list `MaskBlendNodes` `PlaybackChooser`, `MaskStyleChooser` (`bSearchAnimTree` 1) and `MaskChooser`.
   - Link 2 (`useAnims=2`): PlayBIE #1335 (`s*`) and #1334 (`c*`), and Delay `_10` which replays them.
   - Link 3 (`useAnims=3`): `endBlendTime`, `maskStyle`, then PlayOneShot #1389 (`cAnimOneShot`) and #1390 (`sAnimOneShot`), whose `MaskBlendNodes` are only `MaskChooser` and `PlaybackChooser`.
   - All four one-shots target `source`.
6. **Sound**: CompareBool `_3` on the `sfx1` string; true → `sfx1Delay` → Delay `_4` → PlaySound `_0` #1545 on `source`, `PlaySoundEvent` = `sfx1`.

Each `s*`/`c*` pair fires both ops at once. Per the earlier decode (NX-05 §4.2 and this packet's property dump), the `s` ops name the default `Playback` node and the `c` ops name `cPlayback`. **ORIGINAL CLIENT VERIFIED** (node-name properties). The reading that the `c` (crouch) op is a no-op on a pawn with no `cPlayback` node is **STRONGLY INFERRED**; `USeqAct_PlayOneShot` is a native stub, so its node lookup is UnrealScript (NX-07 open item U5, [creature-animation-path.md](creature-animation-path.md)).

How a `SeqVar_Union` holding a path string such as `mob_scav/s/attack` answers CompareBool `_3` is engine code this packet did not trace. 140 cooked rows set `sfx1`, so the branch must pass for real strings. **UNRESOLVED** (mechanism), **STRONGLY INFERRED** (it passes).

### Q1.3 Can it play a ScavDog bite?

| Requirement | ScavDog side | Class |
| --- | --- | --- |
| A node named `Playback` | `MOB_ScavDog.MOB_ScavDog_AnimTree` (#24) → `AnimNodeBlendList_0` (#9, `NodeName` `PlaybackChooser`, children `Child1` = `AnimNodeBlendBySpeed_3` #8, `Child2` = `SGWAnim_SequenceListPlayer_68` #171) → #171 `NodeName` `Playback` | ORIGINAL CLIENT VERIFIED |
| A `PlaybackChooser` mask node | the same `AnimNodeBlendList_0`, so the `PlaybackChooser` mask entry has a node to drive | ORIGINAL CLIENT VERIFIED (node); how the op drives it is UNRESOLVED (NX-07 U5, [creature-animation-path.md](creature-animation-path.md)) |
| `MaskChooser`, `MaskStyleChooser` | absent from the ScavDog tree | ORIGINAL CLIENT VERIFIED (absence); effect of a missing mask node UNRESOLVED |
| `sAttack1` in a loaded AnimSet | `ScavDog_Anim` (#23) holds `sAttack1` (#16, 1.133 s); NX-07 shows `SequenceListPlayer` plays any full FName in a loaded AnimSet | ORIGINAL CLIENT VERIFIED (asset), STRONGLY INFERRED (playable) |
| A `cPlayback` node | absent | ORIGINAL CLIENT VERIFIED (absence) |
| A socket for `pfx1` | `Top` (#180, bone `Bip01_Head`) and others; no socket is named `Origin`, but `Origin` is the bone of sockets #174-#179 and three cooked rows pass it, so the default would likely spawn at the root bone, not at the head (STRONGLY INFERRED) | ORIGINAL CLIENT VERIFIED (socket list, NC-05) |

So `sAnimOneShot=sAttack1`, `useAnims=1`, `pfx1` and `pfx1Socket` should play the bite, its particle and the sound on the ScavDog. **STRONGLY INFERRED**; only a lab run proves it.

## Q2. `VFX-ScavDog.VFX-Attack` and its socket

`VFX-ScavDog.upk` export #321 `VFX-Attack` is a top-level `ParticleSystem` (outer 0). Under it are 3 `ParticleSpriteEmitter`s, 6 `ParticleLODLevel`s, 6 `ParticleModuleRequired`, `ParticleModuleVelocityInheritParent` ×6, `ParticleModuleLocationPrimitiveCylinder` ×4 and one `Texture2D`. The drools `VFX-Idle1Drool` (#322) and `VFX-Idle2Drool` (#323) have the same module family. **ORIGINAL CLIENT VERIFIED.**

The sockets on `MOB_ScavDog.MOB_ScavDog_00` are `Top` (#180, `Bip01_Head`, offset 11.43, 21.15, 0), `Center` (#181, `Bone_AllFur`), `ground`, `Buff`, `DeBuff`, `Priority` and `Loot` (NC-05). None is called `Mouth` or `Jaw`. `Top` is the only socket on the head bone, and the inherit-parent-velocity modules suggest an effect meant to ride a moving bone. **STRONGLY INFERRED**: `pfx1Socket=Top`. That `VFX-Attack` belongs to the bite at all is a name match, nothing in the client binds it. **STRONGLY INFERRED.**

`SpawnEmitter` takes a socket name in `BoneName`: the cooked graph passes `Center` (#2017) and `ground` (#2020 `PFX-InterruptTarget`), which are socket names on every creature, not bones. **STRONGLY INFERRED.**

## Q3. How an FMOD event string resolves

`Engine\Config\GameplayEngine.ini` section `[FMODAudio.Projects]` (line 64) maps project keys to banks: `abil_hum=abilities\abil_hum.fev` (line 65) and `mob_scav=mobs\mob_scav.fev` (line 92). `BaseEngine.ini:188` sets `AudioDeviceClass=Engine.SGWFModAudioDevice`. **ORIGINAL CLIENT VERIFIED.** The string's first segment selects the bank; the rest goes to FMOD Ex `EventSystem::getEvent("project/group/event")`. **STRONGLY INFERRED** (FMOD Ex API). In SGW.exe `getEvent` goes through a vtable and is not imported by name; the IAT holds only `Event::getInfo` (0x017f0084), `Event::start` (0x017f00a4) and `Event::stop` (0x017f0080), and the play call is in `FUN_009035f0` at 0x00903698 (`crates/client-telemetry/src/hooks/seams/fmod.rs`). The lookup itself is **UNRESOLVED** at the binary level.

### Q3.1 `abil_hum/statecast/interupt`

`abil_hum.fev` (FEV1, version 0x003a0000) has the internal project name `abil_hum` (offset 0x10) and seven top-level groups: `dot` (22 events), `effects` (25), `exp` (14), `obj` (25), `state` (20), `statecast` (13, at 0xd197) and `unique` (15). **ORIGINAL CLIENT VERIFIED.**

The `statecast` events are `alert`, `blind`, `confuse`, `disarm`, `disease`, `disorient`, `fear`, `interrupt` (0xde74), `slow`, `snare`, `stun`, `suppression` and `taunt`. The event is spelled **`interrupt`**. Only the wave file is spelled `interupt` (`statecast/m_abil_hum_statecast_interupt.wav`, 0x16ddc). **ORIGINAL CLIENT VERIFIED.**

`CookedDataKismetSetEvent.pak` uses `abil_hum/statecast/interupt` 132 times (first in `_1028`, and in `_300`); only `_876` uses the correctly spelled `abil_hum/state/interrupt`. **ORIGINAL CLIENT VERIFIED.** Unless FMOD's name lookup forgives the missing `r`, the shipped string never found an event, and the ScavDog's current `_300` row plays no sound. **STRONGLY INFERRED.** Whether 2009 players heard this sound is **UNRESOLVED** until a lab run logs `getEvent`'s result.

### Q3.2 `mob_scav`

`mob_scav.fev` has the internal project name `mob_scav` and a category tree `master` → `music`, `Client_sfx` → `sfx` → `Eng` → `Client_characters` → `characters`. **ORIGINAL CLIENT VERIFIED.**

It has **one** top-level event group, named `s` (offset 0x11f; 0 user properties, 0 subgroups, 5 events). Its events are `death` (0x135), `hit` (0x24d), `breathe` (0x363), `shake` (0x47d) and `attack` (0x595). They are type 0x10; `abil_hum` events are type 8. **ORIGINAL CLIENT VERIFIED.**

So the event paths are `mob_scav/s/attack` and `mob_scav/s/hit`. **STRONGLY INFERRED** (FMOD Ex path grammar on verified bank structure). `mob_scav/characters/attack`, as written in the NY-06 brief and README F3b, names a category and would not resolve. **STRONGLY INFERRED.** No cooked row names any `mob_scav/` path (NC-05). **ORIGINAL CLIENT VERIFIED.**

## Q4. Entity event sets

Template 76 (`ScavDog`, body `MOB_ScavDog.BS_MOB_ScavDog`) has `event_set_id` 570 and `ability_set_id` 6 (`db/resources/Entities/Seed/entity_templates.sql`, row `VALUES (76, …)`). **CURRENT CIMMERIA IMPLEMENTATION.** Event set 570 is "Players default event set" (`db/resources/Events/Seed/event_sets.sql`), with 15 sequences: 2694-2707 run `KIS-abilities_human.EngageMusicSystem_Default` on events 5005-5018, and 1104 runs `KIS-abilities_human.Death` on event 5001 (`event_sets_sequences.sql`, `sequences.sql`). Cooked entry `_570` holds the same 15 pairs. **ORIGINAL CLIENT VERIFIED.** Every creature template in Q5 uses 570 too. **CURRENT CIMMERIA IMPLEMENTATION.**

No cooked event set carries a creature attack:

- The 175 cooked rows (in 141 event sets) that run `KIS-SA_Effect_Source` (EventID 1001 ×32, 1002 ×130, 1003 ×2, 2000 ×8, 1000 ×3) pass `sAnimOneShot`/`cAnimOneShot` 18 times each, with values such as `xShout` (14), `sAffectGround` (6) and `xSignalRally` (4). None is an attack or bite. **ORIGINAL CLIENT VERIFIED.**
- Across every `pfx*` NVP in `CookedDataKismetSetEvent.pak` the package prefixes are `PFX-abilities` (261), `VFX-Weapons` (52), `Straegis-VFX` (23) and `ASG-VFX` (3); the 23 `Straegis-VFX` and 3 `ASG-VFX` references are mostly Effect_Target rows. No row names `VFX-ScavDog` or an attack VFX of any creature package. **ORIGINAL CLIENT VERIFIED.**
- No NVP in either Kismet pak (`CookedDataKismetSetEvent.pak`, `CookedDataKismetSeqEvent.pak`) has a value containing `attack`, `bite` or `scav`. **ORIGINAL CLIENT VERIFIED.**

How the shipped client played the ScavDog's `sAttack1` and `VFX-Attack` is therefore **UNRESOLVED**. The cooked tree has no creature binding to find.

## Q5. Other templates that cast 1433 or 983

From `ability_set_abilities` rows in `db/resources/Abilities/Seed/` (`ability_sets.sql`, `ability_sets_npc_v2.sql`, `ability_sets_horden.sql`) joined to `entity_templates.sql`. **CURRENT CIMMERIA IMPLEMENTATION.**

| Template | Set → ability | Set linked on template? | Attack animation | Playback node | Attack VFX | Audio bank |
| --- | --- | --- | --- | --- | --- | --- |
| 76 ScavDog | 6 → 1433 | yes | `sAttack1` | `Playback` (#171) | `VFX-ScavDog.VFX-Attack` | `mob_scav` |
| 72 Horden | 361 → 983 | yes | none | no AnimTree | none | none |
| 74 AMBRat (and 1554 debug lineup copy) | 380 → 983 | yes | none | `Playback` (#26) | none | none |
| 71 Carnosaur | 381 → 983 | **no** (`ability_set_id` NULL) | `Attack1` (melee), `RAttack1` (ranged) | `Playback` (#303) | `VFX-Carnosaur`: `VFX-Rattack1`, `VFX-RattackTracer` (ranged only), `VFX-Hit`, `VFX-Death`, `VFX-Idle2`, `VFX-PtoA` | none |
| 75 Rhinolion | 382 → 1433 | **no** | `Attack1` | `Playback` (#165) | none | none |
| 73 Lenny | 383 → 1433 | **no** | `sMAttack1`; ranged `sRAttack1`/`sRAttack2` | `Playback` (#342) | none | none |
| 80 Twilla Tree | 384 → 1433 and 1216 | **no** | `sMAttack1`; ranged `sRAttack1-3` | `Playback` (#188) and `TopPlayback` (#189, under `TopPlaybackChooser`) | none | none |

Classes: the animation, VFX and audio columns are **ORIGINAL CLIENT VERIFIED** from the export tables (this packet's AnimTree scan, and NR-05, NR-06 and NX-06 for sequences and packages). Every ability pairing is **RECONSTRUCTED** (the seed comments say so). The Playback-node column is **ORIGINAL CLIENT VERIFIED**; the Horden has no AnimTree (NX-06).

Two findings for NY-24 (NR-22..25):

- Sets 381-384 exist with abilities, but templates 71, 73, 75 and 80 still have `ability_set_id` NULL, and no seed or code attaches them. **CURRENT CIMMERIA IMPLEMENTATION.** Either the attachment is a later packet's job or it was missed.
- Only the ScavDog has both a melee attack VFX and an audio bank of its own. Carnosaur, Rhinolion, Lenny and Twilla can take the same Effect_Source shape with `sAnimOneShot` and no `pfx1` or `sfx1` under D-NY2. The Carnosaur's `VFX-Rattack1` belongs to a ranged attack no seeded ability casts. AMBRat and Horden have no attack animation, so a binding would show nothing.

## Open questions

| # | Question | What would settle it |
| --- | --- | --- |
| U1 | Does the client play `sAttack1` through `PlayOneShot` #1391 on the ScavDog `Playback` node when `MaskStyleChooser` and `MaskChooser` are missing? | lab run with sequence 3100 (NY-31's UAT) |
| U2 | Does FMOD resolve `mob_scav/s/attack`, and did `abil_hum/statecast/interupt` ever resolve? | breakpoint on the `getEvent` vtable call near `FUN_009035f0` with a logged result, or a lab run logging `SGWFModAudioDevice` misses |
| U3 | How does a `SeqVar_Union` string answer CompareBool `_3` (the `sfx1` gate)? | decompile `USeqCond_CompareBool` activation and `SeqVar_Union` bool read |
| U4 | How did the shipped client play ScavDog `VFX-Attack` and `sAttack1`? | none in the cooked tree; needs a server packet capture from 2009 or original server data |

## Corrections to earlier docs

- README F3b and the NY-06 brief give `mob_scav/characters/attack`; the bank says `mob_scav/s/attack` (Q3.2).
- [scavdog-combat-assets.md](scavdog-combat-assets.md) line 153 asks who plays `mob_scav/characters/*`; the group is `s`, so the question is about `mob_scav/s/*` (Q3.2). Its line 135 quotes `sfx1 = abil_hum/statecast/interupt` correctly as cooked, but that string names no event in the bank (Q3.1). That doc's export numbers already use the 0-based basis above.

## Seed for sequence 3100

For NY-31, in the `SequenceOverride` shape (C2) of `crates/resources/src/base/sequence_overrides.rs:137-181`, under event set 1600 (C1).

- **Sequence**: 3100
- **Event id**: 1001 (C1). Cooked Effect_Source rows use 1001 32 times. **ORIGINAL CLIENT VERIFIED** (usage).
- **Script**: `KIS-abilities_human.KIS-SA_Effect_Source` (export #2609). **ORIGINAL CLIENT VERIFIED** (script).

| NVP name | Value | Class |
| --- | --- | --- |
| `sAnimOneShot` | `sAttack1` | asset ORIGINAL CLIENT VERIFIED (`ScavDog_Anim` #16); pairing RECONSTRUCTED |
| `cAnimOneShot` | `sAttack1` | RECONSTRUCTED. It matches the Titan rows; the ScavDog has no `cPlayback` node, so this op is expected to do nothing (STRONGLY INFERRED). NY-31 may drop it |
| `useAnims` | `1` | STRONGLY INFERRED: Switch link 1, the blended pair; the Titan rows use it; 11 cooked rows pass `1` |
| `pfx1` | `VFX-ScavDog.VFX-Attack` | asset ORIGINAL CLIENT VERIFIED (#321 ParticleSystem); pairing STRONGLY INFERRED (name only) |
| `pfx1Socket` | `Top` | STRONGLY INFERRED (only head socket; the default `Origin` is the root bone, not the head) |
| `sfx1` | `mob_scav/s/attack` | bank structure ORIGINAL CLIENT VERIFIED; path STRONGLY INFERRED; runtime resolution UNRESOLVED until a lab run |

The binding as a whole is **RECONSTRUCTED**: the 2009 client never paired these assets in any cooked record (Q4). Every asset comes from the ScavDog's own packages or its own audio bank (D-NY2).
