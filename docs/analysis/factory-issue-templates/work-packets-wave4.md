# Factory issue templates: wave 4 work packets

Ledger: [README.md](README.md). Design: [design.md](design.md) § 8. Contract: [contract.md](contract.md). Written 2026-12-21 against `origin/main` 088a6c7d5 (#2417, wave 3). Wave 4 writes the docs for what waves 1 to 3 shipped, plus one small code fix (IT-24, was FU-2).

> **Later ruling (D-IT24, 2026-12-22).** IT-14a, IT-14b, UAT U3 and every `lab-approval:` line this file plans are dropped. Ask-before-lab now has one exception, a declared dedicated lab runner ([README.md](README.md)).

## Dispatch rules (wave 4)

- **Base.** Cut every branch from `origin/main` 088a6c7d5 or later, or from the wave-4 tip where a packet says so. Never from local `main`.
- **Ship mode: one integration-branch PR.** Integration branch `factory-issue-templates/wave4`, worktree `fit-wave4`. `ops` merges each packet branch into it with `merge-noff.ps1`.
- **Start order.** IT-24, IT-18a, IT-19a, IT-19b and IT-20 together, once this file is committed. IT-18b from the wave-4 tip, once IT-24 and IT-18a are merged into it.
- **Merge order.** IT-24, IT-18a, IT-18b, IT-19a, IT-19b, IT-20. No file belongs to two packets. IT-19a and IT-19b link to the file IT-18a creates, so their links resolve only on the integrated tree: the wave review checks them there.
- **Merge hazard.** Factory-wiring worktrees (R3 and R4 packets) may edit `docs/architecture/factory.md`. `ops` brings `origin/main` into `fit-wave4` before IT-18b starts and again before the PR. A conflict in that file goes back to a fresh packet-coder, never to `ops`.
- **Return contract.** A packet-coder writes no report. It returns one line: `<packet> <done|blocked|failed> <commit-sha|-> -`, plus an optional `reason=<context|checks|spec|host|platform|tool>`.
- **Review pairing.** One packet-reviewer pass per packet, then the wave loop from `fit-wave4`. Add a parallel read-only `server-authority-enforcer` pass (notes `A<k>`) for IT-24 (a pause gate) and IT-20 (who may post an approval).
- **Ship gate.** Every packet loop `ship`, the wave loop `ship`, CI green. The PR body lists the doc-update-map rows touched (the Node factory row and the new issue-forms row), and says what has never run live (below).
- **FIND / WITH blocks.** Replace the exact text after `FIND:` and one space with the exact text after `WITH:` and one space, once. If the found text is not there exactly once, return `blocked` with `reason=spec` naming the step.
- **Generated blocks.** `docs/readme.md` counts go stale when a doc is added. `regen-docs.yml` rewrites them on `main` after the merge, and a stale block never fails a PR. No packet runs `regen.py` or edits a `<!-- gen:... -->` block.

### What no packet may claim

- **No lab gate exists.** IT-14a and IT-14b wait on W5-04 (`factory/cimmeria/admin.mjs`, not on `main`). `Lab usage`, `needs-lab-slot` and `lab-approval:` have no effect today.
- **The rollup has never run on GitHub** (no runs at 2026-12-22T01:46Z) and has never written anything: `FACTORY_ROLLUP` is unset. Only the owner sets it.
- **D-IT21 is open** (owner). Docs state today's behaviour, a child closed by its own author counts as done, and call the ruling open.
- **D-FW61 is open** in `factory.md` until W5-04 merges. Leave that wording alone.

## Wave 4

### IT-24: the notice honours a policy pause

- **Host:** windows. **Agent:** packet-coder. **Size:** about 12k tokens.
- **Worktree:** `fit-24`, branch `factory-issue-templates/it-24-notice-policy-pause`, from `origin/main`.
- **Depends:** nothing.
- **Files:** `factory/cimmeria/notice-run.mjs`, `factory/tests/cimmeria/notice-run.test.mjs`.
- **Problem:** `runNotice` checks only `FACTORY_PAUSED_SNAPSHOT`. A `paused: true` in `policy.json`, or `FACTORY_PAUSED=1` in the environment, stops every other writer but not the notice. `loadPolicy(env)` already returns both as `paused`.
- **Steps:**
  1. In `runNotice`, replace the line `if (env.FACTORY_PAUSED_SNAPSHOT !== '0') return out('skip-paused');` with:

     ```js
       const policy = loadPolicy(env);
       if (env.FACTORY_PAUSED_SNAPSHOT !== '0' || policy.paused) return out('skip-paused');
     ```

     The mode check stays above it, unchanged.
  2. In the `planNotice` call, replace `optInLabel: loadPolicy().optInLabel,` with `optInLabel: policy.optInLabel,`.
  3. In the test file, add this straight after the test named `paused snapshot 1: skip-paused, no calls`:

     ```js
     test('a policy pause gives skip-paused with no calls, although the snapshot is 0', async () => {
       const gh = stub({ issue: openIssue(INCOMPLETE_BODY) });
       const r = await runNotice({ env: env({ FACTORY_PAUSED: '1' }), gh, say: silent });
       assert.deepEqual(r, { action: 'skip-paused', exit: 0 });
       assert.equal(gh.calls.length, 0);
     });
     ```

- **Test type:** unit. **Revert proof:** remove `|| policy.paused`, run command 1, and see the new test fail with action `created`. Put it back.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-24;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/notice-run.test.mjs`
  2. `npm run test:factory`
- **Docs owed:** the pause wording in `factory.md`, done by IT-18b.
- **Commit:** `factory: the needs-info notice honours a policy pause (IT-24)`, then the attribution lines.
- **Rules:** (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` LF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`).

### IT-18a: the issue-forms architecture doc

- **Host:** windows. **Agent:** packet-coder. **Size:** about 30k tokens.
- **Worktree:** `fit-18a`, branch `factory-issue-templates/it-18a-forms-doc`, from `origin/main`.
- **Depends:** nothing.
- **Files:** `docs/architecture/factory-issue-forms.md` (new), `docs/readme.md` (two rows).
- **Steps:**
  1. Create `docs/architecture/factory-issue-forms.md` with exactly the text in the block below (without the outer fence).
  2. Convert it to CRLF: `$p='C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-18a\docs\architecture\factory-issue-forms.md'; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace "\r?\n", "`r`n"))`
  3. In `docs/readme.md`, under the heading `architecture/ -- Cimmeria Server Architecture`, add these two rows straight after the `build-system.md` row. Do not touch the `<!-- gen:... -->` counts.

     ```markdown
     | [factory.md](architecture/factory.md) | The Node event factory: modes, pause, approval, claims, workflows, credentials, rejection codes, upstream sync, and what has never run live | In progress |
     | [factory-issue-forms.md](architecture/factory-issue-forms.md) | The issue forms the factory parses: strict, soft and human forms, the needs-info notice, form facts, the kind override, and the wave and campaign rollup | In progress |
     ```

  4. Check the claims against the code. Each name in the doc must exist: grep `headShowsKind`, `overlayResult`, `formFacts`, `planNotice`, `verdictOf`, `FORM_REFUSALS` under `factory/cimmeria/`. If the code contradicts a sentence, return `blocked` with `reason=spec` naming the sentence. Do not reword it.

````markdown
# Factory issue forms

> **Type:** Explanation · **Audience:** contributors who file issues, and engineers who change the forms or the factory · **Updated:** 2026-12-21

The issue forms in [`.github/ISSUE_TEMPLATE/`](../../.github/ISSUE_TEMPLATE/) produce bodies the [Node factory](factory.md) can parse. An incomplete packet, research, docs or chore issue is refused before any model runs. This page says how a form is recognised, what is checked, what the factory posts, and how wave and campaign parents follow their children. The design record is in the [campaign ledger](../analysis/factory-issue-templates/README.md).

## The forms

Blank issues are off on the web form. An issue created with `gh` or the API can still have any body.

| Form | Mode | Kind | First field | Labels it applies | Issue type |
|---|---|---|---|---|---|
| packet | strict | from `Work kind` | Packet ID | none | Packet |
| research | strict | chore | Question | `question` | none |
| docs | strict | chore | Docs to change | `kind:chore`, `documentation` | none |
| chore | strict | chore | Chore | `kind:chore` | none |
| bug | soft | bug | What happened | `kind:bug` | Bug |
| decision | human | - | Decision needed | `ready-for-human` | none |
| campaign | human | - | Campaign slug | none | Campaign |
| wave | human | - | Wave number | none | Wave |

- **Strict:** any missing or bad required field refuses the issue. No model runs.
- **Soft:** nothing is refused. The gaps are listed and force `needs_spec`, so the spec-writer fills them. `What happened` is the only field the web form requires.
- **Human:** the factory never works on these. Admission refuses them with `UNSUPPORTED_KIND`.
- **Freeform:** a body no form matches. It is treated as soft, with one `template` gap, and is never refused for its shape.

No form applies `intake:untrusted` or `status:writing`. A maintainer can still set `intake:untrusted` by hand.

## Files

| Path | What it does |
|---|---|
| `factory/cimmeria/issue-forms.json` | The map from field labels to keys, with each form's mode, kind and required fields |
| `factory/cimmeria/sections.mjs` | Splits a body into `###` sections |
| `factory/cimmeria/form-check.mjs` | Identifies the form, validates it, and builds the form facts line |
| `factory/cimmeria/notice.mjs`, `notice-run.mjs` | The needs-info comment and its runner |
| `factory/cimmeria/triage-context.mjs` | Adds the form facts to the triage prompt |
| `factory/cimmeria/form-overlay.mjs` | Applies the form's kind and gaps to the triage result |
| `factory/cimmeria/rollup.mjs`, `rollup-run.mjs` | The parent rollup: pure logic, and its runner |
| `factory/cimmeria/form-skeleton.mjs` | Prints an empty body for one form: `node factory/cimmeria/form-skeleton.mjs <form>` |

A field label lives in both the form and the map. A Node drift test and the Python tests `test_forms.py` and `test_forms_worked.py` in `tools/campaign-issues/` fail when they disagree.

## How a form is recognised and checked

The form is chosen by issue type, then by the body's first `###` heading, then by any `###` heading that is some form's first field. No match means freeform.

Only `###` lines are headings. `#`, `##`, `####` and fenced lines are content, so a body written with `##` headings has no fields at all. The first section with a given heading wins; a repeat is reported as `duplicate`.

A field is empty when it is blank, `_No response_`, only HTML comments, or one of `none`, `n/a`, `na`, `-` and `tbd`, unless the map says `none` is a valid answer there. `Description` needs at least 20 non-space characters.

| Reason | Meaning |
|---|---|
| `absent` | The heading is missing |
| `empty` | The heading is there with no answer |
| `invalid` | The answer is not one of the options or has the wrong shape |
| `duplicate` | The heading appears twice |
| `questions-open` | `Open questions` still holds a question |
| `too-big` | The size is over what one packet may be |
| `needs-decision` | The issue needs a client patch or ticks an escalation trigger, and `Approving decision` does not point to a Decision issue closed as completed |

A strict form with any of these is refused with `PACKET_FORM_INCOMPLETE`, `RESEARCH_FORM_INCOMPLETE`, `DOCS_FORM_INCOMPLETE` or `CHORE_FORM_INCOMPLETE` ([rejection codes](factory.md#rejection-codes)).

## The needs-info comment

When admission refuses a strict form, the `notice` job posts one comment that names the fields to fix. It never quotes the body.

- It runs only in `triage` mode and only when the factory is not paused.
- The comment carries the marker `<!-- cimmeria-factory:needs-info v=1 form=<form> input=<hash> -->`. A later run with a changed body edits the same comment.
- **Editing the issue does not update the comment.** Fix the body, then ask an approver to re-apply `factory:opt-in`.

## What the form changes in triage

**Form facts.** The triage prompt gets one extra line, built from the form's option values. It carries no body text and is never posted:

```text
Form facts (deterministic): form=…; kind=…; systems=…; advisors=…; lab=…; host=…; gaps=…
```

`server-authority-enforcer` joins `advisors` when a selected system needs it. `lab` repeats the author's answer and nothing more.

**The overlay.** `overlayResult` corrects the triage result before it is used. It changes two fields only:

- `needs_spec` becomes true when the form has any gap other than `template`.
- `kind` becomes the form's kind on a strict form. The log says `factory form: kind <model> -> <form>`.

The kind override applies only when the body starts with the form's own fields, down to the field that decides the kind (`headShowsKind`). Otherwise the model's kind stands and the log says `factory form: kind <kind> kept, the <form> form does not start the body`. This stops text placed above the form from choosing the kind unseen.

## The parent rollup

`factory-rollup.yml` keeps wave and campaign issues in step with their children. It holds no model token.

**It is a dry run today.** It writes only when the repository variable `FACTORY_ROLLUP` is `1`, and only the owner sets that. In a dry run each planned write is a line starting `dry run:` in the log and the job summary.

| Event | Parent it works on |
|---|---|
| An issue closes or reopens | That issue's parent: the native sub-issue link, else a single `#N` under `### Part of`. If they differ, the native link wins |
| A comment with a `wave-review:` line | The wave issue it was posted on |
| `workflow_dispatch` with an issue number | That issue |

It does nothing in mode `off`, while paused, or with no bot login. The comment trigger needs an `OWNER`, `MEMBER` or `COLLABORATOR`, and ignores bots, pull requests and comments with a factory marker.

**When a parent closes.** A child is *done* when it closed as completed, and *blocking* when it closed any other way.

- A wave closes when it has a child, every child is done, and the latest verdict is `ship`.
- A campaign closes when it has a child and every child is done.
- A parent with more than 100 children never closes.

**The wave verdict** is a comment line by an approver on the wave issue:

```text
wave-review: ship docs/analysis/<campaign>/worknotes/<report>.md
```

The word is `ship`, `fix` or `decision`, and the report path is optional. The line must start the line, outside code fences and HTML comments. The latest verdict wins. A `ship` no longer counts once a child reopens after it, when a child's reopen time cannot be read, or when a child belongs to another repository.

**What it writes, when it may write.** It ticks boxes under `### Packets` (wave) or `### Waves` (campaign) and refuses any other body change. It keeps one progress comment marked `<!-- cimmeria-factory:rollup v=1 parent=N -->`. If a child reopens, it reopens the parent only when the factory closed it, then checks the campaign once. A parent that a person closed is never reopened.

A failed read stops the run before it writes anything.

## What does not work yet

- **There is no lab gate.** `Lab usage` is recorded, but no code acts on it. Nothing adds `needs-lab-slot`, and a `lab-approval:` comment has no effect. Lab use still needs a person's word.
- **The rollup has never written to GitHub.** It is tested offline only.
- **One rollup rule is undecided (D-IT21).** A child closed by its own author, who has no write access, counts as done today. The owner has to rule on this before `FACTORY_ROLLUP` is set.
````

- **Verification (docs, no test):** the checks in step 4, and every relative link target exists. Run command 1 for the links.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-18a;`):**
  1. `foreach($m in [regex]::Matches([IO.File]::ReadAllText("$PWD\docs\architecture\factory-issue-forms.md"),'\]\(([^)#]+)')){ $t=$m.Groups[1].Value; "$(Test-Path (Join-Path "$PWD\docs\architecture" $t)) $t" }` prints only `True` lines.
  2. `npx markdownlint-cli2 --no-globs docs/architecture/factory-issue-forms.md docs/readme.md`. If it reports an error in a line you did not add, say so in the return and leave it.
  3. `foreach($f in 'docs\architecture\factory-issue-forms.md','docs\readme.md'){ (([IO.File]::ReadAllText("$PWD\$f")) -split "`r`n" | Where-Object { $_ -match "`n" }).Count }` prints `0` twice.
- **Commit:** `docs(factory): the issue forms, notice, overlay and rollup (IT-18a)`, then the attribution lines.
- **Rules:** (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (7) never run `regen.py` and never edit a `<!-- gen:... -->` block; (8) claim no lab gate and no live rollup run.

### IT-18b: factory.md catches up with waves 2 and 3

- **Host:** windows. **Agent:** packet-coder. **Size:** about 30k tokens.
- **Worktree:** `fit-18b`, branch `factory-issue-templates/it-18b-factory-doc`, from the `factory-issue-templates/wave4` tip once IT-24 and IT-18a are merged into it.
- **Depends:** IT-24 (the pause wording), IT-18a (the link target).
- **Files:** `docs/architecture/factory.md` (468 lines; stay under 500).
- **How to edit:** use the Edit tool on the quoted text. The line numbers are from 088a6c7d5 and may have moved. If a quoted text is gone, return `blocked` with `reason=spec` naming the step.
- **Steps:**
  1. **`guard.mjs` row (line 39).**

     ```text
     FIND: the `command` and `notice` jobs write through their own allowlists (`command-client.mjs`, `notice-run.mjs`)
     WITH: the `command`, `notice` and `rollup` jobs write through their own allowlists (`command-client.mjs`, `notice-run.mjs`, `rollup-run.mjs`)
     ```

  2. **Module table (after line 63, the `notice.mjs`, `notice-run.mjs` row).** Add:

     ```markdown
     | `triage-context.mjs` | The triage prompt's comments: those by approvers and by the factory bot, plus the deterministic form facts line (never posted) |
     | `form-overlay.mjs` | Applies the issue form to the triage result: a strict form's kind overrides the model's, and a form gap forces `needs_spec` (L16, D-IT17); see [factory-issue-forms.md](factory-issue-forms.md#what-the-form-changes-in-triage) |
     | `form-skeleton.mjs` | Prints an empty issue body for one form |
     | `rollup.mjs`, `rollup-run.mjs` | The wave and campaign parent rollup: pure logic, and the `rollup` job's runner, which writes through its own allowlist (`guardGh`), not through `guard.mjs` |
     ```

     If a row for one of these files already exists, keep the existing row and skip that one.
  3. **Writers outside the pause check (line 99).** Leave the sentence after it, about the `command` job, as it is.

     ```text
     FIND: Two writers are outside this check. The `notice` job's `notice-run.mjs` reads only its job-start snapshot and makes no live re-read before its comment (see [The pause snapshot](#the-pause-snapshot)).
     WITH: Three writers are outside this check. The `notice` job's `notice-run.mjs` and the `rollup` job's `rollup-run.mjs` each read the job-start snapshot and `policy.paused` once, and make no live re-read before a write (see [The pause snapshot](#the-pause-snapshot)).
     ```

  4. **Workflow count (line 105).** Replace `Seven workflow files` with `Eight workflow files`. Then:

     ```text
     FIND: the issue-template campaign adds `factory-notice.yml`.
     WITH: the issue-template campaign adds `factory-notice.yml` and `factory-rollup.yml`, and the rollup has never written to GitHub.
     ```

  5. **Workflow table (after the `factory-notice.yml` row, line 114).** Add:

     ```markdown
     | `factory-rollup.yml` | `issues`: `closed`, `reopened`; `issue_comment`: `created`; `workflow_dispatch` with an `issue` number | `rollup`: rolls a wave or campaign parent up from its children ([factory-issue-forms.md](factory-issue-forms.md#the-parent-rollup)); a dry run unless `FACTORY_ROLLUP` is `1`; no model token | `factory-app` |
     ```

  6. **Settings table (after the `FACTORY_PAUSED` row, line 126).** Add:

     ```markdown
     | `FACTORY_ROLLUP` | repository variable | `1` lets the `rollup` job write. Unset or any other value is a dry run that only logs. Unset today; only the owner sets it (D-IT14), after ruling on D-IT21. |
     ```

  7. **`FACTORY_APP_PRIVATE_KEY` row (line 131).**

     ```text
     FIND: read by `admit`, `notice`, `claim`, `apply` and the `command` job of `factory-command.yml`.
     WITH: read by `admit`, `notice`, `claim`, `apply`, the `command` job of `factory-command.yml` and the `rollup` job of `factory-rollup.yml`.
     ```

  8. **Credentials (line 161).** Two edits.

     ```text
     FIND: `admit`, `notice`, `claim`, `apply` and `command` hold the App key
     WITH: `admit`, `notice`, `claim`, `apply`, `command` and `rollup` hold the App key
     ```

     ```text
     FIND: `notice`, `claim` and `apply` with issues write;
     WITH: `notice`, `claim`, `apply` and `rollup` with issues write;
     ```

  9. **Concurrency (line 165).** Straight after the sentence that ends with `cancel-in-progress: false` for the `factory-command` group, add this sentence:

     ```text
     `factory-rollup.yml` has one global group `factory-rollup` on its `rollup` job, with `cancel-in-progress: false` and `queue: max`, so waiting rollups queue instead of replacing each other.
     ```

     Then add this as a new paragraph after line 165:

     ```text
     No CI job runs actionlint. Run by hand, actionlint 1.7.12 rejects that key with `unexpected key "queue"`, although GitHub accepts the workflow. Pass `-ignore 'unexpected key "queue"'`.
     ```

  10. **Pause snapshot (line 169).**

      ```text
      FIND: The `notice` job copies it too, for `notice-run.mjs`.
      WITH: The `notice` and `rollup` jobs copy it too, for `notice-run.mjs` and `rollup-run.mjs`.
      ```

  11. **Local changes (line 390).** Replace `L1 to L4, L6 to L13 (there is no L5)` with `L1 to L4, L6 to L18 (there is no L5)`. At the end of that bullet add (each matches its entry in `factory/upstream/manifest.json`):

      `` L14 is the triage effort in `lib/routes.mjs`, `high` instead of `low`. L15 is `commands/run.mjs`: a run passes `--setting-sources user` and `--strict-mcp-config`, so it loads no repository settings or hooks (D-FW63), and it logs denied tools by shape only (D-FW64). L16 is `commands/apply.mjs`: the triage result passes through `cimmeria/form-overlay.mjs` (D-IT17). L17 is `lib/effects.mjs`: in shadow and triage the next steps come from `cimmeria/next-steps.mjs` (D-FW66). L18 is `lib/github.mjs`: a GET that meets a 5xx or a dropped connection is retried with a bounded wait, and no write is ever re-sent (D-FW67). ``

      If a later local change (L19 or up) is in the manifest, leave it out and name it in the return line's reason text; it belongs to factory-wiring.
  12. **Tested versus live (end of the list under `## What is tested and what has never run live`).** Add:

      `` - Issue forms (waves 1 to 3 of the issue-template campaign): the parser, validator, notice, form facts, overlay and rollup are tested offline. The rollup has never written to GitHub, and its sub-issue and parent routes have not been called live. GitHub accepts `queue: max` in `factory-rollup.yml`, but two rollups have never queued. There is no lab gate. ``
- **Do not touch:** § Rejection codes (a test reads it), any text that names D-FW61, and the `Updated` date if it already says 2026-12-21 or later.
- **Verification:** command 1 prints the expected counts; the reviewer compares steps 5 to 9 with `.github/workflows/factory-rollup.yml`.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-18b;`):**
  1. `$t=[IO.File]::ReadAllText("$PWD\docs\architecture\factory.md"); foreach($s in 'Seven workflow files','Two writers are outside','Eight workflow files','Three writers are outside','form-overlay.mjs','rollup-run.mjs','FACTORY_ROLLUP','unexpected key "queue"'){ "$([regex]::Matches($t,[regex]::Escape($s)).Count) $s" }` prints `0` for the first two and at least `1` for the rest.
  2. `npx markdownlint-cli2 --no-globs docs/architecture/factory.md`
  3. `(([IO.File]::ReadAllText("$PWD\docs\architecture\factory.md")) -split "`r`n" | Where-Object { $_ -match "`n" }).Count` prints `0`.
  4. `npm run test:factory` (two tests read this file).
- **Commit:** `docs(factory): rollup, overlay and pause facts in factory.md (IT-18b)`, then the attribution lines.
- **Rules:** (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed file, else return `blocked` naming the file; (4) soft cap 500 lines, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (7) never edit a `<!-- gen:... -->` block; (8) claim no lab gate and no live rollup run.

### IT-19a: issue-tracker.md and triage-labels.md

- **Host:** windows. **Agent:** packet-coder. **Size:** about 25k tokens.
- **Worktree:** `fit-19a`, branch `factory-issue-templates/it-19a-agent-docs`, from `origin/main`.
- **Depends:** nothing to start. Its links to `factory-issue-forms.md` resolve once IT-18a is merged into the wave.
- **Files:** `docs/agents/issue-tracker.md`, `docs/agents/triage-labels.md`.
- **Steps for `issue-tracker.md`:**
  1. Set `**Last updated**` to `2026-12-21`.
  2. Replace the **Create an issue** bullet with:

     ```markdown
     - **Create an issue**: print the form's empty body with `node factory/cimmeria/form-skeleton.mjs <form>` (`packet`, `research`, `docs`, `chore`, `bug`, `decision`, `campaign` or `wave`), fill it in a file, then `gh issue create --title "..." --body-file <path>`. The web page offers only the forms; blank issues are off there.
     ```

  3. Under `## Ticket body contract` (keep that heading, other docs link to it), replace everything from `When a skill writes a ticket` to the line `A ticket with an empty **Evidence** section ...` inclusive with:

     ```markdown
     When a skill writes a ticket (`/to-tickets`, `/to-spec`, `/triage` rewriting a report), it uses the issue form that fits, so that whoever picks it up, human, agent or factory, finds the same sections:

     | The ticket is | Form |
     |---|---|
     | A defect | `bug` |
     | One prescriptive work packet of a campaign | `packet` |
     | A question to answer from the binaries, the docs or the web | `research` |
     | A docs-only change | `docs` |
     | Upkeep: tooling, CI, dependencies, cleanup | `chore` |
     | A choice only a person can make | `decision` |

     **Keep the form's `###` headings exactly as printed.** The factory reads only `###` headings, so it finds no fields in a body with `##` headings. What each form requires, and what happens when a field is missing, is in [factory-issue-forms.md](../architecture/factory-issue-forms.md).

     Fill these sections, where the form has them, with what this repo's reviewers will ask for:

     | Section | What goes in it |
     |---|---|
     | `Description` or `What happened` | What is wrong or missing, in glossary terms ([glossary.md](../spec/glossary.md)) |
     | `Evidence and sources` | Doc links, Ghidra addresses, log lines or capture offsets that support the premise. Say what `docs/protocol/` and the RE findings already say about it, including disagreement |
     | `Game systems impacted` | The systems it touches. They decide which domain advisor to consult first ([development-workflow.md](development-workflow.md)) |
     | `Acceptance criteria` | Observable outcomes: a byte string, a DB row, a log field, a client-visible behavior. Name the test type from [TESTING.md](../../TESTING.md) and the bug shape the guard must reproduce. Name the [doc-update map](doc-update-map.md) rows the change touches, unless the form has its own section for them |
     | `Client impact` | Free (server-authoritative, reuses messages the client already speaks), or needs a client patch (new opcode, wire-crypto change, UI the client lacks) |
     | `Escalation triggers`, `Approving decision` | Tick what applies. A ticked trigger or a client patch needs a Decision issue closed as completed |
     | `Lab usage` | Whether the check needs the lab. It is a note for people: nothing gates on it, and lab use still needs a person's word |

     A ticket with no evidence for its premise is `needs-triage`, not `ready-for-agent`. See [`triage-labels.md`](triage-labels.md).
     ```

  4. In the `/wayfinder` section, at the end of the **Child ticket** bullet, add:

     ```text
     A wayfinder map is not a factory parent. Only wave and campaign issues are rolled up from their children, through the form's `### Part of` field or the native sub-issue link, and that rollup is a dry run today ([factory-issue-forms.md](../architecture/factory-issue-forms.md#the-parent-rollup)).
     ```

- **Steps for `triage-labels.md`:**
  1. Set `**Last updated**` to `2026-12-21`.
  2. In the paragraph under the first table:

     ```text
     FIND: Only `wontfix` exists on the repo today. The other four are created the first time a maintainer's `/triage` run applies them.
     WITH: The decision form applies `ready-for-human`. A label that does not exist yet is created the first time a maintainer's `/triage` run applies it.
     ```

  3. At the end of the **Autonomous kickoff** paragraph add:

     ```text
     `ready-for-agent` is the queue for unattended agents a person starts. The factory does not read it: an approver starts the factory with `factory:opt-in`.
     ```

  4. Before `## Category labels`, add:

     ```markdown
     ## Label families

     | Family | Labels | Who sets them |
     |---|---|---|
     | Triage role | `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix` | Maintainers, through `/triage`. The decision form sets `ready-for-human` |
     | Factory start | `factory:opt-in` | An approver, by hand, after reading the issue. Editing the issue voids it |
     | Factory result | `kind:bug`, `kind:systems`, `kind:chore`, `needs-spec`, `needs-plan`, `spec:ready`, `spec:approved` | The factory or a maintainer. The bug, docs and chore forms set their `kind:` label |
     | Lab | `needs-lab-slot` | Nobody yet. The label exists, but nothing adds it and nothing reads it |
     | Intake | `intake:untrusted` | A maintainer, by hand, to hold a packet. No form applies it, and only a maintainer removes it |
     | Campaign ledger | `status:*`, `archive`, `campaign:<slug>` | Maintainers. `status:writing` is no longer applied by a form |

     The names and colours are in [`.github/labels.toml`](../../.github/labels.toml). What each form applies is in [factory-issue-forms.md](../architecture/factory-issue-forms.md#the-forms).

     ```

  5. In `## Category labels`:

     ```text
     FIND: `question` is not a substitute for `needs-info`.
     WITH: `question` marks a research issue (its form applies it) and is not a substitute for `needs-info`.
     ```

- **Verification:** the family table names no `kind:`, `spec:`, `status:` or `intake:` label that `.github/labels.toml` lacks (command 1), and the skeleton command prints a body for all eight forms (command 2).
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-19a;`):**
  1. `$l=[IO.File]::ReadAllText("$PWD\.github\labels.toml"); foreach($n in 'kind:bug','kind:systems','kind:chore','needs-spec','needs-plan','spec:ready','spec:approved','needs-lab-slot','intake:untrusted','archive','status:writing'){ "$($l.Contains('"' + $n + '"')) $n" }` prints only `True` lines.
  2. `foreach($f in 'packet','research','docs','chore','bug','decision','campaign','wave'){ node factory/cimmeria/form-skeleton.mjs $f > $null; "$LASTEXITCODE $f" }` prints only `0` lines.
  3. `npx markdownlint-cli2 --no-globs docs/agents/issue-tracker.md docs/agents/triage-labels.md`
  4. `foreach($f in 'issue-tracker','triage-labels'){ (([IO.File]::ReadAllText("$PWD\docs\agents\$f.md")) -split "`r`n" | Where-Object { $_ -match "`n" }).Count }` prints `0` twice.
- **Commit:** `docs(agents): tickets use the issue forms, label families (IT-19a)`, then the attribution lines.
- **Rules:** (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (7) never edit a `<!-- gen:... -->` block; (8) claim no lab gate and no live rollup run.

### IT-19b: the doc-update map and contributor docs

- **Host:** windows. **Agent:** packet-coder. **Size:** about 20k tokens.
- **Worktree:** `fit-19b`, branch `factory-issue-templates/it-19b-contributor-docs`, from `origin/main`.
- **Depends:** nothing to start. Its links to `factory-issue-forms.md` resolve once IT-18a is merged into the wave.
- **Files:** `docs/agents/doc-update-map.md`, `CONTRIBUTING.md`, `docs/guides/autonomous-agent-kickoff.md`.
- **Steps:**
  1. `doc-update-map.md`: set `**Last updated**` to `2026-12-21`. Then, in the row for the Node factory:

     ```text
     FIND: (the modes, pause, approval, claim states, upstream sync, and what has never run live), [factory/README.md]
     WITH: (the modes, pause, approval, claim states, upstream sync, and what has never run live), [docs/architecture/factory-issue-forms.md](../architecture/factory-issue-forms.md) (when the form checks, the notice, the overlay or the rollup change), [factory/README.md]
     ```

  2. `doc-update-map.md`: straight after that row add:

     ```markdown
     | An issue form (`.github/ISSUE_TEMPLATE/**`), the form map `factory/cimmeria/issue-forms.json`, a label a form applies, or the form parser, validator, notice, overlay or rollup under `factory/cimmeria/` | [docs/architecture/factory-issue-forms.md](../architecture/factory-issue-forms.md) (what each form requires and what the factory does with it), [issue-tracker.md](issue-tracker.md) (which form a ticket uses), [triage-labels.md](triage-labels.md) (the label families), [tools/campaign-issues/README.md](../../tools/campaign-issues/README.md) (the campaign, wave and packet forms), and [CONTRIBUTING.md § Filing an issue](../../CONTRIBUTING.md#filing-an-issue). Change the form and the map together: `test_forms.py`, `test_forms_worked.py` and the Node drift test fail when they disagree |
     ```

  3. `CONTRIBUTING.md`: before `### Approachable areas (no RE required)`, add:

     ```markdown
     ### Filing an issue

     Pick a form on the [new issue page](https://github.com/SandboxServers/Cimmeria/issues/new/choose). Blank issues are off.

     - **Bug**: something behaves wrongly. Only `What happened` is required; steps, build and logs help a lot.
     - **Research**: a question about the 2009 client or server that needs an answer before anyone can build.
     - **Docs**: a doc is wrong, missing or out of date.
     - **Chore**: tooling, CI, dependencies or cleanup.
     - **Decision**: a choice a maintainer has to make. Give the options and your recommendation.
     - **Packet**, **wave** and **campaign**: for people running a [campaign](docs/agents/development-workflow.md). You don't need them for a normal contribution.

     Report a security problem through [SECURITY.md](SECURITY.md), not an issue.

     If you edit the issue later, or file it with `gh`, keep the `###` headings the form wrote. Our automation reads them. It may comment with a list of fields that are missing from a research, docs, chore or packet issue. Edit the issue to fill them in; a maintainer then re-runs the check, because the comment does not update by itself. A maintainer decides whether the automation works on an issue, and you never need to add a label.

     How the forms are read is in [`docs/architecture/factory-issue-forms.md`](docs/architecture/factory-issue-forms.md).

     ```

  4. `autonomous-agent-kickoff.md`, the **Drive-by findings** bullet. Wrap the lines as the file does.

     ```text
     FIND: one paragraph, with the file pointer.
     WITH: one paragraph, with the file pointer. Use the matching form's headings when you can: `node factory/cimmeria/form-skeleton.mjs bug` prints them.
     ```

- **Verification:** `SECURITY.md` exists at the repository root (else return `blocked`), and the anchor `#filing-an-issue` matches the new heading.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-19b;`):**
  1. `Test-Path SECURITY.md, tools/campaign-issues/README.md, docs/agents/issue-tracker.md, docs/agents/triage-labels.md` prints only `True`.
  2. `npx markdownlint-cli2 --no-globs CONTRIBUTING.md docs/agents/doc-update-map.md docs/guides/autonomous-agent-kickoff.md`. If it reports an error in a line you did not add, say so in the return and leave it.
  3. `foreach($f in 'CONTRIBUTING.md','docs\agents\doc-update-map.md','docs\guides\autonomous-agent-kickoff.md'){ (([IO.File]::ReadAllText("$PWD\$f")) -split "`r`n" | Where-Object { $_ -match "`n" }).Count }` prints `0` three times.
- **Commit:** `docs: filing an issue, and the issue-forms row in the doc-update map (IT-19b)`, then the attribution lines.
- **Rules:** (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) all three files are CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (7) never edit a `<!-- gen:... -->` block; (8) CONTRIBUTING.md is for newcomers: no packet, wave or decision IDs in it.

### IT-20: the campaign-packet skill and ops

- **Host:** windows. **Agent:** packet-coder. **Size:** about 30k tokens.
- **Worktree:** `fit-20`, branch `factory-issue-templates/it-20-skill-ops`, from `origin/main`.
- **Depends:** nothing.
- **Files:** `.claude/skills/campaign-packet/SKILL.md` (§ Issue mode only), `.claude/agents/ops.md` (two bullets), `tools/agent-skills/test_ops_twins.py`, and the copies `sync.py` writes: `.agents/skills/campaign-packet/SKILL.md`, `.codex/agents/ops.toml`.
- **Steps for `SKILL.md` § Issue mode:**
  1. In the **Shape** bullet:

     ```text
     FIND: (see `tools/campaign-issues/README.md`).
     WITH: (see `tools/campaign-issues/README.md`). Start each body from `node factory/cimmeria/form-skeleton.mjs <campaign|wave|packet>` and keep its `###` headings: the factory reads only those. Every wave and packet names its parent as `#N` under `### Part of`.
     ```

  2. Replace the whole bullet that starts `- The packet issue body holds the packet as` (three lines) with:

     ```text
     - The packet issue body holds the packet as `work-packets.md` would, under the packet form's own headings: `Host`, `Agent`, `Files touched (hint)`, `Steps`, `How to verify`, `Acceptance criteria` and the rest. The factory refuses a packet with a required field missing.
     ```

  3. At the end of the **Approval** bullet (the text wraps over three lines in the file):

     ```text
     FIND: Only a maintainer removes that label, by hand, after reading the packet; ops never adds or removes it.
     WITH: No form applies that label. A maintainer sets it by hand to hold a packet and removes it after reading the packet; ops never adds or removes it.
     ```

  4. After the **Labels** bullet add:

     ```markdown
     - Wave verdict: when the wave loop returns, post its verdict on the wave issue
       through `ops`, from a file whose first line is `wave-review: ship`, `fix` or
       `decision`, optionally followed by the report path. Post `ship` only when
       every packet loop and the wave loop returned `ship`. The factory rollup
       reads the latest verdict by an approver. It is a dry run until the owner
       sets `FACTORY_ROLLUP=1`, so close waves and campaigns by hand until then.
     - Lab: a `lab-approval:` line is typed by the owner, never by an agent, and
       `ops` refuses to post one. It has no effect today, because the lab gate is
       not built. Ask the owner before any lab use, as before.
     ```

  5. Wrap the new text at about 78 columns, as the section does.
- **Steps for `ops.md`** (each allowed operation is one long line; keep it one line):
  1. In the bullet that starts `- Comment on one PR or issue`, insert this straight before `Never --edit-last` (the flag is in backticks in the file):

     ```text
     If any line of the file, after leading spaces, starts with `lab-approval:` or `approved-sha256:`, return `blocked` with the reason `owner-typed approval`: a person types those, never ops, even when the brief asks. A `wave-review: ship`, `fix` or `decision` line may be posted only on the issue the brief names for it.
     ```

  2. In the bullet that starts `- Create one issue, or edit one issue's labels or body`, insert this straight before `Create:`:

     ```text
     The `owner-typed approval` refusal of the comment bullet applies to every body file here too.
     ```

- **Steps for `test_ops_twins.py`** (`OpsChoresTest.LIMITS`):
  1. Add to the `"gh pr comment"` tuple:

     ```python
     "starts with `lab-approval:` or `approved-sha256:`", "`owner-typed approval`", "even when the brief asks",
     ```

  2. Add to the `"gh issue create --title"` tuple:

     ```python
     "`owner-typed approval` refusal",
     ```

- **Then:** `python tools/agent-skills/sync.py`. Commit what it writes; never hand-edit the copies. If it changes any file other than the two named above, restore that file with `git restore <file>` and name it in the return.
- **Test type:** unit (Python). **Revert proof:** remove the first `ops.md` insertion, run command 2, and see `test_each_chore_keeps_its_limits` fail for `owner-typed approval`. Put it back and run `sync.py` again.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-20;`):**
  1. `python tools/agent-skills/sync.py --check`
  2. `python -m unittest discover -s tools/agent-skills -p "test_*.py"`
  3. `foreach($f in '.claude\skills\campaign-packet\SKILL.md','.claude\agents\ops.md','.agents\skills\campaign-packet\SKILL.md','.codex\agents\ops.toml','tools\agent-skills\test_ops_twins.py'){ (([IO.File]::ReadAllText("$PWD\$f")) -split "`r`n" | Where-Object { $_ -match "`n" }).Count }` prints `0` five times.
  4. `git status --short` lists exactly the five files.
- **Commit:** `docs(agents): issue-form bodies, wave verdicts and owner-typed approvals (IT-20)`, then the attribution lines.
- **Rules:** (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) keep every file's CRLF endings, `SKILL.md` under 500 lines; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (7) loosen no existing `ops` limit and change no frontmatter; (8) claim no lab gate and no live rollup run.

## Close-out

### IT-21: close-out

- **Host:** windows. **Agent:** packet-coder for the files; `ops` for the worktrees and the board. **Size:** about 25k tokens.
- **Worktree:** `fit-21`, branch `factory-issue-templates/it-21-closeout`, from `origin/main`.
- **Depends:** the wave-4 PR merged, then the campaign review loop at `ship` (worktree `factory-issue-templates-review`, scope: everything #2400, #2412, #2417 and the wave-4 PR merged). Its fixes ship as one PR first.
- **Ships as:** its own PR, last.
- **Files:** `docs/guides/unified-uat.md`, and in the ledger `README.md` and `RESUME.md`.
- **Steps:**
  1. `unified-uat.md`, § Event factory: after the FA-U rows, add a paragraph `**Issue forms** ([ledger](../analysis/factory-issue-templates/README.md)). Owner-run, on a test issue.` and a table with the same columns holding:
     - `IT-U1`: file a packet with an empty required field and have an approver add `factory:opt-in`. Expect one needs-info comment that names the field. Edit the issue so one gap remains, re-apply the label, and expect the same comment edited, not a second one. `NOT RUN`.
     - `IT-U2`: run `factory rollup` by `workflow_dispatch` on a test wave with `FACTORY_ROLLUP` unset. Expect a dry run that lists the wave's children and writes nothing. `NOT RUN`.

     - `IT-U4`: with `FACTORY_ROLLUP` unset, `FACTORY_MODE=triage` and `FACTORY_PAUSED=0`, add a test issue that has no `Part of` section to a test wave as a sub-issue, then close it. Expect a `factory rollup` run whose log names the wave with the child as `done` and only `dry run:` writes. `#<child> has no parent` means the native parent route does not work. `NOT RUN`.
     - `IT-U5`: BLOCKED on D-IT21. With `FACTORY_ROLLUP=1`, on a test wave with one sub-issue, whose `Packets` section holds the line `- [ ] #<child>`, close the child as completed and post `wave-review: ship` as an approver. Expect one progress comment, a ticked box and the wave closed. Reopen the child and expect the wave reopened. `NOT RUN`.
     - `IT-U6`: opt in a bug report that fills only `What happened`, with `FACTORY_TRIAGE_LABELS=1`. Expect `needs-spec` among the labels triage adds. `NOT RUN`.
     - `IT-U7`: open New issue in the browser. Expect all eight forms; file one Bug and one Packet and expect the issue types `Bug` and `Packet`. `NOT RUN`.

     If the ledger README says one has been run by then, write its result instead of `NOT RUN`. Do not add U3: the lab gate is not built.
  2. Ledger README: IT-18a to IT-20 and IT-24 to Done, IT-21 to Done, IT-14a and IT-14b still BlockedDependency. Name what is left open: IT-14a, IT-14b, D-IT21, FU-1, IT-U1, IT-U2, IT-U4, IT-U5, IT-U6 and IT-U7.
  3. `RESUME.md`: closed, with the follow-ups and their triggers, at most 40 lines.
  4. **Not in this packet:** `docs/project-status.md` line 172 and the opening text of § Event factory still say the factory has never run live. Both are factory-wiring facts, and design § 8 leaves `project-status.md` to the owner. The close-out PR body names them.
- **Then, through `ops`:** retire the packet worktrees with `rm-worktree.ps1 --merged-into <wave-4 PR> fit-24 fit-18a fit-18b fit-19a fit-19b fit-20`, then `fit-wave4`, `factory-issue-templates-review` and `fit-21` as their PRs merge; post a board handoff. The orchestrator empties `.claude/state/active-campaign` if it names this campaign.
- **Verification:** `python -m unittest discover -s tools/agent-skills -p "test_*.py"` passes (it checks the RESUME cap and the ledger IDs), `npx markdownlint-cli2 --no-globs` on the three files, and the CRLF check prints `0` for each.
- **Commit:** `docs(factory): close out the issue-template campaign (IT-21)`, then the attribution lines.
- **Rules:** (1) PowerShell only, with a `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-21;` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (7) never edit a file under `docs/analysis/factory-wiring/`; (8) claim no lab gate and no live rollup run.

## After the campaign

| Item | Waits on | Then |
|---|---|---|
| IT-14a, IT-14b | W5-04 (`admin.mjs`) on `main` | Amend IT-14b first (`lab` and `partOf` can come from hidden text, the IT-13b ruling), then one follow-up PR. It also updates every "no lab gate" sentence written in wave 4, and adds UAT U3 |
| `FACTORY_ROLLUP=1` | D-IT21, and UAT IT-U2 and IT-U4 | The owner sets it |
| FU-1 | The notice comment proving not enough | A new packet |
