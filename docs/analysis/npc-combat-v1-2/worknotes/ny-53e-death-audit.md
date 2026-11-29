# NY-53e: death sequence audit (Z12 and Z14)

> **Packet**: NY-53e, V1.2, R2. Docs only; no code, seed or lab run. Source: Lomiada's 2026-11-28 report row 7d ("incomplete death animations").
> **Labels**: ORIGINAL CLIENT VERIFIED (cooked export tables or Ghidra, already recorded in `docs/reverse-engineering/findings/`), CURRENT CIMMERIA IMPLEMENTATION (read in this worktree at `6f96424a1`), STRONGLY INFERRED, UNRESOLVED.

## 1. Headline

The packet's premise is wrong in one place. The reconcile note (row 7d) says death "sends event 5001 from the template's event set". It does not. `send_death_sequence` hardcodes event set 1025 for every entity (`crates/cell-combat/src/cell/abilities/death/side_effects.rs:38`, `.map(|_| 1025)`), looks up `(1025, 5001)`, and sends sequence 2140. Template `event_set_id` (570 on every Z12 and Z14 template) is never read on the death path. CURRENT CIMMERIA IMPLEMENTATION (V1.1 `runtime-trace.md:51` recorded the same fact).

Consequence: the server sends the **same** death packet to every creature. Per-creature differences in what Lomiada saw come from the client side (what the pawn's body carries), from timing, or from both. The server has no per-creature death behaviour to be wrong.

## 2. What the server sends on death (CURRENT CIMMERIA IMPLEMENTATION)

Order, from `abilities/death/mod.rs` (`resolve_death` starts at line 410; the death burst and sequence are lines 541-561):

1. Kill site: `BSF_DEAD` and `BSF_MOVEMENT_LOCK` set, `mark_npc_dead_with_kill` stamps `respawn_at = now + respawn_secs`.
2. `apply_death_transition`: HEALTH update, `onStateFieldUpdate` with `BSF_DEAD` (and the `BSF_InCombat` clear), target and threat clears, loot roll, `InteractionType` update.
3. `threat_list.clear()`.
4. `send_death_sequence` (line 561): one `onSequence`, route `SelfAndWitnesses`: `KismetEventSetSeqID = 2140`, `SourceID = TargetID = dying entity`, `PrimaryTarget = 1`, `ImpactTime = 0`, no NVPs, `ViewType = 0`, `InstanceId = 0`.
5. `grant_kill_xp`, then the rest.

Seeds (`db/resources/Events/Seed/`): sequence 2140 is event 5001, script `KIS-abilities_human.Death`, bound to set 1025 only (`event_sets_sequences.sql:33`). Sequence 1104 is also event 5001 with the same script name and is bound to set 570 (`event_sets_sequences.sql:2123`). So even if the code did read the template's set, 570 would send the same script. The sequence carries **no NameValuePairs**: nothing in the packet names an animation, a creature or a weapon. CURRENT CIMMERIA IMPLEMENTATION.

Corpse lifetime: nothing removes the pawn after death. The NPC stays dead and in AoI until `respawn_at` (`ticks/npc_respawn/mod.rs`), then `LeftAoI` plus a fresh introduction rebuilds the pawn. Z12 and Z14 spawns carry `respawn_secs = 20` (Horden 14321 and Titan 14320: 30). CURRENT CIMMERIA IMPLEMENTATION (seeds, `spawnlist_debug_area_reference.sql` and the Z14 spawn rows).

## 3. What the client does with it

| Fact | Class | Source |
|---|---|---|
| Death is a client Kismet sequence: the server sends event 5001, the client instantiates the script on the Source pawn. There is no server-sent animation name. | ORIGINAL CLIENT VERIFIED | `respawn-lifecycle.md:71`; `npc-attack-presentation.md:38-41` |
| For event 5001 a Source with no pawn is deferred to `Event_AppearanceJob_Completed`, not dropped, and the view-distance cull is skipped. The packet is not lost by timing. | ORIGINAL CLIENT VERIFIED | `FUN_00d06f30`, `FUN_00d06dd0`; `hit-reaction-pipeline.md:128-129` |
| `BSF_DEAD` is handled separately by `GameBeing_OnDeadStateChanged` (`0x00e6e330`): it changes the interaction type; no animation is started there. | ORIGINAL CLIENT VERIFIED | `respawn-lifecycle.md:31-40` |
| Cooked event set 570 holds only the engage-music and `Death` Kismet; it has no attack content. | STRONGLY INFERRED (cooked pak) | `mechanical-and-other-creature-assets.md:39` |
| Creature bodies carry their own death hook: a `KD_MOBs.MOB-Death` entry in the BodyComponent `KismetData` (slot `Abilities`), or a local `Death_<Creature>` ComponentKismetData. | ORIGINAL CLIENT VERIFIED (export tables) for rows 76, 74, 71, 75, 78, 77; STRONGLY INFERRED (cooked file) for rows 4, 73, 69, 70, 81, 80 | per-creature findings, section 4 |
| The body's `Death` hook is the thing that reaches the creature's own `sDeath1`. That `KIS-abilities_human.Death` reads the body's hook (slot-data nodes, as the attack scripts do) was not traced. | UNRESOLVED | settle with a `cimmeria-upk` graph dump of `KIS-abilities_human.upk` `Death` and `KD_MOBs.upk` `MOB-Death` |
| `onStateFieldUpdate` with a `BSF_InCombat` change runs `UpdateCombatStanceWeaponSet`, which empties the mesh AnimSets and re-adds the stance's, then re-resolves the AnimTree. The death burst clears `BSF_InCombat` on the corpse's own delta (`death/mod.rs:353-360`; NPCs carry the bit since `combat_stance.rs`) before the `onSequence`. | ORIGINAL CLIENT VERIFIED (mechanism); whether it truncates a death anim is UNRESOLVED | `creature-animation-path.md` section 1.2-1.3 |

## 4. Per creature (Z12 and Z14)

All rows: `event_set_id = 570` (seed), server sends sequence 2140 / script `KIS-abilities_human.Death` (CURRENT CIMMERIA IMPLEMENTATION), `respawn_secs = 20` unless noted, so the corpse stays far longer than any anim below (no early despawn). Anim lengths are ORIGINAL CLIENT VERIFIED (export tables) for rows 76, 74, 71, 75, 78, 77 and 79 (the organic, ScavDog, Fighter/Beacon and Titan findings) and STRONGLY INFERRED (cooked file) for rows 4, 73, 69, 70, 81 and 80 (the mechanical finding); "hook" is the BodyComponent death Kismet.

| Template (spawn) | Body | Death sequence in its AnimSet | Death hook | Finding | Cause (section 5) |
|---|---|---|---|---|---|
| 24 NID Guard (14300), 1380, 1381 (14303-4), 1395 (14360), 34 (14361), 211 (14362), 82 (14363) | `BS_HumanMale`, `BS_JaffaMale`, `BS_GoauldMale` | not read in V1.2 research | human player-style bodies, human death script fits | UNRESOLVED (anim names and lengths for humanoid bodies were not extracted; the script is the human one, so these are the least likely to differ) | `C4, C5 (UNRESOLVED; humanoid anim names not extracted)`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 4 PRU (14301) | `MOB_CA_DroneTank` flyer | `sDeath1` 2.167 s, `sDeath2`, pose | `Mul_CA-DroneFlyerDeath` (`CA_Drones-VFX.CA-FlyerDeath00`) | `mechanical-and-other-creature-assets.md` | `C4, C5, C9`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 76 ScavDog (14302) | `MOB_ScavDog` | `sDeath1` 1.700 s, `sDeath1Pose` | `KD_MOBs.MOB-Death` | `scavdog-combat-assets.md` | `C4, C5, C9`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 74 AMBRat (14340) | `MOB_AMBRat` | `sDeath1` 1.833 s, `sDeath1Pose` | `KD_MOBs.MOB-Death` only (no hit hooks) | `organic-creature-assets.md` | `C4, C5, C9`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 71 Carnosaur (14341) | `MOB_Carnosaur` | `sDeath1` 2.000 s in three AnimSets, pose | six `KD_MOBs` hooks incl. `MOB-Death` | same | `C4, C5, C9`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 75 Rhinolion (14342) | `MOB_Rhinolion` | `sDeath1` 2.833 s, pose | six `KD_MOBs` hooks incl. `MOB-Death` | same | `C4, C5, C9`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 73 Lenny (14343) | `MOB_Lenny` | `sDeath1` 1.733 s, pose | six `KD_MOBs` hooks incl. `MOB-Death` (STRONGLY INFERRED) | mechanical doc | `C4, C5, C9`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 78 Straegis Fighter (14345) | `MOB_StraegisFighter` | `sDeath1` 5.33 s | `Death_MOB_StraegisFighter` | `straegis-fighter-beacon-hostile.md` | `C4, C5`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 69 Malfunctioning Drone (14347) | `MOB_Goauld_Drone` | `sDeath1`/`sDeath2` 2.333 s | `Death_MOB_Goauld_Drone` (`WFX-TurretDeathT1`, borrows `mob_caDroneFlyer/s/death1`) | mechanical doc | `C4, C5`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 1396 NR Hostile Drone (14364) | `MOB_Goauld_Drone` (NR-41a: a hostile copy of 69, same body) | `sDeath1`/`sDeath2` 2.333 s | `Death_MOB_Goauld_Drone` (`WFX-TurretDeathT1`, borrows `mob_caDroneFlyer/s/death1`) | mechanical doc | `C4, C5`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 70 BattleWalker (14348) | `MOB_BattleWalker` | `sDeath1` 4.733 s, pose | no local KD (imports `KD_MOBs.MOB-Death`, see death-kismet-graph.md); `VFX-Battlewalker` has `MOB-BattleWalkerDeath01`, spawn path UNRESOLVED | mechanical doc | `C4, C9`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 81 Ancient Drone (14349) | `MOB_AncientDrone` | `Death1` 2.467 s, `Death2` 3.433 s (no `s` prefix) | none found in the AnimTree | mechanical doc | `C4`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 77 Straegis Beacon (14346, stationary) | `MOB_StraegisBeacon` | AnimSet `Beacon_Anim` has `sDeath1` (ORIGINAL CLIENT VERIFIED) | BodyComponent KismetData holds `Death_MOB_StraegisBeacon` (ORIGINAL CLIENT VERIFIED) | `straegis-fighter-beacon-hostile.md` | `C4, C5`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 80 Twilla Tree (14344, stationary) | `MOB_TwillaTree` (two halves) | `sDeath1` and `sDeath1Pose` on both `Animset_Bottom` and `Animset_Top`, length not recorded | six `KD_MOBs` hooks incl. `MOB-Death` on each half | `mechanical-and-other-creature-assets.md` (STRONGLY INFERRED, cooked file) | `C4, C5, C9`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 72 Horden (14321, 30 s) | `MOB_Horden` | **none: no AnimSet, AnimTree or PhysicsAsset** | none | `horden-assets.md`: the corpse stays in the reference pose | `C2`, no C6 (corpse 20 s, 30 s for 72 and 79) |
| 79 Straegis Titan (debug spawn 14320, 30 s) | `MOB_StraegisTitan` | `Death` 10.967 s, **not in the AnimTree**, no prefix | none (BodyComponent `KismetData` empty) | `straegis-titan-assets.md` | `C3 (UNRESOLVED), C4`, no C6 (corpse 20 s, 30 s for 72 and 79) |

## 5. Causes, classified

| # | Cause | Affects | Class | Server fix? |
|---|---|---|---|---|
| C1 | Premise error: the death packet is not template-keyed. Every creature gets set 1025 / sequence 2140. | all | CURRENT CIMMERIA IMPLEMENTATION | No behaviour to fix; correct the reconcile note |
| C2 | **No death animation exists in the client assets.** Horden has no AnimSet or PhysicsAsset, so it never animates; a death shows nothing (or a pose snap). | 72 | STRONGLY INFERRED (package read, `horden-assets.md`) | No. D-NX1 / G1 is decided: no Horden animation is authored, so this is a known limitation (section 6 row 5) |
| C3 | **Death sequence exists but is not in the animation tree**: the Titan's twelfth sequence `Death` is outside both the `s` and `D` sets and the tree. Whether the generic human death script can reach it is not traced. | 79 | UNRESOLVED (the asset facts are ORIGINAL CLIENT VERIFIED; reachability from the script is not traced) — answered by [death-kismet-graph.md](../../../reverse-engineering/findings/death-kismet-graph.md) (NY-53i-b); read its verdict before cutting a fix | Not decided: settle with the same `Death` graph dump as C4 and the one-shot path in `straegis-titan-assets.md:180`; no server fix is proposed until then |
| C4 | **Creature death reaches the body only through its `MOB-Death` hook.** The generic `KIS-abilities_human.Death` may play a human-body death and the creature `sDeath1` only if it reads the body hook. Creatures with no hook (Ancient Drone, BattleWalker, Titan) would then play nothing or the wrong thing; creatures with a hook would play it. | 81, 70, 79 vs the hooked creatures (incl. 77, 80); not 72, which has no anim at all (C2) | UNRESOLVED — answered by [death-kismet-graph.md](../../../reverse-engineering/findings/death-kismet-graph.md) (NY-53i-b); read its verdict before cutting a fix | Settle by dumping the `Death` graph before cutting a fix |
| C5 | **Stance re-filter at death.** The `BSF_InCombat` clear in the death burst runs `UpdateCombatStanceWeaponSet`, which empties and re-adds AnimSets and re-resolves the AnimTree. A death anim that starts from the tree, or a stance change after the `onSequence`, could cut it short. Most visible on multi-stance bodies (Carnosaur, three AnimSets). | all rows tagged C5 in section 4; most visible on multi-stance bodies (Carnosaur, three AnimSets) | UNRESOLVED (mechanism ORIGINAL CLIENT VERIFIED; effect on a playing death not observed) | Possible: split the corpse delta into two `onStateFieldUpdate` sends (InCombat clear first, then DEAD) with the `onSequence` after a delay, or send the `onSequence` before the DEAD delta; the second option reverses the documented order and needs the lab beat first |
| C6 | **Early despawn.** Not present: corpse persists to `respawn_at` (20 s; 30 s for Horden 14321 and Titan 14320), longer than every death anim (max 5.33 s, Titan 10.97 s). The one hard cut is the respawn rebuild itself. | none | CURRENT CIMMERIA IMPLEMENTATION | No |
| C7 | **AoI leave mid-death.** A player who moves out of range while the creature dies leaves the corpse without seeing the end; the pawn is rebuilt on re-entry. | any | STRONGLY INFERRED (AoI rules) | No |
| C8 | **Message loss or deferral.** The packet is sent once, to self and witnesses. Event 5001 is deferred (not dropped) when the pawn has not finished loading. A creature that is still appearing when it dies may play late. | rare | ORIGINAL CLIENT VERIFIED (the deferral) | No |
| C9 | **Death-time pose held by `sDeath1Pose`.** The creatures also ship a one-frame pose (0.033 s). Whether the client holds the pose after `sDeath1` or leaves the last frame is not recorded; "incomplete" could mean the pose snap. | PRU flyer, ScavDog, Rat, Carnosaur, Rhinolion, Lenny, BattleWalker, Twilla Tree | UNRESOLVED | No |

## 6. Proposed fix rows (for the architect's NY-53i)

1. **NY-53i-a (docs):** correct reconcile row 7d and the NY-53e packet text: the death packet does not read the template event set.
2. **NY-53i-b (RE, game-archaeology-specialist, no code):** dump `KIS-abilities_human.Death` (`cimmeria-upk`) and `KD_MOBs.MOB-Death`; answer C4: does the script read the body's `Death` hook, and what does it play for a body with none? Cite package, export path and node counts, copy no bodies (Q9).
3. **NY-53i-c (lab, ask first):** one beat per creature: screenshots at 0.5 s steps after a kill, to separate C5 (anim cut), C3/C4 (nothing plays), C9 (pose), and C2 (Horden). Compare with the order of the death burst in the packet tap.
4. **NY-53i-d (server, only if C5 is confirmed):** send the corpse's InCombat clear as its own earlier `onStateFieldUpdate` (the DEAD delta stays where it is), in a new file (Q5: `death/mod.rs` is 686 lines, add nothing to it). Test must fail when reverted.
5. **NY-53i-e (no packet):** Horden has no animation or physics asset and D-NX1 / G1 already decided that none is authored: record "Horden death shows no animation" as a known limitation in the NY-52 checklist, not a fix. Titan death follows C3/C4 (NY-53i-b), not a client-content decision.

Do not add per-template NVPs or a creature-named death script: D-NY2 forbids generic substitution, and C4 is unresolved.

## 7. What this audit did not do

No lab run, no client file read this session (the creature facts are the cited findings), no code change. The humanoid templates' death sequences and the effect of C5 are open.
