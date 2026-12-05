# RS-05 dependency graph and repo-path reads

Read-only inventory, written by `.claude/state/rs-05/build_deps.py` from the workspace manifests at HEAD `28c8c9019` (working tree). Feeds RS-02 (campaign mapping), RS-07 and RS-09.

## Method

- Members come from the root `Cargo.toml` `[workspace] members` (63 entries, no globs).
- Each member's `[dependencies]`, `[dev-dependencies]`, `[build-dependencies]` and `[target.*]` tables are read with `tomllib`. A dependency counts when it has `path =` or `workspace = true` with a path in `[workspace.dependencies]`. `workspace-hack` is skipped.
- Proposed repo by path: `launcher` for `crates/launcher*`, `crates/client-telemetry` and `crates/client-*` crates that build a `cdylib` (client-patches); `lab` for `crates/lab*`; `tools` for `tools/`; `server` for the rest. Crates a `launcher` crate depends on (and that are not launcher) are `shared`.

## Workspace members

| Member dir | Package | Proposed repo | Workspace-crate dependencies (kind) |
|---|---|---|---|
| `crates/common` | `cimmeria-common` | server | cimmeria-workspace-hack (dependencies) |
| `crates/mercury` | `cimmeria-mercury` | server | cimmeria-common (dependencies); cimmeria-observability (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-mercury (dev-dependencies); cimmeria-observability (dev-dependencies) |
| `crates/defs` | `cimmeria-defs` | server | cimmeria-common (dependencies); cimmeria-workspace-hack (dependencies) |
| `crates/entity` | `cimmeria-entity` | server | cimmeria-common (dependencies); cimmeria-workspace-hack (dependencies) |
| `crates/game` | `cimmeria-game` | server | cimmeria-common (dependencies); cimmeria-workspace-hack (dependencies) |
| `crates/content-engine` | `cimmeria-content-engine` | server | cimmeria-common (dependencies); cimmeria-entity (dependencies); cimmeria-names (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies) |
| `crates/services` | `cimmeria-services` | server | cimmeria-common (dependencies); cimmeria-auth (dependencies); cimmeria-wire (dependencies); cimmeria-wire-log (dependencies); cimmeria-resources (dependencies); cimmeria-cell-catalog (dependencies); cimmeria-minigame (dependencies); cimmeria-base-session (dependencies); cimmeria-base-methods (dependencies); cimmeria-cell-world (dependencies); cimmeria-base (dependencies); cimmeria-cell-combat (dependencies); cimmeria-cell-content (dependencies); cimmeria-cell-interactions (dependencies); cimmeria-cell-console (dependencies); cimmeria-cell-methods (dependencies); cimmeria-cell (dependencies); cimmeria-cell-pets (dependencies); cimmeria-cell-duel (dependencies); cimmeria-cell-chatter (dependencies); cimmeria-cell-org (dependencies); cimmeria-cell-effect-scripts (dependencies); cimmeria-base-crafting (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-cell (dev-dependencies); cimmeria-cell-content (dev-dependencies); cimmeria-mercury (dev-dependencies); cimmeria-test-support (dev-dependencies); cimmeria-base-session (dev-dependencies); cimmeria-content-engine (dev-dependencies); cimmeria-entity (dev-dependencies); cimmeria-base-world-entry (dev-dependencies); cimmeria-cell-interactions (dev-dependencies) |
| `crates/admin-api` | `cimmeria-admin-api` | server | cimmeria-services (dependencies); cimmeria-resources (dependencies); cimmeria-cooked-pak (dependencies); cimmeria-observability (dependencies); cimmeria-names (dependencies); cimmeria-wire (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-resources (dev-dependencies); cimmeria-observability (dev-dependencies) |
| `crates/commands` | `cimmeria-commands` | server | cimmeria-common (dependencies); cimmeria-workspace-hack (dependencies) |
| `crates/server` | `cimmeria-server` | server | cimmeria-admin-api (dependencies); cimmeria-common (dependencies); cimmeria-discord (dependencies); cimmeria-entity (dependencies); cimmeria-identity (dependencies); cimmeria-lab-mcp (dependencies); cimmeria-observability (dependencies); cimmeria-services (dependencies); cimmeria-workspace-hack (dependencies) |
| `crates/supervisor` | `cimmeria-supervisor` | server | cimmeria-workspace-hack (dependencies) |
| `crates/launcher-core` | `cimmeria-launcher-core` | launcher | cimmeria-client-launch (dependencies); cimmeria-patchset (dependencies); cimmeria-cooked-pak (dependencies) |
| `crates/workspace-hack` | `cimmeria-workspace-hack` | server | none |
| `src-tauri` | `cimmeria-app` | server | cimmeria-common (dependencies); cimmeria-services (dependencies); cimmeria-admin-api (dependencies) |
| `tools/ContentEditor` | `cimmeria-content-editor` | tools | none |
| `tools/SceneEditor` | `cimmeria-scene-editor` | tools | cimmeria-upk (dependencies); cimmeria-upk-objects (dependencies) |
| `tools/spec-lint` | `cimmeria-spec-lint` | tools | cimmeria-workspace-hack (dependencies) |
| `crates/upk` | `cimmeria-upk` | server | cimmeria-workspace-hack (dependencies) |
| `crates/upk-objects` | `cimmeria-upk-objects` | server | cimmeria-upk (dependencies); cimmeria-workspace-hack (dependencies) |
| `crates/navmesh-extractor` | `cimmeria-navmesh-extractor` | server | cimmeria-upk (dependencies); cimmeria-upk-objects (dependencies); cimmeria-occluder (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-upk (dev-dependencies); cimmeria-navmesh-extractor (dev-dependencies) |
| `crates/occluder` | `cimmeria-occluder` | server | cimmeria-workspace-hack (dependencies) |
| `crates/wireclient` | `cimmeria-wireclient` | server | cimmeria-common (dependencies); cimmeria-mercury (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-services (dev-dependencies); cimmeria-test-support (dev-dependencies); cimmeria-wire (dev-dependencies) |
| `crates/discord` | `cimmeria-discord` | server | cimmeria-observability (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-observability (dev-dependencies) |
| `crates/client-telemetry` | `cimmeria-client-telemetry` | launcher | cimmeria-client-hookgate (dependencies) |
| `crates/observability` | `cimmeria-observability` | server | cimmeria-workspace-hack (dependencies) |
| `crates/lab-mcp` | `cimmeria-lab-mcp` | lab | cimmeria-services (dependencies); cimmeria-admin-api (dependencies); cimmeria-names (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies) |
| `crates/lab-cli` | `cimmeria-lab-cli` | lab | cimmeria-workspace-hack (dependencies) |
| `crates/lab` | `cimmeria-lab` | lab | cimmeria-client-launch (dependencies); cimmeria-minigame (dev-dependencies) |
| `crates/client-launch` | `cimmeria-client-launch` | shared | none |
| `crates/start32` | `cimmeria-start32` | server | cimmeria-client-launch (dependencies) |
| `crates/patchset` | `cimmeria-patchset` | shared | cimmeria-upk (dependencies); cimmeria-workspace-hack (dependencies) |
| `crates/test-support` | `cimmeria-test-support` | server | cimmeria-mercury (dependencies); cimmeria-workspace-hack (dependencies) |
| `crates/resources` | `cimmeria-resources` | server | cimmeria-wire (dependencies); cimmeria-names (dependencies); cimmeria-cooked-pak (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-entity (dev-dependencies); cimmeria-test-support (dev-dependencies) |
| `crates/auth` | `cimmeria-auth` | server | cimmeria-common (dependencies); cimmeria-discord (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies) |
| `crates/wire` | `cimmeria-wire` | server | cimmeria-common (dependencies); cimmeria-entity (dependencies); cimmeria-mercury (dependencies); cimmeria-game (dependencies); cimmeria-patch-wire (dependencies); cimmeria-observability (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies) |
| `crates/wire-log` | `cimmeria-wire-log` | server | cimmeria-wire (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-entity (dev-dependencies) |
| `crates/cell-cover` | `cimmeria-cell-cover` | server | cimmeria-common (dependencies); cimmeria-entity (dependencies); cimmeria-observability (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies) |
| `crates/cell-catalog` | `cimmeria-cell-catalog` | server | cimmeria-wire (dependencies); cimmeria-common (dependencies); cimmeria-entity (dependencies); cimmeria-names (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies) |
| `crates/names` | `cimmeria-names` | server | cimmeria-entity (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies) |
| `crates/minigame` | `cimmeria-minigame` | server | cimmeria-wire (dependencies); cimmeria-discord (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies) |
| `crates/base-session` | `cimmeria-base-session` | server | cimmeria-wire (dependencies); cimmeria-cell-catalog (dependencies); cimmeria-resources (dependencies); cimmeria-common (dependencies); cimmeria-entity (dependencies); cimmeria-names (dependencies); cimmeria-mercury (dependencies); cimmeria-discord (dependencies); cimmeria-observability (dependencies); cimmeria-identity (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies); cimmeria-observability (dev-dependencies); cimmeria-resources (dev-dependencies) |
| `crates/cell-world` | `cimmeria-cell-world` | server | cimmeria-wire (dependencies); cimmeria-cell-catalog (dependencies); cimmeria-cell-cover (dependencies); cimmeria-content-engine (dependencies); cimmeria-occluder (dependencies); cimmeria-commands (dependencies); cimmeria-mercury (dependencies); cimmeria-common (dependencies); cimmeria-discord (dependencies); cimmeria-entity (dependencies); cimmeria-names (dependencies); cimmeria-observability (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-observability (dev-dependencies); cimmeria-test-support (dev-dependencies); cimmeria-cell-cover (dev-dependencies) |
| `crates/base-methods` | `cimmeria-base-methods` | server | cimmeria-base-session (dependencies); cimmeria-wire (dependencies); cimmeria-cell-catalog (dependencies); cimmeria-resources (dependencies); cimmeria-entity (dependencies); cimmeria-game (dependencies); cimmeria-mercury (dependencies); cimmeria-discord (dependencies); cimmeria-names (dependencies); cimmeria-observability (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies); cimmeria-base-session (dev-dependencies); cimmeria-base-crafting (dev-dependencies) |
| `crates/base-world-entry` | `cimmeria-base-world-entry` | server | cimmeria-base-methods (dependencies); cimmeria-base-session (dependencies); cimmeria-wire (dependencies); cimmeria-wire-log (dependencies); cimmeria-minigame (dependencies); cimmeria-auth (dependencies); cimmeria-entity (dependencies); cimmeria-common (dependencies); cimmeria-names (dependencies); cimmeria-mercury (dependencies); cimmeria-discord (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies); cimmeria-minigame (dev-dependencies); cimmeria-base-session (dev-dependencies); cimmeria-base-crafting (dev-dependencies); cimmeria-base-methods (dev-dependencies); cimmeria-resources (dev-dependencies) |
| `crates/cell-combat` | `cimmeria-cell-combat` | server | cimmeria-cell-world (dependencies); cimmeria-cell-catalog (dependencies); cimmeria-wire (dependencies); cimmeria-common (dependencies); cimmeria-entity (dependencies); cimmeria-names (dependencies); cimmeria-observability (dependencies); cimmeria-discord (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-observability (dev-dependencies); cimmeria-cell-duel (dev-dependencies); cimmeria-cell-effect-scripts (dev-dependencies); cimmeria-test-support (dev-dependencies); cimmeria-cell-world (dev-dependencies); cimmeria-occluder (dev-dependencies) |
| `crates/base` | `cimmeria-base` | server | cimmeria-base-world-entry (dependencies); cimmeria-base-session (dependencies); cimmeria-base-methods (dependencies); cimmeria-wire (dependencies); cimmeria-wire-log (dependencies); cimmeria-minigame (dependencies); cimmeria-auth (dependencies); cimmeria-resources (dependencies); cimmeria-common (dependencies); cimmeria-entity (dependencies); cimmeria-names (dependencies); cimmeria-game (dependencies); cimmeria-mercury (dependencies); cimmeria-discord (dependencies); cimmeria-observability (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-mercury (dev-dependencies); cimmeria-test-support (dev-dependencies); cimmeria-base-session (dev-dependencies); cimmeria-base-crafting (dev-dependencies); cimmeria-observability (dev-dependencies); cimmeria-cooked-pak (dev-dependencies) |
| `crates/base-crafting` | `cimmeria-base-crafting` | server | cimmeria-base-session (dependencies); cimmeria-wire (dependencies); cimmeria-cell-catalog (dependencies); cimmeria-resources (dependencies); cimmeria-entity (dependencies); cimmeria-names (dependencies); cimmeria-mercury (dependencies); cimmeria-observability (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies); cimmeria-base-session (dev-dependencies); cimmeria-observability (dev-dependencies) |
| `crates/cell-content` | `cimmeria-cell-content` | server | cimmeria-cell-combat (dependencies); cimmeria-cell-world (dependencies); cimmeria-cell-catalog (dependencies); cimmeria-wire (dependencies); cimmeria-content-engine (dependencies); cimmeria-common (dependencies); cimmeria-entity (dependencies); cimmeria-observability (dependencies); cimmeria-discord (dependencies); cimmeria-names (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-cell-effect-scripts (dev-dependencies); cimmeria-test-support (dev-dependencies); cimmeria-cell-world (dev-dependencies); cimmeria-cell-combat (dev-dependencies); cimmeria-mercury (dev-dependencies) |
| `crates/cell-interactions` | `cimmeria-cell-interactions` | server | cimmeria-cell-content (dependencies); cimmeria-cell-combat (dependencies); cimmeria-cell-world (dependencies); cimmeria-cell-catalog (dependencies); cimmeria-wire (dependencies); cimmeria-content-engine (dependencies); cimmeria-entity (dependencies); cimmeria-names (dependencies); cimmeria-observability (dependencies); cimmeria-discord (dependencies); cimmeria-resources (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-resources (dev-dependencies); cimmeria-test-support (dev-dependencies); cimmeria-cell-world (dev-dependencies); cimmeria-common (dev-dependencies); cimmeria-cell-content (dev-dependencies) |
| `crates/cell-console` | `cimmeria-cell-console` | server | cimmeria-cell-interactions (dependencies); cimmeria-cell-content (dependencies); cimmeria-cell-combat (dependencies); cimmeria-cell-world (dependencies); cimmeria-wire (dependencies); cimmeria-content-engine (dependencies); cimmeria-common (dependencies); cimmeria-entity (dependencies); cimmeria-names (dependencies); cimmeria-resources (dependencies); cimmeria-discord (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies); cimmeria-cell-catalog (dev-dependencies); cimmeria-cell-world (dev-dependencies); cimmeria-cell-duel (dev-dependencies); cimmeria-resources (dev-dependencies) |
| `crates/cell-methods` | `cimmeria-cell-methods` | server | cimmeria-cell-interactions (dependencies); cimmeria-cell-content (dependencies); cimmeria-cell-combat (dependencies); cimmeria-cell-world (dependencies); cimmeria-cell-catalog (dependencies); cimmeria-wire (dependencies); cimmeria-content-engine (dependencies); cimmeria-entity (dependencies); cimmeria-names (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies); cimmeria-cell-world (dev-dependencies); cimmeria-cell-combat (dev-dependencies); cimmeria-common (dev-dependencies) |
| `crates/cell-pets` | `cimmeria-cell-pets` | server | cimmeria-cell-world (dependencies); cimmeria-cell-combat (dependencies); cimmeria-cell-content (dependencies); cimmeria-wire (dependencies); cimmeria-content-engine (dependencies); cimmeria-entity (dependencies); cimmeria-names (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies); cimmeria-cell-world (dev-dependencies); cimmeria-cell-combat (dev-dependencies) |
| `crates/cell-duel` | `cimmeria-cell-duel` | server | cimmeria-cell-world (dependencies); cimmeria-wire (dependencies); cimmeria-common (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies); cimmeria-cell-world (dev-dependencies); cimmeria-content-engine (dev-dependencies); cimmeria-entity (dev-dependencies) |
| `crates/cell-chatter` | `cimmeria-cell-chatter` | server | cimmeria-cell-world (dependencies); cimmeria-cell-catalog (dependencies); cimmeria-wire (dependencies); cimmeria-common (dependencies); cimmeria-entity (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies); cimmeria-cell-world (dev-dependencies); cimmeria-names (dev-dependencies) |
| `crates/cell-org` | `cimmeria-cell-org` | server | cimmeria-cell-world (dependencies); cimmeria-cell-interactions (dependencies); cimmeria-wire (dependencies); cimmeria-entity (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies); cimmeria-cell-world (dev-dependencies); cimmeria-content-engine (dev-dependencies) |
| `crates/cell-effect-scripts` | `cimmeria-cell-effect-scripts` | server | cimmeria-cell-world (dependencies); cimmeria-cell-catalog (dependencies); cimmeria-entity (dependencies); cimmeria-wire (dependencies); cimmeria-names (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies); cimmeria-cell-world (dev-dependencies) |
| `crates/cell` | `cimmeria-cell` | server | cimmeria-cell-methods (dependencies); cimmeria-cell-console (dependencies); cimmeria-cell-interactions (dependencies); cimmeria-cell-content (dependencies); cimmeria-cell-combat (dependencies); cimmeria-cell-world (dependencies); cimmeria-cell-catalog (dependencies); cimmeria-resources (dependencies); cimmeria-wire (dependencies); cimmeria-content-engine (dependencies); cimmeria-common (dependencies); cimmeria-entity (dependencies); cimmeria-names (dependencies); cimmeria-observability (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-resources (dev-dependencies); cimmeria-cell-effect-scripts (dev-dependencies); cimmeria-test-support (dev-dependencies); cimmeria-cell-world (dev-dependencies); cimmeria-cell-combat (dev-dependencies); cimmeria-cell-content (dev-dependencies); cimmeria-cell-console (dev-dependencies); cimmeria-cell-pets (dev-dependencies); cimmeria-cell-duel (dev-dependencies); cimmeria-cell-org (dev-dependencies); cimmeria-occluder (dev-dependencies) |
| `crates/patch-wire` | `cimmeria-patch-wire` | shared | none |
| `crates/client-patches` | `cimmeria-client-patches` | launcher | cimmeria-patch-wire (dependencies); cimmeria-client-hookgate (dependencies) |
| `crates/client-hookgate` | `cimmeria-client-hookgate` | shared | none |
| `crates/cooked-pak` | `cimmeria-cooked-pak` | shared | cimmeria-workspace-hack (dependencies) |
| `crates/sgw-testhost` | `cimmeria-sgw-testhost` | server | cimmeria-client-launch (dev-dependencies (cfg(windows))); cimmeria-client-patches (dev-dependencies (cfg(windows))); cimmeria-client-telemetry (dev-dependencies (cfg(windows))) |
| `crates/identity` | `cimmeria-identity` | server | cimmeria-auth (dependencies); cimmeria-common (dependencies); cimmeria-workspace-hack (dependencies); cimmeria-test-support (dev-dependencies) |

Member count: 63. Non-member path dependencies: none.

## Shared crates

Crates a `launcher` crate depends on, relabelled `shared`: `cimmeria-client-hookgate`, `cimmeria-client-launch`, `cimmeria-cooked-pak`, `cimmeria-patch-wire`, `cimmeria-patchset`.

## Cross-repo edges

Every workspace edge whose two ends have different proposed repos (workspace-hack excluded).

| From | To | From repo | To repo | Kind |
|---|---|---|---|---|
| `cimmeria-admin-api` | `cimmeria-cooked-pak` | server | shared | dependencies |
| `cimmeria-base` | `cimmeria-cooked-pak` | server | shared | dev-dependencies |
| `cimmeria-client-patches` | `cimmeria-client-hookgate` | launcher | shared | dependencies |
| `cimmeria-client-patches` | `cimmeria-patch-wire` | launcher | shared | dependencies |
| `cimmeria-client-telemetry` | `cimmeria-client-hookgate` | launcher | shared | dependencies |
| `cimmeria-lab` | `cimmeria-client-launch` | lab | shared | dependencies |
| `cimmeria-lab` | `cimmeria-minigame` | lab | server | dev-dependencies |
| `cimmeria-lab-mcp` | `cimmeria-admin-api` | lab | server | dependencies |
| `cimmeria-lab-mcp` | `cimmeria-names` | lab | server | dependencies |
| `cimmeria-lab-mcp` | `cimmeria-services` | lab | server | dependencies |
| `cimmeria-lab-mcp` | `cimmeria-test-support` | lab | server | dev-dependencies |
| `cimmeria-launcher-core` | `cimmeria-client-launch` | launcher | shared | dependencies |
| `cimmeria-launcher-core` | `cimmeria-cooked-pak` | launcher | shared | dependencies |
| `cimmeria-launcher-core` | `cimmeria-patchset` | launcher | shared | dependencies |
| `cimmeria-patchset` | `cimmeria-upk` | shared | server | dependencies |
| `cimmeria-resources` | `cimmeria-cooked-pak` | server | shared | dependencies |
| `cimmeria-server` | `cimmeria-lab-mcp` | server | lab | dependencies |
| `cimmeria-sgw-testhost` | `cimmeria-client-launch` | server | shared | dev-dependencies (cfg(windows)) |
| `cimmeria-sgw-testhost` | `cimmeria-client-patches` | server | launcher | dev-dependencies (cfg(windows)) |
| `cimmeria-sgw-testhost` | `cimmeria-client-telemetry` | server | launcher | dev-dependencies (cfg(windows)) |
| `cimmeria-start32` | `cimmeria-client-launch` | server | shared | dependencies |
| `cimmeria-wire` | `cimmeria-patch-wire` | server | shared | dependencies |
| `cimmeria-scene-editor` | `cimmeria-upk` | tools | server | dependencies |
| `cimmeria-scene-editor` | `cimmeria-upk-objects` | tools | server | dependencies |

## Four known edges

| Edge | Status | Evidence |
|---|---|---|
| `cimmeria-launcher-core` -> `cimmeria-cooked-pak` | listed | cimmeria-launcher-core -> cimmeria-cooked-pak (dependencies); repos launcher -> shared |
| `cimmeria-launcher-core` -> `cimmeria-client-launch` | listed | cimmeria-launcher-core -> cimmeria-client-launch (dependencies); repos launcher -> shared |
| `cimmeria-launcher-core` -> `cimmeria-patchset` | listed | cimmeria-launcher-core -> cimmeria-patchset (dependencies); repos launcher -> shared |
| `cimmeria-app` -> `cimmeria-common` | listed | cimmeria-app -> cimmeria-common (dependencies); repos server -> server |
| `cimmeria-app` -> `cimmeria-services` | listed | cimmeria-app -> cimmeria-services (dependencies); repos server -> server |
| `cimmeria-lab-cli` -> `cimmeria-workspace-hack` | missing | workspace-hack is skipped by step 2, so the edge is not recorded |
| `cimmeria-lab-mcp` -> `cimmeria-services` | listed | cimmeria-lab-mcp -> cimmeria-services (dependencies); repos lab -> server |
| `cimmeria-lab-mcp` -> `cimmeria-admin-api` | listed | cimmeria-lab-mcp -> cimmeria-admin-api (dependencies); repos lab -> server |

Notes on the four edges:

- The Tauri app is `src-tauri/` (package `cimmeria-app`). Step 3 puts it in `server`, and `common`/`services` are `server` or `shared`, so these edges are listed but are not cross-repo under the path rule. The decisions coder should decide whether the app belongs with `launcher` (`crates/launcher/desktop/shell` is not a workspace member).
- `lab-cli` to `workspace-hack` is excluded by step 2 (workspace-hack is skipped), so it is reported missing by design.
- Repo-path rows group by the first two path segments, so `crates/launcher` includes `crates/launcher/desktop/` (not a workspace member).

## Repo-path reads (F12)

Counts are `git grep -c -F` line counts over `crates`, per file. `../../` is the relative-path read pattern; `CARGO_MANIFEST_DIR` is the compile-time manifest read.

- `../../` lines: 425
- `CARGO_MANIFEST_DIR` lines: 242
- Upper bound: 667 (both patterns summed: every `../../` line plus every `CARGO_MANIFEST_DIR` line in any file). It is not comparable to study F12's 107, which counts only reads of db, data, docs, entities and tools from outside the crate.
- Narrower measure: 236 `.rs` lines in 165 files match `\.\./\.\./(\.\./)*(db|data|docs|entities|tools)/` under `crates` (`crates/lab` 30, `crates/resources` 42).

| Crate folder | `../../` | `CARGO_MANIFEST_DIR` | Total |
|---|---|---|---|
| `crates/launcher` | 115 | 8 | 123 |
| `crates/resources` | 44 | 65 | 109 |
| `crates/lab` | 39 | 14 | 53 |
| `crates/cell-world` | 33 | 17 | 50 |
| `crates/cell` | 25 | 16 | 41 |
| `crates/patchset` | 19 | 22 | 41 |
| `crates/entity` | 28 | 9 | 37 |
| `crates/wire` | 13 | 15 | 28 |
| `crates/navmesh-extractor` | 9 | 15 | 24 |
| `crates/cell-combat` | 11 | 6 | 17 |
| `crates/base-session` | 7 | 6 | 13 |
| `crates/base` | 10 | 1 | 11 |
| `crates/minigame` | 11 | 0 | 11 |
| `crates/content-engine` | 0 | 11 | 11 |
| `crates/server` | 6 | 4 | 10 |
| `crates/client-patches` | 8 | 0 | 8 |
| `crates/base-world-entry` | 7 | 0 | 7 |
| `crates/cell-content` | 5 | 2 | 7 |
| `crates/admin-api` | 2 | 4 | 6 |
| `crates/client-telemetry` | 5 | 1 | 6 |
| `crates/lab-cli` | 1 | 5 | 6 |
| `crates/launcher-core` | 4 | 2 | 6 |
| `crates/cell-catalog` | 3 | 2 | 5 |
| `crates/cell-console` | 3 | 2 | 5 |
| `crates/cell-interactions` | 3 | 2 | 5 |
| `crates/identity` | 5 | 0 | 5 |
| `crates/wireclient` | 0 | 4 | 4 |
| `crates/cell-effect-scripts` | 3 | 0 | 3 |
| `crates/mercury` | 2 | 1 | 3 |
| `crates/base-crafting` | 1 | 1 | 2 |
| `crates/services` | 0 | 2 | 2 |
| `crates/client-launch` | 1 | 0 | 1 |
| `crates/discord` | 1 | 0 | 1 |
| `crates/observability` | 1 | 0 | 1 |
| `crates/cell-duel` | 0 | 1 | 1 |
| `crates/defs` | 0 | 1 | 1 |
| `crates/names` | 0 | 1 | 1 |
| `crates/patch-wire` | 0 | 1 | 1 |
| `crates/test-support` | 0 | 1 | 1 |

Top 10 files by total count:

| File | Count |
|---|---|
| `crates/launcher/desktop/docs/privacy-inventory.md` | 38 |
| `crates/launcher/desktop/docs/release.md` | 15 |
| `crates/entity/src/navigation/tests/mod.rs` | 10 |
| `crates/base/src/base/smoke_tests.rs` | 9 |
| `crates/entity/build.rs` | 8 |
| `crates/navmesh-extractor/README.md` | 8 |
| `crates/patchset/src/ihpet_world_map_tests.rs` | 8 |
| `crates/resources/src/base/resources/tests/mission_additions_castle_repeatable_q1.rs` | 8 |
| `crates/entity/tests/castle_navmesh.rs` | 7 |
| `crates/launcher/desktop/README.md` | 7 |
