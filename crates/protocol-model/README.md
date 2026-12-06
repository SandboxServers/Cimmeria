# cimmeria-protocol-model

The typed protocol model: the Mercury messages and the entity classes the
client and the server share, each method with its wire index, arguments and
evidence. It is read from `entities/defs/` (the `.def` files) and checked
against `cimmeria_wire::names`, so the two parsers cannot drift apart. The
wire crate itself is unchanged.

| Module | What it holds |
|---|---|
| `def` | `read_def`: one `.def` XML document into a `DefFile` (parent, interfaces, methods, properties) |
| `build` | `build(defs_dir)`: flattens each class's parent chain and interfaces into its method lists |
| `evidence` | `load_evidence` and `apply`: the `evidence.toml` index that marks methods and messages as verified |
| `render` | `export`: the `protocol.json` and the Markdown pages |
| `bin/protocol-export` | the export binary (below) |

Every list is in wire-index order. All types derive `Debug`, `Clone`,
`PartialEq`, `Eq` and `serde::Serialize`.

`Direction` follows the wire: `cimmeria_wire::names::client_msg_name` (ClientInterface) is `ServerToClient`, `server_msg_name` (ServerInterface) is `ClientToServer`.

## Export

```
cargo run -p cimmeria-protocol-model --bin protocol-export -- --out target/protocol-export
```

`--defs` and `--evidence` override the defaults (`entities/defs/` and this
crate's `evidence.toml`). The binary writes `protocol.json` and the Markdown
pages under `pages/`. CI's build-and-test job runs it and uploads the
directory as the `protocol-export` artifact; see
[docs/protocol/README.md](../../docs/protocol/README.md#generated-export).

## Evidence

`evidence.toml` lists only what `docs/protocol/client-verified-wire-formats.md`
verifies against the client binary (Ghidra, with pcap). Every other method or message stays
`Unverified`. A key that names no model entry is reported on stderr, not
applied.
