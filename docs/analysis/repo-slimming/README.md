# Repo slimming: Cimmeria down to the server (repo-slimming)

> **Type:** Reference (campaign ledger)
> **Audience:** The orchestrator, ops, packet-coders, packet-reviewers and the owner
> **Last updated:** 2026-12-06 (waves 1-2 merged: PR #2245, PR #2247; wave 3 RS-13..17 done; wave 5 RS-25..28 merged: PR #2260; D-RS28 done)
> **Companions:** [work packets, waves 1-2](work-packets.md), [waves 3-5](work-packets-w3-w5.md), [held packets](work-packets-held.md), [resume card](RESUME.md), the plan [sgw-wiki/repo-slimming.md](../sgw-wiki/repo-slimming.md)

The repository should hold the Cimmeria server and nothing else (owner, dossier § Summary). This campaign carries the dossier's steps S0 to S9b out without losing evidence, client patch procedures, packet history, test contracts or dev workflows, and without blocking NPC Combat or Worldforge. Packet prefix `RS`. Decisions continue the repo-split study's series at **D-RS13**: the study (a local, uncommitted folder) used D-RS1 to D-RS12 and the dossier cites them, so a bare `D-RSn` is never ambiguous. Designed against `origin/main` `6756299a2`; every packet re-greps its anchors.

## The hold (applies to every packet)

- **No move-or-delete step (S2 to S7, S9b) runs on a path an open campaign owns** (D-RS14). "Affected paths" are the paths deleted or moved **and** every file the pre-move grep says must be edited. The ownership register `inventory/ownership.tsv` (RS-02) decides; an unknown owner counts as owned (D-RS16).
- S0, S1, S8 and S9a only add things and may start now. S1 runs only on a new campaign and never moves a live ledger.
- **No `docs/analysis/` folder leaves before its campaign is closed and tagged** (`archive/ledger/<slug>`, D-RS17). On 2026-12-05 no `archive/*` tag exists, so nothing may leave yet (F2).
- **Pre-move grep before every move** (D-RS15): `python tools/repo-slimming/premove_grep.py <old path> --owned docs/analysis/repo-slimming/inventory/ownership.tsv` once RS-07 merges; before that, `git grep -n -F -e "<old path>" -- . ":(exclude)<old path>"` plus the relative-link grep in RS-03. Every hit is fixed in the same PR as the move, or the move waits. The dossier's `rg -n --hidden --fixed-strings` line is equivalent for absolute citations only, and `rg` is not on this host's PowerShell PATH (F4).
- Client patch procedures and `tools/client-patches` stay. Repo and wiki stay separate (`SandboxServers/cimmeria-wiki`, D-WB1); no export, no incubator.

## Findings

| # | Finding | Evidence | Packet |
|---|---|---|---|
| F1 | The dossier counted the stale local main (`2019922fe`). `origin/main` tracks 11,597 files (dossier: 10,007), and `docs/analysis/` has 2,259 files in 98 folders (dossier: 1,414 in 75). | `git ls-files` at `6756299a2` | RS-01, RS-02 |
| F2 | No ledger folder is tagged: `git tag -l "archive/*"` returns nothing. | 125 tags; none is `archive/*` (29 are not `v*`, e.g. `four-zone-full-final`) | RS-09 |
| F3 | 702 tracked files outside `docs/analysis/` cite `docs/analysis/`: 164 agent memory, 132 seeds under `db/resources`, about 200 in `crates/` (95 in `cell*`), 5 under `.github/`. Another 157 files under `docs/` link to `../analysis/` relatively, which a fixed-string grep for `docs/analysis/<slug>` never finds. | `git grep -l -F -e "docs/analysis/"` | RS-03, RS-07 |
| F4 | `rg` is not on the PowerShell PATH here; `git grep` is always present and searches exactly the tracked files. | `Get-Command rg` fails | D-RS15 |
| F5 | Fixed-string hits over-report: `frontend/` matches `crates/launcher/desktop/frontend/`, and `build.sh` matches every `*/build.sh`. | RS-04 counts | RS-07 |
| F6 | 289 files outside `deprecated/` and `docs/analysis/` cite `deprecated/` (dossier: 101 code plus 229 docs). No code reads it through `include_str!`, `read_to_string` or a path join. | `git grep` (medium: three patterns) | RS-04, RS-34 |
| F7 | The ledger machinery reads `docs/analysis/`: `test_ledgers.py` asserts at least 5 ledgers, `resume_card.py`, `orchestrator_guard.py`, `agent-skills.yml` path filters, `tools/token-profile/metrics/resume_cards.py`, the campaign-packet skill. Removing single closed folders breaks none of that machinery, but these code and CI readers break when their folder moves: `crates/base-crafting/src/base/crafting/item_use/tests/seed.rs:17` (`crafting/`), `crates/lab/src/server/ui/mod.rs:434` (`hub-pass-uat/briefs`), `crates/lab/src/uat/record/emit.rs:291` (`lab-record`, asserted by `emit_tests.rs:388`), `.github/workflows/test.yml:133,135` (path filters). Removing the whole tree breaks all. | files named | RS-03, RS-32 |
| F8 | `cimmeria_wire::names` is `pub`; `def_conformance` is `pub(crate)`; `names/doc_conformance.rs` reads `docs/protocol/` through `CARGO_MANIFEST_DIR/../../docs/protocol/`. A typed model can live in a new crate with no edit to `wire`. | `crates/wire/src/lib.rs:88`, `mercury/mod.rs:27`, `doc_conformance.rs:51` | RS-19, RS-51 |
| F9 | `docs/protocol/` is cited by 171 files outside `docs/analysis/`, including CLAUDE.md, `.github/copilot-instructions.md`, the PR template, `test.yml`'s path filter and `senpai-review.yml`. | `git grep` | RS-53 |
| F10 | The relay's ledger, `mercury-replacement`, is an untracked folder in the main checkout (not on `origin/main`). Worldforge's ledger is `docs/analysis/custom-debug-map/` (its README is titled Janus's Worldforge; it holds `work-packets.md`), cited from `npc-combat-master/worldforge-crosswalk.md`. | `git ls-tree origin/main docs/analysis/custom-debug-map`; main checkout `git status` | RS-02, D-RS31 |
| F11 | Ledger prose is not ownership. The owner's brief names `client-tls-oidc`, the launcher and the relay as open, but gh shows #2031 (OIDC, merged 2026-10-27), #1953 (`launcher-adopt-ux`, merged 2026-10-21) and #2041 (`launcher-telemetry-linux`, merged 2026-10-26), and no open PR or remote branch for the relay. Ownership comes from unmerged branches and open PRs; RS-02 step 6 applies the brief as a named override. | RESUME cards; `gh pr view` | RS-02 |
| F12 | `harness-tuning`'s card says "no PRs or merges to main until the campaign ends". If it is open it owns `.claude/hooks/`, `.claude/agents/`, `.claude/skills/` and `tools/agent-skills/`. Its PR #2054 merged 2026-11-02 and no branch is live, so RS-02 step 6 makes it `closed` unless its card says otherwise. | `harness-tuning/RESUME.md`; `gh pr view 2054` | RS-15, RS-17 |
| F13 | The repo-split study (D-RS1..12, F1..F19, C1..C13) is uncommitted; a worktree agent cannot read it. Packets inline what they need. | main checkout only | D-RS30 |
| F14 | `cargo-machete` is installed, `cargo-udeps` (nightly) is not; the workspace uses hakari (`.config/hakari.toml`), so a new crate means regenerating `workspace-hack`. | `Get-Command` | RS-06, RS-19 |
| F15 | Creating and pushing a tag is not in `ops`' fixed list, and neither is closing an issue. | `.claude/agents/ops.md` | RS-09, RS-17 |
| F16 | No `.github/ISSUE_TEMPLATE/` exists. | `git ls-files` | RS-13 |
| F17 | Root clutter citers outside `docs/analysis/`: `CHANGELOG-since-v2026-05-23.1.md` 0, `patch-client.ps1` 3, `db.bat` 4, `build.sh` 13. | `git grep` | RS-04, RS-37 |
| F18 | The RS-11 dependency guard cannot see `crates/launcher/desktop/shell`: it is excluded from the root workspace. This follows the spec; the owner may want it covered later. | wave 2 review | RS-11 |
| F25 | Wave 5 (RS-25..RS-28) merged as PR #2260 on 2026-12-06: 5 commits, one reviewer pass applied (README stale text, a no-tag guard that makes `released` unknown, extra tests, CLI warn and exit 1 on a `systems.toml` and gap-row mismatch). Every `systems.toml` entry is still empty, so the export is all `unknown`. `deployed` and `observed` stay unknown (D-RS32, D-RS33, out of scope). The new CI step first ran on #2260. | PR #2260 | RS-25..RS-28 |
| F19 | The `tools/README.md` catalog rows for the new wave 2 tools were added in the wave 2 fix pass (PR #2247, one review, 9 fix notes applied). | PR #2247 | RS-07..RS-12 |
| F20 | RS-13 names the `UATPending` status (`status:uat-pending`), but no such label exists live and `.github/labels.toml` does not define it. Owner choice: add it to `labels.toml` and create it live, or change the spec. Decided (owner): UATPending is not a label: UAT state is noted in the issue comment. | live labels (10 from D-RS28); `.github/labels.toml` | RS-13 |
| F21 | The approval hash covers the packet body only, not the title. Owner choice: hash the title and the body. Decided by owner: leave as is (the hash covers the body only). | `approval.py` (RS-14 review) | RS-14 |
| F22 | Approvals have no revocation, and the last editor can approve their own packet. Neither limit is documented yet. | RS-14 review | RS-14 |
| F23 | The issue forms set no issue type, so a form-filed issue is not typed `Campaign`, `Wave` or `Packet`. | RS-13 forms | RS-13 |
| F24 | The RS-11 guard cannot see `crates/launcher/desktop/shell` (same as F18, owner item (e) in RESUME). | F18 | RS-11 |

## Decisions

| ID | Decision | Status | Recommended | Reason |
|---|---|---|---|---|
| D-RS13 | Decision IDs continue the study's series at 13; packets use `RS-NN`. | Decided | | F13; avoids two meanings of `D-RS1`. |
| D-RS14 | The hold is per affected path: a move or delete runs only when no open campaign owns a path it moves, deletes or edits (including pre-move grep citers). | Decided (owner brief 2026-12-05) | | Replaces the dossier § 5.1 "any open campaign" wording. |
| D-RS15 | The pre-move grep is `premove_grep.py` (git grep, three citation forms, path-boundary anchored); the raw `git grep` line until it merges. | Decided | | F3, F4, F5. |
| D-RS16 | `inventory/ownership.tsv` is the one ownership source. An open or unknown campaign owns the prefixes listed for it; an unknown campaign also blocks every path its ledger names. | Decided | | Conservative; an unknown never unblocks a move. |
| D-RS17 | Tags: annotated `archive/ledger/<slug>` at the folder's last commit; `archive/legacy-cpp` at the last commit holding `deprecated/`. Ops pushes them only through `tools/repo-slimming/tag-archive.ps1`, which refuses any other ref. | Decided | | Folders close at different times; F15. |
| D-RS18 | A citation of a removed path becomes a permalink `https://github.com/SandboxServers/Cimmeria/<blob or tree>/<tag>/<path>`, rewritten in the same PR as the delete. | Decided | | Dossier § 3.1 and § 5.1. |
| D-RS19 | The study's C13 (`workflow.toml` for the lane scripts) moves from S0 to the start of S5 (RS-44). | Decided (owner, 2026-12-05; deviates from dossier) | | Lane changes risk every open campaign and pay off only once a second repo exists (the study says the same). Deviates from dossier § 5 S0; owner batch. |
| D-RS20 | The S9a model is a new crate `crates/protocol-model` (`cimmeria-protocol-model`) reading `cimmeria_wire::names` and parsing `entities/defs` with the workspace `quick-xml`. No edit to `wire`. | Decided | | F8; the relay and NPC Combat own `wire`. The second `.def` flattener is temporary: RS-20's test pins it to `wire::names` index by index, and RS-51 makes `wire` use the model's, leaving one. |
| D-RS21 | S8 reads "defined" from the S9a export: one `.def` parser. | Decided | | No duplicate helper. |
| D-RS22 | No nightly toolchain: `cargo machete` only. | Decided (owner, 2026-12-05; deviates from dossier) | | F14; `rust-toolchain.toml` pins stable. Deviates from dossier § 5 S0; owner batch. |
| D-RS23 | The baseline runs no clean build; build time comes from lane history or is `unknown`. | Decided (owner, 2026-12-05; deviates from dossier) | | A clean build costs an hour of the shared lane. Deviates from dossier § 5 S0; owner batch. |
| D-RS24 | New public repos use GitHub-hosted runners only. | Decided | | [security-design.md § 3.4](../sgw-wiki/security-design.md#34-the-public-infra-repo-t9). |
| D-RS25 | How S1 writes issues. | Decided (owner, 2026-12-05) | `ops` writes them from files under `.claude/state/issues/`; no new MCP toolset | No new credential surface; the orchestrator already writes `.claude/state/`. |
| D-RS26 | Does the S1 gate ("one campaign run end to end on issues") hold back retiring single closed ledgers, or only the whole-tree removal? | Decided (owner, 2026-12-05) | Only RS-32 (whole tree and harness switch) | F7: single closed folders break nothing the harness reads. |
| D-RS27 | Which new campaign pilots S1? | Decided (owner, 2026-12-05) | This campaign's first S2 batch wave (RS-31 instance 1) | New, ours, and a failure blocks nobody. |
| D-RS28 | GitHub setup: issue types `Campaign`, `Wave`, `Packet`; Project "Campaigns"; labels `archive`, `intake:untrusted`, `campaign:<slug>`. | Decided (owner, 2026-12-05); DONE 2026-12-05: 10 labels (`archive`, `intake:untrusted`, `campaign:repo-slimming`, `status:ready`, `blocked-dependency`, `blocked-decision`, `writing`, `review`, `integrated`, `done`), issue types `Campaign`, `Wave`, `Packet`, and the Project "Campaigns" (SandboxServers org, project 1, private, linked to the repo, no custom fields); the labels and types were created in SandboxServers/Cimmeria (colors and descriptions chosen by the agent; RS-13's `labels.toml` adopts the live values) | Owner creates the types, the Project and the labels (RS-13's `setup_labels.py` prints the `gh label create` lines; ops may not create labels) | Issue types are an organisation setting. All three are live as of 2026-12-05; RS-13 prints the commands for another repo. |
| D-RS29 | Archive issues (dossier D-S2) are created per S2 batch, closed at once, label `archive`. | Decided | | Keeps the tracker light; no bulk dump. |
| D-RS30 | Commit the repo-split study as `docs/analysis/repo-slimming/study-2026-10-26.md`? | Decided (owner, 2026-12-05) | Yes | F13; the dossier and this ledger cite it. Before it is committed: scan it for IPs, secrets and names (no such scan has run yet; it must pass before the study is committed). |
| D-RS31 | Which paths does Worldforge own? | Decided (owner, 2026-12-05) | Its ledger is `docs/analysis/custom-debug-map/` (F10). Treat `tools/map-lab/`, `tools/SceneEditor/`, `data/spaces/`, `crates/navmesh-extractor/`, `crates/cooked-pak/` as owned until answered | F10. |
| D-RS32 | S8 "deployed": how is the colo's running image digest read? | Decided (owner, 2026-12-05) | A read-only admin-api `/version` returning the git SHA baked in at build time, with the image digest read through a read-only colo check (a digest cannot be baked into the image it names; server-authoritative, no client patch) | No game-server release manifest exists. |
| D-RS33 | S8 "observed in play": which source? | Decided (owner, 2026-12-05) | Lab and UAT attestation rows already in the repo first; SigNoz later | CI cannot reach colo telemetry. |
| D-RS34 | Root clutter: delete `build.sh` and `db.bat`? | Decided (owner, 2026-12-05) | Delete `CHANGELOG-since-v2026-05-23.1.md` (0 citers); keep `build.sh` while any doc tells Linux or WSL users to run it; delete `db.bat` if RS-04 finds no caller | Linux and WSL are "not validated, not unsupported". |

## Steps, packets and what blocks them

| Step | What | Packets | Start | Blocked by |
|---|---|---|---|---|
| S0 | Inventory, baseline, dependency graph, locator, direction guard | RS-01..RS-12 | **Done** (wave 1 PR #2245, wave 2 PR #2247, 2026-12-05) | nothing |
| S1 | Campaign tracking on Issues | RS-13..RS-17 done; RS-18 close-out | **Wave 3 done** (RS-13..RS-17 at c1abaf00a and e04f5e7c9); RS-18 close-out recorded in the wave 3 ledger update | RS-18: D-RS27, D-RS28 |
| S9a | Typed protocol model and export | RS-19..RS-24 | **Wave 4 done** (RS-19..RS-24 done and reviewed; wave 4 PR pending) | nothing |
| S8 | Status export | RS-25..RS-28 now; RS-29, RS-30 | **Wave 5 done** (RS-25..RS-28, PR #2260, 2026-12-06); RS-29, RS-30 held | RS-29: D-RS32; RS-30: D-RS33 |
| S2 | Ledgers: tag, archive issue, rewrite, delete | RS-31 (per batch), RS-32, RS-33 | RS-31 per eligible batch after wave 2 | RS-31: wave 2 green for 7 days (dossier § 5 S0 gate), RS-17, D-RS28, D-RS26, and the campaigns owning a batch's citers (likely NPC Combat: `crates/cell*`, `db/resources`). RS-32: every open campaign (NPC Combat, Worldforge, launcher, OIDC, relay) and RS-18. RS-33: wiki W5 and S6 |
| S3 | `deprecated/` and root clutter | RS-34..RS-37 | RS-34, RS-37 conditional after wave 1 | RS-35: NPC Combat (`crates/cell*`, seeds), relay (`crates/wire`) |
| S4 | `cimmeria-launcher` | RS-38..RS-43 | held | launcher campaigns (`launcher-adopt-ux`, `launcher-telemetry-linux`, others RS-02 finds), OIDC (`client-tls-oidc`), relay (`mercury-replacement`); RS-40 also NPC Combat (lab UATs) |
| S5 | `cimmeria-workflow`, `cimmeria-tools` | RS-44..RS-48 | held | every open campaign (all use the lane); tools: Worldforge |
| S6 | Wiki-bound docs | RS-49 | held | wiki W6 launch |
| S7 | Dead-code removal | RS-06 (scan, now), RS-50 per finding | scan now | the campaign owning each crate |
| S9b | Old protocol inputs removed | RS-51..RS-53 | held | wave 4, relay and NPC Combat (`crates/wire`), D-S7 `re-lookup` reading the wiki |
| close | Close-out | RS-54 | held | everything above |

## Packets

| ID | Title | Step | Agent | Wave | Depends | Status |
|---|---|---|---|---|---|---|
| RS-01 | Size baseline: files, bytes, clone, build time, retrieval probes | S0 | packet-coder | 1 | - | Done (PR #2245) |
| RS-02 | Campaign census and ownership register | S0 | packet-coder | 1 | - | Done (PR #2245) |
| RS-03 | Ledger citation census and S2 batches | S0 | packet-coder | 1 | RS-02 | Done (PR #2245) |
| RS-04 | Other-target citation census and root clutter | S0 | packet-coder | 1 | RS-02 | Done (PR #2245) |
| RS-05 | Dependency graph and repo-path reads | S0 | packet-coder | 1 | - | Done (PR #2245) |
| RS-06 | Dead-code scan report | S0/S7 | packet-coder | 1 | RS-02, RS-05 | Done (PR #2245) |
| RS-07 | `citations.py` and `premove_grep.py` | S0 | packet-coder | 2 | wave 1 merged | Done (PR #2247) |
| RS-08 | `rewrite_citations.py` | S2 | packet-coder | 2 | RS-07 | Done (PR #2247) |
| RS-09 | `archive_ledger.py` and `tag-archive.ps1` | S2 | packet-coder | 2 | RS-07, RS-08, RS-12 | Done (PR #2247) |
| RS-10 | `repo_root` / `repo_file` locator in `test-support` | S0 | packet-coder | 2 | - | Done (PR #2247) |
| RS-11 | Dependency-direction guard | S0 | packet-coder | 2 | RS-05, RS-09 | Done (PR #2247) |
| RS-12 | `measure.py`: the four measures, re-runnable | S0 | packet-coder | 2 | RS-01 | Done (PR #2247) |
| RS-13 | Issue forms, label manifest, `setup_labels.py` | S1 | packet-coder | 3 | wave 2 merged | Done (c1abaf00a, e04f5e7c9) |
| RS-14 | `approval.py`: hash-bound packet approvals | S1 | packet-coder (+ `network-security-auth` read-only pass) | 3 | RS-13 | Done (c1abaf00a, e04f5e7c9) |
| RS-15 | Resume block cache and `resume_card.py` issue mode | S1 | packet-coder | 3 | RS-02 (harness-tuning closed) | Done (c1abaf00a, e04f5e7c9) |
| RS-16 | `link.py`: sub-issues and Project fields | S1 | packet-coder | 3 | RS-13 | Done (c1abaf00a, e04f5e7c9) |
| RS-17 | `ops` allowlist, campaign-packet issue mode, docs | S1 | packet-coder | 3 | RS-13..RS-16, RS-09 | Done (c1abaf00a, e04f5e7c9) |
| RS-18 | S1 pilot run | S1 | orchestrator + ops | after 3 | wave 3 merged | Done (wave 3 close-out, this ledger update) |
| RS-19 | `protocol-model` crate and `.def` parser | S9a | packet-coder | 4 | - | Done (reviewed; wave 4 PR pending) |
| RS-20 | Model builder: names tables, flattening, argument order | S9a | packet-coder | 4 | RS-19 | Done (reviewed; wave 4 PR pending) |
| RS-21 | Evidence index | S9a | packet-coder | 4 | RS-19 | Done (reviewed; wave 4 PR pending) |
| RS-22 | `protocol-export` binary: JSON and pages | S9a | packet-coder | 4 | RS-20, RS-21 | Done (reviewed; wave 4 PR pending) |
| RS-23 | `docs/protocol/` content map (derived, RE prose, rule) | S9a | packet-coder | 4 | RS-20 | Done (reviewed; wave 4 PR pending) |
| RS-24 | CI artifact job and docs | S9a | packet-coder | 4 | RS-22 | Done (reviewed; wave 4 PR pending) |
| RS-25 | Status schema, systems map, "defined" | S8 | packet-coder | 5 | wave 4 merged | Done (PR #2260) |
| RS-26 | "implemented" and "tested" scanners | S8 | packet-coder | 5 | RS-25 | Done (PR #2260) |
| RS-27 | "released", per-system assembly, golden test | S8 | packet-coder | 5 | RS-26 | Done (PR #2260) |
| RS-28 | CI artifact job and docs | S8 | packet-coder | 5 | RS-27 | Done (PR #2260) |
| RS-29 | "deployed" reader | S8 | packet-coder | 5 | D-RS32 | BlockedDependency |
| RS-30 | "observed in play" reader | S8 | packet-coder | 5 | D-RS33 | BlockedDependency |
| RS-31 | S2 ledger batch `<k>` (instantiated per eligible batch) | S2 | packet-coder | 6+ | wave 2 green for 7 days, RS-17, D-RS28, D-RS26, RS-03 batch eligible | BlockedDependency |
| RS-32 | Remove `docs/analysis/` and switch the harness | S2 | rust-gameserver-dev | held | every open campaign closed, RS-18, D-RS26 | BlockedDependency |
| RS-33 | Remove `docs/drafts/` | S2 | packet-coder | held | wiki destinations verified | BlockedDependency |
| RS-34 | Tag `archive/legacy-cpp`; rewrite docs and memory citers | S3 | packet-coder | held | RS-04, RS-08, RS-09 | BlockedDependency |
| RS-35 | Rewrite code and seed citers of `deprecated/` | S3 | packet-coder | held | NPC Combat, relay closed | BlockedDependency |
| RS-36 | Delete `deprecated/` | S3 | packet-coder | held | RS-34, RS-35 | BlockedDependency |
| RS-37 | Root clutter | S3 | packet-coder | held | RS-04, D-RS34 | BlockedDependency |
| RS-38 | Launcher tests onto `repo_file`; content tests to a server crate | S4 | packet-coder | held | launcher, OIDC, relay closed; RS-10 | BlockedDependency |
| RS-39 | `cimmeria-launcher-api` contract crate | S4 | rust-gameserver-dev | held | as RS-38 | BlockedDependency |
| RS-40 | Cut the lab's repo-path reads | S4 | packet-coder | held | as RS-38, NPC Combat | BlockedDependency |
| RS-41 | Extract `cimmeria-launcher` with history | S4 | ops + owner | held | RS-38..RS-40 | BlockedDependency |
| RS-42 | Release from the new repo; updater continuity | S4 | owner UAT | held | RS-41 | BlockedDependency |
| RS-43 | Remove launcher code from the server repo | S4 | packet-coder | held | RS-42 | BlockedDependency |
| RS-44 | `workflow.toml` for the lane scripts | S5 | packet-coder | held | every open campaign closed | BlockedDependency |
| RS-45 | Scrub colo deploy code; history scan | S5 | packet-coder | held | RS-44 | BlockedDependency |
| RS-46 | Extract `cimmeria-workflow` | S5 | ops + owner | held | RS-45 | BlockedDependency |
| RS-47 | Extract `cimmeria-tools` | S5 | ops + owner | held | Worldforge closed; RS-11 edges resolved | BlockedDependency |
| RS-48 | Remove workflow and tools from the server repo | S5 | packet-coder | held | RS-46, RS-47 | BlockedDependency |
| RS-49 | Wiki-bound docs leave (per folder) | S6 | documentation-writer | held | wiki W6 | BlockedDependency |
| RS-50 | Dead-code removal `<k>` (per RS-06 finding) | S7 | packet-coder | held | the crate's owner closed | BlockedDependency |
| RS-51 | `doc_conformance` reads the typed model | S9b | rust-gameserver-dev | held | wave 4, relay and NPC Combat closed | BlockedDependency |
| RS-52 | `wire_decoder_codegen.py` reads the typed model | S9b | packet-coder | held | RS-51 | BlockedDependency |
| RS-53 | Delete `docs/protocol/` tables; rewrite the rules that cite them | S9b | packet-coder | held | RS-51, RS-52, D-S7 wiki `RE:` live | BlockedDependency |
| RS-54 | Close-out | - | documentation-writer | last | everything | BlockedDependency |

## Waves and shipping

| Wave | Packets | Ships as | Merge order |
|---|---|---|---|
| 1 | RS-01..RS-06 (read-only; outputs only under `inventory/`) | one docs PR from `repo-slimming/w1-int` (worktree `rs-w1`) | RS-01, RS-02, RS-05, RS-03, RS-04, RS-06 |
| 2 | RS-07..RS-12 | one PR from `repo-slimming/w2-int` (`rs-w2`) | RS-07, RS-08, RS-12, RS-09, RS-11, RS-10 |
| 3 | RS-13..RS-17 | one PR from `repo-slimming/w3-int` (`rs-w3`) | RS-13, RS-14, RS-16, RS-15, RS-17 |
| 4 | RS-19..RS-24 | one PR from `repo-slimming/w4-int` (`rs-w4`) | RS-19, RS-21, RS-20, RS-23, RS-22, RS-24 |
| 5 | RS-25..RS-28 | one PR from `repo-slimming/w5-int` (`rs-w5`) | RS-25, RS-26, RS-27, RS-28 |
| 6+ | RS-31 instances, one PR each | one PR per batch (each is its own tag, issue and delete) | by batch number |

Wave 5 merged as PR #2260 (2026-12-06). RS-29 and RS-30 depend on D-RS32 and D-RS33 and stay held with RS-31..RS-54. Wave 4 may run beside wave 2. Wave 3 waits for wave 2 to merge (its first packet, RS-13, follows the repo-slimming steps in `test.yml`). Waves 3 and 4 do not depend on each other. Held packets are re-read by the architect against the wave 1 facts before dispatch ([work-packets-held.md](work-packets-held.md)).

## Owner questions

Answered by the owner on 2026-12-05 ("accept all recommended"): D-RS19, D-RS22, D-RS23 (deviate from dossier § 5 S0), D-RS25, D-RS26, D-RS27, D-RS28 (done 2026-12-05: the 10 labels, the 3 issue types and the Project are live), D-RS30 (the IP, secret and name scan must pass before the study is committed), D-RS31, D-RS32, D-RS33, D-RS34. Still open: the `unknown` rows RS-02 lists in `inventory/campaigns.md`.

## Verified and not verified

- **Verified (2026-12-05, `origin/main` `6756299a2`):** the counts in F1, F3, F6, F9 and F17; no `archive/*` tag; `wire::names` is public; `quick-xml`, `serde_json` and `toml` are workspace dependencies; `cargo-machete` is installed; no `.github/ISSUE_TEMPLATE/`.
- **Not verified:** which campaigns are open beyond the owner's five (RS-02); what each open campaign owns; GitHub sub-issue and issue-type limits in this organisation; whether the lane accepts `cargo machete` and `cargo run` (RS-06 and RS-22 return `blocked reason=tool` if not).
