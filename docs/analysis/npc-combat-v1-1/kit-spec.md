# NPC combat V1.1: Straegis Titan kit spec (NX-10)

Type: campaign spec. Audience: wave 2-3 packet agents and reviewers. Written by the architect on 2026-11-28, after the owner answered D-NX4-8 (all option A).
Ledger: [README.md](README.md). Packets: [work-packets-w2-w5.md](work-packets-w2-w5.md). Contract C1-C7: [work-packets.md](work-packets.md).

Every packet section in work-packets-w2-w5.md repeats the values it needs from here, so a packet agent does not need this file. This file is the single source a reviewer checks them against.

## 1. Verdicts

| Question | Verdict | Class | Source |
|---|---|---|---|
| F11: what the `D` set means | **(b) a damage phase**, switched once at 50% health (D-NX6 A) | RECONSTRUCTED (threshold); STRONGLY INFERRED (the `D` systems read as damaged variants, NX-05) | README F11; `straegis-titan-vfx-and-tasker.md` § 2 |
| The tasker | **No minion.** 3502 marks a ground point under the target; 3503 detonates it as an area hit (D-NX5 A) | RECONSTRUCTED (radius, timing, damage) | NX-05 § 3 and § 6 |
| The client name of 3500-3503 | **D-NX4 A accepted "<Unknown Ability>"; D-NX13 replaced it: the server serves category-2 definitions for 3500-3503 and 3510 (NX-32b).** NX-18 is not built. TEST ONLY / NOT TESTED LIVE | ORIGINAL CLIENT VERIFIED (the fallback text exists, NX-08); STRONGLY INFERRED (it is not reached for an uncached id, NX-32a) | `npc-unknown-ability-id.md` § 2 |
| Lab verification | Screenshots with `image: true` at fixed beats, plus one owner watch session (D-NX7 A) | n/a | owner |
| Loot | Loot table 40 holding item 2041, on Debug Area spawn 14320 only (D-NX8 A) | RECONSTRUCTED (the link) | README F7 |

## 2. Abilities (NX-11)

Every row copies the column order and the defaults of ability 221 Energy Shock (`Abilities/Seed/abilities.sql`): `type_id 'ABILITY_TYPE_DD'`, `flags 0`, icon `'set:CoreWidgets image:IconMissing'`, `min_range 0`, `passive_yn false`, `param1`/`param2` NULL, `target_type_id 2`, `target_collection_method 'TCM_Single'`, `taunt_adjustment 0`, `threat_level_id 'THREAT_LEVEL_Undefined'`, `training_cost 0`, `velocity 100`, `warmup 0`, `moniker_ids '{}'`, `required_ammo 0`, `positions` NULL, `item_monikers '{}'`. The description is one line (no embedded newline).

| Id | Name | Description | Cooldown (s) | `is_ranged` | `max_range` | `effect_ids` | `event_set_id` |
|---|---|---|---|---|---|---|---|
| 3500 | Titan Melee | `Melee Attack -300F -30H` | 3 | false | 0 (melee: the server uses the per-template reach, 7.2 m for the Titan (npc_melee_reach, NX-32c), else `NPC_MELEE_RANGE`, 3 m) | `{9170}` | 1550 |
| 3501 | Titan Ranged Attack | `Ranged Attack -250F -25H` | 4 | true | 30 | `{9171}` | 1551 |
| 3502 | Create Tasker | `Marks a tasker point under the target` | 20 | true | 30 | `{9172}` | 1552 |
| 3503 | Detonate Tasker | `Detonates the tasker point -400F -40H` | 8 | true | 30 | `{9173}` | 1553 |

All four are RECONSTRUCTED: no Titan ability was cooked (F7). Ids 3504-3509 stay reserved.

**Load order.** `abilities.event_set_id` has a foreign key to `event_sets` (`db/resources/_foreign_keys.sql`, loaded at the end of `db/database.sql`). So the event sets 1550-1553 (NX-12a) must be in the integration branch before NX-11 is cut, or the worktree DB build fails.

## 3. Effects and NVPs (NX-11)

Every row copies the column order of effect 736 (`Effects/Seed/effects.sql`): `delay 0`, `effect_sequence 0`, `flags 0`, icon `'set:CoreWidgets image:IconMissing'`, `pulse_count 1`, `pulse_duration 0`, `tcm_param1`/`tcm_param2` NULL, `target_collection_method 'TCM_Single'`, `use_ability_velocity false`, `is_channeled false`, `target_collection_id 0`, `event_set_id` NULL.

| Effect | `ability_id` | `effect_desc` | Name | `script_name` | NVPs (`nvp_id`, name, value) |
|---|---|---|---|---|---|
| 9170 | 3500 | `-300F -30H` | Titan Melee Damage | `'MeleePhysicalDamage'` | 480 HealthDamage 30; 481 FocusDamage 300 |
| 9171 | 3501 | `-250F -25H` | Titan Ranged Damage | `'RangedPhysicalDamage'` | 482 HealthDamage 25; 483 FocusDamage 250 |
| 9172 | 3502 | `Tasker marker` | Create Tasker Marker | NULL | none |
| 9173 | 3503 | `Tasker detonation marker` | Detonate Tasker Marker | NULL | none |
| 9174 | 3503 | `-400F -40H` | Tasker Blast | `'RangedPhysicalDamage'` | 484 HealthDamage 40; 485 FocusDamage 400 |

- 9172 and 9173 deal no damage: an effect with no script and no `HealthDamage`/`FocusDamage` NVP applies nothing (`damage_apply/nvp_damage.rs`, `NvpPlanner::add`).
- 9174 is in no ability's `effect_ids`. Only the tasker code (NX-15b) applies it, to each player inside the tasker radius.
- NVPs 486-487 stay reserved. 488-489 belong to NX-17 (effect 1092).
- Damage scale: V1 effect 736 is `-100F -10H` for a mid-level mob. The Titan is a level 40-42 boss (`name_id` 7135), so its numbers are three to four times that. RECONSTRUCTED.

## 4. Presentation: event sets and sequences (NX-12a, NX-12b)

Every sequence uses `event_id 1001` and `kismet_script_name 'KIS-abilities_human.KIS-SA_Effect_Source'`, the shape of cooked entry `_2822` (F9). Each sequence has four `sequences_nvp` rows, in this order: `pfx1`, `sAnimOneShot`, `cAnimOneShot`, `useAnims` = `1`.

| Event set | Name | Sequence | `pfx1` | `sAnimOneShot` = `cAnimOneShot` | Used by |
|---|---|---|---|---|---|
| 1550 | Straegis Titan Melee | 3030 | `Straegis-VFX.Str-TitanMelee` | `DMelee_FINAL` | ability 3500 |
| 1551 | Straegis Titan Ranged Attack | 3031 | `Straegis-VFX.Str-TitanRangedAttack` | `DRAttack_FINAL` | ability 3501 |
| 1552 | Straegis Titan Create Tasker | 3032 | `Straegis-VFX.Str-TitanCreateTasker` | `CreateTasker` | ability 3502 |
| 1553 | Straegis Titan Detonate Tasker | 3033 | `Straegis-VFX.Str-TitanDetonateTasker` | `DentonateTasker_FINAL` (the asset's spelling) | ability 3503 |
| 1554 | Straegis Titan Phase Transition | 3034 | `Straegis-VFX.Str-TitanTransition` | `DTransition` | NX-14, sent by id |

- The assets are ORIGINAL CLIENT VERIFIED (F5, F6). Pairing each with an ability is STRONGLY INFERRED (by name). The kit is RECONSTRUCTED.
- Event sets 1555-1559 and sequences 3035-3049 stay reserved.
- UNRESOLVED, for the lab (NX-30): whether `sAnimOneShot` plays a `D` sequence through the Titan's AnimTree (F9); whether the ranged beam aims anywhere (`Str-TitanRangedAttack` has a `beamtarget` parameter the NVPs cannot set); and whether the client ever selects `DIdle1` (no server message picks an idle).
- NX-12b adds one `SequenceOverride` per sequence 3030-3034 with the same NVPs (C3), so the client's catalogue knows them.

## 5. Phase mechanic (NX-14)

- **State.** A `TitanState { phase: Phase, tasker: Option<tasker::Tasker> }` extension on the NPC entity, created on first use. `Phase` is `S` (start) or `D` (damaged).
- **Which NPCs.** Only an NPC whose known abilities include 3502. That keys the mechanic on the kit, not on a template id, so the drill clone (NX-19) gets it too.
- **Switch.** On each fight tick, when the phase is `S` and `health * 2 <= max_health`, switch to `D` once. Log `creature_stance_changed` (C7) with `from "S"`, `to "D"` and `cause "health_below_50"`. Send `onSequence` 3034 to self and witnesses, with the NPC as both source and target.
- **Gating.** In phase `S` the Titan may cast only 3500 and 3501. In phase `D` it may cast all four, subject to the tasker rules (§ 6).
- **Reset.** The phase returns to `S` and the tasker clears on a leash reset (`cause "leash_reset"`) and on death (`cause "death"`). A reset logs `creature_stance_changed` only if the phase was `D`.
- Both attacks play their `D` sequences in either phase: they are the only attack animations (F11). That is a known limitation, and NX-30 grades it.

## 6. Tasker mechanic (NX-15a, NX-15b)

| Constant | Value | Why |
|---|---|---|
| `TASKER_ARM_S` | 4.6 | The `Str-TitanCreateTasker` system's duration (NX-05) |
| `TASKER_RADIUS_M` | 8.0 | RECONSTRUCTED |
| `TASKER_EXPIRE_S` | 20 | RECONSTRUCTED; one 3502 cooldown |

- **3502 Create Tasker** is allowed only when the Titan has no live tasker. When it fires, the server records the target's position as the tasker point and logs `tasker_created`.
- **3503 Detonate Tasker** is allowed only when a tasker is live and at least `TASKER_ARM_S` old. When it fires, every alive player within `TASKER_RADIUS_M` of the point (horizontal distance) takes effect 9174, the server logs `tasker_detonated` with `targets_hit`, and the tasker clears.
- At most one tasker per Titan. An undetonated tasker expires after `TASKER_EXPIRE_S` with a `debug!` line, and 3502 is allowed again.
- No entity is spawned and nothing new goes on the wire; the client sees only the two casts' sequences.

## 7. Known limitations (lab rows for NX-19)

1. Melee reach for the Titan is 7.2 m (template 79 in resources.npc_melee_reach: 3.0 m plus the 4.2 m X half-width of Mesh_StraegisTitan_Physics; the number is ORIGINAL CLIENT VERIFIED, its use as a melee reach is STRONGLY INFERRED). Other templates keep NPC_MELEE_RANGE (3 m). Per-creature reach shipped in NX-32c (D-NY13, decided 2026-11-28).
2. Before NX-32b the client had no definition for 3500-3503, so its combat log most likely held the line instead of printing "<Unknown Ability>" (NX-32a, STRONGLY INFERRED). NX-32b serves the category-2 definitions (D-NX13), so the log should show the names. TEST ONLY / NOT TESTED LIVE (lab rows L3-T and L3-B).
3. The tasker point has no ground marker of its own; only the `CreateTasker` effect plays, on the Titan.
4. Sound is UNRESOLVED (G2) and NOT VERIFIED (G3).
