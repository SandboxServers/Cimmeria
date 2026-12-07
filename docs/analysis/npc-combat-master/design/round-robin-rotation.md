# Round Robin rotation policy proposal (NM-O06l)

Status: PROPOSAL. This paper is the D-NM74 owner question. It changes no code and no seed. NM-O06a is re-specced from it after the owner answers; if D-NM75 is also approved, NM-O06b merges first (both edit `loot_rights.rs`).

## 1. What the code does today (CURRENT CIMMERIA IMPLEMENTATION)

- `stamp_loot_rights` (`crates/cell-world/src/cell/ownership/loot_rights.rs`) runs once per corpse at death. It builds `eligible` (a `BTreeSet<i32>` of `player_id`, so sorted) from the credit set, and for `SquadLootType::RoundRobin` deals the corpse's items in list order: item `n` goes to `order[n % order.len()]` (lines 89-93).
- Nothing is kept between corpses. Every corpse starts at the lowest `player_id`. The test `round_robin_restarts_each_corpse` (`edge_tests.rs`) pins this. TEST ONLY.
- Squad state (`crates/cell-world/src/cell/squad/registry.rs`, struct `Squad`) holds `id`, `members` (join order), `leader` and `loot`. It has no rotation state.
- The client-visible Round Robin loot type is the squad's `GROUP_LOOT_RoundRobin` (0). The wire is unchanged by this paper.
- The original rotation algorithm is not recovered (UNRESOLVED). The def comment of `onSquadLooterResponse` says the squad calls the mob with the id of whoever holds looting rights, so the squad takes part in choosing the looter (STRONGLY INFERRED, `re/encounter-ownership.md` line 84). Nothing here is presented as the original method; every rule below is a PROPOSAL.
- No player report of this behaviour exists; addendum 7 § 20.1 records it as a code finding (CURRENT CIMMERIA IMPLEMENTATION), and the December 7 UAT did not establish multiplayer ownership acceptance. NOT TESTED LIVE.

## 2. Where the cursor lives

PROPOSAL.

- **Home:** a new field on `Squad` in `registry.rs`: `rr_cursor: Option<i32>`, the `player_id` that receives the next dealt item. `None` means "start at the lowest eligible".
- **Key:** the squad id. The cursor dies with the squad (disband, or the last member leaves). A new squad starts at `None`.
- **Type:** a player id, never an index. Eligibility sets differ per kill (range, credit), so an index would point at different people on different corpses.
- **Server-only:** nothing is sent to the client; no property, no def change.
- **Access:** `stamp_loot_rights` already reads the squad through `space_mgr.resources.squads()` in `squad_loot_mode`. It needs a small `deal(&mut self, eligible, items) -> Vec<(item, player)>` method on `SquadRegistry`, reached through `SquadResources::squads_mut()` (already on the trait, `crates/cell-world/src/cell/squad/mod.rs:94`), so the read, the deal and the cursor write happen in one call. The method lives next to `Squad`; `loot_rights.rs` stays thin.
- **Order:** sorted ascending `player_id`, as today (D-NM71 "by player_id").

## 3. The dealing algorithm (PROPOSAL)

Inputs: `order` (sorted eligible ids), `items` (list order), `cursor`.

1. `start` = the first id in `order` that is `>= cursor`; if none, `order[0]`; if `cursor` is `None`, `order[0]`.
2. Item `k` goes to `order[(pos(start) + k) % order.len()]`.
3. After `n` items, `cursor` = `order[(pos(start) + n) % order.len()]`: the id that would receive the next item. With zero items the cursor does not move.
4. The cursor is written only when the squad's mode is Round Robin and `eligible` is non-empty.

## 4. One rule per case of addendum 7 § 20.1

Each rule is PROPOSAL. "Cursor" is `rr_cursor`.

1. **Join.** The joiner enters the sorted order at its `player_id` place. The cursor is a player id and is not touched, so it keeps pointing at the same next player. A joiner whose id is above the cursor is reached in sorted order after the cursor player; one whose id is below it waits until the rotation wraps. The joiner never jumps the cursor player. Accepted: sorted order is the contract (D-NM71), the joiner is not put at the end.
2. **Leave** (leave, kick, logout, disband handoff). The leaver is gone from `order`. If the cursor pointed at the leaver, it moves to the next present member by sorted order (wrapping), computed at the leave event in the squad code so the stored value is always a current member or `None`. If the squad disbands the cursor is dropped with it.
3. **Absent member** (a squad member not in this kill's credit set, for example out of range, D-NM66 150 m). Skipped for this corpse, not in `order`, and no turn is consumed or owed. Their cursor position is passed over by step 1 like any gap. Rationale: range is a per-kill fact; owing turns for it lets a player farm "owed" turns by staying away. If the absent member is the cursor holder, the deal starts at the next present player and the cursor ends past the absent one: their turn is not owed back (the rationale above). This is a rule the owner may want changed; the only held-turn option in this paper is 4b, and it covers a player who rejoins, not one who is out of range.
4. **Disconnection.** In today's registry a disconnect is a departure with `OrgLeaveReason::Logout` (`SquadRegistry::remove_player`), so it is case 2: the player leaves the order, and if the cursor pointed at them it moves to the next present member; a squad of two disbands and the cursor is dropped. A member still in the squad but without an entity (gate transit) is case 3. The packet brief asked for the held turn (4b); the paper recommends 4a because the registry removes a disconnected player, so there is no one to hold the turn for unless the squad is changed. PROPOSAL, option 4a (RECOMMENDED): no held turn; a returning player re-enters through an invite and is a joiner (case 1). Option 4b: hold the turn for the existing 30 s (D-NM71, unchanged) for a player who rejoins the same squad; this needs `held_turn: Option<(i32, Instant)>` on `Squad`, a rule that the cursor stays on the holder during the hold (so step 1 serves the holder first when they are in `order`, otherwise passes over them and the hold stays), and a rule that `remove_member` keeps the hold when the squad survives; a squad of two disbands and the hold is lost. A disconnect reaches 4a or 4b only through `remove_player`, so the owner's choice is the whole of case 4.
5. **Multiple items.** Items are dealt in list order from the start of step 1. The cursor advances by the number of items dealt (step 3), so a corpse with five items for three players leaves the cursor two places on. Every item of the corpse is assigned; none is left undealt.
6. **Different eligibility sets.** Because the cursor is an id, a smaller set deals from the first eligible player at or after the cursor, wrapping to the lowest. A set that does not contain the cursor player is the normal case, not an error. The cursor written afterwards is a member of the smaller set; the absent cursor player is passed over (case 3).
7. **Loot mode change.** Leaving Round Robin for Free For All keeps `rr_cursor` untouched; Free For All deals nothing and never reads it. Two options for the owner:
   - **7a (RECOMMENDED):** returning to Round Robin resumes from the kept cursor. Switching modes is not a way to reset or to jump the queue.
   - **7b:** returning to Round Robin resets the cursor to `None` (lowest player first). Simpler to explain, but a leader can reset the rotation at will.
8. **Corpse expiry.** An item dealt to a player and never looted is open to all eligible after the reservation (D-NM71) and, when the corpse expires, is lost. Two options:
   - **8a (RECOMMENDED): no refund.** The turn was spent when the item was dealt. A player who ignores a corpse loses that item and needs no corpse-expiry hook into the squad.
   - **8b:** refund. On expiry of an unlooted item the squad would put the dealt player back at the cursor (the cursor moves to that player; no `held_turn` field is needed). It needs an expiry callback, a refund cap and a rule for items looted by someone else after the reservation. More code, more states.

## 5. Open points for the owner

| Id | Question | Recommended |
|---|---|---|
| D-NM74 | Approve a per-squad persistent cursor (sections 2-3) at all. | Yes |
| D-NM74-a | Case 7: resume (7a) or reset (7b). | 7a |
| D-NM74-b | Case 8: no refund (8a) or refund (8b). | 8a |
| D-NM74-c | Case 4: 4a no hold (RECOMMENDED) or 4b hold the turn for 30 s. | 4a |

The ids with a suffix are proposed labels for this paper only; the architect assigns real ids when the answers are recorded in `owner-decisions.md`.

## 6. Tests (for NM-O06a after approval)

- `round_robin_restarts_each_corpse` (`edge_tests.rs`) flips to `round_robin_continues_across_corpses`: three one-item corpses for three players deal 1007, 1008, 1009 in turn; the fourth returns to 1007.
- One test per case, named for the rule, in a sibling `round_robin_tests.rs`:
  - `round_robin_join_keeps_cursor_on_next_player`
  - `round_robin_leave_moves_cursor_to_next_present`
  - `round_robin_absent_member_skipped_without_turn`
  - `round_robin_disconnect_is_a_leave` (4a) or `round_robin_disconnect_holds_turn_for_window` (4b) (paused clock via `Instant` injected as `now`; the 30 s expiry drops the hold)
  - `round_robin_multiple_items_advance_cursor_by_count`
  - `round_robin_smaller_set_deals_from_first_at_or_after_cursor`
  - `round_robin_mode_change_keeps_cursor` (with the owner's 7a or 7b answer)
  - `round_robin_expired_corpse_turn_not_refunded` (or the 8b equivalent)
- Each test's doc comment says what reverting the change does to it (TESTING.md). Revert proof: remove the cursor write in the deal method by hand; the continues-across-corpses test must fail on its second corpse.
- A live-DB test is not needed: the logic is in memory. No lab row until NM-M03 maps § 20.1 scenarios; a lab check is a later NM-V packet, not this one.

## 7. Logging

Per deal, one INFO row: target `npc.ownership`, `event = "round_robin_dealt"`, fields `squad_id`, `corpse` (entity id), `items` (count), `cursor_before`, `cursor_after`, `eligible` (count). Case 4 adds, only if 4b, `event = "round_robin_turn_held"` and `"round_robin_turn_released"` with `squad_id`, `player_id`. Ids only; no names. A test captures the row with the local `LogCapture` layer and asserts `cursor_before` and `cursor_after`.

## 8. Risks

- `Squad` gets mutable state that persists only in memory. A cell restart resets every cursor to `None`. Acceptable: squads themselves are not persisted across a restart. UNRESOLVED if the squad is rebuilt from the base side with a different id.
- `stamp_loot_rights` takes `&mut SpaceManager`; the squad resource borrow must end before the corpse entity is mutated (it is today for the read; the deal returns owned data).
- Case 1 serves a joiner out of join order. If the owner expects join order instead of `player_id` order, that is a change to D-NM71, not to this paper.