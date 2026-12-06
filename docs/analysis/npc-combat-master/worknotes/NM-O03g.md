# NM-O03g worknote (loot rights follow encounter ownership)

**Status:** done in three coder sessions (part 1 WIP, part 2 gates, part 3 catalog and squash). Labels: RECONSTRUCTED, OWNER DECISION D-NM63, NOT TESTED LIVE.

## What is built

- A corpse that carries `EncounterOwnership` opens for the owner and, when the owner is in a squad, the squad members in range; the squad's loot mode decides who may take which item. A press by any other player is refused through `loot_refused`, which logs the refusal and queues the looter a feedback line. The gate runs in `loot/rights_gate.rs` for `lootItem` and in `dispatch/interact.rs` for the corpse open.
- Loot rights are stamped on the corpse at death (`loot_drop.rs` calls `stamp_loot_rights` through the `super::death::owner_credit` import). `cell-world` owns the rights model (`ownership/loot_rights.rs`, `mod.rs`) and the loot list helpers (`space_manager/loot_lists.rs`).
- Cash shares follow the same path as `handle_loot_item`.
- An empty corpse reports `loot_empty` as before; the rights gate does not change that row.

## Files (vs base 5507e778e)

- crates/cell-combat/src/cell/abilities/loot_drop.rs
- crates/cell-interactions/src/cell/interactions/dispatch/interact.rs
- crates/cell-interactions/src/cell/interactions/loot/mod.rs
- crates/cell-interactions/src/cell/interactions/loot/rights_gate.rs
- crates/cell-interactions/src/cell/interactions/loot/rights_tests.rs
- crates/cell-world/src/cell/ownership/loot_rights.rs
- crates/cell-world/src/cell/ownership/loot_rights_tests.rs
- crates/cell-world/src/cell/ownership/mod.rs
- crates/cell-world/src/cell/space_manager/loot_lists.rs
- docs/architecture/observability-target-catalog.md (`loot_refused` and `loot_refused_feedback_failed` row, NM-O03g paragraph after the NM-O03e kill paragraph)

## Checks

- cell live-db: 989 passed, 1 skipped.
- 3-crate nextest: 2165 passed.
- clippy: ok.
- sentinel_lint: 3.
- target_scan: 8.
- `logging::` (cimmeria-server): 113 passed, 20 skipped; lane status=ok exit=0.

## Revert proofs (done, restored)

- Refusal gate removed: the rights tests fail (a non-owner gets the corpse). Restored.
- `loot_empty` change reverted: the loot-empty test fails. Restored.

## Deviations

- `loot_refused` feedback is sent on every refused press, as the reading of "a refused press always says why". This is an interpretation, not a spec line.
- The corpse-open gate lives in `dispatch/interact.rs`, not only in the loot path, so a non-owner cannot open the corpse window at all.
- Owned loot credit goes through `super::death::owner_credit` (the NM-O03e helper) instead of a new function.

## Next step

None for this packet. Live verification is still open (NOT TESTED LIVE).

Last check status line: `[lane] status=ok exit=0` (logging::).
