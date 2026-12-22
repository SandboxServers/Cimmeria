# proofc kernels

A proofc kernel is a small math or rule module whose contracts are proven by the Z3 solver and then compiled into checked-in Rust. Each kernel is three sibling files:

- `<name>.pf`: the source, with its contracts. Edit this one.
- `<name>.pf.lock`: a snapshot of the exported contracts a human has approved.
- `<name>.rs`: the generated Rust. Never edit it by hand.

The generated Rust depends only on the crate-local `proofc_prelude` module. Callers keep using ordinary Rust, and Cargo builds need neither `proofc` nor Z3. The proofs cover the kernel's full parameter ranges, not the code that calls it.

## Kernels

| Kernel | Used by | What the contracts prove |
| --- | --- | --- |
| [permissions_kernel.pf](../crates/commands/src/permissions_kernel.pf) | `AccessLevel::can_execute` | Ranks run from 0 to 4. A command runs exactly when the actor's rank is at least the required one, and that relation is reflexive, transitive, monotone in the actor and antitone in the requirement. |
| [ability_gate_kernel.pf](../crates/cell-catalog/src/ability_tree/gates/ability_gate_kernel.pf) | the level, spend, cost and trainer gates of `evaluate_train` | Each comparison matches its threshold. Branch credit and effective spend cannot wrap. Only a live trainer in reach passes both trainer gates. |
| [org_route_kernel.pf](../crates/entity/src/organization/org_route_kernel.pf) | `route_org_id` | Every `i32` id routes to exactly one of nowhere, the base or the squad registry, at the D-ORG05 boundaries. |
| [session_ticket_kernel.pf](../crates/auth/src/session_ticket_kernel.pf) | the SID, Phase 2 ticket and launch ticket expiry checks | A lifetime is expired exactly when the age has reached it, and stays expired. A launch ticket follows the unredeemed lifetime before redemption and the absolute and idle ones after. |

What the proofs do not cover:

- **Constants kept in Rust.** The lifetimes are passed in, and `session_expiry_tests.rs` checks they are whole seconds. The organization boundaries are written in the kernel and must match `MAX_ORG_ID` and `SQUAD_ORG_ID_MIN`.
- **Secret formatting.** `session_ticket_kernel.pf` also declares a `SealedTicket` that holds a `Secret<u64>`. `--deny-secret-exposure` rejects a kernel that reveals it. That it prints `[REDACTED]` comes from the generated wrapper and is checked by a unit test, not by Z3, and Rust code can still call `expose_secret`. No production path holds a `SealedTicket` yet.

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

The gate needs Python 3.11+, a `proofc` binary (0.11.0, the version pinned in the workflow) and `rustfmt`. It does not need Cargo.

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
