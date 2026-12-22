# factory-wiring: R3 UAT script (live triage writes)

> **Type:** How-to · **Audience:** The owner and the grading reviewer · **Updated:** 2026-12-21
> **Companions:** [ledger](../README.md), [wave 4 packets](../packets-r3.md) and [group 4C](../packets-r3-commands.md), [owner steps](owner-steps.md), [R2 UAT](r2-uat.md), [factory architecture](../../../architecture/factory.md), [activation matrix](../../factory-replacement/worknotes/activation-matrix.md)

> **Run on 2026-12-21.** All cases and the five-issue soak passed; C11 never triggered. The [results](r3-results.md) list the deviations. The owner has not yet said that R3 is closed, or whether new issues may be opted in. The text below is the script as written before the run.

R3 is the first stage that writes to GitHub issues. Wave 4 ships it dark: after the wave 4 PR merges, nothing writes until the owner sets `FACTORY_MODE=triage` (D-FW48). That flip needs its own owner go-ahead, separate from merging the PR. The decisions behind this script are D-FW46 to D-FW58 in the [ledger](../README.md#decisions).

**What is and is not proven.** Everything in wave 4 has static and unit tests only. None of it has run on GitHub: the claim job, the triage comment, the label hold, the command workflow and the result-envelope refusal. Three facts are unverified until this script runs:

- whether the App can comment on a locked issue (finding 37; CodeRabbit did, which suggests yes);
- whether the inference job's read-only token can read a collaborator's permission (finding 34);
- whether `--model` wins over the plugin's frontmatter (finding 37).

## 1. The switch and what it changes

| Variable | R2 (now) | R3 | Who sets it |
|---|---|---|---|
| `FACTORY_MODE` | `shadow` | `triage`: the claim, effects and command writes turn on | the owner |
| `FACTORY_MODEL` | `claude` | `claude` (unchanged) | the owner |
| `FACTORY_PAUSED` | `0` | `1` while flipping, then `0` | the owner, or an approver's `/factory pause`, or an admin's `/factory resume` |
| `FACTORY_TRIAGE_LABELS` | unset | unset until the canary passes; then `1` | the owner |

In `triage` the dispatcher runs `admission` (no claim), then `claim` (posts the claim with an issues-write token), then `inference-triage` (the paid Haiku run on the claimed wake), then `effects` (the triage comment, and the claim marked complete). `inference` and `record`, the shadow pair, skip. Labels stay held until `FACTORY_TRIAGE_LABELS=1` (D-FW49).

## 2. Pre-flight (before the owner flips `FACTORY_MODE=triage`)

An agent can run steps 1, 2 and 5 with read-only commands. The owner runs the rest.

1. **Merged code.** The wave 4 PR and the effort fix (branch `factory-wiring/effort-default-fix`) are merged on `main`, and the last `factory` runs on `main` are green. `git show origin/main:.github/workflows/factory-claim.yml` and `git show origin/main:.github/workflows/factory-command.yml` both succeed.
2. **A shadow run on the new code.** The most recent shadow run on an opted-in issue shows:
   - the summary line with `haiku/high`;
   - the `factory context: kept <k> of <n> comments` line in the `inference / claude` log;
   - `writes=0`.
3. **App permissions (owner).** The App's permission page matches D-FW3: Issues and Pull requests read and write, Contents read, Metadata read, Actions read, and no Workflows or Administration permission. Variables read and write appears only if the owner chose to grant it (D-FW56). Record what the page shows, never a key.
4. **Old test issues (owner).** Close the R2 test issues, or remove their opt-in label. A `/factory pause` in `triage` posts a notice on every *open* opt-in issue.
5. **Nothing running.** No `factory` or `factory command` run is queued or in progress.
6. **Shadow commands (case C2 below)** have passed, and the owner has noted whether the variables token was present.

The go-ahead is the owner's. No agent flips a variable, locks an issue, opens a test issue or runs a case.

## 3. Owner-only steps

- **Variable flips.** Repository variables are set in the Settings page. The order: `FACTORY_PAUSED=1`; then `FACTORY_MODE=triage`; check that nothing is queued; then `FACTORY_PAUSED=0`, when the owner is ready to open the canary issue.
- **The lock-the-conversation rule.** Every R3 test issue is opened by the owner, titled `[R3 UAT] <case>`, and has its conversation **locked before the opt-in label goes on**. It stays locked until R3 exits. The lock keeps a third party's text out of the prompt. Approver-only context (D-FW52) is a second layer, not a replacement: the model has every tool, so it could still read public text itself (D-FW27). Admins and write collaborators can still comment on a locked issue, which is how the commands in C7 to C10 are given.
- **Labeller.** An approver applies the opt-in label: an admin or maintainer, or a write collaborator once D-FW55 has merged.
- **Cancellations and re-runs.** The owner cancels a run in the Actions tab, and re-runs only in case C6.
- **Removing a bad comment.** If a factory comment is wrong, the owner deletes or hides it by hand. No agent does.

Logins, account names and IP addresses go nowhere: not in this file, not in an issue, comment or UAT note. Refer to "the owner" and "the App".

## 4. The cases

Run them in order. Wait for every run of a case to finish before the next step. Don't reuse a test issue for another case unless the case says so.

### Shadow phase (`FACTORY_MODE=shadow`, after the wave 4 PR merges)

| Case | Steps | Must show | Must not show |
|---|---|---|---|
| C1 approver-only context | Open a locked `[R3 UAT] context` issue. The owner adds one comment, then applies the label. If another App (for example a review bot) also comments, leave its comment | In `inference / claude`: `factory context: kept <k> of <n> comments`, where `k` counts the owner's comment and the factory's own, and any other App's comment is not counted. `writes=0` | `kept 0` when the owner commented: that means the inference token cannot read permissions (finding 34) and is a stop |
| C2 shadow commands | On the C1 issue, the owner comments `/factory pause`, then `/factory resume`, then `/factory status` | One `factory command` run per comment, green. The run summary says `factory command (shadow, dry run): would set FACTORY_PAUSED=1` (then `=0`) and `variables token present` or `absent`; for `status` it says `unknown command`. Record present or absent: that is the D-FW56 probe | Any comment by the App; any change to `FACTORY_PAUSED` |
| C3 pull-request comment | The owner comments `/factory pause` on any open pull request | The `factory command` run's `command` job is skipped | A reply; a variable change |

### Triage phase (after the pre-flight and the flips in § 3)

| Case | Steps | Must show | Must not show |
|---|---|---|---|
| C4 canary | Open a locked `[R3 UAT] canary` issue with a real, small Cimmeria bug. Apply the label | `admission` routes one wake and writes nothing. `claim` posts one claim comment. `inference-triage` passes (Haiku, high effort). `effects` posts one triage comment, marks the claim complete, and logs `label change(s) held until FACTORY_TRIAGE_LABELS=1` if the result asked for labels. `inference` and `record` skip | A second claim or triage comment; any label change; a 403 on the locked issue (a stop: the App cannot comment on locked issues, and the architect rules) |
| C5 envelope | Nothing to do: read C4's log | No `result envelope` refusal on a good run. If one appears, the run must be red with no comment, and the reason is recorded | A triage comment after a `result envelope` refusal |
| C6 re-run and fencing | Re-run C4's whole workflow run from the Actions tab | `claim` routes no wake (the live claim makes it `DUPLICATE_EVENT`, or the attempt-2 refusal stops `inference-triage`). No second comment | A second claim, model run or triage comment |
| C7 pause | On the canary issue, the owner comments `/factory pause` | **With the variables token:** `FACTORY_PAUSED` reads `1`; each other open opt-in issue gets one notice (`The factory is paused by ...`); the canary gets the reply `Done: FACTORY_PAUSED is now 1`. The notices' own `factory command` runs are skipped. **Without it:** the reply says an owner sets `FACTORY_PAUSED=1` by hand, the run is red (exit 1), and the owner sets it by hand | An `@` mention in a notice; a notice on a pull request; any change other than `FACTORY_PAUSED` |
| C8 paused | Open a locked `[R3 UAT] paused` issue and apply the label | `admission` records `PAUSED`; `claim`, `inference-triage` and `effects` skip | Any comment on the new issue |
| C9 resume and already | The owner comments `/factory resume` on the canary, then `/factory resume` again | **With the variables token:** first, `FACTORY_PAUSED` reads `0`, each other open opt-in issue gets one `resumed` notice, and the canary gets the reply `Done: FACTORY_PAUSED is now 0`; second, the reply `FACTORY_PAUSED is already 0; nothing changed.` **Without it:** both comments get the reply that an owner sets `FACTORY_PAUSED=0` by hand and both runs are red (exit 1); the owner sets it by hand. | A second variable write |
| C10 unknown verb | The owner comments `/factory status` on the canary | The reply `Unknown factory command. ...` | A variable change |
| C11 withheld (if seen) | Nothing to do: watch every triage run | If the gate refuses a plan, the claim comment is changed to "withheld" with the code (finding 36), and no triage comment is posted | A partial publication |
| C12 rollback | The owner sets `FACTORY_MODE=shadow` and opens one more locked, labelled issue | `inference` and `record` run; `claim` and `effects` skip; `writes=0` | Any write on the new issue |
| C13 labels (only after C4 to C12 pass) | The owner sets `FACTORY_MODE=triage` and `FACTORY_TRIAGE_LABELS=1`, then opens a locked `[R3 UAT] labels` issue and applies the opt-in label | The triage comment and the result's labels | A label from the D-FR25 vocabulary that the result did not ask for |

Not run live, covered offline only:

- a non-approver's command: it needs a collaborator below write, which the repository may not have. The refusal reply is unit-tested in W4-12.
- a bot's command: every factory notice is a live example, since the job `if:` skips `Bot` users and marker text.

## 5. Stop conditions and rollback

**Stop conditions.** On any of these, the owner sets `FACTORY_MODE=shadow`, or `FACTORY_MODE=off` if a run must not start at all, and a reviewer reports. `FACTORY_PAUSED=1` is not an owner hold: only a repository admin can undo it with `/factory resume` (D-FW61).

- a write in shadow, or a write on an issue that is not an opted-in R3 test issue
- two claims or two triage comments for one issue generation
- a label change while `FACTORY_TRIAGE_LABELS` is unset
- a variable change other than `FACTORY_PAUSED`, or a command write by someone who is not an approver
- a 403 when the App writes to a locked issue
- `kept 0` in C1 when the owner commented
- a `matches credential pattern` error, or any token text in a comment, a log or `out/`
- more than 120 turns, or a claude job that hits its 45-minute timeout
- a red job other than the expected ones (C7 without the variables token, a C5 envelope refusal)

**Rollback.**

- `FACTORY_MODE=shadow` stops every write from the next job on. The shadow pair (`inference`, `record`) comes back only while `FACTORY_PAUSED=0`; with `FACTORY_PAUSED=1` only admission runs. In `shadow`, `/factory resume` is a dry run, so the owner sets `FACTORY_PAUSED=0` by hand.
- `FACTORY_PAUSED=1` stops new claims and model runs; admission records `PAUSED`. Only a repository admin can set it back with `/factory resume`, so it is a quick stop, not a hold.
- `FACTORY_MODE=off` skips everything, the command workflow included. No command can change `FACTORY_MODE`, so `shadow` and `off` are the owner's holds.

A job that is already running keeps its job-start values: cancel it in the Actions tab. A comment already posted stays until the owner deletes or hides it.

## 6. What to record per case

One row per case in the UAT note (the run's own notes, not this file):

- the case id, the issue number and the run ids (`admission`, `claim`, `inference-triage`, `effects`, or the `factory command` run)
- the job results, and the first error line of any red job
- the comments the App posted, by kind (claim, triage, notice, reply), with no login copied
- `writes=` from each notice line, and the held-label count
- the `factory context: kept` line (C1, C4)
- for C2 and C7: whether the variables token was present
- the variable values in force when each job started

Don't keep a copy of a secret, a login or an IP.

## 7. Exit

R3 counts as confirmed working when:

- C1 to C12 pass as graded. C11 counts only if a refusal happened.
- C13 passes after the canary, so labels are on.
- A soak of at least five real, locked, opted-in issues gets one triage comment each and no duplicate.

Then the owner decides whether to unlock new issues. The items D-FW58 carries go to R3 exit or to R4.
