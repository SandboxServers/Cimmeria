# Death Kismet graph and humanoid death anims (NY-53i-b)

Packet NY-53i-b of the npc-combat-v1-2 campaign (2026-11-28). It answers C3, C4 and C9 of the NY-53e death audit § 5 and carried item 1 of the NY-53e ruling (humanoid death anims).

**Static evidence only.** Every claim comes from reading cooked client package export and import tables. No client run, no lab, no Ghidra. TEST ONLY / NOT TESTED LIVE.

Evidence classes: **ORIGINAL CLIENT VERIFIED** (read from a client package), **STRONGLY INFERRED**, **RECONSTRUCTED**, **UNRESOLVED**.

## Reproduce

`<QA tree>` is your `Stargate Worlds-QA\Working` folder. `PackageReader` is `tools/upk_parser.py`, run as `python -I tools/upk_parser.py <file> --exports N` or `--imports N`, where `N` is a count limit. The readers the coder used were throwaway scratch scripts over the parser. They are not committed, so the commands in the steps below reproduce the listings, not the scripts.

1. `<QA tree>\SGWGame\CookedPC\Packages\KIS-abilities_human.upk`: export 2584 is `Sequence 'Death'` (0-based export index). Run `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-upk --bin extract_kismet -- "<QA tree>\SGWGame\CookedPC\Packages\KIS-abilities_human.upk" --graph` for the sequence hierarchy and event chains (the binary has no `--help`; with no argument it prints usage). This command was NOT RUN for this packet and the tool is documented for `.umap` files and zone directories, so its output on a `.upk` is UNVERIFIED; the verified listing is the `upk_parser.py` one below. The export listing comes from `python -I tools/upk_parser.py "<QA tree>\SGWGame\CookedPC\Packages\KIS-abilities_human.upk" --exports 2600`. List the exports whose outer is 2584 (202 children, 66 of them `ObjectRedirector`), then read each child's `OutputLinks`, `VariableLinks` and `InputLinks`.
2. `<QA tree>\SGWGame\CookedPC\Packages\Character\KD_MOBs.upk`: export 0 (`MOB-Death`) and export 1 (`MOB-Hit`), class `ComponentKismetData`.
3. `Character\MOB_Goauld_Drone.upk` export 46, `MOB_StraegisBeacon.upk` export 25 and `MOB_StraegisFighter.upk` export 62: the per-body `Death_MOB_*` `ComponentKismetData`.
4. `Character\HM_Animation.upk`, `JM_Animation.upk` and `GM_Animation.upk`: every `AnimSequence` export, reading `SequenceName`, `SequenceLength` and `NumFrames`.
5. The import tables of `Character\BS_HumanMale.upk`, `BS_JaffaMale.upk`, `BS_GoauldMale.upk`, `MOB_BattleWalker.upk`, `MOB_AncientDrone.upk` and `MOB_StraegisTitan.upk`. Command, for example: `python -I tools/upk_parser.py "<QA tree>\SGWGame\CookedPC\Packages\Character\BS_HumanMale.upk" --imports 80`.
6. All 14 `KIS-*.upk` packages under `Packages\`: every `SeqVar_Name` export, looking for a `NameValue` of `Death`, `Death1` or `Death2`.

**Two parser gotchas:**

- **ByteProperty tags.** `upk_parser.py` skips an 8-byte enum `FName` in every `ByteProperty` tag when `epic_version >= 445`. These packages are Epic 486, licensee 8. That `FName` only appears in the tag from version 633, so at 486 the skip misaligns every later property: `KD_MOBs` decodes as garbage until it is removed. Not fixed here (out of scope).
- **AnimSequence exports.** Their object names are all `AnimSequence`. The sequence name is the `SequenceName` property. A strict tagged-property walk fails on these exports, so read the scalar tags only, starting after the 4-byte header.

## Summary

- **The script plays fixed names.** `KIS-abilities_human.Death` (the sequence the server's 2140 death event names) looks up the body's `Abilities`/`Death` slot data. It uses only the slot's float to choose a variant. It plays the fixed animation names `sDeath1`/`sDeath2` (with `cDeath1`/`cDeath2` on the `cPlayback` node). A `NonWitness` client (late joiner, STRONGLY INFERRED) gets `sDeath1Pose`/`cDeath1Pose` or `sDeath2Pose` instead.
- **Every body with a `MOB-Death` or `Death_MOB_*` hook plays variant 1.** Every `Death` hook read here (the four in the table under "What the hooks hold") carries float 1.0, so a body with one of them always plays variant 1: `sDeath1`. The voice hooks in `KD_VOX-Human` carry no float (see the humanoid section), so this does not extend to them.
- **No hook means a coin flip.** A body with no hook takes the `Failed` branch, which forces a uniform random pick between variants 1 and 2.
- **The body hook names no animation.** `KD_MOBs.MOB-Death` is slot data, keyed `Death`, carrying 1.0. Its object, name and string fields (emitter, bone and sound) are the other inputs the graph reads.
- **Witnesses never play the pose.** For a witness, every death one-shot's `Completed` output fires `SeqAct_FreezeThaw` #990 on its `Freeze` input. The last frame of `sDeath1` is held by a freeze. `sDeath1Pose` is not played.
- **Titan `Death`: unreachable.** No `SeqVar_Name` in any of the 14 KIS packages holds `Death`, so no Kismet graph in them plays the Titan's `Death` sequence (C3). The Ancient Drone's `Death1`/`Death2` are unreachable for the same reason.
- **Humanoid sets.** `BS_HumanMale`, `BS_JaffaMale` and `BS_GoauldMale` each have six AnimSets with a full death set: `sDeath1`, `sDeath2`, `cDeath1`, `cDeath2` and the four poses. Two `BS_HumanMale` sets name one pose `sDeathPose2`, which the graph never asks for. `BS_JaffaMale` and `BS_GoauldMale` import no death hook; `BS_HumanMale` imports four voice hooks keyed `VOX_HM1` to `VOX_HM4` (see the humanoid section).

## C4: does `Death` read the body's hook, and what plays without one?

### The graph

`KIS-abilities_human.upk` export 2584, `Sequence 'Death'`. **ORIGINAL CLIENT VERIFIED** (export reads) for every node and link in this section.

Class counts among the 136 non-redirector children:

| Class | Count | Class | Count |
|---|---|---|---|
| `SeqVar_Name` | 14 | `SeqAct_PlaySound` | 4 |
| `SeqVar_String` | 14 | `SequenceFrameWrapped` | 4 |
| `SeqAct_PlayOneShot` | 12 | `SeqVar_Int` | 4 |
| `SeqVar_Named` | 8 | `SeqVar_Union` | 4 |
| `SeqAct_SetInt` | 7 | `SeqAct_FreezeThaw` | 3 |
| `SeqAct_Switch` | 6 | `SeqAct_Gate` | 3 |
| `SeqVar_Object` | 6 | `SeqAct_Log` | 3 |
| `SeqAct_ComponentSlotData` | 5 | `SeqAct_SetFloat` | 3 |
| `SeqVar_RandomInt` | 5 | `SeqCond_CompareObject` | 3 |
| `SeqEvent_EntityDeath` | 2 | `SeqAct_Delay` | 2 |
| `SeqAct_PlayMusic` | 2 | `SeqVar_Player` | 2 |
| `SGWSeqAct_DSPEffect` | 2 | `SGWSeqAct_ApplyDSP` | 1 |
| `SeqEvent_ActionEnd` | 1 | `SeqAct_SpawnEmitter` | 1 |
| `SeqAct_Interp` | 1 | | |

These are the main classes only, so the table does not sum to 136.

Entry: `SeqEvent_EntityDeath` #2532, with `Primary Target` bound to `SeqVar_Object` #3427.

| Output | Goes to |
|---|---|
| `Witness` | `ComponentSlotData` #739 (input 14, `Entity Death`), `CompareObject` #2332, `ComponentSlotData` #740 |
| `NonWitness` | `ComponentSlotData` #737 (input 14) |
| `Finish` | `Gate` #995, `CompareObject` #2331 |

`SeqEvent_ActionEnd` #2406 also feeds #739. The second `SeqEvent_EntityDeath` (#2533, at the far right of the canvas), `SeqEvent_EntityAllyAction` #2527 and `SeqEvent_EntityEnemyCombat` #2538 have no output links.

### The hook read (witness path)

`SeqAct_ComponentSlotData` #739 has Target #3427, `SlotName = 'Abilities'` and `KeyName = 'Death'`. Its outputs write an object var (#3428), a name var (#3227), a float var (#4271) and a string var (#3815). Of its 31 input links (`Ability Begin` … `Designer 3`), only input 14, `Entity Death`, is unhidden.

| Step | Node | What it does |
|---|---|---|
| hook found | `Loaded` → `Switch` #2099 | Index = float #4271, the hook's float |
| no hook | `Failed` → `SetInt` #1640 → #2099 | Writes 2 into #4271 first |
| index 1 | #2099 `Link 1` → `SetInt` #1638 | `RandomInt` 1..1 → #3155 |
| index 2 | #2099 `Link 2` → `SetInt` #1639 | `RandomInt` 1..2 → #3155 |
| variant | `Switch` #2100, index #3155 | Link 1 or Link 2 |

| #2100 link | Animation one-shots | Also fires |
|---|---|---|
| `Link 1` | #1362 `sDeath1` (default player, mask nodes `MaskChooser`, `PlaybackChooser`); #1363 `cDeath1` (`SequencePlayerNode = cPlayback`) | `PlaySound` #1499 (cue from string #3815), `CompareObject` #2330, `PlaySound` #1496 (`VOX Hit`) |
| `Link 2` | #1365 `sDeath2`; #1366 `cDeath2` (`cPlayback`) | the same three |

`CompareObject` #2330 checks object #3428 against null. On `A != B` it fires `SpawnEmitter` #1973, attached at the bone named in #3227, and then `SetObject` #1682.

All six death one-shots have `bSearchAnimTree = True`.

### What the hooks hold

| Hook | Package, export | `KeyName` | `SequenceEvent` | Float | Object / name / string |
|---|---|---|---|---|---|
| `MOB-Death` | `KD_MOBs.upk` 0 | `Death` | 15 | 1.0 | Recoil subobject #6; no emitter |
| `Death_MOB_Goauld_Drone` | `MOB_Goauld_Drone.upk` 46 | `Death` | 15 | 1.0 | `WFX-TurretDeathT1` / none / `mob_caDroneFlyer/s/death1` |
| `Death_MOB_StraegisBeacon` | `MOB_StraegisBeacon.upk` 25 | `Death` | 15 | 1.0 | `Str-BeaconDeath` / `Bone_Heart` / none |
| `Death_MOB_StraegisFighter` | `MOB_StraegisFighter.upk` 62 | `Death` | 15 | 1.0 | `Str-Death` / `Heart` / none |

**ORIGINAL CLIENT VERIFIED** (export reads). `KD_MOBs.upk` export 1, `MOB-Hit`, is `KeyName 'Hit'`, `SequenceEvent 7`, with a Recoil var and no float var.

No hook names an animation. The slot data feeds only the variant float, the emitter, the bone and the sound. **ORIGINAL CLIENT VERIFIED:** `SeqAct_ComponentSlotData` has no name-to-animation output, and every one-shot's `AnimationName` is bound to a constant `SeqVar_Name`.

### Per body

| Body | Hook | Script plays | Body has it? | Class |
|---|---|---|---|---|
| Any body importing `KD_MOBs.MOB-Death`, or with a local `Death_MOB_*` | float 1.0 | always `sDeath1` + `cDeath1` | per body; see the NY-53e audit § 4 | ORIGINAL CLIENT VERIFIED (graph, hooks) |
| BattleWalker 70 (`MOB_BattleWalker.upk`) | imports `KD_MOBs.MOB-Death` | `sDeath1` (4.733 s, 142 frames, `BattleWalker_Anim` export 40) | yes | ORIGINAL CLIENT VERIFIED (import table, sequence) |
| Ancient Drone 81 (`MOB_AncientDrone.upk`) | none imported, none exported | random `sDeath1` or `sDeath2` | **no**: its sequences are `Death1` (2.467 s) and `Death2` (3.433 s) | ORIGINAL CLIENT VERIFIED (tables); result on screen UNRESOLVED |
| Straegis Titan 79 (`MOB_StraegisTitan.upk`) | none imported, none exported (BodyComponent export 31 has empty `KismetData`) | random `sDeath1` or `sDeath2` | **no**: only `Death` (export 21, 10.967 s, 329 frames) | ORIGINAL CLIENT VERIFIED (tables); result on screen UNRESOLVED |
| `BS_HumanMale`, `BS_JaffaMale`, `BS_GoauldMale` | BS_HumanMale: `Death_HM1..4` from `KD_VOX-Human` (key `VOX_HM<n>`, no float); Jaffa, Goauld: none | Jaffa, Goauld: random `sDeath1` or `sDeath2`; Human: UNRESOLVED (random only if the `Death` key is not found) | yes; see the humanoid section | ORIGINAL CLIENT VERIFIED (tables) |

**Correction to the NY-53e audit § 4.** That table lists BattleWalker as "no local KD". That is right: `MOB_BattleWalker.upk` has no `ComponentKismetData` export. But its import table names `KD_MOBs` and `MOB-Death`, so it does have the shared hook. That is **ORIGINAL CLIENT VERIFIED** for the import. That the BodySet's `KismetData` array references it is **STRONGLY INFERRED**, since the array itself was not walked.

**What a missing name does on screen is UNRESOLVED.** `USeqAct_PlayOneShot` vfunc_0 `0x00dc8b80` is a stub, and the one-shot's behaviour is UnrealScript (NX-07, see `ability-client-hook-anchors.md`). The live effect of asking a tree for a name its AnimSets lack was not observed. The likely result is no animation followed by the `Completed` → `Freeze` chain, but this is a hypothesis. For the Titan, the NX notes add that its AnimTree has no slot or sequence-list player at all, so even a valid name may have nowhere to play.

## C4/C9: what does `KD_MOBs.MOB-Death` play, and is `sDeath1Pose` held?

1. **`MOB-Death` plays nothing itself.** It is a `ComponentKismetData` with `KeyName 'Death'` and float 1.0. Its only effect on the animation is to steer `Switch` #2099 to `Link 1`, and so `Switch` #2100 to `sDeath1`/`cDeath1`. **ORIGINAL CLIENT VERIFIED.**
2. **The witness path never plays a pose.** None of #1362, #1363, #1365 or #1366 links on to a pose one-shot. Each one's `Completed` output goes to `SeqAct_FreezeThaw` #990, input 0. #990's input links are `[0] Freeze`, `[1] Thaw`, target #3427. **ORIGINAL CLIENT VERIFIED.** That freezing a skeletal actor holds its current, final frame is **STRONGLY INFERRED** from the node name and the UE3 `SeqAct_FreezeThaw` contract. The native or script body was not read.
3. **The pose is on the `NonWitness` branch.** `NonWitness` → `ComponentSlotData` #737 (same slot and key; float into #4270; `Failed` → `SetInt` #1637 writes 2). Then `Switch` #2097 → `SetInt` #1636 (1..1) or #1635 (1..2) → #3152 → `Switch` #2098:
   - `Link 1`: #1361 `sDeath1Pose` and #1359 `cDeath1Pose` (`cPlayback`).
   - `Link 2`: #1367 `sDeath2Pose` and #1368, also `sDeath2Pose`, on `cPlayback`.

   All four go on to `Freeze` #990. **ORIGINAL CLIENT VERIFIED.** #1368 names `sDeath2Pose` where its sibling pattern implies `cDeath2Pose`. This reads as a 2009 authoring slip and has no effect on any NPC.
4. **The `Finish` output (death over).** `Gate` #995 `Out` goes to two places:
   - `Delay` #818 (`Duration` 2.4 s), then `FreezeThaw` #988 input 1, `Thaw`.
   - `FreezeThaw` #989 input 1, `Thaw`. Its `Finished` output fires one-shots #1369 and #1364 `xFocus` (priority override 200, the second on `cPlayback`).

   **ORIGINAL CLIENT VERIFIED.** What drives `Finish` (respawn, despawn or revive) is UNRESOLVED.

**Answer to C9:** a witness holds the final frame of `sDeath1` by `Freeze`, never `sDeath1Pose`. The one-frame `sDeath1Pose` plays only on the `NonWitness` branch and then freezes. That a client entering AoI after the death takes that branch is STRONGLY INFERRED from the output name; what fires `Witness` versus `NonWitness` was not traced (UNRESOLVED).

## C3: can the Titan's `Death` be reached?

- **`KIS-abilities_human.Death`: no.** Its 14 `SeqVar_Name` constants feed the 12 one-shots. The animation names among them are `sDeath1`, `sDeath2`, `cDeath1`, `cDeath2`, `sDeath1Pose`, `cDeath1Pose`, `sDeath2Pose` and `xFocus`. None is `Death`. **ORIGINAL CLIENT VERIFIED.**
- **All 14 `KIS-*.upk` packages: no.** No `SeqVar_Name` export holds `Death`, `Death1` or `Death2`. **ORIGINAL CLIENT VERIFIED** (full sweep of `KIS-Abilities`, `KIS-abilities_asgard`, `_asguard`, `_commando_m16`, `_goauld`, `_human`, `_jaffa`, `_scientist_m16`, `_soldier_m16`, `_straegis`, `_tests`, `KIS-DialogVO`, `KIS-Global` and `KIS-LogicModules`).
  - Many one-shots carry a default `AnimationName = sDeath` as a scalar property. In every case read, a `SeqVar_Name` bound to the variable link overrides it. No body set read here carries a sequence named `sDeath`.
  - `KIS-abilities_human.upk` export 2589, `Sequence 'KIS-death'`, holds one such one-shot (#1371). The server's death event names `Death`, not `KIS-death`.
- **The Titan's own `turnAndDie` sequence: no.** `straegis-titan-vfx-and-tasker.md` (line 172) records it as Interp #1106, BIE #1337, PlayOneShot #1395 `'sDeath1'` and FreezeThaw #992. It names `sDeath1`, which the Titan AnimSet lacks. **ORIGINAL CLIENT VERIFIED** (cited finding).
- **The one-shot path at `straegis-titan-assets.md` line 180:** that path is `SeqAct_PlayOneShot` with `bSearchAnimTree`. All of its callers found here pass a fixed name, and none passes `Death`. **ORIGINAL CLIENT VERIFIED** for the KIS packages.
- **Map packages: UNRESOLVED.** The Kismet embedded in `.umap` files was not swept. A level-script one-shot naming `Death` is the only place left to look.

**Answer to C3:** not reachable from the death graph, from any KIS package, or from `turnAndDie`. The Titan's 10.967 s `Death` is orphaned in the shipped Kismet. Any path to it would be a map's own Kismet (unswept) or a client or content patch.

## Humanoid death anims (carried item 1)

**Body sets per template.** CURRENT CIMMERIA IMPLEMENTATION (seed reads; the seed is a Giza reconstruction, not client data):

| Template | Body set | Seed |
|---|---|---|
| 24 | `BS_HumanMale` | `db/resources/Entities/Seed/entity_templates.sql:437` |
| 1395 | `BS_HumanMale` | `entity_templates_debug_area_roster.sql:7` |
| 34 | `BS_JaffaMale` | `entity_templates.sql:81` |
| 82 | `BS_JaffaMale` | `entity_templates.sql:155` |
| 1380, 1381 | `BS_JaffaMale` | `entity_templates_debug_area_reference.sql:12,14` |
| 211 | `BS_GoauldMale` | `entity_templates.sql:874` |

**Anim packages.** Each body package imports its anim package and AnimSets. ORIGINAL CLIENT VERIFIED (import tables):

- `BS_HumanMale` → `HM_Animation`: `Generic`, `Hand2Hand`, `Knife`, `OneHanded`, `Relaxed`, `StaffShared`, `TwoHanded`.
- `BS_JaffaMale` → `JM_Animation`: the same seven.
- `BS_GoauldMale` → `GM_Animation`: `Generic`, `Hand2Hand`, `Knife`, `OneHanded`, `Relaxed`, `RibbonDevice`, `StaffShared`.

`BS_HumanMale` also imports `KD_VOX-Human` and four `ComponentKismetData` objects from it, `Death_HM1` to `Death_HM4` (ORIGINAL CLIENT VERIFIED, import table and `KD_VOX-Human.upk` exports 6-9). Each has `SequenceEvent` 15, `KeyName` `VOX_HM<n>` (not `Death`), a voice string `animsfx_avatar/vox/hm<n>_death` and an `ActorID_HM<n>` object var, and no float var. They are voice-over hooks. Whether the Death graph's lookup (slot `Abilities`, key `Death`) ever finds one is UNRESOLVED, because the BodySet's slot wiring was not walked. `BS_JaffaMale` and `BS_GoauldMale` import no death `ComponentKismetData`.

`Generic`, `StaffMelee` and `StaffRanged` hold no death sequences in any of the three packages. Each pose is 1 frame, 0.033 s.

**`HM_Animation.upk` (786 AnimSequences).** ORIGINAL CLIENT VERIFIED.

| Set | `sDeath1` / `cDeath1` | `sDeath2` / `cDeath2` | Poses | Extra |
|---|---|---|---|---|
| `Hand2Hand` | 2.267 s, 68 fr | 1.467 s, 44 fr | `sDeath1Pose`, `cDeath1Pose`, `cDeath2Pose`, **`sDeathPose2`** | |
| `Knife` | 2.267, 68 | 1.467, 44 | same as `Hand2Hand`, incl. **`sDeathPose2`** | |
| `OneHanded` | 2.233, 67 | 1.467, 44 | all four | |
| `Relaxed` | 2.267, 68 | 1.467, 44 | all four | `sDeath3` 1.467 s, 44 fr; `sDeath3Pose` |
| `StaffShared` | 2.300, 69 | 1.467, 44 | all four | |
| `TwoHanded` | 2.300, 69 | 1.467, 44 | all four | |

**`JM_Animation.upk` (738 AnimSequences).** ORIGINAL CLIENT VERIFIED. All four poses are present in every set.

| Set | `sDeath1` / `cDeath1` | `sDeath2` / `cDeath2` |
|---|---|---|
| `Hand2Hand` | 2.333 s, 70 fr | 1.467 s, 44 fr |
| `Knife` | 2.333, 70 | 1.467, 44 |
| `OneHanded` | 2.300, 69 | 1.467, 44 |
| `Relaxed` | 2.333, 70 | 1.467, 44 |
| `StaffShared` | 2.467, 74 | 1.467, 44 |
| `TwoHanded` | 2.333, 70 | 1.467, 44 |

**`GM_Animation.upk` (732 AnimSequences).** ORIGINAL CLIENT VERIFIED. All four poses are present in every set.

| Set | `sDeath1` | `cDeath1` | `sDeath2` / `cDeath2` |
|---|---|---|---|
| `Hand2Hand` | 1.933 s, 58 fr | 1.667 s, 50 fr | 1.467 s, 44 fr |
| `Knife` | 1.933, 58 | 1.667, 50 | 1.467, 44 |
| `OneHanded` | 1.867, 56 | 1.867, 56 | 1.467, 44 |
| `Relaxed` | 1.933, 58 | 1.900, 57 | 1.467, 44 |
| `RibbonDevice` | 1.933, 58 | 1.667, 50 | 1.467, 44 |
| `StaffShared` | 2.300, 69 | 2.300, 69 | 1.467, 44 |

**What a humanoid NPC plays.** With no `Death` hook (BS_JaffaMale, BS_GoauldMale), the graph picks variant 1 or 2 at random (`RandomInt` 1..2), giving `sDeath1` or `sDeath2` from whichever set is active. **ORIGINAL CLIENT VERIFIED** for the graph and the assets. Every listed set has both names, so the witness animation never misses. For `BS_HumanMale` (templates 24, 1395) whether the voice hooks satisfy the lookup is UNRESOLVED, and if one is found, the float var is absent, so which `Switch` #2099 link fires is UNRESOLVED.

- **The `NonWitness` pose (late joiner, STRONGLY INFERRED) can miss on two sets.** Variant 2 names `sDeath2Pose`. `HM_Animation`'s `Hand2Hand` and `Knife` sets only have `sDeathPose2`, so a `NonWitness` client (late joiner, STRONGLY INFERRED) on those sets gets a miss. **ORIGINAL CLIENT VERIFIED** for the names. The effect on screen is UNRESOLVED.
- **Which set is active at death is UNRESOLVED.** The stance or weapon choice belongs to the AnimTree chooser nodes, which were not read.
- **Timing.** The longest humanoid death runs 2.467 s (JM `StaffShared`). The shortest `sDeath2` runs 1.467 s.

## Open questions

1. What `SeqAct_PlayOneShot` does with a name the target's AnimSets lack: no animation and an immediate `Completed`, or no `Completed` at all. The UnrealScript body, or a lab probe on an Ancient Drone kill, would settle it. UNRESOLVED.
2. Whether any `.umap` level Kismet names the Titan's `Death`. A sweep of `SeqVar_Name` across the Straegis map packages would settle it. UNRESOLVED.
3. What drives the `SeqEvent_EntityDeath` `Finish` output, which leads to the `Thaw` and `xFocus` chain. UNRESOLVED.
4. Which humanoid AnimSet is active at death for a given NPC (its stance or weapon). UNRESOLVED.
5. Whether the BattleWalker BodySet's `KismetData` array is what references the imported `KD_MOBs.MOB-Death`. STRONGLY INFERRED; walk the BodySet to confirm.
6. Whether `BS_HumanMale`'s `Death_HM1..4` (key `VOX_HM<n>`, no float) answer the `Abilities`/`Death` lookup, and what `Switch` #2099 does with a loaded hook that has no float. Walk the BodySet and its BodyComponent slot names. UNRESOLVED.
7. What makes `SeqEvent_EntityDeath` fire `Witness` versus `NonWitness` on a client (live event 2140, or entity creation of an already-dead entity). UNRESOLVED.

## Cause table

| cause | answer | class | server fix implied? |
|---|---|---|---|
| C3: Titan `Death` never plays | No shipped KIS graph names `Death`: not the death graph, not any of 14 KIS packages, not `turnAndDie` (which names `sDeath1`). Map Kismet was not swept. | ORIGINAL CLIENT VERIFIED (KIS); UNRESOLVED (maps) | No. The server cannot pick the animation name: event 2140 carries no NVPs and the graph uses constants. Reaching `Death` needs a content or client patch (maintainer decision). |
| C4: hook vs no hook | The graph reads `Abilities`/`Death` slot data, but only its float picks a variant (1.0 gives `sDeath1`) for the four hooks read; a miss picks `sDeath1` or `sDeath2` at random. Animation names are fixed. Ancient Drone (`Death1`/`Death2`) and Titan (`Death`) have no matching name. BattleWalker does have the hook, through an import of `KD_MOBs.MOB-Death`. | ORIGINAL CLIENT VERIFIED (graph, hooks, tables); UNRESOLVED (on-screen result for a missing name) | No. Nothing the server sends changes the choice. Fixing the Ancient Drone and Titan needs renamed sequences or a patched graph. |
| C9: `sDeath1Pose` held? | Witnesses freeze on the last frame of `sDeath1` (`Completed` goes to `Freeze` #990); the pose plays only for non-witnesses, then freezes. | ORIGINAL CLIENT VERIFIED (links); STRONGLY INFERRED (freeze holds the final frame); STRONGLY INFERRED (NonWitness = late joiner) | No for the hold. The server's only role is the witness split: a client that sees event 2140 live gets the animation, and a `NonWitness` client (late joiner, STRONGLY INFERRED) gets the pose. |
