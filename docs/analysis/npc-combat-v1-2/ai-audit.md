# NPC combat V1.2: AI behaviour audit (NY-09)

Audit of the NPC AI against Lomiada's findings (section 4 tactical range for the Praxis Jaffa Guard, section 7 general behaviour). It changes no code. Every row is one item from the packet, with the current behaviour (file:line in this tree), the legacy behaviour, the evidence class and a verdict against the findings. Classes are those of the V1.2 README: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. **D-NY3** (tactical range) is a BlockedDecision for the owner; everything it decides is marked "D-NY3" and no fix packet below names it.

Paths are relative to `crates/cell-combat/src/cell/service/npc_ai/` unless they start with another crate or `db/`. Nothing here was run in the lab (D-NY11); "symptom" rows are derived from code and the existing tests and are reproducible by the recipe given.

## Summary

| # | Item | Verdict | Owner |
|---|---|---|---|
| 1 | Idle to combat | Defect (D1): no `onTargetUpdate` on aggro | NY-35 |
| 2 | Combat to idle | Unknown (U1): pending warmup cast not interrupted by a leash or give-up | NY-36 |
| 3 | Aggro acquisition | No defect; the findings report none | - |
| 4 | Disengage | No defect | - |
| 5 | Leash | No defect | - |
| 6 | Return to spawn | Unknown (U2): only HEALTH is restored | NY-36 |
| 7 | Weapon-dependent ranges | Defect (D2): melee fallback, and seeded `max_range` is 0 everywhere | D-NY3 / NY-26 |

## 1. Idle to combat

Current. A hostile player enters the aggro scan (`idle_aggro.rs:51`, `npc_ai_idle_auto_aggro`), passes the gates in `aggro_gates.rs`, and `combat::generate_threat` (`idle_aggro.rs:165`) seeds threat and moves the NPC to Fighting. The stance announce is `sync_combat_stance` (`fight.rs:75`, `combat_stance.rs:95-145`): it sets `BSF_IN_COMBAT` and sends one `onStateFieldUpdate` to the witnesses, once per change, before the first shot, so the stance reaches the client ahead of the `onSequence` on the same reliable channel. A later witness reads the bit from the AoI cascade. The first shot is the next Fighting pass; the fast-retry sweep runs every AoI tick, about 100 ms (`mod.rs:11`). CURRENT CIMMERIA IMPLEMENTATION.

Legacy. `SGWBeing.changeTarget` sends `onTargetUpdate(targetId)` to the owning client and to every witness (`deprecated/python/cell/SGWBeing.py:416-417`), and `createOnClient` sends it on create (`SGWBeing.py:502`). EARLIEST LEGACY DATA. Legacy `doAiAction` handled only Fighting and Spawning (`SGWMob.py:308-322`), so it had no first-shot timing to compare with.

D1, defect (README F2c, STRONGLY INFERRED as a cause of a missing hostile reticle or stance cue): the only `ON_TARGET_UPDATE` senders in the tree are the respawn clear (`crates/cell/src/cell/service/ticks/npc_respawn/mod.rs:324`) and the death clear (`crates/cell-combat/src/cell/abilities/death/mod.rs:205`). Nothing sends the target when the NPC acquires one. Symptom: stand in an NPC's aggro radius; its `BSF_InCombat` announce arrives (`npc_ai.stance event=in_combat`, DEBUG) but no `onTargetUpdate` row appears in a packet tap on the witness session. Whether the client needs it for the stance or aim is UNRESOLVED (NY-05 and NY-10 decide); the legacy sent it, so we send it.

## 2. Combat to idle

Current. The stance clear follows the AI state on the next tick (`combat_stance.rs:5, 35`): `sync_combat_stance` announces the clear only when witnesses were told "in combat" (`combat_stance.rs:118-120`). `leash_out` drains the NPC from every player's threat set and sends `BSF_InCombat` clears to those players (`leash/begin.rs:18, 55-70`). CURRENT CIMMERIA IMPLEMENTATION.

Legacy. The legacy cleared the stance in `doAiAction` when it left Fighting (`combat_stance.rs:5`). EARLIEST LEGACY DATA.

U1, unknown: a warming cast (`pending_casts`, for example the 3 s staff auto attack 584) is interrupted only by the caster moving off its anchor (`crates/cell-combat/src/cell/abilities/use_ability/warmup/tick.rs:78-79`) and by death (`abilities/death/mod.rs:192`). Neither `leash_out` nor `drop_threat_target` (`leash/begin.rs:70`) calls `interrupt_pending_cast` (`warmup/interrupt.rs:89`). Whether a cast whose target left fires at nothing, or plays a stray `onSequence` End on an idle NPC, depends on the fire stage, which this audit did not trace. Symptom to try: shoot a Jaffa, step out of its AoI during the 584 warmup, and read `warmup_*` and `onSequence` rows after the `npc_ai.leash event=begin` row. Class: UNRESOLVED.

## 3. Aggro acquisition

Current. Radius `DEFAULT_AGGRO_RADIUS = 18.0` (`crates/cell-world/src/cell/combat/aggression.rs:24`); vertical band `AGGRO_VERTICAL_BAND = 4.0` (`aggression.rs:36`, applied at `aggro_gates.rs:137`); line of sight is checked fail-closed on the world's collision or navmesh source and passes in a space with neither (`aggro_gates.rs:14-21`); assist radius 10 u (`aggression.rs:30`) with same-room same-faction assist and no chaining (`assist.rs:1-29`). The candidate set is the AoI (150 m) narrowed by these gates (`idle_aggro.rs:73-74`). Refusals log `out_of_radius`, `out_of_vertical_band`, `no_los`, `post_reset_suppressed`. CURRENT CIMMERIA IMPLEMENTATION.

Legacy. The legacy had no assist (`assist.rs:5-8`, a deliberate deviation approved as D-NA04). EARLIEST LEGACY DATA.

Verdict: no defect. The findings §7 name "aggro acquisition" as an area to investigate but report no concrete failure, and the colo UAT rows quoted in the README report none (F6a).

## 4. Disengage

Current. `select_target` (`fight_target.rs:74`) drops a target that died (HEALTH or `BSF_DEAD`, `fight_target.rs:114`), disconnected, or stayed beyond the NPC's AoI radius for `TARGET_LOST_GRACE` 5 s (`leash/policy.rs`, label `target_out_of_aoi` at `fight_target.rs:50`). A dead player is also purged from every threat list at death (`abilities/death/mod.rs`, `purge_dead_target_from_threat` at `fight_target.rs:192`). With no one left the NPC leashes home. CURRENT CIMMERIA IMPLEMENTATION. Verdict: no defect against the findings (§7 reports repeated combat, death handling and pursuit as working).

## 5. Leash

Current. The radius is the template override or `LEASH_DISTANCE = 50.0` (`crates/cell-world/src/cell/service/npc_ai/leash/policy.rs`, `leash_radius`); it is measured on the NPC's own horizontal distance from spawn. Hysteresis `LEASH_HYSTERESIS = 5.0`: inside the band the NPC keeps fighting a target it can hit and gives up only on a chase that goes further out (`fight.rs:323-340`, `leash_trigger`). Vertical cap `LEASH_VERTICAL_CAP = 20.0`. Triggers `beyond_band`, `chase_outward`, `vertical_cap`; `docs/gameplay/npc-ai.md:440-479` documents all of it. CURRENT CIMMERIA IMPLEMENTATION.

Note: `NPC_ATTACK_RANGE = 30.0` (`crates/cell-combat/src/cell/combat/threat/aggro.rs:73`) and `NPC_MELEE_RANGE = 3.0` (`aggro.rs:112`) are still global; the leash alone is per template. Verdict: no defect; the findings report none (F6a). An unmatched 50 m leash with a 30 m range is consistent: the NPC can engage a target 30 m past its leash edge only inside the 5 m band.

## 6. Return to spawn

Current. `Leashing` walks the planned home route; no movement-type message reaches the client (NA10, `leash/mod.rs:329-331`). While Leashing `generate_threat` refuses it. On arrival (1.5 u, `LEASH_ARRIVE_RADIUS`) or snap (no route, or 20 s `LEASH_WALK_TIMEOUT`): HEALTH to max (`leash/mod.rs:257-258`), authored heading restored on a walked arrival (`leash/mod.rs:215-217`; a snap writes it through `snap_npc_to`, `leash/mod.rs:210`), cooldowns cleared (`leash/mod.rs:264`), state Idle, re-aggro suppression 5 s (`leash/mod.rs:269`; players only, `idle_aggro.rs:84-90`). Then `onStatUpdate` and `onStateFieldUpdate` go out (`leash/mod.rs:312-327`). CURRENT CIMMERIA IMPLEMENTATION.

Legacy. No leash or return-to-spawn existed in `SGWMob.py` (state machine stub only). RECONSTRUCTED; the NA12 rules are ours, not the original's.

U2, unknown: only `HEALTH` is restored (`leash/mod.rs:257`). Ammo and any other pool an NPC spent during the fight stay spent. NPCs have infinite ammo (`ability_select.rs` doc, NC-30), so today this is probably invisible. Symptom: none expected. Class: STRONGLY INFERRED; no finding names it.

Verdict otherwise: no defect. The Jaffa and Guard findings do not mention a bad return.

## 7. Weapon-dependent ranges (D-NY3 area)

Resolution. `effective_max_range` (`ability_select.rs:28-34`): a def with `is_ranged = false` is `NPC_MELEE_RANGE` 3.0; `is_ranged = true` with `max_range > 0` is that value; otherwise (`max_range = 0`, or no def) `NPC_ATTACK_RANGE` 30.0. The fight tick picks `choose_npc_ability_within_reach` (`ability_select.rs:157-194`, called at `fight.rs:189`), takes `ability_ranges` (`fight.rs:195`), sets `in_range = dist <= max_range` (`fight.rs:206`), and chases with stop distance `max(min_range, ~1 u)` capped at `max_range` (`chase/policy.rs:58-61`, call at `fight.rs:344-358`).

| Ability | Seed (`db/resources/Abilities/Seed/abilities.sql`) | is_ranged | seeded max_range | Cooldown | Resolved max | Chase stop |
|---|---|---|---|---|---|---|
| 559 Automatic Weapon Auto Attack | line 5252 | true | 0 | 1.5 | 30.0 (`NPC_ATTACK_RANGE`) | ~1 u |
| 584 Staff Auto Attack | line 1452 | true | 0 | 3 | 30.0 | ~1 u |
| 221 Energy Shock | line 5078 | true | 0 | 2 | 30.0 | ~1 u |
| 1433 Mob Strike | line 2047 | false | 0 | 2 | 3.0 (`NPC_MELEE_RANGE`) | ~1 u |
| 710 Staff Melee AA | line 5119 | false | 0 | 2 | 3.0 | ~1 u |

Class: CURRENT CIMMERIA IMPLEMENTATION for the table; the seeded values themselves are RECONSTRUCTED (Project Giza's approximation, not original data: no original `max_range` is known). Every one of the five rows carries `max_range = 0` and `min_range = 0`, so the real ranged reach of 559, 584 and 221 is the server constant 30.0, and no per-ability or per-template reach exists. Cover (`fight_cover.rs`) takes `attack_range = max_range` (`fight.rs:224`), so a slot "reaches" a target at 30 m for a ranged NPC.

D2, defect (README F6, section 4 "closes into melee too aggressively"; D-NY3 decides the fix):

- Trace. Jaffa Guard (584 + 710), target at 15 m, 584 cooling (3 s). `choose_npc_ability_within_reach`: not inside 3 m, so the melee-first arm (`ability_select.rs:166-178`) is skipped; the in-reach `find` (`:180-186`) finds nothing (584 is on cooldown, 710 reaches 3); the `or_else` fallback `choose_npc_ability` (`:63`) returns 710. `max_range = 3`, `in_range = false`, so `fight.rs:344` chases to ~1 m. When 584 is back, 584 is the lowest id and wins, but the NPC is already in melee. `step_back.rs` never rescues it: NPCs with a melee swing in their set never step back (`docs/gameplay/npc-ai.md` NA32; `step_back.rs:53-59`: comfort 2 u, margin 3 u, cooldown 3 s). The test `crates/cell/src/cell/service/tests/npc_ai/melee_reach.rs:182` (`out_of_reach_falls_back_to_the_melee_pick_rather_than_holding_fire`) pins today's behaviour. CURRENT CIMMERIA IMPLEMENTATION; the claim that the legacy had no range logic is EARLIEST LEGACY DATA (`SGWMob.py:199-294`). Any new rule is RECONSTRUCTED.
- Symptom: aggro a Praxis Jaffa Guard at 15 m on the colo; the combat log shows one 584 shot, then the NPC walks to melee and swings 710 for the 3 s the staff cools. Reproduce server-side with the existing test setup in `melee_reach.rs` and a 584 cooldown.
- D-NY3 owns: whether to hold while the ranged ability cools, the stop distance at ranged max minus 2 m, the no-LOS and beyond-max closes, and a per-template or per-ability `max_range` seed. The audit makes no recommendation beyond README D-NY3.

D3, observation (UNRESOLVED, D-NY3 area): a ranged NPC out of range or out of line of sight chases to about 1 m, not to its firing edge, because `stop_distance` is `max(min_range, ~1 u)` and `min_range` is 0 everywhere. In range with LOS the NPC stops walking the next tick, so this shows only on a no-LOS chase. Left to NY-26.

## Findings that need no packet

- Aggro radius, band, LOS, assist, target-lost grace, leash radius, hysteresis, vertical cap, arrival radius, walk timeout and re-aggro suppression match `docs/gameplay/npc-ai.md` and the code constants. The findings file reports no defect in them, and this audit found none that the findings support.
- Do not change the leash constants without a lab observation. They are RECONSTRUCTED starting values (`leash/policy.rs` "tuned at UAT").

## Packets

At most two, about 40k tokens each. Neither names anything D-NY3 owns (no hold-while-cooling rule, no range or stop-distance change, no `max_range` seed).

### NY-35 Send `onTargetUpdate` on aggro and on drop (D1)

- Files: `crates/cell-combat/src/cell/service/npc_ai/idle_aggro.rs` (after `generate_threat` at line 165), `fight_target.rs` (target switch and drop), `leash/begin.rs` (drop at line 70), a new `crates/cell-combat/src/cell/service/npc_ai/target_update.rs` for the one helper, and one new test file under `npc_ai/`.
- Change: when an NPC's `target_id` changes to a new non-zero value, set it and send `ON_TARGET_UPDATE` (u32 id, as `death/mod.rs:205` does) to its witnesses, once per change, named log with `npc_name` and `target_name` at DEBUG; send 0 when the target clears. Mirror `SGWBeing.changeTarget` (`SGWBeing.py:416-417`). Do not send on every Fighting pass.
- Test (fails on revert): aggro from Idle yields exactly one `ON_TARGET_UPDATE` with the player id in the witness tx; a second Fighting pass on the same target yields none; a leash yields one with 0. Lane: `cargo fmt`, `clippy --all-targets -D warnings`, `nextest run` on `cimmeria-cell-combat`.
- Whether the client uses it is UNRESOLVED; ship behind the lab check in NY-10, but the packet itself needs no lab.

### NY-36 Interrupt a warming cast when the NPC gives up; pin the home reset (U1, U2)

- Files: `leash/begin.rs` (`leash_out`, `drop_threat_target`), `leash/mod.rs` (reset block, lines 251-277), one new test file `npc_ai/leash_cast_tests.rs`. Run NY-10's probe first if the colo shows no stray sequence; if the fire stage already drops a cast with no target, ship only the pinning tests and report U1 as no defect.
- Change: when a Fighting NPC loses its last target or leashes, call `interrupt_pending_cast` (`warmup/interrupt.rs:89`) with the existing reason enum for the NPC, so no cast completes after the stance clear. In the reset block, document by test that only HEALTH is restored and cooldowns are cleared; extend the restore only if a pool is found to matter.
- Test (fails on revert): an NPC with a 584 warmup pending whose target leaves AoI has no entry in `pending_casts` after the leash begins, and no `onSequence` End follows the stance clear. Lane: as NY-35.