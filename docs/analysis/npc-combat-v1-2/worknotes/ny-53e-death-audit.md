# NY-53e: death sequence audit (Z12 and Z14)

> **Packet**: NY-53e, V1.2, R2. Docs only; no code, seed or lab run. Source: Lomiada's 2026-11-28 report row 7d ("incomplete death animations").
> **Labels**: ORIGINAL CLIENT VERIFIED (cooked export tables or Ghidra, already recorded in `docs/reverse-engineering/findings/`), CURRENT CIMMERIA IMPLEMENTATION (read in this worktree at `6f96424a1`), STRONGLY INFERRED, UNRESOLVED.

## 1. Headline

The packet's premise is wrong in one place. The reconcile note (row 7d) says death "sends event 5001 from the template's event set". It does not. `send_death_sequence` hardcodes event set 1025 for every entity (`crates/cell-combat/src/cell/abilities/death/side_effects.rs:38`, `.map(|_| 1025)`), looks up `(1025, 5001)`, and sends sequence 2140. Template `event_set_id` (570 on every Z12 and Z14 template) is never read on the death path. CURRENT CIMMERIA IMPLEMENTATION (V1.1 `runtime-trace.md:51` recorded the same fact).

Consequence: the server sends the **same** death packet to every creature. Per-creature differences in what Lomiada saw come from the client side (what the pawn's body carries), from timing, or from both. The server has no per-creature death behaviour to be wrong.

## 2. What the server sends on death (CURRENT CIMMERIA IMPLEMENTATION)

Order, from `abilities/death/mod.rs` (`resolve_death`, lines 457-561):

1. Kill site: `BSF_DEAD` and `BSF_MOVEMENT_LOCK` set, `mark_npc_dead_with_kill` stamps `respawn_at = now + respawn_secs`.
2. `apply_death_transition`: HEALTH update, `onStateFieldUpdate` with `BSF_DEAD` (and the `BSF_InCombat` clear), target and threat clears, loot roll, `InteractionType` update.
3. `threat_list.clear()`.
4. `send_death_sequence` (line 561): one `onSequence`, route `SelfAndWitnesses`: `KismetEventSetSeqID = 2140`, `SourceID = TargetID = dying entity`, `PrimaryTarget = 1`, `ImpactTime = 0`, no NVPs, `ViewType = 0`, `InstanceId = 0`.
5. `grant_kill_xp`, then the rest.

Seeds (`db/resources/Events/Seed/`): sequence 2140 is event 5001, script `KIS-abilities_human.Death`, bound to set 1025 only (`event_sets_sequences.sql:33`). Sequence 1104 is also event 5001 with the same script name and is bound to set 570 (`event_sets_sequences.sql:2123`). So even if the code did read the template's set, 570 would send the same script. The sequence carries **no NameValuePairs**: nothing in the packet names an animation, a creature or a weapon. CURRENT CIMMERIA IMPLEMENTATION.

Corpse lifetime: nothing removes the pawn after death. The NPC stays dead and in AoI until `respawn_at` (`ticks/npc_respawn/mod.rs`), then `LeftAoI` plus a fresh introduction rebuilds the pawn. Z12 and Z14 spawns carry `respawn_secs = 20` (Horden, spawn 14321, 30). CURRENT CIMMERIA IMPLEMENTATION (seeds, `spawnlist_debug_area_reference.sql` and the Z14 spawn rows).

## 3. What the client does with it

| Fact | Class | Source |
|---|---|---|
| Death is a client Kismet sequence: the server sends event 5001, the client instantiates the script on the Source pawn. There is no server-sent animation name. | ORIGINAL CLIENT VERIFIED | `respawn-lifecycle.md:71`; `npc-attack-presentation.md:38-41` |
| For event 5001 a Source with no pawn is deferred to `Event_AppearanceJob_Completed`, not dropped, and the view-distance cull is skipped. The packet is not lost by timing. | ORIGINAL CLIENT VERIFIED | `FUN_00d06f30`, `FUN_00d06dd0`; `hit-reaction-pipeline.md:128-129` |
| `BSF_DEAD` is handled separately by `GameBeing_OnDeadStateChanged` (`0x00e6e330`): it changes the interaction type; no animation is started there. | ORIGINAL CLIENT VERIFIED | `respawn-lifecycle.md:31-40` |
| Cooked event set 570 holds only the engage-music and `Death` Kismet; it has no attack content. | STRONGLY INFERRED (cooked pak) | `mechanical-and-other-creature-assets.md:39` |
| Creature bodies carry their own death hook: a `KD_MOBs.MOB-Death` entry in the BodyComponent `KismetData` (slot `Abilities`), or a local `Death_<Creature>` ComponentKismetData. | ORIGINAL CLIENT VERIFIED (export tables) | per-creature findings, section 4 |
| The body's `Death` hook is the thing that reaches the creature's own `sDeath1`. That `KIS-abilities_human.Death` reads the body's hook (slot-data nodes, as the attack scripts do) was not traced. | UNRESOLVED | settle with a `cimmeria-upk` graph dump of `KIS-abilities_human.upk` `Death` and `KD_MOBs.upk` `MOB-Death` |
| `onStateFieldUpdate` with a `BSF_InCombat` change runs `UpdateCombatStanceWeaponSet`, which empties the mesh AnimSets and re-adds the stance's, then re-resolves the AnimTree. The death burst clears `BSF_InCombat` before the `onSequence`. | ORIGINAL CLIENT VERIFIED (mechanism); whether it truncates a death anim is UNRESOLVED | `creature-animation-path.md` section 1.2-1.3 |

## 4. Per creature (Z12 and Z14)

All rows: `event_set_id = 570` (seed), server sends sequence 2140 / script `KIS-abilities_human.Death` (CURRENT CIMMERIA IMPLEMENTATION), `respawn_secs = 20` unless noted, so the corpse stays far longer than any anim below (no early despawn). Anim lengths are ORIGINAL CLIENT VERIFIED (export tables) from the cited findings; "hook" is the BodyComponent death Kismet.

| Template (spawn) | Body | Death sequence in its AnimSet | Death hook | Finding |
|---|---|---|---|---|
| 24 NID Guard (14300), 1380, 1381 (14303-4), 1395 (14360), 34 (14361), 211 (14362), 82 (14363) | `BS_HumanMale`, `BS_JaffaMale`, `BS_GoauldMale` | not read in V1.2 research | human player-style bodies, human death script fits | UNRESOLVED (anim names and lengths for humanoid bodies were not extracted; the script is the human one, so these are the least likely to differ) |
| 4 PRU (14301) | `MOB_CA_DroneTank` flyer | `sDeath1` 2.167 s, `sDeath2`, pose | `Mul_CA-DroneFlyerDeath` (`CA_Drones-VFX.CA-FlyerDeath00`) | `mechanical-and-other-creature-assets.md` |
| 76 ScavDog (14302) | `MOB_ScavDog` | `sDeath1` 1.700 s, `sDeath1Pose` | `KD_MOBs.MOB-Death` | `scavdog-combat-assets.md` |
| 74 AMBRat (14340) | `MOB_AMBRat` | `sDeath1` 1.833 s, `sDeath1Pose` | `KD_MOBs.MOB-Death` only (no hit hooks) | `organic-creature-assets.md` |
| 71 Carnosaur (14341) | `MOB_Carnosaur` | `sDeath1` 2.000 s in three AnimSets, pose | six `KD_MOBs` hooks incl. `MOB-Death` | same |
| 75 Rhinolion (14342) | `MOB_Rhinolion` | `sDeath1` 2.833 s, pose | six `KD_MOBs` hooks incl. `MOB-Death` | same |
| 73 Lenny (14343) | `MOB_Lenny` | `sDeath1` 1.733 s, pose | six `KD_MOBs` hooks incl. `MOB-Death` (STRONGLY INFERRED) | mechanical doc |
| 78 Straegis Fighter (14345) | `MOB_StraegisFighter` | `sDeath1` 5.33 s | `Death_MOB_StraegisFighter` | `straegis-fighter-beacon-hostile.md` |
| 69 Malfunctioning Drone (14347) | `MOB_Goauld_Drone` | `sDeath1`/`sDeath2` 2.333 s | `Death_MOB_Goauld_Drone` (`WFX-TurretDeathT1`, borrows `mob_caDroneFlyer/s/death1`) | mechanical doc |
| 70 BattleWalker (14348) | `MOB_BattleWalker` | `sDeath1` 4.733 s, pose | no local KD; `VFX-Battlewalker` has `MOB-BattleWalkerDeath01`, spawn path UNRESOLVED | mechanical doc |
| 81 Ancient Drone (14349) | `MOB_AncientDrone` | `Death1` 2.467 s, `Death2` 3.433 s (no `s` prefix) | none found in the AnimTree | mechanical doc |
| 72 Horden (14321, 30 s) | `MOB_Horden` | **none: no AnimSet, AnimTree or PhysicsAsset** | none | `horden-assets.md`: the corpse stays in the reference pose |
| 79 Straegis Titan (debug spawn 14320) | `MOB_StraegisTitan` | `Death` 10.967 s, **not in the AnimTree**, no prefix | none (BodyComponent `KismetData` empty) | `straegis-titan-assets.md` |

## 5. Causes, classified

| # | Cause | Affects | Class | Server fix? |
|---|---|---|---|---|
| C1 | Premise error: the death packet is not template-keyed. Every creature gets set 1025 / sequence 2140. | all | CURRENT CIMMERIA IMPLEMENTATION | No behaviour to fix; correct the reconcile note |
| C2 | **No death animation exists in the client assets.** Horden has no AnimSet or PhysicsAsset, so it never animates; a death shows nothing (or a pose snap). | 72 | STRONGLY INFERRED (package read, `horden-assets.md`) | No. Content: a client patch (D-NX1, owner call) |
| C3 | **Death sequence exists but is not reachable from the animation tree**: the Titan's twelfth sequence `Death` is outside both the `s` and `D` sets and the tree. The generic human death script has no way to name it. | 79 | STRONGLY INFERRED | Not from the current packet (no NVPs, no creature-named script). Needs RE of how a script plays a named anim (open Titan question in V1.1) |
| C4 | **Creature death reaches the body only through its `MOB-Death` hook.** The generic `KIS-abilities_human.Death` may play a human-body death and the creature `sDeath1` only if it reads the body hook. Creatures with no hook (Ancient Drone, BattleWalker, Titan, Horden) would then play nothing or the wrong thing; creatures with a hook would play it. | 81, 70, 79, 72 vs the hooked creatures | UNRESOLVED | Settle by dumping the `Death` graph before cutting a fix |
| C5 | **Stance re-filter at death.** The `BSF_InCombat` clear in the death burst runs `UpdateCombatStanceWeaponSet`, which empties and re-adds AnimSets and re-resolves the AnimTree. A death anim that starts from the tree, or a stance change after the `onSequence`, could cut it short. Most visible on multi-stance bodies (Carnosaur, three AnimSets). | Carnosaur, Fighter, humans | UNRESOLVED (mechanism ORIGINAL CLIENT VERIFIED; effect on a playing death not observed) | Possible: order the `BSF_InCombat` clear before the HEALTH/`BSF_DEAD` burst by a margin, or send the `onSequence` first. A lab beat (screenshot at fixed delays) would settle it |
| C6 | **Early despawn.** Not present: corpse persists to `respawn_at` (20 s, 30 s Horden), longer than every death anim (max 5.33 s, Titan 10.97 s). The one hard cut is the respawn rebuild itself. | none | CURRENT CIMMERIA IMPLEMENTATION | No |
| C7 | **AoI leave mid-death.** A player who moves out of range while the creature dies leaves the corpse without seeing the end; the pawn is rebuilt on re-entry. | any | STRONGLY INFERRED (AoI rules) | No |
| C8 | **Message loss or deferral.** The packet is sent once, reliable, to self and witnesses. Event 5001 is deferred (not dropped) when the pawn has not finished loading. A creature that is still appearing when it dies may play late. | rare | ORIGINAL CLIENT VERIFIED (the deferral) | No |
| C9 | **Death-time pose held by `sDeath1Pose`.** The creatures also ship a one-frame pose (0.033 s). Whether the client holds the pose after `sDeath1` or leaves the last frame is not recorded; "incomplete" could mean the pose snap. | ScavDog, Rat, Carnosaur, Rhinolion, Lenny, BattleWalker | UNRESOLVED | No |

## 6. Proposed fix rows (for the architect's NY-53i)

1. **NY-53i-a (docs):** correct reconcile row 7d and the NY-53e packet text: the death packet does not read the template event set.
2. **NY-53i-b (RE, game-archaeology-specialist, no code):** dump `KIS-abilities_human.Death` (`cimmeria-upk`) and `KD_MOBs.MOB-Death`; answer C4: does the script read the body's `Death` hook, and what does it play for a body with none? Cite package, export path and node counts, copy no bodies (Q9).
3. **NY-53i-c (lab, ask first):** one beat per creature: screenshots at 0.5 s steps after a kill, to separate C5 (anim cut), C3/C4 (nothing plays), C9 (pose), and C2 (Horden). Compare with the order of the death burst in the packet tap.
4. **NY-53i-d (server, only if C5 is confirmed):** move the `BSF_InCombat` clear ahead of the death sequence, or send the death `onSequence` before the state burst, in a new file (Q5: `death/mod.rs` is 686 lines, add nothing to it). Test must fail when reverted.
5. **NY-53i-e (decision, owner):** Horden and Titan death need client content (D-NX1); not a server fix.

Do not add per-template NVPs or a creature-named death script: D-NY2 forbids generic substitution, and C4 is unresolved.

## 7. What this audit did not do

No lab run, no client file read this session (the creature facts are the cited findings), no code change. The humanoid templates' death sequences and the effect of C5 are open.
