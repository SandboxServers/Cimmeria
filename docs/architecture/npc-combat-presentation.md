# NPC combat presentation: from one cast to what the player sees

> **Type**: explanation (with a Mermaid sequence diagram). **Audience**: a server developer new to combat.
> **Last updated**: 2026-12-01. **Packet**: NM-A14, campaign [npc-combat-master](../analysis/npc-combat-master/README.md), finding NF-01.
> **Companions**: [abilities-and-effects-system.md](abilities-and-effects-system.md) (the cast and effect decisions), [NPC AI](../gameplay/npc-ai.md) (the AI state machine), [NPC combat references](../gameplay/npc-combat-references.md) (the four NPC pipelines), [client combat timing (NM-A07)](../analysis/npc-combat-master/re/client-combat-timing.md) (the client evidence), [sync per attack class (NM-A02)](../analysis/npc-combat-master/worknotes/nm-a02-sync.md) (the server measurements).
> **Status of every claim**: nothing here is live-verified. Each result carries an evidence class and a status label; the blanket label is `TEST ONLY / NOT TESTED LIVE`.

## Why this page exists

You watch an NPC attack and the pieces do not line up. The shot animation starts, the sound is already over, the damage number has appeared, and the NPC may not have turned yet. NF-01 in the campaign ledger is that complaint: animation, effect, sound and damage are not synchronous.

There is no single cause. The server sends several messages in one pass, the client plays each at its own pace, and two clocks (the 2 s AI tick and the 100 ms AoI tick) decide when a cast can even start. This page walks the chain in order, says which message the client acts on for each thing you see, and lists what is still open with the packet that owns it. It is an explanation: the per-field wire layouts are in [docs/protocol/](../protocol/), and the per-decision rationale for effects is in [abilities-and-effects-system.md](abilities-and-effects-system.md).

How to read the labels. Evidence classes: ORIGINAL CLIENT VERIFIED (read from the 2009 client binary or its cooked assets), EARLIEST LEGACY DATA (the deprecated Python server), CURRENT CIMMERIA IMPLEMENTATION (what our Rust does, read from code or a test), STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Status labels are the campaign's: Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved.

## The chain at a glance

```mermaid
sequenceDiagram
    autonumber
    participant AI as npc_ai_tick (every 2 s)
    participant Gate as aim gate (100 ms retry)
    participant Cast as use_ability (launch)
    participant AoI as AoI tick (100 ms)
    participant C as Client
    AI->>Gate: chosen ability, target
    alt NPC not within tolerance of the bearing
        Gate->>AoI: turn_toward, retry in 100 ms
        AoI->>C: position update carries the new yaw
        Gate->>Cast: retry once aimed (+ one 100 ms hold)
    else aimed (or self/ground cast)
        Gate->>Cast: launch
    end
    opt ability warmup greater than 0 s
        Cast->>C: warmup sequence (event 1000, Begin)
    end
    Cast->>C: Source onSequence (fire, Ability_End)
    Cast->>C: onEffectResults (14)
    Cast->>C: target hit onSequence (2002..2006)
    Cast->>C: onStatUpdate (20)
    Note over C: Client plays the sequence on arrival;<br/>projectile and weapon sound wait on their own clocks;<br/>combat log line comes from the effect results
```

The diagram is the order the server sends in one pass. It is not a timeline of what the screen shows: the client decides that (see [Which message the client acts on](#which-message-the-client-acts-on)). Steps 1 to 3 are CURRENT CIMMERIA IMPLEMENTATION (code and tests, merged); the client box is the NM-A07 static read.

## The cast phases (C4)

One cast has four phases. Each writes one `abilities.lifecycle` debug row, and every row of one cast shares a `cast_trace` field, the cast's `effect_seq` minted at launch. The module is `crates/cell-combat/src/cell/abilities/cast_trace.rs`; the contract is [decision "Cast trace (NM-A01)"](abilities-and-effects-system.md#cast-trace-nm-a01). Label: CURRENT CIMMERIA IMPLEMENTATION, Current Cimmeria runtime observed, rows are logs only (no wire or behaviour change).

| Phase row | What goes out | Where it is written |
|---|---|---|
| `warmup` | The cast's `InstanceId` is minted at launch for every cast. Only when the ability has a warmup above 0 s is the warmup animation (Kismet event 1000, `AbilityPhase::Begin`) sent, by `use_ability/warmup/mod.rs` (`begin_warmup`); a zero-warmup cast sends none and fires in the same pass | `use_ability/handle.rs` (launch, `cast_trace::warmup`, line 538) |
| `source_sequence` | The Source's `onSequence` for the cast | `use_ability/sequence.rs` (`CastPhase::SourceSequence`, about line 312) |
| `ability_end` | The fire animation (`Ability_End`, `AbilityPhase::End`) | `use_ability/fire.rs` (`CastPhase::AbilityEnd`, about line 194) |
| `stat_update` | The target's `onStatUpdate`, once per hit target | the hit path, after the damage apply |

Two details that trip people up:

- `source_sequence` and `ability_end` are written once per cast and only when the fire sequence is actually sent. `source_sequence` is written first, because it is written inside the send that `ability_end` follows. The `CastPhase` enum lists `AbilityEnd` before `SourceSequence`; its doc comment ("the order a cast reaches them") does not match the row order. Documentation debt, not behaviour.
- The trace key is the `effect_seq`, never `caster_id + ability_id`: two casts by one caster with one ability would share a key.

The sequence id the client gets is the `resources.sequences` id, not the event set id. The args are `onSequence(KismetEventSetSeqID, SourceID, TargetID, PrimaryTarget, ImpactTime, NameValuePairs[], ViewType, InstanceId)` packed by `ability_sequence_args` (`use_ability/sequence.rs:63`). The server always sends `ImpactTime = 0.0` and an empty NVP array (about line 74), so every timing that depends on impact is the client's own computation. CURRENT CIMMERIA IMPLEMENTATION, read from code.

### The target hit sequence

After the effect results, the target gets one `onSequence` per distinct `Effect_Hit_*` sequence of the ability's effects: `RC_HIT` 2002, `RC_CRITICAL` 2003, `RC_DOUBLE_CRITICAL` 2004, `RC_GLANCING` 2005, miss 2006, sent `SelfAndWitnesses` on the target. The send comes after `onEffectResults` and before `onStatUpdate` (`damage_apply/hit_wire.rs`, `damage_apply/hit_sequence.rs`). Source of record: [decision D-NY1](abilities-and-effects-system.md#target-hit-sequence-d-ny1). Status: Current Cimmeria runtime observed in unit tests; **Not tested** in a real client (NY-50). A hit that sends no sequence logs one `no_hit_sequence` row (NY-53h).

A per-template swap changes which animation an NPC plays for a shared ability (`use_ability/presentation.rs`, [D-NY4](abilities-and-effects-system.md#per-template-presentation-d-ny4)); each swap logs `presentation_override`.

## Which message the client acts on

This is the table to keep open when someone says "the sound is early". Every row is the NM-A07 reading ([client-combat-timing.md](../analysis/npc-combat-master/re/client-combat-timing.md)); its Q numbers are given so you can check the source.

| What you see or hear | Message the client acts on | What sets its timing | Evidence class / status |
|---|---|---|---|
| Attack animation start | The Source `onSequence` (`Event_NetIn_onSequence`, handler `FUN_00d05790`) | Plays on arrival once the Source has a pawn; a Source with no client entity drops it. The one-shot play gate (`0x00dcc570`) refuses a new op whose priority is below the running one | ORIGINAL CLIENT VERIFIED (static), Original behavior verified for the gate; the NPC path is STRONGLY INFERRED (Q1) |
| What happens to a refused or overlapping one-shot | Not known | Whether the refused op replays or is dropped was not decompiled | UNRESOLVED (Q1) |
| Ranged projectile | The same Source `onSequence`; the Kismet script then reads `ImpactTime` | Travel time = distance / 10000 (script velocity var) in `KIS-SA_Sing_Source`. The server sends `ImpactTime` 0.0, so the client computes it. Other scripts use an `abilityDelay` NVP (scavdog, Titan beam) | ORIGINAL CLIENT VERIFIED (script structure), Original asset verified (Q2) |
| Weapon sound, ranged | The Source `onSequence` start | Delayed by distance / `SpeedSound`; the value of `SpeedSound` was not recorded | ORIGINAL CLIENT VERIFIED (script), STRONGLY INFERRED (delay meaning) (Q3) |
| Weapon sound, melee | The Source `onSequence` start | A `Delay` node fed by a per-weapon KD float (`KIS-SA_Melee_Source`); value not recorded | ORIGINAL CLIENT VERIFIED (script), value UNRESOLVED (Q3) |
| Target flinch or hit effect | The target `onSequence` 2002..2006, a separate server message | Not derived from the projectile; plays when it arrives | ORIGINAL CLIENT VERIFIED (script structure); not seen live (NY-50) |
| Floating number and combat log line | `onEffectResults` (method 14), through the `CombatQueue` drain that posts `Event_UI_UnitCombat` | Written from the queue, not from the sequence; the drain delay is not measured. With `playerOnlySCT`, a result is dropped unless the Source or Target is the local player or its pet, so an NPC-vs-NPC hit writes no line | Event emit ORIGINAL CLIENT VERIFIED; chat consumer STRONGLY INFERRED; drain delay UNRESOLVED (Q4) |
| Remote NPC pose and facing | The position update, through `USGWAvatarFilter` | No render delay: the client extrapolates from the previous row, so a turn is drawn about one row (100 ms) late ([remote-yaw-filter.md Q3](../analysis/npc-combat-master/re/remote-yaw-filter.md#q3-render-delay-cadence-and-a-worked-60-fps-example)). A facing change arrives as a position update and goes through the same filter as the pose | ORIGINAL CLIENT VERIFIED (filter, remote-yaw-filter.md Q3); STRONGLY INFERRED (Q6) |
| NPC turns to face during a sequence | Not known | Whether a facing update is held while a script runs was not found | UNRESOLVED (Q6) |
| A second sequence while one runs | Not known | Whether it cancels the running script was not found | UNRESOLVED (Q5) |

What follows from the table, kept to what the evidence supports:

- The numbers can appear before the shot lands. `onEffectResults` is sent in the same pass as the fire sequence and is not delayed by the projectile (hypothesis H4). STRONGLY INFERRED (static); the delay inside the client's own Kismet is ORIGINAL CLIENT VERIFIED.
- The 0.1 to 1.0 s render delay does not apply to remote NPCs (the client builds only `USGWAvatarFilter`, [remote-yaw-filter.md Q3](../analysis/npc-combat-master/re/remote-yaw-filter.md#q3-render-delay-cadence-and-a-worked-60-fps-example), ORIGINAL CLIENT VERIFIED), so it does not explain the sound leading the pose (H5). The sound and the sequence start play on arrival, and a turn is drawn about one row late. Whether the sound visibly leads the pose is open; the lab measurement (NM-V01) has not run.
- The server cannot make a client animation faster or slower. It can only choose when it sends, and what it puts in the NVPs and `ImpactTime`.

## The cadences, and what each one quantizes

Two clocks sit in front of every cast.

**The AI tick (2 s).** `npc_ai_tick` runs on every 20th AoI tick (`crates/cell/src/cell/service/message_loop.rs:241`). CURRENT CIMMERIA IMPLEMENTATION. A cooldown therefore rounds up to the next 2 s boundary: a 1.5 s or 2 s cooldown launches every tick, a 3 s cooldown every second tick (4 s). NM-A02 measured it per attack class, through the test `sync_by_attack_class.rs` (11 live-DB tests plus a classifier unit test, 300 AoI passes each). Status: Current Cimmeria runtime observed, TEST ONLY, not a live client.

| Ability (class) | Distance | Seeded cooldown | Observed cadence |
|---|---|---|---|
| 559 (NID Guard, NR36), 221 (PRU), 1216 (NR41a), 1433 (ScavDog), 710 (Jaffa staff melee) | 2 to 8 m | 1.5 to 2 s | every 20 passes (2 s) |
| 983 (Carnosaur), 3510 (Beacon Pulse; unassigned from the Beacon by NM-D27a, applies only to a re-armed caster), 584 (Jaffa staff ranged) | 2 to 15 m | 3 s | every 40 passes (4 s) |

Source: the cooldown table in [nm-a02-sync.md](../analysis/npc-combat-master/worknotes/nm-a02-sync.md). Before the aim gate the first launch was pass 39 in every class (aggro at pass 19, then the next tick). Five of the eleven class rows are asserted by the test but their per-pass values were not logged.

**The retry sweep (100 ms).** `npc_ai_retry_sweep` runs every AoI tick and visits only NPCs in `space_mgr.pending_ai_retries` (`message_loop.rs`, after the AI tick). A launch failure retries after 500 ms (`AI_LAUNCH_FAILURE_RETRY_DELAY`, `fight.rs`); the aim gate retries after 100 ms (`AIM_RETRY_DELAY`, `facing_gate.rs:26`). CURRENT CIMMERIA IMPLEMENTATION.

**The aim gate (merged).** An aimed ability, one whose target is another entity, launches only when the NPC's yaw is within `NPC_AIM_TOLERANCE_RAD` of the bearing to its target. Otherwise the fight returns, asks `turn_toward` for the bearing, and retries in 100 ms; an NPC that reaches tolerance is held one more 100 ms tick so the AoI tick sends the aimed yaw before the Source `onSequence` (`decision_outcome="facing"` then `"facing_sent"`). The turn rate is the engine pawn rate, `NPC_TURN_RATE_RAD_PER_SEC` (`npc_ai/turn_rate.rs:29`; value ORIGINAL CLIENT VERIFIED, NR-41b). The tolerance, 0.2618 rad (15 degrees), is RECONSTRUCTED, status Reconstructed: NM-A07 records no client or legacy aim tolerance. Details and rationale: [npc-ai.md, "Aim gate (NM-A10)"](../gameplay/npc-ai.md#rust-reach-filtered-selection). Merged in wave A3 (#2120). TEST ONLY / NOT TESTED LIVE.

NM-A02's per-class message order was measured **before** the gate merged. It showed the first launch at pass 39 with the facing update at pass 40: the attack left one pass before the turn. Later launches had the facing in the same pass, order within the pass not recorded. That is the measurement the gate answers. The pins in `sync_by_attack_class.rs` were updated with the gate and now assert, for the test setup where the NPC starts facing away: first launch at pass 56 (the gate holds pass 39, then the 100 ms sweep launches after the half turn and one hold tick), the 2 s cadence from the second launch on, the aimed yaw sent in the launch pass before the Source onSequence, and facing in the launch pass on every launch. CURRENT CIMMERIA IMPLEMENTATION (test pins), TEST ONLY. The pass 39 / 40 figures and the per-class tables above were not re-measured after the gate: treat them as the pre-gate state, and the cadence column as valid from the second launch.

What the 2 s grid does and does not quantize:

- It quantizes when a cast can start, so cast-to-cast spacing is a multiple of 2 s whatever the cooldown says.
- It does not quantize the wire order within a launch pass: the Source sequence (plus the warmup sequence when the ability has a warmup), `onEffectResults`, the player's hit-side messages and `onStatUpdate` all go out in the launch pass (pass 39 in the pre-gate measurement, see above).
- It is a Cimmeria departure. The legacy server had no fixed think interval: it decided again when an ability finished or was interrupted, and retried after 0.5 s when nothing was usable (`deprecated/python/cell/SGWMob.py:90-103, 285-287`). EARLIEST LEGACY DATA. Whether the legacy engine ran a separate per-entity timer is UNRESOLVED.

## What we know for each hypothesis

NM-A07 mapped the seven sync hypotheses (H1 to H7) from the 2026-11-29 sync note onto the client evidence. The short form, all TEST ONLY / NOT TESTED LIVE:

| Id | Hypothesis | Where it stands |
|---|---|---|
| H1 | Server stalls and burst catch-up send near-duplicate position updates | The client drops a same-timestamp update whole and can turn a tiny dt into a teleport snap (`timing.md`). STRONGLY INFERRED client rule; server cause not checked (NY-53n, NY-53p) |
| H2 | The attack reaches the client before the turn | Consistent with the pass 39 / 40 measurement and with a client that does not turn from a sequence. The aim gate (NM-A10) is the fix. Gate is merged, effect on a real client Not tested |
| H3 | The 2 s AI cadence makes reactions bunch | Real: the grid is a Cimmeria departure from legacy (above). Per-ability scheduling is NM-A15, not merged |
| H4 | The hit lands in the same pass as the cast | Supported in form: log and numbers lead the visible shot. The hit pass itself is undetermined, because NM-A02 saw no hit row in 300 passes |
| H5 | Render-delay asymmetry: sound leads the pose | Not supported as stated: no render delay applies to remote NPCs ([remote-yaw-filter.md Q3](../analysis/npc-combat-master/re/remote-yaw-filter.md#q3-render-delay-cadence-and-a-worked-60-fps-example), ORIGINAL CLIENT VERIFIED); whether the sound leads the pose is open and needs the lab (NM-V01) |
| H6 | Client hitches on first use | Not answered (UNRESOLVED) |
| H7 | Reliable-channel stalls | Not a client question (UNRESOLVED) |

## Known gaps and the packet that owns each

| Gap | Packet | State at the time of writing |
|---|---|---|
| The 2 s grid delays and bunches NPC reactions; cast spacing should follow the ability | NM-A15 (per-ability NPC cast scheduling, D-NM5) | Not merged. Do not read this page as describing it |
| Projectile travel: damage should land on impact, with a data table of travel times | NM-A16 (data table, seed rows, loader), NM-A17 (runtime) | Not merged. Today the server sends `ImpactTime` 0.0 and the client computes its own travel time |
| How the Jaffa staff projectile is built on the client | NM-C08 (RE) | Open in the ledger |
| Aim tolerance value on a real client | NM-V01 (lab) | Not run; the value is Reconstructed |
| Moving, switching and orbiting targets against the gate | NM-A18 | Scenario tests merged with the gate (#2120); they are TEST ONLY |
| No hit row was ever seen in the 300-pass measurement, so the hit pass is undetermined | None named; the NM-A02 note defers it to "a case that lands a hit" | Open |
| Target hit sequence never seen in a real client | NY-50, folded into NM-G03 (lab) | Open |
| Server cause of near-duplicate position updates (H1) | NY-53p, folded into NM-G03 (lab); the send-order half, NY-53n, is NM-A02 (merged) | Open |
| Refused one-shot behaviour (Q1), cancel on second sequence (Q5), facing update during a sequence (Q6), `SpeedSound` and melee KD delay values, drain delay of the combat queue | None assigned in the sources read for this page | Unresolved; each needs a decompile or a lab probe, and each is a candidate for a new packet |
| Which AnimNotify, if any, fires the impact in the NPC scripts not read | NM-C09 (per-row fire-sound trigger notes) | Open |
| Aggro cue: an NPC entering combat gets one onSequence from its template's row (NM-S03b runtime, D-NM57) | NM-S03b (runtime, TEST ONLY), NM-S03c (rows) | 83 rows (faction-10 humans and Jaffa, NM-S03c); the Goa'uld, ScavDog, Beacon and creature-vocal rows wait on D-NM61. The cue row is STRONGLY INFERRED from the S03a donor record and NOT TESTED LIVE |

The state column was true on `origin/main` 4a2a98e99: no projectile-travel table or per-ability scheduler exists in `crates/` (grep for `projectile_travel` finds nothing). Re-check it before relying on it.

## What this page does not cover

- Wire layouts of each message: [docs/protocol/](../protocol/).
- The effect dispatcher, stacking, pulses and channels: [abilities-and-effects-system.md](abilities-and-effects-system.md).
- Which creature plays which animation: the per-template presentation rows ([D-NY4](abilities-and-effects-system.md#per-template-presentation-d-ny4)) and [NPC combat references](../gameplay/npc-combat-references.md).
- The client findings behind the table: [npc-attack-presentation.md](../reverse-engineering/findings/npc-attack-presentation.md), [npc-ranged-weapon-fx-kismet.md](../reverse-engineering/findings/npc-ranged-weapon-fx-kismet.md), [creature-oneshot-activation.md](../reverse-engineering/findings/creature-oneshot-activation.md), [hit-reaction-pipeline.md](../reverse-engineering/findings/hit-reaction-pipeline.md), [scavdog-attack-binding.md](../reverse-engineering/findings/scavdog-attack-binding.md).

## Maintenance

When a gap above closes, change its row in the same PR as the code and re-label the claims that moved. When NM-A15, NM-A16 or NM-A17 merge, the cadence and projectile sections need a rewrite, not a footnote.
