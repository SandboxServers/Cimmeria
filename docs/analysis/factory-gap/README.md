# factory-gap: our factory against the central software factory

> **Type:** Explanation · **Audience:** The owner, the orchestrator, the factory-wiring architect · **Updated:** 2026-12-20 (revision 5)
> **Companions:** [hub study](worknotes/gh-aw-factory-study.md), [Azure cost model](worknotes/azure-cost-model.md), [factory-wiring ledger](../factory-wiring/README.md), [status-comment gaps](../factory-wiring/worknotes/status-comments.md), [activation matrix](../factory-replacement/worknotes/activation-matrix.md), [gh-aw borrow ruling](../factory-replacement/worknotes/gh-aw-borrow-ruling.md), [architecture](../../architecture/factory.md), [colo runners](../../../tools/ci-runners/README.md)

## Status: post-v1 improvement backlog

Revision 5 is the chosen direction (owner, 2026-12-20), filed as **improvements to make after the base factory is online and confirmed working**. **Nothing in this note is required for v1.** The v1 path is the factory-wiring ledger (R1 to R4 as it stands: Actions-hosted, Environment-separated jobs, the Node port). Start none of the waves X1 to X10 before the base factory has run end to end and the owner says so. The owner decisions `D-GAP-n` stay open until then; none blocks v1.

## Purpose

The owner's goal: do everything the gh-aw central factory does, except run the literal gh-aw workflows (we run our own Node port in `factory/`), with dispatch and orchestration off GitHub Actions. This note compares the hub (the diagram and the owner's hub repository, read only) with our factory as of 2026-12-20 (R1 merged #2358, R1.5 merged #2359 and #2361, live shadow running) and proposes our design, hosting, runner fleet, roadmap and owner decisions (`D-GAP-n`).

- **Revision 2** moved intake, dedupe, the queue, the ledger and every dispatch decision out of Actions.
- **Revision 3** adopted the hub's dispatch journal, dropped any timer from Actions, reinstated a deterministic branch update and added eleven missed capabilities.
- **Revision 4** corrected the claim that the hub never ran its Azure side (§ 5) and moved all compute to the colo, outside Actions.
- **Revision 5** (owner direction, 2026-12-20): no Azure compute for runners; one or more dedicated colo servers run self-hosted runners beside our GitHub-hosted allotment. Heavy work returns to Actions jobs on dedicated colo runners, with hosted runners as overflow, so revision 4's alternative D2 is now the baseline and Actions Environments keep the job separation. Azure keeps Storage and Key Vault behind IP rules; the controller stays a colo service. Recommended host: **E: colo control, Azure state, Actions jobs on dedicated colo runners**.

Fixed inputs, not reopened: D-FW5 and D-FW28 (one Environment per job; no job holds both the model token and an App token), which now hold literally; `--dangerously-skip-permissions` stays (D-FW27); D-SC1 and D-SC2; the model token on colo hardware is allowed (RA-1). The owner's new direction supersedes RA-3 ("no dedicated runner class"): the factory gets its own servers and labels. The private network (VNet, private endpoints, DNS, Bastion, jump VM, NAT) stays out, and no Azure compute runs a runner.

## Verdict in brief

- **Control on the colo, state and keys in Azure, heavy work on Actions.** A Node control service (receiver, controller, timer, runner broker) runs on a dedicated colo host and reuses `factory/` code. Azure keeps one Storage account and one new Key Vault, firewall on, only the colo egress address allowed. Nothing on GitHub or in an Actions job calls Azure.
- **Every stage is a `workflow_dispatch` run the controller starts.** No issue-event trigger, wake job, timer run or polling run. A stage is a model run (one job, Environment `factory-inference`), then, once the controller has checked the handoff, an apply run (one job, `factory-app`; from R4 `factory-push`). A triage task is 2 runs; a full R4 task about 21.
- **Dedicated factory runners per trust tier.** A trusted host runs the control service and `fx-app` runners (App-token jobs); a model host runs `fx-model` runners (model token, model-chosen commands). Ordinary CI keeps the existing `cimmeria-linux` pool. No two tiers share a host, runner or work directory.
- **Just-in-time, single-use runners.** The controller registers one JIT runner per dispatched job, with a single-use random label, and the host starts it as a fresh container that is gone after the job. Runner hosts hold no registration credential.
- **The controller picks the pool per job at dispatch:** the colo tier when a slot is free; GitHub-hosted when the tier is full past a wait or down, for kinds allowed there. Factory PR CI stays hosted, as today. Runs bind through the hub's dispatch journal, plus the JIT runner's name (D-GAP-18).
- **Money: Azure about $1 to $3 a month; Actions $0** (public repository; hosted and self-hosted minutes free). The colo hosts' power and hardware are not priced.
- **Biggest new risks:** colo-to-Azure reachability (probe first, D-GAP-23), the colo egress detour now under the factory runners too, and public Actions logs and artifacts as a leak channel for a prompt-injected model job (§ 3, § 7).

## 1. Actions load

### Measured today (R1.5 shadow, run history 2026-12-13 to 2026-12-20)

- The org is on GitHub **Free** and the repository is public. Hosted standard-runner minutes are free, but the org shares 20 concurrent hosted jobs (confirm before relying on it). Windows PR jobs run hosted (`CI_WINDOWS_RUNNER=hosted`); Linux PR jobs run on the colo `cimmeria-linux` pool.
- The repository started 654 runs in the week: 425 `pull_request`, 57 `push`, 39 `merge_group`, 36 `schedule`, 84 `issue_comment` (83 skipped: `release-on-comment`, `launcher-release-on-comment`) and 9 `issues`, each an `admission / admit` job of about 25 s. An admitted shadow task (run 50678466448) is 1 run and 3 jobs, about 100 s. Self-hosted use is free; the announced per-minute self-hosted charge stays postponed (risk list).

### The hub's own evidence

- **Billing** (`docs/factory/billed-minutes.md`, 9 to 10 Dec 2026, the per-repository Dispatcher on three demo repositories): 406 billed minutes, about 258 (64 %) of which bought no action; 1,113 of 1,452 Dispatcher runs were skipped. Only changing which events fire lowers that floor.
- **The central controller is Actions-heavy by design:** it runs on `issues`, `issue_comment`, `repository_dispatch` and `workflow_dispatch`; each stage run has up to 9 jobs besides the agent, and the woken controller polls the stage run for up to 10 minutes inside a billed job, on a private larger runner.

### Comparison

| Event or unit | Today (R1.5) | Hub central shape | Rev 4 (D) | **Rev 5 (E)** |
|---|---|---|---|---|
| Issue event on a non-factory issue | 1 run, 1 job | 0 (filtered in Azure) | 0 | **0** |
| Factory issue, nothing to do | 1 run, 1 job | 1 controller run | 0 | **0** |
| Comment that is not `/factory` | 0 | 1 controller run, skipped | 0 | **0** |
| `/factory` verb | n/a | 1 controller run | 0 | **1 apply run, 1 job** (the reply), plus any stage it starts |
| Shadow task | 1 run, 3 jobs | 1 stage run (up to 10 jobs) plus 1 controller run | 0 | **1 run, 1 job** (shadow applies nothing) |
| Triage task | n/a | as above | 0 | **2 runs, 1 job each** |
| Stage end (wake) | none | `wake_controller` job plus a polling run | 0 | **0** (`workflow_run` webhook) |
| Timer | none | none | 0 | **0** |
| Clean branch update | none | 1 `update_branch` job | 0 | **1 apply run, 1 job** (`factory-push`) |
| Trusted CI rerun | none | `central_rerun` job | 0 | **0 new runs** (controller API call) |
| Burst: 50 label events in a minute | 50 runs | up to 50 controller runs | 0 | **0 at intake**; dispatches bounded by the in-flight cap |
| Full R4 task (9 stages, 2 notices, 1 update) | n/a | not measured | 0 | **about 21 runs, 21 jobs** |
| Monthly: 300 triage tasks, or 300 R4 tasks | n/a | not measured | 0 | **about 650, or about 6,300 runs** |

**Dispatch per stage against issue-event triggers.** An issue-event trigger starts a run (and a hosted job to filter it) for every event in the repository, before any journal row exists, with `runs-on` fixed in YAML. A controller dispatch starts a run only for decided work, after its journal row, with the pool chosen for that job. The price: the controller App needs Actions write, and a dispatch returns no run id, so the run is bound by its title, as the hub does. A one-run stage (model and apply jobs in one run, the apply job held by the controller as a custom deployment protection rule) would halve the run count. It is a later optimisation, not the baseline: the rule is a public preview, and the apply job's `runs-on` would be fixed before the controller knows which tier is up.

### Minutes per task (estimates; GAP-28 measures them)

| Unit | Colo `fx-*` minutes | Hosted minutes | `cimmeria-linux` pool |
|---|---|---|---|
| Triage task | about 11 (model 10, apply 1) | 0 unless overflowed | 0 |
| Full R4 task (9 stages of 15 minutes, cost model typical) | about 145 | about 160: PR CI on about 4 factory-head pushes, Windows jobs included | 1 merge-queue run once a person queues the PR |
| 300 R4 tasks a month | about 43,500 (about half of 2 model slots) | about 48,000 | about 300 merge-queue runs |

Minutes cost $0 either way on a public repository. The hosted constraint is concurrency: factory overflow is capped (D-GAP-12) so factory jobs never hold more than 4 of the org's 20 hosted slots, which the Windows PR jobs also use.

## 2. Target architecture

```mermaid
flowchart LR
  GH[GitHub: controller App webhooks] -->|HMAC POST through the board Caddy| R[receiver]
  subgraph TH["trusted host (colo, no CI runners)"]
    R
    C[controller, timer, runner broker]
    A[fx-app JIT runner containers]
  end
  subgraph AZ["Azure: firewall allows the colo egress address only"]
    Q[(queue and poison queue)]
    L[(tables: EventLedger, WorkLedger, journal)]
    B[(blob: audit logs)]
    KV[Key Vault: controller and runner App keys, sign only]
  end
  subgraph MH["model host (colo, no CI runners)"]
    H[fx-hostd] --> M[fx-model JIT runner container]
    M --> X[egress allowlist proxy]
  end
  R -->|receipt| Q
  Q --> C
  C <--> L
  C -->|sign App JWTs| KV
  C -->|JIT config, workflow_dispatch, run and artifact reads| GH
  C -->|start-runner orders over the LAN| H
  C -->|start-runner orders| A
  X -->|GitHub runner endpoints, model API, registries| NET((internet))
  A -->|GitHub only| NET
```

**Receiver (filter before anything else runs).** It verifies the HMAC, then drops anything that needs no work, writing nothing:

- Sender is a bot (our own bot wakes nothing, E-R3-5): drop, except `workflow_run` and `workflow_job` events for the factory workflows.
- `issues`: keep `opened`, `labeled`, `unlabeled`, `reopened` and `closed` only for a `factory` issue or a factory label (`factory`, `spec:*`, `factory:*`); `edited` only when the title or body changed.
- `issue_comment` `created`: keep only a first line starting `/factory` plus a space; store the verb and at most 3 arguments matching `^[a-z0-9:._-]{1,40}$`, discard the rest.
- `workflow_run` `completed` and `workflow_job` `queued`, `in_progress` and `completed` for `factory-run.yml` and `factory-apply.yml` only. From R4: `pull_request` `closed`, `check_suite` `completed` and `workflow_run` `completed` of `test.yml`, only on factory branches.
- Anything else: `204`, one fixed-code counter.

A kept event becomes a receipt (delivery id, event, action, issue or run number, sender id, label or verb, payload digest), inserted if absent in EventLedger by `X-GitHub-Delivery` and by a body-fingerprint index, written `received`, enqueued, marked `queued`, and only then answered `202`. If Azure refuses the write, the receiver answers `503`, so GitHub records a failed delivery that the reconcile redelivers. The receiver wakes the controller in process; the queue is the durable copy, polled every 30 s as a backstop.

**Dispatch journal (the hub's model, nearly verbatim).** One WorkLedger row per intent, keyed by an intent id that encodes what it concerns (`<issue>:<generation>:<role>`, `<id>:apply`; from R4 the exact head, `review:<task>:<head12>:round-<n>`, `update:<task>:<head12>:<base12>:<n>`), so a result can never apply to a newer head.

| State | Entered when | Next |
|---|---|---|
| `dispatching` | create-only insert before the dispatch call (and, on the colo, after the JIT runner is registered); a duplicate insert means another pass owns it | `dispatched`, deleted, or `dispatch-uncertain` |
| deleted | the dispatch was refused definitively (4xx); the JIT runner is deleted; an EventLedger audit record stays | the intent may begin again |
| `dispatch-uncertain` | the dispatch result is unknown (timeout, 5xx), or no single run matches within 2 minutes | `dispatched` only by recovery; otherwise a person |
| `dispatched` | exactly one run matches: `workflow_dispatch` on `main`, intent id in `run-name`, actor the controller App, attempt 1; on the colo its job ran on the JIT runner made for this row | `ingested` or `concluded` |
| `ingested` / `concluded` | `workflow_run` completed: the controller downloaded the `handoff-<intent>` artifact and `handoff.mjs` accepted it, or it failed with a reason code | terminal; a retry is a new row `retry-<n>:<id>` |

A `dispatch-uncertain` row is never redispatched; a person's `/factory retry` opens a successor `<id>.<n>`. A re-run attempt started in the UI is never the bound run. Paid kinds carry the R2-8 reservation on the same row, checked with the meters (D-FW15) in one entity-group transaction. The journal replaces the execution-claim comment lease (`factory/cimmeria/claim.mjs`) and the R3-13 `claim` job (D-GAP-18). The fencing epoch (R3-2) is checked by the controller before it dispatches an apply run; the apply job writes only idempotent, head-pinned effects (marker comments, `expected_head_sha`), so a late apply cannot act on a newer head. The status digest (`status:<issue>`) lives in the journal, so an unchanged status body dispatches nothing.

**Controller.** It claims receipts and groups them per issue for 20 s. Each wake is level-triggered: it re-reads the issue (from R4 its PRs and checks) with the controller App, admits through `factory/commands/route.mjs` (a synthetic `routeInput { event, payload }`) and `policy.mjs`, and takes at most one step per issue:

- checks the pause, the meters and the in-flight cap, picks the pool (§ 3), registers a JIT runner and orders its container if colo, begins the journal row, computes the snapshot digest and dispatches `factory-run.yml`;
- on an accepted handoff, settles the reservation, records usage (job minutes per tier, model turns), dispatches `factory-apply.yml` for the effects, and begins the next hop if one is due (`MAX_HOPS` 5 for handoff hops; R4 loops have their own caps, § 4); a stale generation wakes nothing;
- on a failed run, classifies it by failed job and step names (the hub's method) plus runner-lost and never-claimed, checks the GitHub and Anthropic status pages before any retry (D-FR47a), and after 3 infrastructure failures marks the intent `poison` and dispatches one `factory:halted` notice.

**Controller timer (an addition, not parity).** The hub has none; we add one because GitHub never retries a failed webhook delivery. Every minute: due holds (the 300 s tier of E-R3-9), recovery of uncertain rows, deletion of JIT runners unclaimed for 10 minutes, `poison` alerts. Every 15 minutes: a level-triggered reconcile of open `factory` issues, factory PRs and factory runs against the journal; receipts stuck in `received` re-enqueued; failed deliveries redelivered through the deliveries API (kept 3 days); `/factory` comments newer than a stored cursor read; offline `fx-*` runners deleted. `/factory sync` runs the reconcile for one issue.

**The two workflows.** Both trigger on `workflow_dispatch` only, keep the D-FW7 and D-FW12 gates (`FACTORY_MODE`, the `FACTORY_PAUSED` snapshot) so the kill switch works without the controller, and choose `runs-on` from two inputs: `pool` (`colo` or `hosted`) and `slot` (the JIT label).

- `factory-run.yml`: one `model` job, Environment `factory-inference`, permissions `contents: read` and `issues: read`. It re-reads the issue with `GITHUB_TOKEN`, refuses a snapshot whose digest differs from the input (`stale-snapshot`), runs the Claude CLI with D-FW27's flags (the child gets the `agentEnv` allowlist, never `GITHUB_TOKEN`), sends CLI output to a file, never the log, runs the handoff check (D-FW26) and the R2-13 credential scan, and uploads `handoff-<intent>` with 3-day retention.
- `factory-apply.yml`: one job per kind. `status` and `notice` (status comment, labels, notices, verb replies) use `factory-app`; from R4 `push` and `update` (patch applied in a fresh clone with hooks and filters off, protected paths refused, PR creation, branch update) use `factory-push`. It downloads the artifact from the source run, checks the digest the controller passed, re-runs `handoff.mjs`, and never runs repository or model code.

## 3. Runner fleet

### Today's colo pool ([colo runners](../../../tools/ci-runners/README.md))

- 15 `cimmeria-linux` build runners, five each on node5, node2 and node1; two `cimmeria-linux-quick` runners per node; three quick-only runners on the operator's workstation; three `cimmeria-windows` runners on node3, a Hyper-V host shared with other people's VMs. Registration is repository-level, by `deploy.ps1` with a one-hour token.
- Each Linux runner pairs with a privileged dind, so a job can get root on its node, and node5 also runs the production game server and SigNoz. Runner state persists between jobs, and the shared sccache Redis password is in every job's environment.
- Microsoft's blocked Azure Storage ranges: every runner's log and artifact upload goes through the egress detour to an exit proxy on the operator's workstation; `CI_LINUX_RUNNER=hosted` is the fallback when it is off.
- Since the merge queue, PR pushes run `fmt`, `clippy` and the quick jobs only, and build-and-test runs in the merge queue. Overflow to hosted is off (`CI_OVERFLOW_MIN_IDLE=0`) because the hosted pool was as full as ours. `factory/*` heads, fork PRs and Dependabot PRs always run hosted.

No factory tier may run on these machines: any CI job there can become root.

### Hosts and tiers

| Tier | Label | Host | Jobs | Holds | Never |
|---|---|---|---|---|---|
| Control | none (not a runner) | trusted host, own container and Unix user | receiver, controller, timer, runner broker | the controller certificate; controller and runner App JWTs signed through Key Vault | the model token, write App tokens, repository or model code |
| App | `fx-app` plus slot | trusted host, separate Unix user and containers | `factory-apply.yml` jobs | one App key (`factory-app` or `factory-push`) for one job | the model token, CI jobs |
| Model | `fx-model` plus slot | model host | `factory-run.yml` jobs | `CLAUDE_CODE_OAUTH_TOKEN` for one job; a read-only `GITHUB_TOKEN` | App keys, any Azure identity, a LAN route |
| CI | `cimmeria-linux`, `cimmeria-linux-quick`, `cimmeria-windows` | existing pool, unchanged | ordinary CI and the merge queue | as today | factory jobs |
| Hosted | `ubuntu-latest` | GitHub | factory PR CI; overflow of `fx-app` jobs and of eligible `fx-model` jobs | as the tier it stands in for | MCP tools (RA-2) |

**Fleet to start (D-GAP-25): two hosts.** The trusted host is a small Linux machine or VM that runs no CI runner (node3's planned Debian VM fits): the control service plus 2 `fx-app` slots of 1 CPU and 1 GB. The model host is a dedicated server with Docker, at least 16 threads and 32 GB: node4 once its link is fixed, or node1 drained from the CI pool (build runners 15 to 10, quick 6 to 4). R3 runs 2 model slots of 4 CPUs and 8 GB; R4 grows to 4 slots of 8 CPUs and 16 GB, or a second model host, which the controller uses through its slot heartbeat. A VM counts as a separate host; a container does not. If the owner prefers, `fx-app` can run hosted only (a clean VM per job, no colo exposure), at the cost of the hosted concurrency it uses.

### Just-in-time runners

1. The controller picks the pool. For the colo it draws a slot label `fx-<24 hex>` and asks GitHub for an org-level JIT configuration with labels `self-hosted`, the tier label and the slot, in the Default runner group.
2. It hands the encoded configuration to the host's `fx-hostd`, which pulls orders from the controller over mutual TLS with a per-host certificate.
3. `fx-hostd` runs `docker run --rm` from the tier's image, pinned by digest: non-root user, read-only root, tmpfs work directory and `RUNNER_TEMP`, all capabilities dropped, `no-new-privileges`, no Docker socket, CPU, memory and PID limits, runner self-update off, and an internal network whose only exit is the tier's egress proxy.
4. The runner takes one job, GitHub removes it, and the container exits; `fx-hostd` kills it at 70 minutes and reports. The controller deletes a runner unclaimed after 10 minutes and marks its row uncertain.

Nothing persists between jobs: no work tree, toolchain cache, registry or images written by a job. At R4 the model tier may get a model-host-only compile cache; never the CI pool's Redis or `buildkitd`, which would let a model job poison merge-queue builds.

### Registration credential and runner groups

- **Org-level JIT through a runner App (D-GAP-26).** The repository-level JIT endpoint needs repository Administration write, which also covers rulesets and branch protection; the org-level one needs only the org permission "Self-hosted runners: write" (GAP-10 confirms the name). A dedicated runner App holds it; its key lives in the factory Key Vault, sign only, used by the controller alone. Runner hosts never hold a registration token, and a JIT configuration is single use.
- **Runner groups on Free.** Only the Default group exists (custom groups need Team) and there is no per-workflow restriction. The Default group gets access limited to this repository with "allow public repositories" on (blocked by default); the repository-level CI runners are untouched. Separation rests on hosts, per-job random labels, single-use runners, `main`-only Environments (D-GAP-27) and the run binding; Team would add tier groups, not change the design.

### Public repository caveats

- Factory workflows trigger on `workflow_dispatch` only. A guard test refuses `pull_request`, `pull_request_target`, `issue_comment`, `workflow_run` and `push` triggers in them, and any `inputs.*` or `github.event.*` expression in `run:`.
- Fork code never reaches an `fx-*` runner: fork workflows wait for a maintainer's approval (`all_external_contributors`), and no idle, generic `fx-*` runner exists; each one carries a label known only to the run it was made for.
- Model-written code: factory heads' PR CI stays hosted (the existing `factory/*` routing) and reaches the CI pool only in the merge queue, after a person approves. On the pool it would get root on node5.
- Logs, artifacts and dispatch inputs are public. CLI output goes to a file, the log gets only fixed-code lines, artifacts are scanned and kept 3 days, and inputs carry digests, never issue text.
- A writer can push a branch workflow that names a factory Environment (D-FW2's residual). Now that every factory run is a dispatch on `main`, a `main`-only branch policy closes that without limiting who can use the factory (D-GAP-27).

### Egress

- **Model proxy allowlist:** GitHub's runner endpoints (`github.com`, `api.github.com`, `*.actions.githubusercontent.com`, `codeload.github.com`, `objects.githubusercontent.com`, GitHub's results storage accounts), the model API and the CLI's sign-in host, and the crates, npm and PyPI registries the checks need. DNS goes through the proxy; the host firewall drops everything else, including the LAN, our Azure account and SigNoz.
- **App proxy allowlist:** GitHub's endpoints only.
- Both chain GitHub's results storage through the existing egress detour, as the CI pool does. The controller's Azure calls never use it (revision 4's rule).

### Pool choice and overflow

Per job, at dispatch:

- A free colo slot (heartbeat within 2 minutes) gets the job.
- Otherwise, if the kind may run hosted (apply kinds always; model kinds that need no MCP or colo-only tool, RA-2), the intent has waited past the overflow wait (model 10 minutes, apply 1 minute) and fewer than 4 factory jobs run hosted, it goes to `ubuntu-latest`.
- Otherwise it waits in the controller, with no journal row yet. A host without a heartbeat has zero slots, so a model-host outage falls back to hosted for eligible kinds; a trusted-host outage stops the factory (§ 5).

Unlike `test.yml`'s `changes` job, which decides once per run from a count of idle runners, the controller owns its slots and decides per job. The CI pool's routing and `CI_OVERFLOW_MIN_IDLE` are untouched.

## 4. Parity with the hub

| Diagram component | Ours after this plan | Where | Priority |
|---|---|---|---|
| Enrolled repos, segment Apps, registry, catalog | One repository; opt-in stays the `factory` label plus `factory/policy.json`; store keys carry `repo` | GitHub | Not copied |
| Segment App and hub notifier App | **Controller App**: Issues, Pull requests, Checks and Metadata read, Actions write (dispatch, rerun); webhook to the colo receiver (D-GAP-10) | GitHub App | P0 |
| Stage publisher | `cimmeria-factory` in `factory-app`; R4 push App in `factory-push` (D-GAP-6) | Actions, `fx-app` | P1 |
| Receiver, queue and poison queue | § 2; messages live 7 days, 5 dequeues then `inbound-poison` | Colo plus Azure Storage | P0 |
| Worker (dedupe, group, 15 s timer) | Grouping window 20 s; in-process wake plus a 30 s backstop poll | Colo | P0 |
| Tables EventInbox, WorkLedger, journal | EventLedger (7-day dedupe, fingerprint index), WorkLedger (intents, meters, epochs, holds, attempts, runner slots), journal rows | Azure Storage | P0 |
| Controller and dispatch by intent id | § 2; woken by webhooks, never a wake job | Colo | P0 |
| Private runner near Azure | Not needed: only the controller talks to Azure | none | Not copied |
| `resolve_intent`, `prepare`, agent and publisher jobs | Controller resolves and digests; the model run re-reads; the apply run publishes | Colo, Actions | P0 |
| One status comment per issue | Apply runs only (E-R3-9), digest row in the journal (FR-66) | `fx-app` | P1 |
| Key Vault, managed identities | New vault for the controller and runner App keys; one service principal (D-GAP-19) | Azure | P0 |
| Monitor, dashboard (SWA), Operator Function | Fixed-code records to SigNoz; a read-only `/board` page; an owner-run maintenance script | Colo | P2, P3 |
| Research, Refine; Diagnose | Triage (live in shadow), spec-writer behind it; bounded read-only Diagnose (D-FR48, R3-11) | `fx-model` | R3 |
| Plan and `/factory approve <revision>` | Plan stage, approval bound to the plan hash, overlap list (E-R4-4) | `fx-model` plus controller | R4 |
| Implement, Review and Repair, CI Doctor, Docs, Verify | Implementer; pushes by apply runs; `review-round.mjs`; `build-doctor`; docs pass (#109); Verify by the wire-client check (D-GAP-7) | `fx-model`, `fx-app`, PR CI | R4 |
| PR approval and merge by a person | Unchanged; no App can merge (R3-3) | GitHub | Done |
| Maintain | Deterministic update by an apply run (D-GAP-15); agent only on a real conflict (D-GAP-16) | `fx-app`, `fx-model` | R4 |

### Hub capabilities beyond the diagram

| Capability | Hub | Ours | Already covered by | Packet |
|---|---|---|---|---|
| Create-only dispatch journal | `journal.cjs` `begin()` | Row before every dispatch | E-R3-2, R2-8 | GAP-04 |
| Never redispatch uncertain; recover by one run | `dispatch.cjs` | Same; successor id on a person's retry | E-R3-2; FR-56 | GAP-04 |
| Run binding | run id, attempt 1, title, `main`, `workflow_dispatch` | Same, plus the JIT runner name on colo jobs | E-R2-4, E-R4-3 | GAP-04, GAP-09 |
| Intent id pins the head | `review:<task>:<head>` | Same scheme | none | GAP-03 |
| Body-fingerprint dedupe | `body_<fingerprint>` row | Second EventLedger index | none | GAP-02 |
| Infra-retry classification | Failed job and step names against an allowlist, two named annotations, 3 retries | Same, plus runner-lost and never-claimed, into the D-FR45 classes | FR-54, D-FR45 | GAP-26 |
| GitHub-outage hold | `githubstatus.com`, `/factory retry` | GitHub and Anthropic status pages under E-R3-11 | D-FR47, D-FR47a, FR-62 | GAP-27 |
| Per-intent usage | `stage-usage.cjs` | Job minutes per tier and model turns on the row | borrow backlog | GAP-28 |
| `/factory sync`; replan generations | wakes a pass; `/factory replan [stage]`, 3 restarts | Reconcile of one issue; same replan | E-R3-9, R3-12 | GAP-24, GAP-36 |
| Overlap with `start-anyway` | `assessOverlap` | Overlap list in `decompose`; recorded token | E-R4-4 | GAP-39 |
| Repair-push proof | Publisher pushes in the run window, chained, at most 10 commits | Same, against `factory-push` apply runs | E-R4-4 | GAP-41 |
| Deterministic branch update | `update_branch` job, `expected_head_sha`, 3 tries per (head, base) | `update` apply run, same rules | D-GAP-15 | GAP-43 |
| Trusted CI rerun | `central_rerun` job | Controller API call with Actions write, once per (head, check run) | FR-63 | GAP-45 |
| Handoff closure; remedies | `handoff-closed`; `remedies.cjs` | Merged PR closes rows and settles meters; remedies done for 18 codes | FR-65 | GAP-48 |
| Bootstrap with typed confirmations | `bootstrap.cjs` | Maintenance script refuses a non-empty table | none | GAP-29 |
| Verify proof bound to heads | Heads before and after equal the reviewed stack | Same rule for the wire-client proof | D-GAP-7 | GAP-47 |

### Loop caps (D-GAP-4: we differ)

| Loop | Hub | Ours today | Proposed |
|---|---|---|---|
| Repair rounds | 5 | `MAX_FIX_ROUNDS` 7 (`factory/lib/config.mjs`) | 5 |
| CI Doctor rounds | 3 | unwired (FR-63) | 3 |
| Docs | 2 passes of 2 rounds, 1 send-back | none (#109) | as the hub |
| Infrastructure retries | 3, backoff 1, 2, 4 s | D-FR45: 3 attempts, 60 s then 300 s, never after a possible write | keep D-FR45 |
| Plan attempts; operator restarts; verify attempts | 3; 3; 3 | none | as the hub |
| Diagnoses | 2 automatic, 5 total | D-FR48: 3 turns, once per stop digest | D-FR48 plus the hub's counts |
| Branch updates | 3 per (head, base); 3 base updates; 3 maintain failures | none | as the hub, if D-GAP-15 and D-GAP-16 pass |
| Agent hops | per-loop caps | `MAX_HOPS` 5 | `MAX_HOPS` for handoff hops only |

Human step-in cases A to E (planning stops, implementation pauses, review attention, invalid PR evidence, Verify failure) map as in revision 3. Verbs reach the controller as receipts; it checks the commenter against `approverRoles` with the controller App, refuses bots and never interpolates comment text.

## 5. Hosting

| | A. Azure serverless control, Actions jobs | D. Revision 4: colo compute, no Actions | **E. Colo control, Azure state, Actions on dedicated colo runners** |
|---|---|---|---|
| Shape | Functions Flex (receiver, controller, timer), Storage, Key Vault | Receiver, controller, effects and model containers on the colo | Control service on the trusted host; Storage and Key Vault behind IP rules; jobs on `fx-*` runners, hosted overflow |
| Actions per task | 2 runs (triage) to about 21 (R4) | 0 | 2 runs (triage) to about 21 (R4) |
| Azure money a month | under $5 | about $1 to $3 | **about $1 to $3** |
| Colo down | Control works; hosted overflow continues | Nothing runs | Trusted host down: nothing dispatches, state intact, lossless by redelivery and reconcile; model host down: hosted overflow for eligible kinds |
| Azure down | Nothing works | Receiver `503`, dispatch paused | Receiver `503`, dispatch paused |
| Separation | Environments | Hosts and accounts, no Environments | Environments (D-FW5 as written) plus host tiers |
| Main risk | Flex cannot reach IP-restricted Storage without a VNet | Superseded by the owner's direction | Colo reachability to Azure Storage stamps; the egress detour |

**Recommendation: E.** It follows the owner's rule (no Azure compute for runners), keeps GitHub-enforced Environments, puts no model work on the shared CI pool, and leaves the ledger in Azure, so a colo disk loss loses nothing. When the trusted host is down the factory stops, which a backlog that tolerates hours can accept; GitHub's 3-day delivery log and the level-triggered reconcile make the outage lossless.

**Control hosting re-justified (D-GAP-21).** An Azure Function controller is Azure compute that runs no runner, so the rule allows it; it is still rejected:

- Storage IP rules do not apply to same-region Azure traffic, and a Flex app's outbound addresses are shared, so reaching an IP-restricted account needs VNet integration (excluded) or a second, unrestricted account.
- Key Vault would have to admit Flex's shared outbound range, which empties the IP rule of meaning.
- Its one gain, dispatching hosted overflow while the colo is down, matters little for a backlog that tolerates hours. Revisit if colo outages outgrow the 3-day redelivery window.
- The controller is not a runner job either: a long-lived webhook endpoint holding the controller and runner App signing does not belong on a machine that runs jobs.

**Cost (revision 5).** Azure: Storage queues, tables and the audit container (cost model § 3, under $1), Key Vault operations for two keys with a 50-minute installation-token cache (about $0.10 to $0.15), diagnostic logs to blob, a $10 budget alert and Entra at no charge: about $1 to $3 a month with margin. The control tier costs $0 in Azure. Actions minutes cost $0 (public repository). Not priced: the colo hosts' power and hardware, owner time and the Claude subscription. Draining node1 instead of using node4 costs CI capacity, not money.

**Hub evidence (owner correction, revision 4).** The owner states the hub has processed many features end to end and its Azure footprint works; that stands, and the hub docs that say "not yet run" are stale. The read-only checkouts support it: 14 merges from `central/task-*` branches with `[central …]` Verify commits by `gh-aw-demo-factory[bot]` on 2026-12-17, hub commits of 2026-12-15 and 16 recording fixes that only arise live (a Flex deploy timing out while recycling workers, the poison queue renamed for the real event store, App tokens minted through a Key Vault signer), and dashboard run 49882291136 reading the live WorkLedger. Not verified: GitHub run history, Azure resource state, the hub's bill and uptime. The hub proves Storage, Key Vault and the journal; it does not prove Storage and Key Vault reached from a non-Azure host behind IP rules, which GAP-19's probe and GAP-23's shadow-compare test first.

The code stays host-agnostic: `factory/control/` holds the receiver, controller, journal and runner broker as pure Node behind five ports (store, GitHub reader, dispatcher, runner API, signer), reusing `route.mjs`, `policy.mjs`, `handoff.mjs` and `hop.mjs`.

## 6. The Azure side

**Resources (owner creates; GAP-18 supplies the Bicep and the script).** One general-purpose v2 Storage account (shared-key access off, TLS 1.2, queues `inbound` and `inbound-poison`, tables `EventLedger` and `WorkLedger`, blob container `audit` with soft delete; handoffs are Actions artifacts now), a **new** factory Key Vault (RBAC, purge protection, standard tier, no secrets: only the imported controller and runner App keys), **one** Entra app registration with a certificate credential (the controller), role assignments, diagnostic settings, and a budget alert at $10. `cimmeria-kv` is not reused: turning its firewall on would cut off the tools that read it today.

**Network rules.**

- Both resources: public network access enabled, default action Deny, a single-address IP rule for the trusted host's public egress address, "allow trusted Microsoft services" off on Key Vault, no resource-instance rules.
- No GitHub range anywhere in Azure: no Actions job, hosted or colo, calls Azure, and runner hosts get no Azure identity.
- The public webhook receiver is on the colo, behind the board's Caddy on a new hostname, forwarded over the LAN to the trusted host (D-GAP-21). An optional Caddy filter on GitHub's `/meta` `hooks` ranges is never relied on alone; HMAC is the control.

**Facts that bite.**

| Fact | Consequence |
|---|---|
| Storage: at most 400 IPv4 rules; no RFC 1918 ranges; /31 and /32 must be single-address rules. Key Vault: 1,000 IPv4 rules; trusted-services bypass covers only Microsoft-run services | One rule each; the firewall script refuses private and /31 or /32 forms; bypass off |
| Storage IP rules ignore same-region Azure traffic | Nothing in Azure may be expected to reach the account; fine under E |
| Both firewalls also block the owner's portal data-plane views from other addresses; network rules are management plane | The owner edits rules from anywhere with `az`; reads data from the colo or adds a temporary rule |
| The colo cannot reach Microsoft's `57.150.0.0/15` and part of `52.239.0.0/16`; a centralus account once timed out from the colo while a westus2 one worked | Pick the region by probing from the trusted host (GAP-19); never route Azure calls through the exit proxy; a later stamp move fails closed and alerts |
| GitHub keeps webhook deliveries for 3 days and never retries a failure | The reconcile redelivers on return; the comment cursor and level-triggered sweep cover anything older |

**Colo identity to Azure (D-GAP-19).**

| Method | Secret we hold | Rotation | Extra moving parts | If the host is compromised |
|---|---|---|---|---|
| **Service principal with a certificate** (recommended) | Private key generated on the trusted host, root-owned, never leaves it | Manual, 12-month certificate, overlapping credentials | None beyond the app registration | Works only from the allowed address, data-plane roles only, no right to change firewall rules |
| Azure Arc-enabled server, managed identity | None | Automatic | Connected Machine agent as root, more Microsoft endpoints to reach | Any process in the `himds` group gets tokens |
| Federated credential with our own OIDC issuer | Issuer signing key | Ours, through the JWKS | A public discovery and JWKS host | Equal to the certificate |

Only the controller gets an identity; the client assertion is signed with `node:crypto`, so no Azure SDK enters the repository. **Roles:** Storage Queue, Table and Blob Data Contributor on the account; Key Vault Crypto User on the `controller-app` and `runner-app` keys only. No Contributor, Owner or network-rule right.

**Egress address changes.** The controller detects a firewall refusal (`AuthorizationFailure` with the network-rule reason, Key Vault `ForbiddenByFirewall`), stops dispatching, logs `azure-network-denied` and alerts through SigNoz. The owner runs `factory-firewall.ps1 -Add <address> -Remove <old>` from anywhere, then `probe-azure` from the colo. No automatic rule update: a credential able to open the firewall would undo it.

**Auditing and rotation.** Storage and Key Vault diagnostic logs go to the `audit` container (D-GAP-24); every JIT registration, dispatch and token mint is a journal record. The service principal certificate rotates yearly with a 30-day alert. The controller and runner App keys rotate as new Key Vault key versions; `cimmeria-factory`, the push App key and `CLAUDE_CODE_OAUTH_TOKEN` are Environment secrets the owner rotates in GitHub. The webhook secret accepts current and previous. Shared keys are off.

## 7. Security

**Identity separation.**

| Process or job | Where | Holds | Never holds |
|---|---|---|---|
| Control service | trusted host, own container and Unix user | controller certificate; controller and runner App JWTs through Key Vault; installation tokens with read and Actions write | write App tokens, the model token, repository or model code |
| `fx-hostd` | each runner host, host user | per-host certificate; JIT configurations in transit | any GitHub or Azure credential |
| Model job | `fx-model` container on the model host, or hosted | the model token (`factory-inference`), read-only `GITHUB_TOKEN`, the runtime token | App keys, Azure, a LAN route |
| Apply job | `fx-app` container on the trusted host, or hosted | one App key (`factory-app` or `factory-push`) | the model token; never runs repository or model code |

D-FW5 and D-FW28 hold as written: one Environment per job, the model token and the App keys in different jobs on different hosts. Guard tests: `factory-run.yml` names only `factory-inference`, `factory-apply.yml` never names it, and the model child's environment allowlist drops `GITHUB_TOKEN`. Over revision 4, Environments give back GitHub-held secrets, a deployment record per use and a `main`-only branch policy; JIT containers give back the clean runner per job; and no OIDC verifier is needed (D-GAP-13 stays moot).

**What untrusted issue text reaches.**

- The receiver parses webhook JSON under a 1 MB cap and keeps no text; the controller never puts issue or comment text in a dispatch input, only a digest.
- The model job runs model-chosen commands with `--dangerously-skip-permissions` (D-FW27). A prompt injection can execute code in that container and read the model token (the risk RA-1 accepted). On Actions it gains one exit: the public job log and artifact; CLI output to a file, fixed-code log lines and the credential scan narrow it, and the rest is the residual D-FW27 accepted. It cannot reach Azure, GitHub write, the LAN, the CI pool or the trusted host. A container escape lands on a host that holds only the tokens of concurrent model jobs.
- The apply job treats the handoff as data checked by `handoff.mjs` and applies a patch without running repository code.
- Placement rules: no factory tier on a CI pool node; never the model tier on the trusted host; no factory tier reaches the CI pool's Redis or `buildkitd`.

**Unchanged from revision 3.** HMAC-SHA256 over the raw body with constant-time compare, current and previous secret, `401` before any storage I/O; the delivery and fingerprint indexes as the replay guard; idempotency per delivery, intent, dispatch, completion and head; least-privilege Apps, with the release workflows keeping their Environment protection (the controller App's Actions write can dispatch them, but not pass their reviewers); fixed-code logs with the R2-13 credential scan; Caddy rate limits on the receiver route.

## 8. Roadmap

Every packet is about 40k working tokens and `Host: windows` (it edits files on the workstation; colo commands appear only in runbooks, as `bash:` lines run over `ssh`). When expanded into `work-packets.md`, each carries these rules inline:

- Lane: `Set-Location <wt>; pwsh tools/build-lane/lane.ps1 npm run test:factory` (node:test), in the foreground, then commit with explicit paths.
- Tests: a behavior change gets a test that fails when it is reverted. No test touches the network, Docker, GitHub or Azure (fake `fetch`, fake `spawn`, local keys). Workflow changes extend `factory/tests/workflow-guards.test.mjs`.
- Labels: factory labels start `fx-`, never `cimmeria-`, so the guard's count of exactly 30 `cimmeria-` runs-on lines stays; never name a file `factory.yml`; `factory-admission.yml` never contains `write`; job `if:` stays in the evalExpr subset; no `${{ inputs.* }}` or `${{ github.event.* }}` text in `run:`.
- Files: soft cap 500 lines, hard cap 700. `factory/**`, `.github/**`, `tools/factory-runners/**`, `*.sh` and compose files are LF; `docs/**` is CRLF.
- Dependencies: `fetch`, `node:crypto`, `node:http`, `node:zlib` and `node:child_process` (argv arrays, never a shell) only; no `@azure/*` or `@actions/*` package.
- Every dispatch path begins a journal row first (a contract test). No IPs, hostnames, tenant or subscription ids, or credentials in any file.
- No live GitHub, Azure, colo, runner or variable change from a packet; owner steps go in the runbooks.

Each wave ships as one PR from an integration branch `factory-gap/wave-<X>`, packets merged into it in table order; one packet-reviewer holds the wave at its boundary.

| Wave | Packet | Slice | Depends on |
|---|---|---|---|
| X1 | GAP-01 | `factory/control/store.mjs` port and in-memory backend: EventLedger with delivery and fingerprint indexes, queue claim with visibility and poison, journal rows with create-only `begin` and the § 2 states, meters, epochs, holds, runner slots; shared contract tests | none |
| X1 | GAP-02 | Receiver core: raw-body HMAC with two secrets, body cap, filter rules including `workflow_run` and `workflow_job`, receipt without text, `received` then `queued`, `202` after commit, `503` on store failure | GAP-01 |
| X1 | GAP-03 | Admission: grouping window, live re-read through a reader port, `route.mjs` with a synthetic `routeInput`, pause, meters, intent id scheme, snapshot digest | GAP-01 |
| X1 | GAP-04 | Dispatch journal over a dispatcher port: `begin`, dispatch, run binding (`run-name`, actor, event, branch, attempt, runner name), uncertainty, recovery by one run, successor ids, in-flight cap, per-issue serialization | GAP-03, D-GAP-18 |
| X1 | GAP-05 | Completion: `workflow_run` receipt to row, artifact port, `handoff.mjs`, settle, apply intent with the epoch check, next hop, stale generation, 3-strike poison | GAP-04 |
| X1 | GAP-06 | Runner broker: slot heartbeats, pool choice (colo, hosted, wait) with kind eligibility, overflow waits and the hosted cap, slot labels, JIT states over a runner-API port, unclaimed deletion | GAP-04 |
| X2 | GAP-07 | Azure Storage REST adapter (Table, Queue, Blob; ETag, 409, entity-group batch) passing GAP-01's contract tests against a fake | X1 |
| X2 | GAP-08 | Entra certificate client assertion and token cache; Key Vault sign adapter; App JWT and installation tokens; `azure-network-denied` detection | GAP-07, D-GAP-19 |
| X2 | GAP-09 | GitHub adapter: `workflow_dispatch`, run search and binding, jobs API, artifact download with a `node:zlib` zip reader and size caps, rerun, delivery redelivery | GAP-08 |
| X2 | GAP-10 | Runner API adapter (runner App): org JIT configuration, list and delete runners, Default-group access check | GAP-08, D-GAP-26 |
| X2 | GAP-11 | Control service shell `factory/control/server.mjs`: public receiver route, host-agent routes over mutual TLS, in-process wake plus 30 s backstop poll, timer hook, health, config schema, fixed-code OTLP logs | GAP-09, GAP-10 |
| X2 | GAP-12 | `factory/runner-host/hostd.mjs`: order pull, `docker run` argv (pinned digest, read-only root, tmpfs, caps dropped, no socket, limits, internal network), 70-minute kill, reap, report; argv guard test | GAP-06 |
| X3 | GAP-13 | `factory-run.yml` (dispatch only, `runs-on` from `pool` and `slot`, `factory-inference`, digest check, CLI output to file, handoff check, scan, upload) and its guards | X1 |
| X3 | GAP-14 | `factory-apply.yml` (`status` and `notice` kinds in `factory-app`; `push` and `update` refused until R4) and its guards | GAP-13 |
| X3 | GAP-15 | Runner images `tools/factory-runners/` (`fx-model` with CLI `2.1.353`, `fx-app` minimal), pinned runner version, self-update off; guard test on environment names | GAP-12 |
| X3 | GAP-16 | `factory/runner-host/egress.mjs`: model and app allowlists, DNS through the proxy, results-storage chaining to the egress exit | GAP-12 |
| X3 | GAP-17 | Timer: due holds, uncertain recovery, unclaimed and offline runner deletion, poison alerts, 15-minute reconcile, outbox re-enqueue, redelivery, comment cursor | X2 |
| X4 | GAP-18 | `tools/factory-control/azure/main.bicep` (Storage, new Key Vault, firewall default Deny, roles, diagnostics, budget) and `entra.ps1` (one app registration, certificate upload, role assignments) | X2, D-GAP-23 |
| X4 | GAP-19 | `tools/factory-control/factory-firewall.ps1` (list, add, remove; refuses private and /31 or /32 forms) and `factory/control/bin/probe-azure.mjs` (DNS, blocked-range flag, TLS, one data-plane call) | GAP-18 |
| X4 | GAP-20 | Host deployment: compose for the control service, `fx-hostd` and the proxies on both hosts, nftables rules, per-host certificate script, the Caddy snippet as text for the board repository | X3 |
| X4 | GAP-21 | Runbook `docs/operations/factory-runners.md`: host preparation, draining a CI node if chosen (`deploy.ps1 -Nodes <node> -Down`), Docker, nftables, gateway policies, runner App, Default-group settings, Environments with the `main`-only policy, smoke dispatch, image bumps | GAP-20, D-GAP-25 to D-GAP-27 |
| X4 | GAP-22 | Runbook `docs/operations/factory-control.md`: create Azure, probe, certificate, controller App manifest and key import, deploy, rotation, address change, outage drill, audit | GAP-18 to GAP-20, D-GAP-10 |
| X4 | GAP-23 | Shadow-compare: the controller decides and logs beside today's native path, dispatches nothing; compare report | GAP-17 |
| X5 | GAP-24 | Verbs: parser, permission check, `sync`, `retry`, `resume`, `reassess`, `verify`, `pause`, `unpause` | X4, D-GAP-5 |
| X5 | GAP-25 | Notices by apply runs: refusals once per generation (D-SC3), verb replies, pause and halted notices, batched per issue per 20 s | GAP-24 |
| X5 | GAP-26 | Failure classifier: job and step names, conclusions, runner-lost, never-claimed, into the D-FR45 classes; retries as `retry-<n>` rows | X4 |
| X5 | GAP-27 | Outage hold: GitHub and Anthropic status pages under E-R3-11, released only by `/factory retry` | GAP-26 |
| X5 | GAP-28 | Usage per intent (job minutes per tier, model turns), status line, SigNoz alert routing | X4, D-GAP-8 |
| X5 | GAP-29 | `/board` read-only page and the maintenance script (bootstrap refusing a non-empty table, reset, limits) | X4, D-GAP-3 |
| X6 | GAP-30 | Cut-over: remove the `issues` trigger, the Actions admission and the `workflow_call` inference and effects path (revert PR kept), retire `claim.mjs`, guards updated | GAP-23 sign-off, D-GAP-11 |
| X6 | GAP-31 | Docs: `docs/architecture/factory.md` control tier and runner tiers; a factory-tiers pointer in `tools/ci-runners/README.md`; activation-matrix and borrow-ruling amendments | GAP-30 |
| X6 | GAP-32 | Status comment SC-03 and SC-04 in apply runs, digest row | X5 |
| X6 | GAP-33 | Handoffs over intents (E-R3-14) | X5 |
| X7 | GAP-34 to GAP-36 | Refine behind triage; Diagnose under R3-11; `replan [stage]` generations | X6 |
| X8 | GAP-37 to GAP-42 | Plan and `approve <revision>`; implementer with pushes by `factory-push` apply runs; overlap and `start-anyway`; R4 intake receipts; push proof; Review and Repair loop | X7, D-FW21, D-GAP-6, D-GAP-4 |
| X9 | GAP-43 to GAP-48 | Branch update by an apply run; CI wait by `check_suite` and the Doctor; trusted rerun by the controller; docs pass; Verify proof bound to heads; handoff closure | X8, D-GAP-15, D-GAP-17, D-GAP-7 |
| X10 | GAP-49 | Maintain agent on a real conflict, merge commit only, 3 failures | GAP-43, D-GAP-16 |

X1 needs no owner decision except D-GAP-18; X1 and X2 block R2 with D-FW15 and D-FW16, because the paid reservation and the daily meter live in the journal. X3's workflows merge inert: nothing can dispatch them until the controller App exists. X4 lets the owner build Azure, the hosts, the Apps and the deployment; GAP-30 merges only after a shadow-compare period the owner signs off (proposed 7 days, no decision mismatch). X7 to X10 are expanded into packets when R3 and R4 are approved; each line there is a group of 40k-token packets. Follow-up outside this campaign: the same receiver could front `release-on-comment` and `launcher-release-on-comment` (83 skipped runs a week).

## Risks

| Risk | Mitigation |
|---|---|
| Colo cannot reach the chosen Storage stamp, or a stamp moves | Probe before building (GAP-19); pick a reachable region; fail closed with `azure-network-denied` |
| Trusted host outage stops the factory | Acceptable delay; 3-day redelivery, comment cursor and reconcile make it lossless; state is in Azure |
| Model host down or full | Hosted overflow for eligible kinds; MCP kinds wait |
| The egress exit on the operator's workstation is off: `fx-*` jobs hang at log upload, as the CI pool does | `workflow_job` timings mark the tier down and overflow to hosted; the provider ticket stays open |
| Prompt injection runs code on our hardware with `--dangerously-skip-permissions`, or leaks the token through the public log | Dedicated model host, single-use containers, egress allowlist, no LAN; CLI output to a file, fixed-code logs, credential scan; residual accepted (D-FW27) |
| Fork or branch workflows reach factory runners or secrets | Dispatch-only triggers, single-use slot labels, fork approval, `main`-only Environments (D-GAP-27) |
| Runner App's org permission covers every org runner | Key in the vault, controller only, journal record per registration; few org runners exist |
| JIT runners with self-update off age out of GitHub's supported versions | Image bump in the runbook; alert on a registration refusal |
| Hosted concurrency shared with the Windows PR jobs | Factory cap of 4 hosted jobs |
| Draining node1 cuts CI capacity | Prefer node4; measure merge-queue waits before draining |
| The postponed self-hosted per-minute charge returns, or the repository goes private | Recheck at the time; under a private repository hosted minutes cost $0.006 each (cost model § 8) |
| Public receiver attracts abuse; certificate expires or leaks | HMAC before any I/O, body cap, rate limit; 30-day alert, overlapping credentials, address-bound key |
| Hub docs disagree with the owner's account | Owner's statement stands; § 5 lists what was found and what was not verified |

## Not worth copying, and corrections to the study

**Not copied:** the controller as an Actions workflow, its per-stage `wake_controller` job and polling run; separate `resolve_intent` and `prepare` jobs; the gh-aw machinery (lock files, the Copilot CLI, `detection`, `safe_outputs`, per-stage model overrides); the 15-second outbox timer and `repository_dispatch` worker; the commit-chained ledger; segments, registry and catalog; the private network and private larger runner; the SWA dashboard and its cron; Blob checkpoints until Implement spans sessions; `central/knowledge/` and `central/verify/` beyond the rule that a proof binds the PR heads.

**Corrections:** infra-retry classification reads failed job and step names against an allowlist, plus annotations for two named cases (`transient.cjs`), with no log parsing. "No timer" holds for the controller only (the Functions spec has a 15-second outbox publisher, the repository an hourly dashboard cron). "The hub's Azure tier is not deployed" is withdrawn (revision 4). The 406-minute figure is the per-repository Dispatcher. The study's § 8 verdicts "keep native `issues` triggers" and "no notifier App" are superseded: the controller dispatches every stage, and the controller App carries the notifier's Actions write.

## Owner decisions

All `BlockedDecision`; the architect recommends, the owner decides. "Needed by" is the first wave that waits on it.

| ID | Decision | Recommendation | Needed by |
|---|---|---|---|
| D-GAP-1 | **Reframed (rev 5).** Host: A Azure serverless control, D colo compute without Actions, E colo control with Azure state and Actions jobs on dedicated colo runners | E | X2 |
| D-GAP-2 | Build a webhook receiver now or defer | Moot: required | none |
| D-GAP-3 | Dashboard host | Controller-served read-only page behind the board's access control | X5 |
| D-GAP-4 | Loop caps: repair 5 instead of 7; the hub's other caps; keep D-FR45's backoff | As stated | X8 |
| D-GAP-5 | Verbs and pause: `/factory pause` and `unpause` set a controller pause with the D-SC2 notices; `FACTORY_PAUSED` stays the kill switch (D-FW12); `sync` added | Per-issue verbs as the hub; global `pause` approver-only | X5 |
| D-GAP-6 | **Reframed (rev 5).** R4 push credential: a second App in its own Environment `factory-push`, or widen `cimmeria-factory` | Second App in `factory-push`, used only by `push` and `update` apply jobs | X8 |
| D-GAP-7 | Verify means the wire-client PR check bound to the reviewed heads, run hosted like all factory-head CI; the lab only on a go-ahead | Yes | X9 |
| D-GAP-8 | Telemetry: no App Insights; fixed-code OTLP records to SigNoz from the control service and `fx-hostd` | Yes | X5 |
| D-GAP-9 | **Reframed (rev 5).** Keys the controller uses (controller App, runner App) go non-exportable into the factory vault, sign only; job keys (`cimmeria-factory`, push App, model token) stay Environment secrets, since no job calls Azure | Yes | X4 |
| D-GAP-10 | **Reframed (rev 5).** One controller App replaces the intake and notifier Apps: Issues, Pull requests, Checks and Metadata read, Actions write, webhook to the colo | Yes | X4 |
| D-GAP-11 | Cut-over removes the native `issues` trigger and the `workflow_call` task path, with a revert PR as the only fallback | Yes, after a 7-day shadow compare | X6 |
| D-GAP-12 | **Extended (rev 5).** Numbers: in-flight cap, grouping window, timer, reconcile, uncertain grace, binding window, message lifetime, model slots and size, app slots, overflow waits, hosted cap, unclaimed-runner deletion, container kill | 2, 20 s, 1 min, 15 min, 15 min, 2 min, 7 days, 2 of 4 CPUs and 8 GB, 2, 10 min and 1 min, 4, 10 min, 70 min | X1 |
| D-GAP-13 | `id-token: write` in task jobs | Moot: binding by run and runner, no OIDC | none |
| D-GAP-14 | **Reframed (rev 5).** Verb replies come from a `notice` apply run, batched per issue | Yes | X5 |
| D-GAP-15 | **Reframed (rev 5).** Deterministic branch update: `update-branch` with `expected_head_sha`, merge commit only, no model, by an `update` apply run | Yes | X9 |
| D-GAP-16 | Maintain agent on a real conflict, merge commit only, 3 failures | Yes, last | X10 |
| D-GAP-17 | **Reframed (rev 5).** Trusted CI rerun by the controller App's Actions write, once per (head, check run), after a Doctor `rerun` verdict; no notifier App | Yes | X9 |
| D-GAP-18 | The dispatch journal replaces the claim-comment lease and the R3-13 `claim` job; the R3-2 epoch stays, checked before every apply dispatch | Yes | X1 |
| D-GAP-19 | **Reframed (rev 5).** Colo identity to Azure for the controller only: certificate service principal, Azure Arc, or our own federated issuer | Certificate service principal; Arc later | X2 |
| D-GAP-20 | Host and account separation without Environments | Moot: Environments stay; D-FW5 and D-FW28 hold as written | none |
| D-GAP-21 | **Reframed (rev 5).** Controller as a colo service on the trusted host behind the board's Caddy, or an Azure Function | Colo; revisit only if outages exceed 3 days | X4 |
| D-GAP-22 | Model host as a dedicated VM or a CI pool node | Moot: replaced by D-GAP-25 | none |
| D-GAP-23 | A new factory Key Vault (leave `cimmeria-kv` open) and the Storage region chosen by the colo probe | Yes | X4 |
| D-GAP-24 | Audit destination: diagnostic logs to a Storage container, or Log Analytics | Storage container plus SigNoz alerts | X4 |
| D-GAP-25 | **New.** Runner fleet: a trusted host with no CI runners (control service plus 2 `fx-app` slots) and a model host (node4 once linked, else node1 drained from the CI pool); which kinds may overflow to hosted; `fx-app` on the colo or hosted only. Supersedes RA-3 | node3's planned Debian VM as trusted host; node4 as model host; apply kinds and MCP-free model kinds may overflow; `fx-app` on the colo | X4 |
| D-GAP-26 | **New.** Runner registration: org-level JIT runners through a runner App with the org "Self-hosted runners: write" permission, held only by the controller; Default group limited to this repository with public repositories allowed; stay on Free (custom runner groups need Team) | Yes; Team only if the owner wants tier groups as well | X2 |
| D-GAP-27 | **New.** A `main`-only deployment branch policy on `factory-inference`, `factory-app` and `factory-push` (amends D-FW2's no-branch-limit; factory use stays open to every writer through labels and verbs); the controller as a custom deployment protection rule only after a probe (public preview) | Branch policy yes; protection rule later, as an optimisation | X4 |

**What the owner creates for E:** the Storage account and new Key Vault from GAP-18's Bicep (after the probe picks the region); one Entra app registration with the certificate generated on the trusted host; the IP rules for its egress address; the controller App and the org-installed runner App, keys imported into the vault; the Default runner group settings; the `main`-only branch policy on the factory Environments (and later `factory-push`); the trusted host and model host with the gateway policies the runbook lists; the Caddy hostname in the board repository; then the deployment from the runbooks.
