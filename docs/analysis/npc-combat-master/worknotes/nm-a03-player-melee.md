# NM-A03: player melee repro and ranged guard

Status label: TEST ONLY / NOT TESTED LIVE. Investigation of the server path for
the player's own melee (regression row 2 FAIL, handoff section 5, NF-04). No
runtime change. Tests: `crates/cell-combat/src/cell/abilities/use_ability/tests/player_melee_investigation.rs`.

## 1. The player melee ability

- Ability **594 `Strike`** (`db/resources/Abilities/Seed/abilities.sql`):
  cooldown 1 s, flags 277 (includes `AF_USE_WEAPON_RANGE` = 4), not ranged,
  `max_range` 0, `item_monikers` empty (no weapon requirement), target type 2
  (`TCM_Single`), effect 656 `MeleePhysicalDamage`.
  Evidence: CURRENT CIMMERIA IMPLEMENTATION, status Current Cimmeria runtime observed.
- 594 is in the archetype starter set `592, 594, 597, 1218, 1646`. That list is
  a test fixture (`legacy`) in `crates/base/src/base/character_create/profile_live_db_tests.rs:43`;
  `starter_kit.rs:283` is only a doc comment naming 592 and 594.
  Evidence: CURRENT CIMMERIA IMPLEMENTATION, status Current Cimmeria runtime observed.
- Right-click (`crates/cell-methods/src/cell/cell_methods/player/interaction/hostile_attack.rs`):
  unarmed right-click fires 594 (`hostile_attack.rs:18-19`). With a weapon
  equipped, the right-click fires that weapon's RANGED binding or nothing
  (`hostile_attack.rs:40-52`, `NoRangedAttack`). How a melee weapon press
  reaches 594 (a hotbar useAbility sent by the client) is UNRESOLVED. The
  weapon-equipped cases drive `handle_use_ability` directly.
  Evidence: CURRENT CIMMERIA IMPLEMENTATION, status Current Cimmeria runtime observed (code).
- Ability 592 Pistol Shot is the ranged player attack (ranged guards).
- The handoff does not name the melee weapon the tester held: UNRESOLVED. The
  test weapon (item 4100, 2 m melee reach) is a fixture placeholder, not a
  seeded item. The ranged-weapon guard uses a fixture item 4101 (30 m ranged
  reach), also a placeholder.

## 2. Gate path for a player press (`handle_use_ability`, `use_ability/handle.rs`)

Order of the gates that can refuse a press:

1. Weapon requirement: `wrong_weapon` (`handle.rs:252`, `weapon_requirement.rs`).
   Not reached by 594: no `item_monikers`.
2. Cooldown: `handle.rs:257` (`is_on_cooldown`), silent refusal.
3. Range: `handle.rs:311` calls `cast_range::check_cast_range`
   (`cast_range.rs:36`, the pure check) with `caster_range_bounds(...)`.
   Bounds come from `crates/entity/src/abilities/range.rs` `ability_range_bounds`:
   `AF_USE_WEAPON_RANGE` takes the equipped weapon's melee pair
   (`WeaponRanges::for_kind(false)`), else the ability's own range (30 m
   default when `max_range` is 0).
4. Refusal feedback: `refuse_wrong_weapon` (`handle.rs:367`) for gate 1 and
   `refuse_out_of_range` (`cast_range.rs:61`, called from `handle.rs:391`) for gate 3.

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
weapons) is exceeded. The real melee weapon's reach is UNRESOLVED. The code-42
case is reached by a direct useAbility 594 with a melee weapon equipped, not
by right-click (see section 1).

### Outbound messages (player 1, accepted cases)

The method calls the server sends to the player for an accepted strike, in
order, as observed by the investigation tests (`method_idx` values in
`crate::mercury`, names from `wire/src/cell/client_methods/being.rs`):

| Index | Method | With weapon at 1.5 m | Unarmed at 1.5 m | Unarmed at 2.5 m |
|---|---|---|---|---|
| 12 | `ON_TIMER_UPDATE` | yes | yes | yes |
| 14 | `ON_EFFECT_RESULTS` | yes | yes | yes |
| 19 | `ON_STATE_FIELD_UPDATE` | yes | yes | yes |

Evidence: CURRENT CIMMERIA IMPLEMENTATION, status Current Cimmeria runtime observed (unit tests).

- Source `onSequence` is NOT sent to the player for an accepted strike. This is
  the finding for the presentation side: the client gets no sequence method.
- The hit sequence is not a separate method in this list. The damage value is
  not decoded from the index 19 payload: UNRESOLVED.
- The client-side part (animation, the client's own range check) is not tested here.

What this does not prove: the tester's "failure" could be the client's own
range check or the animation path. The client-side part is not tested here.

## 4. Ranged guards

Evidence: CURRENT CIMMERIA IMPLEMENTATION, status Current Cimmeria runtime observed.

- `player_ranged_attack_lands_at_ten_metres` (Pistol Shot fixture, unarmed,
  10 m): accepted, no refusal, at least one `onEffectResults`. Revert proof: a
  temporary `check_cast_range` that refuses every distance makes the guard
  fail (`player_ranged_attack_lands_at_ten_metres` panics "a 10 m ranged cast
  must be accepted"). `cast_range.rs` was restored; `git diff` is empty.
- `player_ranged_weapon_attack_lands_at_ten_metres` (Pistol Shot with a 30 m
  ranged-weapon fixture equipped, 10 m): accepted, no refusal, at least one
  `onEffectResults`. Revert proof: a temporary `for_kind` in `range.rs` that
  ignores the ranged pair (always the melee pair, 2 m) makes the guard fail
  (panics "a 10 m ranged-weapon cast must be accepted"). `range.rs` was
  restored; `git diff` is empty.

## 5. Proposed NM-A11 fix shape (no code)

Evidence: STRONGLY INFERRED, status Strongly inferred.

Keep the range gate as the single place that refuses; do not widen it for
melee. Resolve the melee weapon's reach from the equipped item (as
`caster_range_bounds` already does) and add the melee body radius (per D-NM3)
to the reach so a target in contact is accepted, before any change to the
client-facing feedback. Verify with the 2.5 m melee investigation case
flipping from refused to accepted, and the 10 m ranged guards staying green.
