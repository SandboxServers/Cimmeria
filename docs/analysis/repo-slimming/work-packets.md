# Repo slimming: work packets, waves 1 and 2

> **Type:** Reference (prescriptive packets)
> **Audience:** The orchestrator, packet-coders and packet-reviewers
> **Last updated:** 2026-12-05
> **Companions:** [ledger](README.md), [waves 3-5](work-packets-w3-w5.md), [held packets](work-packets-held.md), [resume card](RESUME.md)

## Dispatch rules

- The orchestrator creates one integration worktree per wave through ops (`mk-worktree.ps1 rs-w<W> -Branch repo-slimming/w<W>-int`) and one packet worktree per packet (`rs-<nn>`, branch `repo-slimming/rs-<nn>` from the integration branch's tip). Packet results merge into the integration branch with `merge-noff.ps1` in the wave's merge order. Retire each packet worktree as soon as it is merged into the integration branch.
- `<wt>` in a packet is the packet worktree's absolute path, `<main>` the main checkout's root and `<scratch>` a fresh empty folder under the session scratchpad. The orchestrator writes the real paths into the brief; they never go into a committed file.
- packet-coder returns `RS-NN done <sha> -`, `RS-NN blocked - - reason=<why> at=<step>` or `RS-NN failed - - not_run=<check>`. It never opens a PR and never edits a file the packet does not name.
- One packet-reviewer pass per packet (up to 3), then one wave review on the integration branch before ops ships the wave PR.

## Rules every packet carries

| # | Rule |
|---|---|
| R1 | `Host: windows`. PowerShell 7 only, never Bash, not even Git Bash. Prefix every command with `Set-Location <wt>;`. Never `git stash`, `git worktree prune`, `git reset`, `git checkout`, `git clean`. |
| R2 | Every compiling cargo call goes through the lane: `pwsh tools/build-lane/lane.ps1 cargo <...>`, in the foreground. Read the lane's summary and failures file; never rerun to see output. Python tests run directly: `python -m unittest discover -s <dir> -p "test_*.py"`. |
| R3 | Edit only the files the packet names. Read-only packets (wave 1) write only under `docs/analysis/repo-slimming/inventory/`. Nothing is moved or deleted in waves 1 to 5. |
| R4 | Files: soft cap 500 lines, hard cap 700. A file that would pass 500 is split along a natural seam named in the packet; if none is named, return `blocked reason=file-cap`. |
| R5 | `docs/**/*.md` and every file under `docs/analysis/repo-slimming/` are CRLF. After writing, check each with `([IO.File]::ReadAllText('<abs path>') -match "[^\r]\n")`; it must print `False`. Code files match their neighbours in the checkout (CRLF here: `core.autocrlf=true` stores LF in the index); `.github/workflows/*.yml` and `*.sh` stay LF (`.gitattributes`). |
| R11 | Every new script starts with a one-sentence module docstring (Python) or `.SYNOPSIS` (PowerShell): the tools catalog (`tools/docs-gen/tools_catalog.py`) shows it, and a missing one shows `NO_SUMMARY`. Do not edit the catalog block in `tools/README.md` (R8). |
| R6 | Tests: a runtime change needs a test that fails when the change is reverted. Name that test in the commit body. Read-only packets have no test; their acceptance checks are the proof. |
| R7 | No IP address, credential, token, account name, user name or absolute path under a user profile in any committed file. Use `<main>`, `<wt>` and repo-relative paths. |
| R8 | Never hand-edit a `<!-- gen:NAME -->` ... `<!-- /gen:NAME -->` block; `tools/docs-gen/regen.py` owns it. |
| R9 | Commit with `git -C <wt> add <named files>` then `git -C <wt> commit -m "<message>"`, message `repo-slimming(RS-NN): <title>`, then the two trailer lines from the brief. Commit as soon as the checks pass. |
| R10 | Results are facts, not guesses. A number that cannot be measured is written `unknown (<why>)`, never estimated. |

## Contract shared by every packet

**Inventory folder** `docs/analysis/repo-slimming/inventory/`, written by wave 1 and read by everything after it:

| File | Writer | Content |
|---|---|---|
| `baseline.md` | RS-01 | The four measures (§ RS-01) |
| `campaigns.md` | RS-02 | One row per campaign; unmapped branches |
| `ownership.tsv` | RS-02 | The ownership register (below) |
| `ledger-citations.md` | RS-03 | Citers per closed ledger folder; S2 batches |
| `target-citations.md` | RS-04 | Citers and readers per S3 to S9b target; root clutter |
| `deps.md` | RS-05 | Workspace crate graph; cross-repo edges; repo-path reads |
| `dead-code.md` | RS-06 | machete output; orphan crates; owner per finding |

**`ownership.tsv`** (D-RS16): CRLF, UTF-8 without BOM, first line exactly `campaign<TAB>state<TAB>prefix<TAB>evidence`. `state` is `open`, `closed` or `unknown`. `prefix` is a repo-relative POSIX path: a folder ends in `/`, a file is the full path. One row per campaign and prefix. Every campaign has a row for its own `docs/analysis/<slug>/`. A path is owned by every non-`closed` row whose `prefix` is a prefix of it. Readers strip `\r`.

**Citation forms** (D-RS15). A citation of `<old>` (repo-relative, a folder ends in `/`) is a line that holds one of:

| Form | Matches | Example for `docs/analysis/foo/` |
|---|---|---|
| `absolute` | `<old>`, where the path token around it starts at `<old>` or after only `./` or `../` steps | `see docs/analysis/foo/README.md` |
| `backslash` | the same with `\` separators | `docs\analysis\foo\` |
| `relative` | a Markdown link target `](...)` that resolves, from the citing file's folder, into `<old>` | `[x](../analysis/foo/README.md)` in `docs/guides/a.md` |
| `url` | `https://github.com/SandboxServers/Cimmeria/blob/main/<old>...` or `/tree/main/<old>...` (also `HEAD` for `main`) | a link to the live file |

Not citations: a longer path that merely contains `<old>` (`crates/launcher/desktop/frontend/` is not `frontend/`), `docs/analysis/foobar/` for `docs/analysis/foo/`, and a permalink at a tag (`.../blob/archive/ledger/foo/docs/analysis/foo/...`): that is what D-RS18 rewrites citations into, and it stays valid after the delete.

---

## Wave 1: read-only inventory (S0)

Ships as one docs PR from `repo-slimming/w1-int`. Merge order RS-01, RS-02, RS-05, RS-03, RS-04, RS-06. Pre-move grep: not applicable, nothing moves.

### RS-01: Size baseline

- **Host:** windows · **Agent:** packet-coder · **Size:** about 25k
- **Files:** create `docs/analysis/repo-slimming/inventory/baseline.md`.
- **Steps:**
  1. Files by top-level folder: `Set-Location <wt>; $f = git ls-files; $f.Count; $f | ForEach-Object { ($_ -split '/')[0] } | Group-Object | Sort-Object Count -Descending | Select-Object Name,Count`. Repeat for the second level of `docs/` (`Where-Object { $_ -like 'docs/*' }`, index `[1]`).
  2. Bytes by top-level folder: `git ls-tree -r -l --full-tree HEAD | ForEach-Object { $m,$p = $_ -split "`t",2; $s = ($m -split '\s+')[3]; [pscustomobject]@{ Top = ($p -split '/')[0]; Size = if ($s -eq '-') { 0 } else { [int64]$s } } } | Group-Object Top | ForEach-Object { [pscustomobject]@{ Name = $_.Name; Bytes = ($_.Group | Measure-Object Size -Sum).Sum } } | Sort-Object Bytes -Descending`.
  3. `docs/analysis` folder count: `git ls-tree -d --name-only HEAD docs/analysis/ | Measure-Object`.
  4. Full clone: `git clone --bare --quiet https://github.com/SandboxServers/Cimmeria.git <scratch>\rs01.git; git -C <scratch>\rs01.git count-objects -vH`; record `size-pack` and `count`. Then `Remove-Item -Recurse -Force -Confirm:$false <scratch>\rs01.git`. If the clone fails, record `unknown (clone failed: <first error line>)`.
  5. Clean build time: run **no** build (D-RS23). Use the Grep tool on `<main>\logs` for `--workspace` lane summaries; record the newest duration and its date, or `unknown (no clean-build record)`.
  6. Retrieval proxy: for each of `onPlayerTeleport`, `build_forced_position`, `items_event_sets`, `mk-worktree.ps1`, `clientIndex`: `$h = git grep -l -F -e "<term>"; $h.Count; ($h | ForEach-Object { (Get-Item $_).Length } | Measure-Object -Sum).Sum`, and the count of hits under `docs/analysis/`.
  7. Write `baseline.md`: header block (Type, Last updated, measured at `git rev-parse HEAD`), one table per step, and a closing line that the dossier's figures (10,007 files; 1,414 ledger files in 75 folders) were taken on an older checkout.
- **Acceptance:** `baseline.md` exists, names the HEAD SHA, has rows for at least `crates`, `docs`, `.claude`, `db`, `tools`, `deprecated`; the files total equals `(git ls-files).Count`; R5 check prints `False`. No file outside `inventory/` changed: `git -C <wt> status --porcelain` lists only that file.

### RS-02: Campaign census and ownership register

- **Host:** windows · **Agent:** packet-coder · **Size:** about 40k
- **Files:** create `inventory/campaigns.md` and `inventory/ownership.tsv`.
- **Steps:**
  1. `git -C <wt> fetch --no-prune origin` is done by ops before dispatch; do not fetch.
  2. Folders: `git ls-tree -d --name-only origin/main docs/analysis/`. Untracked ledgers: `git -C <main> status --porcelain --untracked-files=normal docs/analysis/` (lines starting `??`).
  3. Per folder: last commit date `git log -1 --format=%cs origin/main -- docs/analysis/<slug>`; status words from the `Last updated` line and the first 15 lines of `RESUME.md` (or `README.md` when there is no RESUME); tag `git tag -l "archive/ledger/<slug>"`.
  4. Open PRs: `gh pr list --state open --limit 300 --json number,headRefName,title,isDraft`. If `gh` fails, return `blocked reason=gh at=4`.
  5. Unmerged branches: `git for-each-ref --format="%(refname:short) %(committerdate:short)" refs/remotes/origin --no-merged origin/main`. Map a branch to a campaign when its first segment equals the slug, or the branch or PR title holds the campaign's packet prefix (`npc-combat-master/...`, `NC-...`). Every branch or PR that maps to no folder goes in `campaigns.md § Unmapped`.
  6. State. **open**: `npc-combat-master`, Worldforge, and any campaign with an open PR or a live branch (a remote branch not merged into `origin/main`, committed in the last 30 days). **open (owner brief)**: `mercury-replacement` (relay), `client-tls-oidc` and the launcher, which the brief names as open; their PRs merged and no open PR or live branch exists, so the override is recorded with that evidence. **closed**: a campaign whose card says closed, done or complete, and any campaign with a merged PR and no open PR or live branch. **unknown**: otherwise. Read `harness-tuning/RESUME.md` and record its state explicitly (PR #2054 merged 2026-11-02, so `closed` unless a live branch exists).
  7. Owned prefixes per open or unknown campaign. Map only the heads of open PRs (step 4), plus remote branches that have no PR, were committed in the last 30 days, and whose `git cherry origin/main <branch>` shows a `+` line. For each mapped branch: `git diff --name-only origin/main...<branch>` reduced to the first three path segments (a root file keeps its full path), deduplicated; plus `docs/analysis/<slug>/`. Squash-merged branches (no `+` line) get no row: 1,059 remote branches are not merged into `origin/main` by ancestry, 170 of them are under 30 days old, and mapping all of them would make `unknown` rows that block every path. Worldforge: its ledger is `docs/analysis/custom-debug-map/` (F10; `git grep -l -i worldforge -- docs/analysis` confirms it); rows `worldforge<TAB>open<TAB><prefix><TAB>D-RS31` for `tools/map-lab/`, `tools/SceneEditor/`, `data/spaces/`, `crates/navmesh-extractor/`, `crates/cooked-pak/` (only prefixes that exist in `git ls-files`). Each branch that maps to no folder gets rows `unmapped:<branch><TAB>unknown<TAB><prefix><TAB>branch`.
  8. Write `campaigns.md`: table `Campaign | Tracked | State | Evidence | Last commit | Tag | Open PRs | Unmerged branches`, then § Unmapped, then § Owner questions listing every `unknown` row. Write `ownership.tsv` per the contract.
- **Acceptance:** every folder from step 2 has exactly one row in `campaigns.md`; `ownership.tsv`'s first line matches the contract byte for byte; every `open` and `unknown` campaign has at least one prefix row; no squash-merged branch (no `+` line in `git cherry`) gets a row; `npc-combat-master` and `mercury-replacement` are `open`, and `client-tls-oidc` is `open (owner brief)` with its merged PR cited; R5 passes for both files; `git status --porcelain` lists only the two files.

### RS-03: Ledger citation census and S2 batches

- **Host:** windows · **Agent:** packet-coder · **Size:** about 40k
- **Depends:** RS-02 merged into `w1-int` (read its `ownership.tsv`).
- **Files:** create `inventory/ledger-citations.md`.
- **Steps:** for each `closed` folder in `ownership.tsv`:
  1. `absolute`: `git grep -l -F -e "docs/analysis/<slug>/" -- . ":(exclude)docs/analysis/<slug>"`, plus the same for `"docs/analysis/<slug>)"` and `"docs/analysis/<slug>``"` (a backtick) to catch a cited folder with no trailing slash.
  2. `backslash`: `git grep -l -F -e "docs\analysis\<slug>" -- . ":(exclude)docs/analysis/<slug>"`.
  3. `relative`: `git grep -l -F -e "analysis/<slug>/" -- docs ":(exclude)docs/analysis/<slug>"` and `git grep -l -F -e "../<slug>/" -- docs/analysis ":(exclude)docs/analysis/<slug>"`; keep files whose link resolves into the folder (open each hit with the Read tool when unsure).
  4. Union the citer files; give each the owner from `ownership.tsv` (longest prefix of a non-closed row, else `-`). Mark a citer `gen` when it holds `<!-- gen:`. Readers: `git grep -n -F -e "docs/analysis/<slug>" -- "*.rs" "*.py" "*.ps1" "*.yml" "*.toml"`; a hit is a reader unless its line is a comment (`//`, `#`, `--`, `<!--`). Record each reader as `file:line` in a `readers` column (e.g. `crates/base-crafting/src/base/crafting/item_use/tests/seed.rs:17`, `crates/lab/src/uat/record/emit.rs:291`, `.github/workflows/test.yml:133`).
  5. Eligible: a folder whose citers are all owned by `-` or by closed campaigns, and which has no reader (a reader folder becomes eligible only after its data is `git mv`'d to a crate fixture in the same PR). Batches: eligible folders in order of last commit date, at most 8 folders and 60 citer files per batch.
  6. Write the table `Folder | Last commit | Citers | absolute | backslash | relative | Owned citers (by campaign) | gen | readers | Eligible`, then `## Batches` (`Batch | Folders | Citer files`), then `## Not eligible` with the blocking campaign per folder.
- **Acceptance:** one row per `closed` folder in `ownership.tsv`; each batch has at most 60 citer files; no folder in a batch has an owned citer or a `readers` entry; R5 passes; only the one file changed.

### RS-04: Other-target citation census and root clutter

- **Host:** windows · **Agent:** packet-coder · **Size:** about 35k
- **Depends:** RS-02 merged into `w1-int`.
- **Files:** create `inventory/target-citations.md`.
- **Targets:** `deprecated/`, `docs/drafts/`, `docs/protocol/`, `crates/launcher/`, `crates/launcher-core/`, `crates/patchset/`, `crates/client-telemetry/`, `crates/lab/`, `crates/lab-cli/`, `tools/build-lane/`, `tools/ci-runners/`, `frontend/`, `src-tauri/`, `tools/ContentEditor/`, `tools/SceneEditor/`, `tools/map-lab/`, `tools/ServerEd/`, `tools/SGWLauncher/`, `data/client-patches/`, `patch-client.ps1`, `build.sh`, `db.bat`, `CHANGELOG-since-v2026-05-23.1.md`.
- **Steps:** per target:
  1. Exists: `(git ls-files <target>).Count`; `0` means write `absent` and skip the rest.
  2. Anchored citers (F5): `git grep -l -E -e "(^|[^A-Za-z0-9_./-])<target with . written \.>" -- . ":(exclude)<target>"`; split the count into inside `docs/analysis/` and outside.
  3. Readers: `git grep -n -E -e "(include_str!|include_bytes!|read_to_string|CARGO_MANIFEST_DIR|Path::new|open\().*<target>" -- crates tools`; list each file and line.
  4. Owners: group the outside citers by owner from `ownership.tsv`.
  5. For `tools/ServerEd/` and `tools/SGWLauncher/`: list the files (`git ls-files <t>`), the last commit date, and whether any workflow or doc tells someone to run them.
  6. Root clutter: for the last three targets write a verdict line (`delete`, `keep: <citer>`, or `owner question`) using D-RS34's rule.
- **Acceptance:** one row per target; `deprecated/` shows the outside count and a readers list (expected empty, F6); every count came from the anchored command; R5 passes; only the one file changed.

### RS-05: Dependency graph and repo-path reads

- **Host:** windows · **Agent:** packet-coder · **Size:** about 35k
- **Files:** create `inventory/deps.md`. A helper script may live only under `<wt>\.claude\state\rs-05\` (git-ignored) and is not committed.
- **Steps:**
  1. Members: `python -c "import tomllib;print('\n'.join(tomllib.load(open('Cargo.toml','rb'))['workspace']['members']))"`; expand globs with `Get-ChildItem`.
  2. Per member, read `Cargo.toml` with `tomllib`: package name, path, and every dependency in `[dependencies]`, `[dev-dependencies]`, `[build-dependencies]` and target tables that is a workspace crate (a `path =` dependency, or `workspace = true` whose `[workspace.dependencies]` entry has a `path`). Skip `workspace-hack`.
  3. Proposed repo per crate by path: `launcher` for `crates/launcher/`, `crates/launcher-core/`, `crates/client-telemetry/` and the client DLL crates (`crates/client-*` that build a `cdylib`); `lab` for `crates/lab*`; `tools` for crates under `tools/`; `server` for the rest. Mark `shared` the crates a `launcher` crate depends on that are not `launcher` themselves.
  4. Cross-repo edges: every edge whose two ends have different proposed repos. These four must appear (or be reported missing): launcher-core to cooked-pak, client-launch and patchset; the Tauri app (`src-tauri/` or `crates/launcher/desktop/shell`) to common and services; lab-cli to workspace-hack; lab-mcp to services and admin-api.
  5. Repo-path reads (study F12: 107): `git grep -c -E -e "\.\./\.\./(\.\./)*(db|data|docs|entities|tools)/" -- crates` and `git grep -c -F -e "CARGO_MANIFEST_DIR" -- crates`; sum per crate folder; list the top 10 with file names.
- **Acceptance:** one row per workspace member; the four known edges each listed or marked `missing`; the repo-path total is a measured number with per-crate rows; R5 passes; only `deps.md` committed.

### RS-06: Dead-code scan report

- **Host:** windows · **Agent:** packet-coder · **Size:** about 25k
- **Depends:** RS-02 and RS-05 merged into `w1-int`.
- **Files:** create `inventory/dead-code.md`.
- **Steps:**
  1. `pwsh tools/build-lane/lane.ps1 cargo machete` (D-RS22). If the lane or a hook refuses it, return `blocked reason=tool at=1`.
  2. Orphans from `deps.md`: workspace crates no other crate depends on and that have no `[[bin]]`, no `src/main.rs`, no `src/bin/` and no `cdylib`.
  3. Per finding: owner from `ownership.tsv` and a verdict `candidate` or `held: <campaign>`.
- **Acceptance:** every machete line appears; every orphan has an owner column; nothing is removed (S7 removal is RS-50); R5 passes; only the one file changed.

---

## Wave 2: the move tools (S0, S2 tooling)

Ships as one PR from `repo-slimming/w2-int`. Merge order RS-07, RS-08, RS-12, RS-09, RS-11, RS-10 (RS-09 and RS-11 share `test.yml` and the README with the packets before them). Adds files only; pre-move grep not applicable.

### RS-07: `citations.py` and `premove_grep.py`

- **Host:** windows · **Agent:** packet-coder · **Size:** about 40k
- **Files:** create `tools/repo-slimming/citations.py`, `tools/repo-slimming/premove_grep.py`, `tools/repo-slimming/test_citations.py`, `tools/repo-slimming/README.md`; edit `.github/workflows/test.yml` (one step after line 161: `run: python3 -m unittest discover -s tools/repo-slimming -p "test_*.py"`, named `Repo-slimming tool tests`).
- **Contract:**

  ```python
  @dataclass(frozen=True)
  class Citation:
      file: str    # repo-relative POSIX path of the citing file
      line: int    # 1-based
      form: str    # "absolute" | "backslash" | "relative" | "url"
      text: str    # the line, stripped, at most 200 chars
      target: str  # the cited repo-relative path, normalised to POSIX

  def find_citations(repo: Path, old: str, exclude: Sequence[str] = ()) -> list[Citation]
  def owners(tsv: Path) -> list[tuple[str, str, str]]   # (campaign, state, prefix), non-closed only
  def owner_of(path: str, rows) -> str | None           # longest matching prefix
  ```

  Candidates come from `git -C <repo> grep -n -I -F -e <needle>` (tracked files only); `relative` reads every tracked `*.md` and resolves `](target)` with `posixpath.normpath` from the file's folder, dropping `#anchor`. `exclude` defaults to `(old,)`. Results sorted by file, line; one entry per file, line and form.
- **CLI:** `python tools/repo-slimming/premove_grep.py <old> [--exclude <p>]... [--owned <tsv>] [--json]` prints `file:line:form:owner:text` per hit (`owner` is `-` or `BLOCKED:<campaign>` when the citing file is owned), then `citations=<n> files=<m> blocked=<k>`. Exit 0 with no hits, 1 with hits, 2 on usage error or when not in a git repo.
- **Tests** (`test_citations.py`, each builds a temp repo with `git init` and commits its files): `test_absolute_found`, `test_longer_path_not_matched` (`crates/launcher/desktop/frontend/x` for `frontend/`), `test_sibling_prefix_not_matched` (`foobar/` for `foo/`), `test_backslash_found`, `test_relative_link_resolved` (`docs/guides/a.md` linking `../analysis/foo/README.md`), `test_url_found`, `test_tag_permalink_not_matched`, `test_dotdot_prefix_is_absolute`, `test_excluded_path_skipped`, `test_owned_hit_blocked`, `test_exit_codes`.
- **Acceptance:** `python -m unittest discover -s tools/repo-slimming -p "test_*.py"` passes; reverting `citations.py`'s boundary check makes `test_longer_path_not_matched` fail; `python tools/repo-slimming/premove_grep.py docs/analysis/launcher-win-arm64/` exits 1 and lists citers.

### RS-08: `rewrite_citations.py`

- **Host:** windows · **Agent:** packet-coder · **Size:** about 35k
- **Depends:** RS-07.
- **Files:** create `tools/repo-slimming/rewrite_citations.py`, `tools/repo-slimming/test_rewrite_citations.py`; append a section to `tools/repo-slimming/README.md`.
- **Behaviour:** `python tools/repo-slimming/rewrite_citations.py <old> --tag <tag> [--owned <tsv>] [--apply]`. For each `find_citations` hit that is not owned: replace the cited token with `https://github.com/SandboxServers/Cimmeria/<blob|tree>/<tag>/<target>` (`blob` when `git cat-file -t <tag>:<target>` is `blob`, else `tree`; a fragment `#x` is kept). Rewrite anywhere in `.md` and `.txt`; in other files only when the token follows a comment marker (`//`, `#`, `--`, `<!--`) on that line, else report `MANUAL`. Lines inside a `<!-- gen:NAME -->` block are reported `GENERATED` and never touched. Default is a dry run that prints a unified diff; `--apply` writes. Files keep their bytes except the replaced tokens: the same EOL per line, BOM and final newline. Exit 0 when every hit was rewritten (or would be), 1 when any `MANUAL`, `GENERATED` or `BLOCKED` remains, 2 on usage error or a missing tag.
- **Tests:** `test_markdown_link_rewritten_to_blob`, `test_folder_rewritten_to_tree`, `test_crlf_file_stays_crlf`, `test_lf_file_stays_lf`, `test_rust_string_left_manual`, `test_rust_comment_rewritten`, `test_generated_block_untouched`, `test_owned_file_untouched`, `test_dry_run_writes_nothing`, `test_missing_tag_exit_2`.
- **Acceptance:** the suite passes; reverting the EOL handling makes `test_crlf_file_stays_crlf` fail.

### RS-09: `archive_ledger.py` and `tag-archive.ps1`

- **Host:** windows · **Agent:** packet-coder · **Size:** about 40k
- **Depends:** RS-07, RS-08, RS-12 (all append to `tools/repo-slimming/README.md`).
- **Files:** create `tools/repo-slimming/archive_ledger.py`, `tools/repo-slimming/test_archive_ledger.py`, `tools/repo-slimming/tag-archive.ps1`, `tools/repo-slimming/test-tag-archive.ps1`; append to `tools/repo-slimming/README.md`; add one step to `.github/workflows/build-lane-scripts.yml` (`windows-latest`; the Linux `contracts` job in `test.yml` has no pwsh): `run: pwsh -NoProfile -File tools/repo-slimming/test-tag-archive.ps1`.
- **`archive_ledger.py <slug> --owned <tsv> --out <dir> [--ref origin/main]`** refuses (exit 1) when `<slug>` has a non-closed row in `<tsv>`. Otherwise it writes `<dir>/<slug>.tag.txt` (line 1 `archive/ledger/<slug>`, line 2 the 40-hex SHA of `git log -1 --format=%H <ref> -- docs/analysis/<slug>`), `<dir>/<slug>.title.txt` (`Archive: <slug> campaign ledger`) and `<dir>/<slug>.issue.md`: a header with the tag and `https://github.com/SandboxServers/Cimmeria/tree/archive/ledger/<slug>/docs/analysis/<slug>`, a packet checklist built from rows matching `^\|\s*\**([A-Z]{2,4}-\d{2,3}[a-z]?)` in the folder's top-level `*.md` (`- [x]` when the row holds `Done`, `Integrated` or `Merged`, else `- [ ]`), then the README text. The body never exceeds 65,536 characters: the README is cut first, ending with a line pointing at the tree link.
- **`tag-archive.ps1 -C <repo> -Name <tag> -Sha <40-hex> -Message <msg> [-DryRun]`** refuses (exit 2, message on stderr) unless: `-Name` matches `^archive/(ledger/[a-z0-9][a-z0-9.-]{0,62}|legacy-cpp)$` and contains neither `..` nor a component ending in `.lock` (git's ref rules; `sgw-handoff-pack-v1.2` is a valid slug); `-Sha` is 40 lowercase hex and `git cat-file -t` says `commit`; `git merge-base --is-ancestor <sha> origin/main` succeeds; the tag exists neither locally nor in `git ls-remote --tags origin refs/tags/<name>`. Then `git tag -a <name> <sha> -m <msg>` and `git push origin refs/tags/<name>` (exactly that refspec). `-DryRun` prints both commands and runs neither.
- **Tests:** Python: `test_refuses_open_slug`, `test_tag_sha_is_last_folder_commit`, `test_checklist_marks_done_rows`, `test_body_capped_at_65536`. PowerShell (temp repo and a bare remote, like `tools/build-lane/test-branch-at.ps1`): bad name refused, `..` and `.lock` names refused, a dotted slug such as `sgw-handoff-pack-v1.2` accepted, short SHA refused, non-ancestor refused, existing tag refused, dry run creates nothing, a valid call creates and pushes the tag.
- **Acceptance:** both suites pass; dropping the ancestor check makes the non-ancestor case fail.

### RS-10: `repo_root` and `repo_file` in `test-support` (study C1)

- **Host:** windows · **Agent:** packet-coder · **Size:** about 20k
- **Files:** create `crates/test-support/src/repo_path.rs`; edit `crates/test-support/src/lib.rs` (add `pub mod repo_path;` and `pub use repo_path::{repo_file, repo_root};` next to the other modules).
- **Contract:**

  ```rust
  /// The repository root: `CIMMERIA_REPO_ROOT` when set and non-empty, else the first
  /// ancestor of this crate's manifest folder that holds `rust-toolchain.toml`.
  pub fn repo_root() -> PathBuf
  /// `repo_root().join(rel)`; `rel` uses `/` separators.
  pub fn repo_file(rel: &str) -> PathBuf
  fn repo_root_from(env: Option<OsString>, manifest_dir: &Path) -> PathBuf  // pure; panics with a clear message when no marker is found
  ```

- **Tests** (in `repo_path.rs`): `env_override_wins`, `empty_env_is_ignored`, `walks_up_to_the_marker` (a temp folder tree under `std::env::temp_dir()` with a unique name), `repo_file_finds_rust_toolchain`.
- **Checks:** `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-test-support repo_path`, then `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-test-support --all-targets -- -D warnings`.
- **Acceptance:** 4 tests pass; making `repo_root_from` ignore `env` fails `env_override_wins`. No other crate changes (callers move in RS-38).

### RS-11: Dependency-direction guard

- **Host:** windows · **Agent:** packet-coder · **Size:** about 35k
- **Depends:** RS-05 (`inventory/deps.md` names the crates and edges); RS-09 (both add a step after `test.yml:161`).
- **Files:** create `tools/crate-graph/repos.toml`, `tools/crate-graph/direction.py`, `tools/crate-graph/direction-baseline.txt`, `tools/crate-graph/test_direction.py`; append a section to `tools/crate-graph/README.md`; add a step to `.github/workflows/test.yml`: `run: python3 -m unittest discover -s tools/crate-graph -p "test_*.py"` and `run: python3 tools/crate-graph/direction.py --check`.
- **Rules (study, Stage 0):** `repos.toml` maps path prefixes to `launcher`, `lab`, `tools` or `server` (RS-05 step 3) and lists `[launcher] may_depend_on = [...]`, seeded with the package names RS-05 marked `shared` (the study's allowlist: launcher-api, patch-wire, client-launch, upk, patchset). Violations: a `server` crate depending on a `launcher` crate; a `launcher` crate depending on a crate that is neither `launcher` nor allowlisted.
- **Ratchet:** `direction-baseline.txt` holds today's violations, one `from -> to` per line, sorted. `--check` exits 1 only on a violation not in the baseline. A baseline line that no longer occurs is a warning on stderr ("stale baseline: remove it from the baseline") and does not change the exit code, so a launcher cleanup cannot fail every campaign. `--write-baseline` rewrites the file.
- **Tests:** `test_server_to_launcher_flagged`, `test_allowlisted_edge_ok`, `test_baseline_suppresses`, `test_stale_baseline_line_warns`, `test_workspace_true_path_resolved`, each on a temp workspace of three tiny `Cargo.toml` files.
- **Acceptance:** suite passes; `python tools/crate-graph/direction.py --check` exits 0 on `<wt>`; deleting one baseline line makes it exit 1; a stale line alone leaves it at exit 0.

### RS-12: `measure.py`: the four measures, re-runnable

- **Host:** windows · **Agent:** packet-coder · **Size:** about 30k
- **Depends:** RS-01 (its tables are the output format).
- **Files:** create `tools/repo-slimming/measure.py`, `tools/repo-slimming/test_measure.py`; append to `tools/repo-slimming/README.md`.
- **Behaviour:** `python tools/repo-slimming/measure.py [--ref HEAD] [--clone <url>] [--probes <term>,...]` prints the same Markdown tables as `baseline.md` for files and bytes by top-level folder, `docs/analysis` folder count, pack size (only with `--clone`: bare clone into a `tempfile.TemporaryDirectory`, `count-objects -v`, deleted afterwards; else `not measured`), retrieval probes (default: the five RS-01 terms) and build time as `not measured (D-RS23)`. Pure helpers `parse_ls_tree(lines) -> list[tuple[str, int]]` and `by_top(items) -> dict[str, int]`.
- **Tests:** `test_parse_ls_tree_handles_submodule_dash`, `test_by_top_sums`, `test_probe_counts_on_temp_repo`, `test_no_clone_says_not_measured`.
- **Acceptance:** suite passes; `measure.py` on `<wt>` prints a files total equal to `(git ls-files).Count`.
