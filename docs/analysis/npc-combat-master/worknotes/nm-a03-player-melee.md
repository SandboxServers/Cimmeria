# NM-A03: player melee repro and ranged guard

Status label: Test only, NOT TESTED LIVE. Investigation of the server path for
the player's own melee (regression row 2 FAIL, handoff section 5, NF-04). No
runtime change. Tests: `crates/cell-combat/src/cell/abilities/use_ability/tests/player_melee_investigation.rs`.

## 1. The player melee ability

- Ability **594 `Strike`** (`db/resources/Abilities/Seed/abilities.sql`):
  cooldown 1 s, flags 277 (includes `AF_USE_WEAPON_RANGE` = 4), not ranged,
  `max_range` 0, `item_monikers` empty (no weapon requirement), target type 2
  (`TCM_Single`), effect 656 `MeleePhysicalDamage`.
  Evidence: ORIGINAL SEED DATA (`db`), status Original asset verified.
- 594 is in the archetype starter set `592, 594, 597, 1218, 1646`
  (`crates/base/src/base/character_create/starter_kit.rs:283`). Unarmed and
  melee-weapon presses fire 594 (`crates/cell-methods/src/cell/cell_methods/player/interaction/hostile_attack.rs`).
  Status: Current Cimmeria runtime observed (code).
- Ability 592 Pistol Shot is the ranged player attack (ranged guard).
- The handoff does not name the melee weapon the tester held: UNRESOLVED. The
  test weapon (item 4100, 2 m melee reach) is a fixture placeholder, not a
  seeded item.

## 2. Gate path for a player press (`handle_use_ability`, `use_ability/handle.rs`)

Order of the gates that can refuse a press:

1. Target validation and range: `handle.rs` around line 311 calls
   `cast_range::check_cast_range` with `caster_range_bounds(...)`.
   `cast_range.rs:36` is the pure check. Bounds come from
   `crates/entity/src/abilities/range.rs` `ability_range_bounds`:
   `AF_USE_WEAPON_RANGE` takes the equipped weapon's melee pair
   (`WeaponRanges::for_kind(false)`), else the ability's own range (30 m
   default when `max_range` is 0).
2. Cooldown: `handle.rs:257` (`is_on_cooldown`), silent refusal.
3. Weapon requirement: `weapon_requirement.rs` (`wrong_weapon`). Not reached
   by 594: no `item_monikers`.
4. Refusal feedback for range: `refuse_out_of_range` (`cast_range.rs:61`),
   called from `handle.rs` around line 391.

## 3. Measured outcomes (fixture, `TEST ONLY / NOT TESTED LIVE`)

| Case | Weapon | Distance | Accepted | onErrorCode sent | Gate |
|---|---|---|---|---|---|
| `investigation_player_melee_with_weapon_at_1_5m` | 2 m melee | 1.5 m | yes | none | pass |
| `investigation_player_melee_with_weapon_at_2_5m` | 2 m melee | 2.5 m | no | 42 `OutsideWeaponRange` | `check_cast_range` (`cast_range.rs:36`), TooFar |
| `investigation_player_melee_unarmed_at_1_5m` | none | 1.5 m | yes | none | pass (30 m default) |
| `investigation_player_melee_unarmed_at_2_5m` | none | 2.5 m | yes | none | pass (30 m default) |

Evidence: CURRENT CIMMERIA IMPLEMENTATION (unit tests on the server path).

Finding: with a melee weapon equipped, the server rejects a strike at 2.5 m
with feedback 42 at the range gate. Unarmed, the server accepts at 2.5 m
(30 m default). So the server rejects a melee strike only when the equipped
weapon's melee reach (2 m in the fixture, 2 to 3 m in the seeded melee
weapons) is exceeded. The real melee weapon's reach is UNRESOLVED.

What this does not prove: the tester's "failure" could be the client's own
range check or the animation path. The client-side part is not tested here,
and the outbound messages for an accepted strike (Source `onSequence`, hit
sequence, damage) were not captured in this packet: UNRESOLVED.

## 4. Ranged guard

`player_ranged_attack_lands_at_ten_metres` (Pistol Shot fixture, unarmed,
10 m): accepted, no refusal, at least one `onEffectResults`. Revert proof: a
temporary `check_cast_range` that refuses every distance makes the guard
fail (`player_ranged_attack_lands_at_ten_metres` panics "a 10 m ranged cast
must be accepted"). `cast_range.rs` was restored; `git diff` is empty.

## 5. Proposed NM-A11 fix shape (no code)

Keep the range gate as the single place that refuses; do not widen it for
melee. Resolve the melee weapon's reach from the equipped item (as
`caster_range_bounds` already does) and add the melee body radius (per D-NM3)
to the reach so a target in contact is accepted, before any change to the
client-facing feedback. Verify with the 2.5 m melee investigation case
flipping from refused to accepted, and the 10 m ranged guard staying green.
