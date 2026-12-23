# factory-r4: the factory writes code and opens pull requests

> **Type:** Reference · **Audience:** The owner, the orchestrator, packet-coders and reviewers · **Updated:** 2026-12-23
> **Companions:** [packets: contract and wave 1](work-packets.md), [wave 2](work-packets-w2.md), [wave 3 and the live wave](work-packets-w3.md), [wave 5](work-packets-w5.md), [wave 6 and the stage contract](work-packets-w6.md), [wave 7](work-packets-w7.md), [wave 8](work-packets-w8.md), [wave 9](work-packets-w9.md), [owner steps](worknotes/owner-steps.md), [threat model](worknotes/threat-model.md), [UAT and rollback](worknotes/uat.md), [pilot record](worknotes/r4-22-pilot.md), [resume card](RESUME.md)
> **Status:** waves 1 to 3 and 5 to 8, and R4-50 to R4-70, are on `main`. The live probes (R4-20) passed on 2026-12-22 ([results](worknotes/r4-20-probes.md)). The pilot (R4-22) has planned and built all five issues; four pull requests are merged and #2480 waits for the owner ([pilot record](worknotes/r4-22-pilot.md#phase-c-the-five-pilot-issues)). B1 and B17 are still open. The number 4 is not used.

## Purpose

An approver puts `factory:plan` on an issue that already carries `factory:opt-in`. The factory researches the issue, numbers its acceptance criteria and writes a plan, and posts each on the issue. A person reads the plan and approves it by adding `factory:build`. The factory then writes the change on GitHub Actions, a second GitHub App pushes the branch, the first App opens the pull request, a second model reviews it, and CI checks it. A person reads the pull request and queues it. The factory never merges.

The owner's decisions of 2026-12-21 are the fixed points:

- R3 is closed.
- The factory may change anything except itself: `factory/`, `plugins/`, `.github/`, `.claude/`, `CLAUDE.md`, `AGENTS.md` (D-FW21), and the six extra groups under [Protected paths](#protected-paths) (R4-C2, R4-C12).
- A second GitHub App, used only by the push job.
- R4 runs on GitHub Actions. The colo controller stays post-v1.
- "We will be using this for all future Cimmeria development", so the design covers Rust, tests, seeds and live-DB work.
- `--dangerously-skip-permissions` stays (D-FW27). The CLI ignores it while the token scrub is on, so the lane also names the tools it allows (F22, D-R4-28).
- Acceptance criteria are numbered and enforced, thin bugs are refused, and nothing a stage found is dropped on the way.
- Packets, bugs, chores and every other issue meant for coding go through research, criteria and plan. A person approves the plan before coding starts.

## The short version

| Question | Answer |
|---|---|
| What starts planning? | An approver adds `factory:plan` to an opted-in issue with a complete packet, bug or chore form (D-R4-17) |
| What starts a build? | An approver has read the posted plan and adds `factory:build`. That approves this exact plan (D-R4-19) |
| What turns the lane on? | Two keys: the switches in a reviewed file (`plan.enabled` and `enabled`), and the repo variable `FACTORY_CODE=on` (D-R4-2) |
| What turns it off? | Delete the variable or set it to `off`. Triage keeps running. `/factory pause` stops both |
| Who builds and tests? | The coder job on a hosted Linux runner, then the repo's own CI on the pull request (D-R4-6) |
| Who pushes? | A job that holds only the push App's token and never runs a model or the changed code (D-R4-7) |
| What stops a bad path? | A gate on the raw diff inside the push job, before any write (D-R4-8) |
| When is a change called ready? | CI is green, the reviewer passed it, and every numbered criterion is met or handed to a person to check (D-R4-20) |
| Who merges? | A person, through the merge queue. The person also closes the issue |
| How many tries? | One build and at most two fix rounds per label. Adding the label again continues the same pull request |

## Findings

| # | Finding | Handled in |
|---|---|---|
| F1 | The donor has an implementer route (`cpp-implementer`, `branch.mjs`, `apply.mjs`), but its push has no path check, its prompts call `gh` and assume Unreal, and pilot mode posts no claim. Turning it on needs about ten edits to donor files that are close to the 700-line cap and that the parallel work also edits | D-R4-1 |
| F2 | `policy.json` `pilot.enabled` unlocks every donor pilot command at once, not only code writing | D-R4-2 |
| F3 | The two factory Environments (`factory-app`, `factory-inference`) have no deployment branch rule, and `factory-push` will have none (read from the API, 2026-12-21). Any branch that can run a workflow can ask for their secrets | Accepted by the owner (R4-C6), [threat T10](worknotes/threat-model.md#accepted-risk-any-branch-can-use-the-factory-environments) |
| F4 | `main` has two rulesets: no force-push or deletion, and pull request plus required checks plus merge queue. No other branch or tag is protected | [threat model](worknotes/threat-model.md) |
| F5 | `test.yml` runs only quick jobs on a pull request unless it carries `full-ci`, and it has no `labeled` trigger. A label added after opening does nothing until the next push or reopen | D-R4-6 |
| F6 | `factory/*` branches already go to GitHub-hosted runners in pull request CI. Merge-queue runs use the self-hosted colo pool, so factory code reaches the colo only after a person queues it | [threat model](worknotes/threat-model.md) |
| F7 | `issues` events run in the default branch's cache scope. A hostile build could poison the cache that `main` restores | D-R4-9 |
| F8 | The Claude CLI can keep its credentials out of Bash (`CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1`). The docs say so. Tried on the pinned 2.1.353 in a container on 2026-12-22: it works when bubblewrap can start, and it also changes the permission mode (F22) | R4-16b, UAT P1 |
| F9 | The model's Bash tool stops at 10 minutes by default. A workspace build takes longer than that on a cold cache | D-R4-9 |
| F10 | A test bans the "workflow finished" trigger in every workflow, and D-SC7 bans `always()` and `failure()` in factory conditions. So a crashed run cannot clean up after itself in the usual ways | D-R4-10 |
| F11 | `factory-inference.yml` stops triage at 45 minutes; `factory.md` says 120. No ledger decision lowers it. This does not touch the code lane | R4-C10 |
| F12 | The merge queue is the first place the changed code meets `main` as it is now. The pull request CI tests the merge with `main` at push time | UAT C5 |
| F13 | Six workspace crates do not build on Linux: `cimmeria-app`, `content-editor`, `scene-editor`, `client-telemetry`, `client-patches`, `lab` | [Rust, seeds and Windows](#rust-seeds-and-windows) |
| F14 | Nested `CLAUDE.md`, `AGENTS.md` and `.claude/` folders steer an agent that works in that folder. There are none today, so a rule that names only the root files would let the factory add one | D-R4-8 |
| F15 | The outcome never reads the reviewer's answers on the acceptance criteria. A review that says "pass" and "criterion not met" gives `ready` | D-R4-20, R4-24 to R4-27 |
| F16 | A bug with no reproduction, no expected behaviour and no criteria is admitted: the bug form reports gaps, and nothing reads them | R4-30 |
| F17 | `lane.json` takes packets and bugs, but all five pilot issues are chores | D-R4-3, R4-31 |
| F18 | Material is lost between steps: approver comments on a first build, the triage result, the coder's open questions and facts, and what the last review asked for | R4-25, R4-28, R4-32, the [stage contract](work-packets-w6.md#stage-contract) |
| F19 | The donor's `spec-writer`, `architect`, `decompose.mjs` and `routes.mjs` cannot be switched on as they are: their schemas have no criterion numbers or sources, `decompose` files child issues that our own form check refuses, and the routes sit behind the donor's pilot switch | D-R4-24 |
| F20 | The hosted image leaves program folders open to every user outside the three that `lockdown.sh` closes. The likely one is `/usr/lib/jvm`, which `/usr/bin/java` links into. The check that caught it named no path, and it did not look at the folders above a link's target | D-R4-26, R4-50 |
| F22 | With `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1` the pinned CLI ignores `--dangerously-skip-permissions`, prints a warning, and refuses every tool that is not allowed by name. The lane named none, so its coder could run almost no command and write no file. The probe's text also named the model token, and the real model refused that task twice out of twice. The scrub removes a `DATABASE_URL` that holds a password from the coder's shell. F21 is R4-51's | D-R4-28, R4-52 |
| F27 | A pause or lane-off set during a run did not stop its later jobs (run 51127321129) | D-R4-33, R4-60 to R4-65 |
| F28 | The `outcome` job lacked `pull-requests: write`, so no first round could finish (run 51113047117) | D-R4-35, R4-59 |
| F29 | Triage drops every duplicate verdict, because its plan includes a label and a close that triage may not do | No packet yet |

## How planning works

```mermaid
flowchart LR
  L["Approver adds factory:plan"] --> A["admit<br/>first App"]
  A --> R["research<br/>model, read only"] --> PR["post the research<br/>first App"]
  PR --> C["criteria<br/>model, read only"] --> PC["post the criteria<br/>first App"]
  PC --> P["plan<br/>model, read only"] --> PP["post the plan<br/>first App"]
  PP --> H["Person reads the plan"]
  H -->|"adds factory:build"| B["The build starts"]
  H -->|"changes the issue, adds factory:plan"| A
```

Each stage writes a record with the hashes of everything it read, and its own hash is in the comment. The build reads the three records back from the comments and refuses when one was edited, when they do not belong together, or when the issue changed since. A stage that has a question for a person stops there. What each step reads, writes and posts is in the [stage contract](work-packets-w6.md#stage-contract).

## How a run works

A build starts from the approved plan.

```mermaid
flowchart LR
  L["Approver adds factory:build"] --> A["admit<br/>first App"]
  A --> C["code<br/>model token only"]
  C --> P["push<br/>second App only"]
  P --> PR["pr<br/>first App"]
  PR --> R["review<br/>model token only"]
  PR --> CI["wait for CI<br/>read only"]
  R --> O["outcome<br/>first App"]
  CI --> O
  O -->|"changes needed, at most twice"| C
  O -->|"review passed and CI green"| H["Person reviews and queues"]
```

| Job | Environment | Credential it holds | Runs changed code? |
|---|---|---|---|
| `admit` | `factory-app` | first App: issues write, actions read | no |
| `code` | `factory-inference` | model token | **yes**, as an unprivileged user |
| `push` | `factory-push` (new) | second App: contents write | no |
| `pr` | `factory-app` | first App: issues write, pull requests write | no |
| `review` | `factory-inference` | model token | it can, as an unprivileged user |
| `ci-wait` | none | the workflow token, read only | no |
| `outcome` and the two stop notes | `factory-app` | first App: issues write | no |

Jobs pass data as artifacts of the same run. One caller workflow calls a round workflow up to three times. Round 0 builds; rounds 1 and 2 fix. A round starts only when the one before it ended in `changes`.

## Decisions

"Proposed" means the architect's default: it goes ahead unless the owner vetoes it.

| ID | Decision | Status | Reason, and what was rejected |
|---|---|---|---|
| D-R4-1 | The code lane is new code in `factory/cimmeria/code/` and new `factory-code*.yml` workflows. It reuses the policy, form, path-parsing, executor and validation helpers. It does not turn on the donor's implementer route | Proposed | F1. It also leaves only docs, workflow tests and one allowlist row in common with the parallel work. Rejected: activating the donor route |
| D-R4-2 | The lane has its own two keys: `enabled` in `factory/cimmeria/code/lane.json` and the repo variable `FACTORY_CODE`. `FACTORY_MODE` stays `triage` and `pilot.enabled` stays `false` | Proposed | F2. Turning the lane off cannot disturb triage. This replaces the "pilot mode" wording of the activation matrix |
| D-R4-3 | A build starts when an approver adds `factory:build` to an issue that has `factory:opt-in`, a complete packet, bug or chore form, and a finished plan (D-R4-19). Nothing starts by itself | Decided (owner, R4-C3; chores and the plan added 2026-12-21) | Each run is a person's choice while the lane is new. Rejected for now: starting straight after triage |
| D-R4-4 | One open factory pull request per issue. Adding the label again continues it: new `main`, the old change, and all approvers' comments. After a merge, the label starts a new one | Proposed | "One issue may turn into multiple PRs" (D-FW38) still holds, one after another |
| D-R4-5 | Live runs are found by asking GitHub whether the recorded run is still going, not by claim age or label generation | Proposed | See [Label bypass](#label-bypass-of-live-claims) |
| D-R4-6 | CI on the pull request is the proof, not the coder's word. The lane adds `full-ci`, then closes and reopens the pull request once so CI sees the label | Decided (owner, R4-C4) | F5. The coder cannot change `.github/`, so it cannot weaken the check |
| D-R4-7 | The coder hands over a patch. The push job rebuilds the tree from it with Git plumbing, and creates blobs, tree, commit and branch through the GitHub API. Every SHA GitHub returns must equal the one computed locally | Proposed | No working tree, hooks, filters or Git credential in the job that holds write access. Rejected: a Git bundle and `git push` |
| D-R4-8 | The path gate runs on the raw diff in the push job. The list is a new `protected.json`; `paths.json` is not changed | Proposed; the protected list is decided (owner, R4-C2) | Editing `paths.json` voids triage approvals in flight. See [Protected paths](#protected-paths) |
| D-R4-9 | The model runs as a separate Linux user with no sudo, no Docker socket and no view of the runner's processes. Factory jobs restore the Rust cache and never save it. Bash commands may run for 60 minutes | Proposed | F7, F8, F9. The job stops if any isolation check fails |
| D-R4-10 | A scheduled sweep every 30 minutes marks a dead run's status comment as stopped | Proposed | F10. Rejected: `always()` and the banned trigger |
| D-R4-11 | The coder's repo rules come from a factory-owned file that is put in the prompt | Proposed | See [How the coder gets the rules](#how-the-coder-gets-the-repo-rules) |
| D-R4-12 | For the coder and reviewer, a permission denial is counted and reported; it no longer voids the run. Triage is unchanged | Decided (owner, R4-C5) | See [D-FW50 revisited](#d-fw50-revisited) |
| D-R4-13 | Limits: 1 run at a time, 120 minutes and 120 turns for the coder, 2 fix rounds, attempt 1 only. The first three pull requests are at most 10 files and 300 lines. 2026-12-22 owner: line cap raised to 500 (files stay 10) to build #2403; R4-C7 final caps still open. 2026-12-23 owner: file and line caps suspended to measure real change sizes; R4-C7 open. | Proposed; later caps R4-C7 | R4-2 and D-FW38. All live in `lane.json`, so a change is a reviewed diff |
| D-R4-14 | Implementer: Sonnet, high effort. Reviewer: Sonnet, medium effort | Decided (D-FW43) | Set in `lane.json`, not in repo variables |
| D-R4-15 | Hosted runs get no MCP servers, no lab and no game client. An issue that needs them stops with `blocked` | Proposed | R4-6, R4-7 and R4-8 wait for a later campaign |
| D-R4-16 | The factory never queues, merges, approves or closes a pull request for good | Decided (owner: a person queues) | The only close is the one-second close and reopen of D-R4-6 |
| D-R4-17 | Planning has its own label, `factory:plan`, and its own switch, `plan.enabled` in `lane.json`. `FACTORY_CODE` and the pause cover it too | Proposed (R4-C13) | Rejected for now: planning every triaged issue by itself, which spends tokens on issues nobody has chosen |
| D-R4-18 | Every stage writes a record: what it read (hashes), its verdict and its data. The research, criteria and plan records are posted whole, in readable form and as JSON, with a SHA-256 in the comment. A later step accepts one only if the bot wrote it, nobody edited it and it renders again to the same text | Decided (owner: every stage posts its result); the format is proposed | The issue is the only store that lasts longer than a run's artifacts and that a person can read. Rejected: hidden state, or a file in the repo |
| D-R4-19 | Adding `factory:build` after the plan was posted approves that plan, by its hash. An edit to the issue, or a newer planning run, cancels it. A plan is good for 14 days; a continuation keeps its plan | Decided (owner: a person approves the plan); the way to approve is proposed (R4-C14) | One action, checked against GitHub's own label event. Rejected: a typed command, which is a second way to do the same thing |
| D-R4-20 | Acceptance criteria get numbers. Planning may add some, but cannot change or drop the author's. The reviewer answers `met`, `not_met` or `cannot_check` for each; a missing answer counts as not met. `ready` needs none unmet. `cannot_check` goes on a list for the person | Decided (owner: number and enforce) | F15 |
| D-R4-21 | An issue is refused when it is a thin bug, has a `needs-spec`, `needs-info` or `duplicate` label, has an open question, or depends on an open issue | Decided (owner: reject thin bugs); the labels and dependencies are proposed | F16 |
| D-R4-22 | A plan over the size limit is posted, but cannot be built. A person splits the issue. 2026-12-23 owner: file and line caps suspended to measure real change sizes; R4-C7 open. | Proposed (R4-C15) | Rejected for now: the factory files child issues by itself |
| D-R4-23 | A factory pull request says `Refs`, never `Closes`. The person closes the issue | Proposed (R4-C16) | The pull request is written before the review, so it cannot know what a person still has to check |
| D-R4-24 | The planning models can only read: `Read`, `Grep` and `Glob`. The donor's spec and architect code is a design source, not switched on. Its `topoOrder` and our own form, hash and executor helpers are imported | Proposed | F19. With no shell, a hostile issue has much less to work with |
| D-R4-25 | Verify, CI Doctor, automatic updates and the lab are not needed for turn-on | Decided (owner), and the architect agrees | Full CI, enforced criteria, the plan approval and a person's review cover the first pull requests. What only a running game can show ends up on the person's list (`cannot_check`) |
| D-R4-26 | The lockdown closes every file and folder open to everyone under `/usr`, `/opt`, `/etc` and the runner's home, and checks the runner's real `PATH` through every link. Every check runs and names the rule and path that failed, never a value; the script then stops | Proposed | F20. Rejected: a clean `PATH` for `coder` only, because later runner steps use the real one; and adding `/usr/lib/jvm` to the list, because the next image can open another folder |
| D-R4-28 | The lane names the tools a model may use: `Bash`, plus edits in its own work folder for the coder; `Bash` only for the reviewer; nothing for the planning stages. The scrub and the skip flag both stay. A probe prints why it failed, as words from a fixed list and numbers | Proposed | F22. D-FW27 is kept, so no owner decision changes. Rejected: turning the scrub off, because a command can then find the token name in the CLI's process; and `Edit`, `Write` or `Read` with no path, because that opens every file of the user. D-R4-27 is R4-51's |
| D-R4-33 | Code and plan lane writes re-read `FACTORY_PAUSED`, `FACTORY_CODE` and `FACTORY_MODE` live before each write, in `codeClient`, and fail closed. Supersedes D-FW12 for writers | Built (#2452, triage in #2451) | Rejected: a check job before `push`, which leaves a gap; `/factory pause` cancelling runs, which misses a variable set by hand |
| D-R4-34 | A live stop writes nothing. The sweep corrects the status comment after resume. The one exception: the `pr` job may reopen a pull request it has just closed | Built (#2452) | A pause must stop every write, and must not leave a pull request closed |
| D-R4-35 | App-token permissions are pinned exactly, computed from the client's rows where there are any | Built (#2450) | The old test checked only a maximum, so a missing permission passed |

## Protected paths

All patterns are case-insensitive regular expressions on the repo path. Renames are read as a delete plus an add, so both ends are checked.

The gate refuses both lists below.

**Owner's list.** The nested forms (`(^|/)`) are the architect's reading of the same rule (F14).

```text
^factory/
^plugins/
^\.github/
(^|/)\.claude/
(^|/)CLAUDE(\.local)?\.md$
(^|/)AGENTS(\.override)?\.md$
```

**Six extra groups.** The owner added the first five on 2026-12-21 (R4-C2) and the release and image-scan files on 2026-12-22 (R4-C12). A person can still change these files. On 2026-12-22 the owner ruled that `tools/extract_tests.py` and `tools/crate-graph/` stay editable by the factory: an accepted risk, with pull request review as the control.

| Group | Pattern | Why it matters |
|---|---|---|
| Copies of the agent setup | `^\.agents/`, `^\.codex/`, `^\.opencode/`, `(^\|/)\.mcp(\.[^/]*)?\.json(\.example)?$`, `^\.templates/`, `^\.coderabbit\.yaml$` | They steer other agents. `.agents/skills/` is generated from `.claude/skills/` |
| Written agent rules | `^docs/agents/`, `^TESTING\.md$` | The coder and every other agent are told to follow them |
| Tools that CI runs with a secret | `^tools/(ci-runners\|docs-gen)/` | `ci-runners` runs beside a runner token; `docs-gen` runs with a deploy key that can write to `main` |
| Files that decide what CI checks | `^tools/(build-lane\|agent-skills\|main-red)/`, `^tools/(test-live-db\|live-db-schema-load)\.sh$`, `^package(-lock)?\.json$`, `^\.nvmrc$`, `^\.config/`, `(^\|/)\.cargo/`, `(^\|/)rust-toolchain(\.toml)?$`, `(^\|/)\.gitattributes$`, `^\.gitmodules$`, `(^\|/)\.?codecov\.ya?ml$`, `(^\|/)\.?clippy\.toml$` | A change here can make a red check green, or run at build time |
| Kept out by existing repo rules | `^db/scripts/`, `^external/`, `^game/`, `^releases?/` | No migrations; `external/` and `game/` are not in Git |
| Release and image-scan files | `^tools/launcher-release/`, `^docker/`, `^tools/container-smoke\.sh$`, `^\.trivyignore$`, `^crates/launcher[^/]*/desktop/tools/stage-helper\.py$`, `^crates/launcher[^/]*/(.+/)?examples/release_feed\.rs$` | They run in jobs that hold the launcher signing key or can publish, or they hide scan findings |

Four patterns also cover the other names and places from which the same tool reads the same file (`rust-toolchain`, `.clippy.toml`, `.codecov.yml`, a nested `.cargo/`). That is the architect's reading of the group, like the nested forms above (R4-02 ruling, 2026-12-21).

The list is in three places: here, in `protected.json` ([R4-02](work-packets.md#r4-02-the-path-and-size-gate)) and in the coder's rules ([R4-04](work-packets.md#r4-04-the-agents-the-rules-file-and-the-schemas)). A test in R4-07 compares the last two.

Not protected, on purpose: `Cargo.toml`, `Cargo.lock`, `build.rs`, `db/resources/`, `db/sgw/`, and every crate, including auth, wire and launcher crates, apart from the two launcher files in the sixth group. The security-relevant ones show under "Sensitive files" when touched (the `sensitive` list in R4-02). So do the rest of `tools/`, a Trivy configuration file and the markdownlint settings (R4-C12). Launcher source, its Cargo manifests and its build scripts still run in the release build, and the launcher engine is linked into the tool that receives the update signing key, so a merged launcher change can still affect a release. The review of the pull request is the control there. The standing rule that new opcodes, wire crypto and client UI need a maintainer is unchanged: the coder must stop with `blocked` and list the question.

The gate also refuses: a binary file, a symlink, a submodule, a mode change, a new executable, an empty change, a change over the size cap, and a path that is not plain ASCII or that Windows would read as another name.

## How the coder gets the repo rules

Factory runs use `--setting-sources user`, so no `CLAUDE.md`, hook or repo setting loads (D-FW63). The rules arrive in three factory-owned layers, all inside protected folders:

1. **`plugins/cimmeria-factory/agents/rust-implementer.md`**: the role. What to return, when to stop as `blocked`.
2. **`plugins/cimmeria-factory/rules/coding.md`**: the repo rules, rewritten for this runner. The full text is in [R4-04](work-packets.md#r4-04-the-agents-the-rules-file-and-the-schemas). The prompt builder reads it from the factory's own copy, outside the workspace, so the change being written cannot edit the rules of its own run.
3. **Pointers** to `docs/agents/rules-and-gotchas.md`, `TESTING.md` and `docs/agents/doc-update-map.md` for detail. These are files on `main` that a person approved.

A test checks that every file the rules cite exists. The doc-update map gets a row: a change to the rules in `CLAUDE.md` also updates `coding.md`.

What changes from the Windows rules:

| Rule for people and local agents | On the factory runner |
|---|---|
| Every cargo call goes through the build lane | Plain `cargo`. The lane shares one machine between agents; here there is one agent |
| PowerShell, never Bash | Bash |
| `live-db-test.ps1` | `tools/test-live-db.sh`, or `cargo nextest` with the `DATABASE_URL` that is already set |
| Ship with `ship.ps1` | The coder never commits or pushes |
| Agent memory goes in `.claude/agent-memory/` | Not possible (protected). Facts go in the `facts` field and appear in the pull request |
| Files under `docs/` are CRLF | The same |

Packet text that says "through the build lane" means the same cargo command, run directly.

## Rust, seeds and Windows

- **Setup** copies the hosted part of `test.yml`: pinned toolchain, clang, mold, nextest, Recast 1.6.0, and a Postgres 17.9 service with schema and seeds loaded. The Rust cache is restored, not saved.
- **Live-DB tests and seeds** work in the coder job. A seed change goes in `db/resources/`; the coder reloads the test database and runs the guard test.
- **Six crates do not build on Linux** (F13). The coder may edit them but cannot compile them. It must say so, and the Windows pull request workflows check them. An issue whose main change is in one of them is a poor pilot.
- **Windows-only scripts** (`.ps1`, `setup.ps1`) are in the same position: `bootstrap-lint` and `build-lane-scripts` check them on Windows.
- **Client and lab checks** are not available (D-R4-15).

## Cost and run time

Measured from recent runs:

| What | Time |
|---|---|
| Quick pull request CI | 1 to 3 minutes |
| Full CI on hosted runners (a Dependabot pull request) | 14 minutes; the build and test job took 10.5 |
| Full merge-queue run | about 18 minutes; the build and test job took 12.7 |
| Triage run | 0.5 to 4.7 minutes |

Planning adds three short model runs, each with a 30-minute limit. Not measured: how long those take, how long the coder takes, how many tokens it uses, and how a build does on a runner that shares its time with a model. The hard limits are 120 minutes for a coder job, 60 for a review and 60 for the CI wait. The pilot records the real figures ([UAT](worknotes/uat.md#what-to-record)).

- **Money:** the repository is public, so hosted minutes are free. The model runs on the subscription, so the cost is its usage limit, shared with everyone who uses that account. When the limit is hit, the run stops and says so.
- **One extra short job:** adding `factory:build` also starts the triage dispatcher, which refuses the label before it calls GitHub.
- **Capacity:** the organisation has 20 hosted jobs at once. A build holds 1 or 2 of them, plus those its pull request CI needs. With one run at a time this is not a concern. Read the figures again before raising `maxRuns`.

## D-FW50 revisited

D-FW50 voids a run when the model's result lists one or more permission denials. For a triage run that is right: the run is short, and a denial meant the model had not seen what it needed. C12 found the cause, a repo hook, and D-FW63 removed it.

For a coding run it is wrong. The run is long, a denied command is often followed by a working one, and the result is checked three more times: the path gate, CI and a second model.

**Decided (D-R4-12, owner, 2026-12-21):** the coder and the reviewer keep their result. The number and shape of the denials go into `run.json` and the pull request body. Every other D-FW50 check stays: an error result, a missing result and a wrong subtype still void the run. If a denied command left the work incomplete, the coder must say `blocked`.

## Label bypass of live claims

In triage, removing and re-adding `factory:opt-in` starts a new run even while an older one is alive, because claims are read per label generation. D-FW69 (on the `r3-followups` branch) keeps that on purpose: it is the documented recovery, and the cost is one extra triage run.

The code lane cannot accept that. Two coders on one branch would waste hours and could overwrite each other. So its status comment records the run id, and admission asks GitHub about that run:

| The recorded run | Admission |
|---|---|
| Still queued or running | Refuse: "already building", with a link |
| Finished, for any reason | Start. No waiting for a claim to expire |
| Cannot be read | Refuse, and say to try again |

Recovery is therefore as quick as in triage. As a second line, the push job refuses when the branch is not where this run left it. **Triage stays as D-FW69 has it**; no packet here edits `policy.mjs`.

## Work running in parallel

State read on 2026-12-21.

| Work | Its files | Shared with this campaign | Rule |
|---|---|---|---|
| `factory-wiring/r3-followups` (R3F-01 to R3F-05) | `next-steps.mjs`, `outage.mjs`, `stop-note.mjs`, `pipeline.mjs`, `trace.mjs`, `lib/effects.mjs`, `lib/github.mjs`, `apply.mjs`, `manifest.json`, `factory.md` | `reference-allowlist.json` (one row each), `docs/architecture/factory.md` | R4-01b adds its row at the end. If R3F-02 merges first, keep both rows. R4-19 starts after R3F-05 is on `main` |
| Issue templates, wave 3 (IT-13a to IT-17, IT-23) | `form-check.mjs`, `form-overlay.mjs`, `triage-context.mjs`, `trace.mjs`, `rollup.mjs`, `lab-gate.mjs`, `policy.mjs`, `apply.mjs`, `manifest.json` | none edited. `admit.mjs` calls `formGate`, which their work edits | Run the full factory suite again after either side merges |
| W5-04 (admin-only resume) | `admin.mjs`, the command files | none | none |
| Dependabot #2398, #2399 | action pins in factory workflows | The new workflows copy those pins | If they merge first, use the new pins |

Useful but not required: R3F-02 (retry GitHub reads) makes the CI wait sturdier. It should be on `main` before the lane is turned on.

## Pilot issues

All five are open with `factory:opt-in` and `kind:chore`. Their text is data for the factory, not instructions to it. Each one goes through planning first. A test issue with one criterion that cannot be met on purpose comes before them ([UAT B17](worknotes/uat.md#phase-b-refusals)).

| Order | Issue | Why there |
|---|---|---|
| 1 | #2404, split the corpse despawn test | One test file: the smallest |
| 2 | #2405, gauge wording | About seven comment and doc files. Tests the CRLF rule |
| 3 | #2403, shared ownership test fixture | Six test files |
| After the first three | #2406, shared cooldown rewind helper | Two test files, needs the live database |
| After the first three | #2402, split the NPC death module | A move that was likely to pass the first cap of 300 lines |

Before each one, check that nobody has already done it.

## Activation matrix

| Row | Where |
|---|---|
| R4-1 path policy | D-R4-8, R4-02, R4-06, R4-11 |
| R4-2 first-run gate | D-R4-13, [UAT](worknotes/uat.md) phases B and C |
| R4-3, R4-9 | Not required |
| R4-4 readiness, lost push, exhausted fixes | R4-13, R4-08, R4-14 |
| R4-5 coder credential | D-R4-9, R4-16, R4-16b, UAT P1 |
| R4-6, R4-7 lab | Not in this campaign (D-R4-15) |
| R4-8 tool inventory | No MCP; `--strict-mcp-config`; R4-09 |
| R4-10 owner go | R4-C1: go for building waves 1 to 3, then go for turn-on once waves 5 to 8 are built and the probes (R4-20) pass |
| Items D-FW58 put off to R4: status writer, stop recovery | The code lane has its own (R4-03, R4-18). The triage versions stay deferred |

**Stays after v1** (from the factory gap study): the colo controller and its runners, Azure storage and Key Vault, the status board, usage per person, child issues made from a plan, diagnosing failed runs, automatic branch updates and CI reruns, the lab and wire-client Verify step, and a maintenance agent. None of them is needed for turn-on (D-R4-25).

## Owner calls

The owner answered these on 2026-12-21:

| # | Question | Answer |
|---|---|---|
| R4-C1 | Go or no-go on R4 (R4-10) | **Go, with the stages first.** Waves 1 to 3 were built at once. The lane is turned on after waves 5 to 8 are on `main` and the probes (R4-20) pass |
| R4-C2 | Protect the extra files? | **All five groups** |
| R4-C3 | What starts a build? | **A `factory:build` label** |
| R4-C6 | Limit the factory Environments to `main`? | **No, leave them open to any branch.** This is against the recommendation. The risk is recorded in the [threat model](worknotes/threat-model.md#accepted-risk-any-branch-can-use-the-factory-environments) |
| R4-C4 | Full CI on every factory pull request? | **Yes** |
| R4-C5 | Keep a coding run that had a permission denial? | **Yes, and report it** |
| R4-C17 | Give the push App `cimmeria-factory-push` "Variables: Read-only"? (2026-12-22) | **Done.** Repository variables are not secrets, and the App gains no write |

The rest are open. None of them blocks waves 5 to 8: everything merges switched off and is built to the recommendation, so another answer means a follow-up packet. R4-C13 to R4-C16 are cheapest to change before wave 7 starts.

| # | Question | Options | Recommendation |
|---|---|---|---|
| R4-C7 | Size caps after the first three pull requests. 2026-12-22 owner: line cap raised to 500 (files stay 10) to build #2403; R4-C7 final caps still open. 2026-12-23 owner: file and line caps suspended to measure real change sizes; R4-C7 open. | (a) 30 files and 1,500 lines. (b) Stay at 10 and 500. (c) No cap | **(a)**, then review it after ten pull requests |
| R4-C8 | Stop the push App from creating tags and other branches with a ruleset? | (a) Not now. (b) Add tag and branch rulesets with a bypass for people and release jobs | **(a)**. A wrong bypass list would break releases. The job's own code allows only its one branch |
| R4-C9 | CodeRabbit on factory pull requests | (a) Leave it as it is; its comments are not fed back. (b) Turn it off for `factory/*`. (c) Feed them into the fix rounds | **(a)** |
| R4-C10 | Triage time limit: 45 minutes in the workflow, 120 in the docs | (a) Correct the docs to 45. (b) Raise the workflow | **(a)**. The longest triage run read took 4.7 minutes |
| R4-C11 | Lab and client work for the factory (R4-6, R4-7) | (a) A later campaign. (b) Add it here | **(a)** |
| R4-C12 | May the factory change the release and image-scan files? Release jobs that hold the launcher signing key or can publish run `tools/launcher-release/`, `docker/` and `tools/container-smoke.sh` after a merge, and `.trivyignore` hides scan findings | (a) Refuse those four. (b) Refuse all of `tools/` and `docker/`, and the scan and lint settings. (c) Allow them and list them in the pull request, as built now | **(a), widened on 2026-12-22** (R4-58). The factory may not edit `tools/launcher-release/`, `docker/`, `tools/container-smoke.sh`, `.trivyignore`, `crates/launcher/desktop/tools/stage-helper.py` or `crates/launcher/desktop/engine/examples/release_feed.rs`. A person can still change them |
| R4-C13 | What starts planning? | (a) An approver adds `factory:plan`. (b) It starts by itself after triage, for every opted-in issue with a good form | **(a)** for now. Every run is a choice while the figures are unknown. (b) is a small change later |
| R4-C14 | How does a person approve a plan? | (a) By adding `factory:build` after the plan is posted. (b) By a comment such as `/factory approve`, and then the label | **(a)**. One action, tied to the plan's hash |
| R4-C15 | What happens when a plan is bigger than one pull request may be? | (a) It stops, and a person splits the issue with the plan's parts as a guide. (b) The factory files one child issue for each part | **(a)** for the pilot. (b) is the next step once the plans prove good |
| R4-C16 | Who closes the issue after the merge? | (a) A person, after checking the list. (b) The merge does it by itself when no item is left for a person | **(a)**. (b) needs one more write permission in the last job |

## Packets

Waves 1 to 3 and 5 to 8 each ship as **one pull request** from an integration branch, in order. All of it merges switched off. Wave 9 is live work with the owner, plus R4-50 and R4-52, which each ship as their own pull request. Waves 5 to 8 have 26 packets; the order inside each wave is at the top of its file, and the general rules are in [wave 5](work-packets-w5.md#dispatch-rules-for-waves-5-to-8). "Security" means a second, read-only review by `network-security-auth`.

| Packet | Wave | What | Agent | Status | Depends on |
|---|---|---|---|---|---|
| [R4-01](work-packets.md#r4-01-the-lane-switch) | 1 | Lane switch, limits, stop texts | packet-coder | Done | - |
| [R4-01b](work-packets.md#r4-01b-the-per-job-client) | 1 | Per-job GitHub client | packet-coder | Done | - |
| [R4-02](work-packets.md#r4-02-the-path-and-size-gate) | 1 | Path and size gate | packet-coder | Done | - |
| [R4-03](work-packets.md#r4-03-the-status-comment) | 1 | Status comment | packet-coder | Done | - |
| [R4-04](work-packets.md#r4-04-the-agents-the-rules-file-and-the-schemas) | 1 | Agents, rules file, schemas | packet-coder | Done | - |
| [R4-05](work-packets.md#r4-05-denials-and-the-coders-environment) | 1 | Denials, model environment | packet-coder | Done | - |
| [R4-06](work-packets.md#r4-06-from-patch-to-tree) | 1 | Patch to tree | packet-coder | Done | - |
| [R4-07](work-packets-w2.md#r4-07-the-brief-and-the-prompts) | 2 | Brief and prompts | packet-coder | Done | R4-02, R4-04 |
| [R4-08](work-packets-w2.md#r4-08-admission) | 2 | Admission | packet-coder | Done | R4-01, R4-01b, R4-03, R4-07 |
| [R4-09](work-packets-w2.md#r4-09-the-model-runner) | 2 | Model runner | packet-coder | Done | R4-01, R4-04, R4-05, R4-07 |
| [R4-10](work-packets-w2.md#r4-10-the-workspace) | 2 | Workspace: prepare and collect | packet-coder | Done | R4-01, R4-06 |
| [R4-11](work-packets-w2.md#r4-11-the-push) | 2 | Push | packet-coder | Done | R4-01, R4-01b, R4-02, R4-06 |
| [R4-12](work-packets-w2.md#r4-12-the-pull-request) | 2 | Pull request | packet-coder | Done | R4-01, R4-01b, R4-03 |
| [R4-13](work-packets-w2.md#r4-13-waiting-for-ci) | 2 | CI wait | packet-coder | Done | R4-01, R4-01b |
| [R4-14](work-packets-w2.md#r4-14-outcome-stop-notes-and-the-sweep) | 2 | Outcome, stop notes, sweep | packet-coder | Done | R4-01, R4-01b, R4-03 |
| [R4-15](work-packets-w3.md#r4-15-the-whole-chain-offline) | 3 | Whole chain, offline test | packet-coder | Done | wave 2 |
| [R4-16](work-packets-w3.md#r4-16-runner-setup-and-isolation) | 3 | Runner setup and isolation | packet-coder | Done | wave 2 |
| [R4-16b](work-packets-w3.md#r4-16b-the-probe-workflow) | 3 | Probe workflow | packet-coder | Done | R4-16 |
| [R4-17](work-packets-w3.md#r4-17-the-round-workflow) | 3 | Round workflow | packet-coder | Done | R4-16b |
| [R4-18](work-packets-w3.md#r4-18-the-caller-and-the-sweep-workflow) | 3 | Caller and sweep workflows | packet-coder | Done | R4-17 |
| [R4-19](work-packets-w3.md#r4-19-docs) | 3 | Docs | documentation-writer | Done | R4-18, R3F-05 |
| [R4-24](work-packets-w5.md#r4-24-number-the-acceptance-criteria) | 5 | Number and grade the criteria | packet-coder | Done | wave 3 |
| [R4-25](work-packets-w5.md#r4-25-brief-version-2) | 5 | Brief version 2, with comments | packet-coder | Done | R4-24 |
| [R4-26](work-packets-w5.md#r4-26-the-reviewer-answers-by-number) | 5 | Review by criterion number | packet-coder | Done | wave 3 |
| [R4-27](work-packets-w5.md#r4-27-an-unmet-criterion-is-never-ready) | 5 | Unmet is never ready | packet-coder, security | Done | R4-24, R4-25, R4-26 |
| [R4-28](work-packets-w5.md#r4-28-give-both-models-what-they-were-missing) | 5 | Prompts with all the material | packet-coder, security | Done | R4-25 |
| [R4-29](work-packets-w5.md#r4-29-the-coders-proof-in-the-pull-request) | 5 | Proof in the pull request | packet-coder | Done | R4-25, R4-26 |
| [R4-30](work-packets-w6.md#r4-30-refuse-work-that-is-not-ready) | 6 | Refuse thin and blocked issues | packet-coder, security | Done | wave 5 |
| [R4-31](work-packets-w6.md#r4-31-admission-uses-the-gate-and-takes-chores) | 6 | Shared label gate, chores | packet-coder, security | Done | R4-30 |
| [R4-32](work-packets-w6.md#r4-32-the-reviewer-sees-the-last-round) | 6 | Last findings to the reviewer | packet-coder, security | Done | wave 5 |
| [R4-33](work-packets-w6.md#r4-33-the-stage-record) | 6 | Stage record and hash | packet-coder, security | Done | wave 5 |
| [R4-34](work-packets-w6.md#r4-34-the-planning-switch-and-its-status-comment) | 6 | Planning switch, stops, status | packet-coder | Done | wave 5 |
| [R4-35](work-packets-w6.md#r4-35-the-three-stage-agents) | 6 | Three read-only agents, schemas | packet-coder, security | Done | wave 5 |
| [R4-36](work-packets-w7.md#r4-36-check-what-each-model-stage-says) | 7 | Check each stage's output | packet-coder | Done | wave 6 |
| [R4-37](work-packets-w7.md#r4-37-the-stage-prompts) | 7 | Stage prompts | packet-coder, security | Done | wave 6 |
| [R4-38](work-packets-w7.md#r4-38-start-a-planning-run) | 7 | Planning admission | packet-coder, security | Done | wave 6 |
| [R4-39](work-packets-w7.md#r4-39-run-one-planning-model) | 7 | Planning runner | packet-coder, security | Done | R4-37 |
| [R4-40](work-packets-w7.md#r4-40-post-a-stages-result) | 7 | Post a stage's result | packet-coder, security | Done | R4-36, R4-38, R4-39 |
| [R4-41](work-packets-w7.md#r4-41-correct-a-dead-planning-run) | 7 | Planning sweep | packet-coder, security | Done | R4-38 |
| [R4-42](work-packets-w8.md#r4-42-the-planning-workflow) | 8 | Planning workflow | packet-coder, security | Done | wave 7 |
| [R4-43](work-packets-w8.md#r4-43-is-there-an-approved-plan) | 8 | Read back the approved plan | packet-coder, security | Done | wave 7 |
| [R4-44](work-packets-w8.md#r4-44-no-build-without-it) | 8 | No build without a plan | packet-coder, security | Done | R4-43 |
| [R4-45](work-packets-w8.md#r4-45-the-plan-reaches-the-coder-the-reviewer-and-the-pull-request) | 8 | Plan in prompts and pull request | packet-coder, security | Done | R4-44, R4-46 |
| [R4-46](work-packets-w8.md#r4-46-record-what-each-run-read) | 8 | Hashes of what each run read | packet-coder, security | Done | wave 7 |
| [R4-47](work-packets-w8.md#r4-47-the-whole-chain-offline) | 8 | Plan to build, offline test | packet-coder | Done | R4-42, R4-45 |
| [R4-48](work-packets-w8.md#r4-48-a-planning-probe) | 8 | Planning probe | packet-coder, security | Done | R4-42 |
| [R4-49](work-packets-w8.md#r4-49-document-the-planning-lane) | 8 | Docs | documentation-writer | Done | R4-45 |
| [R4-50](work-packets-w9.md#r4-50-close-every-open-program-folder-and-name-what-a-check-found) | 9 | Lockdown: close open folders, say why | packet-coder, security | Done (#2428) | wave 8 on `main` |
| [R4-52](work-packets-w9.md#r4-52-let-the-coders-model-use-its-tools-and-say-why-a-probe-failed) | 9 | Allow the coder's tools under the scrub, say why a probe failed | packet-coder, security | Done (#2430) | R4-50 on `main` (done) |
| R4-58 | 9 | Block the release and image-scan files (R4-C12, widened) | packet-coder | Done (#2435) | none |
| R4-59 | 9 | `outcome` permission; every App token pinned exactly | packet-coder | Done (#2450) | R4-21 |
| R4-60 | 9 | The live switch check | packet-coder | Done (#2450) | R4-59 |
| R4-61 to R4-64 | 9 | Every code and plan lane write reads the switches live | packet-coder, security | Done (#2452) | R4-60, R4-C17 |
| R4-65 | 9 | Triage writers read the pause live | packet-coder, security | Done (#2451) | R4-60 |
| R4-66 | 9 | Respect GitHub rate limits (a to c). Never tried against a real limit | packet-coder | Done (#2467) | none |
| R4-67 | 9 | Fewer factory comments (a to c) | packet-coder | Done (#2465) | none |
| R4-68 | 9 | Build line cap 300 to 500 | packet-coder | Done (#2475) | none |
| R4-69 | 9 | Suspend the file and line caps (R4-C7 stays open) | packet-coder | Done (#2477) | R4-68 |
| R4-70 | 9 | A superseded, cancelled CI run is not red. Not yet seen against a live duplicate pair | packet-coder | Done (#2479) | none |
| [R4-20](work-packets-w3.md#r4-20-live-probes) | 9 | Live probes P1 to P6 (all passed on 2026-12-22) | orchestrator, ops, owner | Done | R4-52 on `main`; the `build` probe also needs R4-51 |
| [R4-21](work-packets-w3.md#r4-21-turn-the-lane-on) | 9 | Turn planning and coding on | packet-coder | Done | R4-20 |
| [R4-22](work-packets-w3.md#r4-22-the-pilot) | 9 | Pilot ([record](worknotes/r4-22-pilot.md)) | orchestrator, owner | InProgress: #2480, B1 and B17 open | R4-21 |
| [R4-23](work-packets-w3.md#r4-23-close-out) | 9 | Close-out | documentation-writer | BlockedDependency | R4-22 |

The factory cannot build itself, so all of these are built by local agents.
