# Twilla Tree top and bottom halves on attack, hit and death (NY-54f)

> **TEST ONLY / NOT TESTED LIVE.** Every claim below comes from static reads of cooked client files, the shipped UnrealScript headers and the Cimmeria seeds. Nobody ran a lab session, Ghidra or x64dbg for this packet.

> **Campaign:** [npc-combat-v1-2](../../analysis/npc-combat-v1-2/README.md), packet NY-54f, 2026-11-29
> **Question:** the Twilla Tree (template 80, spawn 14344, stationary) is drawn as two meshes. Which AnimTree node does each half play one-shots on? Does the `MOB-Death` hook fire for both halves? Which node does the death `sDeath1` address? Does any shipped Kismet address `TopPlayback`? For each beat, can both halves play it from server rows, or does it need a client patch (D-NY9)?
> **Sources:** read-only access to the owner's QA client: `CookedPC\Packages\Character\MOB_TwillaTree.upk` (export and import tables, tagged properties), all 405 `.upk` and 5,083 `.umap` packages under `CookedPC`, and the 24 `.pak` files under `SourceCache.en-us`. Shipped headers: `Src\Engine\Classes\BodyComponent.uc`, `SeqAct_PlayAnimationBase.uc`, `Src\SGWGame\Classes\SGWGamePawn.uc`. Seeds: `db/resources/Events/Seed/creature_v2_events.sql` and `db/resources/Visuals/Seed/`.
> **Tools:** `tools/upk_parser.py`, driven by scratch scripts. In those scripts `epic_version` was forced to 444 (the version-486 ByteProperty workaround). Byte-level offsets inside struct arrays are therefore approximate. Names, strings and object references are exact. This doc copies no client file and no decompiled body.
> **Builds on:** [mechanical-and-other-creature-assets.md](mechanical-and-other-creature-assets.md) (NR-06), [death-kismet-graph.md](death-kismet-graph.md) (NY-53i-b), [hit-reaction-pipeline.md](hit-reaction-pipeline.md) (NY-53a), [pru-scavdog-attack-anims.md](pru-scavdog-attack-anims.md) (NR-41b), [scavdog-attack-binding.md](scavdog-attack-binding.md) (NY-06), [creature-animation-path.md](creature-animation-path.md) (NX-07).

## Labels

Each claim carries two labels: the campaign class first, then Lomiada's label.

- Campaign classes: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED.
- Lomiada's labels: Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved.

A cooked export read is **Original asset verified**. Nothing in this doc reaches **Original behavior verified**.

## TL;DR

- **The halves are two meshes with two separate AnimTrees.** The bottom half is the body's `Main` composite mesh, driven by `MOB_TwillaTree_Animtree_Bottom`. The top half is a `BodySocket` attachment at `TopSocket` with its own tree, `MOB_TwillaTree_Animtree_Top`, and `bShareParentAnimTree = False`. ORIGINAL CLIENT VERIFIED / Original asset verified.
- **The bottom half's one-shot node is `Playback` (#188). The top half's is `TopPlayback` (#189).** No node named `Playback`, `cPlayback`, `MaskChooser` or `MaskStyleChooser` exists in the top tree. ORIGINAL CLIENT VERIFIED / Original asset verified.
- **No shipped Kismet, map or cooked data names `TopPlayback` or `TopPlaybackChooser`.** Both names occur in exactly one package, `MOB_TwillaTree.upk`. ORIGINAL CLIENT VERIFIED / Original asset verified (name-table sweep).
- **No server row can name `TopPlayback`, so no server-only path to the top half was found; U1 could still open one.** Every shipped one-shot names `Playback`, `cPlayback` or a custom node, and the server's NVPs cannot change the node name. Attack, hit and death can reach the bottom half at best. The top half needs a client patch (D-NY9) unless U1 opens a server-only path. STRONGLY INFERRED / Strongly inferred. Lomiada's "lower half dies, upper half stays active" matches this (hypothesis H5).
- **`MOB-Death` is one object, referenced by both halves.** Both BodyComponents list the same import, `KD_MOBs.MOB-Death`, in a `BodyData` entry whose slot is `Abilities`. The death graph does one slot lookup on the pawn, so the hook steers one `Switch`, once per death. It does not fire per component. ORIGINAL CLIENT VERIFIED / Original asset verified (references). STRONGLY INFERRED / Strongly inferred (single lookup). How the native `CacheKismetData` merges the duplicates is UNRESOLVED / Unresolved.

## 1. How the two halves are built

All entries below are exports of `MOB_TwillaTree.upk`, 0-based, in `upk_info` order. Object references stored inside property data are 1-based and have been converted here.

### 1.1 The two trees

| Tree | Export | Root child | Chooser node | Chooser children | Player node |
|---|---|---|---|---|---|
| `MOB_TwillaTree_Animtree_Bottom` | #40 | #17 | #17 `AnimNodeBlendList`, `NodeName` **`PlaybackChooser`** | `Child1` → #16 (unnamed blend list) → #20 `AnimNodeSequence` `sIdle1` (looping); `Child2` → #188 | #188 `SGWAnim_SequenceListPlayer`, `NodeName` **`Playback`** |
| `MOB_TwillaTree_Animtree_Top` | #41 | #19 | #19 `AnimNodeBlendList`, `NodeName` **`TopPlaybackChooser`** | `Child1` → #18 (unnamed) → #21 `sIdle1` (looping); `Child2` → #189 | #189 `SGWAnim_SequenceListPlayer`, `NodeName` **`TopPlayback`** |

ORIGINAL CLIENT VERIFIED / Original asset verified (the `Children` arrays and the `NodeName` properties of #16-#21, #40, #41, #188 and #189).

- The two trees have the same shape: an idle branch plus a sequence-list player under a two-child blend list. Only the names differ.
- Neither tree has a `MaskChooser`, `MaskStyleChooser` or `cPlayback` node. Each tree has exactly two named nodes. ORIGINAL CLIENT VERIFIED / Original asset verified.
- The bottom tree's `SocketSkelMesh` (→ #191 `MOB_TwillaTree_Top`) and `SocketName` `TopSocket` are AnimTree editor preview fields. They do not attach anything at runtime. STRONGLY INFERRED / Strongly inferred (UE3 AnimTree preview properties; the runtime attachment is in § 1.2).

### 1.2 Who attaches the top half

| Object | Export | What it holds | Class |
|---|---|---|---|
| `BS_MOB_TwillaTree` (BodySet) | #44 | `AnimationTreeName` = `MOB_TwillaTree.MOB_TwillaTree_Animtree_Bottom`; `CachedNodeNames` = [`PlaybackChooser`, `Playback`]; stance `AnimationSet` → #38 `MOB_TwillaTree_Animset_Bottom`; `RefSkelMesh` → #190; `Physics` → #48; `AimSocket` `Aim` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `BC_MOB_TwillaTreeBottom` | #42 | `BodySetList` → #44; `CompositeMeshes` = one entry, `SkelMesh` → #190 `MOB_TwillaTree_Bottom`, `BodySlot` `Main`; `BodySockets` empty; `KismetData` = six `Abilities` entries | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `BC_MOB_TwillaTreeTop` | #43 | `BodySetList` → #44; `CompositeMeshes` empty; one `BodySockets` entry (below); `KismetData` = the same six `Abilities` entries | ORIGINAL CLIENT VERIFIED / Original asset verified |

The one `BodySocket` on #43, decoded against the field order in `Src\Engine\Classes\BodyComponent.uc` (struct `BodySocket`):

- `BodySlot` = `Weapon`
- `SocketName` = `TopSocket`. This socket is on the bottom mesh: `skeletal_meshes.sql` lists `MOB_TwillaTree_Bottom` with `{Aim,TopSocket,Loot}`.
- `AnimTreeName` = `MOB_TwillaTree.MOB_TwillaTree_Animtree_Top`
- `BodySocketStance` → #39 `MOB_TwillaTree_Animset_Top`
- `Physics` → #49 `MOB_TwillaTree_Top_Physics`
- `bShareParentAnimTree` = **False**
- `CachedNodeNames` = [`PlaybackChooser`, `Playback`, `TopPlaybackChooser`, `TopPlayback`]
- `SkeletalMesh` → #191 `MOB_TwillaTree_Top`
- `StaticMesh` = none

ORIGINAL CLIENT VERIFIED / Original asset verified (strings and references). The exact byte offsets inside the struct are approximate, because the scratch decode forced version 444.

**What the pawn does with this.** The shipped `SGWGamePawn.uc` keeps its native declarations in a commented-out `cpptext` block. They include `CacheBlendNodes(UAnimNode*, const TArray<FName>& CachedNodeNames)`, `CacheAnimationNodes`, `CacheSocketComponents` and `CacheKismetData`, plus a hash on `FBodySocket*`. ORIGINAL CLIENT VERIFIED / Original asset verified (header text). The reading is that the pawn builds a socket component per `BodySocket`, gives it its own AnimTree instance (`bShareParentAnimTree` False), and caches the nodes named in each `CachedNodeNames` list. STRONGLY INFERRED / Strongly inferred. Whether the cache is per tree or one name map across the pawn is UNRESOLVED / Unresolved (U1).

**The `Weapon` slot.** The top half sits in body slot `Weapon`. That is a mesh-attachment slot. The Kismet hooks live in the separate `KismetData` (`BodyData`) array, and every entry there on both halves is `Abilities`. So the Twilla still has no `Weapon`-slot Kismet data, as [hit-reaction-pipeline.md](hit-reaction-pipeline.md) line 359 states. STRONGLY INFERRED / Strongly inferred. Whether a `Weapon`-slot lookup by a hit template could resolve to the top half's socket component is UNRESOLVED / Unresolved (U3).

### 1.3 Kismet hooks on each half

- Both #42 and #43 carry a `KismetData` array of six `BodyData` entries, all with `BodySlot` `Abilities`. ORIGINAL CLIENT VERIFIED / Original asset verified.
- The entries reference imports 20-25 of the package: `KD_MOBs.MOB-Death`, `MOB-Hit`, `MOB-HitCrit`, `MOB-HitCrit2x`, `MOB-HitGlance`, `MOB-HitMiss` (outer import 29, `KD_MOBs`). ORIGINAL CLIENT VERIFIED / Original asset verified (import table, with references -21, -23 and -25 read directly).
- Both halves point at the **same** import objects. They do not hold copies.
- `BodyParticles` and `BodySounds` are empty on both halves (NR-06 § 3). ORIGINAL CLIENT VERIFIED / Original asset verified.

## 2. Answers to the four questions

### Question 1 (H5). Which node does each half play one-shots on?

- **Bottom half:** `Playback` (#188), under `PlaybackChooser` (#17). ORIGINAL CLIENT VERIFIED / Original asset verified.
- **Top half:** `TopPlayback` (#189), under `TopPlaybackChooser` (#19). ORIGINAL CLIENT VERIFIED / Original asset verified.

Every shipped one-shot that a server row can trigger addresses its node by name:

- `KIS-SA_Effect_Source` #1391 and #1390 name `Playback` (class default); #1392 and #1389 name `cPlayback` ([pru-scavdog-attack-anims.md](pru-scavdog-attack-anims.md) § 2.2).
- The death one-shots use the default `Playback` or `cPlayback`, with `bSearchAnimTree` set (question 3).
- The hit templates use `bSearchAnimTree` or `cPlayback` ([hit-reaction-pipeline.md](hit-reaction-pipeline.md)).

The top tree has no node with any of those names. So under either reading of the lookup (pawn-wide name cache, or a search of the main mesh's tree), no shipped one-shot can land on `TopPlayback`. STRONGLY INFERRED / Strongly inferred. **Superseded in part (NM-D21):** the socket's own `CachedNodeNames` already caches `TopPlayback` (the "last name wins" caveat below is not the block); the block is the tree filter in the play op `FUN_00dcc570`/`FUN_00dcf220`, and six other `FUN_00dcf220` callers are unread, so a native route is not excluded. See [twilla-upper-half.md](../../analysis/npc-combat-master/re/twilla-upper-half.md) Step 1. H5 ("the shared scripts address `Playback` and `cPlayback` only, so the upper half never animates a beat") holds on asset evidence. Its runtime confirmation is Not tested.

One caveat comes from the socket's `CachedNodeNames`, which also lists `PlaybackChooser` and `Playback`, names the top tree does not contain. If the native cache resolved a name across the parent and socket trees and kept the last match, `Playback` would still resolve to the bottom #188, because only the bottom tree has it. That reading changes nothing above. UNRESOLVED / Unresolved (U1).

### Question 2. Does `MOB-Death` fire for both components or only the root?

The hook is one `ComponentKismetData` object (`KD_MOBs` export 0, key `Death`, float 1.0, per [death-kismet-graph.md](death-kismet-graph.md) line 97), and both halves reference it. The death graph runs once per `SeqEvent_EntityDeath` #2532. It reads the slot data once, through `SeqAct_ComponentSlotData` #739 on the Primary Target #3427 (the pawn) with slot `Abilities` and key `Death`. That steers `Switch` #2099/#2100 to `Link 1` ([death-kismet-graph.md](death-kismet-graph.md) lines 86 and 122).

So the hook selects variant 1 once per death, whichever component's entry the lookup returns, and both entries are the same object. It is neither "both components" nor "root only": the per-component question does not arise. ORIGINAL CLIENT VERIFIED / Original asset verified (references, graph links). STRONGLY INFERRED / Strongly inferred (one lookup per event).

How `CacheKismetData` stores two identical `Abilities`/`Death` entries (first wins, last wins or both kept) is UNRESOLVED / Unresolved (U2). It cannot change the variant, because both entries carry 1.0.

### Question 3. Which node does the death path's `sDeath1` address?

`SeqAct_PlayOneShot` #1362 (`sDeath1`) has no `SequencePlayerNode` override, so it uses the class default, `Playback`. It has `bSearchAnimTree = True` and mask nodes `MaskChooser` and `PlaybackChooser`. Its sibling #1363 (`cDeath1`) names `cPlayback` ([death-kismet-graph.md](death-kismet-graph.md) lines 86 and 91). ORIGINAL CLIENT VERIFIED / Original asset verified (via NY-53i-b).

On the Twilla:

- `sDeath1` can reach only the bottom half's #188.
- `cDeath1` finds no node.
- The top half's own `sDeath1` (in `MOB_TwillaTree_Animset_Top` #39) is never addressed.

STRONGLY INFERRED / Strongly inferred.

Two further points:

- Both Twilla trees lack `MaskChooser`, so the leading `MaskChooser` mask entry has no node on either half. This is the same open question as H1 in [pru-scavdog-attack-anims.md](pru-scavdog-attack-anims.md) § 2.4. UNRESOLVED / Unresolved.
- After `Completed`, `SeqAct_FreezeThaw` #990 freezes target #3427, the pawn. Whether a freeze on the pawn also stops the top half's socket component, which would leave the top frozen on an `sIdle1` frame, or leaves it looping is UNRESOLVED / Unresolved (U4).

### Question 4. Does any shipped Kismet address `TopPlayback`?

**No.** ORIGINAL CLIENT VERIFIED / Original asset verified. A name-table sweep of every package under `CookedPC` (405 `.upk`, including the 14 `KIS-*.upk`, and 5,083 `.umap`) finds `TopPlayback`, `TopPlaybackChooser` and `TopSocket` only in `Packages\Character\MOB_TwillaTree.upk`. A raw ASCII and UTF-16 search of every entry in the 24 `SourceCache.en-us\*.pak` files finds no `TopPlayback` and no `TwillaTree`.

The bare word `Twilla` appears only in text: dialogs `_496`, `_602`, `_771` and `_908`, mission `_207`, and text strings `_12674` and `_26844`. The shipped sources under `Src` contain no `TopPlayback` either.

So no original script, map sequence or event set ever animated the top half by name. A UE3 package cannot use a name that is absent from its name table, so this sweep is exhaustive for cooked content.

## 3. Per-beat answer

Server rows below are CURRENT CIMMERIA IMPLEMENTATION. The node analysis is STRONGLY INFERRED from § 2. Not tested live.

| Beat | Server rows today | Bottom half (`Playback` #188) | Top half (`TopPlayback` #189) |
|---|---|---|---|
| Melee 1433, `sMAttack1` (1.433 s, on both halves' AnimSets per NR-06 line 86) | Event set 1613 → sequence 3123, event 1001, `KIS-abilities_human.KIS-SA_Effect_Source`, NVPs `sAnimOneShot = sMAttack1`, `useAnims = 1` (`creature_v2_events.sql` lines 34, 46, 64, 66) | **Server-only if U5 holds; rows 3123/3124 as seeded (NVPs `sAnimOneShot`, `useAnims=1` only).** Op #1391 names `Playback`, so 3123 is the right row. Subject to H1: the mask list names `MaskChooser` and `MaskStyleChooser`, and neither tree has them. H1 (no `MaskChooser` in either Twilla tree) is open; `useAnims = 3` (ops #1389/#1390) drops `MaskStyleChooser` but still lists `MaskChooser`, so it is a lab variant, not a fix (NR-41b U3). | **No server-only path found; client patch (D-NY9) unless U1 opens one.** No NVP of `KIS-SA_Effect_Source` carries a node name ([scavdog-attack-binding.md](scavdog-attack-binding.md) Q1.1), and no shipped op names `TopPlayback` (question 4). |
| Ranged 1216, `sRAttack1` (3.367 s, both halves per NR-06 line 87) | Event set 1614 → sequence 3124, same script, NVPs `sAnimOneShot = sRAttack1`, `useAnims = 1` (lines 36, 48, 68, 70) | **Server-only if U5 holds; rows 3123/3124 as seeded (NVPs `sAnimOneShot`, `useAnims=1` only).** (same op and caveat as melee). | **No server-only path found; client patch (D-NY9) unless U1 opens one.** (same reason). |
| Hit, `sHit` (export 27 bottom AnimSet, 36 top AnimSet, per [hit-reaction-pipeline.md](hit-reaction-pipeline.md) line 297) | The player's attack sends the target set: 301 `Melee_Target`, 262 `Sing_Target` or 289 `Burst_Target`. The animation name comes from the player weapon's Kismet data, `cHit`/`sHit` ([hit-reaction-pipeline.md](hit-reaction-pipeline.md) lines 323-331). No Twilla-specific row is needed. | **Server-only if U5 holds, no new row.** The `sHit` one-shot (`bSearchAnimTree` or `Playback`) can reach #188. The matrix row "Carnosaur, Lenny, Twilla: yes" (line 331) covers this half only. | **No server-only path found; client patch (D-NY9) unless U1 opens one.** The hit templates name `Playback`/`cPlayback` or search by name; the top tree has neither. |
| Death, `sDeath1` | Template 80's entity event set 570, which carries the cooked `Death` sequence ([mechanical-and-other-creature-assets.md](mechanical-and-other-creature-assets.md) line 31; [scavdog-attack-binding.md](scavdog-attack-binding.md) line 15); hook `MOB-Death` → variant 1 | **Server-only if U5 holds, no new row.** #1362 plays `sDeath1` on #188 and freezes on its last frame (witness path). | **No server-only path found; client patch (D-NY9) unless U1 opens one.** Nothing addresses #189, so the top half keeps idling or is frozen mid-idle (U4). This matches Lomiada's report. |

**The stationary design is kept.** Spawn 14344 stays `is_stationary` (`spawnlist_debug_area_roster.sql` line 15). Nothing here changes movement, damage, HP, cooldowns or difficulty (Q8). CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (seed text).

**Seed block.** No row in event sets 1615-1619 or sequences 3125-3129 is needed for the bottom half (3123/3124 and the shared hit and death paths exist), and none can reach the top half (no NVP names a node). NY-54o is therefore not supported by this finding unless U1 shows a server-only path. CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (seed text); STRONGLY INFERRED / Strongly inferred (the conclusion).

**No substitution.** Every clip named above is the Twilla's own, from its own two AnimSets. Nothing borrows another creature's animation (Q8). ORIGINAL CLIENT VERIFIED / Original asset verified (assets). RECONSTRUCTED / Reconstructed (the ability pairings, per the NR-27b seed comments).

### 3.1 Client-patch shapes for D-NY9 (owner decision, not a recommendation)

Each of these is a client change, and none is tested. All are RECONSTRUCTED / Reconstructed.

1. **A Kismet patch** adding `SeqAct_PlayOneShot` ops with `SequencePlayerNode = TopPlayback` (and `MaskBlendNodes` naming only `TopPlaybackChooser`) beside #1391 in `KIS-SA_Effect_Source` and beside #1362 in `Death`. The server would keep sending the same rows. This only works if the pawn's node lookup can see socket-tree nodes (U1).
2. **A package patch** to `MOB_TwillaTree.upk` setting `bShareParentAnimTree = True` on the top socket, so the top mesh is driven by the bottom tree. This only works if the two meshes share bone names. They are separate skeletal meshes with separate AnimSets and PhysicsAssets, so a shared tree may break the top pose. UNRESOLVED / Unresolved (a risk; the bone lists were not compared).
3. **A Twilla-specific event script** that names `TopPlayback`, referenced from new server sequence rows. This needs a new cooked Kismet sequence, which is a client patch.

## 4. What was not done

- No Ghidra. The MCP bridge had no running instance (`list_instances`: none). Headless Ghidra was not run in this packet. The native node lookup of `USeqAct_PlayOneShot` (its `vfunc_0` `0x00dc8b80` is a stub, per [creature-animation-path.md](creature-animation-path.md) line 74) and `SGWGamePawn::CacheBlendNodes`/`CacheSocketComponents`/`CacheKismetData` were not traced.
- No lab, no x64dbg, no live client. Not tested.
- The six `BodyData` entries per half were counted from the array header and the import references. Three references were read directly; the other three come from NR-06 § 3, which lists all six imports.

## 5. Open questions and the evidence that settles them

| ID | Question | Settling evidence |
|---|---|---|
| U1 | Is the pawn's blend-node cache per tree or pawn-wide, and does a `bSearchAnimTree` one-shot search socket components' trees? This decides whether client-patch shape 1 is enough. | Headless-Ghidra decompile of `SGWGamePawn::CacheBlendNodes` and `CacheSocketComponents` (find them through the `CachedNodeNames` property reader or xrefs to the `FBodySocket` hash), and of the `USeqAct_PlayOneShot` activation past vfunc_0 `0x00dc8b80`. Or: a lab run with the client telemetry DLL hooking the SequenceListPlayer natives `FUN_00e96140`/`FUN_00e96200` while 3123 fires, logging which node object plays (ask the user first). |
| U2 | When two components list the same `Abilities`/`Death` hook, which one does `CacheKismetData` keep? | Decompile `SGWGamePawn::CacheKismetData` and the `SeqAct_ComponentSlotData` activation. The variant is the same either way. |
| U3 | Can a `Weapon`-slot lookup by a hit template resolve to the top half's socket component (`BodySlot` `Weapon`)? | The same `CacheSocketComponents` decompile; or a lab packet capture of a Twilla 1216 hit with witness-side animation logging. |
| U4 | Does `SeqAct_FreezeThaw` #990 on the pawn also freeze the top socket component? | Decompile the FreezeThaw activation, or a lab screenshot pair taken 2 s apart after a Twilla death (ask first). |
| U5 | Does any one-shot reach `Playback` #188 without `MaskChooser` (H1, shared with the ScavDog)? | NR-41b U1 / NY-31 lab run. One result settles it for the ScavDog and the Twilla bottom half. |

## Related

- Seeds: `db/resources/Events/Seed/creature_v2_events.sql` (sequences 3123, 3124; sets 1613, 1614), `db/resources/Visuals/Seed/body_components.sql`, `body_sets.sql`, `skeletal_meshes.sql`.
- Spec: `docs/analysis/npc-combat-v1-2/worknotes/lomiada-handoff-2026-11-29-reconcile.md`, § NY-54f.
