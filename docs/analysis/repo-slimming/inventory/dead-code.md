# RS-06 dead-code scan

> **Type:** Reference (inventory)
> **Audience:** The orchestrator and the S7 removal packet (RS-50)
> **Companions:** [work packets](../work-packets.md), [dependency graph](deps.md), [ownership register](ownership.tsv)

Read-only inventory at HEAD `28c8c9019` (working tree). Nothing is removed here; removal is S7 (RS-50).

## Method

- `pwsh tools/build-lane/lane.ps1 cargo machete` (D-RS22, no nightly). The lane prints `status=failed exit=1` because machete exits 1 whenever it reports an unused dependency; the findings below are the result. The raw log is not committed.
- Orphan: a workspace crate that no other package depends on (any dependency kind), with no `[[bin]]`, no `src/main.rs`, no `src/bin/` and no `cdylib`. Scanned over every `Cargo.toml` in the worktree except `fuzz/`.
- Owner: `ownership.tsv` rows with state `open` or `unknown` whose prefix matches the crate manifest path (D-RS16). Verdict: `held: <campaigns>` when any such row exists, else `candidate`.

## Machete findings

Machete reported 55 crates and 111 unused dependency entries.

| Package | Manifest | Unused dependencies (machete) | Owner | Verdict |
|---|---|---|---|---|
| `cimmeria-admin-api` | `crates/admin-api/Cargo.toml` | `bytes`, `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-auth` | `crates/auth/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-base` | `crates/base/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-base-crafting` | `crates/base-crafting/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-base-methods` | `crates/base-methods/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-base-session` | `crates/base-session/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-base-world-entry` | `crates/base-world-entry/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-cell` | `crates/cell/Cargo.toml` | `cimmeria-workspace-hack` | npc-combat-v1-1 (open) | held: npc-combat-v1-1 |
| `cimmeria-cell-catalog` | `crates/cell-catalog/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-cell-chatter` | `crates/cell-chatter/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-cell-combat` | `crates/cell-combat/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-cell-console` | `crates/cell-console/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-cell-content` | `crates/cell-content/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-cell-cover` | `crates/cell-cover/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-cell-duel` | `crates/cell-duel/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-cell-effect-scripts` | `crates/cell-effect-scripts/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-cell-interactions` | `crates/cell-interactions/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-cell-methods` | `crates/cell-methods/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-cell-org` | `crates/cell-org/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-cell-pets` | `crates/cell-pets/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-cell-world` | `crates/cell-world/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-commands` | `crates/commands/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-common` | `crates/common/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-content-engine` | `crates/content-engine/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-cooked-pak` | `crates/cooked-pak/Cargo.toml` | `cimmeria-workspace-hack` | worldforge (open) | held: worldforge |
| `cimmeria-defs` | `crates/defs/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-discord` | `crates/discord/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-entity` | `crates/entity/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-game` | `crates/game/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-identity` | `crates/identity/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-lab-cli` | `crates/lab-cli/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-lab-mcp` | `crates/lab-mcp/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-launcher-engine` | `crates/launcher/desktop/engine/Cargo.toml` | `unrar` | npc-combat-master (open) | held: npc-combat-master |
| `cimmeria-mercury` | `crates/mercury/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-minigame` | `crates/minigame/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-names` | `crates/names/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-navmesh-extractor` | `crates/navmesh-extractor/Cargo.toml` | `cimmeria-workspace-hack` | worldforge (open) | held: worldforge |
| `cimmeria-observability` | `crates/observability/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-occluder` | `crates/occluder/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-patchset` | `crates/patchset/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-resources` | `crates/resources/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-server` | `crates/server/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-services` | `crates/services/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-supervisor` | `crates/supervisor/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-test-support` | `crates/test-support/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-upk` | `crates/upk/Cargo.toml` | `cimmeria-workspace-hack` | npc-combat-master (open); unmapped:kvf-integration (unknown) | held: npc-combat-master, unmapped:kvf-integration |
| `cimmeria-upk-objects` | `crates/upk-objects/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-wire` | `crates/wire/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-wire-log` | `crates/wire-log/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-wireclient` | `crates/wireclient/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |
| `cimmeria-workspace-hack` | `crates/workspace-hack/Cargo.toml` | `aws-lc-rs`, `base64-2b5c6dc72f624058`, `base64-3c51e837cfc5589a`, `byteorder`, `crc32fast`, `crossbeam-utils`, `crypto-common`, `digest-93f6ce9d446188ac`, `digest-a6292c17cd707f01`, `either`, `flate2`, `form_urlencoded`, `futures-channel`, `futures-core`, `futures-executor`, `futures-io`, `futures-sink`, `futures-util`, `hyper`, `hyper-util`, `indexmap`, `log`, `md-5`, `memchr`, `num-traits`, `once_cell`, `percent-encoding`, `rand`, `regex-automata`, `regex-syntax`, `reqwest`, `serde`, `serde_core`, `serde_json`, `sha2-93f6ce9d446188ac`, `sha2-a6292c17cd707f01`, `simd-adler32`, `slab`, `smallvec`, `sqlx-core`, `sqlx-postgres`, `subtle`, `sync_wrapper`, `thiserror`, `time`, `tokio`, `tokio-util`, `tower`, `tracing`, `tracing-core`, `typenum`, `zeroize`, `zlib-rs` | none (unowned) | not a finding (hakari) |
| `cimmeria-app` | `src-tauri/Cargo.toml` | `cimmeria-admin-api`, `serde` | none (unowned) | candidate |
| `cimmeria-content-editor` | `tools/ContentEditor/Cargo.toml` | `thiserror` | none (unowned) | candidate |
| `cimmeria-scene-editor` | `tools/SceneEditor/Cargo.toml` | `anyhow`, `thiserror`, `tokio` | worldforge (open) | held: worldforge |
| `cimmeria-spec-lint` | `tools/spec-lint/Cargo.toml` | `cimmeria-workspace-hack` | none (unowned) | not a finding (hakari) |

`cimmeria-workspace-hack` is reported for most crates. It is the hakari-managed feature-unification crate, so those entries are machete false positives; RS-50 must regenerate hakari, not delete the line. Its verdict follows the rule above.

`Cargo.lock` is owned by `npc-combat-master` and `npc-combat-v1-1` (`ownership.tsv`), so every dependency removal is `held` until they close.

## Orphan crates

| Package | Manifest | Dependents | Bin, cdylib | Owner | Verdict |
|---|---|---|---|---|---|
| `cimmeria-defs` | `crates/defs/Cargo.toml` | none | no | none (unowned) | candidate (orphan) |

Workspace crates with no dependents that are not orphans (bin target, so an entry point):

| Package | Manifest | Owner | Verdict |
|---|---|---|---|
| `cimmeria-app` | `src-tauri/Cargo.toml` | none (unowned) | not an orphan (bin) |
| `cimmeria-content-editor` | `tools/ContentEditor/Cargo.toml` | none (unowned) | not an orphan (bin) |
| `cimmeria-lab` | `crates/lab/Cargo.toml` | none (unowned) | not an orphan (bin) |
| `cimmeria-lab-cli` | `crates/lab-cli/Cargo.toml` | none (unowned) | not an orphan (bin) |
| `cimmeria-launcher-desktop` | `crates/launcher/desktop/shell/Cargo.toml` | npc-combat-master (open) | not an orphan (bin) |
| `cimmeria-navmesh-extractor` | `crates/navmesh-extractor/Cargo.toml` | worldforge (open) | not an orphan (bin) |
| `cimmeria-scene-editor` | `tools/SceneEditor/Cargo.toml` | worldforge (open) | not an orphan (bin) |
| `cimmeria-server` | `crates/server/Cargo.toml` | none (unowned) | not an orphan (bin) |
| `cimmeria-sgw-testhost` | `crates/sgw-testhost/Cargo.toml` | none (unowned) | not an orphan (bin) |
| `cimmeria-spec-lint` | `tools/spec-lint/Cargo.toml` | none (unowned) | not an orphan (bin) |
| `cimmeria-start32` | `crates/start32/Cargo.toml` | none (unowned) | not an orphan (bin) |
| `cimmeria-supervisor` | `crates/supervisor/Cargo.toml` | none (unowned) | not an orphan (bin) |
| `cimmeria-wireclient` | `crates/wireclient/Cargo.toml` | none (unowned) | not an orphan (bin) |

## Notes

- `cimmeria-launcher-desktop` and `cimmeria-launcher-engine` sit under `crates/launcher/desktop/`, outside the 63 root members in `deps.md`; machete scanned them, so they are included.
- Machete findings are not removal approvals. A `candidate` still needs the owner campaign to close or a new owner decision (RS-50).
