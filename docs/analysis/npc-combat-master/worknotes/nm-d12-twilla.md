# NM-D12: Twilla Tree upper half after death

Status: TEST ONLY / NOT TESTED LIVE. Results are from the worktree's own test
database (`sgw_nm_d12`), not from the running game.

## What the test pins

`live_db_twilla_upper_half_gets_no_facing_after_death`
(`crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/twilla_after_death.rs`).

- Template 80 (Twilla Tree, spawn 14344, stationary) fights a player who steps
  side to side at 8 m for 4 s of 100 ms loop passes.
- The player kills it through `resolve_death_for_test`. The corpse reports
  `AiState::Dead`.
- For 10 s more (100 passes) the player keeps moving. Every `EntityMoved` row
  for the corpse sent to the player must carry the death position and
  direction, and the corpse's own pose must not change.

Evidence class: CURRENT CIMMERIA IMPLEMENTATION (the test drives the server
loop in-process). Status label: Current Cimmeria runtime observed (in-process
only).

## Result

- Guard run, unmodified code: passed against the live DB (`1 passed`).
- Revert proof: a facing write on the corpse at pass 0 of the post-death loop
  made the test fail (`100 corpse rows to the player, 100 with a new pose`).
  The injection was then removed. The test is therefore a guard, not an
  investigation pin, and no fix is needed for the server facing writes.
- The row writer is `crates/cell-world/src/cell/space_manager/aoi.rs:364-382`
  (one `EntityMoved` per pass for every entity that stays in the witness's
  AoI), relayed by `crates/base-world-entry/src/base/world_entry/cell_dispatch/aoi.rs:288-327`.
  The server sends a row for every in-AoI entity each pass, so the guard sees
  100 rows over the window, and each corpse row carries the unchanged death
  pose. Evidence class CURRENT CIMMERIA IMPLEMENTATION; status Current Cimmeria
  runtime observed. The repeated rows are a Known limitation.
- `facing_tick` (`crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs:78-99`)
  is the only NPC yaw writer and drops a dead NPC's `FacingGoal`
  (lines 87-90). The guard now runs it each pass. Per NM-D12 ruling 1, frozen
  rows are not a facing write.
- Ruling-1 revert proof: injecting a `FacingGoal` on the corpse and removing only
  the `BSF_DEAD` early return did NOT fail the guard, because a corpse also
  carries `BSF_MOVEMENT_LOCK`, which skips the turn. Removing both made the
  guard fail (rows with a new yaw). Both edits were reverted.
- The Tree is asserted `AiState::Fighting` before the kill (40 combat passes,
  two AI ticks, were enough).

## Open items

- Only the server-side writes are covered. The client-side upper-half turn
  (NY-54f: no route to TopPlayback) is still a client matter for NM-K07.
- If the V04-4 lab row shows the upper half turning while only frozen-pose rows
  arrive, cut NM-D12a (skip repeat `EntityMoved` rows for a dead NPC whose pose
  has not changed; BlockedDependency on that lab evidence or NM-K07).
- Twilla attack rows (ids 1616-1617 / 3126-3127) are not written here (D-NM10).

## Next step

None for this packet. The architect may take NM-K07 once NM-D12 is merged.
