# proofc kernels in Cimmeria

proofc kernels are small, formally verified math and rule modules that Cimmeria compiles into checked-in Rust. Each kernel is a `.pf` source file plus a `.pf.lock` contract snapshot and a generated `.rs` file. The generated Rust has **zero runtime dependencies** beyond the crate-local `proofc_prelude` (when a kernel uses refined types). Callers keep using ordinary Rust; Z3 proves the invariants before that Rust is accepted.

The point is to take overflow, clamp panics, and conservation bugs out of the combat, inventory, network, auction, and progression paths. Unit tests sample a few inputs. A verified kernel is checked against the full integer range of its parameters.

## Verified kernels

| Wave | Crate | File | Proven invariants | Bugs / edge cases eliminated |
| --- | --- | --- | --- | --- |
| 1 | `entity` | `crates/entity/src/stats/stat_kernel.pf` | `StatBounds` keeps `min <= cur <= max`. `normalize_bounds`, `set_current`, `change_stat`, `set_max`, `set_min`, and `scale_stat_max` restore that invariant. `scale_stat_max` is non-negative. | `i32` overflow on `cur + delta`, `cur - old`, `level - 1`, and `per_level * (level - 1)`. `clamp(min, max)` panic when `min > max`. Level-0 scaling that shrank max below the archetype base (#107). |
| 1, 8 | `entity` | `crates/entity/src/cell_entity/bandolier_kernel.pf` | `clamp_ammo` returns a value in `[0, max(0, clip_size)]`. `ammo_stat_id` uses checked add. `ammo_slot_table` builds all five `AmmoSlot` stats from fixed `[i32; 5]` inputs with `0 <= loaded <= capacity` in every slot, each slot read from its own index, and no out-of-bounds access. | `clamp(0, clip_size)` panic when `clip_size < 0`. `i32` overflow on `AMMO_SLOT_1 + slot_id`. A bandolier sync writing `cur > max` or a negative `cur`/`max` to an ammo stat. |
| 2 | `entity` | `crates/entity/src/inventory_kernel.pf` | Bag slots clamp into `[0, max(0, max_slots)]`. Crafting expertise clamps into `[0, 100]`. | Negative `max_slots` making `clamp` panic. Expertise values outside the discipline range. |
| 2 | `entity` | `crates/entity/src/cell_entity/stat_buff_kernel.pf` | `WidenedBounds` keeps `min <= cur <= max` across apply, refit, restore, and unshift. Shift deltas are saturating. | Buff apply/remove leaving `cur` outside bounds. `i32` overflow on bound-shift subtraction. Restore when `base_max < base_min`. |
| 2 | `entity` | `crates/entity/src/cell_entity/absorb_pool_kernel.pf` | Absorb room, release, spent, and settle amounts are non-negative. `settle_pool_step` conserves spent and remaining capacity. | Shield ledger overflow. Returning more capacity than the stat holds. Charging a pool past its remaining amount. |
| 2 | `cell-combat` | `crates/cell-combat/src/cell/combat/damage/absorb_kernel.pf` | `drain_step` and `drain_three_pools` keep leftover damage and absorbed amounts non-negative. Incoming damage equals leftover plus absorbed. Per-pool drains sum to total absorbed. | Shield drain overflow. Absorbing more than incoming damage. Losing or inventing damage across the three shield pools. |
| 3 | `mercury` | `crates/mercury/src/channel/rto_kernel.pf` | `RtoBounds` keeps `min_ns <= rto_ns <= max_ns`. RFC 6298 first-sample, exact unbounded-int smoothing, `SRTT + 4 * RTTVAR`, and exponential backoff stay inside the configured clamp. | `Duration` panic on `initial_srtt * 3` overflow. Silent `as u64` wraparound past `u64::MAX` ns. `min > max` ignoring the ceiling. Eliminates `unreachable!` on split `srtt`/`rttvar` options. |
| 3 | `base-methods` | `crates/base-methods/src/base/world_entry/methods/black_market/black_market_kernel.pf` | Auction length tiers map to 12/24/48/72/96 hours. Next bid is at least +1 and saturates at `i64::MAX`. Listing prices, cap, buyout charge, and bid refusal order match the auction rules. | 5% increment overflow. Buyout rejected because the next minimum bid passed the buyout price. Zero or inverted listing prices. Bid accepted after expiry. |
| 3 | `game` | `crates/game/src/progression_kernel.pf` | XP add saturates at `u64::MAX`. Level-ups stop at 50. Training points increase by levels gained and saturate at `u32::MAX`. ASP awards follow level delta without wrapping `i32`. | XP wrap on grant. Level 51. Training-point overflow. ASP `i32` overflow when applying per-level awards. |
| 4 | `mercury` | `crates/mercury/src/channel/rx_order_kernel.pf` | `mask_seq`, `advance_seq`, and `seq_offset` compute exact 28-bit modular values `< 2^28`. `classify_rx_packet` proves exact `Duplicate`/`InOrder`/`OutOfWindow`/`BufferAt` bounds and stall-warn cadence. | 28-bit sequence wraparound off-by-one (`0x0FFF_FFFF -> 0`). Unbounded window slot indexing. `stalled_ms` `as u64` wraparound. |
| 4 | `base-methods` | `crates/base-methods/src/base/world_entry/methods/trade/execute/trade_swap_kernel.pf` | `settle_trade_cash` proves exact zero-sum naquadah conservation (`p1_final + p2_final == p1_balance + p2_balance`), non-negative wallets, and `i32::MAX` overflow refusal. `compute_park_sentinel` proves strictly negative, distinct parking slots. | Negative offer acceptance inside `atomic_swap`. Recipient `i32::MAX` overflow before item moves. Parking sentinel overflow/collision. |
| 4 | `base-crafting` | `crates/base-crafting/src/base/crafting/crafting_kernel.pf` | Expertise clamps into `[0, 100]` without overflow; ASP grants saturate in `[0, i32::MAX]`; ASP spends conserve points and forbid overdraft/negative cost; craft/stack/alloy/kit/paradigm/research/queue bounds proven. | Overflow before expertise clamping. SQL merge-check stack overflow. Negative cost minting and tier underflow. |
| 4 | `entity` | `crates/entity/src/trade_wire_kernel.pf` | `has_bytes`, `proposal_tail_bytes`, and `validate_proposal_frame` prove `items_offset + item_count * 8 + 5 <= buf_len` without integer wrap. `decode_lock_state` classifies `{0, 1, 2}`. | `usize` wraparound in `*offset + N` bounds checks. Hostile `count = u32::MAX` `Vec::with_capacity` DoS/OOM. |
| 5 | `mercury` | `crates/mercury/src/channel/tx_ack_kernel.pf` | Exact 28-bit modular ACK ordering (`seq_mod_leq`, `seq_mod_lt`), `highest_acked` monotonicity across wraparound, TX-hole eligibility, and stall-warn cadence. | `stalled_ms`/`open_ms` `as u64` wraparound. 28-bit ACK wraparound regressions. `SEQUENCE_MASK` drift. |
| 5 | `base-methods` | `crates/base-methods/src/base/world_entry/methods/vendor/vendor_kernel.pf` | Purchase quantity caps `[1, max_qty]`, overflow-free line quantity/cost multiplication, running total accumulation, conservative cash debit (`new + cost == balance`), and overflow-free sell payout credit. | Negative sell prices reducing/skipping payouts. `i32` overflow in line totals, repair/recharge sums, and balance credits. |
| 5 | `cell-world` | `crates/cell-world/src/cell/combat/faction_kernel.pf` | Full faction reaction matrix (unknown -> neutral, same-faction & World Objects friendly, directional hostility), aggression override precedence, and non-positive health max guard. | Division-by-zero/NaN health percentages on non-positive max HP. Friendly-fire / override-precedence regressions across all 65,536 faction pairs. |
| 5 | `wire` | `crates/wire/src/wire_kernel.pf` | `elapsed_ms_to_ticks` proves divide-by-zero safety and exact `(elapsed_ms / tick_period_ms) % 2^32`; container ID classification & `bag_max_slots` bounds `[0, 100]`; overflow-free WSTRING `has_bytes`. | Zero tick-period divide-by-zero. Unknown container slot bounds. WSTRING slice-bound overflow. |
| 6 | `base-session` | `crates/base-session/src/base/rate_limit/rate_limit_kernel.pf` | `BucketLevel` enforces `tokens <= burst <= u32::MAX`; exact integer-nanosecond token refill (`advance_ns == gained * period <= elapsed`), debit without underflow, notify cadence, and `until_next_token_ns <= period`. | Zero-period double-crediting. `until_next_token` instant-addition panic on huge periods. Backward-clock overshoot past one refill period. |
| 6 | `cell-interactions` | `crates/cell-interactions/src/cell/trade/trade_state_kernel.pf` | Exact `begin_trade_admission` refusal precedence, strictly monotonic `expected_proposal_version` capped at `i32::MAX`, mandatory lock reset to `NONE` on proposal edit, and dual `LockedAndConfirmed` gate. | `version + 1` overflow/panic at `i32::MAX`. Unsynchronized lock states across trade confirmation. |
| 7 | `minigame` | `crates/minigame/src/minigame/games/livewire/livewire_rng_kernel.pf` | Seeded `Rng<T>` draws for the Livewire board: timer formula (enum draw), wire variant in `[1, 3]`, table index `< len`, and wire depth in `[min, max)` from a generator whose bounds never change. | `random_range(min..max)` panic when `min >= max`. `items.len() - 1` underflow on an empty table. (Neither is reachable with today's constants.) |
| 7 | `cell-combat` | `crates/cell-combat/src/cell/service/npc_ai/wander_dwell_kernel.pf` | `roll_dwell_ms` draws a wander pause in `[min_ms, max(min_ms, max_ms)]` with a 500 ms floor, for every seed and every pair of bounds. | `random_range` panic in the AI tick on NaN or infinite dwell columns, which the `entity_templates` CHECK lets through. |

## Regenerate a kernel

After editing a `.pf` file, refresh the lockfile only when a human has approved a contract change, then rebuild the checked-in Rust:

```bash
proofc lock crates/entity/src/stats/stat_kernel.pf
proofc build crates/entity/src/stats/stat_kernel.pf --strict-all --locked --deny-assumptions --emit-tests --prelude crate::proofc_prelude \
  --prelude-out crates/entity/src/proofc_prelude.rs
```

Use the same flags for every kernel. `--emit-tests` writes the generated contract smoke tests into the `.rs` file. `--prelude crate::proofc_prelude` keeps `ContractError` shared inside the crate.

Do not hand-edit generated `.rs` files. The header marks them `DO NOT EDIT`.

## Run the gate and the demo

The verification gate needs Python 3.11+, a `proofc` binary and, for the drift check, `rustfmt`. It does **not** need Cargo.

```bash
python tools/verify-kernels.py
python tools/verify-kernels.py --check-only
python tools/verify-kernels.py --json
python tools/demo-proofc.py
```

`verify-kernels.py` discovers every `*.pf` under `crates/`, requires the sibling `.pf.lock` and `.rs`, runs `proofc check --strict-all --locked --deny-assumptions --agent-json`, and unless `--check-only` is set rebuilds each kernel with `--no-rustc` to a temp file and compares the result, including `proofc_prelude.rs`, against the checked-in files. It also fails when a `*_kernel.rs` or `.pf.lock` has lost its `.pf` source. Exit status is 0 only when every kernel verifies and generated Rust is in sync.

Binary lookup order: `--proofc PATH`, then `PROOFC_BIN`, then `proofc` on `PATH`.

`demo-proofc.py` is a read-only walkthrough. It verifies the live kernels, then mutates **temporary copies** of `stat_kernel.pf` to show an overflow counterexample, a lockfile rejection, and `unchecked fn` / `assume` policy failures. Pass `--pause` to wait for Enter between acts.

## CI

[proofc-kernels.yml](../.github/workflows/proofc-kernels.yml) runs the gate on PRs that touch a kernel, its lockfile, the generated Rust or the prelude. The compiler repo is private for now, so the workflow needs a `PROOFC_REPO_URL` repository variable and a read-only `PROOFC_REPO_TOKEN` secret, and it fails if the URL is missing. The compiler commit is pinned in the workflow; bump it in the same PR that regenerates the Rust.

## Why `.pf.lock` and `--strict-all --locked` matter

An AI-assisted PR can keep a kernel compiling while quietly weakening a postcondition. Dropping `ensures result >= 0` from `scale_stat_max` still lets `proofc check` succeed, because the remaining clauses can be true of a negative result. The `.pf.lock` file stores hashes of every exported signature, `requires`, `ensures`, invariant, and refined type. `--locked` (also implied by `--strict-all`) fails that edit with `ContractChanged [E208]` until a human refreshes the snapshot with `proofc lock`.

`--strict-all` also rejects `unchecked fn` (`UncheckedForbidden [E209]`), which would skip overflow proofs. `--deny-assumptions` rejects `assume` statements (`AssumptionForbidden [E210]`). Together with the drift check, the gate keeps Cimmeria kernels fully verified and keeps the committed Rust identical to what the current compiler emits.
