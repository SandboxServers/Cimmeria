# factory-wiring: wire the offline factory to GitHub Actions

> **Type:** Reference · **Audience:** The orchestrator, packet-coders and reviewers, the owner · **Updated:** 2026-12-20
> **Companions:** [packets](packets.md), [resume card](RESUME.md), [contradictions](worknotes/contradictions.md), [owner steps](worknotes/owner-steps.md), [activation matrix](../factory-replacement/worknotes/activation-matrix.md)

## Purpose

PR #2356 merged the offline Node factory (`factory/`, main `93f0a6cb6`). No workflow runs it. This campaign adds the GitHub Actions wiring so the factory can be brought online in stages, and it leaves the factory **off**:

- **Wave 1 (R1, offline wiring):** admission, inference and effects as separate reusable workflows behind one dispatcher, all gated by `FACTORY_MODE` and `FACTORY_PAUSED` and failing closed; the credential name changes to `CLAUDE_CODE_OAUTH_TOKEN`; a visible stop for an invalid configuration; a start-up credential check; a schema-checked handoff; docs and activation-matrix corrections. No factory job runs on the campaign PR (the dispatcher triggers only on `issues`).
- **Wave 2 (R1.5 prep, then an owner UAT):** a committed fake model, the job-start pause snapshot, the model environment allowlist and the committed expected outcomes. The live R1.5 run (a real issue event, the fake model, zero writes, `FACTORY_MODE=shadow`) is an owner step, `UATPending`; agents never run it without the user's go-ahead.
- **R2 to R4:** listed below only. Each is blocked on owner answers.

Kickoff constraints: no activation, no live model job, no secret value in any file, no change to the donor repo, and no GitHub setting changed by a packet ([owner steps](worknotes/owner-steps.md) are listed separately). `FACTORY_PAUSED=1` and `FACTORY_MODE=off` stay set through the whole campaign.

## Findings

| # | Finding | Evidence | Packet |
|---|---|---|---|
| 1 | No workflow runs the factory. The donor's three workflows are deferred to R3 in the upstream manifest, which reserves the path `.github/workflows/factory.yml`. | `factory/upstream/manifest.json` (deferred list); R3 skip reasons in `factory/tests/upstream/*`; `factory/lib/reconcile-gh.mjs:18` | FW-06 (named `cimmeria-factory.yml`) |
| 2 | An unknown `FACTORY_MODE` silently becomes `off`; R15-5 asks for a visible stop. | `factory/cimmeria/policy.mjs:15,40`; `docs/architecture/factory.md:282` | FW-01 |
| 3 | No process checks its own environment at start-up. R15-6's literal rule (`assertNoForbidden(process.env)` in every job) would refuse admission and effects, which must hold a GitHub token. | `factory/cli.mjs` main path; `factory/cimmeria/agent-env.mjs`; `docs/architecture/factory.md:286` | FW-01 (D-FW10) |
| 4 | The pause variable cannot be read through the API from any job. `GITHUB_TOKEN` has no variables permission. The App was granted no Variables permission, and `actions/create-github-app-token` v3.5.0 has no `permission-variables` input, so a downscoped App token cannot read it either. The pause therefore reads as PAUSED forever. That is safe, but R1.5 could never show a running case. | `factory/cimmeria/pause.mjs` (`PAUSE_VARIABLE`); the action's `action.yml` at `acaece7d8` | FW-09 (D-FW12) |
| 5 | `loadPolicy` forces `off` when `FACTORY_BOT_LOGIN` is unset. No owner step or matrix row sets it. | `factory/cimmeria/policy.mjs:43-46` | FW-03..FW-05 (D-FW14) |
| 6 | Production honours `CLAUDE_BIN`. F10 #1 says production ignores it from R1.5, and R15-1 asks for a committed fake binary. | `factory/cimmeria/executor.mjs` (`process.env.CLAUDE_BIN ?? 'claude'`) | FW-08 (D-FW9) |
| 7 | `agentEnv` strips 5 names and passes everything else to the model. R15-7 asks for an allowlist. | `factory/cimmeria/agent-env.mjs` | FW-10 |
| 8 | R15-7's "only plugin is the pinned `plugins/cimmeria-factory`" cannot be met at R1.5: the plugin is deferred to R2. | `factory/upstream/manifest.json` | R2 (D-FW17) |
| 9 | Factory code never names `ANTHROPIC_API_KEY`. The old name appears only in docs: the factory-replacement README, its RESUME, the activation matrix (4 rows) and the owner answers. | grep over `factory/**` and `docs/analysis/factory-replacement/` | FW-07 |
| 10 | The owner's earlier decisions are contradicted by this session's facts on the credential, the branch limit, R15-1 and the Console spend limit. | [contradictions.md](worknotes/contradictions.md) | FW-07 |
| 11 | `actions/create-github-app-token` v3.5.0 deprecates `app-id` in favour of `client-id`. The owner stored the numeric App ID (`FACTORY_APP_ID`), so the wiring uses `app-id` and gets a deprecation notice. | the action's `action.yml` at `acaece7d8` | FW-03, FW-05; follow-up in [owner steps](worknotes/owner-steps.md) |

## Decisions

| ID | Decision | Status | Reason | Recommended | Evidence |
|---|---|---|---|---|---|
| D-FW1 | The model credential is `CLAUDE_CODE_OAUTH_TOKEN`, a Claude subscription token from `claude setup-token`, held as a secret of Environment `factory-inference`. It is not an API key. Every factory doc, matrix row and test uses this name; `ANTHROPIC_API_KEY` is never read by a factory workflow. | Decided (owner, 2026-12-20) | Owner fact this session; supersedes D-FR39, E-R2-2 (amended) and R2-3 | - | owner brief; contradictions C1 |
| D-FW2 | Neither Environment (`factory-inference`, `factory-app`) has a branch limit; anyone with write access may use the factory. A review rule on `.github/workflows` is optional. Docs state only what is enforced: a writer can push a branch workflow that uses either Environment, and the mode and pause gates do not protect the secrets from a modified workflow. | Decided (owner, 2026-12-20) | Owner fact; accepted residual risk | - | contradictions C2 |
| D-FW3 | GitHub App `cimmeria-factory`: App ID 6309589, installation 195155738, installed on this repository only. Issues rw, Pull requests rw, Contents read, Metadata read, Actions read, Checks none, no webhook. `factory-app` holds secret `FACTORY_APP_PRIVATE_KEY` and variable `FACTORY_APP_ID`. | Decided (owner, 2026-12-20) | Owner fact; the IDs are not secrets | - | owner brief |
| D-FW4 | Repository variables `FACTORY_PAUSED=1` and `FACTORY_MODE=off` stay set. Nothing in this campaign turns the factory on; only the owner flips them, in FW-12. | Decided (owner) | Kickoff constraint | - | owner brief |
| D-FW5 | A job uses at most one Environment. Admission (`factory-app`), inference (`factory-inference`) and effects (`factory-app`) are separate jobs that hand off by a schema-checked artifact (R2-9). No job holds both the model credential and an App token. | Decided (owner) | R2-9 | - | activation matrix R2-9 |
| D-FW6 | Layout: dispatcher `.github/workflows/cimmeria-factory.yml` (`name: factory`, trigger `issues` only, `permissions: {}`) calls three `workflow_call`-only files: `factory-admission.yml`, `factory-inference.yml` and `factory-effects.yml`. The shadow-only `record` job lives in the dispatcher. No file is named `factory.yml`, `factory-ci.yml` or `factory-reconcile.yml`. | Decided (architect) | Keeps the donor's reserved paths free (finding 1); one file per packet | - | finding 1 |
| D-FW7 | Gates are job-level `if:` expressions in the `evalExpr` subset (`==`, `!=`, `&&`, `||`, `!`, parentheses, strings), so tests can evaluate them. Admission runs only for `shadow` or `triage`, so `off`, missing and unknown values skip. Inference also needs `FACTORY_PAUSED == '0'`, exactly one wake and a known `FACTORY_MODEL`. Effects runs only in `triage`. `record` runs only in `shadow`. Admission still runs when paused, so the PAUSED outcome is recorded. | Decided (architect) | Fail closed at the YAML level and again in code | - | packets.md § Contract |
| D-FW8 | Repository variable `FACTORY_MODEL` selects the inference path: `fake` runs the fake job (no Environment, no secret reference), `claude` runs the real job (Environment `factory-inference`). Missing or any other value runs no inference job. | Decided (architect) | R15-1 says the fake path must hold no key; the secret now exists (contradictions C3) | - | contradictions C3 |
| D-FW9 | Model binary selection (F10 #1 versus R15-1). `FACTORY_FAKE_MODEL=1` runs the committed `factory/cimmeria/fake-model.mjs` and is refused if a model credential is present. `CLAUDE_BIN` is honoured only when `FACTORY_TEST_EXECUTOR=1`. Otherwise the binary is `claude`. | Decided (architect) | Reconciles the two rows | - | contradictions C4 |
| D-FW10 | R15-6 is amended into a start-up check per command: under Actions, a model credential outside `run` is refused, and the App key inside `run` is refused. The model child gets the `agentEnv` environment (allowlist from FW-10). Admission and effects legitimately hold a GitHub token. | Decided (architect) | The literal R15-6 would refuse every admission and effects job | - | finding 3 |
| D-FW11 | An invalid `FACTORY_MODE` (set, not empty, not one of the four modes) makes the CLI print `factory: refused: invalid configuration: ...` and exit 1. No new rejection code; `CODES` stays at 18. An empty or missing value is `off`. | Decided (architect) | R15-5; keeps the `CODES` goldens | - | finding 2 |
| D-FW12 | The pause source in every job is the job-start snapshot `FACTORY_PAUSED_SNAPSHOT: ${{ vars.FACTORY_PAUSED }}`. A wrapper answers the `PAUSE_VARIABLE` read from the snapshot: only `'0'` unpauses, an empty value reads as a missing variable (PAUSED), and any other value reads as malformed (PAUSED). A job that is already running does not see a later flip; every job that starts afterwards does. | Decided (architect); the owner may override with D-FW13 | Finding 4 | Snapshot | finding 4 |
| D-FW13 | Optional override of D-FW12: a fresher API read would need an App token with Variables read, which the action cannot downscope to. That means a non-downscoped token in admission, which breaks R15-3's read-only admission. | BlockedDecision (owner; only if D-FW12 is rejected) | Owner owns App permissions | Keep D-FW12 | finding 4 |
| D-FW14 | `FACTORY_BOT_LOGIN` is set in workflow env as the literal `cimmeria-factory[bot]` (not a secret). FW-12 checks it against the token action's `app-slug` output. | Decided (architect) | Finding 5 | - | finding 5 |
| D-FW15 | Spend control for a subscription token. There is no per-key dollar cap, so the R2 budgets become `--max-turns` per run, runs per issue per day, inference concurrency 1 and a daily run cap. This replaces R2-14's Console workspace spend limit and RA-4 option 1's "monthly Console spend limit". | BlockedDecision (owner; folds into RA-4 and D-FR35) | No paid run without budgets | max-turns 60, 3 runs per issue per day, 20 runs per day, concurrency 1 | contradictions C1 |
| D-FW16 | R2-14's revocation check for a setup token. The owner confirms that a `claude setup-token` token can be revoked or rotated, and checks that the old token is refused before the first paid run. | BlockedDecision (owner) | Gates R2 | Revoke-and-reissue once before R2 | contradictions C1 |
| D-FW17 | R15-7 is split. The environment allowlist ships in R1.5 (FW-10). The CLI isolation flags (no `--dangerously-skip-permissions`, no repo or user settings, hooks or MCP) and the pinned plugin move to R2, where the plugin lands. The real job pins CLI `@anthropic-ai/claude-code@2.1.353`. | Decided (architect) | Finding 8; the fake model ignores the flags | - | finding 8 |
| D-FW18 | The live R1.5 run (FW-12) needs the user's explicit go-ahead and the owner's variable flips. Agents never change a variable, label or setting. | BlockedDecision (owner go-ahead) | Kickoff constraint | - | owner brief |
| D-FW19 | Wave 1 ships as one PR from the integration branch `factory-wiring/fw-main`. Wave 2 ships as a second PR from the same integration branch, rebuilt on `origin/main` after wave 1 merges. The merge order is the packet order in each wave. | Decided (architect) | One reviewer holds a wave; the workflows land together | - | packets.md § Dispatch |
| D-FW20 | Does "anyone with write access may use the factory" change `approverRoles` (today `admin` and `maintain`) or D-FR19 (the owner as sole approver)? This campaign leaves `policy.json` unchanged, and R1.5 grades UNAUTHORIZED_APPROVAL against the current policy. | BlockedDecision (owner; gates R3) | The owner fact and D-FR19 disagree | Keep `approverRoles`; "use" means open and label issues | contradictions C7 |

## Packets

| Packet | Wave | Title | Agent | Status | Depends on |
|---|---|---|---|---|---|
| FW-01 | 1 | Start-up check and invalid-configuration stop | packet-coder | Ready | - |
| FW-02 | 1 | Handoff artifact check (`handoff.mjs`) | packet-coder | Ready | - |
| FW-03 | 1 | Admission reusable workflow | packet-coder | Ready | - |
| FW-04 | 1 | Inference reusable workflow | packet-coder | Ready | - |
| FW-05 | 1 | Effects reusable workflow | packet-coder | Ready | - |
| FW-06 | 1 | Dispatcher, `record` job and gate tests | packet-coder | Ready | - |
| FW-07 | 1 | Docs and activation-matrix corrections | documentation-writer | BlockedDependency | FW-01..FW-06 merged on fw-main |
| FW-08 | 2 | Fake model and binary selection | packet-coder | BlockedDependency | wave 1 merged |
| FW-09 | 2 | Pause snapshot client | packet-coder | BlockedDependency | wave 1 merged |
| FW-10 | 2 | Model environment allowlist | packet-coder | BlockedDependency | wave 1 merged |
| FW-11 | 2 | R1.5 expected outcomes | packet-coder | BlockedDependency | FW-08, FW-09 |
| FW-12 | 2 | R1.5 live shadow UAT (owner steps) | orchestrator, ops, packet-reviewer | BlockedDecision | D-FW18; FW-08..FW-11 merged on main |

Wave 1 has 7 packets (FW-01..FW-06 run in parallel; FW-07 runs after them on the integrated tip). Wave 2 has 5 (FW-08..FW-10 in parallel, then FW-11, then the UAT FW-12).

## Later stages (not packeted)

Each stage is a separate campaign, written after the previous one exits.

| Stage | What it adds | Blocked on |
|---|---|---|
| R2, paid shadow | The real `claude` inference job runs in shadow: `plugins/cimmeria-factory`, the CLI isolation flags confirmed against `2.1.353`, failure signatures calibrated under subscription auth (re-based R2-15), and the receipts. | D-FW15, D-FW16, RA-4 (D-FR35 budgets); RA-1 and RA-3 for self-hosted inference placement (D-FR21) |
| R3, live triage writes | Effects runs in `triage`; the App permission test (R3-3); claim fencing (E-R3-2); handoffs (E-R3-14); the static boundary tests (R3-5), without "`main` only" (D-FW2). | D-FW20; E-R3-* entry conditions in the matrix |
| R4, pilot and lab | Code-writing pilot, MCP tools on self-hosted runners only, and the `factory-lab` Environment (R4-6). | RA-2 (MCP per role), RA-5 (pilot scope), RA-1 and RA-3, R4-6 |

## Owner steps

The list, with timing, is in [owner-steps.md](worknotes/owner-steps.md). Nothing is needed before the wave 1 PR merges.
