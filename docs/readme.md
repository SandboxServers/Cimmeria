# Cimmeria Documentation

**Cimmeria** is a server emulator for *Stargate Worlds* (SGW), the cancelled MMO built on BigWorld Technology and Unreal Engine 3 by Cheyenne Mountain Entertainment (CME). The active server is a Rust workspace under [`crates/`](../crates/); these docs cover its architecture, the wire protocol, game-system internals, the reverse-engineering work that informs both, and the operational runbooks for running it.

The emulator is **playable today**: players can log in, enter the world, interact with NPCs, run quests, and engage in combat. See the [project README](../README.md) for the high-level status snapshot.

---

## New Developer Start Here

If you've just cloned the repo, walk through these in order:

1. **[../README.md](../README.md)** — project overview and current status.
2. **[guides/getting-started.md](guides/getting-started.md)** — first-time setup tutorial: prerequisites, `setup.ps1`, verifying the server is up, connecting the client.
3. **[building.md](building.md)** — how to build and run the Rust server, including the CI checks.
4. **[../CLAUDE.md](../CLAUDE.md)** — the short core every agent session loads: repo invariants, the top project rules, the build lane, and links to the pre-PR checklist ([agents/pre-pr-checks.md](agents/pre-pr-checks.md)).
5. **[../TESTING.md](../TESTING.md)** — test types, picker for which to use when, gotchas mined from PR reviews.
6. **[connection-flow.md](connection-flow.md)** — end-to-end login + world entry. Once you've followed it through, the architecture starts to make sense.
7. **[how-sgw-works.md](how-sgw-works.md)** — BigWorld, CME, and how the pieces fit together.
8. **[troubleshooting.md](troubleshooting.md)** — common first-day problems. Bookmark for when something breaks.

Want to start contributing? Read **[../CONTRIBUTING.md](../CONTRIBUTING.md)** — it covers contribution scope, where to find an approachable first issue, and the difference between content-chain work (no RE required) and protocol work (RE required).

---

## Quick Stats

| Metric | Count |
|--------|-------|
| Event_NetOut messages (client to server) | 253 |
| Event_NetIn messages (server to client) | 167 |
| Total cataloged network messages | 420 |
| Event-to-.def mapping coverage | ~98% |
| Entity types | 18 |
| Interfaces | 18 |
| Named functions in sgw.exe | 101,909 (60.6%) |
| Remaining unnamed functions | ~66,330 |
| Python game logic scripts | 164 |
| Database rows (game data) | 112,626 |
| Abilities / Items / Missions / Effects | 1,887 / 6,060 / 1,041 / 3,217 |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Documentation files | <!-- gen:docs-md-count -->2,762<!-- /gen:docs-md-count --> (`find docs -name '*.md' \| wc -l`) |
| Rust tests (`#[test]` / `#[tokio::test]`) | <!-- gen:tests-total -->19,118<!-- /gen:tests-total --> across <!-- gen:tests-files -->3,220<!-- /gen:tests-files --> files (<!-- gen:tests-ci-gated -->16,160<!-- /gen:tests-ci-gated --> gated in CI) |
| Live-DB regression guards | <!-- gen:tests-live-db -->3,026<!-- /gen:tests-live-db --> |
| End-to-end PL/pgSQL smoke scripts | 3 |

## Document Map

### Top-Level Documents

| Document | Description |
|----------|-------------|
| [How SGW Works](how-sgw-works.md) | Technology overview -- BigWorld, CME, and how the pieces fit together |
| [Client Tools](client-tools.md) | Launcher, editor mode, debug tools available in the client |
| [Building the Server](building.md) | How to build and run the Cimmeria server emulator |
| [proofc Kernels](proofc-kernels.md) | Formally verified math and rule modules: what each one proves, how to regenerate the Rust, and the CI proof gate |
| [Container Distribution](operations/container.md) | `docker run` the published `ghcr.io/sandboxservers/cimmeria-server` image — env reference, volume layout, reset workflow |
| [Colo Auto-Update Deployment](operations/colo-deploy.md) | Self-maintaining single-host deploy: Watchtower auto-pulls `latest-prerelease`; the database persists on a named volume. Game stack [`docker/compose.yml`](../docker/compose.yml) and SigNoz stack [`docker/signoz/`](../docker/signoz/), as the colo runs them |
| [Persistent Player Data Runbook](operations/persistent-player-data.md) | What survives a restart or release, backups, restore (disaster recovery), the forced resources rebuild, reading `[db-sync]` log lines, fail-closed starts, and the `cimmeria-server-pgdata` volume. |
| [Dev-Session Telemetry](operations/telemetry.md) | `CIMMERIA_TELEMETRY_HMAC_SECRET` provisioning + rotation, kill switch, quotas, storage layout, the no-address-in-any-log rule. Design lives in [architecture/dev-session-telemetry.md](architecture/dev-session-telemetry.md). |
| [Launcher Telemetry Upload Endpoint](operations/telemetry-upload-endpoint.md) | Reference with a diagnostic checklist: how a mint picks the upload URL (no localhost fallback; 503 `no_upload_endpoint`), the boot and refusal rows with one SigNoz filter per reason, the colo https route through Caddy with rollback, the forwarded-for quota key, the 12 launcher event targets, and the "No launcher rows in SigNoz" checklist. |
| [Launcher Sign-in over HTTPS](operations/auth-https.md) | How-to: publish the auth proxy listener on host loopback (`compose.auth-proxy.yml`), add the `/auth/v1/*` and `/SGWLogin/*` route to the board's Caddy, check it from outside, roll back. Not yet applied on the colo. |
| [SigNoz Deployment](operations/signoz-deployment.md) | Server logs + Mercury packet shipping via OTLP to a self-hosted SigNoz (ClickHouse-backed). Local + colo bring-up, retention, troubleshooting. Design lives in [architecture/observability.md](architecture/observability.md). |
| [NPC AI Telemetry Runbook](operations/npc-ai-telemetry-runbook.md) | After a play session: which SigNoz view or dashboard panel answers each "what did that NPC do, and why?" question, the `.bug` bookmark workflow, and the helper scripts for large pulls. The views and dashboard JSON export live in [operations/signoz/](operations/signoz/npc-ai-views.md). |
| [Launcher Summary Views](operations/signoz/launcher-summary-views.md) | Reading notes for the two launcher-summary SigNoz fixtures, [launcher-journey.dashboard.json](operations/signoz/launcher-journey.dashboard.json) and [launcher-summary.view.json](operations/signoz/launcher-summary.view.json): who is counted, what a row stands for, how to import them, and the offline guard that ties their queries to the rows the ingest writes. Fixtures only, never imported into a SigNoz. Design lives in [architecture/launcher-summary-telemetry.md](architecture/launcher-summary-telemetry.md). |
| [Interaction Pose Queries](operations/signoz/interaction-pose-views.md) | How to read `interaction.pose` and `interaction.approach` in SigNoz and export pose, approach, friction and client-camera rows as JSONL for the lab tools (D-PC15). Recipes only, none run against a live SigNoz yet. Fields in [architecture/observability-target-catalog.md](architecture/observability-target-catalog.md#interactionpose-and-interactionapproach). |
| [Claude Code Telemetry](operations/claude-code-telemetry.md) | Export Claude Code's OTel metrics and events (cost, tokens, tool calls) to the colo SigNoz for token-usage profiling: colo state, the Cloudflare Access route, workstation settings templates, privacy, dashboards, kill switch. |
| [Ability SigNoz views](../tools/signoz/abilities/README.md) | The ability views (one cast in order, refusals by reason, wire sends for a player) and the ability-metrics dashboard as importable JSON. How to read one cast: [gameplay/ability-system.md](gameplay/ability-system.md#reading-one-cast). |
| [SigNoz Remote Access](operations/signoz-remote-access.md) | Cloudflare Tunnel + Cloudflare Access for secure UI access and Cimmeria-MCP service-token auth — no inbound firewall ports. Not deployed on the colo; operators use the VPN. |
| [Testing Guide](../TESTING.md) | Test types, picker for which to use when, gotchas mined from PR reviews |
| [Test Inventory](testing/inventory/README.md) | Catalogue of every test in the workspace, one file per crate, with kind / system / first-commit date / what-it-tests |
| [Test Audit 2026-05-31](testing/audit-2026-05-31.md) | Point-in-time codebase-wide audit: real bugs surfaced by the test suite, tests to delete, tests to tighten, coverage gaps, strategic recommendations |
| [Game Systems](game-systems.md) | Survey of every game feature: combat, abilities, stargates, missions, crafting |
| [Game Data](game-data.md) | What game content exists (items, abilities, missions) and what is missing |
| [Slash Commands](commands.md) | Player-friendly guide to all 266 in-game `/commands` (the real typed names captured live), with what each does, whether it works on our server yet, access level, parameters, and examples |
| [Legacy Dot Command Parity](analysis/legacy-command-parity/README.md) | Static 116-command emulator audit, approved restoration contracts, and Claude Code coordinator handoff with bounded work packets |
| [Castle Cellblock Rebuild](analysis/castle-cellblock-rebuild/README.md) | Audit of the Castle_CellBlock rebuild spreadsheet against the original Python scripts and the live chain seed, proposed decisions, and a bounded packet ledger for the remaining work |
| [Cellblock Continuation](analysis/cellblock-continuation/README.md) · [CB-N05 design seal](analysis/cellblock-continuation/worknotes/cb-n05-seal.md) | World-12 source and route evidence, presentation ownership handoff, decision gates and packet status; first authored mission design passed review, while fresh client acceptance remains pending |
| [Castle Cellblock Autoplay](analysis/cellblock-autoplay/README.md) | Campaign to drive the whole Castle Cellblock tutorial from the live research lab as one repeatable, evidence-graded run: scenario map, Livewire auto-solve design, decisions and work packets for the runner, the missing MCP tools and the walkthrough spec |
| [Lab UAT reliability (13 October 2026)](analysis/lab-uat-reliability/README.md) | Luna-sized fixes for lab MCP failures found during the hub-pass and Cellblock runs; issue ledger and work packets. |
| [CellBlock Asset Audit and Restoration](analysis/cellblock-asset-audit/README.md) | Evidence-backed campaign for World 12 props, original Kismet/state bindings, cinematic aftermath and full in-game UAT; package census and current-source reconciliation |
| [Launcher Consolidation](analysis/launcher-consolidation/README.md) | Campaign to retire the egui launcher and the dead prototypes in favour of the desktop launcher: feature delta, decisions, zip release with a stable link and zip self-update, and parallel work packets |
| [Launcher UAT fixes](analysis/launcher-uat-fixes/README.md) | Adoption and diagnostics fixes, in-place adoption, signed daily releases, Windows path display, and startup launcher-update gating; designs, validation notes, [anonymized SGC session review](analysis/launcher-uat-fixes/worknotes/sgc-session-review-2026-10-23.md), native phase timing and pending owner UAT |
| [Launcher Consolidation announcement](analysis/launcher-consolidation/announcement.md) | The Discord and release-notes text that tells players the old launcher is retired (D-LX2), and the checks to make before posting it |
| [Any-Install Adoption](analysis/any-install-adoption/README.md) | Campaign to adopt any existing game folder into the desktop launcher (stock 2009 installs, hand-extracted archives, modified files) without a legacy import, verify it against a signed per-file index instead of the 4.1 GB seed, and use a player's own downloaded game archive in place of the seed download. [Work packets](analysis/any-install-adoption/work-packets.md) |
| [Castle Rebuild](analysis/castle-rebuild/README.md) | Audit of the World 8 Castle rebuild spreadsheet (missions 701-708) against `Castle.py`, the original gate code, the seed and the local client maps; the Cellblock-branch items Castle depends on; proposed decisions and a parallel packet ledger |
| [Castle Continuation](analysis/castle-continuation/README.md) | World-8 continuation evidence, mission and item reconciliation, unresolved implementation gates and packet status |
| [Castle CS-01 client probe](analysis/castle-continuation/uat/CS-01.md) | Bounded Castle load and Ogilvie observation; exact unrun route and mission UAT rows |
| [Castle Population](analysis/castle-population/README.md) | World 8 ambient population: Op-CORE marines, prisoners and Praxis Jaffa, level 2-4 NID guard templates and patrols; placement table with navmesh results, decisions, UAT checklist CP1-CP16 |
| [Harset Rebuild](analysis/harset-rebuild/README.md) | Audit of the Harset hub rebuild spreadsheet (worlds 57/68/69/70, 36 missions) against the three surviving scripts, the seed, the content engine and the navmesh; the Cellblock-branch and open-PR plumbing Harset depends on; proposed decisions and a parallel packet ledger |
| [Harset continuation](analysis/harset-continuation/README.md) | Current restoration evidence, placement and inactive ID proposals; HA-00c authored/repeatable allocation gate and cross-zone dependencies |
| [Four-zone campaign plans](analysis/four-zone-planning/README.md) | Source-checked continuation packets for Cellblock, Castle, Harset and Tollana; shared Haiku budget, wave integration, review and final PR contract |
| [Tollana continuation](analysis/tollana-continuation/README.md) | T-00 source matrix and T-01 source/map/ID contract: 51 chronology holds, bounded OPC 568-570 candidate, placement and cross-zone gates |
| [Four-zone content planning](analysis/four-zone-planning/README.md) | Evidence-backed, planning-only continuations for Cellblock, Castle, Harset and Tollana, with owner decisions and proposed implementation packet sequence |
| [Union zone campaign plans](analysis/union-zone-planning/README.md) | Four independent SGC, Dakara E1, Omega and Beta E1 restoration campaigns covering Human, Free Jaffa and Asgard starts through their first shared Beta visit; race-route briefs and Lomiada review handoff |
| [Dialog UI Redesign](analysis/dialog-ui-redesign/work-packets.md) | Client-grounded contract for dialog window types, buttons, close events and lures (CEGUI Lua, Ghidra trace of SGW.exe, cooked PAK census, colo telemetry), plus the parallel packet ledger for the Castle_CellBlock and Castle dialog cleanup, Radio lures and non-modal Marsh barks |
| [NPC AI Restoration](analysis/npc-ai-restoration/README.md) | Evidence-backed audit of NPC aggro, leash/reset, grounding, stuck movement and cover in Castle_CellBlock and Castle (code, Ghidra, 7 days of colo SigNoz), owner decisions, a telemetry-first plan and a packet ledger |
| [Organizations](analysis/organizations/README.md) | Restoration plan for Squads, Teams and Commands (the client ships the full UI; the 2009 server never implemented it): code and client evidence audit, owner decisions, the org API the Bank campaign builds on, a packet ledger, per-packet worknotes, and a two-client UAT script. Closed out 2026-09-27 (ORG-11): feature-complete server-side, awaiting the owner's UAT, with the open owner questions and known gaps in its README |
| [Bank and Vault](analysis/bank-vault/README.md) | Restoration plan for the personal vault (container 17, Banker NPC, 40-to-100 expansion) and the Team/Command organization vaults and treasury: client and server audit, owner decisions, and a packet ledger with dependency waves |
| [Social Systems](analysis/social-systems/README.md) | Campaign ledger (complete 2026-09-27, awaiting the owner's UAT) for mail (send, attachments, take, COD, return, expiry), chat (tells, GM broadcast, Ignore, flood limits, mutes) and 1v1 dueling: evidence audit with the CAT-G/L/M security criteria mapped to packets, owner decisions and open questions, the packet ledger, and the owner's UAT checklist |
| [Ability Trees](analysis/ability-trees/README.md) | Compatibility audit of the owner's EMULATOR FINAL v2 class progression (7 archetypes, 21 branches, 439 nodes, level cap 50) against the existing trainer path, owner decisions, and a packet ledger ordered for parallel fan-out |
| [Ability Mechanics](analysis/ability-mechanics/README.md) | Evidence audit of what the 423 player-reachable abilities (starters plus the 419 tree ids) actually do on `main`: targeting of Self and beneficial casts, damage and heal numbers held only in designer text, timed buffs and debuffs, toggles, crowd control and the regeneration model; owner decisions (regen rates, beneficial-target fallback) and an AB- packet ledger that lands self heals and Focus regeneration first. [Full telemetry and lab UAT plan](analysis/ability-mechanics/lab-uat-and-telemetry.md): client and server ability telemetry joined per cast, the native combat-debug channel, and the graded in-client UAT. [Telemetry coverage matrix](analysis/ability-mechanics/telemetry-coverage.md) (generated): every ability method against the receipt, send and hook rows on both sides |
| [Class Start v6](analysis/class-start-v6/README.md) | Campaign ledger for the per-class start (lomiada's v6 handoff): owner decisions OD-CS01..12, grant provenance, start profiles, CellBlock and SGC class rewards and signature abilities, the Free Jaffa Dakara start, the restored weapon requirement, and the Asgard and Goa'uld blockers |
| [Debug Area and Starter Kit](analysis/debug-area/README.md) | Campaign ledger for the GM-only Debug Area (world 1300 on the Ihpet_Crater_Light map: services plaza, dummies, faction yard, AI behaviour slope, enemy gallery, NPC-vs-NPC arena, cover course, death and respawn test) and the starter kit (seeded playtest characters rebuilt, starter pistol, starter hotbar client patch) |
| [Wire client in CI](analysis/wireclient-ci/README.md) | Campaign ledger (#281): finish the headless wire client (entity mirror, semantic decoders, the Praxis-start script from a real packet capture) and run it in CI reliably; packet specs for Haiku workers |
| [Lab roadmap](analysis/lab-roadmap/README.md) | Index of the seven inferenceless-lab campaigns: their order, the files more than one of them edits, and the owner decisions that gate them. [Planning handoff](analysis/lab-roadmap/handoff.md) |
| [Lab spec vocabulary](analysis/lab-spec-vocab/README.md) | Campaign ledger (`SV-`): UAT spec steps that target entities by server tag, an absolute camera, server-event waits instead of fixed sleeps, `lab calibrate` (a hover-only stand-off sweep that writes a spec diff) and `lab uat -Heal`; packet specs for Haiku workers |
| [Lab fixtures](analysis/lab-fixtures/README.md) | Campaign ledger (`FX-`): each UAT row declares its starting state (character, world, missions, items, position) and the runner sets it with lab-only `.fixture` commands, so rows run alone, in any order or 20 times; `lab rewind` later; packet specs for Haiku workers |
| [Lab golden runs](analysis/lab-golden/README.md) | Campaign ledger (`GD-`): a normalised run fingerprint from the packet tap, a variance model, `lab golden record` (golden only when 5 runs agree) and `lab uat -DiffGolden` with a one-line first divergence; packet specs for Haiku workers |
| [Lab record](analysis/lab-record/README.md) | Campaign ledger (`LR-`): `lab record` turns a human play session into a draft UAT spec by a deterministic transform of the packet tap, UI reads and server state, plus an opt-in lab-only `.bug spec`; packet specs for Haiku workers |
| [Developer workbench](analysis/dev-workbench/README.md) | Lab-only client overlay and local GUI plan: target, Lua, spatial and mission inspectors; causal and five-layer tracing; reproduction and flight recording; a full typed GM palette for both `/` and `.` commands. [Work packets](analysis/dev-workbench/work-packets.md) |
| [Workbench causal trace](architecture/dev-workbench-trace.md) | Eight-stage observation and join rules, passive local read API, ambiguity, source gaps and latency bounds. |
| [Client limits](analysis/client-limits/README.md) | Campaign ledger (`CL-`): measure and document the SGW client's bounds (datagram and bundle sizes, pacing, AoI entity counts, address space, engine pools, timing), each with its source, and which of them could be raised |
| [Lab chaos](analysis/lab-chaos/README.md) | Campaign ledger (`CH-`): `lab uat -Chaos` profiles (`cpu`, `net`, `flush`, `burst`) bounded by the client limits, gated to lab builds, reporting against the golden fingerprint; acceptance is reproducing #1341 on demand |
| [Lab watch](analysis/lab-watch/README.md) | Campaign ledger (`LW-`): `lab watch`, a read-only terminal dashboard of lab instances and running UAT batches, with a compact `-Once -Json` snapshot for agents |
| [Lab CLI in Rust](analysis/lab-cli-rust/README.md) | Campaign ledger (`LX-`): the `lab` command moved from PowerShell to a Rust `lab.exe` (`crates/lab-cli`), with grouped help, styled output and shell completions; code complete; LX-20 live check done 2026-10-12 (three interactive items owed: `lab logs --follow` + Ctrl+C, the live `lab watch` view, a second Ctrl+C during a run) |
| [Lab parallel clients](analysis/lab-parallel-clients/README.md) | Campaign ledger (#1312): up to five lab clients at once through one lab daemon, each with its own Firesky folder (a per-instance `USERPROFILE` ends the cooked-data cache lock and the full-resync freeze) and its own lease per lab account; packet specs for Haiku workers |
| [Haiku lab UAT round 1](analysis/haiku-lab-uat/README.md) | Round report (2026-10-12): Haiku `lab-driver` agents graded the bank, consumables and ability-tree UAT rows on three parallel colo clients, with Sonnet escalation; results per step and native tier, seven product findings, four doc mismatches, the proven driving recipes and the rows ready for step files. [Evidence ledger](analysis/haiku-lab-uat/ledger.md), [driver briefs](analysis/haiku-lab-uat/briefs/README.md); lab bugs in #1660 |
| [Hub pass UAT (round 2)](analysis/hub-pass-uat/README.md) | Plan for the rest of "Session 2, the hub pass" through the lab on the colo: mail, chat, pets and deployables rows in 15 packets of 18 to 25 tool calls, three parallel clients, Haiku `lab-driver` briefs ([driver briefs](analysis/hub-pass-uat/briefs/README.md)), Sonnet verifier briefs with the ClickHouse queries and screenshot questions, a Haiku looker for the visual checks, the bug-filing and Opus-escalation rules, the decisions and a results table. [Work packets](analysis/hub-pass-uat/work-packets.md); [owner sign-off sheet](analysis/hub-pass-uat/signoff.md). Run 2026-10-13: 19 PASS, 12 PARTIAL, 2 FAIL of 38 rows, five product issues |
| [Starter UAT: Praxis](analysis/starter-uat-praxis/README.md) | Campaign plan (`SP-`): lab UAT of the Praxis start (Cellblock, Castle, Harset, Tollana) through Haiku `lab-driver` packets, a Sonnet takeover and a server-evidence verifier; holds the shared UAT contract (C1-C8) the other three lab UAT campaigns reuse. [Work packets](analysis/starter-uat-praxis/work-packets.md) |
| [Starter UAT: Union](analysis/starter-uat-union/README.md) | Campaign plan (`SU-`): lab UAT of the two playable Union starts (Human SGC, Free Jaffa Dakara) through first Beta E1 play, on the shared Praxis contract; Asgard recorded BLOCKED. [Work packets](analysis/starter-uat-union/work-packets.md) |
| [Starter UAT: shops](analysis/starter-uat-shops/README.md) | Campaign plan (`SS-`): every starter-world vendor and trainer buys, sells and trains, with a seed guard and lab specs per world. [Work packets](analysis/starter-uat-shops/work-packets.md) |
| [Debug Armory](analysis/debug-armory/README.md) | Campaign plan (`DR-`): Debug Area (world 1300) vendors stocking one of every weapon family and equipment slot per tier and quality, generated lab specs that equip, fire and cast every archetype-tree ability, and graded runs. [Work packets](analysis/debug-armory/work-packets.md) |
| [Lab harness](analysis/lab-harness/README.md) | Campaign ledger (`LH-`, #1660): fixes for the sixteen lab tool defects the Haiku UAT round 1 found (split and vault drags, honest item use, `client_vendor_buy`, camera pitch clamp, own-avatar occlusion, interact range, `client_move_to` turn keys, chat capture after relog, startup under build IO, `lab-driver` tools); [close-out](analysis/lab-harness/closeout.md) with the 2026-10-12 live results, native tiers (item use and vendor N1, drags and splits N3) and the owed checks |
| [Dakara_E1 Rebuild](analysis/dakara-e1-rebuild/README.md) | Free Jaffa world restoration (worlds 61 and 62): round-trip gate start, [DK-02 map-estimate placements](analysis/dakara-e1-rebuild/placements/README.md), cast templates and [DK-04 tent travel and named areas](analysis/dakara-e1-rebuild/worknotes/DK-04.md); owner decisions and `DK-` packets for missions 1570 and 1645-1654 |
| [Debug Area and Starter Kit](analysis/debug-area/README.md) | Campaign ledger for the GM-only Debug Area (world 1300 on the Ihpet_Crater_Light map: services plaza, dummies, faction yard, AI behaviour slope, enemy gallery, NPC-vs-NPC arena, cover course, death and respawn test) and the starter kit (seeded playtest characters rebuilt, starter pistol, starter hotbar client patch). The [map selection study](analysis/debug-area/map-selection-study.md) compares Castle, Tollana, Dakara_E1 and Agnos for a future permanent proving ground. |
| [Custom Debug Area Map Feasibility](analysis/debug-area/custom-map-editor-feasibility.md) | Ghidra-backed survey of the QA editor's new-level, BigWorld chunk-save, map-thumbnail and cover-build paths, with an isolated client-load experiment to settle the remaining package question |
| [Custom Debug Map](analysis/custom-debug-map/README.md) | Purpose-built room-and-yard level design using existing SGW assets, evidence and acceptance criteria; [work packets](analysis/custom-debug-map/work-packets.md) start with the editor-save to game-load proof before world wiring, cover, navigation, gate, map art and local UAT |
| [Deployables](analysis/deployables/README.md) | Campaign ledger for the Scientist "Deployable:" abilities: cooked-data evidence (the "Kit:" items are crafting components), Phase 0 decisions and revert proofs for 1012 Microwave Emitter, remaining phases and owner questions |
| [Named Telemetry](analysis/named-telemetry/README.md) | Campaign ledger (closed 2026-10-05): every logged and Discord-posted ID paired with its human-readable name (items, abilities, missions, NPCs, worlds, opcodes, flags), unpaired ID fields 7,039 to 0, with a CI ratchet against new ones and Discord messages that stand alone without SigNoz links; final count, lessons and follow-ups. The [Discord before/after note](analysis/named-telemetry/discord-before-after.md) is the team-facing summary; the saved SigNoz views are in [observability.md](architecture/observability.md#saved-views-for-named-telemetry) |
| [Telemetry Gaps](analysis/telemetry-gaps/README.md) | Campaign ledger (closed 2026-10-11): make any session explainable from SigNoz alone. Twelve per-system telemetry reviews collated into 161 packets: negative-path rows with a reason and the player in every system, one `session.end` per session with its cause and channel health, a noise budget, lab and client DLL telemetry; owner decisions D-TG1 to D-TG19, packet status and the leftovers. [Close-out handoff](analysis/telemetry-gaps/handoffs/2026-10-11-closeout.md); the UAT owed is in [unified UAT § Telemetry gaps](guides/unified-uat.md#telemetry-gaps) |
| [Pets Restoration](analysis/pets/README.md) | Evidence audit of the SGWPet system (client contract, server integration map, content inventory), owner decisions, UAT tooling and a packet ledger to restore summoned pets starting with the Goa'uld Servant Lord Jaffa |
| [Black Market Restoration](analysis/black-market/README.md) | Path to a shippable client patch for the auction house: the server contract fixes on the stale `feat/571` branch, a Rust patch DLL (sending through `startEntityMessage`, receiving through the dispatcher hook, delivery through the Lua C API), a patched BM Lua and layout, work packets, and owner decisions. Its UAT checklist, with a SigNoz query per step, is [uat.md](analysis/black-market/uat.md) |
| [Crafting and Applied Science](analysis/crafting/README.md) | Audit of the half-ported crafting system (state layer done, all six verbs stubbed) against the client UI, the legacy `Crafter.py` and the seed, owner decisions on ASP, respec, paradigms, blueprints and stations, and a packet ledger with an in-game UAT checklist |
| [SGW Handoff Pack v1.2](analysis/sgw-handoff-pack-v1.2/README.md) | External class / skill-tree / combat / world handoff pack, its Phase 0 compatibility and gap report against the live schema, runtime, combat pipeline and world seeds, the five domain audits behind it, and the proposed Phase 1 trainer + learned-abilities patch plan |
| [Colo Playtest 2026-09-18](analysis/playtests/2026-09-18-colo-castle/README.md) | First external playtest of the Castle_CellBlock + Castle rebuild: Discord conversation aligned with SigNoz telemetry, per-claim verdicts, ranked NPC facing / grounding / pathing / leash / follow root causes, and the telemetry seams needed to make the next session diagnosable from logs |
| [Castle SigNoz dossier review 2026-10-02](analysis/playtests/2026-10-02-castle-signoz-dossier/README.md) | Recent CellBlock-to-Castle sessions and three Castle-to-Harset crossings compared with the Lomiada world dossiers, including mission coverage and evidence limits |
| [macOS/Wine playtest 2026-10-03](analysis/playtests/2026-10-03-macos-wine/README.md) | Resume the Apple Silicon bring-up: saved WoWSilicon OpenGL workaround, verified launcher UI, outstanding installation and human gameplay checks |
| [Launcher platform options](analysis/playtests/2026-10-03-macos-wine/launcher-platform-options.md) | Research comparing shared egui/wgpu, Tauri and SwiftUI with Rust: porting boundaries, proposed performance gates, testing and maintenance tradeoffs; no architecture accepted |
| [Tauri launcher implementation plan](analysis/playtests/2026-10-03-macos-wine/launcher-implementation-plan.md) | PR-sized Tauri + Effect workflow plan, Rust reuse audit, consent-aware install/launch summaries and final self-contained startup release gate |
| [Desktop launcher implementation ledger](analysis/playtests/2026-10-03-macos-wine/launcher-implementation-ledger.md) | Dated delivery evidence, exact validation revisions and remaining launcher gates |
| [Launcher acceptance and ownership](analysis/playtests/2026-10-03-macos-wine/launcher-acceptance.md) | Current delivery responsibilities, required journeys and release evidence |
| [Signed game rollback UAT](analysis/playtests/2026-10-03-macos-wine/worknotes/game-update-rollback-uat.md) | Native-host signed rollback, separate retained backups, cancellation/cleanup and mounted Effect persistence evidence |
| [Historical native launcher research](analysis/playtests/2026-10-03-macos-wine/native-launcher-research.md) | October 3 pinned WoWSilicon source findings and superseded SwiftUI proposal; the selected implementation is Tauri |
| [MacBook testing checkpoint](analysis/playtests/2026-10-03-macos-wine/worknotes/macbook-testing-checkpoint.md) | Integrated revision and signed-build identities, partial native evidence, preserved interrupted adoption and remaining acceptance |
| [Adoption, settings and Wine identity integration](analysis/playtests/2026-10-03-macos-wine/worknotes/uat-integration.md) | Combined verified-copy adoption UI, effective imported settings and opt-in Wine app identity: semantic conflicts, adoption-to-Play host journeys, results, limits and package staging |
| [Launcher delegation plan](analysis/playtests/2026-10-03-macos-wine/launcher-delegation-plan.md) | Isolated Codex/Claude workstreams, file ownership, copy-ready assignments and integration gates |
| [Desktop launcher engine](../crates/launcher/desktop/README.md) | Tauri settings shell, native state and Effect workflows, persistence UAT and remaining game integration gates |
| [Desktop Play integration](analysis/playtests/2026-10-03-macos-wine/worknotes/play-integration.md) | Native-owned launch, Effect lifecycle controls and persistence UAT boundaries |
| [Desktop updater parity research](analysis/playtests/2026-10-03-macos-wine/worknotes/updater-parity-research.md) | Legacy checksum trust, signed Tauri packages and remaining native recovery contracts |
| [Desktop launcher release](../crates/launcher/desktop/docs/release.md) | What `/release-launcher` builds and publishes for the desktop launcher: the Windows zip and its signed updater feed, the ad-hoc signed macOS zip, the jobs and what each can see, and how to recover a failed run |
| [Launcher sign-in and linked accounts](technical/launcher-sign-in.md) | Explanation and reference: browser sign-in with PKCE, `needs_link`, Play through the loopback relay with a launch ticket, linking rules (a linked account has no password), what stays compatible, kill switches and env names, telemetry, failure modes; what is still unverified in the live game |
| [Launcher sign-in: relay, ticket file and scrub](../crates/launcher/desktop/docs/sign-in.md) | Reference: the loopback relay, the one-server `LoginInternal.lua` in ticket mode, the scrub on exit, heartbeats, the keep-running prompt and why Play never falls back to a password |
| [Signing in with the launcher](client/launcher-sign-in-guide.md) | Player how-to: sign in with a provider, link an account (and that linking removes the password), add or remove a method, sign out, what to do when Play stops |
| [Desktop launch contract](../crates/launcher/desktop/docs/launch.md) | Play admission, lifecycle, resources and checklist; per-platform pages [macOS](../crates/launcher/desktop/docs/launch-mac.md) and [Linux (Proton)](../crates/launcher/desktop/docs/launch-linux.md), plus [display settings](../crates/launcher/desktop/docs/launch-display.md) and [opt-in game telemetry](../crates/launcher/desktop/docs/launch-telemetry.md) |
| [Desktop signed package updater](../crates/launcher/desktop/docs/updater.md) | Settings check/download, signed-version verification and remaining Apply/recovery gates |
| [Existing-user adoption contract](analysis/playtests/2026-10-03-macos-wine/worknotes/adoption-contract-audit.md) | Verified separate-copy migration, effective settings and installed Update requirements |
| [Native launch ownership fix](analysis/playtests/2026-10-03-macos-wine/worknotes/launcher-launch-lock-fix.md) | Locked-handle launch preparation regression and native Windows validation handoff |
| [Desktop legacy import](../crates/launcher/desktop/docs/migration.md) | Native confirmed import, preserved identity and consent, recoverable persistence and historical ownership limits |
| [Desktop launcher summaries](../crates/launcher/desktop/docs/launcher-summaries.md) | Consented one-row-per-attempt summaries: journal observer, bounded queue, anonymous exporter, consent transitions and rollout gates. Inert in this build: no endpoint is configured, so nothing is sent |
| [Historical CellBlocks](analysis/historical-cellblocks/README.md) | Seven recoverable historical states of the Castle CellBlock map (builds 43485–63682) as empty, instanced worlds 1201–1207 for side-by-side comparison with stock world 12: the world contract, the server wiring and category-12 world-info push, the client patch and its streaming-filename fix, and the risks the in-client UAT has to settle |
| [CellBlock to Castle Ring Transport](analysis/ring-transport-cellblock-castle/README.md) | Audit of mission 688's CellBlock → Castle transfer against the cooked client maps (both pads are placed but un-wired ring stations), and a gated feasibility plan for a client map patch that clones a ring rig into the two chunks |
| [Open-Issue Triage 2026-09-25](analysis/issue-triage-2026-09-25/README.md) | Evidence-backed verdict (keep / rewrite / close / needs-owner) and priority for all 123 open GitHub issues against main, with ready-to-post comments and replacement bodies, owner answers, and the execution checklist for the follow-up session |
| [Ammo Restoration](analysis/ammo/README.md) | Campaign ledger for finite, lootable special ammo (Hollow Point, Armor Piercing, Incendiary, EMP, Explosive, darts): reload/bandolier and cooked-data-push audit, RE findings on the reserve model and toggle-ability linkage, owner decisions, and a wide-fan-out packet ledger with a file-ownership matrix |
| [Campaign Metrics](analysis/campaign-metrics/README.md) | Campaign ledger for what each campaign cost and how clean it was, old model against the Haiku packet model: cost per PR and per accepted change, first-pass completion, retries, CI, escaped defects, escalation, cycle time and overstep, from the profiler database, the ledgers and GitHub |
| [Lean Orchestration](analysis/lean-orchestration/README.md) | Campaign ledger (closed 2026-10-16, with owed UATs) for the Sonnet orchestrator persona, agent tiers, lean CLAUDE.md, one-line report contract, Codex compatibility pass and the context-diet measurements |
| [Token Usage Profiling](analysis/token-usage/README.md) | Campaign ledger for #957 (closed 2026-10-03): what AI-assisted work here costs in tokens, estimated USD, context and orchestration overhead; owner decisions, corrections to the issue, the pre-profiler baseline, the packet table, the close-out with early before-and-after numbers and the open levers, and the cut-line log. How-to: [guides/token-profiling.md](guides/token-profiling.md) |
| [Connection Flow](connection-flow.md) | End-to-end login and world entry sequence |
| [Network Messages](network-messages.md) | High-level catalog of client-server messages |
| [Project Status](project-status.md) | What works, what is left, and the roadmap |
| [Gap Analysis](gap-analysis.md) | Comprehensive system-by-system gap analysis with per-feature status tracking. The main file is the index, the Summary Completion Matrix and the critical path; each area's feature tables are in [gap-analysis/](gap-analysis/) (infrastructure, core gameplay, NPC systems, secondary gameplay, stub-only systems, systems new since the audit, server infrastructure) |
| [Known Issues](known-issues.md) | Catalogue of known bugs (client/shared and server-side) with severity, status, and root cause |
| [Multiplayer / LAN Setup](multiplayer.md) | `BASE_EXTERNAL` env var, LAN configuration, multi-machine play |
| [Troubleshooting](troubleshooting.md) | Common first-day problems: sccache vs `CARGO_INCREMENTAL`, a worktree without `external/`, a full build lane, Postgres won't start, `DATABASE_URL` not set, client can't connect, `external/` missing |

---

### `spec/` -- The Cimmeria Bible (canonical, evidence-backed reference)

The bible is the canonical, evidence-backed reference for what the SGW server does. Each chapter follows a 5-section evidence chain (RE findings → client → deprecated server → expected Rust → actual Rust). When the bible contradicts another doc, the bible wins.

Currently Phase 0 (scaffolding) — the writing apparatus exists; gameplay/infrastructure chapter content is Phase 0.5/1 work, authored per-chapter from the V5 evidence pool under `reverse-engineering/findings/`. See umbrella issue [#264](https://github.com/SandboxServers/Cimmeria/issues/264).

| Document | Description | Status |
|----------|-------------|--------|
| [README.md](spec/README.md) | **HUB** -- Master index, system-first navigation, status snapshot of every chapter | Phase 0 |
| [conventions.md](spec/conventions.md) | Citation grammar, frontmatter schema, the no-line-numbers rule for sections 4 and 5 | Phase 0 |
| [how-to-read.md](spec/how-to-read.md) | Reader's guide: status tags, confidence tags, challenge protocol | Phase 0 |
| [how-to-write.md](spec/how-to-write.md) | Author's guide: the 5-section walkthrough, promotion gate (draft → verified → stale → disputed → deprecated) | Phase 0 |
| [glossary.md](spec/glossary.md) | Bible vocabulary (58 terms covering engine / protocol / state / inventory / combat) | Phase 0 |

See also: [.templates/spec-chapter.md](../.templates/spec-chapter.md) (the 5-section skeleton authors copy from), [`reverse-engineering/findings/`](reverse-engineering/findings/) (the section-1 evidence pool).

---

### `content/` -- Content Data Audit + Content Engine

Content-level audit of all game data plus the cradle-to-grave reference for the data-driven content engine that drives missions, dialogs, region triggers, and consumables at runtime.

| Document | Description | Status |
|----------|-------------|--------|
| [README.md](content/README.md) | **HUB** -- Playability matrix, content summary, zone progression, reconstruction priority | Complete |
| [content-inventory.md](content/content-inventory.md) | Statistical inventory of all content types with completeness metrics | Complete |
| [zone-audit.md](content/zone-audit.md) | Per-zone completeness scorecard (2 PLAYABLE, 2 PARTIAL, 5 transport-only, 14 SHELL, 1 DATA-ONLY) | Complete |
| [mission-chains.md](content/mission-chains.md) | All 1,040 missions: scripted chains, unscripted analysis, inferred reconstruction | Complete |
| [association-map.md](content/association-map.md) | The crazy wall: cross-references, broken FKs, orphaned content, reconstruction web | Complete |
| [archetype-content-map.md](content/archetype-content-map.md) | Per-archetype content availability (2 implemented, 6 placeholder) | Complete |
| [reconstruction-map.md](content/reconstruction-map.md) | What can be rebuilt vs holes vs never-built, priority recommendations | Complete |
| [external-data-analysis.md](content/external-data-analysis.md) | Analysis of 11 external dev team spreadsheets and text files | Complete |
| [interaction-flags.md](content/interaction-flags.md) | `EInteractionNotificationType` bitmask reference for `set_interaction_type` actions | Complete |
| [dialog-ui-client-contract.md](content/dialog-ui-client-contract.md) | **REFERENCE** — the 2009 dialog window's real behaviour and the authoring rules that follow: window types, drawable button types, close semantics + the two hard rules, lure delivery, one-dialog-at-a-time eviction | Complete |
| [equip-from-inventory-pattern.md](content/equip-from-inventory-pattern.md) | **EXPLANATION** — chain shape for granting weapons via a manual equip step instead of force-equipping into the bandolier (mission 622 / 641 worked examples) | Complete |
| [debug-area.md](content/debug-area.md) | **REFERENCE** — the GM Debug Area (world 1300, Ihpet_Crater_Light): the services plaza with the GM ability granter, the training dummies, the faction yard, the AI behaviour slope, the NPC-vs-NPC arena, the passive enemy gallery, the cover course, the death and respawn test, the outbound-only stargate, the eight ring transport stations and the System Lords' summit, with spawn tables, test procedures and a "Which station tests what" index mapping every restored system to its station and UAT step (DA-U1 to DA-U47) | Complete |
| [ambient-chatter.md](content/ambient-chatter.md) | **REFERENCE** — ambient chatter: NPC groups that talk among themselves in say chat on a schedule (the `ambient_chatter_*` seed tables, how a group plays, adding one, the `chatter` log events) | Complete |
| [debug-hub.md](content/debug-hub.md) | **REFERENCE** — the five stasis-room debug NPCs in Castle_CellBlock: what each tests, placement, and what the hub cannot test | Complete |
| [consumable-via-onitemuse-pattern.md](content/consumable-via-onitemuse-pattern.md) | **EXPLANATION** — when `item_use` should pair with `remove_item` (consumables) vs omit it (reusable tools); baseline audit + regression lint | Complete |
| [content-engine.md](content/content-engine.md) | **REFERENCE** — the runtime: architecture, schema, lifecycle, observability, performance | Complete |
| [content-engine-vocabulary.md](content/content-engine-vocabulary.md) | **REFERENCE** — the triggers, conditions and actions a chain is written in | Complete |
| [extending-the-engine.md](content/extending-the-engine.md) | **HOW-TO** — add a new trigger / condition / action variant | Complete |
| [proposed-extensions.md](content/proposed-extensions.md) | **ROADMAP** — justified engine extensions tied to recent direction or shipped content | Complete |
| [serverEd-comparison.md](content/serverEd-comparison.md) | Gap analysis vs. the legacy SGW visual-graph editor | Complete |

See also: [gap-analysis.md](gap-analysis.md), [game-data.md](game-data.md)

---

### `protocol/` -- Wire Formats and Messaging

Network protocol internals: packet structures, Mercury reliable messaging, entity property synchronization, and specific message flows. Section index: [protocol/README.md](protocol/README.md).

| Document | Description | Status |
|----------|-------------|--------|
| [message-catalog.md](protocol/message-catalog.md) | **HUB** -- Complete catalog of all 420 network messages with IDs, directions, and payload structures | Complete |
| [mercury-wire-format.md](protocol/mercury-wire-format.md) | Mercury packet header, reliable sequencing, AES-256 encryption, ACK/NACK handling | Complete (legacy summary). Canonical authoritative source is the bible chapter at [`drafts/spec/mercury-wire-format.md`](drafts/spec/mercury-wire-format.md). |
| [entity-property-sync.md](protocol/entity-property-sync.md) | How entity properties are serialized, delta-compressed, and synchronized client/server | Complete |
| [login-handshake.md](protocol/login-handshake.md) | HTTP auth, SOAP schemas, session key exchange, baseAppLogin binary format, error recovery | Complete |
| [position-updates.md](protocol/position-updates.md) | 32 avatarUpdate variants, packed formats, SVID aliasing, client prediction/reconciliation | Complete (legacy summary). Canonical authoritative source is the bible chapter at [`drafts/spec/position-updates.md`](drafts/spec/position-updates.md). |
| [internal-cell-to-base.md](protocol/internal-cell-to-base.md) | In-process CellApp to BaseApp message contract, separate from client Mercury wire messages | Reference |

See also: [technical/mercury-protocol.md](technical/mercury-protocol.md), [technical/mercury-audit.md](technical/mercury-audit.md), [technical/login-auth-flow.md](technical/login-auth-flow.md), [technical/post-auth-sequence.md](technical/post-auth-sequence.md), [technical/network-messages.md](technical/network-messages.md)

---

### `gameplay/` -- Game System Documentation

Per-system breakdowns of game mechanics, derived from RE analysis, entity definitions, and Python scripts. 27 per-system documents covering combat, weapon/ammo, abilities, effects, stats, inventory, crafting, missions, travel, cinematics, ring transport, minigames, social systems, NPC AI, spawning, loot, progression, death/respawn, and character creation.

| Document | Description | Status |
|----------|-------------|--------|
| [README.md](gameplay/README.md) | **HUB** -- System dashboard with status and cross-references for every gameplay system | Complete |
| [combat-system.md](gameplay/combat-system.md) | Cover mechanics, threat/aggro, damage resolution, death/respawn | Complete |
| [weapon-ammo-reload.md](gameplay/weapon-ammo-reload.md) | Per-bandolier-slot ammo, fire-gate validation, `requestReload` warmup, magazine refill, persistence batching | Complete |
| [death-respawn-system.md](gameplay/death-respawn-system.md) | Death state, corpse lifecycle, respawn placement and the respawn-point selection flow | Complete |
| [ability-system.md](gameplay/ability-system.md) | Ability activation, cooldowns, targeting, channeling, combos | Complete |
| [effect-system.md](gameplay/effect-system.md) | Buffs, debuffs, DoTs, HoTs, effect stacking and priority | Complete |
| [stat-system.md](gameplay/stat-system.md) | Base stats, derived stats, level scaling, equipment modifiers | Complete |
| [inventory-system.md](gameplay/inventory-system.md) | Item slots, stacking, equipment, bag management | Complete |
| [consumables.md](gameplay/consumables.md) | Heal items and stimpacks: what a use does, refusals, buff stacking | Complete |
| [crafting-system.md](gameplay/crafting-system.md) | Blueprints, material requirements, crafting stations, 499 recipes | Complete |
| [mission-system.md](gameplay/mission-system.md) | Quest objectives, step advancement, rewards, mission scripts | Complete |
| [gate-travel.md](gameplay/gate-travel.md) | Stargate dialing, 29 defined gates, zone transitions | Complete |
| [minigame-system.md](gameplay/minigame-system.md) | 10 minigame types (5 server-validated games, 5 client-declared shells), lockpicking, hacking, etc. | Complete |
| [organization-system.md](gameplay/organization-system.md) | Guilds/organizations, ranks, permissions, roster management | Complete |
| [group-system.md](gameplay/group-system.md) | Party formation, loot rules, group chat | Complete |
| [contact-list.md](gameplay/contact-list.md) | Contact list management, named lists, flags, event notifications | Complete |
| [chat-system.md](gameplay/chat-system.md) | Chat channels, whispers, emotes, chat commands | Complete |
| [mail-system.md](gameplay/mail-system.md) | In-game mail, attachments, delivery | Complete |
| [trade-system.md](gameplay/trade-system.md) | Player-to-player trade, trade windows, confirmation | Complete |
| [black-market.md](gameplay/black-market.md) | Auction house, listings, bidding, buyout | Complete |
| [pet-system.md](gameplay/pet-system.md) | Pet summoning, commands, abilities | Complete |
| [deployables.md](gameplay/deployables.md) | Placed objects from "Deployable:" abilities: ground-point validation, lifetime, pulses, owner cleanup | Phase 0 |
| [duel-system.md](gameplay/duel-system.md) | PvP duel requests, rules, resolution | Complete |
| [npc-ai.md](gameplay/npc-ai.md) | NPC AI state machine, threat system, aggro, ability selection | Complete |
| [npc-combat-references.md](gameplay/npc-combat-references.md) | The four NPC combat reference pipelines and how to add a combat profile | Complete |
| [spawn-system.md](gameplay/spawn-system.md) | Spawn regions, spawn sets, population management, respawn timers | Complete |
| [loot-system.md](gameplay/loot-system.md) | Loot generation algorithm, loot tables, eligibility rules | Complete |
| [encounter-ownership.md](gameplay/encounter-ownership.md) | Who gets kill credit, XP, quest credit and loot when a player-owned NPC dies; the 30 s / 150 m seed rules, NPC hold, known gaps (TEST ONLY / NOT TESTED LIVE) | Phase 0 |
| [progression-system.md](gameplay/progression-system.md) | XP curves, leveling, stat growth, training points, applied science | Complete |
| [cinematic-system.md](gameplay/cinematic-system.md) | Kismet/Matinee sequences: stargate animations, ring transport, ability VFX, console activations, camera control | Complete |
| [ring-transport-system.md](gameplay/ring-transport-system.md) | Ring transporter mechanics: 8-state FSM, activation flow, multi-player sync, Kismet integration | Complete |
| [character-creation.md](gameplay/character-creation.md) | Character creation flow, archetypes, visual choices, starting loadout | Complete |

See also: [game-systems.md](game-systems.md), [technical/game-systems.md](technical/game-systems.md), [technical/game-data-analysis.md](technical/game-data-analysis.md)

---

### `engine/` -- BigWorld and CME Internals

How the underlying BigWorld engine and CME game framework operate inside sgw.exe. Section index: [engine/README.md](engine/README.md).

| Document | Description | Status |
|----------|-------------|--------|
| [entity-type-catalog.md](engine/entity-type-catalog.md) | **HUB** -- All 18 entity types with properties, methods, and interface bindings | Complete |
| [bigworld-architecture.md](engine/bigworld-architecture.md) | BigWorld 1.9.1 client internals: entity manager, space manager, connection layer | Complete |
| [cme-framework.md](engine/cme-framework.md) | CME framework: PropertyNode, EventSignal (750 types), Atrea scripts, SpaceViewport | Complete |
| [cooked-data-pipeline.md](engine/cooked-data-pipeline.md) | PAK/ZIP format, XML cooking, gSOAP deserialization, Mercury resource delivery | Complete |
| [watcher-system.md](engine/watcher-system.md) | BigWorld watcher/debug variable system (not used by SGW) | Complete |
| [space-management.md](engine/space-management.md) | WorldGrid AoI, 24 spaces, BSP trees, ghost entities, load balancing | Complete |
| [entity-lod-system.md](engine/entity-lod-system.md) | BigWorld entity property LOD and volatile info (not used by SGW) | Complete |
| [distributed-checkpointing.md](engine/distributed-checkpointing.md) | BigWorld backup/recovery system, Cimmeria gap analysis | Complete |
| [entity-def-guide.md](engine/entity-def-guide.md) | Reference for the entity definition (`.def`) file format: property/method declarations, interfaces, type aliases | Complete |
| [character-visual-components.md](engine/character-visual-components.md) | Character visual components: how avatar appearance (model, skin, equipment) is composited on the client | Complete |
| [client-visual-system.md](engine/client-visual-system.md) | Client visual system: rendering, scene graph, and how entities are drawn in the BigWorld/UE3 client | Complete |
| [cooked-data-pak-format.md](engine/cooked-data-pak-format.md) | Cooked-data PAK file format: on-disk layout, entry table, compression, and how the client reads resource packs | Complete |
| [cooked-data-presync-formats.md](engine/cooked-data-presync-formats.md) | Launcher presync wire formats: the PAK `write_pak` produces, the index JSON, the `CPS1` body, the `CPD1` digest (integrity, not authenticity), which version the client sees | Complete |
| [ue3-package-format.md](engine/ue3-package-format.md) | SGW UE3 package binary format (ver 486 licensee fork): section ordering and the `total_header_size` trap, LZO chunking, variable-length export trailers, actor/component serial prefixes, ULevel `Actors` layout, ver-486 property tag stream, HUD↔world coordinate swizzle | Complete |
| [cover-extraction.md](engine/cover-extraction.md) | `.umap` cover markers -> world-scoped cover seeds: the `cover_extract` tool, orient convention, set grouping and ids, how to regenerate | Complete |
| [navmesh-build-pipeline.md](engine/navmesh-build-pipeline.md) | UE3 -> OBJ -> NavBuilder -> `.nav` build pipeline: axis/handedness mapping, chunk-OBJ conventions, NavBuilder failure modes, the `nav_inspect` connectivity gate, and StaticMesh-only calibration against the shipped Castle Cellblock mesh | Complete |
| [navbuilder-recast-limits.md](engine/navbuilder-recast-limits.md) | Rebuilding `NavBuilder.exe`, parity with the 2026-03 reference binary, Recast's four fixed-width index limits and how each one fails, and the measured Castle (World 8) Recast parameter table | Complete |
| [castle-navmesh-connectivity.md](engine/castle-navmesh-connectivity.md) | Castle (World 8) navmesh connectivity: where the eleven probes land, the mirrored-instance bug that split the interior into two storeys, and the terrain shelves still separating exterior from interior | Complete |
| [castle-extraction-measurements.md](engine/castle-extraction-measurements.md) | What `cimmeria-navmesh-extractor` recovers from Castle: coverage by source, the prefab-archetype census, the `bCollideActors` suppression set, and the Terrain / BSP findings | Complete |

See also: [technical/bigworld-version-analysis.md](technical/bigworld-version-analysis.md), [technical/sgw-binary-overview.md](technical/sgw-binary-overview.md)

---

### `architecture/` -- Cimmeria Server Architecture

How the Cimmeria emulator itself is structured. <!-- gen:section-table-rows -->56<!-- /gen:section-table-rows --> documents.

| Document | Description | Status |
|----------|-------------|--------|
| [persistent-player-data.md](architecture/persistent-player-data.md) | **2026-10 reference and decision summary (D-PP1..D-PP17).** What persists across restarts, releases and forced reseeds and what reseeds: the table classification, the blue/green rebuild, the additive-only schema policy and the owner decisions D1-D8. Ledger in [analysis/persistent-player-data/](analysis/persistent-player-data/README.md) | Accepted |
| [Container build inputs and caches](../docker/README.md) | Pinned cargo-chef dependency layers, separate real server/probe builds and cold/fresh-builder validation; operator procedures remain in [container distribution](operations/container.md) | Reference |
| [build-system.md](architecture/build-system.md) | **2026-09 decision record.** How the workspace is built: the pinned toolchain, dev profiles, the build lane, Dev Drive, artifact sweeping, cargo-hakari, test-binary and dependency hygiene, with the measured baseline and results | In progress |
| [factory.md](architecture/factory.md) | The Node event factory: modes, pause, approval, claims, workflows, credentials, rejection codes, upstream sync, and what has never run live | In progress |
| [factory-issue-forms.md](architecture/factory-issue-forms.md) | The issue forms the factory parses: strict, soft and human forms, the needs-info notice, form facts, the kind override, and the wave and campaign rollup | In progress |
| [factory-code-lane.md](architecture/factory-code-lane.md) | The factory code lane: starting a build from an issue label, jobs and credentials, protected paths, stop codes, limits and turning it off; switched off and never run | In progress |
| [factory-plan-lane.md](architecture/factory-plan-lane.md) | The factory planning lane: research, numbered criteria and a plan from an issue label, what `factory:build` approves, stage records and planning stop codes; switched off and never run | In progress |
| [plugin-architecture.md](architecture/plugin-architecture.md) | **2026-09 decision record (#962).** Features as plugins over `CellEntity` and `SpaceManager`, without an ECS: the `CellPlugin` trait, registration order, the method-index startup assertion, the message envelope, the extension map, the client-compatibility boundary, crate layout and migration order (pets first) | Accepted |
| [services-crate-split.md](architecture/services-crate-split.md) | Splitting `cimmeria-services` into an acyclic set of crates: target crate map and planned dependency graph, every cycle edge and its fix, test-support strategy, migration waves and per-wave status | In progress |
| [services-crate-split-deviations.md](architecture/services-crate-split-deviations.md) | The crate split's per-wave log of where the code departed from the plan, W0 to the close-out | Complete |
| [service-architecture.md](architecture/service-architecture.md) | Auth, Base, Cell service topology, inter-service protocol, developer mode, console commands | Complete |
| [server-infrastructure-proposals.md](architecture/server-infrastructure-proposals.md) | The five unbuilt server-only systems, with a concrete design for each: session resume across a network blip, per-player rate limiting, world-state persistence, a global event scheduler, and economy instrumentation. Sequenced by test-session pain, not cost | Proposed |
| [server-systems.md](architecture/server-systems.md) | **Superseded pointer page.** Routing table showing where each of the original eight server-system sections went, plus the four stale claims most likely to be re-quoted from it | Superseded |
| [python-console.md](architecture/python-console.md) | **Historical.** The deprecated server's Python REPL: its security model (still a useful checklist for the admin API) and the 116-command operator-capability inventory. Wire format and reference client removed — recoverable from `deprecated/cpp/` | Historical |
| [scaling-analysis.md](architecture/scaling-analysis.md) | Scaling strategy: BigWorld vs Cimmeria comparison, 5-tier scaling ladder, Tier-0 recommendation. **Conclusions current; all measured figures are C++-era and unverified against Rust** | Complete (figures stale) |
| [tech-stack-replacement.md](architecture/tech-stack-replacement.md) | **2026-03 decision record.** The audit that chose a rewrite: 5 options, codebase inventory, protocol-reimplementation feasibility. Recommended C#/.NET; the project built Rust. The content-authoring-bottleneck finding still drives the content engine | Historical |
| [data-driven-content-engine.md](architecture/data-driven-content-engine.md) | Data-driven content engine: replace per-script Python with DB-driven trigger/condition/action chains, full schema, worked examples, runtime implementation, migration path | Complete |
| [mission-pak-overrides.md](architecture/mission-pak-overrides.md) | How Cimmeria injects new mission steps without reshipping `CookedDataMissions.pak`: `MissionOverride` patcher, `InvalidKeys` handshake, content-derived metadata bump, XML-index gotcha, operator runbook | Complete |
| [tauri-rewrite.md](architecture/tauri-rewrite.md) | Tauri desktop app rewrite analysis: replacing Qt ServerEd with a modern Rust+TypeScript stack | Complete |
| [migration-roadmap.md](architecture/migration-roadmap.md) | **Historical.** C++-only dependency upgrade plan (MSVC ✅, PostgreSQL ✅ 17.9; the rest unexecuted and unneeded by Rust). Its "CRITICAL OpenSSL" row is **not** a Cimmeria finding — see [project-status.md](project-status.md) for the real roadmap | Historical |
| [state-flag-conventions.md](architecture/state-flag-conventions.md) | Reference for state-flag write conventions: refcounted vs raw, who can clear, auth flow | Complete |
| [abilities-and-effects-system.md](architecture/abilities-and-effects-system.md) | ADR for the abilities + effects design decisions shipped in PR #420: EffectScript trait shape, stacking semantics, channel cancellation triggers, absorption pool drain ordering, TCM dispatch routing, AF_CHANNEL_ALLOWS_MOVEMENT default; decisions 1-15 and the index of all 33 | Complete |
| [abilities-and-effects-decisions-16-22.md](architecture/abilities-and-effects-decisions-16-22.md) | Abilities ADR decisions 16-22: content-initiated effects, health-band triggers, surrender, death resolution, line of sight, warmup, timers | Complete |
| [abilities-and-effects-decisions-23-33.md](architecture/abilities-and-effects-decisions-23-33.md) | Abilities ADR decisions 23-33: pets, duels, range units, consumables, deployables, special ammo, NPC-vs-NPC targeting, the effect-script leaf crate | Complete |
| [cover-system.md](architecture/cover-system.md) | ADR for NPC cover (NA22): cover as a firing position, the in-range seek and its hysteresis, the spawn hold, arrival stop + Cover Stance (ability 1451 via effect scripts), no pose wire (D-NA10), `entity_templates.use_cover`, distance-based squad affinity | Accepted |
| [state-field-bits.md](architecture/state-field-bits.md) | Verified `bStateField` bit layout (bits 0-7 only), client dispatch table, BSF_Holster retirement notice with Ghidra anchors, relog persistence of `BSF_AutoCycling` | Complete |
| [gm-cell-method-gating.md](architecture/gm-cell-method-gating.md) | ADR for the server-authoritative GM gate (#475 / CAT-N-03): `access_level` plumbing into `CellEntity`, the dispatch-layer `gm_gate`, how to add the next `gm*` method | Complete |
| [movement-validation.md](architecture/movement-validation.md) | ADR for server-authoritative position validation (#478 / CAT-B-01,-06,-09): the 4-layer seam (bounds / speed warn-only / teleport / navmesh), dual teleport gate, server-clock dt, authorized-teleport reseed, warn-only spaceId cross-check, tolerances + calibration path | Complete |
| [movement-telemetry.md](architecture/movement-telemetry.md) | What the position path *reports* (split out of movement-validation.md, PR #700): every hard reject counted and diagnosed through one seam whichever outcome it produced, which `movement.validation` rows carry `world` and the one that cannot, the navmesh containment gate + distances, the `navmesh_hash` mesh fingerprint and its stability contract, the per-entity throttle and the teardown paths that release it, the accepted-position sampler, the advisory-world gap | Complete |
| [navmesh-containment-modes.md](architecture/navmesh-containment-modes.md) | ADR for the per-world `navmesh_mode` column (H53): why a partial `.nav` fails closed and becomes an invisible wall only non-GM players hit, the `enforce` / `advisory` values and their `enforce` default, the single `enforces_navmesh_containment` predicate, every routed containment gate, the informational consumers that keep the mesh, why the flag is seeded data rather than auto-detected, and the path back to `enforce` | Complete |
| [gm-cell-method-adapt-plan.md](architecture/gm-cell-method-adapt-plan.md) | Roadmap for the developer-useful ADAPT `gm*` cell methods (#473/#518): the feedback-channel blocker that unlocks the query surface, name→id resolution, the `loadX` hot-reload family, recommended sequencing | Complete |
| [dev-console-channel.md](architecture/dev-console-channel.md) | ADR for the GM `.`-console (#523): chat-intercept channel for the ~66 dev/authoring commands with no native slash binding, registry dispatch, record→confirm seed-SQL authoring (live write + per-session log + Discord hook), FanMMORPG patrol authoring + schema, per-command status | Complete |
| [integration-test-infra.md](architecture/integration-test-infra.md) | Live-DB test infrastructure: why no testcontainers, why no `sqlx::test`, local setup, isolation patterns | Complete |
| [transport-trait.md](architecture/transport-trait.md) | ADR: `Transport` trait for the Mercury send side — `UdpTransport`/`TestTransport`, the send/recv asymmetric split, why `Nub` I/O (#57) was retired, and the fan-out byte test seam | Complete |
| [mercury-bundle.md](architecture/mercury-bundle.md) | `ChannelBundle` accumulator: cross-entity bundling rule, transaction-state hazard, AoI burst migration (#356), follow-up migration playbook | Complete |
| [negative-logging-convention.md](architecture/negative-logging-convention.md) | Negative-logging convention (issue #304): three patterns, field-naming rules, level discipline, defensible silent sends, `LogCapture` regression-guard helper | Complete |
| [instrumentation-discipline.md](architecture/instrumentation-discipline.md) | Instrumentation discipline (issue #482): success-side rules — dispatch-entrypoint info spans, debug-event discriminators, hot-loop span discipline, metric-label cardinality | Complete |
| [encryption-modernization.md](architecture/encryption-modernization.md) | ADR (Proposed) for issue #434: auth TLS (rustls loopback proxy around libcurl), argon2id passwords, Mercury v2 wire crypto (HKDF/random-IV/HMAC-SHA256, version-gated). RE targets in [findings/auth-and-crypto-modernization-targets.md](reverse-engineering/findings/auth-and-crypto-modernization-targets.md) | Proposed |
| [observability.md](architecture/observability.md) | ADR for server-side observability: OTLP exporter, Mercury packet instrumentation, SigNoz overlay, metrics | Complete |
| [observability-target-catalog.md](architecture/observability-target-catalog.md) | Stable tracing targets (one row each: level, where emitted, what it answers), the `OTEL_FILTER` rule, saved SigNoz views, `decision_outcome` enum | Complete |
| [dev-session-telemetry.md](architecture/dev-session-telemetry.md) | Dev-session telemetry pipeline: the `/auth/dev-session` HMAC token, launcher `telemetry/` capture, storage layout | Complete |
| [launcher-summary-telemetry.md](architecture/launcher-summary-telemetry.md) | Launcher-summary telemetry: the anonymous `POST /api/telemetry/launcher-summary` ingest, wire schema v1, the per-address rate limit, dedup, the `launcher.summary` rows, the golden fixtures shared with the desktop engine, and the owner decisions of 2026-10-04 (public login-port mount approved, 12 requests a minute per address) with what is still open | Implemented, inert |
| [cooked-presync-telemetry.md](architecture/cooked-presync-telemetry.md) | Launcher cooked-data presync server rows: catalog build outcome, the two login-port routes' served and refused rows, `cooked_presync_requests_total`, `cooked_data_version_replies_total`, the alert | Complete |
| [client-telemetry.md](architecture/client-telemetry.md) | Client-side telemetry architecture: from-scratch instrumentation hookpoints in the launcher, capture surface, transport | Complete |
| [client-camera-telemetry.md](architecture/client-camera-telemetry.md) | The camera the DLL reads at an `interact` or `useItem`: fields, consent scope, the `client.camera.*` rows and how they join `interaction.pose` | Draft (not yet live-verified) |
| [client-patches.md](architecture/client-patches.md) | ADR for `cimmeria-client-patches`, the always-injected DLL for client fixes gameplay needs (separate from telemetry): build fingerprint gate, claim-by-name receive hooks on the dispatcher's drop path, main-thread delivery to the UI Lua, native send functions over `startEntityMessage`, MinHook chaining with the telemetry DLL, the shared `cimmeria-patch-wire` codec | Accepted |
| [discord-notifications.md](architecture/discord-notifications.md) | Discord notification design + ops: `EventKind` catalogue, channel routing, embed formatting, default toggles | Complete |
| [atrea-editor-bridge.md](architecture/atrea-editor-bridge.md) | ADR for the Atrea Editor bridge — an MCP server exposing the in-game UnrealEd surface | Complete |
| [live-research-lab.md](architecture/live-research-lab.md) | ADR (Proposed) for the live research lab: inbound bridge in the client-telemetry DLL (Lua eval, memory, dynamic hooks, native calls), the `cimmeria-lab` supervisor (lifecycle, autologin, screenshots, crash recovery), and the token-gated in-server MCP endpoint (console passthrough, live entity queries, packet taps) | Proposed |
| [dev-workbench-auth.md](architecture/dev-workbench-auth.md) | ADR for the local development workbench's bearer opener, instance-bound browser session, exact-origin and CSRF gates, and refusal telemetry | Implemented boundary |
| [mercury-loopback-harness.md](architecture/mercury-loopback-harness.md) | ADR for the Tier-2 Mercury loopback session harness: channel state, retransmit, fragmentation, keepalive, ack, RTO test seam | Complete |
| [network-chaos-testing.md](architecture/network-chaos-testing.md) | ADR for the network-chaos apparatus: lossy-socket wrappers, pcap-replay infra, chaos scenarios over the L2 trait | Complete |
| [wireclient.md](architecture/wireclient.md) | ADR for `cimmeria-wireclient`: headless wire-level test client, `session_trace` JSONL schema, pcap exporter | Complete |
| [black-market.md](architecture/black-market.md) | ADR for the Black Market / auction house (#571, PR #586 — **unmerged**): cell methods 61–66 in / client methods 90–95 out, the four-state auction lifecycle, DELETE-based item escrow + SQL-guarded cash escrow, the 30 s expiry sweep, the reserved system seller for boot-seed listings, and the shelved client-method binding that forces a runtime patch (#587). Open: guessed `next_min_bid`, unbounded search (CAT-I-05), undecodable `sellerName` | Implemented, unmerged |
| [player-ghost-aoi-cascade.md](architecture/player-ghost-aoi-cascade.md) | ADR for player-to-player AoI introduction: the `SGWPlayer` `createOnClient` ghost cascade, the cell/base split of live state vs session identity joined at emit time, the `is_introducible` load-window gate, the `aoi.player_ghost_incomplete` seam, and the two-client UAT that is still outstanding | Implemented, unvalidated |
| [first-login-cinematic-aoi-hold.md](architecture/first-login-cinematic-aoi-hold.md) | ADR (Accepted — experimental) for the #582 invisible-static-NPC mitigation: why the 2026-09-19 repro puts the drop inside the client *after* a fully ACKed delivery, the cinematic-`CollectGarbage` lead (n=1), what the hold buffers and what it deliberately does not, the `cancelMovie` / 16 s release, and the `OTEL_FILTER` gap that kept `aoi.create_emit` out of SigNoz | Implemented, unvalidated |

See also: [building.md](building.md), [connection-flow.md](connection-flow.md), [../TESTING.md](../TESTING.md)

---

### `client/` -- Game Client Analysis

Analysis of game client binaries, launcher tools, client asset inventories, and the client's measured limits. 9 documents.

| Document | Description | Status |
|----------|-------------|--------|
| [sgw-launcher.md](client/sgw-launcher.md) | **Archived.** Design of the retired egui launcher (`sgw-launcher`, deleted in LX-18): seed + patch manifest install, Atera-detection launch, single-PUT log upload. Kept for history; the current launcher is the [desktop launcher](../crates/launcher/desktop/README.md) | Archived |
| [launcher-self-update.md](client/launcher-self-update.md) | How the launcher updates itself: the signed `latest.json` feed on `launcher-current`, Minisign and signed-version checks, the Windows zip swap with `.old` rollback, manual macOS updates | Complete |
| [launcher-guide.md](client/launcher-guide.md) | User-facing guide: download the launcher zip from the stable link, first start (SmartScreen, WebView2, PhysX), install, adopt an old launcher's install, Settings, self-update; how operators prepare and publish patches | Complete |
| [launcher-distribution-setup.md](client/launcher-distribution-setup.md) | Operational runbook: GitHub Releases publish flow for content and launcher releases, and the two keys: the Ed25519 manifest key and the Minisign updater key | Complete |
| [audio-voice-inventory.md](client/audio-voice-inventory.md) | Complete FMOD audio inventory: 280 .fev + 566 .fsb files, zone ambience, music, weapons, abilities, UI, dialog VO gap analysis | Complete |
| [facefx-lip-sync.md](client/facefx-lip-sync.md) | FaceFX lip sync system: .fxa animation files, phoneme mapping, engine integration | Complete |
| [ui-layout-inventory.md](client/ui-layout-inventory.md) | UI layout inventory: all Scaleform .swf files, Lua bindings, screen types, HUD elements | Complete |
| [crash-dumps.md](client/crash-dumps.md) | SGW crash-dump pipeline: minidump capture, symbolication, what the dumps reveal about client state | Complete |
| [limits/README.md](client/limits/README.md) | Client limits: every bound the server, the lab and chaos mode run into (datagrams, windows, AoI entity counts, address space, engine pools, timing, lab capacity), each with a grade and a source, in six area files | Skeleton (CL-01); the client-limits campaign fills the `not measured` rows |

See also: [client-tools.md](client-tools.md), [launcher-exe.md](reverse-engineering/binaries/launcher-exe.md), [technical/atrealoader-exe.md](technical/atrealoader-exe.md)

---

### `tools/` -- Development Tools

Design documents for development and administration tools. The tools themselves are catalogued outside `docs/`: [tools/README.md](../tools/README.md#tools-catalog) lists every script under `tools/` and every crate binary, grouped by task (decode packets, client assets and UPK, maps and navmesh, seeds, lab and UAT, build and CI, RE, telemetry, docs), with how to run each; [crates/README.md](../crates/README.md) is the crate table. Search them before writing a new tool.

| Document | Description | Status |
|----------|-------------|--------|
| [admin-panel.md](tools/admin-panel.md) | Web admin dashboard: architecture, Flask+React stack, py_client protocol bridge, DB queries, API routes | Complete |
| [admin-api.md](tools/admin-api.md) | REST + WebSocket admin API: `crates/admin-api/` Axum implementation, routes, auth, Tauri IPC bridge | Complete |

---

### `agents/` -- AI Harness Workflow, Rules, and Skill Configuration

What an AI-assisted contributor (or their agents) needs that the code does not say: the ticket-to-PR workflow, decisions already made, known traps, and the per-repo settings that agent skills read. Entry points are [../AGENTS.md](../AGENTS.md) and the "Project rules" section of [../CLAUDE.md](../CLAUDE.md). The skill settings were scaffolded with `/mattpocock-skills:setup-matt-pocock-skills` (`/triage`, `/to-tickets`, `/to-spec`, `/domain-modeling`, `/wayfinder`) and then adapted to this repo; re-running the setup skill overwrites those adaptations, so diff before committing.

| Document | Description | Status |
|----------|-------------|--------|
| [ai-sdlc.md](agents/ai-sdlc.md) | How we build with AI: the reference behind the README's AI section (campaign files, packets, tools and models, review-loop detail, guards in detail, shipping, honest numbers) | Complete |
| [ai-sdlc-example.md](agents/ai-sdlc-example.md) | A day in the life of one packet: AH-11m (PR #1842) followed from brief to merge, with what is not recorded marked | Complete |
| [development-workflow.md](agents/development-workflow.md) | Ticket-to-PR pipeline, the roster of domain advisors under `.claude/agents/`, rules for running agents in parallel (worktrees, the build lane, one test DB each, Dev Drive seeding, cleanup), definition of done | Complete |
| [ai-harness.md](agents/ai-harness.md) | Every customization of the AI harnesses here: settings, agents, skills, hooks and guards, board, memory, review bots, and the campaign cycle with its escalation ladder | Complete |
| [doc-update-map.md](agents/doc-update-map.md) | The "what changed → what to update" map every PR is reviewed against; moved out of `CLAUDE.md` so it loads only when a PR is being finished or reviewed | Complete |
| [pre-pr-checks.md](agents/pre-pr-checks.md) | What each CI check gates and when it runs, the full annotated pre-PR command list, and the fix for each failing check; the checklist `CLAUDE.md` points to | Complete |
| [rules-and-gotchas.md](agents/rules-and-gotchas.md) | Maintainer decisions and known traps: evidence rules, protocol traps (entity clientIndex), "free" vs client-patch scoping, UI feedback, GM command channels, seeds over migrations, the pinned toolchain and build-lane traps, Windows/CRLF/Git Bash traps, client assets and RE tooling | Complete |
| [domain.md](agents/domain.md) | Where domain docs live (glossary = `spec/glossary.md`, ADRs = `architecture/`; no `CONTEXT.md` or `docs/adr/`), what to read before exploring, and what to do when sources disagree | Complete |
| [issue-tracker.md](agents/issue-tracker.md) | GitHub Issues via the `gh` CLI; repo-specific `gh` traps; the ticket body contract; PRs-as-request-surface flag (off); wayfinder map / child / blocking conventions | Complete |
| [triage-labels.md](agents/triage-labels.md) | Maps the five canonical triage roles to this repo's label strings, and defines what `ready-for-agent` and `ready-for-human` mean here | Complete |

---

### `analysis/` -- Investigation Logs

Working notes and cross-reference indexes from ongoing RE sessions.

| Document | Description | Status |
|----------|-------------|--------|
| [ci-iteration-speed.md](analysis/ci-iteration-speed.md) | Measured PR/merge-queue/container baseline, parallel validation and cache design, regression guards and validation limits | Design and validation |
| [event-net-mapping.md](analysis/event-net-mapping.md) | 420 Event_NetIn/NetOut mapped to .def methods, Ghidra addresses, handler chains (~98% coverage) | Complete |
| [bigworld-reference-index.md](analysis/bigworld-reference-index.md) | Cross-reference: BigWorld 2.0.1 source symbols to sgw.exe addresses | Complete |

---

### `audits/` -- Conformance Audits

Point-in-time conformance records. Each audit pins the spec version and the
`binary_sha256` it was run against; findings are not rewritten afterwards.

| Document | Description | Status |
|----------|-------------|--------|
| [mercury-rust-conformance-2026-05-15.md](audits/mercury-rust-conformance-2026-05-15.md) | Rust Mercury implementation vs. the [mercury-wire-format](drafts/spec/mercury-wire-format.md) bible chapter | Under review |
| [entity-property-sync-section2-audit-2026-05-16.md](audits/entity-property-sync-section2-audit-2026-05-16.md) | Section 2 of the [entity-property-sync](drafts/spec/entity-property-sync.md) chapter audited against the binary | Complete |
| [telemetry-audit-2026-06-01.md](audits/telemetry-audit-2026-06-01.md) | Telemetry + logging sweep of code landed 2026-05-31 → 2026-06-01. Companions: [architecture/observability.md](architecture/observability.md), [architecture/negative-logging-convention.md](architecture/negative-logging-convention.md) | Complete |

---

### `security-audit/` -- Server-Authority and Anti-Cheat Audits

Time-stamped security-audit records, one directory per audit. Findings are a
point-in-time snapshot and are **not** updated post-audit — remediation is
tracked through the linked GitHub issues. Index: [security-audit/README.md](security-audit/README.md).

| Document | Description | Status |
|----------|-------------|--------|
| [2026-05-31-server-authority/UMBRELLA.md](security-audit/2026-05-31-server-authority/UMBRELLA.md) | **HUB** -- Tracking record for the exhaustive server-authority / anti-cheat / anti-replay sweep across every player-facing wire surface | Complete |
| [2026-05-31-server-authority/BRIEF.md](security-audit/2026-05-31-server-authority/BRIEF.md) | Shared agent brief: evidence rules every per-category auditor worked under | Complete |
| [2026-05-31-server-authority/surface.md](security-audit/2026-05-31-server-authority/surface.md) | The client → server outbound message surface (~250 `Event_NetOut_*` classes) extracted from SGW.exe | Complete |
| [2026-05-31-server-authority/findings/](security-audit/2026-05-31-server-authority/findings/) | Per-category findings, CAT-A through CAT-O: auth, movement, combat/abilities, inventory, vendor, crafting, mail, trade, black market, mission/dialog, minigame, chat/contact, org/squad/duel, GM commands, world/space/gate | Complete |

---

### `guides/` -- How-To Guides

Practical guidance for contributors working on the RE effort or the emulator.

| Document | Description | Status |
|----------|-------------|--------|
| [getting-started.md](guides/getting-started.md) | **Start here for new contributors.** First-time tutorial: prerequisites → `setup.ps1` → verifying the server is up → connecting the client → running tests → where to go next | Complete |
| [add-a-message-handler.md](guides/add-a-message-handler.md) | **How-to.** The most common first server-side feature: route a new client message, decode the payload, do the work, reply. Tied to dispatcher seams, decode helpers, and the test types you need | Complete |
| [extend-the-content-engine.md](guides/extend-the-content-engine.md) | **How-to (quickstart).** 1-page entry point to adding a new trigger / condition / action. Defers to [content/extending-the-engine.md](content/extending-the-engine.md) for the detailed walkthrough | Complete |
| [write-a-database-migration.md](guides/write-a-database-migration.md) | **How-to.** Schema vs. migration vs. seed; the `db/scripts/` idempotent pattern; live-DB test discipline; verifying idempotency before pushing | Complete |
| [re-toolchain-setup.md](guides/re-toolchain-setup.md) | **Start here for RE.** End-to-end setup for Ghidra, x64dbg, MCP bridges, and `.mcp.json`. Includes the `pwsh setup.ps1 -WithReToolchain` automated path. | Complete |
| [reverse-engineering-with-claude.md](guides/reverse-engineering-with-claude.md) | Workflow doc: when to invoke `game-archaeology-specialist`, Six-Phase mapping to Claude Code sessions, evidence handoff to `documentation-writer`, what NOT to delegate | Complete |
| [live-research-lab.md](guides/live-research-lab.md) | **How-to + rulebook.** The "ask the running game" path: the experiment loop, the seven research rules, the merged `lab_timeline` window, and the free SigNoz Lua-VM check. Operating manual for the ADR at [architecture/live-research-lab.md](architecture/live-research-lab.md) | Complete |
| [lab-contributor-setup.md](guides/lab-contributor-setup.md) | **How-to. Start here for the lab on your own machine.** Fresh clone to a passing `lab_uat_run` row against a local server: prerequisites, the secrets table (what each token is for, who makes it, where it lives), `LoginInternal.lua` and `lab-account.json`, the daemon and `labd.env`, MCP registration for Claude Code and Codex, `lab doctor`, troubleshooting. No colo, VPN, SigNoz or Key Vault | Complete |
| [lab-evidence.md](guides/lab-evidence.md) | **How-to + reference.** How to read a lab tool's result: `evidence.verdict`, `why` codes, server corroboration, stop reports and recovery, clicks, the watch and detectors, frames, movement safety and the blind `frame-describer` | Complete |
| [reading-decompiled-code.md](guides/reading-decompiled-code.md) | Tips for reading Ghidra decompiler output, common patterns, pitfalls | Complete |
| [sgw-live-debugging.md](guides/sgw-live-debugging.md) | Live debugging SGW.exe with x32dbg + log breakpoints — manual fallback when MCP-driven flows fail; pybag incompatibility documented | Complete |
| [placing-npcs-and-objects.md](guides/placing-npcs-and-objects.md) | **How-to (content authors).** Spawn, move, turn and remove NPCs and objects in-game with the `.`-console (`.movehere`, `.lookat`, `.savespawn`), confirm with `.seedconfirm`, and hand the batch id to a developer; ends with how a developer merges a batch from SigNoz into `spawnlist.sql` | Complete |
| [organizations-uat.md](guides/organizations-uat.md) | **How-to (UAT script).** The owner's two-client acceptance test for Squads, Teams and Commands, with a one-client GM fallback per step, what to watch for, the log rows each step writes and the SigNoz query that shows them | Complete |
| [unified-uat.md](guides/unified-uat.md) | **How-to (UAT script).** One in-game acceptance test for every restored system (pets, organizations, crafting, bank, mail/chat/duels, black market, NPC AI, ability trees, dialog UI, the Cellblock, Castle and Harset zones, historical cellblocks, ring transport, GM command parity, the Debug Area), written for a non-programmer tester: common setup, the debug hub, current known issues, a suggested test order, per-system steps with their campaign step ids and SigNoz queries, and a results template. Each campaign ledger stays canonical | Complete |
| [macos.md](guides/macos.md) | **How-to (experimental).** Playing on an Apple Silicon Mac with the ad-hoc signed macOS launcher: download, drag to Applications, Open Anyway once, the Wine runtime it fetches at first install, manual updates; written as a tester checklist (checkpoints A-E, a report template) plus the SigNoz query for a Mac tester's telemetry. Not yet confirmed by a player | Experimental |
| [automated-uat.md](guides/automated-uat.md) | **How-to + reference.** Run unified-UAT rows from the live research lab: row specs as TOML in [guides/uat-specs/](guides/uat-specs/), `lab_uat_run` / `lab_uat_attest` / `lab_uat_report`, the native levels (N1/N2/N3/G/X) a PASS needs, the evidence bundle, and the Recording-results blocks it writes for the campaign ledgers | Complete |
| [uat-specs/drafts/README.md](guides/uat-specs/drafts/README.md) | **Reference.** The folder of draft row specs `lab record` writes from a person playing a section: never run by a plain `lab uat`, UNCONFIRMED until `lab golden record` agrees 5 times, TODO lines and commented rows, and how to promote one into a real spec | Complete |
| [token-profiling.md](guides/token-profiling.md) | **How-to.** Measure what AI-assisted work costs with `tools/token-profile/`: ingest, report, reconcile, validate attribution, post a merged PR's stats comment and backfill, the daily and weekly scheduled jobs, how to read a stats comment (list-price USD, a floor; integration PRs carry only their own spend), and the privacy rules | Complete |
| [autonomous-agent-kickoff.md](guides/autonomous-agent-kickoff.md) | **Kickoff prompt for unattended AI agents.** Issue selection and claim protocol, per-worktree build and DB discipline, draft-until-green PR flow with Cadacious as reviewer, budgets and escalation. Two marked deviations from the pre-PR checklist | Complete |

Two former-guides files moved to their correct homes in #344: [evidence-standards.md](reverse-engineering/evidence-standards.md) is now under `reverse-engineering/` (it's the standards reference for the RE process), and [entity-def-guide.md](engine/entity-def-guide.md) is now under `engine/` (it's reference doc on entity definition files).

---

### `reverse-engineering/` -- Ghidra Work

Annotation scripts, function naming progress, per-system RE findings, and toolchain installation references.

See [reverse-engineering/README.md](reverse-engineering/README.md) for the top-level orientation. New RE contributors should start at [guides/re-toolchain-setup.md](guides/re-toolchain-setup.md) before exploring this directory.

| Document | Description | Status |
|----------|-------------|--------|
| [README.md](reverse-engineering/README.md) | **HUB** -- Top-level orientation for the RE tree, directory map, bible relationship | Complete |
| [PLAN.md](reverse-engineering/PLAN.md) | RE plan: phases, targets, methodology | Complete |
| [STATUS.md](reverse-engineering/STATUS.md) | RE status: 101,909/168,239 functions named (60.6%), all 5 phases complete | Complete |
| [function-naming-progress.md](reverse-engineering/function-naming-progress.md) | Naming conventions, coverage metrics, per-script results | Complete |
| [address-map.md](reverse-engineering/address-map.md) | Key address table: vtables, global objects, critical functions in sgw.exe | Complete |
| [editor-source-mapping.md](reverse-engineering/editor-source-mapping.md) | Editor Ghidra map: SGW.exe function ↔ reference-source mapping for the in-game editor surface | Complete |
| [toolchain/install-ghidra-mcp.md](reverse-engineering/toolchain/install-ghidra-mcp.md) | GhidraMCP plugin install reference — manual + bootstrap-driven paths, port-fallback gotcha | Complete |

#### `binaries/` -- Binary Analysis

| Document | Description | Status |
|----------|-------------|--------|
| [sgw-exe.md](reverse-engineering/binaries/sgw-exe.md) | sgw.exe binary overview from Ghidra: sections, RTTI, function counts, layout | Complete |
| [launcher-exe.md](reverse-engineering/binaries/launcher-exe.md) | CME Launcher.exe RE analysis: patch client internals, SOAP protocol | Complete |

#### `annotation-scripts/` -- Ghidra Jython Scripts (Phase 1 — all run)

| Script | Purpose | Status |
|--------|---------|--------|
| `01_rtti_annotator.py` | Annotate functions from RTTI type-info / typeinfo structures | Complete |
| `02_ue3_exec_annotator.py` | Annotate UE3 `exec`/native-function dispatch points | Complete |
| `03_bigworld_source_annotator.py` | Map BigWorld reference-source symbols onto sgw.exe functions | Complete |
| `04_event_signal_annotator.py` | Annotate CME EventSignal emit/subscribe handlers | Complete |
| `05_mercury_annotator.py` | Annotate Mercury networking functions (Nub, Channel, Connection) | Complete |
| `06_cme_framework_annotator.py` | Annotate CME framework functions (PropertyNode, SpaceViewport, etc.) | Complete |
| `07_vtable_annotator.py` | Name vtable methods from class layouts | Complete |
| `07b_targeted_vtable_annotator.py` | Targeted follow-up pass for specific class vtables | Complete |
| `08_lua_binding_annotator.py` | Annotate Lua/Scaleform binding glue functions | Complete |
| `09_string_discovery.py` | Discover and label functions via referenced string constants | Complete |
| `10_xref_propagation.py` | Propagate names across the call graph via cross-references | Complete |

#### `findings/` -- Per-System Wire Format Findings (Phases 2–4)

| Document | Messages | Description | Confidence |
|----------|----------|-------------|------------|
| [combat-wire-formats.md](reverse-engineering/findings/combat-wire-formats.md) | 29 | Universal RPC dispatcher, abilities, effects, stats, timers | HIGH |
| [inventory-wire-formats.md](reverse-engineering/findings/inventory-wire-formats.md) | 22 | Bags, items, equipment, repair, salvage | HIGH |
| [entity-types-wire-formats.md](reverse-engineering/findings/entity-types-wire-formats.md) | 14 | Entity creation, cache stamps, version info | HIGH |
| [entity-property-sync.md](reverse-engineering/findings/entity-property-sync.md) | — | Property ID assignment, delta encoding, create/update formats | HIGH |
| [mission-wire-formats.md](reverse-engineering/findings/mission-wire-formats.md) | 11 | Mission accept, advance, abandon, rewards | HIGH |
| [organization-wire-formats.md](reverse-engineering/findings/organization-wire-formats.md) | 18 | Guild create, invite, ranks, permissions, roster | HIGH |
| [crafting-wire-formats.md](reverse-engineering/findings/crafting-wire-formats.md) | 8 | Blueprints, crafting stations, research | HIGH |
| [gate-travel-wire-formats.md](reverse-engineering/findings/gate-travel-wire-formats.md) | 6 | DHD, gate activation, zone transitions | HIGH |
| [group-wire-formats.md](reverse-engineering/findings/group-wire-formats.md) | 4 | Group authority, member coordination, mob groups | HIGH |
| [minigame-wire-formats.md](reverse-engineering/findings/minigame-wire-formats.md) | 9 | Lockpick, hacking, fishing minigames | HIGH |
| [chat-wire-formats.md](reverse-engineering/findings/chat-wire-formats.md) | 6 | Channels, whispers, emotes | HIGH |
| [mail-wire-formats.md](reverse-engineering/findings/mail-wire-formats.md) | 5 | Send, receive, attachments, delete | HIGH |
| [black-market-wire-formats.md](reverse-engineering/findings/black-market-wire-formats.md) | 6 | Auction listings, bids, buyout | HIGH |
| [contact-list-wire-formats.md](reverse-engineering/findings/contact-list-wire-formats.md) | 4 | Named lists, flags, event notifications | HIGH |
| [trade-wire-formats.md](reverse-engineering/findings/trade-wire-formats.md) | 5 | Trade initiate, offer, accept/cancel | HIGH |
| [duel-wire-formats.md](reverse-engineering/findings/duel-wire-formats.md) | 3 | Duel request, accept, resolution | HIGH |
| [pet-wire-formats.md](reverse-engineering/findings/pet-wire-formats.md) | 2 | Pet summon, commands | HIGH |
| [system-protocol-wire-formats.md](reverse-engineering/findings/system-protocol-wire-formats.md) | — | Ghidra decompilation evidence for the system/connection protocol message handlers | HIGH |
| [space-viewport-wire-formats.md](reverse-engineering/findings/space-viewport-wire-formats.md) | — | Space, viewport, and entity-lifecycle wire formats (spaceViewportInfo, enter/leave AoI) | HIGH |
| [position-movement-wire-formats.md](reverse-engineering/findings/position-movement-wire-formats.md) | — | Position and movement wire formats: avatarUpdate variants, forced position, packed coords | HIGH |
| [entity-creation-wire-formats.md](reverse-engineering/findings/entity-creation-wire-formats.md) | — | Entity creation wire formats: createBasePlayer / createCellPlayer, cache stamps | HIGH |
| [cme-event-signal.md](reverse-engineering/findings/cme-event-signal.md) | — | CME EventSignal emit pipeline + `TypedEmitInfo`/`CallbackImpl` class anatomy (V5 campaign session 1) | HIGH |
| [mercury-nub-anatomy.md](reverse-engineering/findings/mercury-nub-anatomy.md) | — | Mercury `Nub` / `BaseNub` / `ChannelInternal` / `Connection` class layouts (22 functions, 4 struct anatomies); two-channel-map design; network thread loop; `Nub::send` 4-phase pipeline; rdtsc inactivity vs our `MAX_RETRIES`; two latent wire gaps | HIGH |
| [mercury-protocol-internals.md](reverse-engineering/findings/mercury-protocol-internals.md) | — | Mercury protocol internals from the client binary: reliable sequencing, ack/nack, fragmentation | HIGH |
| [struct-field-layouts.md](reverse-engineering/findings/struct-field-layouts.md) | — | FIXED_DICT struct field layouts recovered from the client binary | HIGH |
| [combat-damage-analysis.md](reverse-engineering/findings/combat-damage-analysis.md) | — | Combat damage system from the client binary: resolution chain, multipliers, result codes | HIGH |
| [ability-resolution-pipeline.md](reverse-engineering/findings/ability-resolution-pipeline.md) | — | Ability resolution pipeline: activation → targeting → effect dispatch | HIGH |
| [effect-execution-model.md](reverse-engineering/findings/effect-execution-model.md) | — | Effect execution model from the client binary: apply/remove, pulsing, stacking | HIGH |
| [cover-system.md](reverse-engineering/findings/cover-system.md) | — | Cover system from the client binary: reservation state, surfacing channels (no direct claim message) | HIGH |
| [stat-scaling-formulas.md](reverse-engineering/findings/stat-scaling-formulas.md) | — | Stat scaling and XP progression formulas | HIGH |
| [faction-alignment-system.md](reverse-engineering/findings/faction-alignment-system.md) | — | Faction / alignment system: single-byte ClientMethod broadcasts of alignment state | HIGH |
| [state-flag-broadcast.md](reverse-engineering/findings/state-flag-broadcast.md) | — | State-flag (`BSF_*`) broadcast: how `bStateField` bits propagate to witnesses | HIGH |
| [inventory-state-machine.md](reverse-engineering/findings/inventory-state-machine.md) | — | Client-side inventory state machine: the `Inventory` class, 14 CME signals, item-tree model | HIGH |
| [weapon-ammo-pipeline.md](reverse-engineering/findings/weapon-ammo-pipeline.md) | — | Weapon / ammo pipeline: fire-gate, ammo decrement, reload warmup | HIGH |
| [crafting-state-machine.md](reverse-engineering/findings/crafting-state-machine.md) | — | Crafting state machine: discipline / research / reverse-engineer flow | HIGH |
| [loot-generation.md](reverse-engineering/findings/loot-generation.md) | — | Loot generation pipeline: roll model, eligibility, the ephemeral loot window | HIGH |
| [mission-state-machine.md](reverse-engineering/findings/mission-state-machine.md) | — | Client-side mission state machine: `MissionSet` singleton, five incoming wire messages | HIGH |
| [character-creation-pipeline.md](reverse-engineering/findings/character-creation-pipeline.md) | — | Character creation pipeline: createCharacter RPC path, validation, starting loadout | HIGH |
| [world-entry-pipeline.md](reverse-engineering/findings/world-entry-pipeline.md) | — | World entry pipeline: login → entity creation → AoI bootstrap sequence | HIGH |
| [npc-ai-state-machine.md](reverse-engineering/findings/npc-ai-state-machine.md) | — | NPC AI state machine from the client binary: states, threat, ability selection | HIGH |
| [npc-movement-pathfinding.md](reverse-engineering/findings/npc-movement-pathfinding.md) | — | NPC movement and pathfinding: navmesh use, patrol, leash behavior | HIGH |
| [spawn-system-mechanics.md](reverse-engineering/findings/spawn-system-mechanics.md) | — | Spawn system mechanics from the client binary: spawn regions/sets, population, respawn | HIGH |
| [respawn-lifecycle.md](reverse-engineering/findings/respawn-lifecycle.md) | — | Respawn lifecycle: death → respawn-point selection → placement | HIGH |
| [animation-system.md](reverse-engineering/findings/animation-system.md) | — | Animation system: sequence lookup, combat/weapon animation triggers | HIGH |
| [minigame-architecture.md](reverse-engineering/findings/minigame-architecture.md) | — | Minigame architecture from the client binary: SmartFoxServer session, per-game flow | HIGH |
| [stargate-dhd-state-machine.md](reverse-engineering/findings/stargate-dhd-state-machine.md) | — | Stargate DHD state machine; `onDHDReply` subscriber, declaration, and Rust emission audit | HIGH / MEDIUM |
| [dialog-controller-wire-flow.md](reverse-engineering/findings/dialog-controller-wire-flow.md) | — | DialogController display path: the `IsImmediate` display-versus-queue split, two active slots and eviction, the zero-button close sentinel versus the cooked `ButtonID` on a click | HIGH |
| [dialog-portrait-lookup.md](reverse-engineering/findings/dialog-portrait-lookup.md) | — | Dialog portrait and speaker-name lookup path (one handler label corrected 2026-09-21; the speaker-name track is disputed) | HIGH |
| [client-instrumentation-hookpoints.md](reverse-engineering/findings/client-instrumentation-hookpoints.md) | — | Client instrumentation hookpoints for from-scratch telemetry | HIGH |
| [client-wire-emit-suppression.md](reverse-engineering/findings/client-wire-emit-suppression.md) | — | Client-side wire-emit suppression cases (heal-focus, P90 swap) | HIGH |
| [ability-client-hook-anchors.md](reverse-engineering/findings/ability-client-hook-anchors.md) | — | Ability client hook anchors (AB-C0): outgoing-RPC seam with named arguments, Mercury sequence assignment, the press path and every silent drop branch (the `AbilitySet` not-found branch at `0x00d2afcf`), inbound payload seams, effect/cooldown/stat/state apply points, hook-gate bytes | HIGH (VERIFIED/INFERRED/UNRESOLVED marked per seam) |
| [method-116-on-teleport.md](reverse-engineering/findings/method-116-on-teleport.md) | — | `onPlayerTeleport` (116) has no client handler for any class (TG-MOV-09): why `SGWGmPlayer` drops it, what the forced-position path does instead, options for D-TG17 | HIGH (static; streaming-wait mechanism UNRESOLVED) |
| [native-combat-debug.md](reverse-engineering/findings/native-combat-debug.md) | — | Native combat debug (AB-N0): `onSendCombatDebug`/`onSendEventDebug` are server-internal, not client methods; the four `gmDebug*` NetOut events, slash keywords, non-GM drop, the chat-line path for debug text | HIGH |
| [right-click-routing-on-corpse.md](reverse-engineering/findings/right-click-routing-on-corpse.md) | — | Right-click routing on corpses: why some corpses fail to open the loot window | HIGH |
| [cooked-data-pipeline.md](reverse-engineering/findings/cooked-data-pipeline.md) | — | Cooked-data pipeline binary findings: PAK read path, resource delivery | HIGH |
| [atrea-editor.md](reverse-engineering/findings/atrea-editor.md) | — | Atrea Editor (in-game UnrealEd): architecture and exposed surface | HIGH |
| [architectural-anomalies.md](reverse-engineering/findings/architectural-anomalies.md) | — | Architectural anomalies in the CME EventSignal subsystem | MEDIUM |
| [annotation-script-shift-bugs.md](reverse-engineering/findings/annotation-script-shift-bugs.md) | — | Cyclic-shift bugs in the Ghidra annotation scripts and their impact on naming | MEDIUM |

#### `decompiled/` -- Bulk Decompiled Source Dump

Bulk Ghidra decompiler output, grouped by subsystem (`.c` files), with an index. Reference material — read the index first, not the raw dumps.

| Document | Description |
|----------|-------------|
| [00_INDEX.md](reverse-engineering/decompiled/00_INDEX.md) | **INDEX** -- Map of the 14 decompiled `.c` group files to their subsystems (game classes, BigWorld network, CEGUI, Crypto++, Scaleform, events, entities, data, systems, libraries, debug/config) |

#### `v5-campaign/` -- V5 Function-Naming Campaign

Coordination and checkpoint artifacts from the V5 mass function-naming campaign (status docs plus per-worker checkpoint JSON).

| Document | Description |
|----------|-------------|
| [CAMPAIGN_STATUS.md](reverse-engineering/v5-campaign/CAMPAIGN_STATUS.md) | **STATUS** -- Overall V5 campaign progress and per-worker rollup |
| [SESSION_2_PLAN.md](reverse-engineering/v5-campaign/SESSION_2_PLAN.md) | Session 2 plan: target areas and worker assignments |
| [WORKER_BRIEF.md](reverse-engineering/v5-campaign/WORKER_BRIEF.md) | Per-worker brief: scope, conventions, handoff format |

---

### `technical/` -- Legacy Technical Documents (historical)

Early-project RE analysis from before the reorganised `docs/` tree and the Rust rewrite. **All pages in this directory are now historical** — every file links forward to the current canonical replacement. Read them for context and original first-pass framing; do not extend them. See [`technical/README.md`](technical/README.md) for the directory orientation and the page-by-page replacement table.

| Document | Description |
|----------|-------------|
| [sgw-binary-overview.md](technical/sgw-binary-overview.md) | Binary structure, sections, RTTI analysis, function counts |
| [network-messages.md](technical/network-messages.md) | Complete 420-message catalog with IDs, names, directions |
| [mercury-protocol.md](technical/mercury-protocol.md) | Mercury reliable UDP protocol analysis |
| [mercury-audit.md](technical/mercury-audit.md) | Audit of Mercury implementation against BigWorld reference |
| [login-auth-flow.md](technical/login-auth-flow.md) | Full login and authentication flow analysis |
| [post-auth-sequence.md](technical/post-auth-sequence.md) | What happens after auth: entity creation, world entry |
| [bigworld-version-analysis.md](technical/bigworld-version-analysis.md) | BigWorld version identification (1.9.1 client) |
| [game-systems.md](technical/game-systems.md) | Game systems analysis from the binary |
| [game-data-analysis.md](technical/game-data-analysis.md) | Analysis of game data content and coverage |
| [slash-commands.md](technical/slash-commands.md) | Client slash command handler analysis |
| [server-feasibility.md](technical/server-feasibility.md) | Server emulation feasibility assessment |
| [source-reconstruction-feasibility.md](technical/source-reconstruction-feasibility.md) | Source code reconstruction feasibility |
| [building.md](technical/building.md) | Build process technical details |
| [launcher-exe.md](reverse-engineering/binaries/launcher-exe.md) | Launcher binary analysis (canonical copy lives under `reverse-engineering/binaries/`) |
| [atrealoader-exe.md](technical/atrealoader-exe.md) | AtreaLoader binary analysis |
| [atrealoader-config.md](technical/atrealoader-config.md) | AtreaLoader configuration format |
| [atrearl-loader.md](technical/atrearl-loader.md) | AtreaRL.dll — the runtime patcher injected into SGW.exe (hooks, sniffer, two-gate activation) |

## Key Data Sources

The most important files and directories for RE work, located relative to the project root.

| Source | Path | What It Contains |
|--------|------|------------------|
| Entity definitions | `entities/defs/*.def` | XML property/method definitions for all 18 entity types |
| Entity registry | `entities/entities.xml` | Master entity type list with type IDs |
| Interface definitions | `entities/defs/interfaces/*.def` | Shared property/method sets used across entity types |
| Custom type aliases | `entities/custom_alias.xml` | Type mappings for entity property serialization |
| Python game scripts | `python/` | 164 files: entity behavior, missions, combat, interactions |
| Database schema | `db/database.sql`, `db/sgw/`, `db/resources/` | PostgreSQL schema (split into per-domain directories) |
| Cooked game data | `data/cache/*.pak` | Client resource packs (items, abilities, effects, etc.) |
| Effect/mission scripts | `data/scripts/` | Source .script XML files (visual node graphs) |
| Space definitions | `entities/cell_spaces.xml` | Zone/cell partitioning configuration |
| Server configs | `config/*.config` | Service configuration (ports, DB, tuning parameters) |
| BigWorld reference | *(external)* | BigWorld 1.9.1 + 2.0.1 source for protocol/architecture reference |
| sgw.exe Ghidra project | *(external)* | The primary RE target, loaded in Ghidra |

## Phase Roadmap

| Phase | Focus | Status |
|-------|-------|--------|
| **Phase 1** | World Entry -- Login, auth, shard selection, world entry, movement | COMPLETE |
| **Phase 2** | Expanding Content -- More zones, stargate travel, chat, crafting | In Progress |
| **Phase 3** | Social Systems -- Organizations, mail, auction house, minigames | Planned |
| **Phase 4** | Polish -- AI patrols, loot tables, XP curves, stat scaling | Planned |
| **Phase 5** | Modernization -- Dependency upgrades, CMake build, CI/CD, Docker | Planned |

See [Project Status](project-status.md) for detailed breakdown of each phase.

## Evidence Standards

All RE documentation uses a three-tier confidence system to distinguish verified facts from educated guesses.

| Level | Label | Meaning |
|-------|-------|---------|
| **HIGH** | Confirmed | Directly verified in Ghidra disassembly, confirmed by BigWorld reference source, or tested in live emulator |
| **MEDIUM** | Probable | Strong indirect evidence: consistent string references, RTTI matches, behavioral correlation with reference source |
| **LOW** | Speculative | Inferred from naming patterns, partial decompilation, or analogy with similar systems; needs further verification |

When documenting findings, always state the confidence level and cite the evidence basis (address, function name, reference source file, or test observation). See [Evidence Standards](reverse-engineering/evidence-standards.md) for full details.

## Contributing

For the full contribution guide — scope, code style, PR conventions, where to find a first issue, how content-chain work differs from protocol work — see **[../CONTRIBUTING.md](../CONTRIBUTING.md)** at the repo root.

When adding or updating documentation specifically:

1. Place documents in the correct subdirectory per the map above.
2. Use relative links for all cross-references within `docs/`.
3. Tag every claim with a confidence level (HIGH / MEDIUM / LOW).
4. Include Ghidra addresses or source references where applicable.
5. Update this README when adding new documents.
6. Update the doc-update map in [agents/doc-update-map.md](agents/doc-update-map.md) so reviewers can verify the right files were touched.

Reporting a security issue? See **[../SECURITY.md](../SECURITY.md)** for the private reporting path. Project conduct expectations are in **[../CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md)**.

- [Mac launcher runtime provisioning evidence](analysis/playtests/2026-10-03-macos-wine/runtime-provisioning.md) — pinned runtime inventory, process ownership and distribution gates.
