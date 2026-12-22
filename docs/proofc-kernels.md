# proofc kernels

A proofc kernel is a small math or rule module whose contracts are proven by the Z3 solver and then compiled into checked-in Rust. Each kernel is three sibling files:

- `<name>_kernel.pf`: the source, with its contracts. Edit this one.
- `<name>_kernel.pf.lock`: a snapshot of the exported contracts a human has approved.
- `<name>_kernel.rs`: the generated Rust. Never edit it by hand.

The generated Rust has no runtime dependencies beyond the crate-local `proofc_prelude` module. Callers keep using ordinary Rust, and Cargo builds need neither `proofc` nor Z3. The proofs cover the kernel's full parameter ranges, not the code that calls it.

## Kernels

| Crate | Kernel | What the contracts prove | Edge cases removed |
| --- | --- | --- | --- |
| `wire` | `wire_kernel.pf` | Game ticks are the exact quotient modulo 2^32. The container classes and capacities hold for every `i32` id. A passing length check means the bytes are inside the buffer. | `offset + length` overflowing in the WSTRING bounds check; a zero tick period reaching the division. |
| `game` | `progression_kernel.pf` | Level-ups never pass the cap or go backwards, and the points gained equal the levels gained. XP and point totals saturate. | Overflow when granting XP to a large total. |
| `base-session` | `base/rate_limit/rate_limit_kernel.pf` | A bucket never holds more than its burst. A refill credits exactly one token per whole period and keeps the remainder. The wait for the next token is never longer than one period. | `Instant + Duration` overflow on a huge refill period; a wait longer than the period when `now` is earlier than the last credit. |
| `base-crafting` | `base/crafting/crafting_kernel.pf` | Expertise stays in 0..=100. Spending points conserves them and never goes negative. Stack takes and merges never lose, create or overfill units. | Overflow in expertise gains, component counts, merge tests and grant totals. |
| `cell-interactions` | `cell/trade/trade_state_kernel.pf` | A trade opens only between two distinct, idle players in the same space and in range, with refusals in a fixed order. An accepted proposal version is always newer than the current one. Commit needs both sides confirmed. | Proposal version overflow at `i32::MAX`. |
| `cell-world` | `cell/combat/faction_kernel.pf` | Unknown factions are neutral, a faction is never hostile to itself, a pet is never hostile to players, and an override can only disarm an NPC against other NPCs. | A bad matrix cell turning a faction hostile to itself. |

`progression_kernel.pf`'s applied-science award (`compute_asp_after_level_up`) and `wire_kernel.pf`'s personal and organization vault predicates are proven and tested but have no production caller yet.

## Change a kernel

Edit the `.pf` file. If an exported signature, contract or invariant changes, get the change approved and then refresh the lockfile with `proofc lock`. Rebuild the Rust with the flags the gate uses:

```bash
proofc build crates/<crate>/src/<path>/<name>_kernel.pf \
  --strict-all --locked --deny-assumptions --emit-tests \
  --prelude crate::proofc_prelude \
  --prelude-out crates/<crate>/src/proofc_prelude.rs \
  --prelude-rng auto
```

A crate has one prelude, shared by all its kernels. Pass `--prelude-rng always` if any kernel in that crate uses `Rng<T>`, and `auto` otherwise. `--emit-tests` adds contract smoke tests to the generated `.rs`, which run under `cargo test`.

## Run the gate

The gate needs Python 3.11+, a `proofc` binary and `rustfmt`. It does not need Cargo.

```bash
python tools/verify-kernels.py               # prove every kernel and check for drift
python tools/verify-kernels.py --check-only  # proofs and lockfiles only
python tools/verify-kernels.py --json        # machine-readable summary
```

It looks for `proofc` in `--proofc PATH`, then `PROOFC_BIN`, then `PATH`. For every `*.pf` under `crates/` it:

1. requires the sibling `.pf.lock` and `.rs`;
2. runs `proofc check --strict-all --locked --deny-assumptions`;
3. rebuilds the Rust into a temporary directory and compares it, and the crate's prelude, with the committed files.

It also fails if a `*_kernel.rs` or `.pf.lock` has lost its `.pf` source.

## How CI enforces the contracts

[proofc-kernels.yml](../.github/workflows/proofc-kernels.yml) runs the gate on pull requests that touch a kernel, its lockfile, the generated Rust, a prelude, the gate script, the workflow or `rust-toolchain.toml`. Each flag closes one way of getting a weaker kernel past review:

| Flag or step | What it rejects |
| --- | --- |
| `--locked` | A changed exported signature, contract or invariant that the lockfile does not record (`ContractChanged [E208]`). Without it, deleting a postcondition would still verify. |
| `--strict-all` | `unchecked fn`, which skips the overflow proofs. |
| `--deny-assumptions` | `assume` statements, which take a fact on trust. |
| Drift comparison | Hand edits to generated Rust, and Rust that was not rebuilt after a `.pf` change. |

The compiler repository is private for now. The workflow needs a `PROOFC_REPO_URL` repository variable and a read-only `PROOFC_REPO_TOKEN` secret, or `PROOFC_SRC_DIR` on a self-hosted runner. With neither a URL nor a source directory it fails, so a skipped proof never looks like a pass. Pull requests from forks get no secrets and fail for that reason. The compiler commit is pinned in the workflow: bump it in the same PR that regenerates the Rust.
