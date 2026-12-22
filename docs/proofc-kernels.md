# proofc kernels

A proofc kernel is a small math or rule module whose contracts are proven by the Z3 solver and then compiled into checked-in Rust. Each kernel is three sibling files:

- `<name>.pf`: the source, with its contracts. Edit this one.
- `<name>.pf.lock`: a snapshot of the exported contracts a human has approved.
- `<name>.rs`: the generated Rust. Never edit it by hand.

The generated Rust has no runtime dependencies beyond the crate-local `proofc_prelude` module. Callers keep using ordinary Rust, and Cargo builds need neither `proofc` nor Z3. The proofs cover the kernel's full parameter ranges, not the code that calls it.

## Kernels

All four are in `crates/base-methods/src/base/world_entry/methods/economy/`.

| Kernel | Imports | What the contracts prove | Edge cases removed |
| --- | --- | --- | --- |
| `economy_types.pf` | none | A debit never overdraws, and the new balance plus the amount is the old one. A credit is the exact sum or nothing. | Negative amounts that would turn a debit into a credit; a wallet passing `i32::MAX`. |
| `black_market_kernel.pf` | none | Listing tiers and time-left buckets match their thresholds. A later bid is above the standing one. An accepted bid is affordable and never charges more than was offered. Escrow moves conserve cash. | Overflow in the next minimum bid and in a self-raise; an over-bid buyout charging more than the buyout price. |
| `trade_swap_kernel.pf` | `economy_types` | A cash exchange leaves both wallets non-negative with the same total. Refusals come in a fixed order. Parked items never share a slot. | A wallet passing `i32::MAX` on receipt; a negative offer draining the partner. |
| `vendor_kernel.pf` | `economy_types` | Line quantities and prices are exact products or nothing. A running total is the exact sum or nothing. | Overflow in quantity, price and total; a negative list price lowering a sale's total. |

The vendor handlers also call `debit_naquadah` and `credit_naquadah` from `economy_types` directly, so the vendor and the trade share one debit rule and one credit rule. The Black Market works in `i64` and imports nothing.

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
  --strict-all --locked --deny-assumptions --emit-tests \
  --prelude crate::proofc_prelude \
  --prelude-out crates/<crate>/src/proofc_prelude.rs \
  --prelude-rng auto
```

After a change to `economy_types.pf`, re-lock and rebuild it first, then each kernel that imports it.

A crate has one prelude, shared by all its kernels. Pass `--prelude-rng always` if any kernel in that crate uses `Rng<T>`, and `auto` otherwise. `--emit-tests` adds contract smoke tests to the generated `.rs`, which run under `cargo test`.

## Run the gate

The gate needs Python 3.11+, a `proofc` binary (0.8.0 or the version pinned in the workflow) and `rustfmt`. It does not need Cargo.

```bash
python tools/verify-kernels.py               # prove every kernel and check for drift
python tools/verify-kernels.py --check-only  # proofs and lockfiles only
python tools/verify-kernels.py --json        # machine-readable summary
```

It looks for `proofc` in `--proofc PATH`, then `PROOFC_BIN`, then `PATH`. For every `*.pf` under `crates/` it:

1. requires the sibling `.pf.lock` and `.rs`;
2. runs `proofc check --strict-all --locked --deny-assumptions`;
3. rebuilds the Rust into a temporary directory and compares it, and the crate's prelude, with the committed files.

It also fails if generated Rust or a `.pf.lock` has lost its `.pf` source.

## How CI enforces the contracts

[proofc-kernels.yml](../.github/workflows/proofc-kernels.yml) runs the gate on pull requests that touch a kernel, its lockfile, the generated Rust, a prelude, the gate script, the workflow or `rust-toolchain.toml`. Each flag closes one way of getting a weaker kernel past review:

| Flag or step | What it rejects |
| --- | --- |
| `--locked` | A changed exported signature, contract or invariant that the lockfile does not record (`ContractChanged [E208]`), including one in an imported module. Without it, deleting a postcondition would still verify. |
| `--strict-all` | `unchecked fn`, which skips the overflow proofs. |
| `--deny-assumptions` | `assume` statements, which take a fact on trust. |
| Drift comparison | Hand edits to generated Rust, and Rust that was not rebuilt after a `.pf` change. |

The compiler repository is private for now. The workflow needs a `PROOFC_REPO_URL` repository variable and a read-only `PROOFC_REPO_TOKEN` secret, or `PROOFC_SRC_DIR` on a self-hosted runner. With neither a URL nor a source directory it fails, so a skipped proof never looks like a pass. Pull requests from forks get no secrets and fail for that reason. The compiler commit is pinned in the workflow: bump it in the same PR that regenerates the Rust.
