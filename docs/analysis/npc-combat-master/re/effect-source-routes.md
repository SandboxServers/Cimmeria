# Shared Effect_Source, hit and interrupt routes (NM-A32)

> **NOT TESTED IN THE GAME.** Every client finding here is a static read: a Kismet dump of a copied QA package and a read-only headless Ghidra 12.0.4 run on a copied project. No client was launched, patched or attached. No lab was used.
> **Packet:** NM-A32, addendum 5 block D ([work-packets-add5b.md](../work-packets-add5b.md), § 12.3 P0). **Scope:** Luna's register rows SGW-AUD-VFX-016..028 ([intake-add5.md](../intake-add5.md) § 4). VFX-018 belongs to NM-D27 and VFX-019 to NM-D34-78a; they are listed here only so every row has a verdict.
> **Last updated:** 2026-12-05.

## Answers

- **A32-1.** Every VFX row from 016 to 028 has a verdict in [§ Verdicts](#verdicts-vfx-016028): 4 verified (016 through NM-C06, 020, 023, 027), 5 partly verified (021, 024, 025, 026, 028), 2 UNRESOLVED (017 not re-read, 022 not read) and 2 owned by other packets and UNRESOLVED here (018, 019). None is refuted.
- **A32-2.** The server-reachable set is in [§ Server-reachable set](#server-reachable-set-a32-2). In short: Begin (1000), End (1001), Interrupt (1002) and the hit kinds (2002-2006) are sent today. Ability_Failed (1003) and the Effect_Source EffectInit (2000) have a client handler and seeded sequences but no server sender (the summon arrival sends 2000 to an Effect_Target sequence only); a server change could drive both with no client patch. Whether an interrupt draws its emitter when sent on its own is UNRESOLVED ([§ Interrupt caveat](#the-interrupt-caveat)).

## Sources and trees read

| Tree or file | What was read | How |
|---|---|---|
| QA build, `KIS-abilities_human.upk` from `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` | Sequence `KIS-SA_Effect_Source` and its members | Copied to a private scratch folder first. SHA-256 `EEA0AD485F0B7D3D5734B78B6E02CC303416DB1A95323785EC0F8EBA543C7971`, the same hash as Luna's QA4046 file. Dumped with `tools/upk_parser.py` and `tools/kismet_extractor.py`. |
| QA `SGW.exe` Ghidra project | Sequence event dispatch map and the action event classes | The project was copied out of the client tree and run with `analyzeHeadless -readOnly -noanalysis`. |
| Repo seeds `db/resources/Events/Seed/*.sql`, `db/resources/Entities/Seed/npc_ability_presentation.sql` | Which event sets carry 1000-1007 sequences | Python tally over the `INSERT` rows. |
| Repo code `crates/cell-combat/src/cell/abilities/` | Which events the server sends, and from where | Read and grep. |
| Luna's register `NPC_COMBAT_EVIDENCE_REGISTER.csv` (consolidation package, [historical-evidence.md](../registry/historical-evidence.md) § 9 row 8) | Rows VFX-016..028 | Read only; not in git. |

Not read: the six earlier client builds (55124 to 63682), the `PFX-abilities` package, `Engine.u`, and `KIS-SA_Beam_Source`. Every claim that needs them is marked UNVERIFIED below.

**Export numbers are 1-based** (`KismetNode.export_index`), as in [player-hit-slot.md](player-hit-slot.md). `upk_parser.py --all` and `upk_info` print 0-based indices, so export N appears as `[N-1]` there.

C2 labels and C18 classes follow [work-packets-final.md § Contract C18](../work-packets-final.md#contract-c18-historical-evidence-classes). C15 statuses follow [work-packets-r3a.md § C15](../work-packets-r3a.md#c15-resource-search-status-names-clips-sounds-effects).

## The client path

### Event dispatch (new, ORIGINAL CLIENT VERIFIED)

`FUN_00d01bd0` starts a sequence instance through the global map `DAT_01ef22fc` ([client-sequence-lifecycle.md](client-sequence-lifecycle.md) Q5). [hit-reaction-pipeline.md](../../../reverse-engineering/findings/hit-reaction-pipeline.md) line 61 left that map undecoded. `FUN_00d02de0` fills it:

| Event id | Name (`enumerations.xml`) | Handler | Kismet class it fires |
|---|---|---|---|
| 1000 | Ability_Begin | `FUN_00d0f930` | `SeqEvent_ActionBegin` |
| 1001 | Ability_End | `FUN_00d0fa80` | `SeqEvent_ActionEnd` (class getter `FUN_006b1000`, `DAT_01ee3344`) |
| 1002 | Ability_Interrupt | `FUN_00d0fbd0` | `SeqEvent_ActionInterrupt` (class getter `FUN_006b10d0`, `DAT_01ee3348`) |
| 1003 | Ability_Failed | `FUN_00d0fd20` | `SeqEvent_ActionFailed` (class getter `FUN_006b11a0`, `DAT_01ee334c`) |
| 1004 | Ability_ChannelBegin | `FUN_00d0fe70` | channel begin |
| 1006 | Ability_ChannelFail | `FUN_00d10110` | channel fail |
| 1007 | Ability_ChannelEnd | `FUN_00d0ffc0` | channel end |
| 2000 | Effect_Init | `FUN_00d10260` | `SeqEvent_EffectInit` |
| 2001 | Effect_Removed | `FUN_00d103b0` | effect removed |
| 2002-2008 | Effect_Hit_* and Effect_Pulse | `FUN_00d10500` (one handler) | `SeqEvent_EffectPulse` |
| 5000, 5001 | Entity events | `FUN_00d10650`, `FUN_00d107a0` | entity events |

The three action classes are registered in package `Engine`, object size `0xec`. Every handler has the same shape:

1. It collects every node of its class in the instance: `FUN_006c72a0(inst+4, class, &list, 1)`.
2. It skips a node unless bit 0 of `node+0xdc` is set.
3. It writes the event id to `node+0x5c`, zeroes `node+0xd4`, and calls vfunc `+0x170` with output index `DAT_01ef2308[ViewType]`.

So `onSequence` with event 1002 fires every `SeqEvent_ActionInterrupt` in the sequence, and 1003 fires every `SeqEvent_ActionFailed`. C2: ORIGINAL CLIENT VERIFIED (class and handler binding). C18: Original executable behaviour statically verified. The rows for 1000, 1004-1007, 2000-2008 and 5000/5001 give the handler address only. Their class names come from the enum names, not from a class-getter read: STRONGLY INFERRED.

The drop rules before dispatch are unchanged and not re-read here: unknown Source entity, no pawn, view cull, the 50-instance cap ([client-sequence-lifecycle.md](client-sequence-lifecycle.md) Q3-Q5). `onEffectResults` (`FUN_00d05370`) plays nothing ([hit-reaction-pipeline.md](../../../reverse-engineering/findings/hit-reaction-pipeline.md) § 4.3).

### `KIS-SA_Effect_Source`, export #2610 (ORIGINAL CLIENT VERIFIED)

C18 for this whole section: Original client asset verified. Tree: the QA package copy above.

**Entry events.**

| Event | Export | Variable links | Next |
|---|---|---|---|
| `SeqEvent_ActionBegin` | #2400 | Source → #3581 (`source`), Primary Target → #3586 (`target`) | SetString #1832 |
| `SeqEvent_ActionEnd` | #2421 | Source → #3581, Primary Target → #3586 | SetString #1832 |
| `SeqEvent_EffectInit` | #2468 | Source → #3586, Primary Target → #3586 (both to `target`) | SetString #1832 |
| `SeqEvent_ActionInterrupt` | #2442 | **none** | SpawnEmitter #2020 only |
| `SeqEvent_ActionFailed` | #2436 | **none** | SpawnEmitter #2020 only |

**Interrupt and failure emitter, SpawnEmitter #2020.**
- `ParticleSystem` is set as a property: import −123, `PFX-abilities.PFX-InterruptTarget`. No variable feeds it.
- `BoneName = ground`, `bHardAttach = 1`.
- Spawn Point and AttachTarget both link to #3581 (`source`).
- It has no Spawned variable, no lifespan override and **no output links**. The interrupt branch never reaches PlaySound.

**Main effect chain.**
- **Helper.** SpawnEmitter #2018 has the comment "Buff and DeBuff need a dummy object to draw a line to". It uses blank `ParticleSystem` −135, `BoneName = Center`, `bHardAttach`, `EmitterLifeSpan = 3.0`. Spawn Point and AttachTarget link to #3581 (`source`); Spawned → #3585. Finished → #2019.
- **Effect.** SpawnEmitter #2019 has Spawn Point and AttachTarget → #3581. `ParticleSystem` comes from variable #3583 (`pfx1`), `BoneName` from #3287 (`pfx1Socket`, default `Origin`), Spawned → #3584. Finished → SetParticleSysParam #1748.
- **Parameter.** #1748 has Target #3584 and Actor Value #3585, with `bOverrideActor` set and `InstanceParameters` bytes present. Out → SetObject #1705.
- **Cleanup.** SetObject #1705 has the comment "\*\*\* TTP 7478 - TEMPORARY FIX FOR OBJECTS NOT GOING AWAY AFTER ABILITY HAS BEEN FIRED. \*\*\*". It sets #3583 (`pfx1`, the template variable) to #3582 ("null object"). Out → #1833.
- **Sound.** PlaySound #1546 has Target #3581 and `PlaySoundEvent` from #4028 (`sfx1`). Delay #873 feeds it, on the path #1841 → CompareBool #2190 → #1842 → #873. Delay #868 feeds its input 1 (#873 → #868 → #1546).
- **Animation.** Delay #872 fans out to CompareObject #2353, to #1837 (the animation Switch #2116) and to #1841 (sound). Switch #2116 has three links:
  - Link 1: #1838 → #1839 → PlayOneShot #1392 and #1393.
  - Link 2: PlayBIE #1336 and #1335, and Delay #870.
  - Link 3: #1834 → #1835 → #1391 and #1390.
- **Frames.** Frame #2763 reads "Allow for pfx to draw a line from the Buff/DeBuff socket to the dummy emitter placed at the 'Center' socket of the target." Frame #2764 reads "…create a dummy emitter on the 'Center' socket of the target…". Both helpers link to `source` #3581, not `target` #3586, so the comments and the links disagree. Frame #2768 is "Failed Conditions".

The sequence has 96 members.

### The interrupt caveat

The interrupt and failure events bind no variables. #2020 spawns at #3581, which only an ActionBegin or ActionEnd of the **same instance** writes.

- The server sends Begin and Interrupt with the same `InstanceId` (`effect_seq`, `use_ability/sequence.rs`). Whether the client then reuses the instance is UNRESOLVED. The pool and replace rules are in [client-sequence-lifecycle.md](client-sequence-lifecycle.md) Q5, and `FUN_006a02c0` was not decompiled.
- In the seeded sets, the Begin sequence and the interrupt sequence are usually **different sequences**. In set 1644, Begin is `KIS-SA_Sing_Source` 2182 and Interrupt is `KIS-SA_Effect_Source` 2969. The Effect_Source instance that receives 1002 has then never run an ActionBegin or ActionEnd. Unless a pooled instance carries #3581 over from an earlier End, `source` is unset.
- The default object value of #3581 was not read: UNVERIFIED.
- What UE3 `SeqAct_SpawnEmitter` does with an unset Spawn Point was not read: UNVERIFIED.

STRONGLY INFERRED: an interrupt sent alone, on an Effect_Source sequence that has not already run Begin or End, can spawn nothing. This is the one question in this doc that a lab run would settle at once: interrupt a warmup and look for `PFX-InterruptTarget` at the caster's feet.

## Verdicts (VFX-016..028)

| Row | Luna's claim, short | Verdict | C2 | C18 | C15 and tree | Note |
|---|---|---|---|---|---|---|
| VFX-016 | `Sing_Target` export 2368 gates PlayOneShot 1411 and 1412 for a target that is not the local player | **Verified** (by NM-C06, not re-read here) | ORIGINAL CLIENT VERIFIED (graph); UNRESOLVED (Name to `cHit`/`sHit` mapping, Titan particle) | Original client asset verified | n/a (graph found); QA `KIS-abilities_human.upk` per [player-hit-slot.md](player-hit-slot.md) lines 13-22 | Plays on a hit pulse (2002-2006); see [§ Server-reachable set](#server-reachable-set-a32-2). |
| VFX-017 | Human SMG hit KD points to `WFX-bullethit` and `alertXBR/sbr/sing/hit`; audio unresolved | **UNRESOLVED** (not re-read in this packet); the audio half agrees with [smg-impact-candidates.md](smg-impact-candidates.md) | UNRESOLVED (hit audio) | Original client asset verified (KD row, per Luna) | `not-searched-exhaustively` for the hit sound; trees per smg-impact-candidates.md line 19 | No new read in this packet. |
| VFX-018 | Beacon death hook plays `Str-BeaconDeath` at `Bone_Heart` | **UNRESOLVED here; owned by NM-D27**, not read | per NM-D27 | per NM-D27 | per NM-D27 | Entity event 5001, handler `FUN_00d107a0` (table above). |
| VFX-019 | Straegis beam `PlaySound` reads var56 from `ComponentSlotData` | **UNRESOLVED here; owned by NM-D34-78a**, not read | per NM-D34-78a | per NM-D34-78a | per NM-D34-78a | n/a |
| VFX-020 | Effect_Source #2610 has 96 members; `pfx1`/`sfx1` feed SpawnEmitter/PlaySound; `pfx1Socket` defaults to Origin; QA sets 1527-1531 pair Beam_Source 1001 with Effect_Source 1002 `sfx1 = abil_hum/statecast/interupt` | **Verified**: 96 members, #2019 from `pfx1`, #1546 from `sfx1`, `pfx1Socket` = Origin. The seeds carry 1527-1531 → 2978-2982 on event 1002. The 43 execution edges and 81 variable edges were **not counted**: UNVERIFIED. | ORIGINAL CLIENT VERIFIED (graph); CURRENT CIMMERIA IMPLEMENTATION (seed rows) | Original client asset verified; Current Cimmeria implementation | n/a; QA package copy, repo seeds | Titan sets 1550-1554 (sequences 3030-3034) have no 1002 row, so a Titan cast plays no interrupt route. |
| VFX-021 | QA adds 18 members, including ActionFailed, ActionInterrupt and EffectInit. Failed and Interrupt run SpawnEmitter #2020, `PFX-InterruptTarget` at `ground`, hard attach, on `source` #3581, never reaching PlaySound #1546 | **Partly verified** (QA half verified; the 18-member delta needs the earlier builds), with one addition: both events have **no variable links**, so they bind no Source ([§ Interrupt caveat](#the-interrupt-caveat)). The six earlier builds and their count of 78 members were not read: UNVERIFIED. | ORIGINAL CLIENT VERIFIED (QA) | Original client asset verified | n/a; QA package copy only | Event classes reached through handlers `FUN_00d0fbd0` (1002) and `FUN_00d0fd20` (1003). |
| VFX-022 | `PFX-InterruptTarget` exists in four builds, with four sprite emitters and the same material chain | **UNRESOLVED**: `PFX-abilities` was not read in any build. The import name `PFX-abilities.PFX-InterruptTarget` (−123) is verified in QA. | ORIGINAL CLIENT VERIFIED (import reference); UNRESOLVED (emitter contents) | Original client asset verified (reference only) | `not-searched-exhaustively`: `PFX-abilities.upk` not opened in any tree | Next: dump the `PFX-InterruptTarget` export from a QA copy. |
| VFX-023 | Frames 2763 and 2764 say target `Center`, but helpers #2018 and #2019 link to `source` #3581. #1748 overrides with Actor #3585. #1705 nulls `pfx1`. | **Verified for QA**, every number as stated | ORIGINAL CLIENT VERIFIED (links and comments); UNRESOLVED (what is drawn) | Original client asset verified | n/a; QA package copy | Whether the drawn line points at the caster or the target needs a lab look. |
| VFX-024 | The `InstanceParameters` entry is `beamtarget`, `ParamType` 4 = `PSPT_Actor`; `bOverrideActor`; Actor Value = helper #3585 | **Partly verified**: `bOverrideActor` and Actor Value #3585 read; the `InstanceParameters` bytes exist but were not decoded; `Engine.u` export 2555 not read | ORIGINAL CLIENT VERIFIED (override, link); UNRESOLVED (name and type decode) | Original client asset verified | `not-searched-exhaustively`: `Engine.u` not opened | n/a |
| VFX-025 | Beam_Source spawns its helper at target ref15 `Center`; Effect_Source at `source` | **Partly verified**: the Effect_Source half is verified (VFX-023); `KIS-SA_Beam_Source` was not dumped: UNVERIFIED | ORIGINAL CLIENT VERIFIED (Effect_Source half); UNRESOLVED (Beam_Source half) | Original client asset verified | `not-searched-exhaustively`: Beam_Source not dumped | n/a |
| VFX-026 | The helper anchor and comment mismatch is in all six builds and QA | **Partly verified** (QA half verified; the six earlier builds were not read: UNVERIFIED) | ORIGINAL CLIENT VERIFIED (QA); UNRESOLVED (other builds) | Original client asset verified | `not-searched-exhaustively`: earlier builds not in this packet's trees | n/a |
| VFX-027 | The TTP 7478 SetObject runs after SetParticleSysParam and nulls the template variable | **Verified for QA**: #1748 → #1705, #3583 ← #3582, then #1833 | ORIGINAL CLIENT VERIFIED | Original client asset verified | n/a; QA package copy | It clears the **template** variable, not the spawned emitter (#3584). That matches the same fix in another graph, [titan-phase-effects.md](titan-phase-effects.md) § 2.2. |
| VFX-028 | The Effect_Source helper has `EmitterLifeSpan = 3.0` and the sound branch has a separate 3.0 s delay; Beam_Source has no lifespan override or clear | **Partly verified**: #2018 `EmitterLifeSpan = 3.0`. Delays #873 and #868 feed PlaySound, but their durations were not read. Beam_Source was not read. | ORIGINAL CLIENT VERIFIED (helper lifespan); UNRESOLVED (delay values, Beam_Source) | Original client asset verified | `not-searched-exhaustively`: delay properties and Beam_Source | n/a |

## Server-reachable set (A32-2)

Server today: CURRENT CIMMERIA IMPLEMENTATION, C18 Current Cimmeria implementation, read in this worktree. "No client patch" means the client already has the handler (table above) and a seeded sequence exists; nothing was tested in the game. Code paths are under `crates/cell-combat/src/cell/abilities/` unless a full path is given.

| Route | Client path | Server sender today | NPCs served by a seeded sequence | Drivable with no client patch? | Label |
|---|---|---|---|---|---|
| **1000 Begin** on Effect_Source | `FUN_00d0f930` → ActionBegin #2400 → `pfx1` at `source`, `sfx1` | `play_ability_sequence(AbilityPhase::Begin)`, `use_ability/sequence.rs` | Three seeded Effect_Source Begin rows (2095, 2775, 2786); no NPC presentation set uses them | **Yes, sent** | ORIGINAL CLIENT VERIFIED (graph); CURRENT CIMMERIA IMPLEMENTATION (send) |
| **1001 End** on Effect_Source | `FUN_00d0fa80` → ActionEnd #2421 → same chain | `play_ability_sequence(AbilityPhase::End)` | Presentation sets 1610 (template 71), 1611 (75), 1613 and 1614 (80), 1618 and 1619 (70), 1620 (1396), 1632 (78); Titan sets 1550-1554 | **Yes, sent** | as above |
| **1002 Interrupt** → #2020 `PFX-InterruptTarget` at `ground` | `FUN_00d0fbd0` → ActionInterrupt #2442 | `use_ability/warmup/interrupt.rs:165` (every warmup interrupt reason); `deployable/fire.rs:120`; `use_ability/owner_pet/fire.rs:57`; `summon.rs:259` and `:322`. NPC presentation overrides apply (`presentation::presentation_event_set`, called in `play_ability_sequence`). | 130 seeded Effect_Source 1002 rows. NPC sets: 1632 Straegis Fighter Energy Shock (template 78, seq 2894), 1644 staff Jaffa auto attack (templates 34, 1380, 1381; seq 2969), 1509 Straegis Beacon 00 (seq 2944), 1527-1531 beam sources (2978-2982). No row for the Titan (1550-1554) or the other presentation sets. | **Yes, sent**; whether anything draws is UNRESOLVED ([caveat](#the-interrupt-caveat)) | ORIGINAL CLIENT VERIFIED (handler, graph); STRONGLY INFERRED (may draw nothing alone) |
| **1003 Failed** → #2020 | `FUN_00d0fd20` → ActionFailed #2436 | **None.** `AbilityPhase` has only Begin, End and Interrupt; `crates/entity/src/abilities/defs.rs:71` only names the event. | Seeded 1003 rows: Effect_Source 2963 (set 15, generic burst weapon use) and 3024 (set 1033, aimed shot continued), plus five Deployable_Source rows. No NPC presentation set. | **Yes, with a server change only** (add a Failed phase and a sender) | ORIGINAL CLIENT VERIFIED (handler, graph); STRONGLY INFERRED (drivable); UNRESOLVED (when the original server sent it) |
| **2000 EffectInit** on Effect_Source → chain with Source and Target both = `target` | `FUN_00d10260` → EffectInit #2468 | **None** for Effect_Source. The only 2000 send is the summon arrival (set 1122, sequence 2293, which is `KIS-SA_Effect_Target`, not Effect_Source; `use_ability/summon.rs:58`). No general effect-start sender (grep for `EFFECT_INIT` and the unused label `"effect_phase"` in `damage_apply/hit_sequence.rs:91`). | Seeded Effect_Source 2000 rows on sets 1226, 1227, 1236-1239, 1486 and 1518; no NPC presentation set | **Yes, with a server change only** | ORIGINAL CLIENT VERIFIED (handler); STRONGLY INFERRED (drivable) |
| **2002-2006 hit pulses** on target templates (`Sing_Target`, `Burst_Target`, `Melee_Target`) | `FUN_00d10500` → `SeqEvent_EffectPulse`; `Sing_Target` gate 2368 (VFX-016) | `damage_apply/hit_sequence.rs` `send_target_hit_sequences`, called from `hit_wire.rs:96`; from the **effect's** event set | Per `hit_react_coverage_live_db_tests.rs`: templates 73, 75 and 80 (Mob Strike 348-352), 69 and 80 (Drone Ranged AA 313-317), 70 (348-352), 78 (Energy Shock 1867-1871). Also 76 (Mob Strike 348-352), 81 (Melee 2521-2525, Ranged 313-317), 1396 (Ranged 313-317) and the staff Jaffa templates 34, 1380 and 1381 (Auto Attack 263, 309-312; Melee 348-352). None for 71 and 74 (Bite), 77 (Beacon Pulse) or 79 (Titan). | **Yes, sent** | CURRENT CIMMERIA IMPLEMENTATION; client side per hit-reaction-pipeline.md |

Three consequences for the server, all STRONGLY INFERRED:

1. Adding 1002 rows for NPC sets that lack them (the Titan, the creature one-shots) would only help after the caveat is settled. Until then the emitter may not appear.
2. A server Failed phase (1003) is the only route in this table that the client can play but the server never sends. It needs a decision on *when* to send it: no original-server evidence names the trigger.
3. [hit-reaction-pipeline.md](../../../reverse-engineering/findings/hit-reaction-pipeline.md) line 153 says Cimmeria sends no 2002-2006. That is **stale**: `send_target_hit_sequences` now exists. This doc does not edit it (block D edits only the named file); it is listed under follow-ups.

## Export-number bases in sibling docs

These are base differences, not errors, except where noted. Nothing here was edited.

| Doc and line | Says | 1-based (this doc) | Note |
|---|---|---|---|
| [scavdog-attack-binding.md](../../../reverse-engineering/findings/scavdog-attack-binding.md):23 | Effect_Source #2609, declared **0-based** | #2610 | consistent |
| same, :41, :42, :65 | PlaySound #1545 | #1546 | consistent (0-based) |
| same, :56 | ActionInterrupt goes to "SpawnEmitter `_3` #2019, which has no particle system linked" | #2020 | The base is consistent. "No particle system linked" is true only of variable links: the template is set as a property (−123 `PFX-InterruptTarget`). |
| same, :90 | `ground` on "#2020 `PFX-InterruptTarget`" and `Center` on "#2017" | #2020 and #2018 | **Mixed bases in one line**: #2017 is 0-based, #2020 is 1-based. Should read #2019 for a 0-based doc. |
| [beacon-effect-ownership.md](beacon-effect-ownership.md):66 | ActionInterrupt #2441 | #2442 | matches 0-based; the doc does not state its base |
| [sound-inventory.md](sound-inventory.md):30 | PlaySound #1545 | #1546 | inherits scavdog's 0-based number without saying so |
| [titan-phase-effects.md](titan-phase-effects.md):60, :72 | SetObject #1708 nulls #3591; EffectInit #2469 | n/a | **a different graph**, not Effect_Source #2610: its numbers do not match any member here. Its note that NX-05's "#1704" (0-based) is the Effect_Source TTP 7478 node agrees with #1705 here. |

## Open items

1. **Interrupt alone (lab, ask first).** Interrupt an Effect_Source warmup, for example staff Jaffa set 1644, and look for `PFX-InterruptTarget` at the caster's feet. Statically, decompile `FUN_006a02c0` and read the default object of #3581.
2. **1003 trigger.** No evidence says when the original server sent Ability_Failed. Search the earliest legacy data (`deprecated/python/`) before any implementation.
3. **VFX-022, 024, 025, 028 remainders.** Dump `PFX-abilities.PFX-InterruptTarget`, decode the #1748 `InstanceParameters`, dump `KIS-SA_Beam_Source`, and read the #868, #873 and #872 delay durations, all from QA copies.
4. **Earlier builds (VFX-021, 026).** The six historical snapshots were not in this packet's trees.
5. **Follow-up for the owners of sibling docs:** mark hit-reaction-pipeline.md line 153 stale, and fix the mixed base at scavdog-attack-binding.md:90.
