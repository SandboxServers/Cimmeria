---
title: "Combat System"
type: reference
audience: engineers
last_updated: 2026-12-06
---

# Combat System

> **Last updated**: 2026-09-28
> **Status**: ~70% implemented

## Overview

The combat system in Stargate Worlds is ability-driven, with a Quality Rating (QR) system that determines hit/miss/crit outcomes using a beta distribution random model. Combat involves stat-based damage calculation, armor mitigation, absorption, and a threat/aggro system for NPC targeting.

The server handles all combat resolution; the client sends ability requests and receives effect results. Auto-cycling (auto-attack) is supported.

## Implementation Status

| Feature | Status | Notes |
|---------|--------|-------|
| Ability activation (single target) | DONE | `AbilityManager.useAbility()` |
| QR hit/miss/crit calculation | DONE | Beta distribution model in `DamageCalc` |
| Damage pipeline (base -> resist -> QR -> AF -> absorb) | DONE | `calculateDamage()` |
| Warmup / cooldown timers | DONE | Timer-based with client sync |
| Auto-cycle (auto-attack) | DONE | Loops ability on cooldown expiry; starts off on every login and respawn; nothing is saved (owner decision 2026-10-03, reversing #412 — see [state-field-bits.md](../architecture/state-field-bits.md)) |
| Effect application / removal | DONE | `EffectInstance` class |
| Death / revive | DONE | `PLAYER_STATE_Dead` flag, `onDead()` / `onRevived()` |
| Crouch / cover stance | PARTIAL | Cover is a 10-60% damage reduction rated by the node, when it faces the attacker (NA32, see [Cover as damage reduction](#cover-as-damage-reduction-na32)); crouch terms not read yet |
| Successive shots bonus | STUB | Properties exist, not calculated |
| Threat / aggro system | NOT IMPL | `threatenedMobs`, `invokeThreatFromAbility` defined |
| AoE / cone targeting | NOT IMPL | Only `TargetSelf` and `TargetTarget` work |
| Channeled abilities | NOT IMPL | `channeledAbilityData` property exists |
| Diminishing returns | NOT IMPL | `diminishingReturns` property exists |
| Stealth detection | NOT IMPL | Properties and methods defined |

## Entity Definitions

### SGWCombatant.def Properties

| Property | Type | Flags | Purpose |
|----------|------|-------|---------|
| `Alignment` | UINT8 | CELL_PUBLIC | Entity alignment (faction side) |
| `faction` | UINT8 | CELL_PUBLIC | Faction ID |
| `Archetype` | UINT8 | CELL_PUBLIC | Class/archetype of combatant |
| `threatenedMobs` | ARRAY\<INT32\> | CELL_PUBLIC | Mobs that have this entity on their threat list |
| `lastCombatTime` | FLOAT | CELL_PRIVATE | Timestamp of last combat enter |
| `lastRegenTime` | FLOAT | CELL_PRIVATE | Timestamp of last regen pulse |
| `regenTimerID` | INT32 | CELL_PRIVATE | Timer for health/focus regen |
| `statsBaseMin` .. `statsMax` | StatList | CELL_PUBLIC | 6-tier stat dictionary (see [stat-system.md](stat-system.md)) |
| `successiveShots` | INT8 | CELL_PRIVATE | Consecutive shots on current target |
| `currentAmmoType` | INT32 | CELL_PRIVATE | Active ammo type |
| `reloadTimerId` | CONTROLLER_ID | CELL_PUBLIC | Weapon reload timer |
| `NearCoverSetIDs` | PYTHON | CELL_PRIVATE | Cover set entities nearby |
| `entitiesDetectedStealth` | PYTHON | CELL_PRIVATE | Entities that detected this combatant's stealth |

### SGWAbilityManager.def Properties (combat-related)

| Property | Type | Flags | Purpose |
|----------|------|-------|---------|
| `bDmgOff` | INT8 | CELL_PRIVATE | Debug: disable incoming damage |
| `bGodMode` | INT8 | CELL_PUBLIC | Debug: invulnerability |
| `bInfiniteAmmo` | INT8 | CELL_PUBLIC | Debug: infinite ammo |
| `bNoAggro` | INT8 | CELL_PUBLIC | Debug: no aggro generation |
| `channeledAbilityData` | PYTHON | CELL_PRIVATE | Active channeled ability state |
| `diminishingReturns` | PYTHON | CELL_PRIVATE | DR tracking per effect |
| `immuneToEffects` | INT8 | CELL_PRIVATE | Blocks all effect application |

## Network Events

### NetOut (Client -> Server)

| Event | Method | Args | Status |
|-------|--------|------|--------|
| Use ability | `useAbility` (on SGWPlayer) | abilityId, targetId | DONE |
| Set auto-cycle | via ability system | toggles `autoCycle` | DONE |
| Set crouched | `setCrouched` | INT8 enabled | DONE |
| Holster weapon | `requestHolsterWeapon` | INT8 holster | STUB |
| Toggle heal debug | `toggleHealDebug` | (none) | STUB |
| Toggle combat debug | `toggleCombatDebug` | (none) | STUB |
| Confirmation response | `confirmationResponse` | effectId, accepted | STUB |

### NetIn (Server -> Client)

| Event | Method | Args | Status |
|-------|--------|------|--------|
| Stat update | `onStatUpdate` | StatUpdateList | DONE |
| Stat base update | `onStatBaseUpdate` | StatUpdateList | DONE |
| Effect results | `onEffectResults` | sourceId, abilityId, effectId, targetId, resultCode, resultList | DONE |
| Timer update | `onTimerUpdate` | id, type, sourceId, secondaryId, totalTime, completeTime | DONE |
| Melee range | `onMeleeRangeUpdate` | INT32 range | DONE |
| Archetype update | `onArchetypeUpdate` | INT32 | DONE |
| Alignment update | `onAlignmentUpdate` | INT8 | DONE |
| Faction update | `onFactionUpdate` | INT8 | DONE |
| Level update | `onLevelUpdate` | INT32 | DONE |
| State field update | `onStateFieldUpdate` | INT32 | DONE |
| Target update | `onTargetUpdate` | INT32 | DONE |

### Cell Methods (inter-entity)

| Method | Args | Purpose |
|--------|------|---------|
| `onAttacked` | MAILBOX, healthChange, focusChange, damageType | Notify entity of incoming damage |
| `onAddedToThreatList` | INT32 mobId | Mob added us to threat |
| `onRemovedFromThreatList` | INT32 mobId | Mob removed us from threat |
| `invokeThreatFromAbility` | MAILBOX, abilityType, threatValue, tauntAdj, points | Generate threat from ability |
| `adjustStat` | statName, damageType, cur/min/max/baseCur/baseMin/baseMax, mitigation, runtimeDict | Modify a single stat |
| `adjustStats` | ARRAY\<PYTHON\>, sourceId, causeId, causeSourceId, causeType | Batch stat modification |
| `onHealthZeroed` | INT32, 3x WSTRING | Entity health reached zero |
| `onKillCredit` | entitySpecId, dbId, xpAward | Kill credit notification |

## Wire Format

### StatUpdateList

```
TODO: Verify packed format from client binary
Each entry: { StatId: INT32, Min: INT32, Current: INT32, Max: INT32 }
```

### ClientEffectResultList

```
Each entry: { StatID: INT32, Delta: INT32, DamageCode: INT32, StatResultCode: INT32 }
```

## Ammo Gating

Ranged abilities declare a `required_ammo` cost. On every `useAbility`, the cell fire-gate ([`crates/cell-combat/src/cell/abilities.rs:259-281`](../../crates/cell-combat/src/cell/abilities.rs#L259)) checks:

```text
if required_ammo > 0 && entity.is_player && active_ammo() < required_ammo:
    log "useAbility: not enough ammo"
    return  (fire aborts; no effect dispatch, no cooldown)
```

If the check passes, the server decrements via `set_slot_ammo(active_slot, ammo - required_ammo)`, which mirrors the new value to `Stat[AMMO_SLOT_1+slot]` and emits `onStatUpdate` (method 20) so the bandolier UI refreshes the meter and count. NPCs (`is_player == false`) skip the gate entirely — they currently fire without consuming ammo.

Full server-authoritative ammo model, reload flow, persistence cadence, and client UI subscription chain: [weapon-ammo-reload.md](weapon-ammo-reload.md).

## Special ammo in the damage pipeline

When you fire a weapon shot (`required_ammo > 0`) as a player with a special ammo type loaded, the server applies that type's `resources.ammo_modifiers` row to the shot (D-AM07, [ammo campaign](../analysis/ammo/README.md)). There is no cast and no cooldown; the toggle abilities (715, 719, ...) are never launched and only record where the numbers came from. The row applies in the damage pipeline, `damage_apply::apply_damage_to_target`, not in an effect script, so it reaches every shot. NPCs always fire unmodified. It needs the `ammo.finite_special` flag, which is on by default (D-AM11); `CIMMERIA_AMMO_FINITE_SPECIAL=0` turns every row off.

- `damage_mult` scales the pre-armour damage (Health and Focus parts).
- `penetration_mult` divides the armour term `af * max(mitigation - penetration, 0) / 100`. **It is inert today:** `MITIGATION` is capped at 0 in the default stats, so the armour term is 0 in live play.
- `damage_type` replaces the shot's damage type; `on_hit_effect_id` runs an effect on the target on any non-miss.

| Ammo | Row (damage / penetration) | On hit |
|---|---|---|
| Hollow Point | 1.25 / 0.5 | none |
| Armor Piercing | 0.9 / 2.0 (a plain 10% cut while mitigation is 0) | none |
| Incendiary | 1.0 / 1.0, `DT_Energy` | 9110 burn: 4 pulses 1 s apart, 15 Focus and 3 Health each |
| EMP | 1.1 / 0.75 | 9120 `EmpDisrupt`: a living target loses 10 Focus, a mechanical one 5 Health. No interrupt, no disable |
| Explosive | 1.1 / 0.5 | 9130 splash: every other hostile within 5 m of the target, with line of sight from it, takes half the shot. Splash targets never splash (no chaining) |
| Poison / Disease dart | 1.0 / 1.0 | `Suppression` DoT: 4 Health x 5 over 8 s / 2 Health x 10 over 18 s |
| Tranquilizer dart | 1.0 / 1.0 | `MovementSlow`: 60% movement speed for 6 s |
| EMP dart | 1.1 / 0.75 | 50 Focus, once |
| Radioactive dart | 1.0 / 1.0 | `RadiationDamage` DoT: 3 Health x 5, 2 s apart |
| Stim / Adrenaline dart | support | +10% Focus / +10% Health |
| Antidote / Coagulant dart | support | `RemoveEffects`: one each of Poison, Disease, Contagion, Wound, Burning / one Wound |
| Nanites dart | no row | fires as a plain dart |

**Support darts target allies.** A row marked `beneficial` (Stim, Antidote, Coagulant, Adrenaline) turns the shot into a support shot (AM-11d): it lands on another player you may not attack, or on yourself, runs only the heal or cleanse, and starts no threat, no combat state and no duel or PvP state. At a hostile NPC or a duel opponent it is refused before the dart or the cooldown is spent, with the line "Support rounds only affect allies." A friendly NPC or a pet stays refused by #444, as below. The heal shows as the ally's bars moving; there is no floating heal number.

All numbers are RECONSTRUCTION unless the ADR says otherwise. Detail, evidence, stacking and telemetry: [abilities-and-effects-system.md § 31](../architecture/abilities-and-effects-decisions-23-33.md#31-special-ammo-modifies-the-shot-directly-from-resourcesammo_modifiers-ammo-campaign-am-04-d-am07).

## Fire-Time Line of Sight

The server refuses a player's targeted ability when a wall stands between the player's eyes and the target's (NA31, decision D-NA14). The check is `refuse_without_line_of_sight` in [`use_ability/fire_los.rs`](../../crates/cell-combat/src/cell/abilities/use_ability/fire_los.rs), and it runs straight after the range check. The Python reference never checked (`AbilityManager`: `# TODO: Do LOS checks on target`). The client ships the feedback text, so the original server probably did.

**When it applies.** Every condition must hold:

- the attacker is a player;
- the ability is aimed at another entity (`target_type_id` is not `TargetSelf` 1 or `TargetGround` 3);
- the world ships a collision-geometry occluder (`data/spaces/<world>.occ`, NA27). All 23 client worlds ship one.

The check does not apply without an occluder, or when an eye is off the occluder's grid (`Unknown`). The navmesh ray reads furniture as walls, so it never refuses a shot. NPC attacks are not re-checked here: the fight tick runs `attack_line_of_sight` in the same tick, just before it fires.

**The rays.** A shot is allowed when any of these rays is clear, tried in this order:

| Ray | From | To | Why |
|---|---|---|---|
| Eye | the player's eye | the target's eye | The line itself. |
| Target lagged | the player's eye | the target's eye one tick (0.1 s) back along its velocity | The client draws an NPC where the server last put it. |
| Shooter lead | the player's eye one tick ahead along its velocity | the target's eye | The client moves its own avatar before the server hears about it. |
| Body edge (2 rays) | the player's eye | the target's eye moved 0.35 m to each side | A shot is aimed at a body, not a point. |

The extra rays also absorb the occluder's own error: rays that graze within 0.1 m of a wall edge, about 1% of truly clear pairs. None of them sees past a corner by more than a body width or one tick of movement. Eye heights come from the being's body set (`resources.body_sets.eye_height`, [being-eye-heights.md](../reverse-engineering/findings/being-eye-heights.md)).

**The refusal.** The player gets `onErrorCode` with `SystemID 0`, `InstanceID` = the ability id, and `ErrorCodeID 39` (`CONDITION_FEEDBACK_LOS`). The client's text for it is "You do not have Line of Sight to your target"; it is the only line-of-sight code with authored text, since `NoLOS` (40) has only its moniker. The refused shot consumes no cooldown or ammo and draws no weapon. It logs one `abilities` DEBUG row, `event=los_refused`, with the source, both eye heights, the ray endpoints and the hit point. It also counts `abilities_los_refused_total{world}`.

**Auto-cycle.** When the loop's target goes behind a wall, the next loop shot is refused with error 39, once. A button press whose immediate shot is refused counts as that one notice. The loop then stays armed and silent until the line clears (`AbilityManager::auto_cycle_los_notified`). It works like the out-of-range skip, so a player who steps out of cover resumes firing without pressing anything.

**A target in another space (#906).** Before any ray, the target must be in the player's own space; an instance is its own space. The server looks entities up across every space, so without this a target id from another instance at nearby coordinates passed the range check and took the shot. The cast is refused with `onErrorCode(0, ability_id, 0)` (`CONDITION_FEEDBACK_InvalidEntity`, the code the pet bar sends for the same refusal) at no cost, and logs one `abilities` DEBUG row, `event=cast_refused reason=target_other_space`, with the caster's `account_id` and `player_id` and both space ids. It applies whatever the ability's target type and whether or not the world has an occluder. A warmup cast whose target changes space is interrupted at fire, as before, and an auto-cycle loop whose target is in another space stops like one whose target is gone.

## Damage Pipeline

The damage calculation in `DamageCalc.calculateDamage()` follows this pipeline:

```
baseDamage
  * qrRand (randomized from beta distribution)
  * QR_DAMAGE_MULTIPLIER
  * (1 + damage% stat)
  * (1 - statResistance)
  * (1 + qr)
  - armorFactor * max(0, mitigation - penetration) / 100
  - absorption (physical/energy/hazmat/psionic/untyped)
  = final damage
```

### Damage sources

`baseDamage` comes from the effect, in one of two ways ([`damage_apply/`](../../crates/cell-combat/src/cell/abilities/damage_apply/)):

- **A damage script** (`RangedPhysicalDamage`, `MeleePhysicalDamage`, `RangedEnergyDamage`, `MeleeDamage`) is its effect's only damage (AB-06, D-AB07). It reads `FocusDamage` and `HealthDamage` itself, raw: no QR roll, resist or armour.
- **Otherwise the NVP path** runs the pipeline above on the effect's `HealthDamage` and `FocusDamage` NVPs. Since AB-03 (B-21) each `TCM_Single` effect resolves on its own, so a direct hit and its DoT both land, with one HEALTH entry each in `onEffectResults` ([`nvp_damage.rs`](../../crates/cell-combat/src/cell/abilities/damage_apply/nvp_damage.rs)). Before, only the last positive value of any effect counted.
- **Cone and radius effects** are their fan-outs' damage (the cone fan-out and the ground cast). On a hit they still collapse to one value, the last positive one per pool, which lands only when no direct (non-pulsing) `TCM_Single` damage effect does. So a pure cone ability hurts its primary, and "Target -100F" plus "Medium Cone -100F" deals the primary 100, not 200.
- **`EF_DontUseQR` (16)** is read per effect: a flagged effect resolves at the unrolled QR (`qrRand` 0.5, `qr` 0), so it deals its base whatever the hit rolled, a miss included. Every other effect takes the hit's roll, and a missed rolled effect deals nothing.
- **DoT ticks** re-read the same NVPs at a neutral QR ([`pulsing/tick.rs`](../../crates/cell-combat/src/cell/effects/pulsing/tick.rs)), so a DoT's row is its per-tick amount.
- **Absorb shields** stand in front of Focus (AB-10): a shield of the hit's damage type takes Focus and Health damage first, point for point, on every path above, damage scripts and DoT ticks included. The hit then charges what the `absorb*` stats lost to the shields on the target's timed effect ledger and takes an empty one off ([`combat/damage/absorb.rs`](../../crates/cell-combat/src/cell/combat/damage/absorb.rs)).

The numbers are seed rows. The ability-mechanics generator ([`tools/ability_mechanics/`](../../tools/ability_mechanics/README.md)) writes the `damage` family from each effect's designer text ("-200F / -20H", "F-200 H-20", "-150F -30H (8 Ticks)"), labelled RECONSTRUCTION. Conditional variants (vs mechanical targets, vs low Focus, flank and rear, stance bonuses) and sequenced follow-ups get no row, because nothing evaluates their condition and every hit would apply them; [its report](../../tools/ability_mechanics/reports/damage.txt) lists them.

### QR Result Codes (EResultCode)

| Code | Constant | Threshold |
|------|----------|-----------|
| Miss | `RC_Miss` | qrRand < QR_MISS |
| Glancing | `RC_Glancing` | qrRand < QR_GLANCING |
| Hit | `RC_Hit` | qrRand < QR_CRITICAL_HIT |
| Critical | `RC_Critical` | qrRand < QR_DOUBLE_CRITICAL_HIT |
| Double Critical | `RC_DoubleCritical` | qrRand >= QR_DOUBLE_CRITICAL_HIT |

### The qrRand distribution (NA32)

`qrRand` is drawn from `Beta(1.4 + 2qr, 1.4)` for `qr >= 0` and `Beta(1.4, 1.4 - 2qr)` for `qr < 0` ([`combat/damage/qr.rs`](../../crates/cell-combat/src/cell/combat/damage/qr.rs) `calculate_result`). The mean rises with QR: a stronger attacker crits more and misses less.

> [!NOTE]
> These are the python reference's branches **swapped**. `AbilityManager.py:181-184` wrote `betavariate(α, α + qr * mult)` for `qr >= 0`, which pulled the mean *down* as QR rose. At QR +1.5 about 45% of rolls fell in the Miss/Glancing bands, and the `(1 + qr)` damage term only just cancelled the lower `qrRand`, so expected damage was nearly flat in QR. Every QR stat (accuracy, defense, cover) was inert on damage and inverted on the result code. The client's own units say the opposite: `accuracy` "modifies outgoing ranged and melee QR by +0.01 per point" and `defense` "modifies incoming ranged and melee QR by -0.01 per point" (`alias.xml:204-205`, [combat-formulas-client-evidence.md](../reverse-engineering/findings/combat-formulas-client-evidence.md)). At QR 0 nothing changes: the distribution is the symmetric `Beta(1.4, 1.4)` either way.

### Cover as damage reduction (NA32)

A defender in cover against its attacker takes a percentage off each hit, rated by the cover node it stands at ([`combat/damage/cover_damage.rs`](../../crates/cell-combat/src/cell/combat/damage/cover_damage.rs), applied by [`abilities/damage_apply/cover_roll.rs`](../../crates/cell-combat/src/cell/abilities/damage_apply/cover_roll.rs)). The owner's rule (D-NA15a, 2026-09-25): "Cover rating should depend on material. Cement walls are better cover than lunch tables. Not all cover is created equally. It should probably range from 10-60% damage reduction. We don't want npcs in cover to be complete bullet sponges."

```text
in cover:  final_pct = clamp(base(quality, height) + stance - penetration, 10, 60)
flanked or not at a node:  final_pct = 0
damage = ... * (1 + qr) * (1 - final_pct / 100) - armorFactor - absorption
```

The reduction applies after the `(1 + qr)` term and before armour and shields (`calculate_damage_scaled`). Cover does not touch the QR roll, so the result code is the one the stats give.

**The rating (`COVER_RATING`, one const).** The material signal is what the level designers authored on each node, `CoverQuality` and `CoverHeight` (NA21's extraction). The seed carries no prop mesh name, so there is no mesh-based refinement.

| Quality | Base | | Height | Adjust |
|---|--:|---|---|--:|
| None | 10 | | Low | -5 |
| Good | 20 | | Mid | 0 |
| Better | 25 | | High | +5 |
| Best | 45 | | Los | +10 |

The world-12 and world-8 seeds (4,024 nodes):

| Height / quality | World 12 | World 8 | Base % |
|---|--:|--:|--:|
| Mid / Better | 130 | 2,238 | 25 |
| High / Best | 97 | 1,243 | 50 |
| Low / Good | 7 | 203 | 15 |
| Mid / Best | | 43 | 45 |
| Low / Best | | 16 | 40 |
| High / Better | 2 | 16 | 30 |
| Mid / None | | 10 | 10 |
| Low / Better | | 8 | 20 |
| Low / None | | 6 | 10 (floor) |
| High / None | | 2 | 15 |
| Mid / Good, High / Good | | 3 | 20 / 25 |

The 16 guard spawns authored at a node hold 13 `Mid`/`Better` slots and 3 `High`/`Best`. So a typical guard slot is 25%, 35% with Cover Stance; tall best-quality cover is 50%, 60% (the cap) with the stance; waist-high `Low`/`Good` is 15%.

**Modifiers inside the band.** The cover stats keep the client's point scale and convert at the one point-to-percent rate the shipped data states, 10 points = 1 percentage point (effect 2004 "+50 (5%) Mental Resist", effect 2005 "Subtlety -100 (10% increase to threat)"):

| Term | Scale | Evidence |
|---|---|---|
| `coverDefense` (defender) | +0.1 points per point: Cover Stance's +100 is +10 | `alias.xml:235`; Cover Stance is effect 4565's +100, not the ability text's +200 (D-NA15) |
| `coverQRModifier` (defender) | +10 points per point | `alias.xml:216`, 1 QR per point; 1 QR = 100 points (ability 1729 "-1 QR" is effect 4299 "-100 DEF") |
| `coverAccuracy` (attacker) | -0.1 points per point | `alias.xml:234`; "Cover Penetration" is `coverAccuracy` (ability 1450 -> effect 1741). Penetration only takes cover away: the floor stays at 10 |
| `coverQRModifier` (attacker behind cover) | +1 QR per point, a QR term | `alias.xml:216`, the attack half of "both attack and defend QR" |

**In cover** means the geometry agrees: the defender stands within 1.5 u of a cover node (its held slot for an NPC, the nearest node on its floor for a player) and the attacker is not more than 20 degrees past the node's side-on line, the same `is_flanked` test that makes an NPC give its slot up. A flanked defender gets 0%, whatever its stat says. Players get the same reduction from the nearest node's rating; they get no Cover Stance.

**Never a bullet sponge.** The cap is 60%, so a covered guard takes at least 40% of every hit, and the test `a_covered_guard_always_takes_at_least_forty_percent` pins it for every rating and the heaviest stat stack. The damage-effect scripts (`RangedPhysicalDamage` and friends) do not go through this path, so their part of a hit is unreduced.

**Tuning.** Change `COVER_RATING` (or the band and scale constants beside it) in `cover_damage.rs`; the unit tests there pin the lunch-table, wall and typical-slot bands.

**Telemetry.** `abilities.qr event=cover_resolved` (DEBUG), written only when one side stands at a cover node: `defender_cover` / `attacker_cover` (`in_cover` \| `flanked` \| `exposed`), `flanked`, `cover_quality`, `cover_height`, `base_pct`, `stance_pct`, `penetration_pct`, `final_pct`, `attacker_cover_qr`.

## Kill credit (quest objective progression)

The cell-side ability path has **two** entry-point shapes, and the
distinction is load-bearing for mission progression.

| Caller shape | Entry point | When to use |
|---|---|---|
| Player-driven, single target | `handle_use_ability_with_kill_credit` | Every player-initiated single-target attack |
| NPC AI, tests, AoE caller layer | `handle_use_ability` (bare) | NPC attacks; ability-mechanic tests; AoE primary cast (the AoE caller fires `fire_entity_death` per-death itself) |

Both entry points share `handle_use_ability`'s single-target validation,
which gates on target validity: the target must be alive and in range, and
— **for player attackers** — a hostile NPC (`entity.is_player &&
(target.is_player || target.faction != HOSTILE_FACTION)` → rejected with a
`warn!`). This mirrors the AoE/cone faction filters and is the
server-authority guard against forged `useAbility` packets that would
otherwise grief vendors, quest NPCs, party members, or other players
(#444 / CAT-C-03). The check is scoped to player attackers because NPC AI
fight calls the same entry point to attack a *player*, which is
legitimate. Single-target abilities resolve as damage, with two
exceptions that reverse the gate. A weapon shot with beneficial ammo loaded
(a support dart, `ammo_modifiers.beneficial`, AM-11d) lands on an ally
player or the shooter, runs only the ammo's heal or cleanse with no damage,
threat or combat state, and is refused with a feedback line at a hostile
target. A player's beneficial ability (a heal or buff, AB-01) is resolved
before the gate: a Self ability lands on the caster whatever the client
sent, and a Target one on the caster or an ally it names, or else falls back
to the caster (D-AB02's proposed default). It never reaches a hostile and
never enters the damage pipeline. The gate, both reversals and the resolver
live in
[`use_ability/beneficial.rs`](../../crates/cell-combat/src/cell/abilities/use_ability/beneficial.rs).
See [abilities-and-effects-system.md
§ 31](../architecture/abilities-and-effects-decisions-23-33.md#31-special-ammo-modifies-the-shot-directly-from-resourcesammo_modifiers-ammo-campaign-am-04-d-am07)
and [§ 34](../architecture/abilities-and-effects-decisions-23-33.md#34-a-beneficial-cast-lands-on-the-caster-or-an-ally-never-on-a-hostile-ability-mechanics-ab-01),
and [ability-system.md, beneficial casts](ability-system.md#beneficial-casts-ab-01).

`handle_use_ability_with_kill_credit` wraps `handle_use_ability` with
an alive→dead transition detector that fires the content-engine
`EntityDeath` event. KillCount-style mission chains (e.g., "kill 5
Hallway_Guards") subscribe to that event via
`Trigger::OnEntityDeath { entity_tag }` and progress on each tagged
kill. Skipping the wrapper makes the kill happen on the wire AND in
the cell entity state, but the chain never fires — the player sees
the NPC die, the corpse is lootable, XP is granted, but the
"3 of 5" counter never moves.

### Why two entry points

NPC AI also calls `handle_use_ability`. NPC kills shouldn't fire
`EntityDeath` — the killer has no `player_id`, no mission to credit.
Baking the credit hook into `handle_use_ability` itself would either
require an `Option<player_id>` branch inside the helper (verbose and
easy to miss at call sites) or a separate `engine: Option<&ChainEngine>`
parameter on every caller. Keeping the bare function callable from
NPC AI + tests, and wrapping it explicitly at player entry points,
keeps both invariants visible at the call site.

### NPC-vs-NPC kills pay nobody (#1009)

Since NPCs fight each other ([npc-ai.md, NPC-vs-NPC combat](npc-ai.md#npc-vs-npc-combat-1009)), a plain NPC can land the killing blow on another NPC. Such a kill resolves through the same `resolve_death` (corpse, threat drain, respawn arming). When no player owns the mob it pays nothing: no `EntityDeath` (the NPC fight tick uses the bare entry point and only an owned target gets quest credit there, through `owned_plain_npc_kill`; every other credit path resolves the killer through `credited_player`, `None` for a plain NPC), no XP (`grant_kill_xp` finds no player), and, new in #1009, no loot roll (`abilities::death::npc_only_kill`, logged as `loot.drop event=skipped reason=npc_only_kill`). Credit follows encounter ownership ([encounter-ownership.md](encounter-ownership.md)): when no player owns the mob, credit is the killing blow's and a player who wounded it first gets nothing; when a player's damaging hit owned it first, that owner and the owner's squad in range are credited even when an NPC lands the blow, and a kill under an NPC-only hold pays nobody (OWNER DECISION D-NM63; TEST ONLY / NOT TESTED LIVE). A pet is not a plain NPC; its kills pay its owner. The single-target validation above needed no change for NPC attackers, and an NPC's area ability now hits the NPCs it would target rather than every faction-10 NPC ([abilities ADR decision 32](../architecture/abilities-and-effects-decisions-23-33.md#32-npc-vs-npc-an-npcs-area-ability-hits-the-npcs-it-would-target-and-an-npc-only-kill-pays-nobody-1009)).

### Every player-driven attack path routes through the wrapper

Cell-method dispatch sites (`USE_ABILITY`, `INTERACT`, `SET_AUTO_CYCLE`'s
immediate fire) and tick-driven re-fire paths (`auto_cycle_tick`,
`pending_attack_tick`) all route through
`handle_use_ability_with_kill_credit`. The cell-method `USE_ABILITY_ON_GROUND`
(AoE) is the one player path that calls `handle_use_ability_on_ground`
+ fires `fire_entity_death` per-death at the caller layer, because
the AoE flow returns a `Vec<entity_id>` of every NPC that died during
the cast (primary + secondaries).

## Engagement music

**Not lab-tested; default off.** The client plays combat music from its shipped Kismet `EngageMusicSystem_Default`, which listens for `onSequence` events of event set 1025 and escalates Grey, Blue, Yellow, Red with enemy count and level spread. Detail: [engage-music RE](../analysis/npc-combat-master/re/engage-music.md).

With `CIMMERIA_ENGAGE_MUSIC=1` (read once at cell start) the cell reconciles each player's `threatened_mobs` every 100 ms and sends, to that player only:

- 5005 combat state: Enter on the first engaged enemy, Leave 10 s (`OOC_HOLSTER_DELAY`) after the last one goes. Re-engaging inside the grace sends no new Enter, so the music does not restart between pulls.
- 5012 enemy aggro, one per enemy entering the set.
- 5013 leash for an enemy that leashed, was released or despawned; 5014 death for an enemy that died. Every 5012 is paired with exactly one 5013 or 5014, because the client never resets its counters.
- Player death: 5013 for every engaged enemy, then 5005 Leave at once.

RECONSTRUCTED, not proven: the source/target orientation (`engage_sequence_endpoints`), the player-death rule and the Enter/Leave selector. Not done: ally edges (5017/5018), health and focus (5006/5015/5016), level-up and mission sounds (5007-5011), and defining the `EMS_*` variables in stock zones (path B, a client patch). An NPC despawned before the tick sees its corpse is announced as leash, not death. NM-H03c (lab probe) decides whether the default flips on.

## Data References

- **Abilities**: 1,886 in `db/resources/Abilities/Seed/abilities.sql`
- **Effects**: 3,216 in `db/resources/Effects/Seed/effects.sql`
- **Damage types** (`EDamageType`): Untyped, Energy, Hazmat, Physical, Psionic
- **Stat enumerations**: See [stat-system.md](stat-system.md)

## RE Priorities

1. **Threat system** - Decompile mob AI to understand threat table management, `invokeThreatFromAbility` handling
2. **Channeled abilities** - Find `channeledAbilityData` usage in client for warmup/channel patterns
3. **AoE targeting** - Decompile `TargetCollectionMethod` handlers beyond `TCM_Single`
4. **Diminishing returns** - Understand `diminishingReturns` dict format and application rules
5. **Cover system** - Decompile cover set interaction with QR modifiers

## Related Docs

- [ability-system.md](ability-system.md) - Ability activation, targeting, warmup/cooldown
- [effect-system.md](effect-system.md) - Effect application, pulsing, stat modification
- [stat-system.md](stat-system.md) - Stat types, 6-tier dictionary, regen
