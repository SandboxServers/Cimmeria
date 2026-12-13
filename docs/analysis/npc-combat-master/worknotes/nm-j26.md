# NM-J26 worknote: send the NPC melee reach (D-NM101)

TEST ONLY / NOT TESTED LIVE. No live client was used; the checks are automated (cargo nextest in cimmeria-wire, cimmeria-cell-world and cimmeria-cell-combat).

## What changed

- `crates/wire/src/cell/messages/data.rs`: `NpcAoIData` gains `melee_range_m: Option<i32>`.
- `crates/wire/src/mercury/aoi/create.rs`: the AoI create cascade sends `onMeleeRangeUpdate(INT32 range)` (method 22) after `onLevelUpdate` and before `onTargetUpdate(0)`, only when the value is non-zero.
- `crates/wire/src/mercury/aoi/create_tests.rs`: the enter burst sends the whole-metre reach; an absent or zero reach sends nothing.
- `crates/wire/src/mercury/mod.rs`: the method 22 constant (`ON_MELEE_RANGE_UPDATE`).
- `crates/cell-world/src/cell/space_manager/npc_melee_range.rs` (new): `npc_melee_range_m`, the template's `npc_melee_reach` row floored at 1.0 m, else 3.0 m, rounded to whole metres.
- `crates/cell-world/src/cell/space_manager/aoi.rs` and `mod.rs`: the enter event sets `melee_range_m` on NPC AoI data.
- `tests/aoi_npc_melee_range.rs` (new): the production enter event carries 7, 1 and 3 for the 7.2 m, 0.4 m and no-row templates.
- `melee_reach_tests.rs` (cell-combat): asserts that `npc_melee_range_m` equals the server's `melee_reach_m` rounded, so a one-crate change to `NPC_MELEE_RANGE` or `COMBINED_RADII` fails.

## Unresolved

- Rounding rule. `round()` is nearest, so 6.6 m is sent as 7. Between 6.6 m and 7 m the client holds melee posture while the server's `target_dist <= melee_reach_m` check is false and the NPC fires ranged. The opposite floor would invert it. UNRESOLVED until a template with a fraction of 0.5 or more exists, or until a J3 lab row settles it.
- Target body radius. The server adds neither side's body radius to the centre-to-centre distance; the client's test is the same basis (`jaffa-weapon-mode.md` Q1). Checked, no change needed.
- Pets. `from_entity` does not filter pets, so a pet's template reach (default 3 m) is sent. The server never uses melee reach for pets; the client's GamePet default is 2 m. Pet posture is untested; raise with the J3 lab row.
- No change-triggered resend. Reach is constant per template, so the enter burst is enough. A runtime path that changes it must call the same send.

## Checks (lane)

- `cimmeria-wire`: nextest green (the enter-burst test fails without the send).
- `cimmeria-cell-world`: `aoi_npc_melee_range` passes; it fails with the `melee_range_m` line removed.
- `cimmeria-cell-combat`: `melee_reach` passes; it fails when `NPC_MELEE_RANGE` in cell-world is set to 4.0.

## Next step

J3 lab row: confirm the client's melee posture against the sent reach, including the rounding and pet cases above.
