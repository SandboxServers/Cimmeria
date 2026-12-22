# proofc kernels

A proofc kernel is a small math or rule module whose contracts are proven by the Z3 solver and then compiled into checked-in Rust. Each kernel is three sibling files:

- `<name>_kernel.pf`: the source, with its contracts. Edit this one.
- `<name>_kernel.pf.lock`: a snapshot of the exported contracts a human has approved.
- `<name>_kernel.rs`: the generated Rust. Never edit it by hand.

The generated Rust has no runtime dependencies beyond the crate-local `proofc_prelude` module. Callers keep using ordinary Rust, and Cargo builds need neither `proofc` nor Z3. The proofs cover the kernel's full parameter ranges, not the code that calls it.

## Kernels

| Crate | Kernel | What the contracts prove | Edge cases removed |
| --- | --- | --- | --- |
| `cell-combat` | `cell/combat/damage/absorb_kernel.pf` | Draining the three shield pools never goes negative, incoming damage equals leftover plus absorbed, and the per-pool drains add up to the total absorbed. | Shield drain overflow; absorbing more than the incoming damage; losing or inventing damage across pools. |
| `cell-combat` | `cell/service/npc_ai/wander_dwell_kernel.pf` | A wander pause is drawn from `[min_ms, max(min_ms, max_ms)]` with a 500 ms floor, for every seed and every pair of bounds. | `random_range` panic in the NPC AI tick on a NaN or infinite dwell column, which the `entity_templates` CHECK lets through. |
| `minigame` | `minigame/games/livewire/livewire_rng_kernel.pf` | Seeded Livewire board draws stay in bounds: timer formula, wire suffix in `[1, 4]`, table index `< len`, wire depth in `[min, max)` from a generator whose bounds never change. | `random_range` panic when `min >= max`; `len - 1` underflow on an empty table (neither is reachable with the current constants). |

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
