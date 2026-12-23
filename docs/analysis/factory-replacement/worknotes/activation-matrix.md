# factory-replacement: the activation matrix

> **Type:** Reference · **Audience:** The orchestrator, the owner, and every R1.5 to R4 campaign · **Updated:** 2026-12-19
> **Companions:** [ledger](../README.md), [sixth review ruling](astra-review-6.md), [owner answers](owner-answers-2026-12-19.md), [wave 8 packets](../packets-w8.md), [fourth review entry conditions](astra-review-4.md#entry-conditions), [fifth review entry conditions](astra-review-5.md#entry-conditions), [gh-aw borrow amendments](gh-aw-borrow-ruling.md#entry-condition-amendments)

This is the one list of what must hold before each activation stage. It replaces the scattered `E-R*` entry conditions in the fourth and fifth review rulings, the gh-aw borrow ruling and the owner answers. Where those files and this one differ, this file wins. Owner decisions are recorded as the owner made them: this file stages them and adds compensating controls, but never reverses one. Where review 6 asks for more than an owner decision allows, the question goes back to the owner (§ Re-asks).

**Status words.**

- **Owner:** an owner decision (the D-FR id says which). Only the owner changes it.
- **Architect:** an architect ruling. The owner may reverse it; a packet codes it as written.
- **Open:** waits on an owner answer. The row is `BlockedDecision`, and so is every stage that needs it.
- **Answered:** an owner answer given on 2026-12-20 (factory-wiring RA-1 to RA-5). The row stays as written and says what the answer settled; it no longer blocks.

**Built** says where the row is or will be built: a packet id, a stage campaign (`R1.5`, `R2`, `R3`, `R4`), or `owner action`.

## Stages

| Stage | What runs | Money | Writes | Exit |
|---|---|---|---|---|
| R1 | Nothing live. The offline release: PR #2356 plus wave 8 | None | None | The owner merges #2356 |
| R1.5 | A real GitHub event drives the real workflow; the model binary is a committed fake | None | None | Every expected outcome matches (R15-4), and GitHub shows no factory write |
| R2 | Paid shadow: one real model turn on one opted-in issue | The starting envelope (R2-2) | None | The R2 exit report; the failure signatures are calibrated (R2-15) |
| R3 | The live triage canary: comments on one opted-in issue | Inside the D-FR35 budgets | Triage comments, then labels | The canary and the failure-injection table pass; the owner's go |
| R4 | The code-writing pilot and lab inference | Inside the D-FR35 budgets | Pilot PRs a person reviews and queues | The owner's go after the first-run caps |

R1.5 is new (review 6). It is an architect ruling: it adds a free stage and reverses no owner decision.

## R1: the offline release

| ID | Requirement | Replaces | Status | Built |
|---|---|---|---|---|
| R1-1 | The model is started only by the executor in `factory/cimmeria/executor.mjs`. The real executor refuses outside shadow, triage and pilot, while paused (environment or data), and without a single-use grant from the run gate. Tests use an injected fake executor (review 6 F01). | new | Architect | FR-67 |
| R1-2 | `pushBundle` refuses unless the mode is pilot, nothing is paused and `push` is not a denied command; today it always refuses (F01). | new | Architect | FR-68 |
| R1-3 | In every live mode the run gate needs an issue subject with a positive integer number, a role allowed in that mode, an approval generation and receipt, a GitHub client and a passing pause and approval check. An unknown mode, role or subject type fails closed (F02). | the shadow half of E-R3-1 | Architect | FR-69 |
| R1-4 | The pause fails closed: only `FACTORY_PAUSED=0` is unpaused; missing, unreadable or malformed is PAUSED; the environment variable adds a pause and never removes one. | E-R3-1 (pause part) | Owner (D-FR37); moved from R3 to R1 by the architect (F05) | FR-70 |
| R1-5 | The docs and the PR body say only what is enforced (F11). | new | Architect | FR-71, FR-72 |
| R1-6 | The wave 8 wave review returns `ship`, CI is green, and the owner merges. | D-FR15, D-FR24 | Owner | owner action |

## R1.5: real event, fake inference, zero writes

| ID | Requirement | Replaces | Status | Built |
|---|---|---|---|---|
| R15-1 | One factory workflow on GitHub-hosted runners, `FACTORY_MODE=shadow`. The model binary is a committed fake that returns one fixed, schema-valid triage result and records its argv and environment names. The fake path runs in a job with no `environment:` and no `secrets.` reference, because `factory-inference` now holds `CLAUDE_CODE_OAUTH_TOKEN` (D-FW8) (amended 2026-12-20, factory-wiring D-FW2, D-FW8) | new | Architect | R1.5 |
| R15-2 | Zero writes, enforced twice: shadow forwards no write (code), and every job's `permissions:` block is read-only (GitHub). | new | Architect | R1.5 |
| R15-3 | Admission reads with its own read-only credential, never the effects App token. The packet checked which credential can read the `FACTORY_PAUSED` variable: none can, so a job-start snapshot replaces the read and the API read stays as the fallback (D-FW12) (amended 2026-12-20, factory-wiring D-FW12). | E-R3-3, E-R3-4 (F10 pair 13) | Architect | R1.5 |
| R15-4 | The expected outcomes are written down and committed before the first run: an opted-in issue wakes triage once and the fake model runs once; a missing label gives `NOT_OPTED_IN`; `FACTORY_PAUSED=1` and a deleted variable both give `PAUSED`; a label from a non-approver gives `UNAUTHORIZED_APPROVAL`; a bot event gives `BOT_LOOP`; each with its request count. | E-R3-6 (in part) | Architect | R1.5 |
| R15-5 | An unknown `FACTORY_MODE`, a malformed pause value or a malformed policy field is a visible `invalid configuration` stop, never a silent `off`. In the code an unknown mode still maps to `off` (`loadPolicy`). The CLI start-up check refuses it (D-FW11), and the dispatcher's `config` job runs that check for any value no gate knows (D-FW25). Static-tested, never run live (amended 2026-12-20, factory-wiring D-FW10 and D-FW25). | E-R3-1 (extended) | Architect; moved from R3 | R1.5 |
| R15-6 | Every factory command runs a start-up check before it starts work. The literal `assertNoForbidden(process.env)` on every job is replaced, because admission and effects must hold a GitHub token; the model child's environment is the allowlist (D-FW10) (amended 2026-12-20, factory-wiring D-FW10). | E-R2-2 (extended) | Architect; moved from R2 | R1.5 |
| R15-7 | Model-process isolation, shown with the fake binary before any real model call: the only plugin is the pinned `plugins/cimmeria-factory`; repository and personal hooks, settings and MCP servers cannot load; `--dangerously-skip-permissions` is kept by owner decision D-FW27; residual risk recorded; reconfirm at R2; the environment is the allowlist. The packet confirms the exact flags against the pinned CLI version. The pinned plugin itself waits for R2 (D-FW17) (amended 2026-12-20, factory-wiring D-FW17). | E-R2-1, E-R2-2, review 6 F09 | Architect | R1.5 |
| R15-8 | Request counts stay within the coded budgets (20 and 22 for route plus apply, 30 and 32 for the full flow). | D-FR35 coded defaults | Owner (coded defaults stand while D-FR35 is deferred) | R1.5 |

## R2: paid shadow

| ID | Requirement | Replaces | Status | Built |
|---|---|---|---|---|
| R2-1 | Budgets are set: 120 turns, a 120-minute job, and a paid run only on run attempt 1, with no per-issue or per-day cap (D-FW15 as amended by D-FW38 and D-FW39). Triage runs Haiku at high effort (D-FW43). There is no other spend ceiling (amended 2026-12-20, factory-wiring D-FW15, D-FW38, D-FW39, D-FW43). | D-FR35 | **Answered** (RA-4); the owner confirms the numbers at R2 | owner action |
| R2-2 | The starting envelope: Haiku, high reasoning effort (D-FW43), 1 issue, 1 invocation, 0 retries, no Diagnose, no handoffs, no publication. Stop and set the pause on any unexpected rejection code, any write, any credential-scan hit, any `unknown` failure class, or a turn or rate budget is reached (D-FW15). Tighter than any owner decision, so it narrows nothing the owner granted. | review 6 recommendation | Architect (the owner may widen it when confirming the budgets at R2, RA-4 answered 2026-12-20) | R2 |
| R2-3 | The model credential is `CLAUDE_CODE_OAUTH_TOKEN`, a subscription token, only in the inference job, held in the `factory-inference` environment with no branch limit (D-FW1, D-FW2). Any writer may use the factory, so a writer can push a branch workflow that names the Environment and reads the token; that residual risk is accepted. The dispatcher passes it by name to the inference caller, which declares it required (D-FW29) (amended 2026-12-20, factory-wiring D-FW1, D-FW2, D-FW29). | E-R2-2 (amended) | Owner (D-FR39); the environment secret is an architect narrowing | R2 |
| R2-4 | The triage role: the pinned plugin, a strict schema, every tool stays allowed: there is no tool lock and no Bash, WebFetch, WebSearch or MCP restriction (amended 2026-12-20, factory-wiring D-FW27, D-FW30; the owner accepts the risk). | E-R2-1, E-R2-8 | Owner (E-R2-8 kept by D-FR50 and round 3b) | R2 |
| R2-5 | The source tree is a pinned default-branch checkout with `persist-credentials: false`, `.git` and ignored files denied, and `sourceSha` in the receipt. It is a read-only snapshot; a symlink or junction that leaves it is refused. | E-R2-9, review 6 F09 | Owner (D-FR40); the snapshot rule is an architect addition | R2 |
| R2-6 | Approved context: title and body in `inputHash`; comments only from an approver; PR text only from write-access authors; never PR code. The model reads no title until `inputHash` covers it. | E-R2-5, E-R2-11 | Owner (D-FR40a, D-FR28) | R2 |
| R2-7 | Writers approve: `approverRoles` gains `write` in an R2 packet, and `FACTORY_APPROVERS` is dropped (D-FW20). Applying the opt-in label is the approval, so owner-only approval would stop a writer from using the factory (amended 2026-12-20, factory-wiring D-FW20). | E-R3-13, brought forward | Owner (D-FR19); staged at R2 by the architect (F05) | R2 |
| R2-8 | A durable reservation is written before each paid dispatch. A 4xx reply releases it; a 5xx, a network error or a missing run id leaves it `uncertain`; an uncertain reservation is never redispatched and is resolved by exactly one matching receipt or by a person. Amended 2026-12-20 (factory-wiring D-FW38, D-FW31): no marker artifacts are written and no paid-run count is kept, because the caps are removed; each run's record is `out/run.json` in the `factory-handoff` artifact; the receipts half moves to R2 exit. | E-R3-2 (the reservation half) | Architect; moved from R3 (F05) | R2 |
| R2-9 | Admission, inference and effects are separate jobs. The key exists only in inference; no GitHub token reaches the model process. | E-R2-2, E-R3-3 (the job half) | Owner (D-FR39); staged by the architect | R2 |
| R2-10 | The envelope is checked in order (exit status, `type=result`, `subtype=success`, `is_error=false`, no permission denials, then the schema). A receipt needs `run_attempt == 1` and a result newer than its dispatch. | E-R2-3, E-R2-4 | Architect | R2 |
| R2-11 | `readThreads` and every nested paged read fail closed at the cap. | E-R2-6 | Architect | R2 |
| R2-12 | Inference runs on a GitHub-hosted runner or the owner-registered runner. The colo CI pool is allowed under its normal label (RA-1, RA-3). The residual risk is accepted: any job on a pool machine that holds the token can read it, and that pool also runs queued pull requests (answered 2026-12-20, factory-wiring RA-1, RA-3). | E-R2-8 runner clause, E-R3-4 | Owner (D-FR21b, D-FR21c) allows self-hosted; the colo pool is **Answered** (RA-1), and the runner class is **Answered** (RA-3) | R2 |
| R2-13 | Every result, comment and artifact is scanned for credential shapes before any write or upload; the key goes into no file, log or artifact. | E-R2-8 | Owner (kept by round 3b) | R2 |
| R2-14 | The token is factory-only and there is no Console workspace spend limit (D-FW15). The current token is used as is, with no revocation check before the first paid turn (D-FW16). No spend limit replaces the Console limit (D-FW39) (amended 2026-12-20, factory-wiring D-FW15, D-FW16, D-FW39). | round 1 owner action; review 6 F03 | Owner (workspace); the revocation check is an architect addition | owner action |
| R2-15 | **Exit, not entry:** the Claude failure signatures are calibrated from real CLI output under subscription auth (D-FW1) (amended 2026-12-20, factory-wiring D-FW1). Until then an unmatched failure is `unknown` and goes to a person. | E-R2-7 | Architect (F10 pair 2) | R2 |

## R3: live triage writes

| ID | Requirement | Replaces | Status | Built |
|---|---|---|---|---|
| R3-1 | A canary (one opted-in issue, shadow then triage) with a written rollback, and the eight-row failure-injection table run on it. | E-R3-6, E-R3-8 | Architect | R3 |
| R3-2 | A fencing epoch checked on every write, and serialized runs per issue. | E-R3-2 (the fencing half) | Architect | R3. Met by D-FW47 as a lease, not a fence: claim expiry plus a generation and ownership check before each write, and per-issue concurrency. GitHub has no server-side fence, so a write sent in the last seconds of a lease is an accepted residual |
| R3-3 | The App: an explicit bot identity, minimum permissions, its token only in the effects job. A test reads the installation's permissions and fails if it can merge, enqueue, approve or write `workflows`. Until that test exists, "the App can never merge" is a requirement, not a fact. | E-R3-3, D-FR21a | Owner (D-FR21a); the test is an architect addition | R3 |
| R3-4 | The runner-trust table is enforced and tested. The workflows check the fork flag, the Dependabot actor and the `factory/` prefix, not write permission; the R3 packet adds an author-association check for pull-request events or records that a same-repository head implies push access. A queued fork PR running in `merge_group` on the colo pool is listed as accepted. | E-R3-4, review 6 F07 | Owner (D-FR21a); the check is an architect addition | R3 |
| R3-5 | Static workflow-boundary tests: allowlisted dispatches, off by default, no branch limit on the Environments (D-FW2) (amended 2026-12-20, factory-wiring D-FW2), pinned actions, no token inputs, no event text in a shell. | E-R3-3, E-R3-4 (extended) | Architect | R3 |
| R3-6 | The first live mode posts triage comments only. Labels (the D-FR25 vocabulary) join after the canary passes. | D-FR19 against D-FR25 (F10 pair 11) | Architect | R3. Settled by D-FW49 |
| R3-7 | A label the bot applies wakes nothing and starts no second controller. | E-R3-5 | Owner (D-FR25) | R3 |
| R3-8 | Budgets re-measured after the R2 and R3 reads, margins kept at 2 and 4. | E-R3-7 | Architect | R3 |
| R3-9 | Stop recovery wiring (`/factory reassess`, bounded retries, outage holds, automatic recovery after the lease), and every consumer reads `success` before `outcome`. | E-R3-9, E-R3-10 | Architect | R3. Deferred to R4 by D-FW58 |
| R3-10 | The two status pages, under the E-R3-11 limits. | E-R3-11 | Owner (D-FR47, D-FR47a) | R3. Deferred to R4 by D-FW58 |
| R3-11 | Diagnose: the role (3 turns, read-only), once per facts digest, output only in the status block after the credential scan. Added bounds: redaction of the log excerpt, input and output size caps, its own daily budget (RA-4), no recursion (Diagnose never diagnoses Diagnose), no run during an auth failure, exhaustion, pause, outage hold or uncertain dispatch, and it never sets, extends or clears a hold. | E-R2-10, E-R3-12, review 6 F09 | Owner (D-FR48); the added bounds are architect rulings | R3. Deferred to R4 by D-FW58 |
| R3-12 | Handoffs: the E-R3-14 bounds, plus a durable, atomic uniqueness key over repository, issue, generation, source role, destination role and approved input digest, written as an E-R3-2 reservation with its own spend reservation. A stale-generation event wakes nothing and restarts nothing. A new generation comes only from a person's action, so automation cannot reset the depth and per-issue caps. | E-R3-14, E-R3-2, E-R3-9 (F10 pair 12), review 6 F08 | Owner (D-FR26); the uniqueness key is an architect ruling | R3. Deferred to R4 by D-FW58 |
| R3-13 | The execution claim gets a writer before inference. Admission keeps its read-only App token (R15-3), and no job holds two Environments or both credentials (D-FW5). Recommended: a `claim` job in `factory-app` between `admission` and `inference`, only in `triage`, that mints issues write, posts the claim through the guarded client and outputs the wake with its claim for `inference` and `effects`. R3 reconciles R3-3 with that job, and `apply` refuses a `triage` wake whose claim id is not above 0. Until then `triage` is not usable (added 2026-12-20, factory-wiring D-FW22). | R15-3, E-R3-2 | Architect; an R3-3 amendment, if needed, is the owner's (D-FR21a) | R3. Settled by D-FW47 |

## R4: the code-writing pilot and the lab

| ID | Requirement | Replaces | Status | Built |
|---|---|---|---|---|
| R4-1 | The path policy reads the real raw diff and applies the deny set to both sides of a move or copy. Added: binary files are refused; a mode change, symlink or submodule entry is refused anywhere; a new executable or script file needs a reviewed-open entry; the line caps count additions plus deletions; each path verdict is bound to the base and head SHA and is void after any push. | E-R4-1, E-R4-7, review 6 F06 | Owner (D-FR27, D-FR27a); the added rules are architect rulings inside the denylist | R4 |
| R4-2 | The first-run gate: the classification test, the first 3 PRs at most 10 files and 300 lines (500 lines from 2026-12-22, owner; D-R4-13), a review record, a person's full review before queueing; the seeded defect. | E-R4-9, E-R4-2 (amended) | Owner (D-FR27a) | R4 |
| R4-3 | Not required: there is no module scope per implementation. The pilot may change anything except the protected paths, a denylist only; the list is D-FW21 and the owner confirms it at R4 (answered 2026-12-20, factory-wiring RA-5). | review 6 F06 | **Answered** (RA-5) | R4 |
| R4-4 | Readiness pins the CI run by path, App, event, SHAs, run id and attempt; reassess pilot actions, lost-push reconcile and the exhausted-fix path are tested. | E-R4-3, E-R4-4 | Architect | R4 |
| R4-5 | The implementer's credential: on GitHub-hosted runners a test shows Bash cannot read it, or a short-lived credential is used; on self-hosted runners the plain key is allowed. | E-R4-5 (amended) | Owner (D-FR21c) | R4 |
| R4-6 | The lab runner: its own label, `main` or an approved same-repository SHA, the `factory-lab` environment with the owner as reviewer, an account that cannot write the game install or read the owner's profile, artifacts only from the results directory, the lab lease. | E-R4-6 (amended) | Owner (D-FR21c) | R4 |
| R4-7 | Lab inference: the pause read before the model step, the budget gate, the credential scan before any upload. A separate network segment is advised. | E-R4-8 (amended) | Owner (D-FR21c) | R4 |
| R4-8 | Every MCP server and tool each role can reach is listed in its reviewed role file. MCP is set per runner class: the full set on self-hosted runners, lab tools included (each live lab use still needs the user's go-ahead), none on hosted runners. Role files still choose within that ceiling; R2 triage keeps E-R2-8 (answered 2026-12-20, factory-wiring RA-2). | D-FR50, review 6 F04 | Architect (an inventory); the policy is **Answered** (RA-2) | R4 |
| R4-9 | Not required: self-hosted machines that hold the token use the normal label (answered 2026-12-20, factory-wiring RA-3). | review 6 F03 | **Answered** (RA-3) | owner action |
| R4-10 | The owner's go decision. | E-R4-2 | Owner | owner action |

Unattended lab inference already waits on D-FR35 (R2-1). RA-2 and RA-3 were asked with RA-4 and are answered (answered 2026-12-20, factory-wiring RA-2, RA-3).

## F10: which text wins

| # | Pair | Conflict | Winner | Status |
|---|---|---|---|---|
| 1 | E-R2-2 / D-FR39 | The fourth review's E-R2-2 says no paid-API fallback; D-FR39 chose an API key. | D-FR39 and E-R2-2 as amended in the owner answers (one key, inference job only). The isolated home and the fixed CLI path stand: production ignores `CLAUDE_BIN` from R1.5. | Owner |
| 2 | E-R2-7 / R2 gate | E-R2-7 calibrates from the first shadow turns but was listed as an R2 entry gate, which is circular. | E-R2-7 is an R2 exit condition (R2-15). | Architect |
| 3 | E-R3-1 / E-R2-8 / D-FR37 | E-R3-1 staged the fail-closed pause at R3, while D-FR37 says "at activation" and round 3b says it is read before every model step, which includes R2. | D-FR37. Built in R1 (FR-70), so it holds from R1.5. The `invalid configuration` stop moves to R1.5 (R15-5). | Owner |
| 4 | E-R3-2 / E-R2-4 | Receipts arrive at R2 but the reservation that stops a double paid dispatch was R3. | The reservation half of E-R3-2 moves to R2 (R2-8); the fencing half stays at R3 (R3-2), since R2 writes nothing. | Architect |
| 5 | E-R3-3 / E-R2-2 | E-R2-2 (amended) already confines the key to the inference job at R2, but job separation was R3. | Job separation moves to R2 (R2-9). The App identity and permissions stay at R3 (R3-3). | Architect |
| 6 | E-R3-13 / E-R2-5 | E-R2-5 (amended) needs the approver predicate at R2; E-R3-13 built it at R3. | E-R2-5: the predicate lands at R2 (R2-7), which also meets review 6 F05. | Owner (D-FR19); staged by the architect |
| 7 | E-R3-4 / D-FR21c | E-R3-4 (round 2) said inference never on the colo pool or the lab runner; D-FR21c allows any self-hosted runner. | D-FR21c for the lab runner and the owner runner. The colo pool is allowed under its normal label (RA-1, RA-3) (answered 2026-12-20, factory-wiring RA-1, RA-3). | Owner, plus RA-1 |
| 8 | E-R4-5 / E-R4-8 | E-R4-5 needs a Bash-cannot-read test; E-R4-8 voids the lab's credential rules. | Round 3b: self-hosted runners may use the plain key; E-R4-5 stands on GitHub-hosted runners (R4-5). | Owner |
| 9 | E-R4-1 / E-R4-7 / D-FR27a | E-R4-1 speaks of an allowlist; D-FR27 and D-FR27a chose a denylist from the first run. | D-FR27a: E-R4-1's raw-diff reading applies to the deny set (R4-1). | Owner |
| 10 | E-R4-2 / E-R4-9 | E-R4-2 asked for a docs-only first pilot; E-R4-9 replaced it. | E-R4-2 as amended in round 3 plus E-R4-9 (R4-2). | Owner |
| 11 | D-FR19 / D-FR25 | D-FR19's first live mode "posts triage comments only"; D-FR25 lets triage add labels. | Both: the canary starts with comments only, and labels join after it passes (R3-6). | Architect |
| 12 | E-R3-14 / E-R3-2 / E-R3-9 | Handoff caps count per generation, while a restart makes a new generation and the reservation key had no role in it. | One reservation key with roles and input digest; only a person's action makes a new generation (R3-12). | Architect |
| 13 | E-R3-4 / E-R3-3 | Admission needs reads, but the only planned credential was the effects App token. | A separate read-only admission credential (R15-3). | Architect |

## Owner decisions that review 6 presses on

| Decision | What review 6 asks | What this file does |
|---|---|---|
| D-FR21b, D-FR21c (inference anywhere, the key on self-hosted runners, the lab included) | F03: no credential on the shared colo pool; a dedicated runner class | Records the decision. Placement may include the colo pool under its normal label, with no dedicated class (R2-12). Adds the revocation check (R2-14). RA-1 and RA-3 are answered (answered 2026-12-20, factory-wiring RA-1, RA-3). |
| D-FR27a (the denylist from the first run) | F06: a module scope per implementation, binary and mode rules, SHA-bound verdicts | Adds the rules that work inside a denylist (R4-1). RA-5 asked for a module scope, a positive scope; the owner declined it, and the protected paths are D-FW21 (R4-3) (answered 2026-12-20, factory-wiring RA-5). |
| D-FR40 (the model reads the source tree) | F09: a read-only snapshot with no symlink or junction escapes | Adds the snapshot rule (R2-5). Needs no re-ask. |
| D-FR50 (no MCP rule) | F04: an MCP policy per role | Keeps E-R2-8 for triage and Diagnose, as D-FR50 did. Adds the inventory (R4-8). RA-2 is answered: MCP per runner class (R4-8) (answered 2026-12-20, factory-wiring RA-2). |
| D-FR26 (handoffs now) | F08: durable uniqueness and spend reservations | Adds the uniqueness key (R3-12). Needs no re-ask. |
| D-FR48 (Diagnose) | F09: redaction, caps, a daily budget, no recursion, no hold authority | Adds the bounds (R3-11). The daily budget goes into RA-4. |
| D-FR35 (budgets deferred) | F05 and the R2 starting limits | Uses the starting envelope as the architect default (R2-2). RA-4 is answered: turn and rate budgets from donor defaults, no Console spend limit (R2-1) (answered 2026-12-20, factory-wiring RA-4). |

## Re-asks

The orchestrator asks these. The architect never asks the owner. Each lists the recommended option first.

**RA-1. The colo CI pool.** Round 3b said self-hosted runners may hold the model key. The question you answered also asked about the shared colo CI pool, and the answer did not say. That pool runs every member's PR and every queued PR, including a fork PR someone queues. Does the model key ever go on it?

1. **No (recommended).** The key goes only on GitHub-hosted runners, the owner-registered inference runner and the lab runner.
2. Only on colo machines taken out of the shared pool and given a factory-only label (the dedicated class of RA-3).
3. Yes, on the shared pool as it is (review 6 rates this Critical).

Blocks: any placement on the colo pool. R2 on hosted runners is not blocked.

Answered 2026-12-20: yes, the model token may go on the shared colo pool; there is no hosted-only rule. See factory-wiring owner answers.

**RA-2. MCP tools per role.** You chose no MCP rule (D-FR50). Review 6 asks for a per-role MCP policy before the lab model runs unattended. Which do you want?

1. **Review 6's table (recommended).** Triage, Diagnose, architect, reviewer and effects get no MCP; the implementer gets only the repo-dev tools its role file lists; the lab operator gets only the approved lab tools.
2. Restrict only the lab operator, to the approved lab tools. The other roles get what their role files list.
3. No rule. The reviewed role file's inventory (R4-8) is the only control.

Blocks: unattended lab inference (R4).

Answered 2026-12-20: the full MCP tool set on self-hosted runners, lab tools included, none on hosted runners; each live lab use still needs the user's go-ahead. See factory-wiring owner answers.

**RA-3. A dedicated class for self-hosted runners that hold the key.** Any process on such a runner can read the key (round 3b residual risk). Should those machines be a separate class?

1. **Yes (recommended).** A dedicated machine or VM, its own service account, its own spend-limited key, no unrelated CI jobs, an owner-approved SHA for lab runs, outbound traffic limited to GitHub, the inference endpoint and the lab server, scheduled rotation, and one tested revocation before first use.
2. A dedicated label and service account only; the network limit and the revocation drill are advised.
3. No extra conditions, as decided in round 3b.

Blocks: the first self-hosted inference run (the owner runner at R2, the lab at R4). Hosted inference is not blocked.

Answered 2026-12-20: no dedicated class; self-hosted runners that hold the token use the normal label. See factory-wiring owner answers.

**RA-4. The budgets (D-FR35).** No paid turn runs until budgets are set. What should the first paid stage use?

1. **Review 6's starting limits (recommended).** Haiku, low reasoning, 1 issue, 1 invocation, 0 retries, no Diagnose, no handoffs, no publication. The coded request budgets (20 and 22, 30 and 32). A monthly Console spend limit you name. Diagnose later gets its own daily cap. Any increase is a new decision after the R2 exit report.
2. The same, but up to 3 issues and 1 retry.
3. Only the coded request budgets and the Console spend limit, with no per-run envelope.
4. Keep deferring. R2 stays blocked.

Blocks: every paid turn (R2, R3, R4).

Answered 2026-12-20: the architect proposes turn and rate budgets from the donor defaults and the owner confirms them at R2; there is no Console spend limit. See factory-wiring owner answers.

**RA-5. A module scope per pilot implementation.** You chose the denylist from the first run (D-FR27a). Review 6 asks that each implementation also be held to a module scope you approve. Do you want that?

1. **Yes (recommended).** The approved issue names the directories the change may touch; anything else is a visible stop; the denylist still applies inside them.
2. Only for the first 3 pilot PRs, alongside the first-run caps.
3. No. The denylist and the first-run caps, as decided.

Blocks: the first pilot run (R4).

Answered 2026-12-20: no module scope; the pilot may change anything except protected paths, and the owner confirms the list at R4. See factory-wiring owner answers.
