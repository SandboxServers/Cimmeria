# factory-replacement: owner answers of 2026-12-19

> **Type:** Explanation · **Audience:** The orchestrator, the R2 and R3 campaign architects, the owner · **Updated:** 2026-12-19
> **Companions:** [ledger](../README.md), [resume card](../RESUME.md), [fourth review ruling](astra-review-4.md#entry-conditions), [fifth review ruling](astra-review-5.md#entry-conditions), [gh-aw borrow ruling](gh-aw-borrow-ruling.md#entry-condition-amendments), [wave 7 packets](../packets-w7.md)

The owner answered twelve open decisions on 2026-12-19. This note records them, rules on the four that change a safety default (D-FR39, D-FR40, D-FR47, D-FR48), and briefs the nine decisions still open.

Nothing here adds a packet to wave 7 or changes a running packet. Every new item lands in the R2 or R3 campaign as an entry condition or a backlog packet. The one wave 7 effect is a brief addendum for FR-59, which has not started ([§ FR-59 brief addendum](#fr-59-brief-addendum)).

## Recorded answers

| ID | Owner answer | What it changes | Status |
|---|---|---|---|
| D-FR15 | Ops opens the campaign PR only after the wave 7 campaign review ships. The owner merges. | Supersedes the early path in D-FR44: there is no ship from the first tip with FR-53. | Decided (owner) |
| D-FR18 | A dedicated GitHub App. The owner creates and installs it; repository files hold placeholders only. | E-R3-3 names this App as the bot identity. `cimmeria-factory[bot]` stays a test placeholder. | Decided (owner) |
| D-FR19 | Opt-in label; the first live mode posts triage comments only; the owner is the sole approver. | Approval narrows from "admin or maintain" to the owner alone. That is a `policy.json` and approval-check change, so it waits for R3 ([§ D-FR19](#d-fr19-the-owner-as-sole-approver)). | Decided (owner) |
| D-FR24 | An attribution-only NOTICE. | Written rights-holder permission is no longer needed. `factory/upstream/NOTICE.md` drops "pending". D-FR24 no longer blocks shipping. | Decided (owner) |
| D-FR35 | Budgets are decided later. | R2 and R3 cannot start a paid model turn until the owner sets them. The coded request caps stay. | Deferred (owner); blocks R2 and R3 |
| D-FR37 | The pause is a repository variable; unreadable or malformed means paused. | Accepts the E-R3-1 extension in full. | Decided (owner); R3 gate |
| D-FR39 | R2 model calls run in a GitHub Actions workflow on a runner the owner registers, with an API key stored as a repository secret. | Replaces "subscription only, no API key in the model environment". E-R2-2's "no paid-API fallback" is void; E-R2-8 is added ([§ D-FR39](#d-fr39-an-api-key-on-an-owner-registered-runner)). | Decided (owner); R2 gate |
| D-FR40 | The model may read the issue or PR text, the approved docs and the repository source tree. | Wider than the default. E-R2-5 is amended and E-R2-9 added ([§ D-FR40](#d-fr40-the-model-reads-the-source-tree)). One part is unclear: D-FR40a. | Decided (owner) with D-FR40a open |
| D-FR41 | No upstream contributions; changes stay local. | None. | Decided (owner) |
| D-FR47 | Yes: one fixed public status-page URL may be fetched. | A new egress path. Allow-list design and E-R3-11 ([§ D-FR47](#d-fr47-one-status-page-fetch)). Which URL: D-FR47a. | Decided (owner) with D-FR47a open |
| D-FR48 | Yes: a Diagnose stage with a small turn budget. | A new read-only model call after a stop. E-R2-10 and E-R3-12, and it waits on D-FR35 ([§ D-FR48](#d-fr48-a-diagnose-stage)). | Decided (owner); waits on D-FR35 |
| D-FR49 | Neither refile nor branch upkeep. | None: this is the current behaviour. | Decided (owner) |

D-FR17 was already replaced by D-FR24. D-FR26 is partly answered by D-FR18 and D-FR37; its remainder is in the [owner brief](#d-fr26-handoffs-between-agents).

## Safety flags

No answer breaks a binding kickoff constraint. This campaign (R1) adds no secret, no live workflow and no network call, and activation stays with the owner. Two answers do overturn defaults that existed for safety, and together they are unsafe on today's code:

1. **The key and the files sit in the same process.** With D-FR39 the API key is in the model process's environment. With D-FR40 the model may read files. Today `run.mjs` starts the CLI in the checkout root with `--dangerously-skip-permissions`, and `agentEnv` copies the whole environment minus five GitHub names, so the key would pass to every tool, Bash included. A model that can run `env`, or read `/proc/self/environ` on Linux, can copy the key into its output, and the effects job would publish that output as a comment. R1 never runs live, so nothing is exposed today. **Rule:** no paid turn runs until E-R2-1, E-R2-2, E-R2-8 and E-R2-9 are all proven by offline tests.
2. **"A model that can write."** In R2 and R3 the triage model holds no write tool and no GitHub token; only the effects job writes, from a schema-checked result (E-R3-3). That split must hold for Diagnose too. The real exposure comes in R4: a code-writing implementer needs Bash for the build lane, and Bash children inherit the CLI's environment. **Rule (E-R4-5, new):** before the pilot, a test proves that a Bash call inside the implementer cannot read the API key. If the CLI cannot guarantee that, R4 uses a short-lived credential (Workload Identity Federation, exchanged in an earlier step) or a credential proxy, never a long-lived key in the environment.
3. **A plain repository secret is broader than needed.** Any workflow on any branch that a writer pushes can read a plain repository secret. **Architect ruling, inside the owner's answer:** store the key as an Environment secret (environment `factory-inference`, deployment branches limited to `main`). It is still a repository secret in the owner's sense; the owner may overrule this.
4. **D-FR35 is deferred, but an API key bills per token.** A hard cap must exist before the first paid turn. **Owner action:** a dedicated Anthropic Console workspace for the factory with a spend limit, and the key created in that workspace. This is a provider-side cap; it is not D-FR35's request budget, which stays open.

## D-FR39: an API key on an owner-registered runner

**Conflicts with:** E-R2-2 "no paid-API fallback", and the D-FR39 default "no API key in the model environment".

**Classification:** R2 gate (E-R2-2 amended, E-R2-8 new) plus owner actions. No new R1 packet. The R2 campaign's model-environment packet carries it.

- **E-R2-2 (amended).** The allowlisted model environment adds exactly one credential, `ANTHROPIC_API_KEY`, and only in the inference job. The admission and effects jobs never see it. `assertNoForbidden` (FR-64) stays; the GitHub names stay forbidden.
- **E-R2-8 (new): key confinement.**
  - The triage role (E-R2-1) has no Bash, no WebFetch, no WebSearch and no MCP tools.
  - Read, Grep and Glob are path-confined to the job's checkout. A deny rule covers `/proc`, the runner's home and every path outside the checkout. A test shows a read of `/proc/self/environ` is refused.
  - The runner is ephemeral or runs a clean job container, carries a label used only by factory inference, and is not in the colo CI pool (D-FR21).
  - The effects job scans the result for credential shapes (an Anthropic key prefix, GitHub token prefixes, PEM headers) before it writes. A hit is a visible stop with nothing published.
  - The job writes the key into no file, log or artifact; the run log masks it.
- **E-R2-7 (amended).** The Claude signatures are calibrated from real CLI output under API-key auth: an invalid or revoked key maps to `claude_auth_expired` (hold, release `human`); a rate limit or an exhausted credit balance maps to `subscription_exhausted` (hold, release `human`); an overloaded or unavailable service maps to `claude_unavailable`. The class names stay; renaming them would change `CODES`.
- **Optional, later:** Workload Identity Federation replaces the static key with a short-lived token. The OIDC token request must then happen in a step before the CLI starts, because `ACTIONS_ID_TOKEN_REQUEST_TOKEN` stays forbidden in the model environment.

## D-FR40: the model reads the source tree

**Conflicts with:** E-R2-5 "the model sees only approved context". The source tree was not approved context.

**Classification:** R2 gate (E-R2-5 amended, E-R2-9 new) plus a tool and path allow-list in the plugin role (E-R2-1). No new R1 packet. The R2 plugin packet carries it.

- **E-R2-9 (new): what "the source tree" means.**
  - A fresh checkout of the default branch at a pinned SHA. Never a PR head, never fork code, never a branch the issue names.
  - `persist-credentials: false`, so `.git/config` holds no token. `.git/` is denied to the read tools.
  - Untracked and ignored files are absent (fresh workspace) and denied. On a reused self-hosted runner, `.env`, `external/`, `target/` and `.claude/settings.local.json` could otherwise hold secrets.
  - Read-only tools only: Read, Grep, Glob. Nothing that writes or runs a command.
  - The source SHA goes into the acceptance receipt (E-R2-4 gains `sourceSha`), so a recovered result is tied to the code it read.
- **Prompt injection.** Committed source has passed review and the merge queue, so it is lower risk than issue text. Issue text is approved by the opt-in label and bound by `inputHash`. Comments and PR text are the open part: D-FR40a.
- **What the comment can leak.** A triage comment is visible to repository readers, the same audience as the source, so quoting source is not a leak. The leak that matters is a secret from the runner, which E-R2-8 and E-R2-9 close.

**D-FR40a (BlockedDecision, owner): which comments and which PR text.** "Issue or PR text" does not say whose comments, or whether PR text from a fork author counts. Recommended default: the title and body are in `inputHash` (D-FR28); comments reach the model only from the approver (the owner, per D-FR19); PR text only from PRs whose author has write access; never PR head code. Alternative: every comment, which lets anyone who can comment steer the model. Blocks: the start of R2 (E-R2-5).

## D-FR47: one status-page fetch

**Conflicts with:** the gh-aw borrow ruling's "holds use local signals only", and the no-network posture of the engine.

**Classification:** allow-list design, R3 gate (E-R3-11 new), and one R3 backlog packet (an offline parser and decision input, then the live fetch). Not R1: `policyVersion` and the goldens stay untouched in wave 7 (D-FR43).

- **E-R3-11 (new): the fetch.**
  - One URL, a constant in a Cimmeria module with a test that pins it. It is not in `policy.json`, not in a variable and never taken from event text.
  - GET only, no credentials, no cookies, no redirects to another origin, a 5 s timeout and a 64 KiB response cap.
  - It does not go through the GitHub client: adding the origin to `trustedOrigins` would attach the GitHub token (D-FR22). It uses its own token-less fetch.
  - It runs in the admission or effects job, never in the model process.
  - The parser maps the reply to a closed set: `operational`, `degraded`, `outage`, `unknown`. Anything unreadable is `unknown`.
- **What the result may do (architect narrowing; the owner asked for "set or clear").**
  - It may **set** or extend a hold, or delay an automatic retry, while the page says `degraded` or `outage`.
  - It may **clear** only a hold that it set itself, and only when no local signal holds.
  - It never releases a `human` hold, never permits a retry after a possible write (`written === true`) and never overrides the CLI envelope or an HTTP status. `unknown` changes nothing.
  - Its reading goes into the stop report and the status block, so a person sees it.

**D-FR47a (BlockedDecision, owner): which status page.** The answer allows one URL but does not name it. Recommended default: the Claude service's public status summary (machine-readable JSON), because the Claude holds are the ones a person must release and the page tells them when to try again. Alternative: GitHub's status page, which helps with GitHub outages that the HTTP status already reports. The packet verifies the exact endpoint before pinning it. Blocks: E-R3-11 only.

## D-FR48: a Diagnose stage

**Conflicts with:** D-FR45 "deterministic, no model call" and "a stop goes to a person with its stop report". It also adds paid turns while D-FR35 is deferred.

**Classification:** R2 gate (E-R2-10, the role and schema), R3 gate (E-R3-12, publication), and a backlog packet in the R2 campaign. Live use waits on D-FR35. Not R1.

- **E-R2-10 (new): the role.** A read-only `diagnose` role in the plugin with the same tool and path limits as triage (E-R2-8, E-R2-9). It reads the stop report, the reassessment facts (FR-56) and the failed run's log excerpt, which the admission job fetches; the model never holds a token. A strict schema: summary, suspected cause, a next step from the closed remedy set (FR-65), and a confidence value. A fixed turn cap, default 3.
- **E-R3-12 (new): the run and its output.**
  - At most one Diagnose per stop per facts digest (FR-56's digest).
  - It runs only after the D-FR45 decision is written. It never changes that decision, never sets `release`, never starts a retry or a rerun.
  - It is skipped for `claude_auth_expired` and `subscription_exhausted`: the model cannot be reached.
  - The effects job publishes its output only inside the status block (FR-66), after the credential scan (E-R2-8).
  - A Diagnose failure is recorded and changes nothing else.
- **Budget.** "A small turn budget" is the cap of 3 turns per Diagnose. The daily or monthly spend for Diagnose is part of D-FR35 and stays open.

## D-FR19: the owner as sole approver

`policy.json` has `approverRoles: ["admin", "maintain"]`. "Owner only" is a narrower rule than any role, because other admins may exist. **Architect design (R3 backlog packet, gate E-R3-13 new):** an approval needs the admin role **and** the approver's login in a repository variable (`FACTORY_APPROVERS`, read live with the other variables; missing or malformed means no approver, so nothing is approved). The login stays out of the repository, matching D-FR18's placeholders-only rule. This changes `policy.json` and the approval check, so `policyVersion` and both goldens change in R3, not in wave 7.

## FR-59 brief addendum

FR-59 has not started; its spec in [packets-w7.md](../packets-w7.md#fr-59-docs-lease-recheck-stop-report-reassessment-transient-classes) is unchanged. Its rule "D-FR15, D-FR24, D-FR35, D-FR37, D-FR39 to D-FR41 and D-FR47 to D-FR49 stay owner-pending" is now stale. The orchestrator adds this to FR-59's brief:

1. Cite the decisions as this note records them; do not decide any other owner item. Still open: D-FR16, D-FR21 to D-FR23, D-FR25 to D-FR29, D-FR35, D-FR40a and D-FR47a.
2. `pr-body.md` § Owner-only actions: D-FR15 is decided (ops opens the PR after the wave 7 campaign review; the owner merges); D-FR24 is decided (attribution-only) and no longer blocks the merge.
3. `docs/architecture/factory.md` § Gaps, the last bullet becomes: "no Diagnose stage and no status-page fetch yet (owner-approved, gated by E-R2-10, E-R3-11 and E-R3-12); no refiling or branch maintenance (owner-declined, D-FR49)".
4. Add `factory/upstream/NOTICE.md` (LF) to FR-59's files: replace the `Status:` line with "Status: attribution-only notice, owner decision D-FR24 (2026-12-19)". No test pins that line.

Packet text elsewhere (`packets-w7.md` § D-FR44 shipping early, RESUME step 5) is superseded by D-FR15; the ledger records it, and the packet files stay as written.

## Backlog for the R2 and R3 campaigns

| Item | Campaign | Gate | Depends on |
|---|---|---|---|
| Key confinement: allowlisted env with the key in the inference job only; path-confined read tools; `/proc` denied; credential scan in effects | R2 | E-R2-2, E-R2-8 | D-FR39 owner actions |
| Source-tree context: pinned default-branch checkout, no credentials, `.git` and ignored files denied, `sourceSha` in the receipt | R2 | E-R2-5, E-R2-9, E-R2-4 | D-FR40a |
| Diagnose role and schema, offline | R2 | E-R2-10 | none offline; live use waits on D-FR35 |
| Status-page parser and hold input, offline; then the live fetch | R3 | E-R3-11 | D-FR47a |
| Diagnose publication through the status block | R3 | E-R3-12 | D-FR35 |
| Owner-only approval (`FACTORY_APPROVERS` with the admin role) | R3 | E-R3-13 | D-FR19 (decided) |
| Bash cannot see the key, or a short-lived credential | R4 | E-R4-5 | D-FR39 |

## Owner actions before R2 and R3

- Register a dedicated runner for factory inference: ephemeral or a clean container, its own label, outside the colo CI pool.
- Create the environment `factory-inference` (deployment branches: `main` only) and store `ANTHROPIC_API_KEY` there.
- Create a dedicated Anthropic Console workspace for the factory with a spend limit, and create the key in that workspace.
- Create and install the GitHub App (D-FR18) with the minimum permissions E-R3-3 lists.
- Create the variables `FACTORY_PAUSED` (set to paused) and `FACTORY_MODE` (`off`) before the workflow exists.

## Owner brief: the decisions still open

Each entry has the question in one line, the options with a recommendation, and what waits on it. Two new questions from today's answers come first.

### D-FR40a: whose comments the model reads

- **Question:** which comments and which PR text may the model read?
- **Options:** (a) **recommended:** comments only from you, the approver; PR text only from PRs by people with write access; never PR code. (b) Every comment on the issue: anyone who can comment can steer the model.
- **Blocks:** the start of R2.

### D-FR47a: which status page

- **Question:** which single status page may the factory read?
- **Options:** (a) **recommended:** the Claude service's status page, since its outages are the ones that hold work for you. (b) GitHub's status page.
- **Blocks:** the status-page fetch in R3 only.

### D-FR16: the old safeguards PR

- **Question:** close PR #2351 as replaced by this campaign?
- **Options:** (a) **recommended:** close it when the campaign PR merges, with the note already drafted. (b) Close it now. (c) Leave it open.
- **Blocks:** nothing; housekeeping.

### D-FR21: which runners and which code are trusted

- **Question:** where may factory jobs run, and does queueing a PR count as trusting its code?
- **Options:** (a) **recommended:** putting a person's PR in the merge queue counts as trusting it on the home runners; the factory App can never merge or queue; the factory test job always runs on GitHub-hosted machines; your inference runner runs only factory inference from `main`, never PR code. (b) Let factory jobs share the home CI runners: cheaper, but PR code and the API key could meet.
- **Blocks:** R3, before any live write.

### D-FR22: where the GitHub token may go

- **Question:** which addresses may the factory send its GitHub token to?
- **Options:** (a) **recommended:** only `https://api.github.com`; no GitHub Enterprise; the status page is read separately with no credentials; the API key goes only to Anthropic through the CLI. (b) Also allow a GitHub Enterprise address.
- **Blocks:** nothing now (option a is already coded); R3 confirms it.

### D-FR23: how the factory tests gate a merge

- **Question:** how should the factory's tests block a bad merge?
- **Options:** (a) **recommended:** a `factory` job inside the existing `ci` workflow, which `ci gate` already requires; no new required check. When the campaign PR is opened, you check that the `main` ruleset still requires only `ci gate`. (b) A separate required check: a workflow that runs only on some paths cannot gate the merge queue safely. (c) No gate.
- **Blocks:** your merge of the campaign PR (the ruleset check).

### D-FR25: labels and what edits do

- **Question:** which labels may the factory set, and what happens when an issue is edited?
- **Options:** (a) **recommended:** triage may add `kind:bug`, `kind:systems`, `kind:chore` and `needs-spec`; the factory owns those and the other `kind:` labels; reopening wakes nothing; editing the body cancels the approval (and the title too, if D-FR28 covers it); removing and re-adding the opt-in label is a fresh approval. (b) A smaller set: triage adds `needs-spec` only.
- **Blocks:** R3 and R4.

### D-FR26: handoffs between agents

- **Question:** may one factory agent's comment wake the next agent automatically?
- **Options:** (a) **recommended:** no, until R3 writes a table of allowed handoffs and you approve it; the `FACTORY_PAUSED` environment variable may add a pause but never lift one (D-FR37). (b) Allow handoffs from the App now.
- **Blocks:** R3.

### D-FR27: which files a factory change may touch

- **Question:** which paths may a factory-written change edit, once the pilot exists?
- **Options:** (a) **recommended:** an allowlist per kind of change, checked on both sides of a rename; the factory's own control files (workflows, `factory/`, the policy) and owner-gated crates are refused; each path class needs its own evidence. (b) A denylist only, which lets new paths through by default.
- **Blocks:** R4, the code-writing pilot.

### D-FR28: when an approval goes stale

- **Question:** what makes your approval of an issue no longer count?
- **Options:** (a) **recommended:** the approval covers the issue body and title, the policy version and the approved scope; closing the issue, editing the body or title, a policy change, or losing the approver role makes it stale; you reapprove by removing and re-adding the opt-in label. (b) Body only, as coded today: a title edit would then reach the model unapproved.
- **Blocks:** the start of R2 (the model reads the title) and R3.

### D-FR29: how long a run may hold an issue

- **Question:** how long may one run keep its claim on an issue before another may take over?
- **Options:** (a) **recommended:** 60 minutes. (b) 30 minutes: a crashed run frees the issue sooner, but a slow model turn could lose its claim. (c) 120 minutes. The request caps per run stay as coded until you set budgets (D-FR35).
- **Blocks:** R3.
