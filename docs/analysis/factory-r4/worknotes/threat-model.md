# factory-r4: threat model

> **Type:** Explanation · **Audience:** The owner and security reviewers · **Updated:** 2026-12-21
> **Companions:** [ledger](../README.md), [packets](../work-packets.md), [UAT and rollback](uat.md)

This is a design. Nothing here has been tested live. The last column of the table says which probe or case will show it.

## What must stay safe

1. `main`, and what players and servers get from it.
2. The model token (a subscription login).
3. The two App keys.
4. The factory itself: its code, rules and workflows.
5. The colo runners.

## Who is trusted

| Party | Trust |
|---|---|
| The owner and approvers | Trusted. An approver starts every run and a person merges every change |
| Code on `main` | Trusted |
| Issue and comment text, even an approver's | Data. An approver has read the issue, but may have quoted someone else |
| The model's output: patch, result, review | Hostile. It is checked as if an attacker wrote it |
| The coder's workspace after the model has run | Hostile, including its `.git` folder and build scripts |
| CI logs of a factory pull request | Data. Changed code can print anything |

## Threats

| # | Threat | What stops it | What is left | Shown by |
|---|---|---|---|---|
| T1 | A stranger starts a build | Only an approver's label starts one, checked against the label event | An approver's account being taken over | UAT B1 |
| T2 | An issue is edited after an approver read it | Admission refuses an edit or rename after the label. The push checks the text again | A link in the issue whose target changes | UAT B2 |
| T3 | Text in an issue, a comment or a log tells the model to do something else | It is fenced as data. More important, the model holds nothing worth taking except its own token, and every result is gated | The model may still write bad code that looks fine. CI, the second model and the person must catch it | UAT A4 |
| T4 | The model, or code it builds, steals the model token | The CLI removes the token from the commands it runs and hides its process. The model has its own user, and cannot see the runner's processes | **The token is in the CLI's memory, and the runner can reach any host on the internet.** A flaw in the CLI's isolation would expose it. Blocking other hosts is not in this design | UAT A1 |
| T5 | The coder changes the factory, workflows, hooks or agent rules | The path gate, in another job, on the raw diff, with renames read as delete plus add, ignoring case. GitHub also refuses workflow changes from the push App | A file that steers agents or CI and is in neither list (the owner's, or the six extra groups of R4-C2 and R4-C12) | UAT B5, R4-02 tests |
| T6 | The coder tampers with the gate | The gate runs in the push job, from `main`'s code. That job runs no model, no changed code and no Git hook or filter | None known | R4-06, R4-11 tests |
| T7 | The coder's leftovers attack the job after the model stops | Its processes are killed. Git runs only as the coder's user. After the lockdown the runner's user runs no `cargo`, `rustc` or `rustup`, because `coder` owns the Rust homes the job environment then names. The export step copies plain files only, with no symlinks or hard links, and looks for credential shapes | A credential in a shape the check does not know | UAT A1, R4-10 tests |
| T8 | The build cache is poisoned, and `main` restores it later | Factory jobs never save the cache, and the coder's user cannot reach the runner's cache token | None known if A1 passes | UAT A1 |
| T9 | The push App's token does more than push | It exists only in the push job, for one job's length. The job's client allows only its one branch | **The token itself could create other branches and tags, or send a `repository_dispatch` event.** No workflow listens for that event today. `main`'s rulesets stop a push to it. R4-C8 asks about tag rules | UAT A2 |
| T10 | A person with push access runs a changed workflow to read a factory key | Nothing technical. The owner decided to leave the Environments open to any branch (R4-C6) | **Accepted risk**, [below](#accepted-risk-any-branch-can-use-the-factory-environments) | Not tested |
| T11 | Changed code runs in pull request CI with the repo's secrets | `factory/*` branches run on GitHub's own runners. `.github/` cannot change | Pull request workflows from this repo do get some secrets, for example `CODECOV_TOKEN`. A changed test could read one that its job is given | Accepted; the same is true for every contributor with a branch here |
| T12 | Changed code runs on the colo | Only after a person queues it | A person who queues without reading | UAT C, full human review |
| T13 | A malicious new dependency or build script | `Cargo.toml`, `Cargo.lock` and `build.rs` changes are listed as sensitive files in the pull request | A reader who misses it | UAT C |
| T14 | Two runs overwrite each other | One live run per issue, checked with GitHub. The push refuses if the branch moved, and never forces | None known | UAT B3 |
| T15 | A person pushes to the factory's branch during a run | The same check: the run stops and the person's commit stays | The person must add the label again | UAT B6 |
| T16 | The factory weakens a test to get green | The reviewer is told to look for it, and CI files are protected | A clever weakening. The person's review is the last check | UAT A4 |
| T17 | A runaway run uses up the subscription | One run at a time (admissions take turns, and each looks for a live run), 120 turns, two fix rounds, time limits, no reruns | Everyone who shares the account waits when the limit is hit. A live build whose issue is closed, or whose `factory:build` label is removed, is not counted, so another issue can start beside it | UAT, what to record |
| T18 | Model text in a pull request pings people, closes issues or fakes a status | One cleaning function for all model text; status comments count only from the bot | None known | R4-03 tests |
| T19 | Someone edits or forges a posted plan so that the coder builds something else | The build takes a stage comment only when the bot wrote it, GitHub shows no edit, the hash fits and the text renders again to the same characters. The three must belong to one run, and the newest one counts | Someone who can act as the first App can post a valid one (T10). A person still approves it by label | UAT B12, R4-33 and R4-43 tests |
| T20 | A hostile issue steers the research or the plan, and the coder follows the plan | The plan is data for the coder too. All of it is visible on the issue, the JSON included. Code checks that no author criterion is dropped and no protected path is planned. A person approves it | A person who approves without reading | UAT B14, B15, R4-36 tests |
| T21 | A planning model reads its own token and puts it in a comment | It has only `Read`, `Grep` and `Glob`, and the job has no App token. The output is searched for credential shapes before it leaves the job, and another job posts it | **`Read` can open files outside the repo, and may reach the environment of its own process. A token written in another form would pass the search and be public.** Triage has the same limit today. If probe A5 shows that the model can read it, planning stays off until that is closed | UAT A5 |
| T22 | An old plan is built on changed code | 14 days at most, and the issue text must be the same. The coder is told the plan's commit and must say where it left the plan | `main` can change in a day. The criteria, CI and the review are what decide | UAT B11 |

## Accepted risk: any branch can use the factory Environments

The owner decided on 2026-12-21 (R4-C6) to leave `factory-app`, `factory-inference` and `factory-push` open to every branch. The recommendation was to limit them to `main`.

- **Who can use it:** anyone who can push a branch with a workflow file to this repository, and anyone who takes over such an account or a token with that right. A pull request from a fork cannot.
- **How:** a changed workflow on that branch names a factory Environment and reads its secrets. No review or merge is needed.
- **What is exposed:** the model token and both App keys. The push App's key gives write access to the repository's contents. `main`'s rulesets still apply to it, but other branches and tags are open to it (T9).
- **What does not protect against it:** the `main` conditions in the factory's own workflows. They stop an accident, not a changed workflow.
- **What limits it:** the factory cannot do this by itself. The push App has no Workflows permission, and the path gate refuses `.github/`.
- **If it happens:** [If a key leaks](#if-a-key-leaks).
- **To undo the decision:** set "Selected branches and tags" to `main` on the three Environments. It needs no code change.

## Not known yet

- **The token scrub on the pinned CLI version.** In a container on 2026-12-22 a command saw neither the token nor the CLI's process, and nothing ran when bubblewrap could not start (R4-52). Nobody has shown it on a hosted runner yet. If probe A1 fails, the lane stays off.
- **Workflow files in a continuation.** When `main` has newer workflow files, the continuation commit contains them. GitHub may refuse it, because the push App has no Workflows permission. If so (UAT C4), the way out is to close the pull request, delete the branch and start again; a rule that does this by itself would be a new packet.
- **Hosted runner details.** The lockdown checks fail closed, so a change in GitHub's image stops the lane instead of opening it.

## If a key leaks

| Key | What to do |
|---|---|
| Push App | Suspend the App's installation, then revoke the key in the App's settings. Look for branches, tags and commits by the App since the run |
| First App | The same. Triage stops too |
| Model token | Sign the account out of that token and make a new one. Triage stops until it is replaced |

Then set `FACTORY_CODE` to `off`, and keep the run's logs.
