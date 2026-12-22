# proofc kernels

A proofc kernel is a small math or rule module whose contracts are proven by the Z3 solver and then compiled into checked-in Rust. Each kernel is three sibling files:

- `<name>_kernel.pf`: the source, with its contracts. Edit this one.
- `<name>_kernel.pf.lock`: a snapshot of the exported contracts a human has approved.
- `<name>_kernel.rs`: the generated Rust. Never edit it by hand.

The generated Rust has no runtime dependencies beyond the crate-local `proofc_prelude` module. Callers keep using ordinary Rust, and Cargo builds need neither `proofc` nor Z3. The proofs cover the kernel's full parameter ranges, not the code that calls it.

## Kernels

| Crate | Kernel | What the contracts prove | Edge cases removed |
| --- | --- | --- | --- |
| `entity` | `cell_entity/bandolier_kernel.pf` | Clamped ammo is in `[0, max(0, clip_size)]`. All five `AmmoSlot` stats are built from their own slot with `0 <= loaded <= capacity` and no out-of-bounds access. The ammo stat id is a checked add. | `clamp` panic when `clip_size < 0`; `i32` overflow on the stat id; a bandolier sync writing `cur > max` or a negative value to an ammo stat. |
| `entity` | `inventory_kernel.pf` | Bag slot counts stay in `[0, max(0, max_slots)]`. Crafting expertise stays in `[0, 100]`. | `clamp` panic on a negative `max_slots`; out-of-range expertise. |
| `entity` | `cell_entity/stat_buff_kernel.pf` | `min <= cur <= max` holds across buff apply, refit, restore and unshift. Shift deltas saturate. | A buff leaving `cur` outside its bounds; `i32` overflow in shift deltas; restore when `base_max < base_min`. |
| `entity` | `cell_entity/absorb_pool_kernel.pf` | Absorb room, release, spent and settle amounts are non-negative. A settle step conserves spent and remaining capacity. | Shield ledger overflow; returning more capacity than the stat holds; charging a pool past what remains. |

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
