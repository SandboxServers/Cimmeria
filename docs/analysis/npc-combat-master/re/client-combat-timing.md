# Client combat presentation timing (NM-A07)

> **Diataxis type**: reference (evidence record)
> **Audience**: the fix packets (NM-A10, NM-A14, NM-A15, NM-A16, NM-A18) that need to know when the client plays what
> **Scope**: static reads and existing evidence only. Nothing here is live-verified: every result is `TEST ONLY / NOT TESTED LIVE`.
> **Campaign**: [npc-combat-master](../README.md). Packet: NM-A07 (docs only, no code, no seed).

## Summary

- A Source `onSequence` is played by the client as soon as it arrives and the Source entity has a pawn. The Kismet script of the sequence starts at `SeqEvent_ActionEnd` (the client half of Ability_End). Sound nodes sit on that same start event, so the sound and the start of the animation are on one clock.
- The animation one-shot starts at once when the node is idle. When one is already playing or queued (`+0x128 > 0`) it is gated by priority: a new one only starts when its priority is at least that of the running one. Whether a refused one waits and replays is UNRESOLVED.
- The projectile on a ranged NPC is delayed on the client, not by the server: the Kismet script reads `ImpactTime` and divides the distance by 10000 (the velocity var in the script). The weapon sound is delayed by distance / `SpeedSound` (value not recorded). A melee script (`KIS-SA_Melee_Source`) uses a `Delay` node fed by a weapon KD float instead.
- The combat log line is written from the `CombatQueue` drain (`Event_UI_UnitCombat`), which is fed by effect results. It is not written on the sequence.
- The 0.1 to 1.0 s render delay in [client limits: timing](../../../client/limits/timing.md) belongs to the unused BW filter, not to remote NPCs: the client builds only `USGWAvatarFilter`, which has no render delay and draws a turn about one row (100 ms) late ([remote-yaw-filter.md Q3](remote-yaw-filter.md#q3-render-delay-cadence-and-a-worked-60-fps-example), ORIGINAL CLIENT VERIFIED). So the render delay is not the reason for "the sound and the effect lead the pose"; that reason is open.
- The legacy server had no fixed AI think interval. It decided again when an ability ended or was interrupted, and retried after 0.5 s when no ability was usable. The 2 s cadence in the Rust server is a Cimmeria departure. EARLIEST LEGACY DATA.

## Q1: does a new `onSequence` play at once, or queue behind a running one?

**Answer: at once, unless the pawn's one-shot slot is busy at a higher priority.** Label: ORIGINAL CLIENT VERIFIED (static) / STRONGLY INFERRED for the NPC path.

The delivery path, as the findings already record it ([npc-attack-presentation.md](../../../reverse-engineering/findings/npc-attack-presentation.md#the-clients-path-for-onsequence-ghidra-sgwexe)):

1. `Event_NetIn_onSequence` is handled by `FUN_00d05790`. A sequence whose Source has no client entity is dropped.
2. `FUN_00d06f30` plays it. A Source with no pawn drops the sequence with `Witness` (0), and defers event 5001 and `ViewType` 1 or 2 to `Event_AppearanceJob_Completed`.
3. `FUN_00d06dd0` culls it by view distance, then instantiates the Kismet script on the Source pawn.

The one-shot ops of a script then pass the play gate in `0x00dcc570` ([creature-oneshot-activation.md §1.4](../../../reverse-engineering/findings/creature-oneshot-activation.md#14-play-gates-in-0x00dcc570)). Step 5 is the one that matters here: if the node's AnimSeq is playing, or has a queue (`+0x128 > 0`), the op's priority must be at least that AnimSeq's priority. The op's priority is `PriorityOverride` when `bOverridePriority` is set, else the sequence's own priority.

What this means for NPC attacks:

- Nothing in the gate delays a play while the node is idle. A first attack starts on arrival.
- A second attack while the first is playing at the same or a higher priority is allowed. A lower-priority one is refused by the gate.
- The static read does not say what happens to a refused op: whether it sits in the queue and replays, or is dropped. **UNRESOLVED.** Where looked: `creature-oneshot-activation.md` §1.4 to §1.5 and the queue field `+0x128`. The replay step was not decompiled.
- Which one-shot op the `KIS-SA_Sing_Source` and `KIS-SA_Burst_Source` scripts use was not re-read here. UNRESOLVED for those two scripts.

## Q2: what fires the impact and the projectile?

**Answer: the Source's Kismet script, from `ImpactTime` and from NVPs. No AnimNotify was found in the NPC attack scripts read. Label: ORIGINAL CLIENT VERIFIED (script structure) / UNRESOLVED (AnimNotify).**

Three mechanisms appear in the evidence, one per script family:

| Mechanism | Where | Effect on timing |
|---|---|---|
| `ImpactTime` from the sequence (`onSequence` field) | `KIS-SA_Sing_Source` (sequence 3), `CompareFloat #2277` on Impact Time | At or below the threshold: travel time = source-to-target distance / 10000 (`MathOperations #1296`, velocity `#3049`). Above it: straight on. The server sends `ImpactTime` as 0.0 (`crates/cell-combat/src/cell/abilities/use_ability/sequence.rs:74`, `ability_sequence_args`), so the client computes its own. [npc-ranged-weapon-fx-kismet.md](../../../reverse-engineering/findings/npc-ranged-weapon-fx-kismet.md) |
| `abilityDelay` NVP feeding a `Delay` | Scavdog and Straegis Titan scripts | `SetString` then `Delay` fans out to the VFX, animation and sound branches (scavdog). The Titan beam spawns `abilityDelay + 1.0 s` after ActionEnd. [scavdog-attack-binding.md](../../../reverse-engineering/findings/scavdog-attack-binding.md), [straegis-titan-beam-heart.md](../../../reverse-engineering/findings/straegis-titan-beam-heart.md) |
| `Delay` from a weapon KD float | `KIS-SA_Melee_Source` (sequence 346; #2612, Source-only start), singmelee branch (`Delay #882`, KD float) | Delay before the melee sound, set per weapon in KD data (value not recorded) |

The target hit sequence (2002 to 2006, Source = NPC) is a separate server message, not a client timer. The client does not derive the hit from the projectile.

AnimNotify: the client does have the mechanism. `USGWAnimNotify_Event` and `SGWAnimNotifyEvent_Emit` carry `SequenceName`, `CancelOnMovement`, `PlaybackType` and `HaltAnimTree` ([animation-system.md](../../../reverse-engineering/findings/animation-system.md)). None of the NPC attack scripts read here uses one to fire the impact. The fire-sound notes ask "trigger (sequence start, AnimNotify, or impact)" for each roster row; that per-row answer belongs to NM-C09 and is not repeated here. **UNRESOLVED** for the NPC attack scripts not read.

## Q3: when does the FMOD sound trigger?

**Answer: at sequence start, after a per-weapon KD delay (melee) or a distance-based delay (ranged). Not at impact, except where a script reads `ImpactTime`. Label: ORIGINAL CLIENT VERIFIED (script structure), STRONGLY INFERRED for the delay values.**

- Ranged, `KIS-SA_Sing_Source`: a brass-drop `PlaySound` (`alertXBR/brass/sing`) runs on the `CompareFloat` branch at start. The weapon sound `sing` goes through `SpeedSoundDelay #2615`, which is the distance divided by a named variable `SpeedSound`. So the weapon sound is delayed by distance / `SpeedSound`; the value of `SpeedSound` was not recorded, so whether it is a speed-of-sound constant or the shot speed is UNRESOLVED (STRONGLY INFERRED: sound propagation). It is not tied to the animation.
- Ranged, `KIS-SA_Burst_Source`: the same shape, with `SpeedSoundDelay #2595` and `#2596`, and `PlaySound #1529`. CompareFloat `#2268` (firing rate) plays the brass drop.
- Melee, `KIS-SA_Melee_Source` (Source only, sequence 346; #2612): `Delay #882` (a KD float) before `PlaySound #1549` (`singmelee`). Source: [npc-ranged-weapon-fx-kismet.md](../../../reverse-engineering/findings/npc-ranged-weapon-fx-kismet.md) §`KIS-SA_Melee_Source`.
- Observed on a guard (`npc-attack-presentation.md`, telemetry row 709438.99 s, guard 100149, sequence 15): the `burstF` sound is logged at delivery with no tracer emitters, because sequence 15's sound path (`Bool` -> `SpeedSoundDelay` -> `PlaySound`) does not need the weapon slot. CURRENT CIMMERIA IMPLEMENTATION (telemetry). The telemetry does not record the `SpeedSound` value or any delay between delivery and the sound.

So the sound timing on an NPC is "start, plus distance / `SpeedSound`" for ranged and "start, plus a per-weapon KD delay" for melee. It is never "at the server's impact message".

## Q4: when is the combat log line written?

**Answer: on the effect results, through the `CombatQueue` drain, not on the sequence. Label: ORIGINAL CLIENT VERIFIED (event emit), STRONGLY INFERRED (chat consumer).**

- `CombatQueue` is drained through the ability cache: `FUN_00eb11a0`, then `FUN_00eb1230`, then `FUN_00eb0a70`. That posts `Event_UI_UnitCombat` (`FUN_00eb0470` builds its emit info, `CME::EventSignal::TypedEmitInfo<Event_UI_UnitCombat>`). Source: [hit-reaction-pipeline.md §D-NY9b](../../../reverse-engineering/findings/hit-reaction-pipeline.md#d-ny9b-combatqueue-oneffectresults).
- The queue is fed by `onEffectResults`, which the server sends after the hit. It is therefore a queued write, and its drain timing is not measured. UNRESOLVED for the drain delay.
- Ingress gate (`FUN_00eb1630`): with the `playerOnlySCT` option set, a result is dropped unless the Source or Target is the local player or the player's pet; it also needs `AbilityID > 0`. So an NPC-vs-NPC hit writes no line for that client. ORIGINAL CLIENT VERIFIED (gate), STRONGLY INFERRED (which entities count). Source: [hit-reaction-pipeline.md §D-NY9b](../../../reverse-engineering/findings/hit-reaction-pipeline.md#d-ny9b-combatqueue-oneffectresults)
- The flinch does not come from this queue. The floating text and the combat log are fed by `Event_UI_UnitCombat`. Consumer binding in Lua (`CHAT_onUnitCombat`) is STRONGLY INFERRED, not traced ([combat-log-missing-ability.md](../../../reverse-engineering/findings/combat-log-missing-ability.md)).

So a combat log line for an NPC hit lands when its effect results arrive, which the server sends in the same pass as the hit sequence (H4 in the sync note). It does not wait for the projectile.

## Q5: does a new `onSequence` cancel the running one?

**Answer: UNRESOLVED.** Where looked: `npc-attack-presentation.md` (the delivery path and the Kismet instantiation per Source), `cme-event-signal.md`, `creature-oneshot-activation.md`, `hit-reaction-pipeline.md`. None of them records a cancel or kill of a running sequence script when a second one arrives for the same Source. The one-shot priority gate (Q1) limits animation overlap, but it does not describe the Kismet instances. Without a decompile of `FUN_00d06f30` past the instantiation, the question stays open.

## Q6: does the client rotate an actor that gets a facing update mid-sequence?

**Answer: UNRESOLVED for the sequence case. Label: UNRESOLVED.** Where looked: `timing.md` (remote entity smoothing: angle rate smoothed by `(v_prev + 2 * v_obs) / 3`, a yaw jump above 90 degrees folds wrongly), [avatar-update-rotation-source.md](../../../reverse-engineering/findings/avatar-update-rotation-source.md) (the player's own pawn rotation, not a remote actor), and `npc-attack-presentation.md`. Nothing read says whether a remote actor's facing update is held while its Kismet sequence runs, or applied at once.

What is known: a remote facing update goes through the same filter as a position update, `USGWAvatarFilter`, which has no render delay. The drawn yaw starts from the previous row, so a turn reaches the screen about one row (100 ms) late, not as a separate event ([remote-yaw-filter.md Q3](remote-yaw-filter.md#q3-render-delay-cadence-and-a-worked-60-fps-example), ORIGINAL CLIENT VERIFIED). The only other path that changes the pawn's yaw is the sequence script itself, and the scripts read do not set a facing.

## Original AI cadence (legacy)

**Answer: event-driven, not a fixed think interval. EARLIEST LEGACY DATA** (`deprecated/python/cell/SGWMob.py`, `AbilityManager.py`).

| Event | Legacy behaviour | Source |
|---|---|---|
| Entering the space | `enteredSpace` calls `doAiAction` once | `SGWMob.py:44-50` |
| Entering combat | `aiBeginCombat` sets `AI_STATE_Fighting`, sets `BSF_InCombat`, then calls `doAiAction` at once | `SGWMob.py:157-163` |
| An ability finished | `onAbilityFinished` calls `doAiAction` | `SGWMob.py:90-95` |
| An ability was interrupted | `onAbilityInterrupted` calls `doAiAction` | `SGWMob.py:98-103` |
| No ability available | `Atrea.addTimer(now + 0.5, doAiAction)` | `SGWMob.py:285-287` |
| Threat list empty | Back to idle, clears `BSF_InCombat`, `doAiAction` | `SGWMob.py:288-293` |
| Cooldown start | Cooldown timer set at launch: `now + cooldown + warmup`, with the speed and response stat scaling | `AbilityManager.py:600-606` |

So the legacy cast-to-cast spacing for one NPC was: the ability's cooldown plus warmup, measured from the launch, and the next decision came when the ability ended. The original "think interval" is therefore the ability end, with a 0.5 s retry. Not established: whether the engine ran a separate per-entity timer outside these methods. Label for that point: UNRESOLVED. `doAiAction` only acts in the Fighting and Spawning states; the other states are a TODO in the legacy code (`SGWMob.py:308-322`).

## H1 to H7: what the client evidence says

The table below takes the hypotheses from [sync-hiccup-packets-2026-11-29.md §3](../../npc-combat-v1-2/worknotes/sync-hiccup-packets-2026-11-29.md#3-open-causes-hypotheses). NM-A07 adds only the client side. Server-side confirmation is NY-53n and NY-53p's job.

| Id | Hypothesis (short) | What Q1 to Q6 say | Client verdict | Label |
|---|---|---|---|---|
| H1 | Server tick stalls and burst catch-up send near-duplicate updates | Client drops a same-timestamp position update whole (`timing.md`, `0x00e81970`), so of two updates for one entity in one bundle the stale one is kept, and a tiny non-zero dt can inflate speed into a teleport snap (`timing.md` rows 'Same-timestamp position update' and 'Teleport snap threshold'). A burst of near-duplicate updates from the server can therefore show on the client as a stale pose or a snap | Server cause, client amplifies | STRONGLY INFERRED (client drop rule); server cause not checked here |
| H2 | Attack reaches the client before the turn | The client plays the attack at arrival (Q1) and does not turn from the sequence (Q6 evidence). The turn arrives later as a position update through the render filter. Order on the wire is the server's | Consistent; the client does not fix the order | STRONGLY INFERRED (no facing set in the scripts read); UNRESOLVED (Q6) |
| H3 | The 2 s AI cadence makes reactions wait and bunch | Legacy decided on ability end and on a 0.5 s retry (Original cadence section). The 2 s grid is a Cimmeria departure. Client does not add its own delay | Server-side departure from legacy | EARLIEST LEGACY DATA for the legacy shape; CURRENT CIMMERIA for the 2 s grid |
| H4 | Quick reactions: the hit lands in the same pass as the cast | Client projectile and weapon sound are delayed by distance / speed (Q2, Q3), but the combat log and the effect results are not (Q4). So the numbers appear before the projectile arrives | Supported in form: damage and log lead the visible shot | STRONGLY INFERRED (static); the delay in the client's own Kismet is ORIGINAL CLIENT VERIFIED |
| H5 | Render-delay asymmetry: sound and FX lead the visible pose | No render delay applies to remote NPCs: the client builds only `USGWAvatarFilter`, which has none, and draws a turn about one row (100 ms) late ([remote-yaw-filter.md Q3](remote-yaw-filter.md#q3-render-delay-cadence-and-a-worked-60-fps-example)). Sound and sequence start play on arrival (Q1, Q3) | Not supported as stated: the 0.1 to 1.0 s mechanism does not apply. Whether the sound leads the pose, and why, is open | ORIGINAL CLIENT VERIFIED (no render delay, remote-yaw-filter.md Q3); UNRESOLVED (the observed lead); M3 with M7 in the lab |
| H6 | Client hitches on first use | No client-side timing answer here. Telemetry rows were not read in this packet | Not answered | UNRESOLVED |
| H7 | Reliable-channel stalls | Not a client RE question | Not answered | UNRESOLVED |

Reading the table: H4 is supported in form by the static client reads and is not proven. H5's render-delay mechanism does not apply (remote-yaw-filter.md Q3); whether the sound leads the pose is open. H1 and H2 need the server rows. H6 and H7 need the live telemetry, which this packet does not read.

## Missing or not read

- Whether a refused one-shot op (Q1) is queued and replayed. The replay step in `0x00dcc570` and the queue at `+0x128` were not decompiled past the gate.
- The AnimNotify use in each NPC attack script (Q2). Scripts other than Sing and Burst were not re-read here.
- The Kismet cancel behaviour for a second sequence on the same Source (Q5).
- Remote facing update while a sequence runs (Q6).
- The drain delay of `CombatQueue` (Q4).

## Evidence index

| Claim | Anchor |
|---|---|
| Sequence delivery, drop rules, instantiation | `FUN_00d05790`, `FUN_00d06f30`, `FUN_00d06dd0` ([npc-attack-presentation.md](../../../reverse-engineering/findings/npc-attack-presentation.md)) |
| One-shot play gate, priority rule | `0x00dcc570` §1.4 ([creature-oneshot-activation.md](../../../reverse-engineering/findings/creature-oneshot-activation.md)) |
| Sing and Burst scripts, `ImpactTime` and `SpeedSoundDelay` | `KIS-SA_Sing_Source` #2614, `KIS-SA_Burst_Source` ([npc-ranged-weapon-fx-kismet.md](../../../reverse-engineering/findings/npc-ranged-weapon-fx-kismet.md)) |
| `abilityDelay` Delay fan-out | scavdog and Straegis Titan findings (linked above) |
| AnimNotify event class | `USGWAnimNotify_Event`, `SGWAnimNotifyEvent_Emit` ([animation-system.md](../../../reverse-engineering/findings/animation-system.md)) |
| Combat queue to `Event_UI_UnitCombat` | `FUN_00eb11a0`, `FUN_00eb1230`, `FUN_00eb0a70`, `FUN_00eb0470` ([hit-reaction-pipeline.md](../../../reverse-engineering/findings/hit-reaction-pipeline.md)) |
| Remote render delay and smoothing | [timing.md](../../../client/limits/timing.md) |
| Legacy AI decisions and cooldown | `deprecated/python/cell/SGWMob.py:90-103,157-163,285-293`, `deprecated/python/cell/AbilityManager.py:600-606` |
| Current 2 s cadence | `crates/cell/src/cell/service/message_loop.rs:241` (`is_multiple_of(20)`) |
