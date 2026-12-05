# repo-split: a public knowledge wiki and a slimmer server repo

> **Status:** design proposal v2, 2026-12-05, reconciled the same day with the verified [Guild Wars 1 wiki reference](gw1-wiki-reference.md) (§ Reconcile below). No packets yet. The owner decisions left open in § 10 gate the packet slicing; Phase 0 needs none of them.
> **Measured on:** the working tree of `claude/repo-structure-docs-split-4ertdq`, 11,559 tracked files. Counts are `git ls-files`; sizes are `du` of the working tree.
> **Companion files:** [wiki-design.md](wiki-design.md) (namespaces, rights, Cargo, templates, Main Page, lab evidence pages, the Guild Wars 1 model), [migration-verify.md](migration-verify.md) (the translate-and-verify pipeline, the secrets-scrub gate, checklists per page type, verifiers, packet shapes) and [gw1-wiki-reference.md](gw1-wiki-reference.md) (what the Guild Wars 1 wiki does, read 2026-12-05).

## Changes from v1

The owner ruled on 2026-12-05. These rulings replace v1 D1, D2 and D13:

| v1 | v2 |
|---|---|
| D1: a git repo (`Cimmeria-kb`) is the source of truth, with `kb-mcp` over a local clone | A **public MediaWiki** is the source of truth for knowledge: human-readable and human-editable on the internet, with MCP read and write (§ 4.2). Site code (templates, Lua modules, Cargo schema) stays in git, and data that tests read stays in the server repo, mirrored to the wiki by a bot. |
| D2: a rendered MkDocs view over the repo | Dropped. The wiki is the view. |
| D13: `security-audit/` and `audits/` private | **Everything is public**, security material included. Only secrets are excluded: keys, credentials, account names, IPs and the like. A secrets-scrub gate runs at four points (§ 7.3). |
| Phase 1 "copy the docs into the KB" | **Translate and verify**: every page is checked against the current code and the RE evidence before it enters the wiki. Stale material enters as an archived page or not at all (§ 7.2). |
| no lab pages | **Templated lab evidence pages** generated from the UAT evidence bundle, with a review workflow for outside reviewers ([wiki-design.md § 8](wiki-design.md#8-lab-evidence-pages)). |
| no model | The **Guild Wars 1 wiki** is the model, as read on 2026-12-05 ([gw1-wiki-reference.md](gw1-wiki-reference.md)): a Main Page of `Main page box` templates with transcluded or queried dynamic parts and a proposal page for changes; one infobox per article type that assigns every category, "missing X" maintenance ones included, and never says "Unknown"; one formatting guideline per type with a skeleton and a fixed section order; a notice vocabulary; dated confirmation notes; a per-page history template ([wiki-design.md § 1](wiki-design.md#1-the-model-guild-wars-1-wiki)). |

The v1 findings, inventory and staleness audit (§ 1-3) still hold. Where v2 changes a destination in the inventory, the row says "(v2)".

### Reconcile with the GW1 reference

The first v2 draft described the Guild Wars 1 wiki partly from memory. Every GW1 claim now rests on [gw1-wiki-reference.md](gw1-wiki-reference.md) (nine pages, all read with status 200 on 2026-12-05), or has been removed. The design changes that followed, all in [wiki-design.md](wiki-design.md):

| Area | Draft v2 | Reconciled v2 |
|---|---|---|
| Main Page | every box a transcluded subpage | GW1's build: `{{Main page header}}`, `{{Latest update}}`, `{{Main page box}}` blocks, `{{Main page footer}}`; only the dynamic boxes (featured page, latest activity) are subpages or Cargo queries; the hub boxes are one click deep and change through `Main Page/editcopy` (§ 4.6, § 7) |
| Infoboxes | categories not specified; `handling: unknown` allowed | each infobox assigns content, "none" and `<Kind> missing <field>` categories from its parameters; an unknown value is left out, and the lint bot flags placeholders (§ 4.2, § 5) |
| Notices | every notice from parameters; any hand-placed notice an error | two families: lifecycle notices from `{{Lifecycle}}` only (the S2 fix stays), and an editorial vocabulary placed by hand with a reason and a date, grouped as GW1 groups its notices (§ 4.4; § 8 rule 4 below) |
| Formatting guidelines | one per kind, a section list | a general guide that wins on conflict, then one guide per type in four groups, each with a skeleton, a fixed section order, the stub's removal criteria and an under-review or accepted banner (§ 6) |
| Confirmation notes | `{{Confirmed}}`, unstored | dated, typed (`client`, `lab`, `re`, `legacy`, `capture`), stored in a `Confirmations` Cargo table, on the article rather than the talk page; no `Protocol:` page for an unconfirmed name (§ 4.3, § 6) |
| History | `{{Change history}}` rows on the page | rows stored in a `Changes` Cargo table, wire rows written by the sync bot, an `unchanged=` form (GW1's `Unchanged skill history`) (§ 4.3) |

## 0. Summary

The repo carries about 3,700 knowledge files (docs, agent memory, plans and reports, 32 % of tracked files) next to the code, and most of them have no machine-readable status. An agent that greps sees closed campaigns, historical ADRs and superseded decisions ranked next to current ones. Moving files out helps only if the store they move to separates current from superseded by metadata and filters by it by default. So the plan has four parts:

1. **A lifecycle rule first** (frontmatter `status` and `superseded_by`), in the repo, now (Phase 0). The frontmatter keys are the wiki's infobox parameters, so the work carries over.
2. **A public MediaWiki with Cargo**, modelled on the Guild Wars 1 wiki: every page carries an infobox whose `status`, `superseded_by` and `last_verified` are stored in a queryable Cargo table; status notices come from those parameters, never by hand, and editorial notices come from a fixed vocabulary; archived pages live in their own namespace, so search by agents (MCP) and by readers excludes them by construction.
3. **A translate-and-verify migration**, packetised by area: each doc is triaged, translated, scrubbed of secrets, verified by the domain advisor for its area against the code and the RE evidence, published to a `Draft:` namespace, reviewed and promoted. Each area ends with a cut-over PR that deletes it from the server repo.
4. **Tool repos carved out along the crate graph** (unchanged from v1): launcher, tools (lab, devkit, editors, RE scripts) and a read-only legacy archive.

## 1. Findings

| # | Finding | Evidence |
|---|---|---|
| F1 | `docs/` holds 2,877 tracked files (97 MB). `docs/analysis/` alone holds 2,229 files in 100 campaign folders. | `git ls-files docs` |
| F2 | Only 186 of 2,491 Markdown files under `docs/` have frontmatter, and about 10 carry a real `status:` key (all in `docs/spec/`). Every other status is free text, in at least six shapes: `> **Status**:`, `**Status:**`, `## Status`, `title: "... (historical)"`, an italic heading, and a `HISTORICAL banner` line. No filter can read them. | grep for `^last_updated:` and `^status:` |
| F3 | There is no ADR series. "ADR" is an informal heading. Decision records live in `docs/architecture/` (53 files) and in campaign ledgers as `D-xx` rows. | `docs/architecture/*.md` headers |
| F4 | The server binary's dependency closure is 42 crates. Outside it: `client-hookgate`, `client-launch`, `client-patches`, `client-telemetry`, `defs`, `lab`, `lab-cli`, `launcher-core`, `navmesh-extractor`, `patchset`, `sgw-testhost`, `start32`, `supervisor`, `test-support`, `upk`, `upk-objects`, `wireclient`, plus `crates/launcher/desktop` (not a workspace member), `src-tauri`, `tools/ContentEditor`, `tools/SceneEditor` and `tools/spec-lint`. | Cargo.toml walk (normal and build deps) |
| F5 | `cimmeria-lab-mcp` is **compiled into the server** (`crates/server`, `crates/base-session` depend on it). The lab's MCP endpoint cannot leave with the lab. | `crates/*/Cargo.toml` |
| F6 | Code reads docs at build and test time: `include_str!` of `docs/protocol/cell-method-dispatch-table.md` (lab `slash_catalog.rs`); `patch-wire` and `client-telemetry` tests read both dispatch tables; `patchset` reads `docs/commands.md`; `admin-api` reads `docs/operations/signoz/*.json`; `base-crafting` reads `docs/analysis/crafting/source/blueprint-items.csv`; the lab reads `docs/guides/uat-specs/` (49 refs) and `docs/analysis/hub-pass-uat/briefs`. | grep of `crates/**/*.rs` |
| F7 | 705 Rust comment citations point at 225 distinct doc files (243 into `architecture/`, 162 `analysis/`, 107 `reverse-engineering/`, 67 `protocol/`). The seeds under `db/` cite docs 271 times, 211 of them into `analysis/`. Moving a doc breaks these silently; nothing compiles them. | grep |
| F8 | Tools that generate committed seeds or data, or that gate server CI, are server-adjacent, not standalone: `ability_mechanics`, `ability_trees`, `crafting`, `client-patches`, `npc-roster`, `telemetry-coverage`, `crate-graph`, the navmesh build scripts, `test-live-db.*`, the container smokes, `main-red`, `testhost`. `test.yml` treats `docs/protocol/`, the NPC roster registers and the weapon-requirement audit doc as code. | test.yml lines 60-70, tools READMEs |
| F9 | The harness is wired to repo paths: `shell_guard.py` requires `tools/build-lane/lane.*`; `report_contract.py` holds a verbatim copy of `tools/token-profile/metrics/transcripts.py` (parity checked by HT-09); `orchestrator_guard.py` allows writes under `docs/analysis/**`. Agents and skills cite `docs/` 206 times (mirrors in `.codex/` and `.agents/` another 207). | `.claude/hooks/`, grep |
| F10 | `.claude/agent-memory/` holds 816 files across about 25 agents; 674 have no `INVALIDATED WHEN`, and 57 carry in-place supersession notes. | grep |
| F11 | The Dockerfile copies `tools/` and `src-tauri/` because they are workspace members. | docker/Dockerfile:93-94, 114-115 |
| F12 | `deprecated/` (495 files, 31 MB) is cited as legacy-behavior evidence by four advisor agents and `rules-and-gotchas.md`. It cannot simply be deleted. | grep |
| F13 | 28 workflows; about 20 reference `tools/` or `docs/` paths. Six are launcher-only, one is lab-only, four are docs-only (`figure-sources`, `figure-style`, `spec-lint`, `spec-touch`). | `.github/workflows/` |
| F14 | No repo record of the Copilot revert incident was found. The owner's PR number would make a good replay test (§ 7, acceptance). | grep |
| F15 | (v2) The repo has no secret scanner: no gitleaks, trufflehog or detect-secrets config, and no workflow that scans. A crude pattern finds dotted quads in 125 files under `docs/` and `.claude/agent-memory/` (186 distinct values outside loopback and RFC 1918, many of them likely version strings; 12 private) and path- or credential-shaped strings (`C:\Users\<name>`, `/home/<name>/`, `Bearer`, `password=`) in 66 files. The gate needs an allowlist, and the counts are an upper bound, not a leak count. | `git grep -E` over `docs` and `.claude/agent-memory` |
| F16 | (v2) No `LICENSE` file is tracked; only the workspace `Cargo.toml` says `license = "MIT"`. A public wiki needs a stated content licence before its first outside edit (D20). | `git ls-files`, `Cargo.toml:134` |
| F17 | (v2) The lab already writes a structured evidence bundle per run: `run.json` (server build, client fingerprint, account, characters, spec SHAs, owner approvals) and one JSON per row (`result`, `reasons`, `flags`, `required_native`, `native_used`, `actions[]`, `clauses[]`, `anchor`, `attachments[]`, `attestations[]`), plus `ledger.md`. A publisher can map it onto a template field by field. `run.json` holds the account name and host paths, which the scrub must remove. | `docs/guides/automated-uat.md` § The evidence bundle |
| F18 | (v2) `wiki.guildwars.com` first answered our fetchers with 403 (archive workarounds are not allowed). A headless-Chromium read of nine pages on 2026-12-05 then succeeded, every page with status 200, and is recorded in [gw1-wiki-reference.md](gw1-wiki-reference.md). Every GW1 claim in this design rests on that reference. What it does not cover (how notices are placed, talk-page and patrol practice, navboxes) is our own design and is not attributed to GW1 ([wiki-design.md § 1.1](wiki-design.md#11-what-we-take-from-it)). | gw1-wiki-reference.md |

## 2. Inventory

Classes: **core** (server-core, keep), **adj** (server-adjacent, keep), **tool** (tooling, own repo), **kb** (knowledge; v2: the wiki, after translate-and-verify), **arch** (archive or delete).

### Top level

| Path | Files | Size | Class | Note |
|---|---:|---:|---|---|
| `crates/` (42 in the server closure) | ~3,700 | | core | server, services, wire, cell-*, base-*, db access |
| `crates/` (not in the closure) | see below | | adj / tool | split per crate below |
| `db/` | 585 | 29 MB | core | seeds and schemas; `db/scripts/` (12) stays under the no-migration rule |
| `entities/` | 48 | 608 KB | core | `.def` sources for `cimmeria-defs`; (v2) the sync bot generates the wiki's entity and message infobox data from them |
| `data/spaces/` | 51 | 199 MB | core | runtime space and navmesh data; LFS is out of scope here |
| `data/cache/` | 21 | 22 MB | adj | cooked `.pak` caches; verify the reader before any move |
| `data/client-patches/` | 71 | 1.1 MB | adj | generated by `tools/client-patches/` |
| `config/`, `.cargo/`, `Cargo.*`, `rust-toolchain.toml`, `clippy.toml` | | | core | |
| `docker/` | 34 | 280 KB | core | container build and compose |
| `bootstrap/`, `setup.ps1`, `db.bat`, `build.sh`, `patch-client.ps1` | 39 | 340 KB | adj | dev bootstrap; `setup.ps1` fills `external/` (Recast and friends) |
| `fuzz/` | 4 | 24 KB | core | |
| `game/` | 2 | 12 KB | adj | placeholder |
| `.claude/` agents, skills, hooks, settings | 39 | ~500 KB | adj | harness; stays (§ 5) |
| `.claude/agent-memory/` | 816 | 4.1 MB | adj / kb | owner decision D4 |
| `.claude/plans/` | 5 | 116 KB | arch | March 2026 plans, all historical |
| `.claude/reports/` | 24 | 156 KB | kb | campaign worker reports; (v2) summarised on their campaign's page, not imported one by one |
| `.claude/superpowers/` | 2 | 44 KB | arch | `plans/`, `specs/`; verify, likely archive |
| `.codex/`, `.agents/`, `.opencode/`, `.github/instructions`, `copilot-instructions.md` | | | adj | harness mirrors and instruction files |
| `.github/workflows/` | 28 | | adj | split per § 6 |
| `docs/` | 2,877 | 97 MB | kb (mostly) | split below |
| `tools/` | 549 | 6.5 MB | adj / tool | split below |
| `deprecated/` | 495 | 31 MB | arch | legacy C++ and Python; read-only archive repo (D10) |
| `src-tauri/` + `frontend/` | 89 | 1.8 MB | tool | `cimmeria-app`, a Tauri GUI wrapping the server (D8) |
| `README.md`, `AGENTS.md`, `CLAUDE.md`, `TESTING.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md` | | | adj | stay |
| `CHANGELOG-since-v2026-05-23.1.md` | 1 | 8 KB | arch | a May 2026 survey of 12 PRs, at the root |

### Crates outside the server closure

| Crate | Files | Class | Destination |
|---|---:|---|---|
| `launcher/desktop` | 689 | tool | `Cimmeria-launcher` |
| `launcher-core` | 90 | tool | `Cimmeria-launcher` (depends on `client-launch`, `cooked-pak`, `patchset`) |
| `patchset` | 22 | tool | `Cimmeria-launcher` (depends on `upk`) |
| `client-launch` | 8 | tool | `Cimmeria-launcher`; the lab takes a git dep |
| `start32` | 3 | tool? | verify its role; likely launcher |
| `lab` | 462 | tool | `Cimmeria-tools` (depends on `cimmeria-minigame`, `client-launch`) |
| `lab-cli` | 171 | tool | `Cimmeria-tools` |
| `lab-mcp` | 36 | core | **stays**: compiled into the server (F5) |
| `client-patches`, `client-telemetry`, `client-hookgate`, `sgw-testhost` | 264 | adj | stay (D9): wire contract via `patch-wire`, `def_order` tests, `client-dll-boot` CI |
| `wireclient` | 51 | adj | stays: headless end-to-end test client over `services` |
| `test-support`, `defs` | 25 | core | stay (dev and build deps) |
| `upk`, `upk-objects`, `navmesh-extractor` | 193 | adj | stay: the navmesh and cover data pipeline |
| `supervisor` | 2 | ? | verify; small |
| `tools/ContentEditor`, `tools/SceneEditor` | 123 | tool | `Cimmeria-tools` or archive (D8) |
| `tools/spec-lint` | 3 | kb | (v2) retired at the Bible's cut-over; its checks become wiki lint-bot rules |

### docs/

| Subdir | Files | Size | Class | Note |
|---|---:|---:|---|---|
| `analysis/` (closed campaigns) | ~2,150 | ~58 MB | kb (archive tier) | includes `sgw-handoff-pack-v1.2` (70 files, 17 MB); (v2) one `Campaign:` page per campaign, raw files linked by permalink (D24) |
| `analysis/` (active campaigns) | ~80 | | adj while active | D3 |
| `analysis/` code-read data | few | | adj | crafting CSV, NPC roster registers, weapon audit, dev-workbench evidence, hub-pass briefs (§ 5) |
| `reverse-engineering/findings`, `v5-campaign`, `annotation-scripts`, `toolchain`, `binaries` | 197 | 4 MB | kb | |
| `reverse-engineering/decompiled` | 15 | 20 MB | kb (raw, unindexed) | large C dumps; (v2) not wiki pages: a release asset (D12) |
| `architecture/` | 53 | 2.0 MB | kb | ADRs to be numbered (§ 8) |
| `protocol/` | 15 | 416 KB | adj | read by tests and `include_str!` (F6); (v2) mirrored to `Protocol:` pages by the sync bot |
| `agents/` | 10 | 236 KB | adj | the harness's operating rules |
| `spec/` + `drafts/` | 105 | 2.4 MB | kb | the Bible and its drafts (D11) |
| `guides/uat-specs/` | 38 | 1.1 MB | tool | read by the lab; moves with it |
| `guides/` (rest) | 18 | 0.9 MB | kb | |
| `operations/` | 23 | 456 KB | kb, except `signoz/*.json` | the JSON is read by admin-api tests |
| `engine/`, `gameplay/`, `content/`, `client/`, `technical/`, `testing/`, `tools/` | 126 | 3.5 MB | kb | |
| `security-audit/`, `audits/` | 22 | 0.9 MB | kb | (v2) public, after the scrub (D13 resolved) |
| `gap-analysis*`, `project-status.md` | 9 | 0.3 MB | kb | status docs |
| `commands.md`, `openapi.json` | 2 | | adj | read by tests |
| other root docs (`readme.md`, `building.md`, `troubleshooting.md`, ...) | 12 | | kb, `building.md` adj | |

### tools/

| Tool | Files | Class | Destination |
|---|---:|---|---|
| `build-lane` | 71 | adj | **stays** (D5): the hooks and every agent call it |
| `agent-skills` (sync, memory lint) | 23 | adj | stays: CI checks mirror drift |
| `docs-gen` | 8 | adj + kb | split: in-repo blocks stay; (v2) the KB counts become Cargo queries on the wiki |
| `ability_mechanics`, `ability_trees`, `crafting`, `client-patches`, `npc-roster`, `telemetry-coverage`, `crate-graph`, `testhost`, `main-red`, `content-release` | 59 | adj | stay (F8) |
| root scripts: navmesh build, live-DB test, container smoke, schema snapshot, `*_smoke.sql`, `lint-md.*` | ~25 | adj | stay |
| `lab` | 17 | tool | `Cimmeria-tools` |
| `launcher-release` | 12 | tool | `Cimmeria-launcher` |
| `token-profile`, `build-metrics`, `build-hygiene`, `dev-drive`, `ci-runners`, `signoz` | 183 | tool | `Cimmeria-tools/devkit` |
| `re`, `minigame-swf`, `map-lab`, root RE one-offs (`pcap_*`, `upk_parser.py`, `kismet_extractor.py`, `re_parity.py`, ...) | ~30 | tool | `Cimmeria-tools/re` |
| `spec-lint`, `check-figure-sources.*`, `lint-figure-style.*`, `add_doc_metadata.py` | ~8 | kb | (v2) retired at the cut-over of the areas they lint |
| `ContentEditor`, `SceneEditor` | 123 | tool | D8 |
| (v2, new) `tools/wiki/` | | adj | the site code (templates, modules, Cargo schema), the migration tools (triage, translate, scrub, publish) and the lab evidence publisher; moves to `Cimmeria-tools` in Phase 7 |

Net effect (estimate; D4 and D8 move it by a few hundred): the server repo goes from about 11,560 to about 6,000 tracked files, and from about 2,500 Markdown files to about 200 (crate READMEs, `docs/agents`, `docs/protocol`, active campaigns, the root docs).

## 3. Staleness audit

Concrete cases an agent can read as current today.

| # | Where | What misleads |
|---|---|---|
| S1 | `docs/architecture/live-research-lab.md` | Headed "ADR", `Status: Proposed` (last updated 2026-10-11). The lab is built: `crates/lab` (462 files), `lab-mcp` compiled into the server, `lab.yml` CI. A reader concludes the lab does not exist yet. |
| S2 | `.claude/plans/2026-03-06-sgw-launcher-design.md` | Two stacked banners: "Historical, retired 2026-10-11 ... the launcher is now `crates/launcher/desktop`", then "SUPERSEDED 2026-05-20 ... replaced by the egui + seed/patch" launcher, which was itself deleted in LX-18. A sparse read that starts below the first banner takes egui as current. The body describes `tools/SGWLauncher/`, deleted in LX-19. |
| S3 | `docs/architecture/server-systems.md` | Superseded only in its frontmatter title. It is still linked from `docs/agents/doc-update-map.md` and from five live architecture docs (`gm-cell-method-gating`, `movement-validation`, `observability`, `scaling-analysis`, `server-infrastructure-proposals`). |
| S4 | `docs/architecture/service-architecture.md` | Says the topology is current, then its "Source Files" tables cite deleted C++ paths (`src/authentication/`, `src/baseapp/`), and "Common Infrastructure" describes SOCI and the Python REPL. Section-level reads land on the stale half. |
| S5 | `docs/architecture/` as a folder | Five historical docs (`tech-stack-replacement`, `migration-roadmap`, `python-console`, `tauri-rewrite`, `data-driven-content-engine`) sit beside accepted ADRs. `.github/copilot-instructions.md:84` points Copilot at "Architecture: `docs/architecture/`" wholesale, and `docs/readme.md` links all five. |
| S6 | `docs/analysis/ability-mechanics/lab-uat-and-telemetry.md:78,84` | Row D-AU1 still reads `PROPOSED` ("graded runs use a local server"). Six rows later D-AU8 says "Supersedes D-AU1": every run is on the colo. Nothing on the D-AU1 row says so. |
| S7 | `docs/analysis/ability-trees/` | `audit.md` § 3 says Phase 0 D4 (Tau'ri as a fourth branch) and "cap stays 20, 2 points per level" are superseded by v2 (D-AT02, cap 50). The Phase 0 material and the FINAL v1 handoff still sit in `source/`, unmarked at the claim. |
| S8 | campaign lineages | `castle-rebuild` to `castle-cellblock-rebuild` to `castle-continuation`; `harset-rebuild` to `harset-continuation`; the `npc-combat-v1-2` and `npc-combat-v2` reports to `npc-combat-master`. Nothing in the folder names or an index says which one is live. |
| S9 | `.claude/agent-memory/` | 57 memories hold in-place reversals: `combat-systems-advisor/navmesh-los-reliability.md` ("Superseded by NA31"), `npc-ability-sets.md` ("Superseded 2026-09-28 by #919"), `aoi-witness-broadcast/project_na37_...` (superseded by NA38). The always-loaded `MEMORY.md` index lines can still assert the old fact. |
| S10 | `docs/drafts/spec/` (100 files) next to `docs/spec/` (5) | The drafts are in the search path on purpose, which is why CLAUDE.md has to say "a draft chapter is a claim, not evidence". |
| S11 | `CHANGELOG-since-v2026-05-23.1.md` (root) | "What's changed since the May 23 release", 12 PRs through 2026-05-24. It sits at the root, where agents look first. |
| S12 | Rust citations | 705 comments cite docs by path. A comment that cites a superseded decision looks like a live rationale. That is the shape of the Copilot revert. |

The pattern: supersession is written **inside** the old text (a banner, a later row, a sibling audit), never in metadata, and the old text stays in the same folder, so search ranks it the same. The wiki design answers each case: a parameter-driven notice (S1-S4, S6, S7), the `Archive:` namespace (S5, S11), a lineage navbox on `Campaign:` pages (S8), the `Spec:` draft status and its claim notice (S10), and `wiki:` references checked against an index (S12).

## 4. Target topology

### 4.1 Repos and services

| Repo or service | Holds | Builds against |
|---|---|---|
| `Cimmeria` (server) | the 42-crate server closure, `lab-mcp`, client DLLs and `patch-wire`, `wireclient`, `upk` and the navmesh pipeline, `db/`, `entities/`, `data/`, `docker/`, `bootstrap/`, the build lane, the harness (`.claude/`, mirrors), seed generators, `docs/protocol`, `docs/agents`, active campaign folders; (v2) `tools/wiki/` until Phase 7 | itself |
| **Cimmeria Wiki** (service, v2) | all other knowledge, as pages: systems, protocol prose, entities, ADRs, RE findings, guides, the Bible, status, security audits, campaign summaries, lab evidence | the sync bot reads a pinned server SHA |
| `Cimmeria-wiki-dump` (v2, replaces `Cimmeria-kb`) | weekly XML dump of current revisions, the Cargo table export, `index.json` (title, kind, status, successor), the restore runbook; written only by a bot, after the scrub | none |
| `Cimmeria-launcher` | `launcher/desktop`, `launcher-core`, `patchset`, `client-launch`, probably `start32`; `tools/launcher-release`; six launcher workflows | git dep on `Cimmeria` by tag (`cooked-pak`, `upk`) |
| `Cimmeria-tools` | `lab/`, `lab-cli/`, `tools/lab`, the UAT specs and briefs; `devkit/`; `re/` scripts; `wiki/` (from Phase 7); editors if kept (D8) | git deps on `Cimmeria` (`cimmeria-minigame`) and `Cimmeria-launcher` (`client-launch`) |
| `Cimmeria-legacy` (archived, read-only) | `deprecated/` | none |

`Cimmeria-tools` is one repo rather than four (lab, devkit, editors, RE) because the goal is the server repo's hygiene; how the tooling splits among itself matters less than the number of repos to operate. D6 covers the alternative.

### 4.2 The knowledge store: the wiki is the source of truth

**Decision (owner ruling, engine per D17):** a public MediaWiki on the current LTS release, with Cargo for queryable template data, is the source of truth for knowledge. v1 chose git because it gave five things. The wiki recovers each one:

| What git gave | How the wiki gives it |
|---|---|
| Review before merge | Agents never edit content namespaces: they write to `Draft:`, and a promoter bot applies a draft only after a recorded approval (§ 4.4). Human edits are patrolled; ADRs, `Lab:` and site code are restricted by namespace (Lockdown). |
| CI | A lint bot checks the lifecycle rules nightly and on demand, and fills maintenance categories (§ 8); AbuseFilter blocks secret-shaped text on save (§ 7.3). |
| Atomic supersession | A `Draft:Changeset/<id>` page lists every page a supersession touches; the promoter applies them in one run; a status-namespace mismatch older than 24 hours lands in a maintenance category. |
| Blame and history | Page history, with every agent edit tagged (`agent-edit`) and its summary naming campaign and packet; the weekly dump puts the history in git as well. |
| Deterministic search | Filtering is deterministic by construction: archived pages live in `Archive:`, drafts in `Draft:`, and the agent MCP confines search to the content namespaces. Ranking is the engine's; citations pin a revision (`Title@oldid`). D25 covers an offline, fully deterministic reader if the acceptance test needs it. |

Two things stay in git, on purpose:

- **Site code.** Templates, Lua modules, the Cargo schema and `MediaWiki:` messages are code: a bad infobox edit corrupts a Cargo table for every page using it. Their source is `tools/wiki/site/`, reviewed by PR, and a deploy bot pushes it on merge; on the wiki those namespaces are edit-protected to the deploy bot and sysops.
- **Data that tests read.** The dispatch tables, `.def` files, `docs/commands.md` and the other F6 inputs stay in the server repo. The sync bot generates the matching infobox data on the wiki (`<Page>/gen` subpages) from a pinned server SHA, one way. Prose on those pages is wiki-native. This is the wiki form of the repo rule "never hand-edit a generated block".

**Engines considered.**

| Engine | Templates and infoboxes | Queryable metadata | MCP | Fit |
|---|---|---|---|---|
| **MediaWiki + Cargo** (chosen) | full: templates, ParserFunctions, Lua (Scribunto), navboxes; the Guild Wars 1 wiki is MediaWiki, and its Main Page source is templates plus `#dpl` queries (reference § A), which Cargo queries replace here | Cargo 3.9.5 (MW 1.42+): SQL tables declared by templates, queryable from pages, the API and Lua | ProfessionalWiki/MediaWiki-MCP-Server (TypeScript, MIT, read and write, auth for writes, Cargo and SMW tool packs) | best; Markdown needs translation (pandoc plus our infobox step), which the verify pipeline does anyway |
| MediaWiki + SMW 7.4.1 | same | richer semantics, heavier, steeper | same server, SMW pack | kept as the fallback if Cargo is not available on the chosen host |
| Wiki.js | no template system | tags only | ni-c/wikijs-mcp (62 tools, history, diff, restore, read-only mode, path confinement; default search indexes titles and descriptions only) | Markdown-native and git-sync, but no infoboxes, no queryable status |
| DokuWiki | plugins | plugins | cosmocode plugin, immature | weak |
| BookStack, Outline, XWiki | limited (XWiki strong but heavy) | XWiki only | unverified | weak |

The second MCP server found (olgasafonova/mediawiki-mcp-server, Go, about 43 tools) is unverified and is not adopted. Search starts on the default MediaWiki backend; CirrusSearch (an OpenSearch container) is added only if the 20-question test in § 7.5 ranks poorly.

### 4.3 Namespaces and page identity

The full rights matrix and the template set are in [wiki-design.md](wiki-design.md). In short:

| Namespace | Holds | Stable id |
|---|---|---|
| (main) | systems, reference, guides, runbooks | the title |
| `Protocol:` | entities (`Protocol:Player`) and methods and messages (`Protocol:Player.useAbility`) | entity and method name; the typeID is the client's clientIndex |
| `ADR:` | numbered decisions (`ADR:0042`) | the number, assigned at promotion (D14) |
| `RE:` | reverse-engineering findings | a kebab slug |
| `Spec:` | the Bible: verified chapters and drafts (D11) | the chapter slug |
| `Campaign:` | one summary page per campaign (`Campaign:ability-trees`) | the campaign folder name |
| `Lab:` | lab runs and row evidence, bot-written | `Lab:Run/<date>-<build8>-<run id>[/<section>/<row>]` |
| `Archive:` | superseded, historical, deprecated and rejected pages | the original title, kept as a redirect target |
| `Draft:` | agent drafts and changesets awaiting promotion | `Draft:<target title>` |
| `Cimmeria Wiki:` | policy, formatting guidelines, maintenance reports | |

A page's namespace and its `status` must agree (§ 8 rule 3). References from the server repo use `wiki:<Namespace>:<Title>` in code comments and seeds, and `wiki:<Namespace>:<Title>@<oldid>` in reports and worknotes, which pins the evidence an agent read.

### 4.4 Agent access and write policy

**MCP.** Two registrations of ProfessionalWiki/MediaWiki-MCP-Server, per agent role:

- `wiki` (every agent): anonymous, read-only mode, search confined to the content namespaces (main, `Protocol`, `ADR`, `RE`, `Spec`, `Campaign`, `Lab`), Cargo queries filtered on `status` by default. `Archive:` and `Draft:` pages are reachable only by exact title. Opening an archived page returns its notice first ("Superseded by ...").
- `wiki-write` (only roles that write: migration verify packets, the documentation-writer): a bot password with the edit and create grants only, confined to `Draft:`, `Draft talk:` and the bot's user pages.

The Phase 1 spike confirms namespace confinement, the read-only mode and the Cargo tool. If any is missing, a thin wrapper MCP that forces the namespace and status filters replaces direct use (one packet).

**Bot accounts** (one per role, never per agent instance; passwords in the harness's credential store, never in git):

| Account | May write | Gate |
|---|---|---|
| `CimmeriaBot-docs` | `Draft:`, `Draft talk:`, its user pages | none to write; a draft is not live until promoted |
| `CimmeriaBot-lab` | `Lab:`, file uploads named `Lab-*`, replies on `Lab talk:` | the evidence publisher runs the scrub first; evidence pages are immutable records, corrections are re-runs |
| `CimmeriaBot-sync` | `*/gen` subpages, `Cimmeria Wiki:Drift`, maintenance reports | generated from a pinned server SHA |
| `CimmeriaBot-deploy` | `Template:`, `Module:`, `MediaWiki:`, Cargo table recreation | runs on merge of `tools/wiki/site/` in the server repo |
| `CimmeriaBot-promote` | content namespaces and `Archive:` moves | applies a draft only with an approval recorded on it (D21) |

**Review gates for a draft.** A `{{Draft review}}` block on the draft records the reviewer, the verify checklist result and the verdict. The promoter checks that the approver is on the protected `Cimmeria Wiki:Reviewers` roster and that the draft passes the scrub and the lint. The recommended split (D21): a reviewer agent may approve drafts for main, `Protocol`, `RE`, `Spec` and `Campaign`; ADR status changes, archive moves of `accepted` or `implemented` pages, and anything touching `Main Page` need a human maintainer.

### 4.5 Hosting, backups and disaster recovery

| Option | For | Against |
|---|---|---|
| **Canasta on an isolated VM** (colo or a small VPS; recommended, D18) | full control: Cargo, Lockdown, AbuseFilter, custom namespaces and groups, bot passwords, shell for maintenance scripts and dumps; Canasta is the Docker MediaWiki distribution, so upgrades are image bumps | we run a public PHP application: patching, TLS, backups and abuse handling are ours; on the colo it shares a box with the game server, so it needs its own VM or container network, its own database and a reverse proxy |
| Miraheze (non-profit wiki farm) | no operations; backups and dumps by the farm; custom domains | curated extension list (Cargo, Lockdown and custom groups unverified); no shell; farm content and bot policies apply; a farm that nearly closed in 2023 is a dependency risk (from memory, unverified) |
| wiki.gg (gaming wiki host) | no operations; game-wiki community and tooling; Cargo is common there (unverified) | aimed at game content, not emulator engineering; ads and host branding (unverified); less control over extensions and bot rights; acceptance not guaranteed |

**Backups.** Nightly database dump and image directory to off-host storage (restic or equivalent), 30 daily and 12 monthly copies. The host is not the only copy of anything.

**Dump into git.** Weekly, `CimmeriaBot-sync` runs `dumpBackup.php --current` (or the API export on a farm), exports the Cargo tables to CSV and builds `index.json`; the scrub gate runs over all of it, then the bot commits to `Cimmeria-wiki-dump`. A scrub finding blocks the commit and pages a sysop to suppress the revision first. A monthly full-history dump goes up as a release asset of that repo. Server CI reads `index.json` at a pinned commit for the `wiki:` reference lint (§ 6).

**Restore drill.** Quarterly, the latest dump imports into a scratch Canasta, `cargoRecreateData` rebuilds the tables, and the Main Page and one Cargo query are checked. The first drill is a Phase 1 acceptance item.

### 4.6 Edit policy and anti-vandalism

- **No anonymous editing** (D22). MediaWiki publishes an anonymous editor's IP in the page history, which our no-IP rule forbids. Account creation stays open, behind ConfirmEdit (a captcha) and email confirmation.
- **Autoconfirmed** (an account age and edit count threshold) to edit content namespaces; new accounts edit talk pages, their user pages and `Draft:`.
- **Restricted namespaces** (Lockdown): `ADR:` (maintainers), `Lab:` (the lab bot and sysops), `Template:`, `Module:`, `MediaWiki:` (the deploy bot and sysops). `Main Page` is fully protected; its dynamic boxes are transcluded subpages (maintainer-editable) or Cargo queries, and its hub boxes change only through a proposal on `Main Page/editcopy` ([wiki-design.md § 7](wiki-design.md#7-main-page-portal)).
- **AbuseFilter**: the secrets rules (§ 7.3, the account-name denylist as a hidden filter), link-spam and mass-blanking rules, a throttle on page creation by new accounts. SpamBlacklist and TitleBlacklist on.
- **Patrol**: recent-changes patrol by maintainers; the agent-edit tag is filterable; Nuke and rollback for mass reverts.
- **Policy pages** under `Cimmeria Wiki:`: editing policy, verifiability ("a ticket or draft chapter is a claim, not evidence": every protocol or RE claim cites a code path at a commit, an `RE:` page or a `Lab:` page, or carries `{{Unverified}}`), sign your talk posts, the agent policy (this section), and the formatting guidelines: a general guide that wins on conflict, then one per article type ([wiki-design.md § 6](wiki-design.md#6-formatting-guidelines-per-article-type)).

## 5. What stays in the server repo

| Item | Why it stays |
|---|---|
| `CLAUDE.md`, `AGENTS.md`, `.github/copilot-instructions.md`, `.github/instructions/` | Each harness auto-loads these from the repo root; they cannot be fetched over MCP before the session starts. Their links get rewritten to `wiki:` references. |
| `.claude/agents`, `skills`, `hooks`, `settings.json`; `.codex/`, `.agents/`, `.opencode/` mirrors; `tools/agent-skills` | The harness loads agents and skills from the project directory; the hooks guard every shell call; CI checks mirror drift. |
| `tools/build-lane` and the ops verbs (D5) | `shell_guard.py` and every agent prompt name it; CI (`launcher-runtime-probe`, `pr-container`) runs `lane.sh` and `ship.py`. Moving it buys no context hygiene and risks the one guard that keeps cargo off the machine. |
| `db/` (schemas, seeds, scripts) | Seeds are the source of truth and live-DB tests load them; the generators under `tools/` that write them stay too. |
| Tests and test data | A test must fail on revert in the same PR as the fix. Data now under `docs/` that tests read moves into the repo's data dirs (next row). |
| `docs/protocol/` (15 files) | `include_str!` in the lab, `patch-wire` `def_order` tests and `client-telemetry` tests read the dispatch tables; `test.yml` treats the folder as code. (v2) The wiki's `Protocol:` infobox data is generated from it. |
| `docs/agents/` (10 files) | CLAUDE.md's rule list, doc-update-map, pre-pr-checks, domain and the development workflow: operating rules co-versioned with the harness. |
| `docs/commands.md`, `docs/openapi.json`, `docs/operations/signoz/*.json` | Read by `patchset` and `admin-api` tests. The JSON moves to `tools/signoz/` or `crates/admin-api/testdata/` with its test. |
| Code-read data now under `docs/analysis/` | `crafting/source/blueprint-items.csv` goes to `crates/base-crafting/testdata/`; the NPC roster registers and completion matrices go to `db/registers/` (they are contracts `tools/npc-roster` checks); the weapon-requirement audit goes next to its generator's other outputs; dev-workbench evidence paths become `wiki:` references. |
| Active campaign folders (D3) | Packet-coders write ledgers and worknotes in the same PR as the code, and `orchestrator_guard.py` allows exactly those writes. Two PRs per packet would double the ops cost. At closeout a `Campaign:` page is written and the folder leaves at the next campaigns cut-over. |
| `crates/*/README.md`, `README.md`, `TESTING.md`, `CONTRIBUTING.md`, `SECURITY.md` | Repo and crate front doors; the crate graph block is generated from the workspace. |
| Agent memory mechanism (D4) | `memory: project` loads `.claude/agent-memory/<agent>/MEMORY.md` from the repo. The indexes and short method notes stay; long-form notes go through the verify pipeline like any doc. |
| (v2) `tools/wiki/site/` | The wiki's site code, reviewed by PR (§ 4.2), until Phase 7 moves it to `Cimmeria-tools`. |

## 6. Cross-cutting breakage

| Area | What breaks | Fix | Phase |
|---|---|---|---|
| Rust citations (705) and seed citations (271) | silent dead paths | per area, at that area's cut-over: a generated `old path -> wiki title` map from the migration manifest; a mechanical rewrite to `wiki:` references; a server-CI lint that fails on an unknown title and warns on an `Archive:` one, against `index.json` at a pinned `Cimmeria-wiki-dump` commit | 5 |
| `include_str!` and test reads (F6) | compile and test failures | move the data first (§ 5), in the same PR as the code change | 6 |
| `test.yml` docs-only skip filter | path list names `docs/analysis/...` | update to the new data paths | 6 |
| `markdownlint`, `figure-sources`, `figure-style`, `spec-lint`, `spec-touch` | their targets leave | retire each at its area's cut-over; their checks become lint-bot rules on the wiki; `spec-touch` becomes the drift job (§ 8 rule 7) | 5 |
| `regen-docs.yml`, `tools/docs-gen` | generators for counts that now live on wiki pages (`docs-md-count`, `re-findings-count`, gap totals) | split: in-repo generators keep README, crate graph, tests, tools catalog and harness tables; the wiki counts become Cargo queries | 5 |
| `senpai-review.yml` | reads `docs/protocol/` and `docs/agents/` | unchanged (both stay) | none |
| `agent-skills.yml` | watches `docs/analysis/` | narrow to active campaigns | 5 |
| Launcher workflows (6), `lab.yml` | targets leave | move with their repos; launcher CI needs the build lane (vendored `lane.sh` copy or a lane release, D5) | 7 |
| Dockerfile, workspace `members` | `COPY tools`, `COPY src-tauri` | drop the moved members and the COPY lines | 7 |
| `workspace-hack` (cargo-hakari) | extracted crates depend on it | remove the dep in the new repos; regenerate hakari in the server repo | 7 |
| Hooks | `shell_guard` (lane path) stays valid; `report_contract.py`'s copy of `transcripts.py` loses its parity source when token-profile moves | the parity check (HT-09) moves to `Cimmeria-tools` CI and fetches the server's copy | 7 |
| `orchestrator_guard.py` | allows `docs/analysis/**` | unchanged while active campaigns stay; add the closeout step (write the `Campaign:` page) to the campaign-packet skill | 5 |
| Skills and agents (206 doc refs, 207 more in mirrors) | dead links; skills that say "read `docs/...`" | per area: rewrite to "read `wiki:<title>` through the `wiki` MCP"; re-run `sync.py` | 5 |
| CLAUDE.md, AGENTS.md, copilot instructions | links | rewrite; CLAUDE.md stays under its 4.5 KB cap | 5 |
| `setup.ps1` | the wiki MCP is new | register the `wiki` MCP in `.mcp.json` (read-only, no credentials); writers add `wiki-write` from the credential store | 1 |
| Agent memory | links from memory into `docs/` | the memory lint gains a `wiki:` resolver; long-form notes move (D4) | 5 |
| Old links in issues, PRs and external pages | `blob/main/docs/...` 404s | tag `pre-wiki-split` before the first area deletion; each deleted area leaves a `MOVED.md` stub naming its wiki portal; GitHub permalinks keep working | 5 |
| Docs edited after their area's cut-over | a second source appears | the moved-area guard: server CI fails a PR that adds or edits a file under a cut-over path | 5 |
| `deprecated/` references in four advisors and `rules-and-gotchas.md` | dead paths | rewrite to `Cimmeria-legacy` paths; `RE:` pages cite it as low-trust evidence | 8 |

## 7. Migration

### 7.1 Phases

Each phase ends in a working repo; no phase depends on a later one. Wave sizes assume packets of about 40k working tokens and about 6 packets per wave.

| Phase | Goal | Waves | Ships as | Blocked by |
|---|---|---|---|---|
| 0. Fence in place | the lifecycle rule (§ 8) as a warn-only lint over `docs/` frontmatter; fix S1-S11 statuses; move clearly historical pages to `docs/archive/`; `.ignore` and `.rgignore` entries for `docs/archive/` and closed campaigns (verify that the Grep tool honors them); retire the root changelog and `.claude/plans/` | 1 (about 5 packets) | one PR per packet, merged in packet order (lint first) | nothing |
| 1. Platform | Canasta on the chosen host; extensions (Cargo, AbuseFilter, ConfirmEdit, Lockdown, ParserFunctions, Scribunto, TemplateStyles, Nuke, SpamBlacklist, TitleBlacklist); namespaces and groups; the five bot accounts; backups; the weekly dump into `Cimmeria-wiki-dump`; the first restore drill; the MCP spike; `setup.ps1` registers the `wiki` MCP | 1 | host work by ops and the owner; one server PR for `setup.ps1` and `.mcp.json` | D17, D18, D19, D20, D22 |
| 2. Site | `tools/wiki/site/`: the Cargo schema, `{{Lifecycle}}`, the infoboxes, the notice vocabulary, the inline templates (`Confirmed`, `Change history`, `Stub`), navboxes, the Main Page templates and boxes, the policy and formatting-guideline pages with their skeletons; the deploy bot; the lint bot and the maintenance categories | 2 | one integration branch per wave, merged as one PR; within the wave: schema, then `Lifecycle`, then infoboxes, then Main Page | Phase 1 |
| 3. Migration tools | `tools/wiki/`: `triage.py` (the manifest), `translate.py` (pandoc plus infobox from frontmatter plus link map), `scrub.py` (the gate), `publish.py` (bot client to `Draft:`), the lab evidence publisher | 1 | one PR per packet; scrub first, since every other tool calls it | Phase 2 schema |
| 4. Lab evidence live | publish new UAT runs to `Lab:`; the review workflow; the first outside reviewer onboarded | 1 (small) | one PR | Phase 3 publisher, D23 |
| 5. Translate and verify, by area | per area: triage review, verify packets (domain advisor), wave review of the drafts, promotion, then the area's cut-over PR (delete, `MOVED.md`, citation and skill rewrites, moved-area guard). Area order: protocol and entities; ADRs; systems and reference; RE; guides, operations and testing; security audits and audits; the Bible; status docs; closed campaigns; the archive tier | about 25-30 (measured by the triage) | wiki side: drafts promoted after the wave review; server side: one cut-over PR per area, after all its pages are promoted | Phases 0 and 3; D11, D14, D21, D24 |
| 6. Decouple code from docs | move code-read data (§ 5) | 1 | integration branch, merged as one PR | Phase 0 only; can run any time |
| 7. Tool repos | `git filter-repo` extraction of launcher, then lab, devkit, editors and `tools/wiki`; git deps pinned by tag; workflows, Dockerfile, members and hakari updated | 2 | one PR in the server repo per extracted repo, after the new repo's CI is green | D5-D8 |
| 8. Archive and close | `Cimmeria-legacy`; memory pruning (D4); status docs updated once; campaign review; acceptance (§ 7.5) | 1 | one PR per packet | everything above |

Rollback: phases 0, 6 and 8 revert by `git revert`. Phase 1-4 changes live on the wiki and in new tooling; the repo stays canonical, so rollback is "stop publishing". A phase 5 area cut-over reverts by reverting its deletion PR; its wiki pages stay as a mirror.

### 7.2 Translate and verify

Every doc takes the same path: **triage** (a manifest row with page kind, tier, disposition and verifier), **translate** (mechanical: pandoc to wikitext, infobox from the Phase 0 frontmatter, links mapped), **scrub** (§ 7.3), **verify** (the domain advisor for the area checks the page against the current code and the RE evidence, using the checklist for its kind, and records a disposition), **draft** (the bot writes it to `Draft:`), **review** (a wave-boundary review of the drafts), **promote** (the promoter bot, after the approval). Dispositions:

| Disposition | Enters as | Check depth |
|---|---|---|
| `current` | a content page, `status` from the list, `last_verified`, `verified_against`, `verified_by` filled | the full checklist for its kind |
| `current-with-gaps` | a content page; each unconfirmed claim wrapped in `{{Unverified}}` | the full checklist; unconfirmed claims are flagged, not deleted |
| `superseded` | an `Archive:` page with `superseded_by` | scrub, status, a successor that resolves |
| `historical` | an `Archive:` page, `status: historical` | scrub, status, a one-line reason |
| `summarised` | folded into a `Campaign:` or system page; no page of its own | the target page's checklist |
| `drop` | nothing; reachable through the `pre-wiki-split` tag | a one-line reason in the manifest |
| `raw` | nothing on the wiki; a release asset or `Cimmeria-legacy` | none |

The checklists per page kind, the verifier per area, the manifest schema and the packet shapes are in [migration-verify.md](migration-verify.md). The cost estimate there: about 12 MB of current-candidate text, roughly 120-180 verify packets; the triage replaces the estimate with a measured one before any verify packet is sliced.

### 7.3 Secrets-scrub gate

Everything is public except secrets. One tool, `tools/wiki/scrub.py`, runs at four points; AbuseFilter carries the same rules on the live wiki:

1. **Migration**: before a draft is written; a finding blocks the page.
2. **On save**: AbuseFilter on every edit by anyone, the bots included.
3. **Lab evidence**: before the publisher uploads; account names and host paths are replaced, not just flagged.
4. **Dump**: before the weekly commit to `Cimmeria-wiki-dump`; a finding blocks the commit until a sysop suppresses the revision.

Rules: gitleaks (pinned version, default rules) for keys and tokens; IPv4 and IPv6 addresses outside an allowlist (loopback, unspecified, the RFC 5737 and RFC 3849 documentation ranges) with a version-string guard; hostnames of our own hosts; Windows and Unix home paths with a user name; `Authorization`, `Bearer`, `*_TOKEN=`, `*PASSWORD*=` assignments with a value; webhook URLs; PEM blocks; email addresses outside an allowlist; and a private denylist of account names, real names and hostnames, read from a file outside git (`$CIMMERIA_SCRUB_DENYLIST`). Output is `path:line:rule` with the value masked. A false positive goes on a reviewed allowlist in git with a reason; network-security-auth reviews additions. Details and the test corpus: [migration-verify.md § 2](migration-verify.md#2-the-secrets-scrub-gate).

### 7.4 The Phase 0 fence before the cut-over

Until an area's cut-over PR merges, the repo copy of that area is canonical, and Phase 0's rules apply to it unchanged:

- The frontmatter (`status`, `superseded_by`, `last_verified`) is the lifecycle record, linted warn-only; `docs/archive/` holds historical pages; `.ignore` keeps them out of agent search. The frontmatter keys are the infobox parameters, so the translator reads them directly; a page with no status cannot be translated, which is the fence's last check.
- A migrated page gets `migrated_to: <wiki title>` in its repo frontmatter, and its draft or promoted wiki page shows `{{Mirror}}` ("the repo copy is canonical until this area's cut-over").
- Agents keep reading the repo for areas not yet cut over; the `wiki` MCP is an extra source, not a replacement, until then.
- After the cut-over, the moved-area guard (§ 6) fails any PR that edits a cut-over path, and the `MOVED.md` stub points to the portal page.

### 7.5 Acceptance for the campaign

1. The server repo holds at most about 200 Markdown files outside `crates/*/README.md`.
2. Every page in a content namespace has an infobox and a `Lifecycle` Cargo row; the maintenance categories for a missing infobox, an unresolved `superseded_by`, a status-namespace mismatch, a placeholder infobox value and a hand-placed lifecycle notice are empty.
3. Zero `wiki:` references in the server repo are unknown in the pinned `index.json`; references to `Archive:` pages warn.
4. A fixed set of 20 questions (including S1-S9 and the owner's Copilot case), asked through the `wiki` MCP, returns no `Archive:` or `Draft:` page and no non-current status in the top five, and returns the same filtered set twice against the same dump.
5. The full current dump passes the scrub with zero findings, and a planted canary secret in a test edit is refused by AbuseFilter.
6. The latest dump restores into a fresh Canasta with the Main Page and the Cargo tables working.
7. One lab run has been published and reviewed end to end by an outside reviewer.
8. A fresh clone with no wiki access still builds, tests and runs the harness.

## 8. Lifecycle rule

The same keys serve the repo frontmatter (Phase 0) and the wiki infoboxes, where `{{Lifecycle}}` stores them in the `Lifecycle` Cargo table:

```yaml
id: adr-0042                 # stable, never reused; on the wiki, the page title is the id
kind: adr                    # system | reference | guide | runbook | message | entity | adr | re-finding | spec | status | campaign | lab-run | lab-row | security
title: Cover system
status: implemented          # draft | proposed | accepted | implemented | superseded | deprecated | rejected | historical
supersedes: [adr-0017]
superseded_by: null          # required when status is superseded
decided: 2026-09-25
last_verified: 2026-12-01
verified_against: <server commit>
verified_by: npc-ai-spawn-advisor   # v2: an advisor name or a wiki user
code_paths: ["crates/cell-cover/**"]
owner: npc-ai
migrated_to: null            # v2, repo only: the wiki title once drafted
```

Rules (on the wiki the lint bot checks them and fills maintenance categories; in the repo the Phase 0 lint warns):

1. **Shape.** Every page has the keys for its kind; `status` comes from the list above.
2. **Two-way links.** `status: superseded` requires `superseded_by`, which resolves to an `accepted` or `implemented` page whose `supersedes` lists this one.
3. **Namespace agrees with status.** `Archive:` holds exactly the superseded, deprecated, rejected and historical pages; a supersession is applied as one changeset (§ 4.2). In the repo, `docs/archive/` plays the same role.
4. **Status notices come from parameters only.** The lifecycle notice at the top of a page (superseded, historical, deprecated, rejected, proposed, claim, stale, mirror, draft) comes from `{{Lifecycle}}`; a hand-placed one renders an error and lands the page in a maintenance category, which removes the S2 double-banner shape. Editorial notices (disputed, outdated, cleanup and the rest of the vocabulary in [wiki-design.md § 4.4](wiki-design.md#44-notice-vocabulary)) are placed by hand with a reason and a date, as on the GW1 wiki, and never change `status`; an `Outdated` notice queues a re-verify.
5. **Out of the search path.** `Archive:` and `Draft:` are outside the MCP's search namespaces and the rendered navigation; opening an archived page leads with its successor.
6. **Ageing.** `proposed` older than 60 days, or `accepted` but not `implemented` after 90, lands in a maintenance category and on the weekly report.
7. **Drift.** The sync bot compares each page's `code_paths` with the server's history since `verified_against` and writes a row to `Cimmeria Wiki:Drift`; `{{Lifecycle}}` shows `{{Stale}}` from that row. No page is edited to set the flag.
8. **Campaign decisions.** `D-xx` rows are campaign-local. At closeout each row with lasting effect becomes an ADR draft or is marked campaign-local on the `Campaign:` page; superseded rows carry `superseded by D-yy` in their status cell (fixes S6).
9. **Server-side lint.** In the server repo, a `wiki:` reference to an unknown title fails CI; one to an `Archive:` page warns with the successor's title.
10. **Numbering.** ADR numbers are assigned at promotion, in order; backfill only accepted and implemented decisions (D14).

## 9. Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Docs drift further once they live outside the repo | high | code-coupled docs stay in the repo (§ 5); drift rows (§ 8 rule 7); doc-update-map rows become "draft a wiki change" items listed in the server PR body |
| Agent edits reach readers unreviewed | medium | agents write only to `Draft:`; the promoter needs a rostered approval; Lockdown on content namespaces for bot accounts |
| Vandalism or a bad template edit corrupts Cargo data | medium | site code is in git and edit-protected on the wiki; autoconfirm, AbuseFilter, patrol, Nuke; the restore drill |
| A secret reaches the wiki or the dump | medium | the four-point gate (§ 7.3); suppression, then a dump without the revision; the scrub test corpus |
| Operating a public PHP application (if self-hosted) | medium | Canasta image pins and a monthly patch slot; an isolated VM, database and network; off-host backups |
| The verify migration is long (about 25-30 waves) and stalls halfway | high | per-area cut-over, so a finished area pays off at once; the area order puts the most-cited material first; the archive tier takes the light check |
| Mixed period: an area in both places | medium | `{{Mirror}}` notice, `migrated_to` frontmatter, the moved-area guard after cut-over |
| A third-party MCP server is abandoned or changes | low | MIT; small enough to fork; the Phase 1 spike documents the tool surface we rely on |
| Search ranking on the default backend is poor | medium | the namespace and status filters make it safe; CirrusSearch if the 20-question test fails; D25 |
| Published security findings expose open weaknesses on the live colo server | accepted | the owner's ruling; the security-audit pages state each finding's fix status from the code at `verified_against` |
| Copilot, CodeRabbit and Senpai cannot reach the wiki during review | high | the repo must hold only current material after cut-over; the instruction files say the wiki is the knowledge source |
| Licence ambiguity for outside edits | medium | D20 before the first outside edit |

## 10. Owner decisions

| # | Decision | Recommendation |
|---|---|---|
| D1 | **Resolved 2026-12-05** (owner ruling): the knowledge store | a public wiki is the source of truth; site code and test-read data stay in git (§ 4.2) |
| D2 | **Resolved 2026-12-05** (owner ruling): the wiki view | dropped; the wiki is the view |
| D3 | `BlockedDecision` Where active campaign folders live | in the server repo while active; at closeout a `Campaign:` page is written and the folder leaves with the next campaigns cut-over |
| D4 | `BlockedDecision` Agent memory | keep the mechanism and the `MEMORY.md` indexes in the repo; long-form notes go through the verify pipeline into the namespace of their subject; prune state notes without `INVALIDATED WHEN`; make the lint require it for new state claims |
| D5 | `BlockedDecision` The build lane and ops verbs | keep them in the server repo; the launcher and tools repos vendor `lane.sh` or install a lane release |
| D6 | `BlockedDecision` Repo count | server, launcher, tools, legacy, plus the bot-written `Cimmeria-wiki-dump`; the alternative is separate lab, devkit and editors repos |
| D7 | `BlockedDecision` The lab | move `lab`, `lab-cli`, `tools/lab` and the UAT specs; `lab-mcp` stays in the server |
| D8 | `BlockedDecision` ContentEditor, SceneEditor, `src-tauri` and `frontend` | if maintained, `Cimmeria-tools/editors`; if not, archive them |
| D9 | `BlockedDecision` Client DLLs (`client-patches`, `client-telemetry`, `client-hookgate`, `sgw-testhost`) | keep them in the server repo; they share the wire contract and its tests |
| D10 | `BlockedDecision` `deprecated/` | a read-only `Cimmeria-legacy` repo that `RE:` pages cite as low-trust evidence; delete it from main |
| D11 | `BlockedDecision` The Bible (`docs/spec`, `docs/drafts`) | verified chapters enter `Spec:` after the full checklist; the 100 draft chapters enter as `status: draft` with the claim notice and outside default search, without per-claim verification; verifying them is its own later campaign |
| D12 | `BlockedDecision` Decompiled RE dumps (20 MB) | not on the wiki; a release asset of `Cimmeria-legacy` or a small RE-evidence repo, cited from `RE:` pages |
| D13 | **Resolved 2026-12-05** (owner ruling): visibility | everything public, security material included; secrets excluded by the gate (§ 7.3) |
| D14 | `BlockedDecision` ADR backfill | number only accepted and implemented decisions; everything historical goes to `Archive:` without a number |
| D15 | `BlockedDecision` History | `git filter-repo` for the tool repos; wiki history starts at import, and the repo history stays behind `pre-wiki-split` |
| D16 | `BlockedDecision` The Copilot incident | give the PR number, so the acceptance replay test can include it |
| D17 | `BlockedDecision` Engine | MediaWiki, current LTS, with Cargo; SMW only if the host cannot run Cargo |
| D18 | `BlockedDecision` Hosting | Canasta on an isolated VM (colo or a small VPS), over Miraheze and wiki.gg (§ 4.5) |
| D19 | `BlockedDecision` Public hostname and wiki name | owner's choice; the project namespace is `Cimmeria Wiki:` unless the name changes |
| D20 | `BlockedDecision` Content licence | CC BY-SA 4.0 for wiki text (the MediaWiki default), with the imported repo docs relicensed by the owner; or MIT to match the workspace. Also add a `LICENSE` file to the server repo (F16) |
| D21 | `BlockedDecision` Promotion authority | a rostered reviewer agent may approve drafts outside `ADR:`; ADR status changes, archive moves of accepted or implemented pages and the Main Page need a human maintainer |
| D22 | `BlockedDecision` Account and edit policy | no anonymous editing; open registration with captcha and email confirmation; autoconfirm before content edits |
| D23 | `BlockedDecision` Outside lab reviewers | who is on the `Cimmeria Wiki:Reviewers` roster (lomiada first) and who may add to it (recommend: maintainers) |
| D24 | `BlockedDecision` Closed campaign raw files | one `Campaign:` summary page each, raw files not imported and linked by permalink at `pre-wiki-split`; durable material found inside (contracts, RE tables) is promoted to its own page |
| D25 | `BlockedDecision` Offline deterministic reader | build a small read-only MCP over `Cimmeria-wiki-dump` (BM25, fixed tie-break) only if acceptance test 4 fails on the live MCP |

## 11. Next step

Phase 0 needs no open decision and can be sliced now. Phases 1 and 4 wait on D17-D20, D22 and D23; Phase 5 on D11, D14, D21 and D24. After those rulings an architect slices Phase 0 and Phase 1 into packets (`work-packets.md`), then Phases 2 and 3; Phase 5 is sliced area by area from the triage manifest.
