# factory-replacement: work packets (rules, contract, wave 1)

> **Type:** Reference · **Audience:** packet-coder, rust-gameserver-dev, documentation-writer, packet-reviewer · **Updated:** 2026-12-16
> **Companions:** [ledger](README.md), [waves 2-4, 5c and close-out](packets-w2-w5.md), [wave 5a and the W5 rules](packets-w5a.md), [wave 5b](packets-w5b.md), [review reconciliation](worknotes/astra-review.md), [resume card](RESUME.md)

## Dispatch

- **Base:** every packet branch starts at the current `factory-replacement/fr-main` SHA, which `ops` creates as "branch at SHA". The branch is `factory-replacement/FR-NN-<slug>` and the worktree is `fr-NN`, at `<repo>\.claude\worktrees\fr-NN`. Never base on local `main`.
- **Merge:** `ops` merges no-ff into `fr-main` in the order each wave lists, then retires the packet worktree. Nothing is pushed: pushing and the campaign PR are D-FR15 (owner).
- **Reviews:**
  - packet-reviewer reviews every packet, at most 3 passes.
  - At each wave boundary, one wave review of the `fr-main` diff for that wave.
  - One campaign review before FR-26.
- **Donor:** `<donor>` is the read-only clone `_donor\skid-patrol-2219`, a sibling folder of the main checkout. The brief gives its absolute path. Read it only with `git -C <donor> show 7979a4e6c2a24cd5428da8cf5432efb86d8fa724:<path>`.
- **Report:** at `<wt>\.claude\reports\factory-replacement\FR-NN-<role>.md`. Return exactly one line: `FR-NN <done|blocked|failed> <sha|-> <report-path>`.

## Rules (every packet; read these before starting)

1. **Host: windows.** Use PowerShell only, never Bash. Run every command in the foreground as `Set-Location <wt>; <command>`, and use absolute paths in `[IO.File]` calls.
2. **No cargo.** Python runs only through the lane: `pwsh tools/build-lane/lane.ps1 python ...`. Node runs directly: `npm run test:factory`, or `node --test --import ./factory/tests/setup.mjs <file>`.
3. **Git:**
   - Edit only the files your packet names.
   - Stage explicit paths with `git add <paths>` and make one commit with the given subject and the attribution lines from the brief.
   - Never `git stash`, push, `git worktree prune`, switch branches or amend.
4. **Line endings:**
   - `factory/**`, `.github/**` and `package.json` use LF.
   - `docs/**/*.md` uses CRLF. After writing one, run: `$p='<abs>'; $t=[IO.File]::ReadAllText($p) -replace "`r?`n","`r`n"; [IO.File]::WriteAllText($p,$t)`
   - Any other file keeps its current endings. Check with `git ls-files --eol <file>`.
5. **Size caps:** a file you write is at most 500 lines (soft) and 700 (hard). Donor files of 500-700 lines stay whole. Nothing goes over 700.
6. **Generated blocks:** never hand-edit `<!-- gen:NAME -->` blocks. Regenerate with `Set-Location <wt>; pwsh tools/build-lane/lane.ps1 python tools/docs-gen/regen.py --skip-crate-graph`.
7. **Secrets and the network:**
   - No secret, token, real GitHub login, IP or account name goes in any file.
   - Tests never read a real token and never reach the network.
   - Never modify the donor.
8. **Donor-derived files** change only through `node factory/upstream/sync.mjs` (§ C2). A hand edit is recorded with `sync.mjs record-local`; otherwise the parity test fails.
9. **Tests:**
   - Use `node:test`.
   - Every new test must fail when your change is reverted; say how in the report.
   - Skip a donor case only through a manifest `skip` entry (T4) with a reason.
10. **Markdown:** lint every `.md` you touch with `Set-Location <wt>; npx --yes markdownlint-cli2 --no-globs <files>` (`--no-globs` stops it linting the whole tree).

## Contract

> **Wave 5 amendments (2026-12-16).** After the independent review ([worknotes/astra-review.md](worknotes/astra-review.md)), § C4a, C5a, C6a, C7a and C9-C12 in [packets-w5a.md](packets-w5a.md#contract-amendments-w5) and § C13-C17 in [packets-w5b.md](packets-w5b.md#contract-amendments-w5b-w5c) amend C1-C8. Where they conflict, the amendment wins. In short: C1 gains `lifecycle`, `pipeline`, `converge`, `origin`, `paths`, `agent-env` and the skip registry; C3's workflow becomes a job in `ci`; C4 gains 2 codes (18), command classes, approval generations and an atomic gate; C5's `setClientFactory` becomes `setTransportFactory` under the guard, and pause is checked live before every write; C6 and C7 gain event sequences and attempted, forwarded and effective counts. The FR-22 rulings ([FR-22.md](worknotes/FR-22.md), [FR-22-r2.md](worknotes/FR-22-r2.md)) stay authoritative for FR-22 itself, except r2's D3 (soft pause), which § C10 supersedes.

### C1. Layout

```text
factory/
  README.md                 what this is, the mode (off), how to test            FR-05
  cli.mjs                   entry: COMMANDS, the entry guard, re-exports         FR-15, FR-16, FR-22
  commands/                 donor cli.mjs split (§ C5) plus trace.mjs            FR-15, FR-16, FR-22
  lib/*.mjs                 51 donor libs plus effects-common.mjs                FR-07..FR-14
  schemas/*.json            18 donor schemas                                     FR-08
  cimmeria/                 Cimmeria-owned: policy.mjs, policy.json, guard.mjs,  FR-04, FR-17,
                            fake-github.mjs, trace.mjs, workflow-guards.mjs,     FR-18, FR-22,
                            reference-scan.mjs, reference-allowlist.json         FR-24
  upstream/                 manifest.json, batches/FR-NN.json, sync.mjs,         FR-06
                            transforms.mjs, NOTICE.md
  tests/
    setup.mjs               preloaded into every test process                    FR-05
    *.test.mjs              ported donor tests                                   FR-07..FR-21
    upstream.test.mjs       parity and transform tests                           FR-06
    cimmeria/*.test.mjs     Cimmeria tests                                       various
    fixtures/<donor dir>/   donor fixtures
    fixtures/cimmeria/      traces/ and rejections/                              FR-22, FR-23
```

The test script is `"test:factory": "node --test --import ./factory/tests/setup.mjs \"factory/tests/**/*.test.mjs\""`. The root `package.json` never gets a `"type"` field.

### C2. Upstream manifest, batches, transforms

`factory/upstream/manifest.json`:

```json
{
  "donor": { "repo": "SandboxServers/skid-patrol-2219", "sha": "7979a4e6c2a24cd5428da8cf5432efb86d8fa724" },
  "transforms": { "T1": "<one-line description>", "T2": "...", "T3": "...", "T4": "...", "T5": "...", "T6": "...", "T7": "..." },
  "localChanges": { "L1": "<description>", "L2": "...", "L3": "...", "L4": "..." },
  "loginHashes": ["56d3a60cba422c20d4780883a41ca4fe764b025bed38cfd94ad18cd2341a4e7f"],
  "cimmeriaOwned": ["factory/cimmeria/**", "factory/upstream/**", "factory/tests/cimmeria/**", "factory/tests/fixtures/cimmeria/**",
                    "factory/tests/setup.mjs", "factory/tests/upstream.test.mjs", "factory/README.md", "factory/commands/trace.mjs"],
  "batches": ["FR-07", "FR-08", "FR-09", "FR-10", "FR-11", "FR-12", "FR-13", "FR-14", "FR-15", "FR-19", "FR-20", "FR-21"],
  "dropped": [{ "source": "factory/lib/capture.mjs", "why": "Unreal capture" }],
  "deferred": [{ "source": ".github/workflows/factory.yml", "release": "R3", "why": "live workflow" }]
}
```

`factory/upstream/batches/FR-NN.json`. Each import packet edits only its own batch file:

```json
{
  "batch": "FR-07", "imported": false,
  "libs": ["actions"], "tests": ["actions"], "schemas": [], "fixtures": ["factory-metrics"],
  "hand": [{ "source": "factory/lib/effects.mjs", "into": ["factory/lib/effects.mjs", "factory/lib/effects-common.mjs"], "local": ["L2"] }],
  "overrides": { "factory/tests/x.test.mjs": {
    "skip": [{ "test": "<exact case name>", "why": "R3: reads .github/workflows/factory.yml" }],
    "replace": [{ "from": "<exact text>", "to": "<text>", "why": "<reason>" }],
    "split": [{ "dest": "factory/tests/x-1.test.mjs", "first": "<case name>" }],
    "local": ["L1"] } },
  "hashes": { "factory/lib/actions.mjs": { "source": "<sha256>", "dest": "<sha256>", "base": "<sha256>" } },
  "exports": { "factory/lib/effects.mjs": ["planEffects"] }
}
```

**Naming convention:**

| Kind | Source | Destination |
|---|---|---|
| lib `x` | `factory/lib/x.mjs` | the same path |
| test `x` | `tests/x.test.mjs` | `factory/tests/x.test.mjs` |
| schema `x` | `factory/schemas/x.json` | the same path |
| fixture directory `d` | every file under `tests/fixtures/d/` | `factory/tests/fixtures/d/` |

`hand` entries are copied with transforms by `import` and then split by hand. Every file in their `into` list is hash-pinned, and `exports` lists the donor's exported names. Hashes are sha256 hex of the LF bytes.

**Transforms, applied in this order:**

| Id | Applies to | Rule |
|---|---|---|
| T1 | all | Replace `skid-patrol-factory` with `cimmeria-factory`, then `skid-factory` with `cimmeria-factory`, then `skid_factory` with `cimmeria_factory` |
| T2 | libs, tests | Regex `\bSKID_` becomes `CIM_` |
| T3 | tests | These string replacements, in order:<br>1. `'../factory/` becomes `'../`.<br>2. `new URL('..', import.meta.url)` becomes `new URL('../..', import.meta.url)`.<br>3. On lines containing `fileURLToPath(import.meta.url)`, a trailing `, '..')` becomes `, '..', '..')`.<br>4. `'tests/fixtures/` becomes `'factory/tests/fixtures/`.<br>After T3, `ROOT` is the repository root again, so `join(ROOT, 'factory', 'cli.mjs')` still resolves. |
| T4 | tests | For each `skip`, rewrite the single occurrence of `test('<name>',` (or with `"` or a backtick) to `test('<name>', { skip: '<why>' },`, keeping the space that follows. It is an error if the name is not found exactly once. |
| T5 | any | Each `replace` is an exact string replacement. It is an error if `from` is absent. |
| T6 | tests | `split`: cut the file at column-0 `test(` lines. Each part gets the header (the text before the first column-0 `test(`) plus every segment from its `first` case up to the next part's `first`. Helper code between cases stays with the case before it. If a part then fails with a ReferenceError, add a T5 `replace` that copies the helper into the header. |
| T7 | all | Every word matching `[A-Za-z0-9-]+` whose sha256 of the lowercase form is in `loginHashes` becomes `fixture-maintainer`. Real logins stay out of git; the map is the hash. |

**Local changes, each recorded with `record-local`:**

- **L1**, `config.mjs`, FR-08:
  - `factoryBotLogin` returns `env.FACTORY_BOT_LOGIN || null`.
  - `autofixUsers` reads only `FACTORY_AUTOFIX_USERS`, with no `FACTORY_REVIEWERS` fallback.
  - `INCREMENTAL_REVIEW_ENABLED = false`.
- **L2**, `effects.mjs`, FR-09: split, with donor lines 1-99 moving to `effects-common.mjs` and `effects.mjs` re-exporting them.
- **L3**, `cli.mjs`, FR-15 and FR-16: split into `commands/`; the 4 `capture-*` commands are dropped.
- **L4**, FR-22: policy wiring in `commands/shared.mjs` and the `cli.mjs` entry.

**`sync.mjs` CLI** (FR-06; every subcommand exits 1 on any problem):

- `node factory/upstream/sync.mjs import --donor <path> --batch FR-NN [--force]`
  - Checks that `git -C <donor> cat-file -e <sha>^{commit}` succeeds.
  - Reads each source with `git -C <donor> show <sha>:<source>`, applies the transforms, writes the destination with LF, fills in `hashes` (base = dest at import), and sets `imported: true`.
  - It is idempotent.
  - It refuses to overwrite a destination with `local` changes whose hash has moved, unless given `--force`.
- `node factory/upstream/sync.mjs record-local --dest <path> --id L<n> --why "<text>"`: updates `dest` and `exports` and adds the id to that destination's overrides `local`. Accepts several `--dest`.
- `node factory/upstream/sync.mjs check [--donor <path>]`. The checks:
  1. Every destination of an imported batch exists and its hash matches.
  2. Every file under `factory/lib`, `factory/schemas`, `factory/commands`, `factory/cli.mjs` and `factory/tests` that is not `cimmeriaOwned` is claimed by exactly one imported entry.
  3. Every `local` id is in `localChanges`, and every `skip` and `replace` has a non-empty `why`.
  4. With `--donor`, transform-only entries re-derive byte-identical, and `local` entries re-derive their `base`.
- Export parity: an export test imports each `exports` key and asserts that every name exists.

**Parity test:** `factory/tests/upstream.test.mjs` runs `checkParity({ root })` (offline check 1-3 plus export parity) and asserts that it finds no problems. It also unit-tests T1-T7 on sample strings. The T7 sample uses a test-only hash of `example-login`.

### C3. Tests and the workflow

**`factory/tests/setup.mjs`** sets the test environment as follows:

| Setting | Value |
|---|---|
| `FACTORY_BOT_LOGIN` | `cimmeria-factory[bot]` |
| `GH_TOKEN`, `GITHUB_TOKEN`, `FACTORY_MODE` | deleted |
| `CI` | `1` (the donor's `localToken()` then never runs `gh auth token`) |
| `globalThis.fetch` | throws `network disabled in factory tests: <url>`. A test that needs `fetch` stubs it itself. |
| `GIT_CONFIG_COUNT`, `GIT_CONFIG_KEY_<n>`, `GIT_CONFIG_VALUE_<n>` | add `core.autocrlf=false` once, so temp-repo checkouts stay LF on a Windows host (FR-14, [ruling](worknotes/FR-14.md)) |

**`.github/workflows/factory-tests.yml`:**

- Name `factory tests`.
- Triggers: `pull_request` and `push` to `main`, with paths `factory/**`, `.github/workflows/**`, `package.json`, `.gitattributes`.
- `permissions: contents: read`.
- One job `factory tests` on `ubuntu-latest` with `timeout-minutes: 10`. Its steps:
  1. `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` with `persist-credentials: false`.
  2. `actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0` with `node-version-file: .nvmrc`.
  3. `npm run test:factory`.
- No secrets and no `merge_group`. It is not required (D-FR20).

> **Superseded by FR-38 (D-FR23 default, which supersedes D-FR20):** `factory-tests.yml` is deleted. The same steps run as the `factory` job inside the `ci` workflow (`test.yml`), gated by a `factory` output of the `changes` job, and `ci gate` needs it, so `merge_group` is covered and no new required check exists. Spec: [packets-w5a.md § FR-38](packets-w5a.md#fr-38-ci-job-inside-ci-gate-and-the-trigger-matrix).

### C4. Policy module (`factory/cimmeria/policy.mjs`, FR-17)

```js
export const MODES = ['off', 'shadow', 'triage', 'pilot'];
export const CODES = ['MODE_OFF', 'PAUSED', 'BOT_LOOP', 'UNTRUSTED_ACTOR', 'UNSUPPORTED_ROUTE', 'NOT_OPTED_IN',
  'UNAUTHORIZED_APPROVAL', 'STALE_APPROVAL', 'INCOMPLETE_PACKET', 'UNSUPPORTED_KIND', 'UNSUPPORTED_COMMAND',
  'MALFORMED_RESULT', 'OP_NOT_ALLOWED', 'LABEL_NOT_ALLOWED', 'PROHIBITED_PATH', 'DUPLICATE_EFFECT'];
export class PolicyRejection extends Error { constructor(rejection) } // rejection: { code, reason, subject?, detail? }
export function loadPolicy(env = process.env, data = POLICY_JSON) // -> Policy
export async function admit({ event, payload }, policy, gh)        // -> { ok: true, subject } | { ok: false, rejection }
export function gateDecision({ agent, dispatchType, labels = [] }, policy) // -> { ok, rejection? }
export function filterWake(wakes, policy)                          // -> { kept, rejected: [{ wake, rejection }] }
export function gateEffects(effects, { subject, existingTexts = [] }, policy) // -> { kept, rejected: [{ index, effect, rejection }] }
export function checkPaths(files, policy)                          // -> rejection[] (PROHIBITED_PATH)
export function enforceEntry(command, policy)                      // -> { proceed: boolean, rejection? }
```

**`Policy` object:** `{ mode, paused, botLogin, optInLabel, approverRoles, triage: { events, ops, labels }, pilot, unsupportedAgents, unsupportedDispatch, unsupportedKinds, deniedCommands, prohibitedPaths }`.

**`loadPolicy`:**

- `mode` is `env.FACTORY_MODE` if it is listed in `MODES`, else `off`. `pilot` without `policy.json` `pilot.enabled === true` falls back to `off`.
- `paused` is `env.FACTORY_PAUSED === '1'` or `policy.json.paused`.
- `botLogin` is `env.FACTORY_BOT_LOGIN || null`.

**`policy.json` defaults:**

| Key | Default |
|---|---|
| `optInLabel` | `factory:opt-in` |
| `approverRoles` | `["admin", "maintain"]` |
| `triage.events` | `{ "issues": ["opened", "labeled", "reopened", "edited"] }` |
| `triage.ops` | `["comment", "addLabels", "removeLabel"]` |
| `triage.labels` | `["^kind:", "^area:", "^priority:", "^severity:", "^needs-spec$", "^needs-plan$"]` |
| `pilot` | `{ "enabled": false, "ops": [] }` |
| `unsupportedAgents` | `["content-builder", "story-writer", "originality-reviewer", "perf-sentinel", "playtest-analyst", "release-captain", "verify"]` |
| `unsupportedDispatch` | `["unreal.reported", "verify.requested", "playtest.*"]` |
| `unsupportedKinds` | `["content", "story"]` |
| `deniedCommands` | `["push", "republish", "checkpoint-resolve", "dependency-probe"]` |
| `prohibitedPaths` | `["^factory/", "^\\.github/", "^\\.claude/(agents\|skills\|settings)", "^tools/ci-runners/", "^tools/build-lane/", "^releases?/", "^game/", "^external/", "^db/scripts/"]` |

**`admit` order.** The first failure wins:

| Step | Rejection | Rule |
|---|---|---|
| 1 | MODE_OFF | The mode is `off`. No gh call is made. |
| 2 | PAUSED | Paused. |
| 3 | BOT_LOOP | The sender's `type` is `Bot`, or its login ends in `[bot]` or equals `botLogin`, or the comment, issue or PR body contains `<!-- cimmeria-factory:`. |
| 4 | UNTRUSTED_ACTOR | There is no `sender.login`, or the event is a fork PR (`pull_request.head.repo.fork`). |
| 5 | UNSUPPORTED_ROUTE | In triage or shadow mode, the event or action is not in `triage.events`. |
| 6 | NOT_OPTED_IN | The issue lacks `optInLabel`. |
| 7 | UNAUTHORIZED_APPROVAL | The actor of the latest `labeled` event for `optInLabel` (`GET /repos/{repo}/issues/{n}/events`; for a `labeled` event, the sender) does not have a role in `approverRoles` (`GET /repos/{repo}/collaborators/{login}/permission`; a failed lookup counts as none). |
| 8 | STALE_APPROVAL | The event is `issues.edited` with `changes.body` while the issue carries `optInLabel`. |
| 9 | INCOMPLETE_PACKET | The title is empty, or the body has fewer than 20 non-space characters. |
| 10 | UNSUPPORTED_KIND | The issue has a `kind:<k>` label where `k` is in `unsupportedKinds`. |

On success, `subject = { type: 'issue', number }`.

**Gates:**

- `gateDecision`:
  - The agent is in `unsupportedAgents`, or the mode is triage and the agent is not `triage`: UNSUPPORTED_ROUTE.
  - The dispatch type matches `unsupportedDispatch`: UNSUPPORTED_ROUTE.
- `gateEffects`, in shadow mode: keep every effect (the guard records them; nothing is sent).
- `gateEffects`, in triage mode:
  - The op is not in `triage.ops`: OP_NOT_ALLOWED.
  - The effect's `issue` or `pr` number is not `subject.number`: OP_NOT_ALLOWED.
  - An `addLabels` label matches no `triage.labels` regex: LABEL_NOT_ALLOWED.
  - An effect deep-equals an earlier one, or a `comment` whose first `<!-- cimmeria-factory:hop=` marker already appears in `existingTexts`: DUPLICATE_EFFECT.
  - Any effect carrying `files` or `paths` goes through `checkPaths`.
- `enforceEntry`:
  - A command in `deniedCommands`: UNSUPPORTED_COMMAND, in every mode.
  - Otherwise `proceed: true`. Mode off is enforced at `ghClient` (§ C5), so offline commands still run.

### C5. GitHub choke point (`factory/cimmeria/guard.mjs`, FR-18; wired in FR-22)

```js
export const WRITE_ROUTES; // [{ method, pattern: RegExp, op }]
export function classifyWrite(method, path) // -> op | null; accepts '{repo}' or 'owner/name'
export function guard(gh, policy, { subject = null, onWrite = () => {} } = {}) // -> { repo, req, paged, upload, gql }
```

**Write routes.** Each path is under `/repos/{repo}`:

| Method and path | Op |
|---|---|
| POST `/issues/{n}/comments` | comment |
| PATCH `/issues/comments/{id}` | updateComment |
| DELETE `/issues/comments/{id}` | deleteComment |
| POST `/issues/{n}/labels` | addLabels |
| DELETE `/issues/{n}/labels/{name}` | removeLabel |
| PATCH `/issues/{n}` | editIssue |
| POST `/issues` | createIssue |
| POST `/pulls` | createPr |
| PATCH `/pulls/{n}` | editPr |
| POST `/pulls/{n}/reviews` | review |
| PUT `/pulls/{n}/reviews/{id}/dismissals` | dismissReview |
| POST `/pulls/{n}/requested_reviewers` | requestReviewers |
| POST `/statuses/{sha}` | status |
| POST `/dispatches` | dispatch |
| POST `/releases` | release |
| POST `/labels` | createLabel |

**Guard behaviour:**

- GET and HEAD pass through. A GraphQL query passes; a mutation is op `graphqlMutation`. `upload` is always OP_NOT_ALLOWED.
- A write classified as null throws OP_NOT_ALLOWED.
- **Shadow:** `onWrite({ method, path, body, op, sent: false })` and return `{ id: 0, number: 0, shadow: true }`.
- **Triage:**
  - The op must be in `policy.triage.ops`.
  - `{n}` must equal `subject.number`.
  - The labels in the body must match `triage.labels`.
  - Then `onWrite({ ..., sent: true })` and forward the request. Anything else throws `PolicyRejection`.

**`commands/shared.mjs` (FR-15; policy added in FR-22):**

- `ghClient()` is the only caller of `client()` from `lib/github.mjs`.
- It calls `loadPolicy` first. In mode off it throws MODE_OFF before `client()` runs, so there is no token read and no network.
- Otherwise it returns `guard(client(), policy, { subject, onWrite })`.
- `setClientFactory(fn)` is a test seam.
- Donor command functions that are given an injected `gh` are test paths only. The CLI entry never injects one.

### C6. Fake GitHub fixture (`factory/cimmeria/fake-github.mjs`, FR-18)

```json
{
  "name": "triage-opted-in", "description": "one line",
  "env": { "FACTORY_MODE": "triage", "FACTORY_BOT_LOGIN": "cimmeria-factory[bot]" },
  "event": { "name": "issues", "payload": { "action": "opened", "issue": { "number": 12 }, "sender": { "login": "fixture-maintainer", "type": "User" } } },
  "state": {
    "repo": "fixture/cimmeria",
    "issues": { "12": { "title": "", "body": "", "user": { "login": "", "type": "User" }, "labels": ["factory:opt-in"], "state": "open",
      "comments": [{ "id": 1, "user": { "login": "" }, "body": "" }],
      "events": [{ "event": "labeled", "label": { "name": "factory:opt-in" }, "actor": { "login": "fixture-maintainer" } }] } },
    "permissions": { "fixture-maintainer": "maintain", "fixture-writer": "write" },
    "pulls": {}, "labels": ["kind:bug", "area:combat"]
  },
  "result": null,
  "expect": { "rejections": [], "wakes": 1, "writes": 2 }
}
```

**`createFakeGitHub(state)`** returns `{ repo, req, paged, upload, gql, log: { reads, writes } }`.

- **GET routes it serves:** issue, comments, events, labels, collaborator permission (a 404-style throw for an unknown login), pulls, pull files and repo labels.
- **Unknown requests:** any other GET throws `FakeGitHubMiss: GET <path>`. `gql` throws unless `state.gql` has a `{ match, data }` entry for it.
- **Writes** are logged in order. Comment and label writes are applied to `state`, with comment ids from 1000 upward and a fixed time `2026-01-01T00:00:00Z`.

### C7. Trace (`factory/cimmeria/trace.mjs`, `node factory/cli.mjs trace`, FR-22)

```json
{ "fixture": "triage-opted-in", "mode": "triage", "donorSha": "7979a4e",
  "steps": [
    { "step": "admit", "ok": true, "subject": { "type": "issue", "number": 12 } },
    { "step": "route", "wake": [{ "agent": "triage" }], "ignore": null, "rejected": [] },
    { "step": "result", "agent": "triage", "ok": true, "rejection": null },
    { "step": "plan", "effects": [{ "op": "comment" }] },
    { "step": "gate", "kept": [0, 1], "rejected": [{ "index": 2, "code": "OP_NOT_ALLOWED", "reason": "" }] },
    { "step": "apply", "writes": [{ "method": "POST", "path": "/repos/{repo}/issues/12/comments", "op": "comment", "sent": true }] } ],
  "summary": { "wakes": 1, "effects": 3, "writes": 2, "rejections": 1 } }
```

**How a trace runs:**

- **Pipeline:** admit, `route()`, `acceptResult` (a failure is MALFORMED_RESULT), `planEffects`, `gateEffects`, then `execute(guard(fake), kept)`.
- **Stopping:** the trace stops at the first rejection that leaves nothing to do, and the remaining steps are absent.
- **Determinism:** the output has no time stamps and its keys are sorted.
- **Goldens:** each golden lives at `factory/tests/fixtures/cimmeria/traces/<name>.trace.json` and is written by `trace --fixture <f> --out <golden>`.

### C8. Workflow guards (`factory/cimmeria/workflow-guards.mjs`, FR-04)

```js
export function evalExpr(expr, ctx) // GitHub expression subset: || && ! == != ( ) 'str' paths (github.*, vars.*), startsWith, contains, format
export function runsOnLines(yamlText) // -> [{ line, job, expr }] for single-line `runs-on: ${{ ... }}`
export function jobIf(yamlText, job)  // -> the job's `if:` text; handles `|` and `>-` blocks
```

The evaluator follows GitHub semantics: `&&` and `||` return an operand, and `''`, `null` and `false` are falsy. String comparison ignores case. Unknown syntax throws.

## Wave 1: retire the event factory, safeguards, scaffold (6 packets)

**Merge order:** FR-01, FR-02 and FR-03 in any order, then FR-05, then FR-04 and FR-06. Dispatch FR-01, FR-02 and FR-03 together. FR-05 follows FR-01. FR-04 and FR-06 follow FR-05, and FR-04 also needs FR-03.

### FR-01: Retire the Python event factory

**Host:** windows · **Agent:** packet-coder · **Depends on:** nothing · **Worktree:** `fr-01` · **Branch:** `factory-replacement/FR-01-retire-ef` · **Rules:** 1-6, 10

1. `git rm -r -q tools/factory .github/factory .github/workflows/factory-checks.yml`.
2. In `.gitattributes`, replace the line `.github/factory/** text eol=lf` (line 21) with `factory/** text eol=lf`. Change nothing else.
3. In `tools/docs-gen/tools_catalog.toml`, remove the pattern `"tools/factory/*"` (line 115). If it is the only pattern of its entry, remove the whole entry.
4. Regenerate (rule 6). Then `git diff --stat` must show `tools/README.md` changed, with the `tools/factory` row gone.
5. Check:

   ```powershell
   Set-Location <wt>; git grep -n -E "tools/factory|\.github/factory|factory-checks" -- . ":!docs/analysis/event-factory" ":!docs/analysis/factory-replacement"
   ```

   It must print nothing. If it prints a hit, fix it only when it is a plain reference in a doc or config. Otherwise return `blocked`.
6. Lint `tools/README.md` (rule 10).

**Tests:** none; this is a deletion. The grep in step 5 is the proof. **Docs rows:** the tools catalog (via regen).

**Commit:** `chore(factory): retire the Python event factory (FR-01)`

### FR-02: Mark event-factory historical

**Host:** windows · **Agent:** documentation-writer · **Depends on:** nothing · **Worktree:** `fr-02` · **Branch:** `factory-replacement/FR-02-ef-historical` · **Rules:** 1, 3, 4, 10

- **Banners:** in each of the 16 tracked files of `docs/analysis/event-factory/`, insert this line directly under the `> **Type:**` metadata block, as its own blockquote paragraph:

  ```markdown
  > **Historical (2026-12-16):** the Python event factory was retired by [factory-replacement](../factory-replacement/README.md). Kept as a record; nothing is dispatched from here.
  ```

  The 16 files are README, RESUME, amendments, design, gh-aw-claude-swap, loop-safety, packets-graph1/2/3, packets-guards, packets-wave1L/2/3/4, work-graph and work-packets.
- **Statuses:** in `README.md` and `RESUME.md`, change the state line to `Superseded by factory-replacement`. Change nothing else.
- **Line endings and lint:** convert to CRLF and lint all 16 files.

**Tests:** none (docs). **Commit:** `docs(event-factory): mark the campaign historical (FR-02)`

### FR-03: Workflow safeguards from #2351

**Host:** windows · **Agent:** packet-coder · **Depends on:** nothing · **Worktree:** `fr-03` · **Branch:** `factory-replacement/FR-03-safeguards` · **Rules:** 1, 3, 4, 7

Apply these by pattern. Do not apply the #2351 diff; its base is older.

1. **Runner routing.**
   - Change: in the 30 `runs-on:` lines of 15 files under `.github/workflows/` that contain `github.actor == 'dependabot[bot]' ||`, insert `startsWith(github.head_ref || github.ref_name, 'factory/') ||` plus one space directly after that text and its following space.
   - Exempt: do not touch `pr-container.yml` job `report` or `test.yml` job `nightly-report`. They run only on `main` or a schedule.
   - Comments: where a comment above a changed line says "fork or Dependabot", make it "fork, Dependabot or factory-branch".
   - Check: `Set-Location <wt>; git grep -c "'factory/') ||" -- .github/workflows` sums to 30, across the same 15 files that contain the Dependabot clause.
2. **Comment guards.** Append, as a new line inside each job's existing `if: |` block, this condition:

   ```yaml
   && github.event.comment.user.type != 'Bot' && !contains(github.event.comment.body, '<!-- cimmeria-factory:')
   ```

   - `release-on-comment.yml`: after line 47.
   - `launcher-release-on-comment.yml`: after line 29.
3. **senpai-review.** In `senpai-review.yml`, in the job's `if: >-` block (line 86), prefix the condition with `github.event.sender.type != 'Bot' &&`.
4. **Runner README.** In `tools/ci-runners/README.md`, where it lists who gets hosted runners (forks, Dependabot), add `factory/*` branches: "PRs from `factory/*` branches run on GitHub-hosted runners; their code reaches the colo runners only in the merge queue." Keep the file's endings.
5. Do not add loop-graph, loop-limits, regen-docs or loopguard changes; they are not carried (D-FR11).

**Tests:** FR-04 owns them. Here, the grep counts in step 1 are the check. **Docs rows:** CI workflows / ci-runners (doc-update-map); list them in the report.

**Commit:** `ci: route factory/* branches to hosted runners and guard comment triggers (FR-03)`

### FR-05: Node scaffold and the factory-tests workflow

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-01 · **Worktree:** `fr-05` · **Branch:** `factory-replacement/FR-05-scaffold` · **Rules:** 1-5, 7, 9, 10

1. In `package.json`, add the `test:factory` script exactly as in § C1. No `"type"`, no new dependencies, and keep the key order otherwise.
2. Create `factory/tests/setup.mjs` per § C3, in about 15 lines with a header comment.
3. Create `factory/tests/cimmeria/scaffold.test.mjs`, which asserts:
   - (a) `process.env.FACTORY_BOT_LOGIN === 'cimmeria-factory[bot]'`. This proves `--import` reached the test process: delete setup and it fails.
   - (b) `GH_TOKEN` is undefined and `fetch('https://example.invalid')` rejects with `network disabled`.
   - (c) the root `package.json` has no `type`, and `scripts['test:factory']` equals the § C1 string.
   - (d) `.gitattributes` contains the line `factory/** text eol=lf`.
4. Create `factory/README.md`, under 60 lines, LF. Cover:
   - Purpose: a port of the Skid Patrol factory, inert. `FACTORY_MODE` is unset, which means off.
   - The layout from § C1.
   - `npm run test:factory`.
   - Upstream sync, linking `upstream/manifest.json`.
   - "Activation is owner-only."
5. Create `.github/workflows/factory-tests.yml` per § C3.
6. Run `Set-Location <wt>; npm run test:factory`. It must report 4 passing tests.

**Test type:** tooling unit. **Docs rows:** none beyond `factory/README.md` (FR-25 adds the architecture doc).

**Commit:** `feat(factory): node test scaffold and factory-tests workflow (FR-05)`

### FR-04: Workflow guard tests

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-03, FR-05 · **Worktree:** `fr-04` · **Branch:** `factory-replacement/FR-04-guard-tests` · **Rules:** 1-5, 7, 9

1. Write `factory/cimmeria/workflow-guards.mjs` per § C8, at most 300 lines, with no dependencies. Read workflow text with `readFileSync` from the repo root.
2. Write `factory/tests/cimmeria/workflow-guards.test.mjs`:
   - **Evaluator unit cases:** operand-returning `&&` and `||`, `!`, case-insensitive `==`, `startsWith` and `contains`, `format(',{0},', '')`, and a throw on unknown syntax.
   - **Routing.** For every `runs-on:` line in `.github/workflows/*.yml` whose expression contains a `cimmeria-` label, evaluate it under 7 contexts. `vars` is empty in all of them.

     | Context | Expected result |
     |---|---|
     | same-repo PR, `head_ref: 'feature/x'` | self-hosted |
     | fork PR | `ubuntu-latest` |
     | Dependabot | `ubuntu-latest` |
     | `head_ref: 'factory/x'` | `ubuntu-latest` |
     | push with `ref_name: 'factory/x'` | `ubuntu-latest` |
     | `merge_group`, with `head_ref: ''` and `ref_name: 'gh-readonly-queue/main/pr-1-abc'` | self-hosted (the merge queue stays on the colo) |
     | push to `main` | self-hosted |

   - **Exemptions.** The exempt set is exactly `pr-container.yml:report` and `test.yml:nightly-report`, each with a reason string. Assert that each one's job `if:` mentions `main` or `schedule`, and that there are 30 guarded lines.
   - **Comment guards.** Each release workflow's job `if:` is true for a human `/release` (or `/release-launcher`) and false for a `Bot` user. It is also false for a human body containing `<!-- cimmeria-factory:hop=1 agent=triage -->`.
   - **senpai.** `if:` is false for `sender.type: 'Bot'`.
3. **Revert proof:** check out FR-03's parent versions of two workflow files in a scratch copy, or reason it from the expression. Then show in the report that the `factory/x` case returns the self-hosted label without the clause.

**Test type:** tooling unit and contract. **Commit:** `test(factory): workflow runner-routing and comment-guard tests (FR-04)`

### FR-06: Upstream manifest and sync tool

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-05 · **Worktree:** `fr-06` · **Branch:** `factory-replacement/FR-06-upstream` · **Rules:** 1-5, 7-9

1. Write `factory/upstream/transforms.mjs`, at most 250 lines. It exports pure functions `t1(text) ... t7(text, loginHashes)`, `applySkips`, `applyReplaces` and `splitTests` per § C2.
2. Write `factory/upstream/sync.mjs`, at most 400 lines. It provides `import`, `record-local` and `check` per § C2, and exports `checkParity({ root, donor })`. Run git with `execFileSync('git', [...])`, never through a shell.
3. Write `factory/upstream/manifest.json` per § C2:
   - The transforms and local-changes text.
   - `loginHashes`.
   - `dropped`, listing:
     - capture.mjs and png.mjs;
     - cli lines 1822-1862 (the `capture-*` commands);
     - `factory/capture/`, `milestone.json` and `perf-budget.json`;
     - the 12 Skid-only tests: capture, capture-hook, capture-map-path, course-map, e1m01-story, harness, lore-sync, perf-frames, mcp-port, register-runner, register-reconcile-task and module-boundary.
   - `deferred`, listing:
     - R2: `plugins/skid-factory/**`.
     - R3: `factory.yml`, `factory-ci.yml`, `factory-reconcile.yml`, `setup-app.mjs`, `check-subcommands.mjs`, the root `reconcile-cadence.mjs`, `reconcile-watchdog.mjs` and `tasks/docs-keeper.md`.
     - R3, the 12 workflow- and doc-reading tests: agent-turn-budget, dispatch-types, finalize-guard, finalize-workflow, republish-preflight, republish-workflow, gitattributes-eol, workflow-subcommands, check-subcommands-script, checkpoint-resolve-workflow, docs-checkpoints-section and docs-keeper.
4. Write the 12 `factory/upstream/batches/FR-NN.json` files from the import map below, with `imported: false` and empty `hashes`. Pre-fill `split` overrides for `factory` (3 parts), `amendments` (2) and `verify` (2): split at the middle column-0 `test(` and name each part `<name>-<k>.test.mjs`.
5. Write `factory/upstream/NOTICE.md` (LF): the donor repo, the pin, "MIT per `plugins/skid-factory/.claude-plugin/plugin.json`; no root LICENSE at the pin", and `Status: pending owner confirmation (D-FR17)`.
6. Write `factory/tests/upstream.test.mjs`:
   - Transform unit cases T1-T7, covering T4 and T5 not-found errors and a T6 split of a 3-case sample.
   - `checkParity` on the real tree, which passes with no imported batches.
   - A temp-dir case: a fake imported entry with a wrong hash is reported.
7. Run `node factory/upstream/sync.mjs check` and `npm run test:factory`; both must be green.

**Import map** (batch: libs / tests / fixtures):

| Batch | Libs | Tests | Fixtures |
|---|---|---|---|
| FR-07 | actions closing escape line-review metrics outcome policy subcommands validate reconcile-cadence infra recorded recording republish scorecard | actions line-review metrics metrics-review-modes outcome subcommands-check reconcile-cadence recorded scorecard-infra scorecard-lifecycle scorecard-outcomes scorecard-repair scorecard-review-mode load-metrics | factory-metrics |
| FR-08 | config (L1) labels hop docs fingerprint merge-only nits packages playtest-findings threads contract dependency verify progress; schemas: all 18 | fingerprint packages | - |
| FR-09 | review-round effects (hand L2) routes github prompts | review-round fix-rounds factory-nits factory-closing factory-playtest-dedupe infra-wiring | - |
| FR-10 | decompose | decompose dependency-55 dependency-gaps route-decompose issue-context line-review-wiring docs-batch-docs | dependency-55 |
| FR-11 | merge-only-gh ready verify-gh evidence evidence-gh | ready-dedupe factory-blocker-ready merge-only dependency review-threads | - |
| FR-12 | scorecard-gh finalize report-files review-wiring | finalize report-files scorecard-gh | - |
| FR-13 | reconcile reconcile-gh | reconcile reconcile-window reconcile-milestone-links | reconcile |
| FR-14 | checkpoint checkpoint-capture checkpoint-resolve checkpoint-restore checkpoint-gh | checkpoint checkpoint-resume checkpoint-capture checkpoint-resolve checkpoint-restore checkpoint-live-contract | - |
| FR-15 | `factory/cli.mjs` (hand L3) | - | - |
| FR-19 | - | factory (split 3) amendments (split 2) work-package run-queued escape infra ready-job-isolation | amend-85 |
| FR-20 | - | verify (split 2) review-wiring review-audit review-incremental review-rerun review-run scorecard-recording | - |
| FR-21 | - | docs-pr-race docs-batch checkpoint-resume-run checkpoint-pointer infra-midrun republish (moved from FR-07, [ruling](worknotes/FR-07.md)) | - |

**Test type:** tooling unit. **Commit:** `feat(factory): upstream manifest, sync and parity check (FR-06)`
