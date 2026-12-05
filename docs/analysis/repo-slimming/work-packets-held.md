# Repo slimming: held packets (S2 to S7, S9b)

> **Type:** Reference (move-and-delete packets, held)
> **Audience:** The orchestrator, the architect and the owner
> **Last updated:** 2026-12-05
> **Companions:** [ledger](README.md), [waves 1-2, rules and contract](work-packets.md), [waves 3-5](work-packets-w3-w5.md)

Every packet here moves or deletes something, so every one is held by the rule in [README § The hold](README.md#the-hold-applies-to-every-packet). They are written in outline: **before dispatch the architect re-slices each against the wave 1 inventory** (current counts, owners, eligible batches) into packets of about 40k working tokens, and the orchestrator does not dispatch an outline as it stands.

## The gate every held packet passes

A held packet is dispatched only when all of these hold, checked on the day of dispatch:

1. `python tools/repo-slimming/premove_grep.py <old path> --owned docs/analysis/repo-slimming/inventory/ownership.tsv` reports `blocked=0` (no citer in a path an open or unknown campaign owns).
2. No row in `ownership.tsv` with state `open` or `unknown` has a prefix that is, or lies under, a path the packet moves or deletes. The architect refreshes `ownership.tsv` (RS-02's steps) first.
3. Every `docs/analysis/` folder it removes has its `archive/ledger/<slug>` tag on origin (`git ls-remote --tags origin refs/tags/archive/ledger/<slug>`).
4. The packet's PR fixes every citation the pre-move grep lists, and its acceptance runs the pre-move grep again and expects exit 0 (the tag permalinks D-RS18 writes are not citations; RS-07 counts a `url` only at `main`).
5. Client patch procedures, evidence, packet history, test contracts and reproducible dev workflows stay reachable: a removed file is either at its tag (permalink) or moved, never only deleted.

## Pre-move grep recorded (2026-12-05, `origin/main` `6756299a2`)

`git grep -l -F` file counts; "inside" means inside `docs/analysis/`. Fixed-string counts over-report where marked (F5); RS-04 re-counts anchored.

| Path | Citers outside path and `docs/analysis/` | Inside `docs/analysis/` | Held by |
|---|---|---|---|
| `docs/analysis/` | 702 (+157 relative `../analysis/` in `docs/`) | - | every campaign whose ledger or citers are touched |
| `deprecated/` | 289 | - | NPC Combat (`crates/cell*`, `db/resources`), relay (`crates/wire`) |
| `docs/drafts/` | 67 | 23 | wiki W5, S6 |
| `docs/protocol/` | 171 | 132 | relay, NPC Combat, S9a |
| `crates/launcher/` | 88 | 147 | launcher campaigns, OIDC, relay |
| `crates/launcher-core/` (`launcher-core`) | 36 | 62 | launcher, OIDC |
| `crates/patchset/` (`patchset`) | 9 | 10 | launcher |
| `crates/client-telemetry/` (`client-telemetry`) | 41 | 37 | launcher, NPC Combat (lab UATs) |
| `crates/lab/` | 68 | 150 | NPC Combat, launcher |
| `crates/lab-cli/` (`lab-cli`) | 10 | 28 | NPC Combat |
| `tools/build-lane/` | 124 | 482 | every campaign |
| `tools/ci-runners/` (`ci-runners`) | 21 | 8 | every campaign |
| `signoz` | 5 | 3 | every campaign |
| `frontend/` (over-reports) | 21 | 65 | launcher |
| `src-tauri/` | 11 | 6 | launcher |
| `tools/ContentEditor/` (`ContentEditor`) | 14 | 5 | Worldforge (D-RS31) |
| `tools/SceneEditor/` (`SceneEditor`) | 9 | 3 | Worldforge |
| `tools/map-lab/` (`map-lab`) | 4 | 5 | Worldforge |
| `data/client-patches/` | 58 | 31 | stays (client patch content goes with the launcher only per D-S3, after S4) |
| `patch-client.ps1` | 3 | 1 | launcher |
| `build.sh` (over-reports) | 13 | 8 | D-RS34 |
| `db.bat` | 4 | 3 | D-RS34 |
| `CHANGELOG-since-v2026-05-23.1.md` | 0 | 1 | D-RS34 |

---

## S2: ledgers

### RS-31: Ledger batch `<k>` (one instance per eligible batch)

- **Agent:** packet-coder · **Host:** windows · **Ships as:** one PR per batch · **Blocked by:** wave 2 green for 7 days (dossier § 5 S0 gate), RS-17, D-RS28, D-RS26, and the batch's citer owners (RS-03 § Not eligible); a folder with a reader (RS-03 `readers` column) is not eligible until its data is `git mv`'d to a crate fixture in the same PR; the first instance is the S1 pilot if D-RS27 is answered "yes".
- **Steps:** (1) ops runs `archive_ledger.py <slug> --owned <tsv> --out <wt>\.claude\state\archive` per folder, then `tag-archive.ps1` with the SHA it wrote; (2) ops creates the archive issue from the `.title.txt` and `.issue.md` files with label `archive` and closes it (D-RS29); (3) the coder runs `rewrite_citations.py docs/analysis/<slug>/ --tag archive/ledger/<slug> --owned <tsv> --apply` per folder and fixes each `MANUAL` line by hand; (4) the coder deletes the folder's files (`git rm` of each tracked file listed by `git ls-files docs/analysis/<slug>`).
- **Acceptance:** before the `git rm`, `git diff --quiet archive/ledger/<slug> HEAD -- docs/analysis/<slug>` exits 0; the `docs-gen` link check passes (dossier S2 gate: no dead links); for each crate that reads a batch folder, `pwsh tools/build-lane/lane.ps1 cargo nextest run -p <crate>` passes; `premove_grep.py docs/analysis/<slug>/` exits 0 for every folder; `python -m unittest discover -s tools/agent-skills -p "test_*.py"` passes (`test_ledgers` still finds at least 5 ledgers); the tag resolves on origin; each `.claude/agent-memory/` citer now points at the permalink.

### RS-32: Remove `docs/analysis/` and switch the harness to issues

- **Agent:** rust-gameserver-dev (harness Python and hooks) · **Blocked by:** every open campaign (NPC Combat, Worldforge, the launcher campaigns, OIDC, relay, `harness-tuning`), RS-18 pilot, D-RS26.
- **Outline:** rewrite `test_ledgers.py` to read issue resume caches (or retire it), `resume_card.py` issue-only, `orchestrator_guard.py`, `agent-skills.yml` path filters (lines 20, 21, 37, 38), `tools/token-profile/metrics/resume_cards.py`, the campaign-packet skill, `docs/agents/development-workflow.md`; the 702 outside citers go to permalinks (in batches already done by RS-31 instances); then the remaining folders. Re-sliced into at least 4 packets.

### RS-33: Remove `docs/drafts/`

- **Blocked by:** wiki W5 (bible chapters live) and S6. **Outline:** tag `archive/drafts` is not in `tag-archive.ps1`'s pattern; the architect extends the pattern in this packet's slice. Rewrite the 67 outside citers to the wiki page or the permalink.

## S3: `deprecated/` and root clutter

### RS-34: Tag `archive/legacy-cpp`; rewrite docs and memory citers

- **Blocked by:** RS-04, RS-08, RS-09 merged; the docs and memory citers' owners closed (most are closed ledgers and memory: free once RS-04 confirms). **Outline:** ops tags `archive/legacy-cpp` at `git log -1 --format=%H origin/main -- deprecated`; `rewrite_citations.py deprecated/ --tag archive/legacy-cpp --owned <tsv> --apply` restricted by `--exclude` to everything except `docs/` and `.claude/agent-memory/`.

### RS-35: Rewrite code and seed citers of `deprecated/`

- **Blocked by:** NPC Combat (`crates/cell*`, `db/resources/`), relay (`crates/wire`). **Outline:** comments in Rust and SQL become permalinks; `db/resources/` is a seed edit (load the `seed-change` skill; no `db/scripts/` migration).

### RS-36: Delete `deprecated/`

- **Blocked by:** RS-34, RS-35. **Acceptance:** `premove_grep.py deprecated/` exits 0; the workspace builds through the lane (`pwsh tools/build-lane/lane.ps1 cargo check --workspace`); 495 files gone.

### RS-37: Root clutter

- **Blocked by:** D-RS34 and RS-04's verdicts. **Outline:** delete `CHANGELOG-since-v2026-05-23.1.md` (0 outside citers; fix the 1 ledger citer with a permalink); `db.bat` and `build.sh` per the answer.

## S4: `cimmeria-launcher` (dossier D-S3)

Held by the launcher campaigns (`launcher-adopt-ux` #1953, `launcher-telemetry-linux`, any other RS-02 finds), OIDC (`client-tls-oidc` #2031), the relay (`mercury-replacement`), and for RS-40 NPC Combat.

- **RS-38:** launcher and client crate tests read fixtures through `cimmeria_test_support::repo_file` (RS-10); tests that check server content move to a server crate.
- **RS-39:** `cimmeria-launcher-api` contract crate replaces the three copies of the telemetry chunk format (launcher-core, client-telemetry, admin-api); `direction-baseline.txt` shrinks.
- **RS-40:** cut the lab's 29 repo-path reads (dossier D-S4); the count comes from `inventory/deps.md`.
- **RS-41:** ops and the owner extract `cimmeria-launcher` with history (`git filter-repo`, not installed today: the owner installs it); GitHub-hosted runners only (D-RS24); secrets scan on the extracted history.
- **RS-42:** owner UAT: a release from the new repo; the installed launcher's updater accepts it (Minisign key continuity).
- **RS-43:** remove the launcher code from this repo; rewrite citers to the new repo's URLs.

## S5: `cimmeria-workflow` and `cimmeria-tools` (dossier D-S5, D-S6)

Held by every open campaign (all use `tools/build-lane/`), and `tools/map-lab/`, `tools/SceneEditor/` by Worldforge.

- **RS-44:** `workflow.toml` names the repo-specific values the lane and ship scripts hard-code (study C13, D-RS19).
- **RS-45:** colo deploy code scrubbed of addresses and secrets; values to Key Vault; a CI secrets scan; the full history scanned and filtered before the move (D-S6).
- **RS-46, RS-47:** extract `cimmeria-workflow` and `cimmeria-tools` (GitHub-hosted runners only); RS-11's edges into `tools/` crates resolved first.
- **RS-48:** remove them here; the lane is consumed from the workflow repo.

## S6, S7, S9b

- **RS-49 (S6):** each wiki-bound docs folder leaves once its wiki page is live (wiki W6); permalinks for the rest.
- **RS-50 (S7):** one packet per `candidate` row in `inventory/dead-code.md`, held by the crate's owner.
- **RS-51:** `crates/wire/src/names/doc_conformance.rs` (which reads `docs/protocol/`) and `def_conformance`'s flattener move out of `wire` into `crates/protocol-model/tests/`, where they check `wire::names` against `cimmeria-protocol-model` (one `.def` parser left). `protocol-model` depends on `wire` (RS-19, RS-20), so `wire` takes no edge to the model, dev-dependency included; the `wire` edits are deletions only. Held by the relay and NPC Combat (`crates/wire`). **Acceptance (dossier S9b gate):** the opcode count checked is unchanged, and each opcode has a fixture or binary evidence.
- **RS-52:** `tools/wire_decoder_codegen.py` reads `protocol.json`.
- **RS-53:** delete the `derived` sections of `docs/protocol/` (RS-23); `prose: RE` sections go to the wiki `RE:` namespace first (D-S7, the `re-lookup` skill reads the wiki); `rule` sections move to `docs/architecture/`; CLAUDE.md, `.github/copilot-instructions.md`, the PR template, `test.yml` and `senpai-review.yml` citers rewritten. **Acceptance (dossier S9b gate):** the opcode count checked is unchanged, and each opcode has a fixture or binary evidence before its table row is deleted.

## RS-54: Close-out

Status docs once (`docs/project-status.md`, `docs/gap-analysis*` only if a state changed); `measure.py` rerun against `inventory/baseline.md`, before and after in the ledger; project memory entry; this campaign's own ledger archived through RS-31's steps.
