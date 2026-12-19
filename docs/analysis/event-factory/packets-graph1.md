# event-factory: work graph core, EF-45..EF-50 (wave G1)

> **Type:** Reference · **Audience:** The orchestrator, packet-coders and packet-reviewers of this campaign · **Updated:** 2026-12-12
> **Companions:** [Ledger](README.md), [wave 1 and the contract](work-packets.md), [amendments](amendments.md), [work graph](work-graph.md), [wave G2](packets-graph2.md), [wave G3](packets-graph3.md)
>
> **Historical (2026-12-16):** the Python event factory was retired by [factory-replacement](../factory-replacement/README.md). Kept as a record; nothing is dispatched from here.

These packets are work-graph WG-01 to WG-06, renumbered ([README § Mapping](README.md#mapping-from-the-design-notes)). They implement [work-graph § 4 to § 6 and § 9](work-graph.md#4-the-graph-file-docsanalysiscampaigngraphtoml). Rulings R2, R3, R4, R8 and R10 and section A1 in [amendments.md](amendments.md) are part of every spec here. Nothing in this wave adds a workflow, so the loop-safety ordering holds: G1 writes to GitHub only from owner-run commands.

## Order and shipping

- **Ship:** one PR from the integration branch `ef-g1`, cut from `main` after wave 1L merged. G1 runs in parallel with waves 2G and 2. Its files do not overlap theirs.
- **Start:** EF-45 and EF-47 in parallel from `ef-g1`. With EF-45 merged into `ef-g1`: EF-46 and EF-49. With EF-45 and EF-47 merged: EF-48. With EF-46 and EF-47 merged: EF-50.
- **Merge order into `ef-g1`:** 45, 47, 46, 48, 49, 50.
- **Same-file check:** EF-46 is the only packet that edits shared files (`factory.py`, `labels.json`, `test_config.py`, `test_factory_cli.py`, `test_sync_labels.py`). Every other packet creates only new files.
- **Owner run after merge:** EF-U3 (WG-U0, the live API probe), which needs M11 (a scratch repo).

## Packet rules (every packet in this file)

1. `Host: windows`. Use the PowerShell tool only, never Bash. Start every PowerShell call with `Set-Location <worktree>;`. File tools take absolute paths inside the worktree.
2. No `cargo`. The check is `python -m unittest discover -s tools/factory -p "test_*.py" -v`, run in the foreground from the worktree root. It must print `OK`.
3. Python: stdlib only (`tomllib` is stdlib). Start each module with a one-line docstring, then `from __future__ import annotations`. Python 3.12 and 3.13. Import flat (`import gh_graph`).
4. Command signature: `fn(args, gh, settings, now=None) -> int`; the last printed line is `status=<ok|skip|error|refused> ...`. Only EF-46 edits `factory.py`. Nobody edits `gh.py`, `fakes.py`, `config.py` or `escalate.py`.
5. Line endings: `docs/**` CRLF; `tools/**` and `.github/**` LF. Files: soft cap 500 lines, hard cap 700.
6. Edit only the named files. No `git stash`, no push, no `git worktree prune`, no `git add -A` or `git add .`. Commit with explicit paths and `git commit -F <msgfile>`: the subject, 1 to 3 body lines, the attribution lines from your brief.
7. Tests are `unittest.TestCase` classes beside the code. No network, no real `gh`: use `fakes_graph.FakeGraph` (from EF-46) or a recording runner. Pass `now=` explicitly. Every named test must fail when the change is reverted.
8. Never write a secret, token, IP address, e-mail address or real GitHub login into any file. Use `alice`, `bob`, `factory[bot]`, and `owner/repo` or `owner/scratch` as repo names.
9. Escalate only through `escalate.escalate(...)`. No module but `escalate.py` contains the text `factory:needs-`. Never add `factory:go` anywhere.
10. Every write is read-before-write and keyed by a marker, so a second identical run makes **zero** write calls (work-graph § 11.2).
11. A fake method you need is missing: report it as a deviation in your return, do not edit `fakes_graph.py` (EF-46 owns it).
12. Near 90k context: commit only passing work (subject suffix `(part N)`), write `docs/analysis/event-factory/worknotes/<packet>.md` (CRLF), return `blocked` with reason `context`.

## Contract excerpt GC2 (`gh_graph.py`, EF-45)

```python
@dataclass(frozen=True)
class Node:  number: int; id: int; node_id: str; type: str; state: str; state_reason: str | None
             labels: tuple[str, ...]; body: str; parent: int | None; title: str
             # type: issue type name or ""; state: "OPEN" | "CLOSED"; state_reason: "COMPLETED" | "NOT_PLANNED" | "REOPENED" | None
@dataclass(frozen=True)
class Item(Node): blocked_by: tuple[tuple[int, str, str | None], ...]    # (number, state, state_reason)
                  sub_total: int; sub_completed: int
                  ancestors: tuple[Item, ...]                             # nearest first; up to three levels

class GraphGitHub(GitHub, Protocol):                                     # extends C3
    def node(self, number: int) -> Node: ...
    def create_issue(self, title: str, body: str, labels: list[str], type_name: str | None = None) -> int: ...   # R8
    def edit_body(self, number: int, body: str) -> None: ...
    def sub_issues(self, number: int) -> list[Node]: ...                 # in sub-issue order
    def add_sub_issue(self, parent: int, child: int) -> None: ...        # "already" (422) is success
    def add_blocked_by(self, number: int, blocker: int) -> None: ...     # "already" (422) is success
    def remove_blocked_by(self, number: int, blocker: int) -> None: ...  # 404 is success
    def blocked_by(self, number: int) -> list[tuple[int, str, str | None]]: ...   # (number, "OPEN"|"CLOSED", state_reason)
    def items(self, labels: list[str]) -> list[Item]: ...                # § 9.3 query, all pages; open issues carrying any of labels
    def list_issues_by_creator(self, login: str, since: str) -> list[Node]: ...   # open and closed, PRs excluded
    def find_comment(self, number: int, prefix: str) -> Comment | None: ...       # first comment whose body starts with prefix
    def edit_comment(self, comment_id: int, body: str) -> None: ...
    def pr_files(self, pr: int) -> list[str]: ...
    def ref_sha(self, branch: str) -> str | None: ...                    # None when the branch does not exist
    def create_ref(self, branch: str, sha: str) -> None: ...             # "Reference already exists" (422) is success
    def open_pr(self, head: str, base: str, title: str, body: str, draft: bool) -> int: ...
    def close_pr(self, pr: int) -> None: ...                             # close unmerged; the branch stays
    def merge_pr(self, pr: int, method: str) -> None: ...                # callers guarantee a factory/* base
```

The architect widened § 9.3 to **three** parent levels in one query (campaign, wave, packet and a split child), so no second fetch is needed. `close_issue(n, reason)` is the C3 method; the graph code passes `"completed"` or `"not_planned"`.

## EF-45. Graph client (WG-01)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-45-gh-graph` / `ef-45`, from `ef-g1`.
- **New files:** `tools/factory/gh_graph.py`, `tools/factory/test_gh_graph.py`.
- **Spec:** GC2; [work-graph § 9.1 to § 9.3](work-graph.md#91-sub-issues-dependencies-types-and-projects-verified-2026-12-12--2-g1-g5), § 11.2 (errors); C3 in work-packets.md (read `gh.py` first and reuse its runner, repo prefix and JSON helpers).

1. `Node.from_graphql(d)`: `number`, `databaseId`, `id`, `issueType.name` (or `""`), `state`, `stateReason`, label names, `body`, `parent.number` or `None`, `title`. `Item.from_graphql(d)`: the same plus `blockedBy.nodes` as tuples, `subIssuesSummary.total` and `.completed`, and `ancestors` built from the nested `parent` chain (each ancestor an `Item` with its own labels and blockers; missing fields default to empty). `Node.from_rest(d)`: `number`, `id`, `node_id`, `type.name` or `""`, `state.upper()`, `state_reason.upper()` or `None`, label names, `body or ""`, `parent=None`, `title`.
2. `class GhGraphCli(gh.GhCli)` with `sleep = time.sleep` and `clock = time.monotonic` as attributes tests replace. argv after `gh` (`R` = `repos/<repo>`, `O`/`N` = the owner and name split from `repo`):

   | Method | argv | stdin |
   |---|---|---|
   | `node(n)` | `api graphql -f query=<Q_NODE> -F owner=O -f name=N -F number=<n>` | none |
   | `create_issue` | `api -X POST R/issues --input -`; return `number` | `{"title","body","labels"}` plus `"type"` when set |
   | `edit_body` | `api -X PATCH R/issues/<n> --input -` | `{"body"}` |
   | `sub_issues(n)` | `api --paginate --slurp R/issues/<n>/sub_issues?per_page=100` | none |
   | `add_sub_issue(p, c)` | read `node(c).id`, then `api -X POST R/issues/<p>/sub_issues --input -` | `{"sub_issue_id": <id>}` |
   | `add_blocked_by(n, b)` | read `node(b).id`, then `api -X POST R/issues/<n>/dependencies/blocked_by --input -` | `{"issue_id": <id>}` |
   | `remove_blocked_by(n, b)` | read `node(b).id`, then `api -X DELETE R/issues/<n>/dependencies/blocked_by/<id>` | none |
   | `blocked_by(n)` | `api --paginate --slurp R/issues/<n>/dependencies/blocked_by?per_page=100` → `(number, state.upper(), state_reason.upper() or None)` | none |
   | `items(labels)` | `api graphql -f query=<Q_ITEMS> -F owner=O -f name=N -f labels=<json list>` plus `-f after=<cursor>` from page 2; loop while `hasNextPage` | none |
   | `list_issues_by_creator` | `api --paginate --slurp R/issues?creator=<login>&since=<iso>&state=all&per_page=100`; drop entries with `pull_request` | none |
   | `find_comment(n, p)` | `self.list_comments(n)`, first body starting with `p` | none |
   | `edit_comment(id, body)` | `api -X PATCH R/issues/comments/<id> --input -` | `{"body"}` |
   | `pr_files(pr)` | `api --paginate --slurp R/pulls/<pr>/files?per_page=100` → `filename` | none |
   | `ref_sha(b)` | `api R/git/ref/heads/<b>` → `object.sha`; `GhError` 404 → `None` | none |
   | `create_ref(b, sha)` | `api -X POST R/git/refs --input -` | `{"ref": "refs/heads/<b>", "sha"}` |
   | `open_pr` | `api -X POST R/pulls --input -` → `number` | `{"head","base","title","body","draft"}` |
   | `close_pr(pr)` | `api -X PATCH R/pulls/<pr> --input -` | `{"state": "closed"}` |
   | `merge_pr(pr, m)` | `api -X PUT R/pulls/<pr>/merge --input -` | `{"merge_method": m}` |

   `Q_ITEMS` is the § 9.3 query with a third nested `parent { number labels(first: 30) { nodes { name } } blockedBy(first: 25) { nodes { number state stateReason } } subIssuesSummary { total completed } }`, and every level also asks for `title`, `issueType { name }`, `state`, `subIssuesSummary` and `stateReason`. `Q_NODE` asks for `number title databaseId id issueType { name } state stateReason labels(first: 30) { nodes { name } } body parent { number }`. Both are module constants.
3. **Errors (§ 11.2).** One private `_call(argv, stdin)` wraps the runner for every method: on `GhError` with status 500, 502, 503, 504 or 429, or 403 whose message contains `rate limit`, sleep `2 ** attempt` seconds and retry, at most 3 retries, then re-raise. `create_issue` waits until at least 1.0 s has passed since the previous `create_issue` (`clock`, `sleep`). The "already" rule: a 422 whose message contains `already` (case-insensitive) counts as success for `add_sub_issue`, `add_blocked_by` and `create_ref`.

Tests (recording runner returning canned JSON; `sleep` records its argument): the exact argv and stdin of every method in the table (18 methods); `items` follows two pages and builds ancestors three deep with nearest first; `Item.blocked_by` holds `(7, "CLOSED", "NOT_PLANNED")`; a 502 then success retries once and sleeps 2; four 502s raise; a 404 from `ref_sha` gives `None`, a 500 raises; `add_sub_issue` swallows a 422 `already a sub-issue` and re-raises a 422 `validation failed`; two `create_issue` calls 0.2 s apart sleep about 0.8; `list_issues_by_creator` drops pull requests.

- **Commit subject:** `feat(factory): work-graph GitHub client (EF-45)`

## EF-46. FakeGraph, graph commands, labels and fan-out helpers (WG-02)

- **Type:** script + config. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-46-fake-graph` / `ef-46`, from `ef-g1` with EF-45 merged.
- **New files:** `tools/factory/fakes_graph.py`, `tools/factory/test_fakes_graph.py`, `tools/factory/fanout.py`, `tools/factory/test_fanout.py`. **Edited:** `tools/factory/factory.py`, `.github/factory/labels.json`, `tools/factory/test_config.py`, `tools/factory/test_factory_cli.py`, `tools/factory/test_sync_labels.py`.
- **Spec:** GC2; [work-graph § 11.3](work-graph.md#113-test-strategy-offline-no-network-no-real-gh) (FakeGraph); amendments A1 points 2 and 3, R4.

1. `fakes_graph.FakeGraph(fakes.FakeGitHub)` implements every GC2 method in memory:
   - `nodes: dict[int, dict]` holding `type`, `state` (`"OPEN"`/`"CLOSED"`), `state_reason`, `parent`, `children` (ordered list), `blocked_by` (ordered list). It shares numbers and labels with the base fake's `issues`. Ids: `id = 100000 + n`, `node_id = f"I_{n}"`.
   - Helper `add_node(number, type="Packet", title="t", body="", labels=(), parent=None, state="OPEN", state_reason=None) -> int` adds both the base issue and the node, and links the parent.
   - `create_issue` takes the next number (from `next_number = 500`), appends `("create_issue", title)` to `calls`; `add_sub_issue` → `("add_sub_issue", p, c)`, a child that already has another parent raises `GhError("parent", status=422)`, the same parent is a no-op without a call record; `add_blocked_by` → `("add_blocked_by", n, b)`, a duplicate is a no-op without a record, a blocker that would close a cycle raises `GhError("cycle", status=422)`; `remove_blocked_by` → `("remove_blocked_by", n, b)` only when present; `edit_body` → `("edit_body", n)`; `edit_comment` → `("edit_comment", id)`; `create_ref` → `("create_ref", b, sha)`; `open_pr` → `("open_pr", head, base)` (numbers from 800; `open_prs: dict[int, dict]` holds head, base, title, body, state); `close_pr` → `("close_pr", pr)`; `merge_pr` → `("merge_pr", pr, m)`, which marks the PR merged; `blocked_by(n)` reads the node's blockers with their current state.
   - `close_issue(n, reason)` overrides the base: sets `state`/`state_reason` and records `("close_issue", n, reason)`.
   - `items(labels)` returns `Item`s for open nodes carrying any label in `labels`, ascending, each with `sub_total`/`sub_completed` from its children and `ancestors` up to three levels.
   - `refs: dict[str, str]` (`ref_sha` reads it; `"main"` is `"a" * 40`); `pr_file_map: dict[int, list[str]]`; `fail_after: int | None`: the N-th write (counting from 1, any write method) raises `GhError("boom", status=500)` before changing anything.
2. `fanout.py` (about 50 lines):

   ```python
   SCHEDULE_FILE = "factory-dispatcher.yml"; REGEN_FILE = "regen-docs.yml"; REGEN_NAME = "regen-docs"
   def dispatch_schedule(gh, settings, generation: int, advanced: bool, wrote: bool) -> bool
       # wrote False -> no call, False. Else dispatch SCHEDULE_FILE {"command": "schedule", "generation": str(generation.next_generation(g, advanced))}; True
   def request_regen(gh, settings, generation: int, now) -> bool
       # skip (False) when gh.list_runs_since(<yesterday>) has a REGEN_NAME run that is queued, in_progress, waiting
       # or pending, or created less than 30 minutes before now; else dispatch REGEN_FILE {"generation": str(g)}; True
   ```

   Neither function is ever called from inside the Dispatcher job except `request_regen` (A1 point 2). A `GhError` from the dispatch propagates.
3. `factory.py`: add eight commands to `COMMANDS` and the parser, and the client for the seven that need one in `CLIENTS` (`("gh_graph", "GhGraphCli")`):

   | Command | Module, function | Arguments | Client |
   |---|---|---|---|
   | `graph-check` | `graph_spec.run_check` | `[--campaign-dir DIR]` | none |
   | `materialize` | `materialize.run` | `--campaign-dir DIR [--apply] [--generation N]` | graph |
   | `schedule` | `schedule.run` | `[--generation N]` | graph |
   | `ledger-snapshot` | `ledger.run_snapshot` | `--out DIR [--campaign N]` | graph |
   | `split-apply` | `split_apply.run` | `--issue N --in DIR [--generation N]` | graph |
   | `graph-probe` | `graph_probe.run` | `--repo OWNER/NAME --out FILE [--confirm-scratch]` | none (builds its own) |
   | `upkeep-rebase` | `upkeep_rebase.run` | `[--pr N] [--generation N]` | graph |
   | `ci-triage` | `ci_triage.run` | `--pr N --run-id N [--generation N]` | graph |

   `N` is `type=int`, `--generation` defaults to 0, flags are `store_true`. `COMMANDS` now holds 23 commands. Also map `route`, `admit`, `sweep` and `close` to `("gh_graph", "GhGraphCli")` in `CLIENTS` (a superset of `GhCli`; EF-54 and EF-56 need graph methods inside the Dispatcher). Keep the existing fallback for commands not in `CLIENTS`.
4. `labels.json`: append these ten after `factory:breaker`, in this order:

   | Name | Colour | Description |
   |---|---|---|
   | `factory:draft` | `cccccc` | Spec not final, or waiting on a decision; never runs. |
   | `factory:ready` | `0e8a16` | Spec final; runs once unblocked and released. |
   | `factory:eligible` | `c2e0c6` | Ready, unblocked and a leaf, waiting for an admitter's factory:go. |
   | `factory:in-review` | `5319e7` | Its PR is open; the review loop owns it. |
   | `factory:split` | `fbca04` | Split into sub-issues; tracks its children. |
   | `factory:hold` | `d93f0b` | Excludes this item and its subtree from an inherited release. |
   | `factory:superseded` | `eeeeee` | Dropped by a later graph; closed as not planned. |
   | `factory:resplit` | `f9d0c4` | An admitter asks the factory to split this packet. |
   | `factory:cont-1` | `bfd4f2` | One continuation after a context stop. |
   | `factory:cont-2` | `bfd4f2` | Two continuations after context stops. |

5. Test edits: `test_config.py` expects the ten new names and **46** labels; `test_sync_labels.py` expects 46 `create` lines and 46 `create_label` calls; `test_factory_cli.py` parses all 23 commands (one assertion each) and checks that `materialize` with `gh_graph` missing returns 2 with the not-implemented line.

Tests (`test_fakes_graph.py`, `test_fanout.py`): `add_node` with a parent appears in `sub_issues` in order; `items(["factory:ready"])` returns ancestors nearest first and rollups that change when a child closes; duplicate `add_sub_issue`/`add_blocked_by` record nothing; a cycle raises 422; a second parent raises 422; `fail_after=2` raises on the second write and leaves state unchanged; `close_issue(n, "not_planned")` sets `NOT_PLANNED`; `dispatch_schedule` with `wrote=False` makes no call, with `advanced=True` sends generation `"1"`, with `advanced=False` and `g=3` sends `"4"`; `request_regen` skips with a queued run, skips with one created 10 minutes ago, dispatches with one created 40 minutes ago.

- **Commit subject:** `feat(factory): FakeGraph, graph commands, labels and fan-out (EF-46)`

## EF-47. Graph file parser and `graph-check` (WG-03)

- **Type:** script + fixture. **Agent:** packet-coder. **Host:** windows. **Size:** about 35k.
- **Branch / worktree:** `ef/EF-47-graph-spec` / `ef-47`, from `ef-g1`.
- **New files:** `tools/factory/graph_spec.py`, `tools/factory/test_graph_spec.py`, `tools/factory/fixtures/graph/demo/graph.toml`, `tools/factory/fixtures/graph/demo/work-packets.md`.
- **Spec:** [work-graph § 4, § 5.1](work-graph.md#4-the-graph-file-docsanalysiscampaigngraphtoml); R3.

```python
SCHEMA = "cimmeria-factory-graph/1"
@dataclass(frozen=True)
class Wave:   id: str; title: str; ships: str; blocked_by: tuple[str, ...]
@dataclass(frozen=True)
class Packet: id: str; wave: str; title: str; kind: str; agent: str; host: str; size: str; status: str
              section: str; files: tuple[str, ...]; blocked_by: tuple[str, ...]; order: int
@dataclass(frozen=True)
class Graph:  campaign: str; campaign_issue: int; packets_file: str; max_concurrent: int
              waves: tuple[Wave, ...]; packets: tuple[Packet, ...]; dir: Path
def load(campaign_dir: Path) -> Graph                     # tomllib; ValueError on a missing key or a bad type
def validate(g: Graph) -> list[str]                       # one message per problem, [] when clean
def topo_order(g: Graph) -> list[str]                     # waves and packets; ValueError naming a cycle
def slug(heading: str) -> str                             # GitHub anchor
def extract_section(md: str, anchor: str) -> str | None   # heading line through the line before the next heading of the same or higher level
def parse_marker(body: str) -> dict | None                # first line "<!-- factory:item {json} -->"
def render_marker(d: dict) -> str                         # json.dumps(d, sort_keys=True, separators=(",", ":"))
def discover(root: Path) -> list[Path]                    # sorted docs/analysis/*/graph.toml parent dirs
def plan_lines(g: Graph) -> list[str]                     # "create wave W1", "create packet EF-03 in W1", "edge EF-04 <- EF-03", ...
def run_check(args, gh, settings, now=None) -> int
```

1. `validate`, one message per rule: `schema` wrong; a duplicate id; a packet id not matching `^[A-Z][A-Z0-9]*-[A-Z0-9]+[a-z]?$`; a wave id not matching `^W[0-9]+[a-z]?$`; `ships` not `integration` or `per-packet`; `kind` not `code`, `docs`, `uat` or `decision`; `status` not `ready` or `draft`; a `blocked_by` that is neither a packet id, a wave id nor `#<digits>`; a packet's `wave` unknown; a cycle (from `topo_order`); `section` missing in `packets_file` (read from `g.dir`); `files` empty for `kind = "code"`; more than 100 packets in a wave; `max_concurrent` below 1.
2. `topo_order`: Kahn's algorithm over packet→packet, packet→wave, wave→wave edges plus "every packet of wave W precedes anything blocked by W". Ties break by wave order in the file, then `order`, then id. `#<n>` edges are external and ignored.
3. `slug`: lowercase; drop every character that is not a letter, digit, space, hyphen or underscore; spaces become hyphens. `"EF-03. Fake GitHub and escalation"` → `"ef-03-fake-github-and-escalation"`.
4. `run_check`: the dirs are `[args.campaign_dir]` or `discover(config.REPO_ROOT)`. For each, `load` and `validate`; print `graph-check <dir>: <message>` per problem; append a Markdown section with `plan_lines` to the file named by `GITHUB_STEP_SUMMARY` when set. Print `status=ok graphs=<n>` (0) or `status=error problems=<n>` (1). It never touches `gh`.
5. Fixture `demo/graph.toml`: campaign `demo`, `campaign_issue = 1`, `max_concurrent = 2`; waves `W1` (integration) and `W2` (per-packet, blocked by `W1`); packets `DM-01` (W1, files `["tools/a.py"]`), `DM-02` (W1, blocked by `DM-01`, files `["tools/b.py"]`), `DM-03` (W1, files `["tools/a.py"]`), `DM-04` (W2, files `["docs/x.md"]`, kind `docs`), `D-DM1` (W2, kind `decision`, status `draft`, no files). `demo/work-packets.md` (LF) holds one `### ` heading per packet with two lines of text.

Tests: the fixture loads and validates clean; one test per `validate` rule (each edits a copy in a temp dir); `topo_order` puts `DM-01` before `DM-02` and every W1 packet before `DM-04`; a two-packet cycle names both ids; `slug` on three headings; `extract_section` stops at the next `###` and at a `##`, and returns `None` for a missing anchor; `parse_marker(render_marker(d)) == d`, and a body whose first line is not a marker gives `None`; `run_check` on the fixture returns 0 and writes the summary file; on a broken copy returns 1.

- **Commit subject:** `feat(factory): graph.toml parser and graph-check (EF-47)`

## EF-48. Eligibility, release and conflict selection (WG-04)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-48-eligibility` / `ef-48`, from `ef-g1` with EF-45 and EF-47 merged.
- **New files:** `tools/factory/eligibility.py`, `tools/factory/test_eligibility.py`.
- **Spec:** [work-graph § 5.3, § 6.1 to § 6.3](work-graph.md#61-eligibility-a-pure-function-over-a-snapshot); owner rulings Q1 (cascade) and Q3; R3. Pure functions only: no `gh` argument anywhere.

```python
STOP_LABELS = {"factory:draft", "factory:active", "factory:in-review", "factory:split",
               "factory:needs-human", "factory:needs-owner", "factory:needs-uat"}   # build from escalate.KINDS, do not type "needs-"
def open_blockers(item) -> list[int]                              # blocked_by entries in state OPEN
def eligible(item) -> tuple[bool, str]                            # (True, "") or (False, reason)
def go_bearer(item) -> Node | None                                # item or nearest ancestor with factory:go
def held(item, bearer) -> bool                                    # factory:hold on item or an ancestor up to and including bearer
def released(item, events: dict[int, list[LabelEvent]], admitters: frozenset[str]) -> tuple[bool, str]
def overlaps(a: tuple[str, ...], b: tuple[str, ...]) -> bool
def select(candidates: list, running: list, free: int, files_of) -> list
def order_key(item, campaign: int, wave_rank: int, order: int) -> tuple
```

1. `eligible`: open; type `Packet`; has `factory:ready`; no `STOP_LABELS`; `sub_total == 0`; `open_blockers(item)` empty **and** every ancestor's open blockers empty; marker `kind` (via `graph_spec.parse_marker(item.body)`) is `code` or `docs` (no marker → not eligible, reason `marker`). Reasons: `closed`, `type`, `not-ready`, `stopped`, `not-leaf`, `blocked`, `blocked-inherited`, `kind`, `marker`.
2. `released`: `bearer = go_bearer(item)`; none → `(False, "no-go")`; `held` → `(False, "hold")`; the last `labeled` event for `factory:go` in `events[bearer.number]`: missing, `actor_type == "Bot"`, or actor not in `admitters` → `(False, "actor")`; a blocker of `item` closed as `NOT_PLANNED` → released only when the bearer is the item itself, else `(False, "not-planned")` (the conservative form of § 5.4's rule).
3. `overlaps`: equal paths; a path ending `/` that prefixes the other; `fnmatch` either way; `Cargo.lock` and `Cargo.toml` always overlap each other; an empty tuple overlaps everything.
4. `select`: walk `candidates` in the given order; pick one when fewer than `free` are picked and `files_of(c)` overlaps neither any `files_of(r)` for `r` in `running` nor any picked item. Returns the picked list.
5. `order_key`: `(campaign, wave_rank, order, item.number)`.

Tests: one test per `eligible` reason, built from `Item` values directly; the inherited-blocker case (open blocker on the wave); `released` true through a wave's `go` by `alice`; false with `hold` on the packet; false with `hold` on a node between the item and the bearer; true with `hold` only on a node above the bearer; false for a bot's `go`; false for `mallory`; the not-planned rule both ways; `overlaps` table (equal, prefix dir, glob, Cargo pair, empty, disjoint). Property test (`random.Random(seed)` for seeds 1..20): random DAGs of 5 to 40 packets in 1 to 4 waves with random touch sets; simulate passes (`select` with `free = 2 - len(running)`, then finish one running item per step) until all done or 500 steps. Assert: nothing is picked while `eligible` is false; at most 2 running; no two running overlap; every packet finishes (no deadlock).

Revert proof: the inherited-blocker test fails without the ancestor check; the property test fails if `select` ignores `running`.

- **Commit subject:** `feat(factory): eligibility, release and conflict selection (EF-48)`

## EF-49. Live API probe (WG-05)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 30k.
- **Branch / worktree:** `ef/EF-49-graph-probe` / `ef-49`, from `ef-g1` with EF-45 merged.
- **New files:** `tools/factory/graph_probe.py`, `tools/factory/test_graph_probe.py`.
- **Spec:** [work-graph § 9.1 last bullet, § 11.2 cycles](work-graph.md#91-sub-issues-dependencies-types-and-projects-verified-2026-12-12--2-g1-g5). The owner runs it in EF-U3; agents only test it against `FakeGraph`.

`run(args, gh, settings, now=None)`:

1. Refuse (`status=refused reason=scratch`, return 4) unless `args.confirm_scratch` is set **and** `args.repo` differs from `settings.repo` and from `os.environ.get("GITHUB_REPOSITORY", "")`. With no injected `gh`, build `gh_graph.GhGraphCli(args.repo)`.
2. Steps, each recorded as `{"step": name, "ok": bool, "observed": str}`; a `GhError` is recorded (`ok: false`, `observed: "<status> <message>"`) and the probe continues:
   1. `create` four issues titled `[probe] P`, `[probe] C1`, `[probe] C2`, `[probe] B` (no type).
   2. `sub_issue`: add C1 and C2 under P; `sub_issue_dup`: add C1 again (observe the error text); `second_parent`: add C1 under B.
   3. `blocked_by`: C1 blocked by B; `blocked_by_dup`: again; `cycle`: B blocked by C1 (expect a rejection).
   4. `summary_open`: add the label `probe` to all four (`add_labels`), then `items(["probe"])`; record C1's `blocked_by` states and P's rollup.
   5. `not_planned`: close B as `not_planned`; record C1's blocker entry.
   6. `rollup`: close C1 and C2 as completed; record P's `sub_completed/sub_total`.
   7. `cleanup`: close P as `not_planned`; remove the `probe` label from all four.
3. Write `{"repo": args.repo, "at": <iso>, "steps": [...]}` to `args.out` (UTF-8, two-space indent). Print `status=ok steps=<n> failed=<k>`; return 0 even when steps failed (the findings are the product).

Tests (`FakeGraph`): the refusal for each of the three conditions; a full run on the fake records every step in order with `cycle` `ok: false` and `rollup` `"2/2"`; `fail_after=3` records one failed step and still writes the file; the output names no login.

- **Commit subject:** `feat(factory): owner-run live probe of sub-issue and dependency semantics (EF-49)`

## EF-50. Materialize (WG-06)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-50-materialize` / `ef-50`, from `ef-g1` with EF-46 and EF-47 merged.
- **New files:** `tools/factory/materialize.py`, `tools/factory/test_materialize.py`.
- **Spec:** [work-graph § 5.1, § 5.4 first and "removed" rows, § 11.2](work-graph.md#51-what-each-level-looks-like-on-github); A1 point 3 (G6 with generation); D-WG4 (cross-wave edges sit on waves).

```python
INDEX_PREFIX = "<!-- factory:index "
@dataclass(frozen=True)
class Op: kind: str; id: str; detail: str      # create | link | edge | unedge | body | relabel | supersede | escalate
def plan(g, index: dict, nodes: dict[int, Node], sha: str) -> list[Op]
def apply(gh, settings, g, ops, index, sha, now) -> tuple[int, bool]     # (writes, advanced)
def run(args, gh, settings, now=None) -> int
```

1. **Read.** `g = graph_spec.load(args.campaign_dir)`; `validate` errors → print each, `status=error reason=graph`, return 2. `sha` = `git rev-parse HEAD` via `subprocess.run` (tests patch `materialize._head_sha`). `camp = gh.node(g.campaign_issue)`; type not `Campaign` → `status=error reason=campaign`, return 2. The index is the JSON in the campaign comment starting `INDEX_PREFIX`: `{"campaign": id, "items": {id: number}, "edges": [[number, blocker], ...]}` (empty when absent). Adopt orphans: `gh.list_issues_by_creator(settings.bot_login, since=<now - 30 days>)` entries whose marker has this `campaign` and an id missing from the index.
2. **plan.** Waves in file order, then packets in `topo_order`:
   - missing → `create` (title `[<campaign>] <wave id>: <title>` for a wave, `[<id>] <title>` for others; type `Wave`, `Packet` for `code`/`docs`, `Task` for `uat`/`decision`; body = `render_marker({"campaign", "id", "origin": "graph", "sha", "files", "order", "depth": 0, "kind"})` + a blank line + `Spec: https://github.com/<repo>/blob/<sha>/<dir>/<packets_file>#<section>` + `<!-- factory:spec -->` + the section text + `<!-- /factory:spec -->`; labels `factory:ready` or `factory:draft` for `code`/`docs`, none for `uat`/`decision`), then `link` (wave under the campaign, item under its wave);
   - present with a different marker `sha` or `files` → `body`; status changed and the item carries neither `factory:active`, `factory:in-review` nor `factory:split` → `relabel`.
   - Edges: a packet blocker in the same wave or a decision → packet edge; a blocker in another wave → an edge from the packet's wave to the blocker's wave; wave `blocked_by` → wave edges; `#<n>` → literal. Missing → `edge`. Index edges no longer wanted → `unedge` (only index edges; manual edges are never removed).
   - Index ids missing from the graph: open and not started → `supersede`; started → `escalate`.
3. **apply**, one op at a time, in order, each read-before-write: `create` → `create_issue`, then `add_sub_issue` at once, then rewrite the index comment (`comment` the first time, `edit_comment` after; the body is `INDEX_PREFIX + json + " -->"`). `edge` → re-check acyclicity on the current edges plus this one (`graph_spec` helper or a local DFS) then `add_blocked_by`, then the index. `supersede` → add `factory:superseded`, `close_issue(n, "not_planned")`. `escalate` → `escalate.escalate(gh, n, "owner", why="This item was dropped from the graph after it started.", check="The graph change on main and the item's PR.")`. `advanced` = any `create`, `link` or `supersede` happened.
4. **run**: without `--apply`, print one `plan <kind> <id> <detail>` line per op and `status=ok plan=<n>`; write nothing. With `--apply`: `apply`, then `fanout.dispatch_schedule(gh, settings, generation=args.generation, advanced=advanced, wrote=writes > 0)` and, when `writes > 0`, `fanout.request_regen(gh, settings, args.generation, now)`. Print `status=ok writes=<n>`. A `GhError` → `escalate(gh, g.campaign_issue, "human", why=f"Materialize stopped at {op.kind} {op.id}: {e}"[:300], check="Rerun materialize; it resumes from the index.")`, `status=error reason=api`, return 2.

Tests (`FakeGraph`, the EF-47 fixture copied to a temp dir, a Campaign node #1): plan-only writes nothing; apply creates 2 waves and 5 items with the right types, labels, markers and parents; `DM-04`'s cross-wave need becomes the W2←W1 edge, not a packet edge; a second apply makes **zero** writes and no dispatch; for every `k` in `1..<writes of a clean run>`: apply with `fail_after=k`, then apply again without it → the same final nodes and edges as a clean run, no duplicate titles; dropping `DM-03` from the graph supersedes it, and dropping `DM-01` after it carries `factory:active` escalates; flipping `D-DM1` to `ready` changes no labels (decisions carry none) while flipping `DM-02` to `draft` relabels it; an index edge removed from the graph is unlinked, a manual edge is kept; the G6 dispatch carries `generation "1"` after creates.

Revert proof: the crash loop fails without the journal-after-create order; the zero-write test fails without read-before-write.

- **Commit subject:** `feat(factory): materialize a campaign graph as linked issues (EF-50)`

## EF-U3. Live graph probe (WG-U0, owner)

- **Who:** the owner. **Needs:** wave G1 on `main`, M11 (a scratch repo in the org with issue types `Campaign`, `Wave`, `Packet`, `Task`).
- **Run:** `python tools/factory/factory.py graph-probe --repo <org>/<scratch> --out docs/analysis/event-factory/uat/graph-probe.json --confirm-scratch` with a personal `gh` login that can write issues there.
- **Pass:** the file shows `sub_issue_dup` and `blocked_by_dup` as "already" errors (or silent success), `cycle` rejected, `not_planned` leaving C1's blocker `CLOSED`/`NOT_PLANNED`, `rollup` `2/2`. Any other result: file it on the campaign issue; the architect re-specs EF-45 or EF-48 before wave G2a starts.
