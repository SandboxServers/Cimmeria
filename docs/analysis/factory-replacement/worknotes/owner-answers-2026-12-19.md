# factory-replacement: owner answers of 2026-12-19

> **Type:** Explanation · **Audience:** The orchestrator, the R2 and R3 campaign architects, the owner · **Updated:** 2026-12-19
> **Companions:** [ledger](../README.md), [resume card](../RESUME.md), [activation matrix](activation-matrix.md), [sixth review ruling](astra-review-6.md), [fourth review ruling](astra-review-4.md#entry-conditions), [fifth review ruling](astra-review-5.md#entry-conditions), [gh-aw borrow ruling](gh-aw-borrow-ruling.md#entry-condition-amendments), [wave 7 packets](../packets-w7.md)

The owner answered twelve open decisions on 2026-12-19. This note records them, rules on the four that change a safety default (D-FR39, D-FR40, D-FR47, D-FR48), and briefs the nine decisions still open.

The owner answered a second round the same day: all eleven briefed questions. [§ Round 2](#round-2-owner-answers-of-2026-12-19) records them, rules on the three that leave or stretch a recommended default (D-FR21, D-FR26, D-FR27) and on the D-FR47a contradiction, and replaces the round 1 FR-59 addendum with [one for round 2](#fr-59-brief-addendum-round-2).

The owner answered a third round the same day: the three re-asks and an MCP question. [§ Round 3](#round-3-owner-answers-of-2026-12-19) records them, sets the trust boundary for the merge queue (D-FR21a), allows inference at the lab under new conditions (D-FR21b, E-R4-8), drops the docs-only first pilot (D-FR27a, E-R4-9), records the declined MCP rule (D-FR50), leaves one re-ask (D-FR21c) and replaces the FR-59 addendum with [one for round 3](#fr-59-brief-addendum-round-3).

The owner answered the last re-ask, D-FR21c, the same day. [§ Round 3b](#round-3b-owner-answer-of-2026-12-19) records it: a self-hosted runner may hold the model key, the game install and the lab token together. It voids the short-lived credential rule of E-R4-8, keeps the bounds that need no further owner input, states the residual risk, and updates the round 3 FR-59 addendum in place. No re-ask remains.

**Superseded for entry conditions (review 6).** The [activation matrix](activation-matrix.md) is now the one list of what must hold before each stage. It stages every decision recorded here without reversing one, and where its text differs from the `E-R*` text below, the matrix wins ([§ F10](activation-matrix.md#f10-which-text-wins)). Three statements here overclaim and are corrected there: "the App never merges" is future policy until the R3 permission test exists (R3-3); the runner checks test the fork flag, the Dependabot actor and the `factory/` prefix, not write permission (R3-4); and D-FR37's fail-closed pause is built in wave 8 by FR-70, not at R3 (R1-4). Five new re-asks (RA-1 to RA-5) are drafted in [§ Re-asks](activation-matrix.md#re-asks); "no re-ask remains" below is true only of rounds 1 to 3b.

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

> **Superseded** by the [round 2 addendum](#fr-59-brief-addendum-round-2). Give FR-59's coder that one only; this text stays as the record.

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

> **Answered in round 2** (same day). The outcomes are in [§ Round 2](#round-2-owner-answers-of-2026-12-19); the entries below stay as the questions the owner saw.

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

## Round 2: owner answers of 2026-12-19

The owner answered all eleven questions in the brief above (real answers, the same day). Eight take the recommended option. D-FR16 takes the "now" option. D-FR26 and D-FR27 take the non-recommended option, D-FR21 is a free-text answer, and D-FR47a picks both pages where D-FR47 allowed one. As in round 1, nothing here adds a wave 7 packet or changes a running one; the one wave 7 effect is the [round 2 FR-59 addendum](#fr-59-brief-addendum-round-2).

### Round 2 recorded answers

| ID | Owner answer | What it changes | Status |
|---|---|---|---|
| D-FR40a | Comments only from the approver; PR text only from PRs whose author has write access; never PR code. | E-R2-5 amended ([§ R2 context](#round-2-what-the-model-reads)). | Decided (owner, recommended) |
| D-FR47a | Both: the Claude status page and GitHub's. | D-FR47 said one URL. Two pinned constants, one per page; E-R3-11 amended ([§ D-FR47a](#d-fr47a-two-status-pages)). | Decided (owner); amends D-FR47 |
| D-FR16 | Close PR #2351 now. | The orchestrator may not close PRs, so it is an owner action: the owner closes it with the [drafted note](issue-2351-note.md), which points at the campaign branch. | Decided (owner); owner action |
| D-FR21 | Hosted runners for everything not involving the lab; lab work on a self-hosted Windows runner with the game installed. | E-R3-4 amended, E-R4-6 new. Two parts need a re-ask: D-FR21a and D-FR21b ([§ D-FR21](#d-fr21-hosted-runners-and-a-lab-runner)). | Decided (owner) with D-FR21a and D-FR21b open |
| D-FR22 | `https://api.github.com` only. | None: FR-32 codes it. R3 confirms it. | Decided (owner, recommended) |
| D-FR23 | A `factory` job inside the existing `ci` workflow; the owner checks the `main` ruleset when the campaign PR opens. | None in code (FR-38). One owner action at the PR. | Decided (owner, recommended) |
| D-FR25 | Triage adds `kind:bug`, `kind:systems`, `kind:chore` and `needs-spec`. | E-R3-5 is now a decided gate. With D-FR28, a title edit makes the approval stale (it still wakes nothing). | Decided (owner, recommended) |
| D-FR26 | Allow handoffs from the App now. | Not buildable before R3. E-R3-14 new: the bounds a handoff needs ([§ D-FR26](#d-fr26-handoffs-from-the-app)). | Decided (owner, not the recommended option) |
| D-FR27 | A denylist only. | E-R4-7 new: a mandatory deny set and matching rules. One part needs a re-ask: D-FR27a ([§ D-FR27](#d-fr27-a-denylist-only)). | Decided (owner, not the recommended option) with D-FR27a open |
| D-FR28 | The approval covers the body, the title, the policy, the scope and the approver's role. | The title joins `inputHash`. E-R2-11 new ([§ R2 context](#round-2-what-the-model-reads)). | Decided (owner, recommended) |
| D-FR29 | A claim lasts 60 minutes. | None: `policy.json` `claim.ttlMinutes` is 60. The request caps stay with D-FR35. | Decided (owner, recommended) |

### Round 2 safety flags

1. **The lab runner is the one place PR code could reach a trusted machine.** The lab host holds the game client (which is never rehosted), the lab daemon and its token, and a person's lab sessions. E-R4-6 confines it.
2. **Handoffs without the owner's table approval.** Bot comments start workflows, a handoff can loop, and a model's prose could carry issue text past the approval. Safe only with E-R3-14; no handoff is delivered before R3.
3. **A denylist lets new paths through.** Several existing paths run on trusted machines or instruct future agent sessions. Acceptable for the R4 pilot only with E-R4-7, and with a person reviewing every factory PR.
4. **D-FR35 is still deferred.** Handoffs and the second status page add no paid turn by themselves, but every handoff target is a paid turn: no handoff starts one while D-FR35 is unset.

### D-FR47a: two status pages

**Conflicts with:** D-FR47 and E-R3-11 "one URL".

**Ruling (architect).** Two pinned constants, not one fetch that reads two pages. The owner's later answer amends the count; every E-R3-11 constraint applies to each page.

- **E-R3-11 (amended).**
  - A closed map of exactly two entries, `claude` and `github`, in one Cimmeria module. A test pins both URLs and the key set. Neither is in `policy.json`, a variable or event text.
  - Each page is fetched on its own: GET only, no credentials, no cookies, no redirect to another origin, a 5 s timeout and a 64 KiB cap per response. One page failing never affects the other's reading.
  - At most one fetch per page per job, and only when a hold or retry decision for that page's family is being made. A job with no such decision fetches nothing.
  - One closed-set parser serves both: `operational`, `degraded`, `outage`, `unknown`. Each page has its own small mapping table into that set; anything unreadable is `unknown`. The packet verifies both exact endpoints (machine-readable summaries) before pinning them.
  - Each page acts only on its own family. The `claude` reading may set, extend or clear a hold for `claude_unavailable`; the `github` reading only for `github_unavailable`. Neither touches `github_rate_limited` (released by time), `subscription_exhausted` or `claude_auth_expired` (released by a person). A GitHub outage never sets a Claude hold, and the reverse.
  - Everything else in E-R3-11 stands: token-less fetch outside the GitHub client (D-FR22), admission or effects job only, clear only its own hold, never a `human` hold, never a retry after a possible write, `unknown` changes nothing, both readings in the stop report and the status block.

### D-FR21: hosted runners and a lab runner

**Reading.** The question was about factory jobs, so the answer covers factory jobs. Human PRs and the merge queue keep the colo pool (D-FR10); the answer does not move the repository's own CI.

- **Admission, effects and the `factory` test job:** GitHub-hosted. Already true for the `factory` job (FR-38) and for `factory/*` heads (D-FR10).
- **Inference:** it does not involve the lab, so the answer puts it on a hosted runner. D-FR39 said "a runner the owner registers". A GitHub-hosted runner meets E-R2-8 by construction (a fresh VM per job, outside the colo pool), and the environment secret works there. **Architect default:** the inference job runs hosted; an owner-registered runner stays allowed only if it meets E-R2-8 with its own label. The round 1 action "register a runner for inference" becomes optional. The owner confirms this as D-FR21b.
- **The merge queue:** the answer is silent. A factory-written PR (R4 only) that a person queues runs in `merge_group` on the colo pool, because the queue routes by event, not by author (D-FR10, FR-04). That is the trust question the recommended option answered and the owner's answer skips: D-FR21a. R4 waits on it.

**E-R3-4 (amended).** The runner-trust table gains two rows: inference (hosted, or the owner's runner under E-R2-8; never the colo pool or the lab runner) and lab (no factory job in R2 or R3). A static test shows that no R3 workflow names the lab runner's label.

**E-R4-6 (new): the lab runner.** Before any factory job runs on it:

- **One workflow, from `main`.** Exactly one workflow file names the lab label. Its triggers are `workflow_dispatch` by a person with write access, or a dispatch from the default-branch effects job. Never `pull_request`, `pull_request_target`, `merge_group`, `issue_comment` or a push to another branch. The E-R3-3 and E-R3-4 static boundary tests cover it.
- **What code it runs.** By default a `main` SHA. An unmerged head only when it is in this repository (never a fork, never Dependabot), the owner approves that run through an environment `factory-lab` whose required reviewer is the owner, and the job checks out exactly the SHA the approved run names and refuses if the head moved. A factory-written head is unmerged code under the same rule, and only after the R4 go decision (E-R4-2).
- **What it holds.** No secret, no API key, no App key; `permissions: contents: read` and `persist-credentials: false`; the `factory-lab` environment holds no secret. No Claude CLI and no model call: inference stays in its own job (E-R2-8).
- **The machine.** Its own label, used by no other workflow; not in the colo pool, not in the `cimmeria-windows` pool, not the inference runner. Registered ephemeral, or the workspace is reset before and after each job. It runs as an unprivileged account that can read the game install but not write it, and cannot read the owner's profile, SSH config, `settings.local.json`, the lab daemon's token or any vault credential.
- **Nothing leaves but results.** Artifacts come only from a named results directory inside the checkout; the game install is never uploaded. GitHub does not filter the runner's outbound traffic, so the owner is advised to put the lab runner on its own network segment that reaches only GitHub and the lab server.
- **Lab etiquette.** The job takes the lab lease and stops visibly when the lab is busy; it never preempts a person. The owner's run approval is the "ask first".

### D-FR26: handoffs from the App

**What "now" can mean.** R1 runs nothing live, and the code refuses every bot event (D-FR5). Turning handoffs on needs a transition table and a wake rule in `policy.json`, which changes `policyVersion` and both goldens: R3, not wave 7 (D-FR43). The first live mode is triage only (D-FR19), so there is no next agent yet. The answer's real effect: R3 builds handoffs, and they carry traffic once a mode has a second agent.

**Hazards.**

- **Loops.** An App comment starts workflows (GitHub suppresses only events made with the workflow's own token). A to B to A, or a refusal that posts a notice that wakes the next run, loops until a budget stops it, and D-FR35 is unset.
- **Laundered injection.** Agent A's output is shaped by issue text. If B reads A's prose as instructions, the opt-in approval and `inputHash` no longer bound what B sees.
- **Spoofing.** A person can paste a `cimmeria-factory:` marker; a look-alike login can post one.
- **Spend.** Each handoff target is a paid turn under the D-FR39 key, with no budget set.
- **A lost stop point.** The recommended option let the owner approve the table first; this answer drops that review.

**E-R3-14 (new): handoff bounds.** All hold before the first handoff is delivered:

- **Transition table.** Explicit (from-role, to-role, trigger) rows in `policy.json`; anything else is refused with a visible stop. The R3 table is empty in triage mode. Diagnose is never a handoff target (E-R3-12 runs it from the stop path). R4 rows join under the owner's go decision (E-R4-2).
- **Identity.** The comment's author is the App's bot login, with author type `Bot` and the App id matching the configured App. A marker from anyone else wakes nothing and writes nothing.
- **Data, not prose.** The next agent gets the previous agent's schema-checked result fields only. Its approved context stays the approved issue (D-FR40a, `inputHash`); the handoff comment's prose never enters a prompt.
- **Depth.** A hop counter, checked against the run record, at most 3 per generation. The fourth hop is a `factory:halted` stop with release `human`.
- **Per-issue cap.** At most 6 handoffs per issue per generation, and at most 1 per (to-role, facts digest). The same (role, input digest) twice in one generation halts.
- **Kill switch.** The pause variable (E-R3-1) is read before each handoff dispatch; paused, missing or unreadable means no handoff, and so does `FACTORY_MODE=off`.
- **Budget.** No handoff starts a paid turn while D-FR35 is unset. This applies the owner's own D-FR35 deferral; it does not narrow D-FR26.
- **Refusals write nothing.** A refused handoff or bot event posts no comment (D-FR5 holds for every event outside the table), and the workflow's `if:` drops App comments without a handoff marker, so no job starts.
- **One claim.** A handoff stays inside the generation's claim and lease (D-FR42) and its approval checks (D-FR28); a stale approval stops the chain.
- **Tests.** A two-role loop fixture halts at depth 3; a marker from a person and from a look-alike login wakes nothing; a set pause stops a handoff; an unset D-FR35 stops it.

**Assessment.** Safe with E-R3-14, and nothing runs before R3, so no re-ask is needed for safety. Depth 3 and cap 6 are architect defaults; they are budget-shaped, so the owner may reset them with D-FR35. The owner gives up approving the table; the R4 go decision (E-R4-2) still covers the first code-writing transitions.

### D-FR27: a denylist only

**Risk.** A path nobody listed is allowed, and new directories appear often here (tools, crates, agent folders). Several existing paths run on trusted machines or are read as instructions by later agent sessions: `.claude/` hooks and settings, `CLAUDE.md` and `AGENTS.md`, `build.rs` scripts that run in CI, the build lane, setup and bootstrap scripts. What still stands behind the denylist: the App cannot merge or queue (E-R3-4), every factory PR needs a person's review, `factory/*` heads build on hosted runners (D-FR10), and the R4 pilot starts with one opted-in issue.

**E-R4-7 (new): the mandatory deny set.** The pilot does not start until `paths.json` denies at least:

- **Repository control:** `.github/**`, `.gitattributes`, `.gitignore`, `.gitmodules`, any git hooks directory.
- **The factory itself:** `factory/**` (with `policy.json`, `paths.json` and `factory/upstream/**`) and the plugin directory R2 adds.
- **Agent control:** `.claude/**`, `.agents/**`, `.codex/**`, `.opencode/**`, `.config/**`, `.templates/**`, `CLAUDE.md`, `AGENTS.md`, `.mcp.json*`, `tools/agent-skills/**`.
- **What runs on trusted machines:** `tools/build-lane/**`, `tools/ci-runners/**`, `setup.ps1`, `bootstrap/**`, `build.sh`, `db.bat`, `patch-client.ps1`, `.cargo/**`, `docker/**`, `rust-toolchain.toml`, the root `Cargo.toml` and `Cargo.lock`, every `build.rs`, `package.json`, `package-lock.json`, `.nvmrc`.
- **Secrets and private paths:** `.env*`, `*.pem`, `*.key`, `*.pfx`, `**/settings.local.json`, `external/**`, `game/**`, `config/**`.
- **Owner-gated work** (wire crypto, new opcodes and client UI need a maintainer decision): `crates/auth/**`, `crates/mercury/**`, `crates/wire/**`, `crates/patch-wire/**`, `crates/protocol-model/**`, `crates/defs/**`, `entities/**`, `crates/client-*/**`, `crates/launcher*/**`, `crates/patchset/**`; and `db/scripts/**` (no migrations), `docs/gap-analysis*`, `docs/project-status.md`.

**Matching rules (E-R4-1 and E-R4-7).** Both sides of a rename or copy are checked. Mode changes, symlinks and submodule entries are refused anywhere. Matching is case-insensitive and on normalized paths (backslashes, `..`, trailing dots or spaces, look-alike Unicode refused). A PR changes at most a fixed number of files. A change inside a `<!-- gen:NAME -->` block is refused by content, since no path rule sees it.

**Keeping a denylist honest (architect addition; the owner may drop it).** A policy test lists every top-level entry and every `crates/*` directory, and fails when one is neither denied nor named in `paths.json` as reviewed-open. A new directory then needs a person to classify it in a reviewed PR before the next pilot run. Runtime stays a denylist: an unlisted file under a reviewed-open directory is allowed.

**Needs a re-ask: D-FR27a.** E-R4-2 says the pilot starts with a docs-only chore. A denylist cannot hold a run to docs by path, so the denylist answer either drops that rule or needs one positive scope for the first pilot kind.

### Round 2: what the model reads

- **E-R2-5 (amended, D-FR40a).** The model reads the title and body (in `inputHash`); comments only from an approver; PR title and body only when the PR author has write access (admin, maintain or write, read live); never PR head code and never another person's review comment. "Approver" is the E-R3-13 predicate (the admin role and a login in `FACTORY_APPROVERS`): R2 brings that predicate forward, or reads no comments until it lands. The receipt (E-R2-4) records the id and digest of each comment and PR text the model read.
- **E-R2-11 (new, D-FR28).** `inputHash` covers the title and the body, with the same normalization; the approval also binds the policy version, the approved scope and the approver's role. FR-34.2 hashes the body only, so the hash, the approval evidence (D-FR30) and the goldens that carry `subject.approval` change in an early R2 offline packet. Until it lands, the model does not read the title.

### Round 2 backlog

| Item | Campaign | Gate | Depends on |
|---|---|---|---|
| The title in `inputHash`; approval binds policy, scope and role | R2 | E-R2-11 | none |
| Comment and PR-text filter on the approver predicate; ids and digests in the receipt | R2 | E-R2-5 | E-R2-11; the E-R3-13 predicate brought forward |
| Two-page status map, per-page mapping, per-family effect | R3 | E-R3-11 | none offline |
| Runner-trust rows for inference and the lab; no R3 workflow names the lab label | R3 | E-R3-4 | D-FR21b |
| Handoffs: table, identity, depth, caps, kill switch, budget gate, tests | R3 | E-R3-14 | D-FR35 for any paid handoff |
| Lab workflow and runner rules | R4 | E-R4-6 | D-FR21a; owner registers the runner |
| Mandatory deny set, matching rules, classification test | R4 | E-R4-1, E-R4-7 | D-FR27a |

### Round 2 owner actions

- Close PR #2351 now. Post the body of [issue-2351-note.md](issue-2351-note.md) without its last "Suggested disposition" line; it already points at `factory-replacement/fr-main`.
- When the campaign PR opens, check that the `main` ruleset still requires only `ci gate` (D-FR23).
- Before R4 lab work: register the lab runner under E-R4-6 and create the `factory-lab` environment with yourself as the required reviewer and no secrets. A separate network segment for it is advised.
- If D-FR21b confirms hosted inference, the round 1 action "register a dedicated runner for factory inference" is not needed.

### Round 3 brief: the questions to re-ask

> **Answered in round 3** (same day). The outcomes are in [§ Round 3](#round-3-owner-answers-of-2026-12-19); the entries below stay as the questions the owner saw.

#### D-FR21a: factory-written PRs in the merge queue

- **Question:** when you put a factory-written PR in the merge queue, its code runs on the colo runners, because the queue cannot route by author. Is that acceptable?
- **Options:** (a) **recommended:** yes; your review and your queueing are the trust act, and the App can never queue. (b) No; factory PRs never run on the colo, so they merge outside the queue or the queue moves to hosted runners whenever one is in it, which the routing cannot do today.
- **Blocks:** R4.

#### D-FR21b: where inference runs

- **Question:** your "hosted for everything not involving the lab" puts the model calls on GitHub-hosted runners, where round 1 said a runner you register. Which?
- **Options:** (a) **recommended:** GitHub-hosted; a fresh machine per job, and you register nothing. (b) Your own registered runner, ephemeral or a clean container, outside the colo pool (E-R2-8).
- **Blocks:** the R2 inference workflow packet; no offline packet.

#### D-FR27a: the first pilot run under a denylist

- **Question:** the plan starts the pilot with a docs-only chore. Under a denylist, keep that as one positive scope for the first pilot kind?
- **Options:** (a) **recommended:** yes; the first pilot runs may change only `docs/**` (minus the deny set); after that, the denylist alone. (b) No; the denylist from the first run.
- **Blocks:** R4.

### FR-59 brief addendum (round 2)

> **Superseded** by the [round 3 addendum](#fr-59-brief-addendum-round-3). Give FR-59's coder that one only; this text stays as the record.

This replaces the [round 1 addendum](#fr-59-brief-addendum). FR-59 has not started; its spec in [packets-w7.md](../packets-w7.md#fr-59-docs-lease-recheck-stop-report-reassessment-transient-classes) stays as written. The orchestrator adds this to FR-59's brief:

1. **Owner items.** The packet rule "D-FR15, D-FR24, D-FR35, D-FR37, D-FR39 to D-FR41 and D-FR47 to D-FR49 stay owner-pending" is stale. Cite the decisions as this note records them and decide nothing. Decided: D-FR15, D-FR16, D-FR18, D-FR19, D-FR21 to D-FR29, D-FR37, D-FR39, D-FR40, D-FR40a, D-FR41, D-FR47 (amended by D-FR47a), D-FR48, D-FR49. Still open: D-FR35 (deferred), D-FR21a, D-FR21b, D-FR27a.
2. **`pr-body.md` § Owner-only actions.**
   - D-FR15 is decided: `ops` opens the PR after the wave 7 campaign review; the owner merges.
   - D-FR24 is decided (an attribution-only notice) and no longer blocks the merge.
   - D-FR16: the owner closes #2351 with the drafted note pointing at `factory-replacement/fr-main`. Write "the owner closes", not "closed".
   - D-FR23: before merging, the owner checks that the `main` ruleset still requires only `ci gate`.
3. **`docs/architecture/factory.md` § Gaps.** Replace the planned last bullet ("no Diagnose stage, no refiling or branch maintenance, and no status-page fetch") with these four:
   - "no Diagnose stage and no status-page fetch yet: both are owner-approved (D-FR48; D-FR47 and D-FR47a for the Claude and GitHub status pages) and gated by E-R2-10, E-R3-11 and E-R3-12; no refiling or branch maintenance (owner-declined, D-FR49)";
   - "factory jobs run on GitHub-hosted runners; lab work will run only on a dedicated self-hosted Windows runner with the game installed, which runs `main` code or an owner-approved head from this repository and holds no secret (D-FR21, E-R4-6); no workflow uses it yet";
   - "handoffs between agents are owner-approved (D-FR26) but not built: R3 adds the transition table, the App identity check, depth and per-issue caps, the pause check and the budget gate (E-R3-14); until then every bot event wakes nothing (D-FR5)";
   - "the path policy for factory changes is a denylist (owner decision D-FR27), so a path nobody listed is allowed; the pilot needs the mandatory deny set and the rename checks first (E-R4-1, E-R4-7), and a person reviews every factory PR".
   Do not call D-FR21a, D-FR21b or D-FR27a decided.
4. **§ Activation.** Add E-R2-11, E-R3-14, E-R4-6 and E-R4-7 by id, linked to [§ Round 2](#round-2-owner-answers-of-2026-12-19) of this note, and note that round 2 amends E-R2-5, E-R3-4 and E-R3-11.
5. **`factory/upstream/NOTICE.md` (LF) joins the files.** Replace its `Status:` line with "Status: attribution-only notice, owner decision D-FR24 (2026-12-19)". No test pins that line. The packet's check "`git diff --stat` touches only the five files" becomes six.

Packet text elsewhere (`packets-w7.md` § D-FR44 shipping early) stays superseded by D-FR15.

## Round 3: owner answers of 2026-12-19

The owner answered the three re-asks and one MCP question (real answers, the same day). D-FR21a takes the recommended option and widens it into a trust statement. D-FR21b is wider than either briefed option, D-FR27a takes the non-recommended option, and the owner declined an MCP entry condition (recorded as D-FR50). As in rounds 1 and 2, nothing here adds a wave 7 packet or changes a running one; the one wave 7 effect is the [round 3 FR-59 addendum](#fr-59-brief-addendum-round-3), which replaces the round 2 one.

### Round 3 recorded answers

| ID | Owner answer (quoted) | What it changes | Status |
|---|---|---|---|
| D-FR21a | "Just use the same queue. We trust code committed directly to the repo by authorized users or the factory. It's Forks and non member PRs where we care most." | The trust boundary is where code comes from, not who wrote it. E-R3-4 amended; the App's bar on queueing and merging stays ([§ D-FR21a](#d-fr21a-one-queue-and-the-trust-boundary)). | Decided (owner; the recommended option, widened) |
| D-FR21b | "Inference can run wherever it needs. We will need inference for lab runs and code writing so it needs to be doable everywhere." | Inference may run on GitHub-hosted runners, the owner-registered runner and the lab runner. E-R2-8, E-R4-5 and E-R4-6 amended; E-R4-8 new ([§ D-FR21b](#d-fr21b-inference-wherever-it-is-needed)). One part needs a re-ask: D-FR21c. | Decided (owner; wider than both options) with D-FR21c open |
| D-FR27a | "Denylist from the first run" | No docs-only first pilot. E-R4-2 amended; E-R4-9 new, the first-run gate ([§ D-FR27a](#d-fr27a-the-denylist-from-the-first-run)). | Decided (owner; not the recommended option) |
| D-FR50 | "No MCP rule" | No MCP entry condition is added. E-R2-8's "no MCP tools in the triage role" stays ([§ D-FR50](#d-fr50-no-mcp-rule)). | Declined (owner) |

### Round 3 safety flags

1. **D-FR21b overturns an architect safety rule.** E-R4-6 said the lab runner holds no API key and runs no model, because the lab host carries the game install (never rehosted), the lab daemon and a person's lab sessions. The owner answered directly, so the rule goes and E-R4-8 replaces it. Lab inference is the highest-exposure job in the plan: a model credential, a model that drives the client, and the game install on one machine. It is safe only with a short-lived credential; whether the owner accepts that condition is D-FR21c.
2. **Queued code runs on the colo whoever wrote it.** With D-FR21a, a factory PR runs in `merge_group` on the colo pool once a person queues it. The E-R4-7 deny set keeps it from changing CI, runner or build configuration, but ordinary code and tests in an open path still execute there. A person's review before queueing is the control.
3. **Forks are kept off the colo only until someone queues them.** Today's routing sends fork, Dependabot and `factory/*` pull-request events to hosted runners, but a merge group carries no fork flag, so a fork PR that a person queues runs on the colo too. This predates the factory and is the same trust act as D-FR21a. It is noted for the owner; it is not a factory decision.
4. **No positive first scope.** With D-FR27a, the first pilot run may touch any path the deny set leaves open. E-R4-9 compensates with the classification test, small first-run caps and a full review before queueing.
5. **D-FR35 is still deferred.** Every new inference location is a paid turn; none starts while D-FR35 is unset.

### D-FR21a: one queue and the trust boundary

**Reading.** Option (a), widened: the owner trusts code by where it comes from. Factory PRs use the same merge queue as everyone else, on the colo pool.

**E-R3-4 (amended): the trust boundary.**

- **Trusted:** branches in this repository pushed by a user with write, maintain or admin permission, or by the configured factory App. Their code may run on the colo pool, in pull-request CI and in the merge queue alike.
- **Untrusted:** fork PRs, PRs from users without write permission, and Dependabot. Their pull-request events never select a self-hosted label (the colo pool, `cimmeria-windows` or the lab runner). Today's routing already does this; the E-R3-4 test pins it. They reach the colo only when a person queues them (flag 3).
- **`factory/*` heads:** trusted, but D-FR10's hosted routing for their pull-request and push events stays as coded. It costs nothing, keeps factory PR CI off the colo until a person queues the PR, and changing it would change FR-04's routing tests. The owner may lift it later as a routing change; it is not a re-ask.
- **The factory's own jobs** (admission, effects, the `factory` test job) stay hosted, as round 2 decided. Admission and effects hold the App token, which must not sit on a machine that runs member PR code.

**What stays barred for the App.** A person must still queue, so:

- The App never merges, enqueues, enables auto-merge, approves a PR, pushes to `main`, or edits rulesets, branch protection, variables or secrets. The factory's write guard (D-FR8) refuses each of these by class, with a test per operation.
- The App gets no `workflows` permission, so GitHub itself refuses any push from it that changes `.github/workflows/`. It is on no ruleset bypass list.
- The App token exists only in the effects job, which runs pinned `main` code; no model process and no PR-head code ever holds it (E-R3-3).
- **Residual:** R4 gives the App `contents: write` to push `factory/*` branches, and GitHub lets any writer enqueue. The bar on queueing therefore rests on the reviewed effects code and the write guard, not on a GitHub permission.

**Residual risk.** A factory PR that edits CI, runner or build configuration is refused before it is pushed, by the E-R4-7 deny set (`.github/**`, `tools/ci-runners/**`, `tools/build-lane/**`, every `build.rs`, the root Cargo files, `.cargo/**`, `docker/**`). The deny set cannot stop ordinary code and tests in an open path from running on the colo in `merge_group` after a person queues them, and a prompt-injected issue could shape that code. The owner's review before queueing is the control; E-R4-9 keeps the first pilot PRs small enough to read in full.

### D-FR21b: inference wherever it is needed

**Reading.** "Everywhere" covers three places: GitHub-hosted runners, the owner-registered inference runner and the lab runner. The architect does not read it as the colo CI pool: that pool runs every member PR, and with D-FR21a factory PRs, on reused machines, where a credential would meet code the factory did not review. D-FR21c asks the owner to confirm.

**E-R2-8 (amended).** The runner clause becomes: inference runs on a GitHub-hosted runner, on the owner-registered inference runner (its own label, ephemeral or a clean container), or, from R4, on the lab runner under E-R4-6 and E-R4-8; never on the colo CI pool or the `cimmeria-windows` pool. The other clauses stand: the triage and Diagnose roles have no Bash, WebFetch, WebSearch or MCP tools; reads are path-confined with `/proc` denied; the effects job scans for credentials before any write; nothing writes the key to a file, log or artifact. The long-lived key stays in the `factory-inference` environment (deployment branch `main`), and no job on the lab runner selects that environment.

**E-R4-5 (amended).** Code writing on a hosted or owner-registered runner is unchanged: a test proves a Bash call cannot read the credential, or R4 uses a short-lived credential or a proxy. On the lab runner the short-lived credential is required outright (E-R4-8); there is no "test, then the plain key" path there.

**E-R4-6 (amended).**

- **What code it runs:** `main`, or a head from this repository pushed by a writer or the App (D-FR21a); never a fork, a non-writer or Dependabot. The job checks out exactly the approved SHA and refuses if the head moved. The `factory-lab` environment with the owner as required reviewer stays: it is the "ask first" for the lab, and now also the gate in front of a lab credential (architect narrowing; the owner may drop it).
- **What it holds:** no long-lived secret, no App key and no GitHub write token; `factory-lab` holds no secret. A short-lived inference credential only under E-R4-8. The round 2 line "no Claude CLI and no model call" is replaced by E-R4-8.
- Everything else stands: its own label, an unprivileged account that cannot write the game install, artifacts only from the results directory, and the lab lease.

**E-R4-8 (new): inference at the lab.** Amended by [round 3b](#round-3b-owner-answer-of-2026-12-19): the short-lived credential, the no-shell rule, the tool-cannot-read test and the required network segment below are void. The preferred shape needs no credential at the lab: the model plans and grades on a hosted runner, and the lab job runs a fixed step list (the lab-driver pattern). When a run needs a live model loop at the lab, all of these hold first:

- **A short-lived credential only.** An earlier step obtains a credential scoped to inference that expires within the job's timeout and at most 60 minutes (the claim TTL): a provider-side exchange of the job's OIDC token, or a per-job token from an off-host credential proxy that holds the key. The long-lived key never reaches the lab host: not in the environment, a file, `factory-lab` or the runner's configuration. Without such a mechanism there is no lab inference: a visible stop, never a fallback to the key.
- **Separate steps.** (1) The credential step; `ACTIONS_ID_TOKEN_REQUEST_TOKEN` stays forbidden in the model environment (FR-64). (2) The model step: the CLI with the allowlisted environment (E-R2-2) plus the short-lived credential, and no GitHub token. (3) Lab actions run in the lab daemon under its own account, which holds the lab token; the model reaches the lab only through the lab tool interface and never holds the daemon token. (4) The results step: the credential scan (E-R2-8) over everything before any upload; artifacts only from the results directory.
- **No shell beside the credential.** The lab role has no Bash or other shell, no file write outside the results directory and no WebFetch or WebSearch. Its read tools are confined to the checkout and the results directory, so the game install is not a model input. Every child process and tool server the model can start or call runs without the credential in its environment, under an account that cannot read the model process. A test shows a tool call cannot read the credential (E-R4-5 at the lab). This is a credential rule; it chooses no MCP servers or tools (D-FR50).
- **Egress.** The lab runner's outbound traffic reaches only GitHub, the inference endpoint or the proxy, and the lab server. Round 2 advised a separate network segment; with a credential on the machine it is required before lab inference.
- **Stops.** The pause variable (E-R3-1) is read before the model step; no paid turn while D-FR35 is unset; spend falls under the factory Console workspace limit (round 1).

**D-FR21c (BlockedDecision, owner; a recommended re-ask): the credential at the lab.** D-FR21b overturns E-R4-6's no-key rule. The owner answered that directly, so the decision itself is not re-asked. What is new is its condition: E-R4-8 keeps the long-lived key off the lab host, and building a short-lived credential needs an owner action (a provider with a token exchange, or a host for a proxy that holds the key).

- **Question:** at the lab, may the model use only a short-lived credential, and does "everywhere" leave out the colo CI pool?
- **Options:** (a) **recommended:** a short-lived credential or a proxy only, and lab inference waits until one exists; no inference on the colo CI pool. (b) The repository key in a lab environment secret after a test that no tool can read it: simpler, but on Windows any process of the same account can read another's environment, and the lab model drives a client that runs Lua on request.
- **Blocks:** lab inference in R4 only. Hosted and owner-runner inference in R2 is not affected.

> **Answered in round 3b** (same day): "I'm fine with self hosted runners having all the things here". The outcome, the void parts of E-R4-5, E-R4-6 and E-R4-8 and the residual risk are in [§ Round 3b](#round-3b-owner-answer-of-2026-12-19). The text above stays as the question the owner saw.

### D-FR27a: the denylist from the first run

**Conflicts with:** E-R4-2 "a docs-only chore first" (fourth review), and the recommended option.

**E-R4-2 (amended).** "A docs-only chore first" is dropped (owner choice). The seeded defect (fifth review) stays as a calibration: the first pilot issue, which the owner picks, carries a seeded defect the pilot's review must find, in whatever path class the issue touches. The pilot profile, pilot finalize, the Rust and build-lane mapping, the transition table and the owner's go decision stand.

**E-R4-9 (new): the first-run gate.** With no positive first scope, all of these hold before the first pilot run:

- **The path rules are green:** E-R4-1 and E-R4-7, meaning the mandatory deny set, both sides of a rename, normalized matching, the per-PR file cap and the content rule for generated blocks.
- **The classification test is mandatory.** Round 2 offered it as an architect addition the owner could drop. It is now the control that replaces the docs-only scope; dropping it would need a re-ask.
- **First-run caps.** Until the owner's go decision after reviewing them, at least the first 3 pilot PRs change at most 10 files and 300 lines. Over the cap is a visible stop with nothing pushed. After the go decision the E-R4-7 cap applies. The numbers are architect defaults; the owner may change them.
- **A review record.** Each pilot PR body lists every changed path with the reviewed-open entry that let it through, plus the `paths.json` digest and the `policyVersion`.
- **The order of trust.** The PR's CI runs hosted (D-FR10); the owner reviews the full diff; only then does a person queue it (D-FR21a). The factory never requests auto-merge.

**Re-ask: none.** The owner chose option (b) with option (a) in front of them; E-R4-9 works inside that answer.

### D-FR50: no MCP rule

The owner declined an MCP entry condition, so none is added. E-R2-8's "no MCP tools in the triage role" stays: it is part of the triage tool allowlist that came with D-FR39 and D-FR40, and E-R2-10 gives Diagnose the same limits. E-R4-8's credential rule covers every tool process, MCP servers included, but chooses no servers or tools.

**Not covered:** which MCP servers and tools the implementer and lab roles may use, and what those servers can reach (a shell, the file system, the network, Lua in the game client), is bounded by nothing beyond the credential rules of E-R4-5 and E-R4-8.

### Round 3 backlog

The round 2 backlog rows that waited on D-FR21a, D-FR21b or D-FR27a are unblocked; the lab workflow row (E-R4-6) now also waits on D-FR21c for lab inference only. Round 3b decides D-FR21c and [replaces the lab inference row](#round-3b-backlog).

| Item | Campaign | Gate | Depends on |
|---|---|---|---|
| The inference runner set (hosted, owner runner; the lab from R4) in the static boundary test | R2 | E-R2-8 | none offline |
| The App bar: a write-guard refusal and test per operation (merge, enqueue, auto-merge, approve, `main` push, rulesets, variables, secrets); no `workflows` permission | R3 | E-R3-3, E-R3-4 | none offline |
| The runner-trust table by source: writer and App branches trusted; fork, non-writer and Dependabot pull-request events never self-hosted | R3 | E-R3-4 | none offline |
| Lab inference: credential step, step split, a no-shell lab role, the tool-cannot-read test, egress limits | R4 | E-R4-6, E-R4-8 | D-FR21c; the owner registers the lab runner |
| The first-run gate: classification test, first-run caps, review record | R4 | E-R4-9 | E-R4-7 |

### Round 3 owner actions

- Before lab inference: answer D-FR21c, then provide the mechanism it picks (a provider token exchange or a proxy host) and put the lab runner on its own network segment. Superseded by [round 3b](#round-3b-owner-actions): no mechanism is needed and the segment is advised.
- When creating the App (D-FR18): no `workflows` permission and no ruleset bypass.
- Optional, outside the factory: decide whether a merge group that contains a fork PR should run on hosted runners (flag 3). The routing cannot do this today.

### FR-59 brief addendum (round 3)

This replaces the [round 2 addendum](#fr-59-brief-addendum-round-2) and the round 1 one. It was updated in place for [round 3b](#round-3b-owner-answer-of-2026-12-19) (D-FR21c decided) before FR-59 started; give FR-59's coder this text as it stands. FR-59 has not started; its spec in [packets-w7.md](../packets-w7.md#fr-59-docs-lease-recheck-stop-report-reassessment-transient-classes) stays as written. The orchestrator adds this to FR-59's brief:

1. **Owner items.** The packet rule "D-FR15, D-FR24, D-FR35, D-FR37, D-FR39 to D-FR41 and D-FR47 to D-FR49 stay owner-pending" is stale. Cite the decisions as this note records them and decide nothing. Decided: D-FR15, D-FR16, D-FR18, D-FR19, D-FR21 (with D-FR21a, D-FR21b and D-FR21c), D-FR22 to D-FR29 (D-FR27 with D-FR27a), D-FR37, D-FR39, D-FR40, D-FR40a, D-FR41, D-FR47 (amended by D-FR47a), D-FR48, D-FR49. Declined: D-FR50 (no MCP rule). Still open: D-FR35 (deferred) only.
2. **`pr-body.md` § Owner-only actions.**
   - D-FR15 is decided: `ops` opens the PR after the wave 7 campaign review; the owner merges.
   - D-FR24 is decided (an attribution-only notice) and no longer blocks the merge.
   - D-FR16: the owner closes #2351 with the drafted note pointing at `factory-replacement/fr-main`. Write "the owner closes", not "closed".
   - D-FR23: before merging, the owner checks that the `main` ruleset still requires only `ci gate`.
3. **`docs/architecture/factory.md` § Gaps.** Replace the planned last bullet ("no Diagnose stage, no refiling or branch maintenance, and no status-page fetch") with these five:
   - "no Diagnose stage and no status-page fetch yet: both are owner-approved (D-FR48; D-FR47 and D-FR47a for the Claude and GitHub status pages) and gated by E-R2-10, E-R3-11 and E-R3-12; no refiling or branch maintenance (owner-declined, D-FR49)";
   - "the factory's admission, effects and test jobs run on GitHub-hosted runners; model calls may also run on self-hosted runners (D-FR21, D-FR21b, D-FR21c, E-R2-8); lab work will run only on a dedicated self-hosted Windows runner with the game installed, which runs `main` code or an owner-approved head from this repository and may hold the model key, the game install and the lab token together (owner decision D-FR21c; E-R4-6, E-R4-8), so any process on that runner can read the key and the remaining bounds rest on reviewed code; no workflow uses it yet";
   - "a factory PR that a person queues runs in the merge queue like any member's PR (D-FR21a); pull-request CI for fork, Dependabot and `factory/*` heads runs on GitHub-hosted runners; the factory App can never queue, merge or approve";
   - "handoffs between agents are owner-approved (D-FR26) but not built: R3 adds the transition table, the App identity check, depth and per-issue caps, the pause check and the budget gate (E-R3-14); until then every bot event wakes nothing (D-FR5)";
   - "the path policy for factory changes is a denylist from the first pilot run (owner decisions D-FR27 and D-FR27a), so a path nobody listed is allowed; the pilot needs the mandatory deny set, the rename checks, the classification test and first-run caps first (E-R4-1, E-R4-7, E-R4-9), and a person reviews every factory PR before queueing it".
   Call D-FR21c decided, and do not say any workflow runs a model, holds a model key or uses the lab runner today.
4. **§ Activation.** Add E-R2-11, E-R3-14, E-R4-6 and E-R4-7 by id, linked to [§ Round 2](#round-2-owner-answers-of-2026-12-19) of this note, and E-R4-8 and E-R4-9, linked to [§ Round 3](#round-3-owner-answers-of-2026-12-19). Note that round 2 amends E-R2-5, E-R3-4 and E-R3-11; round 3 amends E-R2-8, E-R3-4, E-R4-2, E-R4-5 and E-R4-6; and round 3b, linked to [§ Round 3b](#round-3b-owner-answer-of-2026-12-19), amends E-R2-8, E-R4-5, E-R4-6 and E-R4-8 (D-FR21c: a self-hosted runner may hold the model key with the game install and the lab token). Activation stays owner-only.
5. **`factory/upstream/NOTICE.md` (LF) joins the files.** Replace its `Status:` line with "Status: attribution-only notice, owner decision D-FR24 (2026-12-19)". No test pins that line. The packet's check "`git diff --stat` touches only the five files" becomes six.

Packet text elsewhere (`packets-w7.md` § D-FR44 shipping early) stays superseded by D-FR15.

## Round 3b: owner answer of 2026-12-19

The owner answered the D-FR21c re-ask the same day (a real answer). It takes neither briefed option: it goes past option (b), with no test first that a tool cannot read the key. No re-ask follows: the owner had both options and the reason against (b) in front of them. As in the earlier rounds, nothing here adds a wave 7 packet or changes a running one; the [round 3 FR-59 addendum](#fr-59-brief-addendum-round-3) is updated in place to match.

### Round 3b recorded answer

| ID | Owner answer (quoted) | What it changes | Status |
|---|---|---|---|
| D-FR21c | "I'm fine with self hosted runners having all the things here" | A self-hosted runner may hold the long-lived model key, the game install and the lab token together. Overrides E-R4-8's rule that the long-lived key never reaches the lab host, and the lab-credential parts of E-R4-5 and E-R4-6 ([§ What round 3b overrides](#what-round-3b-overrides)). | Decided (owner; wider than option b) |

### What round 3b overrides

- **E-R4-8 (amended).** Lab inference may use the long-lived key on the lab runner. Void: the short-lived credential, the off-host proxy, the credential step, "the long-lived key never reaches the lab host", the no-shell-beside-the-credential role rule, the tool-cannot-read test, the separation of the lab daemon's token from the model, and the required network segment (advised again, as in round 2). The preferred shape (the model plans and grades on a hosted runner; the lab job runs a fixed step list) stays a design preference, not a gate.
- **E-R4-6 (amended).** Void: "no long-lived secret" and the clauses that keep the model key and the lab daemon's token away from the job. A lab job may select an environment that holds the key, or the key may sit in the runner's configuration. The clauses that are not about the model key or the lab token stand, because no answer touched them: its own label; `main` or a same-repository head from a writer or the App, at exactly the approved SHA; the `factory-lab` environment with the owner as required reviewer, as the lab's "ask first"; an account that cannot write the game install or read the owner's own profile, SSH config, `settings.local.json` or vault credentials; artifacts only from the results directory; the lab lease.
- **E-R4-5 (amended).** On self-hosted runners (the lab runner and the owner-registered runner) a code-writing implementer may run with the plain key, with no Bash-cannot-read test first. On GitHub-hosted runners E-R4-5 stands: the answer is about self-hosted runners.
- **E-R2-8 (amended).** The runner clause: inference may run on GitHub-hosted runners or on any self-hosted runner, and "no job on the lab runner selects `factory-inference`" is void. The question asked whether "everywhere" leaves out the colo CI pool, and the answer names self-hosted runners without exception, so the colo exclusion (an architect reading of D-FR21b, never an owner rule) is no longer a gate. **Architect default (no owner input needed):** R2 to R4 packets place inference on GitHub-hosted runners, the owner-registered runner or the lab runner; a packet that puts it on the colo pool says so and cites this answer. The rest of E-R2-8 stands for the triage and Diagnose roles: no Bash, WebFetch, WebSearch or MCP tools; path-confined reads with `/proc` denied; the job writes the key to no file, log or artifact.

### Round 3b: what still holds

These need no further owner input, and round 3b touches none of them:

- **The pause** (E-R3-1, D-FR37): `FACTORY_PAUSED` is read before every model step and every write; missing, unreadable or malformed means paused.
- **Budgets** (D-FR35): no paid turn in R2, R3 or R4 while the owner's budgets are unset; spend also falls under the factory Console workspace limit (round 1).
- **The deny set** (E-R4-7) with its matching rules, and **the first-run gate** (E-R4-9): the classification test, the first-run caps, the review record and a person's full review before queueing.
- **The credential scan** (E-R2-8): every result, comment and artifact is scanned for credential shapes before any write or upload, the lab results included; a hit is a visible stop with nothing published.
- **Untrusted code stays off self-hosted runners** (E-R3-4, D-FR21a): fork, non-writer and Dependabot pull-request events never select a self-hosted label.
- **The App token** stays in the hosted effects job (E-R3-3); no model process holds a GitHub token.
- **No production activation:** R1 adds no secret, no runner and no live workflow; activation stays owner-only.

### Round 3b residual risk

Stated plainly, as the owner accepted it:

- **Any process on that runner can read the key.** That includes the model's own tool calls (Bash, MCP servers, the Lua the lab client runs on request), the build and test code of every job that runs there, and anything that compromises the runner account. On Windows a process can read the environment of another process of the same account, so an environment variable protects the key little better than a file.
- **The bounds rest on reviewed code.** The deny set keeps a factory PR off CI, runner and build configuration; the credential scan catches recognizable key shapes in what the factory publishes; the pause and the budgets stop spend. None of them stops a job on that runner from reading the key, and a key that is encoded, split or sent over the network passes the scan. GitHub does not filter a self-hosted runner's outbound traffic, and the network segment is now advised, not required.
- **A steered model at the lab.** A prompt-injected issue can steer a lab model that holds the key and the lab token, drives a client that runs Lua on request and sits next to the game install. Only the reviewed lab role, the pause and the spend limit bound it.
- **The colo pool, if inference ever runs there.** Colo machines run every member PR and, with D-FR21a, queued factory PRs; a fork PR that a person queues runs there in `merge_group` too ([round 3 flag 3](#round-3-safety-flags)). A key stored on a colo machine is readable by all of that code.
- **Recovery is manual.** The Console workspace limit caps what a leaked key can spend; revoking and rotating it is an owner action.

### Round 3b backlog

This replaces the round 3 lab inference row.

| Item | Campaign | Gate | Depends on |
|---|---|---|---|
| Lab inference: the lab workflow under the standing E-R4-6 clauses, the pause read before the model step, the budget gate, the credential scan before any upload, artifacts from the results directory only | R4 | E-R4-6, E-R4-8 (both amended) | the owner registers the lab runner; D-FR35 |

### Round 3b owner actions

- Before lab inference: register the lab runner (E-R4-6) and put the key where you choose, in an environment the lab job selects or in the runner's configuration. No token exchange or proxy is needed.
- Advised, not required: put the lab runner on its own network segment that reaches only GitHub, the inference endpoint and the lab server.
- Keep the key in the factory's Console workspace with its spend limit (round 1), and rotate it if a self-hosted runner is suspect.
