# event-factory: work packets, wave 1 and the contract

> **Type:** Reference · **Audience:** The orchestrator, packet-coders and packet-reviewers of this campaign · **Updated:** 2026-12-12
> **Companions:** [Ledger](README.md), [amendments](amendments.md), [wave 1L](packets-wave1L.md), [guards](packets-guards.md), [wave 2](packets-wave2.md), [wave 3: gh aw core](packets-wave3.md), [wave 4: quota, scheduling, research](packets-wave4.md), [graph G1](packets-graph1.md), [graph G2](packets-graph2.md), [graph G3](packets-graph3.md), [resume card](RESUME.md), [design note](design.md), [gh aw swap](gh-aw-claude-swap.md)
>
> **Historical (2026-12-16):** the Python event factory was retired by [factory-replacement](../factory-replacement/README.md). Kept as a record; nothing is dispatched from here.

Scope: phases P0 (the Dispatcher, the label state machine, owner-only admission, a concurrency limit, a daily cap, the kill switch, and a Triage stage whose agent job is a stub) and P1 (the real Triage agent on gh aw with the owner's subscription token as a Bearer key, the owner-actor check, the quota guard, conflict-aware admission and the workstation research tier). P2 and later get their own packets after the P1 shadow run.

## Dispatch rules

- **Campaign** `event-factory`. Branch prefix `ef/` (EF-01 registers it in `tools/token-profile/campaigns.json`). Packet worktree `ef-<nn>` on branch `ef/EF-<nn>-<slug>`. Integration worktrees `ef-w1` to `ef-w5` on branches `ef/w1` to `ef/w5`. Create each with `pwsh tools/build-lane/mk-worktree.ps1 <branch> <name>`, one `ops` dispatch per worktree.
- **Chained packets.** For a packet that "starts from X", `ops` creates the worktree, then merges X's reviewed head (or the integration branch) into it with `merge-noff.ps1`. Record every packet's **start SHA** in the ledger row; it is the reviewer's range base and a continuation coder's `base=`.
- **Ledger files.** `README.md`, `work-packets.md`, `amendments.md`, `packets-wave*.md`, `packets-guards.md`, `packets-graph*.md`, `RESUME.md`, `design.md`, `gh-aw-claude-swap.md`, `loop-safety.md` and `work-graph.md` are committed once, by `ops`, onto `ef/w1` before the wave 1 PR opens (explicit paths). Later edits stay in the main checkout until the next wave PR or EF-20. No packet commits them.
- **Reports.** Every brief names `<worktree>\.claude\reports\event-factory\<packet>-<role>.md` (role `impl`, `review-<N>`, `fix-<N>`). Return line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`. Before a worktree retires, the orchestrator copies anything worth keeping to `docs\analysis\event-factory\worknotes\`.
- **No cargo in this campaign.** Every check is a `python` command run from the worktree, in the foreground. Nothing compiles, so the lane isn't needed. (A research probe that compiles at run time goes through `tools/build-lane/lane.ps1` on the workstation; no packet compiles.)
- **Agents.** `packet-coder` unless the packet names another. EF-13, EF-34 and EF-20 go to `documentation-writer`. EF-U0, EF-U1 and EF-U2 are owner steps the orchestrator walks through; no agent drives them, and no agent ever handles the token.
- **Review.** One packet-reviewer loop per packet (skill § 4), one wave loop per integration worktree, and one campaign loop before EF-20.
- **Live testing is impossible before merge.** `workflow_run` and `workflow_dispatch` only run workflow files from `main`, so the Dispatcher and the stage workflows are proven by unit tests and structural tests until each wave PR merges. EF-U0 is the first live run. EF-U2 proves the gh aw Bearer route in a scratch repo before wave 3's PR opens.

## Packet rules (every packet in this file)

1. `Host: windows`. Use the PowerShell tool only, never Bash. Start every PowerShell call with `Set-Location <worktree>;`. File tools take absolute paths inside the worktree.
2. No `cargo` of any kind. The check is `python -m unittest discover -s tools/factory -p "test_*.py" -v`, run in the foreground from the worktree root. It must print `OK` with zero failures and zero errors.
3. Python: stdlib only (PyYAML is allowed in `test_workflows.py` only). Start each module with a one-line docstring, then `from __future__ import annotations`. Must run on Python 3.12 (the hosted runner) and 3.13 (local). Modules import each other flat (`import config`, `from gh import Issue`), because tests run with `-s tools/factory`.
4. Line endings: files under `docs/` are CRLF. Everything else this campaign writes (`tools/factory/**`, `.github/**`) is LF, which is what the Write tool produces.
5. Files: soft cap 500 lines, hard cap 700. Split along a natural seam if you get near 500.
6. Edit only the files the packet names. No `git stash`, no push, no `git worktree prune`, no `git add -A` or `git add .`. Commit with explicit paths: `git add <path> <path>; git commit -F <msgfile>`.
7. Commit message: the subject the packet gives, a blank line, one to three body lines, then the attribution lines from your brief.
8. Tests are `unittest.TestCase` classes beside the code (`tools/factory/test_<module>.py`). No network and no real `gh`: use `fakes.FakeGitHub` (C4) or an injected runner (C3). Pass `now=` explicitly wherever a function takes it. Each test the packet names must fail when the packet's change is reverted.
9. Never write a secret, token, IP address, e-mail address or GitHub login of a real person into any file. Use `alice`, `bob` and `factory[bot]` in tests.
10. Near 90k context: commit only work whose check passes (subject suffix `(part N)`), write `docs/analysis/event-factory/worknotes/<packet>.md` in your worktree, and return `blocked` with the reason `context`.

## Waves

**The authoritative waves table (with waves 1L, 2G, G1, G2a, G2b and G3 from the merge pass) is [README § Waves](README.md#waves).** Wave 1 below is unchanged except for [amendments.md](amendments.md) A2-A4.

Inside wave 1:

- EF-01 and EF-02 run in parallel from `main`. They share no file. EF-03 starts from EF-02's reviewed head (it imports `gh.py`).
- Once 01, 02 and 03 are merged into `ef-w1`, EF-04, EF-05, EF-06 and EF-07 run in parallel from `ef-w1`. Each owns its own module and test file; `factory.py` already registers every command (EF-01), so none of them edits it.
- The wave reviewer holds seven small script packets. The only shared file is `fakes.py` (EF-03); later packets must not edit it. A packet that needs a fake method that is missing reports it as a deviation instead.

## Contract

### C1. Layout and the CLI

```text
tools/factory/
  README.md              EF-01 (EF-13 links the runbook)
  factory.py             EF-01  CLI entry; registers every command
  config.py              EF-01  Settings, Stage, config-file loaders, constants
  gh.py                  EF-02  dataclasses, the GitHub protocol, GhCli
  fakes.py               EF-03  FakeGitHub for tests
  escalate.py            EF-03  the only writer of factory:needs-* labels; Dispatcher comments
  dispatcher_admit.py    EF-04
  dispatcher_release.py  EF-05  run_release, run_sweep
  dispatcher_close.py    EF-06
  sync_labels.py         EF-06
  stage_prepare.py       EF-07
  stage_stub.py          EF-07
  proposals.py           EF-08
  stage_apply.py         EF-09
  dispatcher_route.py    EF-10 (EF-26 adds the actor check)
  lockguard.py           EF-21 (P1)  checks a compiled gh aw lock
  aw_output.py           EF-22 (P1)  gh aw agent output -> proposals.json + outcome.json
  quota.py               EF-27 (P1)  usage ledger and the quota guard
  claims.py              EF-29 (P1)  path claims for conflict-aware admission
  research.py            EF-30 (P1)  workstation research runner
  aw-compile.ps1         EF-24 (P1)  gh aw compile + lockguard (owner and coder use)
  aw_patch.py            EF-25 (P1, only if EF-U2 needs it)
  test_<module>.py       beside each module; test_workflows.py (EF-12), test_layout.py (EF-23)
.github/factory/         EF-01: labels.json, stages.json, owner-gated-paths.txt, forbidden-paths.txt
                         EF-23: blueprint.md, workers/<name>/worker.md, automations/<name>/automation.md
                         EF-30: research-probes.json
.github/workflows/       factory-checks.yml (EF-01), factory-dispatcher.yml (EF-10),
                         factory-triage.yml (EF-11; deleted by EF-24),
                         factory-triage.md + factory-triage.lock.yml (EF-24), shared/factory-base.md (EF-23),
                         factory-research.yml (EF-33)
.github/aw/actions-lock.json   written by gh aw compile (EF-24); committed with the lock
```

The Open Factory spec v0.1 layout is followed for export only (workers, automations, a blueprint whose gates output `approved` or `revise`); nothing reads it at run time except the `runtime-import` of a worker body.

`factory.py` (EF-01) maps each command to a module function. Every command function has the signature `fn(args: argparse.Namespace, gh, settings: config.Settings, now: datetime | None = None) -> int` and prints, as its **last stdout line**, `status=<ok|skip|error> key=value ...`.

| Command | Module, function | Arguments | Needs `gh` |
|---|---|---|---|
| `route` | `dispatcher_route.run` | none (reads the event, C2) | yes |
| `admit` | `dispatcher_admit.run` | `--event-issue N` (optional int) | yes |
| `release` | `dispatcher_release.run_release` | `--title S --conclusion S [--run-url S]` | yes |
| `sweep` | `dispatcher_release.run_sweep` | none | yes |
| `close` | `dispatcher_close.run` | `--pr N --pr-body-file P --head-ref S --merged {true,false} --same-repo {true,false}` | yes |
| `sync-labels` | `sync_labels.run` | `[--apply]` | yes |
| `prepare` | `stage_prepare.run` | `--stage S --issue N --out DIR` | yes |
| `stub` | `stage_stub.run` | `--stage S --out DIR` | no |
| `apply` | `stage_apply.run` | `--stage S --issue N --in DIR` (dest `in_dir`) | yes |
| `finish` | `aw_output.run` | `--stage S --issue N --artifact DIR --out DIR --agent-result S --rate-limit S --detection S --detection-reason S --aic S` (all strings may be empty) | no |
| `lockguard` | `lockguard.run` | `[--dir DIR]` (default `.github/workflows`) | no |
| `research` | `research.run` | `--issue N --probe S --context DIR --out DIR` | no |

A command whose module doesn't exist yet prints `status=error reason=not-implemented command=<c>` and exits 2. **Merge pass:** EF-01 also registers `loop-lint`, `breaker-check`, `watchdog` and `admit --generation` ([amendments A2](amendments.md#a2-ef-01-config-cli-and-config-files)); EF-46 registers the graph commands.

### C2. `config.py` (EF-01)

```python
GO, ACTIVE, BLOCKED, PAUSED = "factory:go", "factory:active", "factory:blocked", "factory:paused-quota"
RESEARCH, USAGE = "factory:research", "factory:usage"
CONTEXT_SCHEMA   = "cimmeria-factory-context/1"
PROPOSALS_SCHEMA = "cimmeria-factory-proposals/1"
OUTCOME_SCHEMA   = "cimmeria-factory-outcome/1"
REPO_ROOT = Path(__file__).resolve().parents[2]

@dataclass(frozen=True)
class Settings:
    enabled: bool              # FACTORY_ENABLED.strip().lower() == "true"
    max_concurrent: int        # FACTORY_MAX_CONCURRENT; missing or "" -> 5; not an int, or negative -> 0
    daily_runs: int            # FACTORY_DAILY_RUNS; missing or "" -> 20; not an int, or negative -> 0
    quota_5h: int              # FACTORY_QUOTA_5H; missing or "" -> 200; bad -> 0 (0 turns that window's check off)
    quota_7d: int              # FACTORY_QUOTA_7D; missing or "" -> 2000; bad -> 0 (0 = off)
    quota_pause_pct: int       # FACTORY_QUOTA_PAUSE_PCT; missing, "" or bad -> 80; clamped to 1..100
    quota_default_aic: int     # FACTORY_QUOTA_DEFAULT_AIC; missing, "" or bad -> 10 (charged for a run reporting 0)
    actor: str                 # GITHUB_ACTOR stripped and lowercased, default ""
    admitters: frozenset[str]  # FACTORY_ADMITTERS split on ",", stripped, lowercased, empties dropped
    dry_run: str               # FACTORY_DRY_RUN lowercased and stripped if "true" or "fail", else ""
    bot_login: str             # FACTORY_BOT_LOGIN, default ""
    repo: str                  # GITHUB_REPOSITORY, default ""
    run_url: str               # FACTORY_RUN_URL, default ""
    event_name: str            # GITHUB_EVENT_NAME, default ""
    event_path: str            # GITHUB_EVENT_PATH, default ""
    github_output: str         # GITHUB_OUTPUT, default ""
    config_dir: Path           # FACTORY_CONFIG_DIR, default REPO_ROOT / ".github" / "factory"

@dataclass(frozen=True)
class Stage:
    key: str; name: str; workflow: str; marker: str; model: str
    max_turns: int; timeout_minutes: int; tools: tuple[str, ...]; enabled: bool
    auto: bool = True          # optional key; False = admit never picks it as "the next stage" (research)
    writes: bool = False       # optional key; True = changes files, so admit applies path claims (C11)
    @property
    def workflow_name(self) -> str: ...        # "Factory: " + name
    def display_title(self, issue: int) -> str: ...   # f"Factory: {name} #{issue}"

def load_settings(env: Mapping[str, str]) -> Settings
def load_stages(config_dir: Path) -> list[Stage]          # stages.json, file order; ValueError on a bad entry
def find_stage(stages: list[Stage], key: str) -> Stage    # KeyError if absent
def load_labels(config_dir: Path) -> list[dict]           # labels.json; each {"name", "color", "description"}
def load_path_list(path: Path) -> list[str]               # lines, stripped; blank and "#" lines dropped
def write_output(settings: Settings, key: str, value: str) -> None   # appends "key=value\n" to github_output if set
def run_id(settings: Settings) -> str                     # last "/" segment of run_url, or "local"
```

`load_stages` rejects (ValueError naming the field): a missing key; `key` not matching `^[a-z]+$`; `model` not matching `^[a-z0-9.-]+$`; `max_turns` outside 1..200; `timeout_minutes` outside 1..120; `marker` not starting `factory:`; `workflow` not matching `^factory-[a-z]+(\.lock)?\.yml$`; `auto` or `writes` present but not a JSON bool. `load_labels` rejects a duplicate name or a colour that isn't six lowercase hex digits.

### C3. `gh.py` (EF-02)

```python
@dataclass(frozen=True)
class Issue:      number: int; title: str; body: str; state: str; labels: tuple[str, ...]; author: str; is_pr: bool = False
@dataclass(frozen=True)
class Comment:    id: int; author: str; association: str; body: str; created_at: str
@dataclass(frozen=True)
class LabelEvent: event: str; label: str; actor: str; actor_type: str; created_at: str
@dataclass(frozen=True)
class Run:        id: int; workflow_name: str; display_title: str; status: str; conclusion: str | None; created_at: str; html_url: str
@dataclass(frozen=True)
class PullRef:    number: int; body: str; head_ref: str

class GhError(RuntimeError):      # .status: int | None (the HTTP status if gh printed one)
def parse_time(s: str) -> datetime                    # "2026-12-12T10:00:00Z" -> aware UTC datetime

class GitHub(Protocol):
    def get_issue(self, number: int) -> Issue: ...
    def list_issues(self, label: str | None = None, limit: int = 300) -> list[Issue]: ...   # open, PRs excluded, ascending number
    def list_comments(self, number: int) -> list[Comment]: ...                             # oldest first
    def label_events(self, number: int) -> list[LabelEvent]: ...                           # "labeled"/"unlabeled" only, oldest first
    def add_labels(self, number: int, labels: list[str]) -> None: ...                      # no call for an empty list
    def remove_label(self, number: int, label: str) -> None: ...                           # an absent label (404) is not an error
    def comment(self, number: int, body: str) -> None: ...
    def close_issue(self, number: int, reason: str = "completed") -> None: ...
    def dispatch_workflow(self, workflow_file: str, inputs: dict[str, str]) -> None: ...   # always on ref "main"
    def list_runs_since(self, date: str) -> list[Run]: ...                                 # date "YYYY-MM-DD"; runs created on or after it
    def search_open_prs_with_body(self, text: str) -> list[PullRef]: ...
    def list_labels(self) -> list[dict]: ...                                               # {"name", "color", "description"}
    def create_label(self, name: str, color: str, description: str) -> None: ...
    def update_label(self, name: str, color: str, description: str) -> None: ...

Runner = Callable[[list[str], str | None], str]   # (argv after "gh", stdin text or None) -> stdout; raises GhError
class GhCli:                                       # implements GitHub
    def __init__(self, repo: str, runner: Runner = subprocess_runner) -> None: ...
```

### C4. `fakes.py` (EF-03)

`FakeGitHub` implements every C3 method in memory, plus these helpers for tests:

```python
class FakeGitHub:
    bot_login = "factory[bot]"
    now_iso = "2026-12-12T12:00:00Z"   # timestamp the fake stamps on its own label events and comments
    def __init__(self, repo: str = "owner/repo") -> None: ...
    issues: dict[int, Issue]; comments: dict[int, list[Comment]]; events: dict[int, list[LabelEvent]]
    runs: list[Run]; prs: list[PullRef]; labels: dict[str, dict]
    calls: list[tuple]                 # every write, in order: ("add_labels", n, [..]), ("remove_label", n, l),
                                       # ("comment", n, body), ("close_issue", n), ("dispatch", file, inputs),
                                       # ("create_label", name), ("update_label", name)
    fail_dispatch: bool = False        # dispatch_workflow raises GhError("dispatch failed", status=422)
    fail_on: str | None = None         # the name of a write method that raises GhError("boom", status=500)
    def add_issue(self, number, title="t", body="", labels=(), author="someone", state="open") -> Issue: ...
    def add_event(self, number, label, actor, actor_type="User", event="labeled", at="2026-12-12T11:00:00Z") -> None: ...
    def add_run(self, workflow_name, display_title, status="completed", conclusion="success",
                created_at="2026-12-12T10:00:00Z") -> Run: ...
    def add_pr(self, number, body, head_ref="factory/1-x") -> None: ...
    def labels_of(self, number) -> set[str]: ...
    def comments_of(self, number) -> list[str]: ...        # bodies, oldest first
```

`add_labels` and `remove_label` update the issue's labels (`dataclasses.replace`) and append a `LabelEvent` by `bot_login` with `actor_type="Bot"` at `now_iso`. The fake records a write exactly when `gh.GhCli` would send one (A16): `add_labels` with a non-empty list records `("add_labels", n, list(labels))` even when the issue already has every label, and appends events only for the labels that were new; an empty list records nothing. `remove_label` records its call whether or not the label is present, and on an unknown issue it records the call and returns without raising (`GhCli` swallows that 404 too). `add_labels`, `comment` and `close_issue` on an unknown issue raise `GhError(status=404)`, as GitHub does. `list_runs_since` filters on `created_at[:10] >= date`. `search_open_prs_with_body` returns every PR whose body contains the text.

### C5. `escalate.py` (EF-03)

```python
KINDS = {"human": "factory:needs-human", "owner": "factory:needs-owner", "uat": "factory:needs-uat"}
DISPATCHER_HEADER = "### Factory: Dispatcher"
def render(kind: str, why: str, check: str, resume: str | None = None, run_url: str = "") -> str
def escalate(gh, number: int, kind: str, why: str, check: str, resume: str | None = None, run_url: str = "") -> None
def is_escalated(labels) -> bool          # True if any KINDS value is in labels
def say(gh, number: int, text: str) -> None   # comments DISPATCHER_HEADER + "\n\n" + text
```

`escalate` does, in order: remove `factory:active`, remove `factory:paused-quota`, add `KINDS[kind]`, comment `render(...)`. **No other module contains the text `factory:needs-`** (a test enforces it). `render` output, exactly:

```text
### Factory: needs a human

**Why it stopped:** <why>

**What to check:** <check>

**To resume:** <resume, or the default line for the kind (below)>

Run: <run_url>            (this line and the blank line before it only when run_url is set)
```

The title words are `needs a human`, `needs the owner`, `needs a UAT` for `human`, `owner`, `uat`. An unknown kind, or an empty `why` or `check`, raises ValueError.

The default resume line names the label that kind sets (EF-03 ruling 1, [amendments A16](amendments.md#a16-ef-03-ruling-1-resume-line-and-fake-fidelity)). It is built as `f"{_RESUME_STEP[kind]}, remove the `{KINDS[kind]}` label, then add `factory:go` again."` with `_RESUME_STEP = {"human": "Fix the cause", "owner": "Record the owner's decision in a comment", "uat": "Run the UAT and post its result in a comment"}`, so the three lines are, exactly:

| Kind | Default resume line |
|---|---|
| `human` | Fix the cause, remove the `factory:needs-human` label, then add `factory:go` again. |
| `owner` | Record the owner's decision in a comment, remove the `factory:needs-owner` label, then add `factory:go` again. |
| `uat` | Run the UAT and post its result in a comment, remove the `factory:needs-uat` label, then add `factory:go` again. |

### C6. Labels and the state machine

`labels.json` (EF-01) is a JSON array of `{"name", "color", "description"}`:

| Label | Colour | Meaning | Set by |
|---|---|---|---|
| `factory:go` | `0e8a16` | Admit this issue (owner only) | an admitter |
| `factory:active` | `5319e7` | Holds one of the concurrent runs; a stage is running | admit; removed by apply, release, sweep, escalate |
| `factory:triaged` | `c5def5` | Triage has run (the Triage stage marker) | apply |
| `factory:research` | `1d76db` | A research probe is requested (workstation tier) | apply (from Triage's proposal) |
| `factory:researched` | `c5def5` | The research tier has run (its stage marker) | apply |
| `factory:usage` | `ededed` | The factory's usage ledger issue; never admitted | the owner (M8) |
| `factory:blocked` | `bfd4f2` | P0/P1: a `Blocked by: #n` issue is still open. From EF-56: a mirror of an open native blocker | admit; from EF-56 the scheduler |
| `factory:paused-quota` | `fbca04` | The usage limit was hit; the factory retries for 24 h | apply; removed by admit or escalate |
| `factory:needs-human` | `d93f0b` | Stopped; the comment says why | escalate only |
| `factory:needs-owner` | `b60205` | Waits for an owner decision | escalate only |
| `factory:needs-uat` | `e99695` | Waits for a UAT | escalate only |
| `size:S`, `size:M`, `size:L`, `size:XL` | `ededed` | Triage's size estimate | apply (from the proposal) |
| `risk:R0` `risk:R1` `risk:R2` `risk:R3` | `0e8a16` `fbca04` `d93f0b` `b60205` | Triage's risk class | apply |
| `affects:<area>` | `bfdadc` | Subsystem touched | apply |

The 16 `affects:` areas: `combat`, `items`, `missions`, `movement`, `npc-ai`, `social`, `minigame`, `aoi`, `network-auth`, `wire`, `db-seeds`, `launcher`, `lab`, `tools-ci`, `docs`, `windows`. Descriptions: one plain sentence each, at most 100 characters.

State machine: Queued (`factory:go`) → admit → Active (`factory:active`) → apply → Triaged (`factory:triaged`, run finished, `factory:active` removed); from wave 4, Triaged plus `factory:research` → admit → Active → apply → `factory:researched`; or → Paused (`factory:paused-quota`) → admit retries → Active; or → Stopped (one of the three `escalate.KINDS` labels; `factory:needs-human` unless a gate asked for the owner or a UAT). Resume from Stopped (D-EF16): do what the comment's **To resume** line says, remove that same label, add `factory:go`.

### C7. `stages.json` (EF-01)

```json
[
  {
    "key": "triage",
    "name": "Triage",
    "workflow": "factory-triage.yml",
    "marker": "factory:triaged",
    "model": "claude-haiku-5-5",
    "max_turns": 20,
    "timeout_minutes": 10,
    "tools": ["Read", "Grep", "Glob"],
    "enabled": true
  }
]
```

This is the wave 1 file. EF-24 changes `workflow` to `factory-triage.lock.yml`. EF-33 appends `{"key": "research", "name": "Research", "workflow": "factory-research.yml", "marker": "factory:researched", "model": "claude-opus-5-5", "max_turns": 60, "timeout_minutes": 60, "tools": [], "enabled": true, "auto": false, "writes": false}`.

### C8. Comment and marker formats

- Dispatcher comments: `escalate.say` (header `### Factory: Dispatcher`).
- Stopped comments: `escalate.render` (C5).
- Stage comments: start `### Factory: <Stage name>`, then the agent's body, then a blank line, the marker `<!-- factory:marker stage=<key> run=<run id> -->`, a newline and the footer `<sub>Factory <Stage name> · [run](<run url>) · <aic> AI credits (notional on a subscription)</sub>`. When the proposal has non-empty `paths`, the line `<!-- factory:paths <comma-joined paths> -->` follows the marker line (C11 reads it).
- Every `@` that starts a mention in agent text becomes `@` + U+200B (zero-width space), so nobody is notified.

### C9. Context, proposals and outcome files

`prepare` writes `factory-context/` (EF-07): `issue.json` `{"number", "title", "body", "labels", "author"}`; `comments.json` (list of `{"author", "association", "created_at", "body"}`); `open-issues.json` (list of `{"number", "title"}`); `meta.json` `{"schema": CONTEXT_SCHEMA, "stage", "issue", "repo", "run_url", "truncated", "prepared_at"}`.

`factory-out/` holds `proposals.json` and `outcome.json`. The stub (EF-07) writes them in the dry run; from wave 3, `finish` (EF-22) writes them from gh aw's agent output, and the research runner (EF-30) writes them on the workstation. `apply` reads only these two files.

```json
{"schema": "cimmeria-factory-proposals/1", "stage": "triage",
 "comment": "### Factory: Triage\n\n...", "labels_add": ["size:S", "risk:R0", "affects:docs"],
 "labels_remove": [], "noop": false, "paths": ["tools/factory/"]}
```

```json
{"schema": "cimmeria-factory-outcome/1", "outcome": "success", "summary": "one line", "aic": 12}
```

`outcome` is one of `success`, `quota`, `error`. `aic` is gh aw's AI-credit count for the run (an int, 0 when unknown). `paths` is optional (EF-08). Wave 4 adds the optional proposal key `research` (EF-31; Triage only).

### C11. Path claims (EF-29)

An issue's claim is the `paths` list in the latest `<!-- factory:paths a,b -->` line in a comment by `settings.bot_login`. No claim means the issue claims everything. Two claims overlap when one entry is a prefix of another (`crates/wire/` and `crates/wire/src/x.rs`). Admit starts a stage with `writes: true` only if its issue's claim overlaps no other active issue whose current stage also writes. Read-only stages (Triage, Research) never conflict. Separately, at most one Research run is active at a time, because the lab, the debugger and the Ghidra project are single (EF-32).

### C10. Workflow facts every YAML packet uses

- Third-party actions, pinned (the only versions allowed):
  - `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1`, always `with: persist-credentials: false`;
  - `actions/create-github-app-token@64ab729a6294000f5aa4a4bc0b73d1f32bc45510 # v3.3.0`, with `client-id: ${{ vars.FACTORY_APP_CLIENT_ID }}` and `private-key: ${{ secrets.FACTORY_APP_PRIVATE_KEY }}`, step `id: app`;
  - `actions/upload-artifact@043fb46d1a93c77aae656e7c1c64a875d1fc6a0a # v7`;
  - `actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8`.
- `runs-on: ubuntu-latest` for every factory job you write. The gh aw lock's own jobs are whatever `gh aw compile` emits (GitHub-hosted). The only self-hosted job in the campaign is `factory-research.yml`'s `agent` job, on `[self-hosted, Windows, cimmeria-lab]` (EF-33); a test fails on any other self-hosted label. Every job has `timeout-minutes`.
- Top-level `permissions: {}`; each job grants `contents: read` only. Writes go through the App token in `GH_TOKEN`.
- **No `${{ }}` inside a `run:` block.** Pass every value through `env:`.
- Run the CLI as `python3 tools/factory/factory.py <command> ...`.
- Workflow names: `Factory: Dispatcher`, `Factory: Triage` (`run-name: "Factory: Triage #${{ inputs.issue }}"`), `Factory: Research` (wave 4, same run-name shape), `factory checks`.
- Repo variables: `FACTORY_ENABLED`, `FACTORY_MAX_CONCURRENT`, `FACTORY_DAILY_RUNS`, `FACTORY_ADMITTERS`, `FACTORY_DRY_RUN`, `FACTORY_APP_CLIENT_ID`, `FACTORY_BOT_LOGIN` (the App's `<slug>[bot]`), and from wave 4 `FACTORY_QUOTA_5H`, `FACTORY_QUOTA_7D`, `FACTORY_QUOTA_PAUSE_PCT`, `FACTORY_QUOTA_DEFAULT_AIC`. Secrets: `FACTORY_APP_PRIVATE_KEY` (repo) and `ANTHROPIC_API_KEY` (repo, holding the subscription token; read only by the gh aw lock, never named in a file you write). `CLAUDE_CODE_OAUTH_TOKEN` appears in no factory file.
- `FACTORY_BOT_LOGIN: ${{ steps.app.outputs.app-slug }}[bot]` and `FACTORY_RUN_URL: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}` in each step that runs the CLI with the App token.

## Wave 1

### EF-01. Config, CLI and config files

- **Type:** script + config files + workflow YAML (`factory-checks.yml`). **Agent:** packet-coder. **Host:** windows.
- **Branch / worktree:** `ef/EF-01-config-cli` / `ef-01`, from `main`.
- **Contract:** C1, C2, C6, C7, C10, and **[amendments A2](amendments.md#a2-ef-01-config-cli-and-config-files)** (part of this spec).
- **New files:** `tools/factory/factory.py`, `tools/factory/config.py`, `tools/factory/test_config.py`, `tools/factory/test_factory_cli.py`, `tools/factory/README.md`, `.github/factory/labels.json`, `.github/factory/stages.json`, `.github/factory/owner-gated-paths.txt`, `.github/factory/forbidden-paths.txt`, `.github/workflows/factory-checks.yml`.
- **Edited files (one line each):**
  - `.gitattributes`: after the line `.github/actions/**/*.yml text eol=lf`, add three lines: `.github/factory/** text eol=lf`, `.github/workflows/*.md text eol=lf`, `.github/workflows/*.lock.yml linguist-generated=true`.
  - `tools/docs-gen/tools_catalog.toml`: in the group `Build, CI, worktrees and PRs`, after `"tools/ci-runners/*",` add `    "tools/factory/*",`.
  - `tools/token-profile/campaigns.json`: after the `"dialog-ui-redesign"` entry, add `"event-factory": {"prefixes": ["ef/"]},` in the same style as its neighbours.

Steps:

1. `config.py`: exactly C2. Read JSON with `encoding="utf-8"`.
2. `factory.py`: module docstring `"""Event factory CLI: the Dispatcher and stage helpers that the Factory workflows run."""` (the tools catalog shows this line). Shape:

   ```python
   COMMANDS: dict[str, tuple[str, str]] = {"route": ("dispatcher_route", "run"), ...}   # the twelve C1 rows + the three in amendments A2 (and CLIENTS)
   NEEDS_GH = {"route", "admit", "release", "sweep", "close", "sync-labels", "prepare", "apply"}
   def build_parser() -> argparse.ArgumentParser          # one subparser per command, arguments exactly as C1; ints use type=int
   def main(argv=None, env=None, gh=None) -> int:
       # parse; settings = config.load_settings(os.environ if env is None else env)
       # import the module with importlib; ModuleNotFoundError whose .name is that module -> the C1 not-implemented line, return 2
       # if gh is None and command in NEEDS_GH: import gh as ghmod (same not-implemented handling, command=gh); gh = ghmod.GhCli(settings.repo)
       # return getattr(module, function)(args, gh, settings)
   if __name__ == "__main__":
       sys.exit(main())
   ```

3. `.github/factory/labels.json` and `stages.json`: exactly C6 and C7, two-space indent, trailing newline.
4. `owner-gated-paths.txt`: a two-line `#` header ("Paths whose change needs an owner decision on record (design.md § 5.6, D-EF5). Read by the Triage prompt; enforced on diffs from P3."), then one path per line: `crates/mercury/`, `crates/wire/`, `crates/defs/`, `crates/auth/`, `crates/patch-wire/`, `crates/patchset/`, `crates/client-*/`, `docs/protocol/`, then the comment line `# Entity definition sources: the owner names the path under D-EF5.`
5. `forbidden-paths.txt`: a `#` header ("Paths a factory diff may never touch (design.md § 5.6). Enforced from P3."), then `.github/`, `tools/ci-runners/`, `db/scripts/`, `game/`, `external/`, `docs/gap-analysis*`, `docs/project-status.md`, `.claude/settings*.json`, `.claude/hooks/`.
6. `factory-checks.yml` (LF):

   ```yaml
   name: factory checks
   on:
     pull_request:
       paths:
         - "tools/factory/**"
         - ".github/factory/**"
         - ".github/workflows/factory-*.yml"
         - ".github/workflows/factory-*.md"
     push:
       branches: [main]
       paths:
         - "tools/factory/**"
         - ".github/factory/**"
         - ".github/workflows/factory-*.yml"
         - ".github/workflows/factory-*.md"
   permissions:
     contents: read
   concurrency: {group: "factory-checks-${{ github.ref }}", cancel-in-progress: true}
   jobs:
     test:
       name: factory checks
       runs-on: ubuntu-latest
       timeout-minutes: 10
       steps:
         - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
           with:
             persist-credentials: false
         - name: Factory unit and workflow tests
           run: |
             set -euo pipefail
             python3 -m venv "$RUNNER_TEMP/venv"
             "$RUNNER_TEMP/venv/bin/pip" install --quiet PyYAML==6.0.3
             "$RUNNER_TEMP/venv/bin/python" -m unittest discover -s tools/factory -p "test_*.py" -v
   ```

   Write the path list out twice, as shown; don't use YAML anchors.
7. `tools/factory/README.md` (LF, about 30 lines): what the factory is (one paragraph), the entry point `python tools/factory/factory.py <command>`, the C1 command table (command and one-line purpose), how to run the tests (rule 2), and "Design and decisions: [design note](../../docs/analysis/event-factory/design.md)". EF-13 adds the runbook link.

Tests:

- `test_config.py`:
  - `load_settings` table: `FACTORY_ENABLED` `"true"`, `" TRUE "` → True and `"yes"`, `""`, missing → False; `FACTORY_MAX_CONCURRENT` missing → 5, `""` → 5, `"2"` → 2, `"abc"` → 0, `"-1"` → 0; `FACTORY_DAILY_RUNS` missing → 20; quota defaults 200, 2000, 80, 10, and `FACTORY_QUOTA_PAUSE_PCT` `"150"` → 100, `"0"` → 1; `GITHUB_ACTOR` `" Alice "` → `"alice"`; `FACTORY_ADMITTERS` `" Alice, ,BOB "` → `{"alice", "bob"}`; `FACTORY_DRY_RUN` `"TRUE"` → `"true"`, `"fail"` → `"fail"`, `"no"` → `""`.
  - `load_stages` on the real `.github/factory/stages.json` returns one stage: key `triage`, `workflow_name == "Factory: Triage"`, `display_title(7) == "Factory: Triage #7"`, tools `("Read", "Grep", "Glob")`.
  - `load_stages` on the real file: `auto is True`, `writes is False`. On a temp file with `"model": "Haiku 5"` raises ValueError; with `"max_turns": 0` raises ValueError; with `"auto": "no"` raises ValueError; with `"workflow": "factory-triage.lock.yml"` loads.
  - `load_labels` on the real file: names are unique, and all of `factory:go`, `factory:active`, `factory:triaged`, `factory:research`, `factory:researched`, `factory:usage`, `factory:blocked`, `factory:paused-quota`, the three `factory:needs-*` labels, four `size:`, four `risk:` and 16 `affects:` labels, and `factory:breaker` ([amendments A2](amendments.md#a2-ef-01-config-cli-and-config-files)), are present (36 in total).
  - `load_path_list` drops blank and `#` lines from both path files and keeps `crates/wire/` and `db/scripts/`.
  - `write_output` appends `proceed=true\n` to a temp file named by `GITHUB_OUTPUT`, and does nothing when it is unset.
- `test_factory_cli.py`:
  - each of the fifteen commands (C1 plus amendments A2, with `admit --generation`) parses with its arguments (one assertion each);
  - with `unittest.mock.patch.dict(sys.modules, {"dispatcher_admit": fake})`, where `fake.run` records its arguments, `main(["admit", "--event-issue", "5"], env={}, gh=sentinel)` returns `fake.run`'s value and passes `args.event_issue == 5`, the sentinel and a `Settings`;
  - a command whose module is missing (patch `importlib.import_module` to raise `ModuleNotFoundError(name=<module>)`) prints a last line starting `status=error reason=not-implemented` and returns 2.
- Revert proof: the tests import `config` and `factory`, so they fail with the change reverted, and the label-count and settings-table assertions fail on any drift from C2 and C6.

Checks, in order:

1. `python -m unittest discover -s tools/factory -p "test_*.py" -v` → OK.
2. `python -c "import json,sys;[json.load(open(p,encoding='utf-8')) for p in sys.argv[1:]]" .github/factory/labels.json .github/factory/stages.json tools/token-profile/campaigns.json`
3. `python -c "import yaml,sys;yaml.safe_load(open(sys.argv[1],encoding='utf-8'))" .github/workflows/factory-checks.yml`
4. `python -m unittest discover -s tools/token-profile -p "test_*.py"` → OK (campaigns.json is still valid).

- **Doc rows:** "Add a script under `tools/`": done by the docstring, the catalog rule and the README. No regenerated block is committed.
- **Commit subject:** `feat(factory): add config, CLI and factory config files (EF-01)`

### EF-02. GitHub client (`gh.py`)

- **Type:** script. **Agent:** packet-coder. **Host:** windows.
- **Branch / worktree:** `ef/EF-02-gh-client` / `ef-02`, from `main`.
- **Contract:** C3.
- **New files:** `tools/factory/gh.py`, `tools/factory/test_gh.py`.

Steps:

1. The five dataclasses of C3, each with a `@classmethod from_api(cls, d: dict)`:
   - `Issue`: `number`, `title`, `body or ""`, `state`, label names in API order, `user.login`, `is_pr = "pull_request" in d`.
   - `Comment`: `id`, `user.login`, `author_association`, `body or ""`, `created_at`.
   - `LabelEvent`: `event`, `label.name`, `actor.login` (`"ghost"` when `actor` is null), `actor.type` (default `"User"`), `created_at`.
   - `Run`: `id`, `name` → `workflow_name`, `display_title`, `status`, `conclusion`, `created_at`, `html_url`.
   - `PullRef`: `number`, `body or ""`, head ref `""` (search results carry none).
2. `GhError(RuntimeError)` with `__init__(self, message: str, status: int | None = None)`. `subprocess_runner(argv, stdin)` runs `["gh", *argv]` with `input=stdin, capture_output=True, text=True, encoding="utf-8"`. On a non-zero exit it raises `GhError(stderr.strip(), status)`, where `status` is the first `HTTP (\d{3})` match in stderr, else None.
3. `parse_time`: `datetime.fromisoformat(s.replace("Z", "+00:00"))`.
4. `GhCli`: `R = f"repos/{repo}"`. A private `_json(argv, stdin=None)` runs the runner and `json.loads` the output (an empty string becomes None). A private `_pages(path)` runs `["api", "--paginate", "--slurp", path]` and returns the list of pages. Exact argv per method:

   | Method | argv (after `gh`) | stdin |
   |---|---|---|
   | `get_issue(n)` | `api R/issues/n` | none |
   | `list_issues(label, limit)` | `_pages("R/issues?state=open&per_page=100" + "&labels=" + quote(label, safe=""))`; no `&labels=` when label is None. Flatten, drop PRs, sort by number, cut to `limit` | none |
   | `list_comments(n)` | `_pages("R/issues/n/comments?per_page=100")` | none |
   | `label_events(n)` | `_pages("R/issues/n/events?per_page=100")`; keep `event` in `labeled`/`unlabeled` | none |
   | `add_labels(n, labels)` | `api -X POST R/issues/n/labels --input -` (no call when the list is empty) | `{"labels": labels}` |
   | `remove_label(n, label)` | `api -X DELETE R/issues/n/labels/<quote(label, safe="")>`; swallow `GhError` with status 404 | none |
   | `comment(n, body)` | `api -X POST R/issues/n/comments --input -` | `{"body": body}` |
   | `close_issue(n, reason)` | `api -X PATCH R/issues/n --input -` | `{"state": "closed", "state_reason": reason}` |
   | `dispatch_workflow(file, inputs)` | `api -X POST R/actions/workflows/<file>/dispatches --input -` | `{"ref": "main", "inputs": inputs}` |
   | `list_runs_since(date)` | `_pages("R/actions/runs?per_page=100&created=%3E%3D" + date)`; flatten each page's `workflow_runs` | none |
   | `search_open_prs_with_body(text)` | `api -X GET search/issues -f q=repo:<repo> is:pr is:open in:body "<text>"` (one argv element after `-f`); map `items` | none |
   | `list_labels()` | `_pages("R/labels?per_page=100")`; flatten to `{"name", "color", "description" or ""}` | none |
   | `create_label(...)` | `api -X POST R/labels --input -` | `{"name", "color", "description"}` |
   | `update_label(...)` | `api -X PATCH R/labels/<quote(name, safe="")> --input -` | `{"new_name": name, "color", "description"}` |

   Every stdin payload is `json.dumps(payload)`.
5. No retries or sleeps. A caller that gets `GhError` decides what to do.

Tests (`test_gh.py`, unit, with a recording runner `FakeRunner(responses)` that stores `(argv, stdin)` and returns queued strings or raises queued `GhError`s):

- `get_issue` argv, and `from_api` maps a PR item to `is_pr=True`;
- `list_issues("factory:go")` argv contains `labels=factory%3Ago`, two slurped pages flatten, a PR item is dropped, and the result is sorted;
- `add_labels(3, [])` makes no call; `add_labels(3, ["a"])` sends `{"labels": ["a"]}` on stdin;
- `remove_label` swallows a 404 and re-raises a 500;
- `dispatch_workflow` sends `ref` `main` and the inputs;
- `list_runs_since("2026-12-12")` argv ends with `created=%3E%3D2026-12-12` and flattens `workflow_runs` across pages;
- `label_events` drops a `commented` event and maps a null actor to `ghost`;
- `search_open_prs_with_body` argv has `-X GET` and the quoted phrase;
- `subprocess_runner` error parsing: monkeypatch `subprocess.run` to return returncode 1 with stderr `gh: Not Found (HTTP 404)`, and assert `GhError.status == 404`;
- `parse_time("2026-12-12T10:00:00Z").tzinfo` is UTC.

Revert proof: each test asserts an exact argv or payload, so changing or removing a method fails it.

Checks: rule 2 → OK.

- **Doc rows:** none (library module, no `__main__`).
- **Commit subject:** `feat(factory): add the gh CLI client and GitHub dataclasses (EF-02)`

### EF-03. Fake GitHub and escalation

- **Type:** script. **Agent:** packet-coder. **Host:** windows.
- **Branch / worktree:** `ef/EF-03-fakes-escalate` / `ef-03`, starts from EF-02's reviewed head.
- **Contract:** C3, C4, C5.
- **New files:** `tools/factory/fakes.py`, `tools/factory/escalate.py`, `tools/factory/test_fakes.py`, `tools/factory/test_escalate.py`.

Steps:

1. `fakes.py`: exactly C4. Implementation notes:
   - `get_issue` raises `GhError("not found", status=404)` for an unknown number.
   - `list_issues(label=None, limit=300)`: open issues (not `is_pr`) carrying `label` (or all when None), ascending, cut to `limit`.
   - `comment` appends `Comment(id=len+1, author=bot_login, association="NONE", body=body, created_at=now_iso)`.
   - `add_labels` and `remove_label` record calls as C4 says (A16): a non-empty `add_labels` always records one call with the labels as passed, and adds events only for new labels; `remove_label` always records, and is a silent no-op on an absent label or an unknown issue.
   - `fail_on`: at the start of every write method, `if self.fail_on == "<method name>": raise GhError("boom", status=500)`.
   - `list_labels` returns `list(self.labels.values())`. `create_label` and `update_label` write `self.labels[name]`.
2. `escalate.py`: exactly C5. `render` strips `why` and `check`. `say` posts `f"{DISPATCHER_HEADER}\n\n{text.strip()}"`.

Tests:

- `test_fakes.py`: `add_labels` then `remove_label` update `labels_of` and append Bot label events; `list_issues("factory:go")` filters and sorts; `fail_dispatch` raises `GhError` with status 422; `fail_on="comment"` raises on `comment` only; `list_runs_since` filters by date; re-adding a label the issue has records `("add_labels", 1, ["factory:go"])` and appends no event; `remove_label` on an unknown issue records the call and does not raise, while `comment` on an unknown issue raises 404.
- `test_escalate.py`:
  - `render("human", "w", "c")` equals the exact C5 text with the default resume line and no `Run:` line; with `run_url="https://x/1"` it ends `\n\nRun: https://x/1`; `render("owner", ...)` starts `### Factory: needs the owner`; `render("owner", "w", "c")` and `render("uat", "w", "c")` each equal the exact C5 text with that kind's default resume line;
  - `escalate` on an issue holding `factory:active` and `factory:paused-quota` leaves `factory:needs-human` only, and `fake.calls` shows remove, remove, add, comment in that order;
  - an unknown kind, an empty `why` and an empty `check` each raise ValueError;
  - `is_escalated({"factory:needs-uat"})` is True, and False for `{"factory:go"}`;
  - `say` posts a body starting `### Factory: Dispatcher\n\n`;
  - **guard test** `test_only_escalate_writes_needs_labels`: for every `tools/factory/*.py` except `escalate.py` and `test_*.py`, and every `.github/workflows/factory-*.yml` that exists, the text does not contain `factory:needs-`. This fails if any later module writes a needs label directly.

Revert proof: removing either module fails the imports. Reordering `escalate`'s calls fails the order assertion.

Checks: rule 2 → OK.

- **Doc rows:** none.
- **Commit subject:** `feat(factory): add the fake GitHub and the escalation helper (EF-03)`

### EF-04. Admit

- **Type:** script. **Agent:** packet-coder. **Host:** windows.
- **Branch / worktree:** `ef/EF-04-admit` / `ef-04`, starts from `ef-w1` with EF-01..03 merged.
- **Contract:** C1, C2, C4, C5, C6, and [amendments A3](amendments.md#a3-ef-04-admit).
- **New files:** `tools/factory/dispatcher_admit.py`, `tools/factory/test_dispatcher_admit.py`.

`run(args, gh, settings, now=None) -> int`. `now = now or datetime.now(timezone.utc)`. `stages = config.load_stages(settings.config_dir)`. `event_issue = getattr(args, "event_issue", None)`.

1. If not `settings.enabled`: print `status=skip reason=disabled`, return 0. No GitHub calls.
2. `active = gh.list_issues(ACTIVE)`; `free = settings.max_concurrent - len(active)`. Today is `now.date().isoformat()`. Count `used` = the runs from `gh.list_runs_since(today)` whose `workflow_name` is one of `{s.workflow_name for s in stages}` and whose `created_at[:10] == today`. `budget = settings.daily_runs - used`.
3. Candidates: `gh.list_issues(PAUSED)`, then the issues from `gh.list_issues(GO)` that aren't already listed. Drop any that carry `ACTIVE` or `USAGE`. Keep the order (ascending within each group).
4. For each candidate, stop the loop when `free <= 0` or `budget <= 0` or `settings.max_concurrent <= 0`. Otherwise:
   1. **Go checks** (only when the issue has `GO` and not `PAUSED`):
      - if `escalate.is_escalated(labels)`: `label` = the first value of `escalate.KINDS` (dict order) that is in `labels`; remove `GO`, `say` f"This issue is waiting on a person: it carries `{label}`. Remove that label first, then add `factory:go` again.", skip. Never type the text `factory:needs-` in `dispatcher_admit.py`; EF-03's guard test fails on it (A16);
      - `last` = the last `label_events` entry with `event == "labeled"` and `label == GO`. If `last` is None, or `last.actor_type == "Bot"`, or `last.actor.lower() not in settings.admitters`: remove `GO`, `say` "Only a factory admitter can start the factory on an issue, so `factory:go` was removed.", skip.
   2. **Paused expiry** (only when the issue has `PAUSED`): `t` is the last `labeled` event for `PAUSED`. If `now - parse_time(t.created_at) > timedelta(hours=24)`: `escalate(gh, n, "human", why="The subscription usage limit stayed reached for 24 hours.", check="The owner's Claude usage, FACTORY_MAX_CONCURRENT and the quota settings.")`, skip.
   3. **Blockers**: numbers from `re.findall(r"(?im)^\s*blocked by:\s*#(\d+)\b", body)`. A blocker is open when `gh.get_issue(b).state == "open"`. If any is open: unless the issue already has `BLOCKED`, add `BLOCKED` and `say` f"Waiting for #{b} to close before starting." (the first open blocker); skip. If none is open and the issue has `BLOCKED`, remove `BLOCKED`.
   4. **Stage**: the first `s` in `stages` with `s.enabled and s.auto` and `s.marker not in labels`. None: remove `GO` and `PAUSED`, `say` "Every enabled factory stage has already run on this issue, so there is nothing to start.", skip.
   5. **Admit**: `add_labels(n, [ACTIVE])`, remove `GO`, remove `PAUSED`, then `gh.dispatch_workflow(stage.workflow, {"issue": str(n), "generation": str(getattr(args, "generation", 0) or 0)})` (A3). On `GhError as e`: `escalate(gh, n, "human", why=f"Starting {stage.workflow_name} failed: {e}"[:300], check="The factory App's Actions permission, and that the workflow file exists on main.")`, then continue to the next candidate. On success: `say` f"Started **{stage.name}**. Runs: https://github.com/{settings.repo}/actions/workflows/{stage.workflow}", record `n`, `free -= 1`, `budget -= 1`.
5. **Feedback for the event issue.** If `event_issue` was not admitted, and `gh.get_issue(event_issue)` still has `GO`, pick the first true reason: `settings.max_concurrent <= 0` → "the factory is paused"; `free <= 0` → f"all {settings.max_concurrent} concurrent run(s) are busy"; `budget <= 0` → f"today's cap of {settings.daily_runs} runs is reached (it resets at 00:00 UTC)"; else "other issues are ahead of it". Then `say` f"Queued: {reason}. It starts by itself when a run finishes; the Dispatcher also checks hourly."
6. Print `status=ok admitted=<comma list or -> free=<free> budget=<budget>`, return 0.

Tests (`test_dispatcher_admit.py`). Use `FakeGitHub`, settings from `config.load_settings({"FACTORY_ENABLED": "true", "FACTORY_ADMITTERS": "alice", "GITHUB_REPOSITORY": "owner/repo"})` (override per test), the real stages file, `now = datetime(2026, 12, 12, 12, 0, tzinfo=timezone.utc)`, and `argparse.Namespace(event_issue=...)`. One test each:

1. disabled → `fake.calls == []` and the status line says `reason=disabled`;
2. an admitter's `go` on #5 with `generation=1` → `("dispatch", "factory-triage.yml", {"issue": "5", "generation": "1"})` is in the calls, the labels are `factory:active` and not `factory:go`, and the last comment starts `### Factory: Dispatcher` and contains `Started **Triage**`;
3. `go` by `mallory` → `go` removed, no dispatch, refusal comment;
4. `go` by `alice` with `actor_type="Bot"` → refused;
5. `FACTORY_MAX_CONCURRENT=1` and another issue already active → no dispatch; the event issue gets a `Queued:` comment containing `all 1 concurrent run(s) are busy`; with the default (5) and one active issue → dispatched;
6. daily cap: `FACTORY_DAILY_RUNS=1` and one `Factory: Triage` run today → no dispatch, `Queued:` with `cap`; then the same with only a `Factory: Dispatcher` run today → dispatched;
7. `Blocked by: #2` with #2 open → `factory:blocked` added once with the "Waiting for #2" comment and no dispatch; on a second call no new comment; after #2 is closed → `factory:blocked` removed and dispatched (P0/P1 only: EF-56 swaps this for the native query, [amendments A3](amendments.md#a3-ef-04-admit); dispatch inputs carry `generation`);
8. the issue already has `factory:triaged` → `go` removed, "Every enabled factory stage" comment, no dispatch;
9. `paused-quota` labelled 25 h before `now` → `factory:needs-human`, no dispatch;
10. `FACTORY_MAX_CONCURRENT=1`, `paused-quota` #9 labelled 1 h ago, and an admitter's `go` on #3 → #9 is dispatched first, and #3 stays queued;
11. `fail_dispatch` → `factory:needs-human`, no `factory:active`;
12. `go` plus `factory:needs-human` → `go` removed, waiting-on-a-person comment that contains `` `factory:needs-human` ``; the same with `factory:needs-owner` names `` `factory:needs-owner` ``;
13. `FACTORY_MAX_CONCURRENT=0` with event issue #5 → `Queued: the factory is paused`, no dispatch;
14. an issue carrying `factory:go` and `factory:usage` → never dispatched, no comment;
15. a temp stages file whose only stage has `"auto": false` → `go` removed, "Every enabled factory stage" comment, no dispatch.

Revert proof: every test asserts the calls or labels that `run` produces, so a missing module or a dropped check fails it.

Checks: rule 2 → OK.

- **Doc rows:** none (EF-13 documents the behaviour).
- **Commit subject:** `feat(factory): admit issues with owner-only admission, a concurrency limit and a daily cap (EF-04)`

### EF-05. Release and sweep

- **Type:** script. **Agent:** packet-coder. **Host:** windows.
- **Branch / worktree:** `ef/EF-05-release-sweep` / `ef-05`, starts from `ef-w1` with EF-01..03 merged.
- **Contract:** C1, C2, C4, C5.
- **New files:** `tools/factory/dispatcher_release.py`, `tools/factory/test_dispatcher_release.py`.

`run_release(args, gh, settings, now=None) -> int`. Neither function checks `settings.enabled`: they must work during a Stop.

1. `m = re.fullmatch(r"Factory: ([A-Za-z][A-Za-z ]*) #(\d+)(?: g\d{1,3})?", args.title.strip())` (the ` g<k>` suffix is the generation, A4). No match: print `status=skip reason=title`, return 0.
2. `stage` = the stage whose `name == m.group(1)`. None: `status=skip reason=stage`, return 0.
3. `issue = gh.get_issue(n)`. If `ACTIVE not in issue.labels`: `status=ok released=- reason=not-active`, return 0 (apply already finished the run).
4. If `args.conclusion == "success"` (D-EF17): `escalate(gh, n, "human", why=f"{stage.workflow_name} finished green but did not record a result on this issue.", check="The apply job's log in the run.", run_url=args.run_url)`.
5. Otherwise: `escalate(gh, n, "human", why=f"{stage.workflow_name} ended with conclusion `{args.conclusion}`.", check="The failed job in the run log. For a timeout, the stage's turn and minute budget in .github/factory/stages.json.", run_url=args.run_url)`.
6. Print `status=ok released=<n>`, return 0.

`run_sweep(args, gh, settings, now=None) -> int`:

1. `active = gh.list_issues(ACTIVE)`. None: `status=ok swept=-`, return 0.
2. `runs = gh.list_runs_since((now - timedelta(days=1)).date().isoformat())`. `live = {re.sub(r" g\d{1,3}$", "", r.display_title) for r in runs if r.status in {"queued", "in_progress", "waiting", "requested", "pending"}}`.
3. For each active issue: `t` = the last `labeled` event for `ACTIVE`. If `t` exists and `now - parse_time(t.created_at) < timedelta(minutes=30)`, skip. If any `s.display_title(n) in live`, skip. Otherwise `escalate(gh, n, "human", why="No factory run is in progress for this issue, but it still holds a run (`factory:active`).", check="The issue's latest Factory run in the Actions tab.")`.
4. Print `status=ok swept=<comma list or ->`, return 0.

Tests (`test_dispatcher_release.py`, `now` fixed as in EF-04):

- release: title `"Something else"` → skip and no calls; `"Factory: Triage #4"` on an issue without `factory:active` → no writes; conclusion `failure` on an active issue → `factory:needs-human`, `factory:active` removed, and the comment contains `ended with conclusion` and `Run: <run url>`; `cancelled` → the same; `"Factory: Triage #4 g2"` with `failure` → escalated the same way; `success` on a still-active issue → needs-human with `finished green`;
- sweep: an active issue with a live run titled `Factory: Triage #4` → untouched; active, labelled 10 min ago, no run → untouched; active, labelled 40 min ago, no run → escalated; a live run for a different issue (`#5`) does not protect #4; a completed run doesn't protect it either.

Revert proof: removing the green-run branch (D-EF17) fails the `success` test, and dropping the 30-minute grace fails the 10-minute test.

Checks: rule 2 → OK.

- **Commit subject:** `feat(factory): release runs on stage completion and sweep stuck issues (EF-05)`

### EF-06. Close on merge, and label sync

- **Type:** script. **Agent:** packet-coder. **Host:** windows.
- **Branch / worktree:** `ef/EF-06-close-labels` / `ef-06`, starts from `ef-w1` with EF-01..03 merged.
- **Contract:** C1, C2, C4, C5, C6.
- **New files:** `tools/factory/dispatcher_close.py`, `tools/factory/sync_labels.py`, `tools/factory/test_dispatcher_close.py`, `tools/factory/test_sync_labels.py`.

`dispatcher_close.run(args, gh, settings, now=None)`: it closes the issue once every factory PR for it has merged. Nothing opens factory PRs before P3, but the trigger and the rule are fixed now.

1. Skip (`status=skip reason=<word>`, return 0) unless `args.merged == "true"`, `args.same_repo == "true"` and `args.head_ref.startswith("factory/")`.
2. Read `args.pr_body_file` (UTF-8). A missing file → skip `reason=no-body`. `first` = the first line of `body.lstrip()`, stripped.
3. `m = re.fullmatch(rf"Factory-Issue: https://github\.com/{re.escape(settings.repo)}/issues/(\d+)", first)`. No match → skip `reason=no-line`.
4. `issue = gh.get_issue(n)`. Closed → skip `reason=closed`.
5. `url` = the matched URL. `others` = `gh.search_open_prs_with_body(f"Factory-Issue: {url}")`, keeping only PRs whose number isn't `args.pr` and whose stripped first body line equals `f"Factory-Issue: {url}"` exactly (so `/issues/1` doesn't match `/issues/12`).
6. If `others`: `say` f"PR #{args.pr} merged. Still open: {', '.join(f'#{p.number}' for p in others)}." and print `status=ok closed=-`.
7. Else: `say` f"Closed: every factory PR for this issue has merged (the last was #{args.pr}).", then `gh.close_issue(n)`, and print `status=ok closed=<n>`.

`sync_labels.run(args, gh, settings, now=None)`:

1. `wanted = config.load_labels(settings.config_dir)`; `have = {l["name"].lower(): l for l in gh.list_labels()}`.
2. For each wanted label: absent → plan `create`; present but `color.lower()` or `description or ""` differs → plan `update`. Never delete or rename anything.
3. Print one line per planned change (`create <name>` or `update <name>`). If `args.apply`, perform each change with `create_label` or `update_label`.
4. Print `status=ok create=<n> update=<n> applied=<true|false>`, return 0.

Tests:

- close: merged `factory/3-x` PR #10 whose body starts `Factory-Issue: https://github.com/owner/repo/issues/3`, with no other PR → #3 closed with the comment; another open PR #11 with the same first line → not closed, comment names #11; a PR whose body starts `Factory-Issue: .../issues/31` doesn't count for #3; `merged=false`, a fork (`same_repo=false`), a non-`factory/` head, and a first line from another repo each → skip and no calls.
- sync: an empty fake → 36 `create` lines and no writes without `--apply`; with `--apply` → 36 `create_label` calls (A4; EF-46 makes it 46); a fake holding `size:S` with colour `000000` → one `update size:S`; a matching label → no line; a label that exists only in the fake is never touched.

Revert proof: the exact-first-line filter fails the `/issues/31` test if removed. Dropping the `--apply` gate fails the dry-plan test.

Checks: rule 2 → OK.

- **Commit subject:** `feat(factory): close issues when their factory PRs merge, and sync labels (EF-06)`

### EF-07. Prepare and the dry-run stub

- **Type:** script. **Agent:** packet-coder. **Host:** windows.
- **Branch / worktree:** `ef/EF-07-prepare-stub` / `ef-07`, starts from `ef-w1` with EF-01..03 merged.
- **Contract:** C1, C2, C4, C8, C9.
- **New files:** `tools/factory/stage_prepare.py`, `tools/factory/stage_stub.py`, `tools/factory/test_stage_prepare.py`, `tools/factory/test_stage_stub.py`.

`stage_prepare.run(args, gh, settings, now=None)`:

1. `stage = config.find_stage(config.load_stages(settings.config_dir), args.stage)`. `issue = gh.get_issue(args.issue)`.
2. `proceed = ACTIVE in issue.labels and issue.state == "open" and not issue.is_pr`. Call `config.write_output(settings, "proceed", "true" if proceed else "false")`. If not proceed: print `status=skip reason=not-active`, return 0. Write no files.
3. Create `args.out`. Write UTF-8 JSON (`ensure_ascii=False, indent=2`, trailing newline):
   - `issue.json`: if `len(body) > 30000`, keep `body[:30000] + "\n\n[truncated by the factory]"` and set `truncated = True`.
   - `comments.json`: keep a comment when `author == settings.bot_login` or `association in {"OWNER", "MEMBER", "COLLABORATOR"}`, and drop any whose body starts with `### Factory: Dispatcher`. Walk newest to oldest, keeping comments while the running total of body lengths stays within 30000, then restore oldest-first order. If any kept-eligible comment was dropped, `truncated = True`.
   - `open-issues.json`: `[{"number", "title"}]` from `gh.list_issues(None, limit=300)`, minus this issue.
   - `meta.json`: C9, with `prepared_at` = `now` in ISO format ending `Z`.
4. Print `status=ok proceed=true files=4`, return 0.

`stage_stub.run(args, gh, settings, now=None)`:

1. `settings.dry_run == "fail"` → print `status=error reason=dry-run-fail`, return 1.
2. `settings.dry_run != "true"` → print `status=error reason=not-dry-run`, return 2.
3. Write `<out>/proposals.json` = `{"schema": PROPOSALS_SCHEMA, "stage": key, "comment": f"### Factory: {stage.name}\n\nDry run: this stage ran without calling a model. Nothing was decided.", "labels_add": [], "labels_remove": [], "noop": true}` and `<out>/outcome.json` = `{"schema": OUTCOME_SCHEMA, "outcome": "success", "summary": "dry run", "aic": 0}`. Print `status=ok mode=dry-run`, return 0.

Tests:

- prepare: an inactive issue → `proceed=false` in a temp `GITHUB_OUTPUT` file and no files written; an active issue → four files, `meta.json` schema and stage correct, `proceed=true`; a comment by `alice` with association `NONE` is excluded, by `bob` with `MEMBER` included, by `factory[bot]` included, and a `### Factory: Dispatcher` comment excluded; a 40000-character body is cut and `truncated` is true; with 40 comments of 1000 characters, the newest 30 are kept in oldest-first order; `open-issues.json` omits the issue itself.
- stub: `FACTORY_DRY_RUN=true` → both files written, and the proposal has `noop: true` and a comment starting `### Factory: Triage`; `fail` → returns 1; unset → returns 2 and writes nothing.

Revert proof: removing the association filter fails the `NONE` test (the untrusted-commenter guard of design § 5.4).

Checks: rule 2 → OK.

- **Commit subject:** `feat(factory): prepare the stage context and add the dry-run agent stub (EF-07)`
