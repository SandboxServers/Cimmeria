# HenType × Cimmeria: Verified Kernels & CI Performance Overview

**Branch:** `feat/hentype-verified-kernels`  
**Scope:** 21 formally verified kernels across 11 Cimmeria crates, a zero-Cargo verification gate, an interactive 60-second demo, and a 30-day GitHub Actions CI + hardware performance baseline.

---

## Executive Summary

Cimmeria already has strong Rust engineering practices (`clippy -D warnings`, `nextest`, `cargo-hakari`, live-DB transaction tests, and a thoughtful recent CI refactor). The remaining gap in any large, AI-assisted Rust codebase is **exhaustive arithmetic and invariant verification** — catching `i32`/`u64` overflows, `clamp(min, max)` panics when `min > max`, protocol wraparound bugs, and silent contract weakening *before* code ever enters a 15-minute merge queue.

On `feat/hentype-verified-kernels`, we piloted **HenType** (a small, Z3-backed contract language that compiles directly to plain, neutral, zero-dependency Rust) across **11 core Cimmeria crates**:

- **21 verified kernels / 118 verified functions / 2,821 Z3 SMT proofs** covering combat stats, shield absorption, reliable-UDP Mercury (`rto`, `rx_order`, `tx_ack`), Black Market auctions, player-to-player trade, vendor pricing, crafting, XP/leveling progression, rate limiting, wire bounds, and seeded random draws (Livewire boards, NPC wander pauses).
- **Zero lock-in, zero runtime overhead:** every `.pf` kernel compiles to clean, checked-in Rust (`*_kernel.rs`) formatted with `rustfmt --edition 2021`, passing `cargo clippy --all-targets -- -D warnings`, with **zero external runtime dependencies** and **zero meme/jargon identifiers in Rust output**.
- **Real `cimmeria-server` compiles and links cleanly**, with **4,655 `nextest` tests passing** across the 11 crates affected by Waves 1–6 (`0` failures).
- **9.4-second zero-Cargo verification gate:** `python tools/verify-kernels.py --check-only` verifies every kernel across the entire integer input space without invoking Cargo, Rust, or Postgres (~20× faster than GitHub's PR quick check and ~71× faster than a warm merge-queue run).

![HenType to Cimmeria Architecture Pipeline](figures/hentype-architecture-pipeline.svg)

---

## Why This Matters Specifically for an AI-Assisted Workflow

When coding agents (Claude, Codex, Gemini) write or refactor game-server logic, two failure modes dominate:

1. **Happy-path blind spots:** an agent writes a formula plus 4–5 unit tests that pass on small numbers (`+10`, `-5`, level `5`), leaving latent panics or silent wraparounds at extreme values (`i32::MAX`, `Duration::MAX`, `min > max`, `level = 0`, `version = i32::MAX`, `0x0FFF_FFFF -> 0`).
2. **Silent contract weakening:** when a check fails, an agent may loosen an assertion or add an unchecked assumption just to get a green exit code.

HenType closes both gaps in under a second:

| Failure Mode | How HenType Prevents It |
| --- | --- |
| Overflow / divide-by-zero / `clamp` panic | Z3 proves safety across **all 2³² / 2⁶⁴ inputs** at compile time (~0.6s per kernel). |
| Agent silently weakens a postcondition | `.pf.lock` hashes every exported signature, invariant, precondition, and postcondition; `--locked` fails with `ContractChanged [E208]` until a human refreshes the lock. |
| Agent uses escape hatches to bypass proofs | `--strict-all` rejects `unchecked fn` functions (`UncheckedForbidden [E209]`) and `--deny-assumptions` rejects unchecked assumptions (`AssumptionForbidden [E210]`). |
| Slow feedback loop on mistakes | `--agent-json` returns exact line/column spans, a concrete Z3 counterexample, and a safe fix hint in ~0.6s — letting an agent fix root causes before pushing to CI. |

---

## Real Bugs & Latent Hazards Caught in Cimmeria

During Waves 1–7, Z3 verification and boundary testing caught concrete bugs in existing production code as well as latent defense-in-depth gaps:

### Concrete Production Panics, Overflows & Logic Bugs Fixed
- **Rate Limiter (`crates/base-session/src/base/rate_limit/bucket.rs`):**
  - `until_next_token` panicked (`"overflow when adding duration to instant"`) on huge refill periods.
  - Zero refill periods never advanced `last_refill`, double-crediting elapsed time on every check.
  - Backward clock steps caused `until_next_token` to overshoot past one full refill period.
- **Reliable-UDP RTO (`crates/mercury/src/channel/rto.rs`):**
  - `Rto::new` panicked when `config.initial_srtt * 3` overflowed `Duration`.
  - `as u64` casts in `on_sample` silently truncated durations above `u64::MAX` ns.
  - `min > max` ignored the configured ceiling (`max`), returning `min` instead.
  - Eliminated `unreachable!("rttvar must be Some whenever srtt is Some")` and two `.expect(...)` calls by construction.
- **Player XP Grant (`crates/game/src/player.rs`):**
  - `PlayerState::grant_xp` used unchecked `self.xp += amount` (panics in debug, wraps in release on `u64` overflow). Now proven saturating.
- **Combat Stats & Level Scaling (`crates/entity/src/stats/stat.rs`, `stat_list.rs`):**
  - Unchecked `cur + delta`, `cur - old`, `level - 1`, and `per_level * (level - 1)` `i32` overflows, plus `clamp(min, max)` panics when `min > max`.
- **Bandolier & Inventory Clamping (`crates/entity/src/cell_entity/bandolier.rs`, `inventory.rs`):**
  - `clamp(0, clip_size)` / `clamp(0, max_slots)` panics if `clip_size < 0` or `max_slots < 0`, plus unchecked `AMMO_SLOT_1 + slot_id`.
- **Crafting Expertise & Stack Merge (`crates/base-crafting/src/base/crafting/`):**
  - Fixed `i32` overflow prior to `[0, 100]` expertise clamping and SQL stack merge-check overflow.
- **Vendor Sell Negative Prices (`crates/base-methods/src/base/world_entry/methods/vendor/sell/mod.rs`):**
  - Negative list prices previously reduced payouts on other lines or moved items to buyback unpaid; now explicitly refused.
- **Trade Proposal Version Overflow (`crates/cell-interactions/src/cell/trade/state.rs`):**
  - `version + 1` at `i32::MAX` panicked/wrapped; now capped and cleanly refused.
- **NPC Wander Pause (`crates/cell-combat/src/cell/service/npc_ai/wander.rs`):**
  - NaN or infinite `wander_*_dwell_secs` pass the Postgres CHECK (`NaN > 0.0` is true there) and panicked the AI tick in `random_range`; the pause is now drawn in whole milliseconds from proven bounds.

### Defense-in-Depth Hardening Proven Across All Inputs
- **Trade Cash Conservation (`trade/execute/swap.rs`):** `atomic_swap` now proves exact zero-sum naquadah conservation (`p1_final + p2_final == p1_balance + p2_balance`) and rejects negative offers or `i32::MAX` recipient overflows *before* touching any inventory rows.
- **Trade Wire-Frame DoS Bounds (`crates/entity/src/trade.rs`):** replaced `args.len() < *offset + N` (wraps near `usize::MAX`) and saturating remaining-byte checks with a proven `items_offset + item_count * 8 + 5 <= buf_len` gate before `Vec::with_capacity`.
- **Mercury 28-Bit Modular Sequencing (`rx_order.rs`, `ack.rs`):** proved wraparound at `0x0FFF_FFFF -> 0`, bounded receive-window indexing, `highest_acked` monotonicity, and saturated millisecond telemetry fields.
- **Faction Reaction Matrix (`crates/cell-world/src/cell/combat/`):** verified all 1,936 XML faction cells and exhaustively tested all 65,536 pairs across 6 aggression override settings, plus a non-positive max-HP guard preventing `NaN`/infinity health percentages.
- **Black Market Auction Escrow (`black_market/`):** proved refusal precedence, buyout cap exemption, `i64::MAX` bid saturation, self-raise effective balance, wallet debit, outbid refund, and seller payout conservation end-to-end across `validate.rs`, `wire/mod.rs`, `bid.rs`, and `settle.rs`.

---

## Verified Kernel Inventory (21 Kernels Across 11 Crates)

The figures on this page are a snapshot of Waves 1–6 (19 kernels); the table includes Wave 7.

![Cimmeria Verified Kernel Coverage and 30-Day CI Comparison](figures/hentype-ci-and-coverage.svg)

| Wave | Crate | Kernel | Scenes | Z3 Checks | What It Proves |
| --- | --- | --- | ---: | ---: | --- |
| 1 | `entity` | `crates/entity/src/stats/stat_kernel.pf` | 6 | 76 | `StatBounds` `min <= cur <= max`, saturating delta, non-negative level scaling |
| 1 | `entity` | `crates/entity/src/cell_entity/bandolier_kernel.pf` | 2 | 16 | Safe `[0, max(0, clip_size)]` ammo clamp, checked ammo stat ID |
| 1 | `entity` | `crates/entity/src/inventory_kernel.pf` | 2 | 17 | Safe bag slot clamp `[0, max(0, max_slots)]`, expertise `[0, 100]` |
| 1 | `cell-combat` | `crates/cell-combat/src/cell/combat/damage/absorb_kernel.pf` | 2 | 46 | Exact 3-pool shield drain conservation (`left + absorbed == incoming`) |
| 2 | `entity` | `crates/entity/src/cell_entity/stat_buff_kernel.pf` | 5 | 123 | `WidenedBounds` invariant across buff shift, refit, unshift, baseline restore |
| 2 | `entity` | `crates/entity/src/cell_entity/absorb_pool_kernel.pf` | 4 | 93 | Non-negative shield room/release/spent and exact settlement conservation |
| 3 | `mercury` | `crates/mercury/src/channel/rto_kernel.pf` | 6 | 133 | Exact unbounded-int RFC 6298 smoothing across all `u64` ns, clamped backoff |
| 3/6 | `base-methods` | `crates/base-methods/src/base/world_entry/methods/black_market/black_market_kernel.pf` | 14 | 368 | Auction tiers, min bid +5%, refusal order, buyout cap, bid debit & settlement |
| 3 | `game` | `crates/game/src/progression_kernel.pf` | 6 | 233 | Saturating XP, bounded-loop level-50 cap (`decreases`), TP & ASP awards |
| 4 | `mercury` | `crates/mercury/src/channel/rx_order_kernel.pf` | 7 | 281 | 28-bit modular RX window classification, wraparound, stall-warn cadence |
| 4 | `base-methods` | `crates/base-methods/src/base/world_entry/methods/trade/execute/trade_swap_kernel.pf` | 4 | 118 | Zero-sum trade cash swap, `i32::MAX` overflow refusal, negative parking slots |
| 4 | `base-crafting` | `crates/base-crafting/src/base/crafting/crafting_kernel.pf` | 11 | 147 | Expertise clamp, saturating ASP grant, conservative spend, stack/alloy/queue |
| 4 | `entity` | `crates/entity/src/trade_wire_kernel.pf` | 5 | 69 | Overflow-free wire bounds (`offset + count * 8 + 5 <= buf_len`), lock decode |
| 5 | `mercury` | `crates/mercury/src/channel/tx_ack_kernel.pf` | 6 | 202 | 28-bit modular ACK ordering, `highest_acked` monotonicity, TX-hole cadence |
| 5 | `base-methods` | `crates/base-methods/src/base/world_entry/methods/vendor/vendor_kernel.pf` | 6 | 85 | Vendor qty caps, line/total cost overflow safety, cash debit & sell credit |
| 5 | `cell-world` | `crates/cell-world/src/cell/combat/faction_kernel.pf` | 7 | 249 | 1,936-cell faction matrix, aggression precedence, non-positive max-HP guard |
| 5 | `wire` | `crates/wire/src/wire_kernel.pf` | 9 | 186 | Game-clock tick wraparound, container capacity/membership, WSTRING bounds |
| 6 | `base-session` | `crates/base-session/src/base/rate_limit/rate_limit_kernel.pf` | 5 | 137 | `BucketLevel` `tokens <= burst`, exact ns refill, debit, notify, next-token cap |
| 6 | `cell-interactions` | `crates/cell-interactions/src/cell/trade/trade_state_kernel.pf` | 5 | 197 | Trade admission precedence, `i32::MAX` version cap, lock reset, dual-confirm |
| 7 | `minigame` | `crates/minigame/src/minigame/games/livewire/livewire_rng_kernel.pf` | 5 | 22 | Seeded timer, wire-variant, table-index and depth draws inside their bounds |
| 7 | `cell-combat` | `crates/cell-combat/src/cell/service/npc_ai/wander_dwell_kernel.pf` | 1 | 23 | Seeded wander pause in `[min, max(min, max)]` with a 500 ms floor |
| **Total** | **11 crates** | **21 kernels** | **118** | **2,821** | **0 unchecked · 0 assumptions · 0 drift** |

---

## 30-Day GitHub CI & Hardware Baseline Findings

We audited live GitHub Actions data for `SandboxServers/Cimmeria` over 30 days (`2026-11-21` → `2026-12-21`: **3,701 runs across 41 workflows**, **723 `ci` runs** consuming **8,149 runner-minutes**) alongside local Windows workstation baselines (`Ryzen 9 5900X 12c/24t`, `64 GB`, `Samsung 990 PRO NVMe`). Full details live in [`docs/ci-performance-baseline.md`](ci-performance-baseline.md).

### What Is Already Working Well
- **Your 12-14 CI refactor paid off immediately:** moving `cargo llvm-cov` to nightly `coverage.yml` and splitting slow live-DB + lab-chaos jobs cut merge-queue wall-clock p50 from **20.7 min (W2) → 12.0 min (W4)** (and **11.1 min warm** on the current config).

### Top Remaining Bottlenecks (Data-Backed)
1. **Merge-queue failure rate (18.1% over 30 days; 27.3% in W4):** PR pushes (`pr_quick`, 3.0 min p50) run `fmt` and `clippy` but **no Rust tests or formal checks**. As a result, 36 of 199 full merge-queue runs failed 10–15 minutes into the job (26.4 runner-min each); 16 of the 29 affected PRs required real code fixes.
2. **Cache eviction & 20-hour stale windows:** the repo cache sits at **10.59 GB against GitHub's 10 GB cap** (~4.0 GB is launcher caches). When caches evict or `Cargo.lock` bumps (e.g., Dependabot), `cargo build` jumps from **198 s → 518 s (+5.3 min)** on 53 runs and `clippy` jumps from **104 s → 275 s (+2.8 min)** on 61 runs because caches only save on nightly runs.
3. **Fixed 198 s floor in `live_db_slow`:** every single one of the 37 recorded runs took 197–199 s (likely a fixed timeout/sleep or serial wait worth inspecting).

### Concrete Wins (Ranked)
1. **Add a zero-Cargo HenType PR gate (`python tools/verify-kernels.py`):** runs in **~9–22 seconds** on every PR push with no Rust toolchain, Cargo cache, or Postgres — catching kernel math bugs and weakened contracts before the merge queue.
2. **Save `rust-cache` when `Cargo.lock` or `rust-toolchain.toml` changes** (not only at nightly) and **trim launcher caches under the 10 GB repo limit** (~5.3 min saved per cold merge-queue run, ~2.8 min per stale PR check).
3. **Re-enable the self-hosted runner pool for the main build job once stabilized** (historically 6–9 min vs. 17.5 min hosted).

---

## What Adoption Looks Like (Low-Friction Options)

Nothing here forces an all-or-nothing rewrite. Cimmeria can adopt as little or as much as makes sense:

- **Level 0 — Methodology only:** keep ordinary Rust, adopt the CI cache + PR-gate recommendations from [`docs/ci-performance-baseline.md`](ci-performance-baseline.md), and cherry-pick the real bugfixes found in `bucket.rs`, `rto.rs`, `player.rs`, `stat.rs`, `bandolier.rs`, `crafting/`, and `sell/mod.rs`.
- **Level 1 — Opt-in verified kernels for critical math/protocol/economy code:** keep `.pf` + `.pf.lock` + generated `.rs` co-located only on high-risk modules (stats, combat shields, Mercury framing/RTO, economy/trade/Black Market, rate limiting) with a 15-second zero-Cargo PR gate (`tools/verify-kernels.py`). Generated `.rs` stays checked-in and collapsed in GitHub PR diffs via `.gitattributes` (`linguist-generated=true`).
- **Level 2 — Dedicated zero-dependency `cimmeria-kernels` leaf crate (stretch):** move pure verified kernels into one tiny dependency-free crate so kernel iteration never triggers C++ Recast/Detour rebuilds.

*(Note: this PoC branch was cut from a local `origin/main` snapshot from October 2026 before the December CI refactor; if you want to pull any subset into current `main`, we can rebase cleanly onto latest `origin/main`.)*

---

## Try the 60-Second Live Demo

Both tools are stdlib-only Python and strictly **read-only** (mutations run only in temporary directories):

```bash
# Interactive 4-act demo (verify all 21 kernels, trigger an overflow counterexample in 0.6s,
# block a weakened postcondition via .pf.lock, and block unchecked/assume escape hatches):
python tools/demo-proofc.py --pause

# Fast zero-Cargo verification + generated-Rust drift gate:
python tools/verify-kernels.py
python tools/verify-kernels.py --check-only
```

See also:
- [`docs/proofc-kernels.md`](proofc-kernels.md) — regeneration commands and kernel catalog
- [`docs/ci-performance-baseline.md`](ci-performance-baseline.md) — full 30-day GitHub Actions + hardware audit
