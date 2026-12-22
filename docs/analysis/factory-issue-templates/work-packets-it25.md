# Factory issue templates: work packet IT-25

Ledger: [README.md](README.md). Design: [design.md](design.md) § 4.2, § 4.4 and § 7 (D-IT21). Written 2026-12-21 against `origin/main` 2e9f05571 (#2421).

**Ruling (owner, 2026-12-21, D-IT21).** A child issue closed by its own author, who has no write access to the repo, does not count as done for the rollup: its box is not ticked, and it does not let a wave or a campaign close.

## Dispatch rules

- **Ship mode:** one PR from this branch. The coder also commits the architect's four ledger files (step 8).
- **Review pairing:** one packet-reviewer pass, plus a parallel read-only `server-authority-enforcer` pass (notes `A<k>`), because this is a trust rule.
- **Ship gate:** both passes `ship`, and CI green. The PR body lists two doc-update-map rows (the Node factory row and the issue-forms row) and says that the rollup has never written to GitHub.
- **Keep the diff narrow.** #2421 (code lane, R4) just landed. Its files are not in this packet, except one phrase in the `FACTORY_ROLLUP` row of `docs/architecture/factory.md`, a row this campaign owns.
- **FIND / WITH blocks.** Replace the exact text of the FIND block with the exact text of the WITH block, once. If the FIND text is not in the file exactly once, return `blocked` with `reason=spec` naming the step.

## IT-25: a child closed by its own author without write access is not done

- **Host:** windows. **Agent:** packet-coder. **Size:** about 30k tokens.
- **Worktree:** `fit-26`, branch `factory-issue-templates/d-it21` (both exist).
- **Depends:** nothing.
- **Files:** `factory/cimmeria/rollup.mjs`, `factory/cimmeria/rollup-run.mjs`, `factory/tests/cimmeria/rollup.test.mjs`, `factory/tests/cimmeria/rollup-run.test.mjs`, `factory/tests/cimmeria/rollup-closer.test.mjs` (new), `docs/architecture/factory-issue-forms.md`, `docs/architecture/factory.md`, `docs/guides/unified-uat.md`. Commit only, already edited: `README.md`, `RESUME.md`, `design.md` and `work-packets-it25.md` in `docs/analysis/factory-issue-templates/`.

**Problem.** `childState` calls every child closed with `state_reason: completed` `done`, and nothing looks at who closed it. An author with only read access can close their own issue as completed, so they can finish a wave that already has a `ship` verdict, or a campaign.

**How it works after the change.**

- A new child state, `unverified`: closed as completed, but by its own author without write access, or GitHub does not name the author or the closer. It is neither ticked nor `done`, and the progress comment names it.
- The author is `user.login` on the sub-issue. Write access is `approverOk` (roles `admin`, `maintain`, `write`), read when the rollup runs.
- The closer is `closed_by.login` on `GET /repos/{repo}/issues/N`. The `guardGh` allowlist already has that route. It is read only when the author has no write access.
- A child the factory filed counts as before. A child in another repo whose author has no write access here is `unverified`, because its closer is not read.
- A failed permission read other than 404, or a failed closer read, throws. `rollupParent` already turns that into `fail-closed` with no write to that parent.
- `ctx.assumeOpen` still comes first, and `childState` itself does not change.

### Step 1: `factory/cimmeria/rollup-run.mjs`

1a. FIND:

```js
    assumeOpen: new Set(),
```

WITH:

```js
    assumeOpen: new Set(),
    approvers: new Map(),
```

1b. FIND:

```js
  const children = kids.map((kid) => ({
    number: kid.number,
    state: ctx.assumeOpen.has(kid.number) ? 'open' : childState(kid),
    own: inRepo(kid, repo),
  }));
```

WITH:

```js
  const children = [];
  for (const kid of kids) {
    const state = ctx.assumeOpen.has(kid.number) ? 'open' : await countedState(kid, ctx);
    children.push({ number: kid.number, state, own: inRepo(kid, repo) });
  }
```

1c. In `commentsOf`, FIND:

```js
      let failure = null;
      const probe = {
        async req(...args) {
          try { return await ctx.api.req(...args); } catch (err) { failure = err; throw err; }
        },
      };
      const approved = await approverOk(login, ctx.policy, probe);
      // approverOk reads any error as "no approval", which would drop a later `fix` and leave an older `ship` standing.
      if (failure !== null && !/ -> 404:/.test(failure.message)) throw failure;
```

WITH:

```js
      const approved = await hasWrite(login, ctx);
```

Leave the two lines after it (the `ignored, not an approver` log and `approvers.set`) as they are.

1d. Straight above the comment that starts `/** A child in this repo:`, add this (the last line of the block is that existing line, do not add it twice):

```js
/**
 * Whether `login` passes approverOk, read once per run. approverOk reads any error as "no", which would drop a later `fix` and
 * leave an older `ship` standing, so every failure but a 404 throws and the parent fails closed.
 */
async function hasWrite(login, ctx) {
  if (ctx.approvers.has(login)) return ctx.approvers.get(login);
  let failure = null;
  const probe = {
    async req(...args) {
      try { return await ctx.api.req(...args); } catch (err) { failure = err; throw err; }
    },
  };
  const approved = await approverOk(login, ctx.policy, probe);
  if (failure !== null && !/ -> 404:/.test(failure.message)) throw failure;
  ctx.approvers.set(login, approved);
  return approved;
}

/**
 * A child's state for the rollup. A child closed as completed is `unverified`, not `done`, when its author has no write access
 * and closed it, or when GitHub does not name its author or its closer (D-IT21). The closer is read only for such an author,
 * and never for a child of another repo, whose number is a different issue here.
 */
async function countedState(kid, ctx) {
  const state = childState(kid);
  const author = kid.user?.login;
  if (state !== 'done' || sameLogin(author, ctx.botLogin) || await hasWrite(author, ctx)) return state;
  if (!author || !inRepo(kid, ctx.repo)) return 'unverified';
  const closer = (await ctx.api.req('GET', `/repos/{repo}/issues/${kid.number}`)).closed_by?.login;
  return closer && !sameLogin(closer, author) ? 'done' : 'unverified';
}

/** A child in this repo:
```

### Step 2: `factory/cimmeria/rollup.mjs`

2a. In the comment of `tickBody`, FIND:

```js
the next `### `) whose first reference is in `states` (Map of number to state) change: `done` gets `[x]`, `open` and `blocking`
 * get `[ ]`. Every line keeps its own line ending, and a leading BOM is kept.
```

WITH:

```js
the next `### `) whose first reference is in `states` (Map of number to state) change: `done` gets `[x]`, every other
 * state gets `[ ]`. Every line keeps its own line ending, and a leading BOM is kept.
```

2b. In the comment of `parentState`, FIND:

```js
 * `done` and the verdict is `ship`; a campaign when it has children and all are `done`. Zero children is never complete.
 * @returns {{ complete: boolean, blocking: number[], done: number[], total: number }}
```

WITH:

```js
 * `done` and the verdict is `ship`; a campaign when it has children and all are `done`. Zero children is never complete.
 * An `unverified` child (D-IT21, set by the runner) is not `done`.
 * @returns {{ complete: boolean, blocking: number[], unverified: number[], done: number[], total: number }}
```

2c. In `parentState`, FIND:

```js
  const total = list.length;
```

WITH:

```js
  const unverified = list.filter((child) => child?.state === 'unverified').map((child) => child.number);
  const total = list.length;
```

2d. FIND:

```js
  return { complete: allDone && shipped, blocking, done, total };
```

WITH:

```js
  return { complete: allDone && shipped, blocking, unverified, done, total };
```

2e. In the comment of `progressText`, FIND:

```js
 * The progress comment text (design § 4.2 step 6): a summary line, then a `Blocked:` line per blocking child.
```

WITH:

```js
 * The progress comment text (design § 4.2 step 6): a summary line, a `Blocked:` line per blocking child, then a `Not counted:`
 * line per unverified child (D-IT21).
```

2f. In `progressText`, straight after the closing brace of the `for (const number of state.blocking)` loop, add:

```js
  for (const number of state.unverified) {
    const again = campaign ? '' : ' Reopening it voids an earlier ship verdict, so the wave then needs a new one.';
    lines.push(`Not counted: #${number} was closed by its own author, who has no write access, or GitHub does not say who closed it. A maintainer resolves it by reopening it and closing it as completed, removing it from the sub-issues, or closing this ${campaign ? 'campaign' : 'wave'} by hand.${again}`);
  }
```

Never write the text `wave-review:` in this comment: the rollup would then read its own comment as a verdict.

### Step 3: `factory/tests/cimmeria/rollup-run.test.mjs`

The stub issues have no author, so they would now be `unverified`. Give them one with write access. The file has 497 lines and must not grow, so add nothing else here.

3a. In `makeWorld`, in the line that starts `const issue = (number, body,`, replace `repository_url: REPO_URL });` with `repository_url: REPO_URL, user: { login: 'alice' } });`.

3b. In the test about more than 100 children, in the line that has ``title: `Issue ${n}`, body: ''``, make the same replacement.

### Step 4: `factory/tests/cimmeria/rollup.test.mjs`

Straight above the test whose name starts `ROLLUP_MARKER: round trip`, add this and one blank line:

```js
test('an unverified child completes neither parent, is not ticked, and is named with the way out', () => {
  const children = [
    { number: 11, state: 'done' },
    { number: 12, state: 'unverified' },
  ];
  const ship = { verdict: 'ship', ref: null };
  const wave = parentState({ kind: 'wave', children, verdict: ship });
  assert.deepEqual(wave, { complete: false, blocking: [], unverified: [12], done: [11], total: 2 });
  assert.equal(parentState({ kind: 'campaign', children }).complete, false);
  assert.equal(tickBody('### Packets\n- [x] #12 b', new Map([[12, 'unverified']]), 'Packets'), '### Packets\n- [ ] #12 b');
  assert.equal(
    progressText({ kind: 'wave', state: wave, verdict: ship }),
    '1 of 2 packets done (#11); review verdict: ship.\n'
      + 'Not counted: #12 was closed by its own author, who has no write access, or GitHub does not say who closed it. A maintainer resolves it by reopening it and closing it as completed, removing it from the sub-issues, or closing this wave by hand. Reopening it voids an earlier ship verdict, so the wave then needs a new one.',
  );
  assert.ok(progressText({ kind: 'campaign', state: wave }).endsWith('or closing this campaign by hand.'));
});
```

### Step 5: new file `factory/tests/cimmeria/rollup-closer.test.mjs`

Create it with exactly this text (LF, one newline at the end):

```js
// Factory issue templates (IT-25, D-IT21): a child closed by its own author, who has no write access, does not count as done.
// A stub `gh` serves campaign 1 > wave 2 > packet 11, all reads offline. Logins and repo are invented.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runRollup } from '../../cimmeria/rollup-run.mjs';

const BOT = 'cimmeria-factory[bot]';
const REPO = 'fixture/cimmeria';
const ENV = { FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', FACTORY_BOT_LOGIN: BOT, FACTORY_ROLLUP: '1' };
const ROLES = { alice: 'maintain', bob: 'write', carol: 'triage', mallory: 'read' };
const BODIES = {
  1: '### Campaign slug\n\nfixture-campaign\n\n### Waves\n\n- [ ] #2 Wave two\n',
  2: '### Wave number\n\n2\n\n### Part of\n\n#1\n\n### Packets\n\n- [ ] #11 Packet eleven\n',
  11: '### Part of\n\n#2\n',
};
const CHILD = { 1: 2, 2: 11 };

/**
 * Rolls up `parent`, whose one child was filed by `author` and closed as completed by `closer`. The wave has an approver's `ship`.
 * `fail` maps a GET path (without the repo part) to an error text.
 */
async function roll({ parent = 2, author, closer, repo = REPO, fail = {} }) {
  const child = CHILD[parent];
  const issue = (number) => ({
    number,
    state: number === child ? 'closed' : 'open',
    state_reason: number === child ? 'completed' : null,
    body: BODIES[number],
    repository_url: `https://api.github.com/repos/${number === child ? repo : REPO}`,
    user: number === child ? author && { login: author } : { login: 'alice' },
  });
  const reads = [];
  const sent = [];
  const gh = {
    repo: REPO,
    async req(method, path, body) {
      const p = path.replace('/repos/{repo}', '');
      if (method !== 'GET') {
        sent.push([method, p, body]);
        return {};
      }
      reads.push(p);
      if (fail[p]) throw new Error(`GET ${path} -> ${fail[p]}`);
      const login = /^\/collaborators\/([^/]+)\/permission$/.exec(p)?.[1];
      if (login) return { role_name: ROLES[decodeURIComponent(login)] ?? 'none' };
      const number = Number(/^\/issues\/(\d+)$/.exec(p)[1]);
      return { ...issue(number), closed_by: number === child && closer ? { login: closer } : null };
    },
    async paged(path) {
      if (path.endsWith('/sub_issues')) return [issue(child)];
      if (path.endsWith('/events')) return [];
      return parent === 2
        ? [{ id: 501, user: { login: 'alice' }, body: 'wave-review: ship', created_at: '2026-01-02T00:00:00Z', html_url: 'https://example.invalid/c/501' }]
        : [];
    },
  };
  const lines = [];
  const env = { ...ENV, ROLLUP_ISSUE: String(parent) };
  const { action } = await runRollup({ env, event: { name: 'workflow_dispatch', payload: {} }, gh, say: (line) => lines.push(line) });
  return { action, reads, sent, lines };
}

/** No box ticked, no parent closed: the only write is the progress comment, and it names the child. */
function assertNotCounted({ action, sent, lines }, parent, label) {
  assert.equal(action, 'updated', label);
  assert.deepEqual(sent.map(([method, path]) => `${method} ${path}`), [`POST /issues/${parent}/comments`], label);
  assert.ok(sent[0][2].body.includes(`Not counted: #${CHILD[parent]} was closed by its own author`), label);
  assert.ok(lines[0].includes(`#${CHILD[parent]} unverified`), label);
}

function assertClosed({ action, sent }, parent, label) {
  assert.equal(action, 'closed', label);
  assert.ok(sent.some(([, , body]) => body.body?.includes(`- [x] #${CHILD[parent]} `)), label);
  assert.ok(sent.some(([method, path, body]) => method === 'PATCH' && path === `/issues/${parent}` && body.state === 'closed'), label);
}

test('a packet or a wave closed by its own author without write access ticks nothing and closes no parent', async () => {
  for (const parent of [2, 1]) {
    for (const [author, closer] of [['mallory', 'mallory'], ['mallory', 'Mallory'], ['carol', 'carol']]) {
      assertNotCounted(await roll({ parent, author, closer }), parent, `#${parent} ${author} ${closer}`);
    }
  }
});

test('an outsider\'s child closed by someone else counts, also when the factory closed it', async () => {
  for (const parent of [2, 1]) {
    for (const closer of ['alice', BOT]) assertClosed(await roll({ parent, author: 'mallory', closer }), parent, `#${parent} ${closer}`);
  }
});

test('an author with write access, or the factory itself, may close their own child, and its closer is not read', async () => {
  for (const author of ['alice', 'bob', BOT]) {
    const result = await roll({ author, closer: author });
    assertClosed(result, 2, author);
    assert.ok(!result.reads.includes('/issues/11'), author);
  }
});

test('an author or a closer GitHub does not name is not counted', async () => {
  assertNotCounted(await roll({ author: 'mallory', closer: null }), 2, 'no closer');
  assertNotCounted(await roll({ author: null, closer: 'alice' }), 2, 'no author');
});

test('a failed permission or closer read writes nothing; a 404 permission is no write access', async () => {
  const self = { author: 'mallory', closer: 'mallory' };
  for (const path of ['/collaborators/mallory/permission', '/issues/11']) {
    const { action, sent, lines } = await roll({ ...self, fail: { [path]: '502: Bad Gateway' } });
    assert.equal(action, 'fail-closed', path);
    assert.deepEqual(sent, [], path);
    assert.ok(lines.some((line) => line.includes('fail closed on #2')), path);
  }
  assertNotCounted(await roll({ ...self, fail: { '/collaborators/mallory/permission': '404: Not Found' } }), 2, '404');
});

test('an outsider\'s child in another repo is not counted, and the same number here is not read', async () => {
  const result = await roll({ parent: 1, author: 'mallory', closer: 'alice', repo: 'fixture/other' });
  assertNotCounted(result, 1, 'other repo');
  assert.ok(!result.reads.includes('/issues/2'));
});
```

### Step 6: docs

These files are CRLF. The Edit tool keeps the endings; check with command 5.

6a. `docs/architecture/factory-issue-forms.md`, FIND:

```text
A child is *done* when it closed as completed, and *blocking* when it closed any other way.
```

WITH:

```text
A child is *done* when it closed as completed, and *blocking* when it closed any other way. A child closed as completed by its own author, who has no write access, is *unverified* (D-IT21): its box stays unticked and its parent stays open. So is a child whose author or closer GitHub does not name, and a child in another repo whose author has no write access here. The progress comment lists each one as `Not counted:`. To count it, a maintainer reopens the child and closes it as completed. On a wave this voids an earlier `ship`, so the wave needs a new verdict. For a child in another repo, remove it from the sub-issues or close the parent by hand.
```

6b. In the same file, delete the whole last list item, the line that starts `- **One rollup rule is undecided (D-IT21).**`. The file must still end with one newline.

6c. `docs/architecture/factory.md`, in the `FACTORY_ROLLUP` row, replace `only the owner sets it (D-IT14), after ruling on D-IT21.` with `only the owner sets it (D-IT14).` Change nothing else in this file.

6d. `docs/guides/unified-uat.md`, in the `IT-U5` row, replace `BLOCKED on D-IT21. NOT RUN` with `NOT RUN`.

6e. In the same file, add this row straight after the `IT-U7` row:

```text
| IT-U8 | Needs a second account with no write access. With `FACTORY_ROLLUP` unset, that account files an issue, you add it to a test wave as a sub-issue, and that account closes it as completed. Run `factory rollup` by `workflow_dispatch` on the wave. Then reopen the issue, close it as completed yourself and run it again. Last, reopen it, close it as not planned, and let that account try to change the reason to completed | First run: the log shows `#<child> unverified` and `complete: no`. Second run: `#<child> done`. Last: GitHub refuses the change; if it accepts it and a further run shows `done`, report it | NOT RUN. Nobody has checked whether GitHub lets an author change the close reason |
```

### Step 7: checks

Prefix every command with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-26;`. Run them in the foreground.

1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/rollup-closer.test.mjs factory/tests/cimmeria/rollup-run.test.mjs factory/tests/cimmeria/rollup.test.mjs` gives 60 pass, 0 fail.
2. **Revert proof.** In `readParent`, change `await countedState(kid, ctx)` to `childState(kid)` and run command 1. Exactly four tests of `rollup-closer.test.mjs` fail: the self-closed child, the unnamed author or closer, the failed read, and the other repo. Put it back and run command 1 again.
3. Stage the files (step 8, first command), then `npm run test:factory` gives 0 fail. The base has 2758 tests; this packet adds 7. Stage first, because one test scans only files git knows. No `npm ci` is needed.
4. `python -m unittest discover -s tools/agent-skills -p "test_ledgers.py"` gives `OK`.
5. `git ls-files --eol factory/cimmeria/rollup.mjs factory/cimmeria/rollup-run.mjs factory/tests/cimmeria docs/architecture/factory-issue-forms.md docs/architecture/factory.md docs/guides/unified-uat.md docs/analysis/factory-issue-templates` shows `w/lf` for each `factory/**` file and `w/crlf` for each `docs/**` file.

### Step 8: commit

1. `git add -- factory/cimmeria/rollup.mjs factory/cimmeria/rollup-run.mjs factory/tests/cimmeria/rollup.test.mjs factory/tests/cimmeria/rollup-run.test.mjs factory/tests/cimmeria/rollup-closer.test.mjs docs/architecture/factory-issue-forms.md docs/architecture/factory.md docs/guides/unified-uat.md docs/analysis/factory-issue-templates/README.md docs/analysis/factory-issue-templates/RESUME.md docs/analysis/factory-issue-templates/design.md docs/analysis/factory-issue-templates/work-packets-it25.md`
2. `git status --short` lists those 12 files and no other.
3. One commit: `factory: a child closed by its own author without write access is not done (IT-25, D-IT21)`, then the attribution lines.

### Contract and rules

- **Test type:** unit, offline, with a stub `gh`.
- **Docs owed:** none after step 6.
- **Return:** no report. One line: `IT-25 <done|blocked|failed> <commit-sha|-> -`, plus an optional `reason=<context|checks|spec|host|platform|tool>`.
- **Rules:** (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`), `factory/cimmeria/policy.mjs` or a file of #2421.
