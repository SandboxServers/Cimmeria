# factory-wiring: owner answers, 2026-12-20

> **Type:** Reference · **Audience:** The owner, the orchestrator, the FW-07 writer, the R2 to R4 architects · **Updated:** 2026-12-20
> **Companions:** [ledger](../README.md), [contradictions](contradictions.md), [owner steps](owner-steps.md), [activation matrix](../../factory-replacement/worknotes/activation-matrix.md)

The owner (maintainer) answered these after the campaign was designed. This file is a dated record: later changes go in the ledger, not here. Each answer names the ledger rows it settles. The re-ask text (RA-1 to RA-5) is in the [activation matrix § Re-asks](../../factory-replacement/worknotes/activation-matrix.md#re-asks).

## The answers

| # | Question | Answer (intent, as given) | Settles |
|---|---|---|---|
| A1 | Who may use the factory, and from which branches | Any branch may use the `factory-inference` and `factory-app` Environments. Anyone with write access to the repository may use the factory: "I'm ok with letting anyone with write access to the repo to be able to use this stuff". A review rule on `.github/workflows` is optional, not required. | D-FW2 (confirmed), D-FW20 (see below) |
| A2 | RA-1: may the model token go on the shared colo CI runner pool | Yes. There is no hosted-only rule. | RA-1 |
| A3 | RA-3: a dedicated class for self-hosted runners that hold the token | No. The self-hosted runners that hold the token use the normal label. | RA-3, matrix R4-9 |
| A4 | RA-4: the first paid-stage budgets | The architect picks the first-stage turn and rate budgets from the donor's defaults and shows them to the owner before they take effect. | RA-4, D-FW15 (the owner confirms the numbers at R2) |
| A5 | RA-2: MCP tools per role | The full MCP tool set is allowed on self-hosted runners, the lab tools included. Each live lab use still needs the user's go-ahead (standing rule). Hosted runners get no MCP. | RA-2 |
| A6 | RA-5: a module scope per pilot implementation | No module scope. The pilot may change anything except protected paths: a denylist only. The architect names the protected-paths list, and the owner confirms it at R4. | RA-5, D-FW21 |
| A7 | D-AP2 (another campaign) | Pin the AppImage runtime in a follow-up. Noted only; not part of this campaign. | - |

## What the architect did with them

- **A1, the branch limit.** D-FW2 already said "no branch limit"; A1 confirms it. Every "`main` only" text in the activation matrix (R2-3, R3-5, R15-1) is amended by FW-07. R4-6 (`factory-lab`, `main` or an approved SHA) is a different Environment that does not exist yet. A1 does not name it, so it stays an R4 item.
- **A1 and D-FW20.** In the ported code, opting in is approving: `policy.mjs:154` refuses an opt-in label that an approver did not apply (`UNAUTHORIZED_APPROVAL`). With `approverRoles` at `admin` and `maintain`, a writer's opt-in is refused, so a writer cannot use the factory. A1 therefore settles D-FW20: `approverRoles` becomes `admin`, `maintain` and `write`, and the owner-only approver of D-FR19 and matrix R2-7 is superseded. The `policy.json` change is a packet in the R2 campaign. It is a person's packet, because `policy.json` is protected from the pilot (D-FW21). The owner keeps the controls that do not depend on who approves: `FACTORY_MODE`, `FACTORY_PAUSED`, `FACTORY_MODEL`, the budgets (D-FW15), the protected paths (D-FW21) and R4-2's full review by a person before any pilot PR is queued.
- **A2 and A3, placement.** Inference may run on GitHub-hosted runners or on the shared colo pool under its normal label. The residual risk is accepted and stated in the docs: any job on a pool machine that holds the token can read it, and that pool also runs queued pull requests (matrix R3-4). R1 and R1.5 still use `ubuntu-latest`: the fake path needs no runner choice, and `workflow-guards.test.mjs` counts exactly 30 `cimmeria-` runs-on lines. Moving the real job to the pool is an R2 packet that also updates that count.
- **A4, the budgets.** The donor defaults and the proposal are below. They take effect only after the owner confirms them at R2. Until then no paid run starts, because the real job runs only when the owner sets `FACTORY_MODEL=claude`.
- **A5, MCP.** The rule sets a ceiling per runner class. It does not give every role every tool: a role file still lists only what the role needs. R2 triage keeps E-R2-8 (no MCP, kept by D-FR50), so D-FW17's isolation flags stand for triage. Hosted jobs pass no MCP configuration. A lab tool also needs the lab lease and the user's go-ahead for each live use.
- **A6, the protected paths.** The proposed list is below. The ported `paths.json` has an `allow` block per kind (`crates/**`, `db/resources/**`, `docs/**`), which is a positive scope. A6 replaces it with "everything except the protected paths" at R4. Seeds are protected under A6, but `allow` lists `db/resources/**` today (contradictions C9).

## D-FW15: donor defaults and the proposed first-stage budgets

Donor defaults found (donor checkout, read-only):

| Donor default | Value | Where |
|---|---|---|
| `run` command's `--max-turns` when none is passed | 60 | donor `factory/cli.mjs:935`; ported `factory/commands/run.mjs:366` |
| `--max-turns` on every agent run step in the donor workflow | 150 | donor `.github/workflows/factory.yml:177,440`; `tests/agent-turn-budget.test.mjs` |
| The triage agent's model, effort and turn limit | `haiku`, `low`, `maxTurns: 15` | donor `plugins/skid-factory/agents/triage.md:5-7` |
| Concurrency | a job-level group per subject and agent, `cancel-in-progress: false`; never at workflow level, and no global group | donor `factory.yml:130,236,647`; donor `.claude/rules/ci.md:15` |
| Job timeouts | hosted agent job 60 min; self-hosted Windows agent 180 min; apply 15 min | donor `factory.yml:124,230,507` |
| Hops and fix rounds | `MAX_HOPS` 5, `MAX_FIX_ROUNDS` 7 | donor and ported `factory/lib/config.mjs:4,10` |
| Runs per issue per day, runs per day | none: the donor has no rate cap | - |

Proposed first stage (R2), for the owner to confirm:

| Budget | Proposed | Source |
|---|---|---|
| Turns per triage run (`--max-turns`) | 15 | the donor triage agent's own `maxTurns`; tighter than 60 and 150 |
| Model and effort | Haiku, low | the donor triage agent; matches matrix R2-2 |
| Inference job timeout | 60 min | the donor hosted agent job |
| Concurrency | one run per issue: a job-level per-issue group on the `inference` and `effects` caller jobs, `cancel-in-progress: false`; admission is not grouped, so every event is routed. No workflow-level and no global group. FW-06 is re-specified to match. | the donor rule: one pending run per group, so a workflow-level or shared group drops wakes |
| Paid runs per issue per day | 1 | architect addition (the donor has none); matches R2-2's "1 invocation, 0 retries" |
| Paid runs per day, whole repository | 10 | architect addition (the donor has none). It replaces the global concurrency of 1 in the first D-FW15 text, because writers may opt in many issues (A1). |
| Request budgets | the coded 20 and 22, 30 and 32 | D-FR35 coded defaults |

The two rate caps need code (a counter that admission reads before the inference job starts). That is an R2 packet. FW-04 writes `--max-turns 15` and `timeout-minutes: 60` into the real job now, so that nothing larger is ever committed. The job stays unreachable until the owner sets `FACTORY_MODEL=claude`.

## D-FW21: proposed protected paths (the owner confirms at R4)

The pilot may change any path except these. The list is an R4 change to `factory/cimmeria/paths.json`.

1. **Workflows and CI:** `^\.github/`.
2. **The factory and its policy:** `^factory/` (this holds `policy.json`, `paths.json` and `reference-allowlist.json`).
3. **Seeds and schemas:** `^db/` (`db/resources/`, `db/sgw/`, `db/persistent/`, `db/scripts/`, `db/database.sql`).
4. **Signing keys and secrets:** `(^|/)\.env($|\.)` (but not `.env.example`); any `\.(pem|key|p12|pfx|snk)$`; `crates/patchset/src/signing.rs`; `crates/launcher-core/src/manifest.rs`; `^crates/launcher[^/]*/` (embedded update and manifest public keys; already `ownerGated`).
5. **Agent control and tooling:** the rest of today's `control` set (`.claude/`, `CLAUDE.md`, `AGENTS.md`, `package.json`, `package-lock.json`, `.nvmrc`, `.gitattributes`, `tools/docs-gen/`, `tools/agent-skills/`, `tools/ci-runners/`, `tools/build-lane/`, `external/`, `game/`, `release/` and `releases/`).
6. **Owner-gated crates:** today's `ownerGated` set (auth, mercury, wire, patch-wire, protocol-model, defs, identity, admin-api, the client crates, the launcher crates, the lab crates and supervisor). Under a denylist-only rule they become protected paths, unless the owner wants them reachable after review.

Items 3, 4 and 6 are the ones the owner should look at: item 3 removes `db/resources/**` from what the pilot may change, item 4 is a pattern list (key files are not in git; the patterns keep them out), and item 6 is a choice.
