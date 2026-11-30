# Why some combat bodies show no death animation (NM-C10)

Type: RE finding (analysis). Packet NM-C10, NPC combat master campaign. Last updated: 2026-11-30.

**TEST ONLY / NOT TESTED LIVE.** Everything here comes from static reads: the cooked client packages read with `tools/upk_parser.py` (read only, no copies written), the existing findings this page links, and the Cimmeria server source. There was no lab run, no x64dbg session and no live client. This page quotes only package names, export numbers, node names, property names and short values.

Export numbers are 1-based, as in [oneshot-route.md](oneshot-route.md) and [creature-oneshot-activation.md](../../../reverse-engineering/findings/creature-oneshot-activation.md).

Each claim carries two labels. The first is the campaign evidence class: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED or UNRESOLVED. The second is Lomiada's status label.

## TL;DR

- **The server sends the same death packet for all five bodies.** The client graph then plays `sDeath1` on the `Playback` node for every body here except the Ancient Drone. So the failure is in what the client does with that packet, and it differs per body.
- **The difference between 74/75 and 71/73 is one node name.** The Carnosaur (71) and Lenny (73) AnimTrees name their top `AnimNodeBlendList` `PlaybackChooser`. The AMBRat (74) and Rhinolion (75) trees have the same `AnimNodeBlendList`, with the same two children (locomotion, then `Playback`), but no `NodeName`. BattleWalker (70), which also passes, names it `PlaybackChooser` too. ORIGINAL CLIENT VERIFIED / Original asset verified.
- **Why the name matters.** Every death one-shot lists the mask node `PlaybackChooser` with `bSearchAnimTree = True` and `BeginTarget = 1`. On the passing bodies that entry switches the blend list to child 2, `Playback`, so `sDeath1` shows. On 74 and 75 the mask lookup finds nothing and skips it without an error. The blend list then stays on child 1 (locomotion), and `sDeath1` plays at weight 0, so nothing shows on screen. STRONGLY INFERRED / Strongly inferred: it matches all five UAT results, but the mask-to-blend-list call was not traced live.
- **Verdicts.**
  - 71 Carnosaur and 73 Lenny: no change (they pass).
  - 74 AMBRat and 75 Rhinolion: **client patch.** Add the name `PlaybackChooser` and set it as the `NodeName` of AnimTree export #7 (AMBRat) and #11 (Rhinolion). No server row can name a tree node.
  - 81 Ancient Drone: **client patch** (NM-K08). Its tree has no `Playback` and no `PlaybackChooser`, and its AnimSet holds `Death1`/`Death2`, not the `sDeath1`/`sDeath2` the graph asks for.
- **Side finding for the attack one-shots (NM-C14, D-NY9).** The `KIS-SA_Effect_Source` one-shots also mask `PlaybackChooser`, but with `bSearchAnimTree = False`. A BodySet patch that caches only `Playback` would let the attack play, but it would still play hidden. It needs `PlaybackChooser` cached too, and 74/75 need the node name first. STRONGLY INFERRED / Strongly inferred.

## 1. What the server sends

CURRENT CIMMERIA IMPLEMENTATION / Not tested (read from source and seeds; the UAT shows the corpse and the respawn, but the death packet itself was not tapped).

- `send_death_sequence` in `crates/cell-combat/src/cell/abilities/death/side_effects.rs:33` uses event set 1025 for every entity (line 38). It sends event `EVENT_ENTITY_DEATH = 5001` (line 26) as sequence 2140, script `KIS-abilities_human.Death`, with no NVPs.
- The template's own event set (570) is not read on this path. Set 570 binds sequence 1104 to the same script, so reading it would change nothing for these bodies.
- The order on the wire is the HEALTH update, then `onStateFieldUpdate` (BSF_DEAD set, BSF_InCombat cleared), then `onSequence`.
- The corpse stays until the spawn row's respawn_secs runs out (crates/cell-combat/src/cell/combat/state.rs:72); the five Z14 rows were not read for their value, so an early despawn is not ruled out by this page.

So for 71, 73, 74, 75 and 81 the server side is identical. **The server sends the death; there is no server row to fix for any of the five bodies.** CURRENT CIMMERIA IMPLEMENTATION / Not tested (no packet tap in this packet).

## 2. What the client does with it

The graph is `KIS-abilities_human.upk`, sequence `Death` ([death-kismet-graph.md](../../../reverse-engineering/findings/death-kismet-graph.md), NY-53i-b). ORIGINAL CLIENT VERIFIED / Original asset verified for the graph.

1. **The hook read.** `SeqAct_ComponentSlotData` #739 reads slot `Abilities`, key `Death`. Every `Death` hook carries float 1.0, so a body with a hook always takes Switch link 1. A body with no hook takes a random link 1 or 2.
2. **The one-shots.**
   - Link 1 plays #1362 `sDeath1` on the default node `Playback`, and #1363 `cDeath1` on `cPlayback`.
   - Link 2 plays #1365 `sDeath2` and #1366 `cDeath2`.
   - All six death one-shots have `bSearchAnimTree = True`. So unlike the attack one-shots, they find an uncached `Playback` by searching the tree ([creature-oneshot-activation.md](../../../reverse-engineering/findings/creature-oneshot-activation.md) § 1.2, § 4).
3. **The masks.** This packet read the `MaskBlendNodes` of #1360-#1370 (ORIGINAL CLIENT VERIFIED / Original asset verified):

| Export | `SequencePlayerNode` as read | Mask entries (all `bSearchAnimTree = True`) | `BeginTarget` |
|---|---|---|---|
| #1362 (`sDeath1`, link 1) | default `Playback` | `MaskChooser`, `PlaybackChooser`, `StationaryChooser` | 1 |
| #1368 | default | `MaskChooser`, `PlaybackChooser`, `StationaryChooser` | 1 |
| #1360, #1369 | `cPlayback` | `MaskChooser`, `PlaybackChooser`, `StationaryChooser` | 1 |
| #1363, #1366 | default | `MaskChooser`, `PlaybackChooser` | 1 (BeginTime 0.3) |
| #1364, #1367 | `cPlayback` | `MaskChooser`, `PlaybackChooser` | 1 (BeginTime 0.3) |
| #1361, #1370 | default | `MaskChooser`, `PlaybackChooser`, `StationaryChooser` | 0 |
| #1365 | `cPlayback` | `MaskChooser`, `PlaybackChooser`, `StationaryChooser` | 0 |

The `AnimationName` of each op is bound to a `SeqVar_Name`, so this read does not show which clip each op plays. The op-to-clip mapping comes from NY-53i-b. Two things disagree with it, and O6 tracks both:

- **The player labels.** NY-53i-b puts #1363 on `cPlayback` and #1365/#1366 as `sDeath2`/`cDeath2`. The `SequencePlayerNode` read here puts #1363 and #1366 on the default player and #1365 on `cPlayback`.
- **Link 2's target.** If #1365 really is a link 2 one-shot, its `BeginTarget` of 0 would leave `PlaybackChooser` on locomotion even on a passing body.

Neither point changes the 74/75 verdict. The hooked bodies take link 1, and #1362 masks `PlaybackChooser` with `BeginTarget = 1`.

4. **The mask pass.** The play op `0x00dcc570` applies the masks after play starts (`FUN_00dcc3b0`). It walks two node kinds, crossfaders (`FUN_00dcc100`) and a second blend class (`FUN_00dcc1b0`, class test `FUN_00dce820`, vfunc +0x17c). It skips any mask node it cannot find, with no error (creature-oneshot-activation.md § 1.5). ORIGINAL CLIENT VERIFIED (static) / Strongly inferred.
5. **The play itself.** The `SGWAnim_SequenceListPlayer` plays the name only if the mesh AnimSets hold it. A missing name leaves the node idle (creature-oneshot-activation.md § 2). ORIGINAL CLIENT VERIFIED (static) / Strongly inferred.
6. **The end.** Each one-shot's `Completed` output freezes the pawn (FreezeThaw #990).

NY-54c § 1.5 concluded that masks never stop a one-shot from **playing**. That still holds. This packet adds that on these creature trees, a mask decides whether the one-shot is **seen**.

## 3. The tree difference

These are reads of the cooked AnimTree, BodySet and AnimSet exports in each body's `MOB_*.upk` (`SGWGame\CookedPC\Packages\Character\`). Each tree's `Children` array was walked from the `AnimTree` root. ORIGINAL CLIENT VERIFIED / Original asset verified.

| Body | Root child | Blend list `NodeName` | Blend list child 1 | Blend list child 2 | UAT death row |
|---|---|---|---|---|---|
| 71 Carnosaur (`MOB_Carnosaur`) | #18 `AnimNodeBlendList` | **`PlaybackChooser`** | #17 `AnimNodeBlendBySpeed` | #304 `SGWAnim_SequenceListPlayer` `Playback` | PASS |
| 73 Lenny (`MOB_Lenny`) | #34 `AnimNodeBlendList` | **`PlaybackChooser`** | #33 `AnimNodeBlendBySpeed` | #343 `Playback` | PASS |
| 70 BattleWalker (`MOB_BattleWalker`, control) | #22 `AnimNodeBlendList` | **`PlaybackChooser`** | #21 `AnimNodeBlendBySpeed` | #241 `Playback` | PASS |
| 74 AMBRat (`MOB_AMBRat`) | #7 `AnimNodeBlendList` | **none** | #6 `AnimNodeBlendBySpeed` `StandingBlendBySpeed` | #27 `Playback` | FAIL |
| 75 Rhinolion (`MOB_Rhinolion`) | #11 `AnimNodeBlendList` | **none** | #10 `AnimNodeBlendBySpeed` `BlendBySpeed` | #166 `Playback` | FAIL |
| 81 Ancient Drone (`MOB_AncientDrone`) | #131 `SGWAnim_MaskChooser` (no `NodeName`) | no blend list | `Masked`: #14 `AnimNodeBlendBySpeed` | `UnMasked`: #16 `AnimNodeSequence` | FAIL |

The UAT results are from [uat-row-map-2.md](../evidence/uat-row-map-2.md), row 12 "Todesanimation vorhanden (Retest)" for 71, 73, 74 and 75, and row 11 "Todesanimation vorhanden" for 70 and 81.

Notes on the reads:

- **The name is absent, not misread.** On 74 and 75 the parser does read `NodeName` on the sibling blend-by-speed nodes (`StandingBlendBySpeed`, `BlendBySpeed`). The blend list exports have no `NodeName` tag at all, so they take the class default, `None`.
- **The name is not in those packages.** `PlaybackChooser` and `MaskChooser` are absent from the `MOB_AMBRat` (232 names) and `MOB_Rhinolion` (260 names) name tables. `NodeName`, `NameProperty` and `Playback` are present.
- **The cooked state is the same in both groups.** In every blend list, child 1 has weight 1 and child 2 has weight 0. So the rest state is locomotion, and only something that sets the active child can show `Playback`.
- **Everything else matches.** All five bodies with a `Playback` node already match on `sDeath1` (NY-53e § 4), on the server packet (§ 1), on all-zero `BodyStances` (creature-body-extents.md), and on having no `CachedNodeNames` (BattleWalker caches `Playback`, but the death one-shots search the tree anyway). The blend list name is the only difference found that splits PASS from FAIL.

**Conclusion.** On 74 and 75, `sDeath1` plays on a `Playback` node whose blend weight stays 0. STRONGLY INFERRED / Strongly inferred. It rests on:

- the § 2 mask list (ORIGINAL CLIENT VERIFIED);
- the § 3 tree reads (ORIGINAL CLIENT VERIFIED);
- the static mask-pass reading (ORIGINAL CLIENT VERIFIED (static));
- the 3 PASS / 2 FAIL split.

Two links in the chain were not traced live:

- that `FUN_00dce820` accepts `AnimNodeBlendList`;
- that vfunc +0x17c sets the active child from `BeginTarget`.

## 4. Per body verdict

| Body | Death sequence the client asks for | In the body's AnimSet? | Server sends it? | Client can play it visibly? | Verdict | Labels |
|---|---|---|---|---|---|---|
| 71 Carnosaur | `sDeath1` (`MOB-Death` is in the name table; slot wiring is O3; float 1.0 from NY-53i-b) | yes, 2.000 s | yes (2140 / 5001, set 1025) | yes: `PlaybackChooser` switches to `Playback` | **No change** | ORIGINAL CLIENT VERIFIED / Original asset verified (assets); UAT PASS |
| 73 Lenny | `sDeath1` (`MOB-Death` in the name table; wiring O3) | yes, 1.733 s (NY-53e: STRONGLY INFERRED) | yes | yes | **No change** | as 71; the AnimSet entry STRONGLY INFERRED |
| 74 AMBRat | `sDeath1` (`MOB-Death` and `KD_MOBs` are in the name table; slot wiring is O3) | yes, `Ambrat_Anim` export #12, 1.833 s, plus `sDeath1Pose` #16 | yes | **no**: the blend list is unnamed, so `Playback` stays at weight 0 | **Client patch**: name blend list #7 `PlaybackChooser` | assets ORIGINAL CLIENT VERIFIED / Original asset verified; cause STRONGLY INFERRED / Strongly inferred |
| 75 Rhinolion | `sDeath1` (`MOB-Death` in the name table; wiring O3) | yes, 2.833 s (`MOB_Rhinolion_Anims`) | yes | **no**: same as 74 | **Client patch**: name blend list #11 `PlaybackChooser` | as 74 |
| 81 Ancient Drone | random `sDeath1` or `sDeath2` (no hook) | **no**: `AncientDrone_Anim` holds `Death1` 2.467 s and `Death2` 3.433 s | yes | **no**: no `Playback` node, no `PlaybackChooser`, and no matching name | **Client patch** (NM-K08 carries the body-81 edits) | tables ORIGINAL CLIENT VERIFIED / Original asset verified; screen result UNRESOLVED |

No body needs a server row change, and no asset the patch would need is absent. **No body falls under "asset absent".** The Drone's death clips exist, under other names. Renaming them or wiring a tree for them is the client patch.

## 5. The client patch for 74 and 75

This section describes the patch; it is not one. Nothing was patched in this packet. Building it belongs to an NM-K packet. RECONSTRUCTED / Reconstructed (patch shape); feasibility STRONGLY INFERRED from the patcher capability table.

1. **Work on a copy** of `MOB_AMBRat.upk` and `MOB_Rhinolion.upk`, never the cooked originals.
2. **Append the name `PlaybackChooser`** to each name table with the client name flags (`ensure_name_with_flags`). A name entry without the client flags reads as `None` and ends the property list ([name-flags note](../../../../.claude/agent-memory/game-archaeology-specialist/name-flags-none-property-list.md); `upk_patch audit-names --strict`).
3. **Set `NodeName = PlaybackChooser`** (a `NameProperty`) on AMBRat export #7 and Rhinolion export #11. U2 in [upk-patcher-capabilities.md](../../../engine/upk-patcher-capabilities.md) supports this: it inserts a tag before `None` on an existing export.
4. **Verify the copy against stock** (U14).
5. **Lab-load before publishing.** A map or upk patch must be lab-loaded before it goes into the signed manifest.
6. **The asset rule.** The patch uses only shipped data: a node name the passing bodies already use, on a node the failing bodies already have. It borrows no animation from another creature.

**Why the server cannot do it.** The death graph is fixed; its NVP-free event 2140 cannot rename a tree node. And no other script's masks name a node these two trees have. UNRESOLVED / Unresolved only for scripts outside `KIS-abilities_human`, which were not searched.

**Prediction for the lab row.** With only step 3 applied, `sDeath1` shows on 74 and 75 and then holds the last frame (the FreezeThaw chain). If it still does not show, the § 3 cause is wrong, and the open item O1 below decides why.

## 6. Ancient Drone (81)

ORIGINAL CLIENT VERIFIED / Original asset verified for the tree and AnimSet; the screen result is UNRESOLVED / Unresolved.

- The root is an unnamed `SGWAnim_MaskChooser` #131. Its children are `Masked` (#14 `AnimNodeBlendBySpeed`) and `UnMasked` (#16 `AnimNodeSequence`).
- The tree has no `SGWAnim_SequenceListPlayer` and no node named `Playback`, so the death one-shot finds no node even with `bSearchAnimTree` set. Per creature-oneshot-activation.md § 1.4, with no node nothing plays.
- The AnimSet names `Death1`/`Death2`. The graph asks for `sDeath1`/`sDeath2`, and no hook exists to force link 1.
- **Smallest patch.** Add a `PlaybackChooser` blend list with a `Playback` sequence-list player, and rename or alias the clips. This needs new exports, which is NM-K13 / NM-K16 work. RECONSTRUCTED / Reconstructed.

## 7. Cross-references and corrections

- **NM-C01 [oneshot-route.md](oneshot-route.md).** Its death verdict for 71/73/74/75, "server route exists (`KIS-abilities_human.Death`)", is right about the route. For 74 and 75 the route reaches a node that never blends in. Read that verdict together with § 3 here.
- **NY-54c [creature-oneshot-activation.md](../../../reverse-engineering/findings/creature-oneshot-activation.md) § 5 (D-NY9) and NM-C14.**
  - The `KIS-SA_Effect_Source` one-shots #1389-#1392 mask `PlaybackChooser` with `bSearchAnimTree = False` (`BeginTarget` 1). #1392 also searches the tree for `MaskStyleChooser`. ORIGINAL CLIENT VERIFIED / Original asset verified, read in this packet.
  - So a non-searched mask node must be in the pawn's blend cache, which only `CachedNodeNames` fills. A BodySet patch of `CachedNodeNames = (Playback)` alone would make the attack play but stay hidden. It should be `(PlaybackChooser, Playback)`, the pair the Twilla BodySet already carries. On 74 and 75 the blend list also needs its name first.
  - Without the `PlaybackChooser` entry the attack may play but stay invisible. STRONGLY INFERRED / Strongly inferred.
- **NY-53e [ny-53e-death-audit.md](../../npc-combat-v1-2/worknotes/ny-53e-death-audit.md).**
  - Its § 4 `sDeath1` table stands.
  - Cause C5 (the stance re-filter) does not split PASS from FAIL, because BodyStances are all 0 on these bodies.
  - The cause this page adds (the unnamed blend list) is new; it is not one of C1-C9.
- **NY-53i-b [death-kismet-graph.md](../../../reverse-engineering/findings/death-kismet-graph.md).** Its "what a missing name does is UNRESOLVED" still applies to 81. For 74 and 75 the name is present, and the cause is the blend weight.
- **The patcher audit [upk-patcher-capability-audit.md](upk-patcher-capability-audit.md) U3** asked for the death node of a creature whose death plays. The answer is that there is no dedicated death node. The death plays on the `Playback` sequence-list player, child 2 of the blend list named `PlaybackChooser`. ORIGINAL CLIENT VERIFIED / Original asset verified for 71, 73 and 70. The Titan's own tree was not read here.
- **Registry [bindings-mechanical.md](../registry/bindings-mechanical.md):105** (row 81, "see NM-C10"): the verdict is in § 6 above.

## 8. Missing-resource list

| Resource | Body | Where we looked | Result |
|---|---|---|---|
| `sDeath1`, `sDeath2` clips | 81 | `MOB_AncientDrone.upk` AnimSet `AncientDrone_Anim` sequences (NY-53e, NM-C05 note) | absent under these names; `Death1`, `Death2` exist |
| `Playback` sequence-list player | 81 | every export in `MOB_AncientDrone.upk` | absent |
| `PlaybackChooser` node | 74, 75, 81 | every export and the name table of `MOB_AMBRat.upk`, `MOB_Rhinolion.upk`, `MOB_AncientDrone.upk` | absent; the 74/75 blend list exists without the name |
| `Death` hook | 81 | `MOB_AncientDrone.upk` exports and imports (NY-53i-b) | absent |

Nothing is missing for 71 and 73.

## 9. Open items

Every item is UNRESOLVED / Unresolved until its settling evidence is read.

| ID | Question | Settling evidence |
|---|---|---|
| O1 | Does `FUN_00dce820` accept `AnimNodeBlendList`, and does vfunc +0x17c set the active child from `BeginTarget`? | Headless Ghidra: decompile `FUN_00dce820` and `FUN_00dcc1b0`'s +0x17c target on the `AnimNodeBlendList` vtable |
| O2 | Does the unnamed blend list on 74/75 hide `sDeath1` at runtime? | Lab row: kill 74 with the § 5 step-3 patch loaded and screenshot; or a non-freezing x64dbg log at `FUN_00dcc1b0` showing the not-found skip |
| O3 | Is the `KismetData` hook on 74 and 75 wired under slot `Abilities` (always link 1)? | Walk the `BodyComponent` `KismetData` array (#19 AMBRat, #30 Rhinolion); this packet's decoder did not parse the component header. It does not change the verdict, because link 2 masks `PlaybackChooser` too. |
| O4 | What does `StationaryChooser` (masked by four death ops) do, and does any creature tree have it? | Search the creature `MOB_*.upk` trees for that `NodeName` |
| O5 | Do scripts outside `KIS-abilities_human` play a creature death that masks a node 74/75 already have? | Search the other `KIS-*.upk` for `SeqAct_PlayOneShot` with `bSearchAnimTree` and no `PlaybackChooser` mask |
| O6 | Which clip does each death op #1360-#1370 play, and on which player? The § 2 `SequencePlayerNode` read disagrees with NY-53i-b for #1363, #1365 and #1366. | Follow each op's `Anim Name` variable link to its `SeqVar_Name` in `KIS-abilities_human.upk` |

## Related

- Spec: [work-packets-c2.md](../work-packets-c2.md) § NM-C10.
- [ny-53e-death-audit.md](../../npc-combat-v1-2/worknotes/ny-53e-death-audit.md) (NY-53e, the `Death1`/`Death2` prefix finding).
- [death-kismet-graph.md](../../../reverse-engineering/findings/death-kismet-graph.md) (NY-53i-b).
- [creature-oneshot-activation.md](../../../reverse-engineering/findings/creature-oneshot-activation.md) (NY-54c).
- [creature-animation-path.md](../../../reverse-engineering/findings/creature-animation-path.md) (NX-07).
- [oneshot-route.md](oneshot-route.md) (NM-C01).
- [uat-row-map-2.md](../evidence/uat-row-map-2.md) (UAT rows).
