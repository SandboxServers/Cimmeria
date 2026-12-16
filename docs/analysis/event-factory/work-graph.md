# Event factory: the work graph (campaigns, waves, packets)

> **Type:** Explanation and reference · **Audience:** The owner, the architect re-slicing this campaign, and the packet-coders who build the work graph · **Updated:** 2026-12-12
> **Companions:** [Design](design.md), [gh aw engine note](gh-aw-claude-swap.md), [campaign ledger](README.md)
>
> **Historical (2026-12-16):** the Python event factory was retired by [factory-replacement](../factory-replacement/README.md). Kept as a record; nothing is dispatched from here.

**Status:** design only. Nothing here is built, and no packet in the current ledger covers it. § 12 lists the packets the re-slice should add. Local IDs (`D-WG*`, `WG-*`) are placeholders; the re-slice may renumber them into the `D-EF*` and `EF-*` series.

## 1. What this adds

Up to now the factory runs **one issue at a time** through stages (design § 2). The owner wants it to run a whole Cimmeria campaign: a campaign splits into waves, a wave splits into packets, and a packet that proves too large splits into smaller packets. This note covers:

- the hierarchy, using native **sub-issues** (campaign > wave > packet; a split adds children; progress rolls up natively);
- dependencies, using native **"blocked by"** relationships, with an owner-released, conflict-aware scheduler that fans out when a blocker closes;
- the ledger: **GitHub is the truth**. `RESUME.md` becomes a generated, read-only view;
- PR upkeep: mechanical rebase and CI repair, with inference only where a mechanical step can't finish.

Out of scope: review-fix loops and the merge-queue handoff. The existing packet and wave review stages are used as they are. The one exception is merging a packet PR into its wave's integration branch, which the wave model needs (§ 7.3, Q2).

## 2. Findings

| # | Finding | Effect on the design |
|---|---|---|
| G1 | **Sub-issues and dependencies are GA, with no preview header.** On 2026-12-12, GraphQL introspection without a `GraphQL-Features` header returned `addSubIssue`, `removeSubIssue`, `reprioritizeSubIssue`, `addBlockedBy`, `removeBlockedBy` and the `Issue` fields `subIssues`, `parent`, `subIssuesSummary`, `blockedBy`, `blocking` and `issueDependenciesSummary`. REST `GET .../sub_issues` and `GET .../dependencies/blocked_by` returned arrays with gh's default version header. | Plain `gh api` and `gh api graphql` calls, no extra headers (§ 9). |
| G2 | **The REST bodies take the integer issue `id`, not the `number`.** Sub-issues: `sub_issue_id`, `replace_parent`. Dependencies: `issue_id`. GraphQL takes node IDs: `addSubIssue(issueId, subIssueId, replaceParent)` and `addBlockedBy(issueId, blockingIssueId)`. | The client resolves numbers to `id`/`node_id` once per run and caches them. |
| G3 | **Limits:** 100 sub-issues per parent and 8 levels of nesting (GitHub docs). A sub-issue must have the same repository owner as its parent. The docs state no limit on dependencies and say nothing about cross-repository dependencies. | A wave holds at most 100 packets (Cimmeria waves hold about 6). Every factory item stays in this repo. |
| G4 | **No Actions trigger fires on sub-issue or dependency changes.** The events-that-trigger-workflows page has neither `sub_issues` nor `issue_dependencies`. `issues` has `closed`, `reopened`, `labeled`, `unlabeled`, `typed` and `untyped`. `field_added`, `field_removed` and `status_changed` are in public preview. | Fan-out is driven by `issues: closed`, label events, dispatches from the factory's own jobs, and the hourly sweep. An edge a person adds by hand takes effect at the next pass (§ 6.5). |
| G5 | **The repo owner is an organization that already defines the issue types `Campaign`, `Wave` and `Packet`**, along with Task, Bug and Feature (`GET /orgs/{org}/issue-types`). | The issue type records an item's level. Labels record its state. |
| G6 | **The Dispatcher drops events whose sender is the factory bot** (README F3). The `close` job closes packet issues with the App token. | A bot close would never fan out. Every bot job that closes or unblocks an issue ends by dispatching `Factory: Dispatcher` with `command=schedule`; the router lets a bot's `workflow_dispatch` through (§ 6.5). |
| G7 | **A concurrency group keeps only the newest pending run** (README F4). | The scheduler is a **global recompute**: each pass reads the whole graph. A pending pass that gets coalesced away loses nothing, so coalescing doubles as batching. |
| G8 | **`regen-docs.yml` is the only writer that pushes to `main`.** It uses the one write deploy key, the merge-queue bypass actor, with a single concurrency group and a 5-attempt rebase loop. It runs every 6 hours, because each push to `main` rebuilds every merge group in flight (about 380 pushes in two weeks taught that). The design forbids new write deploy keys (§ 3). | The `RESUME.md` view rides on `regen-docs`: a new generator, with no new writer and no new key (§ 8). |
| G9 | **`regen.py` raises on an unknown generator name** and rewraps a multi-line value as a block in the file's own newline. That keeps CRLF intact. | The generator has to land before any `RESUME.md` carries its marker. It needs a "keep the body" return so that runs without a snapshot (PR `--check`, local runs) change nothing (§ 8.2). |
| G10 | **`tools/build-lane/rebase_pr.py` already does the mechanical rebase.** It works on a throwaway sparse worktree, resolves only generated-block and `Cargo.lock` conflicts, aborts on semantic conflicts with a JSON `preview` of every conflicting file, and pushes with `--force-with-lease`. | PR upkeep calls it. Inference starts only on its exit code 1 (§ 10.1). |
| G11 | **On PR pushes, CI runs `fmt` and `clippy`.** `contracts` and `build-and-test` run in the merge queue (TESTING.md). The wireclient profile has `retries = 0`, because "a flake is a bug" (D-WC9). | Most PR-head failures are deterministic, so the factory never reruns them. Test failures show up in `merge_group` runs, which map back to the PR by the queue branch name (§ 10.2). |
| G12 | **The architect already lists each packet's exact files.** | Those lists become the touch sets for conflict-aware scheduling (§ 6.3). |

## 3. Decisions (architect)

| ID | Decision | Why |
|---|---|---|
| D-WG1 | Labels and native relations are the state. The issue type is the level. Projects v2 is an optional mirror, written only by the ledger updater (Q4). | Labels carry actor-stamped events, which the owner-only check needs. They work the same in the fake. Projects writes need an extra org permission. |
| D-WG2 | A machine-readable `graph.toml` sits beside `work-packets.md`. The prose stays the spec; the TOML is the graph. | Parsing prose for edges is fragile. `tomllib` is stdlib on Python 3.11+. |
| D-WG3 | Only a **leaf** item ever runs. An issue with sub-issues (a campaign, a wave, a split parent) is a tracking issue. | One rule covers waves and splits. A split parent turns into a tracker the moment it gets children. |
| D-WG4 | Release and blockers are **inherited down the tree, computed, never copied**. `factory:go` on a wave or campaign releases its descendants. An open blocker on a wave blocks every packet under it. | No N×M edges, no bot-applied `factory:go` (which would break the actor check), and revoking a release is one label removal. |
| D-WG5 | Materialize and split find their own issues by walking the tree, then by a REST list with `creator=<bot>`, **never by search**. | The search index is eventually consistent. Walking the tree and listing issues are not. |
| D-WG6 | A started item's spec is never rewritten. A later graph change to it becomes a comment and a ledger flag. | A running coder must not see its spec move under it. |
| D-WG7 | Packet "done" means merged into its target: the wave's integration branch, or `main` for per-packet waves. A wave closes when its wave PR merges, or at a 100% rollup for per-packet waves. | This matches the campaign-packet skill's integration-branch shipping. |
| D-WG8 | Live view: one sticky bot comment on the campaign issue, edited in place by the Dispatcher. Committed view: a `RESUME.md` generated block written by `regen-docs` (Q5). | The comment needs no git, so it cannot conflict. Git writes keep their single writer and their cadence. |
| D-WG9 | Owner decisions and UATs can be graph items (`kind = "decision"` or `"uat"`). They are never dispatched; a person closes them. | Closing a decision issue unblocks its dependents natively, so `BlockedDecision` becomes visible on GitHub. |
| D-WG10 | The GraphQL and REST calls are a new module, `gh_graph.py`, with a new fake, `fakes_graph.py`, that subclasses EF-03's `FakeGitHub`. | EF-03's rule is that later packets never edit `fakes.py`. |

## 4. The graph file (`docs/analysis/<campaign>/graph.toml`)

The architect writes `graph.toml` alongside `work-packets.md` and the README. It reaches `main` through a reviewed PR, and that merge is the H-plan gate (design D-EF6). Materialize reads only what is on `main`.

```toml
schema = "cimmeria-factory-graph/1"
campaign = "event-factory"
campaign_issue = 2001          # the owner files the campaign issue first (type Campaign)
packets_file = "work-packets.md"
max_concurrent = 2             # per-campaign cap, never above FACTORY_SLOTS

[[wave]]
id = "W1"
title = "P0 scripts"
ships = "integration"          # "integration" (one wave PR) or "per-packet"
blocked_by = []                # wave ids or "#<issue>"

[[packet]]
id = "EF-03"
wave = "W1"
title = "Fake GitHub and escalation"
kind = "code"                  # code | docs | uat | decision
agent = "packet-coder"
host = "linux"
size = "S"
status = "ready"               # ready | draft (draft = BlockedDecision or unfinished spec)
section = "ef-03-fake-github-and-escalation"   # heading anchor in packets_file
files = ["tools/factory/fakes.py", "tools/factory/escalate.py"]
blocked_by = ["EF-02"]         # packet ids, wave ids, decision ids or "#<issue>"
order = 3                      # merge order inside the wave
```

The validator (`graph-check`) runs in `factory checks` on every PR that touches a `graph.toml`. It checks:

- the schema string, and that every id is unique and matches `^[A-Z][A-Z0-9]*-[A-Z0-9]+[a-z]?$`;
- every `blocked_by` resolves;
- the graph is acyclic: a topological sort over the packet and wave edges, plus the implied "a wave's packets come before anything blocked by that wave";
- every `section` anchor exists in `packets_file`;
- `files` is set and not empty for `kind = "code"`. With no files, a packet is exclusive within its campaign (§ 6.3);
- at most 100 packets per wave.

It writes the materialize plan (creates, links, edges, supersedes) to the job summary and writes nothing to GitHub.

## 5. Issues, labels and the packet state machine

### 5.1 What each level looks like on GitHub

| Level | Issue type | Title | Body |
|---|---|---|---|
| Campaign | `Campaign` | owner-written | owner-written; the factory never edits it |
| Wave | `Wave` | `[<campaign>] W1: P0 scripts` | marker plus a link to the waves table |
| Packet | `Packet` | `[EF-03] Fake GitHub and escalation` | marker, a permalink to the section at the graph's commit SHA, and the section text between `<!-- factory:spec -->` markers |
| Decision, UAT | `Task` | `[D-EF5] ...`, `[EF-U0] ...` | marker plus the section text |

The marker is the first line of each body the factory writes. It is an HTML comment holding JSON: `<!-- factory:item {"campaign":"event-factory","id":"EF-03","origin":"graph","sha":"<graph commit>","files":[...],"order":3,"depth":0} -->`. `origin` is `graph` or `split`. The implement stage reads the spec from `packets_file` at `sha`, not from the issue body.

### 5.2 Labels added to C6

The C6 labels already in use are `factory:go`, `factory:active`, `factory:blocked` and `factory:needs-*`. This note adds ten more, taking `labels.json` from 32 to 42 entries. The EF-06 sync test count changes with it.

| Label | Meaning | Set by |
|---|---|---|
| `factory:draft` | Spec not final, or a `BlockedDecision` | materialize; removed by materialize or a person |
| `factory:ready` | Spec final; can run once unblocked and released | materialize, split-apply |
| `factory:eligible` | Ready, unblocked and leaf, but **not released**: waiting for the owner | scheduler (a mirror) |
| `factory:in-review` | Its PR is open and the review loop owns it | apply (PR opened) |
| `factory:split` | Turned into a tracking issue by a split | split-apply |
| `factory:hold` | Excludes this item and its subtree from an inherited release | anyone with triage access |
| `factory:superseded` | Dropped by a later graph; closed as not planned | materialize |
| `factory:resplit` | Owner asks for a split of this packet | an admitter |
| `factory:cont-1`, `factory:cont-2` | Continuation count after context stops | apply |

`factory:blocked` keeps its name and colour. Its source changes from `Blocked by:` body lines to the native relationship, so it becomes a mirror the scheduler maintains. Factory items never carry body-line blockers. EF-04's body-line check is replaced by the native query in WG-07.

### 5.3 States

| State | How it shows on GitHub | Runs? |
|---|---|---|
| draft | open, `factory:draft` | no |
| ready | open, `factory:ready`, with open blockers (own or inherited) → also `factory:blocked` | no |
| eligible | open, `factory:ready`, no open blockers, leaf, not released → `factory:eligible` | no; surfaced to the owner |
| released | eligible, and `factory:go` on itself or on its nearest ancestor that has one, added by an admitter, with no `factory:hold` on the path | queued for a slot |
| running | `factory:active` (holds a slot) | yes |
| in-review | `factory:in-review` and an open PR | the PR loop only |
| blocked | ready with open blockers (above); a stopped item instead carries `factory:needs-*` (design § 2.4) | no |
| split | `factory:split`, sub-issues present | never; tracks its children |
| done | closed, `completed` | no |
| superseded | closed, `not_planned`, `factory:superseded` | no |

### 5.4 Transitions

```mermaid
stateDiagram-v2
    [*] --> Draft: materialize (status=draft)
    [*] --> Ready: materialize or split-apply
    Draft --> Ready: graph update, or a person swaps the labels
    Ready --> Eligible: last open blocker closes (scheduler)
    Eligible --> Ready: a blocker is added or reopened
    Eligible --> Released: admitter adds factory:go here or on an ancestor
    Released --> Running: scheduler claims a slot (no touch-set conflict)
    Running --> InReview: draft PR opened
    Running --> Running: blocked reason=context, continuation (cont-1, cont-2)
    Running --> Split: blocked reason=too-large, or a third context stop
    InReview --> Split: review verdict decision reason=too-large
    InReview --> Done: PR merged into the target (D-WG7)
    Running --> Stopped: needs-* (design 2.4)
    Stopped --> Released: person removes needs-* (D-EF16)
    Split --> Done: every child closed (rollup 100%)
    Ready --> Superseded: dropped from the graph, not started
    Done --> [*]
```

| From | Event | Actor | Writes |
|---|---|---|---|
| none | graph merged on `main` | materialize | the issue (with marker and type), sub-issue link, edges, `factory:ready` or `factory:draft` |
| ready | pass finds no open blockers (own and inherited) | scheduler | remove `factory:blocked`; add `factory:eligible` if not released |
| eligible | `factory:go` here or on an ancestor | admitter (checked) | nothing; the next pass treats it as released |
| released | free slot, no conflict | scheduler | remove `factory:eligible`, add `factory:active`, dispatch the implement stage |
| running | PR opened | apply | remove `factory:active`, add `factory:in-review` |
| running or in-review | too large (§ 7) | split stage, then split-apply | children, `factory:split` |
| in-review | PR merged into its target | `close` (EF-06, extended) | close as completed, then dispatch `schedule` |
| any open | removed from the graph | materialize | not started: `factory:superseded` and close `not_planned`. Started: `factory:needs-owner` |
| tracking | rollup reaches 100% | scheduler | close as completed (only split parents and per-packet waves; integration waves close on their PR) |

A blocker that closes as `not_planned` does unblock its dependents natively, but the scheduler treats them as eligible-only. They are surfaced with a warning and never auto-started, even when released, until an admitter re-adds `factory:go` on the item itself.

## 6. Eligibility, release and the scheduler

### 6.1 Eligibility (a pure function over a snapshot)

```text
eligible(x) = x.open and x.type == Packet and "factory:ready" in x.labels
              and not (x.labels & {draft, active, in-review, split, needs-*})
              and x.sub_issue_total == 0                       # leaf (D-WG3)
              and open_blockers(x) == 0 and all(open_blockers(a) == 0 for a in ancestors(x))
              and kind(x) in {code, docs}                      # uat and decision never run
released(x) = (g := nearest(x or ancestor with "factory:go")) is not None
              and no "factory:hold" on x or any ancestor up to and including g
              and last "labeled factory:go" event on g: actor in FACTORY_ADMITTERS, actor_type != "Bot"
              and no blocker of x closed as not_planned since g's go event
```

`open_blockers` counts `blockedBy` nodes in state `OPEN`. `issueDependenciesSummary.blockedBy` is only a fast path, and WG-U0 checks that it counts open blockers.

### 6.2 Cascade: pre-releasing a wave or a campaign (proposed, Q1)

- An admitter may put `factory:go` on a **wave** or a **campaign** issue. Every descendant leaf becomes released as soon as it is eligible, including split children and packets that a later merged graph adds.
- `factory:hold` on any item or subtree overrides an inherited release. Removing `factory:go` from the wave revokes the release for everything not yet running.
- Running items finish their current stage. Each stage hand-off re-checks `released`, so a revoked item stops at its next boundary and keeps its state.
- The owner-only check is unchanged. It runs against the label event on the issue that carries `factory:go`, and a bot actor never counts. The factory never adds `factory:go` anywhere: neither materialize nor split-apply copies it.
- Safety limits still apply: `FACTORY_SLOTS`, the campaign's `max_concurrent`, `FACTORY_DAILY_RUNS`, the kill switch, and split depth 1 (§ 7).

### 6.3 Conflict-aware selection

1. Candidates are the released items, ordered by campaign issue number, then wave order (topological), then `order`, then issue number.
2. `free = min(FACTORY_SLOTS - running_total, max_concurrent - running_in_campaign)`. The daily cap is checked as in EF-04.
3. Touch sets:
   - a planned item uses its marker `files`;
   - a running or in-review item uses its PR's actual file list (`GET .../pulls/{n}/files`) when a PR exists, and otherwise its marker files.
   - Two sets overlap when a path is equal, or when one is a directory prefix (it ends in `/`) or an `fnmatch` glob of the other.
   - `Cargo.lock` and the root `Cargo.toml` overlap with each other always.
   - An item with no files conflicts with every other item of its campaign.
4. Walk the candidates in order. Start an item if a slot is free and its touch set overlaps nothing running and nothing already picked this pass. A skipped item keeps its place and waits for the next pass.

### 6.4 Start (claim, then dispatch)

The claim is the same as EF-04's admit:

1. Add `factory:active` and remove `factory:eligible`.
2. Read the item back. If its labels changed underneath, drop it.
3. Dispatch the implement stage with `issue`, `base_ref` and `start_from` (§ 7.3).

If the dispatch fails, remove `factory:active` and escalate with `escalate.escalate(kind="human")`. One pass starts at most `free` items.

### 6.5 Fan-out: when a pass runs

| Trigger | Path |
|---|---|
| A person closes or reopens any issue, or adds or removes `go`, `hold`, `ready`, `draft` or `resplit` on any issue | Dispatcher `route` → `schedule` |
| A bot job closes an issue (`close`, tracking-close) or changes edges (materialize, split-apply) | that job dispatches `Factory: Dispatcher` with `command=schedule` (G6) |
| A stage ends (apply, release) | existing chain → `schedule` |
| Hourly sweep | `sweep`, then `schedule`. This catches edges people add or remove in the UI (G4) |

Every pass is global (G7). It reads all open items labelled `factory:ready` or `factory:active` and their ancestors (§ 9.3), recomputes the mirrors (`factory:blocked`, `factory:eligible`), starts what fits, closes finished trackers, and updates the ledger comment of each campaign it touched (§ 8.1).

**Surfacing:** newly eligible items get one batched comment per pass on the campaign issue. Example: "Newly eligible: #a, #b (W2). Release one with `factory:go` on it, or the whole wave with `factory:go` on #W2." Items that were already released are only listed in the ledger, under "Started".

## 7. The split-too-large flow

### 7.1 Triggers and who decides

| Trigger | Source | Next |
|---|---|---|
| The coder says the packet is too large | implement outcome `blocked`, `reason=too-large`, with `split_hint` (the outcome schema gains `reason` and `hint`) | split stage |
| Context stop | outcome `blocked`, `reason=context`, partial commit on the branch | continuation: re-dispatch implement on the same branch with the worknote. `factory:cont-1`, then `factory:cont-2`. A third stop goes to the split stage, which compresses campaign-packet escalation steps 1 and 2 |
| The reviewer says too large | review proposal `verdict=decision`, `reason=too-large` | split stage, with the review report as input |
| The owner asks for a split | an admitter adds `factory:resplit` | split stage |

The **split stage** decides. It is the architect role on Opus, read-only, run as a gh aw workflow on the hosted engine (gh-aw-claude-swap § 1). Its inputs, all data files:

- the packet spec;
- the outcome, the worknote, or the review report;
- the branch's diff stat;
- the sibling packets with their touch sets and edges.

It outputs one proposal:

```json
{"schema": "cimmeria-factory-split/1", "parent": "EF-18", "decision": "split",
 "reason": "one line", "parent_note": "what the partial commits on the parent branch contain",
 "children": [
   {"id": "EF-18a", "title": "...", "spec": "markdown, at most 6000 chars", "size": "S",
    "files": ["..."], "blocked_by": [], "start_from": "parent-branch"},
   {"id": "EF-18b", "title": "...", "spec": "...", "size": "S",
    "files": ["..."], "blocked_by": ["EF-18a"], "start_from": "base"}]}
```

If it cannot split the packet, it returns `"decision": "cannot-split"`, which becomes `factory:needs-owner` with the reason.

### 7.2 Split-apply (mechanical, journaled, idempotent)

The validator rejects the proposal, which then goes to needs-human with the item named, if:

- the child count is not 2 to 4;
- a child id is not `<parent>` plus a lowercase letter;
- the parent is itself a split child (depth 1 is the cap; a too-large child goes to needs-human);
- a `blocked_by` names something other than a sibling;
- a child's files hit an owner-gated path the parent's files did not;
- there is a cycle;
- a spec is over its length cap.

Steps. Each one reads before it writes; the journal is a hidden JSON block in one bot comment on the parent, updated after every step.

1. For each child not yet in the journal or under the parent's `subIssues`: create the issue (type `Packet`, marker `origin=split`, `depth=1`, `parent` set, labels `factory:ready` plus `size:*`), then call `addSubIssue(parent, child)` right away.
2. Edges:
   - each child gets every **open** blocker of the parent (`addBlockedBy`);
   - children get their sibling edges from the proposal.
   - **Dependents of the parent are not touched.** They stay blocked by the parent, which stays open until every child closes, so downstream ordering holds without any re-pointing.
3. The parent loses `factory:active`, `ready`, `in-review`, `eligible`, `blocked` and `cont-*`, and gains `factory:split`. Its `factory:go`, if any, stays, and the children inherit through it (Q3). A comment links the children.
4. If the parent has a draft PR, the factory closes it unmerged and keeps the branch. A child with `start_from = "parent-branch"` starts from that branch's head. One with `"base"` starts fresh.
5. Dispatch `schedule`.

On a rerun, the factory finds the children through the journal, then `subIssues`, then a REST list with `creator=<bot>` matching the markers (D-WG5). A duplicate `addSubIssue` or `addBlockedBy` that comes back as "already exists" counts as success. `replaceParent` is always false.

### 7.3 Waves, integration branches and targets

- `ships = "integration"`:
  - The first packet start in the wave creates `factory/c<campaign#>-w<n>` from `main`'s head. The implement stage gets that branch as `base_ref`, and the packet PR targets it.
  - When the packet review says `ship` and the packet's CI is green, the factory merges the packet PR into the integration branch (Q2). `close` then closes the packet issue.
  - When every packet sub-issue is closed, a mechanical step opens the wave PR from the integration branch to `main`. The existing wave review runs on it.
  - H-final merges the wave PR through the queue. `close` closes the wave issue. The next wave's blocker is now gone and it fans out.
- `ships = "per-packet"`: packet PRs target `main` and each passes H-final. The wave closes at a 100% rollup.
- Cross-wave edges sit on wave issues (D-WG4). Intra-wave edges sit on packets. Inside a wave, a dependent packet starts from the integration branch head, so it already has its blocker's code.

## 8. The ledger

### 8.1 Live view: the sticky comment (no git)

- One bot comment on the campaign issue starts with `<!-- factory:ledger campaign=<id> -->`. It is found by listing comments and edited with `PATCH /repos/{o}/{r}/issues/comments/{id}`.
- It is written at the end of each Dispatcher pass that changed something in that campaign. The single writer is the `factory-dispatcher` concurrency group.
- It holds:
  - one line per wave, with its rollup;
  - the items in each state;
  - the eligible-but-unreleased items;
  - the stopped items, with links to their three-part comments;
  - the open decisions;
  - one derived "next action" line, for example "owner: release W2 (#123)", "owner: answer #456" or "H-final: wave PR #789".
- Bot edits fire `issue_comment` events, which the Dispatcher already drops.

### 8.2 Committed view: `RESUME.md` as a generated block

- A factory-run campaign's `RESUME.md` has a hand-written header of at most about 12 lines (goal, hazards, owner prerequisites), followed by the block `<!-- gen:factory-ledger <campaign_issue> -->`…`<!-- /gen:factory-ledger -->`. The architect writes the block with an empty body. After that, nobody edits between the markers.
- The block is protected:
  - the agent path guard already rejects edits between `gen:` markers (design § 5.6);
  - `rebase_pr.py` already takes `main`'s side for gen blocks;
  - campaign-packet § 5 ("rewrite RESUME at every wave boundary") stops applying to factory-run campaigns. That is a skill edit, in WG-17.
- **The generator** `factory-ledger` lives in `regen.py`. It loads `tools/factory/ledger_render.py` through `_load`, the way `tools-catalog` does. It reads `$FACTORY_LEDGER_DIR/<campaign_issue>.json`.
  - With no snapshot (a PR `--check`, a local run) it returns `None`, and `regen_text` keeps the old body. That is a small, tested change to `regen_text`.
  - With a snapshot it renders at most 25 lines, ending "and N more, see #<campaign>" when it has to cut. That keeps `RESUME.md` within its 40-line limit, and `resume_card.py` keeps working.
- **The writer** is the existing `regen-docs.yml`:
  - a new first step runs `python3 tools/factory/factory.py ledger-snapshot --out "$RUNNER_TEMP/ledger"`. It finds every `gen:factory-ledger` marker and walks each campaign's tree with the read-only job token (`issues: read` is added to the workflow's permissions);
  - `regen.py` then runs as today, under the same deploy key, concurrency group and rebase loop. The ledger adds no new writer and no new key.
- **Cadence:**
  - the existing 6-hourly run;
  - an on-demand `gh workflow run regen-docs.yml` from the Dispatcher when a wave or campaign issue closes, a split applies, or a graph is materialized. The dispatch is skipped if a regen-docs run is queued, running, or started less than 30 minutes ago.
  - A campaign therefore pushes to `main` a few times a day at most, not on every label change (G8, Q5).
- **Rejected:**
  - a bot PR per update: every PR needs queue CI, PRs conflict on the same block, and robots may not merge;
  - a new bot push to `main`: that needs a new deploy key, which the design forbids;
  - a per-campaign branch: invisible on `main`;
  - a snapshot committed by each run: that is just a second writer.

## 9. API calls

### 9.1 Sub-issues, dependencies, types and Projects (verified 2026-12-12, § 2 G1-G5)

| Operation | GraphQL (preferred) | REST |
|---|---|---|
| Add a child | `addSubIssue(input:{issueId, subIssueId, replaceParent:false})` | `POST /repos/{o}/{r}/issues/{n}/sub_issues` `{"sub_issue_id": <id>}` |
| Remove a child | `removeSubIssue(input:{issueId, subIssueId})` | `DELETE /repos/{o}/{r}/issues/{n}/sub_issue` (singular) `{"sub_issue_id"}` |
| Reorder | `reprioritizeSubIssue` | `PATCH .../sub_issues/priority` `{"sub_issue_id","after_id"}` |
| Read the tree | `Issue.subIssues(first:100)`, `Issue.parent`, `Issue.subIssuesSummary{total completed percentCompleted}` | `GET .../sub_issues`, `GET .../parent` |
| Add a blocker | `addBlockedBy(input:{issueId, blockingIssueId})` | `POST .../dependencies/blocked_by` `{"issue_id": <id>}` |
| Remove a blocker | `removeBlockedBy(input:{issueId, blockingIssueId})` | `DELETE .../dependencies/blocked_by/{issue_id}` |
| Read the edges | `Issue.blockedBy`, `Issue.blocking`, `Issue.issueDependenciesSummary{blockedBy totalBlockedBy blocking totalBlocking}` | `GET .../dependencies/blocked_by`, `GET .../dependencies/blocking` |
| Issue type | `createIssue(issueTypeId)`, `updateIssueIssueType` | `POST /repos/{o}/{r}/issues` with `"type": "Packet"`; `GET /orgs/{org}/issue-types` |
| Projects mirror (Q4) | `addProjectV2ItemById`, `updateProjectV2ItemFieldValue` | none |

- No preview header is needed. gh's default `X-GitHub-Api-Version` worked for the read calls. The REST docs show `2026-03-10`, and `GhCli` adds that header only if WG-U0 shows a need.
- The Projects mirror needs the App's **organization** permission "Projects: read and write", on top of D-EF22.
- WG-U0 confirms the write-side behaviour (duplicate-edge errors, cycle rejection, the `blockedBy` semantics, rollup) before the scheduler relies on any of it.

### 9.2 Graph client (`gh_graph.py`, WG-01)

```python
@dataclass(frozen=True)
class Node:       number: int; id: int; node_id: str; type: str; state: str; state_reason: str | None
                  labels: tuple[str, ...]; body: str; parent: int | None
@dataclass(frozen=True)
class Item(Node): blocked_by: tuple[tuple[int, str, str | None], ...]   # (number, state, state_reason)
                  sub_total: int; sub_completed: int; ancestors: tuple[Node, ...]

class GraphGitHub(GitHub, Protocol):          # extends C3
    def node(self, number: int) -> Node: ...
    def create_issue(self, title: str, body: str, type_name: str, labels: list[str]) -> Node: ...
    def edit_body(self, number: int, body: str) -> None: ...
    def sub_issues(self, number: int) -> list[Node]: ...
    def add_sub_issue(self, parent: int, child: int) -> None: ...          # "already a sub-issue of parent" is not an error
    def add_blocked_by(self, number: int, blocker: int) -> None: ...       # duplicate is not an error
    def remove_blocked_by(self, number: int, blocker: int) -> None: ...    # absent is not an error
    def items(self, labels: list[str]) -> list[Item]: ...                  # the scheduler query, paginated
    def list_issues_by_creator(self, login: str, since: str) -> list[Node]: ...
    def find_comment(self, number: int, prefix: str) -> Comment | None: ...
    def edit_comment(self, comment_id: int, body: str) -> None: ...
    def pr_files(self, pr: int) -> list[str]: ...
    def create_ref(self, branch: str, sha: str) -> None: ...               # WG-11 (P3 App permission)
    def open_pr(self, head: str, base: str, title: str, body: str, draft: bool) -> int: ...
    def merge_pr(self, pr: int, method: str) -> None: ...                  # factory/* integration bases only
```

`GhCli` gets a `GhGraphCli` subclass in the same pattern. Every call goes through the injected `Runner`, so tests assert exact argv.

### 9.3 The scheduler query (one paginated call per pass)

```graphql
query($owner: String!, $name: String!, $labels: [String!], $after: String) {
  repository(owner: $owner, name: $name) {
    issues(states: OPEN, labels: $labels, first: 50, after: $after) {   # labels = [factory:ready, factory:active, factory:in-review]
      pageInfo { hasNextPage endCursor }
      nodes { number databaseId id issueType { name } body
        labels(first: 30) { nodes { name } }
        blockedBy(first: 25) { nodes { number state stateReason } }
        subIssuesSummary { total completed }
        parent { number labels(first: 30) { nodes { name } } blockedBy(first: 25) { nodes { number state } }
          parent { number labels(first: 30) { nodes { name } } blockedBy(first: 25) { nodes { number state } } } } } } } }
```

It is a repository issue listing, not a `search` call (D-WG5). Two parent levels cover campaign > wave > packet. A split child sits three deep, so the pass fetches one more level for any node whose parent has a parent. The actor check reuses C3 `label_events(n)` on the issue carrying `factory:go`, once per distinct go-bearing issue per pass.

## 10. PR upkeep (factory PRs only: `factory/*` heads, same repo)

### 10.1 Rebase

- **When:**
  - a factory PR is `CONFLICTING` against its base;
  - a `ready-for-approval` PR is more than 20 commits or 3 days behind `main`;
  - a packet PR's integration branch moved and GitHub reports a conflict.
  - Plain "behind" is left alone, because the merge queue tests the merged result anyway.
- **Triggers:** `push` to `main` and to `factory/c*-w*`, an hourly schedule, and `workflow_dispatch`. Concurrency group `factory-pr-<n>`, shared with the PR-loop stages, so a rebase never races a Finisher push.
- **Mechanical:** `python3 tools/build-lane/rebase_pr.py --json --push --onto origin/<base> <branch>`, on the hosted runner with the App token.
  - Exit 0: if `git range-diff` shows patch-identical commits, the PR gets `<!-- factory:rebased from=<old> to=<new> patch-equal=true -->`, and the finish gate accepts the earlier review for the new head instead of dropping it as stale. Otherwise the review runs again.
  - Exit 2 or 3: needs-human.
- **Inference:** only on exit 1 (semantic conflict). The gh aw workflow `factory-rebase-fix` runs (Sonnet, the implementer role).
  - Input: `rebase_pr.py`'s `preview` file list plus both sides of each file.
  - Output: a patch, applied by the safe-output push with `--force-with-lease=<branch>:<expected sha>`. The review then runs again.
  - Cap: one attempt per (PR, base SHA), and two per PR per day. Over the cap: needs-human.

### 10.2 CI-failure repair

- **Triggers:**
  - `workflow_run` `completed` with `conclusion: failure`, for the CI workflows, on head branches `factory/**`;
  - `merge_group` failures, whose head `gh-readonly-queue/main/pr-<N>-<sha>` maps to PR N if that PR is a factory PR. Putting the PR back in the queue stays human.
- **Mechanical triage** (`ci_triage.py`) reads the failed jobs and their step logs (the last 400 lines) and classifies each job:

| Class | Signal | Action |
|---|---|---|
| infra | `startup_failure`; "runner has received a shutdown signal"; "lost communication with the server"; 5xx from crates.io or GitHub; "No space left on device" | `POST /repos/{o}/{r}/actions/runs/{id}/rerun-failed-jobs`, once per run. A second infra failure goes to needs-human: fix the cause, never add `continue-on-error` |
| deterministic, mechanical | `fmt` job failed | Run `cargo fmt --all` and `regen.py` on the head, then push if they produce a diff. No inference |
| deterministic | `clippy`, a compile error, `contracts`, the file caps, the docs checks | CI Doctor (inference) right away. No rerun |
| test failure | a nextest failure in `build-and-test` | Rerun the failed jobs once. If the rerun passes, it is a flake: comment on the PR and propose one `factory:proposed` flaky issue (it needs H0). If it fails again, CI Doctor |

- **Inference:** the CI Doctor stage from design § 2.2, which is a gh aw workflow on the hosted engine. Cap: 2 repairs per PR (design § 2.4).
- **The apply diff scan rejects** a patch that adds `#[ignore]`, `continue-on-error`, nextest `retries`, a `skip`, or that deletes a test function. A rejected patch goes to needs-human with the line named.
- **State:** counters and history live in one sticky upkeep comment on the PR (`<!-- factory:upkeep {json} -->`), not in labels.

## 11. Where each part runs, failures and tests

### 11.1 Runner split

| Part | Runs as | Trigger |
|---|---|---|
| `graph-check` | plain Actions, a job in `factory checks` | PR touching `docs/analysis/*/graph.toml` |
| materialize | plain Actions, `factory-materialize.yml` | push to `main` on that path; `workflow_dispatch` (`campaign`, `plan_only`) |
| eligibility, scheduler, tracking-close, sticky ledger | the plain-Actions Dispatcher (`schedule`, `sweep`) | § 6.5 |
| RESUME block | `regen-docs.yml` plus the `regen.py` generator | 6-hourly; debounced dispatch |
| split decision | **gh aw** (`factory-split`, Opus) | the Dispatcher, on a split trigger |
| split-apply | plain script. Run as a custom gh aw safe-output job if that proves workable; otherwise a plain `workflow_run` follow-up reading the proposal artifact | after `factory-split` |
| integration branch, packet merge into it, wave PR, closes | plain (Dispatcher, `close`) | § 7.3 |
| mechanical rebase, triage, reruns, fmt autofix | plain Actions, `factory-upkeep.yml` | § 10 |
| rebase-conflict fix, CI repair | **gh aw** (`factory-rebase-fix`, CI Doctor) | upkeep |

Every job runs on `ubuntu-latest`, checks `FACTORY_ENABLED` first, and follows the C10 workflow facts. Workflow files run only from `main` (F1), so everything here is proven offline until its wave merges.

### 11.2 Failure and idempotency rules

- **Read before write**, with every write keyed by a marker. Running materialize, split-apply, the scheduler or the ledger twice in a row must do **zero writes** the second time. A test enforces it.
- **Multi-step operations journal their progress** (materialize: an index comment on the campaign issue, `{id → number}` plus the edges materialize created; split: a journal comment on the parent) and resume from the journal. Materialize removes only edges it created itself. Edges people add are never removed.
- **Order for crash safety:** create the issue with its marker, link it as a sub-issue at once, then write the journal. An orphan from a crash between create and link is found by the creator listing (D-WG5).
- **Errors:**
  - 5xx and secondary rate limits (403 or 429 with `retry-after`): back off and retry 3 times;
  - issue creation is spaced at least 1 s apart;
  - any other error goes to needs-human on the campaign issue, naming the step;
  - nothing is rolled back, because the next run resumes.
- **Cycles are checked twice:** by `graph-check` and again before any `addBlockedBy`. GitHub's behaviour on a cycle is checked in WG-U0.
- **Manual edits are respected:**
  - a person closing a packet counts as done;
  - a manual edge is honoured from the next pass;
  - a manual `factory:active` with no run behind it is cleared by the sweep's stuck-run rule.
- **The kill-switch levels in design § 5.7 cover every new workflow.** `FACTORY_SLOTS=0` stops starts, but materialize and the ledger keep running, so state stays visible.

### 11.3 Test strategy (offline; no network, no real `gh`)

- **`FakeGraph(FakeGitHub)`** in `fakes_graph.py`. It holds in memory:
  - integer ids and node ids;
  - issue types;
  - a parent map, the sub-issue order and rollups;
  - `blocked_by` edges;
  - `state_reason`;
  - comment edits;
  - created refs and PRs, and merges.

  It adds `fail_after: int`: the N-th write raises `GhError(500)`.
- **Unit tests** cover the parser, validator, eligibility and conflict functions, against fixed snapshots.
- **Property tests** use stdlib `random` with fixed seeds. They generate DAGs of 5 to 40 packets in 1 to 4 waves, with random touch sets, then simulate passes and closes until done. Invariants:
  - nothing starts while blocked or unreleased;
  - running items never exceed the slots;
  - no two running items overlap;
  - every released leaf eventually runs;
  - a cycle-free graph never deadlocks.
- **Idempotency and crash tests:** run materialize and split-apply with `fail_after = k` for every k, then rerun without failures. The final fake state must equal that of a clean single run, with no duplicate issues or edges. A second clean run makes no write calls.
- **Replay test:** materialize this campaign's own `graph.toml` as a fixture, then drive it to completion with `slots=2`. Check that the wave PRs open at 100% rollup, and that W2's packets become eligible only after the W1 wave issue closes.
- **Generator tests:** in `test_regen.py`, a CRLF `RESUME.md` fixture with and without a snapshot, plus the "keep the body" rule.
- **Wire tests:** a recording `Runner` asserts the exact `gh api graphql` argv and REST paths in § 9.1.
- **Structural workflow tests** go in `test_workflows_graph.py`; `test_workflows.py` belongs to EF-12. They cover triggers, concurrency groups, permissions and the absence of `${{ }}` in `run:` blocks.
- **Live proof** is three owner steps: WG-U0 (the API probe on a scratch repo), WG-U1 (a sandbox campaign in dry-run mode) and WG-U2 (split and upkeep on real factory PRs).

## 12. Packets the re-slice should add

Each packet is sized at about 40k working tokens. The packet rules in work-packets.md § Packet rules apply unchanged: `Host: windows`, PowerShell only, `python -m unittest discover -s tools/factory -p "test_*.py" -v` in the foreground, stdlib only, LF outside `docs/` and CRLF inside it, the 500/700-line caps, explicit-path commits, and the fakes only. The re-slice should inline them into each packet. **WG-02 registers every new CLI command** (as EF-01 did), so no later packet edits `factory.py`.

| ID | Packet | Files (new unless noted) | Depends on |
|---|---|---|---|
| **Wave G1: graph core** (one PR from an integration branch; opens after wave 1 merges) | | | |
| WG-01 | Graph client: C3 protocol extension and `GhGraphCli` (§ 9.2, 9.3) | `gh_graph.py`, `test_gh_graph.py` | wave 1 |
| WG-02 | `FakeGraph`; register the commands `graph-check`, `materialize`, `schedule`, `ledger-snapshot` and `split-apply` as not-implemented; the 10 labels in `labels.json`; the EF-06 sync count | `fakes_graph.py`, `test_fakes_graph.py`; edits `factory.py`, `labels.json`, `test_sync_labels.py` | WG-01 |
| WG-03 | `graph.toml` parser and validator, the section extractor, the `graph-check` command and the plan renderer | `graph_spec.py`, `test_graph_spec.py`, a fixture TOML | wave 1 |
| WG-04 | Eligibility, cascade, actor rule, inherited blockers, touch-set conflicts and ordering, as pure functions with property tests | `eligibility.py`, `test_eligibility.py` | WG-01 (dataclasses) |
| WG-05 | `graph_probe.py`: an owner-run live API probe on a scratch repo (sub-issues, duplicates, cycles, `blockedBy` semantics, rollup, `not_planned`), writing a findings file | `graph_probe.py`, `test_graph_probe.py` (with a recording runner) | WG-01 |
| WG-06 | Materialize: diff, plan, journaled apply, index comment, supersede | `materialize.py`, `test_materialize.py` | WG-02, WG-03 |
| UAT WG-U0 | The owner runs WG-05 on a scratch repo in the org and records the semantics | none | G1 merged |
| **Wave G2: flows, ledger and workflows** (one PR; opens after wave 2 and G1 merge) | | | |
| WG-07 | Scheduler: snapshot, mirrors, claim and dispatch, surfacing, tracking-close; swap EF-04's body-line check for the native one | `schedule.py`, `test_schedule.py`; edits `dispatcher_admit.py` | WG-04, WG-06 |
| WG-08 | Ledger: snapshot builder, sticky comment, RESUME renderer, `ledger-snapshot` | `ledger.py`, `ledger_render.py`, tests | WG-02 |
| WG-09 | The `regen.py` generator `factory-ledger`, the keep-body rule, the snapshot step and `issues: read` in `regen-docs.yml`, the debounced dispatch helper | edits `tools/docs-gen/regen.py`, `test_regen.py`, `.github/workflows/regen-docs.yml` | WG-08 |
| WG-10 | Split-apply: proposal schema, validator, journaled apply | `split_apply.py`, `test_split_apply.py` | WG-02 |
| WG-11 | Waves: integration branch, base and `start_from`, packet merge into the integration branch (Q2), wave PR at rollup, `close` for integration bases | `waves.py`, `test_waves.py`; edits `dispatcher_close.py` | WG-07 |
| WG-12 | Workflows: Dispatcher route additions (G6 bot dispatch, label set), `factory-materialize.yml`, the `graph-check` job, structural tests | edits `dispatcher_route.py`, `factory-dispatcher.yml`, `factory-checks.yml`; new `factory-materialize.yml`, `test_workflows_graph.py` | WG-07..11 |
| UAT WG-U1 | Sandbox campaign of 2 waves and 5 packets, `FACTORY_DRY_RUN=true`: cascade, fan-out, the ledger comment, the RESUME block after a regen-docs dispatch | none | G2 merged |
| **Wave G3: split stage, PR upkeep, docs** (one PR; opens after the gh aw engine packets (wave 4) and the P3 Implement stage) | | | |
| WG-13 | Split stage: the `split.md` prompt, the `factory-split` gh aw workflow, the outcome `reason`/`hint` fields, the review verdict `too-large`, continuation counters | `.github/factory/prompts/split.md`, `factory-split.md`/`.lock.yml`; edits `outcome.py`, `proposals.py` | WG-10, wave 4 |
| WG-14 | Rebase upkeep: selection, the `rebase_pr.py` call, the patch-equal marker, caps, the upkeep comment | `upkeep_rebase.py`, tests | WG-02 |
| WG-15 | CI triage: classifier (fixture logs), reruns, fmt autofix plan, `merge_group` mapping, flaky proposal | `ci_triage.py`, tests, `fixtures/ci-logs/` | WG-02 |
| WG-16 | `factory-upkeep.yml`, the gh aw `factory-rebase-fix`, CI Doctor wiring, the diff-scan additions, structural tests | workflows; edits `stage_apply.py` (scan) | WG-14, WG-15 |
| WG-17 | Docs (documentation-writer): a runbook section, campaign-packet skill "Factory-run campaigns" (graph.toml, generated RESUME), the architect agent's graph.toml duty, doc-update-map rows, then `python tools/agent-skills/sync.py` | docs and skill files | WG-13..16 |
| UAT WG-U2 | A forced too-large outcome produces a split; a forced conflict and a forced flake run through upkeep on real `factory/*` PRs | none | G3 merged |

Merge order inside each wave follows the dependency column. G1 and G2 can join this campaign if the re-slice widens its scope. G3 belongs with P3 (the Implement stage); its code can be written against the fakes before then, but it cannot be proven live until factory PRs exist.

## 13. Open questions for the owner

| # | Question | Default if unanswered |
|---|---|---|
| Q1 | May `factory:go` on a wave or campaign issue release its whole subtree, including split children and packets a later merged graph adds? | **Yes.** `factory:hold` excludes a subtree, and removing the label revokes the release for anything not yet running |
| Q2 | May the factory merge a packet PR into its own `factory/c*-w*` integration branch once the packet review says `ship` and CI is green? `main` stays human-only | **Yes.** Without it, every wave must be `per-packet` and the owner merges every packet PR |
| Q3 | May a split apply on its own within the caps (2 to 4 children, one level deep, no new owner-gated paths), with the children inheriting the parent's release? | **Yes.** Anything outside the caps, and every `cannot-split`, goes to `factory:needs-owner` |
| Q4 | Should a Projects v2 board mirror the state (Status, Wave, Packet, PR)? | **Mirror only, as a later packet.** Labels and native relations stay the truth; the App needs the org Projects permission when it is added |
| Q5 | How fresh must `RESUME.md` be? | **The 6-hourly regen plus a debounced run at each wave or campaign close.** The sticky comment on the campaign issue is the live view |
| Q6 | Flake policy: one automatic rerun for infra and test failures (never for fmt, clippy or compile errors), and a flaky issue proposed after a pass on rerun? | **Yes.** No retries in config, and no `continue-on-error` |
