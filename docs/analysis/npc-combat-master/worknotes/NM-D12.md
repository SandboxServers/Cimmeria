# NM-D12 ruling (review 1, verdict `decision`)

Ruling: **accept with a follow-up packet.** The frozen corpse rows meet the packet. The spec's step 1 wording was wrong, and this note corrects it. NM-D12 changes no runtime code. A Sonnet implementer applies N1, N2, N3 and the amended N4 below as one new commit on top of `cae70d1f5`, and writes `.claude/reports/npc-combat-master/NM-D12-ruling-1.md`. Then one fresh reviewer runs the ruling check (`NM-D12-ruling-check.md`).

## D1: do frozen rows count as "no update"?

Yes. Reasons, each CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (code read; the guard ran in-process, TEST ONLY / NOT TESTED LIVE):

- `crates/cell-world/src/cell/space_manager/aoi.rs:364-382` pushes one `EntityMoved` per pass for **every** entity that stays in a witness's AoI, alive or dead, moving or still. The base sends each one as an unreliable avatar update (`crates/base-world-entry/src/base/world_entry/cell_dispatch/aoi.rs:288-327`, reached from `cell_dispatch/aoi_dispatch.rs:85-105`). So a corpse gets the same keep-alive row as every idle NPC. The row is not specific to death.
- The packet's goal line says "after death the NPC must get no facing **writes**". A row that carries the unchanged death yaw writes nothing new. The only server writer of NPC yaw is `facing_tick` (`crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs:78-99`), and it drops the `FacingGoal` of a `BSF_DEAD` NPC (lines 87-90). Step 1's "no position or direction update reaches the player" asked for more than the goal needs. That was an architect wording error, not a coder redefinition.
- Dropping the rows for a corpse would change the wire for every dead NPC in the game. Avatar updates are unreliable and self-correcting (the comment at base `aoi.rs:312-314`), so a lost death-time row would never be corrected. That is a cross-cutting AoI change with its own risk, and nothing shows it is needed. The "upper half still turns" finding points at the client: NY-54f found no route to `TopPlayback`, and the upper part does not follow the body's death state. NM-K07 owns that (STRONGLY INFERRED / Strongly inferred, from `docs/reverse-engineering/findings/creature-oneshot-activation.md` and NY-54f).

Amended spec for NM-D12 (the next ledger pass copies this into `work-packets-d2.md`; the implementer does not edit the ledger):

- Step 1: "Kill a Twilla **that is in combat** with a moving player. Run 10 s of loop passes in `message_loop.rs` order, `facing_tick` included. Assert that every position or direction row for the corpse sent to the player carries the death pose, and that the corpse's own pose does not change."
- Step 2: "If a row carries a changed pose, keep the test as an investigation pin..." (the rest unchanged).
- The guard reading stands. The test keeps its name `live_db_twilla_upper_half_gets_no_facing_after_death`. It is not an investigation pin.

## Fix notes

- **N1: accept.** Add `crate::cell::service::npc_ai::facing_tick(mgr);` to `loop_pass` on the line after `npc_movement_tick(mgr);`. Leave `after_movement_tick` out: it only reads. Revert proof: at the start of the post-death loop, temporarily insert a `FacingGoal` on the corpse with a yaw that differs from the death yaw. Also temporarily delete the `BSF_DEAD` early return at `turn_rate.rs:87-90`. The guard must then fail. Restore `turn_rate.rs` with `git checkout -- crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs` and remove the inserted line. This temporary edit outside **Files** is allowed for the proof only. Before you commit, `git diff --cached --name-only` must list only the test file and the worknote. `FacingGoal` is public at `crate::cell::service::npc_ai::FacingGoal` (re-exported at `crates/cell-combat/src/cell/service/npc_ai/mod.rs:139-142`, the same path as `facing_tick`). Insert it with `mgr.get_entity_mut(NPC).unwrap().extensions.insert(FacingGoal(<death yaw + 1.0>))`. Do not widen visibility in runtime code.
- **N2: accept.** In the test file, change "every fifth pass" to "every 20th pass". The coder report is gitignored, so leave it alone.
- **N3: accept, with the right variant.** The enum has no `Fight`; use `AiState::Fighting` (`crates/entity/src/cell_entity/mod.rs:236`). Put the assertion after the combat loop and before the drain. It reads `assert_eq!(mgr.get_entity(NPC).unwrap().ai_state(), AiState::Fighting, "the Tree is in combat before the kill");`. The AI ticks every 20th pass, so 40 passes give two AI ticks. If the Tree is not `Fighting` by then, raise the combat loop in steps of 20 passes, up to 100. Record the count in the worknote. If it is still not `Fighting` at 100, return `blocked` with the observed state; do not loosen the assertion.
- **N4: partly accepted.** Reject the rename, the investigation doc-comment line and the "Fix needed" text: D1 rules the test a guard. Accept the rest:
  - Test module doc (lines 3-4): replace "no position or direction update for the corpse may reach the player" with "every position or direction row for the corpse that reaches the player carries the frozen death pose".
  - Worknote `nm-d12-twilla.md`, Result section: name the row writer and the relay (`crates/cell-world/src/cell/space_manager/aoi.rs:364-382`, `crates/base-world-entry/src/base/world_entry/cell_dispatch/aoi.rs:288-327`). Say that the server sends a row for every in-AoI entity each pass, and that each corpse row carries the unchanged death pose. Say that `facing_tick` (`turn_rate.rs:78-99`) is the yaw writer and drops a dead NPC's goal. Cite this ruling for "frozen rows are not a facing write". Tag the row-writer claim CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed, and the repeated rows Known limitation.
  - Worknote Open items: add "If the V04-4 lab row shows the upper half turning while only frozen-pose rows arrive, cut NM-D12a (below)." Keep "no fix is needed" for the server facing writes.
  - Fix the "every fifth pass" wording in the worknote too, if it is there. Keep the worknote CRLF, using rule 9 of the packet.

## Follow-up packet NM-D12a (conditional, not cut yet)

- Title: skip repeat `EntityMoved` rows for a dead NPC whose pose has not changed.
- Status: BlockedDependency. It waits on lab evidence from V04-4 or the NM-K07 lab step showing that identical corpse rows drive the Twilla upper half. If NM-K07's patch stops the upper half without it, close NM-D12a as not needed.
- Shape, if it is cut: in `aoi.rs`'s moved loop, send at most a few rows (enough to survive loss) after death, then stop while the pose is unchanged. It needs a cell-world unit test plus the NM-D12 guard flipped to "no rows after N". The `aoi-witness-broadcast` advisor reviews it. The ledger adds the row at its next pass.

## Commit for the ruling application

- Subject: `test(npc-ai): Twilla after-death guard runs facing_tick and checks combat (NM-D12 ruling 1)`. Make a new commit; no amend.
- Files: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/twilla_after_death.rs` and `docs/analysis/npc-combat-master/worknotes/nm-d12-twilla.md` only.
- Lane: `-p cimmeria-cell` fmt and clippy, then `pwsh tools/build-lane/live-db-test.ps1 twilla_after_death`. The DB must run; a skip is not a pass.
