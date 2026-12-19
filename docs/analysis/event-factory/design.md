# Event-driven factory: design note

> **Status:** written 2026-12-12; engine re-ruled the same day. The owner's final ruling: agent stages run as **gh aw workflows with `engine: claude` on GitHub-hosted runners**, with the subscription token stored as the `ANTHROPIC_API_KEY` secret and sent as `Authorization: Bearer` through the AWF API proxy (Option D, [gh-aw-claude-swap.md](gh-aw-claude-swap.md) option 1). This replaces the earlier plain-Actions `claude -p` ruling (Option B). Lab and RE work runs in a separate research tier on the owner's workstation. The full ruling is in [§ Owner rulings](#owner-rulings-2026-12-12-final). No code, workflows or labels exist yet. P0 and P1 are planned as a campaign in this folder: [README.md](README.md), [work-packets.md](work-packets.md), [RESUME.md](RESUME.md). The decisions still open, each with the default the campaign proceeds with, are in [§ 6.2](#62-open-decisions-blockeddecision).
> **Inputs:** gh-aw-factory v0.1.6 (gh-aw v1.4.8) and the gh-aw-demo-web repo that it drives, both read from local copies, plus the gh-aw and Claude Code docs as of 2026-12. Cimmeria's own [senpai-review.yml](../../../.github/workflows/senpai-review.yml), [tools/ci-runners/README.md](../../../tools/ci-runners/README.md), [triage-labels.md](../../agents/triage-labels.md) and [development-workflow.md](../../agents/development-workflow.md).
>
> **Historical (2026-12-16):** the Python event factory was retired by [factory-replacement](../factory-replacement/README.md). Kept as a record; nothing is dispatched from here.

## Summary and recommendation

The goal: a human files an issue, robots do triage, spec, slicing, code, tests, docs, review loops and CI repair, and a human approves the finished PR. A person steps in between those two ends only at gates the factory raises itself.

**Findings that shape the design**

1. **gh aw doesn't document Claude subscription auth, but it can carry the token without weakening the sandbox.** Its authentication reference says `CLAUDE_CODE_OAUTH_TOKEN` "is not supported". It documents an `ANTHROPIC_API_KEY`, Anthropic Workload Identity Federation (WIF), or Claude models billed through Copilot. **Correction (2026-12-12):** this note first said that any subscription token in gh aw would defeat the AWF proxy. That was wrong. gh aw v1.4.8 has `sandbox.agent.targets.anthropic.auth-scheme: Bearer`. With it, the subscription token sits in the `ANTHROPIC_API_KEY` secret, only the API proxy holds it, and the proxy sends it as `Authorization: Bearer`. The agent container never sees it, so the sandbox is unchanged ([gh-aw-claude-swap.md](gh-aw-claude-swap.md) § 2-4). Putting the token in `engine.env`, `engine.command` or a harness would expose it, and stays rejected. Whether threat detection inherits the Bearer scheme is unverified. If it doesn't, a narrow lock patch fixes it (§ 4.3, BD-3).
2. **Claude Code itself does document subscription auth in GitHub Actions.** `claude setup-token` mints a one-year `CLAUDE_CODE_OAUTH_TOKEN`, and Anthropic's GitHub Actions page lists it for Pro, Max, Team and Enterprise plans. The same docs limit that token to "ordinary use" by the person who bought the plan, and send products, services and shared secrets to API keys. **The ToS and policy risk is real** ([§ 4.2](#42-subscription-auth-what-anthropic-allows)).
3. **Cimmeria already has a plain-Actions pattern, now used only by the research tier.** `senpai-review.yml` runs a pinned `claude -p` with a read-only `GITHUB_TOKEN`. It holds the App token only in its own non-AI steps, restores `.claude/` and `CLAUDE.md` from the base branch, and passes `--setting-sources user`. That is gh-aw's "the agent proposes, a separate job writes" split, built by hand. The factory generalises it.
4. **The colo runners are unsafe for robot-written code.** `tools/ci-runners/README.md` says "a job on these runners can get root on the node", and node5 runs the production game server and SigNoz. gh aw's self-hosted agent runners must be Linux with Docker. The pool qualifies technically, but agent jobs, and the PR CI for factory branches, must stay off it until the pool has isolation ([§ 4.5](#45-runners)).
5. **The factory's deterministic half is plain Actions.** The Dispatcher, concurrency, the quota guard, stuck-run release, issue close and the finish gate need no AI and no gh aw. That half carries over whatever engine is chosen.

**Recommendation, as ruled.** Build a **hybrid**. The Dispatcher and the label state machine are plain Actions and stdlib Python. Each agent stage is a gh aw workflow with `engine: claude` on `ubuntu-latest` ([§ 4.4](#44-the-gh-aw-stage-shape)). It gets the AWF sandbox, a read-only token, safe outputs and threat detection from gh aw. A deterministic `factory_finish` job then validates the result and writes it with the App token. Lab, Ghidra and x64dbg work goes to a separate plain-Actions research tier on the owner's workstation ([§ 4.5](#45-runners)).

### Owner rulings, 2026-12-12 (final)

| Topic | Ruling |
|---|---|
| Engine (D-EF1, D-EF2, BD-2) | gh aw on GitHub-hosted runners, `engine: claude`. The subscription token from `claude setup-token` goes in the repo secret `ANTHROPIC_API_KEY`, with `sandbox.agent.targets.anthropic.auth-scheme: Bearer` and `engine.env.ANTHROPIC_BETAS: oauth-2025-04-20`. This replaces Option B. The owner accepts the ToS and quota risk of § 4.2 and mints and sets the token personally |
| BD-3 | The lock-patch script is the fallback, built only if the swap test shows that threat detection doesn't inherit Bearer |
| BD-4 | The owner handles token rotation and the risk of sharing quota with interactive work. A quota guard pauses the factory near the limit |
| BD-1 (lab and RE) | Robots may use Ghidra, x64dbg and the lab whenever the factory judges it necessary. There is no lab approval gate and no research-ok label |
| Concurrency (D-EF7) | `FACTORY_MAX_CONCURRENT`, default 5, replaces the single slot. A separate quota guard pauses admission near the usage limit. `FACTORY_DAILY_RUNS` is a tunable cap, default 20. Scheduling is conflict-aware: two writing runs never take issues whose likely paths overlap. Every run gets its own checkout and test database |
| Admission (D-EF3) | Only the owner starts runs, enforced by an actor check on the `factory:go` label event. Comments, mentions, edits and reopens by anyone else are ignored. Anyone may file issues, but nothing runs and no inference output is posted until the owner labels one. The owner takes responsibility for prompt injection. The read-only token and safe-outputs structure stay, because gh aw gives them free, but no further injection-hardening work is planned |
| Research tier (D-EF4) | A plain Actions workflow on `[self-hosted, Windows, cimmeria-lab]`, the owner's workstation, with Ghidra headless, x64dbg and the lab MCP servers. Inference is `claude -p` run locally. No approval gate. Each job gets its own worktree and test database where practical, and `FACTORY_ENABLED` stops it. gh aw needs Linux with Docker, so this tier is separate from gh aw |
| Layout | Workers, automations and a blueprint are laid out so they could be exported to the Warp Open Factory spec v0.1: `.github/factory/workers/<name>/worker.md`, `.github/factory/automations/<name>/automation.md`, `.github/factory/blueprint.md` with named gates whose outputs are `approved` or `revise`. Nothing depends on that spec |

The owner's token and runner steps are manual prerequisites in the campaign ([README § Owner prerequisites](README.md#owner-prerequisites-manual)), not work packets.

## 1. Map of the two reference repos

### 1.1 Factory stages (gh-aw-factory)

Each stage is a gh aw markdown workflow compiled to a `.lock.yml`. A run has these jobs: `pre_activation` (role and bot checks), `activation` (prompt build, lock-hash check), `agent` (AWF sandbox, read-only token), `detection` (an AI threat scan of the proposed writes), `safe_outputs` (writes with the App token) and `conclusion`.

| Stage | Fires on | Role agent | Budget (turns / min) | Writes (safe outputs) | Next |
|---|---|---|---|---|---|
| Research | Dispatcher admit, `/research`, label | researcher | 50 / 25 | 1 comment, labels | Refine |
| Refine | chain, `/refine` | domain-advisor | 40 / 20 | 1 comment (the spec), `size:*`, `risk:*`, `affects:*` | Plan |
| Plan | chain, `/plan` | architect | 40 / 20 | 1 comment; on L or XL, child issues plus `factory:split` | Implement or children |
| Implement | chain, `/implement` | implementer | 120 / 45 | up to 3 PRs (`factory/` branch, `[factory]` title, first line `Factory-Issue: <url>`) | `factory:pr-open` |
| Review | PR opened or pushed | packet-reviewer, trust-boundary-reviewer at R2+ | 40 / 20 | a review comment, never an approval; verdict ship, fix or decision, at most 3 findings | finish-gate |
| Finisher | finish-gate | implementer | 80 / 40 | push to the PR branch, thread replies | Review (at most 2 rounds) |
| Verify | finish-gate | ui-driver | 60 / 30 | comment, `verified` | Docs |
| Docs, Docs Review | finish-gate | doc writer, reviewer | 40 / 15 | push, comment | ready for merge |
| CI Doctor | failed CI on a factory PR | ops | 40 / 15 | push, at most 2 repairs | Review |
| Dreamer | weekday schedule | orchestrator | 60 / 30 | proposed issues | none (a human adds `factory:go`) |

The review lanes cross providers. Implement runs on MAI, and Review and Finisher have OpenAI and Anthropic variants. A second lane starts when the diff drifts by more than 50 lines or 3 files.

### 1.2 Dispatcher (plain Actions, no AI)

| Event | Job | Output |
|---|---|---|
| `factory:go` or `factory:ready` added; schedule; a stage finished | `admit` | Checks that the person who added the label has write access, checks `Blocked by:` lines, takes the oldest issue first. Holds a slot with `factory:active` (default 3 slots; Cimmeria uses `FACTORY_MAX_CONCURRENT`, default 5) and starts the first stage with `workflow_dispatch` |
| A stage run ends failed, cancelled, timed out or with a startup failure (matched by run name `Factory: <Stage> #<n>`) | `release` | Frees the slot. Sets `factory:needs-human` with the three-part comment. A green run whose agent was skipped is dispatched once more |
| A PR with a `Factory-Issue:` line merges | `close` | Closes the issue once all its PRs have merged |
| Review succeeds | `finish-gate` | Waits for the Copilot review (15 min), then starts Finisher, the next review lane, Verify, Docs, or posts "ready for merge" |
| A factory PR opens | `pr-loop-start` | Status comment, `factory:pr-open` (frees the slot) |
| Docs done, the Finisher stalls | `docs-done`, `finisher-stall` | Next step, or needs-human |

`strategy: centralized` makes `gh aw compile` generate one router, `agentic_commands.yml`, which turns comments and labels into `workflow_dispatch` calls. Before it existed, 62% of runs were skipped runs. `workflow_run` fires only from the default branch, so the Dispatcher must live on `main`.

### 1.3 Demo repo

The demo repo installs the factory with `gh aw add` and upgrades it rather than editing it. Its own workflows are `web-ci`, `deploy-web`, `harness`, `sync-labels` and `copilot-setup-steps`.

Its harness mirrors Cimmeria's: `.github/agents/` (architect, orchestrator, ops, packet-coder, packet-reviewer, implementer, researcher, domain-advisor, trust-boundary-reviewer, ui-driver), skills, hooks (`orchestrator_guard`, `shell_guard`, `report_contract`), rulesets (`main.json`, `harness-files.json`), CODEOWNERS, `labels.yml`, issue forms and `tools/harness` (`ship`, `lane`, `delegation`). The factory loads each role agent's body with `{{#runtime-import .github/agents/<name>.agent.md}}`, adds the optional `.github/factory/overrides/<stage>.md`, and puts its own ground rules ahead of both.

### 1.4 What the demo's numbers teach

- **Inference was cheap; coordination wasn't.** The factory made 98 agent runs for 1,466 Copilot credits, about $15. Review was the most expensive stage. The interactive Opus session that built the whole setup cost about $358.
- **Skipped runs cost money on private repos.** There were 2,171 skipped runs and 224 cancelled ones (187 cancelled before the agent started). The Dispatcher billed 406 minutes, about one minute per event. A public repo pays nothing for hosted minutes.
- **Lesson for Cimmeria:** keep the router centralized, keep the stage count small, and let the Dispatcher stay deterministic.

## 2. Target pipeline as a state machine

### 2.1 States

The labels are the state, and only the Dispatcher and the apply jobs change them. A human sets three things: `factory:go`, a gate answer (removing `factory:needs-*`), and the final merge. The existing triage labels map onto these: `ready-for-agent` becomes the precondition for `factory:go`, and `ready-for-human` stays outside the factory.

| State | Label | Who sets it | Counts toward `max_concurrent` |
|---|---|---|---|
| New | none, or `needs-triage` | the submitter | no |
| Queued | `factory:go` | **H0**: the owner only ([D-EF3](#62-open-decisions-blockeddecision)) | no |
| Research requested | `factory:research` (done: `factory:researched`) | the apply job, when a stage asks for a lab or RE probe | no, until admitted |
| Active | `factory:active` plus a stage marker (`factory:triaged`, `factory:specced`, `factory:planned`) | Dispatcher | yes |
| Split | `factory:split` on the parent; the children are queued with `Blocked by:` lines | Plan apply job | no |
| PR loop | `factory:pr-open` (issue); `factory:in-review`, `factory:changes-requested`, `factory:repair-1/2` (PR) | apply jobs | no; capped by PR-loop concurrency |
| Ready for approval | `factory:ready-for-approval` on the PR; the PR leaves draft | finish gate | no |
| Owner gate | `factory:needs-owner` | any stage | no |
| Lab gate | `factory:needs-uat` | Spec or Verify | no |
| Stuck | `factory:needs-human` | release job, round caps, any stage | no |
| Quota pause | `factory:paused-quota` | apply job, on a usage-limit error; the quota guard also stops admitting near the limit | no; resumes on its own |
| Blocked | `factory:blocked` | admit (an open `Blocked by:` issue) | no |
| Done | issue closed | `close` job | no |

### 2.2 Transitions

```mermaid
stateDiagram-v2
    New --> Queued: H0 factory:go (write-access human)
    Queued --> Blocked: open Blocked-by
    Blocked --> Queued: blocker closed
    Queued --> Triage: admit (slot free)
    Triage --> Spec
    Spec --> Plan
    Spec --> OwnerGate: owner-gated path or wire claim
    Plan --> Split: size L or XL
    Split --> [*]: children run; parent closes with them
    Plan --> Implement
    Implement --> Review: PR opened (draft)
    Review --> Finisher: verdict fix (round under cap)
    Finisher --> Review
    Review --> OwnerGate: verdict decision
    Review --> CIDoctor: required CI red
    CIDoctor --> Review
    Review --> Docs: verdict ship and CI green
    Docs --> Verify
    Verify --> LabGate: needs in-game UAT
    Verify --> Ready
    LabGate --> Ready: H-lab done
    OwnerGate --> Queued: H-owner answers and removes label
    Ready --> Merged: H-final approve and merge queue
    Merged --> [*]
```

| From | Event | Fires | To | Guard |
|---|---|---|---|---|
| New | `factory:go` added | Dispatcher `admit` | Queued, then Active | The person who added the label passes the admit list. The body is read only as data |
| Active | admit | `factory-triage` (Haiku) | Active, `triaged` | Adds `affects:*`, `size:*`, `risk:*`. Flags duplicates. Predicts the owner-gated paths |
| `triaged` | chain | `factory-spec` (Sonnet, domain advisor picked by `affects:*`) | `specced`, or Owner gate | Reconciles the ticket against `docs/protocol/`, the RE notes and the seeds. Writes acceptance criteria, the test type and the doc-map rows. Open questions become `BlockedDecision` items and the issue goes to the owner gate |
| `specced` | chain | `factory-plan` (architect) | `planned`, or Split | S or M: one slice spec in a comment. L or XL: child issues of about one packet each (≤ ~40k working tokens), with `Blocked by:` lines carrying the old wave order |
| `planned` | chain | `factory-implement` (packet-coder or rust-gameserver-dev) | PR loop | Patch artifact, then the apply job opens a draft PR on `factory/<n>-<slug>` |
| PR loop | PR opened or pushed | `factory-review` (packet-reviewer; server-authority-enforcer or network-security-auth at R2+) | ship, fix or decision | A comment review only, never an approval. At most 5 numbered fix notes |
| fix | finish gate | `factory-finisher` | Review | At most 2 rounds, then needs-human |
| CI red | `check_suite` or `workflow_run` on a `factory/*` head | `factory-ci-doctor` | Review | At most 2 repairs. An infrastructure failure goes to needs-human. It never adds `continue-on-error` |
| ship and green | finish gate | `factory-docs`, then `factory-docs-review` | Verify | At most 2 docs rounds. Walks [doc-update-map.md](../../agents/doc-update-map.md) |
| docs done | finish gate | `factory-verify` | Ready, or Lab gate | Runs the wireclient e2e scenarios, the live-DB tests and the frontend logic UAT. In-game checks go to the research tier (`factory:research`) |
| any stage asks for a probe | admit | `factory-research` (workstation, `claude -p`) | `researched` | An allowlisted probe from `.github/factory/research-probes.json`. Lab, Ghidra or x64dbg, with no approval gate (BD-1) |
| Ready | human approves | merge queue (`ci gate`) | Merged | Only a human approves or enqueues |
| Merged | PR closed and merged | Dispatcher `close` | Done | All PRs that name the issue have merged |

### 2.3 Human gates

| Gate | When | What the human does | Never done by a robot |
|---|---|---|---|
| **H0 admission** | every issue | Reads the body, including anything aimed at robots, and adds `factory:go` | Adding `factory:go` (the admit check rejects bot actors) |
| **H-owner** | wire change, new opcode, wire crypto, client patch or client UI; an owner-gated path; a new dependency; a `decision` verdict; spec questions | Answers in a comment, then removes `factory:needs-owner` | Any change to an owner-gated path without that removal on record |
| **H-plan** (optional, [D-EF6](#62-open-decisions-blockeddecision)) | L or XL before the split | Removes `factory:needs-owner` from the plan | none |
| **H-lab** | an in-game acceptance test the research tier can't settle | Runs the UAT, or accepts the research tier's evidence | Nothing: under BD-1 robots may use the lab whenever the factory judges it necessary |
| **H-final** | every PR | Reviews, approves, enqueues | Approving, merging, releasing, deploying |

### 2.4 Escalation and stuck handling

- **Three-part comment.** Every `needs-*` label comes with a comment headed "Why it stopped / What to check / To resume", as in the factory. A CI test enforces this, as `needs-human-audit.test.cjs` does there.
- **Stuck runs.** `release` frees the slot on a failed, cancelled, timed-out or startup-failure run. A green run whose agent did nothing is dispatched once more, then goes to needs-human.
- **Round caps.** Finisher 2, CI Doctor 2, Docs 2, a loop-back once. Over the cap, the PR gets needs-human. Turn and time budgets are enforced per stage with `--max-turns` and `timeout-minutes`.
- **Quota.** A usage-limit error becomes `factory:paused-quota`, not needs-human. The hourly Dispatcher tick tries again after the reset. A pause longer than 24 hours goes to needs-human.
- **Stale handoff.** The finish gate compares the PR's `head_sha` with the reviewed SHA and drops a stale result.
- **Steering detected.** Any stage that finds instructions aimed at itself in the input stops, adds needs-human and quotes nothing it was told to run.
- **Requeue.** Removing the gate label requeues the issue at its last completed stage. The apply jobs record the stage marker for this.

## 3. Rules audit

The test for keeping a rule: does it protect a real invariant (no secrets, no client or seed rehosting, the green-CI merge gate, owner decisions on wire changes), or does it measurably buy quality? Rules that exist only to manage local sessions on one Windows machine are dropped for the factory and kept for local work.

| Rule or mechanism | Verdict | Why, and the factory form |
|---|---|---|
| `external/` and the game client are not in git; `setup.ps1` | **Keep** | Invariant (no rehosting). A path guard rejects `game/`, `external/`, archives and large binaries. Agents never download the client or the seed |
| Never rehost or mirror the client seed RAR | **Keep** | Invariant. Deterministic diff scan plus prompt rule. The agent network allowlist leaves out archive mirrors |
| No secrets, IPs, credentials or account names in commits or memory | **Keep** | Invariant. Diff scan in the apply job (secret patterns, private address ranges) on top of GitHub push protection |
| Merge queue, required `ci gate`, squash | **Keep** | Invariant (green-CI gate). The factory App is never a bypass actor. No new write deploy keys, since any of them bypasses the queue |
| New opcodes, wire crypto and client UI need a maintainer decision; prefer server-authoritative changes | **Keep** | Invariant. Becomes H-owner, keyed on an owner-gated path list ([D-EF5](#62-open-decisions-blockeddecision)) |
| Seeds are the source of truth; no `db/scripts` migrations | **Keep** | Prevents drift. The path guard rejects `db/scripts/`. Seed edits go through the `seed-change` checks and raise the issue to R2 |
| A ticket is a claim, not evidence; check `docs/` first; wire typeID = clientIndex | **Keep** | Cheap and lifts quality. The Spec stage's prompt carries `domain.md` and the dispatch-table rule |
| Look for an existing tool first | **Keep** | Prompt rule for Plan and Implement |
| Tests that fail when the fix is reverted (TESTING.md) | **Keep** | Review checks it. Verify runs the tests |
| Docs per PR (doc-update-map) | **Keep** | The Docs stage does this |
| Pre-PR checks | **Adapt** | `tools/factory/check.sh` runs the same commands as the CI jobs for the touched crates. CI stays authoritative |
| File caps 500 soft, 700 hard | **Keep** | Make it a CI check if it isn't one. Review flags misses |
| Generated blocks belong to `regen.py` | **Keep** | The path guard rejects edits between `gen:` markers. `regen-docs` keeps regenerating them |
| Status docs change once per campaign | **Adapt** | The factory never edits `docs/gap-analysis*` or `docs/project-status.md`. A human-approved roll-up PR does, on a cadence ([D-EF11](#62-open-decisions-blockeddecision)) |
| Every button press gets feedback on the first press; REPL-style logic UAT for frontend changes | **Adapt** | A review checklist item, plus an automated logic UAT in Verify. A human UAT happens only at H-final or H-lab |
| Lab UAT: ask the user first; Haiku lab drivers | **Adapt (ruled BD-1)** | The research tier runs on the owner's workstation and may use the lab, Ghidra and x64dbg whenever the factory judges it necessary, with no approval gate. Interactive sessions keep the `lab-uat` skill's ask-first rule |
| Build lane; the hook refuses direct `cargo` | **Drop (hosted) / keep (local and research tier)** | A hosted job is one ephemeral checkout and doesn't load the hook. The research tier runs on the shared desktop, so any compile there goes through `tools/build-lane/lane.ps1` |
| Windows with PowerShell 7 is the validated platform | **Adapt** | Hosted stages run on Linux, as CI already does. Only the research tier runs on Windows. The six crates the Linux build excludes (`cimmeria-app`, both editors, `client-telemetry`, `client-patches`, `lab`) are out of scope at first: `affects:windows` goes to H-owner ([D-EF14](#62-open-decisions-blockeddecision)) |
| One worktree and one test DB per parallel agent; never `git worktree prune`; retire on merge | **Keep (ruled)** | Hosted jobs get a fresh checkout and their own `postgres:17.9` service container. A research job makes its own worktree with `mk-worktree.ps1` and its own `sgw_<name>` database with `reload-db.ps1`, and removes both with `rm-worktree.ps1`, never `git worktree prune`. Branches go with `delete_branch_on_merge` |
| `ship pr` / `ship merge --retire`, the ship-pr skill | **Drop (factory) / keep (local)** | The apply job opens PRs. A human merges |
| Orchestrator persona by default, with no shell | **Drop (factory)** | The deterministic Dispatcher is the orchestrator. Agent jobs pass `--setting-sources user` and load one role body, as senpai does ([§ Headless and CI launches](../../agents/development-workflow.md#headless-and-ci-launches-get-the-orchestrator-too)) |
| Campaign packets: architect, packet-coder at ~40k, packet-reviewer loops, waves | **Adapt** | Plan = architect, a slice = a packet, a child issue = a packet PR. `Blocked by:` replaces wave order. The per-PR review loop replaces wave reviews. A campaign folder only for L and XL parents |
| Report files and one-line returns; `RESUME.md` | **Drop** | Stage marker comments, labels and run logs are the ledger. A resume is the issue's last marker |
| Model routing (Haiku codes, Sonnet reviews, Opus writes no code) | **Adapt** | Haiku for triage and CI Doctor. Sonnet for spec, implement, finisher and docs. Opus for plan and for review at R2+. The factory's cross-provider review lane doesn't exist on one subscription. A different role and model stands in for it |
| Adversarial reviewer per PR | **Keep** | Becomes the Review stage. Read-only shell, diff given as files |
| Copilot review suspended; CodeRabbit merge-on-green when rate limited | **Adapt** | The finish gate never waits for Copilot (wait set to 0). CodeRabbit comments are optional, untrusted input to the Finisher |
| Senpai review (opt-in, API budget) | **Keep** | Stays a human-requested extra, and is the template for the research tier's `claude -p` call |
| Agent board | **Drop (factory)** | Cross-session chat, and an injection surface. Factory state lives in labels and comments. Board content stays data |
| Committed agent memory | **Adapt** | Agents read `.claude/agent-memory/`. Only the Docs stage may add memory, inside the PR, under the same no-secrets scan |
| Fix warranted adjacent issues in the same pass | **Drop (factory)** | Robots stay in scope. Adjacent findings become at most 2 `factory:proposed` issues, which need H0 |
| Release via `/release`; colo deploy; Key Vault | **Keep, human-only** | A "deploy candidate" is a ready PR plus its built container image. Release stays a human chatops command |
| Agent messages are never consent | **Keep** | Gates are labels, and the Dispatcher checks the actor of each label event. Comment text never opens a gate |
| Self-hosted pool kill switch `CI_LINUX_RUNNER` | **Keep** | The factory adds its own `FACTORY_ENABLED` ([§ 5.7](#57-kill-switch)) |
| Say up front what was tested and what wasn't | **Keep** | Required "Tested / Not tested" block in the PR body. Review rejects PRs without it |

## 4. Engine substitution

### 4.1 What gh aw accepts

- **Engines.** `engine.id` must be a literal (`copilot`, `claude`, `codex` and so on). The factory is tested only with `copilot`. Engine options: `model`, `version`, `env`, `args`, `command` (a replacement executable; it skips the installer but not AWF), `api-target`, `harness` (wrapper scripts), `permission-mode` (default `dontAsk`), `max-turns`.
- **Claude auth.** `ANTHROPIC_API_KEY`, or WIF through `engine.auth`. Claude can also be billed through Copilot: `model: copilot/claude-...` plus `permissions: copilot-requests: write`, which needs an org-owned repo with centralized Copilot billing; otherwise a `COPILOT_GITHUB_TOKEN` (a fine-grained PAT with Copilot Requests).
- **Subscription tokens.** "`CLAUDE_CODE_OAUTH_TOKEN` is not supported by GitHub Agentic Workflows": that secret is ignored. The supported route is different: put the subscription token in `ANTHROPIC_API_KEY` and set `sandbox.agent.targets.anthropic.auth-scheme: Bearer`, so the API proxy sends it as a Bearer token ([gh-aw-claude-swap.md](gh-aw-claude-swap.md) § 2). The swap test (campaign step EF-U2) proves it end to end before Cimmeria uses it.
- **Sandbox.** The AWF API proxy holds the key. The agent container reaches only the allowlisted domains and never contacts `api.anthropic.com` itself.
- **Cost controls.** `max-turns` (default 500), `max-ai-credits` (default 1,000 per run, cap 10,000), `max-daily-ai-credits` (default 5,000 per workflow), `timeout-minutes`.

### 4.2 Subscription auth: what Anthropic allows

- **Documented:** `claude setup-token` makes a one-year OAuth token "for CI pipelines and scripts", on Pro, Max, Team and Enterprise plans. Both `claude-code-action` and plain `claude -p` read it from `CLAUDE_CODE_OAUTH_TOKEN`. Under the ruled route the same token value sits in `ANTHROPIC_API_KEY` and the AWF proxy sends it as `Authorization: Bearer` (§ 4.1). The research tier uses the workstation's own Claude login instead.
- **Limits:** the Consumer Terms bar automated access "except when you are accessing our Services via an Anthropic API Key or where we otherwise explicitly permit it". The Actions docs are that explicit permission, for the plan holder's own use. The legal and compliance page says OAuth is "designed to support ordinary use of Claude Code", that anyone building products or services "should use API key authentication", and that Anthropic "may enforce… without prior notice". The Actions page sends secrets shared across repositories to API keys, because the token "is tied to the subscription of the person who ran setup-token". Credentials may not be shared.
- **Usage windows** are per session and per week, per seat. The exact Max limits weren't confirmed. The factory and the owner's interactive sessions draw on **the same quota**.

> **ToS and policy risk, plainly.** One owner running Claude Code in their own public repo, on issues they personally admit, with their own token, fits Anthropic's documented use. Each of these moves it toward "a service" and API-key territory:
> - other maintainers admitting issues (their work billed to the owner's seat);
> - public submitters' issues processed with little human screening;
> - round-the-clock unattended volume;
> - the token used from more than one repo.
>
> Enforcement can come without notice and would hit the owner's interactive Claude use too. Hence: owner-only admission, a concurrency cap, a quota guard, a daily run cap, a token used by no other repo, and a prepared switch to an API key or WIF ([D-EF1](#62-open-decisions-blockeddecision), [D-EF2](#62-open-decisions-blockeddecision)). Only the owner can mint the token and accept this risk. Whoever drives the AI on the owner's behalf can't.
>
> **Ruled 2026-12-12 (final):** the owner accepts this risk, mints the token, rotates it and carries the shared-quota risk (D-EF2, BD-4). The limits that stay: owner-only admission, `FACTORY_MAX_CONCURRENT` (default 5), the quota guard, `FACTORY_DAILY_RUNS` (default 20), a token no other repo uses, and the switch to an API key or WIF kept ready. Moving to an API key is a one-secret change: delete the `auth-scheme` line and store an API key in the same secret.

### 4.3 Engine options

| | A: gh aw + API key or WIF | B: plain Actions + `claude -p` + subscription | C: gh aw + Copilot-billed Claude | **D: gh aw + subscription token as a Bearer key (ruled)** |
|---|---|---|---|---|
| Supported | yes | by Anthropic; not by gh aw | yes | by both pieces: Anthropic documents the token for CI, and gh aw documents `auth-scheme: Bearer`. The combination is undocumented, so EF-U2 proves it |
| Billing | Anthropic API per token (senpai already has a service-account key) | the owner's seat; shares the interactive quota | Copilot premium requests | the owner's seat; shares the interactive quota |
| Key isolation from the agent | AWF API proxy | none: the token sits in the agent process's environment | AWF | AWF API proxy: the agent container never sees the token |
| Safe outputs, threat detection, integrity filter | built in | hand-built | built in | built in. If detection doesn't inherit Bearer, a narrow lock patch fixes it (BD-3, EF-25) |
| Reuses the factory workflows | mostly | the Dispatcher and prompts yes; stage YAML is new | mostly; it's the tested engine | mostly, as A |
| ToS risk | none | medium, growing with scale | none (within Copilot terms) | medium, growing with scale (same as B) |
| Verdict | the fallback (one-secret switch) | **superseded**; survives only as the workstation research tier's `claude -p` | not chosen (needs Copilot billing) | **chosen** |

### 4.4 The gh aw stage shape

Each agent stage is a markdown source `.github/workflows/factory-<stage>.md`, compiled by `gh aw compile` (pinned v1.4.8) into `factory-<stage>.lock.yml`. The lock is generated: never hand-edited, marked `linguist-generated`, and exempt from the 700-line file cap (campaign decision D-EF27). The Dispatcher reaches it only by `workflow_dispatch`, and it keeps the plain-Actions contract: the workflow is named `Factory: <Stage>`, the run is named `Factory: <Stage> #<n>` (what `release` matches), and the concurrency group is `factory-<n>`.

1. **Run control** (frontmatter). `on: workflow_dispatch` with the `issue` input; a top-level `if:` that needs `vars.FACTORY_ENABLED == 'true'` and `refs/heads/main`; `roles: all`, because a dispatch already needs write access and the prepare step checks the actor exactly.
2. **Prepare step** (frontmatter `steps:`, on the host before the agent starts). Runs `factory.py prepare` with the read-only `github.token`. It checks that the actor is the factory App or an admitter, and that the issue holds `factory:active`. It writes the context files to `/tmp/gh-aw/agent/factory-context/` and fails the job if it wrote none.
3. **Agent** (gh aw `agent` job, AWF sandbox). `engine: claude` with the stage's model, `ANTHROPIC_BETAS: oauth-2025-04-20`, `sandbox.agent.targets.anthropic.auth-scheme: Bearer`, `strict: true`, `max-turns` and `timeout-minutes` from `stages.json`. Read-only tools (`edit` off, no bash) for Triage. The prompt is the shared ground rules (`.github/workflows/shared/factory-base.md`), then the worker body (`.github/factory/workers/<stage>/worker.md`, through `runtime-import`).
4. **Safe outputs, staged.** `add-comment` (1), `add-labels` (allowlist) and `noop`, all with `staged: true`, plus threat detection. gh aw validates the output and scans it, but writes nothing.
5. **`factory_finish`** (a custom job, no AI). Downloads the agent artifact, runs `factory.py finish` to turn gh aw's `agent_output.json`, the detection verdict and the error flags into the factory's `proposals.json` and `outcome.json`, then runs `factory.py apply` with the App token. Apply is the single writer: it validates against the label allowlist, posts the comment with its marker and footer, moves the labels, ends the run (removes `factory:active`), and records usage for the quota guard.

Staging the safe outputs keeps one writer and one validation path for every stage, including the research tier, which has no gh aw.

A run that fails before apply leaves `factory:active` set, so the Dispatcher's `release` escalates it as before.

**Dry run (D-EF19, amended).** `FACTORY_DRY_RUN` drives the plain-Actions agent jobs only: P0's Triage stub and the research tier's stub mode. The gh aw lock ignores it, so the owner clears it after EF-U0. To stop inference, use the Pause or Stop levels in § 5.7.

### 4.5 Runners

| Pool | What it is | Verdict for agent jobs | Verdict for factory PR CI |
|---|---|---|---|
| `ubuntu-latest` (GitHub-hosted) | Ephemeral, free for a public repo, no colo sccache | **Use** (Phase 1 onward). Rust builds are slower, so Implement gets 60-90 minutes and `Swatinem/rust-cache`-style caching | **Use** for `factory/*` heads (extend the existing fork and Dependabot routing expression) |
| `cimmeria-linux`, `cimmeria-linux-quick` (node5, node2, node1) | Ubuntu 24.04 runner containers, each with a privileged dind. State persists between jobs. Egress goes through the workstation exit proxy | **Never.** A job can get root on the node. node5 hosts production. The Redis password sits in every job's environment | Only after H-final: the `merge_group` run, which a human has already approved |
| A future `cimmeria-agent` pool | A non-production node, `--ephemeral` runners, no privileged dind (Sysbox or rootless), its own egress allowlist | An option once hosted build times hurt ([D-EF4](#62-open-decisions-blockeddecision)) | Same |
| `windows-latest` and the node3 Windows pool | The Windows builds | Not in Phase 1 | Unchanged |
| `[self-hosted, Windows, cimmeria-lab]` (the owner's workstation) | One runner registered by the owner (M7), running as the owner's user, with Ghidra headless, x64dbg, the lab MCP servers, the local test Postgres and a logged-in Claude Code | **Research tier only** (`factory-research.yml`, plain Actions, local `claude -p`). One job at a time (concurrency group `factory-research`). Never gh aw: gh aw needs Linux with Docker | Never |

gh aw puts only the `agent` job on `runs-on` (framework jobs use `runs-on-slim`), needs Linux with Docker, runs AWF rootless, and serializes jobs that share one Docker daemon. Whether AWF works inside Cimmeria's per-runner dind is unverified, which is one more reason the hosted pool runs every gh aw stage.

**Research tier safety.** A self-hosted runner on a public repo runs any workflow that names its labels. So: the repo requires approval for workflow runs from all outside contributors (M7). If the repo is owned by an organization, the runner sits in a group limited to `factory-research.yml` on `main`. No other workflow names the `cimmeria-lab` label, which a structural test enforces. The research job holds no App token: it uploads its result, and a hosted `apply` job writes it.

### 4.6 Cost, rate limits and concurrency

- **Compute is free** (public repo, hosted runners), so the cost is inference.
  - **Option D (ruled):** inference comes out of the owner's seat quota, competing with interactive work. gh aw still reports notional AI credits (`aic`) per run, which the quota guard counts.
  - **Option A:** per token. Senpai caps a Sonnet review at $1.50 and 25 turns. The demo averaged about $0.15 per agent run, on much smaller web issues. Expect Cimmeria's Rust packets to cost several times more. Measure in Phase 1 before setting budgets.
- **Concurrency:** `FACTORY_MAX_CONCURRENT`, default 5 ([D-EF7](#62-open-decisions-blockeddecision)). Every issue holding `factory:active` counts, research runs included. PR-loop stages will share the same budget, because on one seat they draw the same quota.
- **Quota guard:** separate from the concurrency cap. Every apply records the run's `aic` on a ledger issue (label `factory:usage`). Admit sums the last 5 hours and the last 7 days, and stops admitting once either sum reaches `FACTORY_QUOTA_PAUSE_PCT` (default 80) percent of `FACTORY_QUOTA_5H` or `FACTORY_QUOTA_7D`. A usage-limit error also writes a pause marker that holds admission for 5 hours. The thresholds are placeholders until the owner calibrates them from the P1 measurements (BlockedDecision D-EF28).
- **Conflict-aware scheduling:** Triage records the issue's likely paths. Admit never runs two writing stages whose paths overlap, and a writing stage with no recorded paths runs alone. In P1 no stage writes code, so the rule is in place but has nothing to hold back.
- **Concurrency groups:** `factory-dispatcher` (global, no cancel); `factory-<n>` per issue (no cancel); `factory-pr-<n>` per PR (cancel only for an older Review on a newer head).
- **Budgets per stage** (gh aw `max-turns` and `timeout-minutes`; the research tier passes the same to `claude -p`):

  | Stage | Turns | Minutes | Model |
  |---|---|---|---|
  | Triage | 20 | 10 | Haiku |
  | Spec | 40 | 20 | Sonnet |
  | Plan | 40 | 20 | Opus |
  | Implement | 120 | 90 | Sonnet |
  | Review | 40 | 20 | Sonnet; Opus at R2+ |
  | Finisher | 80 | 60 | Sonnet |
  | CI Doctor | 40 | 20 | Haiku |
  | Docs | 40 | 15 | Sonnet |
  | Verify | 60 | 45 | Sonnet |
  | Research (workstation) | per probe, at most 60 | per probe, at most 60 | Opus |

- **Daily cap:** `FACTORY_DAILY_RUNS` (repo variable, default 20). The Dispatcher counts today's stage runs and stops admitting new work at the cap. Work already in progress may finish its current stage.

### 4.7 Fallback ladder

1. If the subscription is throttled, or the owner needs the quota back: set `FACTORY_MAX_CONCURRENT=0`. Issues wait in Queued and nothing is lost.
2. If ToS exposure grows, maintainers want to admit issues, or the volume rises: store an Anthropic API key in the same `ANTHROPIC_API_KEY` secret and delete the `auth-scheme: Bearer` and `ANTHROPIC_BETAS` lines (Option A), then recompile. Nothing else changes.
3. If a gh aw upgrade breaks the Bearer route: keep `gh aw` pinned, and the lock guard fails CI before a broken lock reaches `main`. Check the factory repo's licence before copying any code; otherwise reimplement from the design.

## 5. Safety

### 5.1 Permission model

| Credential | Held by | Scope |
|---|---|---|
| `GITHUB_TOKEN` | gh aw agent jobs (prepare step included), the research job | `contents: read` plus `issues`/`pull-requests: read`. Never write |
| Factory GitHub App token | `factory_finish`, the research `apply` job, the Dispatcher (non-AI steps only, all on hosted runners) | Contents, Issues, Pull requests: write. Actions: write (to dispatch). **No Workflows, Administration or Secrets permission.** Not a ruleset bypass actor. A separate App from Senpai ([D-EF8](#62-open-decisions-blockeddecision)) |
| `ANTHROPIC_API_KEY` repo secret, holding the subscription token | the AWF API proxy only (host env of the agent and detection steps, `--exclude-env` for the container); the lock guard enforces this | Inference only. Revocable. Used by no other repo. Rotated by the owner (BD-4) |
| The workstation's own Claude Code login | the research job's local `claude -p` | Inference only, on the owner's machine. Never in a repo secret |
| None of these | fork PRs, Dependabot | Fork PRs get no secrets, and the factory never runs on them |

The App token is what makes CI fire on factory PRs; `GITHUB_TOKEN` events don't trigger workflows. The App still can't approve, merge or change rulesets.

### 5.2 Safe outputs and the apply allowlist

gh aw's staged safe outputs constrain what the agent may propose. The factory's apply step then enforces this table before any write, for gh aw stages and the research tier alike.

| Output | Max per run | Constraints |
|---|---|---|
| Issue or PR comment | 1, plus the stage marker | Starts `### Factory: <stage>`. `needs-*` comments must have the three parts |
| Labels added or removed | allowlist per stage | Only `factory:*` (except `factory:go`), `size:*`, `risk:*`, `affects:*` |
| Pull request | 1 (Implement) | Draft, `factory/<n>-<slug>`, `[factory]` title, first line `Factory-Issue: <url>`, a Tested / Not tested block, no closing keyword |
| Push to a PR branch | 1 (Finisher, CI Doctor, Docs) | Only to `factory/*` heads; the head SHA must match the reviewed SHA |
| Proposed issue | 2 (Plan for children; others as `factory:proposed`) | Children inherit the parent's `Blocked by:` lines. Proposed issues never get `factory:go` |
| Noop | 1 | Ends the stage with no writes |

Whatever the apply job rejects goes to needs-human with the rejected item named. Nothing is partly applied.

### 5.3 Fork PRs and outside contributors

- The factory acts only on issues admitted by H0, and on PRs whose head is a `factory/*` branch in the same repo.
- It never checks out or builds fork code, and never uses `pull_request_target` with a PR checkout.
- An outside PR is handled as today: required approval for first-time contributors, with the CI routing that keeps forks off the colo.
- A maintainer can ask for a factory review of a fork PR (`factory:review`). That review reads the diff as a file and runs nothing.

### 5.4 Prompt injection and token exposure

**Owner ruling (2026-12-12):** the owner takes responsibility for prompt injection. The structure below stays because gh aw gives most of it free; no further injection-hardening work is planned.

- **Nothing runs on an unlabelled issue.** No factory workflow triggers on `issue_comment`, `issues: opened`, `edited` or `reopened`, or on slash commands or mentions. Only the owner's `factory:go` label event starts a run, and the Dispatcher checks that event's actor. No inference output is ever posted on an issue the owner hasn't labelled.
- **The issue text is untrusted even after H0.** Anyone can file an issue in the public repo. The owner reads the body before labelling it.
- **Inputs are data files** written by `prepare`. Only comments by the App or by people with write access are included. The ground rules come first and say that text in the inputs never changes rules, workflows, permissions, secrets, CI or labels.
- **The token stays out of the agent.** AWF's API proxy holds `ANTHROPIC_API_KEY`; the container gets only the proxy address. The lock guard fails CI if a compiled lock ever puts the secret anywhere else.
- **Read-only stages** (Triage, Spec, Plan, Review) get no Bash at all. Research jobs on the workstation get the probe's tool allowlist only.
- **Diffs pass a deterministic scan** in `apply` before any push (from P3). The CI and H-final come after that.

### 5.5 Never without a human

Robots never:

- Approve, merge, enqueue or enable auto-merge on any PR.
- Run `/release`, deploy to the colo, publish or sign a client patch or manifest.
- Add `factory:go`, remove a `factory:needs-*` label, or add `full-ci`, `senpai` or `coverage`.
- Change wire encryption, add an opcode, or change a client patch or client UI without H-owner on record.
- Touch `.github/` (workflows, rulesets, CODEOWNERS), secrets, runner config (`tools/ci-runners/`) or the factory's own prompts.
- Add a `db/scripts/` migration, rehost the client or the seed, or download either.
- Use the lab, a live client, Ghidra or x64dbg outside the research tier. Inside it they may, with no approval gate (BD-1).
- Edit the status docs or generated blocks.
- Post to the agent board, Discord or anything outside GitHub.

### 5.6 Path guards

`.github/factory/owner-gated-paths.txt` (the starting list; the owner confirms it under [D-EF5](#62-open-decisions-blockeddecision)) holds:

- `crates/mercury/`, `crates/wire/`, `crates/defs/`, `crates/auth/`;
- `crates/patch-wire/`, `crates/patchset/`, `crates/client-*/`;
- `docs/protocol/` and the entity definition sources.

A diff that touches these needs H-owner on record. `.github/factory/forbidden-paths.txt` rejects outright: `.github/`, `tools/ci-runners/`, `db/scripts/`, `game/`, `external/`, `docs/gap-analysis*`, `docs/project-status.md`, `.claude/settings*.json` and `.claude/hooks/`. Spec flags gated paths early, and `apply` enforces both lists on the final diff.

### 5.7 Kill switch

| Level | Action (PowerShell) | Effect |
|---|---|---|
| Pause | `gh variable set FACTORY_MAX_CONCURRENT --body 0` | No new admissions. Running stages finish |
| Drain | `gh workflow disable "Factory: Dispatcher"` | Nothing chains. Every run in flight ends at its current stage |
| Stop | `gh variable set FACTORY_ENABLED --body false`, then cancel every in-flight `Factory:` run (`gh run list --json databaseId,name,status` piped to `gh run cancel`); the `release` job, or a person, moves `factory:active` to `factory:needs-human` | Every stage workflow, research included, checks the variable before it starts |
| Cut writes | Suspend the factory App's installation | Every write fails at once, whatever is running |
| Cut inference | `gh secret delete ANTHROPIC_API_KEY`; revoke the token from the owner's Claude account; stop the workstation runner service | No stage can run a model |
| Resume | Enable the stages, then set `FACTORY_ENABLED=true`, enable the Dispatcher last and run it once | Picks up from the last stage markers |

## 6. Rollout, decisions and risks

### 6.1 Phases

| Phase | Scope | Exit criteria |
|---|---|---|
| P0 Setup | Factory App. Labels, variables, path lists. Dispatcher with unit tests (no AI). Label-gate and three-part-comment checks. No inference secret needed | Dispatcher dry run on test issues: admit, release and close all work, no stage runs |
| P1 Shadow | The swap test (EF-U2) first. Then Triage on gh aw (comment and `size:*`/`risk:*`/`affects:*` labels only, on owner-admitted issues), the quota guard, conflict-aware admission, owner-actor admission and the workstation research tier. `FACTORY_MAX_CONCURRENT` 5. Spec moved to P2 (D-EF15) | 10 issues. Triage comments judged useful by the owner. Quota use measured and the guard calibrated. At least one research run end to end. No injection steering |
| P2 Spec and Plan | Spec, then Plan and the split into children | 10 specs judged useful. 3 L issues split into packet-sized children with correct `Blocked by:` lines |
| P3 Build | Implement and Review on S and M issues at R0 or R1. Draft PRs. Factory PR CI on hosted runners | 10 PRs through H-final. Revert-fail tests present. No path-guard escapes |
| P4 Loop | Finisher, CI Doctor, Docs, Verify (wireclient, live DB, frontend logic UAT) | Median human touches per issue ≤ 2 (H0 and H-final) |
| P5 Widen | R2. Maintainers may admit, **only after the move to an API key (Option A) or Copilot billing (C)** | Owner sign-off on the cost and ToS posture |
| P6 Deploy candidate | After merge, the `pr-container` image is tagged as a candidate. Release stays `/release` | A human releases a candidate built by the factory |

### 6.2 Open decisions (BlockedDecision)

D-EF1, D-EF2, D-EF3, D-EF4, D-EF7 and D-EF12 were resolved on 2026-12-12 ([owner rulings](#owner-rulings-2026-12-12-final)). The rest are open. The campaign proceeds with each one's **default** unless the owner objects. None of the open ones blocks writing the P0 and P1 code. D-EF8 only decides which App the owner creates before the P0 dry run. The campaign's own decisions (D-EF15 on) are in the [campaign ledger](README.md#decisions).

| ID | Decision | Status | Recommendation, or the default the campaign proceeds with |
|---|---|---|---|
| D-EF1 | Engine and billing | **Resolved 2026-12-12 (final)** | gh aw, `engine: claude`, the subscription token as a Bearer key (Option D, [§ 4.3](#43-engine-options)). Option A stays a one-secret switch ([§ 4.7](#47-fallback-ladder)) |
| D-EF2 | The owner mints the token, stores it as the `ANTHROPIC_API_KEY` repo secret, and accepts the ToS risk in § 4.2 | **Resolved 2026-12-12** | The owner accepts the ToS and quota risk, mints, sets and rotates the token (BD-4). A manual prerequisite, not a packet |
| D-EF3 | Who may add `factory:go` | **Resolved 2026-12-12** | The owner only (`FACTORY_ADMITTERS`), enforced by an actor check on the label event. Others' comments, mentions, edits and reopens are ignored. Write access only after the move to A or C (P5) |
| D-EF4 | Runners | **Resolved 2026-12-12** | GitHub-hosted `ubuntu-latest` for every gh aw and Dispatcher job. The research tier runs on the owner's workstation (`[self-hosted, Windows, cimmeria-lab]`). Never the colo pool |
| D-EF5 | The owner-gated and forbidden path lists | Open | **Default:** the § 5.6 starting lists, committed in P0 and read by the Triage prompt. They are first enforced on diffs in P3; the owner confirms them before P3 |
| D-EF6 | An H-plan gate for L and XL issues before the split | Open, not needed until P2 | **Default:** yes through P4 |
| D-EF7 | Concurrency and the daily run cap | **Resolved 2026-12-12** | `FACTORY_MAX_CONCURRENT=5`, `FACTORY_DAILY_RUNS=20` (stage runs per UTC day), both tunable; a separate quota guard; conflict-aware admission |
| D-EF8 | A new factory App, or reuse the Senpai App | Open; the owner creates the App before the P0 dry run | **Default:** a new App. For P0 and P1 it gets only Issues read/write, Actions read/write, Contents read, Pull requests read and Metadata read; Contents and Pull requests writes are added in P3. Never Workflows, Administration or Secrets |
| D-EF9 | May robots edit seeds (`db/resources/`) with only the R2 review | Open, not needed until P3 | **Default:** yes, through `seed-change` checks |
| D-EF10 | May robots ever touch `.github/workflows` | Open, not needed until P3 | **Default:** never; humans own the factory's own files |
| D-EF11 | Status-doc roll-up cadence | Open, not needed until P3 | **Default:** a monthly human-approved PR |
| D-EF12 | Port the stages to gh aw | **Resolved 2026-12-12** | Moot: the stages start on gh aw (D-EF1) |
| D-EF13 | May the factory write agent memory | Open, not needed until P4 | **Default:** the Docs stage only, inside the PR |
| D-EF14 | Windows-only crates in scope | Open, not needed until P3 | **Default:** out until a Windows verify path exists; Triage labels them `affects:windows` |

### 6.3 Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Anthropic restricts the owner's account for automated subscription use | medium, grows with volume | high (interactive work lost too) | Owner-only admission, low volume, quick switch to A |
| Prompt injection steers a run | low to medium | medium | Owner-only admission, read-only token, staged safe outputs plus apply's allowlist. The owner accepts the remaining risk (ruling 2026-12-12) |
| A gh aw upgrade drops `auth-scheme: Bearer`, or threat detection doesn't inherit it | medium | medium (stages fail closed) | gh aw pinned at v1.4.8, the lock guard in CI, the EF-25 lock patch (BD-3) |
| Robot-written code runs as root on the colo | high if unmitigated | critical (production node) | Route `factory/*` CI to hosted runners; colo only after H-final |
| The workstation runner runs an outsider's workflow | low with M7 settings | high (the owner's machine) | Approval required for every outside contributor's workflow run; only `factory-research.yml` names the label (structural test); runner group limited to that workflow if the repo is org-owned; the research job holds no App token |
| The factory starves the owner's interactive quota | high | medium | `FACTORY_MAX_CONCURRENT`, the quota guard, the daily cap, `paused-quota`, `FACTORY_MAX_CONCURRENT=0` |
| Wire or owner decisions slip through on unlisted paths | medium | high | Spec flags the risk, Review checks it, path lists are reviewed every phase |
| Hosted Rust builds are too slow for Implement budgets | medium | low | Caching, targeted crate checks, CI as the full gate, isolated agent pool later |
| Review quality falls without a cross-provider lane | medium | medium | Opus review at R2+, server-authority-enforcer, H-final |
| Copying factory code without a licence check | low | medium | Check the licence or reimplement from the design |
| Labels drift from the real state (manual edits) | medium | low | Dispatcher repairs it on its schedule. The three-part comments say how to resume |

## Sources

- gh-aw-factory v0.1.6: `README.md`, `CONFIGURATION.md`, `docs/factory/` (pipeline, states, dispatcher, review-loop, security, limits, operations, labels, models, billed-minutes, gh-aw-primer), `docs/retro/`, `workflows/shared/factory-base.md`, `workflows/factory-implement.md`.
- gh-aw-demo-web: `README.md`, `.github/workflows/README.md`, `docs/gh-aw-credentials.md`, `factory-implement.lock.yml`.
- gh aw reference (github.github.com/gh-aw): authentication, the Claude engine, engine options, sandbox `auth-scheme`, safe outputs (`staged`), self-hosted runners, cost controls. gh aw v1.4.8 compiled locks (`schema_version` v4). The swap evidence is in [gh-aw-claude-swap.md](gh-aw-claude-swap.md).
- Warp Open Factory spec v0.1 (layout only: `workers/`, `automations/`, a blueprint with named gates); the campaign does not depend on it.
- Claude Code docs (code.claude.com/docs/en/): github-actions, authentication, legal-and-compliance. The Anthropic Consumer Terms §2 and §3(7). `claude-code-action` `docs/setup.md`.
- Cimmeria: `.github/workflows/senpai-review.yml`, `.github/workflows/test.yml` (runner routing), `tools/ci-runners/README.md` § Security, `docs/agents/triage-labels.md`, `docs/agents/development-workflow.md` § WSL and Linux hosts.
