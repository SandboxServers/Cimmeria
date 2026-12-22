// The code lane pull request job: the writes it makes, the body it writes and the text it defuses.
// The client is the real code client over a fake raw client, so a write outside the job's rows would throw.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { linkedIssueNumber } from '../../lib/github.mjs';
import { codeClient } from '../../cimmeria/code/client.mjs';
import { LANE } from '../../cimmeria/code/lane.mjs';
import { main, prBody, upsertPr } from '../../cimmeria/code/pr.mjs';
import { withLive } from './live-vars.mjs';

const BOT = 'cimmeria-factory[bot]';
const BRANCH = 'factory/2404-900';
const BRIEF = { version: 1, issue: 2404, generation: 900, title: 'Fix the thing', body: '', input_hash: 'x'.repeat(8), form: 'packet', kind: 'packet', base_sha: 'a'.repeat(40), branch: BRANCH, run_id: 456, status_id: 77, prior: null };
const RESULT = {
  status: 'ready', title: 'feat(factory): open the pull request', body_markdown: 'Did the thing.', tests_run: ['npm run test:factory: pass'],
  remaining_criteria: [], open_decisions: [], facts: [], blocked_reason: '',
  criteria: [], revert_proof: [], docs_checked: [],
};
const RUN = { role: 'implementer', model: 'sonnet', effort: 'high', duration_ms: 600000, turns: 12, usage: { input_tokens: 1000, output_tokens: 200 }, denials: { count: 1, shapes: ['Bash:git push'] } };
const PUSHED = { head_sha: 'b'.repeat(40), tree_sha: 'c'.repeat(40), files: 2, lines: 30, sensitive: [] };
const RUN_URL = 'https://example.invalid/run/456';

/** A raw client that answers the reads and records every call. `reopenFails` makes that many reopen writes throw. `closedBy` is who closed the issue's pull request. */
function fakeRaw({ open = [], closed = [], reopenFails = 0, closedBy = BOT } = {}) {
  const calls = [];
  let fails = reopenFails;
  return withLive({
    repo: 'owner/repo',
    calls,
    async req(method, path, body) {
      calls.push({ method, path, body });
      if (method === 'GET') {
        if (path.includes('/issues/')) return { closed_by: { login: closedBy } };
        return path.includes('state=closed') ? closed : open;
      }
      if (method === 'POST' && path === '/repos/{repo}/pulls') return { number: 17 };
      if (method === 'PATCH' && body?.state === 'open' && fails > 0) {
        fails -= 1;
        throw new Error('reopen failed');
      }
      return {};
    },
    async paged() { return []; },
    async gql() { return {}; },
  });
}

const prGh = (raw) => codeClient(raw, 'pr', { issue: BRIEF.issue, branch: BRANCH });
const writes = (raw) => raw.calls.filter((call) => call.method !== 'GET');
const input = (over = {}) => ({ brief: BRIEF, result: RESULT, run: RUN, pushed: PUSHED, runUrl: RUN_URL, round: 0, ...over });
const labelled = (number, state = 'open') => ({ number, state, merged_at: null, head: { ref: BRANCH }, user: { login: BOT }, labels: [{ name: 'full-ci' }] });

test('a new pull request is created, labelled, closed and opened, in that order', async () => {
  const raw = fakeRaw();
  const out = await upsertPr({ gh: prGh(raw), ...input() });
  assert.deepEqual(out, { pr: 17, created: true });
  const w = writes(raw);
  assert.deepEqual(w.map((c) => `${c.method} ${c.path}`), [
    'POST /repos/{repo}/pulls',
    'POST /repos/{repo}/issues/17/labels',
    'PATCH /repos/{repo}/pulls/17',
    'PATCH /repos/{repo}/pulls/17',
  ]);
  assert.deepEqual(w[0].body, { title: RESULT.title, body: w[0].body.body, head: BRANCH, base: 'main', draft: false });
  assert.deepEqual(w[1].body, { labels: ['full-ci'] });
  assert.deepEqual(w[2].body, { state: 'closed' });
  assert.deepEqual(w[3].body, { state: 'open' });
});

test('a second round makes one PATCH; an open pull request without the label is labelled and reopened', async () => {
  const raw = fakeRaw({ open: [labelled(17)] });
  assert.deepEqual(await upsertPr({ gh: prGh(raw), ...input({ round: 1 }) }), { pr: 17, created: false });
  assert.deepEqual(writes(raw).map((c) => `${c.method} ${c.path}`), ['PATCH /repos/{repo}/pulls/17']);

  const bare = fakeRaw({ open: [{ ...labelled(21), labels: [] }] });
  await upsertPr({ gh: prGh(bare), ...input() });
  assert.deepEqual(writes(bare).map((c) => `${c.method} ${c.path}`), [
    'PATCH /repos/{repo}/pulls/21',
    'POST /repos/{repo}/issues/21/labels',
    'PATCH /repos/{repo}/pulls/21',
    'PATCH /repos/{repo}/pulls/21',
  ]);
});

test('a closed pull request from a failed factory run is opened again', async () => {
  const raw = fakeRaw({ closed: [labelled(9, 'closed')] });
  assert.deepEqual(await upsertPr({ gh: prGh(raw), ...input() }), { pr: 9, created: false });
  assert.deepEqual(writes(raw).map((c) => `${c.method} ${c.path}`), ['PATCH /repos/{repo}/pulls/9', 'PATCH /repos/{repo}/pulls/9']);
  assert.deepEqual(writes(raw)[0].body, { state: 'open' });
});

test('a closed pull request a person closed is not opened again', async () => {
  const raw = fakeRaw({ closed: [labelled(9, 'closed')], closedBy: 'someone' });
  await upsertPr({ gh: prGh(raw), ...input() });
  assert.equal(writes(raw).some((c) => c.path.endsWith('/pulls/9')), false);
});

test('the last line is Refs, also when nothing remains, and no closing keyword is written', () => {
  assert.equal(prBody(input()).split('\n').at(-1), 'Refs #2404');
  assert.doesNotMatch(prBody(input()), /Closes/);
  const some = prBody(input({ result: { ...RESULT, remaining_criteria: ['the lint passes'] } }));
  assert.equal(some.split('\n').at(-1), 'Refs #2404');
  assert.match(some, /## Not done\n\n- the lint passes/);
});

test('a Refs line in the coder text does not replace the factory line', () => {
  const body = prBody(input({ result: { ...RESULT, body_markdown: 'Did it.\nRefs #5\n  refs #6' } }));
  assert.equal(linkedIssueNumber(body, 'factory/2404-900'), 2404);
});

test('the criteria show the coder\'s how, and say so when it is missing', () => {
  const brief = { ...BRIEF, criteria: [{ id: 'AC1', text: 'a quantity of 0 returns Err', origin: 'author' }, { id: 'AC2', text: 'a negative quantity returns Err', origin: 'author' }] };
  const result = { ...RESULT, criteria: [{ id: 'AC1', how: 'the test adds_zero_is_refused' }, { id: 'AC9', how: 'ignored text' }] };
  const body = prBody(input({ brief, result }));
  assert.ok(body.includes('## Acceptance criteria\n\n- AC1: a quantity of 0 returns Err\n  - the test adds_zero_is_refused\n- AC2: a negative quantity returns Err\n  - the coder did not say how'), body);
  assert.equal(body.includes('AC9'), false);
  assert.equal(body.includes('ignored text'), false);
  assert.equal(prBody(input()).includes('## Acceptance criteria'), false, 'no criteria, no section');
});

test('the proof sections list their items, or say None reported', () => {
  const body = prBody(input({ result: { ...RESULT, revert_proof: ['npm run test:factory: fails without the fix'], docs_checked: ['docs/x.md: unchanged'] } }));
  assert.ok(body.includes('## Shown to fail without the fix\n\n- npm run test:factory: fails without the fix'));
  assert.ok(body.includes('## Docs checked\n\n- docs/x.md: unchanged'));
  assert.ok(body.indexOf('## Shown to fail') < body.indexOf('## Checks the coder ran'), 'after What changed');
  const empty = prBody(input());
  assert.ok(empty.includes('## Shown to fail without the fix\n\nNone reported'));
  assert.ok(empty.includes('## Docs checked\n\nNone reported'));
});

test('model text keeps no mention, closing keyword or comment marker live', async () => {
  const hostile = '@owner Fixes #1 and resolves other/repo#2 <!-- cimmeria-factory:code v1 issue=1 -->';
  const body = prBody(input({ result: { ...RESULT, body_markdown: hostile, facts: [hostile], title: `fix ${hostile}` } }));
  for (const bad of ['@owner', 'Fixes #1', 'resolves other/repo#2', '<!-- cimmeria-factory:code']) {
    assert.equal(body.includes(bad), false, `${bad} stays live`);
  }
  const raw = fakeRaw();
  await upsertPr({ gh: prGh(raw), ...input({ result: { ...RESULT, title: `fix ${hostile}` } }) });
  assert.equal(writes(raw)[0].body.title.includes('@owner'), false);
});

test('the closing forms that cleanText let through are defused in every text field', async () => {
  // The link form comes first: the title is cut to 72 characters, and a link cut before its number is no longer a reference.
  const forms = ['Fixes <https://github.com/a/b/issues/1>', 'Fixes GH-1', '__Fixes #1__', '_closes #1_', 'Fixes [#1](x)', 'Fixes **#1**', '&#64;owner', '&commat;owner'];
  const hostile = forms.join(' ');
  const shapes = [hostile];
  const result = {
    ...RESULT, title: hostile, body_markdown: hostile, tests_run: [hostile], remaining_criteria: [hostile],
    open_decisions: [hostile], facts: [hostile], criteria: [{ id: 'AC1', how: hostile }], revert_proof: [hostile], docs_checked: [hostile],
  };
  const brief = { ...BRIEF, criteria: [{ id: 'AC1', text: hostile, origin: 'author' }] };
  const run = { ...RUN, model: hostile, denials: { count: 1, shapes } };
  const pushed = { ...PUSHED, sensitive: [hostile] };
  const body = prBody(input({ brief, result, run, pushed }));
  const raw = fakeRaw();
  await upsertPr({ gh: prGh(raw), ...input({ brief, result, run, pushed }) });
  const title = writes(raw)[0].body.title;
  for (const bad of ['Fixes GH-1', '__Fixes #1', '_closes #1', 'Fixes <https', 'Fixes [#1', 'Fixes **#1', '&#64;', '&commat;']) {
    assert.equal(body.includes(bad), false, `${bad} stays live in the body`);
    assert.equal(title.includes(bad), false, `${bad} stays live in the title`);
  }
  const markup = prBody(input({ result: { ...RESULT, body_markdown: 'Fixes <b>#1</b> Fixes&nbsp;#1 Fixes \\#1' } }));
  for (const bad of ['Fixes <b>#1', 'Fixes&nbsp;#1', 'Fixes \\#1']) {
    assert.equal(markup.includes(bad), false, `${bad} stays live in the body`);
  }
});

test('an open code fence in the model text does not swallow the sections or the Refs line', () => {
  const body = prBody(input({ result: { ...RESULT, body_markdown: '```rust\nfn a() {}' } }));
  assert.match(body, /fn a\(\) \{\}\n```\n\n## Shown to fail/);
  assert.equal(body.split('\n').at(-1), 'Refs #2404');
});

test('a fence left open in a list item is closed before the sections', () => {
  const single = prBody(input({ result: { ...RESULT, tests_run: ['x\n```'] } }));
  assert.match(single, /^- x ```$/m);
  const listed = '- ```\n  x\n  ```\n\nDone.';
  assert.equal(prBody(input({ result: { ...RESULT, body_markdown: listed } })).includes(listed), true);
});

test('a fence indented under a list item is closed when the list ends', () => {
  const body = prBody(input({ result: { ...RESULT, body_markdown: '- item\n  ```\n  code\nDone.' } }));
  assert.equal(body.includes('code\nDone.\n\n## Shown to fail'), true);
});

test('a fence indented under the first line of the markdown is closed', () => {
  const body = prBody(input({ result: { ...RESULT, body_markdown: '    ```bash\n    cmd\n    ```' } }));
  assert.equal(body.includes('    ```\n```\n\n## Shown to fail'), true);
});

test('the Run section and the Refs line survive when the other sections pass the cap', () => {
  const body = prBody(input({ result: { ...RESULT, facts: Array(40).fill('f'.repeat(2000)) } }));
  assert.ok(body.length <= 60000);
  assert.ok(body.includes('## Run'));
  assert.equal(body.split('\n').at(-1), 'Refs #2404');
});

test('raw HTML that could hide the sections is shown as text', () => {
  const body = prBody(input({ result: { ...RESULT, body_markdown: '<details><summary>ok</summary>', facts: ['<pre>', '<code>'] } }));
  for (const shown of ['&lt;details>', '&lt;pre>', '&lt;code>']) assert.equal(body.includes(shown), true, shown);
});

test('the body is capped at 60,000 characters and the coder text is cut first', () => {
  const body = prBody(input({ result: { ...RESULT, body_markdown: 'a'.repeat(70000) } }));
  assert.ok(body.length <= 60000);
  assert.match(body, /cut here to fit the 60,000 character limit/);
  assert.equal(body.split('\n').at(-1), 'Refs #2404');
});

test('an empty section is left out, except the checks', () => {
  const body = prBody(input({ result: { ...RESULT, body_markdown: '', tests_run: [] } }));
  assert.match(body, /## Checks the coder ran\n\nNone reported/);
  for (const heading of ['What changed', 'Not done', 'Decisions needed', 'Sensitive files', 'Facts worth keeping']) {
    assert.equal(body.includes(`## ${heading}`), false, heading);
  }
  assert.match(body, /- Permission denials: 1 \(Bash:git push\)/);
});

test('a reopen that fails once is tried again; one that always fails throws', async () => {
  const once = fakeRaw({ reopenFails: 1 });
  assert.deepEqual(await upsertPr({ gh: prGh(once), ...input() }), { pr: 17, created: true });
  assert.equal(writes(once).filter((c) => c.body?.state === 'open').length, 2);

  const always = fakeRaw({ reopenFails: 99 });
  await assert.rejects(upsertPr({ gh: prGh(always), ...input() }), /reopen failed/);
  assert.equal(writes(always).filter((c) => c.body?.state === 'open').length, 3);
});

test('main reads the artifact folders, writes pr.json and stops when the lane is paused', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'r4-12-main-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const files = { 'code-brief/brief.json': BRIEF, 'code-r0/result.json': RESULT, 'code-r0/run.json': RUN, 'push-r0/pushed.json': PUSHED };
  for (const [name, value] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), JSON.stringify(value));
  }
  const env = { FACTORY_CODE: 'on', FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', GITHUB_RUN_ATTEMPT: '1' };
  const run = async (over) => {
    const raw = fakeRaw();
    const outputs = {};
    await main({ raw, env: { ...env, ...over }, dir, round: 0, lane: { ...LANE, enabled: true }, emit: (k, v) => { outputs[k] = v; } });
    return { raw, outputs };
  };

  const done = await run({});
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'pr-r0', 'pr.json'), 'utf8')), { pr: 17 });
  assert.deepEqual(done.outputs, { state: 'done', pr: 17 });

  const paused = await run({ FACTORY_PAUSED_SNAPSHOT: '1' });
  assert.deepEqual(paused.outputs, { state: 'stop', code: 'PAUSED' });
  assert.equal(writes(paused.raw).length, 0);
});

/** briefDir: a folder with the brief and the round 0 files that main reads, removed when the test ends. */
function briefDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'r4-62-pr-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const files = { 'code-brief/brief.json': BRIEF, 'code-r0/result.json': RESULT, 'code-r0/run.json': RUN, 'push-r0/pushed.json': PUSHED };
  for (const [name, value] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), JSON.stringify(value));
  }
  return dir;
}

/** liveMain: main with the live switches of `raw` and the run's own environment still on; returns the outputs. */
async function liveMain(dir, raw) {
  const outputs = {};
  const env = { FACTORY_CODE: 'on', FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', GITHUB_RUN_ATTEMPT: '1' };
  await main({ raw, env, dir, round: 0, lane: { ...LANE, enabled: true }, emit: (k, v) => { outputs[k] = v; } });
  return outputs;
}

test('a live pause before the pull request write ends main as stop with PAUSED, with no write and no pr.json', async (t) => {
  const dir = briefDir(t);
  const raw = fakeRaw();
  raw.vars.FACTORY_PAUSED = '1';
  assert.deepEqual(await liveMain(dir, raw), { state: 'stop', code: 'PAUSED' });
  assert.equal(writes(raw).length, 0);
  assert.equal(existsSync(join(dir, 'pr-r0', 'pr.json')), false);
});

test('a pause set when the stub sees the close still gets the reopen, and main ends done', async (t) => {
  const dir = briefDir(t);
  const raw = fakeRaw({ open: [{ ...labelled(9), labels: [] }] });
  const inner = raw.req;
  raw.req = async (method, path, body) => {
    if (method === 'PATCH' && body?.state === 'closed') raw.vars.FACTORY_PAUSED = '1';
    return inner(method, path, body);
  };
  assert.deepEqual(await liveMain(dir, raw), { state: 'done', pr: 9 });
  assert.deepEqual(writes(raw).at(-1), { method: 'PATCH', path: '/repos/{repo}/pulls/9', body: { state: 'open' } });
});

test('an own closed pull request with a live pause gets no reopen', async (t) => {
  const dir = briefDir(t);
  const raw = fakeRaw({ closed: [labelled(9, 'closed')] });
  raw.vars.FACTORY_PAUSED = '1';
  assert.deepEqual(await liveMain(dir, raw), { state: 'stop', code: 'PAUSED' });
  assert.equal(writes(raw).some((c) => c.path.endsWith('/pulls/9')), false);
});

test('a refused reopen is final: it is not tried again when the next live read would pass', async (t) => {
  const dir = briefDir(t);
  const raw = fakeRaw({ closed: [labelled(9, 'closed')] });
  let reads = 0;
  Object.defineProperty(raw.vars, 'FACTORY_PAUSED', { get: () => (reads++ === 0 ? '1' : '0') });
  assert.deepEqual(await liveMain(dir, raw), { state: 'stop', code: 'PAUSED' });
  assert.equal(writes(raw).length, 0);
});

const PLAN = { sha: 'd'.repeat(64), data: { approach: 'Add the count.' }, base_sha: 'a'.repeat(40), comment_id: 555, checks: [] };
const PLANNED = { ...BRIEF, plan: PLAN };
const PLAN_LINK = `Plan: [${'d'.repeat(12)}](https://github.com/owner/repo/issues/2404#issuecomment-555), approved by the person who added factory:build.`;

test('the body has the plan link under its first section, with the repository and issue in the URL', () => {
  const body = prBody(input({ brief: PLANNED, repo: 'owner/repo' }));
  assert.equal(body.split(PLAN_LINK).length - 1, 1, 'one plan line');
  const heading = body.indexOf('\n## ');
  assert.equal(body.indexOf(PLAN_LINK), body.indexOf('\n\n', heading + 1) + 2, 'the line follows the first heading');
});

test('no plan, no plan line; a bad comment number or repository throws', () => {
  assert.equal(prBody(input({ repo: 'owner/repo' })).includes('Plan:'), false);
  assert.throws(() => prBody(input({ brief: { ...PLANNED, plan: { ...PLAN, comment_id: 0 } }, repo: 'owner/repo' })), /comment_id/);
  assert.throws(() => prBody(input({ brief: PLANNED, repo: 'owner/repo/extra' })), /owner\/name/);
});
