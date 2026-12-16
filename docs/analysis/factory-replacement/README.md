# factory-replacement: ledger

> **Type:** Reference · **Audience:** The orchestrator and reviewers of this campaign · **Updated:** 2026-12-16
> **Companions:** [work packets](work-packets.md) (rules, contract, wave 1), [packets, waves 2-5](packets-w2-w5.md), [resume card](RESUME.md), [recon](worknotes/recon.md)

## Purpose

Replace Cimmeria's Python event factory (`tools/factory/`, `.github/factory/`, `factory-checks.yml`) with a port of the Skid Patrol Node factory. This campaign covers the first slice only:

- **R0:** retire the event factory.
- **#2351 safeguards:** extract them on their own.
- **R1:** port the offline engine with its tests, a fake-GitHub dry-run trace, typed rejections, and review.

R2 (roles and plugin), R3 (Actions wiring and the App), R4 (pilot) and R5 (expand) are later campaigns.

**Authority:** local commits only. No push, no PR, no GitHub settings, no secrets, no live workflows, no closing #2351. Activation stays owner-only.

## Facts (2026-12-16)

| Fact | Value |
|---|---|
| Planning base and rollback SHA | `origin/main` 9a02a3691335915716bf019af0dd923fab144376 (the local `main` is stale; never base on it) |
| Integration branch | `factory-replacement/fr-main` (worktree `fr-main`), at 9a02a36 and clean |
| Donor | `SandboxServers/skid-patrol-2219` at pin 7979a4e6c2a24cd5428da8cf5432efb86d8fa724. The local clone is `_donor\skid-patrol-2219`, a sibling of the Cimmeria checkout; donor `main` is 4 commits ahead. Never modify it. |
| Donor licence | No LICENSE, NOTICE or COPYING at the root; `plugins/skid-factory/.claude-plugin/plugin.json` says `"license": "MIT"` (D-FR17) |
| Required checks on `main` | Ruleset 24891672: only `ci gate` (test.yml), merge queue squash. `factory checks` is **not** required, so retiring it breaks no gate. |
| #2351 | Open, head `ef-w1l`, +2991/-69. Its safeguards are FR-03; its loop guard (loop-graph, loop-limits, the regen-docs generation counter, `tools/factory/loopguard*`) belongs to the retired design and is not carried (D-FR11). |
| Old event factory references on `main` | `.gitattributes:21`, `tools/docs-gen/tools_catalog.toml:115` (it generates the `tools/README.md:216` row), `.github/workflows/factory-checks.yml`. Nothing else outside `tools/factory/` and `docs/analysis/event-factory/` (16 tracked files). |
| Self-hosted `runs-on` lines | 32 in 15 workflows. 30 carry the fork and Dependabot clause. 2 run only on `main` or on a schedule (`pr-container.yml` `report`, `test.yml` `nightly-report`) and are exempt. |
| `issue_comment` workflows | `release-on-comment.yml`, `launcher-release-on-comment.yml` |
| Node | `.nvmrc` 22.22.0. Root `package.json` is the markdown tooling with no `"type"`, and it stays that way. |

## Donor import map (read at the pin)

| Donor piece | Size | R1 disposition | Packet |
|---|---|---|---|
| `factory/lib/*.mjs` | 53 files | 51 imported (50 in batches plus the hand-split effects.mjs). `capture.mjs` and `png.mjs` (Unreal capture) are dropped. `effects.mjs` (726 lines) is split. | FR-07..14 |
| `factory/cli.mjs` | 2157 lines, 25 commands | Split into `factory/commands/*.mjs`. The 4 `capture-*` commands are dropped. | FR-15, FR-16 |
| `factory/schemas/*.json` | 18 | All imported, as data. Unsupported agents are rejected before validation. | FR-08 |
| `factory/setup-app.mjs`, `check-subcommands.mjs`, `reconcile-watchdog.mjs`, `tasks/docs-keeper.md` | | Deferred to R3 (App creation is owner-only) and R2 | - |
| `factory/milestone.json`, `perf-budget.json`, `capture/` | | Dropped (Skid content) | - |
| `plugins/skid-factory/` | plugin.json, 18 agents, hooks.json (SessionStart, PreToolUse guard-edits, PostToolUse post-edit-source, TaskCompleted and SubagentStop require-tests, Stop emit-session), 6 scripts, 7 skills | Agents, hooks and scripts deferred to R2. The 7 skills are Skid-only and dropped. Cimmeria's shared roles and skills are untouched. | - |
| `.github/workflows/factory.yml` (752 lines), `factory-ci.yml`, `factory-reconcile.yml` | secrets `FACTORY_APP_PRIVATE_KEY`, `CLAUDE_CODE_OAUTH_TOKEN`; vars `FACTORY_APP_ID`, `FACTORY_BOT_LOGIN` (defaults to `skid-factory[bot]`), `FACTORY_REVIEWERS`, `FACTORY_AUTOFIX_USERS`, `FACTORY_RECONCILE_ISSUE`, `FACTORY_CAN_WRITE_WORKFLOWS` | Deferred to R3. None are imported. | - |
| `tests/*.test.mjs` | 90 files; 3 are over 700 lines | 66 ported (3 split). 12 Skid-only tests are dropped and 12 workflow- or doc-reading tests are deferred to R3 (lists in FR-06). | FR-07..14, FR-19..21 |
| Markers | `<!-- skid-factory:hop=N agent=X round=R -->`, plus 28 more kinds (`amend-`, `checkpoint`, `contract`, `nits`, `reconcile*`, `review-round`, ...) | One transform: `skid-factory` becomes `cimmeria-factory` everywhere | FR-06 |
| Bot identity | `factoryBotLogin()` falls back to `skid-factory[bot]`; the user-agent is `skid-factory`; the signature reads `<sub>skid-factory · agent · hop` | No fallback, so it fails closed (D-FR5). The rest follows the transform. | FR-08 |
| Default autofix | `autofixUsers` falls back to `FACTORY_REVIEWERS` | That fallback is removed (D-FR6) | FR-08 |
| Env | `SKID_FACTORY_HOP`, `SKID_LORE_*`, `SKID_RUNNER_*`, `SKID_MCP_PORT`, `SKID_ENSURE_MCP` | `SKID_` becomes `CIM_`. The Lore, runner and MCP ones are inert in R1. | FR-06 |

## Decisions

| ID | Decision | Status | Reason |
|---|---|---|---|
| D-FR1 | The scope is R0, the #2351 safeguards and R1. R2-R5 get their own campaigns. | Decided | Per the brief |
| D-FR2 | The engine goes in a top-level `factory/`, with tests in `factory/tests/`, Cimmeria code in `factory/cimmeria/` and upstream tooling in `factory/upstream/`. It uses `.mjs` only, `factory/** text eol=lf`, and no root `"type"`. | Decided | Donor paths keep syncs cheap, and module semantics stay unchanged repo-wide |
| D-FR3 | Import the whole donor lib except capture and png, so the full CLI loads. Unreal and Lore code paths stay, unreachable behind the policy deny lists (agents, dispatch types, commands), and are allowlisted in the scan with a reason. The config fork (L1) is minimal: bot login, autofix fallback and incremental review only; path constants wait for R2/R3. | Decided | It is a working port, not a fork of a subset. R2 and R3 need the rest. |
| D-FR4 | Donor files arrive verbatim or through recorded transforms. Files are split only above 700 lines (`cli.mjs`, `effects.mjs`, 3 tests). Donor files of 500-700 lines stay whole, with a manifest note. Every local edit is recorded and hash-pinned. | Decided | Upgrades stay mechanical, and parity is testable |
| D-FR5 | `FACTORY_BOT_LOGIN` has no default: unset means no factory actor, and bot events never wake. | Decided | No donor bot fallback |
| D-FR6 | No default autofix of human PRs: the `FACTORY_REVIEWERS` fallback goes, and triage mode wakes only the triage agent. | Decided | Kickoff |
| D-FR7 | `INCREMENTAL_REVIEW_ENABLED = false` | Decided | Start with full review |
| D-FR8 | The policy acts at two choke points: `admit()` before `route()`, and a write guard around every non-GET GitHub call. Anything unclassified is refused. | Decided | No donor code path can bypass it |
| D-FR9 | The marker prefix is `cimmeria-factory:`. The safeguards match that prefix. | Decided | Follows from D-FR4 |
| D-FR10 | Runner routing uses `startsWith(github.head_ref \|\| github.ref_name, 'factory/')`, so `factory/*` heads go to hosted runners and the merge queue stays on the colo | Decided | Same as D-EF39 |
| D-FR11 | #2351's loop guard, loop graph, generation counter and regen-docs timeout are not carried | Decided | They belong to the retired Python design |
| D-FR12 | `factory-tests.yml` (hosted, `contents: read`, no secrets) replaces `factory-checks.yml`. It is not required. | Decided | It runs real tests, never a dummy check. It is inert until pushed. |
| D-FR13 | Every packet merges no-ff into `fr-main` in the listed order. Packet worktrees branch from `fr-main` at dispatch. The campaign ships as one PR from `fr-main`. | Decided | Packets build on each other, and nothing is pushed this session |
| D-FR14 | R1 keeps the donor agent ids (`cpp-implementer`, ...). R2 renames them. | Decided | Avoids schema churn in R1 |
| D-FR15 | **Push `fr-main` and open the campaign PR** | BlockedDecision | Owner-only, outside this session's authority. Blocks shipping, not coding. |
| D-FR16 | **Close #2351 as superseded by FR-03 and FR-04** (FR-26 drafts the note) | BlockedDecision | Owner action. Blocks nothing. |
| D-FR17 | **The provenance and licence text in `factory/upstream/NOTICE.md`**. The default is "same org; MIT per the donor plugin.json". | BlockedDecision | There is no donor LICENSE. Blocks shipping. FR-06 writes the default, marked pending. |
| D-FR18 | **The factory App and bot login**. Tests use the placeholder `cimmeria-factory[bot]`, and production reads the variable with no default. | BlockedDecision | R3. Blocks nothing in R1. |
| D-FR19 | **The opt-in label** (default `factory:opt-in`), **the approver roles** (default admin and maintain), and **the first live mode** (default `triage`) | BlockedDecision | All three are policy.json values. Blocks nothing; the owner can change them before R4. |
| D-FR20 | **Should `factory tests` join `ci gate` or become required?** The default is no. | BlockedDecision | Ruleset change. Blocks nothing. |

## Packet status

Waves: W1 (6) → W2 (6) → W3 (6) → W4 (5) → W5 (3) → close-out (1). 27 packets in all (FR-27 added by the [FR-11 ruling](worknotes/FR-11.md)). Packets merge no-ff into `fr-main`; the specs are in [work-packets.md](work-packets.md) (rules, contract, W1) and [packets-w2-w5.md](packets-w2-w5.md).

| Packet | Wave | Title | Agent | Status |
|---|---|---|---|---|
| FR-01 | 1 | Retire the Python event factory | packet-coder | Ready |
| FR-02 | 1 | Mark event-factory historical | documentation-writer | Ready |
| FR-03 | 1 | Workflow safeguards from #2351 | packet-coder | Ready |
| FR-04 | 1 | Workflow guard tests | rust-gameserver-dev | BlockedDependency (FR-03, FR-05) |
| FR-05 | 1 | Node scaffold and the factory-tests workflow | packet-coder | BlockedDependency (FR-01) |
| FR-06 | 1 | Upstream manifest and sync tool | rust-gameserver-dev | BlockedDependency (FR-05) |
| FR-07 | 2 | Import batch A1: leaf libs | packet-coder | BlockedDependency (W1) |
| FR-08 | 2 | Import batch A2: Cimmeria config and config leaves | packet-coder | BlockedDependency (W1) |
| FR-09 | 2 | Import batch B1: core libs and the effects split | rust-gameserver-dev | BlockedDependency (FR-07, FR-08) |
| FR-10 | 2 | Import batch B2: decompose and core tests | packet-coder | BlockedDependency (FR-09) |
| FR-11 | 2 | Import batch C1: GitHub-side libs | packet-coder | BlockedDependency (FR-09) |
| FR-12 | 2 | Import batch C2: scorecard, finalize, review wiring | packet-coder | BlockedDependency (FR-09) |
| FR-13 | 3 | Import batch D1: reconcile | packet-coder | BlockedDependency (W2) |
| FR-14 | 3 | Import batch D2: checkpoint | packet-coder | BlockedDependency (W2) |
| FR-15 | 3 | CLI import and split, part 1 | rust-gameserver-dev | BlockedDependency (W2) |
| FR-16 | 3 | CLI split, part 2 and the entry | rust-gameserver-dev | BlockedDependency (FR-15) |
| FR-17 | 3 | Cimmeria policy module | rust-gameserver-dev | BlockedDependency (FR-08) |
| FR-18 | 3 | GitHub write guard and fake GitHub | rust-gameserver-dev | BlockedDependency (FR-17, FR-09) |
| FR-19 | 4 | CLI-dependent donor tests, part 1 | packet-coder | BlockedDependency (FR-16) |
| FR-20 | 4 | CLI-dependent donor tests, part 2 | packet-coder | BlockedDependency (FR-16) |
| FR-21 | 4 | CLI-dependent donor tests, part 3 | packet-coder | BlockedDependency (FR-16, FR-14) |
| FR-27 | 4 | Re-enable the CLI-skipped donor cases | packet-coder | BlockedDependency (FR-16) |
| FR-22 | 4 | Policy wiring, the `trace` command and golden traces | rust-gameserver-dev | BlockedDependency (FR-16, FR-18, FR-27) |
| FR-23 | 5 | Rejection fixtures for every policy code | packet-coder | BlockedDependency (FR-22) |
| FR-24 | 5 | Reference scan | packet-coder | BlockedDependency (FR-22) |
| FR-25 | 5 | Factory docs | documentation-writer | BlockedDependency (FR-22) |
| FR-26 | close | Close-out, #2351 note and PR body drafts | documentation-writer | BlockedDependency (campaign review) |

## Findings and hazards

- **Licence gap.** The donor has no licence file. Shipping waits on D-FR17. (FR-06)
- **The guard pattern must change.** #2351's guards match `<!-- factory:`, which never matches the new `<!-- cimmeria-factory:` prefix. FR-03 uses `cimmeria-factory:`. (FR-03)
- **The merge queue stays on the colo.** The routing tests must show that `merge_group` reaches the colo while a `factory/*` PR and a `factory/*` push do not. (FR-04)
- **Size caps.** Donor `effects.mjs` is 726 lines and `cli.mjs` 2157, both over the 700 hard cap; `routes` (613), `review-round` (604) and `metrics` (654) are under it and stay whole. (FR-09, FR-15, FR-16)
- **Commands reach GitHub directly.** Donor commands call `client()` themselves, so the split routes every such call through `ghClient()`, and FR-22 installs the guarded client there. Mode off throws before any token is read. (FR-15, FR-22)
- **Shadow writes.** Under the guard, shadow mode returns synthetic `{ id: 0, shadow: true }` responses, so donor code that reads a created id keeps working. (FR-18)
- **Real logins in donor tests.** A maintainer login appears about 119 times in donor tests. Transform T7 replaces any word whose lowercase sha256 is in `loginHashes` with `fixture-maintainer`, so the login itself is never written; FR-24 scans for it. (FR-06, FR-24)
- **Merge order.** Run the parity test (`upstream.test.mjs`) after every import packet. An edit to a ported file that is not recorded fails it.
- **Line endings.** `factory/**` and `.github/**` are LF; `docs/**` is CRLF.
- **`.gitignore` hides `factory/lib/`.** The root rule `lib/` ignores it; FR-07 and FR-08 add `!factory/lib/` and `!factory/lib/**`. (FR-07, FR-08)
- **The `republish` test needs the CLI.** It moved from FR-07 to FR-21; FR-22 skips its 7 spawn cases as L4 because `republish` is a denied command. ([ruling](worknotes/FR-07.md))
- **Not covered here.** The local untracked copy of `docs/analysis/event-factory/` in the main checkout is not this campaign's to touch.
