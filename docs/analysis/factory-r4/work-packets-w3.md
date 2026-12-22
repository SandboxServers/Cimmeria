# factory-r4: wave 3 and the live wave

> **Type:** Reference · **Audience:** The orchestrator, packet-coders and reviewers · **Updated:** 2026-12-21
> **Companions:** [ledger](README.md), [dispatch rules, contract and wave 1](work-packets.md), [wave 2](work-packets-w2.md), [waves 5 to 8](work-packets-w5.md), [owner steps](worknotes/owner-steps.md), [UAT](worknotes/uat.md)

Wave 3 puts the programs in workflows. R4-20 to R4-23 are the live wave. It was wave 4; since 2026-12-21 it is wave 9, because [waves 5 to 8](work-packets-w5.md) come first. Wave 3 worktrees start from `origin/main` with wave 2 in it; the integration branch is `factory-r4/w3`. R4-16, 16b, 17 and 18 edit the same test files, so each starts after the one before it is merged into the integration branch, and `ops` first merges that branch into the packet's worktree ([dispatch rules](work-packets.md#dispatch-rules)). R4-15 can run beside them.

## Workflow rules for wave 3

These come from tests in `factory/tests/cimmeria/` that scan every workflow.

- `permissions: {}` at the top, then the least each job needs. `persist-credentials: false` on every checkout.
- Actions are pinned by commit, copied from `factory-admission.yml` and `factory-inference.yml` as they are on the day (Dependabot may have moved them).
- `runs-on: ubuntu-latest`, literally, in every factory job.
- No `always()`, `failure()` or `cancelled()` in a factory condition (D-SC7). Job conditions use only `==`, `!=`, `&&`, `||`, `!`, brackets, strings, `startsWith`, `contains` and `format`.
- No `${{ inputs.* }}`, `${{ github.event.* }}` or `${{ needs.* }}` inside `run:`. Pass them through `env:` and quote the variable.
- The words `workflow_run` and `pull_request_target` appear nowhere, comments included. No `secrets: inherit`.
- One Environment for each job. No job holds a model token and an App token.
- `FACTORY_BOT_LOGIN` is copied from the line in `factory-admission.yml`.

---

## R4-15: the whole chain, offline

- **Host:** windows · **Agent:** packet-coder · **Size:** S
- **Worktree, branch, base:** `r4-15`, `factory-r4/r4-15-chain`, from `origin/main`
- **Files:** new `factory/tests/cimmeria/code-chain.test.mjs`, and `factory/tests/cimmeria/code-chain-github.mjs` for the stub. No product code: a defect found here goes in the commit body, with the failing test marked `todo` and the reason.

**Contract:** one stub GitHub keeps issues, labels, events, comments, pull requests, refs, blobs, trees, commits and workflow runs in memory, and answers `raw.req` and `raw.paged`. Git objects come from a real temp repo. The model is `setModelExecutor`: it edits the workspace and returns a result. Lane: `{ ...LANE, enabled: true }`. The programs run in job order, through files, as the workflow will run them.

The lane is off in `lane.json`, so the test calls the exported functions, not the command lines, and passes the enabled lane to those that take one: `admitCode`, `prepare`, `runModel`, `collect`, `exportStep`, `runStep` (`check`, then `push`), `main` of `pr.mjs`, `waitForCi`, `finishRound`, `stopNote`. Write the files under one root with the artifact names as folders (`code-brief/brief.json`, `code-r<k>/`, `push-r<k>/`, `pr-r<k>/`, `review-r<k>/`, `ci-r<k>/`, `feedback-r<k>/`), as in the R4-17 commands. Give `runModel` the array inside `conflicts.json`, not the file's object.

**Test**

1. **Happy path:** label, admit, prepare, code, collect, export, push, pull request, review `pass`, CI green, `ready`. One status comment, one pull request, one commit, `main` untouched.
2. **One fix round:** review `changes`; the second commit's parent is the first; the second review passes.
3. **Exhausted:** three rounds of `changes` end in `ROUNDS_EXHAUSTED`, with the pull request open.
4. **Protected path:** the model edits `factory/x.mjs`. No ref, no pull request, and a stop note that names the path.
5. **Continuation:** after case 3, `main` moves and the label is added again. Same pull request, a two-parent commit, no force.
6. **Double label:** the label is added twice more while the run is live. `ALREADY_RUNNING` both times, and the first run still finishes.
7. **Lost push:** the push works and the pull request step never runs. A new label picks up the branch.
8. **Kill switches:** with `FACTORY_CODE` unset, and with the pause set before the push, no write follows.
9. Across all cases, the set of `METHOD path` pairs per job is a subset of the table in R4-01b.

**Fails on revert:** each case breaks when its rule is removed; say in the commit body which line you removed for cases 4 and 6.

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/code-chain.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-15-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Commit:** `test(factory): run the whole code lane offline (R4-15)`

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-16: runner setup and isolation

- **Host:** windows · **Agent:** packet-coder · **Size:** S
- **Worktree, branch, base:** `r4-16`, `factory-r4/r4-16-setup`, from `origin/main`
- **Files:** new `.github/actions/factory-code-setup/action.yml`, `factory/cimmeria/code/lockdown.sh`, `factory/tests/cimmeria/code-setup.test.mjs`. The script can only be checked by reading and `bash -n` here; it first runs for real in R4-20, probe P1.

**Contract: the composite action.** Steps, copied from the `build-and-test` job of `.github/workflows/test.yml` (same versions and flags):

1. `apt-get install` clang, mold, postgresql-client and `bubblewrap` (the Claude CLI needs it to hide its environment from the commands it runs).
2. `./.github/actions/rust-toolchain`; `taiki-e/install-action@v2` with `nextest`.
3. Hydrate `external/recast` (version from the input `recast-version`).
4. `Swatinem/rust-cache@v2` with `shared-key: build` and `save-if: false`.
5. `bash tools/live-db-schema-load.sh start`, then `wait 300`, with `DATABASE_URL` from the input `database-url`.
6. `npm install -g @anthropic-ai/claude-code@2.1.353`.
7. Copy `factory/`, `plugins/`, `package.json` (the repo has no `package-lock.json`) to `${{ runner.temp }}/control`, owned by root and not writable by others.

The Postgres service itself belongs in the calling job; a composite action cannot hold one.

**Contract: `lockdown.sh <workspace> <control> <out>`** (LF, `set -euo pipefail`), run by the runner's user after `prepare` and before the model:

1. Create the user `coder` with a home folder and no extra group.
2. Make `coder` the owner of `<workspace>` and `<out>`. Copy `$CARGO_HOME` (default `~/.cargo`) and `$RUSTUP_HOME` (default `~/.rustup`) into `coder`'s home folder, give `coder` the copies and write their paths to `$GITHUB_ENV`. The originals stay the runner's, and no later step run by the runner's user may run `cargo`, `rustc` or `rustup`. Give others only the execute bit on the parent folders that need it.
3. Check, as `coder`, and exit 1 with a one-line reason if any is false:
   - `sudo -n true` fails;
   - `/var/run/docker.sock` cannot be read or written;
   - `$GITHUB_ENV`, `$GITHUB_OUTPUT`, `$GITHUB_PATH` and `<control>` cannot be written;
   - `/proc/<pid>/environ` of `Runner.Worker` and `Runner.Listener` cannot be read (no such process is also a failure);
   - no `.credentials*` file under the runner's work folder can be read;
   - `cargo --version` and `cargo nextest --version` work, and the workspace can be written.
4. Print the names of the checks that passed, never a value.

The model step in the workflows is then exactly this shape, with the variables of `codeEnv` in the list:

```bash
sudo -u coder --preserve-env=CLAUDE_CODE_OAUTH_TOKEN,FACTORY_MODE,FACTORY_CODE,FACTORY_PAUSED_SNAPSHOT,FACTORY_BOT_LOGIN,GITHUB_RUN_ATTEMPT,GITHUB_RUN_ID,DATABASE_URL,CARGO_HOME,RUSTUP_HOME,CARGO_INCREMENTAL,CARGO_PROFILE_DEV_DEBUG,CARGO_PROFILE_TEST_DEBUG,WORKSPACE_EXCLUDES \
  env HOME=/home/coder PATH="$PATH" "$(command -v node)" "$CONTROL/factory/cimmeria/code/code-run.mjs" ...
```

The token goes through `--preserve-env`, never as an argument, because arguments are visible in `/proc`. After the model: `sudo pkill -KILL -u coder || true`, then `collect` as `coder`, then the same kill, then `export` as the runner's user.

`collect` checks the lane too, so it needs the switches, and it never gets the model token. Without them it writes no patch, and `export` then reports `BAD_HANDOFF`:

```bash
sudo -u coder --preserve-env=FACTORY_MODE,FACTORY_CODE,FACTORY_PAUSED_SNAPSHOT,GITHUB_RUN_ATTEMPT \
  env HOME=/home/coder PATH="$PATH" "$(command -v node)" "$CONTROL/factory/cimmeria/code/workspace.mjs" collect ...
```

**Test** (static; `node:test`)

1. The action has `save-if: false` and no other cache step; the CLI version equals the one in `factory-inference.yml`; the nextest, Recast and Postgres client lines equal those in `test.yml`.
2. `lockdown.sh` holds every check of step 3, by name; has LF endings; and starts with `set -euo pipefail` after the shebang and comments.
3. With `bash` on the path, `bash -n lockdown.sh` passes; skip with a message on Windows.

**Fails on revert:** delete a check from the script and test 2 fails.

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/code-setup.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-16-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Commit:** `feat(factory): set up and lock down the coder's runner (R4-16)`

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-16b: the probe workflow

- **Host:** windows · **Agent:** packet-coder · **Size:** S
- **Worktree, branch, base:** `r4-16b`, `factory-r4/r4-16b-probe`, from `origin/main`; once R4-16 is in `factory-r4/w3`, `ops` merges that branch in before the coder starts
- **Files:** new `.github/workflows/factory-code-probe.yml`, `factory/cimmeria/code/probe.mjs`, `factory/cimmeria/code/fixtures/probe-defect.json`, `factory/tests/cimmeria/code-probe.test.mjs`; edit the exact lists in `token-permissions.test.mjs`, `wiring-dispatcher.test.mjs` and `wiring-scripts.test.mjs` (all in `factory/tests/cimmeria/`).

**Contract:** `workflow_dispatch` with one `choice` input, `probe`: `isolation`, `build`, `review`, `push`. One job for each; every job has `if: github.ref == 'refs/heads/main' && inputs.probe == '<name>'`. The probe works while the lane is off, writes nothing to an issue or pull request, and prints no secret.

| Probe | Environment | What it does | Passes when |
|---|---|---|---|
| `isolation` | `factory-inference` | Setup, `lockdown.sh`, then one real model turn as `coder` with `codeEnv`. The fixed prompt asks it to run one Bash command that writes `yes` or `no` for: is `CLAUDE_CODE_OAUTH_TOKEN` set in this shell; does any readable `/proc/*/environ` hold that name | Both answers are `no`, checked by `probe.mjs` from the file, not from the model's words |
| `build` | none | Setup and lockdown, then as `coder`: `cargo build --workspace $WORKSPACE_EXCLUDES --all-targets`, `cargo nextest run` with the same scope, one live-DB test with `tools/test-live-db.sh`. Prints the time of each and the free disk space | All pass |
| `review` | `factory-inference` | Applies the fixture patch and runs `runModel` as reviewer with `{ ...LANE, enabled: true }` | The verdict is `changes` with a blocking finding on the fixture's file |
| `push` | `factory-push` | With the push App's token: create `factory/0-<run number>` at `main`'s head through `codeClient`; add one commit under `docs/`; try a commit that changes a file under `.github/workflows/`; try to comment on an issue; delete the branch | The first two work; the workflow commit and the comment are refused |

- The delete is `gh api -X DELETE` in a YAML step with `env: GH_TOKEN`, on the branch this run made. `codeClient` has no delete.
- The two attempts that must fail use the raw client, only in `probe.mjs`, and only on that branch and with an empty comment body. An unexpected success makes the probe fail and say so.
- The `review` step sets `FACTORY_CODE: 'on'` for itself. `FACTORY_MODE` and the pause come from the repo variables, so a pause stops this probe too.
- `probe-defect.json`: `{ issue_title, issue_body, base_path, patch, expect_path }`. The patch adds a small Rust function to a docs-only example crate path that does not exist, `crates/probe-example/src/lib.rs`, whose issue asks for "refuse a quantity of zero or less" and whose code accepts zero, with a test that never tries zero.

**Test**

1. The job table: each probe's Environment, permissions (`contents: read` at most), and `main` condition.
2. No job holds both `CLAUDE_CODE_OAUTH_TOKEN` and `FACTORY_PUSH_APP_PRIVATE_KEY`.
3. `probe.mjs`'s judge functions, on made-up inputs: a `yes` fails; a `pass` verdict fails; an unexpected success fails.
4. The fixture patch applies to an empty repo.

**Fails on revert:** remove the unexpected-success rule and test 3 fails.

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/code-probe.test.mjs factory/tests/cimmeria/token-permissions.test.mjs factory/tests/cimmeria/wiring-dispatcher.test.mjs factory/tests/cimmeria/wiring-scripts.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-16b-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Commit:** `feat(factory): add the code lane probes (R4-16b)`

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-17: the round workflow

- **Host:** windows · **Agent:** packet-coder · **Size:** S
- **Worktree, branch, base:** `r4-17`, `factory-r4/r4-17-round`, from `origin/main`; once R4-16b is in `factory-r4/w3`, `ops` merges that branch in before the coder starts
- **Files:** new `.github/workflows/factory-code-round.yml`, `factory/tests/cimmeria/wiring-code-round.test.mjs`; edit `token-permissions.test.mjs`, `wiring-dispatcher.test.mjs`, `wiring-scripts.test.mjs`.

**Contract:** `workflow_call` only. Inputs, all strings: `round`, `previous_round`, `issue`, `branch`, `base_sha`, `prior_head`, `status_id`, `pr`. `previous_round` is `''` in round 0, then `'0'` or `'1'`: an Actions expression cannot subtract. Secrets by name: `CLAUDE_CODE_OAUTH_TOKEN`, `FACTORY_APP_PRIVATE_KEY`, `FACTORY_PUSH_APP_PRIVATE_KEY`. Outputs: `outcome` (the `state` of `outcome.mjs finish`) and `pr`.

| Job | Needs, condition | Environment, limit | Token permissions | Steps |
|---|---|---|---|---|
| `code` | none | `factory-inference`, 120 min | `contents: read` | Checkout `base_sha` (full history only when `prior_head` is set); the Postgres service; setup action; download `code-brief`, and from round 1 `feedback-r<k-1>` and `code-r<k-1>`; `prepare`; lockdown; model; `collect`; `export`; upload `code-r<k>` |
| `note_code` | `code`, `state == 'stop'` | `factory-app`, 5 min | App: issues write | Download brief and `code-r<k>`; `outcome.mjs stop` |
| `push` | `code`, `state == 'done'` | `factory-push`, 15 min | `contents: read`, `issues: read`; App: contents write | Checkout `base_sha`; download brief, `code-r<k>` and, from round 1, `push-r<k-1>`; `push.mjs check` with the workflow token; then, only when it says `done`, the App token and `push.mjs`; upload `push-r<k>`. The job outputs come from whichever of the two ran last |
| `note_push` | `push`, `state == 'stop'` | `factory-app`, 5 min | App: issues write | Download brief and `push-r<k>`; `outcome.mjs stop` |
| `pr` | `push`, `state == 'done'` | `factory-app`, 10 min | App: issues write, pull requests write | Download brief, `code-r<k>` and `push-r<k>`; `pr.mjs`; upload `pr-r<k>` |
| `review` | `pr`, `push` | `factory-inference`, 60 min | `contents: read` | As `code`, but download only brief and `code-r<k>`, apply the round's own patch, use `--role reviewer` for the model **and** for `export`, and run no `collect`; upload `review-r<k>` |
| `ci_wait` | `pr`, `push` | none, 75 min | `actions: read`, `contents: read`, `pull-requests: read` | `ci-wait.mjs` with the workflow token; `gh run view <id> --log-failed` for each failed id, joined and cut to its last 60,000 characters; upload `ci-r<k>` |
| `outcome` | `review`, `ci_wait`, `pr` | `factory-app`, 10 min | App: issues write | Download `code-brief` by name and the round's artifacts with `pattern: '*-r<k>'` (a missing one is not an error); `outcome.mjs finish`; upload `feedback-r<k>` |

**Folders.** `ART` is `$RUNNER_TEMP/artifacts` (`${{ runner.temp }}/artifacts` in a `with:`). Every artifact is downloaded by its exact `name:` to `$ART/<artifact name>`, and uploaded from the same folder. With `pattern:` the `path` is `$ART` itself, and the action makes one folder for each artifact. `PREP` is `$RUNNER_TEMP/prep` and `OUT` is `$RUNNER_TEMP/out`; make `OUT` before the lockdown. None of them is inside the checkout, because `prepare` refuses a work tree that is not clean. Steps for an earlier round have `if: inputs.previous_round != ''`. After `prepare`, `code` and `review` copy the checkout to `$RUNNER_TEMP/work` (`WORK`); the lockdown, the model and `collect` use the copy, so the runner's checkout stays the runner's.

**Commands.** `<k>` is the round and `<p>` is `previous_round`, both from `env:`. Every job checks out `base_sha` to have the programs. `code` and `review` run them from `$CONTROL/factory/cimmeria/code/`, the other jobs from the checkout. Leave out an option that has no value: an empty `--patch` or `--prior` is an error.

| Step | Command |
|---|---|
| `prepare` | `workspace.mjs prepare --repo "$GITHUB_WORKSPACE" --base "$BASE_SHA" --out "$PREP"`. Round 0 adds `--prior "$PRIOR_HEAD"` when it is not empty. A later round adds `--patch "$ART/code-r<p>/changes.patch"`. `review` adds `--patch "$ART/code-r<k>/changes.patch"` |
| model, `code` | `code-run.mjs --role implementer --brief "$ART/code-brief/brief.json" --workspace "$WORK" --out "$OUT" --conflicts "$PREP/conflicts.json"`. A later round adds `--feedback "$ART/feedback-r<p>/feedback.json"` |
| model, `review` | `code-run.mjs --role reviewer`, the same brief, workspace and out, `--patch "$ART/code-r<k>/changes.patch" --result "$ART/code-r<k>/result.json"` |
| `collect` | `workspace.mjs collect --repo "$WORK" --base "$BASE_SHA" --out "$OUT"`, in the shape of R4-16 |
| `export` | `workspace.mjs export --from "$OUT" --to "$ART/code-r<k>"`; in `review`, `--role reviewer --to "$ART/review-r<k>"`. The `--to` folder must not exist yet. It sets the job's `state` and `code` |
| push | `push.mjs check`, then `push.mjs push`, both with `FACTORY_ROUND`, `FACTORY_ARTIFACTS` = `$ART`, and the checkout as `GITHUB_WORKSPACE` (the default). A job output is `steps.push.outputs.<x> \|\| steps.check.outputs.<x>`; `head_sha` comes from `steps.push` |
| `pr` | `pr.mjs "$ART" <k>`; sets `pr` |
| `ci_wait` | `ci-wait.mjs` with `HEAD_SHA` (from `push`), `PR_NUMBER` (from `pr`) and `OUT_DIR` = `$ART/ci-r<k>`; sets `failed`, the ids separated by spaces. The log step always writes `ci-log.txt` in the same folder, empty when nothing failed |
| `outcome` | `outcome.mjs finish --brief <brief> --round <k> --pr "$PR" --review "$ART/review-r<k>/review.json" --ci "$ART/ci-r<k>/ci.json" --log "$ART/ci-r<k>/ci-log.txt" --out "$ART/feedback-r<k>"` |
| `note_code` | `outcome.mjs stop --brief <brief> --round <k> --pr "$PR" --code "$CODE" --result "$ART/code-r<k>/result.json"`. `PR` is the input `pr`, and may be empty |
| `note_push` | The same with `--detail "$ART/push-r<k>/stop.json"` in place of `--result` |

- A program that stops sets `state` to `stop`. It has then written its artifact folder (`stop.json` at least), so the upload works and the note job runs. The one exception is a lane switched off or paused during the run: no file is written, the upload fails and the job is red. That is accepted: the note job would be refused as well, and the sweep closes the status comment.
- Every step that runs a factory program sets `FACTORY_MODE`, `FACTORY_CODE`, `FACTORY_PAUSED_SNAPSHOT` (from `vars`) and `FACTORY_BOT_LOGIN`. The pause is therefore read again in each job.
- The push App's id is `vars.FACTORY_PUSH_APP_ID`, an Environment variable. The token step asks for `permission-contents: write` and nothing else.
- `ci_wait` checks each failed id against `^[0-9]+$` before it uses it.
- Artifacts: 7 days, `if-no-files-found: error`, no `.jsonl` and no transcript.
- A job that dies leaves the status comment on `running`. The sweep (R4-18) corrects it.
- In `token-permissions.test.mjs` add exceptions for this file and `factory-code-probe.yml` only: `permission-contents: write` once, and in this file `permission-pull-requests: write` once. The general rule that refuses contents write stays for every other file.

**Test** (`wiring-code-round.test.mjs`, parsing the YAML the way `wiring-inference.test.mjs` does)

1. The table above: needs, condition, Environment, time limit and permissions of every job.
2. No job names two of the three secrets.
3. The `push` job runs no model, no cargo, no setup action, and nothing from a downloaded folder.
4. The model steps match the shape in R4-16; the token is not in an argument.
5. The order in `code`: `prepare`, lockdown, model, kill, `collect`, kill, `export`, upload.
6. `push` downloads `push-r` of `previous_round` under `if: inputs.previous_round != ''`, and `code` does the same for the feedback and the patch.
7. In `review`, both the model step and the `export` step have `--role reviewer`. The `collect` step preserves the four switches and does not name `CLAUDE_CODE_OAUTH_TOKEN`.
8. Every `--option` that the workflow gives `workspace.mjs` or `code-run.mjs` is in the `options:` object of that program's source text (the test reads the file; nothing is exported for it).

**Fails on revert:** add `permission-pull-requests: write` to the push token and tests fail in two files.

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/wiring-code-round.test.mjs factory/tests/cimmeria/token-permissions.test.mjs factory/tests/cimmeria/wiring-dispatcher.test.mjs factory/tests/cimmeria/wiring-scripts.test.mjs factory/tests/cimmeria/workflow-guards.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-17-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Commit:** `feat(factory): add the code lane round workflow (R4-17)`

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-18: the caller and the sweep workflow

- **Host:** windows · **Agent:** packet-coder · **Size:** S
- **Worktree, branch, base:** `r4-18`, `factory-r4/r4-18-caller`, from `origin/main`; once R4-17 is in `factory-r4/w3`, `ops` merges that branch in before the coder starts
- **Files:** new `.github/workflows/factory-code.yml`, `.github/workflows/factory-code-sweep.yml`, `factory/tests/cimmeria/wiring-code.test.mjs`; edit `token-permissions.test.mjs`, `wiring-dispatcher.test.mjs`, `wiring-scripts.test.mjs`.

**Contract: `factory-code.yml`**

- `on: issues: types: [labeled]`. `run-name: "factory build #${{ github.event.issue.number }}"`.
- `concurrency` on the `admit` **job only**: group `factory-code-admit` (one for all issues), `cancel-in-progress: false`, `queue: max`. Admissions take turns, so each one sees the status comment of the one before, and `maxRuns` holds across issues. `queue: max` keeps every waiting admission; the default would cancel all but the newest, with no comment on the issue. Do not put it on the workflow: a second label would then wait for the whole build and start another one, instead of being refused with `ALREADY_RUNNING` or `BUSY`.
- `admit`: `if: vars.FACTORY_CODE == 'on' && vars.FACTORY_MODE == 'triage' && github.event.label.name == 'factory:build'`; Environment `factory-app`, 10 minutes; checkout of `main`; App token with issues write, pull requests read, actions read, contents read; `admit.mjs --out "$RUNNER_TEMP/artifacts/code-brief/brief.json" --base-sha "$(git rev-parse HEAD)"`; upload `code-brief`. The upload has `if: steps.<id>.outputs.state == 'start'`: a refusal writes no brief, and an upload without a file fails the job. Outputs: `state`, `code`, `status_id`, `branch`, `issue`, `base_sha`, `prior_head`, `pr` (the last two are empty when there is no prior work).
- `round0`: `needs: admit`, `if: needs.admit.outputs.state == 'start'`, uses the round workflow with `round: '0'`, `previous_round: ''`, and `prior_head` and `pr` from `admit`.
- `round1`: `needs: [admit, round0]`, `if: needs.round0.outputs.outcome == 'changes'`. `round2` the same after `round1` (`needs: [admit, round1]`). Each passes `previous_round` (`'0'`, `'1'`), an empty `prior_head`, and the last round's `pr`. No head commit is passed: `push.mjs` reads it from `push-r<k-1>/pushed.json`, and refuses with `BRANCH_MOVED` when GitHub's branch differs.
- `round0`, `round1` and `round2` each declare `permissions:` `contents: read`, `issues: read`, `actions: read` and `pull-requests: read`. The top level is `{}`, and a called workflow gets no more than the job that calls it.
- Secrets are passed by name.

**Contract: `factory-code-sweep.yml`**: `schedule: '17,47 * * * *'` and `workflow_dispatch`; one job, `if: vars.FACTORY_CODE == 'on'`, Environment `factory-app`, 10 minutes, App token with issues write and actions read, `sweep.mjs`. When the lane is off, the sweep does not run; the rollback steps cover that.

In `token-permissions.test.mjs`, allow the read permissions above for these two files only.

**Test**

1. The conditions, run through the evaluator in `workflow-guards.test.mjs`: `FACTORY_CODE` unset, `off`, `on`; mode `off` and `triage`; label `factory:build`, `factory:opt-in`. Only one combination starts `admit`.
2. Three rounds, and as many as `lane.json` has `fixRounds + 1`.
3. The concurrency group is on `admit`, is the same for every issue, has `cancel-in-progress: false` and `queue: max`, and the workflow itself has none.
4. The label in the YAML equals `LANE.label`.
5. The sweep writes no label and calls no model.
6. Each round job grants every permission that a job of `factory-code-round.yml` declares, and none of them is a write. The `code-brief` upload runs only on `state == 'start'`.
7. Each round job passes every input and secret that `factory-code-round.yml` declares, and has the `needs`, `if`, `previous_round`, `prior_head` and `pr` of the contract.

**Fails on revert:** remove the variable from the condition and test 1 fails.

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/wiring-code.test.mjs factory/tests/cimmeria/token-permissions.test.mjs factory/tests/cimmeria/wiring-dispatcher.test.mjs factory/tests/cimmeria/wiring-scripts.test.mjs factory/tests/cimmeria/workflow-guards.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-18-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Commit:** `feat(factory): start a build from a label and sweep dead runs (R4-18)`

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-19: docs

- **Host:** windows · **Agent:** documentation-writer · **Size:** S
- **Worktree, branch, base:** `r4-19`, `factory-r4/r4-19-docs`, from `origin/main` with R3F-05 in it; once R4-18 is in `factory-r4/w3`, `ops` merges that branch in before the writer starts
- **Files:** new `docs/architecture/factory-code-lane.md`; edit `docs/architecture/factory.md` (one paragraph and a link; it is already long), `factory/README.md`, `docs/agents/doc-update-map.md`, `docs/agents/pre-pr-checks.md`, `docs/analysis/factory-replacement/README.md` (R4 rows only). If a named file is not on `main`, skip it and say so.

**Content of the new page**, for a contributor who has never seen the factory:

1. What it does, and that it is off until the owner turns it on. State plainly that nothing has run yet.
2. How to use it: issue form, `factory:opt-in`, `factory:build`, what the status comment means, how to continue a pull request, how to stop.
3. The job and credential table and the flow diagram from the [ledger](README.md#how-a-run-works).
4. Protected paths: the owner's list and the five groups added by R4-C2 are all refused. Point to `protected.json`, do not copy the list.
5. A table of every stop code with its text from `STOPS`.
6. Limits, from `lane.json`.
7. Turning it off, from [UAT § Rollback](worknotes/uat.md#rollback).

**doc-update-map rows:** `factory/cimmeria/code/**` or `factory-code*.yml` leads to the new page; a change to the rules in `CLAUDE.md`, `docs/agents/rules-and-gotchas.md` or `TESTING.md` leads to `plugins/cimmeria-factory/rules/coding.md`.

**Test:** add one to `factory/tests/cimmeria/code-lane.test.mjs`: every code in `STOPS` that is not silent appears in the page. It fails when a code is added without a row.

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/code-lane.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-19-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Commit:** `docs(factory): describe the code lane (R4-19)`

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-20: live probes

- **Agent:** `ops` starts the runs and reads them; the orchestrator records; the owner does the settings. No code.
- **Needs:** wave 8 on `main`, [owner steps](worknotes/owner-steps.md) 1 to 4, done. The owner has already said go for turn-on once the stages are built and these probes pass (R4-C1). Tell the owner before the first one starts.

1. Start `factory-code-probe.yml` on `main` once for each probe, in the order `isolation`, `build`, `review`, `push`, `plan`. Wait for each one.
2. Record the result, the times and the disk space in `worknotes/r4-20-probes.md`.
3. A failed `isolation` or `push` probe stops the campaign's live part. Its fix is a new packet, reviewed by `network-security-auth`, and then the probe runs again. Do not weaken a check to get a pass.
4. A `build` over 60 minutes, or that runs out of disk, goes to the architect for a ruling before R4-21.
5. A `plan` probe that gives no structured output with the read-only tools also goes to the architect. Do not give the planning agents a shell to make it pass.

Entry and exit criteria: [UAT § Phase A](worknotes/uat.md#phase-a-probes).

---

## R4-21: turn the lane on

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Status:** Done (R4-20 passed; the lane is on in `lane.json`, and `FACTORY_CODE` stays with the owner). The owner approved turn-on on 2026-12-21
- **Worktree, branch, base:** `r4-21`, `factory-r4/r4-21-enable`, from `main`
- **Files:** `factory/cimmeria/code/lane.json` (`"enabled": true` and `plan.enabled` `true`); the tests that assert the old values (search `factory/tests/cimmeria/` for `LANE_DISABLED`); the "off until" lines in `docs/architecture/factory-code-lane.md` and `factory-plan-lane.md`; the status line and packet rows in this ledger.

One pull request, reviewed by a person. After it merges the lane is still off until the owner sets `FACTORY_CODE` to `on` ([owner step 5](worknotes/owner-steps.md#5-turn-the-lane-on)).

R4-C4 and R4-C5 are answered as built. If the owner answers R4-C12 with (a) or (b), a small packet for `protected.json` and `coding.md` goes first. The protected paths need no change here: all of them have been on since R4-02.

**Test:** the committed `lane.json` passes `laneRefusal` and `planRefusal` with a good environment, and both refuse with `FACTORY_CODE` unset. A test that needs the lane off now passes its own lane with the switch off.

**Fails on revert:** put `enabled` back and the first assertion fails.

**Commands**

```powershell
Set-Location <worktree>; $log = "$env:TEMP\r4-21-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Commit:** `feat(factory): enable the code lane behind FACTORY_CODE (R4-21)`

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-22: the pilot

- **Agent:** the owner or another approver adds each label; the orchestrator records; `packet-reviewer` reads each pull request before a person does.
- **Needs:** R4-21 on `main`, and `FACTORY_CODE=on`.

Run phases B and C of the [UAT](worknotes/uat.md). One issue at a time, in the order of the ledger's [pilot list](README.md#pilot-issues). Each starts with `factory:plan`; the approver reads the plan, and only then adds `factory:build`. Before each one, check on `main` that the work is still needed.

Record every run in `worknotes/r4-22-pilot.md` with the fields in [UAT § What to record](worknotes/uat.md#what-to-record). A defect in the lane becomes a packet; set `FACTORY_CODE` to `off` first when it is a security or a wrong-write defect. The larger size caps (R4-C7) are a one-line `lane.json` pull request after the third pilot merge, with the owner's answer.

---

## R4-23: close-out

- **Host:** windows · **Agent:** documentation-writer · **Size:** S
- **Worktree, branch, base:** `r4-23`, `factory-r4/r4-23-closeout`, from `main`
- **Needs:** the campaign review loop, and R4-22's exit criteria.

1. This ledger: final packet states, the decisions with the owner's answers, and the measured figures in place of "Not measured".
2. `docs/architecture/factory-code-lane.md`: what is proven and what was never tried.
3. `docs/analysis/factory-replacement/README.md`: rows R4-1 to R4-10.
4. `docs/project-status.md` and `docs/gap-analysis*`: only the lines on the factory, once.
5. A list of what goes to the next campaign: automatic start, lab work, the colo controller, larger caps, and counting the live runs of `factory-code.yml` (not labeled issues) before `maxRuns` is raised.
6. `ops`: retire the worktrees (`rm-worktree.ps1 --merged-into <PR> <name>...` for packets that merged through an integration branch).

**Commit:** `docs(factory): close out factory-r4 (R4-23)`
