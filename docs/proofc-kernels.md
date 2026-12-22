# proofc kernels

A proofc kernel is a small math or rule module whose contracts are proven by the Z3 solver and then compiled into checked-in Rust. Each kernel is three sibling files:

- `<name>.pf`: the source, with its contracts. Edit this one.
- `<name>.pf.lock`: a snapshot of the exported contracts a human has approved.
- `<name>.rs`: the generated Rust. Never edit it by hand.

The generated Rust depends only on the crate-local `proofc_prelude` module. Callers keep using ordinary Rust, and Cargo builds need neither `proofc` nor Z3. The proofs cover the kernel's full parameter ranges, not the code that calls it.

## Kernels

| Kernel | Used by | What the contracts prove |
| --- | --- | --- |
| [footer_kernel.pf](../crates/mercury/src/packet/footer_kernel.pf) | `parse_incoming` | For a datagram of any length and content, no read leaves the datagram. An accepted packet's body and footers account for every byte, each value is the little-endian number at its position, and its own sequence is inside the 28-bit space. A datagram is refused only for a named reason, and one of 15 bytes or more without ACKs is never called too short. |
| [fragment_seq_kernel.pf](../crates/mercury/src/packet/fragment_seq_kernel.pf) | `FragmentAssembler` | A fragment's index is below its total, the total is at most 64, and both land back on the packet's sequence and the bundle's end across the 28-bit wrap. Two bundles overlap exactly when they share a sequence number. A sequence is newer exactly when it is ahead by less than half the ring. |
| [ack_budget_kernel.pf](../crates/mercury/src/packet/ack_budget_kernel.pf) | `ack_budget`, `encrypted_len` | A packet that takes its full ACK budget encrypts to at most the 1472 bytes the client can read. The budget is the largest that does, up to 255. |

What the proofs do not cover:

- **Constants written in the kernels.** The flag bits, the 28-bit limit, 64 fragments and 1472 bytes must match the Rust constants. `footer_kernel_tests.rs` and the ACK budget tests check them.
- **ACK values.** The kernel refuses a packet with an out-of-range ACK, but the contract doesn't promise it, because a packet can hold up to 255 ACKs and a contract can range over at most 64 values. Tests compare it with the parser it replaced.
- **Encryption.** That padding and overhead have the sizes used here is checked against the real cipher by a unit test.

## Change a kernel

Edit the `.pf` file. If an exported signature, contract or invariant changes, get the change approved and then refresh the lockfile with `proofc lock`. Rebuild the Rust with the flags the gate uses:

```bash
proofc build crates/<crate>/src/<path>/<name>.pf \
  --strict-all --locked --deny-assumptions --deny-secret-exposure --emit-tests \
  --prelude crate::proofc_prelude \
  --prelude-out crates/<crate>/src/proofc_prelude.rs \
  --prelude-rng auto
```

A crate has one prelude, shared by all its kernels. Pass `--prelude-rng always` if any kernel in that crate uses `Rng<T>`, and `auto` otherwise. `--emit-tests` adds contract smoke tests to the generated `.rs`, which run under `cargo test`.

## Run the gate

The gate needs Python 3.11+, a `proofc` binary (0.15.0, the version pinned in the workflow) and `rustfmt`. It does not need Cargo.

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

## How CI enforces the contracts

[proofc-kernels.yml](../.github/workflows/proofc-kernels.yml) runs the gate on pull requests that touch a kernel, its lockfile, the generated Rust, a prelude, the gate script, the workflow or `rust-toolchain.toml`. Each flag closes one way of getting a weaker kernel past review:

| Flag or step | What it rejects |
| --- | --- |
| `--locked` | A changed exported signature, contract or invariant that the lockfile does not record (`ContractChanged [E208]`). Without it, deleting a postcondition would still verify. |
| `--strict-all` | `unchecked fn`, which skips the overflow proofs. |
| `--deny-assumptions` | `assume` statements, which take a fact on trust. |
| `--deny-secret-exposure` | A kernel that reveals a `Secret<T>`. |
| Drift comparison | Hand edits to generated Rust, and Rust that was not rebuilt after a `.pf` change. |

The compiler repository is private for now. The workflow needs a `PROOFC_REPO_URL` repository variable and a read-only `PROOFC_REPO_TOKEN` secret, or `PROOFC_SRC_DIR` on a self-hosted runner. With neither a URL nor a source directory it fails, so a skipped proof never looks like a pass. Pull requests from forks get no secrets and fail for that reason. The compiler commit is pinned in the workflow: bump it in the same PR that regenerates the Rust.
