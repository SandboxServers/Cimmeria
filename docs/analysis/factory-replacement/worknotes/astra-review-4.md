# factory-replacement: fourth independent review (pre-live checklist) ruling

> **Type:** Explanation · **Audience:** The orchestrator, FR-51 and FR-52, and whoever opens R2, R3 or R4 · **Updated:** 2026-12-18
> **Companions:** [ledger](../README.md), [wave 6 packets](../packets-w6.md), [third review ruling](astra-review-3.md), [wave 6b ruling](wave6b-ruling.md)

The fourth review read `fr-main` at `c30f59dae` (wave 6a and 6b merged, with the 6b fix commits `b2eb7e4e1` and `4b2d25219`). Its decision: keep the factory off; finish the offline release (R1); and meet a list of entry conditions before shadow spends a model turn (R2), before live triage writes (R3) and before a pilot writes code (R4). Each finding below is a claim. The architect checked it against `fr-main` at `c30f59dae` and gave it a ruling.

## Verdict

- **33 items:** 29 verified, 2 partly verified, 2 not verifiable offline. The ruling is absorb for 15, defer as an entry condition or backlog item for 17, and reject for 1.
- **No code defect is in the offline scope.** Every R2, R3 and R4 finding is on a path that R1 cannot reach. The mode is `off` by default and no workflow sets it. There is no `plugins/` directory, so no model role can load. `pilot.enabled` is false. Nothing wires the factory to a live event. `run --offline` in mode `off` can spawn a local model, but it has no GitHub client, and `apply` in mode `off` writes nothing. **No FR-53 is proposed.** The first-slice verdict and the wave 6 verdicts (6a and 6b: ship) stand.
- **FR-51 needs one brief change.** The index list is short by five names ([§ FR-51](#what-fr-51s-coder-must-be-told)).
- **FR-52 absorbs the R1 documentation items** ([packets-w6.md § FR-52](../packets-w6.md#fr-52-pr-body-architecture-doc-factory-readme-and-ledger)).
- **New owner decisions:** D-FR39, D-FR40 and D-FR41 ([§ New owner decisions](#new-owner-decisions)). None of them blocks coding.

## Items

Evidence paths are relative to the repository root at `c30f59dae`.

### What changed

| # | Claim | Verified | Evidence | Ruling |
|---|---|---|---|---|
| W0 | FR-43 to FR-50 and the 6b fix commits are on `fr-main`, but the resume card and the PR body still describe earlier states | Yes | `git log --merges 59eead4c9..c30f59dae`: ten merges, FR-43 `979897455` to the 6b fix `c30f59dae`. `RESUME.md` said "nothing is dispatched". `pr-body.md` names `8a1b7aaa3` | Absorb. This commit refreshes `RESUME.md` and the ledger. FR-52 refreshes the PR body |

### R1: finish the offline release

| # | Claim | Verified | Evidence | Ruling |
|---|---|---|---|---|
| R1-1 | FR-51's index must cover every named probe, wave 6b included | Yes: the brief misses 5 names | `factory/tests/cimmeria/`: 49 distinct `AR3.*` test names (meter 1, reference-scan 1, review3-approval 8, -budget 2, -checkpoint 3, -meter 3, -ownership 7, -run-gate 5, -stop 10, -terminal 9). `packets-w6.md` and `wave6b-ruling.md` name 44 of them | Absorb in FR-51 (all 49, plus a reverse check) |
| R1-2 | Host evidence on Windows and on WSL ext4, with Node 22.22.0 | Yes | FR-51 steps 2 and 3 already do it: a Linux-native clone under `~/fr51`, never `/mnt/c` | Absorb (already in FR-51) |
| R1-3 | The tip has 1,809 tests, not 1,808; hard-code no count | Yes | `w6b-fix-2` report and `wave6b-review-3`: 1,809 tests, 1,717 pass, 0 fail, 92 skip, 0 todo at `4b2d25219`; HOST 18 skipped | Absorb in FR-51: that is the baseline before the index; record the measured totals and assert none in a test |
| R1-4 | All five Linux checkpoint cases passed in the reviewer's audit | Not verifiable | The audit's output was not supplied | **Reject as evidence.** FR-51's own Linux leg is the only Linux result the sign-off may cite |
| R1-5 | Keep the skip register | Yes | `factory/upstream/skip-registry.json` and `skip-registry.test.mjs`; FR-51 step 4 compares against `7634c7849` | Absorb (already in FR-51) |
| R1-6 | Rerun the CI classifier and the gate tests | Yes | `tools/ci-runners/test_classify_changes.py:181,191` (a rename out of `factory/`, on a PR and in a merge group); `test_workflow_policy.py:135,146,177` (merge groups, the hosted gating `factory` job, a skipped required job fails the gate) | Absorb in FR-51 (new step 3a) |
| R1-7 | Refresh the ledger, resume card, PR body, architecture doc and sign-off | Yes | As W0. `docs/architecture/factory.md` predates wave 6 (D-FR29 budget table at lines 145-156) | Absorb. FR-52 does the ledger, the PR body, `factory.md` and `factory/README.md`. FR-51 writes `signoff.md` |
| R1-8 | State the consistency boundary accurately: the pause is checked before writes, authorization is rechecked at completion, and intermediate writes may already have landed | Yes: a documentation defect | `factory.md:65` says "before every write the live check runs again: the pause, the issue state and the approval". The code (`cimmeria/pipeline.mjs:68-114`) reads the pause before every write and memoises the approval once per operation. `terminalCheck` (`pipeline.mjs:138-151`) reads it again only before the completing PATCH. `factory.md:45` and `:63` call the gate "atomic" | Absorb in FR-52 with exact wording; the only atomicity claim kept is `gateEffects`' all-or-nothing gate verdict |
| R1-9 | Record `publication.sent`, `stoppedAt` and `reason` | Yes: the code does it, the docs do not | `commands/apply.mjs:213`; asserted in `review3-terminal.test.mjs:41,55,69` | Absorb in FR-52 (document the `run.json` field) |
| R1-10 | Consumers read `disposition=deferred` before `outcome` | Yes: the code does it, the docs do not | `apply.mjs:281-283,294,343` set `disposition`; `commands/record.mjs:52-84` reads it first and prints "the outcome above is local only" | Absorb in FR-52 (D-FR38) |
| R1-11 | `factory/README.md` has stale workflow wording | Yes | `factory/README.md:40-41` names a `factory tests` workflow on PRs and pushes to `main`. FR-38 deleted `factory-tests.yml`. The `factory` job (`name: factory tests`) is in `.github/workflows/test.yml:159-176`, and `ci gate` (`:608`) needs it | Absorb in FR-52 (exact text given) |
| R1-12 | PR and release authority stay with the owner. Donor permission and third-party notices must be settled; a plugin manifest does not settle provenance | Yes | `factory/upstream/NOTICE.md`: "MIT per plugin.json; no root LICENSE", status pending D-FR24. The D-FR24 default already requires written rights-holder permission and third-party notices | Absorb: no new decision; FR-52's PR body states it |
| R1-13 | gh-aw is a design reference only | Yes | No gh-aw source under `factory/`; the only mention is the event-factory reference list (`work-packets.md:395`) | Absorb: one sentence in FR-52 |
| R1-14 | Pin discipline: donor `7979a4e6` matches the manifest; later changes come through the tracked transforms and `record-local`; never copy Skid's newer CLI over Cimmeria's command split | Yes | `factory/upstream/manifest.json` `donor.sha` = `7979a4e6c2a24cd5428da8cf5432efb86d8fa724` = `NOTICE.md`; L3 (`cli.mjs` split into `commands/`) is a recorded local change | Absorb: FR-52 adds the "never copy over L3" sentence to `factory.md` § Upstream sync |
| R1-15 | The required check is `ci gate`, including the merge-queue path and a rename out of `factory/` | Partly: true in the repository; the live ruleset cannot be read offline | `test.yml:13` (`merge_group`), `:159-176`, `:608`; `classify_changes.py:44,102-110` (`.filename` and `.previous_filename` on both paths). Ruleset 24891672 is a live setting | Absorb: FR-51 reruns the tests; FR-52 states it. The owner verifies the live ruleset at D-FR15 (D-FR23 already says so) |

### R2: before shadow spends a subscription turn

| # | Claim | Verified | Evidence | Ruling |
|---|---|---|---|---|
| R2-1 | P0: a plugin and a pinned triage role, with a strict three-kind schema and no shell, network or lab | Yes | No `plugins/` directory. `commands/run.mjs:351-365` passes `--plugin-dir plugins/cimmeria-factory`, `--agent cimmeria-factory:<agent>` and `--dangerously-skip-permissions` | Defer: **E-R2-1 (new)** |
| R2-2 | P0: trust domains: an environment allowlist, an isolated home, a fixed CLI path, test overrides blocked, no paid fallback | Yes | `cimmeria/agent-env.mjs` copies the whole environment and deletes 5 token names. `run.mjs:323` takes `CLAUDE_BIN` from the environment. `cimmeria/claim.mjs:11` honours `FACTORY_NOW` in production code | Defer: **E-R2-2** (the existing allowlist gate, extended). Paid fallback: **D-FR39** |
| R2-3 | P0: check the result envelope's exit status, result type, success subtype, error flag and denials before the schema; no prose fallback | Partly | `run.mjs` `finishRun` checks the exit status first. `extractStructured` (`run.mjs:411-420`) returns `structured_output` before it looks at `subtype`, never reads `is_error`, and falls back to fenced or prose JSON. Denials are only logged | Defer: **E-R2-3 (new)** |
| R2-4 | P0: recovery needs a trusted acceptance receipt that binds the repository, generation, input hash, policy, role and schema versions, revision, attempt, run, artifact id, size and digest | Yes | `run.mjs:313-317` copies any `--result` file on a recovery; A2 (the claim marker carries no policy identity) is open | Defer: **E-R2-4** (the existing accepted-result gate and A2, extended with these fields) |
| R2-5 | P0: approved context only, with no fallback; decide whether the title is binding; classify comments | Yes | `run.mjs:170-177`: if `issueContext` fails for triage, the run continues with "the agent will read it itself". `cimmeria/prompts.mjs:151` puts the title into the prompt, while D-FR28 leaves the title out of `inputHash` | Defer: **E-R2-5 (new)**. Title and comments: **D-FR40** |
| R2-6 | P1: `readThreads` fails closed | Yes | `lib/github.mjs:95-104` stops at 50 pages with no error (as does the paged loop at `:64`) | Defer: **E-R2-6** (the existing `readThreads` cap gate) |
| R2-7 | P1: pin the CI workflow identity: producer App, event, base, head, run and attempt | Yes | `lib/ready.mjs:127,150-151`: `latestRun` matches on the workflow name only | Defer: **E-R4-3**. The only consumer is readiness (a pilot path), so the condition gates R4, not R2 |

### R3: before live triage writes

| # | Claim | Verified | Evidence | Ruling |
|---|---|---|---|---|
| R3-1 | The pause variable must exist and equal `0`; a 404, 403, malformed or unreadable value stops; the environment may stop but never unpause | Yes | `cimmeria/pause.mjs`: only `'1'` pauses, so a malformed value means "not paused"; a 404 means "not paused"; any other error is PAUSED; `FACTORY_PAUSED=1` in the environment only adds a pause | Defer: **E-R3-1** (D-FR37). The malformed-value case is a proposed extension, still owner-pending |
| R3-2 | A durable reservation with uniqueness, a fencing epoch and serialization | Yes | The claim is a 60-minute lease comment, not a lock (D-FR31); serialization is already an R3 condition | Defer: **E-R3-2** (existing, extended with a fencing epoch) |
| R3-3 | Separate admission, inference and effects; minimal App permissions; an explicit bot identity | Yes | `run.mjs` gates and spawns the model in one process; D-FR18 and D-FR26 are pending | Defer: **E-R3-3** (D-FR18, D-FR26, extended to three jobs) |
| R3-4 | Runner trust for forks, Dependabot, the factory App, humans, `factory-replacement/*` and `merge_group` | Yes | D-FR21 default; the `test.yml` `factory` job runs on hosted runners | Defer: **E-R3-4** (D-FR21) |
| R3-5 | The supported vocabulary is `bug`, `systems`, `chore` and `needs-spec`; a bot-applied label never starts a second controller | Yes | The `policy.json` vocabulary matches the D-FR25 default. No test shows that a bot-applied opt-in or kind label wakes nothing | Defer: **E-R3-5** (D-FR25, plus that test) |
| R3-6 | A canary and a rollback | Yes: neither exists | No workflow and no rollback runbook | Defer: **E-R3-6 (new)** |
| R3-7 | Owner decisions on App identity and handoffs, approval scope, trusted origins, permissions, queue trust, budget and pause; budgets 20/22 and 30/32, margins 2 and 4 | Yes | `factory/tests/cimmeria/budgets.mjs` codes 20/22 and 30/32; wave6b-review-3 measured 18/20 and 26/28. D-FR18, -19, -21, -22, -26, -28, -35 and -37 are open | Defer: **E-R3-7** (existing decisions; re-measure after the R2 and R3 checks add reads) |

### R4: before a code-writing pilot

| # | Claim | Verified | Evidence | Ruling |
|---|---|---|---|---|
| R4-1 | Wire the path policy to the real patch. Today `checkPaths` passes filename-only entries with no kind; the allowlist is applied to the destination only; readiness keeps only the current filename | Yes | `cimmeria/policy.mjs:226`; `cimmeria/paths.mjs:35` (`fileEntries` makes `M` entries with `src = dst`), `:67-84` (allowlist only when `raw === e.dst`); `lib/ready.mjs:144,156` (no `previous_filename`) | Defer: **E-R4-1** (D-FR27, extended) |
| R4-2 | `pilot.enabled=false`; a docs-only chore first; map the implementer to Rust and the build lane; transitions; a go decision | Yes | `policy.json` `pilot.enabled` false, `pilot.ops` `[]` | Defer: **E-R4-2** (existing R4 conditions and D-FR38 pilot finalize) |

### Upstream

| # | Claim | Verified | Evidence | Ruling |
|---|---|---|---|---|
| S-1 | Port the newer Skid changes. First #183, #172, #206-#208, #223 and #230; next #184, #227, #228, #229, #194 and #171; adapt #224 and #226. Send fixes upstream | Not verified | The donor PR numbers were not opened. Donor `main` is ahead of the pin | Defer: **backlog only; no port in this campaign.** A later campaign bumps the pin through `sync.mjs import --force` and `check`, and records each Cimmeria change with `record-local`. It never copies the donor CLI over the `commands/` split (L3). Upstreaming fixes: **D-FR41** |

## Entry conditions

These conditions add to the list in [astra-review-3.md § Live activation gates](astra-review-3.md#live-activation-gates); they do not replace it. Each campaign proves its conditions with offline tests before it starts.

**R2 (before shadow spends a model turn):**

- **E-R2-1 (new).** A committed `plugins/cimmeria-factory` with a pinned triage role and a strict schema with three kinds. The role has no shell, network or lab tools; tools are allowlisted instead of `--dangerously-skip-permissions`. A missing plugin or role stops the run before inference.
- **E-R2-2 (extends the allowlisted model environment).** The model process gets an environment built from an allowlist, not a copy with 5 names deleted. It gets an isolated home and a fixed CLI path, not `CLAUDE_BIN`. Production ignores the test seams (`FACTORY_NOW`, `FACTORY_STUB_FETCH`, and any transport override). There is no paid-API fallback (D-FR39).
- **E-R2-3 (new).** The envelope is checked in this order: exit status, `type=result`, `subtype=success`, `is_error=false`, no permission denials; only then `structured_output` against the schema. No fenced or prose fallback.
- **E-R2-4 (extends the accepted-result recovery gate and A2).** Recovery publishes only a result with a trusted acceptance receipt. The receipt binds the repository, generation, `inputHash`, `policyVersion`, role and schema versions, revision, attempt, run id, artifact id, size and SHA-256.
- **E-R2-5 (new).** The model sees only approved context. If `issueContext` fails, the run stops or defers; it never continues without context. The title and comments follow D-FR40.
- **E-R2-6 (the `readThreads` cap).** `readThreads` and every nested paged read fail closed at the cap, as the meter's history does (D-FR34).

**R3 (before live triage writes):**

- **E-R3-1 (D-FR37).** The pause variable must exist and equal `0`. A 404, a 403, any other error, or a malformed value means PAUSED. The environment variable can add a pause but never remove one. Tests: the three from [astra-review-3.md](astra-review-3.md#ruling-on-the-pause-404-exception), plus `pause: a malformed value is PAUSED`.
- **E-R3-2 (extends serialization).** A durable reservation per repository, issue and generation, with a uniqueness guarantee, a fencing epoch checked on every write, and serialized runs (concurrency group).
- **E-R3-3 (D-FR18, D-FR26).** Admission, inference and effects run as separate jobs with separate credentials. The App gets the minimum permissions, and the bot identity is explicit.
- **E-R3-4 (D-FR21).** The runner-trust table covers forks, Dependabot, the factory App, humans, `factory-replacement/*` and `merge_group`, and is tested.
- **E-R3-5 (D-FR25).** The vocabulary is the D-FR25 default. A new test shows that a label applied by the bot wakes nothing and starts no second controller.
- **E-R3-6 (new).** A canary (one opted-in issue, shadow then triage) and a written rollback: set the pause, then set the mode to `off`, then revert the workflow.
- **E-R3-7 (D-FR35 and the open decisions).** Re-measure the budgets after E-R2 and E-R3 add reads, and keep the margins at 2 (route plus apply) and 4 (full flow), or have the owner reset them.

**R4 (before a code-writing pilot):**

- **E-R4-1 (D-FR27).** The path policy reads the real raw diff: status, source and destination of each move or copy, mode, and kind. The allowlist applies to both sides. Readiness keeps `previous_filename`.
- **E-R4-2 (existing).** The pilot profile (D-FR19, D-FR25), pilot finalize (D-FR38), a docs-only chore first, the implementer mapped to Rust and the build lane, a bot transition table, and the owner's go decision.
- **E-R4-3 (new; the review placed it in R2).** Readiness pins the CI run by workflow path, producer App, event, base SHA, head SHA, run id and attempt, not by name.

## What FR-51's coder must be told

FR-51 is running. Do not edit its worktree. The orchestrator sends the coder this:

1. The index must list all 49 `AR3.*` names now in `factory/tests/cimmeria/`, not 44. Add these five:
   - `AR3.2 a claim-less triage wake is refused before the comments are read`
   - `AR3.2 an offline run is refused in shadow, triage and pilot and allowed in mode off`
   - `AR3.2 an ambiguous retry whose own claim completed returns published with no more writes`
   - `AR3.3 a late opened delivery after a live body change wakes nothing`
   - `AR3.5 finalize straight after a deferred run, with no apply, reports deferred and writes 0`

   Also add a reverse check: any `test('AR3.` declaration missing from the list fails the index.
2. The baseline before the index commit is 1,809 tests, 1,717 pass, 0 fail, 92 skip, 0 todo. Record the measured totals in `signoff.md`. Assert no total in a test.
3. Run `python tools/ci-runners/test_classify_changes.py` and `python tools/ci-runners/test_workflow_policy.py`. Record both results in `signoff.md`.
4. Only our own Linux run counts as Linux evidence. The reviewer's audit is not evidence. Clone the branch the coder is on (`factory-replacement/FR-51-evidence-index`), not the brief's `FR-51-signoff`.

## New owner decisions

These are `BlockedDecision` items. **None blocks coding.**

| Id | Decision | Default proposed | Blocks |
|---|---|---|---|
| D-FR39 | **The model runtime for R2.** Subscription only, with no paid-API fallback; who authorizes the first shadow turns; the isolated home and CLI location | Subscription only; no API key in the model environment; owner authorizes the canary | The start of R2 (E-R2-1, E-R2-2) |
| D-FR40 | **Approved context.** Is the title binding (add it to `inputHash`), or is it left out of the prompt? Do comments reach the model, and from whom (approvers, the author, the bot, others)? | Title in `inputHash`; comments from approver roles only, the rest left out | The start of R2 (E-R2-5); amends D-FR28 |
| D-FR41 | **Upstream contributions to the donor.** May the project send its fixes to Skid Patrol, and under which identity? | No upstreaming until D-FR24 is settled | Nothing in this campaign (backlog S-1) |

A proposed extension of an existing owner-pending default: **D-FR37** gains "a malformed value is PAUSED".
