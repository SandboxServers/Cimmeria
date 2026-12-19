# event-factory: scheduler, ledger and graph workflows, EF-51..EF-59 (waves G2a and G2b)

> **Type:** Reference · **Audience:** The orchestrator, packet-coders and packet-reviewers of this campaign · **Updated:** 2026-12-12
> **Companions:** [Ledger](README.md), [wave 1 and the contract](work-packets.md), [amendments](amendments.md), [wave G1 and contract GC2](packets-graph1.md), [work graph](work-graph.md), [wave G3](packets-graph3.md)
>
> **Historical (2026-12-16):** the Python event factory was retired by [factory-replacement](../factory-replacement/README.md). Kept as a record; nothing is dispatched from here.

These packets are work-graph WG-07 to WG-12, renumbered and re-sliced ([README § Mapping](README.md#mapping-from-the-design-notes)). Rulings R1, R3, R10, R13, R16 and section A1 of [amendments.md](amendments.md) are part of every spec here. GC2 (the graph client) is in [packets-graph1.md](packets-graph1.md#contract-excerpt-gc2-gh_graphpy-ef-45).

## Order and shipping

| Wave | Packets | Ship | Opens when | Start | Merge order |
|---|---|---|---|---|---|
| G2a | EF-51, 52, 53, 54, 55 | one PR from `ef-g2a` | waves 2 and G1 are on `main` | 51, 52, 53, 54 in parallel; 55 after 51, 53 and 54 | 51, 52, 53, 54, 55 |
| G2b | EF-56, 57, 58, 59 | one PR from `ef-g2b` | G2a and waves 3, 4 and 5 are on `main` | 56, 57, 58 in parallel; 59 after 58 | 56, 57, 58, 59 |

- **Why G2b waits for waves 3 to 5:** EF-56 edits `dispatcher_admit.py`, which waves 4 (EF-27 quota, EF-29 claims) and 5 (EF-32 research) also edit. Cutting G2b after them keeps one writer per file at a time.
- **Same-file check:** in G2a every packet creates new files only. In G2b, EF-56 owns `dispatcher_admit.py`, EF-57 owns `regen.py` and `regen-docs.yml`, EF-58 owns `dispatcher_route.py` and `factory-dispatcher.yml`, EF-59 owns `factory-checks.yml`, `factory-materialize.yml` and `loop-graph.json`. No overlap.
- **Loop safety:** G2a adds no workflow. G2b adds one writer workflow (`factory-materialize.yml`) and widens the Dispatcher; both land after the lint, breaker and watchdog (wave 2G), and EF-59 adds their manifest entries in the same PR.
- **Owner run after G2b:** EF-U4 (WG-U1), which needs M12.

## Packet rules (every packet in this file)

1. `Host: windows`. Use the PowerShell tool only, never Bash. Start every PowerShell call with `Set-Location <worktree>;`. File tools take absolute paths inside the worktree.
2. No `cargo`. The check is `python -m unittest discover -s tools/factory -p "test_*.py" -v`, run in the foreground from the worktree root; it must print `OK`. EF-57 also runs `python -m unittest discover -s tools/docs-gen -p "test_*.py" -v`.
3. Python: stdlib only (PyYAML in `test_workflows*.py` only). A one-line docstring, then `from __future__ import annotations`. Python 3.12 and 3.13. Flat imports.
4. Command signature `fn(args, gh, settings, now=None) -> int`; the last printed line is `status=...`. Nobody edits `factory.py`, `gh.py`, `fakes.py`, `fakes_graph.py`, `config.py` or `escalate.py` (EF-46 registered every command).
5. Line endings: `docs/**` CRLF; `tools/**` and `.github/**` LF. Files: soft cap 500 lines, hard cap 700.
6. Edit only the named files. No `git stash`, no push, no `git worktree prune`, no `git add -A` or `git add .`. Commit with explicit paths and `git commit -F <msgfile>`: the subject, 1 to 3 body lines, the attribution lines from your brief.
7. Tests are `unittest.TestCase` classes beside the code, using `fakes_graph.FakeGraph`; no network, no real `gh`; pass `now=` explicitly. Every named test must fail when the change is reverted.
8. Never write a secret, token, IP address, e-mail address or real GitHub login into any file (`alice`, `mallory`, `factory[bot]`, `owner/repo`).
9. Escalate only through `escalate.escalate(...)`; no module but `escalate.py` contains the text `factory:needs-`. Never add `factory:go`.
10. Read before write, keyed by markers: a second identical run makes **zero** write calls. Inside the Dispatcher nothing dispatches `factory-dispatcher.yml` (A1 point 1).
11. Workflow YAML: the C10 pins (checkout `3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1`, app token `64ab729a6294000f5aa4a4bc0b73d1f32bc45510 # v3.3.0`), `permissions: {}` at the top, `persist-credentials: false`, `timeout-minutes` on every job, **no `${{ }}` inside a `run:` block** (pass values through `env:`). After any workflow edit, `python tools/factory/factory.py loop-lint` must end `status=ok findings=0`.
12. Near 90k context: commit only passing work (subject suffix `(part N)`), write `docs/analysis/event-factory/worknotes/<packet>.md` (CRLF), return `blocked` with reason `context`.

## EF-51. Graph snapshot and pass planner (WG-07, part 1)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-51-snapshot` / `ef-51`, from `ef-g2a`.
- **New files:** `tools/factory/graph_snapshot.py`, `tools/factory/test_graph_snapshot.py`.
- **Spec:** [work-graph § 5.3, § 6.1 to § 6.3, § 6.5 "Every pass", § 9.3](work-graph.md#6-eligibility-release-and-the-scheduler); `eligibility.py` (EF-48), `graph_spec.py` (EF-47), `materialize.INDEX_PREFIX` (EF-50).

```python
ITEM_LABELS = ["factory:ready", "factory:active", "factory:in-review", "factory:split"]
@dataclass(frozen=True)
class WaveInfo:  number: int; id: str; title: str; ships: str; rank: int; open: bool; done: int; total: int
@dataclass(frozen=True)
class Campaign:  number: int; id: str; max_concurrent: int; waves: dict[int, WaveInfo]; index: dict[str, int]
@dataclass
class Snapshot:  items: list[Item]; by_number: dict[int, Item]; campaigns: dict[int, Campaign]
                 events: dict[int, list]                      # filled lazily by released_of
@dataclass(frozen=True)
class Plan:      add: dict[int, list[str]]; remove: dict[int, list[str]]
                 newly_eligible: dict[int, list[int]]         # campaign -> item numbers
                 closable: list[int]                          # split parents and per-packet waves at 100 %
                 wave_prs: list[tuple[int, int]]              # (campaign, wave) integration waves at 100 %
def build(gh, settings, root: Path) -> Snapshot
def campaign_of(snap, item) -> Campaign | None                # ancestor of type Campaign, else marker "campaign" matched against Campaign.id
def wave_of(snap, item) -> WaveInfo | None                    # nearest ancestor of type Wave
def released_of(gh, snap, item, admitters) -> tuple[bool, str]   # eligibility.released with label_events cached per bearer
def plan(gh, snap, settings) -> Plan
def files_of(gh, settings, item) -> tuple[str, ...]           # see step 4
```

1. **build.** `items = gh.items(ITEM_LABELS)`. For each `graph_spec.discover(root)` dir: `g = graph_spec.load(dir)`; skip it with a printed `snapshot skip <dir>: <error>` line on a `ValueError`. Its index is the JSON of the campaign comment starting `materialize.INDEX_PREFIX` (`gh.find_comment`), `{}` if absent. For each wave id in the index: `sub = gh.sub_issues(n)`; `WaveInfo(number=n, id, title, ships, rank=<position in g.waves>, open=gh.node(n).state == "OPEN", done=<closed children>, total=len(sub))`. `max_concurrent = min(g.max_concurrent, settings.max_concurrent)` (R3).
2. **released_of.** Find the bearer with `eligibility.go_bearer`; fetch `gh.label_events(bearer.number)` once per bearer per snapshot (`snap.events`); return `eligibility.released(item, snap.events, settings.admitters)`.
3. **plan**, from the snapshot only (no writes):
   - for every item with `factory:ready`: `want_blocked` = own or inherited open blockers; `want_eligible` = `eligibility.eligible(item)[0]` and not `released_of(...)[0]`. Add or remove `factory:blocked` and `factory:eligible` to match; an item that is no longer `factory:ready` loses both. Never touch an item carrying `factory:active` or `factory:in-review`, except to remove `factory:eligible`.
   - `newly_eligible`: items that get `factory:eligible` in this plan, grouped by campaign.
   - `closable`: items with `factory:split`, `sub_total > 0` and `sub_completed == sub_total`; plus open waves with `ships == "per-packet"` and `0 < done == total`.
   - `wave_prs`: open waves with `ships == "integration"` and `0 < done == total`.
4. **files_of.** For an item with `factory:active` or `factory:in-review`: the open PR whose first body line is exactly `Factory-Issue: https://github.com/<repo>/issues/<n>` (`gh.search_open_prs_with_body`) → `tuple(gh.pr_files(pr))`; otherwise the marker's `files` (`graph_spec.parse_marker(item.body)`); no marker → `()`.

Tests (`FakeGraph`, a temp root holding a copy of the EF-47 fixture as `docs/analysis/demo/graph.toml`, materialized once with `materialize.apply` so the index exists): `build` finds both waves with ranks 0 and 1; a ready item with an open packet blocker plans `+factory:blocked`; the same with an open blocker on its wave plans `+factory:blocked` (inherited); an unblocked unreleased leaf plans `+factory:eligible` and appears in `newly_eligible`; with `factory:go` from `alice` on its wave it plans no `factory:eligible` (released); with `go` from `mallory` it plans `+factory:eligible`; a released item already carrying `factory:eligible` plans its removal; a split parent at 2/2 is closable, at 1/2 is not; a per-packet wave with every child closed is closable, an integration wave lands in `wave_prs`; `files_of` prefers the PR's files over the marker; `label_events` is called once per bearer even with three released children.

- **Commit subject:** `feat(factory): graph snapshot and scheduler pass planner (EF-51)`

## EF-52. Split-apply (WG-10)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-52-split-apply` / `ef-52`, from `ef-g2a`.
- **New files:** `tools/factory/split_apply.py`, `tools/factory/test_split_apply.py`, `tools/factory/fixtures/split/ok/split.json`, `tools/factory/fixtures/split/ok/parent.json`.
- **Spec:** [work-graph § 7.1 proposal JSON, § 7.2](work-graph.md#72-split-apply-mechanical-journaled-idempotent); R2 (depth 1); A1 points 3 and 4; owner ruling Q3.

`run(args, gh, settings, now=None)`; `args.issue` (the parent), `args.in_` (`--in`, a dir holding `split.json` and optional `parent.json` = `{"branch": str, "pr": int | null}`), `args.generation`.

1. **Validate** (pure `validate(proposal, parent_marker, owner_gated) -> list[str]`): schema `cimmeria-factory-split/1`; `parent` equals the parent marker's `id`; `decision` is `split` or `cannot-split`; for `split`: 2 to 4 children; each id is `<parent>` plus one lowercase letter, no duplicates; parent marker `depth` is 0; each `blocked_by` names a sibling; no cycle among siblings; `spec` at most 6000 characters, `title` at most 120; no child file matches an owner-gated prefix (`.github/factory/owner-gated-paths.txt`, non-`#` lines) unless a parent file matches the same prefix.
2. `cannot-split` → `escalate(gh, n, "owner", why=f"The split stage could not split this packet: {reason}"[:300], check="The split stage's report in the run.")`, `status=ok result=cannot-split`, return 0. Validation problems → `escalate(gh, n, "human", why=f"The split proposal is invalid: {problems[0]}"[:300], check="The split run's proposal artifact.")`, `status=refused reason=invalid`, return 1. A parent at depth 1 is a validation problem (a split child never splits again).
3. **Journal:** one comment on the parent starting `<!-- factory:split-journal ` holding `{"children": {id: number}, "edges": [[child, blocker], ...], "labels_done": bool, "pr_closed": bool}`; created with `comment` on the first write, then `edit_comment`.
4. **Apply**, in order, each step read-before-write:
   1. children: a child is found by the journal, then by `gh.sub_issues(parent)` markers, then by `gh.list_issues_by_creator(settings.bot_login, <now - 7 days>)` markers. Missing → `create_issue(title=f"[{id}] {title}", body=<marker + spec>, labels=["factory:ready"] + ([f"size:{size}"] if size in {"S","M","L","XL"} else []), type_name="Packet")`, at once `add_sub_issue(parent, child)`, then the journal. Child marker: `{"campaign", "id", "origin": "split", "sha", "kind", "order"}` copied from the parent, plus `"depth": 1`, `"parent": <parent id>`, `"files"`, and `"start_from"` = `parent.json` `branch` when the child asks for `parent-branch` and a branch is given, else `"base"`.
   2. edges: every **open** blocker of the parent (`gh.blocked_by(parent)`) onto every child; sibling edges from the proposal. Skip an edge already present (`gh.blocked_by(child)`); record each in the journal. Dependents of the parent are never touched.
   3. parent labels: remove whichever of `factory:active`, `factory:ready`, `factory:in-review`, `factory:eligible`, `factory:blocked`, `factory:cont-1`, `factory:cont-2` it carries; add `factory:split` if absent. `factory:go` stays. Post `say(... "Split into #a, #b. Each child runs on its own; this issue closes when all of them close.")` once (skip when `labels_done`).
   4. `parent.json` `pr` set and `pr_closed` false → `gh.close_pr(pr)`, journal.
5. End: `fanout.dispatch_schedule(gh, settings, generation=args.generation, advanced=<created or linked anything>, wrote=writes > 0)`; when `writes > 0`, `fanout.request_regen(gh, settings, args.generation, now)`. Print `status=ok children=<numbers> writes=<n>`. A `GhError` → `escalate(gh, n, "human", why=f"Split-apply stopped at {step}: {e}"[:300], check="Rerun split-apply; it resumes from the journal.")`, return 2.

Tests (`FakeGraph`; parent #10 is a depth-0 packet under a wave, blocked by open #3 and closed #4, with a dependent #11 blocked by #10, `factory:active` and `factory:go`): the `ok` fixture (children `EF-90a`, `EF-90b`, b blocked by a, b `start_from: parent-branch`, `parent.json` with branch `factory/10-x` and pr 800) creates two `Packet` children under #10 with depth 1, both blocked by #3 and not by #4, b also by a; #10 has `factory:split` and `factory:go`, no `factory:active`; #11 is still blocked by #10 only; PR 800 closed; b's marker `start_from` is `factory/10-x`, a's is `base`; one dispatch with generation `"1"`; a second run makes zero writes and no dispatch; for every `k` in `1..<writes of a clean run>` a `fail_after=k` run then a clean run equals one clean run with no duplicate titles; one test per validation rule; `cannot-split` escalates to the owner; a depth-1 parent is refused.

- **Commit subject:** `feat(factory): journaled split-apply for too-large packets (EF-52)`

## EF-53. Ledger: snapshot, sticky comment and RESUME renderer (WG-08)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 35k.
- **Branch / worktree:** `ef/EF-53-ledger` / `ef-53`, from `ef-g2a`.
- **New files:** `tools/factory/ledger.py`, `tools/factory/ledger_render.py`, `tools/factory/test_ledger.py`, `tools/factory/test_ledger_render.py`.
- **Spec:** [work-graph § 8.1, § 8.2](work-graph.md#8-the-ledger); owner ruling Q5.

`ledger_render.py` imports **only the stdlib** (regen.py loads it by path, EF-57):

```python
def render(data: dict, limit: int = 25) -> str      # Markdown, "\n" newlines, at most `limit` lines
def render_sticky(data: dict) -> str                # the full comment body, no limit
```

`data` = `{"campaign": n, "id": str, "title": str, "waves": [{"number", "id", "title", "open": bool, "done", "total", "items": [{"number", "id", "title", "state"}]}], "eligible": [n...], "stopped": [n...], "decisions": [n...], "would_start": [n...], "next": str}`. `state` is one of `done`, `superseded`, `split`, `in-review`, `running`, `stopped`, `released`, `eligible`, `blocked`, `ready`, `draft`, `task`.

- `render`: line 1 `**<id>** (#<campaign>): next action: <next>`; then per wave `- <wave id> <title>: <done>/<total>` and, for open waves only, one line per item that is not `done` or `superseded`, `  - #<n> <id> <state>`. Cut at `limit - 1` lines and add `and N more, see #<campaign>`. No timestamp anywhere (a changing body would push on every regen).
- `render_sticky`: first line `<!-- factory:ledger campaign=<id> -->`, then a `### Factory ledger` heading, a wave table (wave, title, done/total), then sections "Eligible, waiting for `factory:go`", "Stopped", "Open decisions", "Would start" (R10), each a bullet list or "none", and the `next` line. No timestamp.

`ledger.py`:

```python
def item_state(node, sub_total: int = 0) -> str      # from state, state_reason and labels; Task type -> "task"
def collect(gh, campaign: int) -> dict               # walks campaign -> waves -> items -> split children with sub_issues
def next_action(data: dict) -> str
def update_sticky(gh, campaign: int, body: str) -> bool   # find_comment(prefix); edit only when changed; comment when absent
def run_snapshot(args, gh, settings, now=None) -> int
```

1. `item_state`: closed `NOT_PLANNED` with `factory:superseded` → `superseded`; closed → `done`; `factory:split` → `split`; `in-review`; `active` → `running`; any `factory:needs-*` (build the names from `escalate.KINDS`) → `stopped`; `factory:eligible` → `eligible`; `factory:blocked` → `blocked`; `factory:ready` with `factory:go` on it → `released`; `ready`; `draft`; else `task` for type `Task`, else `ready`.
2. `collect`: `gh.node(campaign)`, `gh.sub_issues` for the campaign, each wave and each item with `factory:split`. Decisions are open `Task` items whose marker `kind` is `decision`.
3. `next_action`, first match: a stopped item → `answer #<n>`; an open decision → `owner: decide #<n>`; an eligible item → `owner: release #<n> or its wave #<w>`; an open integration wave at 100 % → `H-final: wave PR for #<w>`; all waves closed → `close-out`; else `running`.
4. `run_snapshot`: campaigns = `[args.campaign]` or every `<!-- gen:factory-ledger (\d+) -->` in `docs/analysis/*/RESUME.md` under `config.REPO_ROOT`. For each, write `collect(...)` as JSON to `<args.out>/<n>.json` (create the dir). Print `status=ok campaigns=<n>`. Read-only: it makes no write call (a test asserts `fake.calls` holds no write).

Tests: `render` on a 2-wave fixture dict (exact text); a 40-item dict cuts to 25 lines ending `and 16 more, see #1`; `render_sticky` starts with the marker and has no digits matching a date; `item_state` table (one row per state); `collect` on a `FakeGraph` tree with a split child three deep; `next_action` order; `update_sticky` creates once, then a same-body call makes no write, a changed body makes one `edit_comment`; `run_snapshot` finds the marker in a temp `RESUME.md` and writes `<n>.json`.

- **Commit subject:** `feat(factory): campaign ledger data, sticky comment and RESUME renderer (EF-53)`

## EF-54. Waves: integration branches, wave PRs and packet merges (WG-11)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 30k.
- **Branch / worktree:** `ef/EF-54-waves` / `ef-54`, from `ef-g2a`.
- **New files:** `tools/factory/waves.py`, `tools/factory/test_waves.py`.
- **Spec:** [work-graph § 7.3](work-graph.md#73-waves-integration-branches-and-targets); owner ruling Q2 (the bot merges only into `factory/c*-w*`); R16; D-EF47.

```python
BRANCH_RE = re.compile(r"^factory/c[0-9]+-w[0-9]+[a-z]?$")
def branch_name(campaign: int, wave_id: str) -> str          # "W2a" -> "factory/c<campaign>-w2a"
def ensure_branch(gh, campaign: int, wave_id: str) -> tuple[str, bool]   # (branch, created)
def start_inputs(gh, settings, item, wave, campaign: int, generation: int) -> dict
def issue_url(settings, n: int) -> str
def find_pr(gh, settings, n: int)                            # the open PR whose first body line is exactly "Factory-Issue: <url>"
def open_wave_pr(gh, settings, campaign: int, wave) -> int | None
def merge_packet(gh, settings, pr: int, base: str, body: str) -> int | None
```

1. `ensure_branch`: `gh.ref_sha(branch)` → exists, `(branch, False)`; else `sha = gh.ref_sha("main")`, `gh.create_ref(branch, sha)`, `(branch, True)`.
2. `start_inputs`: `{"issue": str(n), "generation": str(generation), "base_ref": <branch from ensure_branch for an integration wave, else "main">, "start_from": <marker start_from if it starts with "factory/", else "">}`.
3. `open_wave_pr`: `find_pr` for the wave issue → existing, return `None`; `gh.ref_sha(branch)` is `None` → `None`; else `gh.open_pr(head=branch, base="main", title=f"[{wave.id}] {wave.title}", body=f"Factory-Issue: {issue_url(...)}\n\nWave {wave.id}: {wave.done}/{wave.total} packets merged into `{branch}`.", draft=False)` and `say` on the wave issue "Opened the wave PR #<pr>. It needs the normal review and H-final." Return the PR number.
4. `merge_packet`: refuse (`ValueError`) unless `BRANCH_RE.match(base)`; the first body line must be `Factory-Issue: <url>` of this repo (else `ValueError`); `gh.merge_pr(pr, "squash")`; then, if that issue is open, `say` "Merged #<pr> into `<base>`." and `gh.close_issue(n, "completed")`. Return `n`. It never dispatches: its caller ends with the G6 dispatch (A1 point 3).

Tests (`FakeGraph`): `branch_name(12, "W2a")`; `ensure_branch` creates once from main's sha and not again; `start_inputs` for an integration wave, a per-packet wave and a split child with `start_from = "factory/10-x"`; `open_wave_pr` opens once, returns `None` when a PR exists or the branch is missing; `merge_packet` into `factory/c12-w1` merges and closes; into `main` raises and makes no call; a body from another repo raises.

- **Commit subject:** `feat(factory): integration branches, wave PRs and packet merges (EF-54)`

## EF-55. Scheduler pass (WG-07, part 2)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-55-schedule` / `ef-55`, from `ef-g2a` with EF-51, 53 and 54 merged.
- **New files:** `tools/factory/schedule.py`, `tools/factory/test_schedule.py`.
- **Spec:** [work-graph § 6.3 to § 6.5, § 5.4 tracking row](work-graph.md#64-start-claim-then-dispatch); A1 points 1, 2, 9; R10.

`run(args, gh, settings, now=None)`; `g = args.generation or 1` (the router passes the hop generation).

1. `snap = graph_snapshot.build(gh, settings, config.REPO_ROOT)`; `p = graph_snapshot.plan(gh, snap, settings)`. Apply `p.add` and `p.remove` (each label only if absent or present).
2. **Surfacing:** per campaign with `newly_eligible`, one `say` on the campaign issue: f"Newly eligible: {', '.join('#'+str(n) ...)}. Release one with `factory:go` on it, or a whole wave with `factory:go` on the wave issue."
3. **Starts**, only when `settings.enabled` and `settings.max_concurrent > 0`:
   - `stage` = the first entry of the raw `stages.json` list (`json.loads`, not `load_stages`) with `enabled` true and `"graph": true`, or `None` (R10).
   - candidates = items with `factory:eligible` or that the plan made eligible, for which `released_of` is true; sort by `eligibility.order_key(item, campaign.number, wave.rank, marker order)`.
   - `running` = items with `factory:active` or `factory:in-review`. Global `free = settings.max_concurrent - len(running)`. Walk campaigns in ascending number: `free_c = min(free, campaign.max_concurrent - <running in campaign>)`; `picked = eligibility.select(cands_c, running + picked_so_far, free_c, lambda i: graph_snapshot.files_of(gh, settings, i))`; `free -= len(picked)`.
   - Daily cap: with a stage, `budget = settings.daily_runs - <runs today whose workflow_name is the stage's>`; stop starting at 0.
   - With `stage is None`: record `would_start` (no labels change). With a stage, per pick: add `factory:active`, remove `factory:eligible`, read the issue back and drop it if `factory:active` is missing or a stop label appeared; `gh.dispatch_workflow(stage["workflow"], waves.start_inputs(gh, settings, item, wave, campaign.number, g))`; on `GhError` remove `factory:active` and `escalate(gh, n, "human", why=f"Starting the graph stage failed: {e}"[:300], check="The factory App's Actions permission and the stage file on main.")`.
4. **Tracking:** each `p.closable` issue still open → `say` "Every sub-issue is closed, so this closes too." and `gh.close_issue(n, "completed")`. Each `p.wave_prs` → `waves.open_wave_pr`. If anything closed, rebuild the snapshot and repeat steps 1 to 4 **once** (at most two rounds per run; never a dispatch of the Dispatcher). If a wave issue closed, `fanout.request_regen(gh, settings, g, now)`.
5. **Ledger:** for every campaign in `snap.campaigns`: `data = ledger.collect(gh, c)` plus `would_start`; `ledger.update_sticky(gh, c, ledger_render.render_sticky(data))`.
6. Print `status=ok started=<list|-> would=<list|-> closed=<list|-> labels=<n>`, return 0. Kill switch off: steps 1, 2, 4 and 5 still run; nothing starts.

Tests (`FakeGraph`, the materialized demo fixture, a temp stages file): with no graph stage and `alice`'s `go` on W1, `DM-01` and `DM-03` are would-start and nothing is dispatched or labelled `factory:active`; with a temp stage `{"graph": true, "workflow": "factory-implement.yml", ...}` and `max_concurrent = 2`: `DM-01` starts, `DM-03` (same file `tools/a.py`) waits, the dispatch inputs carry `generation`, `base_ref = "factory/c1-w1"` and the branch was created; a second identical run makes zero writes; `FACTORY_ENABLED=false` starts nothing but still writes mirrors; `DM-02` becomes eligible only after `DM-01` closes; a split parent at 100 % closes and the second round runs; all W1 packets closed opens one wave PR; a dispatch failure removes `factory:active` and escalates; the sticky comment is created once and then left alone; no call ever dispatches `factory-dispatcher.yml`. Replay (work-graph § 11.3): drive the fixture to the end with a stage, closing each started item per round, and assert W2's `DM-04` is eligible only after the W1 wave issue closes.

- **Commit subject:** `feat(factory): scheduler pass with release, conflict-aware starts and tracking (EF-55)`

## EF-56. Admit: native blockers and graph items (WG-07, part 3)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 20k.
- **Branch / worktree:** `ef/EF-56-admit-native` / `ef-56`, from `ef-g2b`.
- **Edited:** `tools/factory/dispatcher_admit.py`, `tools/factory/test_dispatcher_admit.py`.
- **Spec:** [amendments A3](amendments.md#a3-ef-04-admit); work-graph § 5.2 (`factory:blocked` mirror).

1. Replace step 4.3 (the `Blocked by:` body regex) with the native check: `open = [b for b, state, _ in gh.blocked_by(n) if state == "OPEN"]`. Keep the comment text and the add/remove rules unchanged.
2. Before the go checks, skip graph items silently: a candidate whose body has a `factory:item` marker (`graph_spec.parse_marker`) or whose `gh.node(n).type` is `Campaign` or `Wave` is left alone (no label change, no comment); the scheduler owns them.
3. Tests: switch the module's tests to `fakes_graph.FakeGraph` (a drop-in superset); rewrite test 7 with native edges (`add_node`, `add_blocked_by`); a body line `Blocked by: #2` with no native edge no longer blocks; a graph packet with `factory:go` is not dispatched and gets no comment; a `Wave` issue with `factory:go` likewise; every other test still passes unchanged.

- **Commit subject:** `feat(factory): admit reads native blockers and leaves graph items to the scheduler (EF-56)`

## EF-57. `factory-ledger` generator and the regen-docs snapshot (WG-09)

- **Type:** script + workflow YAML. **Agent:** packet-coder. **Host:** windows. **Size:** about 30k.
- **Branch / worktree:** `ef/EF-57-ledger-regen` / `ef-57`, from `ef-g2b`.
- **Edited:** `tools/docs-gen/regen.py`, `tools/docs-gen/test_regen.py`, `.github/workflows/regen-docs.yml`.
- **Spec:** [work-graph § 8.2](work-graph.md#82-committed-view-resumemd-as-a-generated-block); R13.

1. `regen.py`: `Generator = Callable[[Context, list, str], str | None]`. In `regen_text.replace`, after calling the generator: `if value is None: return m.group(0)` (keep the old body, record no change). Add:

   ```python
   def gen_factory_ledger(ctx, args, after):
       d = os.environ.get("FACTORY_LEDGER_DIR", "")
       p = pathlib.Path(d) / f"{args[0]}.json" if d and args else None
       if p is None or not p.is_file():
           return None
       lr = sys.modules.get("ledger_render") or _load("ledger_render", ctx.root / "tools" / "factory" / "ledger_render.py")
       return lr.render(json.loads(p.read_text(encoding="utf-8")))
   ```

   and `"factory-ledger": gen_factory_ledger` in `GENERATORS`. Import `os` and `json` if missing.
2. `test_regen.py`: a CRLF text with `<!-- gen:factory-ledger 7 -->\r\n<!-- /gen:factory-ledger -->` and no env → unchanged, no `Change`; with `FACTORY_LEDGER_DIR` (patched `os.environ`) holding `7.json` → a CRLF block with the rendered lines and one `Change`; a missing `7.json` with the env set → unchanged; a 40-item snapshot → at most 25 body lines.
3. `regen-docs.yml`: `issues: read` under the top-level `permissions:`; a step after the toolchain step: `name: factory ledger snapshot`, `run: python3 tools/factory/factory.py ledger-snapshot --out "$FACTORY_LEDGER_DIR"`, `env: {GH_TOKEN: ${{ github.token }}, GITHUB_REPOSITORY: ${{ github.repository }}, FACTORY_LEDGER_DIR: ${{ runner.temp }}/ledger}`, `continue-on-error` **not** used; the `regenerate` and `commit and push` steps get the same `FACTORY_LEDGER_DIR` env and `FACTORY_GENERATION: ${{ inputs.generation || '0' }}`; both `git commit` lines gain `-m "Factory-Generation: $FACTORY_GENERATION"`. Change nothing else.

Checks: both unittest runs → OK; `python tools/factory/factory.py loop-lint` → `status=ok findings=0`.

- **Commit subject:** `feat(factory): generated factory-ledger block in RESUME.md (EF-57)`

## EF-58. Dispatcher: graph routes and the bot-merge guard (WG-12, part 1)

- **Type:** script + workflow YAML. **Agent:** packet-coder. **Host:** windows. **Size:** about 30k.
- **Branch / worktree:** `ef/EF-58-route-graph` / `ef-58`, from `ef-g2b`.
- **Edited:** `tools/factory/dispatcher_route.py`, `tools/factory/test_dispatcher_route.py`, `.github/workflows/factory-dispatcher.yml`.
- **Spec:** R1, R16; A1 points 1, 5, 6, 9; the EF-10 spec in [packets-wave2.md](packets-wave2.md#ef-10-dispatcher-router-and-workflow).

1. `ROUTED = {"factory:go", "factory:hold", "factory:ready", "factory:draft", "factory:resplit"}`. Route table changes (every `schedule` call is in-process `schedule.run(Namespace(generation=hop_g), gh, settings, now)`):

   | `event_name` | Condition | Calls, in order |
   |---|---|---|
   | `issues` | labeled `factory:go` | `admit(event_issue)`, then `schedule` |
   | `issues` | labeled another `ROUTED` label | `schedule` |
   | `workflow_run` | always | `release`, `admit` if enabled, then `schedule` (not when refused for generation) |
   | `pull_request_target` | closed | `close`, then `schedule` |
   | `schedule` | always | `sweep`, `admit`, `schedule` |
   | `workflow_dispatch` | `command == "schedule"` | `schedule` |

2. `factory-dispatcher.yml`: add `schedule` to the `command` options; in the job `if:` and the concurrency expression replace `github.event.label.name != 'factory:go'` / `== 'factory:go'` with a check against all five labels (`contains(fromJSON('["factory:go","factory:hold","factory:ready","factory:draft","factory:resplit"]'), github.event.label.name)`); append the R16 guard `&& (github.event_name != 'pull_request_target' || github.event.sender.login != vars.FACTORY_BOT_LOGIN)` to the job `if:`. Nothing else changes; no step dispatches a workflow.
3. Tests: patch `schedule.run` like the other targets; `hold` → schedule only with `generation == 1`; `go` → admit then schedule; `bug` → nothing; `workflow_run` success → release, admit, schedule with the hop generation; the generation refusal calls no schedule; pr_target closed → close then schedule; dispatch `schedule` with `generation: "2"` → schedule gets 3.

Checks: rule 2 → OK; loop-lint → `status=ok findings=0`.

- **Commit subject:** `feat(factory): route graph labels and closes to the scheduler (EF-58)`

## EF-59. Materialize workflow, graph-check job and the manifest (WG-12, part 2)

- **Type:** workflow YAML + config + test. **Agent:** packet-coder. **Host:** windows. **Size:** about 35k.
- **Branch / worktree:** `ef/EF-59-graph-workflows` / `ef-59`, from `ef-g2b` with EF-58 merged.
- **New files:** `.github/workflows/factory-materialize.yml`, `tools/factory/test_workflows_graph.py`. **Edited:** `.github/workflows/factory-checks.yml`, `.github/factory/loop-graph.json`.
- **Spec:** [work-graph § 11.1](work-graph.md#111-runner-split); R16; A1 point 7; loop-safety LG2 (materialize cap 10).

1. `factory-materialize.yml`: `name: "Factory: Materialize"`; `run-name: "Factory: Materialize #0 g${{ inputs.generation || '0' }}"`; `on: push: {branches: [main], paths: ["docs/analysis/*/graph.toml"]}` and `workflow_dispatch` inputs `campaign` (string, required), `plan_only` (boolean, default true), `generation` (string, default `"0"`); `permissions: {}`; `concurrency: {group: factory-materialize, cancel-in-progress: false}`; job `materialize` with `if: vars.FACTORY_ENABLED == 'true' || github.event_name == 'workflow_dispatch'`, `runs-on: ubuntu-latest`, `timeout-minutes: 10`, `permissions: {contents: read}`. Steps: pinned checkout (`ref: main`, `fetch-depth: 2`, `persist-credentials: false`); the pinned app token step (`id: app`); `breaker-check --latch-only`; then one `run:` step with env `EVENT`, `CAMPAIGN`, `PLAN_ONLY`, `BEFORE: ${{ github.event.before }}`, `FACTORY_GENERATION`, `GH_TOKEN`, `FACTORY_BOT_LOGIN: ${{ steps.app.outputs.app-slug }}[bot]`:

   ```bash
   set -euo pipefail
   if [ "$EVENT" = workflow_dispatch ]; then
     case "$CAMPAIGN" in ''|*[!a-z0-9-]*) echo "bad campaign name"; exit 2;; esac
     dirs="docs/analysis/$CAMPAIGN"; apply=""; [ "$PLAN_ONLY" = true ] || apply="--apply"
   else
     dirs=$(git diff --name-only "$BEFORE" HEAD -- 'docs/analysis/*/graph.toml' | xargs -r -n1 dirname); apply="--apply"
   fi
   for d in $dirs; do python3 tools/factory/factory.py materialize --campaign-dir "$d" $apply --generation "$FACTORY_GENERATION"; done
   ```

2. `factory-checks.yml`: add `docs/analysis/*/graph.toml` to both `paths` lists; a job `graph-check` (`runs-on: ubuntu-latest`, `timeout-minutes: 5`, `permissions: {contents: read}`, the pinned checkout, `python3 tools/factory/factory.py graph-check`).
3. `loop-graph.json`: add `"factory-materialize.yml": {"identity": "app", "emits": ["issues.opened", "issues.labeled", "issues.closed", "issue_comment.created", "issue_comment.edited", "dispatch:factory-dispatcher.yml", "dispatch:regen-docs.yml"], "writes_paths": [], "sim_minutes": 2}`; append to the Dispatcher entry's `emits`: `"issues.closed"`, `"pull_request.opened"`, `"pull_request.closed"`, `"push:factory/c*-w*"`, `"dispatch:regen-docs.yml"`. No new `cycles` entry (materialize → Dispatcher has no back edge, A1 point 7).
4. `test_workflows_graph.py` (PyYAML): materialize triggers are exactly `push` (paths as above) and `workflow_dispatch`; its job has `timeout-minutes: 10` and `contents: read`; no `run:` block in either file contains `${{`; the Dispatcher's job `if:` contains the R16 guard and all five labels; `factory-checks.yml` has a `graph-check` job; `loop-graph.json` has the materialize entry and the Dispatcher emits above; `loopguard.run` on the repo returns 0.

Checks: rule 2 → OK; loop-lint → `status=ok findings=0`; `python tools/factory/factory.py graph-check` → `status=ok`.

- **Commit subject:** `feat(factory): materialize workflow, graph-check job and manifest entries (EF-59)`

## EF-U4. Sandbox campaign in dry-run mode (WG-U1, owner)

- **Who:** the owner. **Needs:** waves G2a and G2b on `main`, EF-U0 passed, M12 (a sandbox `Campaign` issue and a two-wave, five-packet `docs/analysis/factory-sandbox/graph.toml` merged through a normal PR; `FACTORY_DRY_RUN=true`).
- **Steps:** `gh workflow run "Factory: Materialize" -f campaign=factory-sandbox -f plan_only=true`, read the plan; rerun with `plan_only=false`; add `factory:go` on wave W1; wait for the Dispatcher; close one W1 packet by hand; wait one hourly sweep; `gh workflow run regen-docs.yml`.
- **Pass:** the issues, types, sub-issues and edges match the graph; `factory:eligible` appears and the batched "Newly eligible" comment arrives once; the sticky ledger lists "Would start" lines (R10) and no `factory:active` appears; the hold label on one packet removes it from "Would start"; the closed packet unblocks its dependent after the sweep; the sandbox `RESUME.md` block fills in after the regen-docs run; every Dispatcher log shows `breaker-check` `status=ok`. File any miss on the campaign issue.
