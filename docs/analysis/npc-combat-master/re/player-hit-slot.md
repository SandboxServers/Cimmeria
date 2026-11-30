# Player hit slot and the Sing_Target gate (NM-C06, NY-53m, carries F5)

Status: docs only. Nothing here is live-verified: TEST ONLY / NOT TESTED LIVE. No lab, no x64dbg, no live client was used.

Question (ny-53a-ruling F5, from [ny-53a-ruling.md](../../npc-combat-v1-2/worknotes/ny-53a-ruling.md)): what `Sing_Target` `PlayOneShot` 2368 plays, the export number of its `SeqCond_CompareObject`, and what the player body's `Abilities` slot holds for key `Hit`.

Inputs reused: [hit-reaction-pipeline.md](../../../reverse-engineering/findings/hit-reaction-pipeline.md) (§ D-NY9c and D-NY9f, the `Sing_Target` paragraph, and the Open questions), and [hit-reaction-pipeline-ny03.md](../../../../.claude/agent-memory/game-archaeology-specialist/hit-reaction-pipeline-ny03.md).

## Numbering convention

Export numbers in this doc are 1-based (`KismetNode.export_index`, [kismet_extractor.py](../../../../tools/kismet_extractor.py)). `tools/upk_parser.py --all` prints 0-based `[n]` indices, so export N is `[N-1]` in that dump. The earlier "PlayOneShot 2368" label in `hit-reaction-pipeline.md` is wrong (the findings doc did not identify 2368's class): export 2368 is a compare, not a PlayOneShot.

## F5 answer, part 1: the gate is export 2368

Read with `extract_kismet_node` on `KIS-abilities_human.upk` (ORIGINAL CLIENT VERIFIED, the link graph of `KIS-SA_Sing_Target`):

| Export (1-based) | Class | Links |
|---|---|---|
| 802 | `SeqAct_ComponentSlotData` | Loaded → 1026. Target ← 3657, Key Name ← 4125, Slot Name ← 4140, Object ← 3661, Name → 3341, Name2 → 3338, Float → 3079, String → 4128 |
| 904 | `SeqAct_Delay` | Finished → 2368, 1562, 1882. Duration ← 3079 |
| **2368** | `SeqCond_CompareObject` | **A != B → 1411, 1412**. A ← 3658 (`SeqVar_Object`), B ← 3778 (`SeqVar_Player`) |
| 1411 | `SeqAct_PlayOneShot` | Target ← 3658, AnimationName ← 3341. No outputs |
| 1412 | `SeqAct_PlayOneShot` | Target ← 3658, AnimationName ← 3338. No outputs |

Arrows: an output link is written `Out → export`. For a variable link, `Var ← n` means the node reads variable n and `Var → n` means it writes n. The extractor prints every variable link as `desc -> var` with no direction, so the read or write direction is STRONGLY INFERRED from the class's role (802's `Float` 3079 is delay 904's `Duration`; 3341 and 3338 are the `AnimationName` inputs of 1411 and 1412).

So the compare that gates both shots is export 2368, and it fires its `A != B` output only when the target is not the local player (`SeqVar_Player` 3778). This is the same local-player skip as `Burst_Target` 2338 (ORIGINAL CLIENT VERIFIED wiring). The `Sing_Target` skip is therefore no longer STRONGLY INFERRED; the rest of the chain still is.

The delay 904 finishes into three nodes (2368, 1562, 1882). Only 2368 reaches the flinch shots. 1562 is `SeqAct_PlaySound` 'VOX Hit' and 1882 is `SeqAct_SetString`. Compares 2369 (`A == B` → 1358) and 2370 (`A != B` → 801) are in the same template and are not traced here; export 2367 belongs to `KIS-SA_Sing_Source_Ground`, not to `Sing_Target`.

## F5 answer, part 2: what 1411 and 1412 play

- The shots play `AnimationName` from `SeqVar_Name` 3341 (for 1411) and 3338 (for 1412) (ORIGINAL CLIENT VERIFIED wiring).
- 3341 is the `Name` output of `SeqAct_ComponentSlotData` 802, which reads the Source `Weapon` slot with key `Hit` (`hitDamage`) through `Key Name` 4125 and `Slot Name` 4140. So 1411 plays the name read from the attacker's weapon KD (ORIGINAL CLIENT VERIFIED wiring; which KD field the name comes from is UNRESOLVED, see the next bullet; `KD_WP-Human` export 290 carries `sHit`).
- 3338 is the `Name2` output of 802, as 3341 is its `Name` output; both are `SeqVar_Name` commented 'kismet data name'. 1412 therefore plays a second name from the same Source `Weapon`/`Hit` KD read (ORIGINAL CLIENT VERIFIED wiring). Which KD field fills `Name` and which fills `Name2` (for example `cHit` versus `sHit`) is UNRESOLVED.
- 1411 is commented 'Crouch' and sets `SequencePlayerNode` `cPlayback`; 1412 is commented 'Stand' and sets neither `SequencePlayerNode` nor `bSearchAnimTree` (ORIGINAL CLIENT VERIFIED properties). Neither shot sets `bSearchAnimTree`, unlike `Burst_Target` 1384. Whether the name played is an animation or a sound is UNRESOLVED; the sound path is a different node, 1562 (`SeqAct_PlaySound`, 'VOX Hit'), which is also fed by delay 904 and is not gated by 2368 (ORIGINAL CLIENT VERIFIED wiring).

## F5 answer, part 3: the player body's `Abilities` slot, key `Hit`

UNRESOLVED. What was checked:

- `Burst_Target` 758 reads the Target pawn's `Abilities` slot, key `Hit`, and feeds `PlayOneShot` 1384 (findings § D-NY9c). It is the only template that reads the target body.
- `Sing_Target` never reads the target body (802 reads the Source `Weapon` slot only; the target is only compared against `SeqVar_Player` 3778).
- The contents of the player body's `Abilities` slot were not read. The player body package under `CookedPC\Packages\Character` was not dumped in this packet.

Next step (not done here): dump the `Abilities` `ComponentKismetData` entries of the player body package and check whether key `Hit` exists there. Until then, a live self-flinch on a burst hit stays "not by itself a contradiction" as the findings say.

## Effect on the matrix

- Single-shot hits by NPCs: the compare 2368 gates the flinch on target `!=` local player. A flinch on the player's own screen from a single-shot hit is not predicted by this gate (ORIGINAL CLIENT VERIFIED wiring, STRONGLY INFERRED result).
- Burst hits: unchanged (2338 gate; 758 target-body lookup UNRESOLVED).

## Open items

- The `Abilities` `Hit` contents (part 3).
- Which KD field fills 802 `Name` (3341) versus `Name2` (3338).
- Whether 1411 (Crouch) and 1412 (Stand) play an animation by name, and the stance that picks between them (part 2).
- Correct the "PlayOneShot 2368" label in `hit-reaction-pipeline.md` (out of this packet's file list; flagged to the orchestrator).
