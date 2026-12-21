# Factory wiring: wave 4 packets, group 4C (the /factory commands and the R3 docs)

Type: work packets. Ledger: [README.md](README.md). Groups 4A and 4B, the dispatch rules, the rules and the contract: [packets-r3.md](packets-r3.md). UAT: [worknotes/r3-uat.md](worknotes/r3-uat.md).

Every packet here carries the [wave 4 dispatch rules](packets-r3.md#wave-4-dispatch-rules), the [rules every wave 4 packet carries](packets-r3.md#rules-every-wave-4-packet-carries) (with the extra rules after them) and the [wave 4 contract](packets-r3.md#wave-4-contract). Read those three sections, then your packet. "Rules 1 to 4 and 9" means the numbered rules there.

## Group 4C: the /factory commands (D-SC2 option A)

### W4-10: parse commands and write notices

- **Host:** windows. **Agent:** packet-coder. **Branch:** `factory-wiring/W4-10-command-text`. **Worktree:** `w4-10`. **Size:** about 10k tokens.
- **Files:** new `factory/cimmeria/command.mjs`; new `factory/tests/cimmeria/command.test.mjs`. Nothing else.
- **Rules:** rules 1 to 4 and 9 of packets-r3.md. The module imports nothing. No `@` before a login anywhere: logins go in backticks, so no one is notified.
- **Steps:**
  1. Create `command.mjs`:

     ```js
     // The /factory comment commands (D-SC2 option A, D-FW46): parse the first line, and the notice and reply texts.
     const MARK = (kind) => `<!-- cimmeria-factory:${kind} -->`;
     const safeLogin = (by) => String(by ?? '').replace(/[^A-Za-z0-9[\]-]/g, '').slice(0, 60);

     export function parseCommand(body) {
       const first = String(body ?? '').replace(/\r\n/g, '\n').split('\n')[0].trim();
       if (!/^\/factory(\s|$)/i.test(first)) return null;
       const m = /^\/factory\s+(pause|resume)\s*$/i.exec(first);
       return m ? { verb: m[1].toLowerCase() } : { verb: null, text: first.slice(0, 80) };
     }

     export function noticeBody(verb, by) {
       const who = `\`${safeLogin(by)}\``;
       return verb === 'pause'
         ? `The factory is paused by ${who}. No new factory run starts until an approver comments \`/factory resume\`.\n${MARK('notice paused')}`
         : `The factory is resumed by ${who}. New factory runs can start again.\n${MARK('notice resumed')}`;
     }

     export function replyBody(kind, d = {}) {
       const text = {
         done: `Done: FACTORY_PAUSED is now ${d.value}. Posted ${d.notices ?? 0} notice(s) on open opt-in issues.`,
         already: `FACTORY_PAUSED is already ${d.value}; nothing changed.`,
         refused: 'Refused: only an approver can run factory commands.',
         unknown: 'Unknown factory command. The commands are `/factory pause` and `/factory resume`.',
         manual: `This run cannot change FACTORY_PAUSED (no variables token). An owner sets FACTORY_PAUSED=${d.value} by hand under Settings, Secrets and variables, Actions.`,
       }[kind];
       if (!text) throw new Error(`unknown reply kind ${kind}`);
       return `${text}\n${MARK('command-reply')}`;
     }
     ```

- **Test (unit):** `command.test.mjs`.
  - `parseCommand` cases:
    - `'/factory pause'` gives `{verb:'pause'}`;
    - `'/FACTORY Resume  \nmore'` gives `{verb:'resume'}`;
    - `'/factory status'` gives `{verb:null, text:'/factory status'}`;
    - `'please /factory pause'` gives `null`;
    - `'/factoryx pause'` gives `null`;
    - `''` gives `null`.
  - ``noticeBody('pause', 'a`b@c')`` contains `` `abc` ``, contains no `@`, and ends with `<!-- cimmeria-factory:notice paused -->`.
  - `noticeBody('resume', 'x')` ends with `notice resumed -->`.
  - Every `replyBody` kind ends with `<!-- cimmeria-factory:command-reply -->`, and `replyBody('nope')` throws.
  - Reverting any function fails its cases.
- **Checks:**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/command.test.mjs`
  2. `npm run test:factory`
- **Docs owed:** none (W4-14).
- **Commit:** `factory: parse /factory commands and write their notices (W4-10)`.

### W4-11: the command's allowlisted client

- **Host:** windows. **Agent:** packet-coder. **Branch:** `factory-wiring/W4-11-command-client`. **Worktree:** `w4-11`. **Size:** about 12k tokens.
- **Files:** new `factory/cimmeria/command-client.mjs`; new `factory/tests/cimmeria/command-client.test.mjs`; `factory/cimmeria/reference-allowlist.json`. Nothing else.
- **Rules:**
  - Rules 1 to 4 and 9 of packets-r3.md, plus the reference scan rule.
  - Don't write the word `authorization` and don't write `client(` in a comment.
  - The test must not contain `client(`: build fake clients as plain objects and call `commandClient`.
- **Steps:**
  1. Create `command-client.mjs`. It holds the request allowlist of the command workflow (D-FW46): the issues token may read a collaborator's permission, list open opt-in issues and comment; only the variables token touches FACTORY_PAUSED; outside triage nothing but a GET is sent. It does not use the guarded factory client, because a resume must run while the factory is paused.

     ```js
     import { client } from '../lib/github.mjs';

     export const PAUSED_PATH = '/repos/{repo}/actions/variables/FACTORY_PAUSED';
     const ROUTES = [
       ['GET', /^\/repos\/\{repo\}\/collaborators\/[^/?]+\/permission$/],
       ['GET', /^\/repos\/\{repo\}\/issues\?state=open&labels=[^&]+&per_page=100$/],
       ['POST', /^\/repos\/\{repo\}\/issues\/[1-9][0-9]{0,9}\/comments$/],
     ];
     const pausedBody = (b) => b && Object.keys(b).length === 2 && b.name === 'FACTORY_PAUSED' && (b.value === '0' || b.value === '1');

     export function commandClient(raw, vars, { mode }) {
       return {
         repo: raw.repo,
         async req(method, path, body) {
           const m = String(method).toUpperCase();
           if (m !== 'GET' && mode !== 'triage') throw new Error(`factory command: ${m} refused in mode ${mode}`);
           if (path === PAUSED_PATH && (m === 'GET' || m === 'PATCH')) {
             if (!vars) throw new Error('factory command: no variables token');
             if (m === 'PATCH' && !pausedBody(body)) throw new Error('factory command: refused FACTORY_PAUSED body');
             return vars.req(m, path, body);
           }
           if (!ROUTES.some(([rm, re]) => rm === m && re.test(path))) throw new Error(`factory command: ${m} ${path} is not allowed`);
           return raw.req(m, path, body);
         },
       };
     }

     export function openCommandClients(env = process.env) {
       return { raw: client({ token: env.GH_TOKEN }), vars: env.FACTORY_VARIABLES_TOKEN ? client({ token: env.FACTORY_VARIABLES_TOKEN }) : null };
     }
     ```

  2. Add an allowlist row to `factory/cimmeria/reference-allowlist.json`: `{ "path": "factory/cimmeria/command-client.mjs", "pattern": "client(", "count": 2, "why": "the command workflow's issues and variables tokens, outside the guarded client so resume works while paused (D-FW46)" }`.
- **Test (unit):** `command-client.test.mjs`. `raw` and `vars` are `{ repo: 'o/r', calls: [], req: async (m, p, b) => { this.calls.push(...); return {}; } }` style objects; write them as closures, not with `this`.
  - In triage:
    - GET `/repos/{repo}/collaborators/a/permission` goes to raw;
    - POST `/repos/{repo}/issues/12/comments` goes to raw;
    - GET `PAUSED_PATH` goes to vars;
    - PATCH `PAUSED_PATH` with `{name:'FACTORY_PAUSED',value:'1'}` goes to vars;
    - PATCH `PAUSED_PATH` with `value:'2'` or an extra key throws;
    - with `vars` null, GET `PAUSED_PATH` throws;
    - PATCH `/repos/{repo}/issues/12` throws;
    - DELETE on a comment throws;
    - POST `/repos/{repo}/pulls/3/reviews` throws.
  - In shadow:
    - POST comments throws, and neither fake was called;
    - GET permission goes to raw.
  - `openCommandClients({ GH_TOKEN: 't', GITHUB_REPOSITORY: 'o/r' }).vars === null`; set `GITHUB_REPOSITORY` in `process.env` around the call and restore it.
  - Reverting the mode check or the allowlist fails the refusal cases.
- **Checks:**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/command-client.test.mjs`
  2. `npm run test:factory` (the reference scan checks the allowlist count)
- **Docs owed:** none (W4-14).
- **Commit:** `factory: an allowlisted client for the /factory commands (W4-11)`.

### W4-12: run a command (after W4-10 and W4-11)

- **Host:** windows. **Agent:** packet-coder. **Branch:** `factory-wiring/W4-12-command-run`. **Worktree:** `w4-12`. **Size:** about 20k tokens.
- **Files:** new `factory/cimmeria/command-run.mjs`; new `factory/tests/cimmeria/command-run.test.mjs`. Nothing else.
- **Rules:** rules 1 to 4 and 9 of packets-r3.md. Don't write `client(` or the word `authorization`. In shadow, no write may be sent: the client refuses one, and the code must not try.
- **Steps:**
  1. Create `command-run.mjs`. Its imports:
     - `appendFileSync` from `node:fs`;
     - `fileURLToPath` from `node:url`;
     - `resolve` from `node:path`;
     - `loadPolicy` and `approverOk` from `./policy.mjs`;
     - `parseCommand`, `noticeBody` and `replyBody` from `./command.mjs`;
     - `commandClient`, `openCommandClients` and `PAUSED_PATH` from `./command-client.mjs`.

     `runCommand(env = process.env, { clients, log = console.log } = {})` does, in order:
     1. `say(line)`: `log(line)`, and append `line + '\n'` to `env.GITHUB_STEP_SUMMARY` when that is set.
     2. If `mode = String(env.FACTORY_MODE ?? '')` is neither `shadow` nor `triage`: say `factory command: refused in mode <mode or unset>` and return `{ action: 'refused-mode', exit: 1 }`. Nothing is read before this.
     3. `number = Number(env.ISSUE_NUMBER)`. If it is not an integer of at least 1: say `factory command: bad issue number` and return `{ action: 'bad-issue', exit: 1 }`.
     4. `cmd = parseCommand(env.COMMENT_BODY)`. If null: say `factory command: not a factory command`, return `{ action: 'ignored', exit: 0 }`.
     5. `clients ??= openCommandClients(env)`; `policy = loadPolicy(env)`; `gh = commandClient(clients.raw, clients.vars, { mode })`; `live = mode === 'triage'`. ``reply = async (kind, d) => { if (live) await gh.req('POST', `/repos/{repo}/issues/${number}/comments`, { body: replyBody(kind, d) }); }``.
     6. `by = String(env.COMMENT_AUTHOR ?? '')`. If `!(await approverOk(by, policy, gh))`: say `factory command: <by> is not an approver`, `await reply('refused')`, return `{ action: 'refused-approver', exit: 0 }`.
     7. If `cmd.verb` is null: say `factory command: unknown command`, `await reply('unknown')`, return `{ action: 'unknown', exit: 0 }`.
     8. `value = cmd.verb === 'pause' ? '1' : '0'`. If not live: say `factory command (shadow, dry run): would set FACTORY_PAUSED=<value> and post notices; variables token <present|absent>`, and return `{ action: 'dry-run', exit: 0 }`.
     9. If `!clients.vars`: say `factory command: no variables token; set FACTORY_PAUSED=<value> by hand`, `await reply('manual', { value })`, and return `{ action: 'manual', exit: 1 }`.
     10. `current = await gh.req('GET', PAUSED_PATH)`. If `String(current?.value) === value`: `await reply('already', { value })`, say it, and return `{ action: 'already', exit: 0 }`.
     11. `await gh.req('PATCH', PAUSED_PATH, { name: 'FACTORY_PAUSED', value })`.
     12. ``list = (await gh.req('GET', `/repos/{repo}/issues?state=open&labels=${encodeURIComponent(policy.optInLabel)}&per_page=100`)) ?? []``. For each item in `list.filter((i) => !i.pull_request && i.number !== number).slice(0, 30)`: try to POST `noticeBody(cmd.verb, by)` to `/repos/{repo}/issues/<i.number>/comments` and count the successes. On a failure, say `factory command: notice on #<n> failed: <message>` and go on.
     13. `await reply('done', { value, notices })`, say `factory command: FACTORY_PAUSED=<value>, <notices> notice(s)`, and return `{ action: cmd.verb, exit: 0 }`.

     When run as a script (`process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)`):
     - `runCommand()`, then set `process.exitCode` to its `exit`;
     - on a thrown error, `console.error('factory command: ' + e.message)` and `process.exitCode = 1`.
- **Test (unit):** `command-run.test.mjs`.
  - Fakes:
    - `raw.req` records `[m, p, b]`. It returns `{ role_name: 'maintain' }` for `/collaborators/boss/permission`, `{ role_name: 'read' }` for `/collaborators/guest/permission`, `[{number:5},{number:6,pull_request:{}},{number:7},{number:12}]` for the issues list, and `{ id: 1 }` for a POST.
    - `vars.req` records too. It returns `{ name: 'FACTORY_PAUSED', value: current }` for GET and `null` for PATCH.
  - Base env: `{ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: process.env.FACTORY_BOT_LOGIN, ISSUE_NUMBER: '12', COMMENT_AUTHOR: 'boss', COMMENT_BODY: '/factory pause' }`. Pass `log: () => {}`.
  - Cases:
    1. Triage pause with current `'0'`:
       - vars got one PATCH with `{name:'FACTORY_PAUSED',value:'1'}`;
       - raw got POSTs to issues 5 and 7 whose bodies end `notice paused -->`;
       - the last raw call is a POST to issue 12 ending `command-reply -->` and containing `now 1`;
       - the result is `{action:'pause',exit:0}`.
    2. Triage resume with current `'0'`: no PATCH; one reply containing `already 0`.
    3. Triage with author `guest`: no PATCH; one POST to issue 12 containing `Refused`.
    4. Triage with `vars` null: no PATCH; a reply containing `by hand`; exit 1.
    5. Shadow pause: no call other than GET on either fake; action `dry-run`; the logged line contains `variables token absent` when `vars` is null.
    6. Mode `off`: exit 1; no call at all.
    7. Triage with body `/factory status`: one reply containing `Unknown`.
    8. Triage with `ISSUE_NUMBER: 'x'`: exit 1; no call.
  - Reverting step 11 fails case 1. Dropping the `live` guard fails case 5, because the client throws on the POST.
- **Checks:**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/command-run.test.mjs`
  2. `npm run test:factory`
- **Docs owed:** none (W4-14).
- **Commit:** `factory: run /factory pause and resume (W4-12)`.

### W4-13: the command workflow (after W4-12)

- **Host:** windows. **Agent:** packet-coder. **Branch:** `factory-wiring/W4-13-command-workflow`. **Worktree:** `w4-13`. **Size:** about 18k tokens.
- **Files:** new `.github/workflows/factory-command.yml`; new `factory/tests/cimmeria/wiring-command.test.mjs`; `factory/tests/cimmeria/wiring-dispatcher.test.mjs`, for the App-key named-by list only; `factory/tests/cimmeria/wiring-scripts.test.mjs`. Nothing else.
- **Rules:** rules 1 to 9 of packets-r3.md. `issue_comment` is allowed in this file only. No model token. One Environment.
- **Steps:**
  1. Create `.github/workflows/factory-command.yml`.
     - Copy the pinned `uses:` lines (checkout, setup-node, create-github-app-token) exactly from `factory-admission.yml`.
     - Copy the `FACTORY_BOT_LOGIN` env line exactly from `factory-admission.yml`.
     - Header comment (D-FW46):
       - it runs `/factory pause` and `/factory resume` from an issue comment by an approver;
       - pull-request comments, bot comments and comments carrying a factory marker are skipped;
       - it holds no model token and wakes no agent;
       - the variables token is best effort: if it cannot be minted, the command replies that the owner sets FACTORY_PAUSED by hand;
       - in shadow it prints a dry run and writes nothing;
       - one global concurrency group keeps two commands from racing.

     ```yaml
     name: factory command

     on:
       issue_comment:
         types: [created]

     permissions: {}

     concurrency:
       group: factory-command
       cancel-in-progress: false

     jobs:
       command:
         if: |
           github.event.issue.pull_request == null
           && startsWith(github.event.comment.body, '/factory ')
           && github.event.comment.user.type != 'Bot' && !contains(github.event.comment.body, '<!-- cimmeria-factory:')
           && (github.event.comment.author_association == 'OWNER' || github.event.comment.author_association == 'MEMBER' || github.event.comment.author_association == 'COLLABORATOR')
           && (vars.FACTORY_MODE == 'shadow' || vars.FACTORY_MODE == 'triage')
         runs-on: ubuntu-latest
         environment: factory-app
         timeout-minutes: 10
         permissions:
           contents: read
         steps:
           - uses: <checkout pin from factory-admission.yml>
             with:
               persist-credentials: false

           - uses: <setup-node pin from factory-admission.yml>
             with:
               node-version-file: .nvmrc

           - id: token
             uses: <create-github-app-token pin from factory-admission.yml>
             with:
               app-id: ${{ vars.FACTORY_APP_ID }}
               private-key: ${{ secrets.FACTORY_APP_PRIVATE_KEY }}
               permission-issues: write

           - id: vartoken
             continue-on-error: true
             uses: <create-github-app-token pin from factory-admission.yml>
             with:
               app-id: ${{ vars.FACTORY_APP_ID }}
               private-key: ${{ secrets.FACTORY_APP_PRIVATE_KEY }}
               permission-actions-variables: write

           - id: command
             env:
               GH_TOKEN: ${{ steps.token.outputs.token }}
               FACTORY_VARIABLES_TOKEN: ${{ steps.vartoken.outputs.token }}
               FACTORY_MODE: ${{ vars.FACTORY_MODE }}
               <FACTORY_BOT_LOGIN line from factory-admission.yml>
               COMMENT_BODY: ${{ github.event.comment.body }}
               COMMENT_AUTHOR: ${{ github.event.comment.user.login }}
               ISSUE_NUMBER: ${{ github.event.issue.number }}
             run: node factory/cimmeria/command-run.mjs
     ```

  2. `wiring-dispatcher.test.mjs`: the App-key named-by list becomes `['cimmeria-factory.yml', 'factory-admission.yml', 'factory-claim.yml', 'factory-command.yml', 'factory-effects.yml']`. Don't add `factory-command.yml` to the "require the App key" list: it is not a `workflow_call` workflow.
  3. `wiring-scripts.test.mjs`: add `'.github/workflows/factory-command.yml',` to `WORKFLOWS`.
- **Test (static):** `wiring-command.test.mjs`. Use `jobIf` and `evalExpr` from `factory/cimmeria/workflow-guards.mjs` (see how `workflow-guards.test.mjs` tests `release-on-comment.yml`). The context is `{ github: { event: { issue: {}, comment: { body: '/factory pause', user: { type: 'User' }, author_association: 'OWNER' } } }, vars: { FACTORY_MODE: 'shadow' } }`; truthy means `Boolean(evalExpr(...))`.
  - Guard cases:
    - the base case runs;
    - `issue.pull_request: { url: 'x' }` skips;
    - `user.type: 'Bot'` skips;
    - a body containing `<!-- cimmeria-factory:notice paused -->` skips;
    - `author_association: 'NONE'` and `'CONTRIBUTOR'` skip;
    - `FACTORY_MODE` `off`, `''` and `pilot` skip;
    - mode `triage` runs;
    - body `/factorypause` skips.
  - Static assertions:
    - the `on:` block has only `issue_comment` with `types: [created]`;
    - `permissions: {}` at the top;
    - exactly one `environment: factory-app`;
    - no `CLAUDE_CODE_OAUTH_TOKEN`;
    - no `workflow_call`;
    - no `secrets: inherit`;
    - every `uses:` is pinned to 40 hex;
    - `persist-credentials: false`;
    - no `${{` in a `run:` line;
    - the run line is exactly `run: node factory/cimmeria/command-run.mjs`;
    - the `vartoken` step has `continue-on-error: true` and `permission-actions-variables: write`;
    - the `token` step has `permission-issues: write`;
    - the concurrency group is `factory-command` with `cancel-in-progress: false`.
  - Reverting any guard line flips its case.
- **Checks:**
  1. The YAML check.
  2. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/wiring-command.test.mjs factory/tests/cimmeria/wiring-dispatcher.test.mjs factory/tests/cimmeria/wiring-scripts.test.mjs factory/tests/cimmeria/token-permissions.test.mjs factory/tests/cimmeria/workflow-guards.test.mjs`
  3. `python -m unittest discover -s tools/ci-runners -p "test_workflow_policy.py"`
  4. `npm run test:factory`
- **Docs owed:** none (W4-14).
- **Commit:** `factory: the /factory command workflow (W4-13, D-SC2)`.

### W4-14: R3 docs (last)

- **Host:** windows. **Agent:** documentation-writer. **Branch:** `factory-wiring/W4-14-docs`. **Worktree:** `w4-14`. **Size:** about 20k tokens.
- **Files:** `docs/architecture/factory.md`, `docs/analysis/factory-replacement/worknotes/activation-matrix.md` (its R3 rows only), `docs/analysis/factory-wiring/worknotes/owner-steps.md`. Nothing else.
- **Rules:** `docs/**` is CRLF; check with `python -c "import sys; d=open(sys.argv[1],'rb').read(); print(d.count(b'\n') - d.count(b'\r\n'))" <file>`, which must print 0. Run `npx markdownlint-cli2 --no-globs <file>`. Never hand-edit a `<!-- gen:NAME -->` block. No secret, login or IP. Don't change `docs/project-status.md` or `docs/gap-analysis*`.
- **Steps:**
  1. In the factory guide, add an "R3: live triage writes" section covering:
     - the switch (D-FW48);
     - the claim job (D-FW47);
     - the label hold and `FACTORY_TRIAGE_LABELS` (D-FW49);
     - the `/factory pause` and `/factory resume` commands: who can run them, what shadow does, the "by hand" fallback (D-FW46);
     - the approver-only triage context (D-FW52);
     - the title in the approval hash (D-FW54);
     - write collaborators as approvers (D-FW55);
     - rollback.

     Link [worknotes/r3-uat.md](worknotes/r3-uat.md) for the steps.
  2. In `activation-matrix.md`, mark each R3 row with the decision that settles it (R3-2 and R3-13: D-FW47; R3-6: D-FW49; R3-9 to R3-12: deferred to R4 by D-FW58), without rewriting the rows.
  3. In `owner-steps.md`, the "Before R3" section is already written by the architect: check that its flips match what wave 4 actually built, and fix only facts that drifted.
- **Checks:**
  1. `npx markdownlint-cli2 --no-globs docs/architecture/factory.md docs/analysis/factory-replacement/worknotes/activation-matrix.md docs/analysis/factory-wiring/worknotes/owner-steps.md`
  2. 0 bare LF in all three.
  3. `(Get-Content docs/architecture/factory.md).Count` below 500; if the section would pass it, put the detail in `worknotes/r3-uat.md` links instead of the guide.
  4. `python tools/docs-gen/regen.py --check --skip-crate-graph`
  5. `python -m unittest discover -s tools/agent-skills -p "test_ledgers.py"`
- **Docs owed:** the doc-update map row for the factory architecture doc; name it in the commit body.
- **Commit:** `docs(factory): R3 live triage writes, commands and rollback (W4-14)`.
