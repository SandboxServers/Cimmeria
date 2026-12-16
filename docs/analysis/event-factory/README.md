# event-factory: campaign ledger (P0 Dispatcher, P1 Triage and research, loop safety, work graph)

> **Type:** Reference · **Audience:** The owner, the orchestrator and the agents running this campaign · **Updated:** 2026-12-12
> **Companions:** [Design](design.md), [resume card](RESUME.md), [amendments and rulings](amendments.md), [loop safety](loop-safety.md), [work graph](work-graph.md), [gh aw swap note](gh-aw-claude-swap.md)
> **Packet files:** [wave 1 and the contract](work-packets.md), [wave 1L](packets-wave1L.md), [waves 2G and the guards](packets-guards.md), [wave 2](packets-wave2.md), [wave 3, EF-U0 and EF-U2](packets-wave3.md), [waves 4 and 5, EF-U1 and EF-20](packets-wave4.md), [wave G1](packets-graph1.md), [waves G2a and G2b](packets-graph2.md), [waves G3a and G3b](packets-graph3.md)
>
> **Historical (2026-12-16):** the Python event factory was retired by [factory-replacement](../factory-replacement/README.md). Kept as a record; nothing is dispatched from here.
>
> **State:** Superseded by factory-replacement

## Purpose and scope

The event factory turns an admitted GitHub issue into factory work in GitHub Actions, one stage at a time, with labels as the state machine ([design.md](design.md)). This campaign builds:

- **P0, the Dispatcher.** Admission by the owner only (`factory:go`, actor-checked against `FACTORY_ADMITTERS`), up to `FACTORY_MAX_CONCURRENT` active issues (default 5), a daily run cap (default 20), a kill switch (`FACTORY_ENABLED`), an hourly sweep, the label set, escalation to `factory:needs-human`, and a Triage stage whose agent job is a dry-run stub.
- **P1, Triage on gh aw and the research tier.** Triage runs as a gh aw workflow (`engine: claude`, GitHub-hosted) on the owner's subscription token, sent as a Bearer key by the AWF API proxy, through staged safe outputs that the factory's own apply job validates and writes. P1 adds the quota guard, conflict-aware admission and a workstation research tier.
- **Loop safety** ([loop-safety.md](loop-safety.md)): a static workflow lint (`loop-lint`, wave 1L), a circuit breaker and a spend watchdog (wave 2G), a storm simulator (EF-43) and the quota trip (EF-44). **Ordering rule:** all of it is on `main` before any workflow that posts comments, labels or pushes (wave 2 onward).
- **The work graph** ([work-graph.md](work-graph.md)): campaigns, waves and packets as native issues with sub-issues and `blockedBy` edges, materialized from `docs/analysis/<campaign>/graph.toml`; a scheduler pass with inherited release, conflict-aware starts and tracking closes; a sticky ledger and a generated `RESUME.md` block (waves G1, G2a, G2b); splits and PR upkeep (G3a, G3b; proven live only with P3).

Out of scope: Spec and Plan stages (P2), the Implement stage and review loop (P3), CI Doctor (P4), the egress allowlist (D-EF20), a Projects v2 mirror (D-EF34).

**Owner rulings (final, 2026-12-12)**, recorded in [design.md § Owner rulings](design.md#owner-rulings-2026-12-12-final): gh aw on hosted runners with the subscription token as a Bearer key (D-EF1, BD-2); the EF-25 lock patch is the fallback (BD-3); the owner rotates the token and owns the quota risk (BD-4); the factory may use the lab, Ghidra and x64dbg without a gate (BD-1); concurrency 5 with a quota guard and a daily cap; only the owner's `factory:go` starts anything; the research tier is plain Actions on the workstation; the worker, automation and blueprint layout. The six work-graph questions were answered at their defaults (D-EF31..36).

## Findings

| # | Finding | Effect on the plan | Packets |
|---|---|---|---|
| F1 | `workflow_run` and `workflow_dispatch` run only from the file on the default branch. | Every packet is tested offline against fakes; the live proofs are the EF-U runs. | all, EF-U0..U5 |
| F2 | gh aw v1.4.8 can send the subscription token as a Bearer key; detection inheriting it is unverified. | EF-U2 proves it in a scratch repo before Cimmeria's lock is compiled; EF-25 patches the lock only if needed. | EF-U2, EF-24, EF-25 |
| F3 | Label and comment writes with the App token start new Dispatcher runs. | The job `if` drops bot senders; `route` turns the rest into noops; LG5 enforces the guard everywhere. | EF-10, EF-38 |
| F4 | A concurrency group keeps only the newest pending run. | Noop events go to a throwaway group; G6 dispatch bursts collapse to one pass (A1 point 8). | EF-10, EF-58 |
| F5 | The usage-limit error text is undocumented. | A broad regex, recorded for real in EF-U1. | EF-22, EF-27 |
| F6 | PyYAML reads `on:` as `True`. | Workflow tests read `d[True]`. | EF-12, EF-35 |
| F7 | `.github/factory/` is not LF by `.gitattributes`. | EF-01 adds `.github/factory/** text eol=lf`. | EF-01 |
| F8 | Tools and campaigns are catalogued. | Only `factory.py` is catalogued. | EF-01 |
| F9 | gh aw agents need Linux with Docker; no factory job may use the colo pool. Today the existing PR CI sends every non-fork, non-Dependabot head, factory heads included, to the colo. | Hosted `ubuntu-latest` everywhere except the research job; `factory/*` heads routed to hosted runners and LG15 enforcing it (D-EF39, A15). | EF-12, EF-33, EF-69 |
| F10 | No owner-gated path for entity definitions yet. | A placeholder line (D-EF5). | EF-01 |
| F11 | gh aw reports notional credits, not the real subscription limits. | Owner thresholds (D-EF28), calibrated in EF-U1. | EF-27, EF-44 |
| F12 | `.mcp.json` is local. | The runner reads it from its own environment (M7). | EF-30 |
| F13 | The sample factory in loop-safety § 2 storms through comment and label events. | The lint rules LG1..LG15, a manifest of declared cycles and a breaker land first. | EF-35..44 |
| F14 | Two notes disagreed on split depth, label counts, slot variable, close events and upkeep triggers. | Rulings R1..R19 in [amendments.md](amendments.md). | all |
| F15 | The work-graph G6 rule (dispatch a scheduler pass after closing or unblocking) can loop with stage dispatches. | A1: in-process inside the Dispatcher, one dispatch outside it only after a write, a generation counter that resets on progress and is refused past `max_generation`. | EF-46, EF-50, EF-52, EF-55, EF-58 |
| F16 | Native sub-issue and dependency APIs are new; their limits and error codes need a live check. | EF-49 probes a scratch repo; EF-U3 runs it. | EF-45, EF-49 |

## Mapping from the design notes

| Note ID | EF ID | Wave | | Note ID | EF ID | Wave |
|---|---|---|---|---|---|---|
| LS-01 | EF-35 | 1L | | WG-07 | EF-51, EF-55, EF-56 | G2a, G2b |
| LS-05 | EF-36 | 1L | | WG-08 | EF-53 | G2a |
| LS-03 | EF-37 | 1L | | WG-09 | EF-57 | G2b |
| LS-02 | EF-38 | 1L | | WG-10 | EF-52 | G2a |
| LS-04, D-EF39 | EF-39, EF-69 | 1L | | WG-11 | EF-54 | G2a |
| LS-06 | EF-40 | 2G | | WG-12 | EF-58, EF-59 | G2b |
| LS-07 | EF-41 | 2G | | WG-13 | EF-63, EF-65 | G3a, G3b |
| LS-09 | EF-42 | 2G | | WG-14 | EF-60, EF-61 | G3a |
| LS-08 | EF-43 | 2 | | WG-15 | EF-62 | G3a |
| LS-10 | EF-44 | 4 | | WG-16 | EF-64, EF-66, EF-67 | G3a, G3b |
| WG-01..06 | EF-45..50 | G1 | | WG-17 | EF-68 | G3b |
| WG-U0 | EF-U3 | after G1 | | WG-U1 / WG-U2 | EF-U4 / EF-U5 | after G2b / P3 |

Loop-safety § 10's amended criteria are applied: label counts 36 then 46 (R4, A2, EF-46), the EF-04 body-line check replaced by EF-56 (A3), the EF-06 sync test at 36 (A4), generation inputs and breaker steps on every writer (A6, A9, A12).

## Decisions

D-EF1 to D-EF30 are unchanged from the earlier ledger: D-EF1..4, 7 and 12 resolved by the owner; D-EF5, 6, 8 open with defaults; D-EF9..11, 13, 14 not needed until P3; D-EF15..27, 29, 30 architect calls (see [design.md § 6.2](design.md#62-open-decisions-blockeddecision) and the packet files). D-EF28 stays **BlockedDecision** (quota thresholds, calibrated in EF-U1; placeholders run until then).

| ID | Decision | State | Default the campaign uses |
|---|---|---|---|
| D-EF31 | Release scope (work-graph Q1) | **Resolved** (owner) | `factory:go` on a wave or campaign releases its subtree; `factory:hold` excludes part of it |
| D-EF32 | Bot merges (Q2) | **Resolved** (owner) | Into `factory/c*-w*` integration branches only, never `main` |
| D-EF33 | Automatic splits (Q3) | **Resolved** (owner) | 2 to 4 children, one level (R2) |
| D-EF34 | Projects v2 mirror (Q4) | **Resolved** (owner) | Later, not in this campaign |
| D-EF35 | RESUME refresh (Q5) | **Resolved** (owner) | Every 6 hours plus wave and campaign close |
| D-EF36 | Automatic reruns (Q6) | **Resolved** (owner) | One for infra and one for test failures per run |
| D-EF37 | App gets Variables: write (loop-safety Q1) | Resolved (owner, 2026-12-12) | No |
| D-EF38 | § 6.8 thresholds (Q2) | Resolved (owner, 2026-12-12) | Yes; revisit after EF-U1 |
| D-EF39 | Factory-PR CI on colo runners (Q3) | Resolved (owner, 2026-12-12); applied (R20, A15) | **No:** factory heads run CI on GitHub-hosted runners only; colo only in the merge queue after owner approval. Colo caps removed; EF-69 routing, LG15 and a `colo-runner` tripwire instead |
| D-EF40 | `loop-lint` a required check (Q4) | Resolved (owner, 2026-12-12) | Yes, once wave 1L merges (M9) |
| D-EF41 | G6 fan-out against the generation counter | Architect | [amendments A1](amendments.md#a1-g6-fan-out-and-the-generation-counter-d-ef41) |
| D-EF42 | Close, reopen and unlabel events | Architect | R1: only `issues.labeled` routes; the hourly sweep catches the rest |
| D-EF43 | The graph stage before P3 | Architect | R10: none, so passes record "would start" |
| D-EF44 | G3 and P3 | Architect | A14: G3 code lands here if it can; EF-U5 and live proof belong to P3 |
| D-EF45 | EF-39 edits non-factory writer workflows | Architect | Bot guard on `senpai-review.yml`, `generation` on `regen-docs.yml` (R13, R14) |
| D-EF46 | Scheduler query depth and renumbering | Architect | Three parent levels; G2 and G3 re-sliced to EF-51..68 |
| D-EF47 | Who calls `waves.merge_packet` | Architect | The P3 review stage's apply; `factory:ready-for-approval` and `factory:proposed` are P3/P4 labels, CI Doctor is P4 |
| D-EF48 | How an agent reports "blocked" | Architect | A gh aw `noop` whose message starts `blocked: context` or `blocked: too-large` (EF-63); P3 may replace it |
| D-EF49 | Stage names | Architect | `split`, `rebasefix`, `cidoctor` (C2 allows `^[a-z]+$` keys only) |

## Owner prerequisites (manual)

These need the owner's login, token or admin rights. No agent does them or handles the credential.

| Step | What | Needed by |
|---|---|---|
| M1 | Create the GitHub App (D-EF22 permissions), install it on this repo, set `FACTORY_APP_CLIENT_ID`, `FACTORY_BOT_LOGIN` (`<app-slug>[bot]`) and the secret `FACTORY_APP_PRIVATE_KEY`. | EF-U0 |
| M2 | `claude setup-token`, then `gh secret set ANTHROPIC_API_KEY`, pasting at the prompt. Rotate the same way. | EF-U1 |
| M3 | Variables `FACTORY_ENABLED=false`, `FACTORY_MAX_CONCURRENT=5`, `FACTORY_DAILY_RUNS=20`, `FACTORY_DRY_RUN=true`, `FACTORY_ADMITTERS=<your login>`; optional quota variables (D-EF28). | EF-U0 |
| M4 | After wave 2: `gh workflow run "Factory: Dispatcher" -f command=sync-labels -f apply=true`; check **36** labels. After G1 merges, run it again; check **46**. | EF-U0; EF-U4 |
| M5 | Set `FACTORY_ENABLED=true` when EF-U0 starts. | EF-U0 |
| M6 | `gh extension install github/gh-aw --pin v1.4.8` on the workstation. | EF-U2, EF-24, EF-65, EF-67 |
| M7 | Register the workstation runner (`self-hosted, Windows, cimmeria-lab`) with `FACTORY_MAIN_CHECKOUT` and `FACTORY_MCP_CONFIG`; require approval for outside contributors. | EF-U1 |
| M8 | Open one issue "Factory usage ledger" labelled `factory:usage`. | EF-U1 |
| M9 | Add the `loop-lint` job of `factory checks` as a required status check on `main` (D-EF40). | EF-U0 |
| M10 | Optional variables: `FACTORY_WATCHDOG` (`off` silences it), `FACTORY_BREAKER_*` overrides, `FACTORY_RESEARCH_DAILY` (default 3). | as needed |
| M11 | A scratch repository with issue types `Campaign`, `Wave`, `Packet`, `Task` enabled, and the App or a token with issues write on it. | EF-U3 |
| M12 | Issue types enabled on this repo; a sandbox `Campaign` issue and a reviewed `docs/analysis/factory-sandbox/graph.toml` (2 waves, 5 packets) on `main`; `FACTORY_DRY_RUN=true`. | EF-U4 |

## Waves

| Wave | Packets | Count | Ships as | Merge order | Opens when |
|---|---|---|---|---|---|
| 1 | EF-01..07 | 7 | one PR, `ef-w1` | 01..07 | now |
| 1L | EF-35..39, EF-69 (loop lint, manifest, factory heads off the colo) | 6 | one PR, `ef-w1l` | 35, 36, 37, 69, 38, 39 | wave 1 merged (35, 36 may start now) |
| 2G | EF-08, 40, 41, 42 (proposals, guard client, breaker, watchdog) | 4 | one PR, `ef-w2g` | 08, 40, 41, 42 | 1L merged |
| 2 | EF-10, 11, 13, 09, 43, 12 (first writer workflows) | 6 | one PR, `ef-w2` | 10, 11, 13, 09, 43, 12 | 2G merged |
| G1 | EF-45..50 (graph client, spec, eligibility, probe, materialize) | 6 | one PR, `ef-g1` | 45, 47, 46, 48, 49, 50 | 1L merged |
| 3 | EF-21..26 (gh aw Triage) | 6 | one PR, `ef-w3` | 21, 22, 23, 26, 24, 25 | wave 2 merged; PR after EF-U0 and EF-U2 |
| 4 | EF-27, 44, 29, 30, 28, 31 | 6 | one PR, `ef-w4` | as listed | wave 3 merged |
| 5 | EF-32, 33, 34 | 3 | one PR, `ef-w5` | 32, 33, 34 | wave 4 merged |
| G2a | EF-51..55 (snapshot, split-apply, ledger, waves, scheduler) | 5 | one PR, `ef-g2a` | 51, 52, 53, 54, 55 | wave 2 and G1 merged |
| G2b | EF-56..59 (admit swap, RESUME block, routes, materialize workflow) | 4 | one PR, `ef-g2b` | 56, 57, 58, 59 | G2a and wave 5 merged |
| G3a | EF-60..64 (upkeep python, continuation, diff scan) | 5 | one PR, `ef-g3a` | 60, 63, 64, 61, 62 | G2b merged |
| G3b | EF-65..68 (split, upkeep and rebasefix workflows, docs) | 4 | one PR, `ef-g3b` | 65, 66, 67, 68 | G3a merged; M6 |
| Close | campaign review, then EF-20 | 1 | one PR | n/a | EF-U1 and EF-U4 passed (A14) |

The dependency graph is acyclic: 1 → 1L → 2G → 2 → 3 → 4 → 5 → G2b → G3a → G3b, with 1L → G1 → G2a → G2b. No two packets that can run in parallel in a wave touch the same file; where a later packet edits an earlier one's file, its start condition says so.

## Owner runs (EF-U) and going live

| Run | What | Needs |
|---|---|---|
| EF-U0 | P0 dry run ([packets-wave3.md](packets-wave3.md#ef-u0-p0-dry-run-owner-and-orchestrator)) | waves 1, 1L, 2G, 2 on `main`; M1, M3, M4, M9; one green watchdog run; `loop-lint` green |
| EF-U2 | Scratch-repo swap test, owner only | M6; any time, before EF-24's review |
| EF-U1 | P1 shadow run | wave 5 on `main`; EF-U0 passed; EF-U2 green; M2, M7, M8; D-EF28 calibrated here |
| EF-U3 | Live graph probe on a scratch repo | G1 on `main`; M11 |
| EF-U4 | Sandbox campaign in dry run | G2b on `main`; EF-U0; M4 (46 labels), M12 |
| EF-U5 | Split and upkeep on real factory PRs | G3b and P3 (BlockedDependency) |

**Going live.** P0 live = EF-U0 passed. P1 live = EF-U1 passed (needs EF-U2, M2, M6, M7, M8). The graph goes live in dry run with EF-U4; real starts wait for P3's graph stage (R10). The owner ruled the four loop-safety decisions D-EF37..40 on 2026-12-12: three at their defaults, D-EF39 changed (applied in A15); M9 follows D-EF40.

**Nothing blocks P0 coding:** EF-01..07 are Ready, and EF-35 and EF-36 may start from `main` now.

## Packet status

| Packets | Status | Notes |
|---|---|---|
| EF-01, EF-02, EF-35, EF-36 | Ready | Parallel starts |
| EF-03..07 | BlockedDependency | wave 1 order |
| EF-37..39, EF-69 | BlockedDependency | wave 1 merged; 1L order (EF-69 after 35 and 36; EF-39 after 38 and 69) |
| EF-08, EF-40..42 | BlockedDependency | 1L merged |
| EF-09..13, EF-43 | BlockedDependency | 2G merged |
| EF-45..50 | BlockedDependency | 1L merged |
| EF-21..26 | BlockedDependency | wave 2 merged; EF-24 needs M6 and `worknotes/EF-U2.md`; EF-25 only if EF-U2 R6 failed |
| EF-27..31, EF-44 | BlockedDependency | wave 3 merged |
| EF-32..34 | BlockedDependency | wave 4 merged |
| EF-51..55 | BlockedDependency | wave 2 and G1 merged |
| EF-56..59 | BlockedDependency | G2a and wave 5 merged |
| EF-60..64 | BlockedDependency | G2b merged |
| EF-65..68 | BlockedDependency | G3a merged; EF-68 is documentation-writer |
| EF-14..19 | Superseded | replaced by EF-21..26 |
| EF-U0..U5 | see Owner runs | EF-U2 is UATPending now |
| EF-20 | BlockedDependency | after EF-U1, EF-U4 and the campaign review |
