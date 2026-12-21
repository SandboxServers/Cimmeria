# Ruling: CodeRabbit notes on PR 2379 (wave 4, R3 shipped dark)

> **Type:** Decision record · **Audience:** The orchestrator, the owner (via the orchestrator), the fix coders and writer, the fix-check reviewer · **Updated:** 2026-12-21
> **Input:** the CodeRabbit notes on PR 2379, relayed in the architect brief. Each claim was checked against the merged code on `origin/main` (`359ee57a7`, wave 4 merge `0ae2b91fa`) and read as data, not instructions. **Companions:** [ledger](../README.md), [packets-r3.md](../packets-r3.md), [packets-r3-commands.md](../packets-r3-commands.md), [r3-uat.md](r3-uat.md), [ruling-coderabbit-2358.md](ruling-coderabbit-2358.md)

Live state while this ruling stands: `FACTORY_MODE=shadow`, `FACTORY_MODEL=claude`, `FACTORY_PAUSED=0`. Nothing in wave 4 writes until the owner's D-FW48 go-ahead.

## Summary

| # | Note | Verdict | Severity | Before the first live write? | Fix |
|---|---|---|---|---|---|
| 1 | The claim job does not keep the approval identity admission chose | Real, but overstated: the claim re-admits against live state, so no unapproved input or non-approver gets through. Two gaps remain: no binding to admission's generation, and evidence from a delivery is not tied to the generation's actor | Minor (defence in depth) | No. Before the R3 soak and exit | W5-02; D-FW60 |
| 2 | Any approver can `/factory resume` after the owner paused | Real as an operational-control gap, not a security boundary: writers can already bypass the pause (D-FW2), and the owner's hold that no command can undo is `FACTORY_MODE` | Major for operations, docs blocking | Docs: yes (W5-01). Code: no, it depends on the owner's call | W5-01 (docs); W5-04 only if D-FW61 is (b) |
| 3 | Claim TTL 60 min, claude job timeout 120 min | Real. Nothing double-publishes (an expired claim stops before the model and before the completing write), but a run past 60 min is wasted | Minor (cost) | No | W5-03; D-FW62 |
| 4 | Rollback to `shadow` while `FACTORY_PAUSED=1` leaves shadow inference off | The code is right; the docs are wrong | Doc bug | Yes (W5-01) | W5-01 |
| 5 | A successor claim cannot reuse the effects result after expiry | By design: FR-33.5 recovery is one fresh model call. Item 3's fix makes expiry rarer | None | No | None |
| 6 | The command commits the pause separately from the notices | Deliberate: the safety write comes first, notices are best effort, a reply always follows | None | No | None |
| 7 | activation-matrix R3-2 says "fencing epoch on every write" is settled | Real, doc only: what ships is a lease plus a generation check before each write. GitHub has no server-side fence | Doc nit | No (carried in W5-01) | W5-01 |
| 8 | packets-r3-commands names the guard-helper module wrongly | Real: it is `factory/cimmeria/workflow-guards.mjs` | Doc nit | No (carried in W5-01) | W5-01 |
| 9 | r3-uat C9 has no manual path without the variables token | Real | Doc bug | Yes | W5-01 |
| 10 | r3-uat C13 does not say to apply the opt-in label | Real | Doc bug | Yes | W5-01 |
| 11 | factory.md does not separate command writes from triage writes | Real: line 20 predates the claim job, the label hold and the command workflow | Doc bug | Yes | W5-01 |
| 12 | pipeline.test does not check the completed claim's fields | Real: the D-FW49 test only checks that a PATCH happened | Minor (test) | No | W5-03 |

**Blocking before the first live write:** W5-01, a docs-only packet. No code is blocking.

**Owner decision:** D-FW61 (who may resume). The architect recommends (b), admin-only resume. It is not needed for the canary, because the owner holds the stronger hold (`FACTORY_MODE`) and W5-01 documents it.

## Verification

### 1. Claim identity (Major in the note)

What admission picks. `admit()` (`factory/cimmeria/policy.mjs` lines 114-197) takes the generation from `approvalState` (`factory/cimmeria/lifecycle.mjs` lines 15-25): the **last** `labeled` event for the opt-in label, as `{id, createdAt, actor}`. It then checks `approverOk(generation.actor)` (a live collaborator-permission read, never the event sender), the claims for that generation, a closed issue, and `approvalEvidence(...)` against the live `inputHash`. `routeGate` (`factory/cimmeria/entry.mjs` lines 14-32) stamps `generation`, `approval`, `claim` and `recover` onto the wake.

What the claim job reads. `factory-claim.yml` takes no inputs. Its route step runs `node factory/cli.mjs route` on the same event payload, without `FACTORY_CLAIM_BY_JOB`, so `admit()` runs again from scratch against live state, and `postClaim` writes the generation and input of that second admission (`entry.mjs` line 59). `cimmeria-factory.yml` line 87 gates the claim job on `needs.admission.outputs.count == '1'` only; admission's wake is never passed on.

What that means:

- A non-approver, a demoted approver, an unapproved body or an unapproved title cannot get a claim: every check is repeated live, and a failure is a refusal (fail closed).
- After the claim, the wake carries the claim's generation. `run-gate.mjs` (ownership and expiry before the model), `preModelCheck` and `checkApproval` (`factory/cimmeria/approval.mjs` line 76, `STALE_APPROVAL` "approval generation changed after route") and `terminalCheck` in `pipeline.mjs` all compare that generation with the live one. A relabel after the claim stops the run.
- **Gap (a), no binding.** If the label is removed and approver B adds it again between admission and claim, the claim admits generation G2 under B, while admission's log and summary show G1 under A. Both are approved, but the audit trail names the wrong approver for the run. This is the substitution window the note describes. It cannot let an unapproved actor through.
- **Gap (b), cross-generation evidence.** This predates wave 4. `approvalEvidence` (`approval.mjs` lines 54-65) accepts any `labeled` opt-in delivery, or an `opened` delivery that carries the label, as evidence for whatever generation is live. A delayed delivery, or a workflow re-run from the Actions tab (which replays the old payload), whose body and title hash happens to match the live text is accepted for a later generation made by someone else. Example: A labels with body X (G1); the body becomes Y; B relabels (G2) after reading Y; the body goes back to X; a re-run of G1's delivery is admitted under G2 although B approved Y. It is narrow and needs approvers to edit, but it is real.
- On the canary (a locked issue that only the owner labels and edits) neither gap can occur. Both matter once write collaborators label real issues in the soak.

Ruling: real, Minor, not blocking for the canary. Fix before the R3 soak and exit: W5-02 (D-FW60).

### 2. Any approver can resume (Major in the note)

`factory-command.yml` lets OWNER, MEMBER and COLLABORATOR comments through; `command-run.mjs` line 41 applies `approverOk(COMMENT_AUTHOR)` with `approverRoles` = `admin`, `maintain`, `write` (D-FW55), then sets `FACTORY_PAUSED` to `1` for `pause` and `0` for `resume` (lines 51-82). Nothing tells an owner pause apart from an approver pause, so a writer can resume after the owner paused.

Why it is not a security boundary:

- A write collaborator can already bypass the pause: they can push a branch workflow that uses the `factory-app` Environment, and the mode and pause gates do not apply to it (D-FW2, an accepted residual). An owner-only resume does not close that.
- `FACTORY_MODE` is out of reach of every command: `command-client.mjs` allows only a PATCH whose body is exactly `{name:'FACTORY_PAUSED', value:'0'|'1'}`. So `FACTORY_MODE=shadow` (no writes) or `FACTORY_MODE=off` (nothing runs, the command workflow included) is an owner hold that no approver command can undo.
- D-FW46 gave write collaborators the pause and D-FW55 made writers approvers; both were relayed as owner-vetoable. Neither ledger entry names resume. factory.md line 398 says "start runs and pause the factory" and leaves resume out, so the risk was never stated to the owner.

Why it still matters: the documented emergency stop (r3-uat § 5 stop conditions, factory.md line 400) says `FACTORY_PAUSED=1`. An owner who follows those docs and then expects the pause to hold can be undone by one writer comment, and the factory resumes without the owner knowing. That is an operational-control gap and, today, a doc gap.

Options, for D-FW61:

- **(a) Accept and document.** Any approver pauses and resumes; the owner's hold is `FACTORY_MODE`. W5-01 alone.
- **(b) Admin-only resume (recommended).** Any approver can pause (fast stop, the D-FW46 intent); resume needs the `admin` role. A refused resume gets a visible reply. W5-04, small, no policy change. It makes "the owner paused" hold against writers while `FACTORY_MODE` stays the hard hold.
- **(c) A separate emergency-hold variable.** A second gate on every job, a new variable the owner must manage, and every workflow and wiring test touched. Not recommended: `FACTORY_MODE` already is that hold.

Ruling: real as an operational issue. W5-01 (blocking) documents that the owner's hold is `FACTORY_MODE`. The code change waits for D-FW61 and is not needed for the canary.

### 3. Claim TTL 60 min, job 120 min

`expiry` in `claim.mjs` sets `exp = at + policy.claim.ttlMinutes` (60). The claude job in `factory-inference.yml` (line 94) has `timeout-minutes: 120` (line 97), pinned by `wiring-inference.test.mjs` line 88. `run-gate.mjs` stops an expired claim before the model, and `terminalCheck` refuses the completing PATCH after expiry, so a long run publishes nothing twice. It only wastes model time and leaves an Interrupted generation that FR-33.5 recovers with one fresh call.

Raising the TTL changes `policy.json`, which changes the policy version and voids live approvals (rule 7 of wave 4). Lowering the job timeout does neither. D-FW62 (architect): the claude job timeout becomes 45 minutes, leaving about 15 minutes of the lease for the claim job, queueing and effects. Real Haiku triage runs take minutes, so the live shadow path is not at risk. W5-03.

### 4. Rollback to shadow while paused

The dispatcher's shadow `inference` gate (`cimmeria-factory.yml` line 72) needs `FACTORY_PAUSED == '0'`, and in `shadow` `/factory resume` is a dry run (`command-run.mjs` lines 58-61). So `FACTORY_MODE=shadow` with `FACTORY_PAUSED=1` runs admission only. r3-uat.md line 100 ("the shadow pair comes back") and factory.md line 400 do not say this. The code is right; W5-01 fixes the docs.

### 5. Successor claim and the effects result

A successor claim after expiry is a new attempt (FR-33.5) with one fresh model call. The expired attempt's result is not reused, on purpose: it was produced under a lease that ran out, and reusing it would publish without ownership. Not a defect.

### 6. Pause write before notices

`command-run.mjs` PATCHes `FACTORY_PAUSED` (line 79), then posts up to 30 notices, each in its own try (lines 84-98), then always replies (line 99). Nothing can be made atomic across GitHub writes. Putting the safety write first and keeping notices best effort is the right order. Not a defect; accepted.

### 7 to 12. Doc and test threads

- **7.** `docs/analysis/factory-replacement/worknotes/activation-matrix.md` line 78 marks R3-2 ("A fencing epoch checked on every write, and serialized runs per issue") as settled by D-FW47. What ships is a lease (claim expiry) plus a generation and ownership check before each write, and per-issue concurrency groups. A write sent in the last seconds of a lease can still land: GitHub has no compare-and-set on comments. Reword it so it does not overclaim.
- **8.** `packets-r3-commands.md` line 272 names `factory/tests/cimmeria/workflow-guards.mjs`; the module is `factory/cimmeria/workflow-guards.mjs` (`wiring-command.test.mjs` imports `'../../cimmeria/workflow-guards.mjs'`).
- **9.** r3-uat C9 (line 73) has no branch for the case without the variables token, while C7 does. Without the token both resume comments get the "an owner sets `FACTORY_PAUSED=0` by hand" reply and a red run (`command-run.mjs` lines 62-66), so "already" is never seen.
- **10.** r3-uat C13 (line 77) opens the labels issue but never says to apply the opt-in label, so nothing would run.
- **11.** factory.md line 20 says triage publishes "labels first, then the triage comment". Under wave 4 the claim job posts the claim comment, effects post the triage comment by completing the claim, labels are held until `FACTORY_TRIAGE_LABELS=1` (D-FW49), and the command workflow writes `FACTORY_PAUSED`, notices and replies in both triage and (as a dry run) shadow.
- **12.** `pipeline.test.mjs` lines 249-260 check only that a PATCH to `/issues/comments/` happened. A regression that completed the claim with the wrong state, agent or generation would pass.

## Decisions

- **D-FW60 (architect): the claim binds to admission's generation, and delivery evidence binds to the generation's actor.** The claim job receives admission's wake and refuses with `STALE_APPROVAL` when its own admission picks a different generation or input hash, or when the wake is absent or unreadable (fail closed). `approvalEvidence` accepts a `labeled` or `opened` delivery only when its sender is the generation's actor (case-insensitive). Claim-input evidence is unchanged. Every current fixture has sender equal to actor, so no golden should change. Packet W5-02.
- **D-FW61 (owner): who may run `/factory resume`.** `BlockedDecision`. Options (a) accept and document, (b) admin-only resume, (c) a separate emergency-hold variable. **Recommendation: (b).** Until the owner decides, W5-01's docs make `FACTORY_MODE` the owner's hold. If (b), dispatch W5-04; if (a), nothing more; (c) needs a fresh architect pass.
- **D-FW62 (architect): the claude inference job timeout is 45 minutes, not 120.** The claim TTL stays 60 minutes, so `policy.json` and live approvals are untouched. Packet W5-03.

The orchestrator adds D-FW60 to D-FW62 to the ledger's decisions list with the W5 packets. D-FW27 is untouched.

## Packets

One wave, W5. **W5-01 is blocking** and ships before the owner's D-FW48 go-ahead. W5-02 and W5-03 ship before the R3 soak and exit. W5-04 waits for D-FW61. Ship as **one PR per packet** in the order W5-01, W5-03, W5-02, then W5-04 if dispatched (W5-01 can merge alone; W5-03 edits a line of r3-uat.md that W5-01 leaves alone; W5-02 and W5-04 touch separate code). Each packet is one packet-coder run of about 40k working tokens, with one packet-reviewer pass; the fix-check reviewer reads W5-01 against this note.

### Rules every W5 packet carries

1. Edit only the files your packet names. Anything else returns `blocked reason=scope <file>`.
2. `Host: windows`. PowerShell 7 only, never Bash. Begin every shell call with `Set-Location <worktree>;`. Never run `cargo`; no Rust is touched. Run checks in the foreground and commit as soon as they pass.
3. `factory/**` and `.github/**` are LF; `docs/**` is CRLF. Check a doc after editing: `(([IO.File]::ReadAllText('<abs path>')) -split "`r`n" | Where-Object { $_ -match "`n" }).Count` must be `0`. Code files: soft cap 500 lines, hard cap 700.
4. Tests are `node:test` files under `factory/tests/cimmeria/` using the existing helpers. `factory/tests/setup.mjs` turns off the network. Restore every `process.env` key you set, in `finally`. Run one file with `node --test --import ./factory/tests/setup.mjs <file>`.
5. The commit body names the test that fails when the change is reverted, and says why.
6. No change to `policy.json`, `CODES`, the trace goldens or `factory/upstream/manifest.json`. If a golden or trace test fails, stop and return `blocked reason=golden <test>`.
7. Workflows: a literal `runs-on: ubuntu-latest`, every `uses:` pinned to a 40-hex SHA, `persist-credentials: false`, no `${{` inside a `run:` line, never `secrets: inherit`, no new trigger. After editing a workflow: `python -c "import sys,yaml; yaml.safe_load(open(sys.argv[1], encoding='utf-8'))" <file>` and `python -m unittest discover -s tools/ci-runners -p "test_workflow_policy.py"`.
8. Never change a GitHub setting, variable, label, secret or Environment; never run a `gh` write; never push, never `git stash`, never `git worktree prune`. No login, IP or credential in any file; never write the bot login in a doc (point to the `FACTORY_BOT_LOGIN` line in `factory-admission.yml`).
9. `npm run test:factory` stays at 0 failures. A failure in a file you did not touch returns `blocked reason=conflict <test>`. The reference scan refuses the text `client(` outside its allowlist and the word `authorization` outside `factory/lib/github.mjs` and tests.
10. Commit with explicit paths. Trailers: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_015Wz3WhYcKj3JMefK5GHCXr`. Return `<packet> <done|blocked|failed> <sha|-> <report-path>`.

### W5-01: the R3 docs the owner follows (blocking)

- **Agent:** documentation-writer or packet-coder. **Size:** S. **Host:** windows. **Worktree:** a fresh one off `origin/main`.
- **Files:** `docs/analysis/factory-wiring/worknotes/r3-uat.md`; `docs/architecture/factory.md`; `docs/analysis/factory-replacement/worknotes/activation-matrix.md`; `docs/analysis/factory-wiring/packets-r3-commands.md`. Nothing else.
- **Rules:** 1, 2, 3, 8, 10. No code, no test change.
- **Steps:**
  1. `r3-uat.md` C9 (line 73), the "Must show" cell becomes:

     > **With the variables token:** first, `FACTORY_PAUSED` reads `0`, each other open opt-in issue gets one `resumed` notice, and the canary gets the reply `Done: FACTORY_PAUSED is now 0`; second, the reply `FACTORY_PAUSED is already 0; nothing changed.` **Without it:** both comments get the reply that an owner sets `FACTORY_PAUSED=0` by hand and both runs are red (exit 1); the owner sets it by hand.

     Keep the "Must not show" cell.
  2. `r3-uat.md` C13 (line 77), the "Steps" cell becomes:

     > The owner sets `FACTORY_MODE=triage` and `FACTORY_TRIAGE_LABELS=1`, then opens a locked `[R3 UAT] labels` issue and applies the opt-in label
  3. `r3-uat.md` § 5, the stop-conditions sentence (line 86) becomes:

     > **Stop conditions.** On any of these, the owner sets `FACTORY_MODE=shadow`, or `FACTORY_MODE=off` if a run must not start at all, and a reviewer reports. `FACTORY_PAUSED=1` is not an owner hold: any approver can undo it with `/factory resume` (D-FW61 is open).
  4. `r3-uat.md` § 5 Rollback, replace the three bullets (lines 100-102) with:
     - `FACTORY_MODE=shadow` stops every write from the next job on. The shadow pair (`inference`, `record`) comes back only while `FACTORY_PAUSED=0`; with `FACTORY_PAUSED=1` only admission runs. In `shadow`, `/factory resume` is a dry run, so the owner sets `FACTORY_PAUSED=0` by hand.
     - `FACTORY_PAUSED=1` stops new claims and model runs; admission records `PAUSED`. Any approver can set it back with `/factory resume`, so it is a quick stop, not a hold.
     - `FACTORY_MODE=off` skips everything, the command workflow included. No command can change `FACTORY_MODE`, so `shadow` and `off` are the owner's holds.
  5. `factory.md` line 20 becomes:

     > - `triage` publishes. The claim job posts the execution claim comment; effects post the triage comment by completing that claim; label changes are held until `FACTORY_TRIAGE_LABELS=1` (D-FW49). Separately, the command workflow (`/factory pause` and `/factory resume`, D-FW46) writes `FACTORY_PAUSED`, notices and replies in `triage`, and logs a dry run in `shadow`.
  6. `factory.md` line 398 becomes:

     > - **Write collaborators approve (D-FW55).** `approverRoles` is `admin`, `maintain` and `write`. A writer can therefore start runs, pause the factory and resume it, including after the owner paused (D-FW61 is open). The owner's hold is `FACTORY_MODE`, which no command can change.
  7. `factory.md` line 400 becomes:

     > - **Rollback.** `FACTORY_PAUSED=1` stops new jobs, and any approver can undo it with `/factory resume`. `FACTORY_MODE=shadow` stops writes from the next run; the shadow `inference` and `record` jobs run only while `FACTORY_PAUSED=0`. `FACTORY_MODE=off` stops everything. No command can change `FACTORY_MODE`, so it is the owner's hold. A running job can be cancelled in the Actions tab.
  8. `activation-matrix.md` line 78, the requirement cell stays; the status cell becomes:

     > R3. Met by D-FW47 as a lease, not a fence: claim expiry plus a generation and ownership check before each write, and per-issue concurrency. GitHub has no server-side fence, so a write sent in the last seconds of a lease is an accepted residual
  9. `packets-r3-commands.md` line 272: replace `factory/tests/cimmeria/workflow-guards.mjs` with `factory/cimmeria/workflow-guards.mjs`.
- **Checks:**
  1. `npx markdownlint-cli2 docs/analysis/factory-wiring/worknotes/r3-uat.md docs/architecture/factory.md docs/analysis/factory-replacement/worknotes/activation-matrix.md docs/analysis/factory-wiring/packets-r3-commands.md`
  2. `python tools/docs-gen/regen.py --check --skip-crate-graph`
  3. The bare-LF count (rule 3) is `0` for each of the four files.
  4. `git diff --stat` shows only the four files.
- **Commit:** `docs(factory): name FACTORY_MODE as the owner hold and fix the R3 UAT steps`. Body: docs only, no runtime behavior; no test applies.

### W5-02: bind the claim to admission's generation (D-FW60)

- **Agent:** packet-coder. **Size:** S. **Host:** windows. **Worktree:** a fresh one off `origin/main` after W5-01 merges.
- **Files:** `.github/workflows/factory-claim.yml`; `.github/workflows/cimmeria-factory.yml`; new `factory/cimmeria/claim-binding.mjs`; `factory/cimmeria/entry.mjs`; `factory/cimmeria/approval.mjs`; `factory/cimmeria/policy.mjs` (one call site); new `factory/tests/cimmeria/claim-binding.test.mjs`; `factory/tests/cimmeria/claim-by-job.test.mjs`; `factory/tests/cimmeria/approval.test.mjs`; `factory/tests/cimmeria/wiring-claim.test.mjs`; `factory/tests/cimmeria/wiring-dispatcher.test.mjs`. Nothing else.
- **Rules:** 1 to 10.
- **Steps:**
  1. `factory-claim.yml`: under `workflow_call:` add `inputs:` with `admitted:` (`type: string`, `required: true`, `description: admission's wake`). In the route step's `env:` add `FACTORY_CLAIM_JOB: '1'` and `FACTORY_ADMITTED_WAKE: ${{ inputs.admitted }}` (at the same indent as `FACTORY_MODE`). Do not add `FACTORY_CLAIM_BY_JOB`.
  2. `cimmeria-factory.yml`, job `claim`: add `with:` and `admitted: ${{ needs.admission.outputs.wake }}` (4 and 6 spaces, as the `inference` job's `with:` at line 75). Change nothing else.
  3. New `factory/cimmeria/claim-binding.mjs`, LF, under 60 lines: export `bindingRefusal(admittedJson, subject)`. Parse `admittedJson` as a JSON array (a parse failure, a non-array or an empty string returns the refusal). Find the entry whose `subject.type === 'issue'` and `subject.number === subject.number`. Return `null` when that entry's `subject.generation?.id === subject.generation?.id` and `subject.approval?.inputHash === subject.approval?.inputHash`, both non-empty. Otherwise return `{ code: 'STALE_APPROVAL', reason: 'approval generation changed after admission' }` (or `'admission wake missing'` when absent or unreadable).
  4. `entry.mjs`: import `bindingRefusal`. Right after `setSubject(admitted.subject);` (line 54) add: when `env.FACTORY_CLAIM_JOB === '1'`, compute `bindingRefusal(env.FACTORY_ADMITTED_WAKE, admitted.subject)`; if it is not null, `say` it and set `wake` to `[]`, `count` to `'0'` and `rejected` to its code, then return, exactly as the `!admitted.ok` branch does.
  5. `approval.mjs` `approvalEvidence`: add an optional `actor` to the argument object. When `actor` is a non-empty string, the `labeled` and `opened` branches return `null` unless `String(payload?.sender?.login ?? '').toLowerCase() === actor.toLowerCase()`. The claim branch is unchanged. Update the doc comment.
  6. `policy.mjs` line 193: pass `actor: state.generation.actor` to `approvalEvidence`. Nothing else in the file.
- **Tests:**
  1. `claim-binding.test.mjs`: matching wake gives `null`; another generation id, another input hash, another issue number, `''`, `'not json'` and `'[]'` each give `STALE_APPROVAL`.
  2. `claim-by-job.test.mjs`: add three cases using `routeCase`. (a) Run admission with `FACTORY_CLAIM_BY_JOB: '1'`, take `r.out.wake`, run again with `{ FACTORY_CLAIM_JOB: '1', FACTORY_ADMITTED_WAKE: wake }`: one write, a claim. (b) The same, with the wake's first `subject.generation.id` changed: no write, `out.rejected === 'STALE_APPROVAL'`. (c) `FACTORY_CLAIM_JOB: '1'` with no wake: no write, `STALE_APPROVAL`. Restore every env key in `finally` (`routeCase` passes `extraEnv` to `runEntry` only, so check it does not leak into `process.env`). Reverting step 4 makes (b) and (c) post a claim, so they fail.
  3. `approval.test.mjs`: a labeled delivery whose `sender.login` differs from `actor` gives `null`; the same login in another case gives the labeled evidence; a claim input wins whatever the sender. Reverting step 5 makes the first case return evidence, so it fails.
  4. `wiring-claim.test.mjs`: pin the `admitted` input (`required: true`) and the two env lines; keep the existing "no FACTORY_CLAIM_BY_JOB" test. `wiring-dispatcher.test.mjs`: pin the line `admitted: ${{ needs.admission.outputs.wake }}`, indented 6 spaces, in `jobBlock('claim')`.
- **Checks:** the two workflow checks of rule 7, each new and changed test file alone, then `npm run test:factory`.
- **Commit:** `fix(factory): bind the claim job to the generation admission chose (D-FW60)`.

### W5-03: inference timeout under the lease, and the completed-claim test (D-FW62)

- **Agent:** packet-coder. **Size:** S. **Host:** windows. **Worktree:** a fresh one off `origin/main` after W5-01 merges.
- **Files:** `.github/workflows/factory-inference.yml` (one line); `factory/tests/cimmeria/wiring-inference.test.mjs`; `factory/tests/cimmeria/pipeline.test.mjs`; `docs/analysis/factory-wiring/worknotes/r3-uat.md` (one line). Nothing else.
- **Rules:** 1 to 10. This changes the live shadow path's claude job; a Haiku triage run takes minutes, so 45 minutes is safe.
- **Steps:**
  1. `factory-inference.yml`, the claude job (line 97): `timeout-minutes: 120` becomes `timeout-minutes: 45`. Leave `--max-turns 120` and the fake job's `15`.
  2. `wiring-inference.test.mjs` line 88: assert `/timeout-minutes: 45/` on the claude job, and add an assertion that the claude job's minutes are below `policy.json` `claim.ttlMinutes` (read the file, do not hard-code 60).
  3. `pipeline.test.mjs`, the D-FW49 test (lines 249-260): take the PATCH to `/issues/comments/`, run `parseClaim` (from `../../cimmeria/claim.mjs`) on its body text, and assert `state === 'completed'`, `agent === 'triage'`, and `gen` and `input` equal to the subject's generation id and approval input hash (get the generation as the next test does, with `approvalState`; read `postClaim` and the marker in `claim.mjs` for the exact field names and value formats).
  4. `r3-uat.md` § 5 stop conditions (line 95): `more than 120 turns or 120 minutes in one run` becomes `more than 120 turns, or a claude job that hits its 45-minute timeout`.
- **Revert proof:** putting back `120` fails the new below-TTL assertion; completing the claim with another state or agent fails step 3's assertions.
- **Checks:** rule 7's workflow checks, rule 3's LF count on `r3-uat.md`, `npx markdownlint-cli2 docs/analysis/factory-wiring/worknotes/r3-uat.md`, each changed test alone, then `npm run test:factory`.
- **Commit:** `fix(factory): keep the claude job inside the claim lease (D-FW62)`.

### W5-04: admin-only resume (only if D-FW61 is (b))

- **Agent:** packet-coder. **Size:** S. **Host:** windows. **Worktree:** a fresh one off `origin/main` after the owner's call.
- **Files:** `factory/cimmeria/command.mjs`; `factory/cimmeria/command-run.mjs`; `factory/tests/cimmeria/command-run.test.mjs`; `factory/tests/cimmeria/command.test.mjs`; `docs/architecture/factory.md`; `docs/analysis/factory-wiring/worknotes/r3-uat.md`. Nothing else.
- **Rules:** 1 to 10. `policy.json` stays unchanged (rule 6): the resume roles are a code constant.
- **Steps:**
  1. `command.mjs`: export `RESUME_ROLES = ['admin']`, and add a reply kind `resume-refused` to `replyBody`: `Only a repository admin can resume the factory. FACTORY_PAUSED is unchanged.`
  2. `command-run.mjs`: after the unknown-verb check (line 50) and before the shadow dry run, when `cmd.verb === 'resume'`, read the author's permission with the same request `approverOk` uses and allow it only when `role_name` or `permission` is in `RESUME_ROLES`. Otherwise `say` `factory command: ${by} may pause but not resume`, `await reply('resume-refused')` (posts only in triage) and return `{ action: 'refused-resume', exit: 0 }`. A failed lookup is a refusal.
  3. `factory.md` line 398 and `r3-uat.md` § 5: say resume needs the admin role (D-FW61); `FACTORY_MODE` stays the owner's hold.
- **Tests:** `command-run.test.mjs`: in triage, a `write` author's `/factory resume` gets the `resume-refused` reply and no PATCH; an `admin` author's resume PATCHes `FACTORY_PAUSED=0`; a `write` author's `/factory pause` still PATCHes `1`; in shadow the refused resume writes nothing. `command.test.mjs`: the new reply text. Reverting step 2 makes the `write` resume PATCH, so that case fails.
- **Checks:** each changed test alone, rule 3's LF count and markdownlint on the two docs, `npm run test:factory`.
- **Commit:** `fix(factory): only an admin can resume the factory (D-FW61)`.

## Hand-off

The orchestrator relays D-FW61 to the owner with the recommendation, dispatches W5-01 before asking for the D-FW48 go-ahead, and adds D-FW60 to D-FW62 and the W5 packets to the ledger and RESUME.md. This note is committed on the local branch `docs/fw-r3-coderabbit-ruling` and is not pushed.
