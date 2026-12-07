---
title: "Encounter Ownership: Who Gets Paid When an NPC Dies"
type: reference
audience: engineers
last_updated: 2026-12-06
---

# Encounter Ownership: Who Gets Paid When an NPC Dies

> **TEST ONLY / NOT TESTED LIVE.** Everything here is unit and live-DB tested. Nothing was tried in the game or the lab; the two-client run is NM-V06. The rules are OWNER DECISION D-NM63 (2026-12-06). The original server code is lost, so the expiry, the range and the NPC hold are RECONSTRUCTED, not recovered.

This page says what the code does, not what the design proposed. It answers one question: when a player-owned NPC dies, who gets kill credit, XP, quest credit and loot? The reasons for each rule are in [design/encounter-ownership.md](../analysis/npc-combat-master/design/encounter-ownership.md); the worknotes are [NM-O03e](../analysis/npc-combat-master/worknotes/NM-O03e.md), [NM-O03f](../analysis/npc-combat-master/worknotes/NM-O03f.md) and [NM-O03g](../analysis/npc-combat-master/worknotes/NM-O03g.md). Companions: [npc-ai.md](npc-ai.md#tapping-system-kill-credit) (the short version), [loot-system.md](loot-system.md#eligible-player-system) (the loot lists), [abilities decision 32](../architecture/abilities-and-effects-decisions-23-33.md#32-npc-vs-npc-an-npcs-area-ability-hits-the-npcs-it-would-target-and-an-npc-only-kill-pays-nobody-1009) (the killing-blow rule this narrows).

## The rule in one paragraph

The first player whose hit takes health or focus off an NPC owns the encounter. Other players keep attacking; damage share and the last hit never move ownership. Death does not clear it. The owner, the owner's squad members in range and (for quest credit only) other damage contributors in range are credited, whoever lands the killing blow, including a friendly NPC.

## State

| Piece | What it is | Where |
|---|---|---|
| `EncounterOwnership` | Per-NPC extension: holder, tap time, last holder damage, last presence, contributors by `player_id`. Server only; no client ever sees it. | `crates/cell-world/src/cell/ownership/mod.rs` |
| `Holder::Player { entity_id, player_id }` | A player owner: entity id at the tap, character id for loot. | same |
| `Holder::Npc { entity_id }` | An NPC hold (D-NM69). Pays nobody. | same |
| `OwnershipSettings` | `expiry`, `range_m` and `loot_reservation`, from the seed. Defaults 30 s, 150 m and 30 s when the row is missing. | same; seed `db/resources/Entities/Seed/encounter_ownership_settings.sql` |
| `OwnershipExceptions` | Template to mode (`Shared` or `Scripted`). The seed table ships **empty**. | `db/resources/Entities/Seed/encounter_ownership_exception.sql` |
| `LootRights` | Per-corpse extension frozen at death: eligible `player_id`s, Round Robin assignments, stamp time. | `ownership/loot_rights.rs` |

## What taps

`note_damaging_hit` (`ownership/mod.rs`) runs at the ability damage seam and the DoT pulse, after the god-mode restore, with `loss` = health plus focus lost.

- Only a mob (`SGWMOB_CLASS_ID`) that is alive and not a player, and only a hit with `loss > 0`, taps. Misses, full resists, heals, buffs and zero-damage abilities do not.
- A pet, summon or deployable hit counts as its player owner. An orphaned pet taps nothing.
- Simultaneous first hits go to whichever the cell processes first. There is no tiebreak code.
- A player's later hits add to `contributors`. A hit by the holder, or by a member of the holder's current squad, refreshes the holder's damage clock.
- An NPC's first hit on an untapped NPC takes an NPC hold. Any player's damaging hit replaces it and owns. A second NPC's hit on a held NPC is ignored.

## Release

| Event | Releases? | Code |
|---|---|---|
| Owner dies | No | no code clears it on player death, and a dead owner's body still counts as present (`in_range` in `ownership/sweep.rs`). Separately, the sweep skips a dead NPC, so its corpse keeps ownership until respawn |
| Owner disconnects, or owner and squad out of range, then idle | Yes, after `expiry` (30 s) with no holder-squad damage and no presence | `ownership/sweep.rs` (1 Hz `ownership_sweep_tick`), reason `expired` |
| NPC holder dies or leaves | Yes, at the next sweep, reason `npc_holder_gone` | same |
| NPC hold idle | Yes, `expiry` after the holder's last hit | same |
| Leash begins | Yes, always | `clear_ownership(npc, "leash")` in `leash/begin.rs` |
| Respawn | Yes, always | `clear_ownership(npc, "respawn")` in `npc_ai/target_update.rs` |

Presence means the owner, or a member of the owner's current squad, is in the NPC's space within `range_m` (horizontal distance). A member who left the squad no longer counts. A release writes no threat, target or AI state and sends nothing to a client.

## Kill credit and XP

`kill_credit` (`crates/cell-combat/src/cell/abilities/death/owner_credit.rs`) reads the dead NPC and returns one of three results.

| Result | When | Pays |
|---|---|---|
| `Legacy` | No ownership state | The killing-blow rule: the killer, or the killer's pet owner. A plain-NPC killer pays nobody (#1009). |
| `NpcHeld` | Holder is an NPC | **Nobody.** No loot roll, no XP, no `EntityDeath`. Same as an NPC-only kill (D-NM69). |
| `Owned(set)` | Holder is a player | The credit set below. |

The credit set is built by `credit_set` in `ownership/policy.rs`:

- **Owner**: credited anywhere in the NPC's space (D-NM67), no range test. Absent when the owner has left the space.
- **Members**: the owner's squad **at the kill** (a late joiner counts, a leaver does not), each within `range_m` of the corpse.
- **Contributors**: players who dealt damage, within `range_m`, not already owner or member.
- An exception template in `Shared` mode moves every in-range contributor into members. No row exists, so this is dead data today.

XP is `floor(base / n)` for n = owner (0 or 1) plus members, so contributors get **no** XP. The remainder is lost. Each share is one `GrantXP`. The share of whoever landed the killing blow runs through `kill_xp_payout`, which keeps the pet `transfer_xp` scale and the zero and overflow rules; other shares are sent as is and skipped when zero or over `MAX_KILL_XP`. With no owner and no member in range, `kill_xp_not_granted reason=owner_absent` logs and nobody is paid.

## Quest credit

`owned_entity_death` (`.../use_ability/kill_credit_owned.rs`) fires for single-target kills, area secondaries, ground-targeted kills and DoT pulses.

- The **owner** gets `entity_death`: every chain, world and mission.
- Each **member** and each in-range **contributor** gets `entity_death_mission_only`: only mission-gated chains move (D-NM68).
- `NpcHeld` fires nothing and logs `entity_death_skipped reason=npc_held` at DEBUG.
- A DoT kill takes this path only when `owned_credit_pays_owner`; an NPC-held DoT kill keeps the legacy silent behaviour.

## Loot rights

Rights are frozen at death: `loot_drop.rs` calls `stamp_loot_rights` from the `Owned` credit set, after the loot roll. An `NpcHeld` kill never rolls loot.

| Question | Answer |
|---|---|
| Who is eligible | The owner. Squad members in the credit set are added only when the owner (or first member) is in a squad. Contributors outside the squad are never eligible. |
| Round Robin squad | The corpse's items are dealt in list order to the eligible players sorted by `player_id`, cycling. |
| Free For All squad, or no squad | Nothing is assigned; every eligible player may take anything. |
| Assigned item | Its player may take it at once. Any other eligible player may take it once `open_after` (the `loot_reservation` setting, 30 s; ARCHITECT RULING D-NM78) has passed since death. |
| Window contents | `loot_view_at` shows an eligible looter only the items they may take now. A non-eligible player sees nothing. |
| Refusal | The corpse open (`dispatch/interact.rs`) and `lootItem` (`loot/rights_gate.rs` in `cell-interactions`) refuse, log `loot_refused` at INFO (`reason` is `not_eligible` or `assigned_to_other`) and queue a feedback line: "This corpse's loot belongs to another player." or "That item belongs to another player." The window is refreshed after an item refusal. |
| Loot bit | Stays set while the corpse holds any item, so others can still open it after one looter empties their view. |

Mission-only loot (`INT_MissionLoot`) and the tapper's aggression override are not built.

## Tuning

`resources.encounter_ownership_settings` (one row, `id = 1`): `expiry_secs` (30), `range_m` (150) and `loot_reservation_secs` (30). All three are read when the cell loads; a missing row logs a WARN and uses the defaults. Edit the seed, not a migration ([seed-change](../../.claude/skills/seed-change/SKILL.md)). The range is horizontal distance only; the Round Robin hold on an assigned item uses `loot_reservation_secs`, not `expiry_secs`, so the two can differ (ARCHITECT RULING D-NM78: an architect parameter, not an owner rule).

## Known gaps

None is fixed by this doc; each needs a code or owner decision.

1. **Empty window, no feedback.** An eligible Round Robin player whose every item is dealt to someone else passes `may_see`, so the corpse opens with an empty list and no refusal line. Only `lootItem` and a non-eligible open give feedback.
2. **Corpse nobody may open.** If the owner left the space and no squad member is in range at death, the eligible set is empty. Every open is refused `not_eligible`, the items stay on the corpse, and nobody is told why beyond the generic line.
3. **Release rows lack names for leash and respawn.** `clear_ownership` holds only the entity, so `encounter_released` for `leash` and `respawn` carries ids and no `npc_name` or `player_name`. The sweep's rows carry names.
4. **Disconnected owner logs an empty `player_name`.** The sweep's release row looks the name up through the owner's entity, which is gone, so `player_name` is empty.
5. **Contributors get quest credit only.** A non-squad helper in range gets mission steps but no XP and no loot, by design (D-NM63 items 3 and 4). Playtest may find this harsh.
6. **XP remainder is dropped.** `floor(base / n)` loses up to n - 1 points.
7. **Display.** No client shows ownership. The health-bar colour is AD5-2 (D-NM38); nothing is shown to either player until it is answered.

## Logs

All under target `npc.ownership` unless noted: `encounter_tapped`, `encounter_npc_hold_replaced`, `encounter_npc_hold` (DEBUG), `encounter_released` (`reason` = `expired`, `npc_holder_gone`, `leash`, `respawn`), `owned_kill_credit`, `entity_death_skipped`. Target `abilities`: `kill_xp_granted owned=true` and `kill_xp_not_granted`. Module target `cell::interactions::loot`: `loot_refused`. The catalogue is [observability-target-catalog.md](../architecture/observability-target-catalog.md).

## Tests

Pure rules: `ownership/tests.rs`, `tap_tests.rs`, `sweep_tests.rs`, `loot_rights_tests.rs` in `cell-world`. Credit and XP: `death/owner_credit_tests.rs`. Quest credit: `use_ability/tests/owned_quest_credit*.rs`. Loot gate: `loot/rights_tests.rs`. A live run (two clients, A hits first, B lands the kill) is NM-V06, still owed.
