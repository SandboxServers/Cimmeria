# FR-39 sign-off: the 92 skipped tests

Source: the `# SKIP` lines of `node --test --test-reporter=tap --import ./factory/tests/setup.mjs "factory/tests/**/*.test.mjs"` on Windows with Node 22.22.0, at the FR-39 head. Grouped by reason prefix (see [signoff.md](signoff.md), section "Skips by reason"). The list is a record of the run; it is not a registry.

## R3 (48)

- SkidPatrol.Factory.Workflow.IssueCommentIsSafe: the comment trigger is new comments only, and no run step interpolates comment text
- SkidPatrol.Factory.Docs.Describe: the factory docs and CLAUDE.md say how amendments work
- the agent job runs the checkpoint step best effort, uploads it for 30 days, and keeps it out of the general artifact
- the apply job downloads the checkpoint and posts its pointer after apply, before finalize; the pointer step reads its wake from env
- the docs-keeper agent and task prompts agree: factory/docs, the watermark, the off-limits folders, no cloud task
- docs/factory.md documents the docs batch with the real numbers
- a docs subject lands in the documented concurrency groups, and the agent job checks out full history of the default branch
- factory.yml keeps the weekly schedule and manual dispatch, with no workflow-level concurrency and one new job (ready, \#102)
- the hosted agent job holds a read-only token and a per-agent concurrency group; apply has its own group
- actionlint passes on the factory workflows when it is installed
- factory-reconcile.yml: scheduled, default-branch code, read-only scan, no workflow-level concurrency
- CLAUDE.md stays under 200 lines
- docs/factory.md states the three checks and the residual window (\#150)
- factory.yml has no workflow-level concurrency and no docs group cancels in progress
- roster, schemas, prompts and agent files agree
- the implementer prompts tell the agent when to set closes: false
- nit-sweeper is on the roster and its prompt file agrees with it
- report-failure classifies the failed logs and skips build.failed when one is an infrastructure signature
- the preflight disk floors in PowerShell match the constants in config.mjs
- Stage 0 runs before checkout in every self-hosted job (agent-windows, CI unreal, release package)
- agent-windows runs the preflight through run-preflight.ps1 before the lore sync, the model call and Mark start
- agent-windows passes the editor flag only to editor jobs (content-builder, verify, perf-sentinel)
- a corrupt checkout is cleaned, re-checked, and deleted last only if it is still corrupt
- a re-check that passes after the clean goes on on the same runner: no classification, and it is stamped cleaned
- the CI unreal job runs the preflight before any compile and exposes the Stage 0 or preflight failure as one output
- the CI unreal job probes the Lore dependency first, and a waiting PR skips the preflight (the wait is the probe's)
- the release job runs the preflight before packaging
- CI does not send build.failed when the runner failed its preflight, but a real harness failure still does
- register-runner.ps1 writes CIM_RUNNER_SLOT next to CIM_MCP_PORT for an editor runner
- the editor we started is stopped only after Mark start, so a job that failed earlier never stops one
- preflight.ps1 is read-only: it never starts, stops, kills or deletes anything
- only the run-preflight wrapper stops a process, and only at its hang limit
- clean-workspace.ps1 uses git clean -ffdx with the Lore binary excludes and refuses Lore and non-_work deletes
- clean-workspace.ps1 does nothing when the preflight text shows no corrupt workspace or git check
- the timing constants in config.mjs match the workflows and the preflight scripts
- every inline Stage 0 and preflight step in the workflows parses as PowerShell
- roster: line-reviewer is hosted Sonnet at medium and matches its frontmatter
- the ready job is keyed on the PR number, not the agent, and never cancels in progress
- the apply job stays keyed on the agent and does not cancel, so no apply in a burst is dropped
- the ready job waits for apply so it reads the statuses and comments apply wrote
- the reconcile cron avoids :00, :20 and :40 and keeps 20-minute spacing
- the reconcile workflow still has workflow_dispatch and no write permission on the scan job
- the cadence line runs in the scan job after the plan, never fails it, and reads only
- the route job keeps its permissions: no actions: write is added to it
- the watchdog is its own job beside route, holds actions: write only, and cannot fail the wake
- factory.yml dispatches factory.reconcile and never triggers on unlabeled (no loop)
- factory-reconcile.yml: no model call, scan job is read-only, only write job holds write scopes
- the failure message tells the author to push or reopen, because a description edit does not re-run the check

## HOST (18)

- a bundle commit with a symlink is refused
- a bundle commit with a new executable file is refused
- a bundle commit that changes a file mode is refused
- cmdRun resumes an identical pin: the branch is at the tip, run.json records resumed_from and the saved commits
- cmdRun restore-start (the \#85 fixture): run.json names the changed amendment and the prompt states the pin stays authoritative
- cmdRun with a PR head that moved: a fresh start, with the reason in checkpoint_skipped and HEAD untouched
- cmdRun refused by the contract: a fresh start, and the refusal is recorded in checkpoint_skipped
- cmdRun with no resolution file: a fresh start with empty resume fields
- cmdRun with the switch off: no review reads, run.json records a full review with no decision, no previous-review package in the prompt
- cmdRun with the switch on and a clean change since the record: an incremental package in the prompt, and run.json says so
- cmdRun with the switch on and no record: the round is full, with no package, and run.json says why
- cmdRun with --incremental false overrides a switch that is on: no review reads
- cmdRun with the switch on and a record forged by another author: the record is ignored, the round is full
- cmdRun with the switch on and a boundary path changed since the record: the round is full and says which trigger fired
- cmdRun with --audit-rate 1 and an incremental round: run.json has review_audit true
- cmdRun with --audit-rate 0 and an incremental round: review_audit is false
- cmdRun with an out-of-range --audit-rate falls back to the default rate (0): not audited
- cmdRun with --audit-rate 1 is never audited for a full round or with the switch off

## L4 (13)

- checkpoint-pointer posts the pointer through the API, with only reads and one comment write
- checkpoint-pointer with no manifest says so and writes nothing
- checkpoint-resolve writes its resolution file with reads only, and no label, comment or dispatch
- refuses a run id that is not numeric, before anything else
- refuses to run for a bot actor
- refuses a run whose outcome is not one a republish can fix
- refuses a run artifact that belongs to another run
- refuses an --agent that is not the run agent
- refuses a run that kept no result or bundle
- refuses a run with no wake record
- a stale head drops the result: disposition dropped with its reason, outcome stale, only the start comment is updated
- a normal apply records disposition applied and publish ok
- a publish that fails part-way records the failed ops, writes the scorecard, and rethrows the original error

## Skid-only (9)

- the design README roster lists docs-keeper as hosted and batch-triggered
- the repo milestone.json links the delivered M1 briefs, and each link names a brief in docs/milestones/M1
- the repo milestone.json reads as delivered: every linked brief is opened, and brief 08 (not yet opened) is not
- docs describe the milestone link step, and milestone.json keeps the keys other readers use
- a verify skipped by the route is recorded by the CLI as skipped: no model call, no capture driver
- a first capture turns the start comment into the evidence comment, publishes two images, and sets the status
- a new head edits the same evidence comment in place, removes the start comment, and drops the old head's images
- a skipped verify sets the status to Skipped with its reason and never touches the release
- no evidence sets an error status that says why, with no images and no evidence comment

## L1 (4)

- autofix is on by default for authorized authors and off with factory:no-autofix
- pull_request: subject carries autofix for an authorized author and noAutofix for the opt-out label
- the rollout is on at audit rate 0 until the sample is wired (\#165)
- cmdRun with no --incremental option follows the config switch (on): an incremental package
