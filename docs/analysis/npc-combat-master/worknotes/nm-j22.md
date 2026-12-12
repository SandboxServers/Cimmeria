# NM-J22 worknote: cover follows the NPC's tactical band (D-NM99)

TEST ONLY / NOT TESTED LIVE. No live client was used; the checks are automated (cargo nextest in the Castle fixture).

## What changed

- `crates/cell-combat/src/cell/service/npc_ai/tactical_profile.rs` (new): `EngageMode`, `TacticalIntent`, `TacticalProfile`, `CoverBand`, `tactical_profile` and `cover_band` (Addendum 8 § 7A, D-NM99).
- `tactical_profile_tests.rs` (new): mode table, None/Ranged vs `npc_is_ranged_only`, Melee vs `npc_is_melee_only`, hybrid band at 2 m and 8 m, pet passthrough.
- `detector_tests/cover_band.rs` (new, `mod cover_band;` added): two Castle detector tests.
- `fight.rs`: builds the profile and band before `route_via_cover`; `CoverStep` takes `band.in_range`, `band.attack_range`, `band.skip_cover`, `band.keeps_band`. The walking gate still reads `ranged_only` and `in_range`.
- `npc_ai/mod.rs`: `mod tactical_profile;` and `#[cfg(test)] mod tactical_profile_tests;`.

## Behaviour change for the seeded Jaffa (hybrid: 584 ranged, 710 melee)

- Beyond melee reach the NPC takes cover in its ranged band (`engage_range`, 30 m default), so the pick can be the node nearer 15 m or further out than the short-walk pick.
- Inside melee reach it engages in melee, asks for no new cover slot. A slot it already holds is not released here: NM-J27 does that.

## Checks (lane, cimmeria-cell-combat)

- `tactical_profile` + `cover_band`: 10 passed.
- `cover` + `fight`: 66 passed.
- Full crate nextest: 1177 passed.
- `cimmeria-cell-cover` nextest: 75 passed.
- Revert proof (band removed from `fight.rs`): both `cover_band` tests fail. Melee-reach test: one `decision_outcome=no_cover`, `reason=in_range_no_better_slot`. Too-close test: `move_to_cover` with `chunk_id=800001`, `engage_band=false`, not 800002.
- Restored: `cover_band` 2 passed.

## Open question (ranged-only NPC with max_range 0)

`ranged_engage` starts at 0.0 and takes the max over ranged abilities. `effective_max_range` returns `npc_attack_range` (30 m, `NPC_ATTACK_RANGE`) for a ranged def with `max_range` 0, so a ranged-only NPC engages at 30 m. Matches the spec. The 0.0 start never leaks: `Ranged` mode needs at least one ranged ability.

## Next step

None for NM-J22. NM-J23 stacks on this branch.
