# proofc kernels

A proofc kernel is a small math or rule module whose contracts are proven by the Z3 solver and then compiled into checked-in Rust. Each kernel is three sibling files:

- `<name>.pf`: the source, with its contracts. Edit this one.
- `<name>.pf.lock`: a snapshot of the exported contracts a human has approved.
- `<name>.rs`: the generated Rust. Never edit it by hand.

The generated Rust depends only on the crate-local `proofc_prelude` module. Callers keep using ordinary Rust, and Cargo builds need neither `proofc` nor Z3. The proofs cover the kernel's full parameter ranges, not the code that calls it.

## Kernels

A dash means the change that added the kernel named no edge case it removed.

| Kernel | Used by | What the contracts prove | Edge cases removed |
| --- | --- | --- | --- |
| [session_quota_kernel.pf](../crates/admin-api/src/routes/dev_session/session_quota_kernel.pf) | `WindowTable` (every admin request quota) and the dev-session refresh | At most `limit` requests pass in a window, 0 turns the quota off, and the advertised wait always lands in the next window. A token is refreshed exactly when it has not expired and its session is under the lifetime cap, and no refresh reaches past that cap. | — |
| [upload_budget_kernel.pf](../crates/admin-api/src/routes/telemetry/upload_budget_kernel.pf) | per-peer upload slots, the session event budget, the launcher and log row budgets | A peer never holds more slots than its limit. A window admits its budget and then only priority events up to their own limit. A log chunk is stored exactly when it fits the session, install, address and minute budgets, and a refused one charges none of them. | — |
| [session_ticket_kernel.pf](../crates/auth/src/session_ticket_kernel.pf) | the SID, Phase 2 ticket and launch ticket expiry checks | A lifetime is expired exactly when the age has reached it, and stays expired. A launch ticket follows the unredeemed lifetime before redemption and the absolute and idle ones after. | — |
| [client_framing_kernel.pf](../crates/base/src/base/connect_loop/client_framing_kernel.pf) | the client bundle scanner (`read_payload`) and the cell method dispatch | A client message ends exactly where its id and length say, and one that would overrun the bundle is refused. Every one of the 256 ids has a fixed size or a length. A cell call names exactly one method, 0 to 316, and its arguments start right behind it. | — |
| [liveness_kernel.pf](../crates/base/src/base/connect_loop/encrypted/liveness_kernel.pf) | the inactivity clock of a client session | A datagram keeps a session alive exactly when it is a new reliable packet, retires one of our packets, or is an unreliable packet newer than any before it across the 28-bit wrap. The same unreliable packet never counts twice. | — |
| [crafting_kernel.pf](../crates/base-crafting/src/base/crafting/crafting_kernel.pf) | expertise, science points and stack math in crafting | Expertise stays in 0..=100. Spending points conserves them and never goes negative. Stack takes and merges never lose, create or overfill units. | Overflow in expertise gains, component counts, merge tests and grant totals. |
| [black_market_kernel.pf](../crates/base-methods/src/base/world_entry/methods/economy/black_market_kernel.pf) | Black Market bid and listing paths | Listing tiers and time-left buckets match their thresholds. The minimum next bid is above the standing one, unless that is already the largest `i64`. An accepted bid is affordable and never charges more than was offered. Escrow moves conserve cash. | Overflow in the next minimum bid and in a self-raise; an over-bid buyout charging more than the buyout price. |
| [economy_types.pf](../crates/base-methods/src/base/world_entry/methods/economy/economy_types.pf) | the vendor handlers, and imported by the trade and vendor kernels | A debit never overdraws, and the new balance plus the amount is the old one. A credit is the exact sum or nothing. | Negative amounts that would turn a debit into a credit; a wallet passing `i32::MAX`. |
| [trade_swap_kernel.pf](../crates/base-methods/src/base/world_entry/methods/economy/trade_swap_kernel.pf) | the player trade swap | A cash exchange leaves both wallets non-negative with the same total. Refusals come in a fixed order. Parked items never share a slot. | A wallet passing `i32::MAX` on receipt; a negative offer draining the partner. |
| [vendor_kernel.pf](../crates/base-methods/src/base/world_entry/methods/economy/vendor_kernel.pf) | vendor buy, sell, buyback, repair and recharge | Line quantities and prices are exact products or nothing. A running total is the exact sum or nothing. | Overflow in quantity, price and total; a negative list price lowering a sale's total. |
| [stack_kernel.pf](../crates/base-methods/src/base/world_entry/methods/inventory/stack_kernel.pf) | `moveItem` in the bags, the personal vault and the shared vaults; item removal, vendor sell, buyback and item prices, and the letter turn-in | The two ends of a move hold together what they held before. Only the same item in the same state merges, and never past the stack limit. A request for more than the stack is refused. What is taken from a stack plus what is left is the stack. Players move items only between bags 1 to 15, and the personal vault with a session. A swap across a shared vault's edge needs both bank rights. | — |
| [reserve_kernel.pf](../crates/base-methods/src/base/world_entry/methods/inventory/ammo_reserve/reserve_kernel.pf) | reloads and ammo switches that use the bag reserve (`plan_draw`, `plan_return`, `commits.rs`) | Rounds taken from a stack plus rounds still wanted is what was wanted. Rounds put on a stack plus rounds left over is what was returned, and no stack passes its cap. Loaded rounds plus room is the clip. A weapon changes ammo type exactly when every round found a place, and otherwise keeps the ones that did not. | — |
| [claim_kernel.pf](../crates/base-methods/src/base/world_entry/methods/mail/claim_kernel.pf) | taking gate-mail cash, paying a COD, returning and expiring mail | A COD price is never taken as a gift. A payer is charged exactly the stored price, and only when the sender exists and the item can be taken afterwards. A mail goes back at most once, and never after its COD was paid. An expired mail is deleted only when it holds no item and no gift. | — |
| [escrow_kernel.pf](../crates/base-methods/src/base/world_entry/methods/mail/send/escrow_kernel.pf) | gate-mail attachments, postage and escrow, and system mail | Refusals come in a fixed order. A sender pays postage plus a gift, and postage alone for a COD. The stack kept plus the stack sent is the stack before. Only an unbound item from a carried bag is sent. A mailbox takes no mail at its cap. | — |
| [session_match_kernel.pf](../crates/base-session/src/base/helpers/session_match_kernel.pf) | session-bound sends, letter turn-ins and the world-entry handoff | Work started for one session acts on the live one exactly when the connection, login, key, entity, character and world entry all agree. Login 0 never matches, and entry numbers never repeat. | — |
| [rate_limit_kernel.pf](../crates/base-session/src/base/rate_limit/rate_limit_kernel.pf) | the session token bucket | A bucket never holds more than its burst. A refill credits exactly one token per whole period and keeps the remainder, until the bucket is full. The wait for the next token is never longer than one period. | `Instant + Duration` overflow on a huge refill period; a wait longer than the period when `now` is earlier than the last credit. |
| [item_placement_kernel.pf](../crates/cell-catalog/src/item_placement_kernel.pf) | grants, loot, vendor purchases, trades, crafting and mail takes (`first_player_container`, `grant_container`) | No grant lands in buyback, a vault or the auction store. A request for one of those lands in the main or crafting bag, or is refused. Every other answer is fixed by the request and the item's list. | — |
| [ability_gate_kernel.pf](../crates/cell-catalog/src/ability_tree/gates/ability_gate_kernel.pf) | the level, spend, cost and trainer gates of `evaluate_train` | Each comparison matches its threshold. Branch credit and effective spend cannot wrap. Only a live trainer in reach passes both trainer gates. | — |
| [effect_rules_kernel.pf](../crates/cell-combat/src/cell/abilities/effect_rules_kernel.pf) | `route_effect`, `launch_target`, the hit roll gate and area damage | Each effect takes exactly one route: the caster, allies in a radius, or the target. An effect that needs no roll lands on a miss too. An attack skips the roll exactly when it has known effects and none of them needs one. A target is dropped exactly when nothing may land on it. | — |
| [cast_gate_kernel.pf](../crates/cell-combat/src/cell/abilities/use_ability/cast_gate_kernel.pf) | `handle_use_ability`, support shots, warmups, auto-cycle and auto-reload | Cast refusals come in a fixed order, and a cast fires exactly when none of them holds. A shot never takes more rounds than are loaded. A warmup fires at its deadline, not before, and only on a target that is still valid. | Overflow when rounds are taken from a very negative loaded count. |
| [ammo_rules_kernel.pf](../crates/cell-combat/src/cell/cell_methods/inventory/bandolier/ammo_rules_kernel.pf) | ammo type changes, weapon switches and reloads | An ammo change goes ahead exactly when no refusal holds, in a fixed order. A reload draws from the reserve exactly for a player's finite special ammo. The clip after a draw is the old count plus the draw, stopping at the `i32` limit. A switch counts only when it was accepted and left nothing over. | `i32` overflow in loaded plus drawn rounds. |
| [absorb_kernel.pf](../crates/cell-combat/src/cell/combat/damage/absorb_kernel.pf) | shield absorption in combat damage | The three shield pools drain in order, each giving all it has or all that is left to absorb. Positive incoming damage equals leftover plus absorbed, and the per-pool drains add up to the total absorbed. | Shield drain overflow; absorbing more than the incoming damage; losing or inventing damage across pools. |
| [armour_kernel.pf](../crates/cell-combat/src/cell/combat/damage/armour_kernel.pf) | the armour step of `resolve_damage` | Damage after armour is never negative, is the roll minus the mitigation (or zero when that is negative), and is never more than the roll when neither is negative. An armour rating is the sum of its two stats. A result past an `i32` limit stops at the limit. | `i32` wrap in the armour sum and subtraction, where a fully resisted hit could turn into two billion damage. No shipped stat or ability reaches it. |
| [fight_rules_kernel.pf](../crates/cell-combat/src/cell/service/npc_ai/fight_rules_kernel.pf) | NPC target selection, the walk home, pet engagement and the Titan phase tick | An NPC drops a target exactly when it is gone, dead, or out of perception for the whole grace period. An NPC with a home never keeps walking past the walk limit. A pet engages only a living target that is not leaving. The Titan switches phase at half health, and only from its first phase. | — |
| [wander_dwell_kernel.pf](../crates/cell-combat/src/cell/service/npc_ai/wander_dwell_kernel.pf) | the NPC wander pause | A wander pause is drawn from `[min_ms, max(min_ms, max_ms)]` with a 500 ms floor, for every seed and every pair of bounds. | `random_range` panic in the NPC AI tick on a NaN or infinite dwell column, which the `entity_templates` CHECK lets through. |
| [trade_state_kernel.pf](../crates/cell-interactions/src/cell/trade/trade_state_kernel.pf) | trade admission, proposals and confirmation | A trade opens only between two distinct, idle players in the same space and in range, with refusals in a fixed order. An accepted proposal version is always newer than the current one. Commit needs both sides confirmed. | Proposal version overflow at `i32::MAX`. |
| [pet_order_kernel.pf](../crates/cell-pets/src/cell/cell_methods/player/pet/pet_order_kernel.pf) | `check_invoke`, for `petInvokeAbility` | An ordered cast passes exactly when none of the pet's six refusals and none of the target's six holds, and the first one in order is reported. An untargeted cast skips the target's half. | — |
| [pet_stance_kernel.pf](../crates/cell-pets/src/cell/cell_methods/player/pet/pet_stance_kernel.pf) | pet stance requests | A stance request resolves only to a stance in the pet's list: a listed id first, then a 1-based slot. Passive drops the deferred order. | — |
| [faction_kernel.pf](../crates/cell-world/src/cell/combat/faction_kernel.pf) | faction reaction and aggression | Unknown factions are neutral, a faction is never hostile to itself, a pet is never hostile to players, and an override can only disarm an NPC against other NPCs. | A bad matrix cell turning a faction hostile to itself. |
| [duel_rules_kernel.pf](../crates/cell-world/src/cell/duel/duel_rules_kernel.pf) | the duel registry | A challenge opens exactly when it is not against oneself, neither side is busy and the pair has no cooldown. Opponent lookup is symmetric. Harm is allowed exactly between the two players of an engaged duel. Engage and withdraw work only in the countdown. Deadline and range grace match their thresholds. | — |
| [launch_rules_kernel.pf](../crates/cell-world/src/cell/minigame_launch/launch_rules_kernel.pf) | minigame offers and the launch queue | An offer is accepted, and a queued launch drained, exactly when no refusal holds, in a fixed order. | — |
| [org_offer_kernel.pf](../crates/cell-world/src/cell/org_creation/org_offer_kernel.pf) | `PendingCreations`: the registrar offers | An offer lasts 5 minutes and allows 3 refused names, and asking again never refills it. A name is sent exactly when the offer is open, in the same space, with an attempt left and no other name at the base. Refusals come in a fixed order. | — |
| [loot_kernel.pf](../crates/cell-world/src/cell/ownership/loot_kernel.pf) | loot rolls, round-robin dealing, `LootRights`, `lootItem` and putting a refused item back | A rolled quantity is between the row's least and most, or the least when the row has them the wrong way round. Items go round the eligible players in turn. Only an eligible player takes an item, and one dealt to someone else only after its reservation. A refused item goes back only to the same body, at an index nothing holds. A corpse stops being lootable only when it is empty. | A panic in `may_take` when the reservation is too long for the clock; overflow in a loot row that spans all of `0..=i32::MAX`. |
| [ownership_kernel.pf](../crates/cell-world/src/cell/ownership/ownership_kernel.pf) | NPC taps, hold expiry, kill credit and the XP split | Nobody takes a hold from a player. A player's hold ends only when both their damage and their presence are too old. Each player has exactly one credit role. The XP shares plus what is left over is the kill's XP, with less than one point each left over. | — |
| [ring_rules_kernel.pf](../crates/cell-world/src/cell/ring_transport/transporter/ring_rules_kernel.pf) | the ring transporter state machine | A destination is allowed exactly when it is listed, is another ring and the source is idle. A step is due exactly when its deadline has come, and the due steps run in a fixed order. An arrival is counted only while the ring waits for remote players and expects that one. A trip is abandoned only before it leaves, with nobody left on it. | — |
| [space_id_kernel.pf](../crates/cell-world/src/cell/space_manager/space_id_kernel.pf) | `allocate_space_id` | A space id belongs to the cell that issued it and is never issued twice. A cell whose 65,536 ids are spent issues no more. | The local index ran into the cell half of the id: the 65,537th space of cell 1 got the id of its first one. |
| [squad_join_kernel.pf](../crates/cell-world/src/cell/squad/squad_join_kernel.pf) | `SquadRegistry::accept`, `force_join` and `check_ping` | An accepted invite joins only the squad the inviter leads now, which is the one the invite named if it named one, and only when it has room. A GM join skips the leader check but not the size limit or the one-squad rule. A ping passes only to the sender's own squad, once a second. | — |
| [squad_rules_kernel.pf](../crates/cell-world/src/cell/squad/squad_rules_kernel.pf) | the squad registry | A squad is full at 6 members. Only the leader changes the loot mode, to a known mode, or kicks, and never kicks themselves. A departure disbands a squad left with one member before it would promote anyone. | — |
| [summon_life_kernel.pf](../crates/cell-world/src/cell/summon_life_kernel.pf) | the pet and deployable sweeps, pet arrival and deployable pulses | A summon stays only while its owner holds it, and is removed for the first reason that applies. A deployable is spent exactly when all its pulses are used up. | `u32` overflow in the pulse count. |
| [permissions_kernel.pf](../crates/commands/src/permissions_kernel.pf) | `AccessLevel::can_execute` | Ranks run from 0 to 4. A command runs exactly when the actor's rank is at least the required one, and that relation is reflexive, transitive, monotone in the actor and antitone in the requirement. | — |
| [condition_kernel.pf](../crates/content-engine/src/conditions/condition_kernel.pf) | content conditions on numbers, worlds and statuses | Each comparison operator gives its mathematical answer. A value with no order can only be equal or different. A "below the maximum" test is strict. | — |
| [absorb_pool_kernel.pf](../crates/entity/src/cell_entity/absorb_pool_kernel.pf) | the shield absorb pool ledger | Absorb room, release, spent and settle amounts are non-negative. A settle step takes as much as it can and conserves spent and remaining capacity. An empty pool stays empty. | Shield ledger overflow; returning more capacity than the stat holds; charging a pool past what remains. |
| [arg_reader_kernel.pf](../crates/entity/src/arg_reader_kernel.pf) | the argument decoders of vendor, crafting, trade and organization methods, and character creation | No read leaves the payload. A list is accepted exactly when its claimed count of elements, and the fields behind it, are really there, so the count is safe to reserve memory for. Each value is the little-endian number at its position, and the next read starts exactly where the last ended. | — |
| [range_check_kernel.pf](../crates/entity/src/abilities/range_check_kernel.pf) | `RangeBounds::refusal`: the launch, warmup, ground-cast and auto-cycle range checks, and deployable placement | A cast is in range exactly when its distance is at most the maximum and, for a caster held to it, at least the minimum. Both ends are included. A refusal says too far exactly when the distance is beyond the maximum, and too close otherwise. | — |
| [bandolier_kernel.pf](../crates/entity/src/cell_entity/bandolier_kernel.pf) | bandolier ammo and its sync | Clamped ammo is in `[0, max(0, clip_size)]`. All five `AmmoSlot` stats are built from their own slot with `0 <= loaded <= capacity` and no out-of-bounds access. The ammo stat id is a checked add. | `clamp` panic when `clip_size < 0`; `i32` overflow on the stat id; a bandolier sync writing `cur > max` or a negative value to an ammo stat. |
| [stat_buff_kernel.pf](../crates/entity/src/cell_entity/stat_buff_kernel.pf) | stat buff apply, refit, restore and unshift | `min <= cur <= max` holds across buff apply, refit, restore and unshift. Every new value is exact, and stops at the `i32` limits. Shift deltas are exact and stop there too. | A buff leaving `cur` outside its bounds; `i32` overflow in shift deltas; restore when `base_max < base_min`. |
| [state_hold_kernel.pf](../crates/entity/src/cell_entity/state_hold_kernel.pf) | `CellEntity` state flag holds | A flag comes on with its first hold and goes off with its last. A release without a hold changes nothing. | `u32` overflow in the hold count. |
| [inventory_kernel.pf](../crates/entity/src/inventory_kernel.pf) | bag slot counts and crafting expertise | Bag slot counts stay in `[0, max(0, max_slots)]`. Crafting expertise stays in `[0, 100]`. | `clamp` panic on a negative `max_slots`; out-of-range expertise. |
| [mission_rules_kernel.pf](../crates/entity/src/mission_rules_kernel.pf) | mission accept, complete, fail, abandon, tracker lock and step progress | A mission opens only when it is not running. A completed one opens again only while repeats are left, a failed one only when it may be retried, whatever its count. A finished run adds exactly one repeat, up to `i32::MAX`. Abandoning works only on a running mission. | A repeat count wrapping past `i32::MAX` and opening a capped mission again. |
| [invite_rules_kernel.pf](../crates/entity/src/organization/invite_rules_kernel.pf) | `route_invite_request`, squad invites on the cell, Team and Command invites on the base | An issued request id always routes back to the side that issued it and never repeats. An inviter sends at most 5 invites in 30 seconds, and an invitee holds at most 5, one from each inviter. The squad checks come in a fixed order. An expired invite never answers. | — |
| [org_authority_kernel.pf](../crates/entity/src/organization/org_authority_kernel.pf) | kick, rank, rank editor, invite, note and leave handlers, `add_member`, `apply_edit`, `is_valid_for` | A member is kicked, moved or annotated exactly when the actor holds the permission and outranks them, and nobody is moved to the actor's own rank or above. The leader's rank is never changed, and the first member of an organization is its leader. An edit never touches a permission the actor lacks. A leader leaves only as the last member. | — |
| [org_route_kernel.pf](../crates/entity/src/organization/org_route_kernel.pf) | `route_org_id` | Every `i32` id routes to exactly one of nowhere, the base or the squad registry, at the D-ORG05 boundaries. | — |
| [stat_kernel.pf](../crates/entity/src/stats/stat_kernel.pf) | `Stat` and `StatList::scale_for_level` | `min <= cur <= max` holds after every stat operation, and each one gives the exact clamped value. Level-scaled maxima are never negative, and are exact while the sum fits in `i32`. | `i32` overflow in stat deltas and level scaling; `clamp` panic when `min > max`; `u32` level wrapping negative. |
| [progression_kernel.pf](../crates/game/src/progression_kernel.pf) | XP thresholds and level-ups on `Player` | Level-ups never pass the cap or go backwards, and the points gained equal the levels gained. XP and point totals saturate. | Overflow when granting XP to a large total. |
| [sign_in_rules_kernel.pf](../crates/identity/src/sign_in_rules_kernel.pf) | the sign-in rate limiter, code and token lifetimes, sign-in method changes and the access-token revokes | At most `limit` requests pass in a window, and the wait reaches its end. A secret works exactly while it is younger than its lifetime. Only a code sign-in at most 10 minutes old may change sign-in methods. A token is ended exactly by a later revoke that covers its family, and a family spared earlier loses its exemption. | — |
| [rto_kernel.pf](../crates/mercury/src/channel/rto_kernel.pf) | the channel's retransmit timeout | `min <= rto <= max` holds for every timeout. First-sample and later smoothing equal the exact RFC 6298 formulas for every `u64` input, and backoff never shrinks a timeout that is inside the range. | `Duration` panic on `initial_srtt * 3`; samples past `u64::MAX` ns wrapping to small values; an inverted `min > max` range exceeding the ceiling; the `unreachable!` for a smoothed RTT without a variance. |
| [rx_order_kernel.pf](../crates/mercury/src/channel/rx_order_kernel.pf) | receive ordering on a channel | Sequence masking, advance and offset are exact in the 28-bit space. A buffered packet's slot is strictly inside the receive window. The stall warning fires only on its thresholds. | An anchor sequence stored with bits above the 28th; stall milliseconds wrapping in an `as u64` cast. |
| [tx_ack_kernel.pf](../crates/mercury/src/channel/tx_ack_kernel.pf) | sent-packet ACK tracking | ACK ordering is exact across the 28-bit wrap and never holds both ways. `highest_acked` only moves forward. The hole test and stall-warning cadence hold for every input. | Stall and hole milliseconds wrapping in `as u64` casts; a silent change to `SEQUENCE_MASK` (now a build error). |
| [retransmit_kernel.pf](../crates/mercury/src/channel/retransmit_kernel.pf) | `check_timeouts`, and `is_timed_out`, which has no production caller yet | A packet is resent exactly when its timeout ran out and its cap, if it has one, is not reached. A peer is gone exactly when a packet was resent more than the limit or it was silent for longer than the limit. | Idle milliseconds wrapping in an `as u64` cast. |
| [method_id_kernel.pf](../crates/mercury/src/channel_bundle/method_id_kernel.pf) | `append_entity_method` | Every entity method has exactly one wire form for its entity type, and one that has none is refused. | A threshold above 62 giving two methods the same id (no type has one). |
| [pkcs7_kernel.pf](../crates/mercury/src/encryption/pkcs7_kernel.pf) | `pkcs7_pad`, `pkcs7_unpad` | Padding is 1 to 16 bytes and fills the block. Unpadding accepts a buffer exactly when its last bytes all hold the padding length, returns the length without them, and never reads outside the buffer. | — |
| [ack_budget_kernel.pf](../crates/mercury/src/packet/ack_budget_kernel.pf) | `ack_budget`, `encrypted_len` | With a budget above zero, a packet that takes all of it encrypts to at most the 1472 bytes the client can read. The budget is the largest that does, up to 255. | — |
| [footer_kernel.pf](../crates/mercury/src/packet/footer_kernel.pf) | `parse_incoming` | For a datagram of any length and content, no read leaves the datagram. An accepted packet's body and footers account for every byte, each value is the little-endian number at its position, and its own sequence is inside the 28-bit space. A datagram with no footers is always accepted. One of 15 bytes or more without ACKs is never called too short. | — |
| [fragment_seq_kernel.pf](../crates/mercury/src/packet/fragment_seq_kernel.pf) | `FragmentAssembler` | A fragment's index is below its total, the total is at most 64, and both land back on the packet's sequence and the bundle's end across the 28-bit wrap. Two bundles of 1 to 64 packets overlap exactly when they share a sequence number. A sequence is newer exactly when it is ahead by less than half the ring. | — |
| [framing_kernel.pf](../crates/mercury/src/packet/framing_kernel.pf) | `plan_fragments`, `first_message_head`, `server_message_framing` | A message ends exactly where its id and length say, past its own start and never past the body, and one that would overrun is refused. A bundle is never cut inside a message header, and a cut moves back by at most two bytes. Which ids have a length prefix, which have a fixed length and which are never framed is fixed for all 256. | — |
| [reassembly_kernel.pf](../crates/mercury/src/unpacker/reassembly_kernel.pf) | `FragmentAssembler` | A fragment is accepted exactly when its index is below its total and the total is within the limit. The bytes held for unfinished bundles never pass the cap: another bundle is evicted first, or the fragment's own is dropped. | Held bytes wrapping past zero or `usize::MAX`. |
| [livewire_rng_kernel.pf](../crates/minigame/src/minigame/games/livewire/livewire_rng_kernel.pf) | Livewire board setup | Seeded Livewire board draws stay in bounds: timer formula, wire suffix in `[1, 4]`, table index `< len`, wire depth in `[min, max)` from a generator whose bounds never change. | `random_range` panic when `min >= max`; `len - 1` underflow on an empty table (neither is reachable with the current constants). |
| [session_rules_kernel.pf](../crates/minigame/src/minigame/session_rules_kernel.pf) | `try_admit`, `authenticate_and_claim`, `deposit_result_decision` and the pending-session sweep | An address gets at most one connection for each of its sessions. A login claims a session exactly with the right ticket and game while no connection holds it. A result counts once, for the claimed, live, uncanceled session. | — |
| [ability_kernel.pf](../crates/minigame/src/minigame/games/ability_kernel.pf) | the ability cheats of Goa'uld Crystals and Alignment | An ability is spent exactly when it is held, and only that one is taken. | — |
| [alignment_rules_kernel.pf](../crates/minigame/src/minigame/games/alignment/alignment_rules_kernel.pf) | Alignment's commands, score, victory, pause limit and clear cheat | Each command is taken in exactly its own phase, so no cascade step can be skipped or repeated. A victory needs every goal met and a still board. Points are exact. A pause loses the game at its 240th tick. | Overflow in the score. |
| [hex_board_kernel.pf](../crates/minigame/src/minigame/games/alignment/hex_board_kernel.pf) | Alignment's neighbours, walks, clones and swaps | The six neighbours are exact for even and odd rows, stay on the board, and each step has one that leads back. A swap needs three pieces that touch, with no blocker or empty cell, and moves each piece exactly once. | — |
| [converse_rules_kernel.pf](../crates/minigame/src/minigame/games/converse_humanoid/converse_rules_kernel.pf) | ConverseBasicHumanoid plays and hand ends | Each suit beats the four after it and loses to the four before it. A card goes only into an empty container on the table. A client can't end a hand the NPC still has to answer. A hand ends the deal, loses the game or goes on, exactly as its plays say. | — |
| [crystal_rules_kernel.pf](../crates/minigame/src/minigame/games/crystal_game/crystal_rules_kernel.pf) | CrystalGame presses, clicks and deadlines | A press changes the cell and its neighbours by exact amounts and stays on the board. The game is won exactly when every cell is solved after a click, and lost when a deadline passes. | Index panic for a press off the board (callers already refuse one). |
| [goauld_rules_kernel.pf](../crates/minigame/src/minigame/games/goauld_crystals/goauld_rules_kernel.pf) | Goa'uld Crystals moves, cheats and clock | Only empty, green and yellow cells move: a green along a path, any other pair side by side. An edge is removed only when no goal is on it, and both goals stay on their side and over the same cell. Time runs out only on a running clock or before the first click. | — |
| [livewire_rules_kernel.pf](../crates/minigame/src/minigame/games/livewire/livewire_rules_kernel.pf) | Livewire wire cuts | No wire is cut twice, and an inactive playfield wire is never cut. The game is won exactly when every goal wire is cut. | — |
| [wire_kernel.pf](../crates/wire/src/wire_kernel.pf) | game ticks, inventory containers, WSTRING bounds, `stateField` | Game ticks are the exact quotient modulo 2^32. The container classes and capacities hold for every `i32` id. A passing length check means the bytes are inside the buffer. | `offset + length` overflowing in the WSTRING bounds check; a zero tick period reaching the division. |

All four economy kernels are in `crates/base-methods/src/base/world_entry/methods/economy/`. `trade_swap_kernel.pf` and `vendor_kernel.pf` import `economy_types.pf`. The vendor handlers also call `debit_naquadah` and `credit_naquadah` from `economy_types` directly, so the vendor and the trade share one debit rule and one credit rule. The Black Market works in `i64` and imports nothing.

`progression_kernel.pf`'s applied-science award (`compute_asp_after_level_up`) and `wire_kernel.pf`'s personal and organization vault predicates are proven and tested but have no production caller yet.

What the proofs do not cover, in the packet parsing kernels (footer, fragment slot, ACK budget):

- **Constants written in the kernels.** The flag bits, the 28-bit limit, 64 fragments and 1472 bytes must match the Rust constants. `footer_kernel_tests.rs` and the ACK budget tests check them. The payload sizes in the message table are the client's: `framing_kernel_tests.rs` compares all 256 ids with the table the kernel replaced.
- **Why a packet was refused.** The footer contract ties each refusal to a condition in the packet, but not always the reported numbers or which reason wins when several apply.
- **ACK values.** The kernel refuses a packet with an out-of-range ACK, but the contract doesn't promise it, because a packet can hold up to 255 ACKs and a contract can range over at most 64 values. Tests compare it with the parser it replaced.
- **Encryption.** That padding and overhead have the sizes used here is checked against the real cipher by a unit test.

What the proofs do not cover, in the permission, ability gate, organization routing and ticket expiry kernels:

- **Constants kept in Rust.** The lifetimes are passed in, and `session_expiry_tests.rs` checks they are whole seconds. The organization boundaries are written in the kernel and must match `MAX_ORG_ID` and `SQUAD_ORG_ID_MIN`.
- **Secret formatting.** `session_ticket_kernel.pf` also declares a `SealedTicket` that holds a `Secret<u64>`. `--deny-secret-exposure` rejects a kernel that reveals it. A contract cannot say that the sealed secret is the one passed in, so a unit test does. That it prints `[REDACTED]` comes from the generated wrapper and is checked by a unit test, not by Z3, and Rust code can still call `expose_secret`. No production path holds a `SealedTicket` yet.

What the proofs do not cover, in the kernels that draw random numbers (wander pause, Livewire): a contract bounds a draw but cannot say that draws vary, follow the seed or happen a set number of times. A body that always returned the lowest value would verify, so that is left to tests.

What the proofs do not cover, in the minigame rule kernels:

- **Boards.** A contract can range over at most 64 cells, and the boards have up to 182. So the kernels judge one press, step, swap or cut, and Rust loops over the board. `tests_kernel.rs` in each game compares whole boards with the rules the kernels replaced.
- **Searches.** Flood matching in Alignment, the path and power searches in Goa'uld Crystals and the wire depth search in Livewire visit an unbounded set of cells and stay in Rust.
- **Clocks.** Remaining time is `f64` seconds. The kernels get the outcome of each comparison, not the time.
- **The session.** That a finished game takes no more input is up to each game and the session loop. Livewire relies on the session loop alone.

What the proofs do not cover, in the kernels that read client bytes (argument reader, client framing):

- **The chain of reads.** Each read is proven to start and end where it says. That a decoder passes one read's end to the next, and refuses leftover bytes, is Rust. Tests compare the vendor, crafting, trade and organization decoders with the ones they replaced on random and truncated payloads.
- **Text.** UTF-16 decoding is Rust's.
- **The first message of a bundle.** `authenticate` (id 1) is skipped by its own code before the scanner starts.

What the proofs do not cover, in the resend, reassembly and padding kernels:

- **The queues.** Which packet or bundle is oldest comes from Rust's ordered collections, and Rust keeps the held byte count in step with them. `cap_tests.rs` floods the assembler and checks it.
- **Integrity.** Padding is checked only after the HMAC, which the proof doesn't cover.

The XP threshold table in `progression_kernel.pf` is only bounded by its contract. A test in `player.rs` compares every level with the game's own table.

What the proofs do not cover, in the armour and range check kernels:

- **The float part of the damage formula.** The roll, resistances, cover, ammo scale and mitigation percentage are `f64` and are rounded to whole points before `armour_kernel.pf` sees them. `armour_tests.rs` compares the whole pipeline with the arithmetic it replaced.
- **The order keys.** `range_check_kernel.pf` compares integers that sort as the `f32` distances do, so no distance is rounded. `order_key` makes them in Rust. A test walks a sample of the floats, and an ignored one walks all of them.
- **NaN.** A NaN distance is not refused, as before the kernel. Client positions are checked to be finite before they get here, and so are the ground points of deployables. Other ground casts measure the range to a target entity, not to the clicked point.

What the proofs do not cover, in the mail, stack, placement, ownership and loot kernels:

- **The SQL that writes the result.** A kernel says what a row should hold. That the statements write it, in one transaction and under the locks, is checked by the `live_db_*` tests, which need a database. Wallet debits and credits, deleting an empty mail and archiving one are single conditional statements and stay in SQL, and so does the test for merging a grant into an existing stack.
- **Totals over many stacks.** `reserve_kernel.pf` proves each step. The walk over the stacks is Rust, and `reserve_kernel_tests.rs` compares it with the plan it replaced.
- **Free slots.** Which slots of a bag are free is a search over up to 100 slots, and a contract can range over at most 64 values. The database's unique index stops two items from sharing a slot.
- **Item lists.** Rust finds the first loose bag on an item's list and passes it in, so list order is not part of the proof.
- **Constants written in the kernels.** Bag ids, postage, the mailbox cap and the 720 hours of a mail must match the Rust constants. The kernel tests check them.
- **Chance and distance.** Whether a loot row drops at all is a float comparison, as are the damage totals and the range that decides who is present. The caller passes in the answers.

What the proofs do not cover, in the organization, access, session and limit kernels:

- **The facts passed in.** Permissions, ranks, squads, tickets, entity mappings and counts are looked up in Rust, under the lock or transaction the handler holds. A kernel proves the decision for the facts it is given, not that they are current.
- **Whole maps.** That a counter belongs to the right key, that an invite is removed once answered and that a refused request is not stored are Rust, covered by the registries' own tests.
- **Clocks.** Ages reach the kernels as nanoseconds, or as Unix seconds in the admin API. A clock that runs backwards reads as no time passed.
- **Limits kept in Rust.** The sign-in and quota limits and lifetimes are passed in. The invite, offer and ping limits are written in the kernels, and the comparison tests check the offer's against the Rust constants.
- **SQL.** The disband, rank and refresh-token rules that run as SQL statements or database functions are not proven.

What the proofs do not cover, in the combat, NPC, pet, transport, mission and condition kernels:

- **The facts passed in.** Distance, line of sight, hostility, routes and faction are worked out in Rust, some of them in floating point. A kernel proves which refusal wins, not that a distance is right.
- **The numbers passed in.** Grace periods, walk limits, resend periods and deadlines are Rust constants or database values. The proofs hold for any of them.
- **What happens next.** The caller must act on the answer: remove the entity, charge the ammo, send the packet. Tests cover that.

### Rules left in floating point

These were measured against a fixed-point version and stay as they are, because a player could see a different result:

| Rule | Largest difference found |
| --- | --- |
| Cover reduction (`cover_reduction`) in tenths of a percent | None while every cover stat is a multiple of 10, as all seeded ones are. Any other value can move a hit by 1 point: base 10, `coverDefense` 82, `coverQRModifier` 1 and `coverAccuracy` 182 turn a 15-point hit from 13 into 14. |
| The damage formula before armour | 1 point with `Fixed<1000000>` or `Fixed<1000000000>`, 29 points with `Fixed<1000>`, over 20 million random hits of up to 5,000 base damage. |
| Armour mitigation | None for the seeded penetration multipliers (0.5, 0.75, 1 and 2) at every armour rating up to 50,000. 1 point for one that `real` cannot hold exactly, such as 1.1, and the column accepts any positive number. |
| Cone containment (`collect_cone_targets`) | A target on the cone's edge gained or lost: 26 of 10 million random positions with `Fixed<1000>`, 3 with `Fixed<100000>`. |

`qr_rand_to_result_code` could be matched exactly, but its contract would only repeat its four comparisons.

## Cross-file imports

A kernel can use another kernel's public items:

```text
use economy_types::{credit_naquadah, debit_naquadah};
```

- **Where it resolves:** in the importing file's directory or below. `..` is rejected, which is why the economy kernels share one directory.
- **What is proven:** the importer sees only the imported contracts, never the bodies. A contract that does not state its result leaves the importer nothing to prove with.
- **What is checked:** verifying the importer verifies its imports too, and its lockfile records their contracts under `imports`. A changed contract in `economy_types.pf` fails `--locked` in every importer until it is approved and re-locked.
- **Compile-time pins:** each generated module defines a `__PF_IFACE_<hash>` constant for its exported interface, and each importer names the constant it was built against (`const _: () = super::economy_types::__PF_IFACE_<hash>;`). If `economy_types.rs` is rebuilt with a different interface and an importer is not, the crate does not compile. This holds in a plain `cargo build`, with no `proofc` installed.

## Change a kernel

Edit the `.pf` file. If an exported signature, contract or invariant changes, get the change approved and then refresh the lockfile with `proofc lock`. Rebuild the Rust with the flags the gate uses:

```bash
proofc build crates/<crate>/src/<path>/<name>.pf \
  --strict-all --locked --deny-assumptions --deny-secret-exposure --emit-tests \
  --prelude crate::proofc_prelude \
  --prelude-out crates/<crate>/src/proofc_prelude.rs \
  --prelude-rng auto
```

After a change to `economy_types.pf`, re-lock and rebuild it first, then each kernel that imports it.

A crate has one prelude, shared by all its kernels. Pass `--prelude-rng always` if any kernel in that crate uses `Rng<T>`, and `auto` otherwise. `--emit-tests` adds contract smoke tests to the generated `.rs`, which run under `cargo test`.

## Run the gate

The gate needs Python 3.11+, a `proofc` binary (0.17.0, the version pinned in the workflow) and `rustfmt`. It does not need Cargo.

```bash
python tools/verify-kernels.py               # prove every kernel and check for drift
python tools/verify-kernels.py --check-only  # proofs and lockfiles only
python tools/verify-kernels.py --json        # machine-readable summary
```

It looks for `proofc` in `--proofc PATH`, then `PROOFC_BIN`, then `PATH`. For every `*.pf` under `crates/` it:

1. requires the sibling `.pf.lock` and `.rs`;
2. runs `proofc check --strict-all --locked --deny-assumptions --deny-secret-exposure`;
3. rebuilds the Rust into a temporary directory and compares it, and the crate's prelude, with the committed files.

It also fails if generated Rust or a `.pf.lock` has lost its `.pf` source.

## Test the code that calls a kernel

The gate proves the kernels. `cargo test` checks the Rust around them. Four things can make a run misleading:

- **Database tests pass without a database.** The `live_db_*` tests report `ok` when `DATABASE_URL` isn't set. To test the SQL, load `db/database.sql` into a throwaway PostgreSQL, set the variable and run `tools/test-live-db.sh` (needs `cargo-nextest`).
- **One target directory per checkout.** Two worktrees that share a `CARGO_TARGET_DIR` overwrite each other's test programs, so a pass can belong to the other branch.
- **Log-capture tests are flaky in parallel.** Run `cimmeria-mercury`, `cimmeria-cell-combat` and `cimmeria-cell-world` with `-- --test-threads=1`.
- **`proofc fmt` moves `//` comments off enum variants.** Read the diff after you run it.

## How CI enforces the contracts

[proofc-kernels.yml](../.github/workflows/proofc-kernels.yml) runs the gate on pull requests that touch a kernel, its lockfile, the generated Rust, a prelude, the gate script, the workflow or `rust-toolchain.toml`. Each flag closes one way of getting a weaker kernel past review:

| Flag or step | What it rejects |
| --- | --- |
| `--locked` | A changed exported signature, contract or invariant that the lockfile does not record (`ContractChanged [E208]`), including one in an imported module. Without it, deleting a postcondition would still verify. |
| `--strict-all` | `unchecked fn`, which skips the overflow proofs. |
| `--deny-assumptions` | `assume` statements, which take a fact on trust. |
| `--deny-secret-exposure` | A kernel that reveals a `Secret<T>`. |
| Drift comparison | Hand edits to generated Rust, and Rust that was not rebuilt after a `.pf` change. |

The compiler repository is private for now. The workflow needs a `PROOFC_REPO_URL` repository variable and a `PROOFC_DEPLOY_KEY` secret (a deploy key that can only read the compiler repository), or `PROOFC_SRC_DIR` on a self-hosted runner. With neither a URL nor a source directory it fails, so a skipped proof never looks like a pass. Pull requests from forks get no secrets and fail for that reason. The compiler commit is pinned in the workflow: bump it in the same PR that regenerates the Rust.
