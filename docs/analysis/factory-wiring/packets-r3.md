# Factory wiring: wave 4 packets (stage R3, live triage writes)

Type: work packets. Ledger: [README.md](README.md). Earlier waves: [packets.md](packets.md). UAT: [worknotes/r3-uat.md](worknotes/r3-uat.md).

Wave 4 builds stage R3 (live triage writes) and **ships dark**. After it merges, nothing writes to an issue until the owner sets `FACTORY_MODE=triage` (D-FW48). The `/factory pause` and `/factory resume` commands (D-SC2 option A, D-FW46) also ship dark: in shadow they only print a dry run. Decisions behind this wave: D-FW46 to D-FW58 in the [ledger](README.md#decisions).

## Wave 4 dispatch rules

- **Live state while this wave is open:** `FACTORY_MODE=shadow`, `FACTORY_MODEL=claude`, `FACTORY_PAUSED=0`. Every real issue event runs a live Haiku triage that writes nothing. Each change merged to `main` affects the next event, so the shadow path (admission, `inference` with the `claude` job, `record`) must stay green. No packet changes `factory-inference.yml`.
- **Integration branch:** `factory-wiring/fw-r3` (worktree `fw-r3`, from `main` `4d85809ff`). `ops` commits this ledger to fw-r3 first. Wave 4 runs in three groups, 4A, 4B and 4C. `ops` creates each group's packet worktrees from the **fw-r3 tip after the previous group has merged**: `pwsh tools/build-lane/mk-worktree.ps1 factory-wiring/<packet>-<slug> <name>`. Worktree root: `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\`. A packet marked "after X" waits for X to merge on fw-r3, and its worktree is made from that tip.
- **Merge order** into fw-r3 with `merge-noff.ps1`, each after its packet review returns `ship`:
  - **4A:** W4-01, W4-02, W4-03, W4-05, then W4-04 (after W4-03). Then the 4A wave review.
  - **4B:** W4-06, W4-08, W4-09, then W4-07 (after W4-06). Then the 4B wave review.
  - **4C:** W4-10 and W4-11 first, then W4-12 (after both), then W4-13 (after W4-12), then W4-14 (docs, last). Then the 4C wave review.
- Then one final wave pass over fw-r3. Once branch `factory-wiring/effort-default-fix` has merged to `main`, `ops` merges `origin/main` into fw-r3 (`--no-ff`) and reruns `npm run test:factory`. Then **one PR** from fw-r3 (`ship.ps1 pr -C <fw-r3>`), when the user asks. After that PR merges, retire the packet worktrees with `rm-worktree.ps1 --merged-into <PR> <name>...`.
- Every packet: `Host: windows`. The shell is PowerShell 7, never Bash. Never run `cargo`; no Rust is touched. Begin every shell call with `Set-Location <worktree>;`. Run checks in the foreground and commit as soon as they pass.
- Commit with explicit paths. Trailers: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_015Wz3WhYcKj3JMefK5GHCXr`. Never push, never `git stash`, never `git worktree prune`.
- Return: `<packet> <done|blocked|failed> <sha|-> <report-path>`, with the report path the brief gives.

### Rules every wave 4 packet carries

These are the nine rules of [packets.md § Rules every packet carries](packets.md#rules-every-packet-carries), restated for this wave. A packet section names any exception it has.

1. Edit only the files your packet names. Anything else returns `blocked reason=scope <file>`.
2. Tests are `node:test` files under `factory/tests/cimmeria/` and use the existing helpers. `factory/tests/setup.mjs` turns off the network, so a test never reaches GitHub. Restore every `process.env` key you set, in `finally`.
3. The commit body names the test that fails when the change is reverted, and says why it fails.
4. `factory/**`, `.github/**` and `plugins/**` are LF; `docs/**` is CRLF. Code files: soft cap 500 lines, hard cap 700.
5. Workflows: a literal `runs-on: ubuntu-latest`. No `workflow_run`, `pull_request_target`, `pull_request`, `push`, `schedule` or `workflow_dispatch` trigger; `issue_comment` is allowed only in `factory-command.yml` (D-FW46). Every `uses:` is pinned to a 40-hex SHA. Checkouts set `persist-credentials: false`. No `${{` inside a `run:` line. No secret, login or IP in any file. Never `secrets: inherit`.
6. Never change a GitHub setting, variable, label, secret or Environment, and never run a `gh` write. Never touch `_donor`.
7. No change to `policy.json`, `CODES`, the trace goldens or `factory/upstream/manifest.json`, except where W4-03 and W4-04 allow it (D-FW54, D-FW55).
8. After editing a workflow, run the YAML check on it: `python -c "import sys,yaml; yaml.safe_load(open(sys.argv[1], encoding='utf-8'))" <file>`.
9. `npm run test:factory` stays at 0 failures. A failure in a file you did not touch returns `blocked reason=conflict <test>`.

Extra rules for this wave:

- **The reference scan** (`factory/cimmeria/reference-scan.mjs`, run by the suite) refuses three things:
  - The text `client(` in any file under `factory/` (tests too) other than `factory/commands/shared.mjs` and `factory/lib/github.mjs`, unless that file has a row in `factory/cimmeria/reference-allowlist.json` with the exact count. The match is case-sensitive, so `commandClient(` does not count.
  - The word `authorization` (any case) outside `factory/lib/github.mjs` and tests.
  - The three upstream-donor path names that [packets.md](packets.md) lists in its reference-scan rule (a `tools` or `.github` folder named `factory`, or the name `factory` followed by `-checks`).
- **Donor files.** `factory/lib/github.mjs` and `factory/commands/run.mjs` are donor files. After editing one, record the local change with the command your packet gives, then run `node factory/upstream/sync.mjs check`.

## Wave 4 contract

These lines replace the matching earlier contract lines once the packet that builds them merges. Only the architect changes this section, as a re-spec; a coder never does.

| Item | After wave 4 |
|---|---|
| Live write switch (D-FW48) | Writes happen only with `FACTORY_MODE=triage`, `FACTORY_MODEL=claude` and `FACTORY_PAUSED=0`. In shadow nothing writes; that includes the command workflow, which prints a dry run |
| Dispatcher jobs | `config`, `admission`, `inference` (shadow only), `claim` (triage only), `inference-triage` (triage only), `effects`, `record`. The trigger is still `issues` with the four types (D-FW7 stands) |
| `inference` gate | `vars.FACTORY_MODE == 'shadow' && needs.admission.outputs.count == '1' && format('{0}', vars.FACTORY_PAUSED) == '0' && (vars.FACTORY_MODEL == 'fake' \|\| vars.FACTORY_MODEL == 'claude')` |
| `claim` gate | `vars.FACTORY_MODE == 'triage' && needs.admission.outputs.count == '1' && format('{0}', vars.FACTORY_PAUSED) == '0' && vars.FACTORY_MODEL == 'claude'` |
| `inference-triage` gate | `needs.claim.outputs.count == '1' && format('{0}', vars.FACTORY_PAUSED) == '0' && vars.FACTORY_MODEL == 'claude'` |
| `effects` gate | `vars.FACTORY_MODE == 'triage' && format('{0}', vars.FACTORY_PAUSED) == '0' && vars.FACTORY_MODEL == 'claude' && needs.inference-triage.result == 'success'`; `needs: [claim, inference-triage]`; wake `${{ needs.claim.outputs.wake }}` |
| Claim by job (D-FW47) | In triage, admission routes with `FACTORY_CLAIM_BY_JOB: '1'` and posts no claim. `factory-claim.yml` (Environment `factory-app`, `permission-issues: write`) routes again and posts the claim. Its wake carries the claim to inference and effects |
| Label hold (D-FW49) | In triage, `addLabels` and `removeLabel` effects are dropped unless `FACTORY_TRIAGE_LABELS` is `1`. The effects apply step passes `FACTORY_TRIAGE_LABELS: ${{ vars.FACTORY_TRIAGE_LABELS }}`, so an unset variable holds the labels. With the key absent from env (tests, trace) nothing is held |
| Result envelope (D-FW50) | A `claude` exit 0 whose JSON result has `is_error: true`, a subtype other than `success`, permission denials or no `structured_output` becomes exit 1, with `factory: refused: result envelope: <reason>` on stderr |
| Truncated reads (D-FW53) | `paged()` and `readThreads()` throw instead of returning a cut list |
| Approval hash (D-FW54) | `inputHash(body, title)` covers the trimmed title, so a title edit needs re-approval |
| Approver roles (D-FW55) | `approverRoles: ["admin", "maintain", "write"]` |
| Triage context (D-FW52) | The triage prompt keeps only comments by the factory and by approvers; the log line is `factory context: kept <k> of <n> comments (approvers and the factory)` |
| Command workflow (D-FW46) | `.github/workflows/factory-command.yml`: `issue_comment` `created`, one job `command`, Environment `factory-app`, two App tokens (issues write; variables write, best effort), no model token |
| Token permissions (D-FW57) | Every `create-github-app-token` step in a factory workflow names at least one `permission-` input. The only ones allowed are `permission-issues: read` and `permission-issues: write`, plus `permission-actions-variables: write` in `factory-command.yml` |

Code contract for `factory/cimmeria/envelope.mjs` (W4-01):

```js
// Pure. Imports nothing.
export function envelopeRefusal(stdout) { /* string | null */ }
export function checkEnvelope(r) { /* the spawnSync result, or a copy with status 1 */ }
```

Code contract for `factory/cimmeria/label-hold.mjs` (W4-08):

```js
// Pure apart from reading env.
export function holdLabels(effects, policy, env = process.env) { /* { effects, held } */ }
```

Code contract for `factory/cimmeria/triage-context.mjs` (W4-05):

```js
export function promptProjectOnly(agent, w, contextRole) { /* boolean */ }
export async function approvedComments(context, gh, policy) { /* { context, kept, total } */ }
export function contextKeptLine({ kept, total }) { /* string */ }
```

Code contract for the command modules (W4-10 to W4-12):

```js
// factory/cimmeria/command.mjs: pure, imports nothing.
export function parseCommand(body) { /* null | { verb: 'pause' | 'resume' } | { verb: null, text } */ }
export function noticeBody(verb, by) { /* string */ }
export function replyBody(kind, details = {}) { /* string; kind: done | already | refused | unknown | manual */ }
// factory/cimmeria/command-client.mjs
export const PAUSED_PATH = '/repos/{repo}/actions/variables/FACTORY_PAUSED';
export function commandClient(raw, vars, { mode }) { /* { repo, req } */ }
export function openCommandClients(env = process.env) { /* { raw, vars } */ }
// factory/cimmeria/command-run.mjs
export async function runCommand(env = process.env, { clients, log } = {}) { /* { action, exit } */ }
```

## Group 4A: model and approval hardening

### W4-01: refuse a bad result envelope

- **Host:** windows. **Agent:** packet-coder. **Branch:** `factory-wiring/W4-01-envelope`. **Worktree:** `w4-01`. **Size:** about 15k tokens.
- **Files:** new `factory/cimmeria/envelope.mjs`; `factory/cimmeria/executor.mjs`; new `factory/tests/cimmeria/envelope.test.mjs`; `factory/tests/cimmeria/wiring-inference.test.mjs`. Nothing else.
- **Rules:** rules 1 to 4, 7 and 9 above. `executor.mjs` is Cimmeria-local, not a donor file. Don't change `finishRun` in `run.mjs`.
- **Steps:**
  1. Create `factory/cimmeria/envelope.mjs` with exactly this body, under a two-line header comment saying it checks the `claude -p` JSON result before `finishRun` reads it (D-FW50, E-R2-3):

     ```js
     /** envelopeRefusal: why a `claude -p` stdout is not a clean result, or null. Text that is not JSON is left to finishRun. */
     export function envelopeRefusal(stdout) {
       let out;
       try { out = JSON.parse(String(stdout ?? '')); } catch { return null; }
       const final = Array.isArray(out) ? out.findLast((e) => e?.type === 'result') : out;
       if (!final || final.type !== 'result') return 'no result message';
       if (final.is_error === true) return 'is_error is true';
       if (final.subtype !== 'success') return `subtype ${JSON.stringify(String(final.subtype ?? '').slice(0, 40))}`;
       if (Array.isArray(final.permission_denials) && final.permission_denials.length > 0) return `${final.permission_denials.length} permission denial(s)`;
       if (final.structured_output === null || typeof final.structured_output !== 'object') return 'no structured_output';
       return null;
     }

     /** checkEnvelope: a spawnSync result; an exit 0 with a refused envelope comes back as exit 1 with the reason on stderr. */
     export function checkEnvelope(r) {
       if (!r || r.error || r.status !== 0) return r;
       const why = envelopeRefusal(r.stdout);
       if (!why) return r;
       return { ...r, status: 1, stderr: `${r.stderr ?? ''}\nfactory: refused: result envelope: ${why}` };
     }
     ```

  2. `executor.mjs`: add `import { checkEnvelope } from './envelope.mjs';` after the `startup.mjs` import. In `launch`, change `return spawnSync(command.bin, [...command.args, ...args], opts);` to `return checkEnvelope(spawnSync(command.bin, [...command.args, ...args], opts));`. Add one sentence to the comment above `launch`: "Its result goes through checkEnvelope (D-FW50)."
  3. `wiring-inference.test.mjs`: add one test at the end:

     ```js
     // E-R2-4 (D-FW51): no run step passes --result, so the recovery copy in run.mjs is never reached from a workflow.
     test('no run step passes --result to factory/cli.mjs run', () => {
       for (const l of lines.filter((x) => x.includes('node factory/cli.mjs run'))) assert.equal(l.includes('--result'), false, l);
     });
     ```

- **Test (unit plus integration):** `factory/tests/cimmeria/envelope.test.mjs`.
  - Unit cases on `envelopeRefusal`:
    - an array ending in `{type:'result',subtype:'success',is_error:false,structured_output:{a:1}}` gives `null`;
    - the same result with `is_error:true` gives `'is_error is true'`;
    - `subtype:'error_max_turns'` gives a string containing `error_max_turns`;
    - `permission_denials:[{tool_name:'Bash'}]` gives `'1 permission denial(s)'`;
    - no `structured_output` gives `'no structured_output'`;
    - `'[{"type":"system"}]'` gives `'no result message'`;
    - `'not json'` and `''` give `null`;
    - the fake model's line from `factory/cimmeria/fake-model.mjs` (which has no `permission_denials`) gives `null`.
  - Unit cases on `checkEnvelope`: status 0 with an `is_error` envelope comes back as status 1, stderr matching `/result envelope: is_error/`; status 2 comes back unchanged; `{ error }` comes back unchanged.
  - Integration case:
    - Write a stub script to a `mkdtempSync` dir that prints `JSON.stringify([{type:'system'},{type:'result',subtype:'success',is_error:true,structured_output:{}}])`.
    - `const prev = setModelExecutor((key, args, opts, launch) => launch(args, opts, { bin: process.execPath, args: [stub] }));`
    - `const r = spawnModel('k', [], { encoding: 'utf8' });`
    - Assert `r.status === 1` and `/result envelope/.test(r.stderr)`.
    - Then repeat with a stub that prints a clean envelope and assert `r.status === 0`.
    - Restore with `setModelExecutor(prev)` in `finally`.
  - Reverting step 2 leaves the `is_error` run at status 0, so the integration case fails.
- **Checks:**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/envelope.test.mjs factory/tests/cimmeria/wiring-inference.test.mjs`
  2. `npm run test:factory`
- **Docs owed:** none (W4-14).
- **Commit:** `factory: refuse a claude result whose envelope is not clean (W4-01)`.

### W4-02: refuse truncated GitHub reads

- **Host:** windows. **Agent:** packet-coder. **Branch:** `factory-wiring/W4-02-truncated-reads`. **Worktree:** `w4-02`. **Size:** about 12k tokens.
- **Files:** `factory/lib/github.mjs`; `factory/upstream/batches/FR-09.json` (only through the record command below); new `factory/tests/cimmeria/truncated-read.test.mjs`; `factory/cimmeria/reference-allowlist.json`. Nothing else.
- **Rules:** rules 1 to 4, 7 and 9 above, plus the reference scan and donor-file rules. Change only `paged` and `readThreads`.
- **Steps:**
  1. In `paged`, change `if (batch.length < 100) break;` to `if (batch.length < 100) return out;`. Replace the `return out;` after the loop with ``throw new Error(`GET ${path}: more than 4900 items; refusing a truncated read`);``.
  2. In `readThreads`, change `if (!conn.pageInfo?.hasNextPage) break;` to `if (!conn.pageInfo?.hasNextPage) return out;`. Replace the `return out;` after the loop with ``throw new Error(`PR #${pr}: more than 50 pages of review threads; refusing a truncated read`);``.
  3. Record the local change. This appends to the old text, because `recordLocal` replaces the text it is given:

     ```powershell
     node --input-type=module -e "import { recordLocal } from './factory/upstream/sync.mjs'; import { readFileSync } from 'node:fs'; const b = JSON.parse(readFileSync('factory/upstream/batches/FR-09.json','utf8')); const old = b.overrides['factory/lib/github.mjs'].localWhy.L6; recordLocal({ dests: ['factory/lib/github.mjs'], id: 'L6', why: old + '; a paged or thread read past its page cap throws instead of returning a cut list (D-FW53)' });"
     ```

     Then run `node factory/upstream/sync.mjs check`.
- **Test (unit):** `factory/tests/cimmeria/truncated-read.test.mjs`.
  - `paged`: replace `globalThis.fetch` with a recorder that always returns 100 items. Use the `withFetch` and `json` helpers copied from `origin.test.mjs` lines 12 to 45, and restore in `finally`. Build `const gh = client({ token: 't', repo: 'o/r' });` and assert that `gh.paged('/repos/{repo}/issues')` rejects with `/refusing a truncated read/` after 49 fetches. Then a responder that returns 100 items and then 3 resolves to 103 items.
  - `readThreads`: pass a hand-made `gh = { repo: 'o/r', gql: async () => ({ repository: { pullRequest: { reviewThreads: { nodes: [], pageInfo: { hasNextPage: true, endCursor: 'c' } } } } }) }` and assert that `readThreads(gh, 5, 'bot')` rejects with `/more than 50 pages/`. With `hasNextPage: false` it resolves to `[]`.
  - Reverting either step returns the cut list, so the reject assertion fails.
  - This test file contains `client(` once, so add this row to `factory/cimmeria/reference-allowlist.json`, in the same shape as the others: `{ "path": "factory/tests/cimmeria/truncated-read.test.mjs", "pattern": "client(", "count": 1, "why": "builds a real client over a recorded fetch to prove paged() refuses a truncated read (W4-02)" }`. If you write `client(` more than once, set the count to match.
- **Checks:**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/truncated-read.test.mjs`
  2. `node factory/upstream/sync.mjs check`
  3. `npm run test:factory`
- **Docs owed:** none (W4-14).
- **Commit:** `factory: refuse a truncated paged or thread read (W4-02)`.

### W4-03: the approval hash covers the title

- **Host:** windows. **Agent:** packet-coder. **Branch:** `factory-wiring/W4-03-title-hash`. **Worktree:** `w4-03`. **Size:** about 18k tokens.
- **Files:**
  - `factory/cimmeria/approval.mjs`
  - `factory/tests/cimmeria/approval.test.mjs`
  - `factory/tests/cimmeria/review3-approval.test.mjs`
  - new `factory/tests/cimmeria/approval-title.test.mjs`
  - five fixtures, for the hash value only:
    - `factory/tests/fixtures/cimmeria/r15/shadow-opted-in.expected.json`
    - `factory/tests/fixtures/cimmeria/traces/shadow-opted-in.trace.json`
    - `factory/tests/fixtures/cimmeria/traces/triage-opted-in.trace.json`
    - `factory/tests/fixtures/cimmeria/rejections/duplicate_event.json`
    - `factory/tests/fixtures/cimmeria/rejections/duplicate_event-claimed.json`

  Nothing else.
- **Rules:** rules 1 to 4 and 9 above. **Rule 7 exception (D-FW54):** in the five fixtures you change only the old hash text `9ed2d2e1607889b0`; touch no other byte.
- **Steps:**
  1. In `approval.mjs`, change `inputHash` to:

     ```js
     export function inputHash(body, title = '') {
       const text = String(body ?? '').replace(/\r\n/g, '\n').split('\n').map((line) => line.trimEnd()).join('\n');
       return sha16(`${String(title ?? '').trim()}\n\u0000\n${text.replace(/\n+$/, '')}`);
     }
     ```

     Add to its doc comment: "The trimmed title is hashed too, so a title edit needs re-approval (D-FW54)."
  2. Pass the title at all four call sites:
     - line 34: `inputHash(issue?.body, issue?.title)`
     - lines 57 and 61: `inputHash(payload.issue?.body, payload.issue?.title)`
     - line 76: `inputHash(issue?.body, issue?.title)`
  3. Compute the new fixture hash:

     ```powershell
     node --input-type=module -e "import { inputHash } from './factory/cimmeria/approval.mjs'; import { readFileSync } from 'node:fs'; const i = JSON.parse(readFileSync('factory/tests/fixtures/cimmeria/rejections/duplicate_event.json','utf8')).state.issues['12']; console.log(inputHash(i.body, i.title))"
     ```

     Replace every `9ed2d2e1607889b0` in the five fixtures with the printed value. Then `Select-String -Path factory/tests -Pattern 9ed2d2e1607889b0 -Recurse` must find nothing.
  4. `review3-approval.test.mjs`: each `inputHash(B0)`, `inputHash(B1)` and `inputHash(B2)` (lines 52, 69, 77 and 88) becomes `inputHash(Bx, TITLE)`, where `TITLE` is the constant at line 14.
  5. `approval.test.mjs`: at lines 32, 119 and 124 the expected value compares against a record or payload that carries a title. Pass that same title as the second argument; read the helpers at the top of the file for the title constant, or add `const TITLE = <the title the helpers use>;`. Leave lines 18, 19 and 23 alone.
- **Test (unit):** `factory/tests/cimmeria/approval-title.test.mjs`.
  - `inputHash('b', 'Title')` differs from `inputHash('b', 'Other')`.
  - `inputHash('b', '  Title ')` equals `inputHash('b', 'Title')`.
  - `checkApproval(record, { issue: { body: 'b', title: 'New', state: 'open' }, generation: 1, current: 1, policy, approverHolds: true })` returns code `STALE_APPROVAL`, with `record = approvalRecord({ body: 'b', title: 'Old' }, 'triage', loadPolicy({ FACTORY_MODE: 'triage' }))`.
  - With `title: 'Old'` it returns `null`.
  - Reverting step 1 makes the hashes equal, so the first and third cases fail.
- **Checks:**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/approval-title.test.mjs factory/tests/cimmeria/approval.test.mjs factory/tests/cimmeria/review3-approval.test.mjs factory/tests/cimmeria/trace.test.mjs`
  2. `npm run test:factory`
- **Docs owed:** none (W4-14).
- **Commit:** `factory: an approval covers the issue title too (W4-03)`.

### W4-04: write collaborators are approvers (after W4-03)

- **Host:** windows. **Agent:** packet-coder. **Branch:** `factory-wiring/W4-04-write-approvers`. **Worktree:** `w4-04`. **Size:** about 10k tokens.
- **Files:**
  - `factory/cimmeria/policy.json`
  - `factory/tests/cimmeria/policy.test.mjs`
  - the three files that carry `policyVersion`, for that value only:
    - `factory/tests/fixtures/cimmeria/r15/shadow-opted-in.expected.json`
    - `factory/tests/fixtures/cimmeria/traces/shadow-opted-in.trace.json`
    - `factory/tests/fixtures/cimmeria/traces/triage-opted-in.trace.json`

  Nothing else.
- **Rules:** rules 1 to 4 and 9 above. **Rule 7 exception (D-FW55):** `policy.json` changes on line 4 only. In the fixtures you change only the old `policyVersion` text `daff912b453afe09`; touch no other byte.
- **Steps:**
  1. `policy.json` line 4 becomes `"approverRoles": ["admin", "maintain", "write"],`.
  2. Print the new version: `node --input-type=module -e "import { policyVersion } from './factory/cimmeria/approval.mjs'; console.log(policyVersion())"`. Replace `daff912b453afe09` with it in the three fixtures. `Select-String -Path factory/tests -Pattern daff912b453afe09 -Recurse` must find nothing afterwards.
  3. `policy.test.mjs`: at lines 81, 111 and 255, where a `role: 'write'` actor stands for a non-approver, use `role: 'triage'` instead. After line 82 add `assert.equal(await code(ev(), pol(), gh({ role: 'write' })), 'OK');`. If a line number has moved, find the `'write'` role used as a refusal case near it.
- **Test (unit):** the new `policy.test.mjs` assertion. A `write` collaborator's opt-in is admitted; reverting step 1 refuses it.
- **Checks:**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/policy.test.mjs factory/tests/cimmeria/trace.test.mjs`
  2. `npm run test:factory`
- **Docs owed:** none (W4-14).
- **Commit:** `factory: write collaborators can approve (W4-04, D-FW32)`.

### W4-05: triage reads only approver comments

- **Host:** windows. **Agent:** packet-coder. **Branch:** `factory-wiring/W4-05-triage-context`. **Worktree:** `w4-05`. **Size:** about 18k tokens.
- **Files:** new `factory/cimmeria/triage-context.mjs`; `factory/commands/run.mjs`; `factory/upstream/batches/FR-15.json` (only through the record command below); new `factory/tests/cimmeria/triage-context.test.mjs`. Nothing else.
- **Rules:** rules 1 to 4, 7 and 9 above, plus the donor-file rule. In `run.mjs` change only the three places in step 2.
- **Steps:**
  1. Create `factory/cimmeria/triage-context.mjs`:

     ```js
     // Triage context (D-FW52, E-R2-5): the triage prompt keeps the issue body and only the comments the factory and
     // approvers wrote. A permission read that fails drops that comment (approverOk fails closed).
     import { projectOnlyFor } from '../lib/routes.mjs';
     import { approverOk } from './policy.mjs';

     /** promptProjectOnly: projectOnlyFor, and always true for triage. */
     export function promptProjectOnly(agent, w, contextRole) {
       return projectOnlyFor(agent, w, contextRole) || agent === 'triage';
     }

     /** approvedComments: the context with its comments cut to the factory's and approvers'. One permission read per author. */
     export async function approvedComments(context, gh, policy) {
       const all = context?.comments ?? [];
       const cache = new Map();
       const kept = [];
       for (const c of all) {
         if (c?.author && c.author === policy.botLogin) { kept.push(c); continue; }
         if (!cache.has(c?.author)) cache.set(c?.author, await approverOk(c?.author, policy, gh));
         if (cache.get(c?.author)) kept.push(c);
       }
       return { context: { ...context, comments: kept }, kept: kept.length, total: all.length };
     }

     export function contextKeptLine({ kept, total }) {
       return `factory context: kept ${kept} of ${total} comments (approvers and the factory)`;
     }
     ```

     `loadPolicy()` returns the bot login as `policy.botLogin` (`policy.mjs` line 44), and `approverOk(actor, policy, gh)` is at line 105.
  2. `run.mjs`:
     - Add `import { approvedComments, contextKeptLine, promptProjectOnly } from '../cimmeria/triage-context.mjs';` after the `executor.mjs` import.
     - Line 176: `if (IMPLEMENTERS.includes(agent))` becomes `if (IMPLEMENTERS.includes(agent) || agent === 'triage')`. A triage run stops when it cannot read its issue.
     - Directly after the closing `}` of the `if (a.offline !== true) { ... }` block (line 186), insert:

       ```js
       // D-FW52: triage sees only the factory's and approvers' comments.
       if (context && gh && agent === 'triage') {
         const f = await approvedComments(context, gh, loadPolicy());
         context = f.context;
         console.error(contextKeptLine(f));
       }
       ```

     - Line 265: `projectOnlyFor(agent, w, contextRole)` becomes `promptProjectOnly(agent, w, contextRole)`. Leave the `projectOnlyFor` import in place if anything else still uses it; remove it only if nothing does.
  3. Record the local change. This appends to the old text:

     ```powershell
     node --input-type=module -e "import { recordLocal } from './factory/upstream/sync.mjs'; import { readFileSync } from 'node:fs'; const b = JSON.parse(readFileSync('factory/upstream/batches/FR-15.json','utf8')); const old = b.overrides['factory/commands/run.mjs'].localWhy.L4; recordLocal({ dests: ['factory/commands/run.mjs'], id: 'L4', why: old + '; triage keeps only approver and factory comments, is project-only, and stops when its issue cannot be read (D-FW52)' });"
     ```

     Then run `node factory/upstream/sync.mjs check`.
- **Test (unit plus static):** `factory/tests/cimmeria/triage-context.test.mjs`.
  - Build a fake `gh = { repo: 'o/r', req: async (m, p) => ... }`. It returns `{ role_name: 'maintain' }` for `/collaborators/alice/permission`, `{ role_name: 'read' }` for `bob` and throws for `carol`, and counts its calls.
  - Use `policy = loadPolicy({ FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: <the bot login from setup.mjs, read it from process.env.FACTORY_BOT_LOGIN> })`.
  - The context has 5 comments: the bot, alice, bob, carol, and alice again. `approvedComments` keeps the bot and both alice comments (`kept 3`, `total 5`) and reads alice's permission once.
  - `promptProjectOnly('triage', {}, 'subject')` is `true`.
  - `contextKeptLine({ kept: 3, total: 5 })` is the exact text above.
  - Static pin: `readFileSync('factory/commands/run.mjs')` contains `approvedComments(context, gh, loadPolicy())`, `promptProjectOnly(agent, w, contextRole)` and `IMPLEMENTERS.includes(agent) || agent === 'triage'`. Reverting the wiring fails the pin; reverting the filter fails the unit cases.
- **Checks:**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/triage-context.test.mjs`
  2. `node factory/upstream/sync.mjs check`
  3. `npm run test:factory`
- **Docs owed:** none (W4-14).
- **Commit:** `factory: triage reads only approver and factory comments (W4-05)`.

## Group 4B: the claim job, the label hold, token scopes

### W4-06: claim in a job that holds a write token

- **Host:** windows. **Agent:** packet-coder. **Branch:** `factory-wiring/W4-06-claim-job`. **Worktree:** `w4-06`. **Size:** about 20k tokens.
- **Files:**
  - `factory/cimmeria/entry.mjs`
  - `.github/workflows/factory-admission.yml`
  - new `.github/workflows/factory-claim.yml`
  - new `factory/tests/cimmeria/claim-by-job.test.mjs`
  - new `factory/tests/cimmeria/wiring-claim.test.mjs`
  - `factory/tests/cimmeria/wiring-dispatcher.test.mjs`, for the two App-key lists only
  - `factory/tests/cimmeria/wiring-scripts.test.mjs`

  Nothing else.
- **Rules:** rules 1 to 9 above. Don't edit `cimmeria-factory.yml`; W4-07 wires the job.
- **Steps:**
  1. `entry.mjs` line 58: change `if (kept.length && admitted.subject.generation && admitted.subject.approval) {` to:

     ```js
     // D-FW47: in triage the admission job holds a read-only token; the claim job (FACTORY_CLAIM_BY_JOB unset) posts the claim.
     if (kept.length && admitted.subject.generation && admitted.subject.approval && !(policy.mode === 'triage' && env.FACTORY_CLAIM_BY_JOB === '1')) {
     ```

  2. `factory-admission.yml`, step `id: route`: add `FACTORY_CLAIM_BY_JOB: '1'` as the last `env:` line, at the same indent as `FACTORY_BOT_LOGIN`. Add one header-comment line: "In triage it posts no claim (FACTORY_CLAIM_BY_JOB, D-FW47); factory-claim.yml does."
  3. Create `.github/workflows/factory-claim.yml` as a copy of `factory-admission.yml`, with these changes:
     - `name: factory claim`;
     - the job key is `claim`;
     - the header comment says it routes the event again with an issues-write App token and posts the execution claim, so a second claim job for the same generation finds the claim and routes nothing (D-FW47);
     - the token step has `permission-issues: write`;
     - the route step's env has no `FACTORY_CLAIM_BY_JOB` line;
     - the SC-02 preview step is left out.

     Everything else stays the same: the `workflow_call` secret and the three outputs, `environment: factory-app`, `permissions: contents: read`, the pinned actions, `persist-credentials: false`, and `run: node factory/cli.mjs route`.
  4. `wiring-dispatcher.test.mjs`:
     - In the test "secrets: the App key is named only by the dispatcher, admission and effects", the expected list becomes `['cimmeria-factory.yml', 'factory-admission.yml', 'factory-claim.yml', 'factory-effects.yml']`.
     - In "secrets: admission and effects require the App key", add `'factory-claim.yml'` to the file list.
     - Change those two test titles to name claim as well.
  5. `wiring-scripts.test.mjs`: add `'.github/workflows/factory-claim.yml',` to `WORKFLOWS`.
- **Test (integration plus static):**
  - `factory/tests/cimmeria/claim-by-job.test.mjs`:
    - Copy `routeCase` from `factory/tests/cimmeria/trace.test.mjs` lines 153 to 185 with its imports, adding a second parameter `extraEnv = {}` that is spread into the env object passed to `runEntry`.
    - Case 1: `routeCase(() => {}, { FACTORY_CLAIM_BY_JOB: '1' })` gives `out.count === '1'`, one wake with agent `triage`, and `fake.log.writes` deep-equal to `[]`.
    - Case 2: `routeCase(() => {})` gives exactly one write, whose body matches `/cimmeria-factory:claim/`.
    - Reverting step 1 makes case 1 post the claim, so its write list is not empty.
  - `factory/tests/cimmeria/wiring-claim.test.mjs` reads `factory-claim.yml` and asserts:
    - its only trigger is `workflow_call`;
    - exactly one `environment: factory-app`;
    - exactly one `permission-issues: write` and no other `permission-` line;
    - the App key line appears once;
    - no `CLAUDE_CODE_OAUTH_TOKEN`;
    - every `uses:` is pinned to 40 hex;
    - `persist-credentials: false`;
    - no `${{` in a `run:` line;
    - the route env has no `FACTORY_CLAIM_BY_JOB`;
    - no `status-preview` step.

    It also asserts that `factory-admission.yml` contains the line `FACTORY_CLAIM_BY_JOB: '1'` indented by exactly 10 spaces.
- **Checks:**
  1. The YAML check on both workflows.
  2. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/claim-by-job.test.mjs factory/tests/cimmeria/wiring-claim.test.mjs factory/tests/cimmeria/wiring-admission.test.mjs factory/tests/cimmeria/wiring-dispatcher.test.mjs factory/tests/cimmeria/wiring-scripts.test.mjs factory/tests/cimmeria/trace.test.mjs`
  3. `python -m unittest discover -s tools/ci-runners -p "test_workflow_policy.py"`
  4. `npm run test:factory`
- **Docs owed:** none (W4-14).
- **Commit:** `factory: post the triage claim from a job with an issues-write token (W4-06)`.

### W4-07: wire the claim job into the dispatcher (after W4-06)

- **Host:** windows. **Agent:** packet-coder. **Branch:** `factory-wiring/W4-07-dispatcher`. **Worktree:** `w4-07`. **Size:** about 18k tokens.
- **Files:** `.github/workflows/cimmeria-factory.yml`; `factory/tests/cimmeria/wiring-dispatcher.test.mjs`. Nothing else.
- **Rules:** rules 1 to 9 above. The `issues` trigger and its four types don't change (D-FW7).
- **Steps:**
  1. `cimmeria-factory.yml`:
     - Job `inference`: its `if:` becomes `vars.FACTORY_MODE == 'shadow' && needs.admission.outputs.count == '1' && format('{0}', vars.FACTORY_PAUSED) == '0' && (vars.FACTORY_MODEL == 'fake' || vars.FACTORY_MODEL == 'claude')`. Nothing else in the job changes.
     - Directly after the `inference` job, add these two jobs:

       ```yaml
         claim:
           if: vars.FACTORY_MODE == 'triage' && needs.admission.outputs.count == '1' && format('{0}', vars.FACTORY_PAUSED) == '0' && vars.FACTORY_MODEL == 'claude'
           needs: admission
           uses: ./.github/workflows/factory-claim.yml
           permissions:
             contents: read
           secrets:
             FACTORY_APP_PRIVATE_KEY: ${{ secrets.FACTORY_APP_PRIVATE_KEY }}
           concurrency:
             group: factory-claim-issue-${{ github.event.issue.number }}
             cancel-in-progress: false

         inference-triage:
           if: needs.claim.outputs.count == '1' && format('{0}', vars.FACTORY_PAUSED) == '0' && vars.FACTORY_MODEL == 'claude'
           needs: claim
           uses: ./.github/workflows/factory-inference.yml
           with:
             wake: ${{ needs.claim.outputs.wake }}
             model: ${{ vars.FACTORY_MODEL }}
           permissions:
             contents: read
             issues: read
           secrets:
             CLAUDE_CODE_OAUTH_TOKEN: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}
           concurrency:
             group: factory-inference-issue-${{ github.event.issue.number }}
             cancel-in-progress: false
       ```

     - Job `effects`:
       - its `if:` ends `&& needs.inference-triage.result == 'success'` instead of `&& needs.inference.result == 'success'`;
       - `needs: [claim, inference-triage]`;
       - `wake: ${{ needs.claim.outputs.wake }}`.
     - Header comment:
       - "calls three reusable workflows" becomes "four", naming claim;
       - add a short paragraph saying that in shadow `inference` runs on admission's wake, and in triage `claim` posts the claim and `inference-triage` runs on the claim's wake (D-FW47);
       - "The App key is passed by name to admission and effects only" becomes "to admission, claim and effects only".
  2. `wiring-dispatcher.test.mjs`:
     - `CONTRACT`: set `inference` and `effects` to the new texts, and add `claim` and `'inference-triage'` with the texts above.
     - `gate()`:
       - add the defaults `claimCount = '1'` and `triageResult = 'success'`;
       - the ctx becomes `needs: { admission: { outputs: { count } }, inference: { result }, claim: { outputs: { count: claimCount } }, 'inference-triage': { result: triageResult } }`.
     - Test "inference needs ...": pass `mode: 'shadow'` in every `gate('inference', ...)` call, and add `assert.equal(gate('inference', { mode: 'triage', model: 'claude' }), false, 'triage uses inference-triage');`.
     - Test "effects ...": the failed-inference case uses `triageResult: 'failure'` instead of `result: 'failure'`.
     - New test "gates: claim runs only in triage with claude, unpaused, one wake". Cases:
       - true for `{ mode: 'triage', model: 'claude' }`;
       - false for mode `shadow`, `off` and `''`;
       - false for model `fake`;
       - false for paused `1`;
       - false for count `0`.
     - New test "gates: inference-triage needs one claimed wake". Cases:
       - true for `{ model: 'claude' }`;
       - false for `claimCount: '0'`;
       - false for paused `1`;
       - false for model `fake`.
     - Test "wake ...":
       - effects has the line `needs: [claim, inference-triage]` indented by 4 spaces, and the line `wake: ${{ needs.claim.outputs.wake }}` indented by 6 spaces;
       - `inference-triage` has the line `wake: ${{ needs.claim.outputs.wake }}` indented by 6 spaces;
       - `inference` keeps admission's wake.
     - Concurrency test: also check `claim` (`factory-claim-issue-`) and `inference-triage` (`factory-inference-issue-`), and that both have `cancel-in-progress: false`.
     - Model-token test: `inference-triage` also carries the token line. Add `'claim'` to the list of jobs that must not.
     - App-key passes-to test: add `'claim'` to the jobs that pass the key, and assert `jobBlock('inference-triage')` has no `FACTORY_APP_PRIVATE_KEY`.
     - Actions-read test: add `claim` and `inference-triage`.
- **Test (static):** the gate cases above, evaluated from the workflow text with `evalExpr`.
  - Reverting the `inference` prefix makes the triage case true, so it fails.
  - Reverting the effects wake fails the wake test.
- **Checks:**
  1. The YAML check.
  2. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/wiring-dispatcher.test.mjs factory/tests/cimmeria/workflow-guards.test.mjs`
  3. `python -m unittest discover -s tools/ci-runners -p "test_workflow_policy.py"`
  4. `npm run test:factory`
- **Docs owed:** none (W4-14).
- **Commit:** `factory: in triage, claim first and run inference on the claimed wake (W4-07)`.

### W4-08: hold labels until the owner allows them

- **Host:** windows. **Agent:** packet-coder. **Branch:** `factory-wiring/W4-08-label-hold`. **Worktree:** `w4-08`. **Size:** about 15k tokens.
- **Files:** new `factory/cimmeria/label-hold.mjs`; `factory/cimmeria/pipeline.mjs`; `.github/workflows/factory-effects.yml`; new `factory/tests/cimmeria/label-hold.test.mjs`; `factory/tests/cimmeria/pipeline.test.mjs`; `factory/tests/cimmeria/wiring-effects.test.mjs`. Nothing else.
- **Rules:** rules 1 to 9 above. The goldens must not change: tests never set `FACTORY_TRIAGE_LABELS`, so nothing is held in them.
- **Steps:**
  1. Create `factory/cimmeria/label-hold.mjs`:

     ```js
     // Label hold (D-FW49, R3-6): in triage, label effects wait for the owner's FACTORY_TRIAGE_LABELS=1. The workflow always
     // passes the key, so an unset variable ('') holds them. With the key absent (tests, trace) nothing is held.
     const LABEL_OPS = new Set(['addLabels', 'removeLabel']);

     export function holdLabels(effects, policy, env = process.env) {
       if (policy?.mode !== 'triage' || !('FACTORY_TRIAGE_LABELS' in env) || env.FACTORY_TRIAGE_LABELS === '1') return { effects, held: 0 };
       const kept = effects.filter((e) => !LABEL_OPS.has(e?.op));
       return { effects: kept, held: effects.length - kept.length };
     }
     ```

  2. `pipeline.mjs` `publishEffects`:
     - Import `holdLabels` from `./label-hold.mjs`.
     - Directly after the withheld branch closes (about line 207), insert:

       ```js
       const hold = holdLabels(gate.kept, policy);
       if (hold.held) console.error(`factory: ${hold.held} label change(s) held until FACTORY_TRIAGE_LABELS=1 (D-FW49)`);
       ```

     - In both `converge(gh, gate.kept, ...)` calls (about lines 210 and 228), pass `hold.effects` in place of `gate.kept`.
     - Leave every `return` value as it is.
  3. `factory-effects.yml`, step `apply`: add `FACTORY_TRIAGE_LABELS: ${{ vars.FACTORY_TRIAGE_LABELS }}` after the `FACTORY_BOT_LOGIN` line.
  4. `wiring-effects.test.mjs`: in the test "effects: the apply step passes the wake through env ...", add `assert.match(apply, /^ {10}FACTORY_TRIAGE_LABELS: \$\{\{ vars\.FACTORY_TRIAGE_LABELS \}\}\s*$/m);`.
- **Test (unit plus integration):**
  - `label-hold.test.mjs` unit cases. The effects are `[{op:'comment'},{op:'addLabels',labels:['x']},{op:'removeLabel',label:'y'}]`.
    - triage with `{FACTORY_TRIAGE_LABELS:''}` keeps 1 effect and holds 2;
    - triage with `'1'` keeps all 3;
    - triage with `{}` keeps all 3;
    - shadow with `''` keeps all 3.
  - New `pipeline.test.mjs` case, after the test at line 237:
    - `const { f, fake, recorder, writes } = recorderOver();`
    - set `process.env.FACTORY_TRIAGE_LABELS = ''` (save the old value and restore it in `finally`);
    - `await runApply({ recorder, fake, result: f.result });`
    - assert that no write path ends in `/labels` or contains `/labels/`, and that a PATCH to `/issues/comments/` happened (the claim completed).
  - Reverting step 2 sends the labels POST, so the case fails.
- **Checks:**
  1. The YAML check on `factory-effects.yml`.
  2. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/label-hold.test.mjs factory/tests/cimmeria/pipeline.test.mjs factory/tests/cimmeria/wiring-effects.test.mjs factory/tests/cimmeria/trace.test.mjs`
  3. `npm run test:factory`
- **Docs owed:** none (W4-14).
- **Commit:** `factory: hold triage label changes until FACTORY_TRIAGE_LABELS=1 (W4-08)`.

### W4-09: pin the App token scopes

- **Host:** windows. **Agent:** packet-coder. **Branch:** `factory-wiring/W4-09-token-scopes`. **Worktree:** `w4-09`. **Size:** about 10k tokens.
- **Files:** new `factory/tests/cimmeria/token-permissions.test.mjs`. Nothing else.
- **Rules:** rules 1 to 4 and 9 above.
- **Steps:**
  1. Write a helper `tokenSteps(text)`. It returns, for each step whose `uses:` line contains `actions/create-github-app-token@`, the list of `permission-<name>: <level>` lines in that step's `with:` block. A step ends at the next line with the same indent followed by `-` and a space, or at a shallower indent.
  2. Write `permissionProblems(file, text)`. It returns a list of strings:
     - a token step with no `permission-` line gives `<file>: an App token step names no permission (it would get every installation permission)`;
     - any line other than `permission-issues: read` or `permission-issues: write` is refused, except `permission-actions-variables: write` in `factory-command.yml`.
  3. Tests:
     - Over every file in `.github/workflows/` whose name starts with `factory` or is `cimmeria-factory.yml`, the problems list is `[]`.
     - At least two token steps are found in total, so a broken scanner fails.
     - Synthetic text cases: a step with `permission-contents: write` is refused; a step with no permission line is refused; `permission-actions-variables: write` is refused in `factory-effects.yml` and allowed in `factory-command.yml`.
- **Test (static):** the synthetic cases prove the checker refuses. The real-file case fails as soon as a factory workflow widens a token.
- **Checks:**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/token-permissions.test.mjs`
  2. `npm run test:factory`
- **Docs owed:** none (W4-14).
- **Commit:** `factory: pin the App token permissions of every factory workflow (W4-09)`.

## Group 4C

Group 4C (W4-10 to W4-14: the `/factory` commands and the R3 docs) is in [packets-r3-commands.md](packets-r3-commands.md), so this file stays under the size cap. It uses the dispatch rules, rules and contract above.
