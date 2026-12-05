# Repo slimming tools

Scripts for the repo-slimming campaign ([packets](../../docs/analysis/repo-slimming/work-packets.md), [dossier](../../docs/analysis/repo-slimming/README.md)). They read the repository and write nothing unless a script says so.

| Script | What it does |
|---|---|
| `citations.py` | Finds the citations of a repo-relative path in tracked files (absolute, backslash, relative Markdown link and GitHub url forms, D-RS15). Reads `ownership.tsv` (D-RS16) and names the open campaign that owns a file. |
| `premove_grep.py` | The pre-move grep: one `file:line:form:owner:text` row per citation, then `citations=<n> files=<m> blocked=<k>`. |
| `rewrite_citations.py` | Rewrites the citations of a removed or moved path to a permalink at a tag, and reports the ones it leaves for hand editing (D-RS18). Dry run by default. |
| `archive_ledger.py` | Prepares the archive of one closed campaign ledger: the tag's SHA, the issue title and the issue body. Refuses a campaign that the ownership register still holds open. |
| `tag-archive.ps1` | Creates the annotated archive tag at a folder's last commit and pushes it to origin, after the checks in its section. |
| `test-tag-archive.ps1` | Tests `tag-archive.ps1` in throwaway repositories with a bare remote; it never pushes to a real origin. |
| `measure.py` | Prints the baseline tables of the repo-slimming inventory for a ref: files and bytes, folder counts, pack size, retrieval probes. |

## Pre-move grep

```text
python tools/repo-slimming/premove_grep.py <old> [--exclude <p>]... [--owned <tsv>] [--json]
```

`<old>` is repo-relative; a folder ends in `/`. The owner column is `-`, or `BLOCKED:<campaign>` when the citing file is owned by an open campaign in `--owned`. Exit codes: 0 with no citations, 1 with citations, 2 on a usage error or outside a git repository.

## Rewrite citations

```text
python tools/repo-slimming/rewrite_citations.py <old> --tag <tag> [--owned <tsv>] [--apply]
```

Each citation the pre-move grep finds in a file no open campaign owns becomes a permalink at `<tag>`: `https://github.com/SandboxServers/Cimmeria/<blob|tree>/<tag>/<target>` (D-RS18). Markdown and text files are rewritten anywhere; other files only where the path follows a comment marker, else the row reads `MANUAL`. A citation inside a `<!-- gen:NAME -->` block reads `GENERATED`, and one in a file an open campaign owns reads `BLOCKED`; both are left alone. The default is a dry run that prints a unified diff; `--apply` writes the files. Exit codes: 0 when every citation is rewritten (or would be), 1 when a `MANUAL`, `GENERATED` or `BLOCKED` row remains, 2 on a usage error, outside a git repository or for a missing tag.

## Archive a campaign ledger

```text
python tools/repo-slimming/archive_ledger.py <slug> --owned <tsv> --out <dir> [--ref origin/main]
pwsh -NoProfile -File tools/repo-slimming/tag-archive.ps1 -C <repo> -Name <tag> -Sha <40-hex> -Message <msg> [-DryRun]
```

`archive_ledger.py` refuses (exit 1) a slug that has a non-closed row in `<tsv>`. Otherwise it writes `<slug>.tag.txt` (the tag and the SHA of the folder's last commit), `<slug>.title.txt` and `<slug>.issue.md` under `<dir>`; the issue body never exceeds 65,536 characters. `tag-archive.ps1` creates the annotated tag `archive/ledger/<slug>` (or `archive/legacy-cpp`) and pushes `refs/tags/<name>` to origin, only when the SHA is a commit and an ancestor of `origin/main` and the tag exists neither locally nor on origin. It refuses (exit 2) otherwise, and a `..` or `.lock` name. `-DryRun` prints both commands and runs neither. Ops runs both; the tests use temporary repositories and never push to a real origin.

## Measure

```text
python tools/repo-slimming/measure.py [--ref HEAD] [--clone <url>] [--probes <term>,...]
```

Prints the tables of [`inventory/baseline.md`](../../docs/analysis/repo-slimming/inventory/baseline.md) for a ref: files and bytes by top-level folder, the `docs/analysis` folder count, the pack size, the retrieval probes and the clean build time. The default probes are the five RS-01 terms. The pack size is read only with `--clone <url>`: a bare clone into a temporary folder that is deleted afterwards; otherwise it reads `not measured`. Clean build time always reads `not measured (D-RS23)`. The script writes nothing. Exit codes: 0 on success, 2 on a usage error, outside a git repository or a failed git call.

## Campaign issue helpers (RS-17)

`ops` runs these from `.claude/agents/ops.md`; the campaign issue contract is in the `campaign-packet` skill, section "Issue mode", and the scripts are in [`tools/campaign-issues/`](../campaign-issues/README.md).

```text
python tools/campaign-issues/approval.py check --issue <n> --repo <owner/name>
python tools/campaign-issues/resume.py fetch --issue <n> --root <wt>
python tools/campaign-issues/link.py sub --parent <n> --child <m>
python tools/campaign-issues/link.py field --issue <n> --project <number> --field <name> --value <option>
```

`approval.py check` is read only. `resume.py fetch` writes only its git-ignored cache under the worktree. The `link.py` commands mutate GitHub; `--dry-run` prints their GraphQL and runs none. The tag-archive script above is the other operation ops may run for a campaign.

## Tests

```text
python -m unittest discover -s tools/repo-slimming -p "test_*.py"
```

The tests build temporary git repositories and need no network or database. The Python suite runs in the `contracts` job of `test.yml`. `test-tag-archive.ps1` runs in `build-lane-scripts.yml` on Windows, on temporary repositories only.
