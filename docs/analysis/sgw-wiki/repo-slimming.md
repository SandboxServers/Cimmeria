# Slimming Cimmeria to the server

> **Type:** Explanation and plan (no packets yet)
> **Audience:** The owner, the orchestrator and the architect who slices the follow-up campaigns
> **Last updated:** 2026-12-05 (main at `2019922fe`)
> **Builds on:** the repo-split study (2026-10-26, a local uncommitted folder, not in this PR), which recommended staying in one repository until a reason was measured.

Confidence tags: **high** means read or counted from the source named; **medium** means a reading that could be off at the edges, or a vendor feature not yet tried here; **low** means design or inference.

## Summary

- **The owner has now given the reason the study asked for (D-RS1):** the repository should hold the Cimmeria server and nothing else. The launcher, the tooling, dead code, the wiki material and the campaign ledgers all leave. That moves the study from its Option A (one repository) to a wider version of its Option B (split by release unit). The study's facts and its staged order still hold; only the end state is larger.
- **About 3,900 of 10,007 tracked files leave the server repo:** the launcher and client side (about 900), tooling (about 450), the C++/Python legacy tree (495), and campaign ledgers and drafts (about 1,500). The rest of the cut is docs that belong on the wiki.
- **Campaigns, waves and packets go to GitHub Issues, not to another repository and not to the wiki.** A campaign is a parent issue, waves and packets are sub-issues, and a Project board tracks them. Reasons in § 4: a packet is an instruction an agent executes, so it must live where only maintainers can edit it, and issues link to PRs natively. The wiki gets the durable, reader-facing results: findings, design explanations and project status.
- **Nothing here runs before the in-flight launcher, OIDC and relay campaigns close** (study D-RS10), and every cut follows the study's safe order: decouple in place, tag, copy out with history, prove the new repo releases, then delete.

## 1. What is in the repository today

Counted with `git ls-files` on 2026-12-05. *High.*

| Area | Tracked files | What it is | Where it goes |
|---|---|---|---|
| `crates/` server crates | about 4,240 | `common` up to `server`, `admin-api`, `wire`, the cell and base crates | **Stays** |
| `crates/launcher` (desktop workspace), `launcher-core`, `patchset` | 554, 65, 20 | Desktop launcher, its engine and patching library | `cimmeria-launcher` |
| `crates/client-launch`, `start32`, `client-patches`, `client-telemetry`, `client-hookgate`, `sgw-testhost` | 8, 3, 41, 204, 3, 4 | Code that runs on the player's machine: launch, injected DLLs, client telemetry | `cimmeria-launcher` (D-S3) |
| `crates/lab`, `lab-cli`, `lab-mcp`, `tools/lab` | 359, 171, 36, 17 | The live research lab: client-side daemon and CLI; `lab-mcp` runs inside the server | Split (D-S4) |
| `deprecated/` | 495 | The legacy C++ server (`cpp` 207, `cpp-tools` 65), its Python scripts (167), data scripts | **Deleted**, kept reachable by tag (§ 3) |
| `frontend/`, `src-tauri/` | 73, 16 | `cimmeria-app`, the Tauri content editor | `cimmeria-tools` |
| `tools/ContentEditor`, `SceneEditor`, `ServerEd`, `map-lab`, `minigame-swf` | 74, 49, small | Desktop authoring and asset tools | `cimmeria-tools` |
| `tools/build-lane`, `agent-skills`, `docs-gen`, `token-profile`, `build-metrics`, `build-hygiene`, `crate-graph`, `spec-lint`, `main-red`, `dev-drive` | 71, 13, 8, 143, 2, 2, 3, 3, 1, 3 | The workflow kit: build lane, worktree and ship scripts, skill sync, profiling | `cimmeria-workflow` |
| `tools/ci-runners`, `tools/signoz` | 17, 6 | Colo runner and telemetry deployment | `cimmeria-workflow` (D-S6) |
| `tools/ability_mechanics`, `ability_trees`, `crafting`, `content-release`, `re`, `telemetry-coverage`, `testhost`, `client-patches` | small | Tools that read or generate server internals | **Stay** (the study's rule: tools stay with what they inspect) |
| `bootstrap/` | 35 | One-command clone-to-running-server setup | **Stays** (server onboarding) |
| `docs/analysis/` | 1,414 in 75 campaign folders | Campaign ledgers, worknotes, studies | **Leave** (§ 3 and § 4) |
| `docs/drafts/` | 100 | Bible chapter drafts | Wiki (`Dev:` namespace) |
| `docs/reverse-engineering`, `gameplay`, `content`, `guides`, `client`, `engine` | 187, 30, 21, 32, 15, 19 | RE findings, game-system explanations, player and contributor guides | Mostly wiki; see § 2 |
| `docs/protocol`, `architecture`, `operations`, `testing`, `agents`, `security-audit`, `technical` | 15, 51, 22, 17, 10, 19, 17 | Contracts and contributor docs | **Stay**; `protocol` until S9, then generated from code (D-S7a) |
| `.claude/agent-memory/` | 805 | Committed agent facts | Split (see [agent-user-pages.md](agent-user-pages.md)) |
| `db/`, `entities/`, `data/cache`, `data/spaces`, `docker/`, `fuzz/` | 553, 48, 21, 51, 32, 4 | Seeds, defs, server data, container | **Stay** |
| `data/client-patches/` | 54 | Patch specs and the login overlay content | D-S3 (study D-RS3) |

The file counts are not the size story: the study measured `data/spaces/` at 198 MB of a 448 MiB pack (repo-split study F16). That stays with the server unless the owner picks Git LFS or a release artifact (study D-RS6).

## 2. The target layout

| Repo | Holds | Releases | New? |
|---|---|---|---|
| **`Cimmeria`** | Server crates, `db/`, `entities/`, server data, protocol and architecture docs, the tools that inspect the server, `bootstrap/`, the server's own CLAUDE.md, agents and skills | The server container image | Existing, slimmed |
| **`cimmeria-launcher`** | Desktop launcher workspace, `launcher-core`, `patchset`, and (D-S3) the client-side crates and patch content | Signed installer and updater | New |
| **`cimmeria-tools`** | `cimmeria-app` (Tauri editor), the C# editors, `map-lab`, `minigame-swf` | Tool releases | New |
| **`cimmeria-workflow`** | The workflow kit: build lane, `mk-`/`rm-worktree`, `ship.py`, docs-gen engine, skill sync, token profiling, shared agent definitions and hooks | Tagged; installed per machine | New |
| **`cimmeria-wiki`** (name proposed) | The wiki stack, templates, modules, skin, import bot and its harness (this dossier) | Wiki image to GHCR | New (D-W4) |

The owner's rule "campaigns must not go into another repository" applies to the ledgers. Code moving to its own release unit is the split the owner asked for. *High (owner's words), low (the repo list is a proposal).*

**Docs.** The line is "does a contributor need it to change server code, or does a test read it?". If yes, it stays. If it explains the game or the RE work to a reader, it goes to the wiki:

| Stays in `Cimmeria/docs` | Moves to the wiki |
|---|---|
| `protocol/` until S9, then removed (D-S7a; today the `wire` crate's `doc_conformance` test reads it, repo-split study C6), `architecture/`, `operations/`, `testing/`, `agents/`, `security-audit/` | `gameplay/`, `content/`, player `guides/`, `drafts/` (bible chapters), `project-status.md` and `gap-analysis*` (they become wiki status pages) |
| The RE **dispatch tables** until S9 (then generated from code, D-S7a), and any finding a test or a code comment cites by path | RE narrative findings, as `RE:` pages with the evidence tiers |

The RE line needs care: CLAUDE.md tells every agent to check `docs/` before Ghidra. If RE findings move to the wiki, the `re-lookup` skill must read the wiki's `RE:` namespace through the API first. That is a dependency of the server harness on the wiki being up, so the server repo keeps a generated, read-only snapshot of the `RE:` namespace if the owner wants offline lookups (D-S7). *Low (design).*

## 3. Dead code and the clean-up

### 3.1 The legacy tree

`deprecated/` is the C++ server and its Python scripts. It is still **cited**: 101 files under `crates/`, `tools/` and `.github/` name a `deprecated/` path, mostly `deprecated/python` (121 mentions in Rust files), and 229 docs do. They are port references in comments. *High (counts).*

Plan: tag the last commit that has it (`archive/legacy-cpp`), then rewrite each citation to a GitHub permalink at that tag with a script, then delete the tree in the same PR. Readers lose nothing and the clone loses 495 files. *Low (design).*

### 3.2 Root clutter

`build.sh` (the repo is PowerShell-only), `db.bat`, `CHANGELOG-since-v2026-05-23.1.md` (a one-off), and `patch-client.ps1` (client side, moves with the launcher) are candidates. Each needs a reference check before deletion. *Medium (purpose read from names; not yet checked).*

### 3.3 Unused Rust

Dead-code removal inside the server is a campaign with tools, not a hand sweep:

| Check | Finds | Note |
|---|---|---|
| `cargo machete` or `cargo udeps` (nightly) | Unused dependencies | Through the lane only. udeps needs a nightly toolchain, which `rust-toolchain.toml` does not pin. |
| The crate graph (`tools/crate-graph`) | Crates with no dependents and no binary | Workspace-level dead crates |
| `-W unreachable_pub` and a `pub` usage scan | Public items nothing imports | Rust's own `dead_code` lint already covers private items |
| `cargo llvm-cov` reports from CI | Code no test reaches | Cold, not necessarily dead; a lead, never proof |
| Feature flags and `#[cfg]` that no build enables | Unreachable configurations | `chaos-testing` and similar flags are live; check before cutting |

Every removal is a normal packet with the lane checks and a reviewer. The scan itself writes a report, not deletions. *Medium (tools exist), low (yield unknown).*

## 4. Campaigns, waves and packets: GitHub Issues

### 4.1 The three options

| | GitHub Issues + sub-issues + a Project | Wiki pages (`Project:` namespace) | Another repository |
|---|---|---|---|
| Owner's rule | Allowed: issues are not repository files | Allowed | **Ruled out** by the owner |
| Who can change a packet spec | Only people with triage or write access can edit an issue body. Anyone can comment. | Anyone signed in, unless each page is protected | Maintainers |
| PR linkage | Native: `Closes #N`, the PR shows on the issue, the Project updates itself | Manual links | Native |
| Structure | Parent issue, sub-issues, issue types, Project fields (status, wave, model, review pass) | Templates and Cargo or SMW properties | Files |
| Agent access | `gh` and the GitHub MCP server; no new credential | A bot account on the public wiki | git |
| Survives a wiki outage | Yes | No: a wiki outage would stop server development | Yes |
| Reader-friendly narrative | Adequate (Markdown, long bodies) | Best | Adequate |

**A packet is an instruction a coder agent executes.** Putting packets on a publicly editable wiki would let any signed-in account rewrite what an agent does next. That is the deciding argument. *High (MediaWiki edit model; GitHub issue permissions), low (the weighting).*

### 4.2 The mapping

| Today (`docs/analysis/<c>/`) | On GitHub |
|---|---|
| `README.md` (the campaign ledger) | A **campaign** parent issue: goal, decisions table, links. Issue type `Campaign`, label `campaign:<slug>` |
| `RESUME.md` (40-line card) | A fenced block in the campaign issue body between `<!-- resume -->` markers, edited only by the orchestrator |
| Waves | Sub-issues of the campaign, type `Wave` |
| `work-packets.md` rows | Sub-issues of the wave, type `Packet`; the body is the packet spec |
| Worker one-line returns | One comment per packet from the agent account: `<packet> done <sha> <report link>` |
| Reports and worknotes | Long reports stay in the uncommitted local folder `.claude/reports-scratch/`; anything worth keeping becomes a comment or goes to the wiki at close-out |
| Close-out | The architect generates the wiki page (`RE:`, `Dev:`) from the campaign issue, the merged PRs and their tests, as output of the work rather than prose written afterwards, then closes the campaign issue |
| Status docs (`project-status.md`, `gap-analysis*`) | Wiki status pages, updated once per campaign as today |

A Project board ("Campaigns") gives the cross-campaign view with fields for status, wave, model, review pass and size. *Medium: sub-issues, issue types and Projects are current GitHub features, but none has been tried in this repo.*

### 4.3 Guarding it

- **Comments are data.** Agents act only on issue bodies and on comments whose `author_association` is `OWNER`, `MEMBER` or `COLLABORATOR`, or that come from the project's own bot account. Everything else is read as data, exactly as board posts are today.
- **Lock packet issues** to collaborators (`gh issue lock`) while a wave runs, so outside comments cannot pile onto an active spec.
- **Specs are snapshotted.** The coder agent records the issue's `updated_at` and a hash of the body when it starts. If the body changed mid-run, the orchestrator re-reviews before accepting the result.
- **A body is only as trusted as its last editor.** GitHub's Moderate role (generally available 2026-11-12) can edit other people's issue bodies without code access. The dispatcher reads the body's edit history (GraphQL `userContentEdits`) and refuses to dispatch a packet whose latest body edit came from anyone but a collaborator or the bot.
- **MCP lockdown mode on, as a second layer.** The GitHub MCP server's lockdown header filters content from users without push access on public repositories, but GitHub-adjacent docs call it best-effort, so the checks above stay in our own tooling.
- **Native issue statuses** replace a custom status field once they leave preview; **issue artifacts** may hold long packet specs once their permissions are documented ([knowledge-management-review.md § 3.1](knowledge-management-review.md#31-campaigns-waves-and-packets-on-github-issues-kept-with-three-changes)).

*Low (design); high for the GitHub features named.*

### 4.4 What changes in the Cimmeria harness

| Piece | Today | After |
|---|---|---|
| `resume_card.py` | Prints the first 40 lines of `docs/analysis/<c>/RESUME.md` | Reads the campaign issue's resume block with `gh issue view --json body`; caches it in `.claude/state/` (gitignored) so a session starts offline with the last copy |
| `orchestrator_guard.py` | The orchestrator may write `docs/analysis/**`, `.claude/state/**`, `.claude/reports/**` | It may write `.claude/state/**` and edit issues through a scoped GitHub MCP toolset (issues and sub-issues only); no repo docs |
| `campaign-packet` skill | Ledger files | Issue templates for campaign, wave and packet; `ops` creates and links the sub-issues |
| `ship.py pr` | PR body links the ledger | PR body carries `Part of #<packet>` |
| `packet-coder` brief | Path to `work-packets.md` | The packet issue number; the coder reads the body |
| 228 code, tool and harness files that cite `docs/analysis/` paths | Live links | Rewritten to permalinks at an archive tag (as in § 3.1) |
| 136 agent-memory files that cite `docs/analysis/` | Live links | Same rewrite, or the facts move to agent pages ([agent-user-pages.md](agent-user-pages.md)) |

*High (current hook behaviour, from `.claude/hooks/`), low (the after column).*

### 4.5 The 75 existing ledgers

*Superseded by D-S2 (round 8): the owner chose to convert each finished campaign into one closed issue; the tag is still made first.* Original recommendation: do **not** convert finished ledgers into issues; that would bury the tracker in history. Tag the last commit that has them (`archive/ledgers`), rewrite the citations, delete `docs/analysis/`, and publish one wiki page, `Project:Campaign archive`, that lists each campaign with its outcome and a link to the tagged tree. Only in-flight campaigns are re-created as issues, by their own orchestrator, at a wave boundary. *Low (design).*

## 5. Order of work

Each step is a campaign the architect slices. None starts before the in-flight launcher, OIDC and relay campaigns close.

| Step | What | Gate to the next step |
|---|---|---|
| S0 | The study's Stage 0: test fixture locator, `launcher-api` contract crate, dependency-direction guard, `workflow.toml` | Merged and green for a week |
| S1 | Campaign tracking moves to Issues (§ 4), proven on one new campaign first | One campaign run end to end on issues |
| S2 | Ledger archive tag, citation rewrite, `docs/analysis/` and `docs/drafts/` removed | CI green; no dead links (`docs-gen` link check) |
| S3 | `deprecated/` archive tag, citation rewrite, removal | CI green |
| S4 | `cimmeria-launcher` with history (`git filter-repo`); release from it once; then remove from the server repo | The new repo's release installs and updates over the last monorepo release |
| S5 | `cimmeria-workflow` and `cimmeria-tools` the same way | The server repo builds and ships with the installed workflow kit |
| S6 | Wiki-bound docs move once the wiki is live, as `Dev:`, `RE:` and game pages | Wiki launch gates passed ([security-design.md](security-design.md)) |
| S7 | Dead-code scan and removal packets (§ 3.3) | Ongoing |
| S8 | **Status export**: CI generates a JSON file per game system (handlers, tests, seed tables, open issues) from the repo. It feeds the generated `Dev:` status pages and answers agents' "what works?" without any hand-written page ([knowledge-management-review.md § 3.2](knowledge-management-review.md#32-a-public-mediawiki-for-reader-facing-knowledge-kept-but-delete-the-wiki-changes-the-dev-and-re-side)). Can run in parallel with S1 | The status pages build from it |
| S9 | **Protocol inversion** (D-S7a): the Rust name tables and `.def` files become the source; `doc_conformance` and `tools/wire_decoder_codegen.py` read code, the protocol pages are generated for the wiki, and the `docs/protocol/` tables are removed. A dependency of wiki campaign W5 ([README.md](README.md#order-of-work)) | No test or tool reads `docs/protocol/` |

## 6. Decisions for the owner

Decided in round 8 ([interview-log.md](interview-log.md#round-8-every-open-decision-2026-12-05)). Four answers differ from the recommendations below, and win: **D-S2** finished ledgers become closed issues (one per campaign, `archive` label, after the git tag); **D-S4** the lab splits once its repo-path reads are cut; **D-S6** the colo deploy code is public, scrubbed, with every host detail from Key Vault and a CI scan; **D-S7** RE findings live only on the wiki, and `docs/protocol/` is inverted so the Rust name tables and `.def` files are the source and the wiki pages are generated from them. **D-S8**: `data/spaces/` stays in git.

| ID | Decision | Options | Recommendation |
|---|---|---|---|
| D-S1 | Campaign tracking | GitHub Issues with sub-issues and a Project / wiki `Project:` pages | Issues (§ 4.1) |
| D-S2 | Old ledgers | Tag and delete, with a wiki index / convert to closed issues / keep in the repo | Tag and delete |
| D-S3 | What goes with the launcher | Launcher only / plus `client-launch` and `start32` / plus the DLLs, client telemetry and patch content | Plus the DLLs and client telemetry: they run on the player's machine and ship in the launcher's release |
| D-S4 | The lab | Stays with the server / client-side daemon and CLI move with the launcher, `lab-mcp` stays | Stays until its 29 repo-path reads are cut (repo-split study F12) |
| D-S5 | Number of new repos | Launcher, tools, workflow as three / launcher and one "everything else" | Three: their release cadences differ |
| D-S6 | Colo runner and SigNoz deploy code | Public workflow repo / private ops repo next to `agent-board` | Private: it describes colo hosts |
| D-S7 | RE findings | Wiki only / wiki plus a generated read-only snapshot in the server repo | Wiki plus snapshot, so `re-lookup` works offline |
| D-S8 | `data/spaces/` (198 MB) | Keep / Git LFS / release artifact | Study D-RS6; no new evidence here |

## 7. What was not checked

- Whether `build.sh`, `db.bat` and `patch-client.ps1` are still called by anything.
- What `tools/ServerEd` and `tools/SGWLauncher` contain (untracked or very small in `git ls-files`).
- GitHub sub-issue limits and the GitHub MCP server's sub-issue tools, in this organisation.
- How many of the 101 `deprecated/` citations are comments and how many are paths a test opens.
