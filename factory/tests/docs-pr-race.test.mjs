import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { planEffects, docsDuplicateEffects } from '../lib/effects.mjs';
import { execute, openDocsPrs } from '../lib/github.mjs';
import { openDocsPrNumber, docsPushRefusal, pushBundle, closeDocsDuplicates } from '../cli.mjs';
import { DOCS_BRANCH, DOCS_WATERMARK, factoryBotLogin } from '../lib/config.mjs';

// Issue #150: two docs batches could both read "no open docs pull request" and both push and open one.
// These tests replay the race against a fake GitHub that keeps state, and pin each of the three checks.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHA = '7633c7b06f89e8dae32017429d14496de2f1f36f';
const SHA2 = '0123456789abcdef0123456789abcdef01234567';
const BOT = factoryBotLogin();

const docsOut = (over = {}) => ({
  status: 'ready', branch: DOCS_BRANCH, title: 'Docs: catch up with 5 merged pull requests',
  body_markdown: 'Documented the factory and the trigger.',
  watermark_from: SHA, watermark_to: SHA2, first_run: false, code_prs: 5,
  fixes: [{ path: 'docs/factory.md', summary: 'Describe the docs batch.', caused_by_pr: 42 }],
  open_questions: [],
  ...over,
});
const docsCtx = (over = {}) => ({ hop: 1, round: 0, subject: {}, defaultBranch: 'main', openDocsPr: null, pushed: true, ...over });

/** Runs fn with console.error captured; returns what was logged. */
async function quiet(fn) {
  const logged = [];
  const saved = console.error;
  console.error = (...args) => logged.push(args.join(' '));
  try { return { value: await fn(), logged }; } finally { console.error = saved; }
}

/** Sets an env var for fn and restores it after. */
async function withEnv(vars, fn) {
  const saved = {};
  for (const k of Object.keys(vars)) { saved[k] = process.env[k]; if (vars[k] === undefined) delete process.env[k]; else process.env[k] = vars[k]; }
  try { return await fn(); } finally {
    for (const k of Object.keys(saved)) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  }
}

/**
 * A fake GitHub with state: `prs` are the open pull requests. Calls are recorded. A POST to create a pull request
 * fails with GitHub's "already exists" when a factory/docs pull request is open, as GitHub does.
 */
function fakeGh({ prs = [], unreadable = false } = {}) {
  const gh = {
    calls: [],
    prs,
    async req(method, path, body) {
      gh.calls.push({ method, path, body });
      if (method === 'GET' && path.startsWith('/repos/{repo}/pulls?state=open')) {
        if (unreadable) throw new Error('GET /repos/{repo}/pulls -> 503: unavailable');
        const head = new URL(`https://x${path}`).searchParams.get('head');
        return gh.prs.filter((p) => p.state === 'open' && p.head.ref === DOCS_BRANCH && head === `owner:${DOCS_BRANCH}`);
      }
      if (method === 'POST' && path === '/repos/{repo}/pulls') {
        if (gh.prs.some((p) => p.state === 'open' && p.head.ref === DOCS_BRANCH)) {
          throw new Error(`POST /repos/{repo}/pulls -> 422: Validation Failed: A pull request already exists for owner:${DOCS_BRANCH}.`);
        }
        const number = gh.prs.length + 1;
        const pr = { number, state: 'open', head: { ref: body.head, sha: SHA2 }, user: { login: BOT }, title: body.title, body: body.body };
        gh.prs.push(pr);
        return pr;
      }
      if (method === 'GET' && /^\/repos\/\{repo\}\/pulls\/\d+$/.test(path)) {
        const pr = gh.prs.find((p) => p.number === Number(path.split('/').pop()));
        if (!pr) throw new Error(`GET ${path} -> 404`);
        return pr;
      }
      if (method === 'POST' && /\/issues\/\d+\/comments$/.test(path)) return { id: 1 };
      if (method === 'PATCH' && /^\/repos\/\{repo\}\/pulls\/\d+$/.test(path)) {
        const pr = gh.prs.find((p) => p.number === Number(path.split('/').pop()));
        if (!pr) throw new Error(`PATCH ${path} -> 404`);
        pr.state = body.state;
        return pr;
      }
      throw new Error(`unexpected ${method} ${path}`);
    },
  };
  return gh;
}

const openPr = (number, login = BOT) => ({ number, state: 'open', head: { ref: DOCS_BRANCH, sha: SHA2 }, user: { login } });

// --- one lookup, one key ----------------------------------------------------------------------------------

test('openDocsPrs reads the open pull requests from factory/docs with one query, the owner from GITHUB_REPOSITORY', async () => {
  await withEnv({ GITHUB_REPOSITORY: 'owner/repo' }, async () => {
    const gh = fakeGh({ prs: [openPr(7)] });
    const open = await openDocsPrs(gh);
    assert.deepEqual(open.map((p) => p.number), [7]);
    assert.deepEqual(gh.calls.map((c) => c.path), [`/repos/{repo}/pulls?state=open&head=owner:${DOCS_BRANCH}`]);
  });
});

test('openDocsPrs refuses to guess the owner when GITHUB_REPOSITORY is not set', async () => {
  await withEnv({ GITHUB_REPOSITORY: undefined }, async () => {
    await assert.rejects(() => openDocsPrs(fakeGh()), /GITHUB_REPOSITORY is not set/);
  });
});

test('openDocsPrNumber: a number when a docs pull request is open, null when none is, undefined when it cannot be read', async () => {
  await withEnv({ GITHUB_REPOSITORY: 'owner/repo' }, async () => {
    assert.equal((await quiet(() => openDocsPrNumber(fakeGh({ prs: [openPr(42)] })))).value, 42);
    assert.equal((await quiet(() => openDocsPrNumber(fakeGh({ prs: [] })))).value, null);
    const bad = await quiet(() => openDocsPrNumber(fakeGh({ unreadable: true })));
    assert.equal(bad.value, undefined);
    assert.match(bad.logged.join('\n'), /docs pull request not read: GET/);
  });
  await withEnv({ GITHUB_REPOSITORY: undefined }, async () => {
    assert.equal((await quiet(() => openDocsPrNumber(fakeGh()))).value, undefined);
  });
});

// --- check 1: before the push ------------------------------------------------------------------------------

test('docsPushRefusal names the open pull request and refuses; no open one allows; an unreadable one refuses', async () => {
  await withEnv({ GITHUB_REPOSITORY: 'owner/repo' }, async () => {
    const open = await quiet(() => docsPushRefusal(fakeGh({ prs: [openPr(9)] })));
    assert.match(open.value, /pull request #9 from factory\/docs is open/);
    assert.equal((await quiet(() => docsPushRefusal(fakeGh({ prs: [] })))).value, null);
    assert.match((await quiet(() => docsPushRefusal(fakeGh({ unreadable: true })))).value, /could not be read; not pushing/);
  });
});

test('pushBundle refuses a docs push under an open pull request before anything is fetched or pushed', async () => {
  await withEnv({ GITHUB_REPOSITORY: 'owner/repo', GITHUB_STEP_SUMMARY: undefined }, async () => {
    const gh = fakeGh({ prs: [openPr(9)] });
    // A bundle that does not exist: if git ran at all, git bundle verify would throw. A refusal returns null first.
    const plan = { local: 'factory/docs', remote: DOCS_BRANCH };
    const { value, logged } = await quiet(() => pushBundle({ bundle: join(ROOT, 'no-such-dir', 'missing.bundle'), plan, agent: 'docs-keeper', result: docsOut(), subject: {}, gh }));
    assert.equal(value, null);
    assert.match(logged.join('\n'), /docs-keeper: not pushing: pull request #9 from factory\/docs is open/);
  });
});

test('pushBundle refuses a docs push when the open pull request cannot be read', async () => {
  await withEnv({ GITHUB_REPOSITORY: 'owner/repo', GITHUB_STEP_SUMMARY: undefined }, async () => {
    const plan = { local: 'factory/docs', remote: DOCS_BRANCH };
    const { value, logged } = await quiet(() => pushBundle({ bundle: join(ROOT, 'no-such-dir', 'missing.bundle'), plan, agent: 'docs-keeper', result: docsOut(), subject: {}, gh: fakeGh({ unreadable: true }) }));
    assert.equal(value, null);
    assert.match(logged.join('\n'), /could not be read; not pushing/);
  });
});

// --- check 2: after the push, before the pull request is opened --------------------------------------------

test('planEffects docs-keeper: a pull request opened since the pre-push read is adopted, not opened again', () => {
  const fx = planEffects('docs-keeper', docsOut(), docsCtx({ openDocsPr: 42 }));
  assert.equal(fx.some((e) => e.op === 'createPr'), false);
  assert.ok(fx.some((e) => e.op === 'note' && /pull request #42 from factory\/docs is open/.test(e.message)));
});

test('planEffects docs-keeper: an unreadable open pull request refuses the publish rather than guessing', () => {
  assert.throws(() => planEffects('docs-keeper', docsOut(), docsCtx({ openDocsPr: undefined })), /refusing to open one/);
});

// --- the race, replayed against one fake GitHub ------------------------------------------------------------

test('race replay: two batches decide at once; one pull request is opened, the other adopts it and posts no second body', async () => {
  await withEnv({ GITHUB_REPOSITORY: 'owner/repo', GITHUB_STEP_SUMMARY: undefined }, async () => {
    const gh = fakeGh();
    // Both batches read "none open" before either opens one: the window #150 was about.
    const readA = await quiet(() => openDocsPrNumber(gh));
    const readB = await quiet(() => openDocsPrNumber(gh));
    assert.equal(readA.value, null);
    assert.equal(readB.value, null);
    const effectsA = planEffects('docs-keeper', docsOut({ title: 'Docs: batch A' }), docsCtx({ openDocsPr: readA.value }));
    const effectsB = planEffects('docs-keeper', docsOut({ title: 'Docs: batch B' }), docsCtx({ openDocsPr: readB.value }));
    assert.equal(effectsA.filter((e) => e.op === 'createPr').length, 1);
    assert.equal(effectsB.filter((e) => e.op === 'createPr').length, 1);

    await quiet(() => execute(gh, effectsA));
    assert.equal(gh.prs.length, 1);
    const bLog = await quiet(() => execute(gh, effectsB));
    assert.equal(gh.prs.length, 1, 'still one pull request');
    const bPr = effectsB.find((e) => e.op === 'createPr');
    assert.equal(bPr.result.number, 1, 'batch B adopts the open pull request');
    assert.match(bLog.logged.join('\n'), /pull request #1 from factory\/docs is open; this run's body was not added to it/);
    assert.equal(gh.calls.filter((c) => c.method === 'POST' && c.path === '/repos/{repo}/pulls').length, 2);
    assert.equal(gh.calls.some((c) => c.method === 'POST' && c.path === '/repos/{repo}/issues/1/comments'), false, 'B\'s body is not posted into A\'s pull request');
  });
});

test('race replay: a batch whose pre-push read saw the pull request never pushes or opens one', async () => {
  await withEnv({ GITHUB_REPOSITORY: 'owner/repo', GITHUB_STEP_SUMMARY: undefined }, async () => {
    const gh = fakeGh({ prs: [openPr(1)] });
    const plan = { local: 'factory/docs', remote: DOCS_BRANCH };
    const pushed = await quiet(() => pushBundle({ bundle: join(ROOT, 'no-such-dir', 'missing.bundle'), plan, agent: 'docs-keeper', result: docsOut(), subject: {}, gh }));
    assert.equal(pushed.value, null);
    assert.equal(gh.calls.some((c) => c.method === 'POST'), false, 'no pull request was opened');
  });
});

// --- check 3: duplicates after opening ----------------------------------------------------------------------

test('docsDuplicateEffects: one pull request needs nothing', () => {
  assert.deepEqual(docsDuplicateEffects([openPr(3)], BOT), []);
  assert.deepEqual(docsDuplicateEffects([], BOT), []);
});

test('docsDuplicateEffects: the lowest-numbered factory pull request stays open; newer factory ones are closed as duplicates', () => {
  const fx = docsDuplicateEffects([openPr(12), openPr(10), openPr(11)], BOT);
  assert.deepEqual(fx.map((e) => [e.op, e.pr, e.keep]), [['closePr', 11, 10], ['closePr', 12, 10]]);
  for (const e of fx) {
    assert.equal(e.head, DOCS_BRANCH);
    assert.match(e.body, new RegExp(`#10 is the docs pull request from \`${DOCS_BRANCH}\` and stays open`));
  }
});

test('docsDuplicateEffects: a newer pull request a person opened on the branch is left open, with a note', () => {
  const fx = docsDuplicateEffects([openPr(5), openPr(6, 'a-person')], BOT);
  assert.equal(fx.length, 1);
  assert.equal(fx[0].op, 'note');
  assert.match(fx[0].message, /#6 .* duplicate of #5 but was not opened by the factory; left open/);
});

test('docsDuplicateEffects ignores pull requests on other heads', () => {
  const other = { number: 2, state: 'open', head: { ref: 'factory/other' }, user: { login: BOT } };
  assert.deepEqual(docsDuplicateEffects([openPr(3), other], BOT), []);
});

test('race replay: the duplicate a race leaves is closed once the lowest one is kept', async () => {
  await withEnv({ GITHUB_REPOSITORY: 'owner/repo', GITHUB_STEP_SUMMARY: undefined }, async () => {
    // Two open factory/docs pull requests exist (GitHub normally refuses the second; this is the backstop).
    const gh = fakeGh({ prs: [openPr(20), openPr(21)] });
    const fx = docsDuplicateEffects(await openDocsPrs(gh), BOT);
    await quiet(() => execute(gh, fx));
    assert.deepEqual(gh.prs.map((p) => [p.number, p.state]), [[20, 'open'], [21, 'closed']]);
    assert.ok(gh.calls.some((c) => c.method === 'POST' && c.path === '/repos/{repo}/issues/21/comments'));
  });
});

// --- closePr refuses anything that is not a factory docs duplicate ------------------------------------------

test('closePr refuses a head other than factory/docs before any request is made', async () => {
  const gh = fakeGh({ prs: [openPr(4)] });
  await assert.rejects(() => quiet(() => execute(gh, [{ op: 'closePr', pr: 4, head: 'main', keep: 3 }])), /closePr refuses head "main"/);
  assert.equal(gh.calls.length, 0);
});

test('closePr refuses a pull request not opened by the factory, and leaves it open', async () => {
  const gh = fakeGh({ prs: [openPr(4, 'a-person')] });
  await assert.rejects(() => quiet(() => execute(gh, [{ op: 'closePr', pr: 4, head: DOCS_BRANCH, keep: 3 }])), /was not opened by the factory; left open/);
  assert.equal(gh.prs[0].state, 'open');
  assert.equal(gh.calls.some((c) => c.method === 'PATCH'), false);
});

test('closePr refuses a pull request whose head is not factory/docs, whatever the plan said', async () => {
  const gh = fakeGh({ prs: [{ ...openPr(4), head: { ref: 'factory/other' } }] });
  await assert.rejects(() => quiet(() => execute(gh, [{ op: 'closePr', pr: 4, head: DOCS_BRANCH, keep: 3 }])), /is not from factory\/docs/);
  assert.equal(gh.prs[0].state, 'open');
});

// --- one docs lookup in the factory ---------------------------------------------------------------------------

test('the factory reads the docs pull request through openDocsPrs only: no other docs lookup query exists', () => {
  const files = [join(ROOT, 'factory', 'cli.mjs'), ...readdirSync(join(ROOT, 'factory', 'commands')).filter((f) => f.endsWith('.mjs')).map((f) => join(ROOT, 'factory', 'commands', f)), ...readdirSync(join(ROOT, 'factory', 'lib')).filter((f) => f.endsWith('.mjs')).map((f) => join(ROOT, 'factory', 'lib', f))];
  const hits = [];
  for (const file of files) {
    readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      if (/pulls\?state=open/.test(line) && /DOCS_BRANCH|factory\/docs/.test(line)) hits.push(`${file.slice(ROOT.length + 1)}:${i + 1}`);
    });
  }
  assert.equal(hits.length, 1, `docs pull request lookups: ${hits.join(', ')}`);
  assert.match(hits[0], /^factory[\\/]lib[\\/]github\.mjs:/);
  const cli = readFileSync(join(ROOT, 'factory', 'commands', 'route-context.mjs'), 'utf8');
  assert.match(cli, /const \[open\] = await openDocsPrs\(gh\);/);
});

test('docs/factory.md states the three checks and the residual window (#150)', { skip: 'R3: reads docs/factory.md' }, () => {
  const text = readFileSync(join(ROOT, 'docs', 'factory.md'), 'utf8');
  const section = text.slice(text.indexOf('**One pull request at a time.**'), text.indexOf('**Watermark-only batches.**'));
  assert.match(section, /Before the push/);
  assert.match(section, /After the push/);
  assert.match(section, /After opening/);
  assert.match(section, /Residual window/);
  assert.ok(DOCS_WATERMARK, 'watermark path is configured');
});

// --- gaps: re-list failure, workflow concurrency ------------------------------------------------------------

test('closeDocsDuplicates closes the newer duplicate with a comment naming the kept one', async () => {
  await withEnv({ GITHUB_REPOSITORY: 'owner/repo', GITHUB_STEP_SUMMARY: undefined }, async () => {
    const gh = fakeGh({ prs: [openPr(30), openPr(31)] });
    await quiet(() => closeDocsDuplicates(gh));
    assert.deepEqual(gh.prs.map((p) => [p.number, p.state]), [[30, 'open'], [31, 'closed']]);
    const comment = gh.calls.find((c) => c.method === 'POST' && c.path.endsWith('/issues/31/comments'));
    assert.match(comment.body.body, /#30/);
  });
});

test('closeDocsDuplicates: a failed re-list is logged, does not throw, and closes nothing', async () => {
  await withEnv({ GITHUB_REPOSITORY: 'owner/repo', GITHUB_STEP_SUMMARY: undefined }, async () => {
    const gh = fakeGh({ prs: [openPr(30), openPr(31)], unreadable: true });
    const { logged } = await quiet(() => closeDocsDuplicates(gh));
    assert.ok(logged.some((l) => /docs duplicate check/.test(l)));
    assert.equal(gh.calls.some((c) => c.method === 'PATCH'), false);
    assert.deepEqual(gh.prs.map((p) => p.state), ['open', 'open']);
  });
});

test('factory.yml has no workflow-level concurrency and no docs group cancels in progress', { skip: 'R3: reads .github/workflows/factory.yml' }, () => {
  const yml = readFileSync(join(ROOT, '.github', 'workflows', 'factory.yml'), 'utf8');
  assert.doesNotMatch(yml, /^concurrency:/m);
  assert.doesNotMatch(yml, /cancel-in-progress: true/);
  assert.match(yml, /cancel-in-progress: false/);
});
